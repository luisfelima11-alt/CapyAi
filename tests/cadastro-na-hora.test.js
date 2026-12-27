'use strict';

// Cadastro que entra na hora (11/dez/2026). O /auth/v1/signup exigia confirmar
// o e-mail, e o e-mail quase nunca chegava: 51 de 63 contas nunca entraram, e
// quem repetia o cadastro recebia 202 "confira seu e-mail" sem e-mail nenhum.
// Agora a conta nasce confirmada pela API de admin e a sessão sai na hora.
// Como `email_confirmed_at` passou a valer para todos, a posse da caixa de
// entrada é a marca `app_metadata.email_comprovado` (link por e-mail) ou Google.
//
// O servidor de verdade (api/index.js + api/security.js) roda num contexto VM
// com Supabase, HIBP e banco falsos: nenhuma chamada de rede real.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
// api/index.js carrega o ./monid (TikTok Radar do admin); estes testes não usam.
const MONID_FALSO = { isConfigured: () => false };
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://www.capyenglish.com.br';
const SB = 'mock-auth.supabase.test';
const EMAIL = 'nova@example.test';
const SENHA = 'uma-senha-bem-comprida-42';
const SENHA_VAZADA = 'password1234567';
const NOVO = { id: 'auth-nova', email: EMAIL, email_confirmed_at: '2026-12-11T00:00:00Z',
  user_metadata: { name: 'Nova Aluna', avatar: '🐾' }, app_metadata: { provider: 'email', providers: ['email'] } };
const SESSAO = { access_token: 'mock-access-nova', refresh_token: 'mock-refresh-nova', expires_in: 3600, user: NOVO };
const LEGADA = { id: 'app-legada', auth_user_id: null, email: EMAIL, name: 'Conta Antiga', avatar: '🐾' };
// Quem chega pelo link por e-mail: tem papel e plano no app_metadata, que a
// marca nunca pode apagar.
const DO_LINK = { id: 'auth-link', email: 'link@example.test', email_confirmed_at: '2026-12-11T00:00:00Z',
  user_metadata: { name: 'Link' }, app_metadata: { provider: 'email', role: 'teacher', plan: 'pro' } };
const SESSAO_LINK = { access_token: 'mock-access-link', refresh_token: 'mock-refresh-link', expires_in: 3600, user: DO_LINK };

function response(status, data) {
  return { ok: status >= 200 && status < 300, status, text: async () => (typeof data === 'string' ? data : JSON.stringify(data)), json: async () => data };
}

function sufixoHibp(senha) {
  return crypto.createHash('sha1').update(senha, 'utf8').digest('hex').toUpperCase().slice(5);
}

