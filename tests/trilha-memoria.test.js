// ════════════════════════════════════════════════════════════════════════════
// Memória da Trilha diária (21/dez/2026): o passo dentro do dia mora na conta,
// dia feito nunca some, e duas contas no mesmo aparelho não se misturam.
// Parte 1: as regras do POST /api/db (`progressoQueSoSobe`, de verdade).
// Parte 2: o `store.js` de verdade num sandbox (vm), com uma nuvem que junta os
// envios com a mesma regra do servidor, uma linha por conta.
// O teste de navegador é o tests/trilha-memoria.spec.js.
// ════════════════════════════════════════════════════════════════════════════
'use strict';

process.env.SUPABASE_URL ||= 'https://supabase.invalid';
process.env.SUPABASE_SECRET_KEY ||= 'sk-teste';
process.env.SUPABASE_PUBLISHABLE_KEY ||= 'pk-teste';
process.env.SESSION_COOKIE_SECRET ||= 'segredo-de-teste-da-trilha';
delete process.env.VERCEL;

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const { progressoQueSoSobe, sanitizeStoredJson } = require('../api/index')._sincronia;
const RAIZ = path.resolve(__dirname, '..');

// ── Parte 1: servidor ───────────────────────────────────────────────────────
const salvar = (antes, payload) => progressoQueSoSobe(antes, sanitizeStoredJson(payload, 0, 5000));

test('servidor: o passo do dia fica com o mais recente, e o aparelho atrasado não volta o aluno ao passo 1', () => {
  let s = salvar(null, { passoTrilha: { '5_1': { p: 1, em: 2000 } } });
  // O celular, que abriu o dia antes e parou no passo 1, salva depois.
  s = salvar(s, { passoTrilha: { '5_1': { p: 0, em: 1000 }, '7_3': { p: 1, em: 1500 } } });
  assert.deepEqual(s.passoTrilha['5_1'], { p: 1, em: 2000 });
  assert.deepEqual(s.passoTrilha['7_3'], { p: 1, em: 1500 }, 'o dia que só o celular tinha entra');
  // Um envio sem passoTrilha (aparelho antigo) não apaga nada.
  s = salvar(s, { xp: 10 });
  assert.equal(Object.keys(s.passoTrilha).length, 2);
  // "Restart Day" é um passo 0 mais novo: vale.
  s = salvar(s, { passoTrilha: { '5_1': { p: 0, em: 3000 } } });
  assert.deepEqual(s.passoTrilha['5_1'], { p: 0, em: 3000 });
});

test('servidor: o dia feito sai dos passos, e lixo ou excesso não entram', () => {
  let s = salvar(null, { passoTrilha: { '5_1': { p: 1, em: 2000 }, 'fr:201_2': { p: 1, em: 2100 } } });
  // Outro aparelho terminou o Dia 1 da lição 5 e manda os passos velhos dele.
  s = salvar(s, { completedMinis: ['5_1'], passoTrilha: {} });
  assert.equal(s.passoTrilha['5_1'], undefined, 'dia feito não tem passo');
  assert.deepEqual(s.passoTrilha['fr:201_2'], { p: 1, em: 2100 });
  s = salvar(s, { passoTrilha: { '<img>': { p: 1, em: 9 }, '9_9': { p: 1, em: 9 }, '8_1': { p: 99, em: 9 }, '8_2': 'x' } });
  assert.deepEqual(Object.keys(s.passoTrilha), ['fr:201_2']);
  const muitos = {};
  for (let i = 1; i <= 80; i++) muitos[`${i}_1`] = { p: 1, em: i };
  s = salvar(s, { passoTrilha: muitos });
  assert.equal(Object.keys(s.passoTrilha).length, 60, 'no máximo 60 dias em aberto');
  assert.ok(s.passoTrilha['80_1'] && !s.passoTrilha['1_1'], 'ficam os mais recentes');
});

