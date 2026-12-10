'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://www.capyenglish.com.br';
const EMAIL = 'student@example.test';
const USER = { id: 'auth-mock-student', email: EMAIL, user_metadata: { name: 'Student' }, app_metadata: { role: 'student' } };
const ACCOUNT = { id: 'app-mock-student', auth_user_id: USER.id, email: EMAIL, name: 'Student', avatar: '🐾' };
const SESSION = { access_token: 'mock-access-token', refresh_token: 'mock-refresh-token', expires_in: 3600, user: USER };

function response(status, data) {
  return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(data), json: async () => data };
}

function harness(options = {}) {
  // Separate CommonJS VM contexts avoid require-cache and process.env cross-test
  // contamination. Env is configured before either real module is evaluated.
  const env = {
    NODE_ENV: 'production', APP_ORIGIN: ORIGIN,
    SUPABASE_URL: 'https://mock-auth.supabase.test',
    SUPABASE_PUBLISHABLE_KEY: 'mock-public-key', SUPABASE_SECRET_KEY: 'mock-secret-key',
    SESSION_COOKIE_SECRET: 'mock-cookie-signing-secret',
    ...(options.resendKey === false ? {} : { RESEND_API_KEY: 'mock-resend-key' }),
    ...(options.env || {}),
  };
  const calls = [], unexpected = [], logs = [];
  async function mockFetch(input, init = {}) {
    const url = new URL(String(input));
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, init, body });
    if (url.hostname === 'api.resend.com' && url.pathname === '/emails') {
      if (options.resendThrows) throw new Error('mock email transport unavailable');
      return response(options.resendStatus || 200, { id: 'mock-email' });
    }
    if (options.signup && url.hostname === 'api.pwnedpasswords.com') return response(200, {});
    if (url.hostname !== 'mock-auth.supabase.test') {
      unexpected.push(String(input)); throw new Error('Unexpected network destination');
    }
    if (options.signup && url.pathname === '/auth/v1/signup') {
      const attempts = calls.filter(c => c.url.pathname === '/auth/v1/signup').length;
      return attempts === 1 || options.signup === 'success' ? response(200, USER)
        : response(429, { error_code: 'over_email_send_rate_limit', msg: 'For security purposes, you can only request this after 55 seconds.' });
    }
    if (url.pathname === '/auth/v1/admin/generate_link') {
      if (options.generateFailure) return response(503, { error_code: 'mock_auth_unavailable' });
      return response(200, options.nestedHash
        ? { properties: { hashed_token: 'mock-hashed-token', user: USER } }
        : { hashed_token: 'mock-hashed-token', user: USER });
    }
    if (url.pathname === '/auth/v1/otp' && options.semConta && !options.authConfirmado) return response(400, { error_code: 'user_not_found' });
    if (url.pathname === '/auth/v1/otp') return response(options.otpFailure ? 503 : 200, options.otpFailure ? { error_code: 'mock_otp_unavailable' } : {});
    if (url.pathname === '/auth/v1/verify') {
      if (options.verifyExpired) return response(403, { error_code: 'otp_expired', msg: 'Email link is invalid or has expired' });
      return response(200, SESSION);
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') return response(200, SESSION);
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'refresh_token') return response(200, { ...SESSION, access_token: 'mock-refreshed-access', refresh_token: 'mock-refreshed-refresh' });
    if (url.pathname === '/auth/v1/user') {
      if (init.headers.Authorization === 'Bearer mock-stale-access') return response(401, { error_code: 'bad_jwt' });
      return response(200, USER);
    }
    if (url.pathname === '/rest/v1/rpc/consume_rate_limit') {
      const limited = options.limitSignup?.(body);
      return response(200, [{ allowed: !limited, used: limited ? body.p_limit : 1, retry_after: limited ? 42 : 60 }]);
    }
    if (options.contaDuplicada && url.pathname === '/rest/v1/accounts' && String(init.method || 'GET').toUpperCase() === 'GET') {
      return response(200, url.searchParams.has('auth_user_id') ? [] : [{ ...ACCOUNT, auth_user_id: null }, { ...ACCOUNT, id: 'outra-conta', auth_user_id: null }]);
    }
    if (url.pathname === '/rest/v1/accounts' && String(init.method || 'GET').toUpperCase() === 'GET') return response(200, options.semConta ? [] : [ACCOUNT]);
    if (options.skinWrite && url.pathname === '/rest/v1/accounts' && init.method === 'PATCH') {
      return response(200, options.emptySkinWrite ? [] : [{ id: ACCOUNT.id, avatar: body.avatar }]);
    }
    // Any unplanned write is a regression, including the unreachable legacy
    // home-made magic-link token/account implementation.
    unexpected.push(url.pathname + ' ' + (init.method || 'GET'));
    throw new Error('Unexpected database/network operation');
  }
  const common = {
    Buffer, URL, URLSearchParams, TextEncoder, AbortController,
    process: { env, nextTick: process.nextTick.bind(process) }, fetch: mockFetch,
    console: Object.fromEntries(['log', 'warn', 'error'].map(name => [name, (...args) => logs.push(args.join(' '))])),
    // O relogio falso nunca dispara, exceto quando o teste pede — e ai so a
    // espera do e-mail sem conta (700 a 1300 ms, tempo parecido com o de um
    // envio). O resto (o flush das metricas, por exemplo) continua parado.
    setTimeout: (fn, ms) => { if (options.timersImediatos && ms >= 700 && ms < 1300) Promise.resolve().then(fn); return { unref() {} }; },
    clearTimeout() {},
  };
  function load(filename, security) {
    const module = { exports: {} };
    const context = vm.createContext({ ...common, module, exports: module.exports,
      require(name) {
        if (name === '../capy-skins') return require('../capy-skins');
        if (name === 'crypto') return crypto;
        if (name === './security' && security) return security;
        if (name === 'https') return { request() { unexpected.push('https.request'); throw new Error('Unexpected HTTPS request'); } };
        throw new Error('Unexpected module dependency: ' + name);
      },
    });
    vm.runInContext(fs.readFileSync(path.join(ROOT, filename), 'utf8'), context, { filename });
    return module.exports;
  }
  const security = load('api/security.js');
  const handler = load('api/index.js', security);
  async function call({ method = 'POST', url = '/api/auth/magic-link', headers = {}, body = { email: EMAIL } } = {}) {
    const req = new EventEmitter();
    req.method = method; req.url = url;
    req.headers = { origin: ORIGIN, 'content-type': 'application/json', ...headers };
    req.socket = { remoteAddress: '127.0.0.1' }; req.destroy = () => {};
    const res = new EventEmitter();
    res.statusCode = 200; res.headers = {}; res.body = ''; res.headersSent = false; res.writableEnded = false;
    res.setHeader = (name, value) => { res.headers[name.toLowerCase()] = value; };
    res.getHeader = name => res.headers[name.toLowerCase()];
    res.status = code => { res.statusCode = code; return res; };
    res.end = value => { if (value) res.body += String(value); res.headersSent = res.writableEnded = true; res.emit('finish'); return res; };
    res.json = value => { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(value)); };
    const pending = handler(req, res);
    process.nextTick(() => { if (method !== 'GET' && body !== null) req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))); req.emit('end'); });
    await pending;
    assert.deepEqual(unexpected, [], 'all email, auth and database operations must be explicitly mocked');
    return res;
  }
  return { call, calls, logs, names: security.COOKIE_NAMES };
}

