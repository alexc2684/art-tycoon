
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['cast','ensemble','voices','neighbors','block','sim','cameos','backstories','negotiation','encounters','conversation','campaign']
 .map(f=>fs.readFileSync('Content/Gallery/'+f+'.js','utf8')).join('\n');
function tests(){
 const base=(mode=1)=>startGame(mode,'Studio',[0,2,4,6,1]);
 const save=g=>loadCampaign(JSON.parse(JSON.stringify(g)));
 const letter=(s,id)=>{send(s,{type:'collector',w:id,buyer:whoBuys[3],amount:works[id].price});return s.inbox[0]};
 const go=s=>{switchDoor(s);listen(s,0,'art');return s.visitors[0]};
 for(const first of ['walk','mail','hold','staff']){
  let s=base();if(first==='staff')hire(s,1);
  const v=go(s),m=letter(s,0),competing=letter(s,0);
  const spectator={...v,id:2,place:1,kind:'offer',bid:2500,focus:0};s.visitors.push(spectator);
  s.contacts[3].social={bond:2,wish:0};
  if(first==='walk')assert.equal(pitch(s,0,0,0)[0],'Sold');
  if(first==='mail')assert(closeDeal(s,m));
  if(first==='hold'){
   Object.assign(v,{kind:'hold',focus:0,bid:3200});assert(promiseVisit(s,v));
   assert(!closeDeal(s,m));assert(!cashOut(s,spectator,0,2500));assert(!hangWork(s,0,3));
   assert(hangWork(s,0,2));assert(promisedPiece(s,0));
   s=save(s);advanceDay(s);assert.equal(s.sold,0);advanceDay(s);assert.equal(s.sold,1);
  }
  if(first==='staff'){s.visitors=[v];v.ttl=1;advanceDay(s);assert.equal(s.staffSales,1)}
  assert.equal(s.sold,1);const paid=s.cash;
  assert(!s.wall.includes(0));assert.equal(s.wall.filter(x=>x===null).length,1);
  assert(!unlocked(s).some(w=>w.id===0));assert(!dealNow(s,competing));
  assert(!recordSale(s,0,99999,'Buyer',true));assert(!closeDeal(s,m));assert(!cashOut(s,spectator,0,2500));
  assert(!hangWork(s,2,0));assert.equal(s.cash,paid);assert.equal(s.saleBook.length,1);
  assert.equal(s.contacts[3].social.wish,undefined);
  const restored=save(s);assert.deepEqual(restored.wall,s.wall);
  assert(hangWork(restored,restored.wall.indexOf(null),3));
  assert(!restored.wall.includes(null));assert.equal(new Set(restored.wall).size,5);
  assert.equal(artistStats(restored,0).sold,1);
 }
 const legacy=base();delete legacy.originals;delete legacy.activity;
 legacy.volumes[0]=2;legacy.sold=2;legacy.cash=21400;legacy.contacts[0].bought=[0];
 legacy.saleBook=[{id:0,edition:2,price:3400,share:50,buyer:'Former buyer',month:1,day:1}];
 const old=letter(legacy,0);const restored=save(legacy);
 assert.equal(restored.cash,21400);assert.equal(restored.sold,2);assert.equal(restored.wall[0],null);
 assert(!closeDeal(restored,restored.inbox[0]));assert(!hangWork(restored,0,0));assert(restored.inbox[0].done);
 const bare=base();for(const id of [...bare.wall])assert(recordSale(bare,id,works[id].price,'Buyer',true));
 assert.equal(order(bare,'collector'),false);switchDoor(bare);assert(!bare.visitors.length);assert.equal(catPick(bare),null);
 for(let month=1;month<=12;month++){bare.month=month;assert(!assignment(bare)[2](bare));assert(!submitShow(bare))}
 assert.equal(onView(bare).length,0);assert(hangWork(bare,0,unlocked(bare)[0].id));arrive(bare);assert(bare.visitors.length===1);
 const shop=base(),i=24;visitShop(shop,'cafe');meetNeighbor(shop,i);replyToNeighbor(shop,i,0);followConversation(shop,i);askAboutArt(shop,i);
 assert(!postcard(shop,i,4));assert(!postcard(shop,i,0));assert(!postcard(save(shop),i,0));
 const noAsk=base();switchDoor(noAsk);assert.equal(pitch(noAsk,0,0,0)[0],'Too soon');assert(!noAsk.sold);
 const b=base(2);b.pointer=1;switchDoor(b);listen(b,1);
 assert.equal(pitch(b,1,2,1)[0],'A second visit');assert(!invite(b,1));advanceDay(b);advanceDay(b);
 assert(invite(b,1));listen(b,1);assert.equal(pitch(b,1,2,1)[0],'Sold');assert.equal(b.volumes[2],1);
 console.log('PASS single-sale checks for competing buyers, held works, Omar, mail, blank walls, earlier receipts, postcards and return visits.');
}
// Reproduce a click-through player and a player who reads clues under the
// same seeds. Neither has access to extra money, cheap replacements or free time.
function strategy(read,seed,mode=1){
 let t=seed;Math.random=()=>{t=(Math.imul(1664525,t)+1013904223)>>>0;return t/4294967296};
 const s=startGame(mode,'Test',[0,2,4,6,1]);
 function fill(){
   for(const slot of [0,1,2,3,4]){
    if(s.wall[slot]!==null)continue;
    const w=reserveStock(s)[0];if(w)hangWork(s,slot,w.id);
   }
 }
 for(let month=1;month<=12;month++){
  choose(s,1);
  const eligible=artists.findIndex((a,i)=>!s.roster.includes(i));
  if(eligible!==-1&&attend(s)){
    // Both strategies sign the same fair artist to isolate the sales choices.
    signArtist(s,eligible,true);
    leaveVenue(s)
  }
  fill();switchDoor(s);
  while(s.day<30){
   for(const v of [...s.visitors]){
    if(v.kind==='browse'){
     listen(s,v.id,'pace');
     const pool=onView(s).filter(id=>saleable(s,id));
     const id=read?pool.find(id=>compatible(s,v.id,works[id])):pool[0];
     if(id!==undefined)pitch(s,v.id,id,read?people[v.id].style:0);
     else finishVisit(s,v,'passed');
    }else if(v.kind==='hold'||v.kind==='favor'){if(!promiseVisit(s,v))finishVisit(s,v,'passed')}
    else if(v.kind==='offer')cashOut(s,v,v.focus,v.bid);
    else finishVisit(s,v,'passed');
    fill();
   }
   for(const m of [...s.inbox])if(dealNow(s,m))closeDeal(s,m);
   fill();advanceDay(s);
  }
  settle(s);
  assert.equal(s.sold,new Set(s.saleBook.map(e=>e.id)).size);
  if(s.state==='bankrupt'||month===12)break;
  nextMonth(s);
 }
 return {sales:s.sold,failed:s.state==='bankrupt',months:s.history.length,premier:s.state==='premier'};
}
function compare(){
 const runs=40,results=[];
 for(const read of [false,true]){
  const r=Array.from({length:runs},(_,i)=>strategy(read,i+1));
  const mean=k=>total(r.map(x=>Number(x[k])))/runs;
  results.push({meanSales:mean('sales'),failed:r.filter(x=>x.failed).length,meanMonths:mean('months'),premier:r.filter(x=>x.premier).length});
 }
 console.log('Standard, 40 campaigns each, first-button policy / informed policy',JSON.stringify(results));
 assert(results[0].meanSales<results[1].meanSales*.7);assert(results[0].premier<=2);assert(results[1].premier>=20);
}
vm.runInNewContext(code+`\n;(${tests.toString()})();\n${strategy.toString()}\n;(${compare.toString()})();`,{assert,console});
