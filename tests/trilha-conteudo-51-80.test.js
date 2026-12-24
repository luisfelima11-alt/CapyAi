// Conteúdo das lições 51 a 80 da trilha de inglês (auditoria de dez/2026).
//
// O que este teste segura (o quiz fica com tests/quiz-trilha-51-80.test.js):
// - nenhuma tradução repetida no vocabulário da lição: o Listen e o Speed
//   sorteiam as opções pelo `pt`, e dois botões "De repente" marcavam errado
//   quem tocava no outro (lição 57, Suddenly × All of a sudden; 79, Pill × Tablet);
// - nenhum `pt` igual ao inglês ou com o inglês dentro: no Typing e no Scramble
//   o enunciado era a própria resposta ("Feed", "Viral", "Slide", "Dose");
// - `en` sem parêntese nem barra ("Barbecue (churrasco)", "Soccer/Football"):
//   a voz lia tudo e o Typing recusava "barbecue";
// - falsos cognatos que a lição ensinava como inglês (Agenda, Home office...);
// - Patterns por exemplos: no máximo 4 linhas, sem jargão e sem tabela de regra;
// - nada de "gramática"/"grammar" em texto que o aluno vê (regra do Luis);
// - frase do Speak com até 12 palavras e frase do Build com 3 ou mais.
//
// node --test tests/trilha-conteudo-51-80.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const IDS = Array.from({ length: 30 }, (_, i) => 51 + i);
const ler = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lessons', id + '.json'), 'utf8'));
const normal = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const palavras = s => String(s).trim().split(/\s+/).filter(Boolean);
// Com acento: "Álbum" é tradução de verdade; "Feed" = "Feed" não é.
const tokens = s => String(s).toLowerCase().split(/[^\p{L}0-9#'-]+/u).filter(Boolean);

// Só os valores: as chaves internas (`grammar`) o aluno não vê.
function textos(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => textos(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => textos(x, out));
  return out;
}

// O inglês aparece inteiro, como palavra(s), dentro do `pt`?
function ptTrazOIngles(en, pt) {
  const alvo = tokens(String(en).replace(/^to\s+/i, ''));
  const t = tokens(pt);
  if (!alvo.length) return false;
  for (let i = 0; i + alvo.length <= t.length; i++) {
    if (alvo.every((w, j) => t[i + j] === w)) return true;
  }
  return false;
}

// Nome de regra que o aluno não precisa saber para usar o padrão.
const JARGAO = /\bV3\b|partic[ií]pio|ora[cç](ão|ões)|subjuntivo|infinitivo|ger[uú]ndio|present perfect|past perfect|present simple|past simple|voz passiva|passive|conditional|condicional|superlativ|comparativ|adv[ée]rbio|adverb|substantivo|phrasal verb|relative clause|imperativ|quantifier|\bmodal|reported speech|discurso relatado/i;

for (const id of IDS) {
  test(`lição ${id}: nenhuma tradução repetida no vocabulário`, () => {
    const vistos = new Map();
    for (const v of ler(id).vocab) {
      const k = normal(v.pt);
      assert.ok(!vistos.has(k), `"${v.pt}" serve para ${vistos.get(k)} e ${v.en}`);
      vistos.set(k, v.en);
    }
  });

  test(`lição ${id}: o pt não é o próprio inglês`, () => {
    for (const v of ler(id).vocab) {
      assert.ok(!ptTrazOIngles(v.en, v.pt), `${v.en} = "${v.pt}": o enunciado já é a resposta`);
    }
  });

  test(`lição ${id}: en sem parêntese nem barra`, () => {
    for (const v of ler(id).vocab) assert.ok(!/[()\/]/.test(v.en), `en com sobra: "${v.en}"`);
  });

  test(`lição ${id}: sem "gramática"/"grammar" no texto`, () => {
    for (const s of textos(ler(id))) {
      assert.ok(!/gram[aá]tic|grammar/i.test(s), `texto proibido: "${s}"`);
    }
  });

  test(`lição ${id}: Patterns por exemplos, sem jargão nem tabela de regra`, () => {
    const g = ler(id).grammar;
    assert.ok(g.rules.length >= 3 && g.rules.length <= 4, `${g.rules.length} linhas no Patterns`);
    for (const s of textos(g)) assert.ok(!JARGAO.test(s), `jargão no Patterns: "${s}"`);
    assert.deepStrictEqual(g.table.headers, ['Exemplo', 'Em português']);
    assert.ok(g.table.rows.length >= 3, 'poucos exemplos na tabela');
    g.table.rows.forEach(r => assert.strictEqual(r.length, 2, `linha com ${r.length} colunas`));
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

test('falsos cognatos não são ensinados como inglês', () => {
  const vocab = id => Object.fromEntries(ler(id).vocab.map(v => [v.en, v.pt]));
  assert.ok(!('Agenda' in vocab(65)), '65: agenda de papel é planner em inglês');
  assert.ok('Planner' in vocab(65));
  assert.ok(!/agenda/i.test(ler(65).expressions.map(e => e.example).join(' ')), '65: exemplo com "a new agenda"');
  assert.notStrictEqual(normal(vocab(69)['Home office']), 'home office', '69: home office é o cômodo');
  assert.match(vocab(56).Argument, /discuss/i, '56: argument no dia a dia é discussão');
  assert.match(vocab(59)['To introduce'], /apresentar/i, '59: introduce é apresentar');
  assert.ok(!ler(54).expressions.some(e => e.expr === 'Saudade'), '54: saudade não é expressão em inglês');
});
