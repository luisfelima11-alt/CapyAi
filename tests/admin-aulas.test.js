// Registro de aulas particulares com catálogo isolado da Trilha Diária.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const API = ler('api/index.js');
const json = v => JSON.parse(JSON.stringify(v));

function helpers() {
  const trecho = (de, ate) => {
    const i = API.indexOf(de);
    assert.ok(i > 0, `não achei ${de}`);
    return API.slice(i, API.indexOf(ate, i) + ate.length);
  };
  const san = trecho('function sanitizeStoredJson', '\n}\n');
  const texto = trecho('const planoTexto', ';\n');
  const ini = API.indexOf('function catalogoAulasParticulares');
  const cursos = trecho('const CURSOS_DO_ADMIN', '\n];');
  const fim = API.indexOf('\n}\n', API.indexOf('function aulaPublica')) + 3;
  const ctx = { aulasContexto: () => JSON.parse(ler('api/aulas-contexto.json')) };
  vm.createContext(ctx);
  vm.runInContext(san + texto + cursos + API.slice(ini, fim) + '\n;globalThis.r = { aulaLimpa, catalogoAulasParticulares, aulaPublica };', ctx);
  return ctx.r;
}

const BOA = { aluno: 'acc_teste', data: '2026-12-16', hora: '19:30', curso: 'diplomacy_aula', cursoAula: 'diplomacy_aula_02',
  notas: { speaking: 4, listening: 3, vocabulario: 5, pronuncia: 4, estrutura: 3 }, dificuldades: 'Passado', melhorar: 'Ouvir 2x' };

test('catálogo: lista cursos reais, sem nenhuma Trilha, com aulas ordenadas e idiomas certos', () => {
  const cursos = json(helpers().catalogoAulasParticulares());
  assert.equal(cursos.length, 13);
  assert.ok(cursos.every(c => c.aulas.length && !c.id.startsWith('trilha')));
  // O curso cresce: compara com o contexto das aulas, não com um número fixo.
  const ctx = require('../api/aulas-contexto.json');
  const naDiplomacy = Object.keys(ctx).filter(k => /^diplomacy_aula_\d+$/.test(k)).length;
  assert.ok(naDiplomacy >= 3);
  assert.equal(cursos.find(c => c.id === 'diplomacy_aula').aulas.length, naDiplomacy);
  assert.equal(cursos.find(c => c.id === 'agro_aula').aulas.at(-1).id, 'agro_aula_24');
  assert.equal(cursos.find(c => c.id === 'fr_aula').aulas[0].lang, 'fr');
});

test('aulaLimpa: recebe curso e aula correspondente; não confia em título ou idioma do cliente', () => {
  const { aulaLimpa } = helpers();
  const a = json(aulaLimpa({ ...BOA, licao: 99, lang: 'fr', titulo: 'inválido' }));
  assert.equal(a.aluno, BOA.aluno);
  assert.equal(a.licao, 2);
  assert.equal(a.lang, 'en');
  assert.equal(a.curso, BOA.curso);
  assert.equal(a.cursoAula, BOA.cursoAula);
  assert.match(a.titulo, /Meeting/i);
  assert.equal(a.hora, '19:30');
  assert.deepEqual(a.notas, BOA.notas);
  const erro = mud => aulaLimpa({ ...BOA, ...mud }).erro;
  assert.equal(erro({ aluno: '../x' }), 'aluno_invalido');
  assert.equal(erro({ data: '2026-02-30' }), 'data_invalida');
  assert.equal(erro({ hora: '25:00' }), 'hora_invalida');
  assert.equal(erro({ cursoAula: 'agro_aula_02' }), 'aula_curso_invalida');
  assert.equal(erro({ cursoAula: 'diplomacy_aula_99' }), 'aula_curso_invalida');
  assert.equal(erro({ curso: 'trilha_en', cursoAula: 'trilha_2' }), 'aula_curso_invalida');
  assert.equal(erro({ curso: undefined, manterReferencia: true }), 'aula_curso_invalida');
  assert.equal(erro({ notas: { speaking: 6 } }), 'nota_invalida');
  assert.deepEqual(json(aulaLimpa({ ...BOA, notas: { speaking: 0, inventada: 5 } })).notas, {});
});

test('histórico antigo pode ser corrigido sem inventar um curso nem reescrever a referência', () => {
  const { aulaLimpa, aulaPublica } = helpers();
  const anterior = { id: 'old', licao_lang: 'fr', licao_id: 203, licao_titulo: 'Le pain' };
  const a = json(aulaLimpa({ ...BOA, manterReferencia: true }, anterior));
  assert.equal(a.licao, 203);
  assert.equal(a.lang, 'fr');
  assert.equal(a.titulo, 'Le pain');
  assert.equal(aulaPublica(anterior).curso, null);
  assert.equal(aulaPublica({ ...anterior, curso_id: 'fr_aula', curso_aula_id: 'fr_aula_02' }).cursoNome, 'Français');
});

