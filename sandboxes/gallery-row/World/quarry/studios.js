// Four travelling work spaces, sized for the floor plans in rooms.js.
// Coordinates are local to the parent room (or the waterfront).
import * as T from 'three';
import {group,plane,shadow} from '../venue.js';
import {part} from './neighbors.js';
import {ground} from './row.js';

const PI=Math.PI;
export const studios={
 ruby:{space:null,      x:-15.68,z:7.94,turn:2.66,ink:0x8e3235,desk:-1},
 may: {space:null,      x:-.14,z:-7.71,turn:.19,ink:0x254f69,desk:1},
 ines:{space:'cafe',     x:-3.04,z:1.46,turn:1.34,ink:0xc75633},
 kit: {space:'insurance',x:-2.85,z:1.82,turn:1.27,ink:0x345855}
};
const oak=0x9d5736,cherry=0x703824,birch=0xd99858,cream=0xfff0d7,brass=0xffbe57;
function worktable(g,side,ink,printmaker){
 const table=group(g,side*.95,0,.037);
 part(table,({box,ball,shape,limb})=>{
   for(const s of [-1,1]){
     limb(cherry,[s*.245,.023,.215],[-s*.24,.711,.215],.027);
     limb(cherry,[s*.245,.023,-.215],[-s*.24,.711,-.215],.027);
     ball(brass,0,.361,.243,.027,.027,.012);
   }
   box(oak,0,.705,0,.69,.073,.54);
   box(birch,0,.744,0,.716,.023,.55);
   const colors=[0x315c60,0xefa94f,0xd85732,0x3d6386,0x51643a];
   // A block and brayer for Ruby. May has a brush pot and a porcelain palette.
   if(printmaker){
     box(ink,-.11,.786,.053,.34,.062,.28,.015,0,.12);
     for(let j=0;j<5;j++){
       box(cream,-.189+.047*j,.819,.038,.009,.007,.121+.081*Math.sin(j),.002,0,.12);
     }
     limb(ink,[.091,.836,.11],[.283,.836,.11],.074);
     for(const s of [-1,1])limb(brass,[.187+s*.105,.837,.11],[.187+s*.043,.815,-.002],.01);
     limb(cherry,[.187,.808,.01],[.187,.785,-.161],.034);
   }else{
     ball(cream,-.1,.767,.057,.196,.021,.129,0,.09);
     for(const [i,c] of colors.entries()){
       const a=i*1.256;
       ball(c,-.103+.116*Math.sin(a),.786,.056+.076*Math.cos(a),.03,.013,.025);
     }
     shape(ink,.162,.755,-.071,[[0,.087],[.169,.091],[.185,.097],[.197,.096]]);
     for(let j=0;j<5;j++){
       const x=.157+.074*Math.sin(2.4*j),z=-.072+.072*Math.cos(2.4*j),y=1.056+.056*Math.sin(4*j);
       limb(birch,[.159,.889,-.07],[x,y,z],.012);
       limb(colors[j],[x,y,z],[x,y+.065,z],.019,.008);
     }
   }
 });
 return table;
}
export function makeStudio(parent,id){
 const {space,x,z,turn,ink,desk}=studios[id];
 const root=group(parent,x,space?0:ground(x,z),z,turn);
 root.name='Studio · '+id;
 const cabinet=group(root);
 part(cabinet,({box,ball,limb})=>{
   for(const s of [-1,1]){
     limb(oak,[.351*s,.024,.175],[.101*s,1.664,-.037],.037,.03);
     limb(cherry,[.351*s,.017,.175],[.342*s,.069,.168],.042);
     ball(brass,.303*s,.774,.21,.016,.016,.013);
   }
   limb(cherry,[0,.025,-.279],[0,1.53,-.04],.029,.027);
   box(birch,0,1.32,-.018,.058,1.07,.051,.012);
   box(ink,0,.775,.126,.967,.076,.156);
   box(birch,0,.813,.187,.976,.02,.057);
   box(cherry,0,1.732,.041,.162,.063,.098);
   ball(brass,0,1.74,.095,.022,.022,.018);
 });
 shadow(root,0,0,1.15,.61,.48,.031);
 if(desk){worktable(root,desk,ink,id==='ruby');shadow(root,desk*.95,0,.99,.67,.47,.031)}
 const board=group(root,0,1.275,.086);
 board.rotation.x=-.105;
 part(board,({box})=>{
   box(oak,0,0,0,.91,.91,.056);
   box(cream,0,0,.032,.881,.881,.017);
 });
 const mat=new T.MeshBasicMaterial({color:cream,toneMapped:false});
 const print=plane(board,mat,0,0,.043,.814,.814);
 // Occupy the tripod footprint even when the canvas is at the gallery.
 const obstacles=[];
 function obstacle(offset,w,d){
   const c=Math.cos(turn),s=Math.sin(turn);
   obstacles.push({x:x+offset*c,z:z-offset*s,w:Math.abs(w*c)+Math.abs(d*s),d:Math.abs(w*s)+Math.abs(d*c)});
 }
 obstacle(0,.903,.462);
 if(desk)obstacle(desk*.95,.72,.54);
 let sample;
 function set(work){
   if((work?.id??null)===(sample?.id??null)&&sample!==undefined)return;
   sample=work||null;
   board.visible=!!sample;
   mat.map?.dispose();
   mat.map=null;
   if(work){
     const src=window.artPack[work.asset];
     if(!src)throw Error('Missing studio image for '+work.title);
     const map=new T.TextureLoader().load(src);
     map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
     mat.map=map;
     mat.color.set(0xffffff);
   }
   mat.needsUpdate=true;
 }
 set(null);
 return {root,print,obstacles,set,get sample(){return sample},space};
}
