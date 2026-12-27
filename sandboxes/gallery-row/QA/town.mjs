import './mock-only.cjs';
// Real scene graph and route simulation; replace browser-only decoding with
// deterministic texture keys, just as in the preview's quarry-scene test.
import assert from 'node:assert/strict';
import {Texture,Vector3} from 'three';
import {RowGame} from '../World/quarry/play.js';
import {Town} from '../World/quarry/town.js';
import {WORKS} from '../World/quarry/works.js';
import {shops} from '../World/quarry/row.js';

const paint=new Proxy({createLinearGradient:()=>paint,createRadialGradient:()=>paint},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={
  createElement(){return {getContext:()=>paint}},
  createElementNS(){
    const img=new EventTarget();
    Object.defineProperty(img,'src',{set(src){img.source=src;img.dispatchEvent(new Event('load'))}});
    return img;
  }
};
const works=Object.values(WORKS),wall=works.slice(0,3);
globalThis.window={artPack:Object.fromEntries(works.map(w=>[w.asset,w.asset]))};
const g=new RowGame(Object.fromEntries(wall.map(w=>[w.id,new Texture({src:w.asset})])));
const town=new Town(g);
const cast=['bob','stella','ethan','andy','julia','sam','nia','teo','ruby','may','ines','kit'];
const places=['waterfront','street','insurance','steps','cafe','waterfront','cafe','street','waterfront','steps','cafe','insurance'];
const people=Object.fromEntries(cast.map((id,i)=>[id,{name:id[0].toUpperCase()+id.slice(1),
 artist:i>=8,place:places[i],sample:works.find(w=>w.artist===id&&w.release===0)}]));
const view={people,wall,visit:null};
const tick=(dt=.025)=>{g.update(dt);town.update(dt,view)};
const wait=(fn,name,limit=800)=>{
 for(let i=0;i<limit&&!fn();i++)tick();
 if(!fn()){
   console.log('player',g.p.toArray(),g.place,g.goal,g.route,town.pending);
   for(const [id,a] of town.actors)if(a.root.visible&&!a.still)console.log(id,a.root.position.toArray(),a.goal,a.path,a.retry);
 }
 assert(fn(),name);
};
const load=id=>{g.load(id);tick();wait(()=>!g.entry,id+' entry')};
tick();
for(const [id,a] of town.actors){
 const {x,z}=a.root.position;
 assert(town.floor.clear(x,z,.274),id+' starts in clear space');
}
for(const id of cast.slice(0,8)){
 load('gallery');
 for(const slot of [2,0,1,null]){
   view.visit={id,slot};tick();
   wait(()=>town.arrived,id+' approaches frame '+slot,1200);
   assert.equal(town.here().filter(t=>t.type==='talk'&&t.id===id).length,1);
   town.setSpeaking(id);
   for(const [w,h] of [[1440,810],[390,844]]){
     g.resize(w,h);
     for(let n=0;n<28;n++)tick();
     const head=town.actors.get(id).root.localToWorld(new Vector3(0,1.6,.03)).project(g.cam);
     assert(head.x>-.8&&head.x<(w<h?.7:.06)&&head.y<.94&&head.y>(w<h?.29:-.6),'visitor head '+id+' '+slot+' '+w);
     assert.equal(town.hit(head.x,head.y)?.id,id,'pick visitor '+id);
   }
   town.setSpeaking(null);
   for(let n=0;n<16;n++)tick();
   g.resize(1440,810);
 }
 view.visit=null;tick();
 wait(()=>town.actors.get(id).still,id+' returns home',1200);
 console.log('visit OK',id);
}
load(null);
for(const id of [null,'cafe','insurance','gallery']){
 load(id);
 for(const t of town.here()){
   g.reset();tick();
   let seen=0;
   assert(town.approach(t,()=>seen++),'can approach '+t.id);
   wait(()=>seen===1,'walk to '+t.id);
   assert(g.map.clear(g.p.x,g.p.z,.302));
   if(t.type==='talk'){
     town.setSpeaking(t.id);
     for(const [w,h] of [[1440,810],[390,844]]){
       g.resize(w,h);
       for(let n=0;n<28;n++)tick();
       const head=town.actors.get(t.id).root.localToWorld(new Vector3(0,1.6,.03)).project(g.cam);
       assert(head.x>-.8&&head.x<(w<h?.7:.06)&&head.y<.94&&head.y>(w<h?.29:-.6),'camera head '+t.id+' '+w);
       assert.equal(town.hit(head.x,head.y)?.id,t.id,'pick '+t.id);
     }
     town.setSpeaking(null);
     for(let n=0;n<16;n++)tick();
     assert(g.foot.visible);
     g.resize(1440,810);
   }
   console.log('talk/inspect OK',t.id);
 }
}
import {PEOPLE,COLLECTORS} from '../World/quarry/content.js';
for(const slot of [0,1,2]){
  load('gallery');
  const f=g.local.frames[slot];
  const q=f.root.localToWorld(new Vector3(0,.12,.08)).project(g.cam);
  assert.equal(town.hit(q.x,q.y)?.id,wall[slot].id,'pick hanging work');
  const aim=town.here().find(t=>t.slot===slot);
  town.approach(aim,()=>assert.fail('interrupted movement fired stale interaction'));
  town.cancel();tick();
  assert.equal(g.route.length,0);
  view.visit={id:'bob',slot};
  tick();wait(()=>town.arrived,'arrival for a blocked-spot fixture');
  const actor=town.actors.get('bob');
  const pos=town.relative(actor.goal,'gallery');
  view.visit=null;tick();wait(()=>actor.still,'leave blocked-spot fixture');
  g.p.x=pos.x;g.p.z=pos.z;
  view.visit={id:'bob',slot};tick();
  wait(()=>town.arrived,'viewer finds an alternative when slot '+slot+' is occupied');
  const clearance=Math.hypot(actor.root.position.x-actor.goal.x,actor.root.position.z-actor.goal.z);
  assert(clearance>=.52&&clearance<=1,'viewer separation at '+slot);
  view.visit=null;tick();wait(()=>actor.still,'departure from occupied slot '+slot);
}
const shifts=hour=>{
 for(const [id,p] of Object.entries(PEOPLE))people[id].place=p.schedule.filter(([start])=>start<=hour).at(-1)?.[1]??null;
 tick();
};
const settled=()=>[...town.actors.values()].every(a=>!a.root.visible||a.still);
for(const hour of [8,9,10,11,12,13,14,15,16,17,18,19,20,8,13,17,10,20]){
 load(null);
 g.reset();shifts(hour);
 wait(settled,'settled at '+hour,1600);
 for(const [id,a] of town.actors){
   assert.equal(a.root.visible,!!people[id].place,id+' visibility at '+hour);
   if(a.root.visible)assert(Math.hypot(a.goal.x-a.root.position.x,a.goal.z-a.root.position.z)<.06,id+' reaches '+people[id].place+' at '+hour);
 }
 console.log('schedule OK',hour);
}
for(let i=0;i<works.length;i+=3){
 const batch=works.slice(i,i+3);
 view.wall=batch;tick();
 for(const [slot,w] of batch.entries()){
   let found=0;
   g.rooms.gallery.frames[slot].root.traverseVisible(o=>{if(o.material?.map?.image?.source===w.asset)found++});
   assert.equal(found,1,'mounted '+w.id);
   assert.notEqual(town.easel[w.artist].sample?.id,w.id);
 }
}
view.wall=[null,null,null];
load('gallery');
assert.deepEqual(town.here().map(t=>t.type),['hang','hang','hang']);
for(const f of g.local.frames)f.root.traverseVisible(o=>assert(!o.material?.map?.image?.source,'removed artwork still visible'));
view.wall=wall;
let count=0;
for(let hour=8;hour<=20;hour++){
 shifts(hour);wait(settled,'morning shift '+hour,1600);
 for(const id of [null,'cafe','gallery','insurance']){
   load(id);
   g.reset();tick();
   for(const target of town.here().filter(t=>t.type==='talk')){
     g.reset();tick();
     let done=false;
     assert(town.approach(target,()=>done=true));
     wait(()=>done,'approach '+target.id+' at '+hour);
     assert(town.find(target).distance<=town.reach(target));
     count++;
   }
 }
 for(const id of [...shops.map(s=>s.id),'steps']){
   load(null);g.reset();tick();
   g.visit(id);
   if(id==='steps'){
     wait(()=>g.p.y>2.1&&Math.cos(g.yaw)<-.99,'steps at '+hour);
     continue;
   }
   wait(()=>g.place===id&&!g.entry,id+' approach at '+hour);
   assert(g.map.clear(g.p.x,g.p.z,.302),'entry clear at '+hour+' at '+id);
   g.action('door');
   wait(()=>!g.place,id+' departure at '+hour);
   assert.equal(g.near()?.id,id);
 }
 console.log(hour+' routes OK');
}
// Use the real clock for mixed arrivals. Advance it in batches to exercise
// overlapping shift changes, interrupted departures, closures and new days.
import {Career} from '../World/quarry/career.js';
const career=new Career(8142);
const arrivals=new Set();
let mixed=0;
for(let day=0;day<3;day++){
  career.open();
  for(let h=9;h<20;h++){
    const snapshot=career.view();
    Object.assign(view,snapshot);tick();
    const id=day%2?[null,'steps','insurance','cafe'][h%4]:[null,'gallery','steps','gallery'][h%4];
    load(null);g.reset();tick();
    if(id)g.visit(id);
    wait(()=>!g.route.length&&!g.crossing&&!g.entry,'mixed path '+day+' at '+h,1000);
    assert.equal(g.place,id==='steps'?null:id);
    if(view.visit){
      wait(()=>town.arrived,'mixed arrival '+view.visit.id+' at '+h,1250);
      arrivals.add(view.visit.id);mixed++;
    }
    career.advance(60,true);
  }
  career.tomorrow();
}
assert(arrivals.size>=4);
console.log('Town verified',count,'scheduled interactions, 52 routes,',mixed,'mixed visitor arrivals and',works.length,'wall swaps.');
