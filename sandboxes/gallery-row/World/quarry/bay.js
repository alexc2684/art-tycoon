// The view from the top of the steps. The wharf is y=0. The water, boats,
// pilings and island all use the same datum, 1.6 metres below the wharf.
import * as T from 'three';
import model from '../harborlight.scene.json' with {type:'json'};
import {gulls} from '../cove-tide.js';

const SEA=-1.6, {PI,sin,cos}=Math;
const stone=[0x627878,0x83918d,0x727e82,0x9e9c92,0xa2988a];
const crowns=[0x45645b,0x628364,0x94a95d,0xc7823e,0xc85c2e,0xe5a441];
const cream=0xfff1cd;

function group(root,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);root.add(g);return g;
}

// Cull and draw by primitive, as in the original waterfront.
function builder(){
  const shapes={
    cube:new T.BoxGeometry(),cylinder:new T.CylinderGeometry(.5,.5,1,16),
    cone:new T.ConeGeometry(.5,1,16),sphere:new T.SphereGeometry(.5,12,8),
    rubble:new T.DodecahedronGeometry(.55),
  };
  const finish=new T.MeshStandardMaterial({flatShading:true,roughness:.95});
  const batches=new Map(),dummy=new T.Object3D();
  dummy.rotation.order='YXZ';
  function add(kind,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(rx,ry,rz,'YXZ');
    dummy.updateMatrix();
    if(!batches.has(kind))batches.set(kind,[]);
    batches.get(kind).push([dummy.matrix.clone(),new T.Color(tint)]);
  }
  function finishGroup(parent){
    for(const [kind,batch] of batches){
      const m=new T.InstancedMesh(shapes[kind],finish,batch.length);
      batch.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)});
      m.computeBoundingSphere();
      parent.add(m);
    }
    batches.clear();
  }
  return {add,finishGroup};
}

function ocean(root){
  const plane=new T.PlaneGeometry(320,175,1,64);
  plane.rotateX(-PI/2);
  const pos=plane.attributes.position,tints=[];
  const shallow=new T.Color(0x4ca3a8),blue=new T.Color(0x417e9e);
  for(let i=0;i<pos.count;i++){
    const z=pos.getZ(i)+82;
    tints.push(...shallow.clone().lerp(blue,T.MathUtils.smoothstep(z,13,49)).toArray());
  }
  plane.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const sea=new T.Mesh(plane,new T.MeshStandardMaterial({vertexColors:true,roughness:.65}));
  sea.receiveShadow=true;
  sea.position.set(0,SEA,82);root.add(sea);
}

// Broken reflections are geometry on the surface and stay attached to the
// boats and their masts as you turn or cross the wharf.
function glints(root,random,boats){
  const marks=[];
  for(let i=0;i<323;i++){
    marks.push({x:random()*70-35,z:10.45+random()*32,w:.24+random()*.96,
      depth:.018+random()*.049,tint:i%5?0x9ededa:0xffefc8});
  }
  for(const {x,z,s,accent} of boats){
    for(let j=0;j<15;j++){
      const q=(j+.5)/15;
      marks.push({x:x*(1-q*.17)+s*.28*(random()-.5),z:z-s*(.38+q*2.96),
        w:s*(1.65-q)*(.62+random()*.64),depth:.12*s,
        tint:j<2?0x295968:j%3?accent:cream});
    }
  }
  for(let j=0;j<23;j++){
    const q=j/23;
    marks.push({x:-7.15+q*3+random()-.5,z:30-j*.38,w:1.1+random()*1.5,
      depth:.156,tint:j<4?0x32757b:j%6===0?0xcd714d:0xffe7b4});
  }
  for(const m of marks)m.phase=random()*2*PI;
  const ripples=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({transparent:true,opacity:.57,depthWrite:false}),marks.length);
  ripples.instanceMatrix.setUsage(T.DynamicDrawUsage);ripples.frustumCulled=false;
  marks.forEach((m,i)=>ripples.setColorAt(i,new T.Color(m.tint)));
  root.add(ripples);
  const p=new T.Object3D();
  p.rotation.order='YXZ';p.rotation.x=-PI/2;
  return t=>{
    for(let i=0;i<marks.length;i++){
      const m=marks[i],u=t*(m.depth>.09?.78:1.09)+m.phase,k=.5+.5*sin(u);
      p.position.set(m.x+.098*cos(u),SEA+.015,m.z+.052*sin(.81*u));
      p.rotation.y=.055+.07*cos(u*.89);
      p.scale.set(m.w*(m.depth>.09?.42+.58*k:k*k),m.depth,1);
      p.updateMatrix();ripples.setMatrixAt(i,p.matrix);
    }
    ripples.instanceMatrix.needsUpdate=true;
  };
}

