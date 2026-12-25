'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const files=['life-data.js','life-mind.js','life-business.js','life-social.js'];
function load(){
  const context={console,structuredClone,Math,Date,Set,Map,Array,Object,JSON};
  context.window=context;
  vm.createContext(context);
  for(const file of files){
    const source=fs.readFileSync(`Content/Gallery/${file}`,'utf8');
    vm.runInNewContext(source,context,{filename:file});
  }
  assert.ok(context.LifeBusiness,'LifeBusiness was not installed on window');
  assert.ok(context.BayData&&context.BayData.catalog,'life-data did not load');
  return context;
}
function state(extra={}){
  return {day:1,hour:8,city:'haven',cash:1250,rep:0,wall:[0,4,null,null,null],volumes:Array(96).fill(0),capacity:2,roster:[0,1,2,3],staff:[],items:[],decor:{wall:0,floor:0,lights:0},log:[],saleBook:[],social:{},visitors:[],loft:{avatar:0,furniture:{}},mail:[],branches:{},career:{},press:[],extra:[],damaged:[],contracts:{},seenToday:[],milestones:{},...extra};
}
function openState(L,extra={}){return L.init(state(extra));}
function advance(L,s,n){for(let i=0;i<n;i++){if(s.pending){const e=L.event(s);assert.ok(e);const option=e.options.find(x=>!x.disabled);assert.ok(option,`no enabled option for ${e.id}`);assert.match(L.resolve(s,option.id),/./);}L.sleep(s);}}

const c=load(),L=c.LifeBusiness;
assert.equal(typeof c.LifeSocial.recordManaged,'function');
assert.equal(c.BayData.catalog.works.length,96);
assert.equal(c.BayData.buyers.length,108);
assert.equal(c.BayData.cast.length,32);
const s=openState(L);
assert.deepEqual(s.wall,[0,4,null,null,null]); assert.equal(s.day,1); assert.equal(s.cash,1250); assert.equal(s.volumes.length,96);
assert.equal(L.event(s),null); assert.deepEqual(s.staff,[]);

assert.equal(L.spend(s,'QA expense',100),true); assert.equal(s.cash,1150); L.post(s,'QA income',250); assert.equal(s.cash,1400);
const beforeBill=s.cash; advance(L,s,7); assert.equal(s.day,8); assert.ok(s.cash<beforeBill); assert.ok(s.log.some(x=>x.label==='Weekly expenses'));

const inherited=openState(L,{cash:10000,wall:[0,4,null,null,null],roster:[0,1,2,3,4]});
assert.equal(L.book(inherited,'qa-inherited',0,3400),true); assert.equal(inherited.saleBook.at(-1).share,0); assert.equal(inherited.saleBook.at(-1).net,3400);
const commission=openState(L,{cash:10000,wall:[2,null,null,null,null],roster:[0,1,2,3]});
assert.equal(L.book(commission,'qa-commission',2,3600),true); assert.equal(commission.saleBook.at(-1).share,50); assert.equal(commission.saleBook.at(-1).net,1800);
assert.equal(L.book(commission,'qa-repeat',2,3600),false); assert.equal(commission.saleBook.length,1);

const branch=openState(L,{cash:50000,rep:30,wall:[0,4,null,null,null],roster:[0,1,2,3,4,5]});
assert.match(L.move(branch,'boston','keep'),/Welcome to Boston/); assert.ok(branch.branches.haven&&Array.isArray(branch.branches.haven.wall)); assert.notStrictEqual(branch.wall,branch.branches.haven.wall);
const bostonWork=L.available(branch)[0]; assert.notEqual(bostonWork,undefined); branch.wall[0]=bostonWork;
assert.match(L.move(branch,'haven','visit'),/Welcome to Alder Cove/); advance(L,branch,7); assert.ok(branch.saleBook.some(x=>x.city==='boston'));
const directBranchSale=L.move(branch,'boston','sell');
assert.match(directBranchSale,/Sold the Boston lease/);
assert(!branch.branches.boston);assert.equal(branch.city,'haven');
assert.match(L.move(branch,'chicago','sell'),/Welcome to Chicago/);

