// Smart Notebook (1/dez/2026): o "+" do balão de tradução guarda a palavra na
// memória do aluno (mem_<id>), com a frase, a origem e o idioma. Roda o
// api/index.js de verdade contra um Supabase falso em memória.
'use strict';

process.env.SUPABASE_URL = 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-teste';
process.env.SESSION_COOKIE_SECRET = 'segredo-de-teste-do-caderno';
process.env.OPENAI_API_KEY = 'sk-openai-teste';
delete process.env.VERCEL;
delete process.env.EXTENSION_IDS;

const test = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const { EventEmitter } = require('node:events');

// ── Supabase falso ────────────────────────────────────────────────────────
const banco = {
  user_state: new Map(),
  accounts: [{ id: 'acc-ana', name: 'Ana <b>Souza</b>', email: 'ana@example.test', avatar: '🌿', auth_user_id: 'auth-ana' }],
};
const SESSAO_ANA = 'access-da-ana';
const resposta = (status, corpo) => ({ ok: status < 400, status, text: async () => (corpo === undefined ? '' : JSON.stringify(corpo)) });
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const metodo = String(opts.method || 'GET').toUpperCase();
  if (u.pathname === '/auth/v1/user') {
    const ok = String(opts.headers?.Authorization || '') === `Bearer ${SESSAO_ANA}`;
    return ok ? resposta(200, { id: 'auth-ana', email: 'ana@example.test', email_confirmed_at: '2026-01-01' }) : resposta(401, { message: 'invalid' });
  }
  const tabela = u.pathname.replace('/rest/v1/', '');
  const eq = campo => (u.searchParams.get(campo) || '').replace(/^eq\./, '');
  if (tabela === 'rpc/consume_rate_limit') return resposta(200, [{ allowed: true, used: 1, retry_after: 0 }]);
  if (tabela === 'user_profiles') return resposta(200, []);
  if (tabela === 'accounts') {
    const porId = eq('id'), porAuth = eq('auth_user_id');
    return resposta(200, banco.accounts.filter(a => (porId && a.id === porId) || (porAuth && a.auth_user_id === porAuth)));
  }
  if (tabela === 'user_state' && metodo === 'GET') {
    const linha = banco.user_state.get(eq('user_id'));
    return resposta(200, linha ? [linha] : []);
  }
  if (tabela === 'user_state' && metodo === 'POST') {
    const corpo = JSON.parse(opts.body);
    banco.user_state.set(corpo.user_id, { data: corpo.data, updated_at: corpo.updated_at });
    return resposta(201);
  }
  return resposta(200, []);
};

// ── IA falsa ──────────────────────────────────────────────────────────────
let pedidosIa = [];
https.request = (opcoes, aoResponder) => {
  const req = new EventEmitter();
  let corpo = '';
  req.write = c => { corpo += c; };
  req.end = () => {
    pedidosIa.push(JSON.parse(corpo));
    const res = new EventEmitter();
    res.statusCode = 200;
    aoResponder(res);
    const texto = JSON.stringify({ traducao: 'aguentar <script>', explicacao: 'Aqui significa suportar uma situação.' });
    res.emit('data', JSON.stringify({ choices: [{ message: { content: texto } }], usage: { total_tokens: 50 } }));
    res.emit('end');
  };
  req.destroy = () => {};
  return req;
};

const api = require('../api/index');
const Security = require('../api/security');

function mockRes() {
  const res = new EventEmitter();
  res.statusCode = 200; res.headers = {}; res.body = ''; res.headersSent = false; res.writableEnded = false;
  res.setHeader = (k, v) => { res.headers[String(k).toLowerCase()] = v; };
  res.getHeader = k => res.headers[String(k).toLowerCase()];
  res.status = c => { res.statusCode = c; return res; };
  res.json = v => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(v)); return res; };
  res.end = v => { if (v) res.body += String(v); res.headersSent = true; res.writableEnded = true; res.emit('finish'); return res; };
  return res;
}
async function chamar(method, url, headers = {}, body) {
  const req = new EventEmitter();
  Object.assign(req, { method, url, headers, socket: { remoteAddress: '127.0.0.1' }, destroy() {} });
  const res = mockRes();
  const p = api(req, res);
  process.nextTick(() => { if (body !== undefined) req.emit('data', Buffer.from(JSON.stringify(body))); req.emit('end'); });
  await p;
  let json = null;
  try { json = JSON.parse(res.body); } catch {}
  return { status: res.statusCode, json, headers: res.headers };
}

const SITE = { origin: 'http://localhost:8765', cookie: `capy-access=${SESSAO_ANA}; capy-csrf=csrf-ana`, 'x-csrf-token': 'csrf-ana', 'content-type': 'application/json' };
const memoria = () => (banco.user_state.get('mem_acc-ana')?.data?.words || []);
const noCaderno = w => (w.salvaEm || 0) > (w.removidaEm || 0);

