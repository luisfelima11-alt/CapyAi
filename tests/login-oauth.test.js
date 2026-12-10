'use strict';

// Login com Google (e Apple na fase 2) via Supabase OAuth — 7/dez.
// O servidor de verdade (api/index.js + api/security.js) roda num contexto VM
// com Supabase e banco falsos: nenhuma chamada de rede real.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://www.capyenglish.com.br';
const SB = 'mock-auth.supabase.test';
const USER = { id: 'auth-google-student', email: 'aluno@example.test', email_confirmed_at: '2026-12-07T00:00:00Z',
  user_metadata: { full_name: 'Aluno Google' }, app_metadata: { role: 'student', provider: 'google' } };
const ACCOUNT = { id: 'app-google-student', auth_user_id: USER.id, email: USER.email, name: 'Aluno Google', avatar: '🐾' };
const SESSION = { access_token: 'mock-google-access', refresh_token: 'mock-google-refresh', expires_in: 3600, user: USER };

function response(status, data) {
  return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(data), json: async () => data };
}

function harness(options = {}) {
  const env = {
    NODE_ENV: 'production', APP_ORIGIN: ORIGIN,
    SUPABASE_URL: `https://${SB}`,
    SUPABASE_PUBLISHABLE_KEY: 'mock-public-key', SUPABASE_SECRET_KEY: 'mock-secret-key',
    SESSION_COOKIE_SECRET: 'mock-cookie-signing-secret',
    ...(options.env || {}),
  };
  const calls = [], unexpected = [];
  async function mockFetch(input, init = {}) {
    const url = new URL(String(input));
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, init, body });
    if (url.hostname !== SB) { unexpected.push(String(input)); throw new Error('Unexpected network destination'); }
    if (url.pathname === '/auth/v1/settings') {
      if (options.settingsFail) return response(503, { error_code: 'mock_unavailable' });
      return response(200, { external: { email: true, google: Boolean(options.google), apple: Boolean(options.apple) } });
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
      if (options.exchangeFail) return response(400, { error_code: 'flow_state_expired', msg: 'expired' });
      return response(200, SESSION);
    }
    if (url.pathname === '/auth/v1/verify') return response(200, SESSION);
    if (url.pathname === '/rest/v1/rpc/consume_rate_limit') {
      return response(200, [{ allowed: !options.limited, used: 1, retry_after: 60 }]);
    }
    if (url.pathname === '/rest/v1/user_profiles') {
      assert.equal(init.headers.Authorization, 'Bearer ' + SESSION.access_token);
      if (options.profileFailure) return response(503, {});
      return response(200, options.firstSignup ? [] : [{ onboarding_complete: true }]);
    }
    if (url.pathname === '/rest/v1/accounts' && init.method === 'POST' && options.firstSignup) {
      return response(201, [body]);
    }
    if (url.pathname === '/rest/v1/accounts' && String(init.method || 'GET').toUpperCase() === 'GET') {
      if (options.firstSignup) return response(200, []);
      if (options.duplicate) {
        return response(200, url.searchParams.has('auth_user_id') ? [] : [ACCOUNT, { ...ACCOUNT, id: 'outra' }]);
      }
      return response(200, [ACCOUNT]);
    }
    unexpected.push(url.pathname + ' ' + (init.method || 'GET'));
    throw new Error('Unexpected database/network operation');
  }
  const common = {
    Buffer, URL, URLSearchParams, TextEncoder, AbortController,
    process: { env, nextTick: process.nextTick.bind(process) }, fetch: mockFetch,
    console: { log() {}, warn() {}, error() {} },
    setTimeout: () => ({ unref() {} }), clearTimeout() {},
  };
  function load(filename, security) {
    const module = { exports: {} };
    const context = vm.createContext({ ...common, module, exports: module.exports,
      require(name) {
        if (name === '../capy-skins') return require('../capy-skins');
        if (name === 'crypto') return crypto;
        if (name === './security' && security) return security;
        if (name === 'https') return { request() { unexpected.push('https.request'); throw new Error('Unexpected HTTPS'); } };
        throw new Error('Unexpected module dependency: ' + name);
      },
    });
    vm.runInContext(fs.readFileSync(path.join(ROOT, filename), 'utf8'), context, { filename });
    return module.exports;
  }
  const security = load('api/security.js');
  const handler = load('api/index.js', security);
  async function call({ method = 'GET', url, headers = {} }) {
    const req = new EventEmitter();
    req.method = method; req.url = url;
    req.headers = { host: 'www.capyenglish.com.br', ...headers };
    req.socket = { remoteAddress: '127.0.0.1' }; req.destroy = () => {};
    const res = new EventEmitter();
    res.statusCode = 200; res.headers = {}; res.body = ''; res.headersSent = false; res.writableEnded = false;
    res.setHeader = (name, value) => { res.headers[name.toLowerCase()] = value; };
    res.getHeader = name => res.headers[name.toLowerCase()];
    res.status = code => { res.statusCode = code; return res; };
    res.end = value => { if (value) res.body += String(value); res.headersSent = res.writableEnded = true; res.emit('finish'); return res; };
    res.json = value => { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(value)); };
    const pending = handler(req, res);
    process.nextTick(() => req.emit('end'));
    await pending;
    assert.deepEqual(unexpected, [], 'every auth and database call must be mocked');
    return res;
  }
  return { call, calls, names: security.COOKIE_NAMES };
}

