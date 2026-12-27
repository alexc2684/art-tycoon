import '../sandboxes/gallery-row/QA/mock-only.cjs';
// Run the same visitor clock and business logic with an automated dealer.
// The test uses the simulation only. The dealer can see compatibility scores.
import assert from 'node:assert/strict';
import {Career} from '../sandboxes/gallery-row/World/quarry/career.js';
import {ARTISTS,PEOPLE} from '../sandboxes/gallery-row/World/quarry/content.js';

const records=[];
for(let seed=1;seed<=24;seed++){
 let g=new Career(seed,{startingCash:0}),bytes=0;
 const greet=id=>{
  g.greet(id);
  for(const n of g.nodes(id))g.ask(id,n.id);
 };
 for(let day=1;day<=60;day++){
  const s=g.s,met=new Set();
  assert.equal(s.day,day);
  function replenish(){
   for(const id of ARTISTS){
    if(met.has(id)||!g.place(id))continue;
    greet(id);met.add(id);
    if(!g.studio(id))continue;
    for(const k of g.stock(id))assert(g.acquire(k,'consignment'));
    if(g.canRepresent(id))assert(g.represent(id));
    const a=s.people[id].career;
    if(a.pending)g.promise(id,true);
    if(a.contract&&day%3===0){
     if(!g.promote(id,'window'))g.promote(id,'press');
    }
   }
   for(let slot=0;slot<3;slot++)if(!s.wall[slot]){
    const k=g.inventory().find(k=>!s.wall.includes(k));
    if(k)assert(g.hang(k,slot));
   }
  }
  replenish();assert(g.open());
  const sessions=new Set();
  while(s.open){
   g.advance(5);replenish();
   const v=s.visit;
   if(!v?.observed||sessions.has(v))continue;
   sessions.add(v);
   const id=v.id;
   greet(id);
   const pitch=PEOPLE[id].taste.pitch;
   const stock=g.inventory().filter(k=>g.canOffer(k,id)&&g.evaluate(id,k,pitch).affordable);
   stock.sort((a,b)=>g.evaluate(id,b,pitch).score-g.evaluate(id,a,pitch).score);
   const target=v.held||stock[0];if(!target)continue;
   const offer=g.recommend(id,target,pitch);
   if(offer.kind==='buy')assert(g.negotiate(id,'full'));
   if(offer.kind==='counter')assert(g.negotiate(id,'counter'));
   if(offer.kind==='hold')g.negotiate(id,'reserve');
  }
  g.tomorrow();
  const snapshot=g.snapshot();bytes=Math.max(bytes,Buffer.byteLength(snapshot));
  g=new Career().restore(snapshot);assert.equal(g.snapshot(),snapshot);
 }
 const sales=g.s.ledger.filter(x=>x.type==='Sale');
 assert.equal(new Set(sales.map(x=>x.work)).size,sales.length);
 assert(g.s.cash>0,'Could not recover from zero cash');
 assert(sales.some(x=>x.day>45),'No placements after day 45');
 records.push({seed,cash:g.s.cash,days:60,peakBytes:bytes,sales:sales.length,editions:sales.filter(x=>x.work.includes('~')).length,
  lastSale:sales.at(-1).day,transactions:g.s.ledger.length});
}
const sum=field=>records.reduce((a,r)=>a+r[field],0);
console.log(JSON.stringify({runs:records.length,daysAndRestores:sum('days'),sales:sum('sales'),editions:sum('editions'),
 transactions:sum('transactions'),earliestLastSale:Math.min(...records.map(r=>r.lastSale)),
 largestSave:Math.max(...records.map(r=>r.peakBytes)),records},null,2));
