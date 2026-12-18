// Cada JS do site com UMA etiqueta ?v= em todas as páginas, e nenhuma página
// apagando o service worker (6/dez/2026).
//
// Por quê: o store.js tinha 4 etiquetas (xpfix, rc1, trail-progress,
// modo20260928) e mudou 5 vezes sem trocar nenhuma; o auth-secure.js tinha 2.
// Um aparelho com cópia guardada juntava página nova com JS velho. E a home e o
// login desregistravam o service worker e apagavam os caches a cada visita,
// enquanto o components.js registrava de novo (até na própria home).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const paginas = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html'));
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

test('cada script local aparece com uma etiqueta ?v= só, em todas as páginas', () => {
  const etiquetas = new Map();
  for (const f of paginas) {
    for (const m of ler(f).matchAll(/<script[^>]+src="([A-Za-z0-9_./-]+\.js)\?v=([A-Za-z0-9_.-]+)"/g)) {
      if (!etiquetas.has(m[1])) etiquetas.set(m[1], new Map());
      const porTag = etiquetas.get(m[1]);
      if (!porTag.has(m[2])) porTag.set(m[2], []);
      porTag.get(m[2]).push(f);
    }
  }
  const misturados = [...etiquetas].filter(([, porTag]) => porTag.size > 1)
    .map(([js, porTag]) => `${js}: ${[...porTag].map(([t, fs]) => `${t} (${fs.length}, ex.: ${fs[0]})`).join(' · ')}`);
  assert.deepEqual(misturados, []);
});

test('nenhuma página nem script do site desregistra o service worker', () => {
  const arquivos = [...paginas, ...fs.readdirSync(path.join(RAIZ, 'assets', 'js', 'pages')).map(f => path.join('assets', 'js', 'pages', f)),
    ...fs.readdirSync(RAIZ).filter(f => f.endsWith('.js'))];
  const comUnregister = arquivos.filter(f => /\.unregister\s*\(/.test(ler(f)));
  assert.deepEqual(comUnregister, []);
});

// Desde o sw.js v5 (18/dez/2026) o worker guarda JS/CSS COM ?v= (regras em
// tests/sw-cache.test.js); páginas continuam fora.
test('o service worker não guarda páginas', () => {
  const sw = ler('sw.js');
  assert.match(sw, /mode === 'navigate'/);
  assert.match(sw, /const CACHE = 'capy-v\d+'/);
  assert.doesNotMatch(sw, /cache\.put\([^)]*\.(html|js)/);
});
