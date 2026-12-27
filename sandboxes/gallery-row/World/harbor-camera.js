// Third-person lenses shared by the game and the ArtLoop geometry review.
import {Color, MathUtils} from 'three';
import harbor from './harborlight.scene.json' with {type:'json'};

const peach=new Color(0xf4be9d),gold=new Color(0xffbc83),lilac=new Color(0xe2d1e3);

export function followDefaults(harbor, place, lens, savedYaw=0){
  if(lens)return {yaw:lens.yaw,pitch:lens.pitch,distance:lens.distance};
  return {yaw:place==='gallery'?savedYaw:0,pitch:harbor&&place==='gallery'?.171:.165,distance:4.42};
}

export function verticalFov(aspect,lens){
  if(!lens)return MathUtils.clamp(54+Math.max(0,1.35-aspect)*16,50,72);
  // Keep at least the 16:9 shot's vertical coverage on wide displays.
  return MathUtils.clamp(2*Math.atan(Math.tan(lens.fov*Math.PI/360)/Math.min(16/9,aspect))*180/Math.PI,45,72);
}

export function pivot(harbor,place,lens,wide,armLength){
  if(lens){
    const fade=MathUtils.smoothstep(armLength,1.5,5.22);
    return {shoulder:wide?0:.13,height:1.36+(lens.eye-1.36)*fade};
  }
  if(harbor&&place==='gallery')return {shoulder:wide?1.02:.36,height:1.82};
  return {shoulder:wide?.72:.31,height:1.34};
}

// Protect the sightline when orbiting on the narrow strip along the storefronts.
export function limitArm(start,dir,cap,solids){
  for(const b of solids||[]){
    let near=0,far=cap;
    for(const axis of ['x','z']){
      const mid=b[axis]-start[axis],extent=(axis==='x'?b.w:b.d)/2+.13;
      if(Math.abs(dir[axis])<1e-6){
        if(Math.abs(mid)>extent){far=-1;break}
        continue;
      }
      const a=(mid-extent)/dir[axis],c=(mid+extent)/dir[axis];
      near=Math.max(near,Math.min(a,c));
      far=Math.min(far,Math.max(a,c));
    }
    if(far>=near)cap=Math.min(cap,near);
  }
  return cap;
}

export function lightHarbor(room,state,place,outing,plan){
  const {sun,ambient,rim,scene}=room;
  const night=state.hour>=19||state.hour<7, town=place==='town';
  const model=outing?.light;
  const mode=town?0:state.decor?.lights||0;
  const cove=state.city==='haven';
  const late=cove&&!night?MathUtils.smoothstep(state.hour,15,18.8):0;
  const fill=model?.fill||(cove?harbor.light.fill:1.08);
  const haze=town?(night?0x485369:0xc5dce1):0xf2dcc1;
  scene.fog.color.set(haze).lerp(peach,late*.65);
  scene.fog.density=town?.017:.008;
  scene.environmentIntensity=night?.21:town?.31:.37;
  ambient.color.set(night?0xaec9ee:mode===1?0xffe5bf:cove?0xf0f6ff:0xfff7eb).lerp(lilac,late);
  ambient.groundColor.set(night?0x977e91:town?0xd5c2aa:0xf2cbae);
  ambient.intensity=(night?(town?.85:1.14):1.18)*fill;
  rim.color.set(mode===1?0xffdaae:0xd8eafe);
  rim.intensity=night?.49:town?.68:.87;
  rim.position.set(8,12,-9);
  sun.color.set(night?0xbad3fa:[0xffe7c9,0xffcb92,0xe3f4ff,0xfff3dc][mode]||0xffe7c9).lerp(gold,late);
  if(model){
    const a=(model.azimuth+13*late)*Math.PI/180,h=(model.elevation-18*late)*Math.PI/180;
    sun.target.position.set(4,.1,6);
    sun.position.set(-Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h))
      .multiplyScalar(26).add(sun.target.position);
    sun.intensity=night?.54:model.sun*(1-.23*late);
    outing.setTime(night,late);
  }else{
    sun.position.set(-10,11.3,15.7);sun.target.position.set(0,.1,-.6);
    if(town)sun.intensity=night?.58:2.95;
    else if(!plan)sun.intensity=night?.7+mode*.07:2.65+mode*.23;
  }
  const span=town?18:13;
  if(sun.shadow.camera.top!==span){
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:62});
    sun.shadow.camera.updateProjectionMatrix();
  }
}
