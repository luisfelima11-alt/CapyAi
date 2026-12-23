// Typing PT → EN com verbo "To …" (auditoria das lições 51 a 80, dez/2026).
// Na lição 71 (Dia 2 = Typing), 14 dos 30 itens são "To …". O aluno via
// "Perdoar", digitava "forgive" e levava erro: o checkTyping comparava com
// "to forgive" e a distância 3 passava da tolerância 2.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-typing-to', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

async function abrirDia2Licao71(page) {
  await page.addInitScript(aluna => {
    if (sessionStorage.getItem('__preparado')) return;
    sessionStorage.setItem('__preparado', '1');
    localStorage.setItem('capyPlacementDone', '1');
    localStorage.setItem('capySession', JSON.stringify(aluna));
  }, ALUNA);
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (caminho === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    return route.fulfill({ status: 200, json: {} });
  });
  await page.goto('/lessons.html?lesson=71&mini=2&guided=1');   // 71 % 3 = 2 → typing
  await expect(page.locator('#type-input')).toBeVisible();
}

// Põe "To forgive" na tela (o Dia 2 sorteia 15 dos 30 cartões).
const mostrar = (page, en) => page.evaluate(en => {
  const vocab = typingVocab();
  let i = vocab.findIndex(c => c.en === en);
  if (i < 0) { vocab[0] = currentLesson.vocab.find(c => c.en === en); i = 0; }
  typeMode = 'pt-to-en'; typeIdx = i; typeChecked = false; typeDone = false;
  renderTyping();
  return vocab[i].pt;
}, en);

for (const digitado of ['forgive', 'to forgive', 'To Forgive']) {
  test(`Dia 2 da lição 71: "Perdoar" → "${digitado}" conta como certo`, async ({ page }) => {
    await abrirDia2Licao71(page);
    expect(await mostrar(page, 'To forgive')).toBe('Perdoar');
    await page.fill('#type-input', digitado);
    await page.press('#type-input', 'Enter');
    await expect(page.locator('#type-feedback')).toHaveText('✅ Isso!');
    expect(await page.evaluate(() => typeScore)).toBe(1);
  });
}

test('Dia 2 da lição 71: o verbo errado continua errado e a resposta mostra o "to"', async ({ page }) => {
  await abrirDia2Licao71(page);
  await mostrar(page, 'To forgive');
  await page.fill('#type-input', 'forget');
  await page.press('#type-input', 'Enter');
  await expect(page.locator('#type-feedback')).toHaveText('💡 Quase — a resposta é To forgive');
  expect(await page.evaluate(() => typeScore)).toBe(0);
});

test('Dia 2 da lição 71: "to" sozinho na frente de outra palavra não engana', async ({ page }) => {
  await abrirDia2Licao71(page);
  await mostrar(page, 'Friendship');
  await page.fill('#type-input', 'to friendship');
  await page.press('#type-input', 'Enter');
  // "to friendship" está a 3 letras de "friendship" (tolerância 2): continua errado.
  await expect(page.locator('#type-feedback')).toContainText('💡 Quase');
});
