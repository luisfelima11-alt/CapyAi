const test = require('node:test');
const assert = require('node:assert/strict');
const { journey, ranks, starterBadges } = require('../capy-ranks');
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
  // 27 capivaras 3D (16/dez) + 6 de Natal (17/dez: santa, reindeer, elf, snowman, gingerbread, nutcracker).
  assert.equal(skins.items.length, 33);
  assert.ok(skins.valid('capy-santa'));
  assert.ok(skins.valid('capy-pizza'));
  assert.ok(skins.valid('capy-gold'));
  for (const r of ranks.filter(r => r.image)) {
    assert.ok(!skins.valid(r.image));
    assert.ok(!skins.items.some(s => s.src === r.image));
  }
});

test('medalhas iniciais dependem da prática, não do XP nem de flags antigas', () => {
  assert.ok(starterBadges({xp:10000,badges:['legend']}).every(b => !b.earned));
  const badge = state => starterBadges(state).map(b=>[b.current,b.earned]);
  assert.deepEqual(badge({completedMinis:['1_1','en:1_1','bad','1_5']}), [[1,true],[0,false],[1,false],[1,false]]);
  assert.deepEqual(badge({completedMinis:['1_1','2_2','3_3','4_4'],diasPraticados:['2026-12-12','2026-12-12','2026-02-30','2026-12-14']}), [[1,true],[2,true],[3,true],[1,false]]);
  assert.deepEqual(badge({completedMinis:['fr:206_1','fr:206_2','fr:206_3','fr:206_4']}).at(-1), [4,true]);
});

test('medalhas reconhecem chaves antigas e atuais do francês como a mesma etapa', () => {
  const mixed = Object.freeze(['206_1','fr:206_2','206_3','fr:206_4','fr:206_1','206_4']);
  assert.deepEqual(starterBadges({completedMinis:mixed}).at(-1),
    {id:'first-lesson',title:'Primeira Aula',hint:'Conclua as quatro etapas de uma mesma lição.',icon:'emoji_events',current:4,goal:4,earned:true});
  const partial = starterBadges({completedMinis:['201_1','fr:201_1','242_1','fr:242_1']});
  assert.equal(partial.find(b=>b.id==='momentum').current,2);
  assert.equal(partial.find(b=>b.id==='first-lesson').current,1);
  assert.equal(starterBadges({completedMinis:['301_1','tr:301_1']}).find(b=>b.id==='momentum').current,2);
});
