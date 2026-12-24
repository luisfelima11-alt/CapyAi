'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const readJson = file => JSON.parse(read(file));

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Objeto vindo do vm tem outro realm, e deepEqual estrito compara protótipo.
const sameRealm = value => JSON.parse(JSON.stringify(value));

// ── Fonte do curso ──────────────────────────────────────────────────────────
// lessons_tr_data.js continua sendo carregado por learn.html e classes_tr.html,
// e é a entrada de scripts/build-lesson-data.js. O que mudou é que lessons.html
// (o runner) não lê mais daqui — ver loadLessonIndex/loadBuiltLesson abaixo.
function loadTurkishLessons() {
  const source = read('lessons_tr_data.js') + '\nglobalThis.__lessons = LESSONS_TR;';
  const context = { window: {} };
  vm.runInNewContext(source, context);
  return context.__lessons;
}

// ── Saída do build ──────────────────────────────────────────────────────────
// É daqui que a trilha realmente serve a lição: `node scripts/build-lesson-data.js`
// gera data/lessons-index.json (índice de todos os cursos) e um
// data/lessons/<id>.json por lição, e lessons.html busca os dois por fetch.
const loadLessonIndex = () => readJson('data/lessons-index.json');
const loadBuiltLesson = id => readJson('data/lessons/' + id + '.json');

// O contrato de uma lição turca, cobrado tanto na fonte quanto no arquivo
// gerado: se o build deixar de copiar um campo, a trilha abre a lição quebrada.
function assertTurkishLessonShape(lesson, label) {
  assert.equal(lesson.lang, 'tr', `${label}.lang`);
  assert.equal(lesson.course, 'turkish', `${label}.course`);
  for (const field of ['vocab', 'expressions', 'sentences', 'quiz', 'speak']) {
    assert.ok(Array.isArray(lesson[field]) && lesson[field].length >= 3, `${label}.${field}`);
  }
  assert.ok(lesson.grammar?.rules?.length >= 2, `${label}.grammar`);
  assert.ok(lesson.objective, `${label}.objective`);
  assert.ok(lesson.focus, `${label}.focus`);
}

function loadStore() {
  const values = new Map();
  const context = {
    localStorage: {
      getItem: key => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: key => values.delete(key)
    },
    window: { location: { search: '' } },
    document: { dispatchEvent() {} },
    Event: function Event(type) { this.type = type; },
    CustomEvent: function CustomEvent(type, options) { this.type = type; this.detail = options?.detail; },
    URLSearchParams, Date, fetch: async () => ({ ok: false })
  };
  vm.runInNewContext(read('store.js') + '\nglobalThis.__store = Store;', context);
  return context.__store;
}

test('Turkish curriculum has 36 complete and uniquely identified A1-A2 lessons', () => {
  const lessons = loadTurkishLessons();
  assert.equal(lessons.length, 36);
  assert.deepEqual(Array.from(lessons, lesson => lesson.id), range(301, 336));
  for (const lesson of lessons) assertTurkishLessonShape(lesson, `lessons_tr_data.js#${lesson.id}`);
});

test('English, French and Turkish completion keys remain isolated', () => {
  const Store = loadStore();
  Store.completeMini(301, 1, 'tr');
  assert.equal(Store.isMiniDone(301, 1, 'tr'), true);
  assert.equal(Store.isMiniDone(301, 1, 'en'), false);
  assert.equal(Store.isMiniDone(301, 1, 'fr'), false);

  Store.completeLesson(301, 'tr');
  assert.equal(Store.isLessonDone(301, 'tr'), true);
  assert.equal(Store.isLessonDone(301, 'en'), false);
});

test('a trail lesson needs all four days, including when Day 4 is done first', () => {
  for (const [id, lang] of [[1, 'en'], [201, 'fr'], [301, 'tr']]) {
    const Store = loadStore();
    assert.equal(Store.completeMini(id, 4, lang), false);
    assert.equal(Store.isLessonDone(id, lang), false);
    Store.completeLesson(id, lang); // marker written by the old Day 4 flow
    assert.equal(Store.isTrailLessonDone(id, lang), false);
    assert.equal(Store.completeMini(id, 1, lang), false);
    assert.equal(Store.completeMini(id, 2, lang), false);
    assert.equal(Store.completeMini(id, 3, lang), true);
    assert.equal(Store.isTrailLessonDone(id, lang), true);
  }
  const Store = loadStore();
  Store.completeLesson(301, 'tr');
  assert.equal(Store.isTrailLessonDone(301, 'tr'), true);
  Store.completeMini(301, 2, 'tr');
  assert.equal(Store.isTrailLessonDone(301, 'tr'), true);
  Store.completeMini(201, 1, 'fr');
  Store.completeFullTrailLesson(201, 'fr');
  assert.equal(Store.isTrailLessonDone(201, 'fr'), true);
});

