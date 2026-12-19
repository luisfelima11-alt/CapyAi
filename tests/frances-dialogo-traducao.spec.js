// Dialogue do francês num celular: abre só em francês, "ver tradução" abre uma
// fala, "Mostrar tradução" abre e fecha todas, e o 🔊 continua falando.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

async function abrir(page, pagina) {
  await page.addInitScript(a => localStorage.setItem('capySession', JSON.stringify(a)), ALUNA);
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (caminho === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    return route.fulfill({ status: 200, json: {} });
  });
  await page.goto('/' + pagina);
  await page.waitForFunction(() => typeof dlgTrocarTraducao === 'function' && document.querySelectorAll('.dlg-pt').length > 0);
  await page.evaluate(() => {
    window.__falas = [];
    window.speak = t => { window.__falas.push(String(t)); };
    const b = document.querySelector('.tab-btn[data-tab="dialogue"]');
    if (b) b.click();
  });
}

for (const aula of ['fr_aula_01.html', 'fr_aula_12.html']) {
  test(`${aula}: o diálogo abre só em francês e a tradução sai por toque`, async ({ page }) => {
    await abrir(page, aula);
    const linhas = page.locator('#dialogue-lines .dlg-pt');
    const n = await linhas.count();
    expect(n).toBeGreaterThan(3);
    for (let i = 0; i < n; i++) await expect(linhas.nth(i)).toBeHidden();
    await expect(page.locator('#dialogue-lines p').first()).toBeVisible();

    // Uma fala.
    const btn1 = page.locator('#dlg-pt-btn-1');
    await btn1.scrollIntoViewIfNeeded();
    await btn1.tap();
    await expect(page.locator('#dlg-pt-1')).toBeVisible();
    await expect(page.locator('#dlg-pt-0')).toBeHidden();
    await expect(btn1).toHaveText(/esconder tradução/);
    await btn1.tap();
    await expect(page.locator('#dlg-pt-1')).toBeHidden();

    // Todas, e de volta.
    const geral = page.locator('#dlg-pt');
    await geral.scrollIntoViewIfNeeded();
    await geral.tap();
    for (let i = 0; i < n; i++) await expect(linhas.nth(i)).toBeVisible();
    await expect(geral).toHaveText(/Esconder tradução/);
    await geral.tap();
    for (let i = 0; i < n; i++) await expect(linhas.nth(i)).toBeHidden();
    await expect(geral).toHaveText(/Mostrar tradução/);

    // Abrir uma a uma até a última também vira o botão geral.
    for (let i = 0; i < n; i++) await page.evaluate(j => dlgTrocarLinha(j), i);
    await expect(geral).toHaveText(/Esconder tradução/);

    // O 🔊 da fala continua falando o francês.
    const esperado = await page.evaluate(() => DIALOGUE_LINES[0].text);
    await page.locator('#dlg-bubble-0 button[title="Ouvir fala"]').tap();
    expect(await page.evaluate(() => window.__falas)).toEqual([esperado]);
  });
}
