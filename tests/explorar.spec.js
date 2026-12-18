// Explorar B "por objetivo" (16/dez/2026): objetivos, caminho, ficha, sorteio e A a Z.
// As rotas /api são dubladas; a página não chama IA.
const { test, expect } = require('playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function abrir(page, { reduzir = false } = {}) {
  const chamadas = [];
  await page.route('**/api/**', route => {
    chamadas.push(new URL(route.request().url()).pathname);
    const p = new URL(route.request().url()).pathname;
    if (p === '/api/auth/session') return route.fulfill({ json: { ok: true, user: { id: 'u1', name: 'Bia', role: 'student' }, csrfToken: 'c' } });
    return route.fulfill({ json: {} });
  });
  if (reduzir) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/explorar.html');
  await page.waitForFunction(() => window.CapyExplorar);
  return chamadas;
}

test('objetivo abre o caminho; a ficha mostra tempo, plano e leva ao recurso', async ({ page }) => {
  const chamadas = await abrir(page);
  await expect(page.locator('.ex-obj')).toHaveCount(6);
  await expect(page.locator('#ex-caminho')).toBeHidden();
  await page.getByRole('button', { name: /Falar sem travar/ }).tap();
  await expect(page.locator('#ex-caminho')).toBeVisible();
  await expect(page.getByRole('button', { name: /Falar sem travar/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#ex-passos .ex-item')).toHaveCount(4);
  await expect(page.locator('#ex-passos .ex-item').first()).toContainText('COMECE POR AQUI');

  await page.locator('#ex-passos .ex-item', { hasText: 'Pronúncia' }).tap();
  await expect(page.locator('#ex-ficha')).toBeVisible();
  await expect(page.locator('#ex-f-nome')).toHaveText('Pronúncia');
  await expect(page.locator('#ex-f-plano')).toHaveText('Grátis');
  await expect(page.locator('#ex-f-passos li')).toHaveCount(3);
  await expect(page.locator('#ex-f-ir')).toHaveText('Experimentar agora');
  await page.locator('#ex-f-ir').tap();
  await page.waitForURL(/\/pronun_practice\.html$/);
  expect(chamadas).not.toContain('/api/chat');

  // Volta: o objetivo fica lembrado e o recurso ganha o check.
  await page.goto('/explorar.html');
  await expect(page.locator('#ex-caminho')).toBeVisible();
  await expect(page.locator('#ex-passos .ex-passo.feito')).toHaveCount(1);
  await page.locator('#ex-passos .ex-item', { hasText: 'Pronúncia' }).tap();
  await expect(page.locator('#ex-f-ir')).toHaveText('Abrir de novo');
  await page.keyboard.press('Escape');
  await expect(page.locator('#ex-ficha')).toBeHidden();
});

test('sortear abre a ficha de um recurso', async ({ page }) => {
  await abrir(page, { reduzir: true });
  await page.locator('#ex-sortear').tap();
  await expect(page.locator('#ex-ficha')).toBeVisible();
  const nome = await page.locator('#ex-f-nome').textContent();
  const nomes = await page.evaluate(() => window.CapyExplorar.RECURSOS.map(r => r.nome));
  expect(nomes).toContain(nome);
  await page.locator('#ex-f-fechar').tap();
  await expect(page.locator('#ex-ficha')).toBeHidden();
});

test('A a Z lista todos os recursos e a aba Explorar fica ativa; sem rolagem lateral', async ({ page }) => {
  await abrir(page);
  const total = await page.evaluate(() => window.CapyExplorar.RECURSOS.length);
  await expect(page.locator('#ex-todos a')).toHaveCount(total);
  await expect(page.locator('#mobile-nav-placeholder button', { hasText: 'Explorar' })).toHaveClass(/lg-ativo/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.locator('body')).not.toContainText(/gram[aá]tica|grammar/i);
});