test('servidor: dias feitos de todo idioma nunca somem, nem com 1200 dias', () => {
  const minis = [];
  for (let id = 1; id <= 300; id++) for (let d = 1; d <= 4; d++) minis.push(`${id}_${d}`);
  minis.push('fr:201_1', 'tr:301_2', 'es:901_3', 'it:1001_4', '201_1');
  const licoes = ['fr:201', 'tr:301', 'es:901', 'it:1001', 5, 'j5'];
  let s = salvar(null, { xp: 9000, completedMinis: minis, completedLessons: licoes });
  // A aba velha (sem nada) e o aparelho atrasado (com só um pedaço) salvam por cima.
  s = salvar(s, { xp: 0, completedMinis: [], completedLessons: [] });
  s = salvar(s, { xp: 50, completedMinis: ['1_1', 'it:1001_1'], completedLessons: [5] });
  assert.equal(s.completedMinis.length, minis.length + 1);
  for (const k of ['300_4', 'fr:201_1', 'tr:301_2', 'es:901_3', 'it:1001_4', '201_1', 'it:1001_1']) assert.ok(s.completedMinis.includes(k), k);
  for (const k of licoes) assert.ok(s.completedLessons.includes(k), String(k));
});

// ── Parte 2: store.js no navegador ──────────────────────────────────────────
const fonteStore = fs.readFileSync(path.join(RAIZ, 'store.js'), 'utf8');
const codigoStore = fonteStore.replace(/Store\.init\(\);\s*$/, '') + '\n;globalThis.Store = Store;';

// Uma página. `loja` é o localStorage do aparelho; `nuvem.estados[conta]` é a
// linha user_state da conta (junção de verdade); `sessao.usuario` é quem o
// cookie diz que está logado (o Auth.ready grava o cache capySession).
function abrirPagina({ loja, nuvem, sessao, agora = Date.parse('2026-12-21T15:00:00Z') }) {
  const RelogioReal = Date;
  class RelogioFake extends RelogioReal {
    constructor(...args) { if (args.length === 0) super(agora); else super(...args); }
    static now() { return agora; }
  }
  const json = (status, corpo) => Promise.resolve({ ok: status < 400, status, json: async () => corpo });
  const ctx = {
    Date: RelogioFake,
    localStorage: {
      getItem: k => (loja.has(k) ? loja.get(k) : null),
      setItem: (k, v) => loja.set(k, String(v)),
      removeItem: k => loja.delete(k),
      key: i => [...loja.keys()][i] ?? null,
      get length() { return loja.size; },
    },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { dispatchEvent() {}, addEventListener() {}, visibilityState: 'visible', readyState: 'complete', getElementById: () => null },
    Event: class { constructor(t) { this.type = t; } },
    CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    fetch: (url, opts = {}) => {
      const metodo = String(opts.method || 'GET').toUpperCase();
      const conta = sessao.usuario && sessao.usuario.id;
      if (url.startsWith('/api/db')) {
        if (!conta) return json(401, { error: 'unauthorized' });
        if (metodo === 'GET') return json(200, nuvem.estados[conta] ? JSON.parse(JSON.stringify(nuvem.estados[conta])) : null);
        const corpo = JSON.parse(opts.body);
        (nuvem.posts ||= []).push({ conta, corpo });
        nuvem.estados[conta] = corpo.reset === true ? corpo.payload : salvar(nuvem.estados[conta] || null, corpo.payload);
        return json(200, { success: true });
      }
      if (url.startsWith('/api/me')) return json(200, { plan: 'free' });
      return json(404, null);
    },
    URLSearchParams,
    setTimeout, clearTimeout,
    console,
    Number, Math, JSON, Object, Array, String, Boolean, RegExp, Set, Map, Promise, Error, isNaN,
  };
  ctx.window = ctx;
  ctx.location = { search: '', pathname: '/learn.html' };
  ctx.Auth = {
    ready: async () => {
      await new Promise(r => setTimeout(r, 5));
      if (sessao.usuario) loja.set('capySession', JSON.stringify(sessao.usuario));
      else loja.delete('capySession');
      return sessao.usuario;
    },
  };
  vm.createContext(ctx);
  new vm.Script(codigoStore, { filename: 'store.js' }).runInContext(ctx);
  ctx.Store.init();
  return ctx.Store;
}
const esperar = (ms = 40) => new Promise(r => setTimeout(r, ms));
const ANA = { id: 'acc-ana', name: 'Ana', role: 'student' };
const BIA = { id: 'acc-bia', name: 'Bia', role: 'student' };
const comConta = usuario => new Map([['capySession', JSON.stringify(usuario)], ['capyPlanSyncedAt', String(Date.parse('2026-12-21T14:59:00Z'))]]);

