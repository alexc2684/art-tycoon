'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const gallery = path.join(__dirname, '..', 'Content', 'Gallery');
const scripts = ['life-data.js', 'life-mind.js', 'life-business.js', 'life-social.js'];

function loadGame() {
  const context = { console, structuredClone, Math, Set, Array, Number, Object, JSON };
  context.window = context;
  for (const file of scripts) {
    vm.runInNewContext(fs.readFileSync(path.join(gallery, file), 'utf8'), context, { filename: file });
  }
  return context;
}
function fresh(B) {
  const s = B.init({});
  s.wall = [0, 4, null, null, null];
  return s;
}
function welcomeToClose(L, s, id = 0, work = 0, price = 3000) {
  return [
    L.turn(s, id, { action: 'greet' }),
    L.turn(s, id, { action: 'space' }),
    L.turn(s, id, { action: 'art', work, minutes: 20 }),
    L.turn(s, id, { action: 'proof', work }),
    L.turn(s, id, { action: 'offer', work, price }),
    L.turn(s, id, { action: 'close', work, price }),
  ];
}

const { BayData, HarborMind: M, LifeBusiness: B, LifeSocial: L } = loadGame();
assert.equal(BayData.buyers.length, 108);
assert.equal(Object.keys(BayData.minds).length, 108);
assert.equal(BayData.catalog.works.length, 96);
assert.equal(BayData.cast.length, 32);
assert.equal(typeof M.start, 'function');
assert.equal(typeof B.init, 'function');
assert.equal(typeof L.turn, 'function');

{
  const s = fresh(B);
  for (let id = 0; id < 108; id += 1) {
    const response = L.turn(s, id, { action: 'greet' });
    assert.ok(response && response.intent, `guest ${id} returned a response`);
    const q = L.get(s, id);
    assert.equal(q.id, undefined, 'get returns the documented relationship payload');
    assert.equal(q.met, true, `guest ${id} was marked met`);
    assert.ok(Number.isFinite(q.trust) && Number.isFinite(q.readiness));
  }
}
{
  const s = fresh(B);
  assert.equal(L.arrival(s), 0, 'Nia is the first possible customer');
  assert.equal(JSON.stringify(L.crowd(s, 'house0')), '[0]');
  assert.equal(JSON.stringify(L.crowd(s, 'house1')), '[5]');
  assert.equal(JSON.stringify(L.crowd(s, 'house2')), '[25]');
  assert.ok(L.crowd(s, 'fair').length <= 3);
  s.visitors = [{ id: 0 }];
  assert.ok(!L.crowd(s, 'town').includes(0));
}
{
  const s = fresh(B);
  const before = L.get(s, 0).readiness;
  const steps = welcomeToClose(L, s);
  assert.equal(steps[0].intent, 'listen');
  assert.ok(steps[2].intent === 'interested' || steps[2].intent === 'unconvinced');
  assert.equal(steps[4].intent, 'counter');
  assert.equal(steps[4].amount, 2650, 'offer produces a real lower counteroffer');
  assert.equal(steps[5].intent, 'accept');
  assert.ok(L.get(s, 0).readiness > before);
  const held = L.get(s, 0).readiness;
  L.turn(s, 0, { action: 'greet' });
  L.turn(s, 0, { action: 'greet' });
  assert.ok(L.get(s, 0).readiness <= held, 'repeated welcome clicks cannot pump readiness');
  assert.equal(s.social[0].memory.conversations.length, 0, 'turn does not write conversation memory');
  L.remember(s, 0, 'owner', 'I will send the condition note tomorrow.');
  assert.equal(s.social[0].memory.conversations.length, 1);
}
{
  const s = fresh(B);
  const steps = welcomeToClose(L, s);
  const price = steps[5].amount;
  assert.equal(L.canSell(s, 0, 0, price), true);
  assert.equal(B.book(s, 0, 0, price), true);
  assert.equal(s.volumes[0], 1);
  assert.equal(s.wall[0], null);
  assert.equal(L.sold(s, 0, 0, price), true);
  assert.equal(s.social[0].memory.purchases.at(-1).work, 0);
  assert.equal(s.social[0].annualUnits, 1);
  assert.equal(s.saleBook.at(-1).work, 0);
  assert.equal(s.cash, 1250 + price);
  assert.equal(L.sold(s, 0, 0, price), false);
  assert.equal(s.social[0].annualUnits, 1);
  assert.equal(s.gifts, undefined);
}
{
  const s = fresh(B);
  const steps = welcomeToClose(L, s);
  const price = steps[5].amount;
  assert.equal(L.canSell(s, 0, 0, price + 25), false);
  s.social[0].annualUnits = BayData.buyers[0].units;
  assert.equal(L.canSell(s, 0, 0, price), false);
  s.social[0].annualUnits = 0;
  s.volumes[0] = 1;
  assert.equal(L.canSell(s, 0, 0, price), false);
}
{
  const s = fresh(B);
  L.turn(s, 0, { action: 'greet' });
  const trust = L.get(s, 0).trust;
  L.turn(s, 0, { action: 'pressure', message: 'Decide now.' });
  assert.ok(L.get(s, 0).trust < trust);
  L.turn(s, 0, { action: 'pressure', message: 'Last chance.' });
  assert.ok(s.social[0].grudges.length > 0);
  const before = L.get(s, 0).readiness;
  L.turn(s, 0, { action: 'pressure' });
  assert.ok(L.get(s, 0).readiness <= before);
  L.turn(s, 0, { action: 'apologize' });
  assert.equal(s.gifts, undefined);
  assert.doesNotThrow(() => JSON.stringify(s));
}

{
  const s = fresh(B);
  s.wall[0] = 2;
  L.turn(s, 0, { action:'greet' });
  assert.equal(L.turn(s, 0, { action:'art', work:2 }).intent,'unconvinced');
  assert(L.canArrange(s,0,2));
  L.turn(s, 0, { action:'studio', work:2 });
  assert.equal(s.social[0].interest[2],undefined);
  const next = B.init(JSON.parse(JSON.stringify(s)));
  B.sleep(next); L.morning(next); L.morning(next);
  assert.equal(next.social[0].memory.experiences.length,1);
  assert.equal(next.queue.length,1);
  assert.equal(L.focus(next,0),2);
  assert(!L.canArrange(next,0,2));
  assert.equal(L.turn(next,0,{action:'art',work:2}).intent,'interested');
  assert.equal(next.saleBook.length,0);
}
{
  const s = fresh(B);
  L.turn(s,0,{action:'greet'});
  L.turn(s,0,{action:'promise',work:0});
  for(let i=0;i<4;i++){if(s.pending)B.resolve(s,'1');B.sleep(s);L.morning(s)}
  assert.equal(s.social[0].grudges[0].reason,'Missed a promise');
  L.turn(s,0,{action:'apologize'});
  assert.equal(s.social[0].grudges.length,0);
  const low = fresh(B);
  assert.equal(welcomeToClose(L,low,0,0,2525)[4].intent,'accept');
  assert.equal(L.canSell(low,0,0,2525),true);
}

console.log('life-social.cjs passed for 108 guests, crowding, negotiation, pressure, promises, studio visits, stock, annual limits, memory and settlement');

// Run the currently shipped Alder Cove dialogue, including the reply controls.
require('./life-scenes.cjs');
