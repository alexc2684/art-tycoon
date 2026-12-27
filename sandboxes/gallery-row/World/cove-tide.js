import * as T from 'three';

// Thin, broken reflections on the water in front of the lighthouse and dayboat.
// The wakes use one batch, independent of the street's shadow map.
export function coveTide(root){
  const patches=[];
  const add=(x,z,width,tint,phase,kind)=>patches.push({x,z,width,tint,phase,kind});
  let seed=183;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  for(let j=0;j<108;j++){
    const x=-7.8-rand()*17,z=rand()*33-15;
    add(x,z,.15+rand()*.67,j%3?0xa1ded8:0xfff2c9,rand()*6,0);
  }
  for(let j=0;j<22;j++){
    add(-17.3+.118*j+rand()*.43,-12+j*.32,.5+rand()*1.39,
      j<5?0x3a797d:j%5===0?0xd08a65:0xf5dca2,j*.6,1);
  }
  for(let j=0;j<13;j++){
    add(-11.49+.033*j,-7.52+j*.17,(1.74+rand()*.6)*(1-j*.057),
      j<3?0x98543d:j%3?0xe3d899:0xe6a166,j*.7,2);
  }
  const strips=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({transparent:true,opacity:.58,depthWrite:false}),patches.length);
  const dummy=new T.Object3D();
  dummy.rotation.order='YXZ';dummy.rotation.x=-Math.PI/2;
  strips.instanceMatrix.setUsage(T.DynamicDrawUsage);
  strips.frustumCulled=false;
  patches.forEach(({tint},i)=>strips.setColorAt(i,new T.Color(tint)));
  root.add(strips);
  const lateTint=new T.Color(0xffd9b1);
  let last=-1;
  return {
    setTime(night,late){
      strips.material.opacity=night?.24:.58;
      strips.material.color.set(night?0x8ebce5:0xffffff).lerp(lateTint,late);
    },
    update(t){
      if(t===last)return;
      last=t;
      for(let i=0;i<patches.length;i++){
        const q=patches[i],u=t*(q.kind?.91:1.21)+q.phase;
        const a=.5+.5*Math.sin(u),drift=q.kind===2?.085*Math.cos(t*.38):0;
        dummy.position.set(q.x+drift+.085*Math.cos(u),-.788,q.z+.055*Math.sin(u*.8));
        dummy.rotation.y=.14+.09*Math.cos(u);
        dummy.scale.set(q.width*(q.kind?.49+.49*a:a*a),q.kind?.09:.04,1);
        dummy.updateMatrix();strips.setMatrixAt(i,dummy.matrix);
      }
      strips.instanceMatrix.needsUpdate=true;
    }
  };
}

// Each gull banks into its path, with a short burst of wingbeats between glides.
export function gulls(root){
  const wing=new T.BufferGeometry();
  wing.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.11, .39,.13,.012, 0,0,.09,  .39,.13,.012, .71,.045,.148, 0,0,.09
  ],3));
  wing.computeVertexNormals();
  const birds=[],body=new T.SphereGeometry(1,8,5);
  const feather=new T.MeshStandardMaterial({color:0xfff5dc,roughness:1,side:T.DoubleSide});
  const tip=new T.MeshStandardMaterial({color:0x344d55,side:T.DoubleSide});
  const tips=wing.clone();
  tips.setAttribute('position',new T.Float32BufferAttribute([.56,.089,.082, .71,.045,.148, .82,-.012,.26],3));
  tips.computeVertexNormals();
  for(let i=0;i<3;i++){
    const bird=new T.Group(),wings=[];
    const b=new T.Mesh(body,feather);
    b.scale.set(.076,.075,.227);bird.add(b);
    for(const side of [-1,1]){
      const w=new T.Mesh(wing,feather);
      w.add(new T.Mesh(tips,tip));w.scale.x=side;wings.push(w);bird.add(w);
    }
    root.add(bird);
    birds.push({bird,wings});
  }
  return (t,night)=>{
    birds.forEach(({bird,wings},i)=>{
      bird.visible=!night;
      const a=.14*t+.25*i-.16;
      bird.position.set(-16+6.9*Math.sin(a),6.54+.53*i+.31*Math.cos(a*2),-7.9-6*Math.cos(a)+1.37*i);
      bird.rotation.order='YXZ';bird.rotation.y=Math.atan2(-6.9*Math.cos(a),-6*Math.sin(a));
      bird.rotation.z=.19*Math.sin(a+2*i);
      const beat=.125+.48*Math.sin(9*t+i)*Math.max(0,Math.sin(1.45*t+i));
      wings[0].rotation.z=-beat;wings[1].rotation.z=beat;
    });
  };
}
