// O que o service worker guarda (18/dez/2026).
//
// Por quê: a Vercel serve JS/CSS com "max-age=0, must-revalidate", então cada
// troca de página pelo menu fazia 15 a 30 idas e voltas (304) no 4G. O sw.js v5
// serve do cache os JS/CSS do site que têm ?v= (o ?v= muda quando o arquivo muda).
// Este teste roda o sw.js de verdade numa caixa de areia (vm), sem rede, e confere
// as regras: HTML, /api/, URL sem ?v=, outro site e resposta que não é 200 nunca
// entram no cache; ?v= novo vai à rede; o cache não cresce sem fim.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ORIGEM = 'https://www.capyenglish.com.br';
const CODIGO_SW = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

// Cache falso: Map na ordem de entrada (put de chave que já existe vai para o fim,
// como no navegador).
class CacheFalso {
  constructor() { this.m = new Map(); }
  async put(chave, res) { const k = String(chave.url || chave); this.m.delete(k); this.m.set(k, res); }
  async match(chave) { return this.m.get(String(chave.url || chave)); }
  async keys() { return [...this.m.keys()].map(url => ({ url })); }
  async delete(chave) { return this.m.delete(String(chave.url || chave)); }
}

function respostaFalsa({ status = 200, type = 'basic', redirected = false, date = new Date().toUTCString(), corpo = 'x' } = {}) {
  const headers = new Map([['date', date]]);
  return {
    status, type, redirected, ok: status >= 200 && status < 300, corpo,
    headers: { get: k => headers.get(k.toLowerCase()) ?? null },
    clone() { return respostaFalsa({ status, type, redirected, date, corpo }); },
  };
}