function cookies(res) { return Array.from(res.headers['set-cookie'] || []); }
test('skin save uses authenticated account and JWT, ignoring arbitrary IDs and extra fields', async () => {
  const h = harness({ skinWrite: true });
  const headers = { cookie: `${h.names.access}=mock-access-token; ${h.names.csrf}=test-csrf`, 'x-csrf-token': 'test-csrf' };
  const res = await h.call({ url: '/api/account/avatar', headers, body: { avatar: 'capy-gymbot', userId: 'victim', xp: 999999 } });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), { ok: true, avatar: 'capy-gymbot' });
  const write = h.calls.find(c => c.init.method === 'PATCH');
  assert.equal(write.url.searchParams.get('id'), 'eq.' + ACCOUNT.id);
  assert.deepEqual(write.body, { avatar: 'capy-gymbot' });
  assert.equal(write.init.headers.Authorization, 'Bearer mock-access-token');
  assert.equal(write.init.headers.apikey, 'mock-public-key');
});
test('skin save rejects missing CSRF, missing auth, unknown skin and empty database result', async () => {
  for (const scenario of ['csrf', 'auth', 'invalid', 'empty']) {
    const h = harness({ skinWrite: true, emptySkinWrite: scenario === 'empty' });
    const headers = { cookie: `${scenario === 'auth' ? '' : h.names.access + '=mock-access-token; '}${h.names.csrf}=test-csrf` };
    if (scenario !== 'csrf') headers['x-csrf-token'] = 'test-csrf';
    const res = await h.call({ url: '/api/account/avatar', headers, body: { avatar: scenario === 'invalid' ? '<img onerror=alert(1)>' : 'capy-bee' } });
    assert.equal(res.statusCode, { csrf:403, auth:401, invalid:400, empty:502 }[scenario], scenario);
    if (scenario !== 'empty') assert.equal(h.calls.some(c => c.init.method === 'PATCH'), false);
  }
});
function cookieValue(res, name) {
  const values = cookies(res).filter(item => item.startsWith(name + '='));
  return values.length ? decodeURIComponent(values[values.length - 1].split(';')[0].slice(name.length + 1)) : '';
}
function uniformSuccess(res) {
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), { ok: true });
  assert.doesNotMatch(res.body, /token|secret|verify|https?:|mock-hashed/i);
  assert.match(res.headers['cache-control'], /no-store/);
}
function assertOtpPkce(h, res) {
  const otp = h.calls.find(call => call.url.pathname === '/auth/v1/otp');
  assert.ok(otp, 'Supabase email fallback must be requested');
  assert.equal(otp.body.email, EMAIL);
  assert.equal(otp.body.create_user, false);
  assert.equal(otp.body.code_challenge_method, 's256');
  const verifier = cookieValue(res, h.names.magicPkce);
  assert.ok(verifier.length >= 43, 'PKCE verifier must be stored for callback');
  assert.equal(otp.body.code_challenge, crypto.createHash('sha256').update(verifier).digest('base64url'));
  const pkceCookie = cookies(res).find(value => value.startsWith(h.names.magicPkce + '='));
  assert.match(pkceCookie, /HttpOnly/); assert.match(pkceCookie, /Secure/); assert.match(pkceCookie, /SameSite=Lax/);
  const redirect = new URL(otp.url.searchParams.get('redirect_to'));
  assert.equal(redirect.origin, ORIGIN);
  assert.equal(redirect.pathname, '/api/auth/callback');
  assert.equal(redirect.searchParams.get('next'), '/learn.html');
  return verifier;
}

