const {hypot,atan2,sin,cos,abs}=Math;
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const roomOffset=(town,space)=>town.g?.rooms?.[space]?.root?.position??{x:0,z:0};
function localPoint(town,p,space){const o=roomOffset(town,space);return{x:p.x-(o.x??0),z:p.z-(o.z??0)}}
function yawOf(a){return a?.root?.rotation?.y??a?.turn??0}
function visibleFrom(observer,target,yaw,range=5.2,halfAngle=Math.PI*.39){
 const dx=target.x-observer.x,dz=target.z-observer.z,d=hypot(dx,dz);
 if(d>range||d<.02)return false;
 const diff=atan2(sin(atan2(dx,dz)-yaw),cos(atan2(dx,dz)-yaw));
 return abs(diff)<=halfAngle;
}
function intersectsRect(a,b,r,margin=0){
 const dx=b.x-a.x,dz=b.z-a.z,steps=Math.max(2,Math.ceil(hypot(dx,dz)/.08));
 for(let i=1;i<steps;i++){
  const t=i/steps,x=a.x+dx*t,z=a.z+dz*t;
  if(abs(x-r.x)<r.w/2+margin&&abs(z-r.z)<r.d/2+margin)return true;
 }
 return false;
}
function wallBlocked(a,b,space,targetKind='',sound=false){
 // Interior masonry blocks sight and sound. The open front doorway is centered.
 if(space){
  const walls=space==='tavern'?[{x:0,z:-5.74,w:11.8,d:.12},{x:-5.73,z:0,w:.12,d:11.4},{x:5.73,z:0,w:.12,d:11.4}]:[{x:0,z:-3.18,w:7.3,d:.15},{x:-3.62,z:0,w:.15,d:6.2},{x:3.62,z:0,w:.15,d:6.2}];
  for(const w of walls){
   if((targetKind==='window'&&space==='cafe'&&w.x<0||targetKind==='frame'&&w.z<0)&&intersectsRect(a,b,w,.13))continue;
   if(intersectsRect(a,b,w))return true;
  }
  // Back-bar and desk structures are opaque at standing eye height.
  if(!sound){
   const furniture=space==='cafe'?[{x:-.07,z:-1.97,w:5.09,d:.88},{x:-.02,z:-2.77,w:5.8,d:.7}]:space==='insurance'?[{x:-.055,z:-1.92,w:3.38,d:.9}]:[];
   if(furniture.some(r=>intersectsRect(a,b,r,.02)))return true;
  }
 }
 return false;
}
function objectCatalog(town,space){
 const out=[];
 const add=(name,x,z,kind=name)=>out.push({name,x,z,kind});
 if(space==='cafe'){
  add('counter',-.07,-.97);add('coffee machine',-1.71,-2.77);add('table',2.53,1.4);add('door',0,3.08);add('window',-3.55,0);
 }else if(space==='insurance'){
  add('desk',-.06,-.96);add('lamp',-1.34,-.9);add('file cabinet',2.21,-2.77);add('door',0,3.08);
 }else if(space==='gallery'){
  add('door',0,3.08);
  for(let i=0;i<3;i++)if(town.wall?.[i]){const f=town.g?.rooms?.gallery?.frames?.[i];if(f)add('frame',f.x,f.z);}
 }else if(space==='tavern'){
  // Anchors follow the four table settings and the tavern shell in night.html.
  for(const [x,z] of [[-2.49,2.18],[2.52,2.12],[-3.23,-.88],[3.27,-.82]]){
   add('table',x,z);add('glass',x,z);add('candle',x,z);
   if(x===-2.49)add('cards',x,z);
  }
  add('door',0,5.45);
  for(const x of [-4.38,-1.83,1.83,4.38])add('window',x,5.45);
  add('bar',0,-3.65);
 }else if(!space){
  add('table',7.71,2.53);add('table',11.99,1.11);add('bench',-9.82,8.48);add('bench',8.56,8.48);add('door',-15.64,-.39);add('door',-7.25,0);add('door',6.54,.24);add('door',16.1,.24);
  for(const x of [-4.38,-1.83,1.83,4.38])add('window',16.1+x,.296);
 }
 return out;
}
export function surroundings(town,id){
 const a=town?.actors?.get(id);if(!a?.root?.visible||typeof a.space==='undefined')return{place:'',nearby:[],objects:[],activity:'',partner:''};
 const space=a.space??null,p=a.root.position,eye=space?localPoint(town,p,space):{x:p.x,z:p.z},yaw=yawOf(a),nearby=[];
 for(const [otherId,b] of town.actors){
  if(otherId===id||!b.root?.visible||b.space!==space)continue;
  const q=space?localPoint(town,b.root.position,space):b.root.position;
  if(visibleFrom(eye,q,yaw,4.7)&&!wallBlocked(eye,q,space))nearby.push(otherId);
 }
 const objects=[];
 for(const o of objectCatalog(town,space))if(visibleFrom(eye,o,yaw,5.2)&&!wallBlocked(eye,o,space,o.kind)&&!objects.includes(o.name))objects.push(o.name);
 for(const e of Object.values(town.easel??{}))if(e?.space===space&&e.root?.position){const q=e.root.position;if(visibleFrom(eye,q,yaw,5.2)&&!wallBlocked(eye,q,space,'easel')&&!objects.includes('easel'))objects.push('easel');}
 let activePartner=town.speaking===id?'player':'';
 if(!activePartner&&a.partner)for(const [otherId,other] of town.actors)if(otherId!==id&&a.partner===other.root.position){activePartner=otherId;break;}
 let activity='';
 if(town.speaking===id)activity='I’m talking with you.';
 else if(a.still===false)activity='I am walking.';
 else if(space==='gallery'&&town.visit?.id===id&&town.arrived)activity='I am looking at a painting.';
 return{place:space??(a.still===false?'street':a.place??'street'),nearby,objects,activity,partner:activePartner};
}
export function canHear(town,listenerId,speakerId){
 const l=town?.actors?.get(listenerId),s=town?.actors?.get(speakerId);
 if(!l?.root?.visible||!s?.root?.visible||typeof l.space==='undefined'||typeof s.space==='undefined'||listenerId===speakerId||l.space!==s.space)return false;
 const space=l.space??null,a=space?localPoint(town,l.root.position,space):l.root.position,b=space?localPoint(town,s.root.position,space):s.root.position;
 const limit=space==='tavern'?5.2:space==='cafe'?4.8:space==='insurance'?4.1:space==='gallery'?5.2:4.6;
 return distance(a,b)<=limit&&!wallBlocked(a,b,space,'',true);
}
