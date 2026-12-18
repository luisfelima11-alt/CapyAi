// O Guarda-Roupa (shop.html) grava a skin na conta pelo mesmo caminho das
// Configurações: Auth.saveAvatar → POST /api/account/avatar (18/dez/2026).
//
// Por quê: a Boutique em Liquid Glass (17/dez) chamava Auth.apiFetch('/api/profile'),
// uma função que não existe. A gravação nunca saía do aparelho: a tela dizia
// "agora é o seu avatar", e na próxima página o Auth.ready() trazia de volta a
// skin da conta. Para o aluno, a skin "não salva e não troca".
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

test('o provador grava a skin com Auth.saveAvatar e espera a resposta', () => {
  const shop = ler('shop.html');
  assert.match(shop, /await Auth\.saveAvatar\(skin\.id\)/);
});

test('nenhuma página chama Auth.apiFetch, que não existe no auth-secure.js', () => {
  assert.doesNotMatch(ler('auth-secure.js'), /apiFetch\s*[:(]/);
  const usam = fs.readdirSync(RAIZ).filter(f => /\.(html|js)$/.test(f)).filter(f => /Auth\.apiFetch/.test(ler(f)));
  assert.deepEqual(usam, []);
});

test('o provador não guarda a skin numa chave só do aparelho', () => {
  assert.doesNotMatch(ler('shop.html'), /setItem\('capyLocalAvatar'/);
});
