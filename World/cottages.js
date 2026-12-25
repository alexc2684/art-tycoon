import * as T from 'three';
import {group,mesh,box,plane,material,lettering,texture,texMat,shadow,collapse} from './venue.js';

// Small, self-contained rooms for the people met around Alder Cove.
// They share the gallery's 16 x 12 footprint so the walk controller can swap
// them in without changing camera, doorway, or interaction assumptions.
const PI=Math.PI, wood=0x805332, darkWood=0x4a2d20, cream=0xffefd0, brass=0xd19a4b;
const seasons=[
  {wall:0xd9c3a5,accent:0x7d9c72,window:0xb9d8c4},
  {wall:0xe1c79b,accent:0xd18a3e,window:0x9bc7d0},
  {wall:0xd4a486,accent:0xa44e35,window:0xc58b6e},
  {wall:0xb9c7d1,accent:0x56758b,window:0xb8d9e8}
];
const mat=(c,r=.82,m=.02)=>material(c,r,m);
function plankTexture(){
  return texture(512,384,(ctx,w,h)=>{
    ctx.fillStyle='#795238';ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=48){
      ctx.fillStyle=y%96?'#8d6244':'#6c472f';ctx.fillRect(0,y,w,46);
      ctx.strokeStyle='#4b3024aa';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y+47);ctx.lineTo(w,y+47);ctx.stroke();
      for(let x=(y/48%2)*80;x<w;x+=160){ctx.strokeStyle='#bd896044';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y+4);ctx.lineTo(x+35,y+42);ctx.stroke();}
    }
  });
}
function seaTexture(){
  return texture(384,256,(ctx,w,h)=>{
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#9dc6d0');sky.addColorStop(.54,'#d9d0aa');sky.addColorStop(.55,'#527f8a');sky.addColorStop(1,'#254c59');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#f6d58d';ctx.beginPath();ctx.arc(278,53,28,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f6e3bd';ctx.fillRect(62,87,11,66);ctx.fillStyle='#9a4432';ctx.fillRect(56,82,23,9);ctx.fillStyle='#f2d7a2';ctx.fillRect(58,96,19,8);
    ctx.strokeStyle='#e5e8d0aa';ctx.lineWidth=4;for(let y=145;y<245;y+=28){ctx.beginPath();for(let x=0;x<w;x+=12)ctx.lineTo(x,y+Math.sin(x*.045+y)*4);ctx.stroke();}
  });
}
function wainscoting(p,pal){
  const panel=0xb8895c,trimc=0xefd2a4;
  for(const [x,z,w,d] of [[0,-5.61,15.8,.12],[-7.87,.35,.12,10.9],[7.87,.35,.12,10.9],[0,6.17,5.7,.12]]){
    box(p,panel,x,.72,z,w,1.18,d);
    if(w>.2){for(let i=-Math.floor(w/1.4);i<=Math.floor(w/1.4);i++)box(p,trimc,i*1.35,.72,z-.075,.06,1.12,.03)}
    else for(let i=-3;i<=3;i++)box(p,trimc,x,.72,i*1.35+z,.03,1.12,.06);
  }
  box(p,trimc,0,1.34,-5.49,15.9,.10,.12);box(p,trimc,-7.88,1.34,.35,.12,.10,11);box(p,trimc,7.88,1.34,.35,.12,.10,11);
}
function bookshelf(p,x,z,flip=false){
  const g=group(p,x,0,z),booksC=[0x9d4632,0x34696d,0xd2963e,0x6d4a82,0xc5a15f,0x38515b];
  box(g,darkWood,0,1.65,0,2.15,3.28,.34);for(let y=.45;y<3.05;y+=.64){box(g,wood,0,y,.22,2.02,.065,.48);for(let i=-4;i<=4;i++){const c=booksC[(i+Math.round(y*4)+(flip?2:0)+4)%booksC.length];box(g,c,i*.20,.68+y,.245,.14,.48,.26,(i%3-.9)*.025)}}}