// 26/set: link mágico só para quem JÁ tem conta. O generate_link do tipo
// magiclink criava usuário para qualquer e-mail digitado (contas fantasma e
// e-mail para endereço inventado). E a resposta é a mesma com ou sem conta.
test('e-mail sem conta: nada e gerado nem enviado, e a resposta e identica', { timeout: 5_000 }, async () => {
  const h = harness({ semConta: true, timersImediatos: true }); const res = await h.call();
  uniformSuccess(res);
  assert.equal(h.calls.some(call => call.url.pathname === '/auth/v1/admin/generate_link'), false, 'não pode criar usuário');
  assert.equal(h.calls.find(call => call.url.pathname === '/auth/v1/otp')?.body.create_user, false);
  assert.equal(cookies(res).some(c => c.startsWith(h.names.magicPkce + '=')), true);
  assert.equal(h.calls.some(call => call.url.hostname === 'api.resend.com'), false);
});

test('missing Resend key falls back to PKCE Supabase OTP with a uniform private response', { timeout: 5_000 }, async () => {
  const h = harness({ resendKey: false }); const res = await h.call();
  uniformSuccess(res); assertOtpPkce(h, res);
  assert.equal(h.calls.some(call => call.url.hostname === 'api.resend.com'), false);
});

test('Resend 403 falls back exactly once to PKCE Supabase OTP', { timeout: 5_000 }, async () => {
  const h = harness({ resendStatus: 403 }); const res = await h.call();
  uniformSuccess(res); assertOtpPkce(h, res);
  assert.equal(h.calls.filter(call => call.url.pathname === '/auth/v1/otp').length, 1);
  assert.equal(h.calls.filter(call => call.url.hostname === 'api.resend.com').length, 1);
});

