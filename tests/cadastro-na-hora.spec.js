// Cadastro na hora (11/dez/2026): criar conta com e-mail entra direto, sem
// esperar e-mail de confirmação. E-mail repetido (409) mostra dois caminhos,
// 429 pede para esperar, e a "Minha conta" oferece comprovar o e-mail só quando
// o /api/me diz emailComprovado === false (é o que libera a ligação grátis).
// Todas as rotas /api são dubladas e as páginas rodam com a CSP estrita do
// vercel.json: nenhum pedido sai para a internet.
const { test, expect } = require('playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const LOGIN = '/4_Login_Capy_Yara_Welcomes_You.html';
const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
const CSP_RIGIDA = vercel.headers.find(h => h.source.includes('account.html'))
  .headers.find(h => /content-security-policy/i.test(h.key)).value;

async function dublar(page, { signup, me, sessao = null } = {}) {
  const calls = [];
  const violacoes = [];
  // O "Loading media from 'data:audio/wav…'" é o destrave de som do
  // components.js no 1º toque (já existia antes deste teste): fica de fora.
  page.on('console', m => {
    const t = m.text();
    if (/Content Security Policy/i.test(t) && !/^Loading media from/.test(t)) violacoes.push(t.slice(0, 140));
  });
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    const p = url.pathname;
    if (!/^127\.0\.0\.1$|^localhost$/.test(url.hostname)) return route.abort();
    if (p.startsWith('/api/')) {
      calls.push({ path: p, method: req.method(), body: req.postData() });
      if (p === '/api/auth/session') {
        return sessao ? route.fulfill({ json: { ok: true, user: sessao, csrfToken: 'csrf-teste' } })
          : route.fulfill({ status: 401, json: { error: 'authentication_required' } });
      }
      if (p === '/api/auth/providers') return route.fulfill({ json: { ok: true, google: true, apple: false } });
      if (p === '/api/auth/signup' && signup) return route.fulfill(signup);
      if (p === '/api/auth/magic-link') return route.fulfill({ json: { ok: true } });
      if (p === '/api/me') return route.fulfill({ json: me || { plan: 'free', planExpiresAt: null, vozTeste: 'disponivel' } });
      if (p === '/api/profile') return route.fulfill({ json: { onboarding_complete: true } });
      if (p === '/api/db') return route.fulfill({ json: null });
      return route.fulfill({ json: {} });
    }
    if (['/onboarding.html', '/6_Home_Forest_Expedition.html', '/learn.html'].includes(p)) {
      return route.fulfill({ contentType: 'text/html', body: `<!doctype html><title>${p.slice(1)}</title>` });
    }
    if (req.resourceType() === 'document' && /\/(account|4_Login_Capy_Yara_Welcomes_You)\.html$/.test(p)) {
      const r = await route.fetch();
      return route.fulfill({ response: r, headers: { ...r.headers(), 'content-security-policy': CSP_RIGIDA } });
    }
    return route.continue();
  });
  return { calls, violacoes };
}

async function preencherCadastro(page, email = 'caio@example.test') {
  await page.goto(LOGIN + '#signup');
  await expect(page.locator('#form-signup')).toBeVisible();
  await page.fill('#signup-name', 'Caio');
  await page.fill('#signup-email', email);
  await page.fill('#signup-password', 'capivara feliz na trilha');
  await page.fill('#signup-confirm', 'capivara feliz na trilha');
  await page.locator('#form-signup').getByRole('button', { name: 'Criar conta' }).click();
}

test('criar conta entra na hora: vai para o onboarding sem pedir confirmação de e-mail', async ({ page }) => {
  const { calls, violacoes } = await dublar(page, {
    signup: { status: 201, json: { ok: true, verificationRequired: false, user: { id: 'u3', name: 'Caio', role: 'student' }, csrfToken: 'csrf-signup' } },
  });
  await preencherCadastro(page);
  await expect(page.locator('#success-title')).toHaveText(/Boas-vindas, Caio/);
  await expect(page.locator('body')).not.toContainText(/Confira seu e-mail/);
  await expect(page).toHaveURL(/onboarding\.html$/);
  const envio = calls.find(c => c.path === '/api/auth/signup');
  expect(JSON.parse(envio.body)).toMatchObject({ name: 'Caio', email: 'caio@example.test' });
  expect(violacoes).toEqual([]);
});

