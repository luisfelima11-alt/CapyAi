'use strict';
// Página /apresentacao (08/dez/2026): GET /api/apresentacao é público e só
// devolve Preços e Contratos do Plano do admin — nunca o resto do plano.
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

function harness(rows) {
  const calls = [];
  const env = { NODE_ENV: 'production', SUPABASE_URL: 'https://mock.supabase.test', SUPABASE_SECRET_KEY: 'k', SUPABASE_PUBLISHABLE_KEY: 'p' };
  const fetch = async (input) => {
    const url = new URL(String(input)); calls.push(url);
    const body = url.pathname === '/rest/v1/plano_paginas' ? rows : [];
    return { ok: true, status: 200, text: async () => JSON.stringify(body), json: async () => body };
  };
  const common = { Buffer, URL, URLSearchParams, TextEncoder, AbortController, fetch, console: { log() {}, warn() {}, error() {} },
    process: { env, nextTick: process.nextTick.bind(process) }, setTimeout: () => ({ unref() {} }), clearTimeout() {} };
  const load = (file, security) => {
    const module = { exports: {} };
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), vm.createContext({ ...common, module, exports: module.exports,
      require(n) { if (n === 'crypto') return crypto; if (n === '../capy-skins') return require('../capy-skins'); if (n === "./monid") return MONID_FALSO; if (n === './security' && security) return security; if (n === 'https') return {}; throw new Error('dep ' + n); } }), { filename: file });
    return module.exports;
  };
  const handler = load('api/index.js', load('api/security.js'));
  async function get(url) {
    const req = new EventEmitter(); req.method = 'GET'; req.url = url; req.headers = { host: 'www.capyenglish.com.br' }; req.socket = { remoteAddress: '1.2.3.4' };
    const res = new EventEmitter(); res.headers = {}; res.body = ''; res.statusCode = 200;
    res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; }; res.getHeader = k => res.headers[k.toLowerCase()];
    res.status = c => { res.statusCode = c; return res; }; res.end = v => { if (v) res.body += v; res.emit('finish'); return res; };
    res.json = v => { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(v)); };
    const p = handler(req, res); process.nextTick(() => req.emit('end')); await p; return res;
  }
  return { get, calls };
}

test('sem nada salvo no admin: devolve os preços e contratos padrão', async () => {
  const h = harness([]);
  const res = await h.get('/api/apresentacao');
  assert.equal(res.statusCode, 200);
  const { paginas } = JSON.parse(res.body);
  assert.deepEqual(Object.keys(paginas).sort(), ['contratos', 'precos']);
  assert.ok(paginas.precos.blocos.some(b => (b.itens || []).some(i => /R\$ 400/.test(i))));
  assert.match(res.headers['cache-control'], /max-age=60/);
});

test('com preços salvos no admin: usa os salvos; e só pede as duas páginas ao banco', async () => {
  const h = harness([{ slug: 'precos', titulo: 'Preços', blocos: [{ titulo: 'Individual', itens: ['2 aulas por semana: R$ 450 (o mais escolhido)'], segredo: 'x' }] }]);
  const { paginas } = JSON.parse((await h.get('/api/apresentacao')).body);
  assert.deepEqual(JSON.parse(JSON.stringify(paginas.precos.blocos)), [{ titulo: 'Individual', itens: ['2 aulas por semana: R$ 450 (o mais escolhido)'] }]);
  const pedido = h.calls.find(u => u.pathname === '/rest/v1/plano_paginas');
  assert.equal(pedido.searchParams.get('slug'), 'in.(precos,contratos)');
});

test('nunca devolve scripts, indicações, calendário ou outras páginas do plano', async () => {
  const h = harness([{ slug: 'scripts', titulo: 'Scripts', blocos: [{ titulo: 'secreto', texto: 'não pode sair' }] }]);
  const res = await h.get('/api/apresentacao');
  assert.doesNotMatch(res.body, /secreto|não pode sair|indicac|calendario/i);
  assert.equal(h.calls.some(u => /plano_(calendario|indicacoes)/.test(u.pathname)), false);
});

test('a página existe, fica fora da busca, usa a rota curta e não escreve HTML vindo do admin', () => {
  const html = fs.readFileSync(path.join(ROOT, 'apresentacao.html'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'assets/js/pages/apresentacao.js'), 'utf8');
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.ok(vercel.routes.some(r => r.src === '^/apresentacao/?$' && r.dest === '/apresentacao.html'));
  assert.doesNotMatch(js, /innerHTML/);
  assert.match(js, /wa\.me\/' \+ WHATSAPP/);
  assert.doesNotMatch((html + js).replace(/<[^>]+>/g, ' '), /gram[aá]tica|grammar/i);
});

test('preços em dois planos (20/dez): o padrão da página é o mesmo do admin, com Individual e Grupo de cada plano', async () => {
  const js = fs.readFileSync(path.join(ROOT, 'assets/js/pages/apresentacao.js'), 'utf8');
  const ini = js.indexOf('const PADRAO = ') + 'const PADRAO = '.length;
  const fim = js.indexOf('\n  // "Como funciona"');
  const padraoJs = vm.runInNewContext('(' + js.slice(ini, fim).trim().replace(/;$/, '') + ')');
  const { paginas } = JSON.parse((await harness([]).get('/api/apresentacao')).body);
  const servidor = JSON.parse(JSON.stringify(paginas.precos.blocos));
  assert.deepEqual(JSON.parse(JSON.stringify(padraoJs.precos.blocos)), servidor);
  const titulos = servidor.map(b => b.titulo);
  for (const t of ['Do Zero à Fluência', 'Do Zero à Fluência · Individual', 'Do Zero à Fluência · Grupo', 'Fale Sem Medo', 'Fale Sem Medo · Individual', 'Fale Sem Medo · Grupo', 'Como é o individual', 'Como é a aula em grupo']) {
    assert.ok(titulos.includes(t), t);
  }
  const itens = t => servidor.find(b => b.titulo === t).itens.join(' | ');
  assert.match(itens('Fale Sem Medo · Individual'), /R\$ 220.*R\$ 320 \(o mais escolhido\).*R\$ 450/);
  assert.match(itens('Fale Sem Medo · Grupo'), /Dupla: R\$ 240.*Trio: R\$ 200.*4 pessoas: R\$ 180.*R\$ 160/);
  assert.match(itens('Como é a aula em grupo'), /30 minutos de reposição grátis/);
  assert.match(itens('Como é a aula em grupo'), /aula avulsa de R\$ 50/);
});