test('store: o passo do dia vai para a conta e o outro aparelho abre nele', async () => {
  const nuvem = { estados: {} };
  const pc = abrirPagina({ loja: comConta(ANA), nuvem, sessao: { usuario: ANA } });
  await esperar();
  assert.equal(pc.passoDaTrilha(5, 1, 'en'), 0);
  pc.guardarPassoTrilha(5, 1, 'en', 1);
  pc.guardarPassoTrilha(201, 3, 'fr', 1);
  await esperar();
  assert.equal(nuvem.estados[ANA.id].passoTrilha['5_1'].p, 1);
  assert.equal(nuvem.estados[ANA.id].passoTrilha['fr:201_3'].p, 1);

  const celular = abrirPagina({ loja: comConta(ANA), nuvem, sessao: { usuario: ANA } });
  await esperar();
  assert.equal(celular.passoDaTrilha(5, 1, 'en'), 1, 'o celular abre o dia no passo 2');
  assert.equal(celular.passoDaTrilha(201, 3, 'fr'), 1);
  assert.equal(celular.passoDaTrilha(201, 3, 'en'), 0, 'o inglês não herda o passo do francês');
  assert.equal(celular.ultimoDiaDaTrilha('fr').lessonId, 201);

  // O celular termina o dia: o passo sai da conta, e o computador, ao ler, também o tira.
  celular.completeMini(5, 1, 'en');
  await esperar();
  assert.equal(nuvem.estados[ANA.id].passoTrilha['5_1'], undefined);
  assert.equal(pc.passoDaTrilha(5, 1, 'en'), 1, 'antes de ler o servidor, o computador ainda tem o passo');
  await pc.mergeFromServer();
  assert.ok(pc.isMiniDone(5, 1, 'en'));
  assert.equal(pc.state.passoTrilha['5_1'], undefined);
  assert.equal(pc.passoDaTrilha(5, 1, 'en'), 0);
});

test('store: aparelho atrasado não volta o passo, e o mais novo dele sobe sozinho', async () => {
  const nuvem = { estados: { [ANA.id]: { xp: 10, passoTrilha: { '5_3': { p: 1, em: Date.parse('2026-12-21T14:00:00Z') } } } } };
  const loja = comConta(ANA);
  loja.set('capyYaraStateDono', ANA.id);
  loja.set('capyYaraState', JSON.stringify({ xp: 10, lastQuestDate: '2026-12-21', passoTrilha: {
    '5_3': { p: 0, em: Date.parse('2026-12-20T10:00:00Z') },     // velho
    '9_1': { p: 1, em: Date.parse('2026-12-21T14:30:00Z') },     // só aqui, e mais novo
  } }));
  const Store = abrirPagina({ loja, nuvem, sessao: { usuario: ANA } });
  await esperar();
  assert.equal(Store.passoDaTrilha(5, 3), 1);
  assert.equal(Store.passoDaTrilha(9, 1), 1);
  assert.equal(nuvem.estados[ANA.id].passoTrilha['9_1'].p, 1, 'o passo que só este aparelho tinha subiu');
  assert.equal(nuvem.estados[ANA.id].passoTrilha['5_3'].p, 1);
});

test('store: dias feitos de outro aparelho se juntam em todo idioma e nenhum some', async () => {
  const nuvem = { estados: { [ANA.id]: { completedMinis: ['1_1', 'fr:201_1', 'tr:301_2', 'es:901_1', 'it:1001_1'], completedLessons: ['tr:300'] } } };
  const loja = comConta(ANA);
  loja.set('capyYaraStateDono', ANA.id);
  loja.set('capyYaraState', JSON.stringify({ completedMinis: ['2_1', 'fr:202_4'], completedLessons: [], lastQuestDate: '2026-12-21' }));
  const Store = abrirPagina({ loja, nuvem, sessao: { usuario: ANA } });
  await esperar();
  for (const [id, d, l] of [[1, 1, 'en'], [2, 1, 'en'], [201, 1, 'fr'], [202, 4, 'fr'], [301, 2, 'tr'], [901, 1, 'es'], [1001, 1, 'it']]) {
    assert.ok(Store.isMiniDone(id, d, l), `${l}:${id}_${d}`);
  }
  assert.deepEqual([...nuvem.estados[ANA.id].completedMinis].sort(), ['1_1', '2_1', 'es:901_1', 'fr:201_1', 'fr:202_4', 'it:1001_1', 'tr:301_2']);
});

