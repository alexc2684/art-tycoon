// Give the original static v2 models a gait without replacing their clothes,
// faces or props. Each leg is one independent half of the merged trouser mesh.
import * as T from 'three';
import {person} from '../person.js';
import {stella} from './stella.js';
import {shadow} from '../venue.js';

const wardrobe={sam:27,nia:0,teo:7,ruby:0,may:12,ines:10,kit:13};
const splitLegs=root=>{
 const source=root.children.find(n=>n.isMesh);
 const {index,attributes:{position}}=source.geometry;
 const halves=[[],[]];
 for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
   halves[Number(position.getX(a)+position.getX(b)+position.getX(c)>0)].push(a,b,c);
 }
 source.removeFromParent();
 return halves.map(indices=>{
   const part=source.clone();
   part.geometry=source.geometry.clone();
   part.geometry.setIndex(indices);
   root.add(part);
   return part;
 });
};
function articulated(actor,id){
 const bob=id==='bob',collector=id==='stella',root=actor.root;
 const legs=bob?[-1,1].map(side=>root.getObjectByName('leg'+side)):splitLegs(root);
 const body=root.getObjectByName(collector?'Body':'body');
 const head=root.getObjectByName(collector?'Head':'head');
 let phase=0,blend=0,lastPose;
 return (t,dt,moved,speaking,viewing,home)=>{
   phase+=moved*Math.PI/.536;
   blend=T.MathUtils.damp(blend,Math.min(1,moved/Math.max(.001,dt)),17,dt);
   if(bob)actor.pose(speaking?'warm':viewing?'curious':home?'curious':'guarded',t,speaking,home?'rod':'none');
   else if(collector){
     const pose=!speaking&&home&&Math.sin(t*.331)>.7?'read':'appraise';
     if(pose!==lastPose){actor.setPose(pose);lastPose=pose}
     actor.update(t);
   }
   // Julia, Ethan and Andy retain their own update routines in RowGame.
   const swing=Math.sin(phase)*.335*blend;
   legs.forEach((leg,i)=>{
     const angle=i?swing:-swing,hip=.788;
     leg.rotation.x=angle;
     leg.position.z=-hip*Math.sin(angle);
     leg.position.y=hip*(1-Math.cos(angle))+.056*blend*Math.max(0,Math.cos(phase)*(i?1:-1));
   });
   body.rotation.y=-swing*.23;
   body.position.y+=blend*.014*Math.cos(phase*2);
   if(bob)for(const s of [-1,1])root.getObjectByName('arm'+s).rotation.x-=swing*s*.71;
   if(viewing&&!speaking&&!bob)head.rotation.x-=.132+.068*Math.sin(t*1.34);
   if(speaking&&!bob)head.rotation.x+=.033*Math.sin(t*4.85);
 };
}
export function walker(g,id,p,index){
 const existing={bob:g.row.residents[0],andy:g.row.residents[1],ethan:g.rooms.insurance.resident,julia:g.rooms.cafe.resident}[id];
 const actor=existing??(id==='stella'?stella():person(p.artist?'artist':'guest',wardrobe[id]??(index+29)));
 const root=actor.root;
 root.name=p.name;
 const at=root.position;
 // Bind the existing contact shadow to its owner, so a visit never leaves
 // a second shadow at the dock, on the steps or behind the till.
 const foot=existing&&root.parent.children.find(m=>m.isMesh&&m.renderOrder===1&&m.position.x===at.x&&m.position.z===at.z);
 if(foot){
   root.add(foot);foot.position.set(0,foot.position.y,0);
 }else shadow(root,0,0,1.06,.719,.57,.025);
 g.row.root.add(root);
 const animate=actor.animate?
   (t,dt,d,talk,look)=>{actor.animate(t,dt,d,talk);if(look&&!talk)root.getObjectByName('head').rotation.x-=.149+.065*Math.sin(t*.93)}:
   articulated(actor,id);
 return {id,root,animate};
}
