// auth-secure.js: a sessão de uma conta que cai (401 no /api/auth/session)
// dispara `capy:sessao-expirou` uma vez e liga Auth.sessaoExpirou na aba.
// Visitante e aparelho sem conta não disparam nada (18/dez/2026).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.join(__dirname, '..');
const CODIGO = fs.readFileSync(path.join(RAIZ, 'auth-secure.js'), 'utf8');

function armazenamento(inicial = {}) {
  const m = new Map(Object.entries(inicial));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  };
}

// Abre "uma página": roda o auth-secure.js com o cache e as respostas dadas.
async function abrir({ cache, respostas, session = armazenamento() }) {
  const local = armazenamento(cache ? { capySession: JSON.stringify(cache) } : {});
  const eventos = [];
  const fila = [...respostas];
  const window = {
    location: { href: 'https://capyenglish.com.br/6_Home_Forest_Expedition.html', origin: 'https://capyenglish.com.br' },
    dispatchEvent: e => eventos.push(e.type),
    fetch: async () => {
      const r = fila.shift() || { status: 401, json: { error: 'unauthorized' } };
      return {
        ok: r.status >= 200 && r.status < 300, status: r.status,
        headers: { get: () => 'application/json' },
        json: async () => r.json,
      };
    },
  };
  class CustomEvent { constructor(type, init) { this.type = type; this.detail = init && init.detail; } }
  const ctx = vm.createContext({ window, localStorage: local, sessionStorage: session, CustomEvent, URL, FormData: class {}, console });
  ctx.Headers = class { constructor() { this.m = new Map(); } has(k) { return this.m.has(k); } set(k, v) { this.m.set(k, v); } };
  vm.runInContext(CODIGO, ctx);
  await window.Auth.ready();
  return { Auth: window.Auth, eventos, local, session, window, ctx };
}

const ALUNA = { id: 'aluna-1', name: 'Ana', email: 'a@x.test', role: 'student' };
const VISITANTE = { id: 'guest_abc', name: 'Explorer', role: 'guest' };
const caiu = { status: 401, json: { error: 'unauthorized' } };

test('conta com cache + 401: dispara capy:sessao-expirou uma vez e marca a aba', async () => {
  const p = await abrir({ cache: ALUNA, respostas: [caiu] });
  assert.equal(p.eventos.filter(t => t === 'capy:sessao-expirou').length, 1);
  assert.equal(p.Auth.sessaoExpirou, true);
  assert.equal(p.local.getItem('capySession'), null, 'o cache continua sendo apagado como antes');
  // Outro refresh na mesma página não repete o evento.
  await p.Auth.refreshSession();
  assert.equal(p.eventos.filter(t => t === 'capy:sessao-expirou').length, 1);
});

test('próxima página da mesma aba: sem cache, a marca continua (o aviso volta)', async () => {
  const primeira = await abrir({ cache: ALUNA, respostas: [caiu] });
  const segunda = await abrir({ cache: null, respostas: [caiu], session: primeira.session });
  assert.equal(segunda.Auth.sessaoExpirou, true);
  assert.equal(segunda.eventos.includes('capy:sessao-expirou'), false);
});

test('visitante (cache de visitante + 401) e aparelho sem conta não disparam', async () => {
  for (const cache of [VISITANTE, null]) {
    const p = await abrir({ cache, respostas: [caiu] });
    assert.equal(p.eventos.includes('capy:sessao-expirou'), false);
    assert.equal(p.Auth.sessaoExpirou, false);
  }
});

test('conta que volta como visitante sem escolher (cookie de visitante velho) também é sessão caída', async () => {
  const p = await abrir({ cache: ALUNA, respostas: [{ status: 200, json: { ok: true, user: VISITANTE, csrfToken: 't' } }] });
  assert.equal(p.Auth.sessaoExpirou, true);
  assert.ok(p.eventos.includes('capy:sessao-expirou'));
});

test('sessão de verdade apaga a marca; entrar como visitante também', async () => {
  const primeira = await abrir({ cache: ALUNA, respostas: [caiu] });
  const volta = await abrir({ cache: null, session: primeira.session, respostas: [{ status: 200, json: { ok: true, user: ALUNA, csrfToken: 't' } }] });
  assert.equal(volta.Auth.sessaoExpirou, false);

  const outra = await abrir({ cache: ALUNA, respostas: [caiu] });
  outra.Auth._request = async () => ({ user: VISITANTE, csrfToken: 't' });
  await outra.Auth.continueAsGuest();
  assert.equal(outra.Auth.sessaoExpirou, false);
});

test('saveAvatar com a sessão caída diz que a sessão expirou', async () => {
  const p = await abrir({ cache: ALUNA, respostas: [caiu] });
  p.ctx.CapySkins = p.window.CapySkins = { valid: () => true };
  await assert.rejects(p.Auth.saveAvatar('capy_x'), err => {
    assert.equal(err.code, 'sessao_expirou');
    assert.match(err.message, /Sua sessão expirou\. Entre de novo para salvar sua skin\./);
    return true;
  });
});

test('saveAvatar: 401 no POST (a sessão caiu depois de abrir a página) também avisa', async () => {
  const p = await abrir({ cache: ALUNA, respostas: [{ status: 200, json: { ok: true, user: ALUNA, csrfToken: 't' } }, caiu, caiu] });
  p.ctx.CapySkins = p.window.CapySkins = { valid: () => true };
  await assert.rejects(p.Auth.saveAvatar('capy_x'), err => err.code === 'sessao_expirou');
  assert.equal(p.Auth.sessaoExpirou, true);
});

test('o Entrar da faixa só leva next da lista fechada do login', () => {
  const lista = src => JSON.parse(src.replace(/'/g, '"'));
  const login = fs.readFileSync(path.join(RAIZ, 'assets/js/pages/4_login_capy_yara_welcomes_you-2.js'), 'utf8')
    .match(/DESTINOS_DEPOIS_DO_LOGIN = (\[[^\]]*\])/)[1];
  const comp = fs.readFileSync(path.join(RAIZ, 'components.js'), 'utf8').match(/const DESTINOS_LOGIN = (\[[^\]]*\])/)[1];
  assert.deepEqual(lista(comp), lista(login));
});