test('store: duas contas no mesmo aparelho não misturam dias nem passos', async () => {
  const nuvem = { estados: {} };
  const loja = comConta(ANA);
  const sessao = { usuario: ANA };
  let Store = abrirPagina({ loja, nuvem, sessao });
  await esperar();
  Store.completeMini(1, 1, 'en');
  Store.guardarPassoTrilha(1, 3, 'en', 1);
  await esperar();
  assert.equal(loja.get('capyYaraStateDono'), ANA.id);

  // Ana sai, Bia entra (cache novo antes da página, como depois da tela de login).
  sessao.usuario = BIA;
  loja.set('capySession', JSON.stringify(BIA));
  Store = abrirPagina({ loja, nuvem, sessao });
  await esperar();
  assert.equal(Store.isMiniDone(1, 1, 'en'), false, 'Bia não vê o dia da Ana');
  assert.equal(Store.passoDaTrilha(1, 3, 'en'), 0, 'nem o passo da Ana');
  assert.ok(!(nuvem.estados[BIA.id]?.completedMinis || []).includes('1_1'), 'nada da Ana foi postado na conta da Bia');
  Store.completeMini(2, 1, 'en');
  await esperar();

  // Ana volta: tudo dela está lá, e nada da Bia.
  sessao.usuario = ANA;
  loja.set('capySession', JSON.stringify(ANA));
  Store = abrirPagina({ loja, nuvem, sessao });
  await esperar();
  assert.ok(Store.isMiniDone(1, 1, 'en'));
  assert.equal(Store.passoDaTrilha(1, 3, 'en'), 1);
  assert.equal(Store.isMiniDone(2, 1, 'en'), false);
  assert.ok(!(nuvem.estados[ANA.id].completedMinis || []).includes('2_1'));
});

test('store: a conta verificada trocou depois do init (entrou pelo link) e o estado troca antes de postar', async () => {
  const nuvem = { estados: { [BIA.id]: { xp: 5, completedMinis: ['3_1'] } } };
  const loja = new Map([['capyYaraStateDono', ANA.id],
    ['capyYaraState', JSON.stringify({ xp: 700, completedMinis: ['1_1', '1_2'], lastQuestDate: '2026-12-21' })]]);
  // Sem cache no init (a sessão da Ana tinha caído); o cookie novo é da Bia.
  const Store = abrirPagina({ loja, nuvem, sessao: { usuario: BIA } });
  Store.addXP(8);              // salvar antes do merge não pode ir para a Bia
  await esperar(80);
  assert.equal(Store.isMiniDone(1, 1, 'en'), false);
  assert.ok(Store.isMiniDone(3, 1, 'en'));
  assert.ok(!nuvem.estados[BIA.id].completedMinis.includes('1_1'), 'os dias da Ana não foram para a Bia');
  assert.ok(nuvem.estados[BIA.id].xp < 700);
  assert.deepEqual(JSON.parse(loja.get('capyYaraState_' + ANA.id)).completedMinis, ['1_1', '1_2'], 'o estado da Ana ficou guardado com ela');
});

test('store: aparelho de antes da regra — o estado é de quem tem a cópia igual', async () => {
  const daAna = JSON.stringify({ xp: 300, completedMinis: ['1_1'], lastQuestDate: '2026-12-21' });
  const loja = comConta(BIA);
  loja.set('capyYaraState', daAna);
  loja.set('capyYaraState_' + ANA.id, daAna);
  const nuvem = { estados: {} };
  const Store = abrirPagina({ loja, nuvem, sessao: { usuario: BIA } });
  await esperar();
  assert.equal(Store.isMiniDone(1, 1, 'en'), false);
  assert.equal(loja.get('capyYaraStateDono'), BIA.id);

  // Sem cópia de ninguém (aparelho de um aluno só): continua sendo de quem entrou.
  const loja2 = comConta(ANA);
  loja2.set('capyYaraState', daAna);
  const s2 = abrirPagina({ loja: loja2, nuvem: { estados: {} }, sessao: { usuario: ANA } });
  await esperar();
  assert.ok(s2.isMiniDone(1, 1, 'en'));
});

