// Scene adapter. The simulation owns who is scheduled and which objects are
// available. This module owns physical motion, placement, picking and poses.
import * as T from 'three';
import {FloorMap} from '../path.js';
import {shops,ground} from './row.js';
import {makeStudio,studios} from './studios.js';
import {ConversationCamera} from './conversation-camera.js';
import {walker} from './walkers.js';

const {PI,sin,cos,hypot,atan2}=Math;
const dist=(a,b)=>hypot(b.x-a.x,b.z-a.z);
const face=(a,b)=>atan2(b.x-a.x,b.z-a.z);
const turn=(a,b,dt)=>a+atan2(sin(b-a),cos(b-a))*(1-Math.exp(-dt*9));
const point=(p,dx,dz)=>({...p,x:p.x+dx,z:p.z+dz});
const body=({x,z})=>({x,z,w:.54,d:.51});
const hall=place=>place==='street'||place==='waterfront'||place==='steps'?null:place;
const spaceAt=p=>shops.find(s=>p.z<s.front&&Math.abs(p.x-s.cx)<3.65)?.id??null;
const pass=(x,z,turn)=>({x,z,turn});
const pitches={
 bob:{waterfront:pass(-9.54,5.63,.51)},
 andy:{steps:pass(1.35,3.86,-.52)},
 sam:{waterfront:pass(5.46,8.37,-2.75),steps:pass(1.47,-6.46,-.77),cafe:pass(1.26,1.14,-1.23)},
 stella:{street:pass(-11.97,2.64,.55),insurance:pass(-1.33,2.12,1.84),waterfront:pass(-11.85,7.32,2.67)},
 nia:{street:pass(3.39,4.49,-1.08),cafe:pass(1.24,1.61,-1.48),steps:pass(1.53,-6.63,-.88)},
 teo:{street:pass(9.86,4.16,-.88),steps:pass(1.46,-6.41,-.53)},
 ruby:{waterfront:pass(-14.68,7.68,3.76)},
 may:{steps:pass(-1.23,-7.13,.71)},
 ines:{cafe:pass(-2.87,.33,.88)},
 kit:{insurance:pass(-2.55,.49,.86)}
};
const galleries=[pass(-1.54,.85,-3.04),pass(.13,.68,3.09),pass(.39,.63,2.71)];
function destination(g,id,place,slot){
 if(place==='gallery')return galleries[slot]??pass(1.19,.31,-2.3);
 if(place&&g.rooms[place]?.resident?.root.name.toLowerCase()===id)return g.rooms[place].npc;
 return pitches[id]?.[place]??null;
}

function initialFloors(g,easels){
 // Remove the two static preview blockers. Scheduled people now carry their
 // collision footprint between rooms, just as they carry their shadows.
 const {row}=g;
 row.obstacles=row.obstacles.filter(r=>!row.residents.some(a=>dist(a.root.position,r)<.001));
 for(const easel of Object.values(easels)){
   const place=g.rooms[easel.space]??row;
   place.obstacles.push(...easel.obstacles);
 }
 // Actors share one floor map across thresholds. The player retains the
 // existing room-specific maps and doorway camera transitions. For the two
 // employees, open up their staff aisles behind the sales counters.
 const rects=row.obstacles.filter(r=>r.d<10);
 const wall=(x1,z1,x2,z2)=>rects.push({x:(x1+x2)*.5,z:(z1+z2)*.5,w:x2-x1,d:z2-z1});
 const {minX,maxX,minZ}=row.bounds;
 const faces=[];
 for(const s of shops){
   const room=g.rooms[s.id],{x,z}=room.root.position;
   const {minX:l,maxX:r,minZ:t}=room.bounds;
   const left=x+l,right=x+r,back=z+t;
   wall(left-.16,back-.16,right+.16,back);
   wall(left-.16,back,left,s.front);
   wall(right,back,right+.16,s.front);
   const span=s.id==='gallery'?.776:.622;
   wall(left,s.front-.13,s.x-span,s.front+.19);
   wall(s.x+span,s.front-.13,right,s.front+.19);
   faces.push({left,right,z:s.front});
   const props=room.obstacles.slice();
   if(s.id==='cafe')props.splice(0,1,{x:-.07,z:-.974,w:5.09,d:.89},{x:-.02,z:-2.772,w:5.8,d:.70});
   if(s.id==='insurance')props.splice(0,1,{x:-.055,z:-.961,w:3.366,d:.994});
   for(const o of props)rects.push(point(o,x,z));
 }
 wall(minX,minZ,faces[0].left-.11,.8);
 wall(faces[0].right+.11,minZ,faces[1].left-.11,.8);
 wall(faces[1].right+.11,minZ,-2.25,.8);
 wall(2.25,minZ,faces[2].left-.11,.8);
 wall(faces[2].right+.11,minZ,maxX,.8);
 return new FloorMap(row.bounds,rects);
}