function patchwork(p,x,z,w,d,accent){
  const colors=[accent,0xe5b65b,0x9f4f3d,0x557b75,0xe8d5aa];
  const cols=7,rows=4,cw=w/cols,cd=d/rows;
  box(p,0x6a3f32,x,.018,z,w+.13,.035,d+.13);
  for(let iy=0;iy<rows;iy++)for(let ix=0;ix<cols;ix++){
    const c=colors[(ix*3+iy*2+(ix+iy)%2)%colors.length];
    box(p,c,x-w/2+cw*(ix+.5),.04,z-d/2+cd*(iy+.5),cw-.035,.028,cd-.035,(ix%2?-.025:.02));
  }
  for(let ix=0;ix<=cols;ix++)box(p,0xf0d89d,x-w/2+cw*ix,.058,z,.018,.018,d+.04);
}
function seasidePainting(p,x,y,z,w,h,label){
  box(p,darkWood,x,y,z,w+.18,h+.18,.11);plane(p,texMat(seaTexture()),x,y,z+.062,w,h);lettering(p,x,y-h*.39,z+.08,w*.82,.12,label,{back:null,color:0xf8e5b6,type:'Arial',size:.54});
}
function pendant(p,x,z,c=0xffd28a){
  box(p,darkWood,x,4.7,z,.045,.54,.045);mesh(p,new T.SphereGeometry(.16,12,8),c,x,4.38,z);mesh(p,new T.SphereGeometry(.29,16,8),0xf2b65b,x,4.27,z,0,0,0);shadow(p,x,z,.7,.7,.16,4.25);
}
function cat(p,x,z){
  const g=group(p,x,0,z);const orange=0xc87537,dark=0x65351f;
  mesh(g,new T.SphereGeometry(.34,12,8),orange,0,.39,0);mesh(g,new T.SphereGeometry(.23,12,8),orange,.24,.63,.04);
  mesh(g,new T.ConeGeometry(.12,.24,5),orange,.14,.84,.02,0,0,.18);mesh(g,new T.ConeGeometry(.12,.24,5),orange,.35,.84,.02,0,0,-.18);
  mesh(g,new T.SphereGeometry(.025,8,6),dark,.17,.67,.205);mesh(g,new T.SphereGeometry(.025,8,6),dark,.31,.67,.205);
  const tail=new T.Mesh(new T.TorusGeometry(.28,.045,8,16,Math.PI*1.45),mat(orange));tail.position.set(-.28,.47,.01);tail.rotation.y=Math.PI/2;g.add(tail);return g;
}
function flowers(p,x,z){
  const g=group(p,x,0,z);box(g,0x9b5c39,0,.27,0,.42,.48,.42);for(let i=0;i<5;i++){const a=i*PI*2/5;box(g,0x4b8755,Math.cos(a)*.12,.68,Math.sin(a)*.12,.045,.52,.045);mesh(g,new T.SphereGeometry(.075,8,6),i%2?0xe9a44b:0xb84d45,Math.cos(a)*.12,.95,Math.sin(a)*.12)}return g;
}
function rug(p,x,z,w,d,c,border=0x8a523d){
  plane(p,mat(c,.98),x,.014,z,w,d,0,-PI/2);
  box(p,border,x,.025,z,w+.08,.025,.055);
  box(p,border,x,.025,z,w+.08,.025,.055,0,0,0);
}
function windowBox(p,x,z,c){
  const g=group(p,x,0,z);
  box(g,0xe9d8b8,0,2.95,0,2.4,.16,.18);box(g,0xe9d8b8,0,1.54,0,2.4,.16,.18);
  box(g,mat(c,.42),0,2.25,.02,2.18,1.22,.06);
  box(g,0xe9d8b8,0,2.25,.08,.12,1.32,.14);box(g,0xe9d8b8,0,2.25,.08,2.28,.12,.14);
  return g;
}
function picture(p,x,y,z,w,h,c,label){
  box(p,darkWood,x,y,z,w+.16,h+.16,.10);
  box(p,cream,x,y,z+.058,w,h,.025);
  box(p,c,x,y,z+.075,w*.82,h*.72,.018);
  if(label)lettering(p,x,y-.02,z+.092,w*.82,.12,label,{back:null,color:darkWood,type:'Arial',size:.56});
}
function books(p,x,y,z,colors=[0x8a4735,0x416d67,0xc18b46]){
  colors.forEach((c,i)=>box(p,c,x+i*.18,y+.12+i*.1,z,.82,.22,.38,-.04*i));
}
function plant(p,x,z,leaf=0x4e8758){
  const g=group(p,x,0,z);box(g,0x9b5d36,0,.24,0,.52,.46,.52);box(g,0x4d3827,0,.49,0,.34,.06,.34);
  for(let i=0;i<5;i++){
    const a=i*PI*2/5;mesh(g,new T.SphereGeometry(.18,8,6),leaf,Math.cos(a)*.16,.75,Math.sin(a)*.16,0,.2);
  }
}
function bed(p,x,z,accent){
  const g=group(p,x,0,z);box(g,darkWood,0,.31,0,3.3,.42,2.05);patchwork(g,0,.1,3.04,1.76,accent);
  box(g,darkWood,0,1.45,-.84,3.34,1.78,.15);for(let i=-5;i<=5;i++)box(g,wood,i*.27,1.5,-.72,.12,1.55,.08);
  box(g,brass,0,1.91,-.76,.18,.18,.08);box(g,cream,-.82,.92,.25,1.0,.22,.65);box(g,cream,.82,.92,.25,1.0,.22,.65);
  return g;
}
function desk(p,x,z){
  const g=group(p,x,0,z);box(g,darkWood,0,.78,0,2.55,.13,.86);for(const dx of [-1,1])for(const dz of [-.3,.3])box(g,darkWood,dx*1.03,.39,dz*.7,.12,.78,.12);
  box(g,0xb98b59,0,.88,.02,.9,.035,.52);books(g,-.85,.91,.03);
  box(g,brass,.55,1.03,-.08,.06,.32,.06);mesh(g,new T.SphereGeometry(.14,12,8),0xffd37d,.55,1.22,-.08);return g;
}
function wardrobe(p,x,z){
  const g=group(p,x,0,z);box(g,wood,0,1.55,0,1.36,3.05,.72);box(g,darkWood,0,1.56,.38,1.17,2.74,.035);box(g,brass,-.09,1.56,.42,.05,.05,.025);box(g,brass,.09,1.56,.42,.05,.05,.025);return g;
}
function piano(p,x,z){
  const g=group(p,x,0,z);box(g,darkWood,0,.78,0,3.55,1.06,.72);for(const dx of [-1.35,1.35])box(g,darkWood,dx,.34,0,.14,.68,.52);box(g,0x261b18,0,1.42,-.14,3.12,.12,.56);box(g,cream,0,1.12,.39,2.9,.055,.17);
  for(let i=-10;i<=10;i++)box(g,cream,i*.13,1.12,.39,.1,.055,.17);
  for(const i of [-8,-6,-3,-1,1,4,6,9])box(g,0x242226,i*.13,1.18,.43,.06,.12,.11);
  box(g,wood,0,1.72,-.03,1.15,.58,.08,.12);box(g,cream,0,1.72,.02,.96,.42,.03);
  return g;
}
function press(p,x,z){
  const g=group(p,x,0,z);box(g,darkWood,0,1.22,0,2.5,2.18,1.42);box(g,brass,0,2.12,.73,1.72,.10,.06);box(g,wood,0,1.62,.78,1.35,.10,.65);box(g,0xb7a17b,0,1.75,.84,1.14,.035,.48);return g;
}
function theater(p,x,z){
  const g=group(p,x,0,z);box(g,0x8f302d,0,1.9,0,5.3,3.8,.12);box(g,0xd69b48,0,3.72,.10,5.6,.08,.14);
  for(const dx of [-1.9,0,1.9])box(g,0x592c29,dx,1.1,.22,1.35,1.05,.9);
  lettering(g,0,2.65,.1,3.2,.45,'ORPHEUM',{back:null,color:0xffd992,type:'Georgia',size:.85});return g;
}
function shell(root,pal){
  plane(root,texMat(plankTexture(),8,6,.94),0,0,0,16.2,11.7,0,-PI/2);
  box(root,pal.wall,0,2.6,-5.78,16.25,5.2,.22);
  box(root,pal.wall,-8.04,2.6,.35,.22,5.2,11.15);box(root,pal.wall,8.04,2.6,.35,.22,5.2,11.15);
  // Split front wall around the 2.6-wide door; this leaves a real walkable exit.
  box(root,pal.wall,-4.7,2.6,6.33,6.7,5.2,.22);box(root,pal.wall,4.7,2.6,6.33,6.7,5.2,.22);
  box(root,darkWood,0,3.0,6.36,2.72,.15,.28);box(root,darkWood,-1.31,2.45,6.36,.13,4.65,.28);box(root,darkWood,1.31,2.45,6.36,.13,4.65,.28);
  wainscoting(root,pal);plane(root,mat(0xe3d0af,.96),0,5.12,0,16.2,11.7,0,-PI/2);
  for(const x of [-6,0,6])box(root,darkWood,x,4.92,0,.18,.22,11.2);
  windowBox(root,-4.9,-5.62,pal.window);windowBox(root,4.9,-5.62,pal.window);
  for(const x of [-4.9,4.9]){plane(root,texMat(seaTexture()),x,2.25,-5.48,2.08,1.12);box(root,0xd0a36c,x-1.12,2.2,-5.39,.18,2.3,.16);box(root,0xd0a36c,x+1.12,2.2,-5.39,.18,2.3,.16);}
  box(root,0xc37b55,-5.42,2.25,-5.39,.35,2.26,.12);box(root,0xc37b55,-4.38,2.25,-5.39,.35,2.26,.12);
  box(root,0xc37b55,4.38,2.25,-5.39,.35,2.26,.12);box(root,0xc37b55,5.42,2.25,-5.39,.35,2.26,.12);
}
function target(key,label,go,x,y,z,w=1.1,h=.5,d=1.1,stop=.9){return {key,label,go,x,y,z,w,h,d,stop}}

