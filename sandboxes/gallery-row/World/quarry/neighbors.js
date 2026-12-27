// V2 residents. All measurements are in the same metres as Bob's model.
// A rigid part has one material and one vertex-colour mesh, including its trim.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {sin,cos,PI}=Math;
const paint=new T.MeshStandardMaterial({roughness:.81,side:T.DoubleSide,vertexColors:true});
const sides=[-1,1], sphere=new T.SphereGeometry(1,16,12), detail=new T.SphereGeometry(1,10,8);
const cream=0xffeac0, ivory=0xfff5d9, gold=0xe6a343, yellow=0xffc842, ink=0x301d1a,
      denim=0x506886, lilac=0xd3a8c6, apron=0xa74b2d, red=0xb5412a, clay=0xce663f,
      sage=0x50755e, cuff=0x68866b, khaki=0xe4b476, vest=0x507977, charcoal=0x453c39;
const looks={
 julia:{name:'Julia',skin:0xea9a67,hair:0x4f2d26,nose:0xd76548,blush:0xe5805c,offset:1.41},
 andy:{name:'Andy',skin:0x995033,hair:0x452322,nose:0x813b2b,blush:0xb75a3a,offset:3.78},
 ethan:{name:'Ethan',skin:0xdd925d,hair:0x4d3128,nose:0xc8784b,blush:0xd98654,offset:2.63}
};
export function joint(parent,name,x,y,z){
 const pivot=new T.Group();pivot.name=name;pivot.position.set(x,y,z);parent.add(pivot);return pivot;
}
export function part(pivot,draw){
 const batch=[];
 function add(shape,tint,x,y,z,rz=0,ry=0,rx=0){
   shape.deleteAttribute('uv');
   if(!shape.index)shape.setIndex(Array.from({length:shape.attributes.position.count},(_,i)=>i));
   shape.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z);
   const colors=new Float32Array(3*shape.attributes.position.count),color=new T.Color(tint);
   for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
   shape.setAttribute('color',new T.BufferAttribute(colors,3));batch.push(shape);
 }
 function ball(c,x,y,z,w,h,d,...a){add((Math.max(w,h,d)>.07?sphere:detail).clone().scale(w,h,d),c,x,y,z,...a)}
 function box(c,x,y,z,w,h,d,r=.008,...a){add(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,...a)}
 function ring(c,x,y,z,r,t,...a){add(new T.TorusGeometry(r,t,7,28),c,x,y,z,...a)}
 function seam(c,pts,r){add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(8,pts.length*3),r,6),c,0,0,0)}
 function limb(c,a,b,base,tip=base){
   const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);
   const geo=new T.CylinderGeometry(tip,base,v.length(),16);
   geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
   add(geo,c,...A.lerp(B,.5).toArray());
 }
 // Cloth and dishware share the same elliptical cross section.
 function shape(c,x,y,z,rows){
   const pos=[],ids=[],n=24;
   for(const [j,[h,w,d=w,dz=0]] of rows.entries()){
     for(let i=0;i<n;i++){
       const a=i*2*PI/n;pos.push(w*sin(a),h,d*cos(a)+dz);
       if(j){const k=(j-1)*n+i,l=(j-1)*n+(i+1)%n;ids.push(k,l,l+n,k,l+n,k+n)}
     }
   }
   const top=n*(rows.length-1);
   for(let i=1;i<n-1;i++)ids.push(0,i+1,i,top,top+i,top+i+1);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setIndex(ids);geo.computeVertexNormals();add(geo,c,x,y,z);
 }
 draw({add,ball,box,ring,seam,limb,shape});
 const m=new T.Mesh(mergeGeometries(batch),paint);m.castShadow=m.receiveShadow=true;pivot.add(m);
 for(const g of batch)g.dispose();
}
function face(body,id,look){
 const {hair,skin,nose,blush}=look, julia=id==='julia',andy=id==='andy',ethan=id==='ethan';
 const head=joint(body,'head',0,.711,.026);
 part(head,({add,ball,box,ring,seam,shape})=>{
   shape(skin,0,0,0,[[-.19,.079,.089,.018],[-.172,.136,.131,.016],[-.135,.184,.166,.012],[-.096,.202,.183],[-.005,.218,.193],[.09,.214,.187],[.158,.167,.149],[.189,.082,.069]]);
   ball(hair,0,.067,-.067,.238,.215,.207);
   for(const s of sides){
     ball(skin,s*.207,-.052,.012,.043,.062,.041);
     ball(blush,s*.119,-.073,.15,.031,.011,.008,-.07*s,.58*s);
     box(hair,s*.078,.058,.177,.074,.022,.022,.011,-s*.17,s*.39);
     if(ethan){
       // Rounded wire rims, bridge, temples and silvering sideburns.
       ball(0x918373,s*.194,.035,.012,.042,.086,.097);
       ring(0x442b25,s*.075,-.027,.202,.055,.007,0,s*.18);
       seam(0x442b25,[[s*.13,-.02,.191],[s*.187,-.015,.136],[s*.222,-.012,.012]],.0065);
     }else{
       ball(hair,s*.192,.071,.036,.051,.122,.103,s*.18);
       if(andy)ball(gold,s*.221,-.109,.03,.024,.024,.018);
       else{
         ring(gold,s*.224,-.117,.031,.026,.007,0,s*.68);
         ball(hair,s*.189,-.048,.086,.031,.098,.044,s*.19);
         ball(hair,s*.184,-.125,.091,.028,.044,.038,-s*.21);
         ball(hair,s*.15,.241,-.069,.113,.105,.103,-s*.16);
         ball(hair,s*.186,.231,-.1,.087,.092,.083);
       }
     }
   }
   if(ethan){
     seam(0x442b25,[[-.021,-.024,.211],[0,-.016,.211],[.021,-.024,.211]],.006);
     ball(hair,.182,.106,.04,.067,.079,.084);
     ball(hair,-.153,.131,.061,.096,.095,.105);
     ball(hair,-.015,.178,.105,.185,.091,.126,.37);
   }else if(andy){
     for(let i=0;i<9;i++){
       const a=i*2*PI/9;
       ball(hair,.154*sin(a),.177+.122*cos(a),-.178,.108,.103,.122);
     }
     ball(hair,.0,.204,-.202,.195,.17,.141);
     ball(hair,-.061,.154,.11,.164,.087,.112,.43);
     ball(hair,.13,.149,.087,.116,.075,.099,-.47);
     const band=[];
     for(let k=0;k<=18;k++){
       const a=k*PI/18;band.push([.244*cos(a),.001+.274*sin(a),-.017+.121*sin(a)]);
     }
     seam(0xe05b3b,band,.025);
   }else{
     ball(hair,-.095,.153,.1,.146,.081,.118,.38);
     ball(hair,.023,.16,.14,.067,.076,.084,.23);
     ball(hair,.135,.14,.096,.099,.084,.096,-.45);
     const star=new T.Shape();
     for(let k=0;k<10;k++){
       const a=k*PI/5,r=k%2?.024:.047;
       star[k?'lineTo':'moveTo'](sin(a)*r,cos(a)*r);
     }
     star.closePath();
     add(new T.ExtrudeGeometry(star,{depth:.014,bevelSegments:2,bevelSize:.004,bevelThickness:.004}),yellow,-.172,.115,.179,.22,-.5);
   }
   ball(nose,0,-.057,.193,.025,.024,.024);
   if(ethan)seam(0x793824,[[-.04,-.09,.181],[0,-.103,.183],[.04,-.09,.181]],.006);
   else{
     ball(0x642d23,0,-.106,.177,.048,.023,.008);
     ball(ivory,0,-.097,.184,.035,.008,.005);
   }
 });
 const eyes=joint(head,'eyes',0,-.018,.182);
 part(eyes,({ball})=>{
   for(const s of sides){
     ball(ink,s*.071,0,0,.016,.028,.01,0,s*.31);
     ball(ivory,s*.071-.004,.009,.009,.004,.005,.003);
   }
 });
 return {head,eyes};
}
function legs(root,id){
 const julia=id==='julia',andy=id==='andy',ethan=id==='ethan';
 const cloth=julia?denim:andy?khaki:charcoal;
 part(root,({ball,box,shape})=>{
   for(const s of sides){
     const x=.124*s;
     shape(cloth,x,0,0,[[.106,.094,.097],[.234,.098,.1],[.533,.108,.111],[.746,.116,.113],[.778,.112,.11],[.838,.087,.078],[.885,.074,.073]]);
     if(!ethan){
       shape(andy?0xf3c98f:0x9aa6b2,x,0,0,[[.148,.103,.102],[.16,.114,.119],[.234,.114,.117],[.245,.102,.107]]);
     }
     const sole=ethan?0x2e201c:cream,shoe=ethan?0x54382e:andy?red:0x91688d;
     box(sole,x,.024,.042,.21,.048,.326,.022);
     box(shoe,x,.081,.003,.197,.108,.241,.045);
     ball(julia?ivory:shoe,x,.077,.075,.103,.069,.129);
     if(julia)for(let i=0;i<2;i++)box(lilac,x,.129-.009*i,.07+i*.044,.106,.012,.017,.005,0,0,.23);
   }
 });
}
function flower({ball,shape,seam}){
 const z=.34;
 shape(clay,0,.962,z,[[0,.088],[.011,.099],[.158,.131],[.169,.138]]);
 shape(0xdf7548,0,1.104,z,[[0,.13],[.009,.145],[.058,.145],[.065,.135]]);
 ball(0x623a25,0,1.166,z,.129,.009,.129);
 seam(0x437136,[[0,1.16,z],[-.012,1.239,z],[.009,1.317,z]],.011);
 for(const s of sides)ball(0x58803b,s*.048,1.208,z,.074,.027,.03,s*.58);
 for(let j=0;j<7;j++){
   const a=j*PI*2/7;ball(yellow,.008+.056*cos(a),1.325+.056*sin(a),z,.044,.044,.031);
 }
 ball(0xef8821,.008,1.325,z+.03,.045,.045,.027);
}
function latte({shape,ring,ball}){
 const z=.344;
 shape(0xa7ae78,0,1.04,z,[[0,.104],[.014,.153],[.034,.161],[.037,.139],[.022,.108]]);
 shape(0x91a168,0,1.062,z,[[0,.064],[.012,.076],[.045,.103],[.091,.122],[.138,.127],[.15,.117],[.141,.103]]);
 ring(0x91a168,.125,1.152,z,.047,.012);
 shape(0xbe6b34,0,1.204,z,[[0,.107],[.002,.107]]);
 // Two overlapping foam lobes and a taper on top of the espresso.
 for(const s of sides)ball(ivory,s*.023,1.206,z,.028,.002,.047,0,-s*.57);
}
function torso(body,id,look){
 const {skin}=look,julia=id==='julia',andy=id==='andy',ethan=id==='ethan';
 part(body,({box,shape,ball,seam})=>{
   const cloth=ethan?vest:andy?sage:lilac;
   shape(skin,0,0,0,[[.359,.077,.075],[.596,.069,.073]]);
   shape(cloth,0,0,0,[[-.095,julia?.19:.244,.16],[-.079,julia?.19:.253,.17],[.16,.222,.162],[.323,.242,.147],[.419,.228,.135],[.476,.126,.107]]);
   if(ethan){
     shape(0x446564,0,0,0,[[-.121,.242,.163],[-.098,.255,.173],[-.065,.252,.171],[-.053,.244,.168]]);
     box(cream,0,.391,.122,.155,.127,.036,.016);
     box(red,0,.354,.152,.047,.119,.015,.006);
     box(red,0,.408,.154,.053,.053,.014,.006,.785);
     for(const s of sides){
       box(cream,.061*s,.441,.142,.079,.104,.034,.009,.61*s,s*.24);
       seam(0x456966,[[.121*s,.462,.096],[.096*s,.367,.144],[.04*s,.31,.163],[0,.274,.164]],.019);
     }
   }else if(andy){
     box(cream,0,.228,.146,.137,.423,.037,.014);
     for(const y of [.294,.35])box(0x293b46,0,y,.168,.131,.027,.013,.003);
     box(khaki,0,.003,.165,.132,.184,.031,.007);
     for(const s of sides){
       box(sage,s*.139,.137,.091,.213,.5,.125,.043,0,s*.488);
       box(0x496950,s*.161,.019,.16,.107,.129,.025,.009,0,s*.436);
       box(cuff,s*.118,.342,.137,.085,.171,.025,.007,-.488*s,s*.288);
     }
     for(const y of [.089,.212])ball(cream,.062,y,.17,.018,.018,.011);
   }else{
     shape(apron,0,0,0,[[-.258,.272,.204],[-.24,.277,.205],[-.092,.253,.185],[.046,.23,.178],[.155,.226,.167]]);
     box(apron,0,.226,.119,.316,.294,.112,.035);
     box(0xb35637,0,-.073,.183,.277,.158,.034,.017);
     for(const s of sides){
       seam(apron,[[s*.106,.32,.155],[s*.113,.428,.13],[s*.133,.472,.008],[s*.144,.374,-.111],[s*.141,.127,-.132]],.027);
       ball(gold,s*.11,.35,.177,.019,.019,.012);
     }
     for(let i=0;i<5;i++)ball(cream,.074+.022*sin(i*1.257),-.052+.022*cos(i*1.257),.204,.014,.014,.006);
     ball(yellow,.074,-.052,.213,.014,.014,.007);
   }
 });
 // The two-handed carries are jointed to the body so the cups stay level.
 const arms=joint(body,'arms',0,.36,0);
 part(arms,helpers=>{
   const {ball,limb}=helpers;
   for(const s of sides){
     const sleeve=ethan?cream:andy?sage:lilac;
     const upper=[.213*s,.001,0],elbow=[.298*s,-.27,ethan?.01:.044];
     const hand=[s*(ethan?.294:andy?.115:.141),ethan?-.559:andy?-.206:-.209,ethan?.052:.327];
     ball(sleeve,...upper,.099,.109,.106);
     if(julia){
       const end=[.264*s,-.145,.025];
       limb(sleeve,upper,end,.099,.102);
       limb(skin,end,elbow,.075,.083);
     }else limb(sleeve,upper,elbow,.096,.096);
     ball(julia?skin:sleeve,...elbow,.095,.095,.101);
     const r=ethan?.078:.081;
     limb(andy?sage:skin,elbow,hand,r+.008,r-.012);
     if(!julia){
       const between=t=>elbow.map((v,i)=>v+(hand[i]-v)*t);
       limb(andy?cuff:cream,between(andy?.477:.04),between(andy?.72:.349),.101,.098);
     }
     ball(skin,...hand,.077,.086,.076);
     ball(skin,hand[0]-.036*s,hand[1]+.027,hand[2]+.042,.035,.045,.03);
   }
 });
 if(!ethan){
   const prop=joint(arms,andy?'daisy':'latte',0,-1.24,0);
   part(prop,andy?flower:latte);
 }
 return arms;
}
export function neighbor(id){
 const look=looks[id];
 if(!look)throw new RangeError('Unknown resident '+id);
 const root=new T.Group();root.name=look.name;
 const body=joint(root,'body',0,.88,0);
 const arms=torso(body,id,look);
 const {head,eyes}=face(body,id,look);
 legs(root,id);
 function update(t=0){
   const u=t+look.offset;
   body.position.y=.88+.004*sin(2.3*u);
   body.rotation.x=.005*cos(2.3*u);
   head.rotation.set(.017*sin(1.7*u),.072*sin(.91*u)+.022*cos(1.83*u),.021*cos(1.34*u));
   eyes.scale.y=.067+.933*T.MathUtils.smoothstep(Math.abs((u%4.5)-2.26),.022,.112);
   arms.rotation.x=.014*sin(1.61*u);
 }
 update();
 return {root,update};
}