test('rotas do admin: mantém CSRF e autenticação e não grava progresso da Trilha', () => {
  const i = API.indexOf("url === '/api/admin/aulas' || url === '/api/admin/aulas/editar'");
  assert.ok(i > 0);
  const rota = API.slice(i, API.indexOf('\n    }\n', i));
  assert.ok(rota.indexOf('assertCsrf(req)') > 0 && rota.indexOf('assertCsrf(req)') < rota.indexOf('isAdminReq'));
  assert.match(rota, /PLANO_UUID\.test\(id\)/);
  assert.match(rota, /aulaLimpa\(body, anterior\)/);
  assert.match(rota, /curso_aula_id: a.cursoAula/);
  assert.doesNotMatch(rota, /user_state|completedLessons|completedMinis|marcarLicaoFeita/);
  for (const endpoint of ['/api/admin/aulas', '/api/admin/aulas/catalogo']) {
    const g = API.indexOf(`req.method === 'GET' && url === '${endpoint}'`);
    assert.ok(g > 0);
    assert.match(API.slice(g, g + 300), /isAdminReq\(req, res\)/);
  }
});

test('rota do aluno: só as aulas dele', () => {
  const i = API.indexOf("req.method === 'GET' && url === '/api/aulas'");
  assert.ok(i > 0);
  const rota = API.slice(i, API.indexOf('\n    }\n', i));
  assert.match(rota, /requireAppUser\(req, res\)/);
  assert.match(rota, /aluno_id=eq\.\$\{encodeURIComponent\(identity\.appUserId\)\}/);
  assert.match(rota, /map\(aulaPublica\)/);
});

test('migração das aulas: RLS ligada e nada liberado para anon ou authenticated', () => {
  const sql = ler('supabase/migrations/202612070001_aulas_ao_vivo.sql');
  assert.match(sql, /create table if not exists public\.aulas_ao_vivo/);
  assert.match(sql, /aluno_id\s+text not null references public\.accounts\(id\) on delete cascade/);
  assert.match(sql, /alter table public\.aulas_ao_vivo enable row level security/);
  assert.match(sql, /revoke all on public\.aulas_ao_vivo from anon, authenticated/);
  const nova = ler('supabase/migrations/202612160001_aula_particular_curso.sql');
  assert.match(nova, /curso_id is null and curso_aula_id is null/);
  assert.doesNotMatch(sql + nova, /create policy|grant (select|insert|update|delete)/i);
});

test('telas: admin-aulas carregado antes do admin-v2, sem innerHTML e sem "gramática"', () => {
  const html = ler('admin.html');
  const aulas = html.indexOf('<script src="assets/js/pages/admin-aulas.js');
  assert.ok(aulas > 0 && aulas < html.indexOf('<script src="assets/js/pages/admin-v2.js'));
  assert.ok(html.includes('data-secao="aulas"'));
  assert.ok(html.includes('href="#aulas" data-nav="aulas"'));
  const nav = html.slice(html.indexOf('<nav class="nav"'));
  assert.equal((nav.match(/data-nav=/g) || []).length, 5, 'a barra de baixo continua com 5 itens');
  const js = ler('assets/js/pages/admin-aulas.js');
  const contaToda = ler('assets/js/pages/account-1.js');
  // Na conta, só o bloco novo (o resto do arquivo é mais antigo que esta regra).
  const conta = contaToda.slice(contaToda.indexOf('// ── Minhas aulas com o professor'), contaToda.indexOf('(function carregarLembrancas'));
  assert.ok(conta.length > 500, 'bloco das aulas na conta');
  for (const [nome, src] of [['admin-aulas', js], ['account-1 (aulas)', conta]]) {
    assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|\beval\s*\(|new Function/, nome);
    assert.doesNotMatch(src, /gram[aá]tica|grammar/i, nome + ': sem "gramática" (regra do site)');
  }
  assert.match(js, /\['estrutura', 'Estrutura das frases'\]/);
  assert.match(conta, /fetch\('\/api\/aulas'/);
  // O módulo registra a tela e o admin-v2 usa o botão e o cartão na ficha.
  const ctx = { window: {}, document: { getElementById: () => null } };
  vm.createContext(ctx);
  vm.runInContext(js, ctx);
  const nada = () => {};
  const m = ctx.window.CapyAdminAulas({ el: nada, icone: nada, api: nada, postar: nada, toast: nada, montar: nada, carregando: nada, mostrarErro: nada,
    aindaEm: () => false, carregar: nada, esquecer: nada, hojeISO: () => '2026-12-06', dataCurta: String, primeiroNome: String });
  assert.deepEqual(Object.keys(m.telas), ['aulas']);
  assert.equal(typeof m.painelLancar, 'function');
  assert.equal(typeof m.cartaoAulas, 'function');
  const v2 = ler('assets/js/pages/admin-v2.js');
  assert.match(v2, /window\.CapyAdminAulas\(/);
  assert.match(v2, /AULAS\.painelLancar\(a,/);
  assert.match(v2, /AULAS\.cartaoAulas\(a\)/);
});
