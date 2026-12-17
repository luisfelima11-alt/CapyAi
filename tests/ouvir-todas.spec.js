// "Ouvir todas as palavras" e "Ouvir todos os verbos" (vocab-focus.js, 14/dez/2026):
// um botão em cima do vocabulário toca cada palavra uma vez, em ordem, uma depois da
// outra, na voz da aula (speakEnEnd: ElevenLabs pelo /api/tts). O mesmo botão para.
// E os jogos falam pela CapyVoz (voz-capy.js), que pede o áudio ao /api/tts.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

async function abrir(page, pagina) {
  const pedidosTts = [];
  await page.addInitScript(a => localStorage.setItem('capySession', JSON.stringify(a)), ALUNA);
  await page.route('**/api/**', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/tts') { pedidosTts.push(url.search); return route.fulfill({ status: 503, json: { error: 'tts_unavailable' } }); }
    if (url.pathname === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (url.pathname === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    return route.fulfill({ status: 200, json: {} });
  });
  await page.goto('/' + pagina);
  return pedidosTts;
}

// Voz dublê: cada fala leva `ms` e registra começo e fim.
async function vozDuble(page, ms) {
  await page.evaluate(ms => {
    window.__falas = [];
    window.__parou = 0;
    window.speakEnStop = () => { window.__parou++; (window.__encerra || []).forEach(f => f(false)); window.__encerra = []; };
    window.speakEnEnd = t => new Promise(fim => {
      const f = { t: String(t), de: performance.now(), ate: null };
      window.__falas.push(f);
      (window.__encerra = window.__encerra || []).push(fim);
      setTimeout(() => { f.ate = performance.now(); fim(true); }, ms);
    });
  }, ms);
}

test('vocabulário: cada palavra uma vez, em ordem, sem atropelo, e o botão volta ao fim', async ({ page }) => {
  await abrir(page, 'gpstronic_aula_05.html');
  const botao = page.locator('.vf-todas[data-tipo="vocab"]');
  await expect(botao).toHaveText('🔊 Ouvir todas as palavras');
  await vozDuble(page, 30);
  const esperadas = await page.evaluate(() => VOCAB_DATA.map(v => String(v.en).replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()));
  expect(esperadas.length).toBeGreaterThan(5);

  await botao.evaluate(b => b.click());
  await expect(botao).toHaveText('⏹ Parar');
  await page.waitForFunction(n => window.__falas.length === n && window.__falas[n - 1].ate, esperadas.length, { timeout: 20000 });
  const falas = await page.evaluate(() => window.__falas);
  expect(falas.map(f => f.t)).toEqual(esperadas);
  for (let i = 1; i < falas.length; i++) expect(falas[i].de).toBeGreaterThanOrEqual(falas[i - 1].ate);
  await expect(botao).toHaveText('🔊 Ouvir todas as palavras');
  expect(await page.locator('.vf-tocando').count()).toBe(0);
});

test('vocabulário: o mesmo botão para a sequência', async ({ page }) => {
  await abrir(page, 'gpstronic_aula_05.html');
  const botao = page.locator('.vf-todas[data-tipo="vocab"]');
  await expect(botao).toHaveCount(1);
  await vozDuble(page, 1000);
  await botao.evaluate(b => b.click());
  await page.waitForFunction(() => window.__falas.length >= 1);
  await botao.evaluate(b => b.click());
  const naHora = await page.evaluate(() => window.__falas.length);
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => window.__falas.length)).toBe(naHora);
  expect(await page.evaluate(() => window.__parou)).toBeGreaterThan(0);
  await expect(botao).toHaveText('🔊 Ouvir todas as palavras');
});

test('verbos: lê o verbo em minúsculas e as formas da tabela', async ({ page }) => {
  await abrir(page, 'gpstronic_aula_05.html');
  const botao = page.locator('.vf-todas[data-tipo="verbos"]');
  await expect(botao).toHaveText('🔊 Ouvir todos os verbos');
  await vozDuble(page, 20);
  const esperadas = await page.evaluate(() => VERBS_DATA.map(v => [String(v.verb).toLowerCase(), ...v.forms.map(f => f.form)].join('. ') + '.'));
  await botao.evaluate(b => b.click());
  await page.waitForFunction(n => window.__falas.length === n && window.__falas[n - 1].ate, esperadas.length, { timeout: 20000 });
  expect(await page.evaluate(() => window.__falas.map(f => f.t))).toEqual(esperadas);
});

