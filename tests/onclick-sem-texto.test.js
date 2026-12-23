// Texto da lição nunca dentro de um handler inline (22/dez/2026).
//
// lessons.html montava onclick="speakWord('${frase}')", buildCheck('${sent}'),
// answerReview(this,'${o}',…) escapando só o apóstrofo. Uma aspa reta, uma barra
// invertida ou um "<" no conteúdo fechava o atributo ou a string do JS, e o botão
// morria (lição 96 no Speed; lição 109 no "Verificar" do Build). A regra do
// CLAUDE.md: o texto vai por listener, com índice ou data-*.
//
// Este teste lê o HTML e reprova qualquer handler inline (onclick="…",
// oninput="…"…) que receba ${…} entre aspas, ou ${…} que não seja um número
// simples (índice ou conta com índice).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const PAGINAS = ['lessons.html', 'quadro.html'];
const HANDLER = /\son[a-z]+="([^"]*)"/g;
// o "}" pode faltar: um replace(/'/g,"\\'") dentro do ${…} corta o atributo antes dele
const INTERPOLACAO = /(.)?\$\{([^}]*)(\})?/g;
const SO_NUMERO = /^[\w\s.+\-*]+$/;

function problemas(html) {
  const achados = [];
  for (const m of html.matchAll(HANDLER)) {
    for (const i of m[1].matchAll(INTERPOLACAO)) {
      const antes = i[1] || '';
      if (/['"`\\]/.test(antes) || !i[3] || !SO_NUMERO.test(i[2])) {
        const linha = html.slice(0, m.index).split('\n').length;
        achados.push(`linha ${linha}: ${m[0].trim().slice(0, 120)}`);
      }
    }
  }
  return achados;
}

for (const pagina of PAGINAS) {
  test(`${pagina}: nenhum handler inline recebe texto por \${…}`, () => {
    const html = fs.readFileSync(path.join(__dirname, '..', pagina), 'utf8');
    assert.deepStrictEqual(problemas(html), [],
      'texto dentro de onclick quebra com aspas: use data-i/data-* e addEventListener (BUGS-APRENDIDOS, 22/dez/2026)');
  });
}

test('o detector reprova os formatos que já quebraram e aceita índice', () => {
  assert.strictEqual(problemas(`<button onclick="buildCheck('\${sent.replace(/'/g,"\\\\'")}',\${i})">`).length, 1);
  assert.strictEqual(problemas(`<button onclick="answerSpeed(this,\${ok},'\${safeEn}','\${safePt}')">`).length, 2);
  assert.strictEqual(problemas(`<button onclick="switchTool('\${k}')">`).length, 1);
  assert.strictEqual(problemas(`<b onclick="vocabGoTo(\${vocabIdx-1})">`).length, 0);
  assert.strictEqual(problemas(`<b onclick="scramblePressLetter(\${i},this.dataset.letter)">`).length, 0);
});
