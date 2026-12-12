// Executar isoladamente: node --test tests/flashcards-layout.e2e.js
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { chromium } = require('playwright');

const FILE = '2_Flashcard_Journey_Expedition_Edition.html';

test('Flashcards: carta, áudio, tradução e filtros em celular e desktop', { timeout: 55000 }, async () => {
    const server = http.createServer(require('../scripts/dev-server'));
    await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
    let browser;
    try {
        browser = await chromium.launch({ headless: true });
        const origin = 'http://127.0.0.1:' + server.address().port;
        for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
            const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
            try {
                await page.addInitScript(() => {
                    window.__spoken = [];
                    window.speechSynthesis.speak = item => window.__spoken.push(item.text);
                });
                await page.route('**/*', route => {
                    const url = new URL(route.request().url());
                    if (url.hostname === 'cdn.tailwindcss.com') return route.fulfill({ contentType: 'application/javascript', body: 'window.tailwind={};' });
                    if (url.origin !== origin) return route.abort();
                    if (url.pathname === '/api/translate') {
                        return route.fulfill({ json: { candidates: [{ content: { parts: [{ text: '{"translation":"maçã","example":"An apple."}' }] } }] } });
                    }
                    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
                    return route.continue();
                });
                const res = await page.goto(origin + '/' + FILE);
                assert.equal(res.status(), 200);
                await page.getByRole('heading', { name: 'Flashcards', exact: true }).waitFor();
                const css = await page.locator('.fc-layout').evaluate(el => getComputedStyle(el).display);
                assert.equal(css, 'grid');
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 10/);
                const shortcut = page.locator('#fc-review-now');
                assert.equal(await shortcut.isVisible(), false);
                const flip = page.getByRole('button', { name: 'Virar cartão' });
                await flip.focus();
                await page.keyboard.press('Enter');
                assert.equal(await flip.getAttribute('aria-pressed'), 'true');
                await page.getByRole('button', { name: 'Ouvir', exact: true }).click();
                assert.deepEqual(await page.evaluate(() => window.__spoken.filter(item => item.trim())), ['Apple']);
                await page.getByRole('button', { name: 'Traduzir', exact: true }).click();
                await page.waitForFunction(() => document.getElementById('translate-result').textContent === 'maçã');
                await page.locator('#favorite-card-btn').click();
                assert.equal(await page.locator('#favorite-card-btn').getAttribute('aria-pressed'), 'true');
                await page.getByRole('button', { name: 'Ainda aprendendo' }).click();
                await page.waitForFunction(() => document.getElementById('fc-flip-button').getAttribute('aria-pressed') === 'false');
                assert.match(await page.locator('#progress-text').innerText(), /^2 \/ 10/);
                assert.equal(await shortcut.isVisible(), true);
                assert.equal(await page.locator('#fc-review-now-label').textContent(), 'Revisar 1 cartão difícil');
                await page.getByRole('button', { name: 'Ainda aprendendo' }).click();
                await page.reload();
                await page.getByRole('button', { name: 'Revisar 2 cartões difíceis' }).click();
                assert.equal(await shortcut.isVisible(), false);
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 2/);
                assert.equal(await page.locator('#card-word').textContent(), 'Apple');
                assert.equal(await flip.evaluate(el => el === document.activeElement), true);
                await page.locator('#deck-picker').getByRole('button', { name: /Forest Friends/ }).click();
                await page.getByRole('button', { name: 'Revisar difíceis' }).click();
                assert.match(await page.locator('#deck-label').innerText(), /Review Queue/);
                await page.locator('#deck-picker').getByRole('button', { name: /Forest Friends/ }).click();
                await page.getByRole('button', { name: '5 cartões' }).click();
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 5/);
                assert.equal(await shortcut.isVisible(), false);
                await page.locator('.fc-ai summary').click();
                await page.locator('#ai-chip-weather').waitFor();
            } finally {
                await page.close();
            }
        }
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
});
