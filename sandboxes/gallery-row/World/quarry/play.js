import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {lightHarbor,limitArm,pivot,followDefaults,verticalFov} from '../harbor-camera.js';
import model from '../harborlight.scene.json' with {type:'json'};
import {FloorMap} from '../path.js';
import {person} from '../person.js';
import {shadow} from '../venue.js';
import {makeRoom} from './rooms.js';
import {neighbor} from './neighbors.js';
import {makeRow,ground,shops,byId,places,spawn,solids,bounds} from './row.js';

const {sin,cos,atan2,hypot,PI}=Math,{damp,clamp,lerp,smoothstep}=T.MathUtils;
const shopDepth=3.35,stepHeight=.061;
const eyeHeight=id=>id==='gallery'?1.47:1.448;
const radius=.302, vector=(...a)=>new T.Vector3(...a);
const distance=(p,q)=>hypot(q.x-p.x,q.z-p.z);
const blend=(a,b,rate,dt)=>a+atan2(sin(b-a),cos(b-a))*(1-Math.exp(-rate*dt));
const range=new T.Raycaster(),worldY=vector(0,1,0);
const outside={...spawn,fov:model.approach.fov};
const lens=followDefaults(true,'town',outside);
const panorama={light:model.light,setTime(){}};

export function lighting(renderer,coarse){
 const scene=new T.Scene();
 scene.background=new T.Color(0xb5ddea);
 scene.fog=new T.FogExp2(0xc5dce1,.017);
 if(renderer){
   const room=new RoomEnvironment(),baker=new T.PMREMGenerator(renderer);
   scene.environment=baker.fromScene(room,.045).texture;
   room.dispose();baker.dispose();
 }
 const ambient=new T.HemisphereLight(0xfff6e7,0xf4c09f,1.12);
 const rim=new T.DirectionalLight(0xd7e9ff,.77);
 const sun=new T.DirectionalLight(0xffd590,2.7);
 scene.add(ambient,rim,sun,sun.target);sun.castShadow=true;
 sun.shadow.mapSize.setScalar(coarse?1024:2048);sun.shadow.bias=-.00025;
 sun.shadow.normalBias=.018;sun.shadow.radius=2;
 function set(interior){
   lightHarbor({scene,ambient,rim,sun},{city:'haven',hour:15,decor:{}},interior?'gallery':'town',interior?null:panorama,false);
   if(interior){
     sun.position.set(7.5,6.5,5.8);sun.target.position.set(0,.1,-.3);
     ambient.intensity=1.61;rim.position.set(0,4,4);rim.color.set(0xffe9d7);rim.intensity=.74;
     scene.environmentIntensity=.34;scene.background.set(0x314e50);
   }else{
     scene.background.set(0xb5ddea);
     sun.position.sub(sun.target.position).multiplyScalar(1.41);
     sun.target.position.set(0,1,1.4);sun.position.add(sun.target.position);
   }
   const span=interior?6.21:23.36;
   Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.1,far:72});
   sun.shadow.camera.updateProjectionMatrix();
 }
 set(false);return {scene,set};
}

