'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const context = vm.createContext({ window: {} });
vm.runInContext(read('assets/js/pages/course-review-data.js'), context);
vm.runInContext(read('assets/js/pages/course-review-three-days.js'), context);
const { CapyRevisaoCatalog, CapyRevisaoTresDias } = context.window;

test('revisões de três dias apontam para aulas publicadas com vocabulário e três práticas completas', () => {
  assert.deepEqual(Object.keys(CapyRevisaoTresDias).sort(), ['agro:1', 'diplomacy:1', 'fr:1', 'intermediate:1']);
  for (const [key, pack] of Object.entries(CapyRevisaoTresDias)) {
    const [course, lesson] = key.split(':');
    assert.ok(CapyRevisaoCatalog[course].lessons.some(l => l.n === Number(lesson)), key);
    assert.ok(pack.tip && pack.transfer);
    assert.equal(pack.vocab.length, 6);
    assert.equal(pack.choose.length, 4);
    assert.equal(pack.fill.length, 4);
    assert.equal(pack.speak.length, 3);
    for (const [situation, ...options] of pack.choose) {
      assert.ok(situation && options.every(Boolean) && new Set(options).size === 3, key);
    }
    for (const [situation, sentence, answers] of pack.fill) {
      assert.ok(situation && sentence.match(/___/g)?.length === 1 && answers.length && answers.every(Boolean), key);
    }
    for (const [scene, model] of pack.speak) assert.ok(scene && model, key);
  }
});

test('carrega conteúdo antes da interface e mantém a trilha fora da revisão', () => {
  const html = read('course_review.html');
  const content = html.indexOf('course-review-three-days.js?');
  const ui = html.indexOf('course-review.js?');
  assert.ok(content > 0 && ui > content);
  const source = read('assets/js/pages/course-review.js');
  assert.match(source, /capy-course-review-days-v1:/);
  assert.match(source, /capy-course-review-v1:/);
  assert.doesNotMatch(source, /learn\.html|lessons\.html|fetch\(|addXP/);
});
