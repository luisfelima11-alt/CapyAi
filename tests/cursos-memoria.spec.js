// Aula de curso feita aparece feita no hub, no mesmo celular e em outro (21/dez/2026).
// O Luis fazia a aula, abria a página do curso (classes_*.html) e ela não estava
// marcada, ou sumia no outro aparelho. Aqui, como aluno num iPhone 13: termina a
// aula do jeito que ela termina de verdade (a entrega do Homework, que é a última
// aba de todos os moldes), abre o hub, e abre o hub de novo num segundo aparelho
// com a mesma conta. O servidor é falso, mas a regra do POST /api/db é a de
// verdade (api/index.js › progressoQueSoSobe). Nenhum pedido sai para a internet.
const { test, expect, devices } = require('playwright/test');

process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'pk-teste';
process.env.SESSION_COOKIE_SECRET = process.env.SESSION_COOKIE_SECRET || 'segredo-de-teste-dos-cursos';
const { progressoQueSoSobe } = require('../api/index')._progresso;

const { defaultBrowserType, ...IPHONE } = devices['iPhone 13'];
test.use({ ...IPHONE, deviceScaleFactor: 1 });

const ANA = { id: 'acc-ana', name: 'Ana', email: 'ana@example.test', role: 'student' };
const BRUNO = { id: 'acc-bruno', name: 'Bruno', email: 'bruno@example.test', role: 'student' };

// Um "aparelho" (contexto do navegador) ligado ao servidor falso. `quem.conta`
// é a sessão do cookie; mudar ela é trocar de conta neste aparelho.
async function aparelho(browser, servidor, conta) {
  const quem = { conta };
  const ctx = await browser.newContext({ ...IPHONE, deviceScaleFactor: 1 });
  await ctx.addInitScript(c => {
    if (!sessionStorage.getItem('jaAbriu')) {
      sessionStorage.setItem('jaAbriu', '1');
      if (c && !localStorage.getItem('capySession')) localStorage.setItem('capySession', JSON.stringify(c));
      localStorage.setItem('capyPlanSyncedAt', String(Date.now() + 864e5));
      localStorage.setItem('capyCookies', 'recusado');
    }
  }, conta);
  await ctx.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.hostname !== '127.0.0.1' && u.hostname !== 'localhost') return route.fulfill({ status: 204, body: '' });
    if (!u.pathname.startsWith('/api/')) return route.continue();
    const metodo = route.request().method();
    const c = quem.conta;
    if (u.pathname === '/api/auth/session') return route.fulfill({ json: c ? { ok: true, user: c, csrfToken: 'csrf-teste' } : { ok: false } });
    if (u.pathname === '/api/db' && metodo === 'GET') {
      return route.fulfill({ json: c && u.searchParams.get('type') === 'state' ? (servidor[c.id] || null) : null });
    }
    if (u.pathname === '/api/db' && metodo === 'POST') {
      const corpo = JSON.parse(route.request().postData() || '{}');
      if (c && corpo.type === 'state') servidor[c.id] = corpo.reset === true ? corpo.payload : progressoQueSoSobe(servidor[c.id] || null, corpo.payload);
      return route.fulfill({ json: { success: true } });
    }
    if (u.pathname === '/api/me') return route.fulfill({ json: { plan: 'free' } });
    if (u.pathname === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
    return route.fulfill({ json: {} });
  });
  const page = await ctx.newPage();
  return { ctx, page, quem };
}

const prontoComServidor = page => page.waitForFunction(() => window.Store && Store._remoteReady === true, null, { timeout: 10_000 });

