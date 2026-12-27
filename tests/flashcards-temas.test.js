// Os temas dos Flashcards em 5 línguas (23/dez/2026): cartões completos, na mesma ordem, sem
// repetição, sem pronúncia escrita fora do inglês, e foto só quando o arquivo existe.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const T = require('../flashcards-temas.js');
const RAIZ = path.resolve(__dirname, '..');

// "le pain" → a frase traz a palavra (ou outra forma dela: plural, feminino, caso do turco).
const semAcento = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/œ/g, 'oe');
const ARTIGO = /^(le |la |les |l'|el |los |las |il |lo |i |gli )/;
const temAPalavra = (frase, palavra) => {
  const f = semAcento(frase);
  return semAcento(palavra).replace(ARTIGO, '').split(/\s+/).some(p => f.includes(p.slice(0, p.length <= 3 ? 2 : Math.max(3, p.length - 2))));
};

test('5 temas, 5 línguas, 16 cartões cada, todos completos', () => {
  assert.deepEqual(Object.keys(T.CONCEITOS), ['food', 'house', 'school', 'sports', 'weather']);
  assert.deepEqual(T.LINGUAS.map(l => l.id).sort(), Object.keys(T.PALAVRAS).sort());
  for (const { id: lang } of T.LINGUAS) {
    const decks = T.baralhos(lang);
    assert.equal(decks.length, 5);
    for (const d of decks) {
      const tema = d.id.replace(/^[a-z]{2}_/, '');
      assert.equal(T.PALAVRAS[lang][tema].length, T.CONCEITOS[tema].itens.length, `${lang}/${tema}: número de palavras`);
      assert.equal(d.cards.length, 16);
      assert.equal(d.lang, lang);
      for (const campo of ['word', 'pt']) assert.equal(new Set(d.cards.map(c => c[campo])).size, 16, `${d.id}: ${campo} repetido`);
      for (const c of d.cards) {
        for (const campo of ['word', 'example', 'pt', 'ptFrase', 'aiEmoji']) assert.ok(c[campo] && c[campo] === c[campo].trim(), `${d.id}/${c.word}: ${campo}`);
        assert.match(c.example, /[.?!]$/, c.example);
        assert.ok(temAPalavra(c.example, c.word), `${lang}: "${c.example}" não traz "${c.word}"`);
      }
    }
  }
});

test('pronúncia escrita só em inglês', () => {
  for (const { id: lang } of T.LINGUAS) for (const c of T.baralhos(lang).flatMap(d => d.cards)) {
    if (lang === 'en') assert.match(c.pronunciation, /^\/.+\/$/, c.word);
    else assert.equal(c.pronunciation, '', `${lang}: ${c.word}`);
    assert.doesNotMatch(c.word + c.example, /[[\]]/);
  }
});

test('foto só com o arquivo no lugar, e leve', () => {
  const validas = new Set(Object.entries(T.CONCEITOS).flatMap(([t, c]) => c.itens.map(i => t + '-' + i[0])));
  for (const f of T.FOTOS) {
    assert.ok(validas.has(f), f);
    assert.ok(fs.statSync(path.join(RAIZ, 'assets/img/flash', f + '.webp')).size < 80 * 1024, f);
  }
});

test('os outros baralhos (inglês) também têm tradução e frase, e nada infantil ou proibido', () => {
  const fonte = fs.readFileSync(path.join(RAIZ, 'flashcards.js'), 'utf8');
  const ctx = { window: { CapyFlashTemas: T }, location: { search: '' }, localStorage: { getItem: () => null, setItem() {} },
    document: { addEventListener() {} }, URLSearchParams };
  vm.createContext(ctx);
  vm.runInContext(fonte + '\n;globalThis.R = { DECKS, lingua };', ctx);
  assert.equal(ctx.R.lingua, 'en');
  const decks = Object.values(ctx.R.DECKS);
  assert.equal(decks.length, 20);
  const chaves = new Set();
  for (const d of decks) for (const c of d.cards) {
    for (const campo of ['word', 'pronunciation', 'pt', 'example', 'ptFrase', 'aiEmoji', 'k']) assert.ok(c[campo], `${d.id}/${c.word}: ${campo}`);
    assert.ok(!chaves.has(c.k), 'chave repetida ' + c.k); chaves.add(c.k);
  }
  assert.doesNotMatch(fonte + fs.readFileSync(path.join(RAIZ, 'flashcards-temas.js'), 'utf8'), /gram[aá]tica|grammar|Yummy|Forest Friends/i);
});
