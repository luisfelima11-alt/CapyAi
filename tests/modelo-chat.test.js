// Modelos de texto da OpenAI (19/dez/2026).
// A OpenAI desliga o gpt-4o, o gpt-4o-mini, o gpt-4.1 e o gpt-4.1-mini em
// 14/jan/2027. A Capy passa a usar o gpt-6-luna, um modelo de raciocínio: ele
// precisa de max_completion_tokens e de reasoning_effort 'none', senão gasta o
// limite curto das rotas pensando e a resposta sai vazia.
'use strict';

delete process.env.OPENAI_MODEL;
delete process.env.OPENROUTER_MODEL;
delete process.env.OPENAI_REASONING_EFFORT;
delete process.env.OPENAI_SEND_TEMPERATURE;
process.env.SUPABASE_URL = 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-teste';
process.env.SESSION_COOKIE_SECRET = 'segredo-de-teste-da-lousa';
process.env.OPENAI_API_KEY = 'sk-openai-teste';
delete process.env.OPENROUTER_API_KEY;
delete process.env.VERCEL;

const test = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const { EventEmitter } = require('node:events');

// Supabase falso: só o limite de uso (sempre liberado).
global.fetch = async url => {
  const caminho = new URL(String(url)).pathname;
  const corpo = caminho.endsWith('/rpc/consume_rate_limit') ? [{ allowed: true, used: 1, retry_after: 0 }] : [];
  return { ok: true, status: 200, text: async () => JSON.stringify(corpo), json: async () => corpo };
};

// IA falsa: devolve o que o teste mandar (texto do modelo ou erro HTTP).
let respostas = [];
let pedidosIa = [];
https.request = (opcoes, aoResponder) => {
  const req = new EventEmitter();
  let corpo = '';
  req.write = c => { corpo += c; };
  req.setTimeout = () => {};
  req.destroy = () => {};
  req.end = () => setImmediate(() => {
    pedidosIa.push(JSON.parse(corpo));
    const res = new EventEmitter();
    const r = respostas.shift() || { status: 200, texto: '{}' };
    res.statusCode = r.status;
    aoResponder(res);
    res.emit('data', r.status === 200
      ? JSON.stringify({ choices: [{ message: { content: r.texto } }], usage: { total_tokens: 80 } })
      : JSON.stringify({ error: { message: r.erro || 'erro' } }));
    res.emit('end');
  });
  return req;
};

const api = require('../api/index');

async function pedir(body) {
  const req = new EventEmitter();
  Object.assign(req, {
    method: 'POST', url: '/api/quadro-ai', socket: { remoteAddress: '127.0.0.1' }, destroy() {},
    headers: { origin: 'http://localhost:8765', 'content-type': 'application/json' },
  });
  // O corpo sai quando a rota começa a ler (ela pode esperar outras coisas antes).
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
  const res = new EventEmitter();
  Object.assign(res, { statusCode: 200, headers: {}, body: '', headersSent: false, writableEnded: false });
  res.setHeader = (k, v) => { res.headers[String(k).toLowerCase()] = v; };
  res.getHeader = k => res.headers[String(k).toLowerCase()];
  res.status = c => { res.statusCode = c; return res; };
  res.json = v => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(v)); return res; };
  res.end = v => { if (v) res.body += String(v); res.headersSent = true; res.writableEnded = true; res.emit('finish'); return res; };
  await api(req, res);
  if (!res.writableEnded) await new Promise(r => res.once('finish', r));
  return { status: res.statusCode, json: JSON.parse(res.body || 'null') };
}


const modeloChat = api._modeloChat;
const fs = require('node:fs');
const path = require('node:path');

