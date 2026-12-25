// Aperta a Letra! (25/dez/2026): regras da partida, conferência da palavra e o banco de palavras.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CATS = require('../assets/js/pages/letter-rush-words.js');
const { puras: J } = require('../assets/js/pages/letter-rush.js');
const comida = CATS.find(c => c.id === 'food'), passado = CATS.find(c => c.id === 'past');

test('banco: par inglês e português em tudo, sem repetir, sem letra impossível no tabuleiro', () => {
  assert.ok(CATS.length >= 18);
  assert.equal(new Set(CATS.map(c => c.id)).size, CATS.length);
  for (const c of CATS) {
    assert.ok(c.palavras.length >= 60, `${c.id}: ${c.palavras.length}`);
    const vistas = new Set();
    for (const p of c.palavras) {
      assert.ok(p.en && p.pt && p.en === p.en.trim(), `${c.id}: ${JSON.stringify(p)}`);
      const k = J.limpa(p.en);
      assert.ok(k && !vistas.has(k), `${c.id}: ${p.en} repetida`);
      vistas.add(k);
    }
    for (const dificeis of [false, true]) {
      const letras = J.letrasDa(c, dificeis);
      assert.ok(letras.length >= 16 && letras.every(l => c.palavras.some(p => J.letraDe(p.en) === l)), c.id);
    }
  }
  assert.ok(!J.letrasDa(passado).includes('J'), 'nenhum irregular no passado começa com J');
});

test('partida: letra usada trava, quem trava sai, o último ganha a estrela', () => {
  const p = J.criarPartida({ nomes: ['Ana', 'Bia', 'Caio'], alvo: 2 });
  J.novaRodada(p, ['A', 'B', 'C', 'D']);
  assert.ok(J.usarLetra(p, 'A'));
  assert.equal(p.vez, 1);
  assert.equal(J.usarLetra(p, 'A'), null);
  assert.equal(J.usarLetra(p, 'Z'), null);
  assert.equal(p.vez, 1, 'letra que não vale não passa a vez');
  assert.deepEqual(J.travou(p), { fim: false });
  assert.equal(p.vez, 2);
  J.usarLetra(p, 'B');
  assert.equal(p.vez, 0, 'Bia está fora: pula');
  const r = J.travou(p);
  assert.equal(r.vencedor.nome, 'Caio');
  assert.equal(r.partida, false);
  J.novaRodada(p, ['A', 'B']);
  assert.equal(p.vez, 1, 'a rodada seguinte começa com o próximo');
  assert.ok(p.jogadores.every(j => !j.fora));
  J.travou(p); J.usarLetra(p, 'A');
  assert.equal(p.jogadores[p.vez].nome, 'Ana');
  assert.deepEqual([J.travou(p).partida, p.jogadores[2].estrelas], [true, 2]);
});

test('tabuleiro completo devolve as letras, e "não valeu" volta a jogada inteira', () => {
  const p = J.criarPartida({ nomes: ['A', 'B'], alvo: 1 });
  J.novaRodada(p, ['A', 'B']);
  J.usarLetra(p, 'A');
  assert.equal(J.usarLetra(p, 'B').limpou, true);
  assert.deepEqual([Object.keys(p.usadas).length, p.volta], [0, 2]);
  assert.equal(J.desfazer(p), true);
  assert.deepEqual([Object.keys(p.usadas), p.vez, p.volta], [['A'], 1, 1]);
  J.desfazer(p);
  assert.equal(p.vez, 0);
  assert.equal(J.desfazer(p), false);
});

test('conferir: plural, artigo e um deslize valem; repetida, letra usada e desconhecida avisam', () => {
  const p = J.criarPartida({ nomes: ['Você', 'Yara'], alvo: 1 });
  J.novaRodada(p, J.letrasDa(comida));
  const c = (t, ditas) => J.conferir(t, comida, p, ditas);
  assert.deepEqual([c('Apple').tipo, c('Apple').pt], ['certa', 'maçã']);
  for (const t of ['an apple', 'apples', ' APPLE ', 'the strawberries', 'Ice-cream', 'potatoes']) assert.equal(c(t).tipo, 'certa', t);
  assert.deepEqual([c('avocato').tipo, c('avocato').en], ['quase', 'avocado']);
  assert.equal(c('apricot').tipo, 'desconhecida');
  assert.equal(c('apricot').letra, 'A');
  assert.equal(c('').tipo, 'vazia');
  assert.equal(c('vinegar').motivo, 'fora', 'V não está nas letras comuns');
  assert.equal(c('apple', new Map([['apple', 1]])).tipo, 'repetida');
  J.usarLetra(p, 'A');
  assert.equal(c('avocado').motivo, 'usada');
  J.novaRodada(p, J.letrasDa(passado));
  assert.equal(J.conferir('buyed', passado, p).tipo, 'desconhecida');
  assert.equal(J.conferir('bought', passado, p).pt, 'comprou');
});

test('a Yara só diz palavra da categoria, com letra livre, sem repetir, e às vezes trava', () => {
  const p = J.criarPartida({ nomes: ['Você', 'Yara'], alvo: 1 });
  J.novaRodada(p, J.letrasDa(comida));
  const ditas = new Map();
  for (let i = 0; i < 200; i++) {
    const w = J.jogadaDaYara(comida, p, ditas, 'fera', () => 0.99 * ((i * 37 % 100) / 100) + 0.0099);
    if (!w) break;
    const l = J.letraDe(w.en);
    assert.ok(p.letras.includes(l) && !p.usadas[l] && !ditas.has(J.limpa(w.en)), w.en);
    ditas.set(J.limpa(w.en), w);
    J.usarLetra(p, l);
  }
  assert.ok(ditas.size > 5);
  J.novaRodada(p, J.letrasDa(comida));
  assert.ok(J.jogadaDaYara(comida, p, new Map(), 'calma', () => 0), 'na primeira jogada ela nunca trava');
  J.usarLetra(p, 'A'); J.usarLetra(p, 'B');
  assert.equal(J.jogadaDaYara(comida, p, new Map(), 'calma', () => 0), null);
  const dava = J.sugestoes(comida, p, new Map());
  assert.equal(dava.length, 8);
  assert.ok(dava.every(w => !p.usadas[J.letraDe(w.en)]));
});

test('página: no pavilhão, com comemoração, sem innerHTML e sem a palavra proibida', () => {
  const html = ler('letter_rush_game.html'), js = ler('assets/js/pages/letter-rush.js');
  assert.equal((ler('5_Game_Pavilion_Forest_Edition.html').match(/letter_rush_game\.html/g) || []).length, 2);
  assert.match(ler('game-celebra.js'), /letter_rush_game: \{ fn: 'fimDaPartida'/);
  assert.match(js, /^function fimDaPartida\(/m, 'global, para o game-celebra envolver');
  assert.match(js, /Store\.completeActivity\('games'\)/);
  assert.doesNotMatch(js, /innerHTML/);
  assert.doesNotMatch(html + js + JSON.stringify(CATS), /gram[aá]tica|grammar|tapple/i);
  for (const id of [...js.matchAll(/\$\('(lr-[a-z0-9-]+)'\)/g)].map(m => m[1])) assert.match(html, new RegExp(`id="${id}"`), id);
});
