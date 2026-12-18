// Conteúdo das lições 44 a 50 da trilha de inglês (auditoria de dez/2026).
//
// O que este teste segura:
// - quiz com 4 opções, a resposta certa nelas uma vez só e uma linha de `why`
//   (a caixa de feedback mostra o porquê quando o aluno erra);
// - nenhuma tradução repetida no vocabulário da lição: o Listen e o Speed
//   sorteiam as opções pelo `pt`, e dois botões "Erro" marcavam errado quem
//   tocava no "Erro" certo (lição 48, Mistake × Error);
// - nada de "gramática"/"grammar" em texto que o aluno vê (regra do Luis);
// - frase do Speak com até 12 palavras e frase do Build com 3 ou mais.
//
// node --test tests/trilha-conteudo-44-50.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const IDS = [44, 45, 46, 47, 48, 49, 50];
const ler = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lessons', id + '.json'), 'utf8'));
const normal = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const palavras = s => String(s).trim().split(/\s+/).filter(Boolean);

// Só os valores: as chaves internas (`grammar`) o aluno não vê.
function textos(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => textos(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => textos(x, out));
  return out;
}

for (const id of IDS) {
  test(`lição ${id}: quiz com 4 opções, uma certa e um porquê`, () => {
    const l = ler(id);
    assert.ok(Array.isArray(l.quiz) && l.quiz.length >= 5, 'quiz com 5 perguntas');
    l.quiz.forEach((q, i) => {
      assert.strictEqual(q.opts.length, 4, `quiz[${i}] tem ${q.opts.length} opções`);
      assert.strictEqual(q.opts.filter(o => o === q.a).length, 1, `quiz[${i}]: "${q.a}" tem que estar nas opções uma vez`);
      assert.strictEqual(new Set(q.opts.map(normal)).size, 4, `quiz[${i}]: opções repetidas`);
      assert.ok(typeof q.why === 'string' && q.why.trim().length >= 10, `quiz[${i}] sem why`);
    });
  });

  test(`lição ${id}: nenhuma tradução repetida no vocabulário`, () => {
    const vistos = new Map();
    for (const v of ler(id).vocab) {
      const k = normal(v.pt);
      assert.ok(!vistos.has(k), `"${v.pt}" serve para ${vistos.get(k)} e ${v.en}`);
      vistos.set(k, v.en);
    }
  });

  test(`lição ${id}: sem "gramática"/"grammar" no texto`, () => {
    for (const s of textos(ler(id))) {
      assert.ok(!/gram[aá]tic|grammar/i.test(s), `texto proibido: "${s}"`);
    }
  });

  test(`lição ${id}: Speak curto e Build com 3+ palavras`, () => {
    const l = ler(id);
    l.speak.forEach((s, i) => assert.ok(palavras(s).length <= 12, `speak[${i}] com ${palavras(s).length} palavras: "${s}"`));
    l.sentences.forEach((s, i) => {
      assert.ok(palavras(s).length >= 3, `sentences[${i}] curta demais: "${s}"`);
      assert.ok(!palavras(s).some(w => /^[—–-]$/.test(w)), `sentences[${i}] com travessão solto: "${s}"`);
    });
  });
}
