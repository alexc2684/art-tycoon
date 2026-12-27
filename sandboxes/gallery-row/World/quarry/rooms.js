// All three interiors share the gallery's metre scale and forward-facing Z axis.
import * as T from 'three';
import {group,box,mesh,shadow,collapse} from '../venue.js';
import {makeRoom as inheritedGallery} from '../cove-room.js';

const works=[
 {id:'bay',title:'Last Light'},
 {id:'fruit',title:'Three Pears'},
 {id:'boat',title:'The Red Sail'}
];
const {PI,sin,cos}=Math;
const oak=0x99613b,pine=0xca9059,walnut=0x603924,teal=0x215d5b,cream=0xffeed0,brass=0xd5a253,ink=0x22323b,brick=0x94483e,slate=0x45626d;
const glow=new T.MeshBasicMaterial({color:0xffdaa1,toneMapped:false});
const cyl=(p,c,x,y,z,r,h,rx=0,rz=0)=>mesh(p,new T.CylinderGeometry(r,r,h,20),c,x,y,z,0,rx,rz);
const ball=(p,c,x,y,z,r)=>mesh(p,new T.SphereGeometry(r,16,10),c,x,y,z);
function pose(x,z,pitch=.105,distance=3.46) {
 return {x,z,pitch,distance,yaw:0,f:PI};
}
function gallery(art){
 const root=new T.Group();
 // The existing frame renderer uses small numeric keys to guard asynchronous
 // texture loads. Keep stable keys while the career simulation uses string IDs.
 const catalogue=works.map(w=>({name:w.title,artist:'Harborlight Gallery',src:art[w.id].image.src}));
 const mounted=new Map();
 const room=inheritedGallery(root,{
   state:{capacity:works.length},name:'Harborlight Gallery',streetFront:true,
   image:i=>catalogue[i].src,
   work:i=>catalogue[i]
 });
 // The street preview supplies a single lighting rig for all interiors.
 for(const n of [...root.children])if(n.isLight){
   if(n.target)root.remove(n.target);
   root.remove(n);
 }
 room.frontWall.visible=false;
 room.frames.forEach((frame,i)=>frame.set(i));
 function display(slot,work){
   const frame=room.frames[slot];
   if(!work)return frame.set(null);
   if(!mounted.has(work.id)){
     const src=window.artPack[work.asset];
     if(!src)throw Error('Missing picture for '+work.title);
     mounted.set(work.id,catalogue.push({src,name:work.title,artist:work.artist})-1);
   }
   frame.set(mounted.get(work.id));
 }
 return {...room,root,display,spawn:pose(-.75,.72,.075,3.18),update(){},focal:{x:0,y:1.91,z:-3}};
}
function panelling(p,width,paint,trim){
 box(p,paint,0,1.78,-.078,width,3.56,.15);
 box(p,trim,0,.46,.012,width,.92,.046);
 for(let i=-width/2+.06;i<width/2;i+=.44){
   box(p,trim,i,.48,.049,.055,.77,.053);
 }
 for(const [h,d,c,y] of [[.12,.15,trim,.06],[.065,.14,trim,.93],[.027,.154,brass,.973],[.14,.17,trim,3.44],[.034,.19,brass,3.35]]){
   box(p,c,0,y,.04,width,h,d);
 }
}
function stairWindow(a,paint,trim){
 // Open masonry looking out onto the same steps used for walking.
 const bottom=1.05,top=2.98;
 for(const n of [-1,1])box(a,paint,n*2.38,1.78,-.08,1.9,3.56,.15);
 box(a,paint,0,bottom/2,-.08,2.86,bottom,.15);
 box(a,paint,0,(top+3.56)/2,-.08,2.86,3.56-top,.15);
 box(a,trim,0,.47,.012,6.59,.94,.046);
 box(a,cream,0,.96,.077,6.59,.067,.156);
 for(let i=-2;i<=2;i++)box(a,cream,i*.71,2.015,.017,i%2?.036:.074,1.96,.161);
 for(let i=-1;i<=1;i++)box(a,cream,0,2.015+i*.962,.03,2.91,.069,.154);
 box(a,pine,0,1.018,.09,3.12,.085,.32);
 box(a,trim,0,3.426,.04,6.61,.14,.178);
}
function shell(id,root,p){
 const cafe=id==='cafe',paint=cafe?0xf6dac3:0xd3e1de,trim=cafe?brick:slate;
 const roof=group(root);
 panelling(group(p,0,0,-3.18),7.32,paint,trim);
 box(roof,cream,0,3.63,.08,7.38,.12,6.734);
 for(let i=-2;i<=2;i++)box(roof,cafe?oak:cream,0,3.49,i*1.4,7.25,.13,.15);
 for(const s of [-1,1]){
   const a=group(p,s*3.62,0,.08,-s*PI/2);
   if(cafe&&s<0)stairWindow(a,paint,trim);
   else panelling(a,6.6,paint,trim);
   const light=group(roof,1.94*s,0,-.64);
   cyl(light,walnut,0,3.29,0,.016,.48);
   mesh(light,new T.CylinderGeometry(.07,.29,.21,20),cafe?brick:slate,0,2.956,0);
   cyl(light,brass,0,2.848,0,.29,.021);
   ball(light,glow,0,2.84,0,.099);
 }
 box(p,walnut,0,-.062,0,7.26,.08,6.73);
 const boards=cafe?[0xd99e6b,0xdeab75,0xe6b983,0xdba377]:[0xaf754c,0xb47c51,0xc78f61,0xba8059];
 for(let i=0;i<26;i++){
   const mid=cos(i*7.81)*2.15;
   for(const [x1,x2] of [[-3.62,mid],[mid,3.62]]){
     box(p,boards[(i+(x1===mid?2:0))%4],(x1+x2)/2,-.024,-3.06+i*.254,x2-x1-.009,.048,.247);
   }
 }
 if(!cafe){
   const rug=group(p,0,0,1),w=3.61,d=2.44;
   for(const [i,c] of [walnut,brass,teal,cream,teal].entries()){
     box(rug,c,0,.002+i*.002,0,w-i*.093,.004,d-i*.093);
   }
   for(const s of [-1,1])for(let i=-4;i<=4;i++)box(rug,brass,s*(w/2-.27),.016,.087*d*i,.083,.004,.083,PI/4);
 }
 return collapse(roof);
}

