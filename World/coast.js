import * as T from 'three';
import {group,mesh,box,plane,material,lettering,shadow,collapse,basic} from './venue.js';

// A small, deliberately walkable town map.  The roads stay open between the
// buildings; the collision list describes only the solid architecture.
const PI=Math.PI;
const palettes={
  haven:{ground:0xc8c1a5,road:0x596064,sidewalk:0xd9cdb0,wall:[0xf3d5ac,0xb9d5d0,0xe8b78f,0xd7c3e8],trim:0x4c6f70,roof:0x4b4543,door:[0x285b55,0xb4463b,0xd28b34],water:0x4d9eaa,sky:0xaed3d5},
  boston:{ground:0x9d9387,road:0x454b53,sidewalk:0xbab5aa,wall:[0xa85d46,0x91604e,0xc3845a,0x7d4e49],trim:0x332d2f,roof:0x403d42,door:[0x37576a,0x9a4639,0x6b583e],water:0x567c91,sky:0xb3c4cf},
  chicago:{ground:0x888d91,road:0x3f484e,sidewalk:0xb5b9b7,wall:[0xa87a5d,0x7d8588,0xc49e69,0x6f777e],trim:0x243743,roof:0x2d3e49,door:[0x2a5968,0xb85a38,0x927044],water:0x477e91,sky:0xb7ccd4},
  nyc:{ground:0x777a80,road:0x353a42,sidewalk:0xaaa9a5,wall:[0x9e4d42,0x6e5360,0xbd7354,0x67636b],trim:0x202c35,roof:0x33343a,door:[0x3e6471,0xb95b35,0x8d7a49],water:0x4c8290,sky:0xaebdca},
};

