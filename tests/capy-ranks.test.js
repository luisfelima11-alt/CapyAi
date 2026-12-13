const test = require('node:test');
const assert = require('node:assert/strict');
const { journey, ranks } = require('../capy-ranks');
const skins = require('../capy-skins');

test('patentes usam XP total e não o nível do idioma', () => {
  assert.deepEqual(ranks.map(r => r.xp), [0, 100, 500, 1200, 2500, 5000, 10000]);
  for (const [i, rank] of ranks.entries()) {
    assert.equal(journey({ xp: rank.xp }).rank, rank);
    if (i === 0) continue;
    const before = journey({ xp: rank.xp - 1 });
    assert.equal(before.rank, ranks[i - 1]);
    assert.equal(before.next, rank);
    assert.equal(before.remaining, 1);
  }
  const middle = journey({ xp: 420 });
  assert.equal(middle.rank.title, 'Desbravador');
  assert.equal(middle.next.name, 'Bento');
  assert.equal(middle.remaining, 80);
  assert.equal(journey({ xp: 50000 }).next, undefined);
  for (const xp of [NaN, Infinity, '500', -10, null]) assert.equal(journey({ xp }).rank, ranks[0]);
});

test('marcos de sequência não inferem dias a partir de uma medalha legada', () => {
  const old = Object.freeze({ badges: ['week_warrior', 'legend'], completedMinis: ['1_9', 'junk'] });
  assert.deepEqual(journey(old).milestones.map(m => m[2]), [0, 0, 0, 0]);
  assert.deepEqual(journey({ streakDays: 30, completedMinis: ['fr:206_1'] }).milestones.map(m => m[2]), [1, 30, 30, 30]);
});

test('prévia não inclui os retratos no catálogo que autoriza equipar', () => {
  assert.equal(skins.items.length, 15);
  assert.ok(skins.valid('capy-pizza'));
  for (const r of ranks.filter(r => r.image)) {
    assert.ok(!skins.valid(r.image));
    assert.ok(!skins.items.some(s => s.src === r.image));
  }
});