function plant(p,x,y,z,scale){
 const pot=group(p,x,y,z);
 pot.scale.setScalar(scale);
 mesh(pot,new T.CylinderGeometry(.235,.177,.344,16),0xb55838,0,.172,0);
 cyl(pot,0xd97750,0,.326,0,.25,.068);
 cyl(pot,walnut,0,.363,0,.204,.012);
 for(let i=0;i<12;i++){
   const stem=group(pot,0,.365,0,i*2.4);
   stem.rotation.z=.24+.87*(i/12);
   const h=.53+.24*cos(i*4);
   cyl(stem,0x517545,0,h*.25,0,.014,h*.5);
   ball(stem,[0x417754,0x609452,0x859d50][i%3],0,h*.68,0,1).scale.set(.095,h*.39,.053);
 }
}
function mug(p,x,y,z,color,turn=0){
 const g=group(p,x,y,z,turn);
 mesh(g,new T.CylinderGeometry(.086,.067,.15,18),color,0,.075,0);
 cyl(g,0x543222,0,.151,0,.071,.004);
 mesh(g,new T.TorusGeometry(.048,.014,7,14),color,.084,.079,0);
}
function espresso(p,x,y,z){
 const g=group(p,x,y,z);
 const chrome=0xd3d5c5;
 box(g,ink,0,.052,0,1.27,.105,.59);
 box(g,brick,0,.366,-.17,1.25,.607,.26);
 box(g,chrome,0,.116,.131,1.15,.035,.31);
 box(g,brick,0,.614,.03,1.31,.258,.576);
 box(g,brass,0,.732,.04,1.344,.038,.594);
 for(const side of [-1,1]){
   const u=side*.273;
   cyl(g,chrome,u,.454,.175,.109,.087);
   cyl(g,walnut,u+.115*side,.43,.207,.032,.249,0,PI/2);
   cyl(g,ink,u,.621,.333,.087,.062,PI/2);
   cyl(g,cream,u,.621,.367,.066,.013,PI/2);
   box(g,ink,u,.635,.376,.012,.063,.008,0,0,side*.45);
   mug(g,u,.134,.164,cream,side<0?PI:0);
 }
 for(let i=0;i<4;i++)mug(g,-.46+i*.29,.751,.03,i===0?teal:cream,.24);
}
function pastryCase(p,x,y,z){
 const g=group(p,x,y,z),width=1.39;
 for(const s of [-1,1])for(const v of [-1,1])box(g,brass,.66*s,.315,v*.246,.029,.63,.031);
 // Open front with two trays and a little brass rail.
 for(let i=0;i<2;i++){
   const h=.032+.274*i;
   box(g,oak,0,h,0,width,.052,.562);
   box(g,cream,0,h+.035,0,1.29,.022,.479);
   box(g,brass,0,h+.036,.267,width,.022,.029);
   for(let k=-1;k<=1;k++){
     const roll=group(g,k*.403,h+.106,0,k*.18);
     ball(roll,0xd38139,0,0,0,1).scale.set(.16,.087,.135);
     if(i===0){
       for(const v of [-1,0,1])ball(roll,0xf1b85d,v*.073,.057,.034,1).scale.set(.018,.033,.086);
     }else{
       mesh(roll,new T.TorusGeometry(.079,.049,8,18),k===0?0xf2c0a1:0x6d392a,0,.044,0,0,PI/2);
     }
   }
 }
 box(g,brass,0,.613,0,width,.034,.55);
 box(g,cream,0,.635,0,width+.02,.024,.556);
}
function cafeTable(p,x,z){
 const g=group(p,x,0,z);
 shadow(g,0,0,1.55,1.44,.41);
 cyl(g,ink,0,.059,0,.307,.075);
 cyl(g,ink,0,.382,0,.073,.72);
 cyl(g,brass,0,.678,0,.175,.088);
 cyl(g,oak,0,.75,0,.535,.097);
 cyl(g,pine,0,.808,0,.538,.027);
 mug(g,-.18,.823,-.14,cream,PI-.24);
 plant(g,.125,.824,.185,.32);
 for(const s of [-1,1]){
   const stool=group(g,0,0,s*.793);
   shadow(stool,0,0,.87,.81,.37);
   for(let i=0;i<4;i++){
     const leg=group(stool,0,0,0,.785+i*PI/2);
     cyl(leg,walnut,.179,.228,0,.03,.461,0,.14);
   }
   cyl(stool,oak,0,.455,0,.276,.062);
   cyl(stool,brick,0,.506,0,.271,.062);
 }
}
function coffee(p,obstacles){
 // Julia's work aisle stays clear between the back bar and the pastry counter.
 const bar=group(p,-.07,0,-.974);
 shadow(bar,0,0,6.11,1.75,.54);
 box(bar,walnut,0,.45,0,4.97,.86,.74);
 box(bar,teal,0,.45,.375,4.96,.71,.046);
 for(let i=-13;i<=13;i++)box(bar,0x356760,i*.185,.45,.401,.034,.705,.028);
 box(bar,brass,0,.116,.407,4.93,.028,.035);
 box(bar,oak,0,.86,0,5.09,.11,.88);
 box(bar,pine,0,.922,0,5.09,.028,.886);
 pastryCase(bar,1.776,.936,.064);
 mug(bar,-.352,.936,.118,cream,PI);
 mug(bar,-.682,.936,.05,0xe8ac59,.16);
 const back=group(p,-.02,0,-2.772);
 box(back,teal,0,.445,0,5.69,.89,.616);
 box(back,pine,0,.914,0,5.8,.073,.698);
 espresso(back,-1.685,.951,.02);
 for(const x of [-1.71,1.719]){
   box(back,oak,x,2.28,-.148,1.92,.07,.309);
   for(const n of [-1,1])box(back,walnut,x+.669*n,2.16,-.229,.061,.201,.146);
 }
 for(let i=0;i<4;i++){
   const x=-2.378+i*.422;
   cyl(back,[cream,brick,teal,cream][i],x,2.484,-.143,.121,.338);
   cyl(back,brass,x,2.657,-.143,.126,.042);
 }
 for(let i=0;i<5;i++)mug(back,1.03+i*.33,2.315,-.138,i%2?cream:teal);
 plant(back,2.276,.951,-.01,.815);
 cafeTable(p,2.53,1.403);
 obstacles.push({x:-.07,z:-1.97,w:5.09,d:2.88},{x:2.53,z:1.403,w:1.11,d:2.22});
 return {x:.58,z:-1.79,turn:-.31};
}
function bankersLamp(p,x,y,z){
 const g=group(p,x,y,z,.215);
 cyl(g,brass,0,.026,0,.153,.052);
 cyl(g,walnut,0,.065,0,.115,.035);
 cyl(g,brass,0,.234,0,.019,.331);
 box(g,brass,0,.398,0,.506,.027,.029);
 for(const s of [-1,1]){
   cyl(g,brass,s*.244,.444,0,.014,.114);
   ball(g,brass,s*.244,.503,0,.033);
 }
 ball(g,0x176549,0,.498,0,1).scale.set(.244,.136,.131);
 box(g,0x176549,0,.463,0,.441,.114,.245);
 box(g,glow,0,.402,0,.412,.015,.219);
 cyl(g,brass,.165,.333,0,.005,.169);
 ball(g,brass,.165,.249,0,.015);
}
function files(p,x,z){
 const g=group(p,x,0,z);
 box(g,walnut,0,.979,0,1.877,1.957,.627);
 box(g,oak,0,1.958,0,1.96,.081,.683);
 for(const s of [-1,1])for(let i=0;i<4;i++){
   const drawer=group(g,s*.454,.292+i*.466,.344);
   box(drawer,slate,0,0,0,.876,.43,.08);
   box(drawer,brass,0,.068,.061,.282,.115,.034);
   box(drawer,cream,0,.068,.078,.227,.079,.008);
   box(drawer,brass,0,-.058,.082,.219,.026,.096);
 }
 for(let i=0;i<5;i++){
   const h=.474+cos(i*3)*.029,u=-.761+i*.178;
   box(g,[brick,teal,teal,brass,slate][i],u,2+h/2,0,.159,h,.381);
   box(g,cream,u,2.299,.198,.096,.15,.014);
   cyl(g,ink,u,2.09,.192,.023,.021,PI/2);
 }
 plant(g,.54,2,0,.535);
}
function wallClock(p,x,y,z){
 const clock=group(p,x,y,z);
 cyl(clock,walnut,0,0,0,.411,.098,PI/2);
 cyl(clock,brass,0,0,.045,.378,.032,PI/2);
 cyl(clock,cream,0,0,.065,.343,.017,PI/2);
 for(let i=0;i<12;i++){
   const tick=group(clock);
   tick.rotation.z=i*PI/6;
   box(tick,walnut,0,.286,.077,.017,.052,.013);
 }
 for(const [a,h] of [[PI/3,.17],[-PI/3,.242]]){
   const hand=group(clock);
   hand.rotation.z=a;
   box(hand,ink,0,h/2,.084,.025,h,.015);
 }
 ball(clock,brass,0,0,.102,.033);
}
function insurance(p,obstacles){
 const desk=group(p,-.055,0,-.961);
 shadow(desk,0,0,4.762,1.681,.51);
 for(const s of [-1,1]){
   const leg=group(desk,1.214*s,0,0);
   box(leg,walnut,0,.428,0,.746,.814,.782);
   box(leg,oak,0,.117,0,.792,.094,.827);
   for(let i=0;i<3;i++){
     box(leg,oak,0,.277+.21*i,.396,.651,.177,.05);
     box(leg,brass,0,.277+.21*i,.442,.139,.034,.073);
   }
 }
 box(desk,walnut,0,.54,-.042,1.798,.565,.083);
 box(desk,oak,0,.857,0,3.366,.103,.994);
 box(desk,brass,0,.811,.491,3.296,.022,.021);
 bankersLamp(desk,-1.28,.909,.057);
 box(desk,0x2b5345,-.224,.918,0,1.177,.017,.661);
 const folder=group(desk,-.178,.928,.011,-.119);
 box(folder,0xdf9952,0,0,0,.683,.013,.457);
 box(folder,cream,.034,.015,0,.528,.018,.417);
 box(folder,ink,.128,.032,-.044,.311,.014,.023,.417);
 cyl(desk,slate,1.313,1.012,-.101,.092,.208);
 for(let i=-1;i<=1;i++)cyl(desk,i===0?ink:brass,1.313+i*.044,1.167,-.101,.011,.254,0,-i*.16);
 for(let i=0;i<3;i++)box(desk,i===1?cream:0x8f4432,.858,.944+.072*i,.083,.438,.072,.466,i*.093);
 files(p,2.21,-2.765);
 wallClock(p,.312,2.533,-3.059);
 const stand=group(p,-2.607,0,-2.243);
 shadow(stand,0,0,1.483,1.24,.54);
 plant(stand,0,0,0,1.764);
 obstacles.push({x:-.055,z:-1.92,w:3.383,d:2.918},{x:2.21,z:-2.765,w:1.931,d:.707},{x:-2.607,z:-2.243,w:1.102,d:1.058});
 return {x:-.58,z:-1.76,turn:.31};
}
export function makeRoom(id,art){
 if(id==='gallery')return gallery(art);
 const root=new T.Group(),fixed=group(root),obstacles=[];
 const roof=shell(id,root,fixed);
 const build={cafe:coffee,insurance}[id];
 const npc=build(fixed,obstacles);
 collapse(fixed);
 return {root,roof,npc,spawn:pose(id==='cafe'?-.66:.66,1.06,.068,3.45),
   bounds:{minX:-3.52,maxX:3.52,minZ:-3.02,maxZ:3.17},obstacles,
   focal:{x:npc.x,y:1.67,z:npc.z},
   update(){}
 };
}
