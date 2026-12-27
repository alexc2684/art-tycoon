import './mock-only.cjs';
import assert from 'node:assert/strict';
import {Career} from '../World/quarry/career.js';
import {COLLECTORS,ARTISTS,PEOPLE} from '../World/quarry/content.js';
import {collection} from '../World/quarry/collections.js';
import {Journal,choosePage,esc} from '../World/quarry/book.js';

// Each buyer gets a fresh gallery. Use regular prices and pitches so a
// completed story requires three obtainable works even on Julia's budget.
const selections={
 bob:['boat','moon','headland'],stella:['platform','jade','neon'],
 ethan:['ridge','moon','headland'],andy:['bowl','radish','peonies'],
 julia:['neon','peonies','yellow'],sam:['fox','ridge','moon'],
 nia:['lamps','jade','bay'],teo:['yellow','neon','lamps']
};
const page=(g,route)=>choosePage(new Journal(g),route);
const completions=g=>g.s.events.filter(e=>e.type==='CollectionCompleted').length;
const gifts=new Set(),notes=new Set();
for(const id of COLLECTORS){
 let g=new Career(1);
 const speak=who=>{
  g.greet(who);
  for(const n of g.nodes(who))g.ask(who,n.id);
 };
 for(const artist of ARTISTS){
  speak(artist);assert(g.studio(artist));
  for(const k of g.stock(artist))assert(g.acquire(k,'consignment'));
 }
 assert.equal(collection(g,id).count,0);
 for(const [i,k] of selections[id].entries()){
  assert(g.open());
  if(g.s.visit?.id!==id){g.endVisit();assert(g.startVisit(id))}
  speak(id);
  const pitch=PEOPLE[id].taste.pitch;
  let offer=g.recommend(id,k,pitch);
  if(id==='bob'&&i===2){
   assert(g.negotiate(id,'reserve'));
   assert(!g.settle(id,k,offer.asking,'Walk-in'));
   g=new Career().restore(g.snapshot());
   g.tomorrow();assert(g.open());assert.equal(g.s.visit.held,k);
   offer=g.recommend(id,k,pitch);
  }
  const before=collection(g,id);
  assert.equal(before.count,i);assert(!before.complete);
  assert(!before.gift&&!before.description);
  page(g,'pin:'+id);assert(!g.s.pinnedGift);
  const oldEntry=page(g,'entry:'+id).body;
  const cash=g.s.cash;
  const receipt=page(g,'deal:'+id+':'+(offer.kind==='counter'?'counter':'full'));
  const state=collection(g,id),frame=state.frames[i];
  assert.equal(state.count,i+1,id+' purchase of '+k);
  assert.equal(state.complete,i===2);
  assert.equal(completions(g),Number(i===2));
  assert.equal(frame.stage,i+1);
  assert.equal(frame.work,k);
  assert.equal(frame.day,g.s.day);
  assert(frame.quote&&!frame.quote.includes('undefined'));notes.add(frame.quote);
  assert(!oldEntry.includes(esc(frame.quote)));
  assert(receipt.body.includes(esc(frame.quote)));
  assert(receipt.body.includes('data-career="inspect:'+k+'"'));
  assert(page(g,'journal:post').body.includes(esc(frame.quote)));
  const route='view:'+k+':journal:'+id;
  assert(page(g,'entry:'+id).body.includes('data-career="'+route+'"'));
  const detail=page(g,route);
  assert.equal(detail.back,'entry:'+id);
  assert(detail.body.includes(esc(frame.quote)));
  const sale=g.s.people[id].buys[i];
  assert.equal(frame.amount,sale.amount);
  assert.equal(g.s.cash,cash+sale.amount-sale.fee);
  assert.equal(g.s.art[k].owner,id);
  assert(!g.negotiate(id,'full'));assert(!g.settle(id,k,sale.amount,'Walk-in'));
  if(i===2){
   assert(state.gift&&state.description);gifts.add(state.gift);
   assert(!oldEntry.includes(esc(state.gift)));
   const shelf=page(g,'journal:keepsakes').body;
   assert(shelf.includes(esc(state.gift))&&shelf.includes('<svg'));
   assert(page(g,'journal:post').body.includes(esc(state.gift)));
   page(g,'pin:'+id);assert.equal(g.s.pinnedGift,id);
  }
  const raw=g.snapshot();
  g=new Career().restore(raw);assert.equal(g.snapshot(),raw);
  assert.deepEqual(collection(g,id),state);
  if(i<2)g.tomorrow();
 }
 assert.equal(g.s.pinnedGift,id);
 page(g,'pin:'+id);assert(!g.s.pinnedGift);
}
assert.equal(gifts.size,COLLECTORS.length);
assert.equal(notes.size,COLLECTORS.length*3);