test('jogo: a fala sai pelo /api/tts (voz da Capy), e cai na voz do navegador se ele falhar', async ({ page }) => {
  const pedidosTts = await abrir(page, 'word_match_game.html');
  await page.waitForFunction(() => window.CapyVoz && typeof speakEnglish === 'function');
  await page.evaluate(() => {
    window.__navegador = [];
    speechSynthesis.speak = u => { window.__navegador.push(u.text); setTimeout(() => u.onend && u.onend(), 5); };
  });
  // O jogo já fala a primeira carta ao abrir: espera ela passar e zera as listas.
  await page.waitForTimeout(800);
  pedidosTts.length = 0;
  await page.evaluate(() => { window.__navegador = []; speakEnglish('apple'); });
  await page.waitForFunction(() => window.__navegador.includes('apple'));
  expect(pedidosTts).toEqual(['?text=apple&voice=nova']);
  expect(await page.evaluate(() => window.__navegador)).toEqual(['apple']);
});

// Curso de francês (14/dez/2026): o mesmo botão nas aulas fr_aula_XX, falando pela
// voz francesa (speakFrEnd do tts-fr.js), e o 🔊 de cada palavra pede o áudio no
// endereço novo da voz francesa nativa (vz=fr2).
async function vozDubleFr(page, ms) {
  await page.evaluate(ms => {
    window.__falas = [];
    window.speakFrStop = () => { (window.__encerra || []).forEach(f => f(false)); window.__encerra = []; };
    window.speakFrEnd = t => new Promise(fim => {
      const f = { t: String(t), de: performance.now(), ate: null };
      window.__falas.push(f);
      (window.__encerra = window.__encerra || []).push(fim);
      setTimeout(() => { f.ate = performance.now(); fim(true); }, ms);
    });
  }, ms);
}

test('francês: ouvir todas as palavras e todos os verbos na voz francesa', async ({ page }) => {
  await abrir(page, 'fr_aula_01.html');
  const vocab = page.locator('.vf-todas[data-tipo="vocab"]');
  const verbos = page.locator('.vf-todas[data-tipo="verbos"]');
  await expect(vocab).toHaveText('🔊 Ouvir todas as palavras');
  await expect(verbos).toHaveText('🔊 Ouvir todos os verbos');
  await vozDubleFr(page, 20);
  const n = await page.evaluate(() => VOCAB_DATA.length);
  expect(n).toBeGreaterThan(5);
  await vocab.evaluate(b => b.click());
  await page.waitForFunction(n => window.__falas.length === n && window.__falas[n - 1].ate, n, { timeout: 20000 });
  await expect(vocab).toHaveText('🔊 Ouvir todas as palavras');

  const esperadas = await page.evaluate(() => VERBS_DATA.map(v =>
    [String(v.verb).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase(), ...v.forms.map(f => f.form.replace(/\s*\/\s*/g, ', '))].join('. ') + '.'));
  await page.evaluate(() => { window.__falas = []; });
  await verbos.evaluate(b => b.click());
  await page.waitForFunction(n => window.__falas.length === n && window.__falas[n - 1].ate, esperadas.length, { timeout: 20000 });
  expect(await page.evaluate(() => window.__falas.map(f => f.t))).toEqual(esperadas);
});

test('francês: o 🔊 da palavra pede a voz francesa no endereço novo', async ({ page }) => {
  const pedidos = await abrir(page, 'fr_aula_01.html');
  await page.locator('#vocab-grid button[title="Ouvir pronúncia"]').first().evaluate(b => b.click());
  await expect.poll(() => pedidos.length).toBeGreaterThan(0);
  expect(pedidos[0]).toContain('lang=fr');
  expect(pedidos[0]).toContain('vz=fr2');
});
