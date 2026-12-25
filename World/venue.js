import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {street} from './street.js';
import {furniture} from './furniture.js';

export const stands=[[-7.27,-5.27,Math.PI/4],[-3.62,-6.90,0],[0,-6.90,0],[3.62,-6.90,0],[7.27,-5.27,-Math.PI/4]];
const PI=Math.PI;
const ink=0x203133,brick=0x97472b,clay=0xc45631,ivory=0xeeddc3,teal=0x19403c,brass=0xc9934e,white=0xfff3db;
const cache=new Map();
function material(c,rough=.86,metal=.02){
 if(c?.isMaterial)return c;
 const k=[c,rough,metal].join('/');
 if(!cache.has(k))cache.set(k,new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}));
 return cache.get(k);
}
function texture(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');fn(ctx,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
function texMat(t,x=1,y=1,rough=.78){
 t.wrapT=t.wrapS=T.RepeatWrapping;t.repeat.set(x,y);
 return new T.MeshStandardMaterial({map:t,roughness:rough})
}
function grain(ctx,w,h,n){
 const px=ctx.getImageData(0,0,w,h),d=px.data;
 for(let i=0;i<d.length;i+=4){
   const r=(Math.random()-.5)*n;d[i]+=r;d[i+1]+=r;d[i+2]+=r;
 }
 ctx.putImageData(px,0,0);
}
function oak(ctx,w,h){
 ctx.fillStyle='#875536';ctx.fillRect(0,0,w,h);
 for(let j=0;j<16;j++){
  let y=j*h/16,sh=h/16,sw=w/2;
  const offset=[0,.5,.75,.25][j%4];
  for(let i=-1;i<2;i++){
   let x=(i+offset)*sw;
   const l=44+Math.random()*14;
   ctx.fillStyle='hsl('+(27+Math.random()*6)+',52%,'+l+'%)';ctx.fillRect(x+1,y+1,sw-1.5,sh-1.7);
   ctx.fillStyle='rgba(255,227,162,.45)';ctx.fillRect(x+2,y+1,sw-4,1.15);
   ctx.save();ctx.beginPath();ctx.rect(x+2,y+1,sw-3,sh-2);ctx.clip();
   const o=Math.random()*300;
   for(let k=0;k<48;k++){
    let v=y+k*1.5;
    ctx.beginPath();for(let t=0;t<=sw;t+=4){
     const bend=1+Math.sin(k*.1);
     ctx.lineTo(x+t,v+Math.sin(.035*t+.04*k+o)*bend*1.25+Math.sin(.01*t+o)*4+Math.random()*.75)
    }
    ctx.lineWidth=.45+Math.random();ctx.strokeStyle=Math.random()<.45?'#ffffff21':'#632e0a24';ctx.stroke();
   }
   if(Math.random()<.45){
    const cx=x+sw*Math.random(),cy=y+sh*.4;
    for(let k=1;k<5;k++){ctx.beginPath();ctx.ellipse(cx,cy,k*7,k*1.5,.02,0,2*PI);ctx.strokeStyle='#69321029';ctx.stroke()}
   }
   ctx.restore()
  }
 }
 grain(ctx,w,h,8)
}
function masonry(ctx,w,h){
 ctx.fillStyle='#996553';ctx.fillRect(0,0,w,h);
 for(let j=0;j<24;j++)for(let i=-1;i<10;i++){
   let x=(i+.5*(j%2))*w/10,y=j*h/24;
   ctx.fillStyle='hsl('+(11+Math.random()*8)+','+(30+Math.random()*20)+'%,'+(32+Math.random()*15)+'%)';
   ctx.fillRect(x+2,y+2,w/10-4,h/24-4);
   ctx.fillStyle='#ffc48e40';ctx.fillRect(x+2,y+2,w/10-4,2);
   ctx.fillStyle='#45180852';ctx.fillRect(x+2,y+h/24-4,w/10-5,2);
 }
 grain(ctx,w,h,20)
}
function plaster(ctx,w,h){
 const g=ctx.createLinearGradient(0,0,0,h);
 for(const [v,col] of [[0,'#938878'],[.08,'#bcb3a6'],[.5,'#ede0c9'],[.84,'#e1d3bb'],[1,'#b1a392']])g.addColorStop(v,col);
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(w*.5,h*.47);ctx.scale(.77,1.15);
 const l=ctx.createRadialGradient(0,0,10,0,0,w*.68);
 l.addColorStop(0,'#fffce8');l.addColorStop(.52,'#fff5d9c0');l.addColorStop(1,'#fff0d300');
 ctx.fillStyle=l;ctx.fillRect(-w,-h,2*w,2*h);
 ctx.restore();grain(ctx,w,h,7);
}
const unitCube=new T.BoxGeometry(1,1,1),unitPlane=new T.PlaneGeometry(1,1);
function mesh(parent,geo,m,x,y,z,ry=0,rx=0,rz=0){
 const a=new T.Mesh(geo,material(m));a.position.set(x,y,z);a.rotation.set(rx,ry,rz,'YXZ');a.receiveShadow=true;a.castShadow=!m.isMeshBasicMaterial;parent.add(a);return a
}
function box(p,m,x,y,z,w,h,d,ry=0,rx=0,rz=0){const a=mesh(p,unitCube,m,x,y,z,ry,rx,rz);a.scale.set(w,h,d);return a}
function plane(p,m,x,y,z,w,h,ry=0,rx=0){const a=mesh(p,unitPlane,m,x,y,z,ry,rx);a.scale.set(w,h,1);a.castShadow=false;return a}
export function group(p,x=0,y=0,z=0,ry=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);g.rotation.y=ry;return g}
export {collapse,box,mesh,plane,material,lettering,basic,texture,texMat};
function collapse(g){
 const batches=new Map();g.updateWorldMatrix(true,true);
 const m=new T.Matrix4().copy(g.matrixWorld).invert();
 g.traverse(o=>{
  if(!o.isMesh)return;
  const id=o.material.uuid+(o.castShadow?'1':'0');
  if(!batches.has(id))batches.set(id,{items:[],mat:o.material,shadow:o.castShadow});
  let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(m,o.matrixWorld));
  batches.get(id).items.push(geo);
 });
 g.clear();
 for(let {items,mat,shadow} of batches.values()){
  const m=new T.Mesh(mergeGeometries(items,false),mat);g.add(m);m.castShadow=shadow;m.receiveShadow=true;
  items.forEach(i=>i.dispose())
 }
 return g;
}
function basic(c){return new T.MeshBasicMaterial({color:c})}
function lettering(p,x,y,z,w,h,label,options={}){
 const {back='#153730',color='#ffedce',sub='',angle=0,type='Georgia',size=1,logo=false}=options;
 const t=texture(1024,Math.max(88,Math.round(1024*h/w)),(c,w,h)=>{
  if(back){c.fillStyle=back;c.fillRect(0,0,w,h)}
  let dx=0;
  if(logo){
    c.fillStyle='#e6552b';c.fillRect(w*.05,h*.19,h*.62,h*.62);
    c.beginPath();c.arc(w*.05+h*.31,h*.50,h*.16,0,2*PI);c.fillStyle='#fff2d4';c.fill();
    dx=h*.32;
  }
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font='bold '+Math.round(h*size*(sub?.47:.64))+'px '+type;c.fillText(label,w/2+dx,sub?h*.385:h*.53,w*.87-dx*2);
  if(sub){c.font='600 '+h*.172+'px Arial';c.fillText(sub,w/2+dx,h*.774,w*.88-2*dx)}
 });
 return plane(p,new T.MeshBasicMaterial({map:t,transparent:!back,depthWrite:!!back,alphaTest:.03}),x,y,z,w,h,angle);
}
let blob;
export function shadow(p,x,z,w,d,opacity=.57,y=.013){
 blob??=texture(96,96,(c,w,h)=>{
  let g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#100b08');g.addColorStop(.48,'#26181382');g.addColorStop(1,'#24140600');c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 const a=plane(p,new T.MeshBasicMaterial({map:blob,transparent:true,opacity,depthWrite:false}),x,y,z,w,d,0,-PI/2);a.renderOrder=1;return a
}
const maps=new Map();
function artTexture(src,id){
 if(id>=96)id=src;
 if(!maps.has(id)){
  const image=new Image(),t=new T.Texture(image);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  image.onload=()=>{t.needsUpdate=true};image.onerror=()=>console.warn('Missing print',id);
  image.src=window.galleryPrints?.[id]||src;maps.set(id,t);
 }
 return maps.get(id)
}
function portrait(parent,x,z,rot,side=2.12,y=2.19,slot=1){
 const target=group(parent,x,y,z,rot),rails=group(target);
 const matte=side*.048,line=side*.024,s=side+matte*2+line*2;
 const dark=material(0x30251b,.48,.2);
 const ambientOcclusion=texture(256,256,(c,w,h)=>{
  c.shadowBlur=11;c.shadowColor='#20160999';c.fillStyle='#140e06a8';c.fillRect(17,13,222,225)
 });
 plane(target,new T.MeshBasicMaterial({map:ambientOcclusion,transparent:true,depthWrite:false}),.023,-.056,.009,s*1.135,s*1.135);
 box(rails,0x3c2d20,0,0,.059,s,s,.102);
 box(rails,0xfff5dc,0,0,.115,s-line*2,s-line*2,.034);
 for(const k of [-1,1]){
  box(rails,dark,0,k*(s-line)/2,.143,s,line,.075);
  box(rails,dark,k*(s-line)/2,0,.143,line,s,.075)
 }
 collapse(rails);
 const emptyPalette=[0x58736d,0xb77f61,0xc5a66d,0x727f99,0x987181];
 const print=plane(target,new T.MeshStandardMaterial({color:emptyPalette[(slot-1)%emptyPalette.length],roughness:.92}),0,0,.138,side,side);
 const hook=mesh(target,new T.SphereGeometry(.052,12,8),brass,0,side*.34,.19);
 const tab=group(target,.0,-s/2-.205,.032);
 const red=mesh(tab,new T.CylinderGeometry(.041,.041,.021,22),0xd83b1d,.40,0,.032,0,PI/2);
 let label=null,last;
 function set(w,url,sold){
  const empty=!w||!Number.isInteger(w.id),key=empty?null:w.id;
  if(key!==last){
   print.material.map=empty?null:artTexture(url,w.id);
   print.material.color.set(empty?emptyPalette[(slot-1)%emptyPalette.length]:0xffffff);
   print.material.needsUpdate=true;
   if(label){label.material.map.dispose();label.material.dispose();tab.remove(label)}
   label=lettering(tab,0,0,.015,.70,.188,empty?'HANG A WORK · '+slot:w.name,{back:'#fff9e9',color:'#242521',sub:empty?'':w.artist,size:.87});
   hook.visible=empty;
   last=key;
  }
  red.visible=!!sold&&!empty;
 }
 return {root:target,set}
}


const backFixtures=[
 {x:-5.6,z:3.94,w:2.75,d:1.2},
 {x:5.8,z:4.72,w:2.4,d:1.05},
 {x:7.75,z:-1,w:.95,d:.95},
 {x:-7.75,z:-1,w:.95,d:.95},
 {x:-6.4,z:10.45,w:1.06,d:.44},
 {x:8,z:10.55,w:.75,d:.75},{x:-8,z:10.55,w:.75,d:.75},{x:3.9,z:11,w:.35,d:.35},
];
export const boothX=[-5.85,-1.95,1.95,5.85];
export function barriers(fair){
 const out=[];
 for(let side of [-1,1]){
  out.push({x:side*11.5,z:0,w:5.4,d:14.2});
  out.push({x:side*5.125,z:6.92,w:7.94,d:.32});
  // Shop fronts sit on the boundary; leave a one-metre opening at each door
  // (approximately x=±11, z=7.4) so the sidewalk targets remain walkable.
  out.push({x:side*12.15,z:7.42,w:1.7,d:.28});
  out.push({x:side*9.58,z:7.42,w:1.45,d:.28});
  for(let j=0;j<9;j++)out.push({x:side*(8.87-j*.2),z:-5.3-j*.2,w:.74+j*.4,d:3.5-j*.4});
 }
 if(fair){
  out.push({x:0,z:-6,w:18,d:1.8});
  for(let x of [-7.86,-3.9,0,3.9,7.86])out.push({x,z:-4.03,w:.19,d:2.3});
  for(let x of [-7.67,7.67])out.push({x,z:2.42,w:1.2,d:2.63});
  out.push({x:0,z:6.93,w:2.6,d:.36});
 }else out.push(...backFixtures);
 return out
}

export function venue(renderer,api){
 const scene=new T.Scene(),sky=0xf8d6af;
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(0xe4c4a6,.022);
 const studio=new RoomEnvironment(),baker=new T.PMREMGenerator(renderer);
 const env=baker.fromScene(studio,.045);scene.environment=env.texture;scene.environmentIntensity=.40;
 studio.dispose();baker.dispose();
 const ambient=new T.HemisphereLight(0xfff6e7,0xf4c09f,1.12);scene.add(ambient);
 const rim=new T.DirectionalLight(0xd7e9ff,.77);rim.position.set(7,13,5);scene.add(rim);
 const sun=new T.DirectionalLight(0xffd590,2.7);
 sun.position.set(-17,6.35,11.3);sun.target.position.set(0,.1,-.6);scene.add(sun,sun.target);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-15,right:15,top:12,bottom:-12,near:.1,far:52});
 sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048);
 sun.shadow.bias=-.00025;sun.shadow.normalBias=.018;sun.shadow.radius=2;sun.shadow.camera.updateProjectionMatrix();
 const architecture=group(scene),roof=group(scene),front=group(scene),streetRoot=group(scene),facade=group(scene);
 const town=street();streetRoot.add(town.root);
 const main=group(scene),fair=group(scene);
 const fixtures=group(main),fairFixed=group(fair),frontObjects=group(front);
 const oakMat=texMat(texture(1024,1024,oak),3.25,3,.52);
 oakMat.bumpMap=oakMat.map;oakMat.bumpScale=.0035;
 const brickMat=texMat(texture(512,512,masonry),1,2.1);
 const plasterTex=texture(512,640,plaster);
 const plasterMat=texMat(plasterTex,1,1);
 const gold=material(brass,.36,.64),steel=material(ink,.55,.38);
 const black=material(0x202325,.75,.24);
 const bulb=basic(0xfff5bc);
 const glass=new T.MeshStandardMaterial({color:0x9dcdd7,roughness:.29,metalness:.18,opacity:.115,transparent:true,depthWrite:false,side:T.DoubleSide});
 const pale=material(0xc3b8a4),wainscot=material(0x494743),wood=material(0x865033);
 const floor=plane(main,oakMat,0,0,0,18,14,0,-PI/2);
 const wallPalette=[0xf3e4cf,0xd8c5a7,0xc7d8d0,0xb8c8d7],floorPalette=[0x875536,0x6b4b35,0x9a7654,0x4b5960];
 // The long shadows of the storefront glazing fall across the oak at dusk.
 const lightPrint=texture(1536,1024,(ctx,w,h)=>{
   ctx.fillStyle='#1c1d260f';ctx.fillRect(0,0,w,h);
   let dark=ctx.createLinearGradient(0,0,0,h);
   for(let [p,c] of [[0,'#20161aab'],[.039,'#271b1a38'],[.16,'#43342109'],[.74,'#28312300'],[.97,'#1a141424'],[1,'#0c171c78']])dark.addColorStop(p,c);
   ctx.fillStyle=dark;ctx.fillRect(0,0,w,h);
   ctx.save();ctx.filter='blur(5px)';ctx.transform(1,-.44,0,1,-50,218);
   for(let b=0;b<3;b++){
     for(let x=0;x<4;x++)for(let y=0;y<4;y++){
      let px=x*213+22,py=b*259+y*58+29;
      ctx.fillStyle='rgba(255,211,110,'+[.14,.198,.22,.162][x]+')';
      ctx.fillRect(px,py,201,49)
     }
   }
   ctx.restore();
 });
 const cast=plane(main,new T.MeshBasicMaterial({map:lightPrint,transparent:true,depthWrite:false}),0,.006,0,18,14,0,-PI/2);cast.renderOrder=0;
 const fairFloor=plane(fair,material(0xc4bcbc,.57),0,0,0,18,14,0,-PI/2);
 box(architecture,0xbda487,0,-.138,0,18,.26,14);
 for(let side of [-1,1]){
   box(streetRoot,0xb6a08c,side*13.92,-.22,0,9.85,.35,14);
   for(let i=0;i<5;i++){
     const a=side*(10.7+i*1.6);
     box(streetRoot,0x988571,a,-.04,0,.03,.01,14);
   }
 }
 // Five individually lit stretches of plaster. Corner returns keep all five works in view.
 for(const [i,[x,z,rot]] of stands.entries()){
   const w=i===0||i===4?4.82:3.65;
   const slab=group(architecture,x,0,z,rot);const lights=group(roof,x,0,z,rot);
   box(slab,plasterMat,0,2.475,-.112,w,4.95,.224);
   box(slab,pale,0,.104,.042,w,.208,.077);
   box(slab,0xeedebe,0,.213,.034,w,.023,.075);
   box(slab,wainscot,0,.029,.047,w,.058,.096);
   box(lights,steel,0,4.32,1.13,w,.052,.057);
   for(let a of [-.96,.96])box(lights,steel,a,4.61,1.13,.021,.61,.022);
   for(let a of [-.66,.66]){
     box(lights,steel,a,4.21,1.13,.045,.21,.05);
     mesh(lights,new T.CylinderGeometry(.086,.103,.262,16),black,a,4.044,1.09,0,.5);
     mesh(lights,new T.CylinderGeometry(.088,.089,.013,16),bulb,a,3.924,1.025,0,.5)
   }
   shadow(slab,0,.04,w*1.9,.79,.21);
 }
 const frames=stands.map(([x,z,r],i)=>portrait(main,x,z,r,2.12,2.19,i+1));
 for(let s of [-1,1]){
  for(let j=0;j<3;j++){
   const z=-1.89+j*3.56;
   const pane=group(architecture,s*8.98,0,z,-s*PI/2);
   box(pane,brickMat,0,.34,0,3.6,.68,.24);
   box(pane,wood,0,.699,.045,3.54,.08,.44);
   for(let u of [-1.52,-.76,0,.76,1.52])box(pane,steel,u,2.68,0,.06,3.93,.087);
   for(let y of [.78,1.86,2.99,4.1,4.66])box(pane,steel,0,y,0,3.25,.061,.096);
   plane(pane,glass,0,2.71,0,3.05,3.92);
   for(let a of [-1,1]){
    box(pane,brickMat,a*1.77,2.485,0,.49,4.97,.41);
    box(pane,steel,a*1.77,4.54,.13,.57,.18,.47);
    box(pane,steel,a*1.77,.18,.11,.54,.36,.43);
   }
  }
  for(let i=0;i<2;i++){
   const pillar=group(architecture,s*8.52,0,-3.42+i*6.91);
   mesh(pillar,new T.CylinderGeometry(.105,.14,4.74,16),teal,0,2.37,0);
   for(let [y,r] of [[.085,.19],[.19,.158],[4.29,.148],[4.45,.18]])mesh(pillar,new T.CylinderGeometry(r,r,.105,16),steel,0,y,0)
  }
  const plant=furniture(1);plant.position.set(7.75*s,0,-1);plant.scale.setScalar(1.11);fixtures.add(plant);shadow(main,plant.position.x,-1,1.55,1.25,.64)
 }
 // Beams, joists and track lighting live on a removable roof for the floor plan.
 box(roof,0xd9c7a8,0,5.04,0,18.2,.18,14.1);
 for(let z=-4.8;z<6.9;z+=2.42){
  box(roof,steel,0,4.69,z,18,.36,.145);
  box(roof,0x293837,0,4.497,z,18,.051,.25);
  for(let x of [-7.3,-5.2,5.2,7.3])box(roof,steel,x,4.43,z,.026,.09,.27)
 }
 for(let x=-8;x<=8;x+=1)box(roof,0xcfbc9f,x,4.92,0,.077,.12,13.9);
 for(let x of [-6,6])for(let z of [-.42,4.22]){
   mesh(roof,new T.CylinderGeometry(.024,.024,1.04,8),steel,x,4.35,z);
   mesh(roof,new T.CylinderGeometry(.105,.48,.29,24),teal,x,3.81,z);
   mesh(roof,new T.CylinderGeometry(.45,.45,.043,24),bulb,x,3.665,z);
 }
 // Front mullions and sliding iron entry doors.
 for(let sign of [-1,1]){
  const win=group(frontObjects,sign*5.055,0,6.93);
  box(win,teal,0,.204,0,7.78,.408,.18);
  box(win,teal,0,4.51,0,7.82,.95,.34);
  for(let i=-3;i<=3;i++)box(win,steel,i*1.29,2.23,0,.08,3.74,.104);
  for(let y of [.4,3.15,4.08])box(win,steel,0,y,0,7.8,.084,.13);
  plane(win,glass,0,2.268,0,7.75,3.86);
  box(frontObjects,teal,sign*1.16,2.4,6.965,.21,4.8,.27);
  box(frontObjects,gold,sign*1.16,1.23,7.115,.145,.038,.021);
  box(frontObjects,teal,sign*8.93,2.4,6.965,.28,4.8,.32);
  // Upper floors rise above the shop. Leave all exterior glazing out of the roofless view.
  for(let n=0;n<4;n++){
    const y=6.9+n*3.1;
    box(facade,brickMat,sign*4.54,y,6.68,9.1,3.14,.39);
    for(let i=0;i<4;i++){
     let x=sign*(1.1+i*2.23);
     box(facade,ink,x,y,6.94,1.3,2.23,.18);
     box(facade,(i+n)%3?0x61747a:0xf4bd66,x,y,7.05,1.13,2.02,.055);
     box(facade,ink,x,y,7.09,1.23,.072,.096);
     box(facade,pale,x,y-1.18,7.08,1.52,.13,.47)
    }
  }
 }
 box(frontObjects,teal,0,4,6.96,2.42,1.86,.32);
 box(frontObjects,0x122723,0,4.71,7.12,18.4,1.53,.28);
 for(let y of [3.91,5.49])box(frontObjects,teal,0,y,7.2,18.55,.115,.46);
 box(frontObjects,gold,0,4.034,7.28,18,.025,.02);
 lettering(frontObjects,0,4.7,7.282,10,1.2,api.name,{back:null,logo:true,size:1.25});
 lettering(frontObjects,0,3.62,6.787,2.32,.66,api.harbor?'ALDER COVE':'18 ORCHARD ST',{back:null,angle:PI,size:api.harbor?.58:.64,type:'Arial'});
 const doors=[];
 for(const sign of [-1,1]){
  const gate=group(front,sign*.544,0,7.13);
  box(gate,teal,0,.19,0,1.088,.38,.125);
  for(let x of [-.513,.513])box(gate,teal,x,1.67,0,.066,2.87,.112);
  for(let y of [.35,3.045])box(gate,teal,0,y,0,1.085,.097,.14);
  box(gate,gold,-sign*.412,1.19,0,.048,.58,.224);
  plane(gate,glass,0,1.7,0,.98,2.68);
  doors.push(gate)
 }
 const signBoard=group(front,-1.54,1.59,6.79,PI);
 box(signBoard,ink,0,0,0,.84,.37,.12);
 const openSign=lettering(signBoard,0,0,.064,.8,.31,'OPEN',{back:'#165747',type:'Arial'});
 const shutSign=lettering(signBoard,0,0,.066,.8,.31,'CLOSED',{back:'#b94d2e',type:'Arial'});
 const awning=group(front,4,3.51,7.53);
 box(awning,ink,0,.5,0,.085,.08,1.44);
 box(awning,clay,0,-.12,.34,.21,1.13,1.13);
 mesh(awning,new T.CylinderGeometry(.313,.313,.24,36),ivory,0,-.12,.34,0,0,PI/2);
 // A reading table and work counter double as playable destinations.
 const desk=group(fixtures,-5.6,0,3.94,PI);
 box(desk,teal,0,.51,0,2.62,1.02,1.06);
 box(desk,wood,0,1.07,0,2.75,.115,1.2);
 for(let i=0;i<22;i++)box(desk,0x1c5346,-1.22+i*.116,.56,.542,.04,.92,.032);
 box(desk,gold,0,.074,0,2.67,.045,1.09);
 box(desk,brick,.64,1.16,.07,.61,.078,.442);
 for(let s of [-1,1])box(desk,ivory,.64+s*.14,1.205,.07,.273,.032,.395);
 box(desk,steel,-.53,1.39,.04,.76,.50,.046,0,-.13);
 box(desk,steel,-.53,1.154,-.12,.71,.056,.41);
 lettering(desk,-.53,1.39,.104,.672,.33,'MAIL',{type:'Arial',back:'#f0e6ca',color:'#192e2d',size:.7});
 const chair=group(fixtures,-3.9,0,3.94,PI);
 box(chair,wood,0,.68,0,1.05,.11,.92);box(chair,wood,0,1.28,-.38,1.05,1.16,.11);
 for(const dx of [-.4,.4])for(const dz of [-.34,.34])box(chair,steel,dx,.32,dz,.07,.64,.07);
 const mailbox=group(fixtures,-6.4,0,4.95,PI);
 box(mailbox,teal,0,.76,0,.74,.86,.52);box(mailbox,brass,0,1.22,.27,.48,.045,.025);box(mailbox,brass,0,.71,.275,.08,.08,.035);
 const table=group(fixtures,5.8,0,4.72,PI);
 box(table,wood,0,.83,0,2.42,.086,1.01);
 for(let s of [-1,1])for(let k of [-1,1])box(table,steel,1.05*s,.41,k*.389,.076,.82,.075);
 for(let j=0;j<3;j++)for(let y=0;y<4-j;y++){
  box(table,[teal,clay,white,0x34518f][(j+y)%4],-.8+j*.76,.898+y*.058,.028,.58,.056,.65,(j+y)*.073)
 }
 lettering(table,0,1.236,-.33,1.06,.352,'THE FIFTH WALL',{type:'Arial',size:.75});
 for(let side of [-1,1])box(table,brass,.49*side,1.059,-.344,.022,.36,.02);
 shadow(main,-5.6,3.94,4.43,2.4,.57);shadow(main,5.8,4.72,4.33,2.26,.4);
 const placard=group(streetRoot,-6.4,0,10.45,PI);
 box(placard,wood,0,.68,0,1,1.25,.16);
 lettering(placard,0,.7,.099,.94,1.1,'FAIR',{back:'#e64f26',size:.87,sub:api.harbor?'ALDER COVE':'NYC   /   01'});
 box(placard,ink,0,.08,0,1.13,.16,.43);
 // Two small businesses make the gallery edge feel like a real block: the
 // left cafe and right grocer face the walkable sidewalk at z=7.4.
 const shopGlass=new T.MeshStandardMaterial({color:0x8ba7a0,roughness:.2,metalness:.08,emissive:0xffa34b,emissiveIntensity:.42,transparent:true,opacity:.82});
 const cafeBrick=material(0x6e3e39,.9), groceryBrick=material(0x51705d,.86);
 const shopTrim=material(0xecd3a6,.58), shopDark=material(0x233b3a,.62,.12);
 const cafeAwning=material(0xc35d43,.7), pear=material(0xc4d85a,.62), leaf=material(0x537a45,.72);
 for(const side of [-1,1]){
   const cafe=side<0, cx=side*13.58;
   const shop=group(facade,cx,0,0);
   box(shop,cafe?cafeBrick:groceryBrick,0,3.02,6.43,9.05,6.05,1.04);
   box(shop,shopTrim,0,.24,7.02,8.98,.23,.14);
   box(shop,shopDark,0,5.35,7.02,9.08,.22,.18);
   // Glowing shop windows, with a solid doorway close to the requested target.
   for(const x of [-3.1,-.95,1.85,3.85]){
     box(shop,shopDark,x,2.68,7.00,1.96,2.63,.09);
     box(shop,shopGlass,x,2.72,7.055,1.72,2.22,.035);
     box(shop,shopTrim,x,1.58,7.10,1.84,.075,.08);
   }
   const doorX=side<0?2.57:-2.57;
   box(shop,shopDark,doorX,2.05,7.04,1.18,3.45,.14);
   box(shop,shopGlass,doorX,2.18,7.115,.82,2.96,.04);
   box(shop,gold,doorX-side*.42,1.9,7.18,.045,.32,.025);
   // Distinctive projecting blade sign and broad striped awning.
   const title=cafe?'HALF MOON COFFEE':'LUCKY PEAR GROCERY';
   lettering(shop,0,4.78,7.40,4.15,.68,title,{back:cafe?'#173f3b':'#b74531',color:'#fff0c7',type:'Georgia',size:cafe?.82:.67,logo:cafe});
   for(let j=0;j<7;j++)box(shop,cafe?(j%2?ivory:cafeAwning):(j%2?ivory:pear),-3.0+j*.96,4.17,7.45,.91,.16,.74);
   box(shop,shopDark,0,4.27,7.39,7.1,.12,.86);
   if(cafe){
     lettering(shop,-2.96,3.55,7.16,1.55,.34,'ESPRESSO',{back:null,color:'#ffe9b2',type:'Arial',size:.72});
     for(const x of [-2.25,-1.2]){
       mesh(shop,new T.CylinderGeometry(.16,.13,.08,16),ivory,x,.43,7.38,0,0,PI/2);
       box(shop,wood,x,.66,7.36,.3,.035,.3);
     }
   }else{
     lettering(shop,0,3.54,7.16,2.15,.34,'FRESH DAILY',{back:null,color:'#f5edc3',type:'Arial',size:.72});
     // Fruit crates and bright pear display at the grocer entrance.
     for(const x of [-3.4,-2.55,-1.7]){
       box(shop,wood,x,.48,7.38,.64,.42,.5);
       for(const q of [-.18,.18])mesh(shop,new T.SphereGeometry(.13,12,8),pear,x+q,.78,7.39);
       mesh(shop,new T.CylinderGeometry(.025,.025,.13,8),leaf,x,.94,7.39);
     }
   }
   shadow(facade,cx,7.48,8.6,1.9,.28);
 }
 for(const s of [-1,1]){
   box(architecture,0x927256,0,.008,s*6.77,17.7,.014,.05);
   box(architecture,0x927256,s*8.76,.008,0,.048,.014,13.6);
 }


 // The fair uses the same movement and camera with a different hang and plan.
 const booths=boothX.map((x,j)=>{
   box(fairFixed,plasterMat,x,2,-5.19,3.9,4,.19);
   box(fairFixed,[red(),teal,0x283851,0xbb7720][j],x,4.12,-5.17,3.89,.48,.22);
   box(fairFixed,ivory,x-1.94,1.976,-4.04,.145,3.95,2.28);
   const art=[-.863,.863].map(dx=>portrait(fair,x+dx,-5.085,0,1.34,2.18));
   const label=group(fair,x,3.45,-5.064);
   const prize=group(fair,x+1.49,2.97,-4.97);
   for(const side of [-1,1])box(prize,0x294d96,side*.062,-.187,0,.096,.314,.028,0,0,side*.26);
   mesh(prize,new T.CylinderGeometry(.208,.208,.047,16),0x20418c,0,0,.024,0,PI/2);
   mesh(prize,new T.CylinderGeometry(.14,.14,.047,16),gold,0,0,.058,0,PI/2);
   lettering(prize,0,0,.084,.19,.19,'1',{back:null,size:1.35,color:'#1d3355'});
   return {art,label,prize}
 });
 function red(){return 0xae4326}
 box(fairFixed,ivory,7.8,1.976,-4.04,.15,3.95,2.28);
 box(fairFixed,0xb44325,0,.008,1,5,.012,11.6);
 for(let s of [-1,1]){
   box(fairFixed,gold,2.38*s,.017,1,.027,.009,11.5);
   const table=furniture(2);table.position.set(7.67*s,0,2.42);table.rotation.y=-s*PI/2;fairFixed.add(table);
   lettering(fairFixed,s*8.28,3.37,2.42,1.36,2.07,api.harbor?'ALDER':'NYC',{sub:'ART FAIR',back:s===1?'#163c33':'#c44525',angle:PI/2*(-s),size:.75});
   shadow(fair,7.67*s,2.42,2.16,4)
 }
 for(let i=-2;i<=2;i++)box(fairFixed,steel,i*3.89,3.953,-4.013,.19,.058,2.3);
 // Swags float above the aisle. Keep the entrance behind the camera.
 for(let row of [-1.95,2.65]){
   for(let n=0;n<27;n++){
     const x=(n-13)*.627,y=4.38-.36*Math.sin(Math.PI*(n%9)/9);
     box(fairFixed,ink,x,y,row,.65,.016,.016,0,0,-.19*Math.cos(Math.PI*(n%9)/9));
     if(n%3===0){
       mesh(fairFixed,new T.SphereGeometry(.145,12,8),bulb,x,y-.17,row);
       box(fairFixed,brass,x,y-.044,row,.112,.083,.108);
     }else mesh(fairFixed,new T.ConeGeometry(.23,.36,3),[clay,0xf2bf57,teal,0x4777a8][n%4],x,y-.185,row,PI/2,0,PI);
   }
 }
 lettering(fairFixed,0,3.12,6.69,2.08,.44,api.harbor?'EXIT  ·  ALDER COVE':'EXIT  ·  ORCHARD ST',{back:'#b74325',type:'Arial',angle:PI,size:.77});
 collapse(roof);collapse(architecture);collapse(frontObjects);collapse(facade);collapse(fixtures);collapse(fairFixed);
 let lastFair='',lastName='',brand,banner,entry=0,currentFair=false,outing=false,lastState=null;
 function applyDecor(s){
  const d=s.decor||{},wi=Math.max(0,Math.min(3,Number(d.wall)||0)),fi=Math.max(0,Math.min(3,Number(d.floor)||0)),li=Math.max(0,Math.min(3,Number(d.lights)||0));
  plasterMat.color.set(wallPalette[wi]);oakMat.color.set(floorPalette[fi]);sun.intensity=(s.hour>=19||s.hour<7)?.42+[0,.12,.24,.38][li]:3.2+[0,.25,.55,.85][li];
 }
 function sync(s){
  lastState=s;applyDecor(s);
  currentFair=!!s.meeting;
  main.visible=!currentFair;fair.visible=currentFair;
  openSign.visible=s.open;shutSign.visible=!s.open;
  if(lastName!==s.name){
    lastName=s.name;
    if(brand){brand.material.map.dispose();brand.material.dispose();main.remove(brand)}
    brand=lettering(main,0,3.866,-6.844,3.3,.52,s.name,{back:null,color:'#253130',size:1.01});
  }
  const wall=Array.isArray(s.wall)?s.wall:[null,null,null,null,null];
  for(let i=0;i<frames.length;i++){
   const id=wall[i],valid=Number.isInteger(id),w=valid?api.work(id):null;
   frames[i].set(w,valid?api.image(id):null,valid&&s.volumes[id]);
  }
  if(currentFair&&s.booths){
   booths.forEach((b,j)=>{b.prize.visible=s.ribbon?.month===s.month&&s.ribbon.artist===s.booths[j]});
   const key=s.booths.join('-');
   if(key!==lastFair){
    lastFair=key;
    for(let j=0;j<booths.length;j++){
      let b=booths[j],id=s.booths[j],active=id!==undefined;
      for(const old of b.label.children){old.material.map.dispose();old.material.dispose()}
      b.label.clear();
      lettering(b.label,0,0,.004,3.51,.48,active?(j+1)+'   /   '+api.artist(id):'Visitor lounge',{back:null,color:'#292e2a',size:1,type:'Arial'});
      for(let k=0;k<2;k++){
       b.art[k].root.visible=active;
       if(active){let w=api.first(id)+k;b.art[k].set(api.work(w),api.image(w),false)}
      }
    }
   }
  }
 }
 function visible(plan){
   roof.visible=!plan&&!outing;front.visible=!plan&&!outing;facade.visible=!plan&&!outing;streetRoot.visible=!plan&&!outing;
  const night=Number.isFinite(lastState?.hour)&&(lastState.hour>=19||lastState.hour<7);
  scene.background.set(plan?0x243b38:night?(api.harbor?0x132a31:0x28384b):sky);
  sun.intensity=plan?1.36:night?.52:4.12;
   if(api.harbor&&lastState&&!plan){applyDecor(lastState);if(outing&&!night)scene.background.set(0xadd9e3)}
 }
 function setOuting(active,kind){
  const show=!!active&&kind==='town';
  outing=show;
  architecture.visible=!show;roof.visible=!show;front.visible=!show;facade.visible=!show;streetRoot.visible=!show;
  main.visible=!show&&!currentFair;fair.visible=currentFair&&!show;
 }
 function update(time,dt,insideDoor){
   town.update(time);
   entry=T.MathUtils.damp(entry,insideDoor&&!currentFair?1:0,7,dt);
   doors.forEach((d,i)=>d.position.x=(i?1:-1)*(.544+1.044*entry))
 }
 return {scene,frames,sync,visible,update,setOuting,booths,fixtures,architecture,roof,front,streetRoot,facade,main,fair,sun,env};
}
