import './mock-only.cjs';
// Construct the real Three.js level in Node, replacing only the browser's
// canvas drawing calls and image decoding. No GPU or web server required.
import assert from 'node:assert/strict';
import {Texture,Vector3} from 'three';
import {RowGame} from '../World/quarry/play.js';
import {shops,places} from '../World/quarry/row.js';

const labels=[];
const gradients=()=>({addColorStop(){}});
const paint=new Proxy({createLinearGradient:gradients,createRadialGradient:gradients,
  fillText(s){labels.push(s)}},{get:(o,k)=>o[k]??(()=>{})});
globalThis.document={
  createElement(name){assert.equal(name,'canvas');return {getContext:()=>paint}},
  createElementNS(ns,name){
    assert.equal(name,'img');
    const img=new EventTarget();
    Object.defineProperty(img,'src',{set(src){img.source=src;img.dispatchEvent(new Event('load'))}});
    return img;
  }
};
globalThis.window={artPack:{}};
const keys=['bay','fruit','boat'];
const game=new RowGame(Object.fromEntries(keys.map(key=>[key,new Texture({src:key,source:key})])));
const tick=()=>game.update(1/40);
const waitFor=(finish,description)=>{
  for(let i=0;i<520&&!finish();i++)tick();
  assert(finish(),description);
};
const press=key=>{game.key(key,true);game.key(key,false);tick()};
const close=(a,b)=>assert(Math.abs(a-b)<1e-4,a+' vs '+b);
const cast=[game.player,...game.row.residents,game.rooms.cafe.resident,game.rooms.insurance.resident];
assert.deepEqual(cast.map(actor=>actor.root.name).sort(),['Andy','Bob','Ethan','Julia','Player']);
assert.deepEqual(Object.keys(game.rooms).sort(),['cafe','gallery','insurance']);
assert.deepEqual(places.map(x=>x.id),['insurance','gallery','steps','cafe']);
assert(!labels.some(s=>/Frame Shop|Lenny|Playhouse|Tonight|Coat Check/i.test(s)));

function checkWorks(){
  const gallery=game.rooms.gallery;
  assert.equal(gallery.frames.length,3);
  const hung=[];
  game.scene.traverse(m=>{
    const key=m.material?.map?.image?.source;
    if(!keys.includes(key))return;
    const parent=gallery.frames.find(frame=>frame.root.getObjectById(m.id));
    assert(parent?.root.visible,'Artwork outside an active Harborlight frame');
    assert(!m.userData.action&&!parent.root.userData.action);
    hung.push(key);
  });
  assert.deepEqual(hung.sort(),[...keys].sort());
}
tick();checkWorks();
for(const size of [[1440,810],[390,844]]){
  game.resize(...size);
  press('m');assert(game.pins.visible);
  const location=game.locator.position.clone().project(game.cam);
  const player=game.p.clone().add(new Vector3(0,.95,0)).project(game.cam);
  assert(Math.hypot(player.x-location.x,player.y-location.y)<.001);
  for(const [i,pin] of game.destinations.entries()){
    const pt=pin.position.clone().project(game.cam);
    assert(Math.abs(pt.x)<.94&&Math.abs(pt.y)<.8);
    assert.equal(game.hit(pt.x,pt.y)?.id,'go:'+places[i].id);
  }
  for(const s of shops){
    const pt=new Vector3(s.x,1.49,s.front+.58).project(game.cam);
    assert(Math.abs(pt.x)<1&&Math.abs(pt.y)<1);
    assert.equal(game.hit(pt.x,pt.y)?.id,'go:'+s.id);
  }
  press('escape');assert(!game.pins.visible);
  for(const s of shops){
    const index=places.indexOf(s)+1;
    press(String(index));
    waitFor(()=>game.place===s.id,'approach '+s.id);
    const local=game.local;
    close(local.doorX+s.cx,s.x);
    while(game.entry){tick();assert(game.map.clear(game.p.x,game.p.z,.302))}
    for(const key of ['1','2','3','4','5','e'])press(key);
    assert.equal(game.local,local);
    checkWorks();
    game.orbit(-Math.PI,0);tick();
    const pt=new Vector3(local.doorX,1.72,3.35).project(game.cam);
    assert.equal(game.hit(pt.x,pt.y)?.id,'door');
    game.action('door');
    waitFor(()=>!game.place,'leave '+s.id);
    close(game.p.x,s.x);
    assert.equal(game.near()?.id,s.id);
  }
  press('3');
  waitFor(()=>game.p.y>2.1&&Math.cos(game.yaw)<-.99,'lookout');
  press('m');
  const you=game.locator.position.clone().project(game.cam);
  const stairs=game.destinations[2].position.clone().project(game.cam);
  assert.equal(game.hit(stairs.x,stairs.y)?.id,'go:steps');
  assert(Math.hypot((stairs.x-you.x)*size[0]/2,(stairs.y-you.y)*size[1]/2)>36);
  press('escape');press('r');press('5');assert(!game.route.length);
}
checkWorks();
console.log('Verified 5 actors, 3 buildings, 3 fixed paintings, doors, map, and steps on desktop and portrait layouts.');