test('o "+" salva a palavra com a frase, a origem e o idioma, limpos', async () => {
  banco.user_state.delete('mem_acc-ana');
  const r = await chamar('POST', '/api/notebook', SITE, {
    en: 'harvest', pt: 'colheita', ctx: 'We harvested <img src=x> the soybeans on Saturday.',
    origem: { titulo: 'Agro 12 · Yesterday We Harvested', url: 'agro_aula_12.html#dialogue' }, lang: 'en',
  });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const w = memoria().find(x => x.en === 'harvest');
  assert.ok(noCaderno(w));
  assert.equal(w.pt, 'colheita');
  assert.doesNotMatch(w.ctx, /[<>]/, 'frase sem marcação');
  assert.deepEqual(w.origem, { titulo: 'Agro 12 · Yesterday We Harvested', url: 'agro_aula_12.html#dialogue' });
  assert.equal(w.lang, 'en');
  assert.equal(r.json.words.length, 1, 'a resposta traz as palavras do caderno');

  // Origem de fora do site e idioma desconhecido não entram.
  await chamar('POST', '/api/notebook', SITE, { en: 'evil', origem: { titulo: 'x', url: 'javascript:alert(1)' }, lang: 'xx' });
  const e = memoria().find(x => x.en === 'evil');
  assert.equal(e.origem.url, '');
  assert.equal(e.lang, undefined);
  await chamar('POST', '/api/notebook', SITE, { en: 'evil2', origem: { url: '//evil.example/x' } });
  assert.equal(memoria().find(x => x.en === 'evil2').origem, undefined);
});

test('sem sessão ou sem CSRF, nada é salvo', async () => {
  assert.equal((await chamar('POST', '/api/notebook', { ...SITE, 'x-csrf-token': 'errado' }, { en: 'x' })).status, 403);
  assert.equal((await chamar('POST', '/api/notebook', { origin: SITE.origin, cookie: 'capy-csrf=x', 'x-csrf-token': 'x', 'content-type': 'application/json' }, { en: 'x' })).status, 401);
  assert.equal((await chamar('POST', '/api/notebook', SITE, { en: '   ' })).status, 400);
});

test('remover tira do caderno, e uma cópia velha de outro aparelho não traz de volta', async () => {
  banco.user_state.delete('mem_acc-ana');
  await chamar('POST', '/api/notebook', SITE, { en: 'tractor', pt: 'trator' });
  const velha = memoria().find(x => x.en === 'tractor');
  await new Promise(r => setTimeout(r, 5));
  const rem = await chamar('POST', '/api/notebook/remover', SITE, { en: 'Tractor' });
  assert.equal(rem.status, 200);
  assert.ok(!noCaderno(memoria().find(x => x.en === 'tractor')));
  // O memory.js de outro aparelho reenvia a cópia antiga (com salvaEm velho).
  await chamar('POST', '/api/memory', SITE, { words: [velha] });
  assert.ok(!noCaderno(memoria().find(x => x.en === 'tractor')), 'continua fora do caderno');
  // Salvar de novo volta.
  await new Promise(r => setTimeout(r, 5));
  await chamar('POST', '/api/notebook', SITE, { en: 'tractor' });
  assert.ok(noCaderno(memoria().find(x => x.en === 'tractor')));
});

test('salvas têm teto próprio: as erradas das aulas continuam com 80', async () => {
  banco.user_state.delete('mem_acc-ana');
  const erradas = Array.from({ length: 100 }, (_, i) => ({ en: 'erro' + i, pt: 'e', srs: { streak: 0, nextDue: i } }));
  await chamar('POST', '/api/memory', SITE, { words: erradas });
  const salvas = Array.from({ length: 120 }, (_, i) => ({ en: 'salva' + i, pt: 's', salvaEm: 1000 + i, srs: { streak: 0, nextDue: 0 } }));
  for (let i = 0; i < salvas.length; i += 60) await chamar('POST', '/api/memory', SITE, { words: salvas.slice(i, i + 60) });
  const m = memoria();
  assert.equal(m.filter(noCaderno).length, 120, 'nenhuma salva cortada');
  assert.equal(m.filter(w => !noCaderno(w)).length, 80, 'erradas no teto de 80');
});

test('revisão: a mais recente vence, então "não lembrei" baixa o streak', async () => {
  banco.user_state.delete('mem_acc-ana');
  await chamar('POST', '/api/memory', SITE, { words: [{ en: 'plant', pt: 'plantar', salvaEm: 10, srs: { streak: 3, nextDue: 500 }, revistaEm: 100 }] });
  await chamar('POST', '/api/memory', SITE, { words: [{ en: 'plant', pt: 'plantar', salvaEm: 10, srs: { streak: 0, nextDue: 900 }, revistaEm: 200 }] });
  let w = memoria().find(x => x.en === 'plant');
  assert.equal(w.srs.streak, 0);
  assert.equal(w.srs.nextDue, 900);
  // Uma revisão mais antiga chegando depois não desfaz.
  await chamar('POST', '/api/memory', SITE, { words: [{ en: 'plant', salvaEm: 10, srs: { streak: 5, nextDue: 50 }, revistaEm: 150 }] });
  w = memoria().find(x => x.en === 'plant');
  assert.equal(w.srs.streak, 0);
  assert.ok(noCaderno(w));
});

test('importar: as palavras salvas sem conta entram (até 50), com a hora em que foram salvas', async () => {
  banco.user_state.delete('mem_acc-ana');
  const words = Array.from({ length: 60 }, (_, i) => ({ en: 'local' + i, pt: 'l', ctx: 'frase', lang: 'fr', criadaEm: 2000 + i }));
  const r = await chamar('POST', '/api/notebook/importar', SITE, { words });
  assert.equal(r.status, 200);
  const m = memoria().filter(noCaderno);
  assert.equal(m.length, 50);
  assert.equal(m.find(w => w.en === 'local0').salvaEm, 2000);
  assert.equal(m.find(w => w.en === 'local0').lang, 'fr');
});
