// ════════════════════════════════════════════════════════════════════════════
// Memória das aulas de curso: de quem é, e o hub que acompanha (21/dez/2026)
// ════════════════════════════════════════════════════════════════════════════
// O 19/dez (#186) levou as aulas de curso feitas para a conta (cursosConcluidos).
// Sobravam:
//   - as listas do aparelho (capyAgroCompleted...) não tinham dono: a aula da
//     Ana aparecia feita para o Bruno no mesmo celular, e subia para a conta dele;
//   - o hub contava uma vez só ao abrir (e recarregava uma vez por aba);
//   - o Starter (aula_XX.html) e as aulas que só fecham no Homework não marcavam;
//   - o POST da aula feita morria quando o aluno fechava o app logo depois.
// Aqui: o store.js de verdade num sandbox, com document de verdade (EventTarget).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.resolve(__dirname, '..');
const fonte = fs.readFileSync(path.join(RAIZ, 'store.js'), 'utf8');
const codigo = fonte.replace(/Store\.init\(\);\s*$/, '') + '\n;globalThis.Store = Store; Store.init();';

const ANA = { id: 'acc-ana', name: 'Ana', role: 'student' };
const BRUNO = { id: 'acc-bruno', name: 'Bruno', role: 'student' };
const VISITANTE = { id: 'guest_abc', name: 'Visitante', role: 'guest' };

// A regra do servidor (api/index.js › progressoQueSoSobe): as listas de
// conquista só crescem. Cada conta tem a sua linha.
const LISTAS = ['completedLessons', 'completedMinis', 'badges', 'bossesBeaten', 'chestsOpened', 'purchasedItems', 'diasPraticados', 'cursosConcluidos'];
function soSobe(antes, depois) {
  if (!antes) return depois;
  const s = { ...depois };
  for (const k of LISTAS) {
    if (!Array.isArray(antes[k])) continue;
    const at = Array.isArray(s[k]) ? s[k] : [];
    const tem = new Set(at.map(v => JSON.stringify(v)));
    s[k] = [...at, ...antes[k].filter(v => !tem.has(JSON.stringify(v)))];
  }
  return s;
}

