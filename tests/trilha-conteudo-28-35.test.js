// Conteúdo das lições 28 a 35 da trilha de inglês (auditoria de dez/2026).
//
// Por quê: a auditoria achou traduções repetidas ou iguais ao inglês no
// vocabulário (dois botões iguais no Listen, sinônimo recusado no Typing, item
// sem desafio) e frases do Build com duas ordens certas. Este teste lê os
// data/lessons/<id>.json (a fonte das lições de inglês 1–108) e trava o que dá
// para conferir sem IA. O quiz destas lições é do tests/quiz-trilha-20-50.test.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const IDS = [28, 29, 30, 31, 32, 33, 34, 35];
const ler = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lessons', id + '.json'), 'utf8'));
const palavras = s => String(s).trim().split(/\s+/).filter(Boolean).length;
const norm = s => String(s).toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();

function textos(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => textos(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => textos(x, out));
  return out;
}

for (const id of IDS) {
  test(`lição ${id}: nenhuma tradução repetida no vocabulário, nem igual ao inglês`, () => {
    const vistos = new Map();
    ler(id).vocab.forEach(v => {
      const k = norm(v.pt);
      // "Podcast = Podcast" vira item sem desafio no Listen, no Speed e no Typing.
      assert.notStrictEqual(k, norm(v.en), `${v.en} tem a tradução igual ao inglês`);
      assert.ok(!vistos.has(k), `"${v.pt}" serve para ${vistos.get(k)} e ${v.en}`);
      vistos.set(k, v.en);
    });
  });

  test(`lição ${id}: o aluno não vê "gramática" nem "grammar"`, () => {
    for (const s of textos(ler(id))) {
      assert.ok(!/gram[aá]tic|grammar/i.test(s), `texto proibido: ${s}`);
    }
  });

  test(`lição ${id}: frases do Build com 3+ palavras e do Speak com até 12`, () => {
    const l = ler(id);
    for (const s of l.sentences) {
      assert.ok(palavras(s) >= 3, `frase curta demais: ${s}`);
      assert.ok(!/(^|\s)[—–-](\s|$)/.test(s), `travessão solto vira peça no Build: ${s}`);
    }
    for (const s of l.speak) {
      assert.ok(palavras(s) >= 3, `frase curta demais: ${s}`);
      assert.ok(palavras(s) <= 12, `frase longa demais para falar: ${s}`);
    }
  });
}

test('frases do Build sem duas ordens certas que a auditoria achou', () => {
  const frases = IDS.flatMap(id => ler(id).sentences);
  for (const ruim of ["I can't dance, but I can sing.", 'She can play the guitar and swim.',
    'He has a fever and a cough.', 'We travel in July every year.']) {
    assert.ok(!frases.includes(ruim), `frase com duas ordens certas: ${ruim}`);
  }
});
