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
            let traduzidas = 0;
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
                    if (url.pathname === '/api/translate') traduzidas++;
                    // Sem a voz do servidor, a página cai na do navegador (a que o teste escuta).
                    if (url.pathname === '/api/tts') return route.fulfill({ status: 503, body: '' });
                    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
                    return route.continue();
                });
                const res = await page.goto(origin + '/' + FILE);
                assert.equal(res.status(), 200);
                await page.getByRole('heading', { name: 'Flashcards', exact: true }).waitFor();
                const css = await page.locator('.fc-layout').evaluate(el => getComputedStyle(el).display);
                assert.equal(css, 'grid');
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 16/);
                const shortcut = page.locator('#fc-review-now');
                assert.equal(await shortcut.isVisible(), false);
                const flip = page.getByRole('button', { name: 'Virar cartão' });
                await flip.focus();
                await page.keyboard.press('Enter');
                assert.equal(await flip.getAttribute('aria-pressed'), 'true');
                await page.getByRole('button', { name: 'Ouvir', exact: true }).click();
                await page.waitForFunction(() => window.__spoken.some(item => item.trim() === 'Bread'));
                await page.getByRole('button', { name: 'Traduzir', exact: true }).click();
                await page.waitForFunction(() => document.getElementById('translate-result').textContent === 'pão');
                assert.equal(await page.locator('#translate-example').textContent(), 'Compro pão toda manhã.');
                assert.equal(traduzidas, 0, 'a tradução do cartão não chama a IA');
                await page.locator('#favorite-card-btn').click();
                assert.equal(await page.locator('#favorite-card-btn').getAttribute('aria-pressed'), 'true');
                await page.getByRole('button', { name: 'Ainda aprendendo' }).click();
                await page.waitForFunction(() => document.getElementById('fc-flip-button').getAttribute('aria-pressed') === 'false');
                assert.match(await page.locator('#progress-text').innerText(), /^2 \/ 16/);
                assert.equal(await shortcut.isVisible(), true);
                assert.equal(await page.locator('#fc-review-now-label').textContent(), 'Revisar 1 cartão difícil');
                await page.getByRole('button', { name: 'Ainda aprendendo' }).click();
                await page.reload();
                await page.getByRole('button', { name: 'Revisar 2 cartões difíceis' }).click();
                assert.equal(await shortcut.isVisible(), false);
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 2/);
                assert.equal(await page.locator('#card-word').textContent(), 'Bread');
                assert.equal(await flip.evaluate(el => el === document.activeElement), true);
                assert.equal(await page.locator('.fc-review-entry').count(), 0);
                await page.emulateMedia({ reducedMotion:'no-preference' });
                await page.locator('#deck-picker').getByRole('button', { name: /Comida/ }).click();
                await page.getByRole('button', { name: 'Revisar difíceis' }).click();
                assert.match(await page.locator('#deck-label').innerText(), /Revisão de difíceis/);
                const entry = page.locator('.fc-review-entry');
                assert.equal(await entry.count(), 1);
                assert.equal(await entry.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
                assert.equal(await flip.evaluate(el => el === document.activeElement), true);
                await entry.waitFor({ state:'detached' });
                await page.locator('#deck-picker').getByRole('button', { name: /Comida/ }).click();
                const interrupted = await page.evaluate(() => {
                    document.getElementById('fc-review-now').click();
                    const started = !!document.querySelector('.fc-review-entry');
                    document.getElementById('fc-flip-button').click();
                    return [started, !!document.querySelector('.fc-review-entry'),
                        document.getElementById('card-container').classList.contains('flipped')];
                });
                assert.deepEqual(interrupted, [true, false, true]);
                await page.emulateMedia({ reducedMotion:'reduce' });
                await page.locator('#deck-picker').getByRole('button', { name: /Comida/ }).click();
                await page.getByRole('button', { name: '5 cartões' }).click();
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 5/);
                assert.equal(await shortcut.isVisible(), false);
                await page.locator('.fc-ai summary').click();
                const topic = page.locator('#ai-chip-clothes');
                await topic.waitFor();
                assert.equal(await page.locator('.fc-topic-grid button').count(), 17);
                let attempts = 0;
                const status = page.locator('#ai-deck-status');
                const retry = page.locator('#fc-ai-retry');
                await page.route('**/api/flashcard-deck', async route => {
                    assert.equal(route.request().postDataJSON().topic, 'Clothes');
                    attempts++;
                    if (attempts === 1) return route.fulfill({ status:503, json:{ error:'offline' } });
                    const cards = attempts === 2 ? [] : [{word:'Cloud', emoji:'☁️'}, {word:'Sky', emoji:'🌈'}];
                    return route.fulfill({ json:{ candidates:[{ content:{ parts:[{ text:JSON.stringify(cards) }] } }] } });
                });
                await topic.click();
                await retry.waitFor();
                assert.equal(await status.getAttribute('data-state'), 'error');
                await retry.click();
                await page.locator('#ai-deck-status[data-state=empty]').waitFor();
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 5/);
                await retry.click();
                await page.locator('#fc-ai-start').click();
                assert.equal(await status.getAttribute('data-state'), 'ready');
                assert.match(await page.locator('#deck-label').innerText(), /Roupas/);
                assert.equal(await page.locator('#card-word').textContent(), 'Cloud');
                assert.equal(await page.locator('#translate-bubble').isVisible(), false);
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
                await topic.click();
                assert.equal(attempts, 3);
                const known = page.getByRole('button', {name:'Já sei',exact:true});
                await known.click();
                await known.click();
                const modal = page.getByRole('dialog', { name:'Sessão concluída!' });
                await modal.waitFor();
                assert.match(await modal.innerText(), /\+50 XP/);
                await modal.getByRole('button',{name:'Estudar de novo'}).click();
                await page.locator('#deck-complete-overlay').waitFor({state:'detached'});
                assert.match(await page.locator('#progress-text').innerText(), /^1 \/ 2/);

                // "Já sei" na revisão vale no baralho: a palavra deixa de ser difícil (23/dez).
                await page.locator('#deck-picker').getByRole('button', { name: /Comida/ }).click();
                await page.getByRole('button', { name: 'Revisar 2 cartões difíceis' }).click();
                await known.click();
                await page.locator('#deck-picker').getByRole('button', { name: /Comida/ }).click();
                assert.equal(await page.locator('#fc-review-now-label').textContent(), 'Revisar 1 cartão difícil');

                // Outra língua: os 5 temas, sem pronúncia escrita, voz na língua, e a escolha fica.
                await page.getByRole('button', { name: /Francês/ }).click();
                assert.equal(await page.locator('#deck-picker button').count(), 5);
                assert.equal(await page.locator('.fc-ai').isVisible(), false);
                await flip.click();
                assert.equal(await page.locator('#card-word').textContent(), 'le pain');
                assert.equal(await page.locator('#card-pron').isVisible(), false);
                assert.match(await page.locator('#card-example').textContent(), /J'achète du pain/);
                await page.getByRole('button', { name: 'Traduzir', exact: true }).click();
                assert.equal(await page.locator('#translate-result').textContent(), 'pão');
                await page.locator('#deck-picker').getByRole('button', { name: /Clima e tempo/ }).click();
                await flip.click();
                assert.equal(await page.locator('#card-word').textContent(), 'le soleil');
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
                await page.reload();
                assert.equal(await page.locator('#fc-langs [aria-pressed=true]').getAttribute('data-lang'), 'fr');
                await page.goto(origin + '/' + FILE + '?lang=tr');
                await flip.click();
                assert.equal(await page.locator('#card-word').textContent(), 'ekmek');
            } finally {
                await page.close();
            }
        }
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
});
