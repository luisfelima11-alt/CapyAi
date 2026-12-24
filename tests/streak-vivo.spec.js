// 🔥 vivo (21/dez/2026): a pílula do topo apagada até estudar e acesa com
// "🔥 6 → 7", a folha da sequência (recorde, 🧊, missão), a semana da home com
// 🧊 e "recuperado", o cartão "Recupere seus N dias" e os marcos em português.
// Tudo com o relógio parado em 12/dez/2026, 10h de Brasília, e a API dublê.
const { test, expect } = require('playwright/test');
const fs = require('fs');
const path = require('path');

const ALUNA = { id: 'aluna-fogo', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const AGORA = new Date('2026-12-12T13:00:00Z');           // sábado, 10h de Brasília
const FOTOS = process.env.FOTOS_FOGO || '';                // pasta para as fotos de 390 px (opcional)
const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
const CSP_RIGIDA = vercel.headers.find(h => h.source.includes('account.html')).headers.find(h => /content-security-policy/i.test(h.key)).value;

// Estudou 10 dias até 10/dez e faltou dia 11.
const PERDEU_10 = { xp: 400, streakDays: 10, lastPracticeDate: '2026-12-10', lastQuestDate: '2026-12-10', streakSchema: 1,
  diasPraticados: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'] };
// Estudou ontem (6 dias), ainda não hoje, com 1 🧊 no bolso e um dia (08/dez) coberto por 🧊.
const ONTEM_6 = { xp: 300, streakDays: 6, lastPracticeDate: '2026-12-11', lastQuestDate: '2026-12-11', streakSchema: 1, melhorSequencia: 23,
  freezeIds: ['leg-0', 'f-a', 'f-b'], freezeUsos: ['2026-12-08|f-a'], streakCoveredThrough: '2026-12-08',
  diasPraticados: ['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-09', '2026-12-10', '2026-12-11'] };

async function abrir(page, pagina, estado, { rigida = false, semMenu = false } = {}) {
  await page.clock.setFixedTime(AGORA);
  await page.addInitScript(({ sessao, estado }) => {
    if (sessionStorage.getItem('__preparado')) return;
    sessionStorage.setItem('__preparado', '1');
    localStorage.setItem('capyPlacementDone', '1');
    localStorage.setItem('capySession', JSON.stringify(sessao));
    localStorage.setItem('capyPlanSyncedAt', String(Date.now()));
    if (estado) localStorage.setItem('capyYaraState', JSON.stringify(estado));
    window.__violacoes = [];
    document.addEventListener('securitypolicyviolation', e => window.__violacoes.push(e.violatedDirective + ' ' + e.blockedURI), true);
  }, { sessao: ALUNA, estado });
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (!/^127\.0\.0\.1$|^localhost$/.test(url.hostname)) return route.abort();
    if (url.pathname === '/api/auth/session') return route.fulfill({ json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (url.pathname === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
    if (url.pathname === '/api/db' && req.method() === 'GET') return route.fulfill({ json: null });
    if (url.pathname === '/api/lesson-quiz') return route.fulfill({ status: 503, json: { error: 'fora do ar' } });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
    if (rigida && req.resourceType() === 'document') {
      const r = await route.fetch();
      return route.fulfill({ response: r, headers: { ...r.headers(), 'content-security-policy': CSP_RIGIDA } });
    }
    return route.continue();
  });
  await page.goto('/' + pagina);
  if (!semMenu) await expect(page.locator('#nav-streak-pill')).toBeVisible();
}
const semRolagemLateral = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome) }); };

