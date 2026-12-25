const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['cast','ensemble','sim','voices','neighbors','block','cameos','backstories','negotiation','encounters','conversation','campaign'].map(f=>fs.readFileSync('Content/Gallery/'+f+'.js','utf8')).join('\n');
function check(){
 const base=()=>startGame(1,'Testing',[0,2,4,6,1]),day=s=>advanceDay(s);
 const first=base();reputation(first,12);const letter=first.inbox[0];assert.equal(letter.a,4);
 assert(counterArtist(first,letter,0,45));assert.equal(letter.status,'Counteroffer');assert.equal(first.cash,18000);
 assert(counterArtist(first,letter,600,60));assert.equal(letter.status,'Agreed');
 assert(closeDeal(first,letter));assert(!closeDeal(first,letter));assert.equal(first.cash,17400);
 const work=works[8];recordSale(first,8,work.price,'Buyer',true);
 assert.equal(first.cash,17400+work.price*.4);assert.equal(studioRate(first,4),60);assert.equal(first.saleBook.at(-1).share,60);
 const c=base();reputation(c,12);assert(declineOffer(c,c.inbox[0]));assert(!closeDeal(c,c.inbox[0]));assert.equal(c.cash,18000);
 assert(signArtist(c,4,true));assert.equal(studioRate(c,4),50);
 const low=base();low.cash=95;reputation(low,12);assert(!closeDeal(low,low.inbox[0]));assert.equal(low.cash,95);
 const m=base();order(m,'collector');let msg=m.inbox[0];assert(counterBuyer(m,msg,msg.amount+1));assert(!counterBuyer(m,msg,5000));assert(closeDeal(m,msg));assert(!closeDeal(m,msg));assert.equal(m.sold,1);
 order(m,'advisor');msg=m.inbox[0];assert(counterBuyer(m,msg,24000));assert(msg.done&&!mailSale(m,msg));
 const setup=kind=>{
  const g=base();g.arrivals=3;g.open=true;g.kinds=[kind];g.contacts[0].seen=1;g.contacts[0].known=true;g.contacts[0].topics=['pace','art'];
  const v=plannedVisit(g,0,0,true);assert.equal(v.kind,kind);return [g,v];
 };
 for(const kind of ['offer','hold','favor','hunt','pair','browse']){
   const [s,v]=setup(kind);let fresh=loadCampaign(JSON.parse(JSON.stringify(s)));
   assert.equal(introFor(s,v),introFor(fresh,fresh.visitors[0]));
   if(kind==='hold'){
    assert(promiseVisit(s,v));assert(!promiseVisit(s,v));day(s);assert.equal(s.sold,0);day(s);assert.equal(s.sold,1);day(s);assert.equal(s.sold,1);
    const [broken,h]=setup(kind);promiseVisit(broken,h);cancelHold(broken,h.focus);day(broken);day(broken);assert.equal(broken.sold,0);assert.equal(broken.contacts[0].last.status,'broke');
   }else if(kind==='favor'){
    s.day=30;assert(promiseVisit(s,v));assert(choose(s,1));settle(s);nextMonth(s);day(s);assert(s.inbox.some(t=>t.body===cameos[0].later));
   }else if(kind==='hunt'){assert(!readyHang(s,v));s.wall[0]=v.focus;assert(readyHang(s,v))}
   else if(kind==='offer'){assert.equal(bidBack(s,v,v.ceiling+1),'reply');assert.equal(v.bid,v.ceiling);assert(!bidBack(s,v,v.bid+1))}
   else if(kind==='pair'){s.wall=[v.focus,v.mate,2,6,7];assert(readyHang(s,v));s.wall=[v.focus,2,v.mate,6,7];assert(!readyHang(s,v))}
   else {assert(thinkAgain(s,{...v,ttl:3}));assert.notEqual(newReply({...v,topic:'art'}),buyerVoices[0].art)}
 }
 const kinds=new Set();
 for(let run=0;run<15;run++){
  const s=base();switchDoor(s);
  for(let j=0;j<180;j++){
    const v=s.visitors[0];kinds.add(v.kind);
    assert(v.focus!==undefined);assert(v.kind!=='hunt'||!s.wall.includes(v.focus));
    if(v.kind==='offer'||v.kind==='hold')assert(v.bid<=v.ceiling&&v.ceiling<=people[v.id].cap);
    if(v.kind==='browse')listen(s,v.id,v.turn%2?'pace':'art');finishVisit(s,v,'passed');s.until=0;arrive(s)
  }
 }
 assert.equal(kinds.size,6);assert.equal(cameos.length,people.length);
 console.log('Checked Dalia, offer lifecycles, alternate contracts, 2,700 mixed visits, holds, favors, callbacks and save continuity.');
}
vm.runInNewContext(code+'\n;('+check.toString()+')()',{assert,console});
