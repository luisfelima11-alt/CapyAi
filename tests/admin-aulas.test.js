// Aulas ao vivo (07/dez/2026): o professor lança a aula no admin, a lição fica
// feita no progresso do aluno e o aluno vê a avaliação na conta.
// Cobre a limpeza do que chega (aulaLimpa), as chaves de "lição feita" (iguais às
// do store.js), as rotas (admin + CSRF, aluno só vê as dele), a migração (RLS,
// nada para anon/authenticated) e as telas (sem innerHTML, sem "gramática").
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
  const ini = API.indexOf('const AULA_LANGS');
  const fim = API.indexOf('\n}\n', API.indexOf('function aulaPublica')) + 3;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(san + texto + API.slice(ini, fim) + '\n;globalThis.r = { aulaLimpa, chavesDaLicao, somarLicaoFeita, somarAulaDeCurso, cursosDeAula, aulaPublica };', ctx);
  return ctx.r;
}

const BOA = { aluno: 'acc_jadson-1', data: '2026-12-06', hora: '19:30', lang: 'en', licao: 20, titulo: 'MOST — Quantifier & Reference',
  notas: { speaking: 4, listening: 3, vocabulario: 5, pronuncia: 4, estrutura: 3 }, dificuldades: 'Travou no much/many', melhorar: 'Ouvir o áudio 2x' };

test('aulaLimpa: aceita a aula certa e recusa o que não presta', () => {
  const { aulaLimpa } = helpers();
  const a = json(aulaLimpa(BOA));
  assert.equal(a.aluno, 'acc_jadson-1');
  assert.equal(a.licao, 20);
  assert.equal(a.lang, 'en');
  assert.equal(a.hora, '19:30');
  assert.deepEqual(a.notas, BOA.notas);
  assert.equal(json(aulaLimpa({ ...BOA, lang: undefined })).lang, 'en', 'sem idioma = inglês');
  const erro = mud => json(aulaLimpa({ ...BOA, ...mud })).erro;
  assert.equal(erro({ aluno: '../x' }), 'aluno_invalido');
  assert.equal(erro({ data: '2026-02-30' }), 'data_invalida');
  assert.equal(erro({ data: 'amanhã' }), 'data_invalida');
  assert.equal(erro({ hora: '25:00' }), 'hora_invalida');
  assert.equal(erro({ lang: 'de' }), 'idioma_invalido');
  assert.equal(erro({ licao: 0 }), 'licao_invalida');
  assert.equal(erro({ licao: '20abc' }), 'licao_invalida');
  assert.equal(erro({ notas: { speaking: 6 } }), 'nota_invalida');
  assert.equal(erro({ notas: { speaking: 2.5 } }), 'nota_invalida');
  const sem = json(aulaLimpa({ ...BOA, notas: { speaking: 0, inventada: 5 } }));
  assert.deepEqual(sem.notas, {}, 'nota 0 tira a nota; chave fora da lista é ignorada');
  const longa = json(aulaLimpa({ ...BOA, dificuldades: '<b>x</b>' + 'a'.repeat(5000) }));
  assert.ok(longa.dificuldades.length <= 1000);
  assert.ok(!/[<>]/.test(longa.dificuldades), 'sem tags');
});

