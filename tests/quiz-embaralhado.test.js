// Quiz do Practice com a resposta certa em lugar sorteado (19/dez/2026).
//
// Por quê: nos dados, a resposta certa é quase sempre a primeira opção. As aulas
// embaralhavam com `sort(() => Math.random() - .5)`, que é enviesado: no Chrome a
// primeira opção continuava em 1º lugar em ~36% das vezes (e em último em ~31%).
// No curso de inglês (aula_01..13, 36 e 37) nem havia embaralhamento: a certa era
// sempre a A. Agora as opções são sorteadas na tela (Fisher-Yates) e a correção
// continua presa à resposta (texto ou índice original), não à posição.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const paginas = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html'));
const ENVIESADO = /\[\.\.\.q\.opts\]\.sort\(\s*\(\)\s*=>\s*Math\.random\(\)/;
const VEZES = 40000;

// Conta em que posição a opção de índice 0 aparece depois de embaralhar.
function posicoes(embaralha) {
  const cont = [0, 0, 0, 0];
  for (let i = 0; i < VEZES; i++) cont[embaralha(['certa', 'b', 'c', 'd']).indexOf('certa')]++;
  return cont.map(n => n / VEZES);
}
function uniforme(prob, onde) {
  for (const p of prob) assert.ok(p > 0.22 && p < 0.28, `${onde}: posição da certa fora de 25% (${prob.map(x => (x * 100).toFixed(1)).join(' / ')})`);
}

test('nenhuma aula nem gerador embaralha as opções com sort aleatório', () => {
  const com = [...paginas, 'scripts/build-fr-aulas.mjs'].filter(f => ENVIESADO.test(ler(f)));
  assert.deepEqual(com, []);
  assert.doesNotMatch(ler('lesson-engine.js'), /function shuffle\(a\)\s*\{\s*return \[\.\.\.a\]\.sort/);
  assert.doesNotMatch(ler('aula_28.html'), /function shuffle\(a\)\s*\{\s*return \[\.\.\.a\]\.sort/);
});

test('Practice do francês: a resposta certa cai em qualquer posição', () => {
  const s = ler('fr_aula_01.html');
  const linha = s.split('\n').find(l => l.includes('([...q.opts]).forEach(o =>'));
  assert.ok(linha, 'buildPractice do francês sem o embaralhamento novo');
  const expr = linha.trim().replace(/\.forEach\(o => \{$/, '');
  const embaralha = opts => vm.runInNewContext(expr, { q: { opts }, Math });
  uniforme(posicoes(embaralha), 'fr_aula_01');
  // A correção compara o texto da opção com q.a, não a posição.
  assert.match(s, /const correct = ans === q\.a;/);
});

test('lesson-engine.js (aulas 20 em diante do inglês): sorteio sem viés', () => {
  const linha = ler('lesson-engine.js').split('\n').find(l => l.startsWith('function shuffle(a)'));
  const shuffle = vm.runInNewContext(`(${linha.replace(/^function shuffle/, 'function')})`, { Math });
  uniforme(posicoes(shuffle), 'lesson-engine.js');
});

test('quiz por índice do inglês: ordem sorteada e o índice original vai no botão', () => {
  for (const f of ['aula_01.html', 'aula_13.html', 'aula_36.html', 'aula_37.html']) {
    const s = ler(f);
    const linha = s.split('\n').find(l => l.startsWith('function capyOrdem('));
    assert.ok(linha, `${f} sem capyOrdem`);
    assert.match(s, /capyOrdem\(q\.opts\)\.map\(\(\[o,oi\]\)=>`<button data-qi="\$\{qi\}" data-oi="\$\{oi\}"/, `${f}: botão sem o índice original`);
    assert.match(s, /if\(oi===q\.ans\)/, `${f}: correção deixou de usar o índice original`);
    const capyOrdem = vm.runInNewContext(`(${linha.replace(/^function capyOrdem/, 'function')})`, { Math });
    const par = capyOrdem(['certa', 'b', 'c', 'd']);
    for (const [o, oi] of par) assert.equal(['certa', 'b', 'c', 'd'][oi], o);
    uniforme(posicoes(xs => capyOrdem(xs).map(([o]) => o)), f);
  }
});

test('as páginas do lesson-engine.js carregam a etiqueta nova', () => {
  const velhas = paginas.filter(f => /lesson-engine\.js\?v=hw1/.test(ler(f)));
  assert.deepEqual(velhas, []);
});
