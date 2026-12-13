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
    assert.equal(pack.days.length, 3);
    for (const [day, cards] of pack.days.entries()) {
      assert.equal(cards.length, 25);
      assert.equal(new Set(cards.map(c => c.prompt)).size, 25);
      assert.equal(cards.filter(c => c.type === 'record').length, 1);
      assert.equal(cards.filter(c => c.type === 'listen').length, 5);
      assert.ok(new Set(cards.map(c => c.type)).size >= 5);
      assert.equal(cards.filter(c => c.type === 'fill').length, 10);
      for (const item of cards) {
        assert.ok(item.prompt && item.model && !/[{}]/.test(item.model), key);
        if (item.type === 'choose') assert.ok(new Set(item.options).size === 3 && item.options.includes(item.model));
        if (item.type === 'fill') {
          assert.equal(item.sentence.replace('___', item.answer), item.model);
          assert.ok(item.options.includes(item.answer));
          assert.equal(item.options.length, 3);
          assert.ok(item.options.every(s => s && s.trim()));
          assert.equal(new Set(item.options).size, 3);
        }
        if (item.type === 'order') assert.ok(item.model.split(/\s+/).length > 1, key + ' / ' + day);
      }
    }
  }
});

test('carrega conteúdo antes da interface e mantém a trilha fora da revisão', () => {
  const html = read('course_review.html');
  const content = html.indexOf('course-review-three-days.js?');
  const ui = html.indexOf('course-review.js?');
  assert.ok(content > 0 && ui > content);
  const source = read('assets/js/pages/course-review.js');
  assert.match(source, /capy-course-review-days-v2:/);
  assert.match(source, /capy-course-review-v1:/);
  assert.doesNotMatch(source, /learn\.html|lessons\.html|fetch\(|addXP/);
});
