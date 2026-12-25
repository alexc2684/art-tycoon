import * as T from 'three';
import {makeRoom} from './cove-room.js';
import {bindStudioControls} from './studio-controls.js';
import {covePerson} from './cove-folk.js';
import {FloorMap} from './path.js';
import {shadow} from './venue.js';
import {furniture} from './furniture.js';

const {PI,cos,sin,atan2,hypot}=Math;
const {clamp,damp}=T.MathUtils;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>atan2(b.x-a.x,b.z-a.z);
const rect=(i,v)=>{
 const [w,d]=[[2.01,.7],[.89,.9],[1.97,.93],[.78,.76]][i];
 return {x:v.x,z:v.z,w:v.r%2?d:w,d:v.r%2?w:d}
};
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+.10&&Math.abs(a.z-b.z)<(a.d+b.d)/2+.10;
const angle=(a,b,dt)=>a+Math.atan2(sin(b-a),cos(b-a))*(1-Math.exp(-13*dt));

export function studio(el,api){
 const s=api.state,space=s.loft,slots=s.capacity;
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
 if(!gl)return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),room=makeRoom(scene,api),cam=new T.PerspectiveCamera(48,1,.035,65),top=new T.OrthographicCamera(-5,5,4,-4,.01,45);
 scene.background=new T.Color(0x314e50);
 const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
 const people=new Map(),targets=[],decor=new Map(),dimensions=room.bounds;
 const spawn={x:-.53,z:.94},entry={x:0,z:2.58};
 let map=new FloorMap(dimensions,room.obstacles),actor,avatar,plan=false,edit=null,active=false;
 let yaw=0,pitch=.198,distance=3.28,walk=[],time=0,last=performance.now(),handle,width,height,lastSave=0,previous='',stopped=false;
 const pos=()=>actor.root.position;
 const btn=(name,label,cls='')=>'<button type="button" class="'+cls+'" data-room="'+name+'">'+label+'</button>';
 el.className='loft coveStudio';
 el.innerHTML='<div class="viewButtons"></div><div class="floorAction"></div><div class="buildBar"></div><div class="galleryGuests"></div><div class="moveDisk" aria-label="Walk"><span></span></div>';
 el.prepend(canvas);canvas.tabIndex=0;canvas.setAttribute('aria-label','Gallery. Tap a painting to inspect it or the floor to walk.');
 const find=key=>el.querySelector('.'+key),tools=find('viewButtons'),bar=find('buildBar'),guests=find('galleryGuests'),near=find('floorAction');
 const pointer=new T.Mesh(new T.RingGeometry(.115,.146,36),new T.MeshBasicMaterial({color:0xffefd0}));
 pointer.rotation.x=-PI/2;pointer.visible=false;scene.add(pointer);
 const zone=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.49,depthWrite:false}));
 zone.rotation.x=-PI/2;zone.visible=false;scene.add(zone);
 const plane=new T.BoxGeometry(1,1,1),hitMaterial=new T.MeshBasicMaterial({visible:false});
 function target(name,label,go,x,y,z,w,h,d,unit){
  const obj=new T.Mesh(plane,hitMaterial);obj.scale.set(w,h,d);obj.position.set(x,y,z);obj.updateMatrixWorld();
  obj.userData={name,label,go,unit};targets.push(obj)
 }
 function resetTargets(){
  targets.length=0;
  room.frames.forEach((f,i)=>target('piece:'+i,api.work(s.wall[i])?.name||'Hang a work','piece:'+i,f.x,f.y,f.z+.056,f.side+.27,f.side+.4,.26));
  target('door','Go outside','go:town',0,1.4,room.front-.29,1.72,2.84,.32);
  target('mail','Read mail','mail',-1.34,1.24,room.front-.16,.62,.75,.35);
  target('desk','Open ledger','ledger',-room.half+.67,.65,-.12,1.36,1.4,1.66);
  target('story','Unpack art','works',-room.half+.58,.53,-2.73,1.14,.96,.66);
  for(const [key,a] of people)target(key,'Talk to '+a.name,a.command,a.root.position.x,.86,a.root.position.z,.72,1.85,.6,a);
  for(const [i,m] of decor)if(m.visible){
   const b=rect(i,space.furniture[i]);target('item:'+i,api.itemName(i),['sit','care','works','sculpture'][i],b.x,.57,b.z,b.w,1.15,b.d)
  }
 }
 function add(role,id,where){
   const a=covePerson(role,id);a.root.position.set(where.x,.008,where.z);a.root.rotation.y=where.f??PI;
   shadow(a.root,0,0,1.05,.72,.67,.015);scene.add(a.root);return a
 }
 function canStand(p){return p&&map.clear(p.x,p.z,.27)}
 function validSpot(preferred){
   for(const pt of [preferred,spawn,entry,{x:0,z:0},{x:1.88,z:-.51},{x:-.42,z:-1.56}])if(canStand(pt))return pt;
   return entry
 }
 function repaint(){
   room.paint(s);room.roof.visible=!plan;
   el.classList.toggle('isPlan',plan);el.classList.toggle('editing',!!edit);
   el.closest('.studio')?.classList.toggle('isBuilding',plan);
   tools.innerHTML=btn('walk','Walk',plan?'':'sel')+btn('build','Build',plan?'sel':'')+btn('center','Center')+btn('how','?');
   if(!edit)bar.innerHTML='';
   zone.visible=!!edit;
   if(plan){near.innerHTML='';active=false}
 }
 function sync(){
   if(stopped)return;
   const all=s.items.filter(i=>space.furniture[i]);
   map=new FloorMap(dimensions,room.obstacles.concat(all.map(i=>rect(i,space.furniture[i]))));
   if(avatar!==space.avatar||!actor){
    const start=validSpot(actor?.root.position||space.studio);
    actor?.root.removeFromParent();actor=add('host',space.avatar,start);avatar=space.avatar;
    if(start===space.studio)yaw=space.studio.yaw||0;
   }
   for(const i of all)moveObject(i,space.furniture[i]);
   const wanted=new Set();
   for(const v of s.visitors){
     const key='guest:'+v.id;wanted.add(key);
     if(!people.has(key)){
       const a=add('guest',v.id,{x:entry.x+(v.place-1)*.47,z:entry.z});
       a.command='chat:'+v.id;a.name=api.guest(v.id);people.set(key,a)
     }
     const a=people.get(key),index=s.wall.indexOf(v.focus);
     const slot=v.focus!=null&&index>=0?index:v.place%slots,f=room.frames[slot];
     const point=validSpot({x:f.x+(v.place-1)*.3,z:-1.56+v.place*.21});
     a.work=s.wall[slot];a.look=f;
     if(!a.destination||dist(point,a.destination)>.04){a.destination=point;a.trail=map.path(a.root.position,point,.24)}
   }
   for(const i of s.staff){
     const key='staff:'+i;wanted.add(key);
     if(!people.has(key)){
       const a=add('staff',i,validSpot({x:i?room.half-1.08:-room.half+1.15,z:1.47,f:i?-1.63:1.63}));
       a.name=api.employee(i);a.command='assist:'+i;people.set(key,a)
     }
   }
   for(const [k,a] of people)if(!wanted.has(k)){a.root.removeFromParent();people.delete(k)}
   const sig=Array.from(wanted).join(',');
   if(sig!==previous){guests.innerHTML=[...people.values()].map(a=>'<button data-act="'+a.command+'">'+api.esc(a.name.split(' ')[0])+'</button>').join('');previous=sig}
   resetTargets();repaint()
 }
 function size(){
  width=Math.max(1,el.clientWidth);height=Math.max(1,el.clientHeight);
  const ratio=width/height;
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(2500000/(width*height))));
  renderer.setSize(width,height,false);
  cam.aspect=ratio;cam.fov=clamp(49+(1.5-ratio)*12,46,76);cam.updateProjectionMatrix();
  const h=Math.max(3.72,(room.half+.44)/ratio);
  top.top=h;top.bottom=-h;top.right=h*ratio;top.left=-h*ratio;
  top.position.set(0,11,3.5);top.lookAt(0,0,0);top.updateProjectionMatrix()
 }
 const observer=new ResizeObserver(size);observer.observe(el);size();
 function camera(){
  const p=pos(),narrow=width/height<1;
  const shoulder=.53,target=new T.Vector3(p.x+cos(yaw)*shoulder,1.76,p.z+sin(yaw)*shoulder);
  target.x=clamp(target.x,-room.half+.42,room.half-.42);
  target.z=clamp(target.z,-2.77,2.71);
  const dir=new T.Vector3(-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
  let cap=distance+(narrow?2.45:0);
  function limit(k,min,max){if(Math.abs(dir[k])>.0001)cap=Math.min(cap,((dir[k]>0?max:min)-target[k])/dir[k])}
  limit('x',-room.half+.22,room.half-.22);limit('z',-2.87,narrow?7.7:5.68);limit('y',.38,3.23);
  cam.position.copy(target).addScaledVector(dir,Math.max(.19,cap));cam.lookAt(target);
  room.frontWall.visible=!plan&&cam.position.z<room.front-.48;
  actor.root.visible=plan||cap>.94;
  cam.updateMatrixWorld()
 }
 function center(){yaw=0;pitch=.198;distance=3.28}
 function savePosition(){
  const p=pos();space.studio={x:p.x,z:p.z,f:actor.root.rotation.y,yaw};
 }
 function recover(){
   clearEdit();setPlan(false);center();const p=validSpot(spawn);pos().set(p.x,.011,p.z);actor.root.rotation.y=PI;walk=[];pointer.visible=false;savePosition();api.save()
 }
 function nearest(){
   return targets.filter(o=>dist(pos(),o.position)<(o.userData.name.startsWith('piece:')?1.96:1.54)).sort((a,b)=>dist(a.position,pos())-dist(b.position,pos()))[0]
 }
 function action(o){
    if(!o)return;
    const d=o.userData;
    if(d.go==='sit'){api.notify('A good spot to take in the whole wall.');return}
    walk=[];pointer.visible=false;savePosition();api.run(d.go)
 }
 function tap(x,y){
   const r=canvas.getBoundingClientRect(),camera=plan?top:cam;
   ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},camera);
   const hit=ray.intersectObjects(targets,false).map(item=>item.object).find(o=>
     room.frontWall.visible||!['door','mail'].includes(o.userData.name));
   const pt=ray.ray.intersectPlane(ground,new T.Vector3());
   if(edit&&pt){
     edit.x=Math.round(clamp(pt.x,-room.half+.4,room.half-.4)*10)/10;
     edit.z=Math.round(clamp(pt.z,-2.72,2.85)*10)/10;check();return
   }
   if(hit){
      if(plan&&hit.userData.name.startsWith('item:'))return beginPlace(+hit.userData.name.split(':')[1]);
      return action(hit)
   }
   if(plan)return;
   if(pt){walk=map.path(pos(),pt,.27);if(walk.length){const p=walk.at(-1);pointer.position.set(p.x,.024,p.z);pointer.visible=true}}
 }
 function moveObject(i,v){
   let obj=decor.get(i);
   if(!obj){obj=furniture(i);obj.scale.setScalar(.75);scene.add(obj);decor.set(i,obj)}
   obj.position.set(v.x,.018,v.z);obj.rotation.y=v.r*PI/2;obj.visible=true;
 }
 function check(){
   const v=edit,r=rect(v.i,v),others=room.obstacles.concat(s.items.filter(i=>i!==v.i&&space.furniture[i]).map(i=>rect(i,space.furniture[i])));
   const test=new FloorMap(room.bounds,others.concat(r));
   let ok=r.x-r.w/2>dimensions.minX&&r.x+r.w/2<dimensions.maxX&&r.z-r.d/2>dimensions.minZ&&r.z+r.d/2<dimensions.maxZ&&!others.some(o=>overlap(r,o));
   ok=ok&&test.clear(0,2.63,.36)&&test.clear(pos().x,pos().z,.32)&&room.frames.every(f=>test.clear(f.x,-1.54,.32)&&test.path(entry,{x:f.x,z:-1.54},.27).length>0);
   ok=ok&&[...people.values()].every(a=>test.clear(a.root.position.x,a.root.position.z,.26));
   edit.ok=ok;zone.position.set(r.x,.028,r.z);zone.scale.set(r.w,r.d,1);zone.material.color.set(ok?0x46db92:0xf04827);
   moveObject(v.i,v);bar.querySelector('[data-room=place]').disabled=!ok
 }
 function clearEdit(){
   if(edit){const v=space.furniture[edit.i];if(v)moveObject(edit.i,v);else if(decor.has(edit.i))decor.get(edit.i).visible=false}
   edit=null;zone.visible=false;bar.innerHTML=''
 }
 function setPlan(value){clearEdit();plan=value;walk=[];pointer.visible=false;repaint()}
 function beginPlace(i){
   setPlan(true);
   edit={i,...(space.furniture[i]||{x:1.1,z:.4,r:0})};
   bar.innerHTML=btn('rotate','Rotate')+btn('cancel','Cancel')+btn('place',s.items.includes(i)?'Place':'Buy · '+api.price(i),'place3');
   repaint();check()
 }
 function placeObject(){
   if(!edit?.ok)return;
   const {i,x,z,r}=edit;
   if(!s.items.includes(i)&&!api.buy(i))return;
   space.furniture[i]={x,z,r};edit=null;sync();api.applied();api.save()
 }
 const commands={
   tap,center,recover,rotate(dx,dy){if(!plan){yaw-=dx*.006;pitch=clamp(pitch+dy*.004,-.28,.65)}},
   zoom(v){distance=clamp(distance+v*3,1.05,4.65)},
   interact(){if(plan)placeObject();else action(nearest())},
   place:placeObject,escape:()=>setPlan(false),build:()=>setPlan(!plan),walk:()=>setPlan(false),cancel:()=>setPlan(false),
   how:()=>api.run('controls'),turn:()=>{if(edit){edit.r=(edit.r+1)%4;check()}}
 };
 const ctrl=bindStudioControls({canvas,stick:find('moveDisk'),blocked:api.blocked,commands});
 function click(e){
   const k=e.target.closest('[data-room]')?.dataset.room;
   if(k&&!api.blocked()){e.preventDefault();e.stopPropagation();commands[k==='rotate'?'turn':k]?.()}
 }
 el.addEventListener('click',click);
 function step(a,route,meters,dt){
   const p=a.root.position;if(!route?.length)return 0;
   const next=route[0],d=dist(p,next),k=Math.min(1,meters/Math.max(.001,d));
   const n=map.step(p,(next.x-p.x)*k,(next.z-p.z)*k,.25),moved=dist(n,p);
   if(moved>.0001)a.root.rotation.y=angle(a.root.rotation.y,facing(p,n),dt);
   p.x=n.x;p.z=n.z;if(d<=meters+.005||moved<.00001)route.shift();
   return moved
 }
 function tick(now){
  if(stopped)return;
  handle=requestAnimationFrame(tick);
  const dt=Math.min((now-last)/1000,.07);last=now;time+=dt;
  const p=pos(),input=ctrl.move(),live=!api.blocked()&&!plan;
  let movement=0;
  if(live){
    yaw+=input.turn*dt*2;
    if(input.x||input.z){
     walk=[];const rate=dt*(input.run?3.12:1.87);
     const n=map.step(p,(input.x*cos(yaw)+input.z*sin(yaw))*rate,(input.x*sin(yaw)-input.z*cos(yaw))*rate,.27);
     movement=dist(n,p);if(movement>0)actor.root.rotation.y=angle(actor.root.rotation.y,facing(p,n),dt);
     p.x=n.x;p.z=n.z;
     if(p.z>2.83&&Math.abs(p.x)<.89&&n.z>2.83){recover();api.run('go:town');return}
    }else movement=step(actor,walk,dt*2.46,dt);
    if(!walk.length)pointer.visible=false;
    savePosition();if(time-lastSave>2){api.save();lastSave=time}
  }
  actor.animate(api.motion()?time:0,dt,movement,false);
  for(const a of people.values()){
    const d=live?step(a,a.trail,dt*1.29,dt):0;
    if(!d&&a.look)a.root.rotation.y=angle(a.root.rotation.y,facing(a.root.position,a.look),dt);
    a.animate(api.motion()?time:0,dt,d,false);
  }
  for(const target of targets)if(target.userData.unit){
    const p=target.userData.unit.root.position;target.position.x=p.x;target.position.z=p.z;target.updateMatrixWorld()
  }
  const n=live?nearest():null;
  if(active!==n){near.innerHTML=n?btn('interact',api.esc(n.userData.label),'floorPrompt'):'';active=n}
  camera();renderer.render(scene,plan?top:cam)
 }
 function release(){
  stopped=true;cancelAnimationFrame(handle);ctrl.release();observer.disconnect();el.removeEventListener('click',click);
  el.closest('.studio')?.classList.remove('isBuilding');
  const assets=new Set();scene.traverse(o=>{if(o.geometry)assets.add(o.geometry);if(o.material){assets.add(o.material);if(o.material.map)assets.add(o.material.map)}});
  assets.forEach(o=>o.dispose());renderer.dispose();el.replaceChildren()
 }
 sync();tick(last);
 return {sync,release,mode:()=>plan?'plan':'walk',beginPlace,recover,
   watching:id=>{const a=people.get('guest:'+id);return a&&!a.trail?.length?a.work:null},
   approach:key=>action(targets.find(o=>o.userData.name===key)),
   state:()=>({x:pos().x,z:pos().z,yaw,mode:plan?'plan':'walk',gallery:'cove',capacity:slots,actors:[...people.keys()],walls:room.frames.map((f,i)=>({x:f.x,z:f.z,id:s.wall[i]}))})}
}
