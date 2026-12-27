// During a conversation the speaker occupies the clear side of the HUD.
// Keep the player's walking camera intact, including its yaw and zoom.
import * as T from 'three';
import {limitArm} from '../harbor-camera.js';
import {ground,solids} from './row.js';

const {atan2,sin,cos,PI}=Math;
const {clamp,smoothstep}=T.MathUtils;
function compose(town,actor){
 const g=town.g;
 const p=town.relative(actor.root.position,g.place);
 const h=g.place?0:ground(p.x,p.z),portrait=g.aspect<1&&
   (typeof innerWidth==='undefined'||innerWidth<=720);
 const target=new T.Vector3(p.x,h+(portrait?1.46:1.245),p.z);
 const behind=atan2(g.p.x-p.x,g.p.z-p.z);
 const occluders=g.place?[]:[...solids];
 for(const a of town.actors.values()){
   if(a!==actor&&a.space===g.place&&a.root.visible){
     const pos=town.relative(a.root.position,g.place);
     occluders.push({...pos,w:.72,d:.58});
   }
 }
 for(const e of Object.values(town.easel))if(e.space===g.place)occluders.push(e.obstacles[0]);
 if(g.place==='gallery')occluders.push(g.local.obstacles[1]);
 if(g.place==='insurance')occluders.push(g.local.obstacles[2]);
 let best=-Infinity,pose;
 for(const offset of [-.21,.21,-.54,.54,-.91,.91,-1.34,1.34,0,-1.91,1.91,PI]){
   const yaw=behind+offset,dir={x:sin(yaw),z:cos(yaw)};
   let length=limitArm(p,dir,2.31,occluders);
   const limit=g.place?{minX:-3.18,maxX:3.18,minZ:-2.93,maxZ:3.03}:g.local.bounds;
   for(const k of ['x','z']){
     if(Math.abs(dir[k])<.0001)continue;
     const edge=(dir[k]>0?'max':'min')+k.toUpperCase();
     length=Math.min(length,(limit[edge]-p[k])/dir[k]);
   }
   const score=length-.43*Math.abs(offset);
   if(score<=best)continue;
   best=score;
   const point=new T.Vector3(p.x+length*dir.x,h+1.66,p.z+length*dir.z);
   if(!g.place)point.y=Math.max(point.y,ground(point.x,point.z)+.79);
   const lens=clamp(2*Math.atan((portrait?2.045:1.04)/point.distanceTo(target))*180/PI,42,98);
   const orient=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(point,target,g.camera.up));
   pose={point,orient,lens,portrait,space:g.place,id:actor.id,aspect:g.aspect};
 }
 return pose;
}

export class ConversationCamera{
 constructor(){
   this.blend=0;
   this.reduced=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 update(town,dt){
   const g=town.g;
   if(this.pose&&(this.pose.space!==g.place||g.wide||g.crossing)){
     this.pose=null;this.blend=0;g.foot.visible=true;
   }
   const actor=town.actors.get(town.speaking);
   const speaking=actor?.root.visible&&actor.space===g.place&&!g.wide&&!g.crossing;
   if(speaking&&(this.pose?.id!==actor.id||this.pose.aspect!==g.aspect))this.pose=compose(town,actor);
   if(!this.pose)return;
   const {point,orient,lens,portrait}=this.pose;
   const c=g.camera;
   this.blend=this.reduced?Number(!!speaking):clamp(this.blend+(speaking?dt/.48:-dt/.32),0,1);
   if(!this.blend&&!speaking){this.pose=null;g.foot.visible=true;return}
   const t=smoothstep(this.blend,0,1);
   // Once seated at first-person distance the host is behind the lens.
   if(t>.55)g.player.root.visible=false;
   g.foot.visible=t<=.55;
   c.position.lerp(point,t);
   if(g.place)g.local.frontWall.visible=c.position.z<3.136;
   c.quaternion.slerp(orient,t);
   c.fov+=(lens-c.fov)*t;
   c.updateProjectionMatrix();
   if(portrait)c.projectionMatrix.elements[9]-=.59*t;
   else c.projectionMatrix.elements[8]+=.394*t;
   c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
   c.updateMatrixWorld();
 }
}
