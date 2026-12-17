// Quiz do Dia 1 da trilha (17/dez/2026): o aluno não pode precisar adivinhar.
// - As lições 1 a 5 (os primeiros dias) têm quiz revisado: uma resposta só,
//   resposta entre as opções, opções diferentes e explicação em português.
// - Pergunta da IA sem lacuna nem contexto ("What do they want?") não entra.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.join(__dirname, '..');
const licao = id => JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'lessons', id + '.json'), 'utf8'));

test('lições 1 a 5: quiz revisado com resposta única entre as opções', () => {
  for (const id of [1, 2, 3, 4, 5]) {
    const l = licao(id);
    assert.equal(l.quizRevisado, true, `lição ${id} sem quizRevisado`);
    assert.ok(l.quiz.length >= 5, `lição ${id} com menos de 5 perguntas`);
    for (const q of l.quiz) {
      assert.ok(q.opts.includes(q.a), `lição ${id}: "${q.q}" sem a resposta nas opções`);
      assert.equal(new Set(q.opts.map(o => o.toLowerCase())).size, q.opts.length, `lição ${id}: opção repetida em "${q.q}"`);
      assert.ok(/_{2,}/.test(q.q) || /["“(]/.test(q.q), `lição ${id}: "${q.q}" sem lacuna nem contexto`);
      assert.ok(q.why && q.why.length > 5, `lição ${id}: "${q.q}" sem explicação`);
    }
  }
});

test('lições 2 e 3: sem o inglês errado de antes', () => {
  const texto = [2, 3].map(id => JSON.stringify(licao(id))).join(' ');
  for (const errado of ['says the story', 'say the truth', 'get the solution']) {
    assert.ok(!texto.includes(errado), `ainda tem "${errado}"`);
  }
});

function filtroDaPagina() {
  const html = fs.readFileSync(path.join(RAIZ, 'lessons.html'), 'utf8');
  const ini = html.indexOf('function perguntaDaIAValida');
  const fim = html.indexOf('async function loadAIQuiz');
  assert.ok(ini > 0 && fim > ini, 'filtro do quiz da IA não encontrado em lessons.html');
  const ctx = {};
  vm.runInNewContext(html.slice(ini, fim) + '\nthis.f = filtrarQuizDaIA; this.v = perguntaDaIAValida;', ctx);
  return ctx;
}

test('quiz da IA: pergunta sem contexto ou com resposta fora das opções sai', () => {
  const { v, f } = filtroDaPagina();
  assert.equal(v({ q: 'What do they want?', opts: ['Water', 'Food', 'Coffee', 'Money'], a: 'Food' }), false);
  assert.equal(v({ q: 'She ___ a car. (have)', opts: ['have', 'has', 'having', 'to have'], a: 'had' }), false);
  assert.equal(v({ q: 'She ___ a car. (have)', opts: ['has', 'has', 'have', 'having'], a: 'has' }), false);
  assert.equal(v({ q: 'She ___ a car. (have)', opts: ['have', 'has', 'having', 'to have'], a: 'has' }), true);
  assert.equal(v({ q: 'Como se diz "Eu quero água"?', opts: ['I want water.', 'I wants water.', 'I has water.'], a: 'I want water.' }), true);
  const boa = { q: 'He ___ coffee. (like)', opts: ['like', 'likes', 'liking', 'to like'], a: 'likes' };
  const ruim = { q: 'What do they want?', opts: ['Water', 'Food', 'Coffee', 'Money'], a: 'Food' };
  assert.equal(f([boa, boa, boa, boa, ruim]).length, 4);
  assert.equal(f([boa, boa, boa, ruim, ruim]).length, 0, 'com menos de 4 boas fica o quiz da lição');
});

test('lessons.html: lição revisada não chama a IA e a fonte do quiz fica travada', () => {
  const html = fs.readFileSync(path.join(RAIZ, 'lessons.html'), 'utf8');
  assert.match(html, /if \(lesson && lesson\.quizRevisado\) \{ aiQuizQuestions = \[\]; return; \}/);
  assert.match(html, /function questoesDoQuiz\(\)/);
  assert.doesNotMatch(html, /capyAIQuiz_v2_/);
});
