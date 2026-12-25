// Aperta a Letra! no navegador: uma partida em grupo e uma contra a Yara, no celular.
const { test, expect } = require('playwright/test');

async function abrir(page, cfg) {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/\/api\//, r => r.fulfill({ status: 401, json: {} }));
  await page.addInitScript(c => { if (c) localStorage.setItem('capyLetterRush', JSON.stringify(c)); }, cfg);
  await page.goto('/letter_rush_game.html');
  return erros;
}
const letra = (page, l) => page.locator('#lr-letras').getByRole('button', { name: l, exact: true });

test('em grupo: montar, apertar letras, não valeu, travar e ganhar', async ({ page }) => {
  const erros = await abrir(page, { cats: ['food'], alvo: 1, som: false });
  await page.getByLabel('Nome do jogador 1').fill('Ana');
  await page.getByLabel('Nome do jogador 2').fill('Beto');
  await page.getByRole('button', { name: '+ Mais um jogador' }).click();
  await page.getByLabel('Nome do jogador 3').fill('Caio');
  await page.getByRole('button', { name: 'Sem tempo' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await expect(page.locator('#lr-cat-en')).toHaveText('Food');
  await expect(letra(page, 'A')).toBeDisabled();
  await page.getByRole('button', { name: 'Ana começa · Valendo!' }).click();
  await letra(page, 'A').click();
  await expect(page.locator('#lr-vez')).toHaveText('Vez de Beto');
  await expect(page.getByRole('button', { name: 'A, já usada' })).toBeDisabled();
  await page.getByRole('button', { name: /Não valeu/ }).click();
  await expect(page.locator('#lr-vez')).toHaveText('Vez de Ana');
  await letra(page, 'B').click();
  await page.keyboard.press('c');
  await expect(page.locator('#lr-vez')).toHaveText('Vez de Caio');
  // Tudo da vez cabe na tela, sem rolar.
  expect(await page.locator('#lr-acoes').evaluate(n => n.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await page.getByRole('button', { name: /Travei/ }).click();
  await expect(page.locator('#lr-aviso')).toHaveText('Caio saiu desta rodada.');
  const antes = await page.evaluate(() => Store.state.xp);
  await page.getByRole('button', { name: /Travei/ }).click();
  await expect(page.locator('#lr-fim-titulo')).toHaveText('Beto venceu a partida!');
  await expect(page.locator('#lr-dava li')).toHaveCount(8);
  expect(await page.evaluate(() => Store.state.xp)).toBe(antes + 12);
  expect(await page.evaluate(() => window.__capyGameCelebra.instalado)).toBe(true);
  expect(erros).toEqual([]);
});

test('o tempo acaba, a pausa segura o tempo, e quem trava sai', async ({ page }) => {
  await page.clock.install();
  await abrir(page, { cats: ['animals'], alvo: 1, seg: 10, som: false, nomes: ['Ana', 'Beto'] });
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await page.getByRole('button', { name: /Valendo/ }).click();
  await page.clock.runFor(4000);
  await expect(page.locator('#lr-numero')).toHaveText('6');
  await page.getByRole('button', { name: /Pausar/ }).click();
  await page.clock.runFor(20000);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.locator('#lr-numero')).toHaveText('6');
  await letra(page, 'A').click();
  await expect(page.locator('#lr-numero')).toHaveText('10');
  await page.clock.runFor(10500);
  await expect(page.locator('#lr-fim-titulo')).toHaveText('Ana venceu a partida!');
});

test('contra a Yara: a palavra é conferida, a dúvida para o tempo e ela responde', async ({ page }) => {
  const erros = await abrir(page, { modo: 'yara', cats: ['past'], alvo: 1, seg: 0, nivel: 'fera', som: false });
  await page.getByRole('button', { name: 'Jogar', exact: true }).click();
  await page.getByRole('button', { name: /Você começa/ }).click();
  const inp = page.getByLabel('Sua palavra em inglês'), aviso = page.locator('#lr-aviso');
  await letra(page, 'B').click();
  await expect(inp).toHaveValue('b');
  await inp.fill('buyed');
  await page.keyboard.press('Enter');
  await expect(page.locator('#lr-duvida')).toContainText('Não conheço “buyed”');
  await page.getByRole('button', { name: 'Vou trocar' }).click();
  await inp.fill('bought');
  await page.getByRole('button', { name: 'Dizer' }).click();
  await expect(aviso).toContainText(/Você: bought · comprou|A Yara está pensando/);
  await expect(page.getByRole('button', { name: 'B, já usada' })).toBeVisible();
  await expect(aviso).toContainText(/^Yara: .+ · .+/, { timeout: 6000 });
  await expect(page.locator('#lr-vez')).toHaveText('Sua vez');
  await expect(page.locator('.lr-letra--usada')).toHaveCount(2);
  await inp.fill('bought');
  await page.keyboard.press('Enter');
  await expect(aviso).toContainText('já foi dita');
  await page.getByRole('button', { name: /Travei/ }).click();
  await expect(page.locator('#lr-fim-titulo')).toHaveText('Yara venceu a partida!');
  await expect(page.locator('#lr-ditas')).toContainText('bought');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(erros).toEqual([]);
});