export class RowGame{
 constructor(art,renderer=null,coarse=false){
   this.stage=lighting(renderer,coarse);this.scene=this.stage.scene;
   this.row=makeRow();this.scene.add(this.row.root);this.rooms={};
   // Leave the furnished interiors behind their real shop windows. Changing
   // control spaces only translates the row, never swaps in a second street.
   for(const shop of shops){
     const room=makeRoom(shop.id,art),front=this.row.fronts[shop.id];
     this.rooms[shop.id]=room;
     room.root.position.set(shop.cx,stepHeight,shop.front-shopDepth);
     this.row.root.add(room.root);
     if(shop.resident){
       const {x,z,turn}=room.npc;
       const resident=neighbor(shop.resident);
       resident.root.position.set(x,0,z);
       resident.root.rotation.y=turn;
       room.root.add(resident.root);
       shadow(room.root,x,z,1.02,.73,.6,.02);
       room.resident=resident;
     }
     room.frontWall=front.wall;room.doorX=front.doorX;
     room.threshold={x:room.doorX,z:2.732};
   }
   this.player=person('host',0,true);this.player.root.name='Player';
   this.scene.add(this.player.root);
   this.foot=shadow(this.scene,0,0,.891,.647,.54,.024);
   this.focus=new T.Mesh(new T.RingGeometry(.155,.196,40),new T.MeshBasicMaterial({color:0xfffae0,side:T.DoubleSide}));
   this.focus.rotation.x=-PI/2;this.focus.visible=false;this.scene.add(this.focus);
   this.camera=new T.PerspectiveCamera(50,16/9,.038,175);
   this.planCam=new T.OrthographicCamera(-23,23,13,-13,.1,175);
   // Keep the lower part of the portrait map above the sea plane.
   const focus=new T.Vector3(-3.57,1,.3);
   this.planCam.position.set(-1.51,27,35).sub(focus).multiplyScalar(1.8).add(focus);
   this.planCam.lookAt(focus);
   this.pins=new T.Group();this.pins.visible=false;this.scene.add(this.pins);
   // The four roundels match the order of the map buttons, including the steps.
   this.destinations=places.map((place,i)=>{
     const label=document.createElement('canvas');label.width=label.height=128;
     const ink=label.getContext('2d');
     ink.fillStyle='#143630';ink.fillRect(0,0,128,128);
     ink.beginPath();ink.arc(64,64,56,0,2*PI);ink.fillStyle='#fffae9';ink.fill();
     ink.fillStyle='#143630';ink.font='bold 78px Arial';ink.textAlign='center';ink.fillText(String(i+1),64,92);
     const texture=new T.CanvasTexture(label);texture.colorSpace=T.SRGBColorSpace;
     const marker=new T.Mesh(new T.CircleGeometry(.5,48),new T.MeshBasicMaterial({map:texture,fog:false,toneMapped:false}));
     marker.name=place.name;this.pins.add(marker);return marker;
   });
   this.locator=new T.Group();this.pins.add(this.locator);
   for(const [inner,outer,color] of [[.36,.41,0x123c35],[.41,.48,0xffd359],[.48,.5,0x123c35]]){
     this.locator.add(new T.Mesh(new T.RingGeometry(inner,outer,64),new T.MeshBasicMaterial({color,fog:false,toneMapped:false})));
   }
   this.aspect=16/9;this.keys=new Set();this.time=0;this.route=[];this.hover='';
   this.paused=false;this.wide=false;this.turning=false;this.arm=lens.distance;
   this.load(null);this.resize(1280,720);
 }
 get p(){return this.player.root.position}
 get cam(){return this.wide?this.planCam:this.camera}
 get local(){return this.place?this.rooms[this.place]:this.row}
 stop(){
   this.crossing=null;this.entry=null;this.goal=null;this.route=[];this.free=false;this.vx=0;this.vz=0;this.turning=false;
   this.stick=null;this.focus.visible=false;this.keys.clear();
 }
 reset(){
   this.stop();this.wide=false;
   const a=this.place?this.local.spawn:{...this.local.spawn,...lens};
   this.p.set(a.x,this.place?0:ground(a.x,a.z),a.z);
   this.player.root.rotation.y=a.f??PI+a.yaw;
   this.yaw=a.yaw;this.pitch=a.pitch;this.distance=this.arm=a.distance;this.establish=!this.place;this.returning=false;
   this.frameCamera(0);
 }
 load(id,throughDoor=false){
   this.throughDoor=throughDoor;
   const prior=this.place;
   this.stop();this.place=id;this.wide=false;this.hover='';
   const shop=byId(id);
   if(shop)this.row.root.position.set(-shop.cx,-stepHeight,shopDepth-shop.front);
   else this.row.root.position.set(0,0,0);
   for(const room of Object.values(this.rooms))room.frontWall.visible=true;
   this.stage.set(!!id);
   this.map=new FloorMap(this.local.bounds,this.local.obstacles);
   this.reset();
   if(id){
     const room=this.local;
     this.p.set(room.doorX,0,2.69);
     this.entry={elapsed:0,from:this.p.clone(),to:room.spawn};
     this.player.root.rotation.y=PI;
   }
   if(prior&&!id){
     const shop=byId(prior);
     this.p.set(shop.x,0,shop.z+.54);
     this.establish=false;this.distance=this.arm=6.39;this.yaw=throughDoor?PI:0;this.pitch=.065;this.player.root.rotation.y=0;
   }
   this.update(0);
 }
 visit(id){
   if(this.place||this.paused||this.crossing)return;
   const stop=byId(id);
   if(!stop)return;
   this.go(stop,id);
 }
 go(point,id=null){
   if(this.crossing)return;
   this.stop();this.wide=false;
   if(id&&distance(this.p,point)<.14){this.arrive(id);return}
   this.route=this.map.path(this.p,point,radius);
   if(!this.route.length)return;
   this.goal=id;
   const q=this.route.at(-1);
   this.focus.visible=!id;
   this.focus.position.set(q.x,.052+(this.place?0:ground(q.x,q.z)),q.z);
 }
 arrive(id){
   this.stop();
   if(id==='steps'){this.lookOut();return}
   if(id)this.crossDoor(id);
 }
 // Traverse the gap between the two walkable floor maps. The camera goes
 // through the actual opening before control passes to the next map.
 crossDoor(id){
   this.cancelPointers?.();
   const out=id==='leave',shop=byId(out?this.place:id);
   this.stop();
   this.goal=id;
   const x=out?this.local.doorX:shop.x;
   const z=out?shopDepth+shop.z+.54-shop.front:shop.front-.66;
   this.crossing={out,shop,from:this.p.clone(),x,z,t:0,
     camera:this.camera.position.clone(),fov:this.camera.fov};
 }
 traverse(dt){
   const e=this.crossing,p=this.p,c=this.camera;
   const u=e.t=Math.min(1,e.t+dt/(e.out?.94:.82));
   const z0=e.out?shopDepth:e.shop.front;
   const x0=p.x,prev=p.z;
   p.x=lerp(e.from.x,e.x,smoothstep(u,0,.35));
   p.z=lerp(e.from.z,e.z,u);
   p.y=stepHeight*(smoothstep(z0-p.z,-.22,.12)-(e.out?1:0));
   const face=e.out?0:PI;
   this.player.root.rotation.y=blend(this.player.root.rotation.y,face,15,dt);
   this.player.animate(this.time,dt,hypot(p.x-x0,p.z-prev));
   this.foot.position.set(p.x,p.y+.027,p.z);
   const t=smoothstep(u,0,1);
   const height=e.out?1.96-stepHeight:eyeHeight(e.shop.id)+stepHeight;
   const aim=vector(p.x,lerp(e.out?eyeHeight(e.shop.id):1.96,height,t),p.z);
   const end=e.out?shopDepth+.995:e.z+1.87;
   c.position.set(lerp(e.camera.x,e.x,smoothstep(u,0,.63)),
     lerp(e.camera.y,height+(e.out?.07:.14),t),lerp(e.camera.z,end,t));
   c.fov=lerp(e.fov,e.out?verticalFov(this.aspect,outside):this.indoorFov(),t);
   c.lookAt(aim);c.updateProjectionMatrix();c.updateMatrixWorld();
   this.player.root.visible=true;
   if(u===1)this.load(e.out?null:e.shop.id,true);
 }
 lookOut(){
   this.turning=true;this.player.root.rotation.y=0;
   this.pitch=.214;this.distance=4.94;
 }
 near(){
   if(this.place||this.wide||this.route.length||this.crossing)return;
   if(Math.abs(this.p.x)<2.29 && this.p.z<2.8)return byId('steps');
   return shops.find(s=>distance(this.p,s)<2.45)
 }
 finishCrossing(){
   const e=this.crossing;
   if(e)this.load(e.out?null:e.shop.id,true);
 }
 action(id){
   this.beforeAction?.(id);
   if(this.crossing){
     if(!['back','help','resetCamera'].includes(id))return;
     this.finishCrossing();
     if(id==='back')return;
   }
   if(id==='back'){
     if(this.paused)this.paused=false;
     else if(this.wide)this.wide=false;
     else if(this.place)this.load(null);
     else this.stop();
     return;
   }
   if(id==='help'){this.stop();this.paused=!this.paused;return}
   if(this.paused)return;
   if(id==='door'&&this.place){
     if(distance(this.p,this.local.threshold)<.35)this.crossDoor('leave');
     else this.go(this.local.threshold,'leave');
     return;
   }
   if(id==='map'&&!this.place){this.stop();this.wide=!this.wide;this.scene.fog.density=this.wide?.004:.017;this.player.root.visible=true;this.hover='';return}
   if(id==='resetCamera'){this.reset();return}
   if(id==='enter'){
     if(this.place){
       if(!this.entry&&this.atDoor())this.action('door');
     }else if(this.near()?.id==='steps'&&this.p.z< -3.9)this.lookOut();
     else if(this.near())this.visit(this.near().id);
     else this.action('map');
     return;
   }
   if(!this.place&&id.startsWith('go:'))this.visit(id.slice(3))
 }
 key(k,down,repeat=false){
   k=k.toLowerCase();
   if(!down){this.keys.delete(k);return}
   if(repeat)return;
   if(k==='escape'||k==='backspace')return this.action('back');
   if(k==='?'||k==='h')return this.action('help');
   if(this.paused||this.crossing)return;
   if(k==='r')return this.action('resetCamera');
   if(k==='m')return this.action('map');
   if(k===' '||k==='enter'||k==='e')return this.action('enter');
   if(/^[1-9]$/.test(k)&&places[+k-1]){
     if(!this.place)this.action('go:'+places[+k-1].id);
     return;
   }
   if(['a','s','w','d','arrowup','arrowdown'].includes(k)){
     this.consumeTaps?.();
     this.entry=null;this.wide=false;this.goal=null;this.route=[];this.focus.visible=false;this.turning=false;
   }
   this.keys.add(k)
 }
 orbit(dx,dy){
   if(this.wide||this.paused||this.crossing)return;
   this.turning=false;this.free=true;this.entry=null;
   this.yaw-=dx;this.pitch=clamp(this.pitch+dy,-.138,this.place?.598:.99);
 }
 zoom(d){
   if(this.wide||this.paused||this.crossing)return;
   this.establish=false;this.distance=clamp(this.distance*Math.exp(d),1.73,this.place?5.1:10.1)
 }
 atDoor(){
   return !!this.place && Math.abs(this.p.x-this.local.doorX)<.81 && this.p.z>1.92;
 }
 update(dt){
   this.pins.visible=this.wide;
   if(this.wide)this.movePins();
   this.scene.fog.density=this.wide?.004:this.place?.008:.017;
   if(this.paused)return;
   this.time+=dt;
   if(this.crossing){
     this.traverse(dt);
     if(!this.crossing)return;
   }else if(!this.wide){
     const p=this.p,oldX=p.x,oldZ=p.z;
     const input=k=>Number(this.keys.has(k));
     const spin=input('arrowright')-input('arrowleft');
     if(spin)this.orbit(spin*dt*2.2,0);
     const h=input('d')-input('a')+(this.stick?.x||0);
     const v=Math.max(input('w'),input('arrowup'))-Math.max(input('s'),input('arrowdown'))+(this.stick?.z||0);
     const amount=hypot(h,v);
     if(this.establish&&(amount||this.route.length||this.returning)){
       this.returning=true;
       if(this.goal||this.distance<6.42){this.establish=false;this.returning=false}
       else this.distance=damp(this.distance,6.39,2.61,dt);
     }
     if(this.turning){
       this.yaw=blend(this.yaw,PI,4.62,dt);
       if(cos(this.yaw)<-.99999)this.turning=false;
     }
     if(this.entry){
       const e=this.entry;
       e.elapsed+=dt;
       const u=clamp(e.elapsed/(.72+distance(e.from,e.to)*.215),0,1);
       // Stay centred until the lens clears the jamb, then turn into the room.
       this.p.x=lerp(e.from.x,e.to.x,smoothstep(u,.27,1));
       this.p.z=lerp(e.from.z,e.to.z,1-(1-u)**2);
       if(u===1)this.entry=null;
     }else if(this.route.length){
       const q=this.route[0],d=distance(p,q),k=Math.min(1,dt*3.55/Math.max(.00001,d));
       const next=this.map.step(p,(q.x-p.x)*k,(q.z-p.z)*k,radius);
       p.x=next.x;p.z=next.z;
       if(this.goal==='leave'&&!this.free){
         this.yaw=blend(this.yaw,PI,5.3,dt);
       }else if(this.goal&&!this.free){
         const travel=clamp((q.x-p.x)/4,-1,1),onSteps=p.z<.9;
         const target=onSteps?(q.z>p.z?PI:0):-travel*.93;
         this.yaw=blend(this.yaw,target,4.42,dt);
         this.pitch=damp(this.pitch,onSteps?.204:.109,4.4,dt);
         this.distance=damp(this.distance,5.59,4.4,dt)
       }
       if(distance(q,p)<.018)this.route.shift();
       if(!this.route.length){const id=this.goal;this.arrive(id);if(id&&id!=='steps')return}
     }else{
       const n=(input('shift')?4.95:2.68)/Math.max(amount,1);
       this.vx=damp(this.vx,(cos(this.yaw)*h-sin(this.yaw)*v)*n,17,dt);
       this.vz=damp(this.vz,(-sin(this.yaw)*h-cos(this.yaw)*v)*n,17,dt);
       const next=this.map.step(p,this.vx*dt,this.vz*dt,radius);
       p.x=next.x;p.z=next.z;
       if(this.atDoor()&&p.z>=2.727&&p.z>oldZ&&amount>.08){this.crossDoor('leave');return}
     }
     const moved=hypot(p.x-oldX,p.z-oldZ);
     if(moved>.0001&&!this.turning)this.player.root.rotation.y=blend(this.player.root.rotation.y,atan2(p.x-oldX,p.z-oldZ),14,dt);
     if(this.place&&!this.entry&&moved<.0001&&!this.free&&!this.route.length){
       this.player.root.rotation.y=blend(this.player.root.rotation.y,PI+this.yaw,8,dt);
     }
     this.player.animate(this.time,dt,moved);
     p.y=this.place?0:ground(p.x,p.z);
     this.foot.position.set(p.x,p.y+.027,p.z);
     this.frameCamera(dt);
   }
   // Keep boats, leaves, clerks and the view through every window alive.
   this.row.update(this.time);
   for(const shop of shops){
     const room=this.rooms[shop.id],current=shop.id===this.place;
     const atFront=this.crossing?.shop===shop||(current?this.atDoor()||this.entry?.elapsed<.58:
       !this.place&&distance(this.p,shop)<1.32);
     this.row.fronts[shop.id].move(atFront,dt);
     room.resident?.update(this.time);
     room.update(this.time);
   }
 }
 indoorFov(){
   const base=clamp(54+Math.max(0,1.66-this.aspect)*21,50,76);
   const room=this.place||this.crossing?.shop.id;
   // Keep the still life and the customer by the tables in the wide entrance shot.
   if(room==='cafe')return Math.max(61,base);
   return room==='gallery'?clamp(Math.max(base,2*Math.atan(.578/this.aspect)*180/PI),67,99):base
 }
 frameCamera(dt){
   const c=this.camera,a=this.yaw,f=this.pitch,d=this.distance,p=this.p;
   const {shoulder,height}=this.place?{shoulder:0,height:eyeHeight(this.place)}:pivot(true,'town',outside,this.aspect>1.06,d);
   const eye=vector(p.x+cos(a)*shoulder,p.y+height,p.z-sin(a)*shoulder);
   if(!this.place&&p.z<0)eye.y+=Math.min(.42,-p.z*.11);
   const dir=vector(sin(a)*cos(f),sin(f),cos(a)*cos(f));
   if(this.place){
     c.position.copy(eye).addScaledVector(dir,d);
     // Keep the lens in front of projecting picture rails and sconces.
     c.position.x=clamp(c.position.x,Math.min(-3.015,eye.x),Math.max(3.015,eye.x));
     c.position.z=Math.max(-2.873,c.position.z);
     // A higher view on approach lets the whole wall read over the player's
     // shoulder. Ease it out when turning or walking up to a single picture.
     const wall=this.place==='gallery'?smoothstep(cos(a),.43,1)*smoothstep(p.z,-1.45,.5)
        *smoothstep(d,1.88,3.05)*smoothstep(-p.z,-1.8,-.91)
        *(this.entry?smoothstep(this.entry.elapsed,.37,1.1):1):0;
     c.position.z=lerp(c.position.z,Math.min(3.1,c.position.z),wall);
     c.position.y=clamp(c.position.y+wall*.95,.42,2.67);
     eye.x-=wall*clamp(p.x,-1.18,1.18)*.31;
     eye.y+=wall*.216;
     // On narrow screens, clear the near visitor while keeping the far wall centered.
     const shift=wall*(1-smoothstep(this.aspect,.47,.94))*Math.min(.22,Math.max(0,c.position.x+3.015));
     c.position.x-=shift;eye.x-=shift*.61;
     // On wide screens the entrance sits well right of the desk. Slide
     // left after clearing the jamb to include the print stand and its host.
     if(this.place==='insurance'){
       const desk=smoothstep(this.aspect,1,1.7)*smoothstep(cos(a),.75,.997)
           *smoothstep(d,2.12,3.35)*smoothstep(p.x,-1.9,.55)*smoothstep(p.z,-.5,.82)
           *(this.entry?smoothstep(this.entry.elapsed,.43,1.14):1);
       const offset=Math.min(2.66*desk,Math.max(0,c.position.x+3.015));
       c.position.x-=offset;
       eye.x-=offset*.7;
     }
     if(this.entry){
       const time=this.entry.elapsed,drive=smoothstep(time,.39,1.06);
       // Clear the lintel at a normal walking height before widening the shot.
       const trail=2.69+1.87-1.66*smoothstep(time,0,.47);
       c.position.x=lerp(this.local.doorX,c.position.x,smoothstep(time,.41,.91));
       c.position.z=lerp(trail,c.position.z,drive);
     }
     this.local.frontWall.visible=c.position.z<3.136||!!(this.entry&&this.entry.elapsed<.4);
     this.local.roof.visible=c.position.y<3.44;
     this.arm=c.position.distanceTo(eye);
     if(this.arm<.08)c.position.copy(eye).addScaledVector(dir,.08);
   }else{
     let cap=limitArm(eye,dir,d,solids);
     if(dir.z<0)cap=Math.min(cap,(-9.35-eye.z)/dir.z);
     for(let v=.32;v<cap;v+=.16){
       const x=eye.x+dir.x*v,z=eye.z+dir.z*v;
       if(eye.y+dir.y*v<ground(x,z)+.32||Math.abs(x)>20.44){cap=v;break}
     }
     cap=Math.max(.32,cap);
     this.arm=dt===0||cap<this.arm?cap:damp(this.arm,cap,8,dt);
     c.position.copy(eye).addScaledVector(dir,this.arm);
   }
   c.fov=this.place?this.indoorFov():verticalFov(this.aspect,outside)+smoothstep(d,6.43,9.83)*7.52;
   c.lookAt(eye);c.updateProjectionMatrix();c.updateMatrixWorld();
   this.player.root.visible=this.wide||this.arm>.87;
 }
 movePins(){
   const c=this.planCam,units=(c.right-c.left)/this.screenWidth;
   const show=(obj,x,y,z,size)=>{
     const v=obj.position.set(x,y,z).project(c);
     if(obj!==this.locator){
       v.y=Math.min(.69,v.y);
       const ring=this.locator.position.clone().project(c);
       const gap=(this.locator.scale.x/2+units*20)*2/(c.right-c.left);
       if(hypot(v.x-ring.x,(v.y-ring.y)/this.aspect)<gap)
         v.y=ring.y-gap*this.aspect;
     }
     v.z=-.77;
     v.unproject(c);obj.quaternion.copy(c.quaternion);obj.scale.setScalar(size);
   };
   show(this.locator,this.p.x,this.p.y+.95,this.p.z,Math.max(3.05,units*41));
   for(const [i,p] of places.entries()){
     show(this.destinations[i],p.cx??p.x,p.id==='steps'?9.7:8.4,p.front??-4.28,units*32);
   }
 }
 resize(w,h){
   this.screenWidth=w;
   this.aspect=this.camera.aspect=w/h;
   const r=Math.max(18.93,10.21*this.aspect),t=r/this.aspect;
   Object.assign(this.planCam,{left:-r,right:r,top:t,bottom:-t});
   this.planCam.updateProjectionMatrix();this.planCam.updateMatrixWorld();if(this.wide)this.movePins();this.frameCamera(0);
 }
 hit(x,y){
   if(this.paused||this.crossing)return;
   range.setFromCamera({x,y},this.cam);
   if(this.wide){
     this.movePins();
     const unit=2/this.screenWidth;
     for(const [i,marker] of this.destinations.entries()){
       const pin=marker.position.clone().project(this.planCam);
       if(hypot(x-pin.x,(y-pin.y)/this.aspect)<=21*unit)return {id:'go:'+places[i].id};
     }
   }
   if(this.place){
     if(this.local.frontWall.visible&&range.ray.direction.z>.001){
       const section=range.ray.intersectPlane(new T.Plane(vector(0,0,1),-shopDepth),vector());
       if(section&&Math.abs(section.x-this.local.doorX)<.89&&section.y>=0&&section.y<2.7)return {id:'door'};
     }
   }else{
     let closest=Infinity,id;
     for(const s of shops){
       const b=new T.Box3(vector(s.cx-s.w*.5,0,s.front-7.2),vector(s.cx+s.w*.5,s.id==='gallery'?6.66:5.36,s.front+.71));
       const q=range.ray.intersectBox(b,vector());
       if(q&&q.distanceTo(range.ray.origin)<closest){id=s.id;closest=q.distanceTo(range.ray.origin)}
     }
     if(id)return {id:'go:'+id};
     const stairs=new T.Plane(vector(0,1,.168/.365).normalize(),-.83*.168/Math.hypot(.168,.365));
     const t=range.ray.intersectPlane(stairs,vector());
     if(t&&Math.abs(t.x)<2.71&&t.z<=.83&&t.z>=-6.45)return {id:'go:steps'};
   }
   const pos=range.ray.intersectPlane(new T.Plane(worldY,0),vector());
   if(!pos)return;
   if(this.place){
     const {minX,maxX,minZ,maxZ}=this.local.bounds;
     if(pos.x<minX||pos.x>maxX||pos.z<minZ||pos.z>maxZ)return;
   }
   if(!this.place && (pos.z>10.42||pos.x<bounds.minX||pos.x>bounds.maxX||pos.z< -1))return;
   return {pos};
 }
}