export function makeBay(root){
  const bay=group(root);
  bay.name='Quarry Steps · Anchorage';
  let seed=1979;
  const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const {add,finishGroup}=builder();
  ocean(bay);

  // The light station and boats share the original ArtLoop mesh parts.
  // Move their origins from the old cove to the island and each new mooring.
  const rad=PI/180;
  for(const [kind,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0] of model.parts['Light station']){
    if(x>-11)continue; // the old boardwalk handrail
    add(kind,tint,-8.28-(x+18.7),SEA+y+.82,36-(z+18.4),w,h,d,rx*rad,PI+ry*rad,rz*rad);
  }
  for(let i=0;i<32;i++){
    const u=i*PI/16;
    add('rubble',stone[i%5],-8.28+cos(u)*4.63,SEA+.13,36+sin(u)*5.52,
      1.3+random(),.7+random()*.69,1.45,0,u,.3*random());
  }

  // Cape granite at the seawall foot. The open break keeps the center clear.
  for(let i=0;i<68;i++){
    const x=(i-34)*.64;
    if(Math.abs(x)<2.25)continue;
    const r=.43+random()*.87;
    add('rubble',stone[i%5],x,SEA+.026,10.21+random()*.55,
      1.37*r,r,.96*r,random()*.28,random()*PI,random()*.34);
  }
  for(const x of [-16.2,-15.4,-7.3,8.8,14.3,15.2,17.6]){
    const z=11.7+.41*sin(x*2),h=1.05+.52*random();
    add('cylinder',0x895e44,x,SEA+h*.42,z,.29,h*1.22,.29);
    add('cylinder',cream,x,SEA+h,z,.312,.12,.312);
    for(let j=0;j<3;j++)add('cylinder',0xc7955e,x,SEA+h-.29-j*.051,z,.32,.042,.32);
    add('cylinder',0x4f5342,x,SEA+.09,z,.3,.2,.3);
  }
  // Low overlapping headlands surround the anchorage, leaving open sea
  // between the lighthouse and the western point.
  for(let i=0;i<21;i++){
    const u=i*PI/20;
    add('sphere',[0x83a5a3,0x7c9999,0x69928f][i%3],64*cos(u),SEA-1.3,8+54*sin(u),
      17+random()*15,6+random()*9,13+random()*12);
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const x=side*(37-i*2.2),z=17+i*5.2;
      add('sphere',0x6b8280,x,SEA-.45,z,11,3.67,12);
      add('sphere',0x849c65,x,SEA+.16,z,10.9,2.83,10.1);
      for(let j=0;j<13;j++){
        const dx=(random()-.5)*7,dz=(random()-.5)*8;
        const size=1+random()*2.1,h=1.42+size*.32;
        add('sphere',crowns[Math.floor(random()*6)],x+dx,SEA+h,z+dz,size,size*1.31,size);
        if(j%3===0)add('rubble',stone[j%5],x-side*4.68,SEA+.05,z+dz,2.32,1.55,2.13,.1,i+j,.21);
      }
    }
  }
  for(const [x,y,z,s] of [[-32,13,44,1.2],[-21,10,51,.56],[11,12,47,.91],[36,8,26,.72],[41,14,1,1.11],[-45,10,6,.74]]){
    for(let i=-3;i<=3;i++){
      const k=(4-Math.abs(i))*.55+random();
      add('sphere',0xfff6e6,x+i*s*1.95,y+k*s*.4,z+random(),4.39*s,s*k,2.8*s);
    }
  }
  finishGroup(bay);

  const boats=[];
  for(const [x,z,s,yaw,accent,jib] of [
    [4.65,21,1.66,.11,0xce442c,cream],[-2.7,25,1.03,-.37,cream,0xf5ae47],
    [-17,21.8,1.3,-.45,0x286b76,cream],[18,29,.97,.43,cream,0xdd714a],
    [3.4,37,.82,.31,cream,0x56949b]
  ]){
    const boat=group(bay,x,SEA,z);boat.scale.setScalar(s);
    for(const [kind,tint,bx,by,bz,w,h,d,rx=0,ry=0,rz=0] of model.parts.Dayboat){
      if(tint==='#96d8ce')continue; // new surface reflections are animated below
      const color=tint==='#fff0c8'?accent:tint==='#e67646'?jib:tint;
      add(kind,color,bx+11.5,by+.82,bz+7.95,w,h,d,rx*rad,ry*rad,rz*rad);
    }
    finishGroup(boat);
    boats.push({boat,x,z,s,yaw,accent});
  }

  const floats=group(bay);
  for(const [x,z,c] of [[-12,16,0xd95836],[3,14.9,0xbe5331],[11.75,17.6,0xd89e3a],[-5.3,20.8,0x155456],[16,22,0xe57245]]){
    add('sphere',c,x,SEA+.01,z,.38,.49,.38);
    add('cylinder',cream,x,SEA+.18,z,.258,.094,.258);
    add('cylinder',0x714e3a,x,SEA+.35,z,.04,.31,.04);
  }
  finishGroup(floats);
  const fly=gulls(group(bay,-12,-1.16,16,PI));
  const shimmer=glints(bay,random,boats);
  function update(t){
    fly(t,false);shimmer(t);
    floats.position.y=.046*sin(t*1.58);
    for(const {boat,x,s,yaw} of boats){
      const a=t*(1.29/s)+x;
      boat.position.y=SEA+.036*sin(a);
      boat.position.x=x+.08*cos(a*.43);
      boat.rotation.set(.038*cos(a*.94),yaw+.035*sin(a*.44),.024*sin(a*.81),'YXZ');
    }
  }
  update(0);
  return update;
}