// `loja`: o localStorage do aparelho. `servidor`: { [contaId]: estado }. A
// conta da sessão é a do capySession da loja (como o cookie no site).
function abrir({ loja, servidor, pagina = '/home.html', globais = {} }) {
  const ok = c => Promise.resolve({ ok: true, status: 200, json: async () => c });
  const doc = new EventTarget();
  Object.assign(doc, { visibilityState: 'visible', readyState: 'complete', getElementById: () => null });
  const janela = new EventTarget();
  const pedidos = [];
  const conta = () => { try { return JSON.parse(loja.get('capySession') || 'null'); } catch (e) { return null; } };
  const ctx = {
    localStorage: {
      getItem: k => (loja.has(k) ? loja.get(k) : null),
      setItem: (k, v) => loja.set(k, String(v)),
      removeItem: k => loja.delete(k),
    },
    sessionStorage: { getItem: () => null, setItem() {} },
    document: doc,
    Event, CustomEvent,
    fetch: (url, opts = {}) => {
      const metodo = String(opts.method || 'GET').toUpperCase();
      const c = conta();
      pedidos.push({ url, metodo, keepalive: !!opts.keepalive });
      if (!c || c.role === 'guest') return Promise.resolve({ ok: false, status: 401, json: async () => null });
      if (url.startsWith('/api/db') && metodo === 'GET') return ok(servidor[c.id] ? JSON.parse(JSON.stringify(servidor[c.id])) : null);
      if (url === '/api/db' && metodo === 'POST') { const b = JSON.parse(opts.body); servidor[c.id] = b.reset === true ? b.payload : soSobe(servidor[c.id], b.payload); return ok({ success: true }); }
      if (url.startsWith('/api/me')) return ok({ plan: 'free' });
      return Promise.resolve({ ok: false, status: 404, json: async () => null });
    },
    URLSearchParams, setTimeout, clearTimeout, console,
    location: { search: '', pathname: pagina, reload() { ctx.recarregou = true; } },
    addEventListener: (...a) => janela.addEventListener(...a),
    dispatchEvent: e => janela.dispatchEvent(e),
    ...globais,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  new vm.Script(codigo, { filename: 'store.js' }).runInContext(ctx);
  ctx.Store.ctx = ctx;
  ctx.Store.pedidos = pedidos;
  return ctx.Store;
}
const esperar = (ms = 40) => new Promise(r => setTimeout(r, ms));
const aparelho = (sessao, extra = {}) => new Map([
  ...(sessao ? [['capySession', JSON.stringify(sessao)]] : []),
  ['capyYaraState', JSON.stringify({ xp: 300, lastQuestDate: '2099-01-01' })],
  ['capyPlanSyncedAt', String(Date.now())],
  ...Object.entries(extra),
]);
const lista = (loja, k) => JSON.parse(loja.get(k) || '[]');

test('duas contas no mesmo celular: a aula da Ana não aparece nem sobe para o Bruno', async () => {
  const servidor = {};
  const loja = aparelho(ANA);
  const ana = abrir({ loja, servidor, pagina: '/agro_aula_03.html' });
  await esperar();
  ana.cursoMarcarFeita('agro', 3);
  await esperar();
  assert.ok(servidor['acc-ana'].cursosConcluidos.includes('agro:3'));

  // A Ana sai; o Bruno entra com e-mail e senha (a tela de login troca o
  // capyYaraState pelo estado da conta dele, mas não mexe nas listas soltas).
  servidor['acc-bruno'] = { xp: 50 };
  loja.set('capySession', JSON.stringify(BRUNO));
  loja.set('capyYaraState', JSON.stringify({ xp: 50, lastQuestDate: '2099-01-01' }));
  const bruno = abrir({ loja, servidor, pagina: '/classes_agro.html' });
  await esperar();
  assert.deepEqual([...bruno.cursoAulasFeitas('agro')], [], 'o hub do Bruno não conta a aula da Ana');
  assert.deepEqual(lista(loja, 'capyAgroCompleted'), [], 'a lista que as páginas leem fica limpa');
  assert.ok(!(servidor['acc-bruno'].cursosConcluidos || []).includes('agro:3'), 'e a conta do Bruno não recebe a aula da Ana');

  // A Ana volta: a aula dela está lá (da conta e do que ficou guardado).
  loja.set('capySession', JSON.stringify(ANA));
  loja.set('capyYaraState', JSON.stringify(servidor['acc-ana']));
  const ana2 = abrir({ loja, servidor, pagina: '/classes_agro.html' });
  await esperar();
  assert.deepEqual([...ana2.cursoAulasFeitas('agro')], [3]);
  assert.deepEqual(lista(loja, 'capyAgroCompleted'), [3]);
});

test('login com Google/link (o capyYaraState não é trocado): as aulas da conta anterior não passam', async () => {
  const servidor = { 'acc-bruno': { xp: 10 } };
  const loja = aparelho(ANA);
  const ana = abrir({ loja, servidor, pagina: '/business_aula_02.html' });
  await esperar();
  ana.cursoMarcarFeita('business', 2);
  await esperar();
  loja.set('capySession', JSON.stringify(BRUNO));   // nada mais muda no aparelho
  const bruno = abrir({ loja, servidor, pagina: '/classes_business.html' });
  await esperar();
  assert.deepEqual([...bruno.cursoAulasFeitas('business')], []);
  assert.ok(!(servidor['acc-bruno'].cursosConcluidos || []).includes('business:2'));
  assert.equal(bruno.state.cursosDono, 'acc-bruno');
});

test('aba aberta da Ana, e o Bruno entra noutra aba: o próximo save não leva as aulas dela para ele', async () => {
  const servidor = { 'acc-bruno': { xp: 10 } };
  const loja = aparelho(ANA);
  const aba = abrir({ loja, servidor, pagina: '/agro_aula_02.html' });
  await esperar();
  aba.cursoMarcarFeita('agro', 2);
  await esperar();
  loja.set('capySession', JSON.stringify(BRUNO));   // a outra aba fez login
  aba.addXP(5);                                     // esta aba ainda tem o estado da Ana na memória
  await esperar();
  assert.ok(!(servidor['acc-bruno'].cursosConcluidos || []).includes('agro:2'));
});

test('visitante que entra na conta leva as aulas que fez', async () => {
  const servidor = { 'acc-ana': { xp: 100, cursosConcluidos: ['agro:1'] } };
  const loja = aparelho(VISITANTE);
  const v = abrir({ loja, servidor, pagina: '/agro_aula_02.html' });
  await esperar();
  v.cursoMarcarFeita('agro', 2);
  assert.deepEqual(lista(loja, 'capyAgroCompleted'), [2]);
  // Entrou com senha: a tela de login põe o estado da conta no capyYaraState.
  loja.set('capySession', JSON.stringify(ANA));
  loja.set('capyYaraState', JSON.stringify(servidor['acc-ana']));
  const ana = abrir({ loja, servidor, pagina: '/classes_agro.html' });
  await esperar();
  assert.deepEqual([...ana.cursoAulasFeitas('agro')], [1, 2]);
  assert.deepEqual([...servidor['acc-ana'].cursosConcluidos].sort(), ['agro:1', 'agro:2']);
});

test('aparelho de antes desta mudança (lista sem dono) fica com a conta que está nele', async () => {
  const servidor = { 'acc-ana': { xp: 300 } };
  const loja = aparelho(ANA, { capyMedCompleted: JSON.stringify([4]) });
  abrir({ loja, servidor });
  await esperar();
  assert.equal(loja.get('capyCursosDono'), 'acc-ana');
  assert.ok(servidor['acc-ana'].cursosConcluidos.includes('med:4'));
});

test('aparelho atrasado: o hub mostra as aulas da conta, e o envio dele não apaga nenhuma', async () => {
  const servidor = { 'acc-ana': { xp: 300, cursosConcluidos: ['travel:1', 'travel:2', 'starter:7'] } };
  const loja = aparelho(ANA, { capyCursosDono: 'acc-ana', capyTravelCompleted: JSON.stringify([]) });
  const s = abrir({ loja, servidor, pagina: '/classes_travel.html' });
  await esperar();
  assert.deepEqual([...s.cursoAulasFeitas('travel')], [1, 2]);
  assert.deepEqual([...s.cursoAulasFeitas('starter')], [7]);
  s.cursoMarcarFeita('travel', 3);
  await esperar();
  assert.deepEqual([...servidor['acc-ana'].cursosConcluidos].sort(), ['starter:7', 'travel:1', 'travel:2', 'travel:3']);
});

test('o hub se redesenha quando o merge do servidor traz aula feita em outro aparelho', async () => {
  const servidor = { 'acc-ana': { xp: 300 } };
  const loja = aparelho(ANA, { capyCursosDono: 'acc-ana' });
  // Lento de propósito: o hub monta antes de o servidor responder.
  const s = abrir({ loja, servidor, pagina: '/classes_agro.html' });
  let desenhos = 0;
  s.cursoHubAoMudar('agro', () => { desenhos++; });
  await esperar();
  assert.equal(desenhos, 0, 'nada novo, nada de redesenhar');
  servidor['acc-ana'].cursosConcluidos = ['agro:6'];
  await s.mergeFromServer();
  assert.equal(desenhos, 1, 'a aula do tablet chegou: redesenha');
  assert.deepEqual([...s.cursoAulasFeitas('agro')], [6]);
  assert.equal(s.ctx.recarregou, undefined, 'sem recarregar a página');
});

test('o hub também se redesenha ao voltar da aula pelo cache do navegador (pageshow)', async () => {
  const servidor = { 'acc-ana': { xp: 300 } };
  const loja = aparelho(ANA, { capyCursosDono: 'acc-ana' });
  const s = abrir({ loja, servidor, pagina: '/classes_med.html' });
  await esperar();
  let desenhos = 0;
  s.cursoHubAoMudar('med', () => { desenhos++; });
  // A página da aula (outra página, mesmo aparelho) gravou a lista e o estado.
  loja.set('capyMedCompleted', JSON.stringify([2]));
  const ev = new Event('pageshow'); ev.persisted = true;
  s.ctx.dispatchEvent(ev);
  assert.equal(desenhos, 1);
});

test('Starter: aula_28 (sem contador que o Store entenda) fica feita na entrega do Homework', async () => {
  const servidor = { 'acc-ana': { xp: 300 } };
  const loja = aparelho(ANA, { capyCursosDono: 'acc-ana' });
  const s = abrir({ loja, servidor, pagina: '/aula_28.html', globais: { sectionsDone: 3 } });
  await esperar();
  s.addXP(20);
  await esperar(5);
  assert.ok(!(s.state.cursosConcluidos || []).includes('starter:28'));
  s.ctx.document.dispatchEvent(new CustomEvent('capyLicaoEntregue', { detail: { lessonId: 'aula_28' } }));
  await esperar();
  assert.ok(servidor['acc-ana'].cursosConcluidos.includes('starter:28'));
  assert.deepEqual(lista(loja, 'capyStarterCompleted'), [28]);
});

test('Starter com lesson-engine.js: todas as seções do motor = aula feita', async () => {
  const servidor = { 'acc-ana': { xp: 300 } };
  const loja = aparelho(ANA, { capyCursosDono: 'acc-ana' });
  const s = abrir({ loja, servidor, pagina: '/aula_20.html', globais: { _sectionsDone: 6, _totalSections: 6, initLesson() {} } });
  await esperar();
  s.addXP(20);
  await esperar();
  assert.ok(servidor['acc-ana'].cursosConcluidos.includes('starter:20'));
});

test('a aula feita sai com keepalive (o aluno fecha o app logo depois)', async () => {
  const servidor = { 'acc-ana': { xp: 300 } };
  const loja = aparelho(ANA, { capyCursosDono: 'acc-ana' });
  const s = abrir({ loja, servidor, pagina: '/agro_aula_09.html' });
  await esperar();
  s.pedidos.length = 0;
  s.cursoMarcarFeita('agro', 9);
  const post = s.pedidos.find(p => p.url === '/api/db' && p.metodo === 'POST');
  assert.ok(post && post.keepalive, 'POST com keepalive');
  s.pedidos.length = 0;
  s.addXP(5);
  await esperar(5);
  assert.ok(s.pedidos.filter(p => p.metodo === 'POST').every(p => !p.keepalive), 'o save comum continua sem keepalive');
});

test('zerar o progresso zera também as listas de curso do aparelho', async () => {
  const servidor = { 'acc-ana': { xp: 300 } };
  const loja = aparelho(ANA, { capyCursosDono: 'acc-ana', capyAgroCompleted: JSON.stringify([1, 2]) });
  const s = abrir({ loja, servidor });
  await esperar();
  await s.resetProgress();
  assert.equal(loja.get('capyAgroCompleted'), undefined);
  const s2 = abrir({ loja, servidor });
  await esperar();
  assert.deepEqual([...s2.cursoAulasFeitas('agro')], []);
});
