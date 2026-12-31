import './mock-only.cjs';
// Exercise the mounted controller with simulated DOM events and a real
// RowGame. This checks input routing. CSS and GPU behavior are browser gates.
import assert from 'node:assert/strict';
import {Texture} from 'three';
import {RowGame} from '../World/quarry/play.js';
import {WORKS} from '../World/quarry/content.js';
import {mount,bindWorldActions,bindKeyboard} from '../World/quarry/desk.js';


const paint=new Proxy({createLinearGradient:()=>paint,createRadialGradient:()=>paint},{get:(o,k)=>o[k]??(()=>{})});
class Stub extends EventTarget {
 constructor(id){super();this.id=id;this.hidden=false;this.classList={add(){},remove(){}};this.innerHTML='';this.open=false}
 set innerHTML(markup){
  this.markup=markup;
  this.firstElementChild={children:[{},{},{}]};
 }
 get innerHTML(){return this.markup}
 querySelector(what){return ['.savewarning','.save-status'].includes(what)?null:this}
 setAttribute(){}
 querySelectorAll(){return []}
 focus(){}
 showModal(){this.open=true}
 close(){this.open=false}
 getContext(){return paint}
}
const db=new Map(),load=()=>JSON.parse(db.get('slot'));
let failWrites=false;
// Synchronous in-memory slot for deterministic movement tests. The cloud
// suite separately exercises the async account and PostgREST adapter.
function testSlot({play,notify}){
 return {
  active:true,busy:false,
  start(){if(db.has('slot'))play(db.get('slot'),false)},
  save(raw,manual){
   if(!manual&&raw===db.get('slot'))return;
   if(failWrites)return notify('Unsaved progress. Retry with Save now.','');
   db.set('slot',raw);
   notify('',manual?'Saved · Day '+load().day:'Autosaved')
  }
 }
}
function boot(){
 const ids={};
 const $=id=>ids[id]??=new Stub(id);
 globalThis.document=Object.assign(new Stub('document'),{
  body:$('body'),getElementById:$,createElement:()=>new Stub('canvas'),
  createElementNS(){const img=new EventTarget();Object.defineProperty(img,'src',{set(src){img.source=src;img.dispatchEvent(new Event('load'))}});return img}
 });
 globalThis.window=Object.assign(new EventTarget(),{
  artPack:Object.fromEntries(Object.values(WORKS).map(w=>[w.asset,w.asset])),

 });
 const g=new RowGame(Object.fromEntries(['bay','fruit','boat'].map(k=>[k,new Texture({src:WORKS[k].asset})])));
 const desk=mount(g,testSlot);bindWorldActions(g,()=>{});bindKeyboard(g,()=>{});
 const tick=(n=1)=>{for(let i=0;i<n;i++){g.update(.025);desk.tick(.025)}};
 const wait=(fn,label)=>{for(let i=0;i<1200&&!fn();i++)tick();assert(fn(),label)};
 const available=cmd=>($('folio').open?[$('folio')]:[$('actions'),$('almanac')]).some(el=>!el.hidden&&el.innerHTML.includes('data-career="'+cmd+'"'));
 const click=cmd=>{
  assert(available(cmd),'Missing control '+cmd+' '+$('folio').innerHTML.slice(0,180));
  const ev=new Event('click',{cancelable:true});Object.defineProperty(ev,'target',{value:{closest:()=>({dataset:{career:cmd}})}});
  // Use a child EventTarget rather than relying on native bubbling in Node.
  document.dispatchEvent(ev);tick()
 };
 const key=k=>{const ev=new Event('keydown',{cancelable:true});Object.assign(ev,{key:k});window.dispatchEvent(ev);tick();return ev.defaultPrevented};
 tick();
 return {$,world:g,tick,wait,available,click,key,desk}
}
const {$,world,tick,wait,available,click,key,desk}=boot();
click('here');click('walk:talk:ruby');assert(desk.town.pending);
assert(key('j'));assert(!desk.town.pending);tick(700);
assert($('folio').open&&$('folio').innerHTML.includes('<h2>Journal</h2>'));
assert(!world.route.length);key('Escape');assert(!desk.blocked());
const stable=$('almanac').firstElementChild;
tick(110);assert.equal($('almanac').firstElementChild,stable);
key(' ');const t=$('almanac').firstElementChild.children[0].textContent;
tick(100);assert.equal($('almanac').firstElementChild.children[0].textContent,t);key(' ');
click('here');click('walk:talk:bob');wait(()=>desk.blocked(),'Bob on dock');
click('close');click('travel:gallery');
wait(()=>available('open'),'enter gallery');click('open');
assert.equal(load().visit.id,'bob');
click('clock');click('save');assert.match($('folio').innerHTML,/Saved · Day/);click('close');
click('inventory');click('inspect:boat');
assert(!available('show:bob:boat'),'no remote sale before the visitor enters');
click('close');
wait(()=>available('talk:bob'),'Bob must walk into gallery');
click('talk:bob');wait(()=>available('ask:bob:need'),'player reaches Bob');
click('ask:bob:need');click('recommend:bob');click('show:bob:boat');
click('pitch:bob:boat:personal');
failWrites=true;
click('deal:bob:full');
assert.match($('folio').innerHTML,/Unsaved progress/);assert(!available('export')&&!available('import'));
assert.equal(load().ledger.length,0);click('close');tick(400);
assert.equal($('almanac').firstElementChild.children[2].textContent,'Unsaved');
click('clock');assert(!available('export')&&!available('import'));assert.match($('folio').innerHTML,/Unsaved progress/);
assert(!/Saved · Day/.test($('folio').innerHTML));
failWrites=false;
click('save');assert.match($('folio').innerHTML,/Saved · Day/);click('close');
assert.notEqual($('almanac').firstElementChild.children[2].textContent,'Unsaved');
console.log('A failed autosave after a manual save showed a persistent warning and no file controls. Retrying saved the sale once.');
assert.equal(load().art.boat.owner,'bob');assert.equal(load().ledger.length,1);
click('journal');assert(available('entry:bob'));click('close');
click('clock');click('sleep');click('tomorrow');click('close');
assert.equal(load().day,2);assert.equal(load().ledger.length,1);
const reset=boot();reset.wait(()=>reset.available('open'),'return to gallery after reload');
reset.click('journal');reset.click('entry:bob');assert.match(reset.$('folio').innerHTML,/The Red Sail/);
reset.click('close');reset.world.action('back');reset.tick();
reset.click('clock');reset.click('wait');reset.click('close');
reset.wait(()=>reset.desk.town.actors.get('may').still,'wait for May’s 9am arrival');
reset.click('here');reset.click('walk:talk:may');reset.wait(()=>reset.desk.blocked(),'upper steps talk');
reset.click('close');assert(reset.key('e'));assert(reset.desk.blocked(),'E at the lookout must interact, not reset camera');
console.log('Mounted controls passed interruption, steady clock focus, pause, eligibility, walking, first sale, save, reload and the upper steps.');
// A player on the threshold prevents a visitor reaching the wall, even
// during an hour skip. Use the actual floor and buttons for the entire test.
db.clear();
const waiting=boot();
waiting.click('travel:gallery');waiting.wait(()=>waiting.available('open'),'enter for wait test');
const door=waiting.world.local.doorX;
assert(waiting.world.map.clear(door,2.86,.302));waiting.world.p.set(door,0,2.86);
waiting.click('open');waiting.click('clock');waiting.click('wait');
const blocked=load(),views=s=>s.events.filter(e=>e.type==='ArtworkViewed'&&e.id==='bob');
assert.equal(blocked.minute,600);assert.equal(blocked.visit.elapsed,0);
assert.equal(views(blocked).length,0);assert.equal(blocked.people.bob.notes.length,0);assert.equal(blocked.ledger.length,0);
waiting.click('close');waiting.world.action('resetCamera');
waiting.wait(()=>waiting.desk.town.arrived,'Bob arrives after the doorway is clear');
waiting.tick(125);assert(!waiting.$('nudge').hidden);assert.match(waiting.$('nudge').innerHTML,/Bob/);waiting.click('clock');
assert.equal(views(load()).length,1);assert(load().people.bob.notes.length>0);
const resumed=boot();
resumed.wait(()=>resumed.available('open'),'resume the saved visit');resumed.tick(160);resumed.click('clock');
assert.equal(views(load()).length,1);
db.clear();
const clear=boot();
clear.click('travel:gallery');clear.wait(()=>clear.available('open'),'enter for unblocked skip');
clear.click('open');clear.click('clock');clear.click('wait');
const advanced=load();
assert(views(advanced).length>=1);assert(advanced.visit.elapsed<60);
assert(views(advanced)[0].minute>543,'travel time must precede observation');
console.log('Calendar skips passed blocked doorway, unblocked travel, single discovery and reloading during a visit.');
for(const interrupted of ['Backspace','Escape','?','h']){
 db.clear();
 const walk=boot();
 walk.click('here');walk.click('walk:talk:bob');walk.tick(8);
 assert(walk.desk.town.pending&&walk.world.route.length);
 const at=walk.world.p.clone();
 // desk handles capture, then the main keyboard listener sends the same
 // keystroke to RowGame when the menu has not consumed it.
 walk.key(interrupted);
 walk.world.key(interrupted,false);
 if(walk.world.paused)walk.world.action('back');
 walk.tick(280);
 assert(!walk.desk.town.pending&&!walk.world.route.length,interrupted+' left an active route');
 assert(!walk.desk.blocked(),interrupted+' reopened a cancelled conversation');
 assert(walk.world.p.distanceTo(at)<.001,interrupted+' restarted movement');
}
console.log('Backspace, Escape and both help keys cancelled the pending walk and conversation.');
// Enter, Space and assistive technology synthesize a click without a
// pointerdown. Reuse the exact listener that the browser controller binds.
for(const act of ['resetCamera','help','map']){
 db.clear();
 const walk=boot();
 const activate=action=>{
  const e=new Event('click',{cancelable:true});
  const element={tagName:'BUTTON',dataset:{act:action},closest:selector=>selector==='[data-act]'?element:null};
  Object.defineProperty(e,'target',{value:element});
  document.dispatchEvent(e);walk.tick()
 };
 walk.click('here');walk.click('walk:talk:ruby');walk.tick(10);
 assert(walk.desk.town.pending&&walk.world.route.length);
 activate(act);
 if(act==='help'){assert(walk.world.paused);activate('back')}
 if(act==='map'){assert(walk.world.wide);activate('map')}
 const at=walk.world.p.clone();
 assert(!walk.desk.town.pending&&!walk.world.route.length);
 walk.tick(320);
 assert(!walk.desk.town.pending&&!walk.world.route.length&&!walk.desk.blocked());
 assert(walk.world.p.distanceTo(at)<.001,act+' restarted the approach to Ruby')
}
console.log('Keyboard-style button clicks on Reset, Help and Map cancelled Ruby’s approach without pointerdown.');
db.clear();
const keyboard=boot();
const sendKey=(type,key,code,flags={})=>{
 const e=new Event(type,{cancelable:true});
 Object.assign(e,{key,code,...flags});window.dispatchEvent(e);
 return e.defaultPrevented
};
for(const modifier of ['ctrlKey','altKey','metaKey']){
 for(const [key,code] of [['w','KeyW'],['ArrowRight','ArrowRight'],['Shift','ShiftLeft']]){
  keyboard.world.reset();const flags={[modifier]:true};
  assert(sendKey('keydown',key,code));keyboard.tick(8);
  assert(keyboard.world.keys.has(key.toLowerCase()));
  sendKey('keyup',key==='w'&&modifier==='altKey'?'∑':key,code,flags);
  assert.equal(keyboard.world.keys.size,0);
  keyboard.tick(35);const at=keyboard.world.p.clone(),yaw=keyboard.world.yaw;
  keyboard.tick(30);assert(keyboard.world.p.distanceTo(at)<.001);
  assert.equal(keyboard.world.yaw,yaw);
  assert(!sendKey('keydown',key,code,flags),'modified shortcut was prevented');
  assert(!keyboard.world.keys.size);sendKey('keyup',key,code);
 }
}
sendKey('keydown','w','KeyW');sendKey('keydown','Meta','MetaLeft',{metaKey:true});
assert.equal(keyboard.world.keys.size,0);
sendKey('keydown','ArrowRight','ArrowRight');window.dispatchEvent(new Event('blur'));
assert.equal(keyboard.world.keys.size,0);
console.log('Keyboard releases stopped walking, rotation and sprint under Control, Alt and Meta. Changed characters, lost focus and shortcuts passed.');