// Entrega o Homework como o aluno: escreve nos campos e toca no botão de enviar.
// A entrega vale quando o botão fica desabilitado (a mesma regra do envio ao professor).
async function entregarHomework(page) {
  const aba = page.locator('#tab-homework');
  await page.evaluate(() => {
    const t = document.querySelector('#tab-homework');
    t.classList.remove('hidden');
    t.querySelectorAll('input[type="text"], input:not([type]), textarea').forEach(el => {
      el.value = 'I really like this lesson because I can practice new words every single day with my friends and my family at home.';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  const botao = aba.locator('button[onclick^="submit"]').first();
  await botao.evaluate(b => b.click());
  await expect(botao).toBeDisabled();
}

// O que cada família de aula faz para terminar, e onde o hub mostra.
const FAMILIAS = [
  { nome: 'Starter (molde novo, contador de seções)', aula: 'aula_05.html', hub: 'classes.html', fim: 'homework' },
  { nome: 'Starter (lesson-engine.js)', aula: 'aula_20.html', hub: 'classes.html', fim: 'homework' },
  { nome: 'Starter (comunicativa)', aula: 'aula_43.html', hub: 'classes.html', fim: 'homework' },
  { nome: 'Business (contador de seções)', aula: 'business_aula_03.html', hub: 'classes_business.html', fim: 'homework' },
  { nome: 'Travel (contador de seções)', aula: 'travel_aula_02.html', hub: 'classes_travel.html', fim: 'homework' },
  { nome: 'Advanced', aula: 'advanced_aula_02.html', hub: 'classes_advanced.html', fim: 'homework' },
  { nome: 'Intermediate (molde antigo)', aula: 'intermediate_aula_02.html', hub: 'classes_intermediate.html', fim: 'homework' },
  { nome: 'Agro (aula-molde)', aula: 'agro_aula_04.html', hub: 'classes_agro.html', fim: 'homework' },
  { nome: 'GPS Tronic', aula: 'gpstronic_aula_09.html', hub: 'classes_gpstronic.html', fim: 'homework' },
  { nome: 'Medical', aula: 'med_aula_02.html', hub: 'classes_med.html', fim: 'homework' },
  { nome: 'Interview', aula: 'interview_aula_02.html', hub: 'classes_interview.html', fim: 'homework' },
  { nome: 'Diplomacy', aula: 'diplomacy_aula_02.html', hub: 'classes_diplomacy.html', fim: 'homework' },
  { nome: 'Français (gerada)', aula: 'fr_aula_03.html', hub: 'classes_fr.html', fim: 'homework' },
  { nome: 'Español', aula: 'es_aula_02.html', hub: 'classes_es.html', fim: 'romance' },
];

// O hub mostra a aula como feita? Devolve { conta: 'N de M', feita: bool }.
async function noHub(page, f) {
  return page.evaluate(aula => {
    const n = Number(aula.match(/_(\d+)\.html$/)[1]);
    if (aula.startsWith('aula_')) {
      const a = document.querySelector(`#blocos a[href="${aula}"]`);
      return { conta: document.getElementById('starter-progress-text')?.textContent || '', feita: !!a?.querySelector('.st-feita') };
    }
    if (aula.startsWith('es_')) {
      const row = document.querySelector(`[data-lesson="${aula.replace('.html', '')}"]`);
      return { conta: document.getElementById('hub-progress')?.textContent || '', feita: row?.dataset.done === 'true' };
    }
    const conta = document.getElementById('progress-label')?.textContent || '';
    const cartao = [...document.querySelectorAll('#lessons-grid .lesson-card')].find(c => c.getAttribute('onclick') === null && new RegExp('(Lesson|Aula|Lição|Leçon)\\s*0?' + n + '\\b', 'i').test(c.textContent));
    const feita = !!cartao && /Revisar|Review/.test(cartao.textContent);
    return { conta, feita };
  }, f.aula);
}

async function terminar(page, f) {
  if (f.fim === 'homework') return entregarHomework(page);
  if (f.fim === 'romance') return page.evaluate(() => { Store.completeLesson(window.ROMANCE_LESSON.id); });
}

for (const f of FAMILIAS) {
  test(`${f.nome}: a aula feita aparece no hub, neste celular e no outro`, async ({ browser }) => {
    const servidor = { [ANA.id]: { xp: 120, lastQuestDate: '2099-01-01' } };
    const celular = await aparelho(browser, servidor, ANA);
    await celular.page.goto('/' + f.aula);
    await prontoComServidor(celular.page);
    await terminar(celular.page, f);
    await celular.page.goto('/' + f.hub);
    await prontoComServidor(celular.page);
    await expect.poll(async () => (await noHub(celular.page, f)).feita, { message: 'no mesmo celular' }).toBe(true);
    expect((await noHub(celular.page, f)).conta).toMatch(/^1 (de|of) /);

    // Outro aparelho, a mesma conta, nada no localStorage.
    const tablet = await aparelho(browser, servidor, ANA);
    await tablet.page.goto('/' + f.hub);
    await prontoComServidor(tablet.page);
    await expect.poll(async () => (await noHub(tablet.page, f)).feita, { message: 'no outro aparelho' }).toBe(true);
    await celular.ctx.close();
    await tablet.ctx.close();
  });
}

test('Holidays: fechar todas as etapas marca a aula, e o outro aparelho vê', async ({ browser }) => {
  const f = { aula: 'holidays_aula_02.html', hub: 'classes_holidays.html' };
  const servidor = { [ANA.id]: { xp: 120, lastQuestDate: '2099-01-01' } };
  const celular = await aparelho(browser, servidor, ANA);
  await celular.page.goto('/' + f.aula);
  await prontoComServidor(celular.page);
  // A própria página grava capyHolidaysCompleted no fim; aqui, o estado em que ela fica.
  await celular.page.evaluate(() => {
    localStorage.setItem('capyHolidaysCompleted', JSON.stringify([2]));
    Store.addXP(60);
  });
  await celular.page.goto('/' + f.hub);
  await prontoComServidor(celular.page);
  await expect.poll(async () => (await noHub(celular.page, f)).feita).toBe(true);
  const tablet = await aparelho(browser, servidor, ANA);
  await tablet.page.goto('/' + f.hub);
  await prontoComServidor(tablet.page);
  await expect.poll(async () => (await noHub(tablet.page, f)).feita).toBe(true);
  await celular.ctx.close();
  await tablet.ctx.close();
});

test('hub aberto antes de o servidor responder se redesenha com a aula do outro aparelho', async ({ browser }) => {
  const servidor = { [ANA.id]: { xp: 120, lastQuestDate: '2099-01-01', cursosConcluidos: ['agro:7'] } };
  const tablet = await aparelho(browser, servidor, ANA);
  // Segura o GET do estado: o hub monta com o aparelho vazio, e só depois chega a conta.
  let soltar;
  const segurou = new Promise(r => { soltar = r; });
  await tablet.ctx.route('**/api/db?type=state', async route => { await segurou; return route.fallback(); });
  await tablet.page.goto('/classes_agro.html');
  await expect(tablet.page.locator('#progress-label')).toHaveText(/^0 de \d+ aulas/);
  // Sem recarregar a página (o 19/dez recarregava uma vez por aba, e na 2ª vez nada).
  await tablet.page.evaluate(() => { window.__mesmaPagina = true; });
  soltar();
  await expect(tablet.page.locator('#progress-label')).toHaveText(/^1 de \d+ aulas/);
  expect(await tablet.page.evaluate(() => window.__mesmaPagina === true)).toBe(true);
  await expect(tablet.page.locator('#curso-continuar')).toHaveText(/aula 1 →/);
  await tablet.ctx.close();
});

test('duas contas no mesmo celular não se misturam', async ({ browser }) => {
  const servidor = { [ANA.id]: { xp: 120, lastQuestDate: '2099-01-01' }, [BRUNO.id]: { xp: 40, lastQuestDate: '2099-01-01' } };
  const celular = await aparelho(browser, servidor, ANA);
  await celular.page.goto('/business_aula_03.html');
  await prontoComServidor(celular.page);
  await entregarHomework(celular.page);
  await celular.page.goto('/classes_business.html');
  await expect(celular.page.locator('#progress-label')).toHaveText(/^1 of 15/);

  // A Ana sai e o Bruno entra com e-mail e senha (a tela de login troca o
  // estado do Store pelo da conta dele; as listas soltas ficam no aparelho).
  celular.quem.conta = BRUNO;
  await celular.page.evaluate(([b, est]) => {
    localStorage.setItem('capySession', JSON.stringify(b));
    localStorage.setItem('capyYaraState', JSON.stringify(est));
  }, [BRUNO, servidor[BRUNO.id]]);
  await celular.page.goto('/classes_business.html');
  await prontoComServidor(celular.page);
  await expect(celular.page.locator('#progress-label')).toHaveText(/^0 of 15/);
  await celular.page.goto('/classes.html');
  await prontoComServidor(celular.page);
  expect(servidor[BRUNO.id].cursosConcluidos || []).not.toContain('business:3');

  // A Ana volta: a aula dela continua lá.
  celular.quem.conta = ANA;
  await celular.page.evaluate(([a, est]) => {
    localStorage.setItem('capySession', JSON.stringify(a));
    localStorage.setItem('capyYaraState', JSON.stringify(est));
  }, [ANA, servidor[ANA.id]]);
  await celular.page.goto('/classes_business.html');
  await prontoComServidor(celular.page);
  await expect(celular.page.locator('#progress-label')).toHaveText(/^1 of 15/);
  await celular.ctx.close();
});

test('visitante que entra na conta leva a aula que fez', async ({ browser }) => {
  const servidor = { [ANA.id]: { xp: 120, lastQuestDate: '2099-01-01' } };
  const VIS = { id: 'guest_teste', name: 'Visitante', role: 'guest' };
  const celular = await aparelho(browser, servidor, VIS);
  celular.quem.conta = null;   // visitante: o servidor não guarda progresso
  await celular.page.goto('/med_aula_03.html');
  await celular.page.waitForFunction(() => window.Store);
  await entregarHomework(celular.page);
  celular.quem.conta = ANA;
  await celular.page.evaluate(([a, est]) => {
    localStorage.setItem('capySession', JSON.stringify(a));
    localStorage.setItem('capyYaraState', JSON.stringify(est));
  }, [ANA, servidor[ANA.id]]);
  await celular.page.goto('/classes_med.html');
  await prontoComServidor(celular.page);
  await expect(celular.page.locator('#progress-label')).toHaveText(/^1 de /);
  await expect.poll(() => (servidor[ANA.id].cursosConcluidos || []).includes('med:3')).toBe(true);
  await celular.ctx.close();
});