const growth=openState(L,{cash:50000,rep:60,roster:[0,1,2,3,4,5]});
assert.match(L.act(growth,'staff-0'),/Hire Cleo/); assert.match(L.act(growth,'staff-1'),/Hire Omar/); assert.deepEqual(growth.staff,[0,1]); assert.match(L.act(growth,'insurance'),/Insure/); assert.equal(growth.insured,true);
assert.equal(L.cities(growth).find(x=>x.id==='nyc').unlocked,false); assert.match(L.move(growth,'boston','keep'),/Boston/); assert.equal(L.cities(growth).find(x=>x.id==='nyc').unlocked,true);

const incident=openState(L,{cash:100000,rep:80,roster:[0,1,2,3,4,5,6,7,8,9],wall:[0,4,2,3,6]});
const seen=new Set();
for(let i=0;i<7;i++){while(!incident.pending)L.sleep(incident);const pending=L.event(incident);assert.ok(pending);seen.add(pending.id);const option=pending.options.find(x=>!x.disabled);assert.ok(option);assert.match(L.resolve(incident,option.id),/./);assert.equal(incident.pending,null);assert.equal(L.resolve(incident,option.id),'');}
for(const id of ['journalist','flood','poaching','celebrity','controversy','theft','fire'])assert.ok(seen.has(id),`missing incident ${id}`);
const rewardRep=incident.rep; assert.equal(L.resolve(incident,'0'),''); assert.equal(incident.rep,rewardRep);

const milestones=openState(L,{cash:100000,rep:95,roster:[0,1,2,3,4,5,6,7,8,9],saleBook:Array.from({length:15},(_,i)=>({work:i,price:3000,id:i}))});
assert.ok(L.choices(milestones).some(x=>x.id==='basel')); assert.match(L.act(milestones,'basel'),/Basel/); const repAfterBasel=milestones.rep; assert.equal(L.act(milestones,'basel'),'Unavailable.'); assert.equal(milestones.rep,repAfterBasel); assert.equal(L.act(milestones,'premier'),'Unavailable.');

const supply=openState(L,{cash:100000,roster:[0,1,2,3],wall:[null,null,null,null,null],volumes:Array(96).fill(1)}); const oldLen=c.BayData.catalog.works.length; L.ensureSupply(supply); assert.ok(supply.extra.length>0); assert.ok(c.BayData.catalog.works.length>oldLen); const extraId=oldLen; assert.equal(supply.volumes[extraId],0); assert.ok(L.available(supply).includes(extraId)); const saved=structuredClone(supply); const rehydrated=L.init(saved); assert.ok(L.available(rehydrated).includes(extraId));

const long=openState(L,{cash:100000,rep:40,roster:[0,1,2,3,4,5],wall:[0,4,2,3,6]}); advance(L,long,114); assert.ok(long.day>112); assert.ok(long.log.length>15); assert.ok(long.season>=0&&long.season<=3); assert.ok(long.cash<100000);
console.log('life-business VM QA passed: state, billing, sales, branches, staff, incidents, progression, supply, rehydration, and >112-day stability');

// The three family works are held outright. The printmaker need not sign with
// us to sell the inherited print, and old IDs must never collide with a study.
const estate=openState(L,{...L.inheritance(),schema:2});
assert.deepEqual([...estate.wall.slice(0,3)],[96,97,98]);
assert.equal(estate.capacity,3);assert.equal(L.weekly(estate),350);
for(const w of estate.inherited){
 assert.equal(L.available(estate).includes(w),false);
 assert(L.book(estate,'Family sale',w,c.BayData.catalog.works[w][1]));
 assert.equal(estate.saleBook.at(-1).share,0);
 assert(!L.book(estate,'Duplicate sale',w,300));
}
assert.equal(L.rate(estate,0),50);
const prior=openState(L,{schema:2,day:8,extra:[['Ink',2600,1,'Monotype']],volumes:Array(97).fill(0),wall:[0,96,null,null,null]});
assert.deepEqual([...prior.wall.slice(0,3)],[0,96,97]);
assert.equal(c.BayData.catalog.works[96][0],'Ink');assert.equal(c.BayData.catalog.works[97][0],'The Red Sail');
assert.equal(L.rate(prior,96),50);assert.equal(L.rate(prior,0),0);assert.equal(L.rate(prior,97),0);
L.init(prior);assert.equal(prior.extra.length,2);
const pristine=openState(L,{schema:2,day:1,social:{11:{met:true,days:{}}}});
assert.deepEqual([...pristine.wall.slice(0,3)],[96,97,98]);
assert.equal(pristine.social[11].met,true);
console.log('PASS three wall inheritance, full proceeds, duplicate prevention and earlier-save migration');
