// The row uses the campaign's metres, palette, model data, and construction helpers.
import * as T from 'three';
import {box,group,mesh,lettering,collapse} from '../venue.js';
import model from '../harborlight.scene.json' with {type:'json'};

const {PI}=Math, teal=0x215d5b, cream=0xffefce, pine=0x175557, oak=0x965431, gold=0xf4b44f,
  iron=0x273f45, slate=0x3f5a66, chalk=0xfff4dc, glass=0x6697a2;
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,8),column=new T.CylinderGeometry(.5,.5,1,16);
const primitives={cube,sphere:ball,cylinder:column,cone:new T.ConeGeometry(.5,1,14)};
const leaves=['#426d54','#648a48','#91ac50','#adc059'];
const autumn=[[0x913c2d,0xc84c26,0xe76b29,0xff9e39],[0x92552c,0xcc8023,0xf1a42e,0xffcd56],[0x315c52,0x447451,0x769148,0x9aa74d]];
const r=PI/180;
function importParts(parent,parts,palette){
  for(const [kind,hex,x,y,z,w,h,d,p=0,yaw=0,roll=0] of parts){
    const tint=palette?.[leaves.indexOf(hex)]??hex;
    mesh(parent,primitives[kind],tint,x,y,z,yaw*r,p*r,roll*r).scale.set(w,h,d);
  }
}
export function alder(parent,x,y,z,scale,index){
  const g=group(parent,x,y,z,index*2.36), pos=group(g,5.68,0,-2.46);
  g.scale.setScalar(scale);
  importParts(pos,model.parts.Alders.slice(0,22),autumn[index%3]);
}
function bloom(p,x,y,z,w,col){
  const h=group(p,x,y,z);
  box(h,0xb66743,0,.21,0,w,.42,.48);box(h,0xd48555,0,.4,0,w+.07,.08,.53);
  const n=Math.round(w*5);
  for(let i=0;i<n;i++){
    const v=(i+.5)*w/n-w*.5;
    mesh(h,ball,[0x558348,0x477657,0x839b55][i%3],v,.54,0).scale.set(.38,.44+.09*Math.cos(4*i),.52);
    mesh(h,ball,i%3?col:chalk,v,.74+.05*Math.sin(4*i),.12).scale.setScalar(.21)
  }
}
function lantern(p,x,y,z){
 const h=group(p,x,y,z);
 box(h,iron,0,.23,0,.08,.07,.49);
 box(h,iron,0,.13,.22,.045,.23,.045);
 box(h,0xffcc61,0,-.09,.22,.19,.32,.19);
 for(const i of [-1,1]){
   box(h,iron,0,.195*i-.09,.22,.27,.059,.27);
   for(const j of [-1,1])box(h,iron,i*.094,-.09,.22+j*.094,.023,.35,.023);
 }
 mesh(h,primitives.cone,iron,0,.147,.22).scale.set(.4,.145,.4)
}
function windowPane(p,x,y,z,w,h,color,shutters=false){
 const g=group(p,x,y,z);
 box(g,cream,0,0,0,w+.19,h+.18,.12);
 box(g,glass,0,0,.07,w,h,.07);
 box(g,cream,0,0,.128,.051,h,.05);
 box(g,cream,0,-h/2-.07,.099,w+.26,.085,.24);
 for(const i of [-1,1]){
   box(g,cream,0,h*i*.165,.128,w,.045,.05);
   if(!shutters)continue;
   box(g,color,i*(w/2+.285),0,.01,.34,h+.16,.08);
   for(let j=0;j<8;j++)box(g,color,i*(w/2+.285),h/2-.065-j*h/8,.072,.32,.035,.067,0,.2)
 }
}
// Actual holes, shared from both sides. Positive Z faces the public walk.
function doorway(p,x,color,double){
 const leaves=[],span=double?1.695:1.376;
 const g=group(p,x,0,.049);
 for(const side of [-1,1])box(g,cream,side*(span/2+.064),1.337,0,.13,2.674,.248);
 box(g,cream,0,2.621,0,span,.107,.238);
 box(g,oak,0,.041,.19,span+.205,.068,.59);
 const parts=double?2:1,w=span/parts;
 for(const side of double?[-1,1]:[-1]){
   const hinge=group(g,side*span/2,.051,.053);
   const leaf=group(hinge,-side*w/2,0,0);
   box(leaf,color,0,.507,0,w-.012,1.015,.077);
   box(leaf,color,0,2.406,0,w-.012,.207,.077);
   for(const edge of [-1,1]){
     box(leaf,color,edge*(w/2-.057),1.658,0,.099,1.319,.077);
     box(leaf,0x183f40,0,.52,edge*.046,w-.18,.722,.042);
     box(leaf,color,0,.52,edge*.067,w-.24,.653,.036);
     box(leaf,gold,-side*(w/2-.132),.946,edge*.092,.071,.173,.118);
   }
   for(const yy of [1.011,1.662,2.302])box(leaf,double?gold:color,0,yy,0,w-.055,.05,.076);
   if(!double)box(leaf,color,0,1.662,0,.045,1.291,.069);
   collapse(hinge);
   leaves.push({hinge,side});
 }
 lettering(g,0,2.418,-.143,.766,.19,'EXIT',{angle:PI,color:'#fff1cc',back:'#1b524e',type:'Arial'});
 return leaves;
}
function frontWindow(p,x,w,color,gallery){
 const g=group(p,x,0,.054);
 for(const side of [-1,1]){
   box(g,color,side*w*.5,1.584,.012,.093,2.052,.153);
   box(g,cream,0,1.584+side*1.014,.066,w+.175,.12,.392);
 }
 box(g,color,0,2.159,.025,w,.058,.091);
 box(g,oak,0,.65,-.14,w+.093,.057,.365);
 const count=gallery?2:3;
 for(let i=1;i<count;i++)box(g,color,(i/count-.5)*w,1.59,.066,.047,1.984,.082);
}
function streetFace(parent,loc){
 const {cx,front,id,w}=loc, x=loc.x-cx;
 const gallery=id==='gallery',office=id==='insurance';
 const color=gallery?0x086a63:office?0x294d73:0x813537;
 const inside=gallery?0xffefd1:office?0xd3e1de:0xf6dac3;
 const outside=gallery?0xd8d8bf:office?0x93b6c6:0xda8a80;
 const wall=group(parent,cx,0,front),fixed=group(wall),doorX=x;
 const span=gallery?1.695:1.376;
 const windows=gallery?[[-2.39,2.384],[2.39,2.384]]:[[office?-1.035:1.035,w-2.94]];
 const openings=[[doorX,span,0],...windows.map(([center,width])=>[center,width,.578])].sort((a,b)=>a[0]-b[0]);
 function stud(a,b,h){
   if(b<=a)return;
   box(fixed,outside,(a+b)/2,h/2,0,b-a,h,.116);
   box(fixed,inside,(a+b)/2,h/2,-.088,b-a,h,.069);
   for(let j=0;j<h-.028;j+=.18)box(fixed,outside,(a+b)/2,j+.025,.069,b-a,.027,.04);
   box(fixed,oak,(a+b)/2,.06,-.152,b-a,.12,.09);
   box(fixed,cream,(a+b)/2,.296,-.122,b-a,.38,.053);
   box(fixed,cream,(a+b)/2,.497,-.131,b-a,.052,.086);
 }
 let left=-w/2;
 for(const [center,width,bottom] of openings){
   stud(left,center-width*.5,2.58);
   if(bottom)stud(center-width*.5,center+width*.5,bottom);
   left=center+width*.5;
 }
 stud(left,w/2,2.58);
 box(fixed,outside,0,3.073,0,w,1.001,.123);
 box(fixed,inside,0,3.073,-.093,w,.998,.071);
 for(let k=0;k<6;k++)box(fixed,outside,0,2.611+.17*k,.067,w,.027,.043);
 box(fixed,oak,0,3.389,-.157,w,.114,.12);
 for(const [center,width] of windows)frontWindow(fixed,center,width,color,gallery);
 if(gallery){
   for(const scale of [-1,1]){
     box(fixed,cream,scale*1.061,1.313,.126,.174,2.626,.138);
     box(fixed,cream,scale*3.946,1.313,.126,.174,2.626,.138);
   }
   const loc=group(fixed,-1.059,1.409,-.208);
   box(loc,pine,0,0,0,.319,.439,.153);
   box(loc,teal,0,.172,-.088,.372,.097,.078);
   box(loc,gold,0,.014,-.078,.161,.049,.019);
 }
 collapse(fixed);
 const leaves=doorway(wall,doorX,color,gallery);
 let openness=0;
 return {wall,doorX,leaves,move(open,dt){
   openness=T.MathUtils.damp(openness,open?1:0,9.5,dt);
   for(const {hinge,side} of leaves)hinge.rotation.y=side*openness*1.43;
 }};
}
function awning(p,x,y,w,tint,stripe){
 const n=Math.round(w/.434)|1;
 for(let i=0;i<n;i++){
  const c=stripe&&i%2?0xffd596:tint,dx=x+(i-(n-1)*.5)*w/n;
  box(p,c,dx,y,.67,w/n+.002,.072,1.24,0,.326);
  box(p,c,dx,y-.295,1.25,w/n,.21,.066);
  mesh(p,ball,c,dx,y-.398,1.25).scale.set(w/n,.167,.061)
 }
}
function sign(p,x,y,z,w,h,s,col){
 box(p,oak,x,y,z,w+.18,h+.14,.14);
 box(p,gold,x,y,z+.08,w+.065,h+.055,.07);
 box(p,col,x,y,z+.126,w,h,.055);
 lettering(p,x,y,z+.164,w,h,s,{back:null,color:'#fff1ce',size:1.08});
}
function gable(g,w,d,h,slope,color){
 const shape=new T.Shape();
 shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,slope);shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});
 mesh(g,geo,color,0,h,-d);
 const a=Math.atan2(slope,w/2),len=Math.hypot(w/2,slope)+.42;
 for(const i of [-1,1]){
   box(g,slate,i*w/4,h+slope/2+.05,-d/2,len,.21,d+.8,0,0,-i*a);
   box(g,cream,i*w/4,h+slope/2+.02,.435,len,.195,.12,0,0,-i*a);
 }
 box(g,cream,0,h,.1,w+.37,.17,.25);
 box(g,iron,0,h+slope+.1,-d/2,.28,.19,d+.9);
}
function coffeeSign(g){
 // A projecting enamel cup is readable from the length of the wharf.
 const h=group(g,-3.23,2.21,.887,PI/2);
 box(h,iron,0,.679,0,1.724,.064,.082);
 box(h,iron,.752,.47,0,.069,.48,.071);
 for(const x of [-.245,.245])box(h,iron,x,.56,0,.027,.268,.028);
 mesh(h,column,oak,0,0,0,0,PI/2).scale.set(1,.108,1);
 for(const side of [-1,1]){
   const badge=group(h,0,0,.062*side,side<0?PI:0);
   mesh(badge,column,0x843333,0,0,0,0,PI/2).scale.set(.936,.036,.936);
   mesh(badge,new T.TorusGeometry(.436,.013,8,40),gold,0,0,.019);
   mesh(badge,new T.TorusGeometry(.081,.027,8,20),cream,.192,-.029,.042);
   mesh(badge,new T.CylinderGeometry(.192,.138,.197,20),cream,-.017,-.052,.067);
   mesh(badge,column,cream,0,-.167,.061).scale.set(.53,.028,.26);
   for(const x of [-.112,-.013,.086]){
     const path=new T.CatmullRomCurve3([new T.Vector3(x,.108,.055),new T.Vector3(x-.025,.183,.055),new T.Vector3(x+.018,.264,.055)]);
     mesh(badge,new T.TubeGeometry(path,8,.014,6,false),cream,0,0,0);
   }
 }
}
function buildShop(parent,loc){
 const office=loc.id==='insurance';
 const body=office?0x93b6c6:0xda8a80,tint=office?0x294d73:0x843537;
 const w=loc.w,d=7.18,h=office?3.97:4.1;
 const g=group(parent,loc.cx,0,loc.front);
 box(g,body,0,3.55+(h-3.55)*.5,-d/2,w,h-3.55,d);
 box(g,body,0,1.8,-d+.075,w,3.6,.15);
 for(let j=3.62;j<h;j+=.18)box(g,body,0,j,.018,w-.09,.028,.063);
 for(const i of [-1,1]){
   box(g,cream,i*(w/2-.08),h/2,.103,.17,h,.147);
   if(!office&&i===-1)continue;
   const side=group(g,i*(w/2+.14),0,-d/2,i*PI/2);
   box(side,body,0,1.82,0,d,3.64,.07);
   for(let j=.18;j<3.6;j+=.18)box(side,body,0,j,.04,d,.024,.028);
   for(const dx of [-2.045,2.045])windowPane(side,dx,2,.048,1.24,1.64,tint,true);
 }
 gable(g,w,d,h,office?2.15:2.32,body);
 const chimney=group(g,w*.295,0,-4.2);
 box(chimney,0xb45138,0,h+.96,0,.65,2.52,.67);box(chimney,0x8b452f,0,h+2.2,0,.79,.19,.8);
 const doorX=loc.x-loc.cx,dir=office?-1:1;
 windowPane(g,0,h+.714,.06,1.02,1.19,tint,true);
 awning(g,dir*1.035,2.929,w-2.478,tint,false);
 sign(g,0,3.58,.142,office?5.38:4.8,.624,loc.name,tint);
 lantern(g,doorX-dir*1.029,2.33,.19);
 bloom(g,dir*(w/2-.87),0,.87,1.34,office?0xab89d3:0xf9cc57);
 if(office){
   // Brass rails and a short canopy above the office entry.
   box(g,cream,doorX,2.777,.45,1.73,.121,.883);
   box(g,tint,doorX,2.866,.45,1.81,.12,.952,0,.12);
   for(const i of [-1,1])box(g,gold,doorX+i*.8,2.56,.338,.05,.055,.74,0,-.581);
 }else{
   coffeeSign(g);
   const side=group(g,-w/2,0,-1.817,-PI/2);
   for(const dx of [-1.192,1.017]){
     awning(side,dx,3.558,1.96,tint,false);
     bloom(side,dx,1.242,.345,1.59,0xc69bd6)
   }
 }
}
export function facades(root,places){
 const shops=group(root),fronts={};
 for(const loc of places){
   fronts[loc.id]=streetFace(root,loc);
   if(loc.id!=='gallery'){buildShop(shops,loc);continue}
   const g=group(shops,loc.cx,0,loc.front);
   importParts(g,model.parts['Harborlight / shell'].filter(([kind,tint,x,y])=>y>=3.7));
   importParts(g,model.parts['Harborlight / awning']);
   importParts(g,model.parts.Flowerboxes.filter(a=>a[4]>0));
   box(g,cream,0,1.822,-7.67,8.9,3.65,1.02);
   // The old camera never looked at the east wall from the stair landing.
   for(const i of [-1,1]){
     const side=group(g,4.45*i,0,-4,i*PI/2);
     for(const x of [-1.89,1.895])windowPane(side,x,4.89,0,1.12,1.49,pine,true);
     const tri=new T.Shape();tri.moveTo(-4.44,0);tri.lineTo(4.44,0);tri.lineTo(0,1.672);tri.closePath();
     mesh(side,new T.ExtrudeGeometry(tri,{depth:.061,bevelEnabled:false}),cream,0,5.945,-.16);
     if(i===1){
       for(const dx of [-2.53,-.142]){
         // The mullions and window frames belong to the actual gallery.
         awning(side,dx,3.54,2.24,0xe7582f,true);
         bloom(side,dx,4.01,.234,1.7,0xffe0ad)
       }
       // Lower window boxes sit just outside the gallery's sill.
       const ledge=group(g,4.06,.52,-3.35,PI/2);
       for(const x of [-1.38,.065,1.52])bloom(ledge,x,0,0,1.32,0xa695ce);
       lantern(side,-1.345,2.35,.167)
     }
   }
 }
 collapse(shops);return fronts;
}