// A pointer captured before opening a modal must never start an action
// behind it, even when its release occurs after the modal closes.
const {bindPointers}=await import('../World/quarry/pointers.js');
db.clear();
const play=boot(),g=play.world,screen=play.$('world'),pad=play.$('pad');
globalThis.innerWidth=800;globalThis.innerHeight=450;g.resize(innerWidth,innerHeight);play.tick(4);
for(const surface of [screen,pad]){
 const captured=new Set();
 surface.style={};surface.firstElementChild.style={};
 surface.setPointerCapture=id=>captured.add(id);
 surface.hasPointerCapture=id=>captured.has(id);
 surface.releasePointerCapture=id=>captured.delete(id);
 surface.getBoundingClientRect=()=>({x:0,y:0,width:100,height:100})
}
bindPointers(g,play.desk,screen,pad,{matches:false},()=>{},()=>{});
let floor;
for(let y=355;y<440&&!floor;y+=12)for(let x=160;x<640&&!floor;x+=40){
 const u=2*x/innerWidth-1,v=1-2*y/innerHeight;
 const target=play.desk.town.hit(u,v)||g.hit(u,v);
 if(target?.pos&&Math.hypot(g.p.x-target.pos.x,g.p.z-target.pos.z)>1&&g.map.clear(target.pos.x,target.pos.z,.31))floor=[x,y]
}
assert(floor,'valid walkable floor pixel');
function gesture(type,el=screen,id=1,[x,y]=floor){
 const e=new Event(type,{cancelable:true});
 Object.assign(e,{button:0,pointerId:id,pointerType:el===pad?'touch':'mouse',clientX:x,clientY:y,deltaY:100});
 el.dispatchEvent(e);
 if(['pointerup','pointercancel'].includes(type))el.releasePointerCapture(id)
}
const origin=g.p.clone();
for(const reopen of [false,true]){
 gesture('pointerdown');play.key('j');assert(play.desk.blocked());
 if(reopen)play.key('Escape');
 gesture('pointerup');play.tick(25);
 assert(!g.route.length&&origin.distanceTo(g.p)<.001,'a floor click leaked through Journal');
 if(!reopen)play.key('Escape')
}
gesture('pointerdown');play.key('i');
const pose=[g.yaw,g.pitch,g.distance];
gesture('pointermove',screen,1,[100,120]);gesture('wheel');gesture('pointerup');
assert.deepEqual([g.yaw,g.pitch,g.distance],pose,'camera moved under inventory');
play.key('Escape');
gesture('pointerdown',pad,3,[50,12]);assert(g.stick?.z>0);play.key('t');
assert.equal(g.stick,null);assert.equal(pad.firstElementChild.style.transform,'');
gesture('pointermove',pad,3,[80,12]);assert.equal(g.stick,null);
play.key('Escape');gesture('pointermove',pad,3,[90,82]);assert.equal(g.stick,null);
gesture('pointerup',pad,3);
gesture('pointerdown');window.dispatchEvent(new Event('blur'));gesture('pointerup');
assert.equal(g.route.length,0);
gesture('pointerdown');gesture('pointerup');assert(g.route.length,'next valid tap must still work');
play.tick(18);assert(g.p.distanceTo(origin)>.25);
console.log('Held canvas taps, drag, wheel and thumbstick stopped across journal, inventory, calendar and focus changes. A fresh floor tap moved the player.');

