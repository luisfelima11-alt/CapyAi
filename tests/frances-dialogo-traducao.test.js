// Curso de francês: o Dialogue abre só em francês (pedido do Luis, 19/dez/2026).
// A tradução em português fica escondida e aparece por fala ("ver tradução")
// ou de uma vez ("Mostrar tradução"). Os HTML são gerados: o teste olha o
// gerador e as 12 aulas, para a próxima geração não trazer a tradução de volta.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const AULAS = Array.from({ length: 12 }, (_, i) => `fr_aula_${String(i + 1).padStart(2, '0')}.html`);

function trechoDoDialogo(html) {
  const ini = html.indexOf('function buildDialogue()');
  const fim = html.indexOf('function playFullDialogue()');
  assert.ok(ini > 0 && fim > ini, 'buildDialogue/playFullDialogue não encontrados');
  return html.slice(ini, fim);
}

test('o gerador esconde a tradução do diálogo e tem os dois botões', () => {
  const src = fs.readFileSync(path.join(RAIZ, 'scripts/build-fr-aulas.mjs'), 'utf8');
  assert.match(src, /class="dlg-pt hidden /);
  assert.match(src, /id="dlg-pt" onclick="dlgTrocarTraducao\(\)"/);
  assert.match(src, /onclick="dlgTrocarLinha\(/);
});

for (const aula of AULAS) {
  test(`${aula}: tradução do diálogo nasce escondida, com toque por fala e geral`, () => {
    const html = fs.readFileSync(path.join(RAIZ, aula), 'utf8');
    const dlg = trechoDoDialogo(html);
    // A tradução só entra dentro do .dlg-pt escondido.
    const linhasComPt = dlg.split('\n').filter(l => l.includes('${l.pt}'));
    assert.equal(linhasComPt.length, 1, 'a tradução deve aparecer uma vez só no molde da fala');
    assert.match(linhasComPt[0], /class="dlg-pt hidden /);
    // Um <p> por fala, e ele é o francês (listening-lab e self-study leem o <p>).
    const molde = dlg.slice(dlg.indexOf('div.innerHTML'), dlg.indexOf('c.appendChild'));
    assert.equal((molde.match(/<p[ >]/g) || []).length, 1);
    assert.match(dlg, /<p class="font-bold">\\?\$\{l\.text\}<\/p>/);
    // Os dois toques.
    assert.match(html, /<button type="button" id="dlg-pt" onclick="dlgTrocarTraducao\(\)"[^>]*>\s*🇧🇷 Mostrar tradução/);
    assert.match(dlg, /<button type="button" id="dlg-pt-btn-\$\{i\}" onclick="dlgTrocarLinha\(\$\{i\}\)"/);
    assert.match(html, /function dlgTrocarTraducao\(\)/);
    assert.match(html, /function dlgTrocarLinha\(i\)/);
    // O áudio continua.
    assert.match(dlg, /onclick="speak\(DIALOGUE_LINES\[\$\{i\}\]\.text\)"/);
    assert.match(html, /id="btn-play-dialogue" onclick="playFullDialogue\(\)"/);
  });
}