const setCookies = res => Array.from(res.headers['set-cookie'] || []);
function cookieValue(res, name) {
  const all = setCookies(res).filter(c => c.startsWith(name + '='));
  return all.length ? decodeURIComponent(all[all.length - 1].split(';')[0].slice(name.length + 1)) : '';
}
const location = res => new URL(res.headers.location, ORIGIN);

test('providers: lê o painel do Supabase, guarda por alguns minutos e responde false se falhar', async () => {
  const h = harness({ google: true });
  const a = await h.call({ url: '/api/auth/providers' });
  assert.equal(a.statusCode, 200);
  assert.deepEqual(JSON.parse(a.body), { ok: true, google: true, apple: false });
  await h.call({ url: '/api/auth/providers' });
  assert.equal(h.calls.filter(c => c.url.pathname === '/auth/v1/settings').length, 1, 'segunda leitura vem do cache');

  const off = harness({ settingsFail: true });
  const b = await off.call({ url: '/api/auth/providers' });
  assert.deepEqual(JSON.parse(b.body), { ok: true, google: false, apple: false });
});

test('oauth/google: 302 para o Supabase com PKCE, state em cookie HttpOnly e volta ao callback', async () => {
  const h = harness({ google: true });
  const res = await h.call({ url: '/api/auth/oauth/google' });
  assert.equal(res.statusCode, 302);
  const dest = new URL(res.headers.location);
  assert.equal(dest.host, SB);
  assert.equal(dest.pathname, '/auth/v1/authorize');
  assert.equal(dest.searchParams.get('provider'), 'google');
  assert.equal(dest.searchParams.get('code_challenge_method'), 's256');

  const verifier = cookieValue(res, h.names.pkce);
  assert.equal(dest.searchParams.get('code_challenge'), crypto.createHash('sha256').update(verifier).digest('base64url'));

  const volta = new URL(dest.searchParams.get('redirect_to'));
  assert.equal(volta.origin, ORIGIN);
  assert.equal(volta.pathname, '/api/auth/callback');
  assert.equal(volta.searchParams.get('next'), '/learn.html');
  assert.equal(volta.searchParams.get('welcome'), '1');
  const state = cookieValue(res, h.names.oauthState);
  assert.ok(state.length >= 43);
  assert.equal(volta.searchParams.get('st'), state);

  const stateCookie = setCookies(res).find(c => c.startsWith(h.names.oauthState + '='));
  assert.match(stateCookie, /HttpOnly/); assert.match(stateCookie, /Secure/); assert.match(stateCookie, /SameSite=Lax/);
  assert.match(h.names.oauthState, /^__Host-/);
});

test('oauth: destino só da lista fechada; provedor desconhecido 404; desligado volta ao login', async () => {
  const h = harness({ google: true });
  for (const [next, esperado] of [['/admin.html', '/admin.html'], ['https://evil.example', '/learn.html'], ['//evil.example', '/learn.html'], ['/account.html', '/learn.html']]) {
    const res = await h.call({ url: '/api/auth/oauth/google?next=' + encodeURIComponent(next) });
    const volta = new URL(new URL(res.headers.location).searchParams.get('redirect_to'));
    assert.equal(volta.searchParams.get('next'), esperado, next);
  }
  const desconhecido = await h.call({ url: '/api/auth/oauth/github' });
  assert.equal(desconhecido.statusCode, 404);

  const apple = await h.call({ url: '/api/auth/oauth/apple' });
  assert.equal(apple.statusCode, 302);
  assert.equal(location(apple).pathname, '/4_Login_Capy_Yara_Welcomes_You.html');
  assert.equal(location(apple).searchParams.get('reason'), 'oauth_indisponivel');
  assert.equal(cookieValue(apple, h.names.pkce), '', 'sem PKCE para provedor desligado');

  const limitado = await harness({ google: true, limited: true }).call({ url: '/api/auth/oauth/google' });
  assert.equal(location(limitado).searchParams.get('reason'), 'muitas_tentativas');
});

test('callback do Google com state certo: mesmos cookies do login e vai para learn.html', async () => {
  const h = harness({ google: true });
  const cookie = `${h.names.oauthState}=estado-certo-1234567890123456789012345678901; ${h.names.pkce}=verificador`;
  const res = await h.call({ url: '/api/auth/callback?code=codigo-google&next=%2Flearn.html&st=estado-certo-1234567890123456789012345678901', headers: { cookie } });
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.location, '/learn.html');
  assert.equal(cookieValue(res, h.names.access), 'mock-google-access');
  assert.equal(cookieValue(res, h.names.refresh), 'mock-google-refresh');
  assert.match(cookieValue(res, h.names.csrf), /^[A-Za-z0-9_-]{43}$/);
  const troca = h.calls.find(c => c.url.pathname === '/auth/v1/token');
  assert.deepEqual(troca.body, { auth_code: 'codigo-google', code_verifier: 'verificador' });
  assert.ok(setCookies(res).some(c => c.startsWith(h.names.oauthState + '=;')), 'state apagado');
});

