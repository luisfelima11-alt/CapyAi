// ════════════════════════════════════════════════════════════════════════════
// 🔥 justo e recuperável (21/dez/2026)
// ════════════════════════════════════════════════════════════════════════════
// 1. Missão de recuperação: perdeu uma sequência de 2+ dias, por 48 h (dias de
//    Brasília) aparece "Recupere seus N dias"; 2 dias da trilha nesse prazo e a
//    sequência volta (N + os dias estudados desde então). Uma por vez, no máximo
//    uma recuperação a cada 30 dias.
// 2. Conversar com a Yara (chat respondido, ligação de 30 s+) conta como prática.
// 3. 🧊 justo: N freezes cobrem N dias, abrindo o site ou não, e o saldo
//    sincroniza entre aparelhos sem duplicar nem ressuscitar freeze gasto.
// 4. Recorde (melhorSequencia) só cresce, e os marcos falam português.
//
// O store.js e o api/index.js de verdade: o store num sandbox (vm) com relógio
// falso; nos testes de dois aparelhos, o fetch do store vai para o api/index.js
// real, contra um Supabase falso em memória.
// ════════════════════════════════════════════════════════════════════════════
'use strict';

process.env.SUPABASE_URL = 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY = 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-teste';
process.env.SESSION_COOKIE_SECRET = 'segredo-de-teste-da-recuperacao';
delete process.env.VERCEL;

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');

const RAIZ = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

// ── Supabase falso + api/index.js real ──────────────────────────────────────
const banco = { user_state: new Map() };
const SESSAO = 'access-da-ana';
const resposta = (status, corpo) => ({ ok: status < 400, status, text: async () => (corpo === undefined ? '' : JSON.stringify(corpo)) });
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const metodo = String(opts.method || 'GET').toUpperCase();
  if (u.pathname === '/auth/v1/user') {
    return String(opts.headers?.Authorization || '') === `Bearer ${SESSAO}`
      ? resposta(200, { id: 'auth-ana', email: 'ana@example.test', email_confirmed_at: '2026-01-01' }) : resposta(401, {});
  }
  const tabela = u.pathname.replace('/rest/v1/', '');
  const eq = campo => (u.searchParams.get(campo) || '').replace(/^eq\./, '');
  if (tabela === 'accounts') return resposta(200, [{ id: 'acc-ana', name: 'Ana', email: 'ana@example.test', auth_user_id: 'auth-ana' }]);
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
const api = require('../api/index');
const { mesclarSequencia, saldoDeFreezes, sequenciaParaSalvarHoje } = api._sequencia;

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
async function chamar(method, url, body) {
  const req = new EventEmitter();
  const headers = { origin: 'http://localhost:8765', cookie: `capy-access=${SESSAO}; capy-csrf=csrf-ana`, 'x-csrf-token': 'csrf-ana', 'content-type': 'application/json' };
  Object.assign(req, { method, url, headers, socket: { remoteAddress: '127.0.0.1' }, destroy() {} });
  const res = mockRes();
  const p = api(req, res);
  process.nextTick(() => { if (body !== undefined) req.emit('data', Buffer.from(JSON.stringify(body))); req.emit('end'); });
  await p;
  let json = null;
  try { json = JSON.parse(res.body); } catch {}
  return { status: res.statusCode, json };
}
const salvo = () => banco.user_state.get('acc-ana')?.data;

// ── store.js num sandbox ────────────────────────────────────────────────────
const codigoStore = ler('store.js').replace(/Store\.init\(\);\s*$/, '') + '\n;globalThis.Store = Store;';
const ANA = { id: 'acc-ana', name: 'Ana', email: 'ana@example.test', role: 'student' };