test('primary generation or mail transport failure falls back, while total provider failure remains uniform', { timeout: 5_000 }, async t => {
  for (const options of [{ generateFailure: true }, { resendThrows: true }, { resendKey: false, otpFailure: true }]) {
    await t.test(JSON.stringify(options), async () => {
      const h = harness(options); const res = await h.call();
      uniformSuccess(res); assertOtpPkce(h, res);
      assert.equal(h.calls.filter(call => call.url.pathname === '/auth/v1/otp').length, 1);
    });
  }
});

test('custom Resend success sends only a hashed-token callback link and never exposes it in the HTTP response', { timeout: 5_000 }, async t => {
  for (const nestedHash of [false, true]) {
    await t.test('nested hash: ' + nestedHash, async () => {
      const h = harness({ nestedHash }); const res = await h.call({ body: { email: '  STUDENT@example.test  ' } });
      uniformSuccess(res);
      assert.equal(h.calls.some(call => call.url.pathname === '/auth/v1/otp'), false);
      assert.equal(cookieValue(res, h.names.pkce), '');
      const generate = h.calls.find(call => call.url.pathname === '/auth/v1/admin/generate_link');
      assert.equal(generate.init.headers.apikey, 'mock-secret-key');
      assert.equal(generate.body.type, 'magiclink'); assert.equal(generate.body.email, EMAIL);
      const mail = h.calls.find(call => call.url.hostname === 'api.resend.com');
      assert.deepEqual(mail.body.to, [EMAIL]);
      const link = new URL(mail.body.html.match(/href="([^"]+)"/)[1]);
      assert.equal(link.origin, ORIGIN); assert.equal(link.pathname, '/api/auth/callback');
      assert.equal(link.searchParams.get('token_hash'), 'mock-hashed-token');
      assert.equal(link.searchParams.get('type'), 'magiclink'); assert.equal(link.searchParams.get('next'), '/learn.html');
      assert.equal(link.hash, '');
      assert.doesNotMatch(mail.body.html, /mock-secret-key|mock-access-token|mock-refresh-token/);
    });
  }
});

test('PKCE callback exchanges the exact fallback verifier and returns HttpOnly session cookies plus learn redirect', { timeout: 5_000 }, async () => {
  const h = harness({ resendKey: false }); const issued = await h.call();
  const verifier = assertOtpPkce(h, issued);
  const callback = await h.call({ method: 'GET', url: '/api/auth/callback?flow=magic&code=mock-auth-code&next=%2Flearn.html', headers: { cookie: h.names.magicPkce + '=' + encodeURIComponent(verifier) }, body: null });
  const exchange = h.calls.find(call => call.url.searchParams.get('grant_type') === 'pkce');
  assert.deepEqual(exchange.body, { auth_code: 'mock-auth-code', code_verifier: verifier });
  assert.equal(exchange.init.headers.apikey, 'mock-public-key');
  assert.equal(callback.statusCode, 302); assert.equal(callback.headers.location, '/learn.html');
  assert.equal(callback.body, ''); assert.equal(cookieValue(callback, h.names.access), SESSION.access_token);
  assert.equal(cookieValue(callback, h.names.refresh), SESSION.refresh_token);
  assert.match(cookies(callback).find(value => value.startsWith(h.names.access + '=')), /HttpOnly; Secure/);
  assert.match(cookies(callback).find(value => value.startsWith(h.names.magicPkce + '=')), /Max-Age=0/);
});

