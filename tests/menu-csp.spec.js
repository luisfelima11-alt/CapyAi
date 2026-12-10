// O menu (components.js) nas páginas com a regra de segurança rígida. A conta,
// o login, o admin, o professor e a turma proíbem onclick="..." no HTML (CSP
// script-src-attr 'none'), e o menu era todo feito assim: até 27/nov/2026, na
// "Minha conta", nenhum botão do menu fazia nada (Trilha, Cursos, Jogos, Sair).
const { test, expect } = require('playwright/test');
const fs = require('fs');
const path = require('path');

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };
const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
const cspDe = trecho => vercel.headers.find(h => h.source.includes(trecho)).headers.find(h => /content-security-policy/i.test(h.key)).value;
const CSP_RIGIDA = cspDe('account.html');
const CSP_GERAL = cspDe('/((?!');

async function abrir(page, pagina, { logoQuebrada = false } = {}) {
  const violacoes = [];
  await page.addInitScript(a => {
    localStorage.setItem('capySession', JSON.stringify(a));
    window.__violacoes = [];
    document.addEventListener('securitypolicyviolation', e => window.__violacoes.push(e.violatedDirective), true);
  }, ALUNA);
  page.on('console', m => { if (/Content Security Policy/i.test(m.text())) violacoes.push(m.text().slice(0, 120)); });
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === 'cdn.tailwindcss.com') return route.fulfill({ contentType: 'application/javascript', body: '' });
    if (!/^127\.0\.0\.1$|^localhost$/.test(url.hostname)) return route.abort();
    if (url.pathname === '/api/auth/session') return route.fulfill({ json: { ok: true, user: ALUNA, csrfToken: 'csrf-teste' } });
    if (url.pathname === '/api/auth/logout') return route.fulfill({ json: { ok: true } });
    if (url.pathname === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
    if (logoQuebrada && url.pathname === '/logo-capy.png') return route.fulfill({ status: 404, body: '' });
    if (req.resourceType() === 'document') {
      const r = await route.fetch();
      const rigida = /\/(account|4_Login_Capy_Yara_Welcomes_You|admin|professor|turma)\.html$/.test(url.pathname);
      return route.fulfill({ response: r, headers: { ...r.headers(), 'content-security-policy': rigida ? CSP_RIGIDA : CSP_GERAL } });
    }
    return route.continue();
  });
  await page.goto('/' + pagina);
  await page.waitForFunction(() => document.querySelector('[data-capy-href], [onclick*="location.href"]'));
  return violacoes;
}

test.describe('celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('Minha conta: a Trilha do menu de baixo abre, sem violar a regra de segurança', async ({ page }) => {
    const violacoes = await abrir(page, 'account.html');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__violacoes)).toEqual([]);
    expect(violacoes).toEqual([]);
    await page.locator('#mobile-nav-placeholder').getByRole('button', { name: /Trilha/ }).tap();
    await page.waitForURL(/\/learn\.html$/);
  });

  test('Minha conta: Yara AI abre direto pelo menu de baixo', async ({ page }) => {
    const violacoes = await abrir(page, 'account.html');
    const nav = page.locator('#mobile-nav-placeholder .lg-barra');
    await expect(nav.getByRole('button', { name: 'Jogos', exact: true })).toHaveCount(0);
    await nav.getByRole('button', { name: 'Yara AI', exact: true }).tap();
    await page.waitForURL(/\/ai_chat\.html$/);
    expect(violacoes).toEqual([]);
  });

  test('Cursos: Jogos fica acessível no Mais do menu de baixo', async ({ page }) => {
    await abrir(page, 'classes.html');
    await page.locator('#mobile-nav-placeholder .lg-barra').getByRole('button', { name: 'Mais', exact: true }).tap();
    await expect(page.locator('#more-sheet-overlay')).not.toHaveAttribute('hidden', '');
    await page.locator('#more-sheet').getByRole('button', { name: 'Jogos', exact: true }).tap();
    await page.waitForURL(/\/5_Game_Pavilion_Forest_Edition\.html$/);
  });
});

test.describe('computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Minha conta: Cursos no menu lateral, a logo e o "Sair" funcionam', async ({ page }) => {
    const violacoes = await abrir(page, 'account.html', { logoQuebrada: true });
    // a logo quebrada vira a capivara, sem onerror="..." no HTML
    await expect(page.locator('#top-nav-placeholder')).toContainText('🐾');
    expect(await page.evaluate(() => window.__violacoes)).toEqual([]);
    expect(violacoes).toEqual([]);
    await page.locator('#side-nav-placeholder button[title="Cursos"]').click();
    await page.waitForURL(/\/classes\.html$/);

    await page.goto('/account.html');
    await page.locator('#top-nav-placeholder').evaluate(n => {
      const b = [...n.querySelectorAll('button')].find(x => /Sign Out/.test(x.textContent));
      b.click();
    });
    await page.waitForURL(/4_Login_Capy_Yara_Welcomes_You\.html/);
  });
});

// Itens que existiam no site sem nenhum caminho pelo menu (30/nov/2026).
const NOVOS = [
  { nome: /Preparação/, pagina: /\/preparacao\.html$/ },
  { nome: /Story Time/, pagina: /\/story_time\.html$/ },
  { nome: /Ranking/, pagina: /\/leaderboard\.html$/ },
  { nome: /Smart Notebook/, pagina: /\/smart_notebook\.html$/ },
  { nome: /Reading Room/, pagina: /\/reading_room\.html$/ },
  { nome: /Desafio do dia/, pagina: /\/daily_challenge\.html$/ },
];

test.describe('Mais (celular): Preparação, Story Time e Ranking', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  for (const item of NOVOS) {
    test(`o Mais leva a ${item.nome.source}`, async ({ page }) => {
      await abrir(page, 'classes.html');
      await page.locator('#mobile-nav-placeholder').getByRole('button', { name: /Mais/ }).tap();
      await page.locator('#more-sheet').getByRole('button', { name: item.nome }).tap();
      await page.waitForURL(item.pagina);
    });
  }
});

test('menu lateral (computador): Preparação, Story Time e Ranking, também na Minha conta', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page, 'account.html');
  for (const titulo of ['Preparação de aula', 'Story Time', 'Ranking', 'Smart Notebook', 'Reading Room', 'Desafio do dia']) {
    await expect(page.locator(`#side-nav-placeholder button[title="${titulo}"]`)).toHaveCount(1);
  }
  await page.locator('#side-nav-placeholder button[title="Ranking"]').evaluate(b => b.click());
  await page.waitForURL(/\/leaderboard\.html$/);
});
