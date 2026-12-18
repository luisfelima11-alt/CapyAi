// /api/transcribe com áudio mudo (17/dez/2026). Com silêncio, o Whisper não
// devolve vazio: inventa legenda de vídeo ("Sous-titres réalisés par la
// communauté d'Amara.org"). A trilha comparava isso com a frase-alvo e o aluno
// levava "Quase! Faltou: au, petit, dejeuner..." falando certo.
// Roda o api/index.js de verdade, com Supabase e OpenAI falsos (nada vai à rede).
'use strict';

process.env.SUPABASE_URL = 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-teste';
process.env.SESSION_COOKIE_SECRET = 'segredo-de-teste-da-fala';
process.env.OPENAI_API_KEY = 'sk-openai-teste';
delete process.env.OPENROUTER_API_KEY;
delete process.env.VERCEL;

const test = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const { EventEmitter } = require('node:events');

const resposta = (status, corpo) => ({ ok: status < 400, status, text: async () => JSON.stringify(corpo), json: async () => corpo });
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  if (u.pathname === '/auth/v1/user') return resposta(401, { message: 'invalid' });
  if (u.pathname === '/rest/v1/rpc/consume_rate_limit') return resposta(200, [{ allowed: true, used: 1, retry_after: 60 }]);
  return resposta(200, []);
};

// OpenAI falsa: guarda o corpo multipart e responde o que o teste mandar.
let whisper = { text: 'hello' };
let corpos = [];
https.request = (opcoes, aoResponder) => {
  const req = new EventEmitter();
  const partes = [];
  req.write = d => partes.push(Buffer.from(d));
  req.setTimeout = () => {};
  req.destroy = () => {};
  req.end = () => setImmediate(() => {
    corpos.push(Buffer.concat(partes).toString('latin1'));
    const res = new EventEmitter();
    res.statusCode = 200;
    aoResponder(res);
    res.emit('data', JSON.stringify(whisper));
    res.emit('end');
  });
  return req;
};

const api = require('../api/index');
const { falaDoWhisper } = api._internos;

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

async function transcrever(body) {
  const req = new EventEmitter();
  Object.assign(req, {
    method: 'POST', url: '/api/transcribe', socket: { remoteAddress: '10.0.0.9' }, destroy() {},
    headers: { origin: 'http://localhost:8765', 'content-type': 'application/json' },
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
  return { status: res.statusCode, json: JSON.parse(res.body) };
}

const AUDIO = Buffer.alloc(600, 7).toString('base64');
const seg = (text, no_speech_prob = 0.05, avg_logprob = -0.3) => ({ text, no_speech_prob, avg_logprob });

test('o print do Luis: legenda do Amara.org num áudio mudo vira semVoz, nunca texto para comparar', async () => {
  corpos = [];
  whisper = { text: " Sous-titres réalisés para la communauté d'Amara.org", duration: 1.2,
    segments: [seg(" Sous-titres réalisés para la communauté d'Amara.org", 0.3, -0.4)] };
  const r = await transcrever({ audioBase64: AUDIO, mimeType: 'audio/mp4', lang: 'fr' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { text: '', semVoz: true });
  assert.match(corpos[0], /name="response_format"\r\n\r\nverbose_json\r\n/, 'sem verbose_json não há no_speech_prob');
  assert.match(corpos[0], /name="language"\r\n\r\nfr\r\n/);
});

test('fala de verdade passa inteira', async () => {
  whisper = { text: ' Au petit-déjeuner, je mange du pain avec du beurre.',
    segments: [seg(' Au petit-déjeuner, je mange du pain'), seg(' avec du beurre.')] };
  const r = await transcrever({ audioBase64: AUDIO, mimeType: 'audio/mp4', lang: 'fr' });
  assert.deepEqual(r.json, { text: 'Au petit-déjeuner, je mange du pain avec du beurre.' });
});

test('trecho que o próprio Whisper marca como silêncio sai; o resto fica', () => {
  assert.deepEqual(falaDoWhisper({ segments: [seg(' Thank you.', 0.9, -1.4), seg(' I like cheese.')] }),
    { text: 'I like cheese.', semVoz: false });
  assert.deepEqual(falaDoWhisper({ segments: [seg(' Merci.', 0.85, -1.2)] }), { text: '', semVoz: true });
});

test('legendas inventadas em todos os idiomas da trilha saem', () => {
  for (const t of [
    'Subtitles by the Amara.org community',
    'Legendas pela comunidade Amara.org',
    'Subtítulos realizados por la comunidad de Amara.org',
    'Sottotitoli creati dalla comunità Amara.org',
    "Sous-titrage ST' 501",
    'Altyazı M.K.',
  ]) assert.deepEqual(falaDoWhisper({ segments: [seg(' ' + t)] }), { text: '', semVoz: true }, t);
  // Sem segmentos (resposta antiga em json): o texto inteiro passa pelo mesmo filtro.
  assert.deepEqual(falaDoWhisper({ text: "Sous-titres réalisés par la communauté d'Amara.org" }), { text: '', semVoz: true });
  assert.deepEqual(falaDoWhisper({ text: 'Bonjour' }), { text: 'Bonjour', semVoz: false });
});

test('"thank you for watching" só sai quando o trecho tem cara de silêncio', () => {
  assert.deepEqual(falaDoWhisper({ segments: [seg(' Thank you for watching!', 0.4, -0.5)] }), { text: '', semVoz: true });
  assert.deepEqual(falaDoWhisper({ segments: [seg(" Merci d'avoir regardé.", 0.5, -0.6)] }), { text: '', semVoz: true });
  // Aluno que fala a frase de verdade (no_speech_prob baixo) não perde a fala.
  assert.deepEqual(falaDoWhisper({ segments: [seg(' Thank you for watching the show.', 0.01, -0.2)] }),
    { text: 'Thank you for watching the show.', semVoz: false });
});

test('Whisper sem texto nenhum também é semVoz', async () => {
  whisper = { text: '', segments: [] };
  const r = await transcrever({ audioBase64: AUDIO, mimeType: 'audio/webm', lang: 'en' });
  assert.deepEqual(r.json, { text: '', semVoz: true });
});