// A fourth sale still settles, while the story and keepsake remain unchanged.
// A legacy file may have no gift field, event history or recent letters.
const game=new Career(42);
for(const k of ['moon','bay','boat'])assert(game.settle('stella',k,game.s.art[k].price,'Walk-in'));
const completed=collection(game,'stella');
assert(completed.complete);
const returning=new Career().restore(game.snapshot());
returning.tomorrow();
returning.greet('kit');assert(returning.studio('kit'));
assert(returning.acquire('platform','consignment'));
assert(returning.open());returning.endVisit();assert(returning.startVisit('stella'));
returning.greet('stella');
let offer=returning.recommend('stella','platform','market');
if(offer.kind==='hold'){
 assert(returning.negotiate('stella','reserve'));
 returning.tomorrow();assert(returning.open());assert.equal(returning.s.visit.held,'platform');
 offer=returning.recommend('stella','platform','market');
}
assert.equal(offer.kind,'buy');
assert.match(offer.reason,/neighbors/);
assert(returning.negotiate('stella','full'));
assert.deepEqual(collection(returning,'stella'),completed);
assert.match(returning.s.letters.at(-1).body,/as a gift/);
assert.equal(completions(returning),1);
assert(game.settle('stella','fruit',game.s.art.fruit.price,'Walk-in'));
assert.equal(game.s.people.stella.buys.length,4);
assert.deepEqual(collection(game,'stella'),completed);
assert.equal(completions(game),1);
const legacy=JSON.parse(game.snapshot());
delete legacy.pinnedGift;legacy.events=[];legacy.letters=[];legacy.unread=0;
const restored=new Career().restore(JSON.stringify(legacy));
assert.deepEqual(collection(restored,'stella'),completed);
assert.deepEqual(restored.s.ledger,legacy.ledger);
assert.equal(completions(restored),0);
assert(page(restored,'journal:keepsakes').body.includes(esc(completed.gift)));
const intact=restored.snapshot();
assert.throws(()=>restored.restore(JSON.stringify({...legacy,pinnedGift:'bob'})));
assert.equal(restored.snapshot(),intact);

// A signed edition keeps its own ID across reloads, separate from the original.
game.greet('ruby');assert(game.studio('ruby'));
for(let n=0;n<26;n++)game.tomorrow();
for(const k of game.stock('ruby')){
 assert(game.acquire(k,'consignment'));
 assert(game.settle('stella',k,game.s.art[k].price,'Walk-in'));
}
for(let n=0;n<10;n++)game.tomorrow();
const print=game.stock('ruby')[0];
assert(print.includes('~'));assert(game.acquire(print,'consignment'));
assert(game.settle('bob',print,game.s.art[print].price,'Walk-in'));
game.restore(game.snapshot());
assert.equal(collection(game,'bob').frames[0].work,print);
assert.deepEqual(collection(game,'stella'),completed);
console.log('PASS',notes.size,'collection milestones,',gifts.size,'keepsakes, reservations, prints, repeat sales and existing saves');
