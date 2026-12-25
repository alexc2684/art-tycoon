import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Cove folk are deliberately a separate, quieter family from World/person.js:
// chunky carved forms, sewn-on details, and a little more space between the joints.
const skin = ['#4a281d','#6b3c2d','#8d5840','#bd7b59','#e0a078','#f1bd92','#7a4938','#d99a72'];
const hair = ['#211816','#38231d','#5a3424','#7b472b','#b46f3f','#d3a15f','#4f5550','#252b39'];
const cloth = ['#27344b','#5b3340','#a64d36','#c68747','#64836e','#d5c09b','#ece4d4','#6b6586','#334f70','#9a6a56'];
const ink = 0x33251f, white = 0xfff5df, brass = 0xd5a24b;
const sharedMat = new T.MeshStandardMaterial({vertexColors:true, roughness:.82, metalness:0, side:T.DoubleSide});
const cache = new Map();

const C = v => new T.Color(v);
function loft(rows, sides=14) {
  const p=[], ix=[];
  for (let j=0;j<rows.length;j++) {
    const [y,w,d,z=0]=rows[j];
    for(let i=0;i<sides;i++) { const a=i*2*Math.PI/sides; p.push(w*Math.sin(a),y,z+d*Math.cos(a)); }
    if(j) for(let i=0;i<sides;i++){ const a=(j-1)*sides+i,b=(j-1)*sides+(i+1)%sides; ix.push(a,b,b+sides,a,b+sides,a+sides); }
  }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function paint(g, color, pos, scale, rot=[0,0,0]) {
  const q=g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv');
  q.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...scale)));
  const col=C(color), data=new Float32Array(q.attributes.position.count*3); for(let i=0;i<data.length;i+=3) col.toArray(data,i);
  q.setAttribute('color',new T.BufferAttribute(data,3)); return q;
}
function mesh(parent, parts) {
  if(!parts.length) return null;
  const m=new T.Mesh(mergeGeometries(parts,false),sharedMat); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
}
function shape(parts,color,rows,pos=[0,0,0],scale=[1,1,1],rot=[0,0,0]) { parts.push(paint(loft(rows),color,pos,scale,rot)); }
function oval(parts,color,pos,scale,rot=[0,0,0]) { parts.push(paint(new T.SphereGeometry(1,12,8),color,pos,scale,rot)); }
function box(parts,color,pos,scale,rot=[0,0,0],radius=.018) { parts.push(paint(new RoundedBoxGeometry(1,1,1,2,radius),color,pos,scale,rot)); }
function cyl(parts,color,pos,scale,rot=[0,0,0]) { parts.push(paint(new T.CylinderGeometry(.5,.5,1,12),color,pos,scale,rot)); }
function line(parts,color,points,r=.008) { parts.push(paint(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),8,r,6,false),color,[0,0,0],[1,1,1])); }

const profiles = [
  {skin:0,hair:2,top:8,bottom:0,accent:3,style:0}, {skin:4,hair:5,top:6,bottom:1,accent:2,style:1},
  {skin:5,hair:0,top:1,bottom:5,accent:6,style:2}, {skin:2,hair:3,top:4,bottom:2,accent:5,style:3},
  {skin:6,hair:1,top:9,bottom:0,accent:4,style:4}, {skin:3,hair:4,top:2,bottom:8,accent:1,style:5},
  {skin:1,hair:7,top:0,bottom:3,accent:6,style:6}, {skin:7,hair:6,top:5,bottom:1,accent:0,style:7}
];
function profile(role,id) {
  let p;
  if(role==='host') p=profiles[id%6];
  else if(role==='artist') p=profiles[(id*3+2)%profiles.length];
  else if(role==='staff') p=profiles[(id+4)%profiles.length];
  else p=profiles[(id*5+1)%profiles.length];
  p={...p};
  if(role==='guest'&&id>=8){
    p.skin=(id*7+Math.floor(id/8))%skin.length;
    p.top=(id*3+Math.floor(id/5))%cloth.length;
    p.hair=(id*5+Math.floor(id/4))%hair.length;
    p.style=(id*3+Math.floor(id/7))%7;
    p.accent=(p.top+3+id%4)%cloth.length;
  }
  // Character anchors: these two names are part of the Cove story, not just palette picks.
  if(role==='guest' && id===0) Object.assign(p,{skin:0,hair:0,top:2,bottom:1,accent:3,style:6,named:'Nia'});
  if(role==='guest' && id===11) Object.assign(p,{skin:1,hair:1,top:8,bottom:0,accent:3,style:7,named:'Ravi'});
  if(role==='host' && id===0) Object.assign(p,{skin:4,hair:2,top:8,bottom:0,accent:2,style:0});
  return p;
}