function carregarSW({ responder } = {}) {
  const ouvintes = {};
  const caches = new Map();
  const pedidosDeRede = [];
  const sandbox = {
    URL, Date, Number, Promise, console,
    self: {
      location: { origin: ORIGEM },
      addEventListener: (tipo, fn) => { ouvintes[tipo] = fn; },
      skipWaiting: async () => {}, clients: { claim: async () => {} },
    },
    caches: {
      open: async nome => { if (!caches.has(nome)) caches.set(nome, new CacheFalso()); return caches.get(nome); },
      keys: async () => [...caches.keys()],
      delete: async nome => caches.delete(nome),
      match: async chave => { for (const c of caches.values()) { const r = await c.match(chave); if (r) return r; } },
    },
    fetch: async (pedido, opcoes) => {
      const url = String(pedido.url || pedido);
      pedidosDeRede.push({ url, opcoes });
      return responder ? responder(url, opcoes) : respostaFalsa({ corpo: url });
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(CODIGO_SW + '\n;this.__sw = { destinoDoPedido, deveGuardar, respostaGuardavel, precisaRevalidar, chavesParaApagar, CACHE, CACHE_CODIGO, LIMITE_CODIGO };', sandbox);
  return { sw: sandbox.__sw, ouvintes, caches, pedidosDeRede };
}

// Dispara um fetch no worker; devolve a resposta (ou null se ele deixou passar).
async function pedir(ctx, href, { method = 'GET', mode = 'no-cors', range = false } = {}) {
  let resposta = null; const esperas = [];
  const event = {
    request: { url: href, method, mode, headers: { has: h => h === 'range' && range } },
    respondWith: p => { resposta = p; },
    waitUntil: p => { esperas.push(p); },
  };
  ctx.ouvintes.fetch(event);
  const r = resposta ? await resposta : null;
  await Promise.all(esperas);
  return r;
}

test('deveGuardar: só JS/CSS do próprio site, GET, com ?v=', () => {
  const { sw } = carregarSW();
  const sim = h => sw.deveGuardar(ORIGEM + h, 'GET', 'no-cors', ORIGEM);
  assert.equal(sim('/components.js?v=seg5'), true);
  assert.equal(sim('/assets/css/security-pages.css?v=abc123'), true);
  assert.equal(sim('/assets/js/pages/home.js?v=h1&x=1'), true);
  assert.equal(sim('/components.js'), false, 'sem ?v= vai à rede');
  assert.equal(sim('/components.js?v='), false, '?v= vazio não conta');
  assert.equal(sim('/components.js?x=1'), false);
  assert.equal(sim('/learn.html?v=1'), false, 'HTML nunca');
  assert.equal(sim('/api/tts.js?v=1'), false, '/api/ nunca');
  assert.equal(sim('/sw.js?v=1'), false);
  assert.equal(sim('/data/lessons/1.json?v=1'), false, 'JSON fica de fora');
  assert.equal(sw.deveGuardar('https://cdn.tailwindcss.com/x.js?v=1', 'GET', 'no-cors', ORIGEM), false, 'outro site nunca');
  assert.equal(sw.deveGuardar(ORIGEM + '/a.js?v=1', 'POST', 'cors', ORIGEM), false);
  assert.equal(sw.deveGuardar(ORIGEM + '/a.js?v=1', 'GET', 'navigate', ORIGEM), false);
});

test('destinoDoPedido: navegação, API, Range, mídia e código', () => {
  const { sw } = carregarSW();
  const d = (h, o = {}) => sw.destinoDoPedido(ORIGEM + h, o.method || 'GET', o.mode || 'no-cors', ORIGEM, !!o.range);
  assert.equal(d('/learn.html', { mode: 'navigate' }), 'navegacao');
  assert.equal(d('/api/me'), 'passar');
  assert.equal(d('/api/x.js?v=1'), 'passar');
  assert.equal(d('/yara-avatar.png?v=5'), 'midia');
  assert.equal(d('/yara-chat.mp4', { range: true }), 'passar');
  assert.equal(d('/store.js?v=st6'), 'codigo');
  assert.equal(d('/store.js'), 'passar');
  assert.equal(d('/manifest.json'), 'passar');
  assert.equal(d('/store.js?v=st6', { method: 'POST' }), 'passar');
  assert.equal(sw.destinoDoPedido('https://fonts.googleapis.com/css2?v=1', 'GET', 'no-cors', ORIGEM, false), 'passar');
});

test('respostaGuardavel: só 200 "basic" sem redirecionamento', () => {
  const { sw } = carregarSW();
  assert.equal(sw.respostaGuardavel(respostaFalsa()), true);
  assert.equal(sw.respostaGuardavel(respostaFalsa({ status: 404 })), false);
  assert.equal(sw.respostaGuardavel(respostaFalsa({ status: 206 })), false);
  assert.equal(sw.respostaGuardavel(respostaFalsa({ status: 0, type: 'opaque' })), false);
  assert.equal(sw.respostaGuardavel(respostaFalsa({ type: 'cors' })), false);
  assert.equal(sw.respostaGuardavel(respostaFalsa({ redirected: true })), false);
  assert.equal(sw.respostaGuardavel(undefined), false);
});

test('a versão do cache subiu para capy-v5 e o activate apaga as antigas', async () => {
  const ctx = carregarSW();
  assert.equal(ctx.sw.CACHE, 'capy-v5');
  for (const nome of ['capy-v4', 'capy-v3', ctx.sw.CACHE, ctx.sw.CACHE_CODIGO]) { if (!ctx.caches.has(nome)) ctx.caches.set(nome, new CacheFalso()); }
  const esperas = [];
  ctx.ouvintes.activate({ waitUntil: p => esperas.push(p) });
  await Promise.all(esperas);
  assert.deepEqual([...ctx.caches.keys()].sort(), [ctx.sw.CACHE, ctx.sw.CACHE_CODIGO].sort());
});

test('JS com ?v=: a 2ª vez vem do cache; ?v= novo vai à rede e tira a versão velha', async () => {
  const ctx = carregarSW();
  const a = await pedir(ctx, ORIGEM + '/components.js?v=seg5');
  assert.equal(a.corpo, ORIGEM + '/components.js?v=seg5');
  assert.equal(ctx.pedidosDeRede.length, 1);
  await pedir(ctx, ORIGEM + '/components.js?v=seg5');
  assert.equal(ctx.pedidosDeRede.length, 1, 'a segunda vez não vai à rede');

  await pedir(ctx, ORIGEM + '/components.js?v=seg6');
  assert.equal(ctx.pedidosDeRede.length, 2, 'etiqueta nova = endereço novo = rede');
  const guardadas = (await ctx.caches.get(ctx.sw.CACHE_CODIGO).keys()).map(k => k.url);
  assert.deepEqual(guardadas, [ORIGEM + '/components.js?v=seg6'], 'fica só a versão nova do arquivo');
});

test('nunca guarda: HTML, /api/, sem ?v=, outro site, resposta que não é 200', async () => {
  const ctx = carregarSW({
    responder: url => url.includes('quebrado') ? respostaFalsa({ status: 404 })
      : url.includes('opaco') ? respostaFalsa({ status: 0, type: 'opaque' })
      : respostaFalsa({ corpo: url }),
  });
  assert.equal(await pedir(ctx, ORIGEM + '/api/me'), null);
  assert.equal(await pedir(ctx, ORIGEM + '/store.js'), null);
  assert.equal(await pedir(ctx, 'https://cdn.tailwindcss.com/3.4.js?v=1'), null);
  await pedir(ctx, ORIGEM + '/learn.html', { mode: 'navigate' });
  await pedir(ctx, ORIGEM + '/quebrado.js?v=1');
  await pedir(ctx, ORIGEM + '/opaco.css?v=1');
  const codigo = ctx.caches.get(ctx.sw.CACHE_CODIGO);
  assert.deepEqual(codigo ? (await codigo.keys()).map(k => k.url) : [], []);
  const midia = ctx.caches.get(ctx.sw.CACHE);
  assert.deepEqual(midia ? (await midia.keys()).map(k => k.url) : [], [], 'HTML não entra em cache nenhum');
});

test('cópia com mais de 1 dia é servida na hora e atualizada em 2º plano', async () => {
  const velha = new Date(Date.now() - 2 * 24 * 3600 * 1000).toUTCString();
  let vez = 0;
  const ctx = carregarSW({ responder: () => respostaFalsa({ date: vez++ === 0 ? velha : new Date().toUTCString(), corpo: 'v' + vez }) });
  const href = ORIGEM + '/store.js?v=st6';
  assert.equal((await pedir(ctx, href)).corpo, 'v1');
  const r = await pedir(ctx, href);
  assert.equal(r.corpo, 'v1', 'responde na hora com a cópia guardada');
  assert.equal(ctx.pedidosDeRede.length, 2, 'e busca de novo em segundo plano');
  assert.equal(ctx.pedidosDeRede[1].opcoes.cache, 'no-cache');
  assert.equal((await pedir(ctx, href)).corpo, 'v2', 'a visita seguinte já recebe o arquivo novo');
  assert.equal(ctx.pedidosDeRede.length, 2, 'cópia nova (Date de agora) não revalida');
  assert.equal(ctx.sw.precisaRevalidar(null, Date.now()), true, 'sem Date: revalida');
});

test('o cache de código tem teto (LIMITE_CODIGO) e tira os mais antigos', async () => {
  const ctx = carregarSW();
  assert.ok(ctx.sw.LIMITE_CODIGO >= 100 && ctx.sw.LIMITE_CODIGO <= 500);
  const total = ctx.sw.LIMITE_CODIGO + 5;
  for (let i = 0; i < total; i++) await pedir(ctx, `${ORIGEM}/arq${i}.js?v=1`);
  const guardadas = (await ctx.caches.get(ctx.sw.CACHE_CODIGO).keys()).map(k => k.url);
  assert.equal(guardadas.length, ctx.sw.LIMITE_CODIGO);
  assert.ok(!guardadas.includes(`${ORIGEM}/arq0.js?v=1`), 'o mais antigo saiu');
  assert.ok(guardadas.includes(`${ORIGEM}/arq${total - 1}.js?v=1`), 'o mais novo ficou');
});

test('imagens continuam cache-first, como antes', async () => {
  const ctx = carregarSW();
  await pedir(ctx, ORIGEM + '/yara-avatar.png?v=5');
  await new Promise(r => setTimeout(r, 0));
  await pedir(ctx, ORIGEM + '/yara-avatar.png?v=5');
  assert.equal(ctx.pedidosDeRede.length, 1);
});
