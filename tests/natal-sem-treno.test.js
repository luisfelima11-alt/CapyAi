'use strict';
// O trenó da Capy Noel que atravessava o topo da página inicial saiu a pedido do Luis (23/dez/2026).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');

test('a página inicial não tem mais o trenó passando; a neve continua', () => {
  const js = ler('assets/js/seasonal/natal-home-intro.js');
  assert.doesNotMatch(js, /sleigh|santa\.png/i);
  assert.match(js, /startSnow\(\)/);
});

test('landing e components.js pedem a versão nova do arquivo', () => {
  for (const f of ['landing.html', 'components.js']) assert.match(ler(f), /natal-home-intro\.js\?v=nh2/, f);
});
