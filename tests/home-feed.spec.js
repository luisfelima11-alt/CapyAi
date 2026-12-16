// Home em feed + Liquid Glass "Meia-noite" (09/dez/2026).
// Os 3 mini-jogos de ponta a ponta (XP uma vez por jogo no dia), o feed que
// continua ao rolar, e o menu de vidro escuro nas outras páginas.
const { test, expect, devices } = require('playwright/test');

// defaultBrowserType não pode ir no test.use (o Chromium da CI faz o papel).
const { defaultBrowserType, ...IPHONE } = devices['iPhone 13'];
test.use({ ...IPHONE, deviceScaleFactor: 1 });

async function abrir(page, caminho) {
  await page.route(/\/api\//, r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.goto(caminho);
  await page.waitForFunction(() => window.CapyFeed || !document.getElementById('feed-jogo-frase'));
  return erros;
}

const xp = page => page.evaluate(() => (window.Store && Store.state.xp) || 0);

test('a home é o feed escuro, com os cartões na ordem e sem rolagem lateral', async ({ page }) => {
  const erros = await abrir(page, '/6_Home_Forest_Expedition.html');
  await expect(page.locator('body')).toHaveClass(/lg-home/);
  const ordem = await page.$$eval('main [data-feed]', els => els.map(e => e.dataset.feed));
  expect(ordem.slice(0, 9)).toEqual(['sequencia', 'palavra', 'continuar', 'plano', 'jogo-frase', 'yara', 'jogo-par', 'cursos', 'jogo-ouvir']);
  for (const id of ['home-ligar', 'home-semana', 'plano-hoje', 'ph-itens', 'home-curso']) await expect(page.locator('#' + id)).toHaveCount(1);
  await expect(page.locator('#feed-cursos a[href="classes_diplomacy.html"]')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await expect(page.locator('nav.lg-barra')).toBeVisible();
  expect(erros).toEqual([]);
});

test('Monte a frase: montar certo dá +10 XP uma vez só no dia', async ({ page }) => {
  await abrir(page, '/6_Home_Forest_Expedition.html');
  const caixa = page.locator('#feed-jogo-frase');
  async function resolver() {
    const pt = (await caixa.locator('p.lg-sub').first().textContent()).replace(/[“”]/g, '');
    const en = await page.evaluate(pt => CapyFeed.FRASES.find(f => f.pt === pt).en, pt);
    for (const w of en.split(' ')) await caixa.locator('.lg-encaixe ~ div button:not([disabled])', { hasText: new RegExp(`^${w}$`) }).first().click();
    await caixa.getByRole('button', { name: 'Conferir' }).click();
  }
  const antes = await xp(page);
  await resolver();
  await expect(caixa).toContainText('+10 XP');
  expect(await xp(page)).toBe(antes + 10);
  await caixa.getByRole('button', { name: /Outra frase/ }).click();
  await resolver();
  await expect(caixa).toContainText('já foi');
  expect(await xp(page)).toBe(antes + 10);
});

test('Monte a frase: ordem errada avisa e não dá XP', async ({ page }) => {
  await abrir(page, '/6_Home_Forest_Expedition.html');
  const caixa = page.locator('#feed-jogo-frase');
  const antes = await xp(page);
  const pt = (await caixa.locator('p.lg-sub').first().textContent()).replace(/[“”]/g, '');
  const en = await page.evaluate(pt => CapyFeed.FRASES.find(f => f.pt === pt).en, pt);
  for (const w of en.split(' ').reverse()) await caixa.locator('.lg-encaixe ~ div button:not([disabled])', { hasText: new RegExp(`^${w}$`) }).first().click();
  await caixa.getByRole('button', { name: 'Conferir' }).click();
  await expect(caixa).toContainText('Quase');
  expect(await xp(page)).toBe(antes);
});

test('Ache o par: ligar os 4 pares vence', async ({ page }) => {
  await abrir(page, '/6_Home_Forest_Expedition.html');
  const caixa = page.locator('#feed-jogo-par');
  const mapa = await page.evaluate(() => Object.fromEntries(CapyFeed.PARES));
  const esquerda = await caixa.locator('.grid > div:first-child button').allTextContents();
  for (const en of esquerda) {
    await caixa.locator('.grid > div:first-child button', { hasText: new RegExp(`^${en}$`) }).click();
    await caixa.locator('.grid > div:last-child button', { hasText: mapa[en] }).first().click();
  }
  await expect(caixa).toContainText('Mandou bem');
});

test('Ouça e escolha: tocar a palavra certa vence (a voz é dublada)', async ({ page }) => {
  await abrir(page, '/6_Home_Forest_Expedition.html');
  await page.evaluate(() => { window.__falou = []; window.speakEnEnd = t => window.__falou.push(t); });
  const caixa = page.locator('#feed-jogo-ouvir');
  await caixa.getByRole('button', { name: /Ouvir a palavra/ }).click();
  const alvo = await caixa.getAttribute('data-alvo');
  expect(await page.evaluate(() => window.__falou)).toEqual([alvo]);
  await caixa.locator('.grid button', { hasText: new RegExp(`^${alvo}$`) }).click();
  await expect(caixa).toContainText('Mandou bem');
});

test('o feed continua ao rolar até o fim', async ({ page }) => {
  await abrir(page, '/6_Home_Forest_Expedition.html');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => page.locator('#feed-mais section').count()).toBeGreaterThan(1);
});

test('depois de 12 cartões vem "Você fechou o dia": prêmio de +50 XP uma vez, e "Continuar praticando" segue com revisão', async ({ page }) => {
  await abrir(page, '/6_Home_Forest_Expedition.html');
  await page.evaluate(() => { while (CapyFeed.maisUm()) {} });
  const fim = page.locator('[data-feed="fim-do-dia"]');
  await expect(fim).toContainText('Você fechou o dia!');
  await expect(page.locator('#feed-mais [data-feed^="extra-"]')).toHaveCount(12);
  await expect(page.locator('#feed-meta-txt')).toHaveText('Dia fechado ✓');
  expect(await page.evaluate(() => CapyFeed.maisUm())).toBe(false);   // o feed para no marco

  const antes = await xp(page);
  await fim.getByRole('button', { name: /Pegar meu prêmio/ }).click();
  await expect(fim).toContainText('+50 XP');
  expect(await xp(page)).toBe(antes + 50);
  await expect(fim.getByRole('button', { name: /Pegar meu prêmio/ })).toHaveCount(0);

  await fim.getByRole('button', { name: 'Continuar praticando' }).click();
  await expect(page.locator('#feed-mais section', { hasText: 'Revisão extra' })).toHaveCount(2);
  expect(await page.evaluate(() => CapyFeed.maisUm())).toBe(true);
});

test('Complete a frase: o erro mostra a resposta certa escrita', async ({ page }) => {
  await abrir(page, '/6_Home_Forest_Expedition.html');
  const caixa = await page.evaluate(() => {
    const c = document.createElement('section'); c.id = 'teste-lacuna'; document.querySelector('main').appendChild(c);
    CapyFeed.lacuna(c, 0);
    const f = c.querySelector('h2').textContent;
    const d = CapyFeed.LACUNAS.find(x => x.f === f);
    return { errada: d.o[(d.c + 1) % d.o.length], certa: d.o[d.c] };
  });
  await page.locator('#teste-lacuna button', { hasText: new RegExp(`^${caixa.errada}$`) }).click();
  await expect(page.locator('#teste-lacuna')).toContainText('Quase. A resposta é: ' + caixa.certa);
});

test('o menu de vidro escuro vale nas outras páginas (aula e cursos)', async ({ page }) => {
  for (const pagina of ['/classes.html', '/agro_aula_12.html']) {
    await abrir(page, pagina);
    await expect(page.locator('link[data-lg]')).toHaveCount(1);
    await expect(page.locator('nav.lg-barra')).toBeVisible();
    const fundo = await page.locator('nav.lg-barra').evaluate(e => getComputedStyle(e).backgroundImage);
    expect(fundo).toContain('gradient');
  }
});
