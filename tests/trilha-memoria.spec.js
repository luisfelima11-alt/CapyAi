// Memória da Trilha diária (21/dez/2026). As três queixas do Luis:
//   (a) fechar a lição no meio de um dia e voltar recomeçava o dia do passo 1;
//   (b) o outro aparelho (celular x computador, mesma conta) não sabia o que foi feito;
//   (c) dias feitos voltavam a aparecer como não feitos.
// Cada aparelho é um contexto do navegador (localStorage próprio). Os dois falam
// com a MESMA nuvem falsa, que junta os envios com as regras de verdade do
// POST /api/db (`progressoQueSoSobe` do api/index.js). Nada sai para a internet.
const { test, expect } = require('playwright/test');

// Cada teste abre dois aparelhos ou entra e sai de contas: mais que os 30 s padrão.
test.describe.configure({ timeout: 60_000 });

process.env.SUPABASE_URL ||= 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY ||= 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY ||= 'pk-teste';
process.env.SESSION_COOKIE_SECRET ||= 'segredo-de-teste-da-trilha';
const { progressoQueSoSobe, sanitizeStoredJson } = require('../api/index')._sincronia;

const ANA = { id: 'acc-ana', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const BIA = { id: 'acc-bia', name: 'Bia Lima', email: 'bia@example.test', role: 'student' };
const LOGIN = '/4_Login_Capy_Yara_Welcomes_You.html';

// A nuvem: uma linha de estado por conta, como a tabela user_state.
const novaNuvem = (inicial = {}) => ({ estados: { ...inicial } });

// Um aparelho: `rede.conta` é quem o cookie de sessão diz que está logado
// (null = sessão caída ou visitante). O login pela tela troca a conta.
async function aparelho(browser, nuvem, { conta = ANA, cache = conta, local = {}, contas = [ANA, BIA] } = {}) {
  const context = await browser.newContext();
  const rede = { conta };
  await context.addInitScript(({ cache, local }) => {
    if (localStorage.getItem('__preparado')) return;    // só na 1ª página do aparelho
    localStorage.setItem('__preparado', '1');
    localStorage.setItem('capyPlacementDone', '1');
    localStorage.setItem('capyCookies', 'recusado');
    if (cache) localStorage.setItem('capySession', JSON.stringify(cache));
    for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v);
  }, { cache, local });
  await context.route(/fonts\.(googleapis|gstatic)\.com|natal-popup/, r => r.fulfill({ status: 200, body: '' }));
  await context.route('**/api/**', async route => {
    const req = route.request();
    const caminho = new URL(req.url()).pathname;
    const metodo = req.method();
    if (caminho === '/api/auth/session') {
      return rede.conta
        ? route.fulfill({ json: { ok: true, user: rede.conta, csrfToken: 'csrf-' + rede.conta.id } })
        : route.fulfill({ status: 401, json: { error: 'unauthorized' } });
    }
    if (caminho === '/api/auth/providers') return route.fulfill({ json: { ok: true, google: false, apple: false } });
    if (caminho === '/api/auth/login') {
      const { email } = JSON.parse(req.postData() || '{}');
      rede.conta = contas.find(c => c.email === email) || null;
      return rede.conta
        ? route.fulfill({ json: { ok: true, user: rede.conta, csrfToken: 'csrf-' + rede.conta.id } })
        : route.fulfill({ status: 401, json: { error: 'invalid_credentials' } });
    }
    if (caminho === '/api/auth/signup') {
      const { name, email } = JSON.parse(req.postData() || '{}');
      rede.conta = { id: 'acc-nova', name, email, role: 'student' };
      return route.fulfill({ status: 201, json: { ok: true, verificationRequired: false, user: rede.conta, csrfToken: 'csrf-nova' } });
    }
    if (caminho === '/api/auth/logout') { rede.conta = null; return route.fulfill({ json: { ok: true } }); }
    if (caminho === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
    if (caminho === '/api/lesson-quiz') return route.fulfill({ status: 503, json: { error: 'fora do ar' } });
    if (caminho === '/api/db') {
      if (!rede.conta) return route.fulfill({ status: 401, json: { error: 'unauthorized' } });
      const id = rede.conta.id;
      if (metodo === 'GET') {
        const tipo = new URL(req.url()).searchParams.get('type');
        return route.fulfill({ json: tipo === 'state' ? (nuvem.estados[id] ?? null) : null });
      }
      const { type, payload, reset } = JSON.parse(req.postData() || '{}');
      if (type === 'state' && payload && typeof payload === 'object') {
        const limpo = sanitizeStoredJson(payload, 0, 5000);
        nuvem.estados[id] = reset === true ? limpo : progressoQueSoSobe(nuvem.estados[id] || null, limpo);
      }
      return route.fulfill({ json: { success: true } });
    }
    return route.fulfill({ json: {} });
  });
  for (const pagina of ['6_Home_Forest_Expedition.html', 'onboarding.html']) {
    await context.route('**/' + pagina, r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><title>${pagina}</title>` }));
  }
  return { context, rede, abrir: async url => { const p = await context.newPage(); await p.goto(url); return p; } };
}

// O merge com a nuvem terminou e nada ficou para enviar.
const sincronizado = page => page.waitForFunction(() => window.Store && Store._remoteReady && !Store._mergeEmCurso && !Store._postPendente, null, { timeout: 8000 });

// Termina a atividade do passo atual do jeito que a página faz quando o aluno a fecha.
const terminarPassoAtual = page => page.evaluate(() => markToolDone(currentLesson.id, activeSteps[guidedStep], 3));

const rotuloDoPasso = page => page.locator('#guided-step-label');

test('(a) terminou o passo 1 e fechou a lição: ao voltar, o dia continua no passo 2', async ({ browser }) => {
  const nuvem = novaNuvem();
  const pc = await aparelho(browser, nuvem);
  let aula = await pc.abrir('/lessons.html?lesson=1&mini=1&guided=1');
  await expect(rotuloDoPasso(aula)).toHaveText(/Day 1 · Step 1 of 2/);
  await sincronizado(aula);
  await terminarPassoAtual(aula);                     // terminou o Listen…
  await expect(aula.locator('#guided-continue-banner')).toBeVisible();
  await aula.waitForTimeout(300);
  await aula.close();                                 // …e fechou sem tocar em "Continue"

  const trilha = await pc.abrir('/learn.html?lang=en');
  await expect(trilha.locator('#continue-step')).toHaveText(/Day 1 · Step 2 of 2/);
  aula = await pc.abrir('/lessons.html?lesson=1&mini=1&guided=1');
  await expect(rotuloDoPasso(aula)).toHaveText(/Day 1 · Step 2 of 2/);
  await pc.context.close();
});

test('(b) o passo e os dias feitos no computador aparecem no celular, e vice-versa', async ({ browser }) => {
  const nuvem = novaNuvem();
  const pc = await aparelho(browser, nuvem);
  const aulaPc = await pc.abrir('/lessons.html?lesson=1&mini=1&guided=1');
  await sincronizado(aulaPc);
  await terminarPassoAtual(aulaPc);
  await aulaPc.locator('#guided-continue-banner button').click();   // segue para o Quiz
  await expect(rotuloDoPasso(aulaPc)).toHaveText(/Step 2 of 2/);
  await sincronizado(aulaPc);

  // O celular nunca abriu esta lição.
  const cel = await aparelho(browser, nuvem);
  const trilhaCel = await cel.abrir('/learn.html?lang=en');
  await expect(trilhaCel.locator('#continue-step')).toHaveText(/Day 1 · Step 2 of 2/);
  const aulaCel = await cel.abrir('/lessons.html?lesson=1&mini=1&guided=1');
  await expect(rotuloDoPasso(aulaCel)).toHaveText(/Day 1 · Step 2 of 2/);

  // O celular termina o Dia 1; o computador, de volta à trilha, vê o dia feito.
  await sincronizado(aulaCel);
  await terminarPassoAtual(aulaCel);
  await expect.poll(() => (nuvem.estados[ANA.id]?.completedMinis || [])).toContain('1_1');
  const trilhaPc = await pc.abrir('/learn.html?lang=en');
  await expect(trilhaPc.locator('#mini-node-1-1')).toContainText('Done');
  await expect(trilhaPc.locator('#continue-step')).toHaveText(/Day 2/);
  await pc.context.close(); await cel.context.close();
});

test('(c) dia feito com a sessão caída não some quando o aluno entra de novo pelo e-mail', async ({ browser }) => {
  // O computador já tinha feito o Dia 2 da lição 1.
  const nuvem = novaNuvem({ [ANA.id]: { xp: 40, completedMinis: ['1_2'], completedLessons: [] } });
  // No celular a sessão caiu (o cookie venceu), mas o aluno segue estudando.
  const cel = await aparelho(browser, nuvem, { conta: null, cache: ANA });
  const aula = await cel.abrir('/lessons.html?lesson=1&mini=1&guided=1');
  await expect(rotuloDoPasso(aula)).toHaveText(/Day 1/);
  await aula.evaluate(() => completeGuidedMini(1, 1, 'en'));
  expect(await aula.evaluate(() => Store.isMiniDone(1, 1, 'en'))).toBe(true);

  // Entra de novo pela tela de login, com e-mail e senha.
  const login = await cel.abrir(LOGIN);
  await login.getByRole('button', { name: /Continuar com e-mail/ }).click();
  await login.fill('#login-email', ANA.email);
  await login.fill('#login-password', 'senha-bem-comprida-123');
  await login.locator('#login-email').press('Enter');
  await expect(login.locator('#success-overlay')).toBeVisible();

  const trilha = await cel.abrir('/learn.html?lang=en');
  await sincronizado(trilha);
  await expect(trilha.locator('#mini-node-1-1')).toContainText('Done');   // o do celular
  await expect(trilha.locator('#mini-node-1-2')).toContainText('Done');   // o do computador
  expect([...nuvem.estados[ANA.id].completedMinis].sort()).toEqual(['1_1', '1_2']);
  await cel.context.close();
});

test('(c) o que o visitante fez entra na conta que ele cria', async ({ browser }) => {
  const nuvem = novaNuvem();
  const cel = await aparelho(browser, nuvem, { conta: null, cache: null });
  const aula = await cel.abrir('/lessons.html?lesson=1&mini=1&guided=1');
  await expect(rotuloDoPasso(aula)).toHaveText(/Day 1/);
  await aula.evaluate(() => completeGuidedMini(1, 1, 'en'));

  const login = await cel.abrir(LOGIN + '#signup');
  await login.fill('#signup-name', 'Caio');
  await login.fill('#signup-email', 'caio@example.test');
  await login.fill('#signup-password', 'senha-bem-comprida-123');
  await login.fill('#signup-confirm', 'senha-bem-comprida-123');
  await login.locator('#signup-confirm').press('Enter');
  await expect(login.locator('#success-overlay')).toBeVisible();

  const trilha = await cel.abrir('/learn.html?lang=en');
  await sincronizado(trilha);
  await expect(trilha.locator('#mini-node-1-1')).toContainText('Done');
  await expect.poll(() => nuvem.estados['acc-nova']?.completedMinis || []).toContain('1_1');
  expect(await trilha.evaluate(() => Store.state.playerName)).toBe('Caio');
  await cel.context.close();
});

// O computador que a Ana já usava: Dia 1 feito e parada no passo 2 do Dia 3.
const computadorDaAna = () => {
  const estado = JSON.stringify({ xp: 30, completedMinis: ['1_1'], completedLessons: [], lastQuestDate: '2026-12-21' });
  return {
    capyYaraState: estado, ['capyYaraState_' + ANA.id]: estado,
    capyGuidedStep_1_en_m3: '1', capyGuidedVer_1_en_m3: 'v2',
    capyLastMini_en: JSON.stringify({ lessonId: 1, miniNum: 3, lang: 'en', at: Date.now() }),
  };
};
async function entrarPeloEmail(page, conta) {
  if (!/4_Login/.test(page.url())) await page.goto(LOGIN);
  await page.getByRole('button', { name: /Continuar com e-mail/ }).click();
  await page.fill('#login-email', conta.email);
  await page.fill('#login-password', 'senha-bem-comprida-123');
  await page.locator('#login-email').press('Enter');
  await expect(page.locator('#success-overlay')).toBeVisible();
}

test('duas contas no mesmo aparelho: a Bia não herda os dias nem o passo da Ana', async ({ browser }) => {
  const nuvem = novaNuvem({ [ANA.id]: { xp: 30, completedMinis: ['1_1'] } });
  const pc = await aparelho(browser, nuvem, { local: computadorDaAna() });
  const pagina = await pc.abrir('/learn.html?lang=en');
  await expect(pagina.locator('#mini-node-1-1')).toContainText('Done');   // a Ana estava logada
  await pagina.evaluate(() => { Auth.logout(); });
  await pagina.waitForURL(/4_Login/);
  await entrarPeloEmail(pagina, BIA);

  const trilha = await pc.abrir('/learn.html?lang=en');
  await sincronizado(trilha);
  await expect(trilha.locator('#mini-node-1-1')).not.toContainText('Done');
  await expect(trilha.locator('#continue-step')).toHaveText(/Day 1 — Listen/);
  const aula = await pc.abrir('/lessons.html?lesson=1&mini=3&guided=1');
  await expect(rotuloDoPasso(aula)).toHaveText(/Day 3 · Step 1 of 2/);
  await sincronizado(aula);
  expect(nuvem.estados[BIA.id]?.completedMinis || []).not.toContain('1_1');
  await pc.context.close();
});

test('duas contas no mesmo aparelho: a Ana volta pelo Google e acha só o dia e o passo dela', async ({ browser }) => {
  const nuvem = novaNuvem({ [ANA.id]: { xp: 30, completedMinis: ['1_1'] }, [BIA.id]: { xp: 8, completedMinis: ['2_1'] } });
  const pc = await aparelho(browser, nuvem, { local: computadorDaAna() });
  const pagina = await pc.abrir('/learn.html?lang=en');
  await sincronizado(pagina);
  await pagina.evaluate(() => { Auth.logout(); });
  await pagina.waitForURL(/4_Login/);
  await entrarPeloEmail(pagina, BIA);
  const daBia = await pc.abrir('/learn.html?lang=en');
  await sincronizado(daBia);
  await expect(daBia.locator('#mini-node-2-1')).toContainText('Done');
  await daBia.evaluate(() => { Auth.logout(); });
  await daBia.waitForURL(/4_Login/);
  // A Ana volta pelo Google: o retorno do OAuth cai direto na trilha, com o
  // cookie novo e sem o cache capySession (a troca acontece no merge).
  pc.rede.conta = ANA;

  const trilha = await pc.abrir('/learn.html?lang=en');
  await sincronizado(trilha);
  await expect(trilha.locator('#mini-node-1-1')).toContainText('Done');
  await expect(trilha.locator('#mini-node-2-1')).not.toContainText('Done');
  await expect(trilha.locator('#continue-step')).toHaveText(/Day 3 · Step 2 of 2/);
  expect(nuvem.estados[ANA.id].completedMinis).not.toContain('2_1');
  await pc.context.close();
});