// 07/dez/2026 (caso do Jadson): o GET do link gastava o token na hora, sem toque
// (robô de prévia do WhatsApp incluído), e o link vencido mostrava um JSON técnico.
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };
const CORPO_LINK = 'token_hash=mock-hashed-token&type=magiclink&next=%2Flearn.html';

test('GET do link de acesso NAO gasta o token: so mostra o botao Entrar', { timeout: 5_000 }, async () => {
  const h = harness();
  const pagina = await h.call({ method: 'GET', url: '/api/auth/callback?token_hash=mock-hashed-token&type=magiclink&next=%2Flearn.html', body: null });
  assert.equal(h.calls.some(call => call.url.pathname === '/auth/v1/verify'), false, 'abrir o link não pode consumir o token');
  assert.equal(pagina.statusCode, 200);
  assert.match(pagina.headers['content-type'], /text\/html/);
  assert.match(pagina.headers['cache-control'], /no-store/);
  assert.equal(cookieValue(pagina, h.names.access), '');
  assert.match(pagina.body, /<form method="post" action="\/api\/auth\/callback">/);
  assert.match(pagina.body, /name="token_hash" value="mock-hashed-token"/);
  assert.match(pagina.body, />Entrar</);
  assert.doesNotMatch(pagina.body, /<script/i);
});

test('GET do link escapa o que vem na URL e nunca leva o next para fora do site', { timeout: 5_000 }, async () => {
  const h = harness();
  const pagina = await h.call({ method: 'GET', url: '/api/auth/callback?token_hash=%22%3E%3Cimg%20src%3Dx%3E&type=magiclink&next=https%3A%2F%2Fevil.example', body: null });
  assert.doesNotMatch(pagina.body, /<img/);
  assert.match(pagina.body, /value="&quot;&gt;&lt;img src=x&gt;"/);
  assert.match(pagina.body, /name="next" value="\/account.html"/);
});

test('POST do botao Entrar verifica o token, cria a sessao e leva ao destino', { timeout: 5_000 }, async () => {
  const h = harness();
  const callback = await h.call({ method: 'POST', url: '/api/auth/callback', headers: FORM, body: CORPO_LINK });
  const verify = h.calls.find(call => call.url.pathname === '/auth/v1/verify');
  assert.deepEqual(verify.body, { token_hash: 'mock-hashed-token', type: 'magiclink' });
  assert.equal(callback.statusCode, 303); assert.equal(callback.headers.location, '/learn.html');
  assert.equal(callback.body, ''); assert.equal(cookieValue(callback, h.names.access), SESSION.access_token);
});

test('POST do botao vindo de outro site e recusado antes de tocar no token', { timeout: 5_000 }, async () => {
  const h = harness();
  const res = await h.call({ method: 'POST', url: '/api/auth/callback', headers: { ...FORM, origin: 'https://evil.example' }, body: CORPO_LINK });
  assert.equal(res.statusCode, 403);
  assert.equal(cookieValue(res, h.names.access), '');
  assert.equal(h.calls.some(call => call.url.pathname === '/auth/v1/verify'), false);
});