// `servidor: true` liga o fetch do aparelho ao api/index.js real.
function aparelho({ agora, estado, servidor = false, loja = new Map() } = {}) {
  if (estado) loja.set('capyYaraState', JSON.stringify(estado));
  if (servidor) {
    loja.set('capySession', JSON.stringify(ANA));
    loja.set('capyPlanSyncedAt', String(Date.parse(agora)));
  } else if (!loja.has('capySession')) loja.set('capySession', JSON.stringify({ id: 'guest' }));
  const RelogioReal = Date;
  class RelogioFake extends RelogioReal {
    constructor(...args) { if (args.length === 0) super(agora); else super(...args); }
    static now() { return new RelogioReal(agora).getTime(); }
  }
  const eventos = [], medidos = [];
  const ctx = {
    Date: RelogioFake,
    localStorage: {
      getItem: k => (loja.has(k) ? loja.get(k) : null),
      setItem: (k, v) => loja.set(k, String(v)),
      removeItem: k => loja.delete(k),
      key: i => [...loja.keys()][i] ?? null,
      get length() { return loja.size; },
    },
    document: { dispatchEvent(e) { eventos.push(e); }, addEventListener() {}, visibilityState: 'visible' },
    Event: class { constructor(t) { this.type = t; } },
    CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    fetch: async (url, opts = {}) => {
      if (!servidor) throw new Error('sem rede');
      const metodo = String(opts.method || 'GET').toUpperCase();
      if (!url.startsWith('/api/db')) return { ok: false, status: 404, json: async () => null };
      const r = await chamar(metodo, url, opts.body ? JSON.parse(opts.body) : undefined);
      return { ok: r.status < 400, status: r.status, json: async () => r.json };
    },
    capyTrack: (ev, meta) => medidos.push(ev),
    URLSearchParams, setTimeout, clearTimeout, console,
    Number, Math, JSON, Object, Array, String, Boolean, RegExp, Set, Map, Promise, Error, isNaN,
  };
  ctx.window = ctx;
  ctx.location = { search: '' };
  vm.createContext(ctx);
  new vm.Script(codigoStore, { filename: 'store.js' }).runInContext(ctx);
  ctx.Store.eventos = eventos;
  ctx.Store.medidos = medidos;
  ctx.Store.loja = loja;
  return ctx.Store;
}
// Abre o app sem rede (mesma ordem do init()).
function abrir(agora, estado) {
  const s = aparelho({ agora, estado });
  s.state = { ...s.state, ...JSON.parse(s.loja.get('capyYaraState') || '{}') };
  s.migrarStreakBR();
  s.checkDailyReset();
  return s;
}
const esperar = (ms = 60) => new Promise(r => setTimeout(r, ms));
const puro = v => JSON.parse(JSON.stringify(v));
const as10h = dia => `${dia}T13:00:00Z`;   // 10h de Brasília