test('lição feita: as mesmas chaves do store.js, sem repetir e sem tirar nada', () => {
  const { chavesDaLicao, somarLicaoFeita } = helpers();
  assert.deepEqual(json(chavesDaLicao('en', 20)), { licoes: [20, 'j20'], minis: ['20_1', '20_2', '20_3', '20_4'] });
  assert.deepEqual(json(chavesDaLicao('fr', 203)), { licoes: ['fr:203'], minis: ['fr:203_1', 'fr:203_2', 'fr:203_3', 'fr:203_4'] });
  const antes = { xp: 900, completedLessons: [19, 'j19'], completedMinis: ['20_1'], badges: ['b'] };
  const depois = json(somarLicaoFeita(antes, 'en', 20));
  assert.deepEqual(depois.completedLessons, [19, 'j19', 20, 'j20']);
  assert.deepEqual(depois.completedMinis, ['20_1', '20_2', '20_3', '20_4']);
  assert.equal(depois.xp, 900);
  assert.deepEqual(depois.badges, ['b']);
  assert.deepEqual(json(somarLicaoFeita(depois, 'en', 20)), depois, 'lançar de novo não duplica');
  assert.deepEqual(json(somarLicaoFeita(null, 'tr', 301)).completedLessons, ['tr:301'], 'aluno sem progresso ainda');
  // As chaves batem com o Store do aparelho.
  const store = ler('store.js');
  assert.match(store, /return language === 'en' \? lessonId : `\$\{language\}:\$\{lessonId\}`;/);
  assert.match(store, /return language === 'en' \? `\$\{lessonId\}_\$\{miniNum\}` : `\$\{language\}:\$\{lessonId\}_\$\{miniNum\}`;/);
  assert.match(store, /if \(language === 'en'\) this\.completeLesson\('j' \+ lessonId\);/);
});

const CATALOGO = require('../api/aulas-contexto.json');

test('a lista de lançar é a dos cursos, com o número que o aluno vê, e nunca a trilha de inglês', () => {
  const cursos = json(helpers().cursosDeAula(CATALOGO));
  assert.deepEqual(cursos.map(c => c.id), ['starter', 'intermediate', 'advanced', 'business', 'diplomacy', 'interview', 'travel', 'holidays', 'gpstronic', 'agro', 'med', 'fr', 'tr', 'es', 'it']);
  for (const c of cursos) assert.deepEqual(c.aulas.map(a => a.n), c.aulas.map((_, i) => i + 1), `${c.id}: 1, 2, 3… sem buraco`);
  const ids = cursos.flatMap(c => c.aulas.map(a => a.id));
  assert.ok(!ids.some(i => /^trilha_/.test(i) && CATALOGO[i].familia !== 'trilha_tr'), 'nada da Trilha Diária');
  // Toda página de aula de curso está na lista.
  const paginas = fs.readdirSync(ROOT).filter(f => /^(?:[a-z]+_)?aula_\d+\.html$/.test(f)).map(f => f.replace('.html', ''));
  assert.deepEqual(paginas.filter(p => !ids.includes(p)), []);
  // O número do Starter é o do classes.html (a 33 é o arquivo aula_43).
  const hub = ler('classes.html');
  for (const a of cursos[0].aulas) assert.match(hub, new RegExp(`\\{n:${a.n},[^\\n]*href:'${a.id}\\.html'`), a.id);
});

test('aula de curso: número, idioma e título saem do catálogo, e a volta traz o nome do curso', () => {
  const { aulaLimpa, aulaPublica } = helpers();
  const a = json(aulaLimpa({ ...BOA, aula: 'agro_aula_12', licao: 999, lang: 'tr', titulo: 'inventado' }, CATALOGO));
  assert.deepEqual([a.aula, a.licao, a.lang, a.titulo], ['agro_aula_12', 12, 'en', CATALOGO.agro_aula_12.titulo]);
  assert.equal(json(aulaLimpa({ ...BOA, aula: 'aula_43' }, CATALOGO)).licao, 33);
  for (const aula of ['agro_aula_99', 'trilha_20', '../x', '__proto__']) assert.equal(json(aulaLimpa({ ...BOA, aula }, CATALOGO)).erro, 'licao_invalida', aula);
  const linha = { id: '1', data: '2026-12-27', hora: '19:00:00', licao_lang: 'en', licao_id: 12, licao_titulo: 'X', notas: { speaking: 5, aula: 'agro_aula_12' } };
  const p = json(aulaPublica(linha));
  assert.deepEqual([p.curso, p.cursoNome, p.aula, p.licao], ['agro', 'Agro English', 'agro_aula_12', 12]);
  assert.deepEqual(p.notas, { speaking: 5 }, 'o id da aula não vira nota');
  assert.equal(json(aulaPublica({ ...linha, notas: { aula: 'aula_43' } })).curso, 'starter');
  assert.equal(json(aulaPublica({ ...linha, notas: { aula: 'trilha_301' } })).curso, 'tr');
  const velha = json(aulaPublica({ ...linha, notas: { speaking: 4 } }));
  assert.deepEqual([velha.curso, velha.cursoNome], ['', 'Trilha'], 'aula lançada antes continua como lição da trilha');
});

