// Conteúdo das lições 20 a 27 da trilha de inglês (data/lessons/<id>.json).
// Auditoria de dez/2026: frase com "grammar" na tela do aluno, tradução
// repetida no vocabulário e travessão virando peça solta no Build.
// O quiz fica com tests/quiz-trilha-20-50.test.js.
// Roda sem rede: node --test tests/trilha-conteudo-20-27.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data', 'lessons');
const IDS = [20, 21, 22, 23, 24, 25, 26, 27];
const ler = id => JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8'));
const palavras = s => String(s).trim().split(/\s+/).filter(Boolean);
const PROIBIDO = /gram[aá]tica|gramatical|grammar/i;

function textos(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => textos(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => textos(x, out));
  return out;
}

for (const id of IDS) {
  test(`lição ${id}: tradução única no vocabulário`, () => {
    const vistos = new Map();
    for (const v of ler(id).vocab) {
      const k = String(v.pt).toLowerCase().replace(/\s+/g, ' ').trim();
      assert.ok(!vistos.has(k), `"${v.en}" e "${vistos.get(k)}" têm a mesma tradução "${v.pt}"`);
      vistos.set(k, v.en);
    }
  });

  test(`lição ${id}: nada de "gramática"/"grammar" para o aluno`, () => {
    // a chave interna "grammar" fica; só o texto conta
    for (const s of textos(ler(id))) assert.ok(!PROIBIDO.test(s), `texto proibido: "${s}"`);
  });

  test(`lição ${id}: speak curto e frases do Build montáveis`, () => {
    const l = ler(id);
    l.speak.forEach(s => assert.ok(palavras(s).length <= 12, `speak longo: "${s}"`));
    l.sentences.forEach(s => {
      assert.ok(palavras(s).length >= 3, `frase curta demais para o Build: "${s}"`);
      assert.ok(!palavras(s).some(p => /^[—–-]+$/.test(p)), `travessão vira peça solta: "${s}"`);
    });
  });
}