test('trail and runner expose Turkish without replacing English or French', () => {
  const trail = read('learn.html');
  const runner = read('lessons.html');
  assert.match(trail, /data-lang="en"/);
  assert.match(trail, /data-lang="fr"/);
  assert.match(trail, /data-lang="tr"/);
  assert.match(trail, /"lang": "tr"/);
  assert.match(trail, /"id": 32/);
  assert.match(runner, /'tr-TR'/);
  // Desde 11/dez o runner conclui o dia por completeGuidedMini (que também marca o pulso do inglês).
  assert.match(runner, /completeGuidedMini\(currentLesson\.id, miniNum, _lessonLanguage\(\)\)/);
  assert.match(runner, /function completeGuidedMini\(id, day, language\) \{(?:(?!\n\})[\s\S])*Store\.completeMini\(id, day, language\)/);
  assert.match(runner, /startTurkishGame\(\)/);
  assert.match(runner, /function _nextLessonInCurrentLanguage\(\)/);
  assert.doesNotMatch(runner, /next\s*<=\s*24/);
  assert.doesNotMatch(runner, /nextLesson\s*<=\s*24/);
  // Desde 11/dez o mapa da Trilha não tem o chat flutuante (99fb0f3d, trilha-dias.spec.js);
  // a Yara (chat e lousa) fica na lição.
  assert.doesNotMatch(trail, /yara-widget\.js/);
  assert.match(runner, /<script src="yara-widget\.js\?v=/);

  // O runner não carrega mais nenhum lessons_*_data.js: desde que as lições
  // saíram do HTML, ele busca o índice e a lição pedida em data/. Provar que o
  // turco chega até ele é provar que o índice gerado separa os cursos por
  // `lang` e que as 36 lições turcas existem lá, ao lado de inglês e francês.
  assert.match(runner, /fetch\('data\/lessons-index\.json/);
  assert.match(runner, /fetch\('data\/lessons\/' \+ id \+ '\.json/);
  assert.doesNotMatch(runner, /lessons_[a-z]+_data\.js/);
  assert.match(runner, /LESSON_INDEX\.filter\(lesson => \(lesson\.lang \|\| 'en'\) === language\)/);

  const index = loadLessonIndex();
  const idsOf = lang => index.filter(entry => entry.lang === lang).map(entry => entry.id);

  // Um id serve uma lição só: id repetido significa um curso sobrescrevendo o
  // data/lessons/<id>.json do outro — foi assim que o turco já foi servido no
  // lugar de outro curso.
  const ids = index.map(entry => entry.id);
  assert.equal(new Set(ids).size, ids.length, 'ids duplicados em data/lessons-index.json');

  // As três faixas convivem no mesmo índice: turco inteiro, sem comer nada do
  // inglês base (1 até antes da faixa francesa) nem do francês (201-242).
  assert.deepEqual(idsOf('tr'), range(301, 336));
  assert.deepEqual(idsOf('fr'), range(201, 242));
  // O inglês base CRESCE (a rotina diária acrescenta lições — 111 e 112 em
  // 26/set), então o teste não fixa o fim: exige que seja contíguo a partir
  // de 1, sem buraco, e que nunca encolha abaixo das 110 que já existiam.
  const inglesBase = idsOf('en').filter(id => id < 201);
  assert.ok(inglesBase.length >= 110, `o inglês base perdeu lições: ${inglesBase.length}`);
  assert.deepEqual(inglesBase, range(1, inglesBase.length));

  // E cada lição turca do índice tem mesmo o arquivo que a trilha vai baixar,
  // com o schema esperado e igual à fonte — build desatualizado é falha.
  for (const lesson of loadTurkishLessons()) {
    const built = loadBuiltLesson(lesson.id);
    assertTurkishLessonShape(built, `data/lessons/${lesson.id}.json`);
    assert.deepEqual(built, sameRealm({ ...lesson, lang: 'tr' }),
      `data/lessons/${lesson.id}.json difere de lessons_tr_data.js — rode node scripts/build-lesson-data.js`);
    assert.deepEqual(index.find(entry => entry.id === lesson.id),
      { id: lesson.id, title: lesson.title, emoji: lesson.emoji, lang: 'tr' });
  }
});

// Desde a Etapa 1 (#103) o curso leva à Revisão das aulas, não à Trilha diária
// (a trilha turca fica no seletor de idioma do learn.html).
test('course page links to all Turkish lessons and its own review', () => {
  const page = read('classes_tr.html');
  assert.match(page, /course_review\.html\?course=tr/);
  assert.doesNotMatch(page, /learn\.html\?lang=tr/);
  assert.match(page, /144 minilições/);
  assert.match(page, /CHAPTERS_TR/);
  assert.match(page, /Store\.isLessonDone\(l\.id,'tr'\)/);
  assert.match(page, /Material\+Symbols\+Outlined/);
  assert.match(page, /\.hero-pattern\{[^}]*background:radial-gradient/);
  assert.doesNotMatch(page, /bg-\[radial-gradient/);
});