test('link vencido mostra pagina em portugues com o que fazer, nao um JSON', { timeout: 5_000 }, async () => {
  const h = harness({ verifyExpired: true });
  const callback = await h.call({ method: 'POST', url: '/api/auth/callback', headers: FORM, body: CORPO_LINK });
  assert.equal(callback.statusCode, 400);
  assert.match(callback.headers['content-type'], /text\/html/);
  assert.match(callback.body, /Este link venceu/);
  assert.match(callback.body, /Peça um link novo ao seu professor/);
  assert.match(callback.body, /href="\/4_Login_Capy_Yara_Welcomes_You.html"/);
  assert.doesNotMatch(callback.body, /otp_expired|mock-hashed-token/);
  assert.equal(cookieValue(callback, h.names.access), '');
});

test('link sem token mostra a mesma pagina amigavel', { timeout: 5_000 }, async () => {
  const h = harness();
  const pagina = await h.call({ method: 'GET', url: '/api/auth/callback?type=magiclink', body: null });
  assert.equal(pagina.statusCode, 400);
  assert.match(pagina.body, /Este link venceu/);
});

test('PKCE callback without its verifier fails before token exchange and does not issue a session', { timeout: 5_000 }, async () => {
  const h = harness(); const callback = await h.call({ method: 'GET', url: '/api/auth/callback?code=mock-auth-code&next=%2Flearn.html', body: null });
  assert.equal(callback.statusCode, 400); assert.match(callback.body, /Este link venceu/);
  assert.equal(h.calls.some(call => call.url.pathname === '/auth/v1/token'), false);
  assert.equal(cookieValue(callback, h.names.access), '');
});

test('refreshing a stale session returns the newly issued CSRF cookie rather than the stale incoming token', { timeout: 5_000 }, async () => {
  const h = harness();
  const res = await h.call({ method: 'GET', url: '/api/auth/session', body: null, headers: { cookie: h.names.access + '=mock-stale-access; ' + h.names.refresh + '=mock-old-refresh; ' + h.names.csrf + '=mock-stale-csrf' } });
  assert.equal(res.statusCode, 200);
  const data = JSON.parse(res.body);
  assert.equal(data.user.id, ACCOUNT.id); assert.equal(data.user.role, 'student');
  assert.equal(data.csrfToken, cookieValue(res, h.names.csrf));
  assert.notEqual(data.csrfToken, 'mock-stale-csrf'); assert.ok(data.csrfToken.length >= 32);
  assert.equal(cookieValue(res, h.names.access), 'mock-refreshed-access');
  assert.equal(cookieValue(res, h.names.refresh), 'mock-refreshed-refresh');
  const refresh = h.calls.find(call => call.url.searchParams.get('grant_type') === 'refresh_token');
  assert.deepEqual(refresh.body, { refresh_token: 'mock-old-refresh' });
  assert.doesNotMatch(res.body, /mock-refreshed-access|mock-refreshed-refresh|mock-secret-key/);
});

// 08/dez: em produção o botão Entrar dava {"error":"invalid_origin"}. O site
// manda Referrer-Policy: no-referrer, e com ela o navegador envia `Origin: null`
// no POST de um formulário. O teste acima simulava a origem certa e não pegou.
test('POST do botao Entrar com Origin null (como o navegador manda) e Sec-Fetch-Site same-origin entra', { timeout: 5_000 }, async () => {
  const h = harness();
  const res = await h.call({ method: 'POST', url: '/api/auth/callback', headers: { ...FORM, origin: 'null', 'sec-fetch-site': 'same-origin' }, body: CORPO_LINK });
  assert.equal(res.statusCode, 303);
  assert.equal(res.headers.location, '/learn.html');
  assert.equal(cookieValue(res, h.names.access), SESSION.access_token);
});

test('Origin null vindo de outro site (iframe sandbox, Sec-Fetch-Site cross-site ou ausente) continua recusado', { timeout: 5_000 }, async () => {
  for (const site of ['cross-site', 'same-site', '']) {
    const h = harness();
    const headers = { ...FORM, origin: 'null' };
    if (site) headers['sec-fetch-site'] = site;
    const res = await h.call({ method: 'POST', url: '/api/auth/callback', headers, body: CORPO_LINK });
    assert.equal(res.statusCode, 403, site || 'sem sec-fetch-site');
    assert.equal(h.calls.some(call => call.url.pathname === '/auth/v1/verify'), false);
  }
});