export function cottageRoom(kind='home',season=0,resident){
  const index=Math.max(0,Math.min(3,Number(season)||0)),pal=seasons[index],root=new T.Group(),g=group(root);
  shell(g,pal);patchwork(g,0,.75,7.2,4.8,pal.accent);plant(g,-6.75,3.9,pal.accent);
  bookshelf(g,-6.55,-.78,index%2===1);seasidePainting(g,1.8,2.55,-5.47,1.45,.92,'TIDELINE');
  for(const x of [-4.8,0,4.8])pendant(g,x,1.05,pal.accent);
  flowers(g,1.7,1.7);cat(g,-1.95,1.48);
  const lights=[];for(const x of [-4.8,0,4.8]){const l=new T.PointLight(0xffddb0,1.8,8);l.position.set(x,4.1,1.3);root.add(l);lights.push(l);}
  const obstacles=[{x:-4.7,z:-2.8,w:3.7,d:2.3},{x:4.1,z:-3.3,w:2.8,d:1.2},{x:6.2,z:-.2,w:1.5,d:1.15}];
  let interaction;
  if(kind==='home'){
    bed(g,-4.65,-2.55,pal.accent);desk(g,3.65,-3.12);wardrobe(g,6.2,-.22);seasidePainting(g,4.0,2.55,-5.47,1.3,.82,'THE LIGHTHOUSE');obstacles.push({x:-5.1,z:1.5,w:2.2,d:1.0});
    box(g,wood,-5.1,.62,1.5,2.25,1.05,.85);books(g,-5.7,1.2,1.5);picture(g,2.1,2.5,-5.63,1.05,.82,0x8eaa8a,'THE HOUSE');
    interaction=[target('sleep','Sleep','sleep',-2.35,.9,-2.55,1.2,.5,1.0,1.1),target('letters','Read family letters','letters',2.25,1.0,-3.12,1.2,.5,.9),target('look','Open wardrobe','look',5.0,1.0,-.22,.9,.5,.9)];
  }else if(kind==='house0'){
    piano(g,-3.15,-2.45);bookshelf(g,5.65,-3.65);box(g,wood,3.0,.65,-1.65,2.0,1.1,1.25);obstacles.push({x:-3.15,z:-2.45,w:3.8,d:1.1},{x:3,z:-1.65,w:2.35,d:1.55});
    picture(g,-.2,2.65,-5.63,1.1,.85,0xc78c63,resident&&resident.id!==0?'RECITAL':'NIA & HER CLASS');books(g,5.9,.35,-3.8);interaction=target('chat:0','Talk with Nia','chat:0',0,1.0,-.3,1.1,.5,1.1);
  }else if(kind==='house1'){
    press(g,-3.25,-2.55);desk(g,3.65,-3.0);bookshelf(g,5.65,-1.15);obstacles.push({x:-3.25,z:-2.55,w:2.9,d:1.7},{x:3.65,z:-3,w:2.8,d:1.2});
    for(let i=0;i<4;i++)books(g,4.8+i*.55,.4,-1.7);picture(g,0,2.55,-5.63,1.1,.85,0xa66d48,resident&&resident.id!==5?'PRINT ROOM':'ORCHARD PRINT');interaction=target('chat:5','Talk with Lenny','chat:5',0,1.0,-.15,1.1,.5,1.1);
  }else{
    theater(g,0,-3.95);bookshelf(g,-5.65,-3.45);obstacles.push({x:0,z:-3.95,w:5.7,d:.55});
    box(g,wood,-5.7,.55,1.0,1.35,1.0,1.1);box(g,wood,5.7,.55,1.0,1.35,1.0,1.1);picture(g,-5.7,2.3,-5.63,.95,.75,0xb65448,'BACKSTAGE');interaction=target('chat:25','Talk with Owen','chat:25',0,1.0,-1.6,1.1,.5,1.1);
  }
  shadow(root,0,.75,7.5,5.2,.42);collapse(g);
  const chat=Array.isArray(interaction)?null:interaction;
  if(chat&&resident){chat.key=chat.go='chat:'+resident.id;chat.label='Talk with '+resident.name}
  const targets=[target('town','Step outside','go:town',0,.9,6.08,1.5,.5,.8,.7),...(Array.isArray(interaction)?interaction:[chat])];
  return {root,spawn:{x:0,z:2.1},guestSpots:[{x:0,z:-.35,heading:PI},{x:2.25,z:.8,heading:-PI/2}],targets,collision:{bounds:{minX:-7.72,maxX:7.72,minZ:-5.35,maxZ:6.08},obstacles},update(time,dt){lights.forEach((l,i)=>{l.intensity=1.65+.16*Math.sin(time*.001+i);});}};
}
