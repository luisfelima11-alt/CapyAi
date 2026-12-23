'use strict';

// POST /api/track (19/dez/2026): as páginas mandavam eventos que o servidor não
// conhecia, e cada um voltava 400 (3 seguidos ao abrir a home, um por cartão do
// feed). Este teste lê os eventos que o navegador manda e exige que todos estejam
// na lista do servidor; e confere que a lista continua fechada para o resto.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');

const ROOT = path.resolve(__dirname, '..');
const apiHandler = require('../api/index');
const { TRACK_EVENTS, recorteDoEvento } = apiHandler._internos;

const FORA = new Set(['node_modules', 'tests', 'scripts', 'api', 'extensao', 'supabase', 'dist', '.git', '.vercel']);

function arquivosDoSite(dir = ROOT, out = []) {
  for (const nome of fs.readdirSync(dir)) {
    if (FORA.has(nome) || nome.startsWith('.')) continue;
    const p = path.join(dir, nome);
    const st = fs.statSync(p);
    if (st.isDirectory()) arquivosDoSite(p, out);
    else if (/\.(js|html)$/.test(nome)) out.push(p);
  }
  return out;
}

// capyTrack('evento'…), e os atalhos das páginas que repassam para ele.
// O nome tem que fechar a string ('push_' + resposta é tratado à parte).
const CHAMADA = /\b(?:capyTrack|medir|rastrear)\(\s*['"]([A-Za-z0-9_]+)['"]\s*[,)]/g;

function eventosDoNavegador() {
  const achados = new Map();
  for (const arq of arquivosDoSite()) {
    const src = fs.readFileSync(arq, 'utf8');
    if (!/capyTrack/.test(src)) continue;
    for (const m of src.matchAll(CHAMADA)) {
      if (!achados.has(m[1])) achados.set(m[1], path.relative(ROOT, arq));
    }
  }
  return achados;
}

function mockResponse() {
  const res = new EventEmitter();
  res.statusCode = 200;
  res.headers = {};
  res.body = '';
  res.headersSent = false;
  res.writableEnded = false;
  res.setHeader = (k, v) => { res.headers[String(k).toLowerCase()] = v; };
  res.getHeader = k => res.headers[String(k).toLowerCase()];
  res.status = code => { res.statusCode = code; return res; };
  res.json = v => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(v)); return res; };
  res.end = v => {
    if (v) res.body += String(v);
    res.headersSent = true; res.writableEnded = true; res.emit('finish');
    return res;
  };
  return res;
}

async function track(body) {
  const req = new EventEmitter();
  req.method = 'POST';
  req.url = '/api/track';
  req.headers = { origin: 'https://www.capyenglish.com.br', 'content-type': 'application/json' };
  req.socket = { remoteAddress: '127.0.0.1' };
  req.destroy = () => {};
  const res = mockResponse();
  const pending = apiHandler(req, res);
  process.nextTick(() => { req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))); req.emit('end'); });
  await pending;
  return res;
}

// Os 7 que voltavam 400 em produção, com o meta que a página manda de verdade.
const ANTES_RECUSADOS = [
  ['feed_card_view', { card: 'ouvir' }],
  ['feed_card_action', { card: 'curso', acao: 'classes_travel.html' }],
  ['notebook_word_saved', { lang: 'en', origem: '/aula_12.html' }],
  ['notebook_review_done', { total: 5, lembrou: 4 }],
  ['preparacao_iniciada', { aula: 'fr_aula_03' }],
  ['preparacao_concluida', { aula: 'agro_aula_11', pct: 80 }],
  ['apresentacao_whatsapp', {}],
];

test('every event the pages send is in the /api/track allowlist', () => {
  const achados = eventosDoNavegador();
  assert.ok(achados.size >= 20, `poucos eventos achados (${achados.size}): o regex parou de ver as chamadas?`);
  const fora = [...achados].filter(([ev]) => !TRACK_EVENTS.has(ev)).map(([ev, arq]) => `${ev} (${arq})`);
  assert.deepEqual(fora, [], 'eventos mandados pelo navegador que o servidor recusa com 400');
  // components.js monta 'push_' + resposta; as respostas possíveis estão na lista.
  for (const r of ['sim', 'negou', 'adiou', 'nunca', 'ignorou']) assert.ok(TRACK_EVENTS.has(`push_${r}`), r);
  // home.js escolhe entre os dois num ternário.
  for (const ev of ['home_ligar', 'home_super']) assert.ok(TRACK_EVENTS.has(ev), ev);
});

test('the events that used to get 400 are accepted now', async () => {
  for (const [event, meta] of ANTES_RECUSADOS) {
    const res = await track({ event, meta });
    assert.equal(res.statusCode, 200, `${event}: ${res.body}`);
    assert.deepEqual(JSON.parse(res.body), { ok: true });
  }
});

test('/api/track still refuses unknown or malformed events', async () => {
  for (const event of ['', 'evento_inventado', 'constructor', '__proto__', 'toString', 'feed_card_view ', 'FEED_CARD_VIEW', 'x'.repeat(5000)]) {
    const res = await track({ event });
    assert.equal(res.statusCode, 400, JSON.stringify(event).slice(0, 40));
    assert.match(res.body, /invalid_event/);
  }
  for (const body of [{}, [], 'null', '7', { event: ['feed_card_view', 'x'] }, { event: { toString: 1 } }]) {
    const res = await track(body);
    assert.equal(res.statusCode, 400, JSON.stringify(body));
  }
  const ruim = await track('{"event":');
  assert.equal(ruim.statusCode, 400);
  assert.match(ruim.body, /invalid_json/);
});

test('the per-event breakdown keeps only one short id, never free text', () => {
  assert.equal(recorteDoEvento({ lessonId: 12 }), '12');
  assert.equal(recorteDoEvento({ card: 'fim-do-dia' }), 'fim-do-dia');
  assert.equal(recorteDoEvento({ aula: 'fr_aula_03' }), 'fr_aula_03');
  // lessonId vem primeiro; um id inválido não cai para o próximo campo.
  assert.equal(recorteDoEvento({ lessonId: 'a b', card: 'ouvir' }), '');
  assert.equal(recorteDoEvento({ card: 'ana@example.com' }), '');
  assert.equal(recorteDoEvento({ card: 'x'.repeat(41) }), '');
  assert.equal(recorteDoEvento({ card: '<img>' }), '');
  assert.equal(recorteDoEvento({ acao: 'classes_travel.html', total: 5 }), '');
  assert.equal(recorteDoEvento(null), '');
  assert.equal(recorteDoEvento('card'), '');
});
