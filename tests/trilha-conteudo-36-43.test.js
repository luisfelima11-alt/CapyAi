// Trilha de inglês, lições 36 a 43 (auditoria de dez/2026): o conteúdo que o aluno vê
// no modo guiado. Cada caso aqui veio de um defeito encontrado na auditoria
// (o quiz fica com o tests/quiz-trilha-20-50.test.js):
// - duas palavras com a mesma tradução (dois botões iguais no Listen, e o Typing
//   recusando o sinônimo);
// - palavra cuja tradução é ela mesma (no Speed, a opção certa vira a própria palavra);
// - expressão que só repete uma palavra do vocabulário;
// - "gramática"/"grammar" em texto visível;
// - frase de Speak longa demais e frase curta demais para o Build.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IDS = [36, 37, 38, 39, 40, 41, 42, 43];
const LICOES = IDS.map(id => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'lessons', id + '.json'), 'utf8')));

const palavras = s => String(s).trim().split(/\s+/).filter(Boolean);
const norm = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim();

function todasAsStrings(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => todasAsStrings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => todasAsStrings(x, out));
  return out;
}

test('as 8 lições existem, em inglês, com o id certo', () => {
  assert.deepEqual(LICOES.map(l => l.id), IDS);
  for (const l of LICOES) assert.equal(l.lang, 'en');
});

test('vocabulário: nenhuma tradução repetida na mesma lição', () => {
  for (const l of LICOES) {
    const vistos = new Map();
    for (const v of l.vocab) {
      const k = norm(v.pt);
      assert.ok(!vistos.has(k), `${l.id}: "${v.pt}" serve para ${vistos.get(k)} e ${v.en}`);
      vistos.set(k, v.en);
    }
  }
});

test('vocabulário: nenhuma palavra em inglês repetida na mesma lição', () => {
  for (const l of LICOES) {
    const ens = l.vocab.map(v => norm(v.en));
    assert.equal(new Set(ens).size, ens.length, `${l.id}: palavra repetida`);
  }
});

test('vocabulário: a tradução não é a própria palavra em inglês', () => {
  for (const l of LICOES) {
    for (const v of l.vocab) assert.notEqual(norm(v.pt), norm(v.en), `${l.id}: ${v.en} = ${v.pt}`);
  }
});

test('expressões: não repetem uma palavra do vocabulário', () => {
  for (const l of LICOES) {
    const voc = new Set(l.vocab.map(v => norm(v.en)));
    for (const e of l.expressions) assert.ok(!voc.has(norm(e.expr)), `${l.id}: "${e.expr}" já está no vocabulário`);
  }
});

test('nada de "gramática" ou "grammar" em texto da lição', () => {
  const proibido = /gram[aá]tica|grammar|gramatical/i;
  for (const l of LICOES) {
    for (const s of todasAsStrings(l)) assert.ok(!proibido.test(s), `${l.id}: "${s}"`);
  }
});

test('Speak: no máximo 12 palavras por frase', () => {
  for (const l of LICOES) {
    for (const s of l.speak) assert.ok(palavras(s).length <= 12, `${l.id}: "${s}"`);
  }
});

test('Build: frases com 3 palavras ou mais e sem travessão solto', () => {
  for (const l of LICOES) {
    for (const s of [...l.sentences, ...l.speak]) {
      const p = palavras(s);
      assert.ok(p.length >= 3, `${l.id}: "${s}" curta demais`);
      assert.ok(!p.some(w => /^[—–-]+$/.test(w)), `${l.id}: "${s}" tem travessão solto`);
    }
  }
});
