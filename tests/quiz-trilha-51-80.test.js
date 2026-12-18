// Quiz da trilha, lições 51 a 80 (revisão de 18/dez/2026): o aluno não pode
// precisar adivinhar. Mesma régua das lições 1 a 5 (tests/quiz-trilha.test.js):
// uma resposta só, entre as opções, opções diferentes, lacuna ou contexto e
// explicação em português no campo why.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const licao = id => JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'lessons', id + '.json'), 'utf8'));

test('lições 51 a 80: quiz revisado com resposta única entre as opções', () => {
  for (let id = 51; id <= 80; id++) {
    const l = licao(id);
    assert.equal(l.quizRevisado, true, `lição ${id} sem quizRevisado`);
    assert.ok(l.quiz.length >= 5, `lição ${id} com menos de 5 perguntas`);
    for (const q of l.quiz) {
      assert.ok(q.opts.includes(q.a), `lição ${id}: "${q.q}" sem a resposta nas opções`);
      assert.equal(new Set(q.opts.map(o => o.trim().toLowerCase())).size, q.opts.length, `lição ${id}: opção repetida em "${q.q}"`);
      assert.ok(/_{2,}/.test(q.q) || /["“(]/.test(q.q), `lição ${id}: "${q.q}" sem lacuna nem contexto`);
      assert.ok(q.why && q.why.length > 5 && !/</.test(q.why), `lição ${id}: "${q.q}" sem explicação`);
    }
  }
});

test('lições 51 a 80: sem o inglês errado de antes', () => {
  const texto = Array.from({ length: 30 }, (_, i) => JSON.stringify(licao(51 + i))).join(' ');
  for (const errado of ['ever watched', 'I see your point, however', 'Comida industrializada', '"Watchlist","pt":"Lista de desejos"', 'Ceder no meio do caminho']) {
    assert.ok(!texto.includes(errado), `ainda tem "${errado}"`);
  }
});