// Ana estudou 10 dias seguidos até 10/dez e faltou dia 11.
const DEZ10 = { streakDays: 10, lastPracticeDate: '2026-12-10', streakSchema: 1, lastQuestDate: '2026-12-10',
  diasPraticados: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'] };

// ═══ 1. Missão de recuperação ═══════════════════════════════════════════════
test('perdeu 10 dias: a missão aparece por 48 h (dias 12 e 13), com o valor perdido', () => {
  const s = abrir(as10h('2026-12-12'), DEZ10);
  assert.equal(s.state.streakDays, 0, 'a sequência acabou');
  const r = puro(s.resumoSequencia());
  assert.deepEqual(r.recuperacao, { valor: 10, feitos: 0, meta: 2, ate: '2026-12-13', diasRestantes: 1 });
  assert.ok(s.eventos.some(e => e.type === 'streakRecuperacaoOferecida'));
  assert.deepEqual(s.medidos, ['streak_recuperacao_oferecida']);

  // Dia 13 (último dia) ainda vale; dia 14 já não.
  const ultimo = abrir(as10h('2026-12-13'), DEZ10);
  assert.equal(puro(ultimo.resumoSequencia()).recuperacao.diasRestantes, 0);
  const tarde = abrir(as10h('2026-12-14'), DEZ10);
  assert.equal(tarde.resumoSequencia().recuperacao, null, 'chegou tarde: sem missão');
  assert.equal(tarde.state.streakPerdido, null);
});

test('sequência de 1 dia não ganha missão; reabrir não cria outra nem zera o progresso', () => {
  const um = abrir(as10h('2026-12-12'), { ...DEZ10, streakDays: 1 });
  assert.equal(um.resumoSequencia().recuperacao, null);

  const s = abrir(as10h('2026-12-12'), DEZ10);
  s.completeMini(1, 1);
  const antes = JSON.stringify(s.state.streakPerdido);
  s.resolverStreak(); s.checkDailyReset();
  assert.equal(JSON.stringify(s.state.streakPerdido), antes, 'idempotente');
  assert.equal(s.resumoSequencia().recuperacao.feitos, 1);
});

test('2 dias da trilha no mesmo dia: volta para 11 e o dia 11 fica "recuperado"', () => {
  const s = abrir(as10h('2026-12-12'), DEZ10);
  s.completeMini(1, 1);
  assert.equal(s.state.streakDays, 1, 'o 1º dia da trilha já conta como estudo de hoje');
  assert.equal(s.resumoSequencia().recuperacao.feitos, 1);
  s.completeMini(1, 2);
  assert.equal(s.state.streakDays, 11, '10 perdidos + hoje');
  assert.deepEqual([...s.state.diasRecuperados], ['2026-12-11']);
  assert.equal(s.resumoSequencia().recuperacao, null, 'missão fechada');
  assert.equal(s.state.melhorSequencia, 11);
  const festa = s.eventos.filter(e => e.type === 'streakIncrementado').pop();
  assert.deepEqual(puro(festa.detail), { de: 1, para: 11, recuperou: true });
  assert.ok(s.medidos.includes('streak_recuperacao_concluida'));

  // Amanhã a sequência segue normalmente.
  const amanha = abrir(as10h('2026-12-13'), puro(s.state));
  assert.equal(amanha.state.streakDays, 11);
  amanha.addXP(5);
  assert.equal(amanha.state.streakDays, 12);
});

test('um dia da trilha em cada dia da janela: volta para 12 (10 + os 2 dias estudados)', () => {
  let s = abrir(as10h('2026-12-12'), DEZ10);
  s.completeMini(3, 1);
  s = abrir(as10h('2026-12-13'), puro(s.state));
  assert.equal(s.resumoSequencia().recuperacao.feitos, 1);
  s.completeMini(3, 2);
  assert.equal(s.state.streakDays, 12);
  assert.deepEqual([...s.state.diasRecuperados], ['2026-12-11']);
});

test('janela vencida: o 2º dia da trilha depois do prazo não recupera nada', () => {
  let s = abrir(as10h('2026-12-12'), DEZ10);
  s.completeMini(4, 1);
  assert.equal(s.resumoSequencia().recuperacao.feitos, 1);
  s = abrir(as10h('2026-12-15'), puro(s.state));
  assert.equal(s.resumoSequencia().recuperacao, null, 'prazo vencido: a missão some');
  s.completeMini(4, 2);
  s.addXP(10);                       // o XP que a página da trilha dá
  assert.equal(s.state.streakDays, 1);
  assert.deepEqual([...(s.state.diasRecuperados || [])], []);
});

test('no máximo uma recuperação a cada 30 dias', () => {
  // Recuperou em 12/dez.
  let s = abrir(as10h('2026-12-12'), DEZ10);
  s.completeMini(1, 1); s.completeMini(1, 2);
  assert.equal(s.state.streakDays, 11);
  // Estudou até 20/dez, faltou 21: em 22/dez perde 19 dias, sem nova missão (10 dias depois).
  const ate20 = { ...puro(s.state), streakDays: 19, lastPracticeDate: '2026-12-20' };
  const cedo = abrir(as10h('2026-12-22'), ate20);
  assert.equal(cedo.state.streakDays, 0);
  assert.equal(cedo.resumoSequencia().recuperacao, null, 'ainda no intervalo de 30 dias');
  // Em fevereiro (mais de 30 dias depois), outra perda ganha missão.
  const depois = abrir(as10h('2027-02-03'), { ...ate20, streakDays: 5, lastPracticeDate: '2027-02-01' });
  assert.equal(depois.resumoSequencia().recuperacao.valor, 5);
});

test('"zerar progresso" apaga a missão e o recorde', async () => {
  const s = abrir(as10h('2026-12-12'), DEZ10);
  assert.ok(s.state.streakPerdido);
  await s.resetProgress();
  assert.equal(s.state.streakPerdido, null);
  assert.equal(s.state.melhorSequencia, 0);
});

// ═══ 2. 🧊 justo ═════════════════════════════════════════════════════════════
test('abrir o site sem estudar não gasta 🧊: quem abre todo dia e quem some ficam iguais', () => {
  const base = { streakDays: 6, lastPracticeDate: '2026-12-10', streakSchema: 1, streakFreezes: 2 };
  // Abre dia 11 (ontem estudou: nada gasto), dia 12 e dia 13, sem estudar.
  let a = abrir(as10h('2026-12-11'), base);
  assert.equal(a.state.streakFreezes, 2, 'dia 11: ninguém faltou ainda');
  a = abrir(as10h('2026-12-12'), puro(a.state));
  a = abrir(as10h('2026-12-13'), puro(a.state));
  // Some e só volta dia 13.
  const b = abrir(as10h('2026-12-13'), base);
  for (const s of [a, b]) {
    assert.equal(s.state.streakDays, 6);
    assert.equal(s.state.streakFreezes, 0);
    assert.deepEqual([...s.diasCongelados()], ['2026-12-11', '2026-12-12']);
  }
  b.addXP(5);
  assert.equal(b.state.streakDays, 7);
});

test('comprar 🧊 respeita o teto de 2 e cada compra vira um id', () => {
  const s = abrir(as10h('2026-12-12'), { starBerries: 500, streakSchema: 1 });
  assert.equal(s.buyStreakFreeze(), true);
  assert.equal(s.buyStreakFreeze(), true);
  assert.equal(s.buyStreakFreeze(), false, 'teto de 2 no bolso');
  assert.equal(s.state.streakFreezes, 2);
  assert.equal(s.state.starBerries, 340);
  assert.equal(s.state.freezeIds.filter(id => id.startsWith('f-')).length, 2);
});

test('servidor: compras de dois aparelhos somam, freeze gasto não volta, saldo é recontado', () => {
  const salvoAntes = { freezeIds: ['f-a', 'leg-0'], freezeUsos: [], streakFreezes: 1, streakDays: 3, lastPracticeDate: '2026-12-10' };
  // O outro aparelho comprou f-b e não sabia do f-a.
  const chegou = { freezeIds: ['f-b', 'leg-0'], freezeUsos: [], streakFreezes: 1, streakDays: 3, lastPracticeDate: '2026-12-10' };
  const junto = mesclarSequencia(puro(salvoAntes), puro(chegou));
  assert.deepEqual(junto.freezeIds, ['f-a', 'f-b', 'leg-0']);
  assert.equal(junto.streakFreezes, 2);
  // Um aparelho gastou f-a no dia 11; o atrasado manda o estado sem o uso.
  const gasto = { ...junto, freezeUsos: ['2026-12-11|f-a'], streakFreezes: 1 };
  const atrasado = { ...junto, freezeUsos: [], streakFreezes: 2 };
  const depois = mesclarSequencia(puro(gasto), puro(atrasado));
  assert.equal(depois.streakFreezes, 1, 'o gasto não volta');
  assert.equal(saldoDeFreezes(depois), 1);
  // Os 🧊 antigos (da migração): o aparelho atrasado com 2 não devolve o que o outro gastou.
  const legAntes = mesclarSequencia({ freezeIds: ['leg-0', 'leg-1'] }, { freezeIds: ['leg-0', 'leg-1', 'leg-2'] });
  assert.deepEqual(legAntes.freezeIds, ['leg-0', 'leg-1']);
  assert.equal(legAntes.streakFreezes, 1);
  // Navegador antigo (sem livro-caixa) manda um número: o servidor não acredita.
  const velho = mesclarSequencia({ freezeIds: ['leg-0', 'leg-1'], freezeUsos: ['2026-12-11|leg-1'] }, { streakFreezes: 2 });
  assert.equal(velho.streakFreezes, 0);
});

test('lembrete do servidor: 2 dias de falta com 2 🧊 ainda têm sequência para salvar', () => {
  const d = { streakDays: 8, lastPracticeDate: '2026-12-10', freezeIds: ['leg-0', 'f-a', 'f-b'], freezeUsos: [] };
  assert.equal(sequenciaParaSalvarHoje(d, '2026-12-13'), 8);
  assert.equal(sequenciaParaSalvarHoje({ ...d, freezeIds: ['leg-0', 'f-a'] }, '2026-12-13'), 0);
});

// ═══ 3. Dois aparelhos, servidor de verdade ═══════════════════════════════════
test('dois aparelhos: o 🧊 comprado no celular aparece no computador e gasto não volta', async () => {
  banco.user_state.clear();
  const base = { xp: 200, starBerries: 300, streakDays: 4, lastPracticeDate: '2026-12-10', lastQuestDate: '2026-12-10', streakSchema: 1 };
  const cel = aparelho({ agora: as10h('2026-12-10'), estado: base, servidor: true });
  cel.init(); await esperar();
  assert.equal(cel.buyStreakFreeze(), true);
  await esperar();
  const pc = aparelho({ agora: as10h('2026-12-10'), estado: base, servidor: true });
  pc.init(); await esperar();
  assert.equal(pc.state.streakFreezes, 1, 'o computador vê o 🧊 do celular');

  // Dia 12 (faltou o 11): o celular abre e o 🧊 cobre o dia 11.
  const cel12 = aparelho({ agora: as10h('2026-12-12'), loja: cel.loja, servidor: true });
  cel12.init(); await esperar();
  assert.equal(cel12.state.streakDays, 4);
  assert.equal(cel12.state.streakFreezes, 0);
  // O computador, parado desde o dia 10 com o 🧊 no bolso, abre depois: não ganha o freeze de volta.
  const pc12 = aparelho({ agora: as10h('2026-12-12'), loja: pc.loja, servidor: true });
  pc12.init(); await esperar();
  assert.equal(pc12.state.streakFreezes, 0);
  assert.equal(salvo().streakFreezes, 0);
  assert.deepEqual(salvo().freezeUsos.map(u => u.split('|')[0]), ['2026-12-11']);
});

test('dois aparelhos: a recuperação feita num não ressuscita nem dobra no outro', async () => {
  banco.user_state.clear();
  const base = { xp: 300, ...DEZ10 };
  // Os dois aparelhos sabiam dos 10 dias.
  const cel = aparelho({ agora: as10h('2026-12-10'), estado: base, servidor: true });
  cel.init(); await esperar();
  const pcLoja = new Map(); aparelho({ agora: as10h('2026-12-10'), estado: base, servidor: true, loja: pcLoja });

  // Dia 12: um dia da trilha no celular e outro no computador.
  const c = aparelho({ agora: as10h('2026-12-12'), loja: cel.loja, servidor: true });
  c.init(); await esperar();
  assert.equal(c.resumoSequencia().recuperacao.valor, 10);
  c.completeMini(1, 1); await esperar();
  const p = aparelho({ agora: as10h('2026-12-12'), loja: pcLoja, servidor: true });
  p.init(); await esperar();
  assert.equal(p.resumoSequencia().recuperacao.feitos, 1, 'o progresso do celular chegou');
  p.completeMini(2, 1); await esperar();
  assert.equal(p.state.streakDays, 11);
  assert.equal(salvo().streakDays, 11);

  // O celular volta: vê 11 e, fazendo mais um dia da trilha, não soma de novo.
  const c2 = aparelho({ agora: as10h('2026-12-12'), loja: cel.loja, servidor: true });
  c2.init(); await esperar();
  assert.equal(c2.state.streakDays, 11);
  c2.completeMini(1, 2); await esperar();
  assert.equal(c2.state.streakDays, 11, 'sem recuperação em dobro');
  assert.equal(salvo().streakDays, 11);
  assert.equal(salvo().streakPerdido.concluida, true);

  // Um aparelho com o estado de antes da perda (10 dias, data do dia 10) não volta o número.
  await chamar('POST', '/api/db', { type: 'state', payload: { ...base, streakPerdido: null } });
  assert.equal(salvo().streakDays, 11);
  assert.equal(salvo().lastPracticeDate, '2026-12-12');
  assert.equal(salvo().streakPerdido.concluida, true, 'a missão concluída não reabre');
  // "Zerar progresso" ainda zera.
  await chamar('POST', '/api/db', { type: 'state', reset: true, payload: { xp: 0, streakDays: 0, lastPracticeDate: '', freezeIds: ['leg-0'], streakPerdido: null } });
  assert.equal(salvo().streakDays, 0);
  assert.equal(salvo().streakPerdido, null);
});

test('servidor: dia seguido de um dia já salvo continua a sequência (aparelho que não sabia do dia anterior)', () => {
  const s = mesclarSequencia({ streakDays: 5, lastPracticeDate: '2026-12-10' }, { streakDays: 1, lastPracticeDate: '2026-12-11' });
  assert.equal(s.streakDays, 6);
  // Com um dia de 🧊 no meio, também.
  const g = mesclarSequencia({ streakDays: 5, lastPracticeDate: '2026-12-10', freezeUsos: ['2026-12-11|f-a'] }, { streakDays: 1, lastPracticeDate: '2026-12-12' });
  assert.equal(g.streakDays, 6);
  // Com um dia de falta de verdade, recomeça.
  const f = mesclarSequencia({ streakDays: 5, lastPracticeDate: '2026-12-10' }, { streakDays: 1, lastPracticeDate: '2026-12-12' });
  assert.equal(f.streakDays, 1);
});

test('store: um 12 antigo do servidor não gruda no dia de hoje de quem recomeçou', () => {
  const s = abrir(as10h('2026-12-20'), { streakDays: 1, lastPracticeDate: '2026-12-20', streakSchema: 1 });
  s._mesclar({ streakDays: 12, lastPracticeDate: '2026-12-05' });
  s.resolverStreak();
  assert.equal(s.state.streakDays, 1, 'antes o MAIOR trazia o 12 para hoje');
});

// ═══ 4. Recorde e marcos ═══════════════════════════════════════════════════════
test('recorde: vem da lista de dias praticados, só cresce e sincroniza pelo maior', () => {
  const s = abrir(as10h('2026-12-20'), { streakSchema: 1, streakDays: 0, lastPracticeDate: '2026-12-05',
    diasPraticados: ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-12-05'] });
  assert.equal(s.resumoSequencia().melhor, 4);
  s.addXP(5);
  assert.equal(s.state.melhorSequencia, 4, 'sequência de 1 não baixa o recorde');
  const m = mesclarSequencia({ melhorSequencia: 40 }, { melhorSequencia: 4 });
  assert.equal(m.melhorSequencia, 40);
});

test('marcos da sequência em português', () => {
  const s = abrir(as10h('2026-12-12'), { streakDays: 6, lastPracticeDate: '2026-12-11', streakSchema: 1 });
  s.addXP(5);
  const marco = s.eventos.find(e => e.type === 'streakMilestone');
  assert.equal(marco.detail.days, 7);
  assert.match(marco.detail.msg, /7 dias seguidos/);
  assert.doesNotMatch(marco.detail.msg, /streak|day/i);
  assert.doesNotMatch(ler('badge-toast.js'), /Day Streak|Days in a Row|Week Warrior/);
});

// ═══ 5. Conversar com a Yara conta ═══════════════════════════════════════════
test('ligação de 30 s ou mais conta como prática do dia; ligação curta não', async () => {
  for (const [ms, espera] of [[45_000, 1], [10_000, 0]]) {
    let agora = 1_000;
    const timers = new Map(); let n = 0;
    class Canal { constructor() { this.readyState = 'connecting'; this.l = new Map(); } addEventListener(t, f) { (this.l.get(t) || this.l.set(t, new Set()).get(t)).add(f); }
      removeEventListener() {} emit(t, d) { for (const f of this.l.get(t) || []) f(d || {}); } send() {} close() { this.readyState = 'closed'; } }
    const pares = [];
    class Par { constructor() { this.connectionState = 'new'; this.l = new Map(); this.channel = new Canal(); pares.push(this); }
      addEventListener(t, f) { (this.l.get(t) || this.l.set(t, new Set()).get(t)).add(f); } removeEventListener() {}
      emit(t) { for (const f of this.l.get(t) || []) f({}); } addTrack() {} createDataChannel() { return this.channel; }
      async createOffer() { return { type: 'offer', sdp: 'x' }; } async setLocalDescription() {} async setRemoteDescription() {}
      close() { this.connectionState = 'closed'; } }
    class Relogio extends Date { constructor(...a) { super(...(a.length ? a : [agora])); } static now() { return agora; } }
    const contagem = { streak: 0 };
    const trilha = { getTracks: () => [{ stop() {}, enabled: true }], getAudioTracks: () => [{ stop() {}, enabled: true }] };
    const ctx = vm.createContext({
      console, Date: Relogio, JSON, Math, Promise, AbortController, DOMException, isSecureContext: true,
      navigator: { mediaDevices: { getUserMedia: async () => trilha } },
      document: { body: { appendChild() {} }, createElement: () => ({ setAttribute() {}, pause() {}, play: async () => {}, remove() {} }) },
      RTCPeerConnection: Par,
      setTimeout: (f, d) => { timers.set(++n, f); return n; }, clearTimeout: id => timers.delete(id),
      setInterval: () => ++n, clearInterval: () => {},
      fetch: async url => url === '/api/realtime-token'
        ? { ok: true, status: 200, json: async () => ({ value: 'efemera', model: 'gpt-realtime' }) }
        : { ok: true, status: 201, text: async () => 'resposta' },
      Auth: { ready: async () => ({ id: 'aluna', role: 'student' }) },
      Store: { activateStreak() { contagem.streak++; } },
      addEventListener() {}, removeEventListener() {},
    });
    ctx.window = ctx;
    vm.runInContext(ler('conversa-core.js'), ctx);
    const chamada = ctx.CapyChamada({});
    const ligando = chamada.ligar({});
    for (let i = 0; i < 12; i++) await Promise.resolve();
    pares[0].connectionState = 'connected'; pares[0].emit('connectionstatechange');
    pares[0].channel.readyState = 'open'; pares[0].channel.emit('open');
    await ligando;
    agora += ms;
    chamada.desligar();
    assert.equal(contagem.streak, espera, `${ms / 1000}s de ligação`);
  }
});

test('chat: só a resposta de verdade da Yara chama o activateStreak, e o ranking não promete XP que não existe', () => {
  const html = ler('ai_chat.html');
  const envio = html.slice(html.indexOf("const r = await fetch('/api/chat'"), html.indexOf('// ── Início'));
  const corte = envio.indexOf('} catch (_) {');
  assert.ok(corte > 0);
  assert.match(envio.slice(0, corte), /if \(r\.ok && \(d\.reply \|\| d\.message\)\)[^\n]*Store\.activateStreak\(\)/);
  assert.doesNotMatch(envio.slice(corte), /activateStreak/, 'erro não conta');
  assert.doesNotMatch(ler('leaderboard.html'), /\+5 XP \/ mensagem/);
});

// ═══ 6. Desafio do Dia: sem "streak" falsa ═════════════════════════════════════
test('Desafio do Dia conta dias SEGUIDOS, e a medalha de 7 dias exige 7 seguidos', () => {
  const html = ler('daily_challenge.html');
  const fonte = html.match(/function desafiosSeguidos[\s\S]*?\n}/)[0];
  const ctx = vm.createContext({ Set, Array });
  ctx.capyDiaBR = (n, base) => new Date(Date.parse(base + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  vm.runInContext(fonte, ctx);
  const salteados = ['2026-12-01', '2026-12-03', '2026-12-05', '2026-12-07', '2026-12-09', '2026-12-11', '2026-12-13'];
  assert.equal(ctx.desafiosSeguidos(salteados, '2026-12-13'), 1, '7 dias jogados, mas não seguidos');
  assert.equal(ctx.desafiosSeguidos(['2026-12-11', '2026-12-12', '2026-12-13'], '2026-12-13'), 3);
  assert.doesNotMatch(html, /doneDays\.length\s*>=\s*7/);
  assert.match(html, /desafiosSeguidos\(doneDays, TODAY\) >= 7\) Store\.unlockBadge\('week_warrior'\)/);
  assert.doesNotMatch(html, /const streak = doneDays\.length/);
});

test('/api/track aceita os eventos da missão de recuperação', async () => {
  for (const event of ['streak_recuperacao_oferecida', 'streak_recuperacao_concluida']) {
    const r = await chamar('POST', '/api/track', { event, meta: {} });
    assert.equal(r.status, 200, event);
  }
});

test('foto-streaks --comparar aponta quem caiu estudando e recorde que desceu', async () => {
  const { comparar } = await import('../scripts/foto-streaks.mjs');
  const antes = { alunos: [
    { id: 1, name: 'Ana', streakDays: 9, melhorSequencia: 9, lastPractice: '2026-12-10', daysSincePractice: 0 },
    { id: 2, name: 'Bia', streakDays: 4, melhorSequencia: 4, lastPractice: '2026-12-08', daysSincePractice: 2 },
  ] };
  const depois = { alunos: [
    { id: 1, name: 'Ana', streakDays: 1, melhorSequencia: 9, lastPractice: '2026-12-11', daysSincePractice: 0 },
    { id: 2, name: 'Bia', streakDays: 0, melhorSequencia: 3, lastPractice: '2026-12-08', daysSincePractice: 3 },
  ] };
  const r = comparar(antes, depois);
  assert.equal(r.caiu.length, 2);
  assert.equal(r.suspeitos.length, 2, 'Ana caiu estudando; o recorde da Bia desceu');
  assert.equal(comparar(antes, antes).suspeitos.length, 0);
});