for(const map of [false,true])for(const [i,goal] of ['insurance','gallery','steps','cafe'].entries()){
 g.reset();play.tick();if(map)play.key('m');assert.equal(g.wide,map);
 gesture('pointerdown');
 play.key(String(i+1));assert.equal(g.goal,goal);
 gesture('pointerup');play.tick(4);
 assert.equal(g.goal,goal,'stale tap replaced shortcut '+(i+1)+' from '+(map?'map':'street'))
 if(goal==='gallery'){
   play.wait(()=>g.place==='gallery'&&!g.entry,'arrive at Harborlight');
   g.action('back');g.reset();play.tick(6);
   gesture('pointerdown');gesture('pointerup');assert(g.route.length,'fresh tap after returning from gallery');
 }
}
console.log('All four destination shortcuts retained their routes through a held press and later release on both the street and the map.');

for(const start of ['o','travel:gallery']){
 g.reset();play.tick();gesture('pointerdown');
 if(start==='o')play.key('o');else play.click(start);
 assert.equal(g.goal,'gallery');gesture('pointerup');play.tick();
 assert.equal(g.goal,'gallery','held floor press replaced '+start);
 play.wait(()=>g.place==='gallery'&&!g.entry,'arrive via '+start);
 g.action('back');g.reset();play.tick(5);
 gesture('pointerdown');gesture('pointerup');assert(g.route.length,'fresh floor tap after '+start);
}
g.reset();play.tick();gesture('pointerdown');
play.desk.walk({type:'talk',id:'bob'});assert(play.desk.town.pending);gesture('pointerup');
play.wait(()=>play.desk.blocked(),'complete approach to Bob after an old press');
play.key('Escape');
console.log('O and To gallery both reached Harborlight across a stale press. A new tap after each worked, and a pending approach reached Bob.');

