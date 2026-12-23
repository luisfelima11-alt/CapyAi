// Conteúdo das lições 81 a 108 da trilha de inglês (auditoria de 21/dez/2026).
//
// O que este teste segura (o quiz fica com tests/quiz-trilha-81-108.test.js):
// - tradução única no vocabulário e nunca igual ao inglês nem contendo a
//   resposta: o Listen e o Speed sorteiam as opções pelo `pt`, e o Typing
//   PT → EN mostra o `pt` como enunciado (84, 94 e 95 tinham dois botões iguais);
// - nada de "gramática"/"grammar" em texto que o aluno vê (a 100 tinha
//   "Grammar = Gramática" no vocabulário);
// - Speak com frases para dizer, de até 12 palavras (a 107 e a 108 mandavam
//   ler instruções em voz alta);
// - Build com 3+ palavras, sem travessão solto e sem as frases que se montavam
//   em duas ordens certas;
// - aspas curvas: uma aspa reta dentro do texto quebrava o onclick do Speed
//   (lição 96, "Piada de "toc-toc"": nenhum botão respondia).
//
// node --test tests/trilha-conteudo-81-108.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const IDS = Array.from({ length: 28 }, (_, i) => 81 + i);
const ler = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lessons', id + '.json'), 'utf8'));
const normal = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const palavras = s => String(s).trim().split(/\s+/).filter(Boolean);
const INSTRUCAO = /^(describe|explain|talk|interview|retell|create|give|share|imagine|discuss|compare|write|tell me)\b/i;

// Só os valores: as chaves internas (`grammar`) o aluno não vê.
function textos(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => textos(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => textos(x, out));
  return out;
}

for (const id of IDS) {
  test(`lição ${id}: tradução única, diferente do inglês e sem a resposta dentro`, () => {
    const vistos = new Map();
    for (const v of ler(id).vocab) {
      const pt = normal(v.pt);
      assert.ok(!vistos.has(pt), `"${v.pt}" serve para ${vistos.get(pt)} e ${v.en}`);
      vistos.set(pt, v.en);
      const en = normal(v.en).replace(/^to /, '');
      const dentro = new RegExp('(^|[^a-z])' + en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])');
      assert.ok(!dentro.test(pt), `"${v.en}" traduzido com a própria palavra: "${v.pt}"`);
    }
  });

  test(`lição ${id}: sem "gramática"/"grammar" no texto`, () => {
    for (const s of textos(ler(id))) assert.ok(!/gram[aá]tic|grammar/i.test(s), `texto proibido: "${s}"`);
  });

  test(`lição ${id}: Speak com frases curtas para dizer, Build montável`, () => {
    const l = ler(id);
    assert.ok(l.speak.length >= 5, 'speak com menos de 5 frases');
    l.speak.forEach((s, i) => {
      assert.ok(palavras(s).length <= 12, `speak[${i}] com ${palavras(s).length} palavras: "${s}"`);
      assert.ok(!INSTRUCAO.test(s), `speak[${i}] é instrução, não frase: "${s}"`);
    });
    l.sentences.forEach((s, i) => {
      assert.ok(palavras(s).length >= 3, `sentences[${i}] curta demais: "${s}"`);
      assert.ok(!palavras(s).some(w => /^[—–-]+$/.test(w)), `sentences[${i}] com travessão solto: "${s}"`);
    });
  });

  test(`lição ${id}: aspas curvas, nunca retas, no texto`, () => {
    for (const s of textos(ler(id))) {
      assert.ok(!s.includes('"'), `aspa dupla reta: ${s}`);
      // apóstrofo (don't, days') fica; aspa simples abrindo ou fechando citação, não
      assert.ok(!/(^|[\s(“:])'(?=\S)/.test(s) && !/[.,!?]'/.test(s), `aspa simples reta como citação: ${s}`);
    }
  });
}

test('lições 81 a 108: as frases e traduções erradas da auditoria saíram', () => {
  const tudo = IDS.map(id => textos(ler(id)).join('\n')).join('\n');
  for (const errado of [
    'While the army was marching, the king fell ill.',            // 86: Build com duas ordens certas
    'before it happened',                                          // 86: ninguém vê a batalha antes dela
    'because the empire had already collapsed',                    // 86: causa sem sentido
    'The local market has better fruit than the supermarket.',    // 92: duas ordens certas
    'This pitch highlights three things: speed, quality, and trust.', // 103: duas ordens certas
    'If the offer includes remote work, I would accept',           // 99: condicional misturada
    'concern, however',                                            // 104: vírgula antes de however
    'She said the truth',                                          // 108: o certo é told
    'he forgot to hit record',                                     // 108: sem o recuo do tempo
    'getting used to the culture shock',
    'aqui é hábito',                                               // 94: get used to não é hábito
    'como substantivo',                                            // 84: have é verbo
    'walking this journey',
    'Hit the algorithm',
    'poder-se-ia', 'Poderia se argumentar',
    'Conversa de circunstância', 'Prestação de contas', 'Dentro do prazo', 'Direito adquirido',
    'Eufemismo', 'Superlotado', 'Nota fiscal', 'Se imergir', 'Gastar sem economia',
    'É o dado que convence', 'Nós mesmos aprendemos', 'Nessa época ano que vem',
  ]) assert.ok(!tudo.includes(errado), `ainda tem "${errado}"`);
});
