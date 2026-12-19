const test = require('node:test');
const assert = require('node:assert/strict');
const { createFlight, flap, step, regionOf, X, FLOOR, GATE_W, STEP } = require('../assets/js/pages/capy-bird.js');

test('Capy Bird: classic score and XP are emitted once per passed portal', () => {
  const f = createFlight(false, () => .5);
  f.untilGate = 1000;
  f.score = 4;
  f.gates = [{x:X-GATE_W-14+0.5,top:130,bottom:305,passed:false}];
  assert.deepEqual(step(f,STEP), [{type:'point',score:5},{type:'xp',amount:10}]);
  assert.deepEqual(step(f,STEP), []);
  assert.equal(regionOf(f.score),1);
  assert.equal(regionOf(12),2);
});

test('Capy Bird: contact with either portal lip crashes and can never score', () => {
  for (const y of [106,338]) {
    const f = createFlight();
    f.y = y;
    f.gates = [{x:X-10,top:112,bottom:330,passed:false}];
    assert.deepEqual(step(f,STEP),[{type:'end'}]);
    assert.deepEqual(step(f,STEP),[]);
    assert.equal(f.score,0);
  }
});

test('Capy Bird: training is slower, wider and awards no XP', () => {
  const regular = createFlight(false, () => .5), practice = createFlight(true, () => .5);
  regular.untilGate = practice.untilGate = 0;
  flap(regular); flap(practice);
  assert.ok(regular.vy < practice.vy);
  step(regular,STEP); step(practice,STEP);
  for (const f of [regular,practice]) assert.equal(f.gates.length,1);
  assert.ok(practice.gates[0].bottom-practice.gates[0].top > regular.gates[0].bottom-regular.gates[0].top);
  assert.ok(practice.distance < regular.distance);
  practice.score=4; practice.gates[0].x=X-GATE_W-20;
  assert.deepEqual(step(practice,STEP),[{type:'point',score:5}]);
  practice.y=FLOOR;
  assert.deepEqual(step(practice,STEP),[{type:'end'}]);
});

test('Capy Bird: fixed steps are stable and the ordinary route is playable', () => {
  const f = createFlight(false, () => .5);
  flap(f);
  const got = [];
  for (let i=0;i<120*120 && f.score<20 && !f.dead;i++) {
    if (f.y > 236 && f.vy > 0) flap(f);
    got.push(...step(f,STEP));
  }
  assert.equal(f.score,20);
  assert.deepEqual(got.filter(e=>e.type==='xp').map(e=>e.amount),[10,20,30]);
  assert.equal(f.dead,false);
});
