import assert from 'node:assert/strict';
import { coastRoom } from '../World/coast.js';
import { cottageRoom } from '../World/cottages.js';
import { shopRoom } from '../World/shops.js';
import { FloorMap } from '../World/path.js';

// The room modules only need a small Canvas2D surface for their signs/textures.
// Keep this harness entirely Node-only: no DOM, WebGL, browser, or network.
function gradient(){ return { addColorStop(){} }; }
function context(){
  const base={
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData(){},createLinearGradient:gradient,createRadialGradient:gradient,
  };
  return new Proxy(base,{get(target,key){
    if(key in target)return target[key];
    return ()=>{};
  }});
}
globalThis.document={createElement(name){
  assert.equal(name,'canvas');
  return {width:0,height:0,getContext(){return context()}};
}};

const cities=['haven','boston','chicago','nyc'];
const seasons=[0,1,2,3];
const cottages=['home','house0','house1','house2'];
const shops=['cafe','grocery'];
const radius=.3;
let checked=0;

function validateRoom(label,room,proxyTargets=null){
  assert(room?.root,`${label}: missing root`);
  assert(room?.spawn&&Number.isFinite(room.spawn.x)&&Number.isFinite(room.spawn.z),`${label}: missing spawn`);
  assert(room?.collision?.bounds,`${label}: missing collision bounds`);
  const targets=proxyTargets||room.targets;
  assert(Array.isArray(targets)&&targets.length>0,`${label}: missing targets`);
  const map=new FloorMap(room.collision.bounds,room.collision.obstacles);
  assert(map.clear(room.spawn.x,room.spawn.z,radius),`${label}: spawn blocked`);
  assert(Array.isArray(room.guestSpots)&&room.guestSpots.length>0,`${label}: missing guest spots`);
  for(const spot of room.guestSpots){
    assert(map.clear(spot.x,spot.z,radius),`${label}: guest spot blocked at ${spot.x},${spot.z}`);
    assert(map.path(room.spawn,spot,radius).length,`${label}: guest spot unreachable at ${spot.x},${spot.z}`);
  }
  for(const target of targets){
    for(const key of ['key','label','go','x','y','z','w','h','d','stop'])assert(target[key]!==undefined,`${label}/${target.key}: missing ${key}`);
    const destination=target.proxy ? (()=>{
      const dx=room.spawn.x-target.x,dz=room.spawn.z-target.z,dist=Math.hypot(dx,dz)||1;
      return {x:target.x+dx/dist*Math.max(.05,target.stop-.05),z:target.z+dz/dist*Math.max(.05,target.stop-.05)};
    })() : target;
    if(target.proxy)assert(map.clear(destination.x,destination.z,radius),`${label}/${target.key}: interaction point blocked`);
    assert(map.clear(destination.x,destination.z,radius)||map.path(room.spawn,destination,radius).length,`${label}/${target.key}: target unreachable`);
    const route=map.path(room.spawn,destination,radius);
    assert(route.length,`${label}/${target.key}: no route from spawn`);
    const end=route.at(-1);
    const checkPoint=target.proxy?destination:target;
    assert(Math.hypot(end.x-checkPoint.x,end.z-checkPoint.z)<=radius+.02,
      `${label}/${target.key}: route ends outside interaction stop`);
    checked++;
  }
  return {targets:targets.length,obstacles:room.collision.obstacles.length};
}

function shopTargets(room){
  return [
    {key:'cat',label:'Pet Biscuit',go:'biscuit',x:room.cat.x,y:room.cat.y,z:room.cat.z,w:1.12,h:.64,d:.94,stop:1.92,proxy:true},
    {key:'counter',label:'Shop counter',go:'counter',x:room.counter.x,y:.9,z:room.counter.z,w:5,h:1.95,d:1.3,stop:2.45,proxy:true},
    {key:'back',label:'Back to gallery',go:'home',x:room.exit.x,y:1.5,z:room.exit.z,w:2.65,h:3.15,d:.33,stop:1.92,proxy:true},
  ];
}

const report=[];
const failures=[];
function check(label,fn){
  try{report.push([label,fn()]);}
  catch(error){failures.push(`${label}: ${error.message}`);}
}
for(const city of cities)for(const season of seasons){
  check(`coast:${city}:${season}`,()=>validateRoom(`coast:${city}:${season}`,coastRoom(city,season)));
}
for(const kind of cottages)for(const season of seasons){
  check(`cottage:${kind}:${season}`,()=>validateRoom(`cottage:${kind}:${season}`,cottageRoom(kind,season)));
}
for(const kind of shops){
  check(`shop:${kind}`,()=>{
    const room=shopRoom(kind);
    return validateRoom(`shop:${kind}`,room,shopTargets(room));
  });
}

console.log(`Validated ${report.length} rooms, ${checked} targets, and real FloorMap routes.`);
for(const [label,stats] of report)console.log(`${label}: ${stats.targets} targets, ${stats.obstacles} obstacles`);
if(failures.length){
  console.error(`Defects found (${failures.length}):`);
  for(const failure of failures)console.error(`- ${failure}`);
  process.exitCode=1;
}
