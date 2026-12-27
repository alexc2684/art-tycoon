// A single timber room. One unit is a metre. Gallery art, the skirting,
// window openings and the floor map all use the same wall coordinates.
import * as T from 'three';
import {box,mesh,group,shadow,lettering,plane,collapse,texture} from './venue.js';
import {writingDesk,mailbox,seaVase,wrappedCanvas} from './keepsakes.js';

const {PI}=Math;
const trim=0xffedcd, pine=0xc88953, teal=0x16565a, oak=0x835236, gold=0xdfa458;
function finish(base,wood=false){
 const t=texture(1024,512,(c,w,h)=>{
  let seed=217;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  c.fillStyle='white';c.fillRect(0,0,w,h);
  for(let i=0;i<(wood?680:60000);i++){
   const x=rnd()*w,y=rnd()*h;
   c.fillStyle='rgba(72,40,17,'+(wood?.035+rnd()*.06:.01+rnd()*.03)+')';
   c.fillRect(x,y,wood?rnd()*320:2,wood?rnd()*2:2)
  }
 });
 return new T.MeshStandardMaterial({map:t,color:base,roughness:.94})
}
// Never resize an allocated GPU texture. Keep the old picture on the
// wall while the next decodes, and ignore late loads after another swap.
const pending=new WeakMap();
function loadArt(material,src){
 const request={};
 pending.set(material,request);
 const t=new T.TextureLoader().load(src,loaded=>{
   if(pending.get(material)!==request){loaded.dispose();return}
   material.map?.dispose();material.map=loaded;
   material.color.set(0xffffff);material.needsUpdate=true
 });
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
}
function framed(parent,x,y,z,index,side,api){
 const g=group(parent,x,y,z),border=side+.17;
 const backing=group(g);
 const tone=[0x724528,0xb98042,0x50352c,0x8f6434,0x754526][index];
 box(backing,0x41291c,0,0,0,border+.075,border+.075,.065);
 box(backing,tone,0,0,.033,border+.053,border+.053,.045);
 box(backing,0xffefd5,0,0,.058,border,border,.018);
 for(const n of [-1,1]){
   box(backing,gold,0,n*border*.5,.08,border,.012,.018);
   box(backing,gold,n*border*.5,0,.08,.012,border,.018);
   box(backing,0x57422a,n*.09,side*.5+.325,.07,.022,.018,.18);
 }
 box(backing,0xa87a42,0,side*.5+.33,.162,.54,.046,.085);
 box(backing,0xffdda0,0,side*.5+.304,.162,.49,.008,.074);
 const print=plane(backing,new T.MeshBasicMaterial({color:0xf4e4c9,toneMapped:false}),0,0,.075,side,side);
 const vacant=lettering(g,0,0,.025,.8,.24,'+   Hang art',{color:'#625340',back:'#ffefcb',type:'Arial',size:.8});
 const hook=box(g,gold,0,.55,0,.045,.055,.04);
 let workId=-1,card;
 const set=id=>{
   if(id===workId)return;
   workId=id;const filled=Number.isInteger(id);
   vacant.visible=hook.visible=!filled;backing.visible=filled;
   if(card){card.material.map.dispose();card.material.dispose();card.removeFromParent();card=null}
   if(!filled){pending.delete(print.material);print.material.map?.dispose();print.material.map=null;print.material.color.set(0xf4e4c9);print.material.needsUpdate=true}
   if(filled){
     loadArt(print.material,api.image(id));
     const w=api.work(id);
     card=lettering(g,side*.5-.12,-side*.5-.245,.051,.42,.132,w.name,{color:'#353127',back:'#fff3d9',type:'Georgia',size:1,sub:w.artist});
   }
 };
 return {root:g,x,y,z,side,set}
}
function rug(root){
 const weave=texture(512,512,(c,w,h)=>{
   c.fillStyle='#ad513d';c.fillRect(0,0,w,h);
   for(const [inset,width,col] of [[6,5,'#603e39'],[14,4,'#e8c48a'],[25,9,'#2a6162'],[31,2,'#f3d89c'],[40,3,'#e9ad70']]){
     c.strokeStyle=col;c.lineWidth=width;c.strokeRect(inset,inset,w-inset*2,h-inset*2)
   }
   for(let r=-2;r<=2;r++)for(let j=-2;j<=2;j++){
      c.save();c.translate(256+j*82,256+r*81);c.rotate(PI/4);
      const m=(j+r)%2===0;
      for(const [sz,shade] of [[m?45:14,m?'#e2a66b':'#f2cc8f'],[m?31:9,m?'#2f5b5c':'#7e392d'],[m?11:4,'#ffda92']]){
        c.fillStyle=shade;c.fillRect(-sz/2,-sz/2,sz,sz)
      }c.restore()
   }
   c.fillStyle='#5726132b';
   for(let i=0;i<512;i+=3)c.fillRect(0,i,512,.8);
 });
 plane(root,new T.MeshStandardMaterial({map:weave,roughness:1}),.05,.008,.12,3.05,2.15,0,-PI/2);
 for(const sign of [-1,1])for(let i=0;i<68;i++)box(root,0xf3d7af,sign*1.563+.05,.006,-.9+i*.0304,.116,.007,.014);
}
export function makeRoom(scene,api){
 const n=api.state.capacity,half=n<=3?3.62:n===4?4.86:5.88,back=-3.18,front=3.35,high=3.56;
 const floor=group(scene),roof=group(scene),props=group(scene),frontWall=group(scene);
 const walls=finish(0xfff1d2),boards=finish(0xe0ab79,true);
 const view=new T.MeshBasicMaterial({color:0xb8dfe2,toneMapped:false});
 if(!api.streetFront)loadArt(view,window.artPack?.['cove-bay']||'art/cove-bay.webp');
 const lumber=new T.MeshStandardMaterial({color:0xa67048,roughness:.88});
 // Each oak plank has its own seam and alternating butt joints.
 box(floor,oak,0,-.058,.03,2*half,.07,6.76);
 for(let i=0;i<26;i++){
  const split=half*.68*Math.cos(i*72);
  for(const [start,end] of [[-half,split],[split,half]]){
   const y=back+.122+i*.253;
   box(floor,boards,(start+end)/2,-.025,y,end-start-.009,.05,.247);
   for(const edge of [start+.06,end-.06])box(floor,0x805035,edge,.001,y,.014,.004,.014)
  }
 }
 rug(floor);
 function wainscot(g,width){
  box(g,0xebd5ae,0,.357,0,width,.703,.08);
  for(let k=-width/2+.055;k<width/2;k+=.121)box(g,0xf9e3c1,k,.36,.044,.111,.591,.024);
  box(g,trim,0,.728,.054,width,.074,.107);
  box(g,0xf2d2a3,0,.083,.067,width,.16,.129);
  box(g,pine,0,.018,.111,width,.036,.078)
 }
 box(props,walls,0,high/2,back-.078,half*2+.21,high,.15);
 wainscot(group(props,0,0,back+.01),half*2);
 box(props,lumber,0,3.39,back+.061,2*half,.128,.144);
 for(const k of [-1,1]){
   const outer=group(props,half*k,0,.08,-k*PI/2);
   if(api.streetFront && k<0){
     // The Frame Shop shares this party wall with the gallery.
     box(outer,walls,0,high/2,-.072,6.65,high,.13);
     wainscot(group(outer,0,0,.048),6.65);
     box(outer,lumber,0,3.389,.036,6.65,.13,.115);
     continue;
   }
   const side=6.65,opening=k===1?3.92:2.70;
   for(const sign of [-1,1]){
     box(outer,walls,sign*(side+opening)/4,high/2,-.072,(side-opening)/2,high,.13);
     box(outer,lumber,sign*side*.486,high/2,.029,.114,high,.13)
   }
   box(outer,walls,0,.408,0,opening,.826,.15);
   box(outer,walls,0,3.284,0,opening,.57,.15);
   wainscot(group(outer,0,0,.048),side);
   // A slightly recessed painted horizon gives the window panes real depth.
   if(!api.streetFront){
     const seaPane=plane(outer,view,0,1.87,-.18,opening+.81,2.83);
     seaPane.castShadow=false;
   }
   for(let j=-1;j<2;j++){
     const screen=group(outer,-opening/2+.32+j*.2,2.99,.26);
     for(let z=0;z<7;z++){
       const b=mesh(screen,new T.SphereGeometry(.065,8,5),[0x677f43,0x759442,0x92a84e][(z+j+5)%3],Math.sin(z*1.5)*.098,-.055*z-.03*j,.02);
       b.scale.set(1.26,.49,.73);b.rotation.z=Math.sin(z)*.7
     }
   }
   for(let i=-1;i<=1;i++)box(outer,trim,0,1.91+i*1.10,.06,opening+.15,i?.098:.045,.135);
   const div=k===1?6:4;
   for(let i=0;i<=div;i++)box(outer,trim,i*opening/div-opening/2,1.91,.066,i%2?.038:.08,2.245,.129);
   box(outer,trim,0,.806,.103,opening+.36,.08,.31);
   box(outer,pine,0,.854,.132,opening+.36,.031,.312);
   box(outer,pine,0,3.09,.04,opening+.32,.079,.191);
   for(const sign of [-1,1])box(outer,lumber,sign*2.38,3.31,.07,.118,.46,.18);
 }
 // The player can turn all the way around and walk through the shop door.
 if(!api.streetFront){
   const door=group(frontWall,0,0,front,PI);
   box(door,walls,0,high/2,-.08,half*2,high,.15);
   wainscot(door,2*half);
   box(door,0xe7cca7,0,1.46,.073,1.86,2.92,.16);
   box(door,teal,0,1.42,.175,1.64,2.84,.08);
   plane(door,view,0,1.89,.229,1.38,1.54);
   for(const i of [-1,0,1]){
     box(door,teal,i*.47,1.9,.23,.048,1.55,.075);
     box(door,teal,0,1.9+i*.526,.232,1.42,.045,.079)
   }
   for(const sign of [-1,1])box(door,0x124849,sign*.35,.59,.224,.589,.79,.04);
   mesh(door,new T.SphereGeometry(.074,16,10),gold,.693,.98,.34);
   lettering(door,0,2.53,.292,1.05,.25,'EXIT',{type:'Georgia',color:'#fcf1cb',back:'#154546'});
   mailbox(frontWall,-1.34,front-.038,PI);
   lettering(frontWall,1.7,1.73,front-.045,1.85,.5,api.name,{angle:PI,color:'#245355',back:null});
 }
 // A low whitewashed timber ceiling and turned brass pendant shades.
 box(roof,0xffebc9,0,high+.06,api.streetFront?.075:1.62,half*2+.28,.105,api.streetFront?6.71:10.04);
 for(let i=-2;i<=2;i++){
   box(roof,lumber,0,3.389,i*1.38,half*2+.04,.22,.154);
   box(roof,0xe0b58e,0,3.364,i*1.38,2*half,.121,.159)
 }
 for(const x of [-half*.68,half*.68]){
   box(roof,0x463729,x,3.043,.04,.015,.533,.015);
   mesh(roof,new T.CylinderGeometry(.093,.27,.21,24),0x27655e,x,2.763,.04);
   mesh(roof,new T.CylinderGeometry(.276,.276,.024,24),gold,x,2.656,.04);
   mesh(roof,new T.SphereGeometry(.092,12,9),new T.MeshBasicMaterial({color:0xffe4ac}),x,2.641,.04);
 }
 writingDesk(props,-half+.62,-.12,PI/2);
 seaVase(props,half-.59,-2.56,-.24).scale.setScalar(1.12);
 if(!api.streetFront){
   wrappedCanvas(props,-half+.54,-2.75,.24);
   wrappedCanvas(props,half-.29,1.83,-PI/2);
 }
 const frames=Array.from({length:n},(_,i)=>{
   const x=(i-(n-1)/2)*(half*2-.67)/n;
   return framed(scene,x,1.91,back+.054,i,n===3&&i===1?1.58:1.346,api)
 });
 for(const root of [floor,props,roof,frontWall])collapse(root);
 const sun=new T.DirectionalLight(0xffdfa4,3.1);
 sun.position.set(10,5.55,4.3);sun.target.position.set(0,0,0);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.1,far:28});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00025;sun.shadow.normalBias=.008;
 const fill=new T.HemisphereLight(0xfff6e1,0xffd1ad,1.45);
 const light=new T.DirectionalLight(0xffe9d7,.75);light.position.set(0,4,4);
 scene.add(sun,sun.target,fill,light);
 const obstacles=[{x:-half+.92,z:-.12,w:1.8,d:1.73},{x:half-.55,z:-2.62,w:.82,d:.9}];
 if(!api.streetFront)obstacles.push({x:-half+.56,z:-2.72,w:1.06,d:.7},{x:half-.31,z:1.83,w:.56,d:1.28});
 const bounds={minX:-half+.1,maxX:half-.1,minZ:back+.16,maxZ:front-.18};
 return {frames,half,back,front,obstacles,bounds,roof,frontWall,
   paint(s){
     const night=s.hour>=19||s.hour<7;
     walls.color.set([0xfff0d9,0xbaD5bf,0xebb5a7,0x92a1bd][s.decor.wall]);
     boards.color.set([0xdeaa7b,0xf6ce97,0x905f48,0x979694][s.decor.floor]);
     sun.color.set([0xffe4b2,0xffc687,0xe0ecff,0xfff1d9][s.decor.lights]);
     fill.color.set(night?0xffdfbc:0xfff7eb);fill.intensity=night?.95:1.4;
     sun.intensity=night?.16:2.85;light.intensity=night?1.01:.68;
     view.color.set(night?0x44609b:view.map?0xffffff:0xb8dfe2);
     frames.forEach((f,i)=>f.set(s.wall[i]));
   }}
}
