// Calendário das aulas particulares (24/dez/2026): a conta do mês, as rotas do
// admin e o que o aluno recebe (nunca o plano nem o valor).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Security = require('../api/security.js');

const API = fs.readFileSync(path.join(__dirname, '../api/index.js'), 'utf8').replace(/\r\n/g, '\n');
const recorte = (de, ate) => {
  const i = API.indexOf(de), j = API.indexOf(ate, i);
  assert.ok(i > 0 && j > i, `não achei ${de}`);
  return API.slice(i, j + ate.length);
};
const REGRAS = recorte('const CAL_MES = ', '// ── fim do calendário das particulares');
const json = v => JSON.parse(JSON.stringify(v));
const HOJE = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const MES = HOJE.slice(0, 7);

const puro = vm.createContext({});
vm.runInContext(REGRAS + '\n;globalThis.r = { contarMes, totalDoMes, comTotalNovo, totalPadrao, resumoDoAno, pagosLimpos };', puro);
const { contarMes, totalDoMes, comTotalNovo, totalPadrao, resumoDoAno, pagosLimpos } = puro.r;

test('a conta: aula dada e falta usam uma aula; o dia lançado manda na marca', () => {
  const c = json(contarMes({ mes: '2026-12', total: 8,
    marcas: { '2026-12-01': 'dada', '2026-12-03': 'falta', '2026-12-08': 'falta', '2026-11-30': 'dada', '2026-12-09': 'xx' },
    aulas: [{ data: '2026-12-01' }, { data: '2026-12-08' }, { data: '2026-12-10' }, { data: '2026-12-10' }, { data: '2027-01-02' }] }));
  assert.equal(c.dadas, 4, 'dia 1 (marcado e lançado) conta uma vez; dia 10 teve duas aulas');
  assert.equal(c.faltas, 1, 'dia 8 tem aula lançada: não é falta');
  assert.equal(c.faltam, 3);
  assert.equal(c.extras, 0);
  assert.deepEqual(Object.keys(c.dias).sort(), ['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-10']);
  const cheio = json(contarMes({ mes: '2026-12', total: 1, marcas: { '2026-12-01': 'dada', '2026-12-02': 'dada' }, aulas: [] }));
  assert.deepEqual([cheio.faltam, cheio.extras], [0, 1]);
});

test('o total: vem do plano até o professor escolher, e mudar não mexe nos meses de antes', () => {
  assert.equal(totalPadrao('Individual 2x por semana'), 8);
  assert.equal(totalPadrao('5x por semana'), 20);
  assert.equal(totalPadrao(''), 8);
  let p = { plano: '2x por semana' };
  p = json(comTotalNovo(p, 20, '2027-01'));
  assert.equal(totalDoMes(p, '2026-12'), 8);
  assert.equal(totalDoMes(p, '2027-01'), 20);
  assert.equal(totalDoMes(p, '2027-06'), 20);
  p = json(comTotalNovo(p, 12, '2027-03'));
  assert.deepEqual(['2026-12', '2027-02', '2027-03'].map(m => totalDoMes(p, m)), [8, 20, 12]);
});

// O handler das rotas com um banco de mentira que guarda de verdade.
function montar({ admin = true, particulares, linhas = {}, aulas = [], foraDoAr = false } = {}) {
  const banco = { particulares: particulares || { ana: { plano: '2x por semana', valor: 440 }, bia: { plano: '' } }, linhas };
  const ctx = vm.createContext({
    console, JSON, String, Array, Number, Boolean, Object, Promise, Date, URL, Math, Map,
    HttpError: Security.HttpError, assertCsrf: Security.assertCsrf, AULA_ALUNO: /^[A-Za-z0-9_-]{1,80}$/,
    isAdminReq: async () => admin,
    lerParticulares: async () => json(banco.particulares),
    gravarParticulares: async m => { banco.particulares = json(m); },
    requireAppUser: async () => ({ appUserId: 'ana' }),
    aulaPublica: a => a,
    sb: async (caminho, opts = {}) => {
      if (opts.method === 'POST') { const l = JSON.parse(opts.body); banco.linhas[l.user_id] = l.data; return null; }
      if (foraDoAr) return null;
      if (caminho.includes('user_id=like.__calendario_*')) return Object.keys(banco.linhas).filter(k => k.startsWith('__calendario_')).map(k => ({ user_id: k, data: banco.linhas[k] }));
      if (caminho.startsWith('/aulas_ao_vivo?data=gte')) return caminho.endsWith('offset=0') ? aulas : [];
      const quem = (/(?:user_id|aluno_id|id)=(?:in\.\(([^)]*)\)|eq\.([^&]*))/.exec(caminho) || []).slice(1).find(Boolean).split(',');
      if (caminho.startsWith('/accounts')) return quem.map(id => ({ id, name: id.toUpperCase() }));
      if (caminho.startsWith('/aulas_ao_vivo')) return aulas.filter(a => quem.includes(a.aluno_id));
      return quem.filter(id => banco.linhas[id]).map(id => ({ user_id: id, data: banco.linhas[id] }));
    },
  });
  vm.runInContext(REGRAS + '\nasync function rodar(req, res, url, readBody) {\n'
    + recorte("    if (req.method === 'GET' && url === '/api/admin/calendario')", "    // GET /api/admin/live").replace(/\/\/ GET \/api\/admin\/live$/, '')
    + recorte("    if (req.method === 'GET' && url === '/api/aulas') {", '\n    }\n') + '\n}', ctx);
  const pedir = async (method, caminho, body, comCsrf = true) => {
    const req = { method, url: caminho, headers: { origin: 'https://www.capyenglish.com.br', ...(comCsrf ? { cookie: `${Security.COOKIE_NAMES.csrf}=x1`, 'x-csrf-token': 'x1' } : {}) } };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(b) { this.body = json(b); return this; } };
    await ctx.rodar(req, res, caminho.split('?')[0], async () => body);
    return res;
  };
  return { pedir, banco };
}

