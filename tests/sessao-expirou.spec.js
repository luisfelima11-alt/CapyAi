// Sessão que caiu sem o aluno saber (18/dez/2026). O celular tinha perdido o
// login (todo /api/auth/session → 401), mas o topo seguia com o avatar e a
// sequência do localStorage. Nada mandava entrar de novo: as Configurações
// diziam "Você está como visitante" e a skin não salvava, calada.
// Aqui: com o cache de uma conta e o servidor dizendo 401, a faixa
// "Sua sessão expirou" aparece com o botão Entrar; visitante e conta válida não a veem.
const { test, expect, devices } = require('playwright/test');

const { defaultBrowserType, ...IPHONE } = devices['iPhone 13'];
test.use({ ...IPHONE, deviceScaleFactor: 1 });

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const VISITANTE = { id: 'guest_abc123', name: 'Explorer', avatar: '🌿', role: 'guest' };
const LOGIN = '4_Login_Capy_Yara_Welcomes_You.html';

// sessao: 401 (caiu) ou o usuário que o servidor devolve. cache: o capySession
// gravado no aparelho antes da PRIMEIRA página (o auth-secure apaga no 401).
async function preparar(page, { sessao, cache }) {
  await page.addInitScript(([cache]) => {
    if (sessionStorage.getItem('__semeado')) return;
    sessionStorage.setItem('__semeado', '1');
    localStorage.setItem('capyConsent', 'no');
    localStorage.setItem('capyCookies', 'recusado');
    if (cache) localStorage.setItem('capySession', JSON.stringify(cache));
  }, [cache]);
  await page.route('**/api/**', route => {
    const caminho = new URL(route.request().url()).pathname;
    if (caminho === '/api/auth/session') {
      if (sessao === 401) return route.fulfill({ status: 401, json: { error: 'unauthorized' } });
      return route.fulfill({ status: 200, json: { ok: true, user: sessao, csrfToken: 'csrf-teste' } });
    }
    if (caminho === '/api/profile') return route.fulfill({ status: 200, json: { onboarding_complete: true } });
    if (sessao === 401) return route.fulfill({ status: 401, json: { error: 'unauthorized' } });
    return route.fulfill({ status: 200, json: {} });
  });
  // Natal e fontes de fora não interessam aqui e só atrasam.
  await page.route(/fonts\.(googleapis|gstatic)\.com|natal-popup/, r => r.fulfill({ status: 200, body: '' }));
}

const faixa = page => page.locator('#capy-sessao-expirou');

async function semRolagemLateral(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

test('sessão caída: a faixa aparece na home, nas Configurações e no Guarda-Roupa', async ({ page }) => {
  await preparar(page, { sessao: 401, cache: ALUNA });

  await page.goto('/6_Home_Forest_Expedition.html');
  await expect(faixa(page)).toBeVisible();
  await expect(faixa(page)).toContainText('Sua sessão expirou. Entre de novo para salvar seu progresso.');
  await expect(faixa(page)).toHaveAttribute('role', 'alert');
  const entrar = faixa(page).getByRole('link', { name: 'Entrar' });
  // home.html não está na lista fechada do login: sem next.
  await expect(entrar).toHaveAttribute('href', LOGIN);
  // Abaixo do menu do topo, sem rolagem lateral e sem cobrir o menu de baixo.
  const caixa = await faixa(page).boundingBox();
  const topo = await page.locator('#top-nav-bar').boundingBox();
  expect(caixa.y).toBeGreaterThanOrEqual(topo.y + topo.height);
  expect(caixa.y + caixa.height).toBeLessThan(400);
  expect(await semRolagemLateral(page)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: process.env.SHOT_SESSAO || 'test-results/sessao-expirou-home-390.png' });
  // Em 320 px também cabe, sem rolagem lateral.
  await page.setViewportSize({ width: 320, height: 640 });
  await page.waitForTimeout(200);
  expect(await semRolagemLateral(page)).toBeLessThanOrEqual(0);
  const estreita = await faixa(page).boundingBox();
  expect(estreita.x).toBeGreaterThanOrEqual(0);
  expect(estreita.x + estreita.width).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 390, height: 664 });

  // O × fecha nesta página; a próxima, ainda sem sessão (o cache já foi
  // apagado), mostra de novo pela marca da aba.
  await faixa(page).getByRole('button', { name: 'Fechar aviso' }).click();
  await expect(faixa(page)).toHaveCount(0);

  await page.goto('/settings.html');
  await expect(faixa(page)).toBeVisible();
  await expect(faixa(page).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', LOGIN);
  await expect(page.locator('#capy-expedition')).toContainText('Sua sessão expirou. Entre de novo para ver sua jornada.');
  await expect(page.locator('#capy-expedition').getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', LOGIN);
  await expect(page.locator('body')).not.toContainText('Confirme sua sessão');

  await page.goto('/shop.html');
  await expect(faixa(page)).toBeVisible();
  // Escolhe outra skin e tenta salvar: o aviso diz que a sessão expirou.
  await page.evaluate(() => {
    const outra = CapySkins.items.find(s => s.id !== equippedSkinId);
    previewSkinId = outra.id;
    equipPreviewSkin();
  });
  await expect(page.locator('#equip-status')).toContainText('Sua sessão expirou. Entre de novo para salvar sua skin.');
  await expect(page.locator('#equip-status a')).toHaveAttribute('href', LOGIN);
});

test('sessão caída em página da lista do login: o Entrar volta para ela (next)', async ({ page }) => {
  await preparar(page, { sessao: 401, cache: ALUNA });
  await page.goto('/extensao.html');
  await expect(faixa(page)).toBeVisible();
  await expect(faixa(page).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', LOGIN + '?next=extensao.html');
});

test('a página de login não mostra a faixa', async ({ page }) => {
  await preparar(page, { sessao: 401, cache: ALUNA });
  await page.goto('/6_Home_Forest_Expedition.html');
  await expect(faixa(page)).toBeVisible();
  await page.goto('/' + LOGIN);
  await page.waitForTimeout(800);
  await expect(faixa(page)).toHaveCount(0);
});

test('visitante de verdade não vê a faixa', async ({ page }) => {
  await preparar(page, { sessao: VISITANTE, cache: VISITANTE });
  await page.goto('/6_Home_Forest_Expedition.html');
  await page.waitForFunction(() => window.Auth && Auth._session && Auth._session.role === 'guest');
  await page.waitForTimeout(500);
  await expect(faixa(page)).toHaveCount(0);
  await page.goto('/settings.html');
  await page.waitForTimeout(800);
  await expect(faixa(page)).toHaveCount(0);
});

test('visitante cujo cookie de visitante venceu (401) também não vê a faixa', async ({ page }) => {
  await preparar(page, { sessao: 401, cache: VISITANTE });
  await page.goto('/6_Home_Forest_Expedition.html');
  await page.waitForFunction(() => window.Auth && !localStorage.getItem('capySession'));
  await page.waitForTimeout(500);
  await expect(faixa(page)).toHaveCount(0);
});

test('conta logada de verdade não vê a faixa', async ({ page }) => {
  await preparar(page, { sessao: ALUNA, cache: ALUNA });
  for (const url of ['/6_Home_Forest_Expedition.html', '/settings.html', '/shop.html']) {
    await page.goto(url);
    await page.waitForFunction(() => window.Auth && Auth._session && Auth._session.id === 'aluna-teste');
    await page.waitForTimeout(500);
    await expect(faixa(page)).toHaveCount(0);
  }
});
