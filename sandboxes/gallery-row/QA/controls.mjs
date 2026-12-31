import './mock-only.cjs';
// Replay visible button routes against Journal and the actual walkable town.
// Browser-specific focus, layout, taps, audio and storage are separate gates.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {Texture} from 'three';
import {Career,storage} from '../World/quarry/career.js';
import {Journal,choosePage} from '../World/quarry/book.js';
import {ARTISTS,COLLECTORS,PEOPLE,WORKS} from '../World/quarry/content.js';
import {PITCH,saveKey} from '../World/quarry/rules.js';
import {RowGame} from '../World/quarry/play.js';
import {Town} from '../World/quarry/town.js';
const {default:firstSale}=await import(process.argv[2]?pathToFileURL(process.argv[2]):new URL('../../../harness/web-career.cjs',import.meta.url));
const paint=new Proxy({createLinearGradient:()=>paint,createRadialGradient:()=>paint},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={
  createElement(){return {getContext:()=>paint}},
  createElementNS(){
    const img=new EventTarget();
    Object.defineProperty(img,'src',{set(src){img.source=src;img.dispatchEvent(new Event('load'))}});
    return img;
  }
};
globalThis.window={artPack:Object.fromEntries(Object.values(WORKS).map(w=>[w.asset,w.asset]))};

const game=new Career(),book=new Journal(game);
const world=new RowGame(Object.fromEntries(game.s.wall.map(k=>[k,new Texture({src:WORKS[k].asset})])));
const town=new Town(world);
const db=new Map(),store=storage(game,()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}));
const trace=[],panels=new Set(),seen=new Set();
let page=null,seconds=0,steps=0,saleSnapshot='';
const text=()=>page?[page.title,page.eyebrow,page.body].join(' '):'';
const buttons=()=>[...(page?.body||'').matchAll(/<button data-career="([^"]+)"([^>]*)>/g)].filter(m=>!m[2].includes('disabled')).map(m=>m[1]);
function verify(){
  if(!page)return;
  assert(!/\b(?:undefined|null|NaN|Infinity)\b|\[object Object\]/.test(text()),'Invalid visible field in '+page.title);
  assert(!/(compatibility score|aesthetic score|readiness score|reliance score)/i.test(text()),'Developer diagnostics leaked');
  assert.equal((page.body.match(/<button /g)||[]).length,(page.body.match(/<\/button>/g)||[]).length,'Incomplete button in '+page.title);
  for(const [,key] of page.body.matchAll(/data-art="([^"]+)"/g))assert(window.artPack[key],'Missing artwork '+key);
  assert.notEqual(page.title,'One moment','Unexpected error after '+trace.at(-1));
  panels.add(page.title);
}
function tick(){
  const dt=.025;steps++;
  world.update(dt);game.s.location=world.place;town.update(dt,game.view());
  if(!page&&!world.paused&&!world.wide&&(seconds+=dt)>=1){seconds-=1;game.advance(1,town.arrived)}
  assert(world.cam.matrixWorld.elements.every(Number.isFinite));
}
function wait(fn,description){
  for(let i=0;i<1600&&!fn();i++)tick();
  assert(fn(),'Timed out at '+description+' · '+trace.slice(-4).join(' → '));
}
function walk(id){
  wait(()=>town.here().some(t=>t.id===id&&t.type==='talk'),'find '+id);
  let met=false;
  assert(town.approach(town.here().find(t=>t.id===id&&t.type==='talk'),()=>{met=true}),'approach '+id);
  wait(()=>met,'talk to '+id);
}
function travel(id){
  assert(!page);
  if(world.place){world.action('door');wait(()=>!world.place&&!world.crossing,'leave '+world.place)}
  if(id){
    world.visit(id);wait(()=>world.place===id&&!world.entry&&!world.crossing,'enter '+id);
  }
  game.s.location=world.place;
  trace.push('travel:'+id);
}
function close(){
  page=null;town.setSpeaking(null);tick();
}
function choose(route,options={}){
  trace.push(route);seen.add(route);
  page=choosePage(book,route,{items:town.here(),...options});
  town.setSpeaking(page.speaker||null);
  verify();
  assert(store.save(),'could not persist '+route);
}
function action(route,options={}){
  if(page)assert(buttons().includes(route),'Missing or disabled '+route+' in '+page.title+' · '+buttons().join(' / '));
  else assert(['here','clock','inventory','journal','open'].includes(route)||route.startsWith('talk:'),'Unknown HUD action '+route);
  if(route==='open'){
    assert.equal(world.place,'gallery');assert(game.open());
    wait(()=>town.arrived,'autonomous arrival');wait(()=>game.s.visit.observed,'visitor observation');
    trace.push(route);return;
  }
  if(route.startsWith('talk:')||route.startsWith('walk:talk:')){
    const id=route.split(':').at(-1);
    if(route.startsWith('talk:'))assert.equal(game.s.visit?.id,id);
    close();walk(id);choose('approached:'+id);return;
  }
  if(route==='close'){close();return}
  choose(route,options);
}
function back(){
  assert(page?.back,'No back route in '+page?.title);choose(page.back);
}
function checkpoint(){
  const expected=JSON.parse(db.get(saveKey));
  const fresh=new Career();
  assert.equal(storage(fresh,()=>({getItem:k=>db.get(k)})).load(),'');
  assert.deepEqual(JSON.parse(fresh.snapshot()),expected);
  return expected;
}
function mark(label){
  if(label==='offer')saleSnapshot=game.snapshot();
  const before=game.snapshot();
  for(let i=0;i<22;i++)tick();
  assert.equal(game.snapshot(),before,'Time or progress advanced in '+label);
  console.log('Page',label,page.title,buttons().join(', '));
}
tick();
action('journal');assert(!buttons().some(k=>k.startsWith('entry:')),'Unknown townspeople revealed');
action('journal:artists');assert(!buttons().some(k=>k.startsWith('entry:')),'Unknown artists revealed');
action('journal:opportunities');assert(!game.active().length);close();
travel('gallery');
await firstSale({action,close,mark,hasText:re=>re.test(text()),save:ok=>{
  const saved=checkpoint();assert(ok(saved),'Expected persisted action');return saved;
},check:(label,ok,detail)=>{assert(ok,label+' · '+detail);console.log(label,detail)}});
assert.equal(game.s.day,2);
assert(game.s.opportunities.some(o=>o.status==='completed'&&o.kind==='gift'));
// Branch from a real offer in separate careers. Each branch must expose
// its own button, update the correct record, and reject a second settlement.
for(const kind of ['full','discount','reserve','decline']){
  const branch=new Career().restore(saleSnapshot),journal=new Journal(branch);
  const route='deal:bob:'+kind;
  assert(choosePage(journal,'offer:bob').body.includes('data-career="'+route+'"'));
  const response=choosePage(journal,route);
  if(kind==='reserve'){
    assert.equal(response.title,'Reserved');assert.equal(branch.s.art.boat.reservation.id,'bob');
    assert(!branch.canOffer('boat','andy'));assert(!branch.s.ledger.length);
  }else if(kind==='decline'){
    assert.equal(response.title,'Offer declined');assert.equal(branch.s.art.boat.status,'displayed');assert(!branch.s.ledger.length);
  }else{
    assert.match(response.title,/Sold to Bob/);
    assert.equal(branch.s.ledger[0].amount,Math.round(WORKS.boat.price*(kind==='discount'?1-branch.s.rules.discount:1)));
  }
  const once=branch.snapshot();choosePage(journal,route);assert.equal(branch.snapshot(),once,'Duplicate '+kind);
}
action('journal:post');assert.equal(game.s.unread,0);assert.match(text(),/The Red Sail/);
action('journal:opportunities');assert.match(text(),/Meet Ruby O’Connell.*Waterfront.*ask about the work/i);
action('journal:artists');action('entry:ruby');assert.deepEqual(buttons().filter(r=>r.includes(':journal:ruby')),['view:boat:journal:ruby'],'Ruby should show only the work already sold by the player');
close();
action('inventory');assert(buttons().includes('inventory:stock:2'));
action('inventory:sold');action('inspect:boat');assert(!buttons().includes('price:boat'));assert.match(text(),/Sold to Bob/);
back();action('ledger');assert.match(text(),/Sale/);close();
travel(null);
action('here');action('walk:talk:ruby');action('ask:ruby:practice');
assert(!buttons().includes('ask:ruby:practice'),'Repeated topic still enabled');
action('ask:ruby:goal');action('portfolio:ruby');
assert(game.s.opportunities.some(o=>o.kind==='introduction'&&o.status==='completed'));
action('rep:ruby');action('sign:ruby:artist');assert.equal(game.s.people.ruby.career.contract.commission,.4);
if(buttons().includes('promise:ruby:yes'))action('promise:ruby:yes');
const cash=game.s.cash;
action('view:headland:portfolio:ruby');action('zoom:view:headland:portfolio:ruby');back();
assert.match(text(),/At the Foot of the Quarry/);action('acquire:headland:consignment');
assert.equal(game.s.cash,cash);assert.equal(game.s.art.headland.commission,.4);
action('portfolio:ruby');action('view:fox:portfolio:ruby');action('acquire:fox:direct');
assert.equal(game.s.cash,cash-WORKS.fox.cost);
action('choose:fox');action('hang:fox:2');assert.equal(game.s.wall[2],'fox');
action('inspect:fox');action('remove:2');assert.equal(game.s.art.fox.status,'storage');
action('inspect:fox');action('price:fox');
const original=game.s.art.fox.price;
const error=choosePage(book,'setprice:fox',{price:'-1'});
assert.equal(error.title,'One moment');assert.equal(original,game.s.art.fox.price);
action('setprice:fox',{price:String(original+10)});assert.equal(game.s.art.fox.price,original+10);
close();action('inventory');action('inventory:stock:2');action('hang:headland:2');assert.equal(game.s.wall[2],'headland');close();
action('here');action('walk:talk:ruby');action('portfolio:ruby');action('support:ruby');action('promote:ruby:window');
assert.equal(game.s.people.ruby.career.lastPromo,game.s.day);close();
travel('gallery');action('open');
const second=game.s.visit.id;assert.equal(second,'andy','The first satisfied customer should lead to Andy');
action('talk:andy');action('ask:andy:need');action('recommend:andy');action('show:andy:headland');
for(const key of ['',...Object.keys(PITCH)])assert(buttons().includes('pitch:andy:headland:'+key));
action('pitch:andy:headland:space');action('deal:andy:full');
assert.match(text(),/To the artist/);assert.equal(game.s.art.headland.owner,'andy');
assert.equal(game.s.ledger.at(-1).amount,-Math.round(WORKS.headland.price*.6));
assert(game.s.opportunities.some(o=>o.kind==='artist'&&o.status==='completed'&&o.sourced));
assert(game.s.opportunities.some(o=>o.kind==='referral'&&o.status==='completed'));
close();action('journal');action('journal:town');action('entry:andy');assert.match(text(),/At the Foot of the Quarry/);
close();action('clock');action('speed:0.5');assert.equal(game.s.speed,.5);action('speed:3');action('speed:1');
const time=game.s.minute;action('wait');assert.equal(game.s.minute,time+60);
const beforeClose=game.snapshot();
for(const cmd of ['save','load','menu'])assert(buttons().includes(cmd));
for(const cmd of ['new','export','import','cloud'])assert(!buttons().includes(cmd));
close();assert.equal(game.snapshot(),beforeClose,'Closing the calendar changed progress');checkpoint();
// Check every scheduled person using only commands actually returned by
// Here today. Navigation tests also cover each stop in the physical scene.
const all=[...ARTISTS,...COLLECTORS],tested=new Set();
for(const h of [8,9,10,11,12,13,14,15,16,17,18,19]){
  const sim=new Career();sim.advance(h*60-sim.s.minute);
  const journal=new Journal(sim);
  for(const place of [null,'insurance','cafe']){
    sim.s.location=place;
    const items=all.filter(id=>place?sim.place(id)===place:['steps','waterfront','street'].includes(sim.place(id))).map(id=>({type:'talk',id}));
    const here=choosePage(journal,'here',{items});
    for(const {id} of items){
      assert(here.body.includes('data-career="walk:talk:'+id+'"'));
      const greeting=choosePage(journal,'approached:'+id);
      assert.equal(greeting.title,PEOPLE[id].name);assert.equal(greeting.speaker,id);
      const replies=[...greeting.body.matchAll(/data-career="([^"]+)" data-reply="(\d+)"/g)];
      assert.deepEqual(replies.map(m=>m[2]),['1','2','3'],id+' reply shortcuts');
      assert.equal(new Set(replies.map(m=>m[1])).size,3,id+' distinct replies');
      const start=sim.snapshot();
      for(const [,route] of replies){
        const branch=new Career().restore(start);
        choosePage(new Journal(branch),route);
        assert.equal(branch.s.people[id].conversation.turns,1,id+' cannot select '+route);
      }
      assert(greeting.body.includes('data-career="typed:'+id+'"'));
      for(const n of sim.nodes(id)){
        const branch=new Career().restore(start);
        choosePage(new Journal(branch),'typed:'+id,{text:n.ask});
        assert.equal(branch.s.people[id].talked[n.id],branch.s.day,id+' could not ask '+n.id);
      }
      const entry=choosePage(journal,'entry:'+id);
      assert.equal(entry.title,PEOPLE[id].name);
      assert(!entry.body.includes('Around $'),'Undiscovered budget visible');
      tested.add(id);
    }
  }
}
assert.equal(tested.size,all.length);
console.log(trace.join(' → '));
console.log(seen.size+' distinct commands, '+panels.size+' panel titles, '+tested.size+' resident menus, '+steps+' town ticks, Bob sale and Andy referral with a 60% artist payment passed.');