test('callback com state errado ou sem cookie: 400 e nenhuma sessão', async () => {
  for (const cookie of [`x=1`, `${(harness().names).oauthState}=outro-estado`]) {
    const h = harness({ google: true });
    const res = await h.call({ url: '/api/auth/callback?code=c&st=estado-do-atacante', headers: { cookie: cookie + `; ${h.names.pkce}=v` } });
    assert.equal(res.statusCode, 400);
    assert.match(res.body, /invalid_oauth_state/);
    assert.equal(cookieValue(res, h.names.access), '');
    assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/token'), false, 'não troca o code');
  }
});

test('callback: cancelado no Google, code vencido e conta duplicada voltam ao login com aviso', async () => {
  const st = 'estado-certo-1234567890123456789012345678901';
  const cases = [
    [{}, `/api/auth/callback?error=access_denied&error_description=User%20cancelled&st=${st}`, 'oauth_cancelado'],
    [{ exchangeFail: true }, `/api/auth/callback?code=c&st=${st}`, 'oauth_falhou'],
    [{ duplicate: true }, `/api/auth/callback?code=c&st=${st}`, 'conta_em_revisao'],
  ];
  for (const [opts, url, motivo] of cases) {
    const h = harness({ google: true, ...opts });
    const res = await h.call({ url, headers: { cookie: `${h.names.oauthState}=${st}; ${h.names.pkce}=v` } });
    assert.equal(res.statusCode, 302, motivo);
    assert.equal(location(res).searchParams.get('reason'), motivo);
    assert.doesNotMatch(res.headers.location, /cancelled|expired/i, 'texto do provedor nunca vai para a tela');
    assert.equal(cookieValue(res, h.names.access), '', 'sem meia sessão');
  }
});

test('link mágico (token_hash): o GET só mostra o botão; o POST do botão entra', async () => {
  const h = harness();
  const pagina = await h.call({ url: '/api/auth/callback?token_hash=hash&type=magiclink&next=%2Flearn.html' });
  assert.equal(pagina.statusCode, 200);
  assert.match(pagina.body, /Quase lá!/);
  assert.equal(cookieValue(pagina, h.names.access), '', 'abrir o link não gasta o token');
  assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/verify'), false);
});

test('tela de login: sem abas, Google em primeiro, e-mail atrás de link, termos no rodapé', () => {
  const html = fs.readFileSync(path.join(ROOT, '4_Login_Capy_Yara_Welcomes_You.html'), 'utf8');
  assert.doesNotMatch(html, /id="tab-(login|signup)"|pill-tabs|Bem-vindo de volta 👋|Entre para continuar/);
  assert.match(html, /yara-welcome\.jpg/);
  assert.ok(html.indexOf('id="btn-google"') < html.indexOf('id="btn-email"'), 'Google antes do e-mail');
  assert.match(html, /id="painel-email" class="hidden"/);
  assert.match(html, /href="termos\.html"/);
  assert.match(html, /href="privacidade\.html"/);
  assert.match(html, /receber link de acesso por e-mail/);
  assert.doesNotMatch(html, /Entrar com link no e-mail/);
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /gram[aá]tica|grammar/i);
});

test('volta do Google sem code (com state certo) vai para o login, não para a página de link vencido', async () => {
  const st = 'estado-certo-1234567890123456789012345678901';
  const h = harness({ google: true });
  const res = await h.call({ url: `/api/auth/callback?st=${st}`, headers: { cookie: `${h.names.oauthState}=${st}; ${h.names.pkce}=v` } });
  assert.equal(res.statusCode, 302);
  assert.equal(location(res).searchParams.get('reason'), 'oauth_falhou');
});

test('primeiro cadastro Google cria o cadastro da Capy e vai ao onboarding; retorno entra na trilha', async () => {
  for (const options of [{ firstSignup: true }, {}, { profileFailure: true }]) {
    const h = harness({ google: true, ...options });
    const start = await h.call({ url: '/api/auth/oauth/google' });
    const retorno = new URL(new URL(start.headers.location).searchParams.get('redirect_to'));
    retorno.searchParams.set('code', 'codigo-ficticio-google');
    const cookie = `${h.names.oauthState}=${cookieValue(start,h.names.oauthState)}; ${h.names.pkce}=${cookieValue(start,h.names.pkce)}`;
    const res = await h.call({ url: retorno.pathname + retorno.search, headers: { cookie } });
    assert.equal(res.statusCode, 302);
    assert.equal(res.headers.location, options.firstSignup ? '/onboarding.html' : '/learn.html');
    assert.equal(cookieValue(res, h.names.access), SESSION.access_token);
    assert.equal(h.calls.filter(c => c.init.method === 'POST' && c.url.pathname === '/rest/v1/accounts').length, options.firstSignup ? 1 : 0);
    assert.ok(h.calls.some(c => c.url.pathname === '/rest/v1/user_profiles'));
  }
});
