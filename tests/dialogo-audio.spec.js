// "Ouvir o diálogo" nas aulas do molde novo (Agro, GPS Tronic...). As aulas sem
// arquivo gravado (GPS 15 a 27; Agro 11 a 15 até 21/nov, quando foram gravadas)
// apontavam para mp3 que não existem:
// dava 404 e o plano B falava cada frase duas vezes e andava a fila por tempo
// fixo (16/nov/2026). Agora cada fala sai uma vez, na ordem, uma depois da outra,
// na voz do personagem; quem tem arquivo gravado continua tocando o arquivo.
const { test, expect } = require('playwright/test');

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

async function abrir(page, pagina) {
  const pedidosMp3 = [];
  await page.addInitScript(a => localStorage.setItem('capySession', JSON.stringify(a)), ALUNA);
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (caminho === '/api/auth/session') return route.fulfill({ status: 200, json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    return route.fulfill({ status: 200, json: {} });
  });
  await page.route('**/assets/audio/**', route => { pedidosMp3.push(new URL(route.request().url()).pathname); return route.fulfill({ status: 404, body: '' }); });
  await page.goto('/' + pagina);
  await page.waitForFunction(() => typeof dlgTocarTudo === 'function' && typeof window.speakEnEnd === 'function');
  // Voz dublê: cada fala leva 40 ms e registra começo e fim.
  await page.evaluate(() => {
    window.__falas = [];
    window.speakEnStop = () => { window.__parou = (window.__parou || 0) + 1; };
    window.speakEnEnd = (t, o) => new Promise(fim => {
      const f = { t: String(t), voice: o && o.voice, mp3: o && o.mp3, de: performance.now(), ate: null };
      window.__falas.push(f);
      setTimeout(() => { f.ate = performance.now(); fim(true); }, 40);
    });
  });
  return pedidosMp3;
}

test('aula sem arquivo gravado: cada fala uma vez, em ordem, na voz do personagem, sem pedir mp3', async ({ page }) => {
  const pedidosMp3 = await abrir(page, 'gpstronic_aula_20.html');
  const esperadas = await page.evaluate(() => DIALOGO.filter(l => !l.extra).map(l => ({ t: l.en, voz: l.voz, mp3: l.mp3 })));
  expect(esperadas.length).toBeGreaterThan(5);
  expect(esperadas.every(l => !l.mp3 && l.voz)).toBe(true);

  await page.evaluate(() => { dlgTocarTudo(); });
  await page.waitForFunction(n => window.__falas.length === n && window.__falas[n - 1].ate, esperadas.length);
  await page.waitForTimeout(200);
  const falas = await page.evaluate(() => window.__falas);
  expect(falas.map(f => f.t)).toEqual(esperadas.map(l => l.t));            // uma vez cada, na ordem
  expect(falas.map(f => f.voice)).toEqual(esperadas.map(l => l.voz));
  expect(new Set(falas.map(f => f.voice)).size).toBe(2);                    // duas vozes
  for (let i = 1; i < falas.length; i++) expect(falas[i].de).toBeGreaterThanOrEqual(falas[i - 1].ate);   // sem atropelo
  expect(pedidosMp3).toEqual([]);
  await expect(page.locator('#dlg-play-txt')).toHaveText('Ouvir o diálogo');   // voltou ao começo
});

test('"Parar" interrompe a fila', async ({ page }) => {
  await abrir(page, 'gpstronic_aula_20.html');
  // Falas lentas aqui (1 s): com 40 ms a fila podia acabar antes de o teste ver a
  // 2ª fala numa máquina carregada (a CI pulava o "=== 2" e esperava para sempre).
  await page.evaluate(() => {
    window.speakEnEnd = (t, o) => new Promise(fim => { window.__falas.push({ t: String(t) }); setTimeout(() => fim(true), 1000); });
  });
  await page.evaluate(() => { dlgTocarTudo(); });
  await page.waitForFunction(() => window.__falas.length >= 1);
  await page.evaluate(() => { dlgTocarTudo(); });      // o mesmo botão para
  const naHora = await page.evaluate(() => window.__falas.length);
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => window.__falas.length)).toBe(naHora);   // nenhuma fala nova depois do Parar
  expect(await page.evaluate(() => window.__parou)).toBeGreaterThan(0);
  await expect(page.locator('#dlg-play-txt')).toHaveText('Ouvir o diálogo');
});

