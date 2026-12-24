import * as T from 'three';
import {group,mesh,box,collapse,material,lettering,basic,texture,texMat,shadow,plane} from './venue.js';

// The two stores borrow the gallery's street windows, lighting and roof.
const PI=Math.PI,oak=0xac6c3d,nut=0x653920,paper=0xffeaca,ink=0x1c3634,
      leaf=0x427750,red=0xbd4125,gold=0xecac35,moss=0x9cba67,sky=0x73adc1;
const ball=new T.SphereGeometry(1,12,8),cylinder=new T.CylinderGeometry(1,1,1,20);
function round(p,c,x,y,z,r,h,d=r){
  const obj=mesh(p,cylinder,c,x,y,z);obj.scale.set(r,h,d);return obj;
}
function oval(p,c,x,y,z,w,h,d,angle=0){
  const obj=mesh(p,ball,c,x,y,z,0,0,angle);obj.scale.set(w,h,d);return obj;
}
function cup(p,x,y,z){
  round(p,paper,x,y+.1,z,.112,.18);
  round(p,0x48241c,x,y+.193,z,.095,.008);
  round(p,paper,x,y+.01,z,.174,.024);
  mesh(p,new T.TorusGeometry(.059,.015,6,12),paper,x+.112,y+.106,z);
}
function basket(p,x,z,kind){
  const fruit=[red,gold,moss,0xe07923][kind];
  const g=group(p,x,0,z);
  box(g,nut,0,.48,0,1.28,.82,1.03);
  for(let side of [-1,1]){
    box(g,oak,side*.65,.85,0,.065,.44,1.09);
    for(let j=0;j<4;j++)box(g,oak,0,.22+.22*j,side*.525,1.29,.17,.065);
  }
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    const u=i*.246,v=j*.29,h=1.02+.05*Math.cos(i*2+j);
    oval(g,fruit,u,h,v,.128,.143,.133);
    if(kind===2)oval(g,fruit,u+.01,h+.092,v,.088,.126,.081,.12);
    if((i+j)%2===0)oval(g,leaf,u+.038,h+(kind===2?.21:.141),v,.076,.029,.035,.55);
  }
  lettering(g,0,.73,.57,.77,.32,['APPLES','LEMONS','PEARS','ORANGES'][kind],{back:'#fff2cf',color:'#20352d',type:'Arial',size:.83});
}
function pantry(g,x,z,cafe){
  const side=group(g,x,0,z);
  box(side,nut,0,1.63,0,3.48,3.26,.115);
  for(const edge of [-1,1])box(side,oak,edge*1.7,1.63,.18,.12,3.26,.51);
  for(let j=0;j<5;j++){
    const y=.42+j*.66;
    box(side,oak,0,y,.21,3.45,.085,.54);
    if(j===4)break;
    for(let i=0;i<10;i++){
      const dx=-1.42+i*.315,dy=y+.04;
      const c=(cafe?[paper,nut,red,leaf,gold]:[sky,red,gold,leaf,paper])[(j+Math.floor(i/3))%5];
      if(j%2===0){
        round(side,c,dx,dy+.22,.25,.126,.43);
        round(side,paper,dx,dy+.22,.25,.129,.175);
        round(side,ink,dx,dy+.45,.25,.125,.045);
      }else{
        box(side,c,dx,dy+.238,.25,.274,.475,.32);
        box(side,paper,dx,dy+.28,.415,.206,.118,.012);
        box(side,nut,dx,dy+.472,.25,.28,.025,.24);
      }
    }
  }
}
function espresso(g,steam){
  const steel=material(0xbbc0b4,.27,.64),black=0x281b17;
  const bar=group(g,-1.49,0,-3.43);
  box(bar,ink,0,.55,0,2.03,1.1,.64);
  box(bar,steel,0,1.28,0,1.99,.16,.81);
  box(bar,steel,0,1.63,-.3,1.96,.72,.16);
  box(bar,red,0,1.987,0,2.03,.46,.83);
  box(bar,steel,0,2.237,0,2.04,.06,.85);
  for(const dx of [-.56,0,.56]){
    round(bar,steel,dx,1.72,.12,.138,.132);
    box(bar,black,dx+.15,1.7,.228,.31,.048,.074);
    oval(bar,paper,dx,2.02,.416,.09,.09,.022);
    cup(bar,dx,1.36,.17);cup(bar,dx,2.25,-.04);
  }
  const vapor=new T.MeshBasicMaterial({color:0xffefd4,transparent:true,opacity:.48,depthWrite:false});
  for(let j=0;j<3;j++){
    const wisp=mesh(steam,new T.TorusGeometry(.087,.012,5,14,PI),vapor,-.5+j*.061,1.5,-2.82);
    wisp.castShadow=false;wisp.rotation.z=j%2?PI/2:-PI/2;
  }
  cup(g,-.46,1.235,-2.83);
  // A glass pastry case with three racks of buns.
  const caseRoot=group(g,1.69,1.24,-3.33);
  for(const x of [-1,1])for(const z of [-.41,.41])box(caseRoot,nut,x,.51,z,.052,1.04,.052);
  for(let j=0;j<3;j++){
    box(caseRoot,paper,0,.05+j*.33,0,2.02,.037,.84);
    for(let i=-2;i<=2;i++){
      oval(caseRoot,[oak,0xe39b4f,0xa9542d][j],i*.378,.154+j*.33,.08,.164,.1,.182);
      if(j===0)oval(caseRoot,red,i*.378,.229,.09,.077,.031,.077);
      else for(let n=-1;n<=1;n++)oval(caseRoot,paper,i*.378+n*.075,.22+j*.33,.147,.012,.012,.091,.2);
    }
  }
  box(caseRoot,nut,0,1.045,0,2.15,.067,.93);
  plane(caseRoot,new T.MeshStandardMaterial({color:0xc5ebe7,transparent:true,opacity:.12,depthWrite:false}),0,.55,.435,2,1);
  lettering(caseRoot,0,.08,.453,1.46,.182,'FRESH FROM THE OVEN',{type:'Arial',size:.76});
}
function bistro(g,x,z){
  const table=group(g,x,0,z);
  round(table,ink,0,.05,0,.38,.08);
  round(table,ink,0,.47,0,.07,.9);
  round(table,oak,0,.94,0,.73,.09);
  round(table,paper,0,.992,0,.711,.018);
  cup(table,-.2,1,.14);cup(table,.265,1,-.05);
  for(let sign of [-1,1]){
    const stool=group(table,sign*1.07,0,0);
    round(stool,red,0,.59,0,.312,.117);
    for(let a of [-1,1])for(let b of [-1,1])box(stool,nut,.168*a,.27,b*.168,.06,.55,.06);
  }
}
function tabby(g,x,y,z){
  const cat=group(g,x,y,z);
  oval(cat,oak,0,.15,0,.51,.23,.25);oval(cat,gold,.28,.25,.12,.237,.203,.178);
  for(const d of [-1,1]){
    mesh(cat,new T.ConeGeometry(.1,.195,5),gold,.28+d*.143,.43,.114,0,0,-d*.162);
    oval(cat,ink,.28+d*.084,.246,.287,.045,.01,.009,.1*d);
  }
  oval(cat,nut,.28,.194,.296,.024,.018,.012);oval(cat,gold,-.184,.068,.194,.405,.083,.078);
  for(let j=-2;j<=0;j++)oval(cat,nut,j*.115,.31,.083,.037,.055,.103,.14);
}
export function shopRoom(kind){
  const cafe=kind==='cafe',color=cafe?ink:leaf;
  const root=new T.Group(),g=group(root),steam=group(root);
  const tiles=texture(256,256,(ctx,w,h)=>{
    ctx.fillStyle=cafe?'#b66b45':'#528071';ctx.fillRect(0,0,w,h);
    ctx.fillStyle=cafe?'#efd2a3':'#efe8ca';ctx.fillRect(1,1,126,126);ctx.fillRect(129,129,126,126);
    ctx.strokeStyle='#583c2840';ctx.lineWidth=2;ctx.strokeRect(1,1,254,254);ctx.strokeRect(0,0,128,128);
  });
  plane(g,texMat(tiles,12,9),0,0,0,18,14,0,-PI/2);
  box(g,color,0,2.26,-5.94,14.65,4.6,.31);
  box(g,oak,0,3.69,-5.72,14.75,.091,.2);
  box(g,paper,0,2.15,-5.74,6.18,2.84,.11);
  const sign=cafe?'Half Moon Coffee':'Lucky Pear Grocery';
  lettering(g,0,3.157,-5.656,5.96,.76,sign,{back:null,color:cafe?'#84341f':'#275a37',size:1.29});
  lettering(g,0,2.582,-5.653,4.6,.278,cafe?'CARDAMOM   ✳   HOUSE ROAST   ✳   $4':'TWO PEARS    ✳    $3 A BAG',{back:null,color:'#3a342a',type:'Arial',size:.89});
  for(const side of [-1,1])pantry(g,side*4.98,-5.59,cafe);
  const counter={x:0,z:-3.35};
  box(g,color,0,.6,counter.z,6.41,1.2,1.12);
  for(let i=-20;i<=20;i++)box(g,cafe?0x27534b:0x53905c,i*.153,.6,-2.77,.085,1.12,.049);
  box(g,nut,0,.072,counter.z,6.5,.144,1.17);
  box(g,oak,0,1.165,counter.z,6.66,.13,1.33);
  lettering(g,0,.707,-2.719,2.8,.48,cafe?'ORDER HERE':'CHECKOUT',{back:'#f9e9c7',color:'#263931',type:'Arial',size:.79});
  const obstacles=[{x:0,z:-5.69,w:18,d:2.16},{x:0,z:counter.z,w:6.7,d:1.39}];
  const lamp=basic(0xffedb5);
  for(let x of [-2.43,0,2.43]){
    round(g,nut,x,4.13,-2.99,.017,1.39);
    mesh(g,new T.CylinderGeometry(.11,.406,.246,24),cafe?red:gold,x,3.49,-2.99);
    round(g,lamp,x,3.35,-2.99,.36,.044);
  }
  if(cafe){
    espresso(g,steam);
    for(const side of [-1,1])for(const z of [-1.88,2.04]){
      bistro(g,side*5.39,z);
      obstacles.push({x:side*5.39,z,w:2.83,d:1.5});
    }
    box(g,red,0,.009,1.1,4.1,.015,7.33);
    for(const side of [-1,1])box(g,gold,side*1.91,.02,1.1,.045,.008,7.33);
    tabby(g,5.39,1,2.04);
  }else{
    for(const side of [-1,1]){
      for(let row=0;row<2;row++){
        const x=side*(row===0?5.76:4.84),z=row===0?-1.66:1.862;
        for(let j=-1;j<=1;j++)basket(g,x+j*1.37,z,(row+(side<0?1:0)+j+2)%4);
        obstacles.push({x,z,w:4.18,d:1.14});
      }
    }
    box(g,ink,-1.84,1.4,-3.26,1,.35,.675);
    box(g,ink,-1.84,1.71,-3.43,.857,.407,.107);
    lettering(g,-1.84,1.713,-3.363,.76,.29,'$3.00',{back:'#101718',color:'#b8f490',type:'Courier'});
    for(const dx of [1.18,1.8,2.42]){
      box(g,oak,dx,1.566,-3.19,.54,.668,.42);
      mesh(g,new T.TorusGeometry(.126,.022,6,13,PI),nut,dx,1.894,-3.19);
      oval(g,moss,dx,1.574,-2.965,.12,.158,.028);
    }
    tabby(g,-.41,1.235,-3.16);
  }
  for(const b of obstacles)shadow(root,b.x,b.z,b.w*1.55,b.d*2.3,.46);
  const exit={x:0,z:6.58};
  lettering(g,0,3.11,6.665,2.03,.44,'EXIT  ·  ORCHARD ST',{angle:PI,type:'Arial',size:.77});
  collapse(g);
  const cat=cafe?{x:5.39,y:1.22,z:2.04}:{x:-.41,y:1.44,z:-3.16};
  return {root,cat,spawn:{x:-.68,z:2.36},counter,exit,
    guestSpots:[{x:-2.32,z:-1.12,heading:.86},{x:2.11,z:-.35,heading:-.55},{x:4.5,z:.23,heading:-1.25}],
    collision:{bounds:{minX:-8.16,maxX:8.16,minZ:-4.72,maxZ:6.45},obstacles},
    update(time){steam.children.forEach((v,j)=>{
      const t=(time*.59+j/3)%1;v.position.y=1.52+.75*t;v.position.x=-.46+Math.sin(t*PI*2)*.046;
      v.scale.setScalar(.4+t*.75);
    })}
  };
}
