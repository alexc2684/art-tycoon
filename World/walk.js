import * as T from 'three';
import {venue,group,stands,shadow,barriers,boothX} from './venue.js';
import {shopRoom} from './shops.js';
import {coastRoom} from './coast.js';
import {cottageRoom} from './cottages.js';
import {person} from './person.js';
import {covePerson} from './cove-folk.js';
import {FloorMap} from './path.js';
import {furniture} from './furniture.js';

const {clamp,damp}=T.MathUtils, PI=Math.PI;
const dims=[[2.57,.85,.5],[1.04,1.04,2.08],[2.55,1.14,1.57],[.88,.88,2.4]];
const initial=[[-2.55,-1.4,0],[6.75,2,0],[-5.5,.35,1],[4.6,-1,0],[-5.75,-2.5,0],[-3.65,-2.5,0],[0,-2.5,0],[3.65,-2.5,0],[5.75,-2.5,0]];
for(let j=0;j<5;j++)dims.push([2.98,.47,3.62]);
const R=.32;
const look=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const angle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const vec=(x,y,z)=>new T.Vector3(x,y,z),xz=(x,z)=>({x,z});
const facing=(a,d)=>xz(Math.sin(a)*d,Math.cos(a)*d);
const sum=(a,b)=>xz(a.x+b.x,a.z+b.z);
const boxOf=({i,x,z,r})=>({x,z,w:dims[i][r%2?1:0],d:dims[i][r%2?0:1]});
const touches=(a,b,d)=>Math.abs(a.x-b.x)<(a.w+b.w)*.5+d&&Math.abs(a.z-b.z)<(a.d+b.d)*.5+d;
const nearest=(a,b)=>Math.hypot(Math.max(0,Math.abs(a.x-b.x)-b.w/2),Math.max(0,Math.abs(a.z-b.z)-b.d/2));
const boundary={minX:-13.6,maxX:13.6,minZ:-6.62,maxZ:11.41};
const newFloor=(fair,placed)=>new FloorMap(boundary,barriers(fair).concat(fair?[]:placed.map(boxOf)));
const defaults=i=>({i,x:initial[i][0],z:initial[i][1],r:initial[i][2]});
const storedLayout=s=>s.items.concat([4,5,6,7,8].filter(i=>s.loft.furniture[i])).map(i=>({ ...defaults(i), ...s.loft.furniture[i], i}));
const wallSlots=capacity=>Array.from({length:capacity},(_,i)=>i);
function hangs(layout,slots=[0,1,2,3,4]){
 const allowed=new Set(slots);
 const base=slots.length===2?[[-2.02,-6.9,0],[2.02,-6.9,0]]:slots.length===3?stands.slice(1,4):slots.length===4?[stands[0],[-2.02,-6.9,0],[2.02,-6.9,0],stands[4]]:stands;
 return stands.map((wall,j)=>{
   if(!allowed.has(j))return wall;wall=base[j];
   const obj=layout.find(a=>a.i===j+4);
   return obj?[obj.x+Math.sin(obj.r*PI/2)*.094,obj.z+Math.cos(obj.r*PI/2)*.094,obj.r*PI/2]:wall;
 })
}
function sitelanes(mounts){
 return mounts.map(([x,z,rot])=>sum(xz(x,z),facing(rot,1.9)))
}
const actionButton=(cmd,label,cl='')=>'<button type="button" class="'+cl+'" data-room="'+cmd+'">'+label+'</button>';
const symbol=k=>'<svg viewBox="0 0 24 24" class="ic" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+({
 walk:'M13 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4M6 13l2-4 4-2 4 5 4 1M13 8l-2 7 5 3v4M11 15l-2 4-4 3',
 build:'M3 3h18v18H3zM3 11h8v10M15 3v8h6M11 16h5',
 home:'M3 10l9-7 9 7v11H3zM9 21v-8h6v8',
 rotate:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 gear:'M12 3v5m0 8v5M3 12h5m8 0h5M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 help:'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3v.2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 chat:'M4 4h16v12h-9l-6 5v-5H4zM8 10h.3m3.6 0h.3m3.5 0h.3',
 pin:'M12 21S5 13.3 5 9a7 7 0 1 1 14 0c0 4.3-7 12-7 12zM14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
})[k]+'"/></svg>';

const groundPlane=new T.Plane(vec(0,1,0),0);
const colliderGeo=new T.BoxGeometry(1,1,1),invisible=new T.MeshBasicMaterial({visible:false});
const toSlot=(kind,id)=>kind+':'+id;
const outline=new T.RingGeometry(.31,.35,48);
function ring(p,c){
 const g=new T.Mesh(outline,new T.MeshBasicMaterial({color:c,transparent:true,opacity:.96,side:T.DoubleSide,depthWrite:false}));
 g.position.y=.033;g.rotation.x=-PI/2;p.add(g);return g
}