function makeCovePerson(role,id) {
  const p=profile(role,id), root=new T.Group(); root.name=`cove-${role}-${id}`; root.userData.role=role; root.userData.id=id;
  // Coordinates are measured from the soles; the highest hair/hat point is 1.68m.
  const hips=new T.Group(); hips.name='hips'; hips.position.y=.86; root.add(hips);
  const body=new T.Group(); body.name='body'; body.position.z=0; hips.add(body);
  const head=new T.Group(); head.name='head'; head.position.set(0,.53,.015); body.add(head);
  const joints=[];
  const S=skin[p.skin], H=hair[p.hair], TOP=cloth[p.top], BOT=cloth[p.bottom], ACC=cloth[p.accent];

  // Torso: waistcoat/apron, collar, stitched pocket and small buttons.
  const b=[];
  shape(b,TOP,[[-.29,.20,.14,-.01],[-.17,.22,.15],[.12,.235,.15],[.34,.20,.13],[.43,.12,.09]]);
  shape(b,S,[[.42,.10,.08],[.48,.095,.077],[.51,.075,.06]]);
  box(b,ACC,[0,.25,.154],[.12,.30,.035],[0,0,0],.012);
  box(b,ACC,[0,.26,-.12],[.055,.15,.022],[0,0,0],.006);
  box(b,shade(TOP,.72),[.145,.11,.14],[.065,.20,.018],[0,0,.12],.008);
  for(let i=0;i<3;i++) oval(b,brass,[0,.12+i*.095,.155],[.012,.012,.008]);
  // cuffs and hands are kept on the arm meshes for natural idle motion.
  mesh(body,b);

  // Hair is a separate carved cap plus curls/braids. All face marks are merged into one head mesh.
  const f=[];
  shape(f,S,[[-.03,.055,.06],[.02,.10,.095],[.11,.13,.12],[.23,.14,.125],[.32,.12,.10],[.38,.075,.065]]);
  for(const side of [-1,1]) {
    oval(f,S,[side*.137,.13,.015],[.034,.05,.026]);
    oval(f,white,[side*.055,.17,.124],[.028,.02,.012]); oval(f,ink,[side*.056,.17,.137],[.012,.014,.006]);
    oval(f,white,[side*.052,.177,.142],[.003,.004,.002]);
    line(f,H,[[side*.02,.215,.131],[side*.06,.224,.131],[side*.095,.208,.105]],.007);
  }
  oval(f,S,[0,.12,.14],[.022,.032,.02]); line(f,0x8d493a,[[-.028,.082,.14],[0,.076,.148],[.028,.082,.14]],.005);
  if(p.named==='Ravi' || p.style===7) {
    // Wrapped turban with a front fold; beard sits behind the mouth, so the expression stays readable.
    oval(f,0x356078,[0,.285,.005],[.155,.13,.145]); oval(f,0x4e7890,[0,.325,.07],[.12,.045,.105],[0,0,.08]);
    line(f,0x9ab4bb,[[-.11,.30,.09],[0,.36,.105],[.11,.30,.09]],.009);
    oval(f,H,[0,.04,.065],[.105,.075,.09]); oval(f,H,[-.085,.07,.075],[.05,.075,.06],[0,0,-.25]); oval(f,H,[.085,.07,.075],[.05,.075,.06],[0,0,.25]);
  } else if(p.style===1 || p.style===6) {
    // Soft curls: fewer large lobes read better at gallery distance than noisy strands.
    oval(f,H,[0,.255,-.01],[.16,.14,.15]);
    for(let i=0;i<12;i++){const a=i*2.4, r=.13*Math.sqrt((i+1)/12); oval(f,shade(H,.8+(i%3)*.1),[Math.sin(a)*r,.31-r*r*3.8,-.015+Math.cos(a)*r],[.055,.062,.058]);}
  } else {
    oval(f,H,[0,.29,-.03],[.16,.15,.14]); oval(f,H,[-.11,.23,.01],[.075,.12,.10],[0,0,-.25]); oval(f,H,[.11,.23,.01],[.075,.12,.10],[0,0,.25]);
    if(p.style===3) { oval(f,H,[-.14,.12,-.01],[.045,.17,.075]); oval(f,H,[.14,.12,-.01],[.045,.17,.075]); }
    if(p.style===5) { oval(f,ACC,[0,.35,-.08],[.11,.025,.07]); oval(f,H,[0,.38,-.03],[.07,.04,.05]); }
  }
  // A cut nape behind the ears keeps a turn of the head from exposing scalp.
  oval(f,H,[0,.193,-.073],[.148,.157,.087]);
  if(role==='host'&&id===0){
    oval(f,0x703726,[0,.25,-.11],[.164,.172,.091]);
    oval(f,0x75412a,[.016,.39,-.154],[.113,.105,.103]);
    oval(f,0xb46e3c,[-.025,.43,-.164],[.082,.056,.081]);
    line(f,0xe3a855,[[-.09,.334,-.18],[.005,.356,-.217],[.104,.343,-.174]],.014);
    for(const side of [-1,1]){
      line(f,0x8e4a2b,[[side*.102,.31,-.1],[side*.121,.2,-.127],[side*.084,.108,-.125]],.018);
    }
  }
  if(p.named==='Nia')for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    oval(f,H,[Math.sin(a)*.137,.21+Math.cos(a)*.14,-.079],[.073,.072,.086]);
  }
  // Nia's tiny music-teacher cue; host's warm hair continues visibly around the back of the head.
  if(p.named==='Nia') { box(f,ACC,[-.16,.17,.02],[.018,.12,.018],[0,0,-.18],.004); oval(f,brass,[-.165,.25,.02],[.018,.018,.012]); }
  mesh(head,f);

  // Limbs: one mesh per articulated limb, leaving only seven draw calls per person.
  for(const side of [-1,1]) {
    const thigh=new T.Group(), shin=new T.Group(), foot=new T.Group(), arm=new T.Group(), fore=new T.Group();
    thigh.name=`thigh${side}`; shin.name=`shin${side}`; foot.name=`foot${side}`; arm.name=`arm${side}`; fore.name=`fore${side}`;
    thigh.position.set(side*.105,-.01,0); shin.position.y=-.34; foot.position.y=-.34; thigh.add(shin); shin.add(foot); hips.add(thigh);
    arm.position.set(side*.235,.30,.005); fore.position.y=-.235; arm.add(fore); body.add(arm); joints.push({side,thigh,shin,foot,arm,fore});
    const t=[]; shape(t,BOT,[[-.40,.075,.075],[-.30,.09,.095],[-.08,.10,.105],[.06,.09,.10]]); mesh(thigh,t);
    const s=[]; shape(s,BOT,[[-.34,.065,.068],[-.25,.07,.075],[-.05,.072,.08],[.02,.068,.073]]); box(s,shade(BOT,.7),[0,-.325,.02],[.14,.035,.14],[],.012); mesh(shin,s);
    const shoes=[]; box(shoes,0x322725,[0,.005,.055],[.13,.11,.20],[],.035); box(shoes,0x4c3027,[0,-.035,.125],[.14,.035,.23],[],.014); mesh(foot,shoes);
    const striped=role==='host'&&id===0;const sleeve=striped?0xe7b76c:TOP;
    const a=[]; shape(a,sleeve,[[-.27,.06,.06],[-.18,.072,.07],[-.03,.08,.08],[.04,.07,.07]]); oval(a,sleeve,[0,-.015,0],[.085,.082,.085]);
    if(striped)for(let i=0;i<4;i++)cyl(a,0xac4d30,[0,-.06-i*.055,0],[.154-i*.008,.021,.15-i*.007]);
    mesh(arm,a);
    const q=[]; shape(q,sleeve,[[-.21,.055,.057],[-.13,.06,.063],[-.02,.064,.066],[.015,.056,.06]]); box(q,white,[0,-.20,.0],[.06,.018,.06],[],.006); oval(q,S,[0,-.25,.015],[.045,.07,.045]); mesh(fore,q);
  }
  // Host 0 has a recognizable apron tie and long chestnut hair from the rear, where gallery visitors see it.
  if(role==='host' && id===0) {
    const rear=[];
    for(const side of [-1,1]){
      line(rear,0xb8763e,[[.15*side,.403,-.05],[.102*side,.318,-.126],[0,.184,-.161],[-.161*side,-.033,-.12]],.022);
      oval(rear,brass,[side*.15,-.022,-.129],[.018,.018,.014]);
    }
    shape(rear,0x375472,[[-.257,.238,.17],[-.02,.224,.17],[.054,.225,.163]]);
    box(rear,0x537492,[.093,-.132,-.154],[.126,.11,.02],[0,.23,0],.02);
    box(rear,0xf5e8c6,[.094,-.087,-.156],[.1,.009,.018],[0,.23,0],.005);
    for(let i=0;i<3;i++){
     cyl(rear,pineInk(i),[.08+i*.022,-.014,-.149],[.016,.17,.016],[.08,.1,.04-i*.13]);
     oval(rear,[0xca503c,0xf6b12a,0x5a918a][i],[.076+i*.036,.074,-.157],[.013,.027,.014])
    }
    function pineInk(i){return [0xba8a4c,0xb88451,0xe4ae54][i]}
    mesh(body,rear);
  }
  // Normalize the authored sculpt to 1.68m and put the origin on the soles. Small
  // character variation is applied after normalization, so every root remains a
  // useful station-placement reference.
  const bounds=new T.Box3().setFromObject(root), authoredHeight=bounds.max.y-bounds.min.y;
  root.scale.setScalar(1.68/authoredHeight);
  // Keep the root at floor level so navigation and contact shadows agree.
  const pivot=new T.Group();root.remove(hips);pivot.add(hips);pivot.position.y=-bounds.min.y;root.add(pivot);
  return {root, joints};
}
function shade(hex,factor) { const c=C(hex); c.multiplyScalar(factor); return c; }