test('rotas: só admin e com CSRF; aluno fora da lista, dia futuro e marca inventada não entram', async () => {
  const fora = montar({ admin: false });
  assert.equal((await fora.pedir('GET', '/api/admin/calendario')).statusCode, 401);
  assert.equal((await fora.pedir('POST', '/api/admin/calendario', { aluno: 'ana', dia: HOJE, marca: 'dada' })).statusCode, 401);
  const { pedir, banco } = montar();
  await assert.rejects(pedir('POST', '/api/admin/calendario', { aluno: 'ana', dia: HOJE, marca: 'dada' }, false), e => e.status === 403);
  const erro = async (corpo, rota = '/api/admin/calendario') => (await pedir('POST', rota, corpo)).body.error;
  assert.equal(await erro({ aluno: 'carla', dia: HOJE, marca: 'dada' }), 'nao_particular');
  assert.equal(await erro({ aluno: 'a,b)', dia: HOJE, marca: 'dada' }), 'aluno_invalido');
  assert.equal(await erro({ aluno: 'ana', dia: '2099-01-01', marca: 'dada' }), 'dia_futuro');
  assert.equal(await erro({ aluno: 'ana', dia: '2026-02-30', marca: 'dada' }), 'data_invalida');
  assert.equal(await erro({ aluno: 'ana', dia: HOJE, marca: 'paga' }), 'marca_invalida');
  assert.equal(await erro({ aluno: 'ana', total: 0 }, '/api/admin/calendario/total'), 'total_invalido');
  assert.equal(await erro({ aluno: 'ana', total: 8, mes: '2026-13' }, '/api/admin/calendario/total'), 'mes_invalido');
  assert.equal((await pedir('GET', '/api/admin/calendario?mes=abc')).statusCode, 400);
  assert.deepEqual(banco.linhas, {}, 'nada gravado');
});

test('marcar, virar falta, limpar e mudar o total; o resumo traz todos', async () => {
  const { pedir, banco } = montar({ aulas: [{ aluno_id: 'bia', data: `${MES}-01` }] });
  let r = await pedir('POST', '/api/admin/calendario', { aluno: 'ana', dia: HOJE, marca: 'dada' });
  assert.deepEqual([r.body.calendario.dadas, r.body.calendario.faltam], [1, 7]);
  r = await pedir('POST', '/api/admin/calendario', { aluno: 'ana', dia: HOJE, marca: 'falta' });
  assert.deepEqual([r.body.calendario.dadas, r.body.calendario.faltas, r.body.calendario.faltam], [0, 1, 7]);
  r = await pedir('POST', '/api/admin/calendario/total', { aluno: 'ana', total: 20 });
  assert.deepEqual([r.body.calendario.total, r.body.calendario.faltam], [20, 19]);
  assert.equal(banco.particulares.ana.valor, 440, 'o resto do cadastro não muda');
  assert.ok(banco.particulares.bia, 'os outros particulares continuam');
  r = await pedir('GET', '/api/admin/calendario');
  assert.deepEqual(r.body.alunos.map(a => [a.id, a.faltam]), [['ana', 19], ['bia', 7]]);
  r = await pedir('POST', '/api/admin/calendario', { aluno: 'ana', dia: HOJE, marca: null });
  assert.equal(r.body.calendario.faltam, 20);
});

