// ════════════════════════════════════════════════════════════════════════════
// Aulas dos cursos: o "N de M aulas concluídas" acompanha a conta (19/dez/2026)
// ════════════════════════════════════════════════════════════════════════════
// Antes, a aula de curso feita só existia na lista do aparelho
// (capyAgroCompleted...). O Luis fez aulas no tablet, abriu no celular e viu
// "0 de 24". Aqui: o store.js de verdade num sandbox, e o api/index.js de
// verdade para a regra do "só cresce".
'use strict';

process.env.SUPABASE_URL = 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-teste';
process.env.SESSION_COOKIE_SECRET = 'segredo-de-teste-dos-cursos';
delete process.env.VERCEL;

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.resolve(__dirname, '..');
const fonte = fs.readFileSync(path.join(RAIZ, 'store.js'), 'utf8');
const codigo = fonte.replace(/Store\.init\(\);\s*$/, '') + '\n;globalThis.Store = Store; Store.init();';

const ANA = { id: 'acc-ana', name: 'Ana', role: 'student' };

// Uma página: `loja` é o localStorage do aparelho, `servidor.estado` o que o
// GET /api/db devolve (e o POST troca), `pagina` o caminho e `globais` as
// variáveis que a página da aula declara (sectionsDone, TOTAL_SECTIONS...).
function abrir({ loja, servidor, pagina = '/home.html', globais = {} }) {
  const ok = c => Promise.resolve({ ok: true, status: 200, json: async () => c });
  const ctx = {
    localStorage: {
      getItem: k => (loja.has(k) ? loja.get(k) : null),
      setItem: (k, v) => loja.set(k, String(v)),
      removeItem: k => loja.delete(k),
    },
    sessionStorage: { getItem: () => '1', setItem() {} },
    document: { dispatchEvent() {}, addEventListener() {}, visibilityState: 'visible', readyState: 'complete', getElementById: () => null },
    Event: class { constructor(t) { this.type = t; } },
    CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    fetch: (url, opts = {}) => {
      const metodo = String(opts.method || 'GET').toUpperCase();
      if (url.startsWith('/api/db') && metodo === 'GET') return ok(servidor.estado ? JSON.parse(JSON.stringify(servidor.estado)) : null);
      if (url === '/api/db' && metodo === 'POST') { servidor.estado = JSON.parse(opts.body).payload; return ok({ success: true }); }
      if (url.startsWith('/api/me')) return ok({ plan: 'free' });
      return Promise.resolve({ ok: false, status: 404, json: async () => null });
    },
    URLSearchParams, setTimeout, clearTimeout, console,
    location: { search: '', pathname: pagina, reload() { ctx.recarregou = true; } },
    addEventListener() {},
    ...globais,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  new vm.Script(codigo, { filename: 'store.js' }).runInContext(ctx);
  ctx.Store.ctx = ctx;
  return ctx.Store;
}
const esperar = (ms = 40) => new Promise(r => setTimeout(r, ms));
const aparelho = (extra = {}) => new Map([
  ['capySession', JSON.stringify(ANA)],
  ['capyYaraState', JSON.stringify({ xp: 300, lastQuestDate: '2099-01-01' })],
  ['capyPlanSyncedAt', String(Date.now())],
  ...Object.entries(extra),
]);

test('aulas feitas só no tablet sobem para a conta', async () => {
  const servidor = { estado: { xp: 300 } };
  const tablet = aparelho({ capyAgroCompleted: JSON.stringify([1, 2]), capyBizCompleted: JSON.stringify([4]) });
  abrir({ loja: tablet, servidor });
  await esperar();
  assert.deepEqual([...servidor.estado.cursosConcluidos].sort(), ['agro:1', 'agro:2', 'business:4']);
});

test('no celular, o hub já conta as aulas feitas no tablet', async () => {
  const servidor = { estado: { xp: 300, cursosConcluidos: ['agro:1', 'agro:2'] } };
  const celular = aparelho();
  const s = abrir({ loja: celular, servidor, pagina: '/classes_agro.html' });
  await esperar();
  assert.deepEqual(JSON.parse(celular.get('capyAgroCompleted')), [1, 2], 'a lista que o hub lê agora tem as duas aulas');
  assert.deepEqual([...s.cursoAulasFeitas('agro')], [1, 2]);
  assert.equal(s.ctx.recarregou, undefined, 'com a marca da visita, não recarrega de novo');
});

test('aula com contador de seções (Business, Travel...) fica feita quando a página fecha as seções', async () => {
  const servidor = { estado: { xp: 300 } };
  const loja = aparelho();
  const globais = { sectionsDone: 6, TOTAL_SECTIONS: 7 };
  const s = abrir({ loja, servidor, pagina: '/business_aula_03.html', globais });
  await esperar();
  s.addXP(20);
  await esperar(5);
  assert.ok(!(s.state.cursosConcluidos || []).includes('business:3'), '6 de 7 seções ainda não é aula feita');
  s.ctx.sectionsDone = 7;
  s.addXP(20);
  await esperar();
  assert.ok(s.state.cursosConcluidos.includes('business:3'));
  assert.deepEqual(JSON.parse(loja.get('capyBizCompleted')), [3]);
  assert.ok(servidor.estado.cursosConcluidos.includes('business:3'), 'e chega ao servidor');
});

test('aula que grava a lista no Homework (Agro) também chega à conta', async () => {
  const servidor = { estado: { xp: 300 } };
  const loja = aparelho();
  const s = abrir({ loja, servidor, pagina: '/agro_aula_05.html' });
  await esperar();
  // O markSection da página: XP primeiro, a lista do curso depois.
  s.addXP(20);
  loja.set('capyAgroCompleted', JSON.stringify([5]));
  await esperar();
  assert.ok(servidor.estado.cursosConcluidos.includes('agro:5'));
});

test('continuar de onde parou: a última aula aberta, senão a primeira que falta', async () => {
  const servidor = { estado: { xp: 300 } };
  const loja = aparelho({ capyAgroCompleted: JSON.stringify([1, 2]) });
  const aulas = [1, 2, 3, 4, 5].map(n => ({ n, href: `agro_aula_0${n}.html` }));
  abrir({ loja, servidor, pagina: '/agro_aula_04.html' });
  await esperar();
  const hub = abrir({ loja, servidor, pagina: '/classes_agro.html' });
  await esperar();
  assert.equal(hub.cursoProximaAula('agro', aulas).n, 4, 'parou na 4, que não terminou');
  hub.cursoMarcarFeita('agro', 4);
  assert.equal(hub.cursoProximaAula('agro', aulas).n, 3, 'a 4 acabou: a primeira que falta');
  assert.deepEqual(servidor.estado.cursoUltimaAula.agro.n, 4, 'a última aula aberta vai para a conta');
});

test('servidor: um aparelho atrasado não apaga as aulas de curso da conta', async () => {
  const banco = new Map();
  const resposta = (status, corpo) => ({ ok: status < 400, status, text: async () => (corpo === undefined ? '' : JSON.stringify(corpo)) });
  global.fetch = async (url, opts = {}) => {
    const u = new URL(String(url));
    const metodo = String(opts.method || 'GET').toUpperCase();
    if (u.pathname === '/auth/v1/user') return resposta(200, { id: 'auth-ana', email: 'ana@example.test', email_confirmed_at: '2026-01-01' });
    const tabela = u.pathname.replace('/rest/v1/', '');
    if (tabela === 'accounts') return resposta(200, [{ id: 'acc-ana', name: 'Ana', email: 'ana@example.test', auth_user_id: 'auth-ana' }]);
    if (tabela === 'user_state' && metodo === 'GET') { const l = banco.get('acc-ana'); return resposta(200, l ? [l] : []); }
    if (tabela === 'user_state' && metodo === 'POST') { const c = JSON.parse(opts.body); banco.set(c.user_id, { data: c.data }); return resposta(201); }
    return resposta(200, []);
  };
  const api = require('../api/index');
  const { EventEmitter } = require('node:events');
  const chamar = (body) => new Promise((resolve) => {
    const req = new EventEmitter();
    Object.assign(req, { method: 'POST', url: '/api/db', socket: { remoteAddress: '127.0.0.1' }, destroy() {},
      headers: { origin: 'http://localhost:8765', cookie: 'capy-access=x; capy-csrf=c', 'x-csrf-token': 'c', 'content-type': 'application/json' } });
    const res = new EventEmitter();
    Object.assign(res, { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, getHeader(k) { return this.headers[k]; },
      status(c) { this.statusCode = c; return this; }, json(v) { this.end(JSON.stringify(v)); return this; },
      end() { resolve(res); return this; } });
    Promise.resolve(api(req, res)).catch(() => resolve(res));
    setImmediate(() => { req.emit('data', Buffer.from(JSON.stringify(body))); req.emit('end'); });
  });
  await chamar({ type: 'state', payload: { xp: 500, cursosConcluidos: ['agro:1', 'agro:2'] } });
  await chamar({ type: 'state', payload: { xp: 500, cursosConcluidos: [] } });
  assert.deepEqual([...banco.get('acc-ana').data.cursosConcluidos].sort(), ['agro:1', 'agro:2']);
});
