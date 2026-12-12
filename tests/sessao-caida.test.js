// Sessão caída (12/dez/2026). O Luis, Super, viu na fala da aula 6 de francês
// "Limite diário do plano grátis atingido. Assine Pro": ele tinha saído da
// conta em outro aparelho, o /auth/v1/logout sem `scope` derrubou a sessão em
// TODOS os aparelhos, e o celular seguiu "logado" na tela mas anônimo no
// servidor (3 falas por dia). Roda o api/index.js de verdade contra um
// Supabase falso; nada vai para a rede.
'use strict';

process.env.SUPABASE_URL = 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-teste';
process.env.SESSION_COOKIE_SECRET = 'segredo-de-teste-sessao-caida';
process.env.OPENAI_API_KEY = 'sk-openai-teste';
delete process.env.OPENROUTER_API_KEY;
delete process.env.VERCEL;

const test = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const { EventEmitter } = require('node:events');

const SESSAO_VIVA = 'access-vivo';
let contagem = new Map();
let logouts = [];
const resposta = (status, corpo) => ({ ok: status < 400, status, text: async () => JSON.stringify(corpo), json: async () => corpo });
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  if (u.pathname === '/auth/v1/user') {
    const ok = String(opts.headers?.Authorization || '') === `Bearer ${SESSAO_VIVA}`;
    return ok ? resposta(200, { id: 'auth-super', email: 'super@example.test', email_confirmed_at: '2026-01-01' }) : resposta(401, { message: 'invalid' });
  }
  // A renovação da sessão morta: "Refresh Token Not Found", como no log de produção.
  if (u.pathname === '/auth/v1/token') return resposta(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' });
  if (u.pathname === '/auth/v1/logout') { logouts.push(u.search); return resposta(204, {}); }
  const tabela = u.pathname.replace('/rest/v1/', '');
  if (tabela === 'rpc/consume_rate_limit') {
    const { p_bucket, p_limit } = JSON.parse(opts.body);
    // A janela de 1 minuto não é o assunto aqui: as falas do teste saem no mesmo segundo.
    if (p_bucket.includes('|minute:')) return resposta(200, [{ allowed: true, used: 1, retry_after: 60 }]);
    const usado = (contagem.get(p_bucket) || 0) + 1;
    contagem.set(p_bucket, usado);
    return resposta(200, [{ allowed: usado <= p_limit, used: usado, retry_after: 60 }]);
  }
  if (tabela === 'accounts') return resposta(200, [{ id: 'acc-super', name: 'Super', email: 'super@example.test', auth_user_id: 'auth-super' }]);
  if (tabela === 'user_profiles') return resposta(200, [{ plan: 'super', plan_expires_at: null }]);
  return resposta(200, []);
};

https.request = (opcoes, aoResponder) => {
  const req = new EventEmitter();
  req.write = () => {}; req.setTimeout = () => {}; req.destroy = () => {};
  req.end = () => setImmediate(() => {
    const res = new EventEmitter();
    res.statusCode = 200;
    aoResponder(res);
    res.emit('data', JSON.stringify({ text: 'hello' }));
    res.emit('end');
  });
  return req;
};

const api = require('../api/index');

function mockRes() {
  const res = new EventEmitter();
  Object.assign(res, { statusCode: 200, headers: {}, body: '', headersSent: false, writableEnded: false });
  res.setHeader = (k, v) => { res.headers[String(k).toLowerCase()] = v; };
  res.getHeader = k => res.headers[String(k).toLowerCase()];
  res.status = c => { res.statusCode = c; return res; };
  res.json = v => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(v)); return res; };
  res.end = v => { if (v) res.body += String(v); res.headersSent = true; res.writableEnded = true; res.emit('finish'); return res; };
  return res;
}

async function chamar(url, body, headers = {}) {
  const req = new EventEmitter();
  Object.assign(req, {
    method: 'POST', url, socket: { remoteAddress: '10.0.0.9' }, destroy() {},
    headers: { origin: 'http://localhost:8765', 'content-type': 'application/json', ...headers },
  });
  const on = req.on.bind(req);
  let enviado = false;
  req.on = (evento, fn) => {
    on(evento, fn);
    if (evento === 'end' && !enviado) {
      enviado = true;
      setImmediate(() => { req.emit('data', Buffer.from(JSON.stringify(body))); req.emit('end'); });
    }
    return req;
  };
  const res = mockRes();
  await api(req, res);
  if (!res.writableEnded) await new Promise(r => res.once('finish', r));
  let json = null;
  try { json = JSON.parse(res.body); } catch {}
  return { status: res.statusCode, json };
}

const AUDIO = Buffer.alloc(600, 7).toString('base64');

test('sair da conta encerra só a sessão deste aparelho (scope=local)', async () => {
  logouts = [];
  const r = await chamar('/api/auth/logout', {}, { cookie: `capy-access=${SESSAO_VIVA}; capy-csrf=csrf-x`, 'x-csrf-token': 'csrf-x' });
  assert.equal(r.status, 204);
  assert.deepEqual(logouts, ['?scope=local'], 'sem scope o GoTrue derruba todos os aparelhos');
});

test('sessão caída: o limite pede para entrar de novo, não para assinar o Pro', async () => {
  contagem = new Map();
  const morta = { cookie: 'capy-access=access-expirado; capy-refresh=refresh-revogado; capy-csrf=csrf-m', 'x-csrf-token': 'csrf-m' };
  for (let i = 1; i <= 3; i++) {
    const r = await chamar('/api/transcribe', { audioBase64: AUDIO, lang: 'fr' }, morta);
    assert.equal(r.status, 200, `fala ${i}: ${JSON.stringify(r.json)}`);
  }
  const quarta = await chamar('/api/transcribe', { audioBase64: AUDIO, lang: 'fr' }, morta);
  assert.equal(quarta.status, 429);
  assert.equal(quarta.json.relogin, true);
  assert.match(quarta.json.message, /Entre de novo/);
  assert.doesNotMatch(quarta.json.message, /Assine Pro/);
});

test('quem nunca entrou continua vendo o aviso do plano grátis', async () => {
  contagem = new Map();
  for (let i = 1; i <= 3; i++) await chamar('/api/transcribe', { audioBase64: AUDIO, lang: 'fr' });
  const quarta = await chamar('/api/transcribe', { audioBase64: AUDIO, lang: 'fr' });
  assert.equal(quarta.status, 429);
  assert.equal(quarta.json.relogin, undefined);
  assert.match(quarta.json.message, /plano grátis/);
});

test('sessão viva do Super não cai no limite grátis', async () => {
  contagem = new Map();
  const viva = { cookie: `capy-access=${SESSAO_VIVA}; capy-csrf=csrf-v`, 'x-csrf-token': 'csrf-v' };
  for (let i = 1; i <= 5; i++) {
    const r = await chamar('/api/transcribe', { audioBase64: AUDIO, lang: 'fr' }, viva);
    assert.equal(r.status, 200, `fala ${i}: ${JSON.stringify(r.json)}`);
  }
});