export function covePerson(role='guest', id=0) {
  const safeRole=['host','guest','staff','artist'].includes(role)?role:'guest';
  const max=safeRole==='host'?6:safeRole==='guest'?108:safeRole==='staff'?2:24;
  const safeId=((Number(id)||0)%max+max)%max, key=`${safeRole}:${safeId}`;
  // Cache only immutable geometry. Clone the articulated hierarchy for independent animation.
  if(!cache.has(key)) cache.set(key,makeCovePerson(safeRole,safeId));
  const source=cache.get(key), root=source.root.clone(true);
  root.traverse(o=>{ if(o.isMesh){o.geometry=o.geometry.clone(); o.material=sharedMat;} });
  const get=n=>root.getObjectByName(n), hips=get('hips'), body=get('body'), head=get('head');
  const joints=[-1,1].map(side=>({side,thigh:get(`thigh${side}`),shin:get(`shin${side}`),foot:get(`foot${side}`),arm:get(`arm${side}`),fore:get(`fore${side}`)}));
  let phase=(safeId*1.73)%6.28, walkBlend=0;
  function animate(timeInSeconds,dtSeconds,distanceMoved,talking=false) {
    const dt=Math.max(.001,dtSeconds||0), speed=Math.abs(distanceMoved||0)/dt, target=T.MathUtils.clamp(speed/1.25,0,1);
    walkBlend += (target-walkBlend)*(1-Math.exp(-dt*12)); phase += (distanceMoved||0)*5.1;
    hips.position.y=.86;
    body.position.y=Math.cos(timeInSeconds*2.1+safeId)*.006 + Math.cos(phase*2)*.012*walkBlend;
    body.rotation.y=Math.sin(phase)*.075*walkBlend; body.rotation.x=.025*speed;
    head.rotation.y=Math.sin(timeInSeconds*(talking?2.5:.75)+safeId)* (talking?.09:.045) - body.rotation.y*.55;
    head.rotation.x=Math.sin(timeInSeconds*(talking?3.1:1.1)+safeId)* (talking?.045:.018) - body.rotation.x*.4;
    for(const j of joints) {
      const beat=phase+(j.side<0?Math.PI:0), swing=Math.sin(beat)*walkBlend;
      j.thigh.rotation.x=-swing*.58; j.shin.rotation.x=.035+.62*Math.max(0,Math.cos(beat))*walkBlend; j.foot.rotation.x=-j.thigh.rotation.x-j.shin.rotation.x+.08*walkBlend;
      j.arm.rotation.z=j.side*(.06+.02*Math.sin(timeInSeconds*1.4+safeId)); j.arm.rotation.x=.04+swing*.36+(talking&&j.side>0?.18:0);
      j.fore.rotation.x=-.16-(talking&&j.side>0?.28:0);
    }
  }
  return {root,animate};
}