test('store: o visitante que cria a conta leva os dias e os passos dele', async () => {
  const loja = new Map();
  const sessao = { usuario: null };
  let Store = abrirPagina({ loja, nuvem: { estados: {} }, sessao });
  await esperar();
  Store.completeMini(1, 1, 'en');
  Store.guardarPassoTrilha(1, 3, 'en', 1);
  const nuvem = { estados: { 'acc-nova': { playerName: 'Caio' } } };
  const NOVA = { id: 'acc-nova', name: 'Caio', role: 'student' };
  sessao.usuario = NOVA;
  loja.set('capySession', JSON.stringify(NOVA));
  Store = abrirPagina({ loja, nuvem, sessao });
  await esperar();
  assert.ok(Store.isMiniDone(1, 1, 'en'));
  assert.equal(Store.state.playerName, 'Caio');
  assert.ok(nuvem.estados['acc-nova'].completedMinis.includes('1_1'));
  assert.equal(nuvem.estados['acc-nova'].passoTrilha['1_3'].p, 1);
});

test('store: os passos antigos do aparelho (capyGuidedStep_…) entram na conta uma vez', async () => {
  const loja = comConta(ANA);
  loja.set('capyGuidedStep_4_en_m1', '1'); loja.set('capyGuidedVer_4_en_m1', 'v2');
  loja.set('capyGuidedStep_201_fr_m3', '1'); loja.set('capyGuidedVer_201_fr_m3', 'v2');
  loja.set('capyGuidedStep_6_en_m3', '1');                                   // sem a versão v2: não vale
  loja.set('capyGuidedStep_7_en_m1', '1'); loja.set('capyGuidedVer_7_en_m1', 'v2');
  loja.set('capyYaraState', JSON.stringify({ completedMinis: ['7_1'], lastQuestDate: '2026-12-21' }));
  const nuvem = { estados: {} };
  const Store = abrirPagina({ loja, nuvem, sessao: { usuario: ANA } });
  await esperar();
  assert.equal(Store.passoDaTrilha(4, 1, 'en'), 1);
  assert.equal(Store.passoDaTrilha(201, 3, 'fr'), 1);
  assert.equal(Store.passoDaTrilha(6, 3, 'en'), 0);
  assert.equal(Store.state.passoTrilha['7_1'], undefined, 'dia feito não vira passo');
  assert.equal(loja.get('capyPassoTrilhaMigrado'), '1');
  // Hora 0: qualquer passo que a conta já tenha vale mais que o do aparelho.
  assert.equal(Store.state.passoTrilha['4_1'].em, 0);
});

test('store: aba antiga da Ana, a Bia entra noutra aba, e nada da Ana sobe para a Bia (22/dez)', async () => {
  const loja = new Map(), nuvem = { estados: {} };
  const ana = ANA, bia = BIA;
  const sAna = { usuario: ana };
  loja.set('capySession', JSON.stringify(ana));
  const abaAna = abrirPagina({ loja, nuvem, sessao: sAna });
  await esperar();
  abaAna.addXP(500);
  abaAna.completeMini(5, 1);
  await esperar();
  // A Bia entra noutra aba do mesmo navegador: o cookie e o cache passam a ser dela.
  sAna.usuario = bia;
  loja.set('capySession', JSON.stringify(bia));
  const abaBia = abrirPagina({ loja, nuvem, sessao: sAna });
  await esperar();
  abaBia.addXP(10);
  await esperar();
  // A aba da Ana, ainda aberta, salva (e volta a ficar visível).
  abaAna.addXP(5);
  await esperar();
  await abaAna.mergeFromServer();
  await esperar();
  const naBia = nuvem.estados[BIA.id];
  assert.ok(!(naBia.completedMinis || []).includes('5_1'), 'o dia da Ana não vai para a Bia');
  assert.ok(naBia.xp < 100, 'o XP da Ana não vai para a Bia: ' + naBia.xp);
  assert.ok(nuvem.estados[ANA.id].completedMinis.includes('5_1'), 'a Ana não perde nada');
  assert.ok(nuvem.estados[ANA.id].xp >= 500);
  const aparelho = JSON.parse(loja.get('capyYaraState'));
  assert.ok(!aparelho.completedMinis.includes('5_1'), 'o estado do aparelho é o da Bia');
});