test('o modelo padrão não é nenhum dos que saem do ar em 14/jan/2027', () => {
  assert.equal(modeloChat.MODELO_PADRAO, 'gpt-6-luna');
  assert.equal(modeloChat.MODELO_PADRAO_OPENROUTER, 'openai/gpt-6-luna');
  for (const arq of ['api/index.js', 'scripts/dev-server.js']) {
    const fonte = fs.readFileSync(path.join(__dirname, '..', arq), 'utf8');
    assert.doesNotMatch(fonte, /['"](openai\/)?gpt-4(o|\.1)(-mini)?['"]/, `${arq} ainda nomeia um modelo que sai do ar`);
    assert.doesNotMatch(fonte, /max_tokens:\s*\d/, `${arq} monta corpo de chat à mão, fora do corpoDeChat`);
  }
});

test('modelo novo: max_completion_tokens e reasoning_effort none; modelo antigo: corpo de antes', () => {
  const novo = modeloChat.corpoDeChat({ model: 'gpt-6-luna', messages: [], maxTokens: 80, temperature: 0.3, json: true });
  assert.equal(novo.max_completion_tokens, 80);
  assert.equal(novo.max_tokens, undefined);
  assert.equal(novo.reasoning_effort, 'none');
  assert.equal(novo.temperature, 0.3);
  assert.deepEqual(novo.response_format, { type: 'json_object' });

  const antigo = modeloChat.corpoDeChat({ model: 'gpt-4o-mini-2024-07-18', messages: [], maxTokens: 80, temperature: 0.3 });
  assert.equal(antigo.max_tokens, 80);
  assert.equal(antigo.reasoning_effort, undefined);

  const or = modeloChat.corpoDeChat({ model: 'openai/gpt-6-luna', messages: [], maxTokens: 80, temperature: 0.3, openrouter: true });
  assert.equal(or.max_tokens, 80);
  assert.deepEqual(or.reasoning, { effort: 'none' });

  assert.ok(modeloChat.ehModeloAntigo('openai/gpt-4.1-mini'));
  assert.ok(!modeloChat.ehModeloAntigo('gpt-6-luna'));
});

test('a lousa pede ao gpt-6-luna com o corpo novo', async () => {
  pedidosIa = []; respostas = [{ status: 200, texto: JSON.stringify({ reply: 'Ok!', cards: [{ en: 'Hello', pt: 'Olá' }] }) }];
  const r = await pedir({ sala: 'travel', message: 'Me dê 1 frase' });
  assert.equal(r.status, 200);
  const enviado = pedidosIa[0];
  assert.equal(enviado.model, 'gpt-6-luna');
  assert.equal(enviado.reasoning_effort, 'none');
  assert.ok(enviado.max_completion_tokens > 0);
  assert.equal(enviado.max_tokens, undefined);
});

test('se a API recusar temperature, refaz uma vez sem ela e segue sem', async () => {
  modeloChat._reiniciaParaTeste();
  pedidosIa = [];
  respostas = [
    { status: 400, erro: "Unsupported parameter: 'temperature' is not supported with this model." },
    { status: 200, texto: JSON.stringify({ reply: 'Ok!', cards: [{ en: 'Hi', pt: 'Oi' }] }) },
    { status: 200, texto: JSON.stringify({ reply: 'De novo', cards: [{ en: 'Bye', pt: 'Tchau' }] }) },
  ];
  const r = await pedir({ sala: 'travel', message: 'Me dê 1 frase' });
  assert.equal(r.status, 200);
  assert.equal(r.json.reply, 'Ok!');
  assert.equal(pedidosIa.length, 2);
  assert.ok('temperature' in pedidosIa[0]);
  assert.ok(!('temperature' in pedidosIa[1]));
  await pedir({ sala: 'travel', message: 'Outra' });
  assert.ok(!('temperature' in pedidosIa[2]), 'depois da recusa, não manda mais');
  modeloChat._reiniciaParaTeste();
});

test('outro erro 400 não é refeito', async () => {
  modeloChat._reiniciaParaTeste();
  pedidosIa = []; respostas = [{ status: 400, erro: 'Invalid messages' }];
  const r = await pedir({ sala: 'travel', message: 'Me dê 1 frase' });
  assert.equal(pedidosIa.length, 1);
  assert.notEqual(r.status, 200);
});