test('Origin null só vale para o botão do link: outras escritas continuam recusadas', { timeout: 5_000 }, async () => {
  const h = harness();
  const res = await h.call({ url: '/api/auth/magic-link', headers: { origin: 'null', 'sec-fetch-site': 'same-origin' } });
  assert.equal(res.statusCode, 403);
});

test('a página do botão pede ao navegador para mandar a origem (meta referrer same-origin)', { timeout: 5_000 }, async () => {
  const h = harness();
  const pagina = await h.call({ method: 'GET', url: '/api/auth/callback?token_hash=t&type=magiclink', body: null });
  assert.match(pagina.body, /<meta name="referrer" content="same-origin">/);
});

// 08/dez: a conta era ligada DEPOIS de gravar os cookies; se a ligação falhava
// (e-mail repetido em duas contas), o aluno via um JSON e ficava com meia sessão.
test('POST do botao com conta que não liga: página em português, sem JSON e sem cookies de sessão', { timeout: 5_000 }, async () => {
  const h = harness({ contaDuplicada: true });
  const res = await h.call({ method: 'POST', url: '/api/auth/callback', headers: FORM, body: CORPO_LINK });
  assert.equal(res.statusCode, 409);
  assert.match(res.headers['content-type'], /text\/html/);
  assert.match(res.body, /Sua conta precisa de um ajuste/);
  assert.doesNotMatch(res.body, /account_reconciliation_required/);
  assert.equal(cookieValue(res, h.names.access), '');
  assert.equal(cookieValue(res, h.names.refresh), '');
});

test('signup confirmation cookie survives a provider-rejected retry', async () => {
  const h = harness({ signup: true });
  const body = { email: EMAIL, name: 'Student', password: 'mock-only-long-password' };
  const first = await h.call({ url: '/api/auth/signup', body });
  assert.equal(first.statusCode, 202);
  assert.equal(JSON.parse(first.body).verificationRequired, true);
  const pkceCookie = cookies(first).find(c => c.startsWith(h.names.signupPkce + '=')).split(';')[0];
  const verifier = pkceCookie.slice(h.names.signupPkce.length + 1);
  const providerRequest = h.calls.find(c => c.url.pathname === '/auth/v1/signup');
  assert.equal(providerRequest.body.code_challenge, crypto.createHash('sha256').update(verifier).digest('base64url'));

  assert.equal(h.calls.some(c => c.url.pathname === '/rest/v1/accounts'), false, 'pending confirmation does not create or look up an app account');
  const retry = await h.call({ url: '/api/auth/signup', headers: { cookie: pkceCookie }, body });
  assert.equal(retry.statusCode, 429);
  assert.equal(retry.headers['retry-after'], '55');
  assert.equal(JSON.parse(retry.body).message, 'Aguarde 55 segundos antes de tentar de novo.');
  assert.equal(cookies(retry).some(c => c.startsWith(h.names.signupPkce + '=')), false);

  const redirect = new URL(providerRequest.url.searchParams.get('redirect_to'));
  assert.equal(redirect.searchParams.get('flow'), 'signup');
  redirect.searchParams.set('code', 'mock-code');
  const confirmation = await h.call({ method: 'GET', url: redirect.pathname + redirect.search, headers: { cookie: `${pkceCookie}; ${h.names.pkce}=different-google-or-reset-flow` } });
  assert.equal(confirmation.statusCode, 302);
  assert.equal(confirmation.headers.location, '/onboarding.html');
  assert.equal(h.calls.find(c => c.url.searchParams.get('grant_type') === 'pkce').body.code_verifier, verifier);
});

