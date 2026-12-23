// Quiz da trilha, lições 81 a 108 (revisão de 21/dez/2026): o aluno não pode
// precisar adivinhar. Mesma régua das lições 51 a 80 (tests/quiz-trilha-51-80.test.js):
// uma resposta só, entre as opções, opções diferentes, lacuna ou contexto e
// explicação em português no campo why. Com quizRevisado, a trilha usa este
// quiz e não pede o da IA (loadAIQuiz em lessons.html).
// Auditoria: na 85 e na 105 havia perguntas com 2 ou 3 respostas certas.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const licao = id => JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'lessons', id + '.json'), 'utf8'));
const IDS = Array.from({ length: 28 }, (_, i) => 81 + i);

test('lições 81 a 108: quiz revisado com resposta única entre as opções', () => {
  for (const id of IDS) {
    const l = licao(id);
    assert.equal(l.quizRevisado, true, `lição ${id} sem quizRevisado`);
    assert.ok(l.quiz.length >= 5, `lição ${id} com menos de 5 perguntas`);
    for (const q of l.quiz) {
      assert.equal(q.opts.length, 4, `lição ${id}: "${q.q}" sem 4 opções`);
      assert.ok(q.opts.includes(q.a), `lição ${id}: "${q.q}" sem a resposta nas opções`);
      assert.equal(new Set(q.opts.map(o => o.trim().toLowerCase())).size, q.opts.length, `lição ${id}: opção repetida em "${q.q}"`);
      assert.ok(/_{2,}/.test(q.q) || /[“(]/.test(q.q), `lição ${id}: "${q.q}" sem lacuna nem contexto`);
      assert.ok(q.why && q.why.length > 5 && !/</.test(q.why), `lição ${id}: "${q.q}" sem explicação`);
      assert.ok(!/gram[aá]tic|grammar/i.test(q.why + q.q), `lição ${id}: "gramática" no quiz`);
    }
  }
});

test('lições 81 a 108: as perguntas com mais de uma resposta certa saíram', () => {
  const perguntas = IDS.flatMap(id => licao(id).quiz.map(q => q.q));
  for (const velha of [
    'The vaccine ___ tested worldwide.',                    // 85: has been, is being e was
    'New species ___ discovered every year.',
    'This theory ___ studied closely.',
    'A cure ___ found for the disease.',
    '___, the data supports this conclusion.',              // 105: Furthermore e However
    '___, some experts disagree with the findings.',        // 105: Nevertheless, Furthermore e Therefore
    'A academic writing usually avoids using ___.',         // 101: inglês errado
    'There ___ be another Earth somewhere.',                // 89: might e must
    'That strange signal ___ be a new discovery.',          // 89: could e must
    'She ___ never had a problem like this before.',        // 91: has e had
    'They had never seen such a battle before it ___.',     // 86: frase sem sentido
  ]) assert.ok(!perguntas.includes(velha), `ainda tem "${velha}"`);
  // opções que também eram certas (ou nem eram inglês), por lição
  const SAIRAM = { 81: ['about', 'Left'], 92: ['so'], 95: ['view', 'and'], 97: ['silence'], 98: ['gonna to', 'lowkey ways'],
    99: ['was'], 103: ['This', 'There'], 104: ['will'], 106: ['said', 'opinion is'], 107: ['The video is filmed now by they.'] };
  for (const [id, opcoes] of Object.entries(SAIRAM)) {
    const todas = licao(Number(id)).quiz.flatMap(q => q.opts);
    for (const o of opcoes) assert.ok(!todas.includes(o), `lição ${id}: opção "${o}" ainda no quiz`);
  }
});