test('aula de curso feita: as mesmas chaves do store.js, sem repetir e sem tirar nada', () => {
  const { somarAulaDeCurso, cursosDeAula } = helpers();
  const antes = { xp: 9, cursosConcluidos: ['agro:11'], completedLessons: [20, 'j20'] };
  const d = json(somarAulaDeCurso(antes, 'agro_aula_12'));
  assert.deepEqual(d, { xp: 9, cursosConcluidos: ['agro:11', 'agro:12'], completedLessons: [20, 'j20'] });
  assert.deepEqual(json(somarAulaDeCurso(d, 'agro_aula_12')), d);
  assert.deepEqual(json(somarAulaDeCurso(null, 'aula_43')).cursosConcluidos, ['starter:43']);
  assert.deepEqual(json(somarAulaDeCurso(null, 'es_aula_03')).completedLessons, ['es_aula_03']);
  assert.deepEqual(json(somarAulaDeCurso(null, 'trilha_301')).completedLessons, ['tr:301']);
  // Todo curso cai numa lista que o Store lê.
  const conhecidos = /var CAPY_CURSOS = [^{]*\{([\s\S]*?)\};/.exec(ler('store.js'))[1];
  for (const c of json(cursosDeAula(CATALOGO))) {
    const chaves = json(somarAulaDeCurso(null, c.aulas[0].id)).cursosConcluidos;
    if (chaves) assert.match(conhecidos, new RegExp(`\\b${chaves[0].split(':')[0]}: 'capy`), c.id);
    else assert.ok(['es', 'it', 'tr'].includes(c.id), c.id);
  }
});

test('rotas do admin: CSRF antes do isAdminReq; lançar marca a lição; apagar fica registrado', () => {
  const i = API.indexOf("url === '/api/admin/aulas' || url === '/api/admin/aulas/editar'");
  assert.ok(i > 0);
  const rota = API.slice(i, API.indexOf('\n    }\n', i));
  assert.ok(rota.indexOf('assertCsrf(req)') > 0 && rota.indexOf('assertCsrf(req)') < rota.indexOf('isAdminReq'), 'CSRF antes de tudo');
  assert.match(rota, /aulaLimpa\(body, body\.aula \? aulasContexto\(\) : null\)/);
  assert.match(rota, /PLANO_UUID\.test\(id\)/, 'id validado antes de ir para a URL do banco');
  assert.match(rota, /marcarLicaoFeita\(a\.aluno, d => \(a\.aula \? somarAulaDeCurso\(d, a\.aula\)/);
  assert.match(rota, /avisos\.push\('progresso'\)/);
  assert.match(rota, /writeSecurityAudit\(req, 'admin\.aula\.apagar'/);
  const g = API.indexOf("req.method === 'GET' && url === '/api/admin/aulas'");
  assert.match(API.slice(g, g + 300), /isAdminReq\(req, res\)/);
  // A marcação compara o updated_at: não passa por cima de um save do aluno.
  const m = API.slice(API.indexOf('async function marcarLicaoFeita'), API.indexOf('\n}\n', API.indexOf('async function marcarLicaoFeita')));
  assert.match(m, /updated_at=\$\{velha\.updated_at \? 'eq\.'/);
  assert.match(m, /const data = somar\(velha/);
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
  assert.doesNotMatch(sql, /create policy|grant (select|insert|update|delete)/i);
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
