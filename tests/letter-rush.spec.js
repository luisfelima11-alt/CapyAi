// Aperta a Letra! no navegador, jogado com o dedo num celular. Cada teste daqui falhava na
// primeira versão (BUGS-APRENDIDOS.md, 26/dez/2026).
const { test, expect } = require('playwright/test');
test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 664 } });

async function abrir(page, cfg, tela) {
  const erros = [], vozes = [];
  page.on('pageerror', e => erros.push(e.message));
  if (tela) await page.setViewportSize(tela);
  await page.route(/\/api\//, r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/api/tts') vozes.push(u.searchParams.get('text'));
    return r.fulfill({ status: 401, json: {} });
  });
  await page.addInitScript(c => localStorage.setItem('capyLetterRush', JSON.stringify(c)), { som: false, ...cfg });
  await page.goto('/letter_rush_game.html');
  return { erros, vozes };
}
// aria-disabled não é disabled: a letra usada também responde ao dedo (o Playwright só toca com force).
const letra = (page, l) => page.locator('#lr-letras button', { hasText: new RegExp(`^${l}$`) });
const vez = page => page.locator('#lr-vez');
async function comecar(page) {
  await page.getByRole('button', { name: 'Jogar', exact: true }).tap();
  await page.locator('#lr-comecar').tap();
}
// Nada rola e nada fica por cima: o centro de cada botão visível é o próprio botão.
const conferirTela = page => page.evaluate(() => {
  const ruins = [];
  for (const b of document.querySelectorAll('#lr-mesa button')) {
    const r = b.getBoundingClientRect();
    if (!r.width || b.hidden) continue;
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || !b.contains(e)) ruins.push(b.textContent.trim());
    if (b.classList.contains('lr-letra') && (r.height < 40 || r.width < 40)) ruins.push(`${b.textContent} pequena ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  const m = document.getElementById('lr-mesa');
  if (m.scrollHeight > m.clientHeight + 1) ruins.push(`mesa rola ${m.scrollHeight - m.clientHeight}px`);
  return ruins;
});

for (const [w, h] of [[390, 664], [320, 568], [375, 553], [430, 932], [844, 390], [820, 1180]]) {
  test(`${w}x${h}: tudo cabe sem rolar e nada cobre um botão, nos dois modos e com as 26 letras`, async ({ page }) => {
    for (const modo of ['grupo', 'yara']) {
      await abrir(page, { modo, cats: ['food'], dificeis: true, seg: 0, nivel: 'fera', nomes: ['Ana', 'Beto', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil', 'Hugo'] }, { width: w, height: h });
      const jogar = page.getByRole('button', { name: 'Jogar', exact: true });
      await jogar.scrollIntoViewIfNeeded();
      expect(await jogar.evaluate(b => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })).toBe(true);
      await comecar(page);
      expect(await conferirTela(page), modo).toEqual([]);
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    }
  });
}

test('em grupo: jogar, não valeu, travar uma vez só por toque duplo, e ganhar', async ({ page }) => {
  const { erros } = await abrir(page, { cats: ['food'], alvo: 1, seg: 0, nomes: ['Ana', 'Beto', 'Caio'] });
  await comecar(page);
  await letra(page, 'A').tap();
  await expect(vez(page)).toHaveText('Vez de Beto');
  await page.waitForTimeout(650);
  await letra(page, 'A').tap({ force: true });
  await expect(page.locator('#lr-aviso')).toHaveText('A letra A já foi usada.');
  await expect(vez(page)).toHaveText('Vez de Beto');
  await page.getByRole('button', { name: /Não valeu/ }).tap();
  await expect(vez(page)).toHaveText('Vez de Ana');
  await letra(page, 'B').tap();
  await letra(page, 'C').tap();
  await expect(vez(page)).toHaveText('Vez de Caio');
  const antes = await page.evaluate(() => Store.state.xp);
  const travei = page.getByRole('button', { name: /Travei/ });
  await travei.tap(); await travei.tap();
  await expect(vez(page)).toHaveText('Vez de Ana');
  await expect(page.locator('.lr-jogador--fora')).toHaveCount(1);
  await page.waitForTimeout(750);
  await travei.tap();
  await expect(page.locator('#lr-fim-titulo')).toHaveText('Beto venceu a partida!');
  await expect(page.locator('#lr-dava li')).toHaveCount(8);
  expect(await page.evaluate(() => Store.state.xp)).toBe(antes + 12);
  expect(erros).toEqual([]);
});

test('a letra vale no encostar do dedo, mesmo com a tela mudando antes de soltar', async ({ page }) => {
  await abrir(page, { cats: ['animals'], alvo: 1, seg: 0, nomes: ['Ana', 'Beto'] });
  await comecar(page);
  const r = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.lr-letra')].find(x => x.textContent === 'D');
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'touch' }));
    const c = [...document.querySelectorAll('.lr-letra')].find(x => x.textContent === 'D');
    return { mesmo: b === c, usada: c.classList.contains('lr-letra--usada'), vez: document.getElementById('lr-vez').textContent };
  });
  expect(r).toEqual({ mesmo: true, usada: true, vez: 'Vez de Beto' });
  await letra(page, 'E').focus();
  await page.keyboard.press('Enter');
  await expect(vez(page)).toHaveText('Vez de Ana');
});

test('tempo: a pausa segura, quem estoura sai, e o toque atrasado não vale para o próximo', async ({ page }) => {
  await page.clock.install();
  await abrir(page, { cats: ['animals'], alvo: 1, seg: 10, nomes: ['Ana', 'Beto', 'Caio'] });
  await comecar(page);
  await page.clock.runFor(4000);
  await expect(page.locator('#lr-numero')).toHaveText('6');
  await page.locator('#lr-pausa').tap();
  await page.clock.runFor(20000);
  await page.locator('#lr-continuar').tap();
  await expect(page.locator('#lr-numero')).toHaveText('6');
  await page.clock.runFor(6200);
  await expect(vez(page)).toHaveText('Vez de Beto');
  await letra(page, 'A').tap();
  await expect(vez(page)).toHaveText('Vez de Beto');
  await page.clock.runFor(800);
  await letra(page, 'A').tap();
  await expect(vez(page)).toHaveText('Vez de Caio');
});

test('contra a Yara: sem teclado, a voz é buscada antes, e o tempo só corre depois que ela fala', async ({ page }) => {
  const { erros, vozes } = await abrir(page, { modo: 'yara', cats: ['past'], alvo: 1, seg: 10, nivel: 'fera', som: true });
  await comecar(page);
  await page.evaluate(() => { window.__fim = null; CapyVoz.falar = t => { window.__dita = t; return new Promise(r => { window.__fim = r; }); }; });
  await letra(page, 'B').tap();
  await expect(page.locator('#lr-voce')).toContainText(/^VocêB: valia \w+/);
  await page.waitForTimeout(100);
  await letra(page, 'C').tap({ force: true });
  await expect(page.locator('#lr-aviso')).toHaveText('Espere a Yara jogar.');
  await expect(vez(page)).toHaveText('Sua vez!', { timeout: 6000 });
  const dita = await page.evaluate(() => window.__dita);
  expect(vozes).toContain(dita);
  await expect(page.locator('#lr-yara')).toContainText(dita);
  await page.waitForTimeout(700);
  await expect(page.locator('#lr-numero')).toHaveText('10');
  await page.evaluate(() => window.__fim(true));
  await page.waitForTimeout(1300);
  await expect(page.locator('#lr-numero')).toHaveText('9');
  expect(await page.evaluate(() => ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName))).toBe(false);
  await page.getByRole('button', { name: /Travei/ }).tap();
  await expect(page.locator('#lr-fim-titulo')).toHaveText('Yara venceu a partida!');
  await expect(page.locator('#lr-ditas')).toContainText(dita);
  expect(erros).toEqual([]);
});