test('e-mail que já tem conta: mensagem e os dois botões funcionam', async ({ page }) => {
  const { calls, violacoes } = await dublar(page, {
    signup: { status: 409, json: { ok: false, error: 'email_em_uso', message: 'Esse e-mail já tem conta.' } },
  });
  await preencherCadastro(page, 'bia@example.test');
  const caixa = page.locator('#email-em-uso');
  await expect(caixa).toBeVisible();
  await expect(caixa).toContainText('Esse e-mail já tem conta.');
  await expect(caixa.getByRole('button', { name: 'Entrar' })).toBeVisible();
  await expect(caixa.getByRole('button', { name: 'Receber link de acesso' })).toBeVisible();

  // Entrar: abre o formulário de login com o e-mail preenchido.
  await caixa.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.locator('#form-login')).toBeVisible();
  await expect(page.locator('#login-email')).toHaveValue('bia@example.test');
  await expect(page.locator('#login-password')).toBeFocused();
  await expect(caixa).toBeHidden();

  // De volta ao cadastro, o mesmo 409, e agora o link de acesso.
  await page.locator('#bottom-hint').getByRole('button', { name: 'Criar conta grátis' }).click();
  await page.locator('#form-signup').getByRole('button', { name: 'Criar conta' }).click();
  await expect(caixa).toBeVisible();
  await caixa.getByRole('button', { name: 'Receber link de acesso' }).click();
  await expect(page.locator('#magic-modal')).toContainText('Confira seu e-mail');
  const pedido = calls.find(c => c.path === '/api/auth/magic-link');
  expect(JSON.parse(pedido.body)).toEqual({ email: 'bia@example.test' });
  expect(violacoes).toEqual([]);
});

test('muitas tentativas (429): pede para esperar um minuto', async ({ page }) => {
  await dublar(page, { signup: { status: 429, json: { error: 'rate_limited', message: 'Too many requests' } } });
  await preencherCadastro(page);
  await expect(page.locator('#err-signup-general')).toHaveText('Muitas tentativas. Espere um minuto e tente de novo.');
  await expect(page).toHaveURL(/4_Login_Capy_Yara_Welcomes_You\.html/);
});

const ALUNA = { id: 'aluna-teste', name: 'Ana Souza', email: 'ana@example.test', role: 'student' };

async function abrirConta(page, me) {
  await page.addInitScript(a => localStorage.setItem('capySession', JSON.stringify(a)), ALUNA);
  const r = await dublar(page, { me, sessao: ALUNA });
  await page.goto('/account.html');
  return r;
}

test('Minha conta com e-mail não comprovado: cartão aparece e envia o link de confirmação', async ({ page }) => {
  const { calls, violacoes } = await abrirConta(page, { plan: 'free', planExpiresAt: null, vozTeste: 'disponivel', emailComprovado: false });
  const card = page.locator('#confirmar-email');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Confirme seu e-mail para liberar a ligação grátis com a Yara');
  await expect(page.locator('#confirmar-email-endereco')).toHaveText('ana@example.test');
  await card.getByRole('button', { name: 'Enviar link de confirmação' }).click();
  await expect(page.locator('#confirmar-email-status')).toHaveText('Enviamos um link para seu e-mail. Abra no mesmo aparelho.');
  const pedido = calls.find(c => c.path === '/api/auth/magic-link');
  expect(JSON.parse(pedido.body)).toEqual({ email: 'ana@example.test' });
  expect(pedido.method).toBe('POST');
  expect(violacoes).toEqual([]);
});

test('Minha conta com e-mail comprovado (ou sem o campo): o cartão não aparece', async ({ page }) => {
  await abrirConta(page, { plan: 'free', planExpiresAt: null, vozTeste: 'disponivel', emailComprovado: true });
  await expect(page.locator('#profile-name')).toHaveText('Ana Souza');
  await page.waitForTimeout(800);
  await expect(page.locator('#confirmar-email')).toBeHidden();

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await abrirConta(page, { plan: 'free', planExpiresAt: null, vozTeste: 'disponivel' });
  await page.waitForTimeout(500);
  await expect(page.locator('#confirmar-email')).toBeHidden();
});

test.describe('fotos no celular', () => {
  test.use({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const PASTA = process.env.FOTOS_CADASTRO;

  test('cadastro com e-mail repetido e cartão da conta', async ({ page }) => {
    test.skip(!PASTA, 'defina FOTOS_CADASTRO para gravar as fotos');
    fs.mkdirSync(PASTA, { recursive: true });
    await dublar(page, { signup: { status: 409, json: { ok: false, error: 'email_em_uso', message: 'x' } } });
    await page.goto(LOGIN + '#signup');
    await page.screenshot({ path: path.join(PASTA, '1-cadastro.png'), fullPage: true });
    await preencherCadastro(page, 'bia@example.test');
    await expect(page.locator('#email-em-uso')).toBeVisible();
    await page.locator('#email-em-uso').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(PASTA, '2-email-ja-tem-conta.png') });

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await abrirConta(page, { plan: 'free', vozTeste: 'disponivel', emailComprovado: false });
    await expect(page.locator('#confirmar-email')).toBeVisible();
    await page.locator('#confirmar-email').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(PASTA, '3-conta-confirmar-email.png') });
    await page.locator('#confirmar-email-btn').tap();
    await expect(page.locator('#confirmar-email-status')).toBeVisible();
    await page.evaluate(() => window.scrollBy(0, 160));
    await page.screenshot({ path: path.join(PASTA, '4-conta-link-enviado.png') });
  });
});
