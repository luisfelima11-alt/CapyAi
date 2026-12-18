'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('classes.html');
const js = read('assets/js/pages/desafio-cursos.js');
const css = read('assets/css/pages/desafio-cursos.css');

test('Cursos oferece exatamente uma seção de desafio e duas apresentações', () => {
  assert.equal(html.split('id="desafio-30-dias"').length, 2);
  assert.deepEqual([...html.matchAll(/data-dc-deck="([^"]+)"/g)].map(x => x[1]), ['viagem','agro']);
  assert.match(html, /<dialog class="dc-dialog" aria-labelledby="dc-slide-title"/);
  assert.match(html, /desafio-cursos\.js\?v=desafio1" defer/);
  assert.match(html, /desafio-cursos\.css\?v=desafio1/);
  assert.equal([...js.matchAll(/\['\d{2} · /g)].length, 10);
});

test('as apresentações explicam resposta diária, mínimo e fala guiada sem expor dados', () => {
  assert.match(js, /Responda ao professor mesmo na correria/);
  assert.match(js, /atividade curta da Trilha/);
  assert.match(js, /áudio privado de até 1 minuto lendo frases prontas\. Sem filmar/);
  assert.match(js, /Perdeu um dia\? Volte no próximo/);
  assert.doesNotMatch(js, /\b(?:Jadson|Luan)\b|localStorage|sessionStorage|fetch\(|\.innerHTML|\.pptx/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.dc-flame svg,\.dc-flame-inner\{animation:none/);
});