const roofGeo=new T.ConeGeometry(1,1,4), treeGeo=new T.IcosahedronGeometry(1,1);
function pick(city,season){let p=palettes[city]||palettes.haven; if(season===3){p={...p,wall:p.wall.map(c=>new T.Color(c).lerp(new T.Color(0xd7dde0),.28).getHex()),ground:0xbec4c5,sky:0xcbd9dc};} return p;}
function mat(c,r=.84,m=.02){return material(c,r,m)}
function shrub(parent,x,z,c,scale=1){
 const g=group(parent,x,0,z);
 box(g,0x975335,0,.27,0,.88,.43,.38);
 for(let i=-3;i<=3;i++){
   const y=.56+.045*Math.cos(i*7);
   const a=mesh(g,treeGeo,i%2?0x417652:0x7e9646,i*.112,y,0);a.scale.set(.17,.26,.16);
   const fl=mesh(g,treeGeo,[0xfe994c,0xffefba,0xd75244][(i+3)%3],i*.108,y+.18,.072);
   fl.scale.setScalar(.115);
 }
 g.scale.setScalar(scale);return g;
}
function lamp(root,x,z,p){const g=group(root,x,0,z);box(g,p.trim,0,1.35,0,.065,2.7,.065);mesh(g,new T.SphereGeometry(.12,10,6),0xffe8a4,0,2.72,0);box(g,p.trim,0,2.56,0,.33,.055,.33);return {root:g,obstacle:{x,z,w:.3,d:.3}}}
function tree(root,x,z,p,season){const g=group(root,x,0,z);box(g,0x6b4631,0,1.45,0,.27,2.9,.25);const c=season===2?[0xc9753d,0xd59646,0xa8573d][Math.floor(Math.abs(x+z))%3]:season===3?0xc8d3d2:0x527c58;for(const [dx,dy,dz,s] of [[-.4,3.0,0,1],[.38,3.18,.1,.9],[0,3.55,-.05,1.1]]){const a=mesh(g,treeGeo,c,dx,dy,dz);a.scale.set(.72*s,.58*s,.72*s)}return {root:g,obstacle:{x,z,w:1.45,d:1.45}}}
function building(root,x,z,w,d,h,p,style=0,label='',doorColor,face=0){
  const g=group(root,x,0,z,face),wall=mat(p.wall[style%p.wall.length]),trim=mat(p.trim),roof=mat(p.roof),door=mat(doorColor||p.door[style%p.door.length]);
  const cream=0xfff1d7,front=d/2,shop=/Gallery|Coffee|Grocery/.test(label);
  box(g,wall,0,h/2,0,w,h,d);
  for(let i=.2;i<h;i+=.2){
    box(g,wall,0,i,front+.014,w,.025,.025);
    for(const side of [-1,1])box(g,wall,side*(w*.5+.01),i,0,.035,.024,d);
  }
  for(const side of [-1,1]){
   box(g,cream,side*(w/2-.07),h/2,front+.03,.12,h,.135);
   box(g,cream,side*(w/2-.07),h/2,-front-.02,.12,h,.14);
  }
  box(g,cream,0,h+.08,0,w+.22,.16,d+.16);
  const r=mesh(g,roofGeo,roof,0,h+.66,0,PI/4);r.scale.set((w+.59)/1.414,1.26,(d+.63)/1.414);
  box(g,0x984931,-w*.31,h+.73,-.2,.42,1.35,.49);box(g,0x663f36,-w*.31,h+1.42,-.2,.5,.13,.58);
  box(g,cream,0,1.2,front+.067,1.12,2.38,.16);box(g,door,0,1.15,front+.168,.94,2.3,.07);
  box(g,0x497078,0,1.65,front+.21,.66,.865,.041);box(g,cream,0,1.65,front+.237,.68,.04,.016);
  box(g,0xe4ad56,.29,1.01,front+.255,.06,.15,.08);box(g,0xc4a377,0,.12,front+.34,1.46,.18,.54);
  const shade=label.includes('Coffee')?0xd3743b:label.includes('Grocery')?0x418361:0xbb4636;
  for(const side of [-1,1]){
   const pos=side*w*.294;
   const pane=group(g,pos,1.54,front+.091);
   box(pane,cream,0,0,0,1.2,1.69,.14);box(pane,0x385564,0,0,.074,1.03,1.49,.05);
   for(let k=-1;k<=1;k++)box(pane,cream,0,k*.48,.115,1.04,.036,.04);
   box(pane,cream,0,0,.12,.04,1.49,.04);box(pane,cream,0,-.82,.11,1.32,.073,.28);
   if(shop){
    for(let j=-1;j<=1;j++)box(pane,[0xf1ba53,0x8eb6ae,0xed7851][j+1],j*.26,-.62,.14,.21,.18+.08*Math.cos(j*3),.036);
   }
   for(const k of [-1,1]){
    const win=group(g,(w/2+.019)*k,1.79,side*d*.233,k*PI/2);
    box(win,cream,0,0,0,.96,1.44,.073);box(win,0x607e81,0,0,.045,.81,1.28,.044);
    box(win,cream,0,0,.092,.8,.04,.03);box(win,cream,0,0,.092,.04,1.28,.03);
    box(win,cream,0,-.72,.088,1.1,.08,.18);
   }
   if(!shop)for(const k of [-1,1])box(g,trim,pos+.68*k,1.55,front+.17,.13,1.43,.09);
  }
  if(shop){
   for(let j=-8;j<=8;j++){
     const color=j%2===0?shade:cream;
     box(g,color,j*.248,2.69,front+.6,.251,.062,1.25,0,.32);
     box(g,color,j*.248,2.39,front+1.18,.251,.241,.072);
   }
   box(g,trim,0,3.27,front+.123,3.86,.557,.14);
   lettering(g,0,3.27,front+.208,3.83,.53,label,{back:'#163b36',color:'#ffecc6',type:'Georgia',size:1.07});
   const blade=group(g,w*.437,2.9,front+.8,PI/2);
   box(blade,0x302921,0,.52,0,1.74,.072,.069);
   for(const side of [-1,1]){
    const post=group(blade,-.46,0,side*.042,side>0?0:PI);
    lettering(post,0,0,.029,1.4,.715,label.includes('Coffee')?'COFFEE':label.includes('Grocery')?'GROCERY':'GALLERY',{back:'#bb4128',type:'Arial',size:.68});
   }
  }else if(label){
   lettering(g,0,2.75,front+.16,2.83,.4,label,{back:'#274039',color:'#fff2cf',type:'Georgia',size:.95});
  }
  shadow(g,0,d/2+.5,w*1.2,1.1,.25);
  const dx=Math.sin(face)*d/2,dz=Math.cos(face)*d/2;
  const worldX=Math.abs(Math.sin(face))*d+Math.abs(Math.cos(face))*w;
  const worldZ=Math.abs(Math.cos(face))*d+Math.abs(Math.sin(face))*w;
  // Leave a real, radius-safe opening at the inward-facing door.
  return {root:g,door:{x:x+dx+.47*Math.sin(face),z:z+dz+.47*Math.cos(face)},obstacle:{x,z,w:worldX,d:worldZ}};
}
function fence(root,x,z,w,p){for(let i=-Math.floor(w/2);i<=Math.floor(w/2);i++){box(root,p.trim,x+i,0.48,z,.07,.96,.07);if(i<Math.floor(w/2))box(root,p.trim,x+i+.5,.42,z,.95,.06,.06,0,.18)} }
function boat(root,x,z,p,scale=1){const g=group(root,x,.18,z);box(g,0x69452e,0,.17,0,1.8*scale,.27,.62*scale);const mast=box(g,p.trim,0,1.28,0,.045,2.25,.045);const sail=plane(g,0xf3e6c9,.31,1.38,.01,.66,1.02,PI/2,0);return {root:g,mast,sail,baseY:.18}}
function lighthouse(root,x,z,p){const g=group(root,x,0,z);mesh(g,new T.CylinderGeometry(.72,.92,4.5,10),0xe8dfc5,0,2.25,0);box(g,p.trim,0,1.12,0,1.02,.16,1.02);mesh(g,new T.CylinderGeometry(.83,.83,.18,10),p.trim,0,4.58,0);mesh(g,new T.CylinderGeometry(.4,.52,.9,8),0x9bc7c5,0,5.03,0);mesh(g,new T.ConeGeometry(.55,.42,8),0xc3583d,0,5.68,0);return g}

