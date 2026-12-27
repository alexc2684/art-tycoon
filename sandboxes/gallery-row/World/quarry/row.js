import * as T from 'three';
import {group,box,mesh,shadow,collapse} from '../venue.js';
import {fisherman} from '../bob-sandbox/bob.js';
import {neighbor} from './neighbors.js';
import {facades,alder} from './facades.js';
import {makeBay} from './bay.js';
const {sin,cos,PI}=Math;
const clamp=T.MathUtils.clamp;
export const shops=[
 {id:'insurance',name:'Cove Insurance',cx:-15.64,front:-.39,w:7.24,x:-13.55,z:1.36,resident:'ethan'},
 {id:'gallery',name:'Harborlight Gallery',cx:-7.25,front:0,w:8.9,x:-7.25,z:1.55},
 {id:'cafe',name:'Quarry Coffee',cx:6.54,front:.24,w:7.32,x:4.415,z:1.83,resident:'julia'}
];
export const overlook={id:'steps',name:'Quarry Steps',x:0,z:-4.28};
export const places=[shops[0],shops[1],overlook,shops[2]];
export const byId=id=>places.find(a=>a.id===id);
export const spawn={x:-4.56,z:5.69,yaw:0,pitch:.172,distance:9.83,eye:1.96};
export const bounds={minX:-19.59,maxX:14.22,minZ:-8.47,maxZ:9.31};
const width=4.54,run=.365,rise=.168,n=18,start=.83;
export const ground=(x,z)=>Math.abs(x)<2.8?rise*clamp((start-z)/run,0,n):0;
const rect=(x,z,w,d)=>({x,z,w,d});
export const solids=[rect(-11.14,-4.5,17.1,10.74),rect(6.61,-4.5,8.04,10.74)];
const trees=[[-18.58,3.44,1.41,0],[10.81,1.71,.92,0],[13.41,3.68,1.36,1],[-17.51,8.55,1.14,2],[12.71,8.58,1.23,0]];
const benches=[[-9.82,8.48],[8.56,8.48]];
const neighbors=[
 {id:'bob',x:-9.54,z:5.63,turn:.51},
 {id:'andy',x:1.35,z:3.86,turn:-.52}
];
const tables=[[7.71,2.53,-.104],[11.99,1.11,.59]];
export const obstacles=[
 rect(-10.89,-4.34,17.28,10.35),rect(8.43,-4.34,12.36,10.35),
 rect(-10.54,.64,1.45,.68),rect(-3.97,.64,1.45,.68),
 rect(-18.395,.48,1.41,.63),rect(9.4,1.03,1.53,.65),
 rect(-2.56,.51,.63,1.42),rect(2.56,.51,.63,1.42),
 ...neighbors.map(({x,z})=>rect(x,z,.63,.56)),
 ...tables.map(([x,z])=>rect(x,z,2.26,1.25)),
 ...trees.map(([x,z])=>rect(x,z,.95,.95)),...benches.map(([x,z])=>rect(x,z,2.53,.86))
];
const granite=[0xb4a590,0xbcae9c,0xaaa7a2,0xc3b6a1,0xbeb3a6];
const surface=[0xdbc8af,0xe4d1b7,0xe2cdb0,0xdac4a9,0xe0ccb2,0xe2cfb4];
const iron=0x305154,cream=0xffe8bd;
function sky(p){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
   uniforms:{horizon:{value:new T.Color(0xffedce)},zenith:{value:new T.Color(0x88c9eb)}},
   vertexShader:'varying float up; void main(){up=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:`uniform vec3 horizon,zenith; varying float up;
   void main(){
    gl_FragColor=vec4(mix(horizon,zenith,smoothstep(-.055,.49,up)),1.);
    #include <colorspace_fragment>
   }`});
 const dome=mesh(p,new T.SphereGeometry(119,44,24),m,0,0,0);
 dome.castShadow=dome.receiveShadow=false;dome.renderOrder=-10;
}
function landing(p){
 const leaf=new T.SphereGeometry(1,9,6);
 for(const s of [-1,1])for(const j of [0,6,18]){
   const y=j*rise+1.015,z=start-j*run,x=2.51*s;
   const pot=mesh(p,new T.CylinderGeometry(.311,.21,.382,10),0xb96844,x,y+.187,z);
   mesh(p,new T.CylinderGeometry(.326,.326,.072,10),0xe19156,x,y+.356,z);
   for(let k=0;k<7;k++){
     const a=k*2.4,dx=x+.277*sin(a),dz=z+.251*cos(a);
     mesh(p,leaf,k%2?0x4a754e:0x7b9953,dx,y+.488,dz,0,.38,a).scale.set(.132,.248,.19);
     const hue=s===-1?[0xf36643,0xffebc2,0xf4ab35]:[0x9082cd,0xb1adea,0xf5e5dc];
     mesh(p,leaf,hue[k%3],dx,y+.678+.092*sin(7*k),dz).scale.set(.153,.141,.156)
   }
 }

 const floor=n*rise,last=start-n*run;
 box(p,0xb29b84,0,1.475,last-2.01,5.46,3.02,4.03);
 for(let i=0;i<4;i++)for(let j=-2;j<=2;j++){
   box(p,surface[(i+j+8)%6],j*.975,floor-.049,last-i-.5,.96,.093,.989)
 }
 for(let i=0;i<n;i++){
   const z=start-(i+.5)*run,y=(i+1)*rise;
   box(p,granite[(i*3)%5],0,y*.5-.008,z,width,y,run+.003);
   for(const j of [-1,0,1])box(p,surface[(j+2*i+6)%6],j*width/3,y-.022,z+.022,width/3-.01,.054,run+.042);
   for(const s of [-1,1]){
     box(p,granite[i%5],s*2.509,(y+.56)/2,z,.52,y+.54,run+.001);
     box(p,0xdac6ae,s*2.509,y+.572,z,.606,.111,run+.012);
   }
 }
 for(const s of [-1,1]){
   for(let i=0;i<=18;i+=6){
     const z=start-i*run,y=rise*i+.91;
     box(p,0xb9ad98,s*2.51,y/2,z,.612,y,.606);
     box(p,0xe1c9aa,s*2.51,y,z,.692,.138,.702)
   }
   box(p,0xb3a591,s*2.51,floor+.332,last-1.82,.57,.82,3.66);
   box(p,0xe7d7bc,s*2.51,floor+.755,last-1.82,.637,.12,3.78)
 }
 box(p,0xad9981,0,floor+.353,-8.76,5.44,1.02,.575);
 box(p,cream,0,floor+.876,-8.76,5.61,.145,.64);
}
function bench(p,x,z){
 const g=group(p,x,0,z);
 for(let j=0;j<4;j++)box(g,0xb96940,0,.467,j*.145-.24,2.389,.071,.133);
 for(let i of [-1,1]){
   box(g,0xad5a32,0,.886+i*.101,.28,2.397,.177,.062);
   box(g,iron,i*.889,.455,0,.112,.086,.637);
   box(g,iron,i*.889,.701,.275,.08,.792,.065);
   for(const j of [-1,1])box(g,iron,i*.889,.207,.215*j,.093,.458,.112);
 }
}
function paving(p){
 box(p,0xa39381,0,-1.257,-10,53,2.47,39.98);
 for(let j=0;j<10;j++){
   for(let i=-15;i<=15;i++){
     const x=i*1.42+(j%2)*.71;
     box(p,surface[((i+17)*17+j*11+Math.floor(Math.abs(i*j)*.236))%6],x,-.044,.5+j,1.407,.09,.989)
   }
 }
 for(const z of [3.245,7.47])box(p,0xc5ae93,0,.003,z,42,.012,.137);
 for(let i=-16;i<=16;i++){
   box(p,granite[(i+20)%5],i*1.345,-.715,9.83,1.339,2.534,.741);
   box(p,0xdfcbb1,i*1.345,.592,9.8,1.328,.182,.83);
   if(!(i%3)){
     box(p,0xb9a993,i*1.345,.435,9.81,.699,.89,.8);
     box(p,0xe2c5a0,i*1.345,.883,9.81,.777,.132,.877)
   }
 }
 for(const [x,z] of benches)bench(p,x,z);
}
function terrace(p){
 const top=new T.CylinderGeometry(.52,.52,.076,32),post=new T.CylinderGeometry(.052,.069,.8,12);
 const feet=new T.CylinderGeometry(.23,.29,.058,16);
 for(const [x,z,r] of tables){
   const h=group(p,x,0,z,r);
   mesh(h,feet,iron,0,.04,0);
   mesh(h,post,iron,0,.45,0);
   mesh(h,top,0x9d592e,0,.83,0);
   mesh(h,top,0xe6b277,0,.848,0).scale.set(.975,1,.975);
   for(const i of [-1,1]){
     const chair=group(h,i*.906,0,.061,-i*1.369);
     for(const j of [-1,1]){
       box(chair,iron,j*.201,.49,-.198,.046,.965,.05,0,-.118);
       box(chair,iron,j*.201,.224,.19,.046,.45,.05,0,-.12);
       box(chair,0x9e493c,0,.846+j*.064,-.247,.499,.102,.06);
     }
     for(let k=0;k<4;k++)box(chair,0xb75e44,0,.459,-.178+k*.12,.484,.057,.101);
   }
 }
 // Low granite and autumn trees close the lane beyond the café terrace.
 const stone=new T.DodecahedronGeometry(1,0);
 for(let i=0;i<14;i++){
   const x=11.84+i%5*1.08,z=-1.22-Math.floor(i/5)*1.73;
   mesh(p,stone,granite[i%5],x,.346,z,i*.53).scale.set(1.19,.955+sin(7*i)*.31,1.41);
   if(i%2===1)alder(p,x,.38,z,1.16+.31*cos(i),i%3);
 }
}
function landscape(p){
 const hill=new T.DodecahedronGeometry(1,0);
 for(const [x,z,s,i] of trees){
   alder(p,x,0,z,s,i);
   box(p,0x7c6751,x,.013,z,1.02,.033,1.02);
   for(const side of [-1,1]){
     box(p,granite[0],x,.055,z+.54*side,1.24,.116,.14);
     box(p,granite[0],x+.54*side,.055,z,.14,.116,.97)
   }
 }
 for(const side of [-1,1]){
   for(let i=0;i<8;i++){
     mesh(p,hill,granite[(i+1)%5],(side<0?-21.46:15.77)+sin(i)*.4,.019,9-i*2.55,i*.55).scale.set(1.895,1.85+cos(i*2)*.45,2.68);
     alder(p,(side<0?-22.29:16.64)+.38*cos(i),.15,8.68-i*2.68,1.53+.302*sin(i),i%3)
   }
 }
 for(let i=0;i<20;i++){
   const x=-25+i*2.62;
   const h=4.19+sin(i*3)*.69;
   mesh(p,hill,granite[i%5],x,0,-13.27,i).scale.set(4.1,h,4.2);
   alder(p,x,2.65,-11.44+.68*cos(6*i),1.59+.47*sin(5*i),i%3);
 }
 for(let i=0;i<60;i++){
   const a=i*.102;
   mesh(p,hill,[0x70948b,0x739b85,0x659497][i%3],43*cos(a),0,-40*Math.abs(sin(a)),i).scale.set(10,7+4*Math.sin(i),12);
 }
 for(let i=0;i<140;i++){
   const [x,z]=trees[i%trees.length];
   const u=x+2.7*sin(i*6.17)*sin(2*i),v=z+1.88*cos(i*8.12);
   if(v<.42||v>9.3||Math.abs(u)>19.9)continue;
   box(p,[0xe47f36,0xe15d2d,0x93a454,0xdba231][i%4],u,.016,v,.114,.012,.07,i*.51)
 }
}
export function makeRow(){
 const root=new T.Group(),fixed=group(root);root.name='Quarry Steps · Gallery Row';
 sky(root);paving(fixed);landing(fixed);landscape(fixed);terrace(fixed);
 const fronts=facades(root,shops);
 const updateBay=makeBay(root);
 for(const [x,z] of trees)shadow(root,x,z,2.3,1.6,.41,.024);
 for(const [x,z] of tables)shadow(root,x,z,2.68,1.41,.47,.022);
 for(const [x,z] of benches)shadow(root,x,z,3.3,1.42,.46,.024);
 collapse(fixed);
 const residents=neighbors.map(({id,x,z,turn})=>{
   const actor=id==='bob'?fisherman():neighbor(id);
   actor.root.position.set(x,0,z);
   actor.root.rotation.y=turn;
   root.add(actor.root);
   shadow(root,x,z,1.08,.71,.62,.023);
   return actor;
 });
 const leaves=[];
 for(let i=0;i<28;i++){
   const o=mesh(root,new T.OctahedronGeometry(1),[0xe06e24,0xc85023,0xf4b14b][i%3],0,0,0);
   o.scale.set(.066,.012,.044);o.castShadow=false;leaves.push(o)
 }
 return {root,fronts,bounds,obstacles,spawn,residents,update(t){
   updateBay(t);
   residents[0].pose('curious',t,false,'rod');
   residents[1].update(t);
   leaves.forEach((leaf,i)=>{
     const [x,z]=trees[i%trees.length],u=(.146*t+i*.1557)%1;
     leaf.position.set(x+1.63*u+sin(t*1.507+i*2.458),3.94*(1-u),z+.38+.819*cos(2.06*t+i));
     leaf.rotation.set(2.92*t+i,i+1.37*t,t*2.05);leaf.visible=u<.977
   })
 }}
}
