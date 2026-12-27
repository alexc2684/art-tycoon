import '../sandboxes/gallery-row/QA/mock-only.cjs';
// Exercise the actual Gallery Row simulation. Only texture IO and drawing are
// stubbed. Time budgets below refer to simulated play, independent of CPU speed.
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [source, output] = process.argv.slice(2);
if (!source || !output) throw Error('Usage: node harness/gameplay.mjs PROJECT OUTPUT');
mkdirSync(output, {recursive:true});
const moduleAt = file => import(pathToFileURL(resolve(source,file)));
const seed = 0x51554152;
const checks = [], trace = [];
let frames = 0, simulated = 0;
const n = x => Math.round(x*1000)/1000;
const distance = (p,q) => Math.hypot(p.x-q.x,p.z-q.z);
const close = (x,y,tol,label) => assert(Math.abs(x-y)<=tol, label+' expected '+n(y)+', got '+n(x));

function mockTextures(){
  const gradient=()=>({addColorStop(){}});
  const paint=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},
    {get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={
    createElement(name){assert.equal(name,'canvas');return {getContext:()=>paint}},
    createElementNS(ns,name){
      assert.equal(name,'img');
      const image=new EventTarget();
      Object.defineProperty(image,'src',{set(src){image.source=src;image.dispatchEvent(new Event('load'))}});
      return image;
    }
  };
  globalThis.window={artPack:{}};
}

