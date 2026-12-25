'use strict';

const assert = require('node:assert/strict');
const { start, advance, remember, settle, cast, catalog, minds } = require('./mind.cjs');
const plans = require('./plans.cjs');

const stock = catalog.works.map((_, i) => i);
const visit = (state, event) => advance(state, { day: 1, place: 'gallery', stock, ...event });

// Every catalog persona has a stable seed and a complete, independently cloneable state.
assert.equal(cast.length, 108);
assert.deepEqual(cast.map(p => p.id), Array.from({ length: 108 }, (_, i) => i));
for (const p of cast) {
  assert.ok(minds[p.id], `missing deterministic seed for ${p.id}`);
  assert.notStrictEqual(start(p.id), start(p.id));
  assert.deepEqual(start(p.id), start(p.id), `start is not deterministic for ${p.id}`);
  const s = start(p.id);
  assert.equal(s.id, p.id);
  assert.ok(Number.isInteger(minds[p.id].peer) && minds[p.id].peer >= 0 && minds[p.id].peer < 108);
  assert.equal(s.relationships[minds[p.id].peer].history, minds[p.id].tie);
  assert.deepEqual(s.memory, { visits: [], promises: {}, purchases: [], experiences: [], conversations: [] });
}

// Dates are monotonic; elapsed days create visits and a future visit estimate.
assert.throws(() => advance(start(0), { day: -1 }), /Invalid visit date/);
let dated = advance(start(0), { day: 1, place: 'gallery' });
dated = advance(dated, { day: 4, place: 'fair' });
assert.equal(dated.day, 4);
assert.deepEqual(dated.memory.visits, [{ day: 1, place: 'gallery' }, { day: 4, place: 'fair' }]);
assert.ok(dated.nextVisit > dated.day);
assert.throws(() => advance(dated, { day: 3 }), /Invalid visit date/);

// Promise bookkeeping distinguishes a kept promise from a broken one.
let promised = visit(start(0), { promise: 'dimensions' });
const trustBefore = promised.relationships.owner.trust;
promised = visit(promised, { delivered: 'dimensions' });
assert.equal(promised.memory.promises.dimensions.status, 'kept');
assert.ok(promised.relationships.owner.trust > trustBefore);
let broken = visit(start(0), { promise: 'dimensions' });
const brokenTrust = broken.relationships.owner.trust;
broken = visit(broken, { broken: 'dimensions' });
assert.equal(broken.memory.promises.dimensions.status, 'broken');
assert.ok(broken.relationships.owner.trust < brokenTrust);
assert.ok(broken.emotion.frustration > start(0).emotion.frustration);

// Conversations survive JSON save/resume and are bounded to the documented twelve entries.
let remembered = start(0);
for (let i = 0; i < 14; i++) remembered = remember(remembered, 'owner', `reply ${i}`);
assert.equal(remembered.memory.conversations.length, 12);
assert.equal(remembered.memory.conversations[0].reply, 'reply 2');
remembered = JSON.parse(JSON.stringify(remembered));
remembered = advance(remembered, { day: 1, stock });
assert.equal(remembered.memory.conversations.length, 12);

// A peer demonstration creates interest in an initially disliked work; repeating it is boredom.
const peerId = minds[0].peer;
const disliked = catalog.works.findIndex(w => !cast[0].likes.includes(w[2]) && w[1] <= cast[0].cap);
let peerState = advance(start(0), { day: 1, stock, work: disliked, peer: peerId, experience: 'studio demonstration', detail: true });
assert.equal(peerState.memory.experiences.length, 1);
assert.ok(peerState.interest[disliked] > 0);
assert.ok(peerState.relationships[peerId].familiarity > start(0).relationships[peerId].familiarity);
const interest = peerState.interest[disliked];
peerState = advance(peerState, { day: 1, stock, work: disliked, peer: peerId, experience: 'same demonstration', detail: true });
assert.equal(peerState.interest[disliked], interest);
assert.ok(peerState.emotion.boredom > start(0).emotion.boredom);
assert.throws(() => advance(start(0), { day: 1, stock, work: disliked, peer: 0, experience: 'bad connection' }), /Unknown connection/);