export function coastRoom(city='haven',season=1,residents){
  const homes=(residents||[{name:'Nia'},{name:'Lenny'},{name:'Owen'}]).map(p=>p.name+'’s house');
  const homeName=city==='haven'?'Your cottage':'Your apartment';
  const p={...pick(city,season)},root=new T.Group();root.name=city==='haven'?'Alder Cove coastal town':city+' exterior';
  const staticRoot=group(root),dynamic=group(root),obstacles=[];
  if(city==='haven'){p.road=0xbda487;p.ground=season===3?0xdce6e0:0x93ac69;p.sidewalk=0xe8d2ae;}
  // Broad road, sidewalks, and a grassy verge make every door reachable.
  plane(staticRoot,mat(p.ground),0,0,0,38,34,0,-PI/2);
  box(staticRoot,mat(p.road),0,.02,0,7.2,.08,33);
  box(staticRoot,mat(p.sidewalk),-5.15,.03,0,2.6,.1,33);box(staticRoot,mat(p.sidewalk),5.15,.03,0,2.6,.1,33);
  for(let z=-15;z<=15;z+=2){box(staticRoot,mat(p.ground),-5.15,.09,z,2.4,.03,.025);box(staticRoot,mat(p.ground),5.15,.09,z,2.4,.03,.025)}
  if(city!=='haven')for(let z=-14;z<=14;z+=4){box(staticRoot,0xf0d98b,-.25,.07,z,.95,.025,.11);box(staticRoot,0xf0d98b,.95,.07,z,.95,.025,.11)}
  for(const z of [-12,-1,6,12]){obstacles.push(lamp(staticRoot,-6.18,z,p).obstacle);obstacles.push(lamp(staticRoot,6.18,z,p).obstacle)}
  // A town block with one open door per target.  The rear half of each lot is solid.
  const places=[
    ['gallery','Gallery',-9,4,4.3,3.2,3.7,0,PI/2],['cafe','Half Moon Coffee',-9,-3,4.3,3.2,3.6,1,PI/2],['grocery','Lucky Pear Grocery',9,1,4.3,3.2,3.6,2,-PI/2],
    ['home',homeName,9,8,4.0,3.0,3.1,3,-PI/2],['house0',homes[0],-9,-10,4.1,3.1,3.2,2,PI/2],['house1',homes[1],9,-4.15,4.2,3.0,3.2,0,-PI/2],['house2',homes[2],9,-9,4.1,3.1,3.2,1,-PI/2]
  ];
  const doors={};
  for(const [key,label,x,z,w,d,h,style,face] of places){const b=building(staticRoot,x,z,w,d,h,p,style,label,undefined,face);obstacles.push(b.obstacle);doors[key]=b.door;
    // Low porch rails sit beside the inward-facing doorway, leaving its approach clear.
    const sideX=Math.cos(face),sideZ=-Math.sin(face);
    for(const s of [-1,1]){const px=b.door.x+sideX*s*.72,pz=b.door.z+sideZ*s*.72;box(staticRoot,mat(p.trim),px,.42,pz,.07,.84,.07);box(staticRoot,mat(p.trim),px,.78,pz,.7,.06,.06)}
    shrub(staticRoot,b.door.x+sideX*1.05,b.door.z+sideZ*1.05,p.wall[(style+1)%p.wall.length],.78);shrub(staticRoot,b.door.x-sideX*1.05,b.door.z-sideZ*1.05,p.wall[(style+2)%p.wall.length],.72);
  }
  // Haven gets the storybook harbor; other cities retain the same walkable map
  // but read as distinct urban silhouettes.
  // The harbor extends beyond the end of the high street.
  box(staticRoot,p.water,0,-.26,-44,104,.31,55);
  for(let i=0;i<125;i++){
    const x=Math.sin(i*124.81)*33,z=-18-((i*2.73)%40);
    box(staticRoot,i%4?0x8dbdbb:0xf8e4be,x,-.087,z,.45+(i%7)*.34,.023,.085);
  }
  for(let i=0;i<29;i++){
    const hill=mesh(staticRoot,treeGeo,i%2?0x608a78:0x719286,-55+i*4,0,-57-6*Math.cos(i));
    hill.scale.set(6.8,3.2+Math.cos(i*5)*1.7,6.9)
  }
  for(let i=0;i<6;i++){
    const cloud=group(staticRoot,-34+13*i,7+Math.sin(i*2)*1.7,-34-5*Math.sin(i));
    for(let j=0;j<4;j++)mesh(cloud,treeGeo,0xffefd6,-2+j*1.7,Math.cos(j*4)*.34,0).scale.set(2.4,.65+.35*Math.sin(j),1.35)
  }
  for(const [x,z] of [[-7,-19],[-3,-23],[8,-25],[3,-32]])boat(dynamic,x,z,p,1.65);
  const land=mesh(staticRoot,treeGeo,0x6b826b,.7,-.3,-29);land.scale.set(5.8,1.62,3.7);
  if(city==='haven'){
    const tower=group(staticRoot,.7,1.18,-29);tower.scale.setScalar(1.68);
    lighthouse(tower,0,0,p);
    for(const y of [1.42,3.45])mesh(tower,new T.CylinderGeometry(.899-y*.038,.934-y*.04,.41,18),0xc94429,0,y,0);
    mesh(tower,new T.CylinderGeometry(.44,.44,.46,16),basic(0xffed85),0,5.04,0);
    for(const y of [2.22,3.96])box(tower,0x324643,0,y,.84,.25,.43,.07);
  }else{
    for(let j=-13;j<=13;j++){
     const high=city==='nyc'?17:city==='boston'?7:12;
     const height=4+Math.abs(Math.sin(13.21*j+6))*high;
     const X=j*2.43,Z=-27-7*Math.cos(j*12.94);
     box(staticRoot,p.wall[Math.abs(j)%4],X,height/2,Z,2.41,height,3);
     if(city==='nyc'&&j%3===0)box(staticRoot,p.trim,X,height+1.2,Z,.1,2.4,.1);
     for(let y=1;y<height-.62;y+=1.4)box(staticRoot,0x527082,X,y,Z+1.53,1.97,.66,.08);
    }
  }
  for(const side of [-1,1])for(const z of [9.7,2.6,-.78,-6.5,-11.8]){
    const x=4.3*side;obstacles.push(tree(staticRoot,x,z,p,season).obstacle);
    const crown=group(staticRoot,x,3.47,z);
    for(let i=0;i<8;i++){
      const a=mesh(crown,treeGeo,[0xeeb9a2,0x7ca454,0xc46928,0xfaf2e3][season],Math.sin(2.4*i)*.84,Math.sin(i)*.33,Math.cos(2.4*i)*.83);a.scale.set(.71,.73,.68)
    }
  }
  for(const z of [-8.2,1.5,10.3]){
    for(let i=-10;i<=10;i++){
     const x=i*.42,y=5.21-.97*Math.cos(x*.364);
     box(staticRoot,0x4b3b31,x,y,z,.465,.019,.026,0,0,.32*Math.sin(x*.36));
     mesh(staticRoot,new T.ConeGeometry(.185,.32,3),[0xd4593d,0xf4c34f,0x256c62,0xfff0cd][(i+10)%4],x,y-.15,z,0,0,PI);
    }
    for(const sign of [-1,1])box(staticRoot,0x655141,sign*4.34,2.59,z,.072,5.2,.072);
  }
  for(let k=0;k<18;k++)box(staticRoot,0xad8863,-.5,.085,-16+k*.15,8,.07,.14);
  const oceanX=15.2;box(staticRoot,mat(p.water,.58),oceanX,.0,4,4.8,.05,22);obstacles.push({x:oceanX,z:4,w:4.8,d:22});
  for(let z=-5;z<14;z+=1.8){const wave=mesh(dynamic,new T.TorusGeometry(.6,.018,5,12,PI),0xb8e0db,oceanX-.7,0.09,z,PI/2);wave.scale.x=1.7}
  for(let x=10.5;x<15;x+=1.3)box(staticRoot,0x765033,x,.12,4,.12,.25,17);
  box(staticRoot,0x765033,12.7,.18,4,.32,.28,17);for(let z=-4;z<13;z+=2)box(staticRoot,0x765033,12.7,.54,z,.08,.72,.08);
  lighthouse(staticRoot,16.2,12,p);boat(dynamic,13.6,1,p,.8);boat(dynamic,14.4,8,p,.62);
  if(city==='haven'){for(const [x,z] of [[-13,-10],[-14,-5],[-13,1],[-13,8]]){const t=tree(staticRoot,x,z,p,season);obstacles.push(t.obstacle)}for(const [x,z] of [[-13,-1],[-13,5],[-11,-11]])shrub(staticRoot,x,z,0xd18a91,.8);}
  if(city==='boston'){for(const [x,z,h] of [[-14,-9,7],[-13,-1,9],[-14,8,6],[14,-8,8]]){const b=building(staticRoot,x,z,3.8,3.6,h,p,1,'',undefined,x<0?PI/2:-PI/2);obstacles.push(b.obstacle)}for(const z of [-10,-2,6]){const t=tree(staticRoot,-14,z,p,season);obstacles.push(t.obstacle)}}
  if(city==='chicago'){for(const [x,z,h] of [[-14,-10,12],[-14,1,15],[-14,11,10],[14,-9,13],[14,8,16]]){box(staticRoot,mat(p.wall[1]),x,h/2,z,3.8,h,3.8);for(let y=2;y<h;y+=2)for(let i=-1;i<=1;i++)box(staticRoot,0x8ab3bd,x+i, y,z-1.93,.42,.72,.05)}box(staticRoot,mat(p.trim),-11,.12,0,.18,.18,29)}
  if(city==='nyc'){for(const [x,z,h] of [[-14,-11,15],[-14,2,19],[-14,12,12],[14,-9,18],[14,8,16]]){box(staticRoot,mat(p.wall[0]),x,h/2,z,3.8,h,3.8);for(let y=2;y<h;y+=2.2)for(let i=-1;i<=1;i++)box(staticRoot,0xf1c57a,x+i,y,z-1.94,.37,.63,.05)}mesh(staticRoot,new T.ConeGeometry(1.2,5,4),0xd7a54f,-14,21,2)}
  // Fair tent and ferry/station sit at the ends of the street, outside the doors.
  const fair=group(staticRoot,-9,0,13);box(fair,0xe9d2a9,0,.08,0,5.4,.14,3.6);for(const x of [-2.5,2.5])box(fair,p.trim,x,1.45,0,.12,2.8,.12);mesh(fair,new T.ConeGeometry(3.3,1.25,4),p.wall[2],0,3.05,0,PI/4);lettering(fair,0,2.28,-1.83,3.9,.36,city==='haven'?'ALDER COVE FAIR':'WEEKEND ART FAIR',{back:null,color:'#fff0cf',type:'Arial',size:.8});
  const travel=group(staticRoot,-4,0,-14);box(travel,mat(p.trim),0,.7,0,5.3,1.4,1.7);box(travel,mat(p.wall[1]),0,2.05,0,5.5,1.1,1.8);lettering(travel,0,2.14,.94,4.3,.42,city==='haven'?'FERRY · RAIL':'UNION TERMINAL',{back:'#234e4a',color:'#fff0d0',type:'Arial',size:.84});
  obstacles.push({x:-4,z:-14,w:5.5,d:1.8});
  for(let j=-1;j<=1;j++)for(const m of [-1,1]){
    const treeX=m*(5+j*.47);
    shrub(staticRoot,treeX,10.6+j*.37,0xc6523f,.98);
  }
  // Keep static geometry cheap while leaving boats and waves available to animate.
  collapse(staticRoot);
  const targets=[
    {key:'gallery',label:'Gallery',go:'go:gallery',x:doors.gallery.x,y:1.05,z:doors.gallery.z,w:1.05,h:2.1,d:.3,stop:1.35},
    {key:'cafe',label:'Half Moon Coffee',go:'go:cafe',x:doors.cafe.x,y:1.05,z:doors.cafe.z,w:1.05,h:2.1,d:.3,stop:1.35},
    {key:'grocery',label:'Lucky Pear Grocery',go:'go:grocery',x:doors.grocery.x,y:1.05,z:doors.grocery.z,w:1.05,h:2.1,d:.3,stop:1.35},
    {key:'home',label:homeName,go:'go:home',x:doors.home.x,y:1.05,z:doors.home.z,w:1.05,h:2.1,d:.3,stop:1.35},
    {key:'house0',label:homes[0],go:'go:house0',x:doors.house0.x,y:1.05,z:doors.house0.z,w:1.05,h:2.1,d:.3,stop:1.35},
    {key:'house1',label:homes[1],go:'go:house1',x:doors.house1.x,y:1.05,z:doors.house1.z,w:1.05,h:2.1,d:.3,stop:1.35},
    {key:'house2',label:homes[2],go:'go:house2',x:doors.house2.x,y:1.05,z:doors.house2.z,w:1.05,h:2.1,d:.3,stop:1.35},
    {key:'fair',label:'Weekend art fair',go:'go:fair',x:-9,y:.8,z:11.1,w:4.8,h:2.6,d:.45,stop:2.2},
    {key:'travel',label:city==='haven'?'Ferry and rail':'Train station',go:'travel',x:-2.4,y:1.1,z:-12.52,w:4.3,h:2.1,d:.45,stop:2.5}
  ];
  const collision={bounds:{minX:-17.5,maxX:17.5,minZ:-16.5,maxZ:16.5},obstacles};
  return {root,spawn:{x:0,z:10.8},guestSpots:[{x:-2.3,z:8.1,heading:PI},{x:2.1,z:8.1,heading:PI},{x:0,z:5.6,heading:0}],targets,collision,update(time,dt){dynamic.children.forEach((o,i)=>{if(o.userData.baseY===undefined)o.userData.baseY=o.position.y;o.position.y=o.userData.baseY+Math.sin(time*1.25+i)*.035});}}
}
