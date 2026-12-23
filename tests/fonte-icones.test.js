// A fonte de ícones é uma só no site inteiro (18/dez/2026).
//
// Por quê: as páginas da trilha, dos cursos e das aulas pediam a Material Symbols com
// os 4 eixos (opsz, wght, FILL, GRAD), um arquivo de 4,0 MB; a home, o Explorar, o
// perfil e os jogos pediam só wght e FILL, outro arquivo de 1,1 MB. Ao trocar de página
// pelo menu, o celular baixava os dois. O site só usa opsz 24 e GRAD 0 (os valores
// padrão), então todas as páginas pedem o arquivo de 1,1 MB.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const pular = new Set(['node_modules', '.git', 'tests', 'dist']);
function arquivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return pular.has(e.name) ? [] : arquivos(p);
    return /\.(html|js|mjs)$/.test(e.name) ? [p] : [];
  });
}

test('nenhuma página pede a fonte de ícones de 4 eixos (4 MB)', () => {
  const ruins = arquivos(raiz).filter((f) =>
    /Material\+Symbols\+Outlined:[^"'`]*(opsz|GRAD)/.test(fs.readFileSync(f, 'utf8')));
  assert.deepStrictEqual(ruins.map((f) => path.relative(raiz, f)), []);
});

test('o site não usa opsz nem GRAD fora dos valores padrão', () => {
  for (const f of arquivos(raiz)) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/'opsz'\s*(\d+)/g)) assert.strictEqual(m[1], '24', f);
    for (const m of s.matchAll(/'GRAD'\s*(-?\d+)/g)) assert.strictEqual(m[1], '0', f);
  }
});

test('cada página carrega a fonte de ícones uma vez só', () => {
  for (const f of fs.readdirSync(raiz).filter((n) => n.endsWith('.html'))) {
    const n = (fs.readFileSync(path.join(raiz, f), 'utf8').match(/fonts\.googleapis\.com\/css2\?family=Material\+Symbols/g) || []).length;
    assert.ok(n <= 1, `${f} carrega a fonte ${n} vezes`);
  }
});
