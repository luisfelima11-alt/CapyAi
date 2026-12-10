// Tela de login nova (7/dez): Google em primeiro, e-mail atrás de um link,
// sem abas, termos no rodapé e selo "Último acesso com …". Todas as rotas
// /api são dubladas: o teste nunca toca no login de verdade.
const { test, expect } = require('playwright/test');

const LOGIN = '/4_Login_Capy_Yara_Welcomes_You.html';

async function dublarApi(page, { google = true, apple = false, login, signup } = {}) {
  const calls = [];
  await page.route('**/api/**', async route => {
    const req = route.request();
    const url = new URL(req.url());
    calls.push({ path: url.pathname, method: req.method(), body: req.postData() });
    const p = url.pathname;
    if (p === '/api/auth/session') return route.fulfill({ status: 401, json: { error: 'authentication_required' } });
    if (p === '/api/auth/providers') return route.fulfill({ json: { ok: true, google, apple } });
    if (p === '/api/auth/login' && login) return route.fulfill({ json: { ok: true, user: login, csrfToken: 'csrf-login' } });
    if (p === '/api/auth/signup' && signup) return route.fulfill({ status: 201, json: { ok: true, verificationRequired: false, user: signup, csrfToken: 'csrf-signup' } });
    if (p === '/api/auth/magic-link') return route.fulfill({ json: { ok: true } });
    if (p.startsWith('/api/auth/oauth/')) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>OAuth dublado</title>' });
    if (p === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
    if (p === '/api/db') return route.fulfill({ json: null });
    return route.fulfill({ status: 401, json: { error: 'unexpected_mock_request' } });
  });
  for (const pagina of ['6_Home_Forest_Expedition.html', 'onboarding.html']) {
    await page.route('**/' + pagina, r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><title>${pagina}</title>` }));
  }
  return calls;
}

test('sem abas, Google em primeiro, e-mail escondido, termos no rodapé', async ({ page }) => {
  await dublarApi(page);
  await page.goto(LOGIN);
  await expect(page.locator('#btn-google')).toBeVisible();
  await expect(page.locator('#btn-google')).toHaveAttribute('href', '/api/auth/oauth/google');
  await expect(page.locator('#btn-apple')).toBeHidden();
  await expect(page.locator('#tab-login, #tab-signup, .pill-tabs')).toHaveCount(0);
  await expect(page.getByText('Bem-vindo de volta 👋')).toHaveCount(0);
  await expect(page.locator('img[src="yara-welcome.jpg"]')).toBeVisible();
  await expect(page.locator('#login-email')).toBeHidden();
  await expect(page.locator('footer a[href="termos.html"]')).toBeVisible();
  await expect(page.locator('footer a[href="privacidade.html"]')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/gram[aá]tica|grammar/i);

  await page.getByRole('button', { name: /Continuar com e-mail/ }).click();
  await expect(page.locator('#login-email')).toBeVisible();
  await expect(page.locator('#btn-email')).toHaveAttribute('aria-expanded', 'true');
});

test('Google: o clique vai para /api/auth/oauth/google e o selo aparece depois da sessão', async ({ page }) => {
  await dublarApi(page);
  await page.goto(LOGIN);
  await page.locator('#btn-google').click();
  await expect(page).toHaveURL(/\/api\/auth\/oauth\/google$/);
  expect(await page.evaluate(() => localStorage.getItem('capyLoginPendente'))).toBe('google');

  // Volta do Google com sessão: o auth-secure.js confirma o selo.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route('**/api/auth/session', r => r.fulfill({ json: { ok: true, user: { id: 'u1', name: 'Ana', role: 'student' }, csrfToken: 'c' } }));
  await page.route('**/learn.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><script src="/auth-secure.js?v=seg3"></script>' }));
  await page.goto('/learn.html');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('capyUltimoLogin'))).toBe('google');

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await dublarApi(page);
  await page.goto(LOGIN);
  await expect(page.locator('[data-selo="google"]')).toBeVisible();
  await expect(page.locator('[data-selo="google"]')).toHaveText('Último acesso com Google');
  await expect(page.locator('[data-selo="email"]')).toBeHidden();
});

test('e-mail e senha continuam entrando e gravam o selo de e-mail', async ({ page }) => {
  const calls = await dublarApi(page, { login: { id: 'u2', name: 'Bia', role: 'student' } });
  await page.goto(LOGIN);
  await page.getByRole('button', { name: /Continuar com e-mail/ }).click();
  await page.fill('#login-email', 'bia@example.test');
  await page.fill('#login-password', 'uma-senha-qualquer');
  await page.locator('#form-login').getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/6_Home_Forest_Expedition\.html$/);
  expect(calls.some(c => c.path === '/api/auth/login' && c.method === 'POST')).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('capyUltimoLogin'))).toBe('email');

  await page.goto(LOGIN);
  await expect(page.locator('[data-selo="email"]')).toBeVisible();
});

test('criar conta grátis abre o cadastro (Capy, nome, senha de 12+) e funciona', async ({ page }) => {
  const calls = await dublarApi(page, { signup: { id: 'u3', name: 'Caio', role: 'student' } });
  await page.goto(LOGIN);
  await page.locator('#bottom-hint').getByRole('button', { name: 'Criar conta grátis' }).click();
  await expect(page.locator('#form-signup')).toBeVisible();
  await expect(page.locator('#avatar-row .capy-skin-option').first()).toBeVisible();
  await page.fill('#signup-name', 'Caio');
  await page.fill('#signup-email', 'caio@example.test');
  await page.fill('#signup-password', 'curta');
  await page.fill('#signup-confirm', 'curta');
  await page.locator('#form-signup').getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.locator('#err-signup-password')).toHaveText('Use pelo menos 12 caracteres.');
  await page.fill('#signup-password', 'capivara feliz na trilha');
  await page.fill('#signup-confirm', 'capivara feliz na trilha');
  await page.locator('#form-signup').getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL(/onboarding\.html$/);
  const envio = calls.find(c => c.path === '/api/auth/signup');
  expect(JSON.parse(envio.body)).toMatchObject({ name: 'Caio', email: 'caio@example.test' });
});

test('#signup (convite do limite de IA) abre o cadastro direto', async ({ page }) => {
  await dublarApi(page);
  await page.goto(LOGIN + '#signup');
  await expect(page.locator('#form-signup')).toBeVisible();
});

test('link de acesso por e-mail: texto claro e chama /api/auth/magic-link', async ({ page }) => {
  const calls = await dublarApi(page);
  await page.goto(LOGIN);
  await page.getByRole('button', { name: /Continuar com e-mail/ }).click();
  await expect(page.getByText('Entrar com link no e-mail')).toHaveCount(0);
  await page.fill('#login-email', 'dani@example.test');
  await page.getByRole('button', { name: /receber link de acesso por e-mail/ }).click();
  await expect(page.locator('#magic-modal')).toContainText('Confira seu e-mail');
  await expect(page.locator('#magic-modal')).toContainText('Criar conta grátis');
  const pedido = calls.find(c => c.path === '/api/auth/magic-link');
  expect(JSON.parse(pedido.body)).toEqual({ email: 'dani@example.test' });
});

test('sem Google ligado, o formulário de e-mail já aparece aberto', async ({ page }) => {
  await dublarApi(page, { google: false });
  await page.goto(LOGIN);
  await expect(page.locator('#login-email')).toBeVisible();
  await expect(page.locator('#btn-google')).toBeHidden();
});

test('volta cancelada do Google mostra aviso curto', async ({ page }) => {
  await dublarApi(page);
  await page.goto(LOGIN + '?reason=oauth_cancelado');
  await expect(page.locator('#aviso-login')).toHaveText(/login com Google foi cancelado/);
});

test('celular 390 px: sem rolagem lateral e Google visível sem rolar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await dublarApi(page);
  await page.goto(LOGIN);
  await expect(page.locator('#btn-google')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const caixa = await page.locator('#btn-google').boundingBox();
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(844);
});

for (const limited of [false, true]) {
  test(limited ? 'intervalo de envio em português, sem erro de senha' : 'confirmação por e-mail não aparece como erro de campo', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await dublarApi(page);
    let requests = 0;
    await page.route('**/api/auth/signup', async route => {
      requests++;
      await route.fulfill(limited
        ? { status: 429, json: { error: 'signup_rate_limited', message: 'Aguarde 55 segundos antes de tentar de novo.' } }
        : { status: 202, json: { ok: true, verificationRequired: true } });
    });
    await page.goto(LOGIN + '#signup');
    await page.fill('#signup-name', 'Estudante');
    await page.fill('#signup-email', 'aluno@example.test');
    await page.fill('#signup-password', 'senha fictícia para teste');
    await page.fill('#signup-confirm', 'senha fictícia para teste');
    await page.locator('#btn-signup').click({ clickCount: 2 });
    await expect(page.locator('#status-signup')).toContainText(limited ? 'Aguarde 55 segundos' : 'Confira seu e-mail para confirmar a conta');
    await expect(page.locator('#status-signup')).toContainText('spam');
    await expect(page.locator('#err-signup-email')).toBeHidden();
    await expect(page.locator('#err-signup-password')).toBeHidden();
    await expect(page.locator('#btn-signup')).toBeDisabled();
    expect(requests).toBe(1);
  });
}

test('a tela de criar conta oferece Google e mantém o cadastro por e-mail', async ({ page }) => {
  await dublarApi(page);
  await page.goto(LOGIN + '#signup');
  await expect(page.getByRole('link', { name: 'Criar conta com Google' })).toBeVisible();
  await expect(page.locator('#signup-email')).toBeVisible();
  await page.getByRole('link', { name: 'Criar conta com Google' }).click();
  await expect(page).toHaveURL(/\/api\/auth\/oauth\/google$/);
  expect(await page.evaluate(() => localStorage.getItem('capyLoginPendente'))).toBe('google');
});

test('onboarding de primeiro acesso espera o cookie de sessão no navegador limpo', async ({ page }) => {
  await page.route('**/api/**', async route => {
    const p = new URL(route.request().url()).pathname;
    if (p === '/api/auth/session') {
      await new Promise(resolve => setTimeout(resolve, 350));
      return route.fulfill({ json: { user: { id: 'primeiro', name: 'Aluno Teste', role: 'student' }, csrfToken: 'csrf-teste' } });
    }
    if (p === '/api/profile') return route.fulfill({ json: { onboarding_complete: false } });
    return route.fulfill({ json: null });
  });
  await page.goto('/onboarding.html');
  await expect.poll(() => page.evaluate(() => window.Auth?.getSession()?.id)).toBe('primeiro');
  await expect(page).toHaveURL(/onboarding\.html$/);
});

test('cadastro: e-mail inválido não envia; falha de rede não acusa a senha', async ({ page }) => {
  const calls = await dublarApi(page);
  await page.goto(LOGIN + '#signup');
  await page.fill('#signup-name', 'Estudante');
  await page.fill('#signup-email', 'email-invalido');
  await page.fill('#signup-password', 'senha fictícia para teste');
  await page.fill('#signup-confirm', 'senha fictícia para teste');
  await page.locator('#signup-confirm').press('Enter');
  await expect(page.locator('#err-signup-email')).toHaveText('Digite um e-mail válido.');
  expect(calls.some(c => c.path === '/api/auth/signup')).toBe(false);
  await page.route('**/api/auth/signup', route => route.abort());
  await page.fill('#signup-email', 'teste@example.test');
  await page.locator('#signup-confirm').press('Enter');
  await expect(page.locator('#err-signup-general')).toContainText('Não foi possível concluir o cadastro');
  await expect(page.locator('#err-signup-password')).toBeHidden();
  await expect(page.locator('#btn-signup')).toBeEnabled();
});
