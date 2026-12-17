// Roteiro do aluno no "iPhone" (Chromium + perfil iPhone 13 do Playwright).
// Uso: node roteiro.js <baseURL> <pastaDosPrints>
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://127.0.0.1:8792';
const OUT = process.argv[3] || path.join(__dirname, 'prints');
fs.mkdirSync(OUT, { recursive: true });
const EMAIL = `aluna${Date.now()}@example.test`;
const SENHA = 'capivara feliz na trilha';

const resultados = [];
let passo = 0;
let problemas = [];

(async () => {
  const browser = await chromium.launch();
  const { defaultBrowserType, ...iphone } = devices['iPhone 13'];
  const ctx = await browser.newContext({ ...iphone, locale: 'pt-BR' });
  const page = await ctx.newPage(); page.setDefaultTimeout(10000);

  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problemas.push(`console: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', e => problemas.push(`pageerror: ${String(e.message).slice(0, 300)}`));
  page.on('response', r => {
    const u = new URL(r.url());
    if (u.origin !== new URL(BASE).origin) return;
    const s = r.status();
    // Sem OPENAI_API_KEY a IA e a voz respondem 503: é o ambiente, não o site.
    if (s === 503 && /^\/api\/(tts|lesson-quiz|lesson-chat|chat|quiz)$/.test(u.pathname)) return;
    // 401 da sessão de quem ainda não entrou é esperado.
    if (s >= 400 && !(s === 401 && u.pathname === '/api/auth/session')) problemas.push(`HTTP ${s} ${r.request().method()} ${u.pathname}`);
  });
  page.on('requestfailed', r => {
    const u = new URL(r.url());
    if (u.origin === new URL(BASE).origin) problemas.push(`falhou: ${u.pathname} (${r.failure()?.errorText})`);
  });

  async function etapa(nome, fn) {
    passo += 1;
    problemas = [];
    const arquivo = `${String(passo).padStart(2, '0')}-${nome.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
    let erro = null;
    try { await fn(); } catch (e) { erro = String(e.message).split('\n')[0].slice(0, 300); }
    await page.waitForTimeout(600);
    try { await page.screenshot({ path: path.join(OUT, arquivo) }); } catch { /* segue */ }
    const r = { passo, nome, ok: !erro && problemas.length === 0, erro, problemas: [...new Set(problemas)], url: page.url().replace(BASE, ''), print: arquivo };
    resultados.push(r);
    console.log(`${r.ok ? '✅' : '❌'} ${passo}. ${nome} — ${r.url}${erro ? '\n   ERRO: ' + erro : ''}${r.problemas.map(p => '\n   ' + p).join('')}`);
  }
  const tocar = async loc => { await loc.scrollIntoViewIfNeeded(); await loc.tap(); };
  const naBarra = rotulo => page.locator('#mobile-nav-placeholder, nav').getByText(rotulo, { exact: true }).last();

  await etapa('abrir o site', async () => {
    await page.goto(BASE + '/', { waitUntil: 'load' });
  });
  await etapa('abrir o login', async () => {
    // O "Entrar como visitante" só aparece depois de uma falha na entrada.
    await page.goto(BASE + '/4_Login_Capy_Yara_Welcomes_You.html?reason=oauth_falhou', { waitUntil: 'load' });
  });
  await etapa('entrar como visitante', async () => {
    await tocar(page.getByRole('button', { name: /Entrar como visitante/ }));
    await page.waitForURL(/6_Home_Forest_Expedition\.html/, { timeout: 8000 });
    await page.waitForLoadState('load'); await page.waitForTimeout(1200);
  });
  await etapa('visitante: abrir a trilha', async () => {
    await tocar(naBarra('Trilha'));
    await page.waitForURL(/learn\.html/, { timeout: 8000 });
    await page.waitForLoadState('load'); await page.waitForTimeout(1200);
  });
  await etapa('criar conta com e-mail e senha', async () => {
    await page.goto(BASE + '/4_Login_Capy_Yara_Welcomes_You.html#signup', { waitUntil: 'load' });
    const abaCadastro = page.locator('#tab-signup');
    if (await abaCadastro.isVisible()) await tocar(abaCadastro);
    await page.fill('#signup-name', 'Aluna Teste');
    await page.fill('#signup-email', EMAIL);
    await page.fill('#signup-password', SENHA);
    await page.fill('#signup-confirm', SENHA);
    await tocar(page.locator('#form-signup').getByRole('button', { name: /Criar conta/ }));
    await page.waitForURL(/onboarding\.html/, { timeout: 8000 });
    await page.waitForLoadState('load'); await page.waitForTimeout(1200);
  });
  await etapa('onboarding até o fim', async () => {
    for (let i = 0; i < 12; i++) {
      const passoVisivel = page.locator('[id^="step-"]:visible').first();
      const opcao = passoVisivel.locator('button:visible').first();
      if (await opcao.count()) await tocar(opcao);
      const campo = passoVisivel.locator('textarea:visible, input[type=text]:visible').first();
      if (await campo.count()) await campo.fill('futebol e música');
      const salvar = page.locator('#btn-save');
      if (await salvar.isVisible()) { await tocar(salvar); break; }
      await tocar(page.locator('#btn-next'));
      await page.waitForTimeout(400);
    }
    await page.waitForURL(u => !/onboarding\.html/.test(String(u)), { timeout: 10000 });
    await page.waitForLoadState('load'); await page.waitForTimeout(1200);
  });
  await etapa('sair da conta', async () => {
    await page.evaluate(() => window.Auth.logout());
    await page.waitForURL(/4_Login_Capy_Yara_Welcomes_You\.html/, { timeout: 8000 });
  });
  await etapa('entrar com e-mail e senha', async () => {
    const email = page.locator('#login-email');
    if (!(await email.isVisible())) await tocar(page.getByRole('button', { name: /Continuar com e-mail/ }));
    await email.fill(EMAIL);
    await page.fill('#login-password', SENHA);
    await tocar(page.locator('#form-login button.btn-gradient'));
    await page.waitForURL(u => !/4_Login/.test(String(u)), { timeout: 10000 });
    await page.waitForLoadState('load'); await page.waitForTimeout(1200);
  });
  for (const [rotulo, re] of [['Início', /6_Home_Forest_Expedition/], ['Trilha', /learn\.html/], ['Cursos', /classes\.html/], ['Jogos', /5_Game_Pavilion_Forest_Edition/]]) {
    await etapa(`barra de baixo: ${rotulo}`, async () => {
      await tocar(naBarra(rotulo));
      await page.waitForURL(re, { timeout: 8000 });
      await page.waitForLoadState('load'); await page.waitForTimeout(1200);
    });
  }
  await etapa('barra de baixo: Mais', async () => {
    await tocar(naBarra('Mais'));
    await page.waitForTimeout(500);
  });
  await etapa('trilha: abrir o Dia 1 da lição 1', async () => {
    await page.goto(BASE + '/learn.html', { waitUntil: 'load' });
    const dia = page.locator('a[href*="lessons.html"][href*="guided"]').first();
    if (await dia.count()) await tocar(dia);
    else await page.goto(BASE + '/lessons.html?lesson=1&mini=1&guided=1');
    await page.waitForURL(/lessons\.html/, { timeout: 8000 });
    await page.waitForLoadState('load'); await page.waitForTimeout(1200);
  });
  fs.writeFileSync(path.join(OUT, 'resultados.json'), JSON.stringify({ email: EMAIL, resultados }, null, 2));
  await ctx.storageState({ path: path.join(OUT, 'estado.json') });
  await browser.close();
})();
