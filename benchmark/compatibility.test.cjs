// Verify the real transaction path on an isolated save. No production I/O.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const mind=require('./mind.cjs');
const code=['cast','ensemble','voices','neighbors','block','sim','cameos','backstories','negotiation','encounters','conversation','campaign']
  .map(f=>fs.readFileSync(path.join(__dirname,'../Content/Gallery',f+'.js'),'utf8')).join('\n');
function checks(){
 for(const [i,p] of people.entries()){
   for(const k of ['name','job','likes','cap'])assert.equal(JSON.stringify(mind.cast[i][k]),JSON.stringify(p[k]));
 }
 assert.equal(works.length,96);
 for(const [id,w] of works.entries())assert.equal(JSON.stringify([w.name,w.price,w.a,w.medium]),JSON.stringify(mind.catalog.works[id]));
 const seed=startGame(1,'Isolated test',[0,2,4,6,1]);
 const onOffer=(g,i)=>onView(g).filter(id=>saleable(g,id)&&compatible(g,i,works[id]));
 const nia=0,work=0;
 let state=mind.start(nia);
 for(const event of [{welcome:true},{work,detail:true,space:true},{work,proof:true,price:3400},{work,price:3050,close:true}]){
   state=mind.advance(state,{...event,day:1,stock:onOffer(seed,nia)});
 }
 assert.equal(state.decision.intent,'accept');
 const proposal={work,day:1,price:state.decision.amount};
 const confirm=(g,offer)=>mind.settle(state,{...offer,stock:onOffer(g,nia)});
 assert(!confirm(seed,{...proposal,price:3801}));
 const held=JSON.parse(JSON.stringify(seed));
 held.followups.push({kind:'hold',w:work,i:1,amount:2900,due:3});assert(!confirm(held,proposal));
 const closed=JSON.parse(JSON.stringify(seed));closed.contacts[nia].lost=true;
 const g=JSON.parse(JSON.stringify(seed));switchDoor(g);
 assert(confirm(g,proposal));const before=g.cash;
 assert(cashOut(g,g.visitors[0],work,proposal.price));
 assert.equal(g.cash,before+galleryCut(g,works[work],proposal.price));assert.equal(g.sold,1);
 assert(!confirm(g,proposal));assert(!saleable(g,work));assert(!onOffer(g,2).includes(work));
 assert(!recordSale(g,work,proposal.price,'Second purchaser',true,1));
 assert.equal(g.sold,1);assert.equal(seed.sold,0);assert.equal(seed.cash,18000);
 assert(!recordSale(closed,work,proposal.price,'Lost contact',true,nia));
 console.log('Catalogue and 28 legacy profiles match. Simulated Nia sale passed through cashOut, ledger split, hold check and unique-work retirement.');
}
vm.runInNewContext(code+'\n;('+checks.toString()+')()',{assert,mind,console});