export class Town{
 constructor(game){
   this.g=game;
   this.actors=new Map();
   this.easel=Object.fromEntries(Object.entries(studios).map(([id,{space}])=>
     [id,makeStudio((game.rooms[space]??game.row).root,id)]));
   this.floor=initialFloors(game,this.easel);
   this.doorways=new Set();
   this.wall=[];
   this.range=new T.Raycaster();
   this.arrived=false;
   this.portrait=new ConversationCamera();
   this.time=0;
   this.first=true;
   for(const shop of shops){
     const front=game.row.fronts[shop.id],move=front.move;
     front.move=(open,dt)=>move(open||this.doorways.has(shop.id),dt);
   }
 }
 absolute(p,space){
   const shift=this.g.rooms[space]?.root.position;
   return shift?point(p,shift.x,shift.z):{x:p.x,z:p.z,turn:p.turn};
 }
 relative(p,space){
   const shift=this.g.rooms[space]?.root.position;
   return {x:p.x-(shift?.x??0),z:p.z-(shift?.z??0)};
 }
 // Apply schedule changes once. Frame loads remain idempotent while walking.
 schedule({people,visit,wall}){
   const g=this.g;
   for(let i=0;i<3;i++){
     if(this.wall[i]?.id!==wall[i]?.id||this.first)g.rooms.gallery.display(i,wall[i]);
     this.wall[i]=wall[i]??null;
   }
   for(const [id,easel] of Object.entries(this.easel)){
     const sample=people[id]?.sample;
     easel.set(sample&&!this.wall.some(w=>w?.id===sample.id)?sample:null);
   }
   for(const id in people){
     const p=people[id];
     let a=this.actors.get(id);
     if(!a){
       a=walker(g,id,p,this.actors.size);
       a.root.visible=false;
       a.path=[];
       this.actors.set(id,a);
     }
     const place=visit?.id===id?'gallery':p.place;
     const key=place==='gallery'?place+(visit?.slot??'room'):place;
     if(a.key===key)continue;
     const dest=destination(g,id,place,visit?.slot);
     a.key=key;
     a.place=place;
     a.path=[];
     a.retry=0;
     const pos=a.root.position;
     const exit=west=>{
       const x=west?-19.27:13.91;
       for(const z of west?[6,5.2,6.8,7.6,4.4,8.4]:[5.61,4.81,6.41,7.21]){
         const pt=pass(x,z,west?PI/2:-PI/2);
         if([...this.actors.values()].every(b=>b===a||!b.root.visible||dist(pt,b.root.position)>.76))return pt;
       }
       return pass(west?-18.39:13.04,6.05,west?PI/2:-PI/2);
     };
     if(dest){
       a.goal=this.absolute(dest,hall(place));
       if(!a.root.visible){
         a.root.visible=true;
         const start=this.first?a.goal:exit(a.goal.x<0);
         pos.set(start.x,0,start.z);
         a.root.rotation.y=start.turn;
       }
     }else if(a.root.visible)a.goal=exit(pos.x<0);
     a.still=false;
     this.changed=true;
   }
   this.visit=visit;
   this.first=false;
 }
 plan(a,player){
   const start=a.root.position;
   const extras=[];
   for(const b of this.actors.values()){
     if(a===b||!b.root.visible||dist(start,b.root.position)<.73)continue;
     extras.push(body(b.root.position));
   }
   if(dist(player,start)>.73)extras.push(body(player));
   const map=extras.length?new FloorMap(this.floor.bounds,[...this.floor.obstacles,...extras]):this.floor;
   // When someone is standing at the exact spot, look for an accessible
   // position beside that work. Do not redirect them to a different wall.
   const options=[];
   if(map.clear(a.goal.x,a.goal.z,.274))options.push(a.goal);
   else if(dist(player,a.goal)<.76){
     for(let i=0;i<16;i++){
       const p=point(a.goal,.82*sin(i*PI/8),.82*cos(i*PI/8));
       if(map.clear(p.x,p.z,.274))options.push(p);
     }
     options.sort((p,q)=>dist(p,start)-dist(q,start));
   }
   for(const p of options){
     a.path=map._segmentClear(start,p,.274)?[p]:map.path(start,p,.274);
     if(a.path.length)break;
   }
   if(!a.path.length)a.retry=.35;
 }
 advance(a,player,dt){
   const p=a.root.position;
   if(a.still||!dt)return 0;
   if(dist(p,a.goal)<.015){
     this.rest(a);
     return 0;
   }
   if((a.retry-=dt)>0)return 0;
   if(!a.path.length)this.plan(a,player);
   const q=a.path[0];
   if(!q)return 0;
   const yaw=face(p,q),length=dist(p,q);
   const step=Math.min(length,dt*(a.place==='gallery'?1.83:1.55));
   const next={x:p.x+sin(yaw)*step,z:p.z+cos(yaw)*step};
   // Give way at doorways and replan around someone who stopped in our path.
   const closer=r=>dist(next,r)<.52&&dist(p,r)>dist(next,r);
   let wait=closer(player);
   for(const b of this.actors.values()){
     if(b!==a&&b.root.visible&&closer(b.root.position)){wait=true;break}
   }
   if(wait){
     // The route may have been computed before a second walker changed
     // direction. Step aside on the existing floor before replanning from
     // a point outside both collision hulls.
     a.path=[];
     for(const side of [1,-1,1.55,-1.55,2]){
       const across=yaw+side*PI*.5;
       const pt=point(p,.65*sin(across),.65*cos(across));
       if(!this.floor._segmentClear(p,pt,.274)||dist(pt,player)<.74)continue;
       if([...this.actors.values()].some(b=>b!==a&&b.root.visible&&dist(pt,b.root.position)<.74))continue;
       a.path.push(pt);
       break;
     }
     a.retry=a.path.length?.04:.21;
     return 0;
   }
   p.x=next.x;p.z=next.z;
   a.root.rotation.y=turn(a.root.rotation.y,yaw,dt);
   if(length-step<.00001){
     a.path.shift();
     // A player can stand in front of the same frame. Accept the accessible
     // position adjacent to them rather than insisting on an occupied point.
     if(!a.path.length&&dist(p,a.goal)<.99)this.rest(a);
   }
   return step;
 }
 rest(a){
   a.still=true;
   if(a.place==='gallery'&&Number.isInteger(this.visit?.slot)&&this.visit.id===a.id){
     const frame=this.g.rooms.gallery.frames[this.visit.slot];
     a.goal.turn=face(a.root.position,this.absolute(frame,'gallery'));
   }
   if(!a.place)a.root.visible=false;
   this.changed=true;
 }
 update(dt,view){
   const g=this.g;
   this.schedule(view);
   if(g.paused||g.wide)dt=0;
   this.time+=dt;
   const player=this.absolute(g.p,g.place);
   this.doorways.clear();
   let dirty=this.changed||this.map!==g.map;
   for(const actor of this.actors.values()){
     const {root,id}=actor;
     if(!root.visible)continue;
     const talking=id===this.speaking;
     const p=root.position,move=talking?0:this.advance(actor,player,dt);
     if(move)dirty=true;
     actor.space=spaceAt(p);
     p.y=actor.space?.061:ground(p.x,p.z);
     for(const s of shops){
       if(Math.abs(p.x-s.x)<1.33&&Math.abs(p.z-s.front)<1.31)this.doorways.add(s.id);
     }
     if(actor.still||talking){
       const to=talking?face(p,player):actor.goal.turn;
       root.rotation.y=turn(root.rotation.y,to,dt);
     }
     if(dt)actor.animate(this.time,dt,move,talking,actor.still&&actor.space==='gallery',actor.still&&!actor.space);
   }
   const guest=this.actors.get(view.visit?.id);
   this.arrived=!!(guest?.still&&guest.space==='gallery'&&guest.root.visible);
   if(dirty||this.changed)this.updateMap();
   if(this.pending)this.follow(dt);
   if(!g.paused)this.portrait.update(this,dt);
 }
 updateMap(){
   const g=this.g;
   this.map=g.map;
   this.changed=false;
   const solids=[...g.local.obstacles];
   for(const a of this.actors.values()){
     if(a.space!==g.place||!a.root.visible)continue;
     const p=this.relative(a.root.position,g.place);
     // During a threshold animation the controller travels along a fixed
     // line. Never strand it inside a newly arrived person's collision box.
     if(hypot(Math.max(0,Math.abs(g.p.x-p.x)-.27),Math.max(0,Math.abs(g.p.z-p.z)-.255))<.303){this.changed=true;continue}
     if(g.place===null&&p.z<.9&&Math.abs(p.x)>2.25)continue;
     solids.push(body(p));
   }
   g.map.set(solids);
   if(!g.route.length||g.crossing)return;
   if(!g.map._segmentClear(g.p,g.route[0],.302)){
     const path=g.map.path(g.p,g.route.at(-1),.302);
     // Door navigation must always finish on the real threshold.
     if(path.length&&(!g.goal||dist(path.at(-1),g.route.at(-1))<.02))g.route=path;
   }
 }
 here(){
   const g=this.g,items=[];
   const add=(item,p)=>items.push({...item,x:p.x,z:p.z,distance:dist(g.p,p)});
   for(const a of this.actors.values()){
     if(a.space!==g.place||!a.place||!a.root.visible)continue;
     add({type:'talk',id:a.id},this.relative(a.root.position,g.place));
   }
   if(g.place==='gallery'){
     g.local.frames.forEach((f,slot)=>{
       const work=this.wall[slot];
       add({type:work?'inspect':'hang',id:work?.id??null,slot},f);
     });
   }
   for(const [id,e] of Object.entries(this.easel)){
     if(e.sample&&e.space===g.place)add({type:'inspect',id:e.sample.id,owner:id},e.root.position);
   }
   return items.sort((a,b)=>a.distance-b.distance);
 }
 near(){
   const g=this.g;
   if(g.crossing||g.entry||g.wide||g.paused||g.route.length)return null;
   return this.here().find(t=>t.distance<=this.reach(t))??null;
 }
 reach(t){
   const a=this.actors.get(t.id);
   return t.type==='talk'?(a?.space==='insurance'||a?.space==='cafe'?2.21:1.61):2.04;
 }
 hit(x,y){
   const g=this.g;
   if(g.paused||g.wide||g.crossing||g.entry)return null;
   const range=this.range;
   range.setFromCamera({x,y},g.cam);
   let best=null,depth=Infinity;
   const spot=new T.Vector3(),box=new T.Box3();
   for(const t of this.here()){
     const chat=t.type==='talk';
     if(chat){
       const foot=g.place?0:ground(t.x,t.z);
       box.min.set(t.x-.383,foot,t.z-.357);
       box.max.set(t.x+.383,foot+1.91,t.z+.357);
       if(!range.ray.intersectBox(box,spot))continue;
     }else if(t.owner){
       const print=this.easel[t.owner].print;
       print.updateWorldMatrix(true,false);
       const [h]=range.intersectObject(print,false);
       if(!h)continue;
       spot.copy(h.point);
     }else{
       const {x,y,z,side}=g.local.frames[t.slot];
       const w=t.type==='hang'?.474:side*.5+.134;
       box.min.set(x-w,y-w-.26,z);
       box.max.set(x+w,y+w,z+.11);
       if(!range.ray.intersectBox(box,spot))continue;
     }
     const d=spot.distanceTo(range.ray.origin);
     if(d<depth){best=t;depth=d}
   }
   return best;
 }
 setSpeaking(id){this.speaking=id}
 cancel(){
   if(!this.pending)return;
   this.pending=null;
   if(!this.g.crossing)this.g.stop();
 }
 approach(target,callback){
   this.cancel();
   const g=this.g;
   if(!target||g.crossing||g.wide||g.paused)return false;
   const t=this.find(target);
   if(!t)return false;
   g.stop();
   this.pending={target:t,callback,room:g.place,timeout:0};
   this.follow(.001);
   return !!this.pending||t.distance<=this.reach(t);
 }
 find(t){
   return this.here().find(u=>u.id===t.id&&u.type===t.type&&u.slot===t.slot&&u.owner===t.owner);
 }
 follow(dt){
   const g=this.g,q=this.pending;
   if(g.paused)return;
   const t=this.find(q.target);
   if(!t||q.room!==g.place||g.crossing||g.wide||(q.timeout+=dt)>16){this.cancel();return}
   const aim=face(g.p,t);
   if(!g.free){
     const opening=Math.min(1,Math.max(0,(5.4-t.distance)/3.4));
     g.yaw=turn(g.yaw,aim+PI-.89*opening,dt*.69);
     g.pitch=T.MathUtils.damp(g.pitch,g.place?.073:.121,4,dt);
   }
   if(t.distance<=this.reach(t)){
     g.stop();
     g.player.root.rotation.y=aim;
     this.pending=null;
     q.callback(t);
     return;
   }
   if(!g.route.length||dist(t,q.target)>.71){
     q.target=t;
     // A person, canvas and counter are obstacles. Ask the path finder for
     // a free standing spot beside the target instead of a point inside it.
     const range=this.reach(t)-.14,candidates=[];
     for(let i=0;i<16;i++){
       const a=aim+PI+i*PI/8;
       const p=point(t,range*sin(a),range*cos(a));
       if(g.map.clear(p.x,p.z,.302))candidates.push(p);
     }
     candidates.sort((a,b)=>dist(a,g.p)-dist(b,g.p));
     for(const p of candidates){
       g.go(p);
       if(g.route.length)break;
     }
     if(!g.route.length)this.cancel();
   }
 }
}