// Guided plans exercise willingness gains and the pressure/boundary rejection path.
assert.equal(plans.nia.steps.at(-1).decision.intent, 'accept');
assert.ok(plans.nia.steps[3].readiness > plans.nia.steps[1].readiness);
assert.ok(plans.pressure.steps.at(-1).decision.intent === 'decline');
assert.ok(plans.pressure.steps.at(-1).owner.trust < plans.nia.steps.at(-1).owner.trust);
let pressure = visit(start(0), { welcome: true, work: 0, detail: true });
const pressureReadiness = pressure.readiness;
pressure = visit(pressure, { work: 0, boundary: true, price: 3400 });
assert.equal(pressure.decision.intent, 'decline');
assert.ok(pressure.readiness < pressureReadiness);
assert.ok(pressure.emotion.frustration > start(0).emotion.frustration);

// Only an exact accepted decision can settle; altered, unavailable, over-budget, or duplicate transactions fail.
let sale = start(0);
sale = visit(sale, { welcome: true });
sale = visit(sale, { work: 0, detail: true });
sale = visit(sale, { work: 0, proof: true, price: 3400 });
sale = visit(sale, { work: 0, price: 3050, close: true });
assert.equal(sale.decision.intent, 'accept');
const accepted = sale.decision.amount;
const valid = { work: 0, price: accepted, stock, day: sale.day };
assert.ok(settle(sale, valid));
assert.equal(settle(sale, { ...valid, price: accepted + 25 }), null);
assert.equal(settle(sale, { ...valid, day: sale.day + 1 }), null);
assert.equal(settle(sale, { ...valid, stock: [1, 2, 3] }), null);
assert.equal(settle(sale, { ...valid, work: 1 }), null);
assert.equal(settle(sale, { ...valid, price: 0 }), null);
const purchased = settle(sale, valid);
assert.equal(settle(purchased, valid), null);

// Annual unit limits block repeated sales, then reset at the next year boundary.
let capped = start(0);
capped.annualUnits = cast[0].units;
capped.decision = { intent: 'accept', work: 0, amount: 3400 };
assert.equal(settle(capped, { work: 0, price: 3400, stock, day: 0 }), null);
let rollover = start(0);
rollover.day = 359;
rollover.year = 1;
rollover.annualUnits = 1;
rollover = advance(rollover, { day: 361, stock });
assert.equal(rollover.year, 2);
assert.equal(rollover.annualUnits, 0);

// Plans deliberately contain four equal cohorts and all 108 buyer scenarios remain deterministic.
const buyers = Object.entries(plans).filter(([key]) => /^buyer\d+$/.test(key)).map(([, value]) => value);
assert.equal(buyers.length, 108);
const cohorts = Object.fromEntries(['fulfilled', 'gone', 'over', 'broken'].map(k => [k, 0]));
for (const result of buyers) {
  assert.equal(result.steps.length, 4);
  assert.equal(result.steps[0].decision.intent, 'unconvinced');
  assert.equal(result.steps[1].decision.fit, true);
  cohorts[result.variant]++;
  const again = require('./plans.cjs')[`buyer${result.id}`];
  assert.deepEqual(result, again);
}
assert.deepEqual(cohorts, { fulfilled: 27, gone: 27, over: 27, broken: 27 });
assert.ok(buyers.filter(x => x.variant === 'fulfilled').every(x => x.steps.at(-1).decision.intent === 'accept'));
assert.ok(buyers.filter(x => x.variant === 'gone').every(x => x.steps.at(-1).decision.intent === 'unavailable'));
assert.ok(buyers.filter(x => x.variant === 'over').every(x => x.steps.at(-1).decision.intent === 'over_budget'));

console.log('mind.test.cjs: all deterministic profile, state, eligibility, persuasion, memory, and transaction checks passed');