test('cadastro separa limites da rede e do destinatário, sem usar a cota da IA', async () => {
  const h = harness({ signup: 'success' });
  for (const email of ['um@example.test', 'dois@example.test']) {
    const res = await h.call({ url: '/api/auth/signup', body: { email, name: 'Student', password: 'mock-only-long-password' } });
    assert.equal(res.statusCode, 202);
  }
  const daily = h.calls.filter(c => c.url.pathname.endsWith('/consume_rate_limit') && c.body.p_window_seconds === 86400).map(c => c.body);
  const network = daily.filter(x => x.p_bucket.includes('|auth-signup|'));
  const emails = daily.filter(x => x.p_bucket.includes('|auth-signup-email|'));
  assert.equal(network.length, 2);
  assert.equal(network[0].p_bucket, network[1].p_bucket, 'same network remains capped');
  assert.equal(network[0].p_limit, 25);
  assert.equal(emails.length, 2);
  assert.notEqual(emails[0].p_bucket, emails[1].p_bucket, 'distinct recipients do not share their inbox quota');
  assert.ok(emails.every(x => x.p_limit === 5 && !x.p_bucket.includes('@')));
  assert.equal(daily.some(x => x.p_bucket.includes('guest-ai')), false);
});

test('limites de cadastro mostram espera, nunca mensagem de assinatura, e não enviam outro e-mail', async () => {
  for (const [key, window, message] of [
    ['auth-signup', 60, /Aguarde 42 segundos/],
    ['auth-signup-email', 86400, /Tente mais tarde/],
  ]) {
    const h = harness({ signup: 'success', limitSignup: b => b.p_bucket.includes('|' + key + '|') && b.p_window_seconds === window });
    const res = await h.call({ url: '/api/auth/signup', body: { email: EMAIL, name: 'Student', password: 'mock-only-long-password' } });
    assert.equal(res.statusCode, 429);
    assert.equal(res.headers['retry-after'], '42');
    assert.equal(JSON.parse(res.body).error, 'signup_rate_limited');
    assert.match(JSON.parse(res.body).message, message);
    assert.doesNotMatch(res.body, /Assine Pro|plano grátis/i);
    assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/signup'), false);
  }
});

test('identidade confirmada sem cadastro local recupera acesso sem criar outra conta', async () => {
  const h = harness({ semConta: true, authConfirmado: true, timersImediatos: true });
  const r = await h.call();
  uniformSuccess(r);
  assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/admin/generate_link'), false);
  const otp = h.calls.find(c => c.url.pathname === '/auth/v1/otp');
  assert.equal(otp.body.create_user, false);
  const verifier = cookies(r).find(c => c.startsWith(h.names.magicPkce + '=')).split(';')[0].slice(h.names.magicPkce.length + 1);
  assert.equal(otp.body.code_challenge, crypto.createHash('sha256').update(verifier).digest('base64url'));
});

test('link de acesso fica na prévia autorizada e reenvio preserva o verificador', async () => {
  const host = 'capy-preview.example.test';
  const h = harness({ semConta: true, authConfirmado: true, timersImediatos: true, env: { VERCEL_ENV: 'preview', VERCEL_URL: host } });
  const headers = { host, origin: 'https://' + host };
  const first = await h.call({ headers });
  uniformSuccess(first);
  const cookie = cookies(first).find(c => c.startsWith(h.names.magicPkce + '=')).split(';')[0];
  const second = await h.call({ headers: { ...headers, cookie } });
  uniformSuccess(second);
  assert.equal(cookies(second).find(c => c.startsWith(h.names.magicPkce + '=')).split(';')[0], cookie);
  const attempts = h.calls.filter(c => c.url.pathname === '/auth/v1/otp');
  assert.equal(attempts.length, 2);
  for (const otp of attempts) {
    const next = new URL(otp.url.searchParams.get('redirect_to'));
    assert.equal(next.host, host);
    assert.equal(next.pathname, '/api/auth/callback');
    assert.equal(next.searchParams.get('flow'), 'magic');
  }
  assert.equal(attempts[0].body.code_challenge, attempts[1].body.code_challenge);
});
