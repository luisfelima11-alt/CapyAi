const { test, expect, devices } = require('playwright/test');

const catalog = '/5_Game_Pavilion_Forest_Edition.html';
const legacyCatalog = '/9_Game_Pavilion_Yaras_Expedition.html';
const tiles = '#games-grid > button';

test('catálogo: busca, filtro, estado vazio e restauração', async ({ page }) => {
  await page.goto(catalog);
  await expect(page.getByRole('heading', { name: 'Arcade da Yara' })).toBeVisible();
  await expect(page.locator(tiles)).toHaveCount(25);
  const search = page.getByRole('searchbox', { name: 'Buscar jogo' });
  await search.fill('preposicao');
  await expect(page.locator(tiles + ':visible')).toHaveCount(1);
  await expect(page.locator(tiles + ':visible')).toContainText('Preposition Picnic');
  await page.locator('#filter-bar [data-filter="arcade"]').click();
  await expect(page.getByText('Nenhum jogo encontrado')).toBeVisible();
  await page.locator('#clear-game-search').click();
  await expect(search).toBeFocused();
  await expect(page.getByRole('button', { name: 'Todos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(tiles + ':visible')).toHaveCount(25);
  await expect(page.locator('#daily-mission-title')).toHaveText(/^Missão de hoje: /);
  await expect(page.locator('#badge-vault > div').first()).toBeVisible();
});

test('entrada antiga mantém seu catálogo e filtros', async ({ page }) => {
  await page.goto(legacyCatalog);
  await expect(page.locator(tiles)).toHaveCount(18);
  await page.locator('#filter-bar [data-filter="math"]').click();
  await expect(page.locator(tiles + ':visible')).toHaveCount(2);
  await expect(page.locator('.arc-count')).toHaveText('2 jogos');
});

test.describe('Arcade em tela de celular', () => {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices['iPhone 13'];
  test.use({ viewport, deviceScaleFactor, isMobile, hasTouch, userAgent });
  test('abre Word Match pelo catálogo e carrega o tema', async ({ page }) => {
    await page.goto(catalog);
    await expect(page.locator('.arc-hero img')).toHaveCount(0);
    const level = page.locator('.arc-hero #stat-level-badge');
    await expect(level).toBeVisible();
    await expect(level).toHaveText(/^Nível \d+/);
    expect(await page.locator('.arc-hero').evaluate(hero =>
      hero.getBoundingClientRect().right <= document.documentElement.clientWidth &&
      hero.getBoundingClientRect().left >= 0)).toBe(true);
    const match = page.getByRole('button', { name: /Word Match/ });
    await expect(match).toBeVisible();
    await expect(page.locator('#games-grid')).toHaveCSS('display', 'grid');
    await match.click();
    await expect(page).toHaveURL(/word_match_game\.html/);
    await expect(page.getByRole('heading', { name: /Word Match/ })).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 14, 33)');
  });
});