async function run(){
  mockTextures();
  const {Texture,Vector3}=await moduleAt('node_modules/three/build/three.module.js');
  const {RowGame}=await moduleAt('World/quarry/play.js');
  const {shops,places,spawn,overlook,ground}=await moduleAt('World/quarry/row.js');
  assert.deepEqual(shops.map(s=>s.id).sort(),['cafe','gallery','insurance']);
  assert.equal(places.length,4);
  const art=Object.fromEntries(['bay','fruit','boat'].map(k=>[k,new Texture({src:k})]));
  const g=new RowGame(art);
  let hz=40, current, start;
  // The world is recentered on every room change. Undo that translation
  // before measuring continuity so a teleport through a door cannot pass.
  const absolute = () => g.p.clone().sub(g.row.root.position);
  const note = action => current.actions.push({
    t:n(simulated-start), action, place:g.place||'street',
    xyz:absolute().toArray().map(n), yaw:n(g.yaw), goal:g.goal||undefined
  });
  function check(name, test){
    const begin=frames;
    start=simulated;
    current={name,actions:[]};
    trace.push(current);
    try {
      g.paused=false;g.load(null);g.reset();g.resize(1440,810);hz=40;
      note('spawn');
      const detail=test();
      note('complete');
      checks.push({name,ok:true,detail,frames:frames-begin,seconds:n(simulated-start)});
    }catch(e){
      note('failed');
      checks.push({name,ok:false,detail:e.message+' at '+n(simulated-start)+'s, '+(g.place||'street')+
        ' ['+absolute().toArray().map(n).join(', ')+']',frames:frames-begin});
      current.error=e.stack?.split('\n').slice(0,4).join('\n');
    }
  }
  function step(){
    const dt=1/hz, prev=absolute(), crossing=g.crossing;
    g.update(dt); frames++; simulated+=dt;
    const now=absolute();
    assert(now.distanceTo(prev)<=dt*6.5+.012,'unexplained jump of '+n(now.distanceTo(prev))+'m');
    if(!g.crossing){
      assert(g.map.clear(g.p.x,g.p.z,.302),'avatar overlapped a wall, character or fixture');
      close(g.p.y,g.place?0:ground(g.p.x,g.p.z),.001,'height above floor');
    }else if(crossing){
      const {shop,out}=crossing;
      const a=prev.z-shop.front,b=now.z-shop.front;
      if((out && a<0 && b>=0)||(!out && a>0 && b<=0)){
        close(now.x,shop.x,.14,'crossing the center of '+shop.name);
        const leaves=g.row.fronts[shop.id].leaves;
        assert(leaves.length && leaves.every(l=>Math.abs(l.hinge.rotation.y)>1.1),'walking through a closed door');
        note((out?'exit ':'enter ')+shop.id);
      }
    }
    const c=g.cam;
    if(c.isPerspectiveCamera)close(c.aspect,g.aspect,1e-6,'camera stretched after resize');
    assert(c.matrixWorld.elements.every(Number.isFinite)&&c.projectionMatrix.elements.every(Number.isFinite),'invalid camera matrix');
    assert(Math.abs(c.quaternion.length()-1)<1e-5 && g.camera.fov>20 && g.camera.fov<100,'invalid camera pose or field of view');
  }
  function advance(sec){
    for(let i=0;i<Math.round(sec*hz);i++)step();
  }
  function wait(cond,cap,what){
    const t=simulated;
    for(let i=0;i<Math.ceil(cap*hz)&&!cond();i++)step();
    assert(cond(),what+' failed to complete in '+cap+'s');
    return n(simulated-t);
  }
  function press(key){note('key '+key);g.key(key,true);g.key(key,false);step()}
  function hold(keys,sec){
    note('hold '+keys.join('+')+' '+sec+'s');
    keys.forEach(k=>g.key(k,true)); advance(sec); keys.forEach(k=>g.key(k,false));
  }
  function click(target,id){
    const pt=target.clone().project(g.cam);
    assert(Math.abs(pt.x)<1&&Math.abs(pt.y)<1&&Math.abs(pt.z)<1,'offscreen target '+id);
    const hit=g.hit(pt.x,pt.y);
    note('tap '+[n(pt.x),n(pt.y)]+' '+(id||'floor'));
    if(id){
      assert.equal(hit?.id,id,'expected '+id+', got '+(hit?.id??'no target'));
      g.action(hit.id);
    }else{
      assert(hit?.pos,'missing floor pick');
      close(distance(hit.pos,target),0,.02,'ground pick');
      g.go(hit.pos);
    }
    step();
  }
  const stopped=()=>!g.crossing&&!g.route.length&&!g.entry;
  check('Walking, running, analog steering and braking',()=>{
    const walk=[];
    for(hz of [40,60,120]){
      press('r');hold(['w'],.5);advance(.4);
      walk.push(n(spawn.z-g.p.z));
      close(g.p.x,spawn.x,.005,'strafe while walking straight');
      close(walk.at(-1),1.34,.03,'0.5 second walk');
    }
    press('r');hold(['w','d','shift'],.5);advance(.4);
    const diagonal=distance(g.p,spawn);
    close(diagonal,2.475,.05,'diagonal sprint speed');
    press('r');note('thumbstick right');g.stick={x:1,z:0};advance(.5);g.stick=null;advance(.5);
    close(g.p.x-spawn.x,walk[0],.02,'thumbstick vs keyboard');
    const rest=g.p.clone();advance(.6);
    assert(rest.distanceTo(g.p)<.001,'avatar drifts after release');
    return 'Walk distance at 40/60/120 Hz '+walk.join('/')+'m, sprint '+n(diagonal)+'m, idle drift <1mm';
  });
  check('Manual collision, wall slide and tap-to-walk',()=>{
    hold(['shift','s'],1.5);
    close(g.p.z,g.local.bounds.maxZ-.302,.02,'waterfront edge');
    const hit=g.p.clone();hold(['s','d'],.5);
    assert(g.p.x>hit.x+.6,'caught on waterfront edge');
    press('r');hold(['a','shift'],1.8);
    const bob=g.row.residents.find(r=>r.root.name==='Bob').root.position;
    assert(g.p.x>bob.x&&distance(g.p,bob)<.9,'walked through Bob or hit a phantom obstacle');
    press('r');const target=new Vector3(spawn.x+1.42,0,spawn.z-.37);
    click(target);assert(g.focus.visible,'no path marker on floor tap');
    wait(stopped,1.5,'short tap route');
    close(distance(g.p,target),0,.025,'arrival at ground marker');
    assert(!g.focus.visible,'path marker still visible after arriving');
    return 'Blocked sea edge and resident, slid along boundary, arrived at marker within 2.5cm';
  });
  check('Pause, map, cancellation and input priority',()=>{
    press('1');advance(.25);assert(g.route.length);
    press('h');assert(g.paused);
    const t=g.time,p=g.p.clone(),yaw=g.yaw,d=g.distance;
    hold(['w','shift'],.5);press('m');press('4');g.orbit(.3,.4);g.zoom(.4);
    assert(g.paused&&!g.wide&&!g.hit(0,0)&&g.time===t&&g.p.equals(p)&&g.yaw===yaw&&g.distance===d,'help failed to freeze simulation');
    press('escape');assert(!g.paused);
    press('4');advance(.25);press('escape');const stop=g.p.clone();advance(.5);
    assert(stopped()&&g.p.equals(stop),'cancelled route kept moving');
    press('1');advance(.1);hold(['d'],.3);
    assert(!g.goal&&stopped(),'manual motion failed to cancel autowalk');
    press('m');assert(g.wide);const mapStart=g.p.clone();advance(.4);
    assert(g.p.equals(mapStart),'map moved avatar');
    press('escape');assert(!g.wide&&!g.paused);
    return 'Help blocks world input; Escape cancels paths and closes overlays; WASD takes over';
  });
  for(const [width,height,fps] of [[1440,810,40],[390,844,60]]){
    check('Continuous streets and doorways '+width+'×'+height,()=>{
      hz=fps;g.resize(width,height);
      const durations=[];
      for(const [index,s] of shops.entries()){
        press('m');assert(g.wide);
        click(new Vector3(s.x,1.42,s.front+.35),'go:'+s.id);
        const entry=wait(()=>g.place===s.id&&stopped(),11,'entry to '+s.id);
        assert(!g.wide&&g.throughDoor,'entered without walking through door');
        close(distance(g.p,g.local.spawn),0,.02,'arrival at interior');
        assert(Math.cos(g.yaw)>.95,'camera looks back out on entry');
        advance(.55);
        assert(g.row.fronts[s.id].leaves.every(l=>Math.abs(l.hinge.rotation.y)<.1),'door failed to close');
        g.orbit(-Math.PI,0);step();
        const mode=['tap','E','walk'][(index+(width<500?1:0))%3];
        if(mode==='tap')click(new Vector3(g.local.doorX,1.74,3.35),'door');
        else {
          note('approach exit');g.go({x:g.local.doorX,z:2.12});
          wait(stopped,2,'approach from room');assert(g.atDoor());
          if(mode==='E')press('e');else hold(['w'],.42);
        }
        const exit=wait(()=>!g.place&&stopped(),3,'exit '+s.id);
        assert(g.near()?.id===s.id&&Math.cos(g.yaw)<-.95,'wrong return point or exit orientation');
        close(g.p.x,s.x,.02,'street door alignment');
        assert(Math.cos(g.player.root.rotation.y)>.9,'actor faces into shop after exit');
        durations.push(s.id+' '+entry+'s in, '+mode+' '+exit+'s to settle');
      }
      assert.equal(current.actions.filter(a=>/^(enter|exit) /.test(a.action)).length,6,'missed a physical door crossing');
      return durations.join(' | ');
    });
  }
  check('Stair ascent, overlook, descent and quick exit',()=>{
    press('m');
    click(new Vector3(overlook.x,ground(overlook.x,overlook.z),overlook.z),'go:steps');
    const up=wait(()=>stopped()&&g.p.y>2&&Math.cos(g.yaw)<-.99,6,'climb and turn');
    close(distance(g.p,overlook),0,.03,'lookout position');
    assert(g.near()?.id==='steps');note('lookout');
    press('2');
    const down=wait(()=>g.place==='gallery'&&stopped(),9,'steps to gallery');
    press('escape');assert(!g.place&&g.near()?.id==='gallery');
    press('e');wait(()=>g.place==='gallery'&&stopped(),4,'re-enter with E');
    press('backspace');assert(!g.place&&g.near()?.id==='gallery');
    return 'Climb and face water '+up+'s, descend and reach gallery '+down+'s, E and quick exit verified';
  });
  // Regression found by seeded walks. A legal spot wedged between a
  // tree and the western edge used to lose every destination on the map.
  check('Route from the western boundary beside the tree',()=>{
    press('1');wait(()=>g.place==='insurance'&&stopped(),10,'enter insurance');
    press('escape');hold(['a','shift'],1.55);advance(.4);
    hold(['s'],.55);advance(.35);
    note('western boundary');
    close(g.p.x,g.local.bounds.minX+.302,.01,'reach western edge');
    const west=g.p.clone();
    press('3');
    assert(g.route.length,'all routes lost at western tree');
    const t=wait(()=>stopped()&&g.p.y>2,12,'route out of western corner to stairs');
    // Also probe other tight corners, including any added by later edits.
    const r=.302, b=g.map.bounds;
    let probes=0;
    function probe(x,z){
      if(!g.map.clear(x,z,r))return;
      const route=g.map.path({x,z},overlook,r);
      assert(route.length&&distance(route.at(-1),overlook)<.03,'no path from legal point ['+n(x)+', '+n(z)+']');
      probes++;
    }
    for(const o of g.map.obstacles)for(let i=0;i<32;i++){
      const a=Math.cos(i*Math.PI/16),c=Math.sin(i*Math.PI/16);
      probe(o.x+Math.sign(a)*o.w/2+a*(r+.00001),o.z+Math.sign(c)*o.d/2+c*(r+.00001));
    }
    for(let x=b.minX+r;x<b.maxX-r;x+=.1)for(const z of [b.minZ+r,b.maxZ-r])probe(x,z);
    for(let z=b.minZ+r;z<b.maxZ-r;z+=.1)for(const x of [b.minX+r,b.maxX-r])probe(x,z);
    return 'Path from ['+n(west.x)+', '+n(west.z)+'] to steps in '+t+'s; '+probes+' legal perimeter and obstacle points routed';
  });
  check('Camera recovery after seeded mixed input',()=>{
    let state=seed;
    const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    for(const s of [null,...shops]){
      if(s){
        press(String(places.indexOf(s)+1));wait(()=>g.place===s.id&&stopped(),10,'enter '+s.id);
      }
      note('seeded sweep '+(s?.id||'street'));
      for(let i=0;i<48;i++){
        if(i%8===0)g.resize(...[[390,844],[1024,768],[1920,1080]][(i/8)%3]);
        g.orbit((random()-.5)*1.77,(random()-.5)*.99);
        g.zoom((random()-.5)*3.2);
        const key=['w','a','s','d'][Math.floor(random()*4)];
        g.key(key,true);advance(.1);g.key(key,false);
        assert(g.distance>=1.7&&g.distance<=(g.place?5.2:10.2),'zoom exceeded lens limits');
        assert(!g.crossing&&g.place===(s?.id??null),'unexpected location change during orbit');
      }
      press('r');close(distance(g.p,g.local.spawn),0,.001,'reset position');
      assert(g.player.root.visible&&stopped()&&!g.wide&&Math.cos(g.yaw)>.99,'reset did not restore usable view');
      if(s)press('escape');
      press('r');
    }
    return '192 repeatable move, orbit and zoom bursts across street and interiors, 24 viewport changes';
  });
}

try { await run(); }
catch(err) { checks.push({name:'Gameplay harness startup',ok:false,detail:err.stack||String(err)}); }
const ok=checks.length>0&&checks.every(c=>c.ok);
writeFileSync(join(output,'trace.json'),JSON.stringify({seed,units:'seconds and world metres',trace},null,2)+'\n');
writeFileSync(join(output,'result.json'),JSON.stringify({ok,checks,seed,frames,simulatedSeconds:n(simulated),trace:'trace.json'},null,2)+'\n');
console.log('Gameplay '+checks.filter(c=>c.ok).length+'/'+checks.length+', '+frames+' simulation steps, '+n(simulated)+'s');
for(const c of checks)if(!c.ok)console.error(c.name+' — '+c.detail);
if(!ok)process.exitCode=1;
