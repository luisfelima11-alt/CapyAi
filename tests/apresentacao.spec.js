// Página /apresentacao (08/dez/2026): abre pela rota curta, mostra os preços
// que vêm do admin e o botão leva ao WhatsApp com a mensagem pronta.
const { test, expect, devices } = require('playwright/test');

const PRECOS = { paginas: {
  precos: { titulo: 'Preços', blocos: [{ titulo: 'Individual', itens: ['2 aulas por semana: R$ 450 (o mais escolhido)', 'Aula experimental: grátis'] }] },
  contratos: { titulo: 'Contratos', blocos: [{ titulo: 'Fidelidade', itens: ['1º mês sem fidelidade', 'O texto final passa por um advogado'] }] },
} };

for (const [nome, opts] of [['celular', (({ defaultBrowserType, ...d }) => ({ ...d, deviceScaleFactor: 1 }))(devices['iPhone 13'])], ['computador', { viewport: { width: 1280, height: 800 } }]]) {
  test.describe(nome, () => {
    test.use(opts);
    test('apresentação: rota curta, preços do admin, WhatsApp e nada de recado interno', async ({ page }) => {
      await page.route('**/api/apresentacao', r => r.fulfill({ json: PRECOS }));
      const erros = [];
      page.on('pageerror', e => erros.push(e.message));
      await page.goto('/apresentacao');
      await expect(page.locator('h1')).toContainText('Inglês montado');
      await expect(page.locator('#precos-blocos')).toContainText('R$ 450');
      await expect(page.locator('#precos-blocos .destaque')).toContainText('o mais escolhido');
      await expect(page.locator('#condicoes-blocos')).toContainText('1º mês sem fidelidade');
      await expect(page.locator('#condicoes-blocos')).not.toContainText('advogado');
      await expect(page.locator('#como-funciona')).toContainText('A Yara entre as aulas');
      await expect(page.locator('#professor')).toBeHidden();
      const href = await page.locator('.fechamento [data-whatsapp]').getAttribute('href');
      expect(href).toMatch(/^https:\/\/wa\.me\/5567998667499\?text=/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
      await expect(page.locator('body')).not.toContainText(/gram[aá]tica|grammar/i);
      expect(erros).toEqual([]);
    });

    test('apresentação: se a API falhar, mostra os preços padrão', async ({ page }) => {
      await page.route('**/api/apresentacao', r => r.fulfill({ status: 500, json: {} }));
      await page.goto('/apresentacao');
      await expect(page.locator('#precos-blocos')).toContainText('R$ 400');
    });
  });
}