g.reset();play.tick();gesture('pointerdown');play.key('w');gesture('pointerup');
assert(!g.route.length&&g.keys.has('w'),'an old tap interrupted keyboard steering');
g.key('w',false);g.reset();play.tick();
gesture('pointerdown');gesture('pointerdown',pad,5,[50,13]);gesture('pointerup');
assert(!g.route.length&&g.stick?.z>0,'an old tap interrupted thumbstick steering');
gesture('pointerup',pad,5);g.reset();play.tick();
gesture('pointerdown');play.key('w');const oldYaw=g.yaw;
gesture('pointermove',screen,1,[floor[0]+30,floor[1]]);gesture('pointerup');
assert(g.keys.has('w')&&g.yaw!==oldYaw&&!g.route.length,'walking with mouse look');
console.log('Manual steering superseded older taps while simultaneous mouse look and keyboard walking stayed enabled.');

for(const dx of [0,4,5,5.25,6,7,12]){
 g.reset();play.tick();
 const old=g.yaw,to=[floor[0]+dx,floor[1]];
 gesture('pointerdown');gesture('pointermove',screen,1,to);gesture('pointerup',screen,1,to);
 assert.equal(g.yaw!==old,dx>5,'look threshold '+dx);
 assert.equal(!!g.route.length,dx<=5,'tap threshold '+dx);
 // A browser may deliver the last few pixels only with the release.
 g.reset();play.tick();
 gesture('pointerdown');gesture('pointerup',screen,1,to);
 assert.equal(!!g.route.length,dx<=5,'release threshold '+dx)
}
g.reset();play.tick();
gesture('pointerdown');gesture('pointerdown',screen,2,[floor[0]+60,floor[1]]);
const initialZoom=g.distance;
gesture('pointermove',screen,2,[floor[0]+78,floor[1]]);
gesture('pointerup',screen,2,[floor[0]+78,floor[1]]);gesture('pointerup');
assert.notEqual(g.distance,initialZoom);assert(!g.route.length);
console.log('Taps, drags and pinch zoom were exclusive, including fractional motion near 5 px and a release with no prior move event.');
gesture('pointerdown');gesture('pointerup');assert(g.route.length,'fresh floor tap after pinch');
