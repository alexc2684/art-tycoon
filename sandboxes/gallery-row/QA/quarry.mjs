import './mock-only.cjs';
// Run with Node. The same FloorMap and dimensions drive the WebGL game.
import assert from 'node:assert/strict';
import {FloorMap} from '../World/path.js';
import {places,spawn,bounds,obstacles,ground} from '../World/quarry/row.js';
const map=new FloorMap(bounds,obstacles),r=.302;
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
let paths=0;
for(const p of [spawn,...places]){
 assert(map.clear(p.x,p.z,r),p.id||'spawn');
 for(const q of places){
   if(p===q)continue;
   const path=map.path(p,q,r);
   assert(path.length,p.id+' to '+q.id);
   let s=p;
   for(const w of path){
     const n=Math.ceil(dist(s,w)/.058);
     for(let k=0;k<n;k++){
       const t=map.step(s,(w.x-s.x)/(n-k),(w.z-s.z)/(n-k),r);
       assert(map.clear(t.x,t.z,r));
       assert(Math.abs(ground(s.x,s.z)-ground(t.x,t.z))<.03);
       s=t;
     }
   }
   assert(dist(s,q)<.001,p.id+' to '+q.id);paths++;
 }
}
assert.equal(ground(0,-6),3.024);
assert.equal(ground(0,2),0);
assert(!map.clear(6,-.2,r));
assert(!map.clear(0,9.9,r));
console.log(paths,'3D routes clear, including stairs, walls, and other residents.');