export function mount(el,api){
 let hang=stands,activeSlots=wallSlots(api.state.capacity||5),viewTargets=sitelanes(stands);
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
 const s=api.state;
 s.loft??={avatar:0,furniture:{}};
 const space=s.loft;
 space.furniture??={};
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:!!api.unreal,powerPreference:'high-performance'});
 if(!gl)return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.08;
 const room=venue(renderer,api);
 const {scene}=room;
 const shops=new Map(),outingRooms=new Map();
 let shop=null,outingRoom=null,place=null;
 const fairSpots=[[-3.8,.7,.6],[3.68,.1,-.6],[-5.72,2.92,1.85],[5.73,3.15,-1.85]]
   .map(([x,z,heading])=>({x,z,heading}));
 const entrance=()=>shop?.spawn||outingRoom?.spawn||xz(-.76,3.75);
 const perspective=new T.PerspectiveCamera(54,1,.044,130);
 const overhead=new T.OrthographicCamera(-10,10,8,-8,.05,100);
 const picker=new T.Raycaster();
 const keys=new Set(),live=new Map(),fixtureObjs=[],tags=new Map();
 const hitTargets=[],rayObjects=[];
 let player,avatarId=-1,layout=[],floor,roomBounds=boundary,editing=null,plan=false,away=null,ctxKey='',lastSync='',lastClock=0,roomVariant='',transitioning=false;
 let yaw=space.yaw||0,pitch=.165,distance=4.42,arm=distance,wx=0,wz=0,time=0,drag=null,walkTo=null,path=[],sit=null;
 let joystick=null,cam=perspective,frame=0,disposed=false,goal=null,zoom=1,lookAtActor=null,hover=null,lastSaved=0;
 let width=0,height=0,cinema=0,dirty=true;
 const savePos=()=>{
   if(!away&&player&&!sit){
     const p=player.root.position;space.p={x:+p.x.toFixed(3),z:+p.z.toFixed(3),f:player.root.rotation.y};space.yaw=yaw;
   }
 };
 el.className='loft';
 el.innerHTML='<div class="worldmarks"></div><div class="viewButtons"></div><div class="floorAction"></div><div class="buildBar"></div><div class="galleryGuests"></div><div class="moveDisk" aria-label="Virtual joystick"><span></span></div><div class="floorHint"></div>';
 el.prepend(canvas);canvas.setAttribute('aria-label', touch?'3D gallery. Tap to walk, drag to look, pinch to zoom.':'3D gallery. Walk with WASD, drag to look, use E to interact.');canvas.tabIndex=0;
 const q=k=>el.querySelector('.'+k);
 const overlay=q('worldmarks'),action=q('floorAction'),controls=q('viewButtons'),bar=q('buildBar'),faces=q('galleryGuests'),stick=q('moveDisk'),hint=q('floorHint');
 stick.style.display=touch?'':'none';

 const pins=stands.map((_,i)=>{
    const button=document.createElement('button');button.type='button';button.className='pin3';
    button.title='Move painting '+(i+1);button.dataset.room='picture:'+i;button.textContent=String(i+1);overlay.appendChild(button);
    return button;
 });
 const marker=ring(scene,0xf7d993);marker.visible=false;
 const buildLine=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x4ad3a0,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}));
 buildLine.rotation.x=-PI/2;buildLine.visible=false;scene.add(buildLine);
 const grid=new T.GridHelper(18,36,0xffebc8,0x69452b);grid.position.y=.027;grid.material.transparent=true;grid.material.opacity=.18;grid.scale.z=14/18;scene.add(grid);
 let panX=0,panZ=0;
 function planProjection(){
   const ratio=width/height;
   const h=Math.max(8.45,10.35/ratio)/zoom;
   overhead.top=h;overhead.bottom=-h;overhead.right=h*ratio;overhead.left=-h*ratio;
   overhead.position.set(panX,24,11.6+panZ);overhead.lookAt(panX,.6,-.15+panZ);
   overhead.updateProjectionMatrix();overhead.updateMatrixWorld();
 }
 const updateSize=()=>{
   width=Math.max(1,el.clientWidth);height=Math.max(1,el.clientHeight);
   const ratio=width/height;
   renderer.setPixelRatio(Math.max(.68,Math.min(devicePixelRatio||1,touch?1.55:1.65,Math.sqrt((touch?1320000:2550000)/(width*height)))));
   renderer.setSize(width,height,false);
   perspective.aspect=ratio;perspective.fov=clamp(54+Math.max(0,1.35-ratio)*16,50,72);
   perspective.updateProjectionMatrix();
   planProjection();
   dirty=true;
 };
 const observer=new ResizeObserver(updateSize);observer.observe(el);updateSize();
 function addActor(role,id,x,z,heading){
   const unit=api.harbor?covePerson(role,id):person(role,id);
   unit.root.position.set(x,0,z);unit.root.rotation.y=heading;
   shadow(unit.root,0,0,1.16,.84,.66,.026);scene.add(unit.root);
   unit.role=role;unit.id=id;unit.key=toSlot(role,id);unit.trail=[];unit.wait=0;unit.goal=null;
   return unit;
 }
 function removeActor(unit){
   unit.root.removeFromParent();live.delete(unit.key);
   if(unit.fader)unit.fader.dispose();
   const tag=tags.get(unit.key);if(tag){tag.remove();tags.delete(unit.key)}
   if(lookAtActor===unit)lookAtActor=null;
 }
 function safeLoc(pt,defaultPos,r=R){
   if(pt&&Number.isFinite(pt.x)&&Number.isFinite(pt.z)&&floor.clear(pt.x,pt.z,r))return pt;
   if(floor.clear(defaultPos.x,defaultPos.z,r))return defaultPos;
   for(let z=4;z>=-4;z-=.5)for(let x=-.75;x<7;x+=.5)if(floor.clear(x,z,r))return xz(x,z);
   return xz(0,5.75)
 }
 function spawnPlayer(reset=false){
   let base=player&&!reset?{x:player.root.position.x,z:player.root.position.z,f:player.root.rotation.y}:away?null:space.p;
   if(player)removeActor(player);
   const pt=safeLoc(base,away?entrance():xz(-.76,1.55));
   avatarId=space.avatar||0;player=addActor('host',avatarId,pt.x,pt.z,pt.f??PI);
   if(reset){yaw=away?0:space.yaw||0;pitch=.165;arm=distance;wx=wz=0}
 }
 function addPerson(role,id,x,z,heading){
   const key=toSlot(role,id);if(live.has(key))return live.get(key);
   const pt=safeLoc(xz(x,z),xz(.4,5.5));
   const a=addActor(role,id,pt.x,pt.z,heading);
   a.label=role==='guest'?api.guest(id):role==='staff'?api.employee(id):api.artist(id);
   const tag=document.createElement('button');tag.type='button';tag.className='actorTag actor-'+role;
   tag.dataset.room='to:'+key;tag.innerHTML=symbol('chat')+'<span></span>';tag.lastChild.textContent=role==='artist'?a.label:a.label.split(' ')[0];
   tag.title='Talk to '+a.label;
   tag.style.display='none';overlay.appendChild(tag);tags.set(key,tag);live.set(key,a);return a;
 }
 function setTrail(unit,point){
   const pos=unit.root.position;
   unit.trail=floor.path(pos,point,.28);
   if(!unit.trail.length&&dist(pos,point)>.8){
     const dest=safeLoc(point,xz(0,.5));
     unit.trail=floor.path(pos,dest,.28)
   }
   unit.goal=point
 }
 function routeGuest(a,v,first=false){
   const interest=v.focus==null?-1:s.wall.indexOf(v.focus);
   const linger=interest!==-1&&(!(a.cycle%2)||first);
   const place=linger?interest:(v.place*2+v.id+1+(a.cycle||0))%activeSlots.length;
   a.cycle=(a.cycle||0)+1;
   let j=place;
   for(let n=0;n<activeSlots.length;n++){
     j=(place+n)%activeSlots.length;
     if(!Array.from(live.values()).some(o=>o!==a&&o.role==='guest'&&!o.leaving&&o.wall===j)&&floor.clear(viewTargets[j].x,viewTargets[j].z,.3))break;
   }
   a.wall=j;a.heading=hang[j][2]+PI;
   setTrail(a,viewTargets[j]);a.wait=(j===interest?6.4:2.5)+.6*(v.id%4);
   if(first&&a.root.position.z>5){
     // Clear the entry before peeling off toward a painting, avoiding the follow camera.
     const bend=safeLoc(xz(1.9,3.15),xz(.66,4),.30);
     const firstLeg=floor.path(a.root.position,bend,.28);
     const nextLeg=floor.path(bend,viewTargets[j],.28);
     if(firstLeg.length&&nextLeg.length)a.trail=firstLeg.concat(nextLeg)
   }
 }
 function people(){
   const keep=new Set();
    const neighbors=away?(api.neighbors()||[]).slice(0,shop||outingRoom?3:4):[];
   if(away){
     if(!shop&&!outingRoom)s.booths.forEach((id,j)=>{
        const a=addPerson('artist',id,boothX[j]+(j%2?.68:-.68),-2.45,j<2?.12:-.12);keep.add(a.key);
     })
     neighbors.forEach((id,j)=>{
       const spots=shop?.guestSpots||outingRoom?.guestSpots||fairSpots;
       const spot=spots[j%spots.length];
       if(!spot)return;
       const a=addPerson('guest',id,spot.x,spot.z,spot.heading);
       if(!a.stops){
         // Drift between a conversation spot and a display. An approach
         // pauses this route until the player has finished talking.
         const browse=shop?[[-3.15,.41,-1.3],[1.06,-1.58,Math.PI],[6.42,.16,1.24]]:outingRoom?
           (outingRoom.targets||[]).filter(t=>t.key!=='back').slice(0,3).map(t=>[t.x,t.z,t.go?Math.atan2(spot.x-t.x,spot.z-t.z):spot.heading]):
           [[-2.93,-1.45,Math.PI],[2.71,-1.58,Math.PI],[-6.49,.62,-1.94],[6.49,.69,1.96]];
         const [x,z,heading]=browse[j]||[spot.x,spot.z,spot.heading];
         a.stops=[spot,{x,z,heading}];a.course=0;a.wait=4+j*2;a.heading=spot.heading;
       }
       keep.add(a.key);
     });
   }else{
     for(let v of s.visitors){
       const key=toSlot('guest',v.id);
       const a=addPerson('guest',v.id,.69-v.place*.32,6.62,PI);
       if(!a.v||a.leaving||a.v!==v){a.leaving=0;a.v=v;routeGuest(a,v,true)}
       const interest=v.focus==null?-1:s.wall.indexOf(v.focus);
       if(interest>=0&&a.lastInterest!==undefined&&a.lastInterest!==interest){a.cycle=0;routeGuest(a,v)}
       a.lastInterest=interest;
       const tag=tags.get(key),hint=api.tag(v);
       if(tag){tag.lastChild.textContent=a.label.split(' ')[0]+(hint?' · '+hint:'');tag.classList.toggle('intent',!!hint)}
       keep.add(key)
     }
     for(let id of s.staff){
       const a=addPerson('staff',id,id===0?-4.8:5.55,id===0?2.36:2.60,id===0?2.49:-2.42);
       keep.add(a.key);
       if(!a.ready){a.ready=true;a.wait=2+id*2;a.course=0}
     }
   }
   for(let a of [...live.values()]){
     if(keep.has(a.key))continue;
     if(a.role==='guest'&&!away&&s.open){
       if(!a.leaving){a.leaving=1;a.v=null;setTrail(a,xz(.35,8.37));tags.get(a.key).style.display='none'}
     }else removeActor(a)
   }
   const visitors=away?neighbors:s.visitors.map(v=>v.id);
   const staff=away?[]:s.staff;
   const tagFor=id=>away?'':api.tag(s.visitors.find(v=>v.id===id));
   const tagSig=place+'/'+visitors.map(id=>id+tagFor(id)).join(',')+'/'+s.guided+'/'+staff.join('-');
   if(faces.dataset.sig!==tagSig){
     faces.dataset.sig=tagSig;
     faces.innerHTML=visitors.map(id=>'<button title="Approach '+api.guest(id)+'" aria-label="Find '+api.guest(id)+'" '+(away?'data-room="to:guest:':'data-act="talk:')+id+'">'+api.face(id)+'<span>'+api.guest(id).split(' ')[0]+(tagFor(id)?' · '+tagFor(id):'')+'</span></button>').join('')+
       staff.map(i=>'<button aria-label="Find '+api.employee(i)+'" title="'+api.employee(i)+'" class="staffCall" data-room="to:staff:'+i+'"><strong>'+api.employee(i)[0]+'</strong><span>'+api.employee(i)+'</span></button>').join('');
   }
 }
 function makeTargets(){
   hitTargets.length=0;rayObjects.length=0;
   const wallWork=j=>Number.isInteger(s.wall[j])?api.work(s.wall[j]):null;
   const wallLabel=j=>wallWork(j)?.name||'Hang a work · '+(j+1);
   function add(key,label,go,x,y,z,w,h,d,r=0,actor=null,stop=1.92){
     const proxy=new T.Mesh(colliderGeo,invisible);proxy.position.set(x,y,z);proxy.scale.set(w,h,d);proxy.rotation.y=r;proxy.updateMatrixWorld();
     const a={key,label,go,proxy,actor,stop,at:proxy.position};
     proxy.userData.target=a;rayObjects.push(proxy);hitTargets.push(a);
   }
   if(!away){
    hang.forEach(([x,z,r],j)=>{
     if(!activeSlots.includes(j))return;
     const o=sum({x,z},facing(r,.18));add('piece:'+j,wallLabel(j),'piece:'+j,o.x,2.06,o.z,2.5,2.87,.22,r,null,2.58)
    });
    add('mail','Check mail','mail',-5.6,.78,3.94,2.84,1.59,1.28,0,null,2.35);
    if(api.harbor)add('mailbox','Open mailbox','mail',-6.4,.85,4.95,.82,1.1,.65,0,null,1.45);
    add('story','Read the journal','story',5.8,.744,4.72,2.58,1.47,1.14,0,null,2.32);
    add('door',api.harbor?'Go outside':s.open?'Close gallery':'Open gallery',api.harbor?'go:town':'door',-1.51,1.58,6.75,1.05,1.22,.29);
    add('fair','Visit the art fair','fair',-6.4,.75,10.45,1.12,1.44,.49);
    add('cafe','Half Moon Coffee','visit:cafe',-11,1.55,7.4,2.8,3.25,.44);
    add('grocery','Lucky Pear Grocery','visit:grocery',11,1.55,7.4,2.8,3.25,.44);
    for(const place of layout){
      let i=place.i;if(i>=4)continue;
      add('item:'+i,['Sit on bench','Tend the ficus','Browse editions','Inspect sculpture'][i],'item:'+i,place.x,dims[i][2]*.5,place.z,...dims[i],place.r*PI/2,null,i===0||i===2?2.14:1.72)
    }
   }else if(shop){
     add('biscuit','Pet Biscuit','biscuit',shop.cat.x,shop.cat.y,shop.cat.z,1.12,.64,.94);
     add('counter',place==='cafe'?'Order coffee':'Buy pears','counter',shop.counter.x,.9,shop.counter.z,5,1.95,1.3,0,null,2.45);
     add('back',api.harbor?'Step outside':'Back to gallery',api.harbor?'go:town':'home',shop.exit.x,1.5,shop.exit.z,2.65,3.15,.33);
   }else if(outingRoom){
     (outingRoom.targets||[]).forEach(t=>add(t.key,t.label,t.go,t.x,t.y,t.z,t.w,t.h,t.d,t.r||0,null,t.stop||1.92));
   }else{
     add('back','Leave fair','exitfair',0,1.5,6.58,2.65,3.15,.35);
     s.booths.forEach((id,j)=>add('stand:'+id,'Meet '+api.artist(id),'meet:'+id,boothX[j],2.13,-4.90,3.73,3.62,.31,0,null,3.08));
   }
   for(const a of live.values()){
    if(a.leaving)continue;
    const pos=a.root.position;
    add(a.key,'Talk to '+a.label,(a.role==='guest'?(away?'chat:':'talk:'):a.role==='artist'?'meet:':'assist:')+a.id,pos.x,.953,pos.z,.75,1.97,.69,0,a,2.25)
   }
 }
 function updateFixtures(){
   const next=editing?[...layout.filter(k=>k.i!==editing.i),editing]:layout;
   const mounts=hangs(next,activeSlots);
   for(let j=0;j<5;j++){
     let [x,z,r]=mounts[j],f=room.frames[j].root;
     f.position.set(x,2.19,z);f.rotation.y=r;
     f.visible=activeSlots.includes(j)||!!(editing&&editing.i===j+4);
   }
   for(let i=0;i<9;i++){
     const spot=editing&&editing.i===i?editing:layout.find(e=>e.i===i);
     let obj=fixtureObjs[i];
     if(!spot){if(obj)obj.visible=false;continue}
     if(!obj){
       obj=group(room.main);
       if(i<4)obj.add(furniture(i));
       else{
         const edge=new T.Mesh(new T.BoxGeometry(2.98,3.62,.18),new T.MeshStandardMaterial({color:0xf3e4cf}));
         edge.position.y=1.81;edge.castShadow=edge.receiveShadow=true;obj.add(edge);
         const base=new T.Mesh(new T.BoxGeometry(2.99,.135,.45),new T.MeshStandardMaterial({color:0x39403a}));
         base.position.y=.068;obj.add(base);
       }
       fixtureObjs[i]=obj;shadow(obj,0,0,dims[i][0]*1.58,dims[i][1]*1.76,.64)
     }
     obj.visible=true;obj.position.set(spot.x,0,spot.z);obj.rotation.y=spot.r*PI/2;
   }
 }
 function refreshUI(){
   const toolbar=place+'-'+plan+'-'+!!editing+'-'+!!sit;
   if(controls.dataset.mode!==toolbar){
     controls.dataset.mode=toolbar;
     const business=shop?actionButton('counter',place==='cafe'?'Coffee':'Pears')+actionButton('neighbors','People')+actionButton('home','Leave'):
       outingRoom?actionButton('neighbors','People')+actionButton('home','Leave'):
       actionButton('booths','Booths')+actionButton('reset','Reset position')+actionButton('exitfair','Leave fair');
     controls.innerHTML=away&&api.harbor?'':(away?business:actionButton('walk',symbol('walk')+'Walk',plan?'':'sel')+actionButton('build',symbol('build')+'Build',plan?'sel':''))+actionButton('center',symbol('gear'),'resetCamera')+actionButton('how',symbol('help'),'help3');
     const center=controls.querySelector('.resetCamera'),help=controls.querySelector('.help3');
     if(center&&help){center.title=touch?'Center view':'Center camera (C)';center.setAttribute('aria-label','Center view');help.title='Controls';help.setAttribute('aria-label','Controls')}
     controls.querySelector('[data-room="build"]')?.setAttribute('aria-pressed',String(plan));
     controls.querySelector('[data-room="walk"]')?.setAttribute('aria-pressed',String(!plan));
   }
   el.classList.toggle('isPlan',plan);el.classList.toggle('editing',!!editing);el.classList.toggle('atFair',away);
   el.closest('.studio').classList.toggle('atFair',away);
   el.closest('.studio').classList.toggle('isBuilding',plan);
   hint.innerHTML=away?api.placeLabel():plan?'Move art or furniture · B to walk':'<b>WASD</b> Walk &nbsp; · &nbsp; Drag to look &nbsp; · &nbsp; <b>E</b> Interact';
   grid.visible=plan;room.visible(plan);
   cam=plan?overhead:perspective;ctxKey=null;dirty=true;
 }
 function sync(){
   if(disposed)return;
   const next=s.meeting?'fair':s.outing||'gallery';
   const variant=next==='town'?(s.city||'haven')+':'+(s.season||0):['home','house0','house1','house2'].includes(next)?String(s.season||0):'';
   const changed=next!==place||variant!==roomVariant;
   if(changed){
     if(away===false)savePos();
     place=next;roomVariant=variant;away=place!=='gallery';
     transitioning=false;
     if(shop)shop.root.visible=false;
     if(outingRoom)outingRoom.root.visible=false;
     shop=null;outingRoom=null;
     if(s.outing){
       if(['cafe','grocery'].includes(place)){
         if(!shops.has(place)){const made=shopRoom(place);scene.add(made.root);shops.set(place,made)}
         shop=shops.get(place);shop.root.visible=true;
       }else if(place==='town'){
         const key='town:'+String(s.city||'haven')+':'+String(Number.isInteger(s.season)?s.season:0);
         if(!outingRooms.has(key)){const made=coastRoom(s.city||'haven',Number.isInteger(s.season)?s.season:0,api.locals?.());outingRooms.set(key,made);scene.add(made.root)}
         outingRoom=outingRooms.get(key);outingRoom.root.visible=true;
       }else if(['home','house0','house1','house2'].includes(place)){
         const key=place+':'+String(Number.isInteger(s.season)?s.season:0);
         if(!outingRooms.has(key)){const made=cottageRoom(place,Number.isInteger(s.season)?s.season:0,api.locals?.()[Number(place.at(-1))]);outingRooms.set(key,made);scene.add(made.root)}
         outingRoom=outingRooms.get(key);outingRoom.root.visible=true;
       }
     }
     room.setOuting?.(away,place);
     clearKeys();hover=null;lookAtActor=null;
     plan=false;sit=null;editing=null;stop();bar.innerHTML='';buildLine.visible=false;
     for(const unit of [...live.values()])removeActor(unit);
   }
   layout=storedLayout(s);
   const k=JSON.stringify(layout)+'|'+JSON.stringify(s.wall)+'|'+(s.capacity||5)+'|'+place;
   if(k!==lastSync){
     activeSlots=wallSlots(s.capacity||5);lastSync=k;hang=hangs(layout,activeSlots);viewTargets=sitelanes(hang);
     const activeRoom=shop||outingRoom;
     roomBounds=activeRoom?.collision?.bounds||(api.harbor?{minX:-8.64,maxX:8.64,minZ:-6.43,maxZ:6.9}:boundary);
     floor=activeRoom?new FloorMap(roomBounds,activeRoom.collision.obstacles):newFloor(away,layout);updateFixtures();
     for(const a of live.values()){
       const p=a.root.position,safe=safeLoc(p,xz(0,4));if(safe!==p)p.set(safe.x,0,safe.z);
       if(a.role==='guest'&&a.v){
         a.heading=hang[a.wall][2]+PI;setTrail(a,viewTargets[a.wall])
       }else if(a.goal)setTrail(a,a.goal)
     }
   }
   if(!player||avatarId!==space.avatar||changed)spawnPlayer(changed);
   room.sync(s);room.setOuting?.(away,place);if(shop||outingRoom)room.main.visible=false;stick.style.display=touch?'':'none';people();makeTargets();refreshUI();
 }


 function stop(){
   walkTo=null;path=[];marker.visible=false;goal=null;wx=0;wz=0;
 }
 function turn(unit,rad,dt){
   unit.root.rotation.y=angle(unit.root.rotation.y,rad,1-Math.exp(-dt*13));
 }
 function recover(){
   if(editing)cancelPlace();
   stop();stand();clearKeys();hover=null;lookAtActor=null;
   if(plan)setPlan(false);
   const base=away?entrance():xz(0,5.65);
   const free=[base,xz(.5,4.85),xz(-.45,5.2),xz(0,5.98)].find(pos=>floor.clear(pos.x,pos.z,R)&&![...live.values()].some(a=>dist(pos,a.root.position)<.75));
   const at=free||safeLoc(base,xz(0,5.8));
   player.root.position.set(at.x,0,at.z);player.root.rotation.y=PI;
   yaw=0;pitch=.165;distance=arm=4.42;ctxKey=null;
   savePos();api.save();api.clock();api.notify(away&&!shop?'Back in the center aisle':'Back at the entrance')
 }
 function stand(){
   if(!sit)return;
   const p=safeLoc(sit,xz(-.76,1.55));
   player.root.position.set(p.x,0,p.z);sit=null;
 }
 function interact(a){
   if(!a||api.blocked()||a.actor?.leaving)return;
   stop();stand();
   const p=player.root.position;
   player.root.rotation.y=look(p,a.at);
   if(a.actor){
     a.actor.root.rotation.y=look(a.at,p);lookAtActor=a.actor;
   }
   if(a.go==='item:0'){
     const b=layout.find(m=>m.i===0);sit=xz(p.x,p.z);const turn=b.r*PI/2;
     const heading=turn+PI;
     p.set(b.x+Math.sin(heading)*.095,0,b.z+Math.cos(heading)*.095);player.root.rotation.y=heading;
     yaw=PI-heading;pitch=.12;ctxKey=null;return;
   }
   if(a.go==='item:1'){api.run('care');return}
   if(a.go==='item:2'){api.run('works');return}
   if(a.go==='item:3'){api.run('sculpture');return}
   api.run(a.go);
 }
 function approach(key){
   const a=hitTargets.find(t=>t.key===key);
   if(!a||a.actor?.leaving)return;
   if(plan)setPlan(false);
   stop();stand();keys.clear();
   const p=player.root.position;
   if(dist(a.at,p)<a.stop&&sameRoom(p,a.at))return interact(a);
   let dest,rad=look(a.at,p);
   const reach=a.actor?1.49:a.stop*.75;
   for(let off of [0,.56,-.56,1.15,-1.15,1.7,-1.7,2.6,-2.6,PI]){
     const pt=sum(a.at,facing(rad+off,reach));
     if(floor.clear(pt.x,pt.z,R)&&sameRoom(pt,a.at)){dest=pt;break}
   }
   if(!dest)dest=a.at;
   path=floor.path(p,dest,R);
   if(!path.length){api.notify('Move around the obstacle and try again.');return}
   goal=key;walkTo=key;
   marker.position.set(path.at(-1).x,.044,path.at(-1).z);marker.visible=true;ctxKey=null;
 }
 function sameRoom(a,b){
   const doorway=p=>Math.abs(p.x)<2.4&&p.z>6.57&&p.z<7.46;
   return away||doorway(a)||doorway(b)||((a.z>7)===(b.z>7));
 }
 function go(p){
   if(!p)return;
   stop();stand();
   if(!floor.clear(p.x,p.z,R)){
     if(p.z>11.8||p.z< -7.1||Math.abs(p.x)>13.85)return;
   }
   path=floor.path(player.root.position,p,R);
   if(path.length){marker.position.set(path.at(-1).x,.041,path.at(-1).z);marker.visible=true;walkTo='floor'}
 }
 function pathMove(pos,route,delta,r=.28){
   if(!route.length)return 0;
   const next=route[0],d=dist(pos,next);
   if(d<.021){route.shift();return 0}
   const k=Math.min(delta/d,1);
   const q=floor.step(pos,(next.x-pos.x)*k,(next.z-pos.z)*k,r);
   const moved=dist(q,pos);pos.x=q.x;pos.z=q.z;
   if(d<=delta+.002)route.shift();
   else if(moved<.00001)route.length=0;
   return moved
 }
 function updatePlayer(dt){
   const p=player.root.position;
   if(!sit&&!floor.clear(p.x,p.z,R)){recover();return 0}
   let hor=(+keys.has('d'))-(+keys.has('a'))+(joystick?.x||0);
   let vert=(+keys.has('w')||+keys.has('arrowup'))-(+keys.has('s')||+keys.has('arrowdown'))+(joystick?.z||0);
   if(!plan){
     const spin=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'));
     if(spin){yaw+=spin*dt*2.2;savePos();dirty=true}
   }
   else hor+=(+keys.has('arrowright'))-(+keys.has('arrowleft'));
   const input=Math.hypot(hor,vert);
   if(input>.06){
     if(walkTo)stop();stand();
     const speed=keys.has('shift')?4.95:2.68,rot=plan?0:yaw;
     const n=speed/Math.max(input,1);
     wx=damp(wx,(Math.cos(rot)*hor+Math.sin(rot)*vert)*n,17,dt);
     wz=damp(wz,(Math.sin(rot)*hor-Math.cos(rot)*vert)*n,17,dt);
   }else{wx=damp(wx,0,19,dt);wz=damp(wz,0,19,dt)}
   if(sit)return 0;
   const x=p.x,z=p.z;
   if(walkTo){
     const target=goal&&hitTargets.find(a=>a.key===goal);
     if(goal&&(!target||target.actor?.leaving)){stop();return 0}
     if(target&&dist(p,target.at)<(target.actor?1.51:target.stop*.86)&&sameRoom(p,target.at)){interact(target);return 0}
     pathMove(p,path,dt*3.55,R);
     if(!path.length){
       if(target&&dist(p,target.at)<=target.stop+.25&&sameRoom(p,target.at))interact(target);
       else{if(target)api.notify('Try approaching from the other side.');stop()}
     }
   }else if(Math.hypot(wx,wz)>.01){
      const n=floor.step(p,wx*dt,wz*dt,R);p.x=n.x;p.z=n.z;
   }
   for(const a of live.values()){
     const point=a.root.position,d=dist(point,p);
     if(d>.001&&d<.54&&!a.leaving&&!walkTo){
       const q=floor.step(p,(p.x-point.x)*(.55-d)/d,(p.z-point.z)*(.55-d)/d,R);
       p.x=q.x;p.z=q.z;
     }
   }
   const delta=Math.hypot(p.x-x,p.z-z);
   if(api.harbor&&!away&&!transitioning&&p.z>6.45&&Math.abs(p.x)<2.4){transitioning=true;api.run('go:town');return delta}
   if(delta>.0004){
     const f=look({x,z},p);turn(player,f,dt);
     if(walkTo&&!plan&&!drag)yaw=angle(yaw,PI-f,1-Math.exp(-dt*3.9));
     savePos();
   }
   if(time-lastSaved>1.3&&(delta>.0004||dirty)){api.save();lastSaved=time;dirty=false}
   return Math.min(delta,dt*5)
 }
 function npcStep(a,dt,moving){
   const pos=a.root.position;
   if(a.leaving&&pos.z>8.2){removeActor(a);return}
   const talking=lookAtActor===a&&api.blocked();
   const waiting=goal===a.key;
   const before=xz(pos.x,pos.z);
   if(talking||waiting)turn(a,look(pos,player.root.position),dt);
   else if(moving&&a.role!=='artist'){
     if(a.trail.length){
       pathMove(pos,a.trail,dt*(a.leaving?1.88:1.28));
       for(const other of [player,...live.values()]){
         if(other===a)continue;
         const op=other.root.position,d=dist(op,pos);
         if(d<.64){
           const push=Math.min(.7*dt,.64-d),rot=d<.001?a.id:look(op,pos);
           const q=floor.step(pos,Math.sin(rot)*push,Math.cos(rot)*push,.28);
           pos.x=q.x;pos.z=q.z;
         }
       }
       turn(a,look(before,pos),dt);
     }else if(a.leaving){
       a.leaving+=dt;if(a.leaving>2.2)removeActor(a);
     }else{
       if(a.heading!==undefined)turn(a,a.heading,dt);
       a.wait-=dt;
       if(a.wait<=0){
         if(a.stops){
           const dest=a.stops[++a.course%a.stops.length];
           setTrail(a,dest);a.heading=dest.heading;a.wait=5+a.id%4;
         }else if(a.role==='guest'&&a.v)routeGuest(a,a.v);
         if(a.role==='staff'){
           const course=a.id?[xz(4.1,-1),xz(5.9,-3.37),xz(5.6,2.56)]:[xz(-4.7,-1.51),xz(-5.8,-3.48),xz(-4.78,2.42)];
           const pt=course[a.course++%course.length];setTrail(a,safeLoc(pt,xz(1.9,3.1),.30));a.wait=5.5;a.heading=a.id?-1.66:1.66;
         }
       }
     }
   }
   a.animate(api.motion()?time:0,dt,dist(before,pos),talking);
 }
 function updateTargets(){
   for(let a of hitTargets)if(a.actor){
     const p=a.actor.root.position;
     a.proxy.position.x=p.x;a.proxy.position.z=p.z;a.proxy.updateMatrixWorld();
   }
 }
 function closest(){
   let out=null,low=Infinity;
   const p=player.root.position;
   for(let a of hitTargets){
     const d=dist(a.at,p);
     if(d>a.stop||!sameRoom(a.at,p)||a.actor?.leaving)continue;
     const score=d-(a.actor?.31:a.key==='biscuit'?.43:0)-.5*Math.cos(look(p,a.at)-(PI-yaw));
     if(score<low){low=score;out=a}
   }
   return out;
 }
 function updateLabels(){
   const viewport=width-(width<680?48:92);
   let parked=[];
   pins.forEach((b,i)=>{
     if(!activeSlots.includes(i)||!plan||editing||api.blocked()){b.style.display='none';return}
     const [x,z,r]=hang[i],a=vec(x,1.46,z).project(cam);
     b.style.display='block';b.style.left=(a.x+1)*width*.5+'px';b.style.top=(1-a.y)*height*.5+'px';
   });
   for(const a of live.values()){
     const tag=tags.get(a.key);if(!tag||a.leaving)continue;
     const at=a.root.position,point=vec(at.x,2.095,at.z).project(cam);
     const x=(1+point.x)*width*.5,y=(1-point.y)*height*.5;
     const eye=cam.position,nearLens=Math.hypot(at.x-eye.x,at.z-eye.z);
     const overlap=!plan&&lookAtActor!==a&&nearLens<arm-.18;
     const clarity=overlap?clamp((nearLens-1.17)/1.78,.08,1):1;
     if(clarity<1&&!a.fader){
       a.root.traverse(o=>{if(o.isMesh&&o.material.vertexColors){
        if(!a.fader){a.fader=o.material.clone();a.fader.transparent=true;a.fader.forceSinglePass=true}
        o.material=a.fader;
       }});
     }
     if(a.fader)a.fader.opacity=clarity;
     const off=clarity<.66||point.z< -1||point.z>1||x<5||y<29||x>viewport||y>height-28;
     const see=!plan&&!off&&!editing&&!api.blocked()&&(plan||sameRoom(player.root.position,at))&&!parked.some(k=>Math.abs(k.x-x)<90&&Math.abs(k.y-y)<32);
     tag.style.display=see?'flex':'none';
     if(see){
       tag.style.left=clamp(x,70,width-73)+'px';tag.style.top=y+'px';parked.push({x,y});
     }
   }
   const near=closest(),a=hover&&hitTargets.find(t=>t.key===hover);
   let key='',label='';
   if(editing||api.blocked())key='blocked';
   else if(sit){key='sit';label=actionButton('stand','<kbd>E</kbd> Stand up','floorPrompt')}
   else if(goal){key='go'+goal;label=actionButton('stop','Walking · Cancel','floorPrompt')}
   else if(plan){key='plan';label=actionButton('shop','+ Furnish','floorPrompt')}
   else if(a){key='hover'+a.key;label=actionButton('to:'+a.key,(near===a?'<kbd>E</kbd> ':symbol('pin'))+api.esc(a.label),'floorPrompt')}
   else if(near){key='near'+near.key+near.label;label=actionButton('to:'+near.key,'<kbd>E</kbd> '+api.esc(near.label),'floorPrompt')}
   else if(!api.harbor&&!s.open&&!away){key='open';label=actionButton('open',s.firstOpen?'Reopen gallery':'Open gallery','floorPrompt prime')}
   const first=s.visitors[0];
   faces.classList.toggle('introduce',!!first&&!s.guided&&!plan&&!goal&&!near&&!away&&!api.blocked()&&tags.get('guest:'+first.id)?.style.display==='none');
   if(ctxKey!==key){ctxKey=key;action.innerHTML=label;if(touch)action.querySelector('kbd')?.remove()}
 }
 function repositionCamera(dt){
   if(plan)return;
   const p=player.root.position,mt=lookAtActor&&api.blocked()&&width>880&&!touch;
   cinema=damp(cinema,mt?1:0,8,dt);
   const v=perspective,wide=width>740;
   let a=yaw,f=pitch,d=distance;
   const shoulder=wide?.72:.31;
   let target=vec(p.x+Math.cos(a)*shoulder,sit?.974:1.34,p.z+Math.sin(a)*shoulder);
   target.x=clamp(target.x,roomBounds.minX+.35,roomBounds.maxX-.35);
   target.z=clamp(target.z,roomBounds.minZ+.35,roomBounds.maxZ-.35);
   if(mt){
     const other=lookAtActor.root.position;a=PI-look(p,other)-.45;
     target=vec(other.x+Math.cos(a)*.78,1.34,other.z+Math.sin(a)*.78);d=2.67;f=.045;
   }
   const dir=vec(-Math.sin(a)*Math.cos(f),Math.sin(f),Math.cos(a)*Math.cos(f));
   let cap=d;
   const limit=(p0,dir0,min,max)=>{if(Math.abs(dir0)>.0001)cap=Math.min(cap,((dir0>0?max:min)-p0)/dir0)};
   limit(target.y,dir.y,.42,4.24);
   if(!api.harbor&&!away&&Math.abs(target.x)<.91&&Math.abs(target.x+dir.x*cap)<1.08&&p.z>4.4){limit(target.z,dir.z,-6.36,18.9)}else if(p.z<7.02||away){
     limit(target.x,dir.x,roomBounds.minX,roomBounds.maxX);limit(target.z,dir.z,roomBounds.minZ,roomBounds.maxZ);
     if(!away){limit(target.x-target.z,dir.x-dir.z,-30,11.98);limit(-target.x-target.z,-dir.x-dir.z,-30,11.98)}
   }else limit(target.z,dir.z,roomBounds.minZ,roomBounds.maxZ);
   // Stop the camera before a portable wall can hide the player.
   for(const divider of layout){
     if(away||divider.i<4)continue;
     const block=boxOf(divider);
     for(let q=.05;q<cap;q+=.08){
       let p0={x:target.x+dir.x*q,z:target.z+dir.z*q};
       if(nearest(p0,block)<.16&&target.y+dir.y*q<3.72){cap=Math.max(.38,q-.15);break}
     }
   }
   cap=Math.max(.37,cap);
   arm=cap<arm||!api.motion()?cap:damp(arm,cap,8,dt);
   const position=target.clone().addScaledVector(dir,arm);
   if(mt&&api.motion())v.position.lerp(position,1-Math.exp(-dt*9));
   else v.position.copy(position);
   v.lookAt(target);v.updateMatrixWorld();
   player.root.visible=arm>.91||sit!==null;
 }


 function setPlan(value){
   if(away)return;
   stop();stand();hover=null;
   if(editing)cancelPlace();
   if(plan!==value){zoom=1;panX=panZ=0}plan=value;player.root.visible=true;
   controls.dataset.mode='';updateSize();refreshUI();api.clock()
 }
 function checkPlace(){
   if(!editing)return;
   let next=boxOf(editing), x=editing.x,z=editing.z;
   const others=layout.filter(e=>e.i!==editing.i);
   const forbidden=barriers(false).concat(others.map(boxOf),[{x:0,z:5.49,w:2.74,d:3.25}]);
   let valid=Math.abs(x)+next.w/2<=8.19&&z-next.d/2>=-4.63&&z+next.d/2<=6.18&&!forbidden.some(b=>touches(b,next,.14));
   if(valid)valid=![player,...live.values()].some(a=>nearest(a.root.position,next)<.41);
   const candidates=[...others,editing],newTargets=sitelanes(hangs(candidates,activeSlots)).slice(0,activeSlots.length);
   if(valid)valid=!newTargets.some(pt=>candidates.some(b=>nearest(pt,boxOf(b))<.39));
   if(valid)valid=newTargets.every((pt,i)=>Math.abs(pt.x)<8.4&&pt.z<5.8&&pt.z> -6.5&&!newTargets.some((o,k)=>k!==i&&dist(pt,o)<.92));
   if(valid){
     const map=newFloor(false,[...others,editing]);
     valid=map.path(player.root.position,xz(0,5.9),R).length>0;
     if(valid)valid=newTargets.every(pt=>map.clear(pt.x,pt.z,R)&&map.path(xz(0,5.9),pt,R).length>0);
     if(valid)valid=live.size===0||[...live.values()].every(a=>map.path(a.root.position,xz(0,5.9),.28).length>0);
   }
   editing.valid=valid;
   buildLine.visible=true;buildLine.position.set(x,.049,z);buildLine.scale.set(next.w+.19,next.d+.19,1);
   buildLine.material.color.set(valid?0x1deb86:0xff3425);
   bar.querySelector('[data-room="place"]').disabled=!valid;
   bar.querySelector('.status3').textContent=valid?'Drag or tap the floor':'Keep paths and people clear';
   updateFixtures()
 }
 function beginPlace(i){
   if(away||!dims[i])return;
   setPlan(true);
   editing={...(layout.find(e=>e.i===i)||defaults(i))};
   const buy=i<4&&!s.items.includes(i);
   const name=i<4?api.itemName(i):((Number.isInteger(s.wall[i-4])&&api.work(s.wall[i-4])?.name)||'Hang a work · '+(i-3));
   bar.innerHTML='<div class="buildName"><b>'+api.esc(name)+'</b><small class="status3"></small></div>'+actionButton('rotate',symbol('rotate')+'Rotate')+(i>=4&&space.furniture[i]?actionButton('restore','Rehang'):'')+actionButton('cancel','Cancel')+actionButton('place',buy?'Buy · '+api.price(i):'Place','place3');
   checkPlace();refreshUI();api.clock()
 }
 function cancelPlace(){
   bar.innerHTML='';editing=null;buildLine.visible=false;updateFixtures();refreshUI();api.clock()
 }
 function confirmPlacement(){
   if(!editing||!editing.valid)return;
   const {i,x,z,r}=editing;
   if(i<4&&!s.items.includes(i)&&!api.buy(i))return;
   space.furniture[i]={x,z,r};editing=null;buildLine.visible=false;bar.innerHTML='';
   const name=i<4?api.itemName(i):((Number.isInteger(s.wall[i-4])&&api.work(s.wall[i-4])?.name)||'Hang a work · '+(i-3));
   sync();api.applied();api.notify(name+' in place')
 }
 function nudge(point){
   if(!point||!editing)return;
   const x=clamp(Math.round(point.x*4)/4,-8,8),z=clamp(Math.round(point.z*4)/4,-5,6.25);
   if(x===editing.x&&z===editing.z)return;
   editing.x=x;editing.z=z;checkPlace()
 }
 function aim(e){
    const rect=canvas.getBoundingClientRect();
    const out=new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    picker.setFromCamera(out,cam);
    const pt=picker.ray.intersectPlane(groundPlane,new T.Vector3());
    const hit=picker.intersectObjects(rayObjects,false).find(o=>plan||sameRoom(player.root.position,o.object.position));
    return {item:hit?.object.userData.target,pt}
 }

 // A second touch belongs to the camera. It must never place an object, call a
 // visitor, or start a walk when the two fingers leave the glass.
 const fingers=new Map();
 let pinch=null;
 function pinchMeasure(){
   const [a,b]=fingers.values();
   return {span:Math.max(15,Math.hypot(a.x-b.x,a.y-b.y)),clientX:(a.x+b.x)*.5,clientY:(a.y+b.y)*.5};
 }
 function planeHit(e){
   const {left,top,width:w,height:h}=canvas.getBoundingClientRect();
   picker.setFromCamera(new T.Vector2((e.clientX-left)/w*2-1,1-(e.clientY-top)/h*2),overhead);
   return picker.ray.intersectPlane(groundPlane,vec(0,0,0));
 }
 function mapTransform(from,to,scale=1){
   const before=planeHit(from);
   zoom=clamp(zoom*scale,.80,3.35);
   planProjection();
   const after=planeHit(to);
   if(before&&after){
     panX=clamp(panX+before.x-after.x,-8,8);
     panZ=clamp(panZ+before.z-after.z,-5.7,5.7);
     planProjection();
   }
   dirty=true;
 }
 function chooseObject(item){
   if(!plan||editing||!item)return;
   if(item.key.startsWith('item:'))beginPlace(+item.key.split(':')[1]);
   else if(item.key.startsWith('piece:'))beginPlace(4+Number(item.key.split(':')[1]));
 }
 function inputStart(e){
   if(api.blocked()||e.button>2)return;
   e.preventDefault();
   if(e.pointerType==='touch'){
     canvas.setPointerCapture(e.pointerId);
     fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
     if(fingers.size>=2){
       if(fingers.size===2)pinch=pinchMeasure();
       drag=null;hover=null;return;
     }
   }else{
     if(drag||fingers.size)return;
     canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   }
   const {item,pt}=aim(e);
   drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,id:e.pointerId,move:false,item,touch:e.pointerType==='touch'};
   if(!drag.touch){
     if(editing)nudge(pt);
     else chooseObject(item)
   }
 }
 function inputMove(e){
   if(e.pointerType==='touch'&&fingers.has(e.pointerId)){
     fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
     if(pinch&&fingers.size>=2){
       const now=pinchMeasure(),scale=now.span/pinch.span;
       if(plan)mapTransform(pinch,now,scale);
       else distance=clamp(distance/scale,1.63,6.4);
       pinch=now;return
     }
   }
   if(drag&&e.pointerId!==drag.id)return;
   if(!drag){
     if(e.pointerType==='mouse'){
       const {item}=aim(e);hover=item?.key||null;canvas.style.cursor=editing?'move':item?'pointer':'grab';
     }
     return;
   }
   if(!drag.move&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>(drag.touch?9:4)){
     drag.move=true;
     if(drag.touch)chooseObject(drag.item);
   }
   if(drag.move){
     if(editing)nudge(aim(e).pt);
     else if(plan)mapTransform({clientX:drag.lastX,clientY:drag.lastY},e);
     else{
      hover=null;canvas.style.cursor='grabbing';
      const speed=drag.touch?clamp(3.9/width,.0058,.012):.006;
      yaw+=(e.clientX-drag.lastX)*speed;
      pitch=clamp(pitch+(e.clientY-drag.lastY)*(drag.touch?.005:.004),-.29,.74);
      dirty=true;savePos();
     }
   }
   drag.lastX=e.clientX;drag.lastY=e.clientY;
 }
 function inputEnd(e){
   if(fingers.delete(e.pointerId)&&pinch){
     if(fingers.size<2)pinch=null;
     else pinch=pinchMeasure();
     return
   }
   if(!drag||drag.id!==e.pointerId)return;
   const {item:a,touch,move}=drag;
   drag=null;hover=null;canvas.style.cursor='grab';
   if(move||e.type!=='pointerup'||api.blocked())return;
   if(editing){if(touch)nudge(aim(e).pt);return}
   if(plan&&touch){chooseObject(a);if(editing)return}
   if(a)approach(a.key);else go(aim(e).pt);
 }
 function zoomBy(e){
   if(api.blocked())return;e.preventDefault();
   if(plan)mapTransform(e,e,Math.exp(-clamp(e.deltaY,-270,270)*.001));
   else distance=clamp(distance+e.deltaY*.004,1.63,6.4);
 }

 function cmd(k){
   if(k.startsWith('to:'))return approach(k.slice(3));
   if(k.startsWith('picture:'))return beginPlace(4+Number(k.split(':')[1]));
   if(k==='reset')return recover();
   if(k==='walk')return setPlan(false);
   if(k==='build')return setPlan(true);
   if(k==='center'){yaw=0;pitch=.165;distance=4.42;arm=distance;zoom=1;panX=panZ=0;savePos();api.save();updateSize();return}
   if(k==='how')return api.run('controls');
   if(k==='open')return api.run('door');
   if(k==='shop')return api.run('shop');
   if(['home','neighbors','counter'].includes(k))return api.run(k);
   if(k==='booths')return api.run('fairboard');
   if(k==='exitfair')return api.run('exitfair');
   if(k==='restore'&&editing&&editing.i>=4){
     delete space.furniture[editing.i];cancelPlace();sync();api.applied();return;
   }
   if(k==='cancel')return cancelPlace();
   if(k==='stop')return stop();
   if(k==='stand')return stand();
   if(k==='rotate'&&editing){editing.r=(editing.r+1)%4;checkPlace();return}
   if(k==='place')return confirmPlacement();
 }
 function clickControl(e){
   const b=e.target.closest('[data-room]');if(!b)return;
   e.preventDefault();e.stopPropagation();cmd(b.dataset.room)
 }
 function keydown(e){
   if(e.metaKey||e.altKey||e.ctrlKey||api.blocked()||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
   const key=e.key.toLowerCase();let handled=true;
   if(editing&&/^(arrow(left|right|up|down)|a|d|w|s)$/.test(key)){
     nudge(xz(editing.x+(['a','arrowleft'].includes(key)?-.25:['d','arrowright'].includes(key)?.25:0),
       editing.z+(['w','arrowup'].includes(key)?-.25:['s','arrowdown'].includes(key)?.25:0)))
   }else if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown','shift'].includes(key))keys.add(key);
   else if(e.repeat)return;
   else if(key==='escape'&&(editing||plan||walkTo||sit)){
     if(editing)cancelPlace();else if(plan)setPlan(false);else if(sit)stand();else stop()
   }else if(key==='r'&&!editing)recover();
   else if(key==='b'||key==='v')setPlan(!plan);
   else if(key==='e'&&!editing){
     if(sit)stand();else if(closest())interact(closest());else if(plan)api.run('shop');else if(!s.open&&!away)api.run('door');else api.notify('Move closer, or select a person or work.');
   }else if(key==='r'&&editing)cmd('rotate');
   else if(key==='enter'&&editing)confirmPlacement();
   else if(key==='c')cmd('center');
   else if(key==='?'||key==='h')cmd('how');
   else if(away){if(key==='escape')cmd(shop?'neighbors':'booths')}
   else if(editing){}
   else handled=false;
   if(handled){e.preventDefault();e.stopImmediatePropagation()}
 }
 const keyup=e=>keys.delete(e.key.toLowerCase());
 function stopStick(e){
   if(e&&e.pointerId!==joystick?.id)return;
   joystick=null;stick.firstChild.style.transform='';
 }
 function clearKeys(){keys.clear();stopStick();drag=null;fingers.clear();pinch=null;hover=null}
 function steer(e){
   if(!joystick||joystick.id!==e.pointerId)return;
   const r=stick.getBoundingClientRect();const dx=e.clientX-r.x-r.width/2,dz=e.clientY-r.y-r.height/2;
   const n=Math.max(r.width*.34,Math.hypot(dx,dz));joystick.x=dx/n;joystick.z=-dz/n;
   stick.firstChild.style.transform='translate('+joystick.x*25+'px,'+(-joystick.z*25)+'px)';
 }
 stick.onpointerdown=e=>{if(joystick||api.blocked())return;e.preventDefault();stick.setPointerCapture(e.pointerId);joystick={id:e.pointerId};steer(e)};
 stick.onpointermove=steer;stick.onpointercancel=stick.onpointerup=stick.onlostpointercapture=stopStick;
 const abort=new AbortController(),on=(obj,n,fn,options={})=>obj.addEventListener(n,fn,{...options,signal:abort.signal});
 on(window,'keydown',keydown,{capture:true});on(window,'keyup',keyup);on(window,'blur',clearKeys);on(document,'visibilitychange',clearKeys);on(window,'orientationchange',clearKeys);
 on(canvas,'pointerdown',inputStart);on(canvas,'pointermove',inputMove);
 on(canvas,'pointerup',inputEnd);on(canvas,'pointercancel',inputEnd);on(canvas,'lostpointercapture',inputEnd);on(canvas,'pointerleave',()=>{hover=null});
 on(canvas,'wheel',zoomBy,{passive:false});on(canvas,'contextmenu',e=>e.preventDefault());on(el,'click',clickControl);
 let paused=false;
 function tick(now){
   if(disposed)return;
   frame=api.unreal?setTimeout(()=>tick(performance.now()),25):requestAnimationFrame(tick);
   if((document.hidden&&!api.unreal)||width<2||height<2)return;
   if(now-lastClock<1000/(api.blocked()?(touch?15:30):touch?46:65))return;
   const dt=clamp((now-lastClock)/1000,.001,.06);lastClock=now;
   const blocked=api.blocked();
   if(blocked&&!paused)clearKeys();
   if(!blocked)lookAtActor=null;
   paused=blocked;
   if(!blocked&&!plan)time+=dt;
   const move=(!blocked&&!plan&&(away||s.speed>0&&s.open));
   let delta=0;
   if(!blocked&&!editing)delta=updatePlayer(dt);
   player.animate(api.motion()?time:0,dt,delta,false,!!sit);
   for(const unit of live.values())npcStep(unit,dt,move);
   const insideDoor=[player,...live.values()].some(a=>Math.abs(a.root.position.z-7)<1.76&&Math.abs(a.root.position.x)<1.64);
   room.update(api.motion()?time:0,dt,insideDoor);
   if(shop)shop.update(api.motion()?time:0,dt);
   updateTargets();repositionCamera(dt);updateLabels();
   renderer.render(scene,cam);
 }
 function release(){
   disposed=true;abort.abort();if(api.unreal)clearTimeout(frame);else cancelAnimationFrame(frame);observer.disconnect();
   const geometries=new Set(),materials=new Set(),textures=new Set();
   scene.traverse(obj=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)materials.add(obj.material)});
   for(let m of materials){if(m.map)textures.add(m.map);m.dispose()}
   for(let g of geometries)g.dispose();for(let t of textures)t.dispose();
   room.env.dispose();room.sun.shadow.dispose();renderer.dispose();
   el.innerHTML='';
 }
 sync();tick(performance.now());
 const mode=()=>plan?'plan':'walk';
 return {sync,approach,beginPlace,cancelPlace,setPlan,release,mode,recover,
   watching:id=>{const a=live.get('guest:'+id);return a&&!a.trail.length&&!a.leaving?s.wall[a.wall]:null},
   get editing(){return editing!==null},busy:()=>plan||!!goal||away,
   get fair(){return !!s.meeting},savePos,
   state:()=>({zoom,panX,panZ,distance,x:player.root.position.x,z:player.root.position.z,heading:player.root.rotation.y,yaw,active:goal,
     actors:[...live.values()].map(a=>[a.key,a.root.position.x,a.root.position.z]),mode:mode(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})};
}
