// Página /apresentacao: abre pela rota curta, mostra os preços que vêm do
// admin e o botão leva ao WhatsApp com a mensagem pronta.
// 20/dez/2026: os planos são telas clicáveis (#planos → #<plano> → valores).
const { test, expect, devices } = require('playwright/test');

const PRECOS = { paginas: {
  precos: { titulo: 'Preços', blocos: [
    { titulo: 'Do Zero à Fluência', texto: 'O curso completo.', itens: ['Trilha montada para você'] },
    { titulo: 'Do Zero à Fluência · Individual', itens: ['2 aulas por semana: R$ 450 (o mais escolhido)', 'Aula experimental: grátis'] },
    { titulo: 'Do Zero à Fluência · Grupo', itens: ['Dupla: R$ 310'] },
    { titulo: 'Fale Sem Medo', texto: 'Só conversação.', itens: ['Conversa a aula inteira'] },
    { titulo: 'Fale Sem Medo · Individual', itens: ['2 aulas por semana: R$ 330'] },
    { titulo: 'Fale Sem Medo · Grupo', itens: ['Dupla: R$ 250', 'Trio: R$ 205'] },
    { titulo: 'Como é a aula em grupo', itens: ['Turma pequena: de 2 a 4 pessoas', 'Faltou? 1 vez por mês, 30 minutos de reposição grátis no fim de semana'] },
    { titulo: 'Empresa', texto: 'Por hora da turma.' },
  ] },
  contratos: { titulo: 'Contratos', blocos: [{ titulo: 'Fidelidade', itens: ['1º mês sem fidelidade', 'O texto final passa por um advogado'] }] },
} };

for (const [nome, opts] of [['celular', (({ defaultBrowserType, ...d }) => ({ ...d, deviceScaleFactor: 1 }))(devices['iPhone 13'])], ['computador', { viewport: { width: 1280, height: 800 } }]]) {
  test.describe(nome, () => {
    test.use(opts);
    test('apresentação: planos em telas, preços do admin, regras do grupo, voltar e WhatsApp', async ({ page }) => {
      await page.route('**/api/apresentacao', r => r.fulfill({ json: PRECOS }));
      const erros = [];
      page.on('pageerror', e => erros.push(e.message));
      await page.goto('/apresentacao');
      await expect(page.locator('h1')).toContainText('Inglês montado');
      await expect(page.locator('#condicoes-blocos')).toContainText('1º mês sem fidelidade');
      await expect(page.locator('#condicoes-blocos')).not.toContainText('advogado');
      await expect(page.locator('#como-funciona')).toContainText('A Yara entre as aulas');
      await expect(page.locator('#professor')).toBeHidden();

      // 1. Os dois planos.
      await page.getByRole('link', { name: 'Ver os planos' }).click();
      await expect(page).toHaveURL(/#planos$/);
      await expect(page.locator('#planos-palco')).toContainText('Do Zero à Fluência');
      await expect(page.locator('#planos-palco')).toContainText('Por hora da turma');

      // 2. Um plano: o que inclui e os dois formatos. O resto da página some.
      await page.locator('#planos-palco').getByRole('button', { name: /Fale Sem Medo/ }).click();
      await expect(page).toHaveURL(/#fale-sem-medo$/);
      await expect(page.locator('#planos-palco')).toContainText('Conversa a aula inteira');
      await expect(page.locator('#como-funciona')).toBeHidden();

      // 3. Em grupo: valores por pessoa e como é a aula em grupo.
      await page.locator('#planos-palco').getByRole('button', { name: /Em grupo/ }).click();
      await expect(page).toHaveURL(/#fale-sem-medo-grupo$/);
      const palco = page.locator('#planos-palco');
      await expect(palco).toContainText('R$ 250');
      await expect(palco).toContainText('Como é a aula em grupo');
      await expect(palco).toContainText('30 minutos de reposição');
      const href = await palco.locator('a.btn-rosa').getAttribute('href');
      expect(href).toMatch(/^https:\/\/wa\.me\/5567998667499\?text=.*Fale%20Sem%20Medo/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);

      // Pular para o individual e voltar com o botão, com Esc e com o navegador.
      await palco.getByRole('button', { name: 'Ver individual' }).click();
      await expect(page).toHaveURL(/#fale-sem-medo-individual$/);
      await expect(palco).toContainText('R$ 330');
      await expect(palco.locator('.destaque')).toHaveCount(0);
      await palco.getByRole('button', { name: '← Voltar' }).click();
      await expect(page).toHaveURL(/#fale-sem-medo$/);
      await page.keyboard.press('Escape');
      await expect(page).toHaveURL(/#planos$/);
      await expect(page.locator('#como-funciona')).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/#fale-sem-medo$/);

      // Esc na hora em que o endereço muda, antes de a tela trocar: volta mais um nível.
      await page.goto('/apresentacao#fale-sem-medo-grupo');
      await expect(palco).toContainText('Como é a aula em grupo');
      await page.evaluate(() => {
        document.querySelector('#planos-palco .voltar').click();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      await expect(page).toHaveURL(/#planos$/);

      await expect(page.locator('body')).not.toContainText(/gram[aá]tica|grammar/i);
      expect(erros).toEqual([]);
    });

    test('apresentação: link direto para uma tela; se a API falhar, valem os preços padrão', async ({ page }) => {
      await page.route('**/api/apresentacao', r => r.fulfill({ status: 500, json: {} }));
      await page.goto('/apresentacao#do-zero-a-fluencia-individual');
      const palco = page.locator('#planos-palco');
      await expect(palco).toContainText('R$ 400');
      await expect(palco.locator('.destaque')).toContainText('o mais escolhido');
      await page.goto('/apresentacao#fale-sem-medo-grupo');
      await expect(palco).toContainText('R$ 240');
      await expect(palco).toContainText('aula avulsa de R$ 50');
    });
  });
}