function harness(options = {}) {
  const env = {
    NODE_ENV: 'production', APP_ORIGIN: ORIGIN,
    SUPABASE_URL: `https://${SB}`,
    SUPABASE_PUBLISHABLE_KEY: 'mock-public-key', SUPABASE_SECRET_KEY: 'mock-secret-key',
    SESSION_COOKIE_SECRET: 'mock-cookie-signing-secret',
    ...(options.env || {}),
  };
  const calls = [], unexpected = [], logs = [];
  const usuarioDoToken = { 'mock-access-nova': options.usuarioMe || NOVO };
  async function mockFetch(input, init = {}) {
    const url = new URL(String(input));
    let body = null;
    try { body = init.body ? JSON.parse(init.body) : null; } catch { body = init.body; }
    const metodo = String(init.method || 'GET').toUpperCase();
    calls.push({ url, init, body, metodo });
    if (url.hostname === 'api.pwnedpasswords.com') {
      return response(200, `${sufixoHibp(SENHA_VAZADA)}:9999\n0000000000000000000000000000000000A:0`);
    }
    if (url.hostname !== SB) { unexpected.push(String(input)); throw new Error('Unexpected network destination'); }
    const p = url.pathname;
    if (p === '/auth/v1/signup') return response(200, { user: NOVO });
    if (p === '/auth/v1/admin/users' && metodo === 'POST') {
      if (options.emailExiste) return response(422, { code: 422, error_code: 'email_exists', msg: 'A user with this email address has already been registered' });
      return response(200, { ...NOVO, user_metadata: body.user_metadata });
    }
    if (p.startsWith('/auth/v1/admin/users/') && metodo === 'PUT') {
      if (options.marcaFalha) return response(500, { msg: 'mock admin down' });
      return response(200, { ...(options.usuarioLink || DO_LINK), app_metadata: body.app_metadata });
    }
    if (p === '/auth/v1/logout') return response(204, '');
    if (p === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
      return response(200, { ...SESSAO_LINK, user: options.usuarioLink || DO_LINK });
    }
    if (p === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') return response(200, SESSAO);
    if (p === '/auth/v1/verify') return response(200, { ...SESSAO_LINK, user: options.usuarioLink || DO_LINK });
    if (p === '/auth/v1/user') {
      const token = String(init.headers?.Authorization || '').replace('Bearer ', '');
      return usuarioDoToken[token] ? response(200, usuarioDoToken[token]) : response(401, { error_code: 'bad_jwt' });
    }
    if (p === '/rest/v1/rpc/consume_rate_limit') return response(200, [{ allowed: !options.limitado, used: 1, retry_after: 60 }]);
    if (p === '/rest/v1/accounts' && metodo === 'GET') {
      if (url.searchParams.has('auth_user_id')) {
        const id = url.searchParams.get('auth_user_id').replace('eq.', '');
        if (id === NOVO.id && options.contaDoNovo) return response(200, [{ id: 'app-nova', auth_user_id: NOVO.id, email: EMAIL, name: 'Nova Aluna', avatar: '🐾' }]);
        return response(200, []);
      }
      if (url.searchParams.get('email') === `eq.${DO_LINK.email}`) return response(200, [{ id: 'app-link', auth_user_id: null, email: DO_LINK.email, name: 'Link', avatar: '🐾' }]);
      return response(200, options.contaAntiga ? [LEGADA] : []);
    }
    if (p === '/rest/v1/accounts' && metodo === 'POST') return response(201, [{ ...body }]);
    if (p === '/rest/v1/accounts' && metodo === 'PATCH') return response(204, '');
    if (p === '/rest/v1/user_profiles' && metodo === 'GET') return response(200, [{ plan: 'free', plan_expires_at: null }]);
    // Oferta de janeiro: a conta nova ganha o Super de 8 semanas (ignore-duplicates:
    // com perfil já existente, o banco não grava nada e devolve []).
    if (p === '/rest/v1/user_profiles' && metodo === 'POST') return response(201, options.perfilExiste ? [] : [{ ...body }]);
    if (p === '/rest/v1/user_state' && metodo === 'GET') return response(200, []);
    if (p === '/rest/v1/user_state' && metodo === 'POST') return response(201, [body]);
    unexpected.push(p + ' ' + metodo);
    throw new Error('Unexpected database/network operation');
  }
  const common = {
    Buffer, URL, URLSearchParams, TextEncoder, AbortController,
    process: { env, nextTick: process.nextTick.bind(process) }, fetch: mockFetch,
    console: Object.fromEntries(['log', 'warn', 'error'].map(n => [n, (...a) => logs.push(a.join(' '))])),
    setTimeout: () => ({ unref() {} }), clearTimeout() {},
  };
  function load(filename, security) {
    const module = { exports: {} };
    const context = vm.createContext({ ...common, module, exports: module.exports,
      require(name) {
        if (name === '../capy-skins') return require('../capy-skins'); if (name === "./monid") return MONID_FALSO;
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
  async function call({ method = 'POST', url = '/api/auth/signup', headers = {}, body = null } = {}) {
    const req = new EventEmitter();
    req.method = method; req.url = url;
    req.headers = { origin: ORIGIN, host: 'www.capyenglish.com.br', 'content-type': 'application/json', ...headers };
    req.socket = { remoteAddress: '127.0.0.1' }; req.destroy = () => {};
    const res = new EventEmitter();
    res.statusCode = 200; res.headers = {}; res.body = ''; res.headersSent = false; res.writableEnded = false;
    res.setHeader = (n, v) => { res.headers[n.toLowerCase()] = v; };
    res.getHeader = n => res.headers[n.toLowerCase()];
    res.status = code => { res.statusCode = code; return res; };
    res.end = v => { if (v) res.body += String(v); res.headersSent = res.writableEnded = true; res.emit('finish'); return res; };
    res.json = v => { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(v)); };
    const pending = handler(req, res);
    process.nextTick(() => {
      if (body !== null) req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)));
      req.emit('end');
    });
    await pending;
    assert.deepEqual(unexpected, [], 'every auth and database call must be mocked');
    return res;
  }
  return { call, calls, logs, names: security.COOKIE_NAMES, security, index: handler };
}

const setCookies = res => Array.from(res.headers['set-cookie'] || []);
function cookieValue(res, name) {
  const all = setCookies(res).filter(c => c.startsWith(name + '='));
  return all.length ? decodeURIComponent(all[all.length - 1].split(';')[0].slice(name.length + 1)) : '';
}
const json = res => JSON.parse(res.body);
const CORPO = { name: 'Nova Aluna', email: 'Nova@Example.test ', password: SENHA, avatar: '🐾' };

test('cadastro novo entra na hora: 201, cookies de sessão, conta criada confirmada pela API de admin', async () => {
  const h = harness();
  const res = await h.call({ body: CORPO });
  assert.equal(res.statusCode, 201);
  const corpo = json(res);
  assert.equal(corpo.ok, true);
  assert.equal(corpo.verificationRequired, false);
  assert.equal(corpo.user.email, EMAIL);
  assert.equal(corpo.user.emailComprovado, false, 'signing up does not prove the inbox');
  assert.match(corpo.csrfToken, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(cookieValue(res, h.names.access), SESSAO.access_token);
  assert.equal(cookieValue(res, h.names.refresh), SESSAO.refresh_token);
  assert.equal(cookieValue(res, h.names.csrf), corpo.csrfToken);

  const criar = h.calls.find(c => c.url.pathname === '/auth/v1/admin/users' && c.metodo === 'POST');
  assert.ok(criar, 'creates the user through the admin API');
  assert.equal(criar.init.headers.apikey, 'mock-secret-key', 'admin API uses the server key');
  assert.deepEqual(criar.body, { email: EMAIL, password: SENHA, email_confirm: true,
    user_metadata: { name: 'Nova Aluna', avatar: '🐾' }, app_metadata: { senha_sem_prova: true } },
    'the password was chosen without proving the inbox');
  const login = h.calls.find(c => c.url.pathname === '/auth/v1/token');
  assert.equal(login.url.searchParams.get('grant_type'), 'password');
  assert.deepEqual(login.body, { email: EMAIL, password: SENHA });
  assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/signup'), false, 'never the public signup that waits for an e-mail');
  const conta = h.calls.find(c => c.url.pathname === '/rest/v1/accounts' && c.metodo === 'POST');
  assert.equal(conta.body.auth_user_id, NOVO.id);
  assert.equal(conta.body.name, 'Nova Aluna');
});

test('e-mail que já existe no Auth: 409 email_em_uso, sem cookies e sem o texto do provedor', async () => {
  const h = harness({ emailExiste: true });
  const res = await h.call({ body: CORPO });
  assert.equal(res.statusCode, 409);
  assert.deepEqual(json(res), { ok: false, error: 'email_em_uso', message: 'Esse e-mail já tem conta.' });
  assert.equal(setCookies(res).some(c => c.startsWith(h.names.access + '=') && !/Max-Age=0/.test(c)), false);
  assert.doesNotMatch(res.body, /registered|email_exists/);
  assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/token'), false);
});

test('cadastro nunca reivindica conta antiga do mesmo e-mail: 409, nada criado nem ligado', async () => {
  const h = harness({ contaAntiga: true });
  const res = await h.call({ body: CORPO });
  assert.equal(res.statusCode, 409);
  assert.equal(json(res).error, 'email_em_uso');
  assert.equal(cookieValue(res, h.names.access), '');
  assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/admin/users'), false, 'no orphan Auth user');
  assert.equal(h.calls.some(c => c.url.pathname === '/rest/v1/accounts' && c.metodo === 'PATCH'), false, 'legacy row untouched');
});

test('senha curta ou vazada: 400 antes de criar conta; limite: 429', async () => {
  for (const [senha, codigo] of [['curta', 'weak_password'], [SENHA_VAZADA, 'pwned_password']]) {
    const h = harness();
    const res = await h.call({ body: { ...CORPO, password: senha } });
    assert.equal(res.statusCode, 400, senha);
    assert.equal(json(res).error, codigo);
    assert.equal(h.calls.some(c => c.url.pathname.startsWith('/auth/v1/')), false);
  }
  const h = harness({ limitado: true });
  const res = await h.call({ body: CORPO });
  assert.equal(res.statusCode, 429);
  assert.equal(h.calls.some(c => c.url.pathname.startsWith('/auth/v1/')), false);
});

test('cadastro vindo de outro site é recusado (produção)', async () => {
  const h = harness();
  const res = await h.call({ body: CORPO, headers: { origin: 'https://evil.example' } });
  assert.equal(res.statusCode, 403);
  assert.equal(h.calls.some(c => c.url.pathname.startsWith('/auth/v1/')), false);
});

test('emailComprovado: só a marca do link ou o Google; email_confirmed_at sozinho não vale', () => {
  const { emailComprovado } = harness().security;
  assert.equal(emailComprovado({ email_confirmed_at: '2026-12-11', app_metadata: {} }), false);
  assert.equal(emailComprovado({ email_confirmed_at: '2026-12-11' }), false);
  assert.equal(emailComprovado({ user_metadata: { email_comprovado: true } }), false, 'user_metadata is editable by the student');
  assert.equal(emailComprovado({ app_metadata: { email_comprovado: true } }), true);
  assert.equal(emailComprovado({ app_metadata: { provider: 'google' } }), true);
  assert.equal(emailComprovado({ app_metadata: { provider: 'email', providers: ['email', 'google'] } }), true);
  assert.equal(emailComprovado(null), false);
  assert.equal(emailComprovado({ app_metadata: { provider: 'google', providers: ['email', 'google'], senha_sem_prova: true } }), false,
    'a password chosen without proof must be swapped before anything counts as proof');
});

test('liberarTesteDeVoz nega sem email_comprovado (mesmo confirmado) e libera com a marca ou com Google', async () => {
  const h = harness();
  const { liberarTesteDeVoz } = h.index._vozTeste;
  const so = r => JSON.parse(JSON.stringify(r));
  const negado = await liberarTesteDeVoz({ appUserId: 'a1', session: { user: { email_confirmed_at: '2026-12-11', app_metadata: {} } } });
  assert.deepEqual(so(negado), { ok: false, motivo: 'confirmar_email' });
  assert.equal(h.calls.length, 0, 'denied before touching the database');
  const marca = await liberarTesteDeVoz({ appUserId: 'a2', session: { user: { app_metadata: { email_comprovado: true } } } });
  assert.equal(marca.ok, true);
  const google = await liberarTesteDeVoz({ appUserId: 'a3', session: { user: { app_metadata: { provider: 'google' } } } });
  assert.equal(google.ok, true);
});

test('link por e-mail grava email_comprovado mesclando o app_metadata (role e plan ficam) antes de reivindicar', async () => {
  const h = harness();
  const res = await h.call({ url: '/api/auth/callback', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'token_hash=mock-hashed-token&type=magiclink&next=%2Flearn.html' });
  assert.equal(res.statusCode, 303);
  assert.equal(cookieValue(res, h.names.access), SESSAO_LINK.access_token);
  const marca = h.calls.find(c => c.metodo === 'PUT' && c.url.pathname === `/auth/v1/admin/users/${DO_LINK.id}`);
  assert.ok(marca, 'marks the proof with the admin API');
  assert.equal(marca.init.headers.apikey, 'mock-secret-key');
  assert.deepEqual(marca.body, { app_metadata: { provider: 'email', role: 'teacher', plan: 'pro', email_comprovado: true } });
  const iMarca = h.calls.indexOf(marca);
  const liga = h.calls.findIndex(c => c.url.pathname === '/rest/v1/accounts' && c.metodo === 'PATCH');
  assert.ok(liga > iMarca, 'legacy account is claimed only after the mark');
});

test('falha ao gravar a marca vai ao log e não derruba o login do link', async () => {
  const h = harness({ marcaFalha: true });
  const res = await h.call({ url: '/api/auth/callback', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'token_hash=mock-hashed-token&type=magiclink&next=%2Flearn.html' });
  assert.equal(res.statusCode, 303);
  assert.equal(cookieValue(res, h.names.access), SESSAO_LINK.access_token);
  assert.ok(h.logs.some(l => /email_comprovado falhou/.test(l)));
  assert.doesNotMatch(h.logs.join('\n'), /mock admin down/, 'provider text stays out of the log line');
});

test('/api/me devolve emailComprovado', async () => {
  const cookie = 'mock-access-nova';
  for (const [usuario, esperado] of [[NOVO, false], [{ ...NOVO, app_metadata: { ...NOVO.app_metadata, email_comprovado: true } }, true]]) {
    const h = harness({ contaDoNovo: true, usuarioMe: usuario });
    const res = await h.call({ method: 'GET', url: '/api/me', headers: { cookie: `${h.names.access}=${cookie}` } });
    assert.equal(res.statusCode, 200);
    assert.equal(json(res).emailComprovado, esperado);
  }
});

test('o handler do cadastro não usa mais o /auth/v1/signup', () => {
  const sec = fs.readFileSync(path.join(ROOT, 'api/security.js'), 'utf8');
  const idx = fs.readFileSync(path.join(ROOT, 'api/index.js'), 'utf8');
  assert.doesNotMatch(sec, /\/auth\/v1\/signup/);
  assert.doesNotMatch(idx, /signUpWithPassword|\/auth\/v1\/signup/);
  assert.doesNotMatch(idx, /\.email_confirmed_at/, 'e-mail proof is emailComprovado, never email_confirmed_at');
});

// ── Tomada de conta antes do dono (aprovado 11/dez) ─────────────────────────
// Alguém cadastra com senha o e-mail de outra pessoa. Quando a dona prova o
// e-mail (link ou Google), a senha de quem cadastrou deixa de valer e as
// outras sessões caem; a sessão de quem provou continua.
const SEM_PROVA = { ...DO_LINK, app_metadata: { provider: 'email', providers: ['email'], role: 'teacher', plan: 'pro', senha_sem_prova: true } };
const LINK_FORM = { url: '/api/auth/callback', headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: 'token_hash=mock-hashed-token&type=magiclink&next=%2Flearn.html' };

function conferirTroca(h, res, metaEsperado) {
  assert.equal(cookieValue(res, h.names.access), SESSAO_LINK.access_token, 'the session that proved the inbox stays');
  const puts = h.calls.filter(c => c.metodo === 'PUT' && c.url.pathname === `/auth/v1/admin/users/${DO_LINK.id}`);
  assert.equal(puts.length, 1, 'one PUT: password and marks together');
  assert.match(puts[0].body.password, /^[A-Za-z0-9_-]{43}$/, 'random strong password');
  assert.deepEqual(puts[0].body.app_metadata, metaEsperado);
  const sair = h.calls.find(c => c.url.pathname === '/auth/v1/logout');
  assert.ok(sair, 'other sessions are signed out');
  assert.equal(sair.url.searchParams.get('scope'), 'others');
  assert.equal(sair.init.headers.Authorization, `Bearer ${SESSAO_LINK.access_token}`);
  assert.ok(h.calls.indexOf(sair) > h.calls.indexOf(puts[0]), 'sign-out after the password swap');
}

test('prova pelo link troca a senha sem prova, limpa a marca, derruba as outras sessões e preserva role/plan', async () => {
  const h = harness({ usuarioLink: SEM_PROVA });
  const res = await h.call(LINK_FORM);
  assert.equal(res.statusCode, 303);
  conferirTroca(h, res, { provider: 'email', providers: ['email'], role: 'teacher', plan: 'pro', senha_sem_prova: false, email_comprovado: true });
  const liga = h.calls.findIndex(c => c.url.pathname === '/rest/v1/accounts' && c.metodo === 'PATCH');
  assert.ok(liga > h.calls.findIndex(c => c.metodo === 'PUT'), 'claim only after the swap');
});

test('prova pelo Google também troca a senha sem prova e derruba as outras sessões', async () => {
  const google = { ...SEM_PROVA, app_metadata: { ...SEM_PROVA.app_metadata, provider: 'google', providers: ['email', 'google'] } };
  const h = harness({ usuarioLink: google });
  const st = 'estado-oauth-de-teste';
  const res = await h.call({ method: 'GET', url: `/api/auth/callback?code=mock-code&st=${st}&next=%2Flearn.html`,
    headers: { cookie: `${h.names.oauthState}=${st}; ${h.names.pkce}=mock-verifier` } });
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.location, '/learn.html');
  conferirTroca(h, res, { provider: 'google', providers: ['email', 'google'], role: 'teacher', plan: 'pro', senha_sem_prova: false, email_comprovado: true });
});

test('falha na troca da senha: login segue, mas sem a marca (e sem reivindicar conta antiga)', async () => {
  const h = harness({ usuarioLink: SEM_PROVA, marcaFalha: true });
  const res = await h.call(LINK_FORM);
  assert.ok(h.logs.some(l => /troca da senha sem prova falhou/.test(l)));
  assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/logout'), false);
  assert.equal(h.calls.some(c => c.url.pathname === '/rest/v1/accounts' && c.metodo === 'PATCH'), false,
    'without the swap the inbox is not proven, so no legacy claim');
  // O link tinha uma conta antiga para ligar: sem prova, a página de ajuste
  // aparece no lugar de uma sessão com a conta errada.
  assert.equal(res.statusCode, 409);
  assert.equal(cookieValue(res, h.names.access), '');
});

test('falha na troca com conta já ligada: entra normalmente, sem a marca', async () => {
  const h = harness({ usuarioLink: { ...SEM_PROVA, id: NOVO.id }, marcaFalha: true, contaDoNovo: true });
  const res = await h.call(LINK_FORM);
  assert.equal(res.statusCode, 303);
  assert.equal(cookieValue(res, h.names.access), SESSAO_LINK.access_token, 'login is not dropped');
  const put = h.calls.find(c => c.metodo === 'PUT');
  assert.equal(put.body.app_metadata.senha_sem_prova, false, 'it tried the swap');
});

test('conta sem senha_sem_prova não troca senha nem derruba sessões', async () => {
  const h = harness();
  await h.call(LINK_FORM);
  const put = h.calls.find(c => c.metodo === 'PUT');
  assert.equal('password' in put.body, false);
  assert.equal(h.calls.some(c => c.url.pathname === '/auth/v1/logout'), false);
  const g = harness({ usuarioLink: { ...DO_LINK, app_metadata: { provider: 'google', role: 'student' } } });
  const st = 'st2';
  await g.call({ method: 'GET', url: `/api/auth/callback?code=c&st=${st}&next=%2Flearn.html`,
    headers: { cookie: `${g.names.oauthState}=${st}; ${g.names.pkce}=v` } });
  assert.equal(g.calls.some(c => c.metodo === 'PUT' || c.url.pathname === '/auth/v1/logout'), false, 'Google without the flag: no extra call');
});

// ── Oferta de janeiro de 2027: 8 semanas do Super para conta nova ─────────────
const perfilGravado = h => h.calls.find(c => c.url.pathname === '/rest/v1/user_profiles' && c.metodo === 'POST');
const JANELA_ABERTA = { OFERTA_SUPER_INICIO: '2000-01-01T00:00:00Z', OFERTA_SUPER_FIM: '2999-01-01T00:00:00Z' };

test('oferta: conta nova na janela ganha Super por 56 dias, sem sobrescrever perfil', async () => {
  const h = harness({ env: JANELA_ABERTA });
  const antes = Date.now();
  const res = await h.call({ body: CORPO });
  assert.equal(res.statusCode, 201);
  const conta = h.calls.find(c => c.url.pathname === '/rest/v1/accounts' && c.metodo === 'POST');
  const perfil = perfilGravado(h);
  assert.ok(perfil, 'grava o plano da oferta');
  assert.equal(perfil.body.id, conta.body.id, 'no perfil da conta que acabou de nascer');
  assert.equal(perfil.body.plan, 'super');
  const dias = (Date.parse(perfil.body.plan_expires_at) - antes) / 86400000;
  assert.ok(dias > 55.99 && dias < 56.01, `vence em 8 semanas (deu ${dias})`);
  assert.equal(perfil.url.searchParams.get('on_conflict'), 'id');
  assert.match(perfil.init.headers.Prefer, /resolution=ignore-duplicates/, 'compra ou cortesia que já exista ganha da oferta');
});

test('oferta: fora da janela, a conta nova nasce no grátis (nada gravado)', async () => {
  for (const env of [
    { OFERTA_SUPER_INICIO: '2000-01-01T00:00:00Z', OFERTA_SUPER_FIM: '2001-01-01T00:00:00Z' },
    { OFERTA_SUPER_INICIO: '2999-01-01T00:00:00Z', OFERTA_SUPER_FIM: '2999-02-01T00:00:00Z' },
  ]) {
    const h = harness({ env });
    const res = await h.call({ body: CORPO });
    assert.equal(res.statusCode, 201);
    assert.equal(perfilGravado(h), undefined);
  }
});

test('oferta: conta que já existe não ganha de novo; perfil existente não é dado como oferta', async () => {
  const h = harness({ env: JANELA_ABERTA, contaDoNovo: true });
  const res = await h.call({ url: '/api/auth/login', body: { email: EMAIL, password: SENHA } });
  assert.equal(res.statusCode, 200);
  assert.equal(perfilGravado(h), undefined, 'conta antiga fica como está');

  const { concederOfertaDeCadastro } = harness({ env: JANELA_ABERTA, perfilExiste: true }).index._ofertaSuper;
  assert.equal(await concederOfertaDeCadastro('app-x'), null);
});

test('oferta: a janela padrão vai de 27/12/2026 até 31/01/2027 (horário de Brasília)', () => {
  const { ofertaSuperAtiva } = harness().index._ofertaSuper;
  assert.equal(ofertaSuperAtiva(Date.parse('2026-12-26T23:59:00-03:00')), false);
  assert.equal(ofertaSuperAtiva(Date.parse('2026-12-28T09:00:00-03:00')), true);
  assert.equal(ofertaSuperAtiva(Date.parse('2027-01-31T23:59:00-03:00')), true);
  assert.equal(ofertaSuperAtiva(Date.parse('2027-02-01T00:00:00-03:00')), false);
});