test.describe('celular 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('o 🔥 fica apagado até a 1ª prática do dia e acende com "🔥 8 → 9"', async ({ page }) => {
    await abrir(page, '6_Home_Forest_Expedition.html', { ...ONTEM_6, streakDays: 8 });   // 9 não é marco: sem a tela da Yara
    const pill = page.locator('#nav-streak-pill');
    await expect(pill).toHaveAttribute('data-aceso', '0');
    await expect(pill).toHaveAttribute('aria-label', /8 dias\. Hoje você ainda não estudou/);
    expect(await pill.evaluate(e => getComputedStyle(e).filter)).toContain('grayscale');
    await foto(page, 'fogo-apagado-390.png');

    await page.evaluate(() => Store.addXP(5));
    await expect(page.locator('#nav-fogo-bolha')).toHaveText('🔥 8 → 9');
    await expect(pill).toHaveAttribute('data-aceso', '1');
    await expect(page.locator('#nav-streak')).toHaveText('9');
    await expect.poll(() => pill.evaluate(e => getComputedStyle(e).filter)).toBe('none');   // fim da transição
    await foto(page, 'fogo-aceso-390.png');
    expect(await semRolagemLateral(page)).toBe(true);
    // Estudar de novo no mesmo dia não comemora outra vez.
    await expect(page.locator('#nav-fogo-bolha')).toHaveCount(0, { timeout: 4000 });
    await page.evaluate(() => Store.addXP(5));
    await page.waitForTimeout(300);
    await expect(page.locator('#nav-fogo-bolha')).toHaveCount(0);
  });

  test('tocar no 🔥 abre a folha: sequência, recorde e 🧊; Esc fecha e devolve o foco', async ({ page }) => {
    await abrir(page, '6_Home_Forest_Expedition.html', ONTEM_6);
    await page.locator('#nav-streak-pill').tap();
    const folha = page.getByRole('dialog', { name: /6 dias seguidos/ });
    await expect(folha).toBeVisible();
    await expect(folha).toContainText('Estude hoje para acender o 🔥.');
    await expect(page.locator('#capy-fogo-recorde')).toHaveText('23 dias');
    await expect(page.locator('#capy-fogo-gelo')).toHaveText('1 de 2');
    await expect(folha.getByRole('link', { name: /Comprar 🧊/ })).toHaveAttribute('href', 'learn.html');
    await expect(page.locator('#capy-fogo-recuperar')).toHaveCount(0);
    expect(await semRolagemLateral(page)).toBe(true);
    await foto(page, 'fogo-folha-390.png');
    await page.keyboard.press('Escape');
    await expect(folha).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement && document.activeElement.id)).toBe('nav-streak-pill');
  });

  test('a semana da home mostra 🧊 no dia coberto e ✓ só nos dias estudados', async ({ page }) => {
    await abrir(page, '6_Home_Forest_Expedition.html', ONTEM_6);
    const dia = n => page.locator('#home-semana li').nth(n);   // seg 07 … dom 13
    await expect(dia(1)).toHaveClass(/gelo/);
    await expect(dia(1).locator('b')).toHaveText('🧊');
    await expect(dia(1)).toHaveAttribute('aria-label', /protegido por 🧊/);
    await expect(dia(2).locator('b')).toHaveText('✓');
    await expect(dia(5)).not.toHaveClass(/feito|gelo/);   // sábado 12, hoje, ainda sem estudo
  });

  test('perdeu 10 dias: o cartão "Recupere seus 10 dias 🔥" aparece e 2 dias da trilha recuperam', async ({ page }) => {
    await abrir(page, '6_Home_Forest_Expedition.html', PERDEU_10);
    await expect(page.locator('#nav-streak')).toHaveText('0');
    const cartao = page.locator('#home-recuperar');
    await expect(cartao).toBeVisible();
    await expect(page.locator('#hr-titulo')).toHaveText('Recupere seus 10 dias 🔥');
    await expect(page.locator('#hr-texto')).toContainText('até amanhã, 23h59');
    await expect(page.locator('#hr-conta')).toHaveText('0 de 2 dias da trilha');
    await expect(page.locator('#hr-acao')).toHaveAttribute('href', 'learn.html');
    expect(await semRolagemLateral(page)).toBe(true);
    await cartao.scrollIntoViewIfNeeded();
    await foto(page, 'fogo-recuperar-390.png');

    // A folha do 🔥 também mostra a missão.
    await page.locator('#nav-streak-pill').tap();
    await expect(page.locator('#capy-fogo-recuperar')).toContainText('Recupere seus 10 dias 🔥');
    await expect(page.locator('#capy-fogo-recuperar')).toContainText('0 de 2 dias da trilha');
    await page.getByRole('button', { name: 'Fechar' }).tap();

    await page.evaluate(() => Store.completeMini(1, 1));
    await expect(page.locator('#hr-conta')).toHaveText('1 de 2 dias da trilha');
    await page.evaluate(() => Store.completeMini(1, 2));
    await expect(cartao).toBeHidden();
    await expect(page.locator('#nav-streak')).toHaveText('11');
    await expect(page.locator('#nav-fogo-bolha')).toHaveText('🔥 1 → 11');
    await expect(page.locator('#home-streak')).toHaveText('11');
    const sexta = page.locator('#home-semana li').nth(4);   // 11/dez, o dia que faltou
    await expect(sexta).toHaveClass(/recuperado/);
    await expect(sexta.locator('b')).toHaveText('↺');
    await expect(sexta).toHaveAttribute('aria-label', /recuperado/);
    await expect(page.locator('#home-semana li').nth(5).locator('b')).toHaveText('✓');
  });

  test('um dia de verdade na trilha (lessons.html) conta para a missão', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('capyGuidedStep_1_en_m1', '1');
      localStorage.setItem('capyGuidedVer_1_en_m1', 'v2');
    });
    await abrir(page, 'lessons.html?lesson=1&mini=1&guided=1', PERDEU_10);
    await expect(page.locator('#quiz-opts')).toBeVisible();
    for (;;) {
      if (await page.evaluate(() => quizDone)) break;
      const idx = await page.evaluate(() => quizIdx);
      const certa = await page.evaluate(() => { const qs = questoesDoQuiz(); return qs[quizIdx].a || qs[quizIdx].ans; });
      await page.locator('#quiz-opts .choice-btn', { hasText: certa }).first().click();
      await page.waitForFunction(i => quizDone || quizIdx > i, idx, { timeout: 8000 });
    }
    await page.locator('#guided-continue-banner button').click();
    await expect(page.locator('#guided-complete-overlay')).toBeVisible();
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('capyYaraState')));
    expect(s.streakPerdido.progresso).toEqual(['1_1']);
    expect(s.streakDays).toBe(1);
  });

  test('marco de 3 dias em português, na notificação e na tela da Yara', async ({ page }) => {
    await abrir(page, '6_Home_Forest_Expedition.html', { ...ONTEM_6, streakDays: 2, melhorSequencia: 2 });
    await page.evaluate(() => Store.addXP(5));
    await expect(page.locator('.badge-toast').filter({ hasText: 'Sequência de 3 dias!' })).toBeVisible();
    await expect(page.locator('.badge-toast').filter({ hasText: '3 dias seguidos! +20 XP de bônus!' })).toBeVisible();
    await expect(page.locator('#streak-days')).toHaveText('🔥 3 dias');
    await expect(page.locator('body')).not.toContainText(/Day Streak|Days in a Row|day streak/);
  });

  test('sem movimento quando o aluno pede (prefers-reduced-motion)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page, '6_Home_Forest_Expedition.html', ONTEM_6);
    await page.evaluate(() => Store.addXP(5));
    await expect(page.locator('#nav-fogo-bolha')).toHaveText('🔥 6 → 7');
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target &&
      (a.effect.target.id === 'nav-fogo-bolha' || a.effect.target.id === 'nav-streak-pill')).length)).toBe(0);
    expect(await page.locator('#nav-streak-pill').evaluate(e => getComputedStyle(e).transitionDuration)).toBe('0s');
  });

  test('página de CSP rígida (Minha conta): a folha abre sem violar a regra', async ({ page }) => {
    await abrir(page, 'account.html', PERDEU_10, { rigida: true });
    await page.locator('#nav-streak-pill').tap();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('#capy-fogo-recuperar')).toContainText('Recupere seus 10 dias 🔥');
    // O "media-src data:" é o áudio mudo que destrava o som no iPhone ao 1º toque
    // (CapyAudio), de antes desta mudança. Script e estilo não podem ser barrados.
    expect(await page.evaluate(() => window.__violacoes.filter(v => !/^media-src data/.test(v)))).toEqual([]);
  });
});