test('o ano: aulas dadas e reais recebidos por mês, sem contar duas vezes', () => {
  const pagos = pagosLimpos({ '2026-11': { ana: { valor: 440, nome: 'Ana' }, bia: { valor: 0 } }, '2026-12': { ana: { valor: 440 }, bia: { valor: 550.5 } }, lixo: { ana: { valor: 9 } } });
  const r = json(resumoDoAno({ ano: '2026', pagos, marcas: { ana: { '2026-11-03': 'dada', '2026-11-05': 'falta', '2026-12-01': 'dada' }, bia: {} },
    aulas: [{ aluno_id: 'ana', data: '2026-12-01' }, { aluno_id: 'bia', data: '2026-12-02' }, { aluno_id: 'de-fora', data: '2026-12-02' }] }));
  assert.equal(r.meses.length, 12);
  assert.deepEqual(r.meses[10], { mes: '2026-11', dadas: 1, faltas: 1, recebido: 440 });
  assert.deepEqual(r.meses[11], { mes: '2026-12', dadas: 2, faltas: 0, recebido: 990.5 });
  assert.deepEqual([r.dadas, r.recebido], [3, 1430.5]);
});

test('pago: guarda o valor do mês, some do "a receber" e fica quando a mensalidade muda ou o aluno sai', async () => {
  const { pedir, banco } = montar({ particulares: { ana: { valor: 440, diaPagamento: 5 }, bia: { valor: null }, caio: { valor: 300, desde: '2099-01-01' } } });
  let r = await pedir('GET', `/api/admin/calendario?mes=${MES}`);
  assert.deepEqual([r.body.recebido, r.body.aReceber], [0, 440], 'quem ainda não era particular não está em aberto');
  assert.equal((await pedir('POST', '/api/admin/particulares/pago', { aluno: 'ana', mes: MES })).body.pago, 440);
  assert.equal((await pedir('POST', '/api/admin/particulares/pago', { aluno: 'bia', mes: MES })).body.error, 'sem_valor');
  assert.equal((await pedir('POST', '/api/admin/particulares/pago', { aluno: 'x', mes: MES })).body.error, 'nao_particular');
  assert.equal((await pedir('POST', '/api/admin/particulares/pago', { aluno: 'ana', mes: '2026-1' })).body.error, 'mes_invalido');
  await assert.rejects(pedir('POST', '/api/admin/particulares/pago', { aluno: 'ana', mes: MES }, false), e => e.status === 403);
  banco.particulares.ana.valor = 1100;
  r = await pedir('GET', `/api/admin/calendario?mes=${MES}`);
  assert.deepEqual([r.body.recebido, r.body.aReceber, r.body.alunos[0].pago], [440, 0, 440]);
  delete banco.particulares.ana;
  r = await pedir('GET', `/api/admin/calendario?mes=${MES}`);
  assert.deepEqual(r.body.outros, [{ nome: 'ANA', pago: 440 }]);
  r = await pedir('GET', '/api/admin/particulares/ano');
  assert.equal(r.body.recebido, 440);
  await pedir('POST', '/api/admin/particulares/pago', { aluno: 'ana', mes: MES, pago: false });
  assert.equal((await pedir('GET', '/api/admin/particulares/ano')).body.recebido, 0);
  const fora = montar({ admin: false });
  assert.equal((await fora.pedir('GET', '/api/admin/particulares/ano')).statusCode, 401);
  assert.equal((await fora.pedir('POST', '/api/admin/particulares/pago', { aluno: 'ana', mes: MES })).statusCode, 401);
});

test('o aluno particular recebe o calendário dele, sem plano nem valor; os outros, null', async () => {
  const r = await montar({ linhas: { __calendario_ana: { dias: { [`${MES}-01`]: 'dada' } } } }).pedir('GET', '/api/aulas');
  assert.equal(r.body.calendario.dadas, 1);
  assert.doesNotMatch(JSON.stringify(r.body), /440|valor|plano|BIA|bia/);
  const semMarca = await montar().pedir('GET', '/api/aulas');
  assert.equal(semMarca.body.calendario, null, 'só aparece depois da primeira aula marcada');
  const outro = await montar({ particulares: { bia: {} } }).pedir('GET', '/api/aulas');
  assert.equal(outro.body.calendario, null);
});

test('com o banco fora do ar nada é regravado (a lista de particulares não some)', async () => {
  const { pedir, banco } = montar({ foraDoAr: true });
  assert.equal((await pedir('POST', '/api/admin/calendario', { aluno: 'ana', dia: HOJE, marca: 'dada' })).statusCode, 503);
  assert.deepEqual(banco.linhas, {});
  await assert.rejects(pedir('POST', '/api/admin/particulares/pago', { aluno: 'ana', mes: MES }), e => e.status === 503);
  assert.deepEqual(banco.linhas, {}, 'os pagamentos guardados não são trocados por uma lista vazia');
  const ler = recorte('    async function lerParticulares(', '\n    }\n');
  const ctx = vm.createContext({ Object, HttpError: Security.HttpError, PARTICULARES_LINHA: 'x', particularLimpo: v => v, sb: async () => null });
  vm.runInContext(ler, ctx);
  await assert.rejects(ctx.lerParticulares({ paraGravar: true }), e => e.status === 503);
  assert.deepEqual(json(await ctx.lerParticulares()), {});
  assert.match(API, /const alunos = await lerParticulares\(\{ paraGravar: true \}\);\n        if \(body\.ativo === false\)/);
});
