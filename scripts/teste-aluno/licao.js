// Parte 2 do roteiro: com a aluna já logada (estado.json), faz o Dia 1 da
// lição 1 na trilha até o fim, volta, atualiza e confere a sessão.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://127.0.0.1:8792';
const OUT = process.argv[3] || path.join(__dirname, 'prints');
let passo = Number(process.argv[4] || 20);
const resultados = [];
let problemas = [];

(async () => {
  const browser = await chromium.launch();
  const { defaultBrowserType, ...iphone } = devices['iPhone 13'];
  const ctx = await browser.newContext({ ...iphone, locale: 'pt-BR', storageState: path.join(OUT, 'estado.json') });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problemas.push(`console: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', e => problemas.push(`pageerror: ${String(e.message).slice(0, 300)}`));
  page.on('response', r => {
    const u = new URL(r.url());
    if (u.origin !== new URL(BASE).origin) return;
    const s = r.status();
    // Sem OPENAI_API_KEY a IA e a voz respondem 503: é o ambiente, não o site.
    if (s === 503 && /^\/api\/(tts|lesson-quiz|lesson-chat|chat|quiz)$/.test(u.pathname)) return;
    if (s >= 400) problemas.push(`HTTP ${s} ${r.request().method()} ${u.pathname}`);
  });

  async function etapa(nome, fn) {
    passo += 1; problemas = [];
    const arquivo = `${String(passo).padStart(2, '0')}-${nome.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
    let erro = null;
    try { await fn(); } catch (e) { erro = String(e.message).split('\n')[0].slice(0, 300); }
    await page.waitForTimeout(600);
    try { await page.screenshot({ path: path.join(OUT, arquivo) }); } catch {}
    const r = { passo, nome, ok: !erro && problemas.length === 0, erro, problemas: [...new Set(problemas)], url: page.url().replace(BASE, ''), print: arquivo };
    resultados.push(r);
    console.log(`${r.ok ? '✅' : '❌'} ${passo}. ${nome} — ${r.url}${erro ? '\n   ERRO: ' + erro : ''}${r.problemas.map(p => '\n   ' + p).join('')}`);
  }
  const tocar = async loc => { await loc.scrollIntoViewIfNeeded(); await loc.tap(); };

  await etapa('trilha: tocar no Dia 1', async () => {
    await page.goto(BASE + '/learn.html', { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const link = page.locator('a[href*="lessons.html"][href*="mini=1"], [data-capy-href*="lessons.html"][data-capy-href*="mini=1"]').first();
    if (await link.count()) await tocar(link);
    else await page.goto(BASE + '/lessons.html?lesson=1&mini=1&guided=1');
    await page.waitForURL(/lessons\.html/);
    await page.waitForTimeout(1500);
  });
  await etapa('passo 1: ouvir e escolher (15 palavras)', async () => {
    for (let i = 0; i < 40; i++) {
      const certa = page.locator('#listen-opts button[onclick*="true"]:not([disabled])').first();
      if (await certa.count()) { await tocar(certa); await page.waitForTimeout(1800); continue; }
      if (!(await page.locator('#listen-opts').count())) break;
      await page.waitForTimeout(500);
    }
  });
  await etapa('fim do passo 1: continuar na trilha', async () => {
    await tocar(page.getByRole('button', { name: /Continuar na trilha/ }).first());
    await page.waitForTimeout(1500);
  });
  await etapa('passo 2: responder', async () => {
    // Quiz: a certa é o botão cujo answerQuiz(this,'opção','resposta') tem as duas iguais.
    let semBotao = 0;
    for (let i = 0; i < 60 && semBotao < 12; i++) {
      if (await page.getByRole('button', { name: /Continuar na trilha|Voltar à trilha/ }).count()) break;
      const id = await page.evaluate(() => {
        const bs = [...document.querySelectorAll('button.choice-btn:not([disabled])')].filter(b => b.offsetParent);
        const certa = bs.find(b => { const m = /answerQuiz\(this,'((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'\)/.exec(b.getAttribute('onclick') || ''); return m && m[1] === m[2]; });
        const alvo = certa || bs.find(b => /true\)/.test(b.getAttribute('onclick') || ''));
        if (!alvo) return null;
        if (!alvo.id) alvo.id = 'alvo-' + Math.random().toString(36).slice(2);
        return alvo.id;
      });
      if (!id) { semBotao++; await page.waitForTimeout(500); continue; }
      semBotao = 0;
      await tocar(page.locator('#' + id));
      await page.waitForTimeout(1900);
    }
  });
  await etapa('fim do dia', async () => {
    const seguir = page.getByRole('button', { name: /Continuar na trilha|Voltar à trilha|Concluir/ }).first();
    if (await seguir.count()) await tocar(seguir);
    await page.waitForTimeout(2000);
  });
  await etapa('trilha: Dia 1 aparece feito', async () => {
    await page.goto(BASE + '/learn.html', { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const feitos = await page.evaluate(() => {
      const st = Object.keys(localStorage).filter(k => k.startsWith('capyYaraState_')).map(k => JSON.parse(localStorage.getItem(k)));
      return st.map(s => ({ xp: s.xp, minis: s.completedMinis }));
    });
    console.log('   estado local:', JSON.stringify(feitos));
    if (!feitos.some(s => JSON.stringify(s.minis || []).includes('1'))) throw new Error('Dia 1 não ficou marcado em completedMinis');
  });
  await etapa('voltar e atualizar: a sessão continua', async () => {
    await page.goBack(); await page.waitForTimeout(800);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
    const s = await page.evaluate(async () => (await fetch('/api/auth/session')).status);
    if (s !== 200) throw new Error('/api/auth/session respondeu ' + s);
    if (/4_Login/.test(page.url())) throw new Error('voltou para o login');
  });
  await etapa('servidor guardou o progresso', async () => {
    const r = await page.evaluate(async () => { const x = await fetch('/api/me/summary'); return { s: x.status, j: await x.json().catch(() => null) }; });
    console.log('   /api/me/summary:', JSON.stringify(r).slice(0, 300));
    if (r.s !== 200) throw new Error('/api/me/summary ' + r.s);
  });
  fs.writeFileSync(path.join(OUT, 'resultados-licao.json'), JSON.stringify(resultados, null, 2));
  await browser.close();
})();
