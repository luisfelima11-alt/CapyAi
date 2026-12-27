'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const { courses, renderBanner, catalog, serializar, atividadesDe } = require('../scripts/lib/revisao-cursos');
const atividades = require('../scripts/revisao-atividades.json');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const source = require('../api/aulas-contexto.json');

test('todos os hubs do catálogo oferecem revisão no topo, com destino exclusivo por curso', () => {
  const pages = fs.readdirSync(root).filter(f => /^classes(?:_[a-z]+)?\.html$/.test(f)).sort();
  assert.deepEqual(Object.values(courses).map(row => row[2].split('#')[0]).sort(), pages);
  for (const [id, [, , hub]] of Object.entries(courses)) {
    const html = read(hub.split('#')[0]);
    const banner = renderBanner(id);
    assert.equal(html.split(banner).length, 2, hub);
    assert.ok(html.includes('assets/css/pages/course-review.css?v=crv1'), hub);
    const list = {starter:'id="blocos"', tr:'id="chapter-tabs"', es:'class="rc-course-list"', it:'class="rc-course-list"', holidays:'<h2 class="text-2xl font-black text-navy">As 3 Aulas Especiais</h2>'}[id] || 'id="lessons-grid"';
    assert.ok(html.includes(list), hub);
    assert.ok(html.indexOf(banner) < html.indexOf(list), hub);
  }
});

test('o catálogo está atualizado e inclui prática para cada aula sem IDs ou links da Trilha', () => {
  const data = catalog(source, []);
  const js = read('assets/js/pages/course-review-data.js');
  assert.equal(js, serializar(source,read('classes.html'),atividades));
  assert.doesNotMatch(js,/trilha_\d+|lessons\.html|learn\.html|user_id/);
  for (const [id, c] of Object.entries(data)) {
    assert.equal(c.lessons.length,Object.values(source).filter(l=>l.familia===courses[id][1]).length,id);
    for (const l of c.lessons) assert.ok(l.title && l.prompt && l.model && l.chunks.length,id+' '+l.n);
  }
  assert.match(data.diplomacy.lessons[0].prompt,/evento internacional/);
  assert.equal(data.fr.lang,'fr');
  assert.match(data.agro.lessons[0].prompt,/feira do agro/);
  assert.match(data.intermediate.lessons[0].prompt,/fim de semana/);
  assert.deepEqual(data.holidays.lessons.map(l => [l.n, l.title]), [
    [1, 'Thanksgiving & Gratitude'], [2, 'Christmas Eve & Traditions'], [3, "New Year's Eve & Resolutions"],
  ]);
  assert.ok(data.holidays.lessons.every(l => l.chunks.length === 4));
});

test('atalhos de trilha ficam na trilha e provas continuam nos cursos', () => {
  const tematicas = ['agro', 'gpstronic', 'intermediate', 'interview', 'med'];
  const mapa = read('learn.html');
  for (const tag of tematicas) {
    assert.ok(mapa.includes('href="learn_' + tag + '.html"'), tag);
    const trail = read('learn_' + tag + '.html');
    assert.match(trail, /href="learn\.html#trilhas-tematicas"/);
    assert.doesNotMatch(trail, /href="(?:classes_[^"]+|mini_prova|[^"]+_prova|intermediate_revisao)\.html/);
    assert.match(trail, /lesson=\$\{lessonId\}&mini=\$\{miniNum\}&guided=1/);
  }
  for (const [id, [, , hub]] of Object.entries(courses)) {
    const html = read(hub.split('#')[0]);
    // The existing Holiday Mini-Trilha is thematic, not the Daily Trail.
    const thematicLink = 'href="learn_holidays.html"';
    if (id === 'holidays') assert.ok(html.includes(thematicLink));
    assert.doesNotMatch(id === 'holidays' ? html.replaceAll(thematicLink, '') : html, /href="learn(?:_[a-z]+)?\.html(?:\?[^"]*)?"/);
  }
  for (const tag of ['agro','gpstronic','intermediate']) {
    const hub = read('classes_' + tag + '.html');
    assert.ok(hub.includes('href="' + tag + '_prova.html"'));
    assert.ok(hub.includes('href="mini_prova.html?curso=' + tag));
  }
  assert.match(read('fr_aula_12.html'), /href="classes_fr\.html#revisao-das-aulas"/);
  for (const tag of ['es','it']) {
    for (let i=1; i<=8; i++) {
      assert.doesNotMatch(read(tag+'_aula_'+String(i).padStart(2,'0')+'.html'), /href="learn\.html\?lang=/);
    }
  }
});

test('atividades novas da revisão: ouvir e escolher e montar a frase, só nas aulas com dados', () => {
  const data = catalog(source, [], atividades);
  const a26 = data.agro.lessons.find(l => l.n === 26);
  assert.ok(a26 && a26.atividades, 'agro 26 tem atividades novas');
  assert.ok(a26.atividades.ouvir.length >= 4);
  for (const o of a26.atividades.ouvir) {
    assert.ok(o.en && o.opts.length >= 2);
    assert.equal(new Set(o.opts).size, o.opts.length, 'opções sem repetição: ' + o.en);
  }
  assert.ok(a26.atividades.montar.every(s => s.split(' ').length >= 3));
  // toda aula com dados existe no catálogo
  for (const key of Object.keys(atividades).filter(k => !k.startsWith('_'))) {
    assert.ok(source[key], 'aula sem contexto: ' + key);
    assert.ok(atividadesDe(key, atividades), key);
  }
  // aula sem dados segue com os 3 passos de sempre
  assert.equal(data.agro.lessons.find(l => l.n === 1).atividades, undefined);
  // a página escreve a frase ouvida por textContent e usa a voz do /api/tts
  const js = read('assets/js/pages/course-review.js');
  assert.match(js, /Você ouviu: /);
  assert.match(js, /\/api\/tts\?text=/);
  assert.doesNotMatch(js, /innerHTML/);
  assert.ok(read('course_review.html').includes('course-review-atividades.css?v='));
});