test.describe('celular 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('folha, cartão da missão e a bolha cabem sem rolagem lateral', async ({ page }) => {
    await abrir(page, '6_Home_Forest_Expedition.html', PERDEU_10);
    await expect(page.locator('#home-recuperar')).toBeVisible();
    expect(await semRolagemLateral(page)).toBe(true);
    await page.locator('#nav-streak-pill').tap();
    await expect(page.getByRole('dialog')).toBeVisible();
    const caixa = await page.getByRole('dialog').boundingBox();
    expect(caixa.x).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(320);
    expect(await semRolagemLateral(page)).toBe(true);
    await page.getByRole('button', { name: 'Fechar' }).tap();
    await page.evaluate(() => Store.addXP(5));
    const bolha = await page.locator('#nav-fogo-bolha').boundingBox();
    expect(bolha.x).toBeGreaterThanOrEqual(0);
    expect(bolha.x + bolha.width).toBeLessThanOrEqual(320);
    expect(await semRolagemLateral(page)).toBe(true);
  });
});

test.describe('conversar com a Yara conta', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('uma mensagem respondida no chat acende o 🔥 do dia', async ({ page }) => {
    await abrir(page, 'ai_chat.html', ONTEM_6, { semMenu: true });
    // Depois do abrir: a rota registrada por último vale.
    await page.route('**/api/chat', route => route.fulfill({ json: { reply: 'Hi Ana! How was your day?' } }));
    expect(await page.evaluate(() => Store.state.lastPracticeDate)).toBe('2026-12-11');
    await page.locator('#entrada').fill('I had a great day today');
    await page.locator('#compositor').evaluate(f => f.requestSubmit());
    await expect(page.locator('body')).toContainText('How was your day?');
    await expect.poll(() => page.evaluate(() => [Store.state.lastPracticeDate, Store.state.streakDays])).toEqual(['2026-12-12', 7]);
  });
});