test('tocar uma fala só: uma chamada, na voz de quem fala', async ({ page }) => {
  await abrir(page, 'gpstronic_aula_20.html');
  await page.evaluate(() => { dlgTocarUma(1); });
  await page.waitForTimeout(200);
  const falas = await page.evaluate(() => window.__falas);
  expect(falas.length).toBe(1);
  expect(falas[0].t).toBe(await page.evaluate(() => DIALOGO[1].en));
  expect(falas[0].voice).toBe(await page.evaluate(() => DIALOGO[1].voz));
});

// Agro 11 a 15 deixaram o arquivo em 12/dez/2026: falam ao vivo pela ElevenLabs
// ("audio": "elevenlabs" no dialogo.json). A 10 é a última com arquivo gravado.
for (const [pagina, pasta] of [['agro_aula_05.html', 'agro05'], ['agro_aula_10.html', 'agro10']]) {
  test(`aula com arquivo gravado continua tocando o arquivo (${pagina})`, async ({ page }) => {
    await abrir(page, pagina);
    await page.evaluate(() => { dlgTocarUma(0); });
    await page.waitForTimeout(150);
    const falas = await page.evaluate(() => window.__falas);
    expect(falas.length).toBe(1);
    expect(falas[0].mp3).toBe(`/assets/audio/${pasta}/s01.mp3`);
  });
}

test('Agro 11 a 15 (ElevenLabs ao vivo): cada fala na voz do personagem, sem pedir mp3', async ({ page }) => {
  const pedidosMp3 = await abrir(page, 'agro_aula_12.html');
  const esperadas = await page.evaluate(() => DIALOGO.filter(l => !l.extra).map(l => ({ t: l.en, voz: l.voz, mp3: l.mp3 })));
  expect(esperadas.every(l => !l.mp3 && l.voz)).toBe(true);
  await page.evaluate(() => { dlgTocarUma(0); });
  await page.waitForTimeout(150);
  const falas = await page.evaluate(() => window.__falas);
  expect(falas.length).toBe(1);
  expect(falas[0].voice).toBe(esperadas[0].voz);
  expect(falas[0].mp3).toBeUndefined();
  expect(pedidosMp3).toEqual([]);
});

test('Intermediate 22 (16/dez): sem arquivo gravado, cada fala na voz do personagem pela ElevenLabs', async ({ page }) => {
  const pedidosMp3 = await abrir(page, 'intermediate_aula_22.html');
  const esperadas = await page.evaluate(() => DIALOGO.filter(l => !l.extra).map(l => ({ t: l.en, voz: l.voz })));
  expect(esperadas.length).toBe(12);
  await page.evaluate(() => { dlgTocarTudo(); });
  await page.waitForFunction(n => window.__falas.length === n && window.__falas[n - 1].ate, esperadas.length);
  const falas = await page.evaluate(() => window.__falas);
  expect(falas.map(f => f.t)).toEqual(esperadas.map(l => l.t));
  expect(falas.map(f => f.voice)).toEqual(esperadas.map(l => l.voz));
  expect(new Set(falas.map(f => f.voice))).toEqual(new Set(['onyx', 'nova']));
  expect(falas.every(f => !f.mp3)).toBe(true);
  expect(pedidosMp3).toEqual([]);
});

// ── Francês: o Dialogue abre só em francês (pedido do Luis, 19/dez/2026) ──
// "ver tradução" abre uma fala, "Mostrar tradução" abre e fecha todas, e o 🔊
// continua falando o francês. Num celular (390×844, toque).

async function abrirFr(page, pagina) {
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

test.describe('francês no celular: tradução do diálogo por toque', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  for (const aula of ['fr_aula_01.html', 'fr_aula_12.html']) {
  test(`${aula}: o diálogo abre só em francês e a tradução sai por toque`, async ({ page }) => {
    await abrirFr(page, aula);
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
});
