
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['cast','ensemble','voices','neighbors','block','sim','cameos','backstories','negotiation','encounters','conversation','campaign'].map(f=>fs.readFileSync(`Content/Gallery/${f}.js`,'utf8')).join('\n');
function checks(){
 const base=()=>startGame(1,'Test',[0,2,4,6,1]),days=(s,n)=>{for(let d=0;d<n;d++)advanceDay(s)};
 assert.equal(buyerVoices.length,people.length);
 for(let i=0;i<people.length;i++){
  for(let topic of ['price','art','pace']){
   let g=base();g.pointer=i;switchDoor(g);assert(listen(g,i,topic));assert(!listen(g,i,'price'));
   const v=g.visitors[0],line=guestReply(v);
   assert(line&&!line.includes(cash(people[i].cap))&&!people[i].likes.some(a=>line.includes(artists[a].name)));
   assert.equal(g.rep,1);assert.equal(v.topic,topic);
  }
 }
 for(let tier=0;tier<3;tier++){
   const s=base();switchDoor(s);days(s,1);hire(s,0,tier);let c=s.contacts[0];
   assert(!c.known);assert.equal(c.observations.length,0);
   for(let n=1;n<=6;n++){
    days(s,1);assert.equal(c.observations.length,Math.min(tier+1,Math.floor(n/2)));
    assert(!c.known);
   }
   assert.equal(bill(s),4300+hostPlans[tier].cost);
   depart(s,0);assert(invite(s,0));days(s,2);assert.equal(c.observations.length,Math.min(3,tier+2));
   assert(c.observations.every(o=>!o.text.includes('May')&&!o.text.includes('3,800')));
 }
 let g=base();hire(g,0);switchDoor(g);days(g,4);assert.equal(g.contacts[0].observations.length,1);
 hire(g,0,2);assert.equal(g.contacts[0].observations.length,1);assert(!hire(g,0,0));
 days(g,2);assert.equal(g.contacts[0].observations.length,2);assert.equal(bill(g),7700);
 let closed=base();switchDoor(closed);hire(closed,0,2);switchDoor(closed);days(closed,9);
 assert.equal(closed.contacts[0].observations.length,0);
 let passive=base();hire(passive,1);switchDoor(passive);days(passive,15);assert.equal(passive.sold,0);
 let warm=base();hire(warm,1);switchDoor(warm);listen(warm,0);days(warm,8);assert.equal(warm.sold,1);assert.equal(warm.saleBook[0].buyer,'Omar for Nia Brooks');
 const old=base();delete old.hostLevel;delete old.legacyPay;delete old.saleBook;
 old.staff=[0,1];old.contacts=old.contacts.map(({note,observations,...rest})=>({...rest,known:true}));
 old.sold=old.volumes[0]=1;old.contacts[0].bought=[0];loadCampaign(old);assert.equal(bill(old),6400);
 assert(!old.contacts[0].note&&!old.contacts[0].observations.length);
 old.contacts[0].note='I remember the window';choose(old,1);settle(old);nextMonth(old);assert.equal(bill(old),7800);
 assert.equal(old.contacts[0].note,'I remember the window');
 order(old,'collector');let msg=old.inbox[0];const unsold=msg.w;msg.w=0;assert(!mailSale(old,msg));assert.equal(old.wall[0],null);msg.w=unsold;assert(mailSale(old,msg));assert.equal(old.saleBook[0].id,unsold);
 assert.equal(old.saleBook[0].month,2);assert.equal(old.saleBook.length,1);
 let reject=base();switchDoor(reject);assert(!pitch(reject,0,1,0).join('').includes('$3,800'));
 console.log('Passed 84 interview paths, visit caps, upgrades, observation timing, old saves, payroll, archive and assisted sales.');
}
vm.runInNewContext(source+'\n;('+checks.toString()+')()',{assert,console});
