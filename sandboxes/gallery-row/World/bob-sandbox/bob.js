// Bob at the Harborlight. Units, facing and vertex colors match World/person.js.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const navy=0x32374f, cuff=0x3c415c, seam=0x252940, boots=0x48393a, denim=0x435362;
const red=0xac3925, gold=0xe8a844, skin=0xd8885e, nose=0xc95436, wool=0xffdfad;
const hair=0xc9beac, silver=0xd2c6b5, mouth=0x663326;
const sphere=new T.SphereGeometry(1,16,10), small=new T.SphereGeometry(1,10,7);
const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.85,side:T.DoubleSide});
const sides=[-1,1];

function joint(parent,name,x=0,y=0,z=0){
  const group=new T.Group();
  group.position.set(x,y,z);group.name=name;parent.add(group);
  return group;
}

// Elliptical rings define the taper of the cloth and the rolled edges.
function loft(rings,n=18){
  const vs=[],indices=[],g=new T.BufferGeometry();
  for(const [j,[y,w,d,dz=0]] of rings.entries()){
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      vs.push(w*Math.sin(a),y,dz+d*Math.cos(a));
      if(!j)continue;
      const k=(j-1)*n+i,l=(j-1)*n+(i+1)%n;
      indices.push(k,l,l+n,k,l+n,k+n);
    }
  }
  const top=n*(rings.length-1);
  for(let i=1;i<n-1;i++)indices.push(0,i+1,i,top,top+i,top+i+1);
  g.setAttribute('position',new T.Float32BufferAttribute(vs,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// Each rigid part needs just one draw call, including its trim.
function build(parent,fn){
  const bits=[];
  function push(geo,color,x=0,y=0,z=0,rz=0,ry=0,rx=0){
    geo.deleteAttribute('uv');
    if(!geo.index)geo.setIndex(Array.from({length:geo.getAttribute('position').count},(_,i)=>i));
    geo.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z);
    const c=new T.Color(color),buffer=new Float32Array(geo.attributes.position.count*3);
    for(let k=0;k<buffer.length;k+=3)c.toArray(buffer,k);
    geo.setAttribute('color',new T.BufferAttribute(buffer,3));bits.push(geo);
  }
  const ball=(c,x,y,z,w,h,d,rz,ry,rx)=>push((Math.max(w,h,d)>.08?sphere:small).clone().scale(w,h,d),c,x,y,z,rz,ry,rx);
  const box=(c,x,y,z,w,h,d,r,rz,ry,rx)=>push(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,rz,ry,rx);
  const form=(c,rings,n)=>push(loft(rings,n),c);
  function spar(c,from,to,r1,r2=r1){
    const start=new T.Vector3(...from),end=new T.Vector3(...to);
    const delta=end.clone().sub(start),middle=start.lerp(end,.5);
    const g=new T.CylinderGeometry(r2,r1,delta.length(),10);
    push(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())),c,...middle.toArray());
  }
  fn({ball,box,form,spar});
  const mesh=new T.Mesh(mergeGeometries(bits),material);
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
  for(const g of bits)g.dispose();
  return mesh;
}

function makeHead(body){
  const head=joint(body,'head',0,.516,.091);
  build(head,({form,ball})=>{
    form(skin,[[0,.088,.084,.02],[.047,.144,.131,.018],[.11,.175,.158,.013],[.189,.192,.174],[.285,.187,.168],[.344,.142,.131],[.37,.085,.09]],22);
    ball(hair,0,.203,-.088,.202,.164,.142);
    ball(hair,0,.136,-.135,.172,.101,.091);
    for(const s of sides){
      ball(hair,.133*s,.158,-.113,.079,.102,.086);
      ball(hair,.17*s,.215,-.076,.063,.078,.076);
      ball(skin,.192*s,.178,0,.037,.055,.043);
      ball(hair,.175*s,.232,.042,.032,.076,.055,-s*.12);
      ball(0xe68e63,.108*s,.143,.151,.032,.012,.009,-s*.03,s*.58);
      ball(hair,.154*s,.108,.089,.045,.076,.048,s*.21,s*.48);
      ball(hair,.122*s,.067,.118,.055,.078,.057,s*.46,s*.36);
    }
    // A beanie with a single rolled band.
    form(red,[[.318,.199,.193,-.016],[.365,.2,.193,-.017],[.405,.192,.187,-.02],[.445,.169,.163,-.022],[.478,.135,.131,-.023],[.5,.089,.09,-.023],[.511,.054,.05,-.023],[.515,.018,.016,-.023]],24);
    form(0xa03626,[[.271,.19,.191],[.275,.207,.204],[.284,.217,.214],[.303,.22,.216],[.339,.219,.215],[.353,.209,.205],[.356,.196,.195]],24);
    ball(nose,0,.144,.184,.034,.032,.035);
  });
  const jaw=joint(head,'jaw',0,.05,.12);
  build(jaw,({ball})=>{
    ball(hair,0,-.009,.009,.143,.061,.08);
    for(const s of sides){
      ball(hair,s*.087,0,.009,.063,.059,.073,s*.39);
      ball(hair,s*.03,-.025,.046,.072,.049,.041);
    }
  });
  const lips=joint(head,'lips',0,.072,.202);
  build(lips,({ball})=>ball(mouth,0,0,0,.031,.006,.008));
  const face=sides.map(s=>{
    const eye=joint(head,'eye'+s,.062*s,.188,.165);
    eye.rotation.y=s*.31;
    build(eye,({ball})=>{
      ball(0x38241f,0,0,0,.014,.022,.009);
      ball(0xfff7df,-.003,.009,.008,.0035,.004,.002);
    });
    const brow=joint(head,'brow'+s,s*.072,.238,.162);
    brow.rotation.y=s*.395;
    build(brow,({box})=>box(silver,0,0,0,.099,.036,.035,.014));
    const corner=joint(head,'smile'+s,s*.018,.072,.202);
    build(corner,({ball})=>ball(mouth,s*.017,0,0,.024,.006,.006));
    const whiskers=joint(head,'whiskers'+s,s*.048,.097,.178);
    build(whiskers,({ball})=>ball(silver,0,0,0,.068,.022,.033,-s*.22,s*.21));
    return {eye,brow,corner,whiskers,s};
  });
  return {head,jaw,lips,face};
}

function rodInHand(hand){
  const rod=joint(hand,'rod');
  const tip=[.299,.78,0];
  build(rod,({spar,ball})=>{
    spar(0x754127,[-.055,-.2,0],[.023,.086,0],.032,.029);
    ball(0x754127,-.055,-.2,0,.032,.028,.032);
    spar(0x9a582f,[.02,.079,0],[.136,.45,0],.027,.02);
    spar(0xa86234,[.133,.444,0],tip,.02,.012);
    spar(0x60371e,[.021,.08,0],[.031,.117,0],.031);
    spar(0x563623,[.138,.448,0],[.15,.474,0],.023);
    spar(0x422e20,[.096,.075,0],tip,.003);
    spar(0x6c5844,[.093,.089,0],[.093,.089,.049],.073);
    spar(0xa58c67,[.093,.089,.048],[.093,.089,.059],.061);
    ball(0xa36632,.093,.089,.063,.019,.019,.01);
  });
  const line=joint(rod,'line',...tip);
  build(line,({spar,ball})=>{
    spar(0x45372d,[0,0,0],[0,-.404,0],.004);
    ball(red,0,-.38,0,.039,.061,.039);
    spar(wool,[0,-.399,0],[0,-.362,0],.04);
    ball(0x8c6946,0,-.453,0,.011,.013,.012);
  });
  return {rod,line};
}

const expressions={
  // Outer brow rise, smile, gaze down, tilt, torso lean, brow lift.
  guarded:[.16,-.12,.026,-.018,.051,0],
  curious:[-.02,.09,-.08,-.095,.079,.004],
  warm:[-.105,.37,-.092,.089,.037,.004],
  annoyed:[.32,-.235,.105,-.022,.022,-.009],
  wistful:[-.203,.035,.245,.05,.081,.002]
};

export function fisherman(){
  const root=new T.Group();
  root.name='Bob';
  const body=joint(root,'body',0,.89,0);
  build(body,({form,ball,box})=>{
    form(navy,[[-.113,.235,.177],[-.109,.261,.19],[-.089,.273,.202],[.047,.263,.198],[.23,.251,.188],[.353,.272,.176],[.436,.267,.157],[.497,.238,.133],[.531,.172,.117],[.56,.115,.101]]);
    form(wool,[[.28,.018,.016,.174],[.369,.075,.035,.145],[.484,.131,.064,.1],[.49,.125,.066,.094]]);
    form(0xf1cf9e,[[.392,.091,.115,.055],[.4,.114,.133,.059],[.414,.139,.147,.058],[.482,.148,.146,.055],[.51,.136,.137,.05],[.514,.108,.123,.05]]);
    form(skin,[[.485,.092,.095,.077],[.631,.102,.094,.07]]);
    for(const s of sides){
      box(0x30344a,.148*s,.484,.085,.111,.171,.081,.026,s*.15,s*.39);
      box(navy,.087*s,.354,.165,.107,.23,.046,.018,-s*.704,s*.42);
      box(cuff,.161*s,.086,.157,.155,.064,.033,.014,s*.052,s*.56);
    }
    box(seam,0,.101,.198,.003,.284,.005,.001);
    for(let i=0;i<3;i++)ball(gold,.015,.204-.096*i,.193+i*.006,.018,.018,.012);
  });
  const {head,jaw,lips,face}=makeHead(body);
  const arms=sides.map(s=>{
    const leg=joint(root,'leg'+s,s*.122,0,0);
    leg.rotation.y=s*.139;
    build(leg,({form,ball,box})=>{
      form(denim,[[.198,.081,.086],[.368,.098,.105],[.463,.094,.103,.011],[.519,.099,.102,.01],[.705,.111,.117],[.858,.115,.115]]);
      form(boots,[[.028,.09,.12,.021],[.119,.086,.09],[.217,.104,.099],[.241,.1,.099],[.248,.086,.093]]);
      box(0x302728,0,.024,.041,.207,.048,.329,.022);
      ball(boots,0,.077,.064,.098,.066,.142);
    });
    const arm=joint(body,'arm'+s,s*.251,.385,0);
    build(arm,({form,ball})=>{
      ball(navy,0,0,0,.111,.126,.119);
      form(navy,[[-.24,.091,.102],[-.185,.098,.108],[-.04,.11,.117],[.002,.11,.116]]);
    });
    const low=joint(arm,'elbow'+s,0,-.214,0);
    build(low,({form,ball,box})=>{
      ball(navy,0,0,0,.098,.098,.107);
      form(navy,[[-.31,.09,.091],[-.192,.095,.1],[-.058,.097,.103],[.016,.096,.105]]);
      form(cuff,[[-.309,.089,.092],[-.303,.1,.1],[-.213,.1,.107],[-.205,.095,.103]]);
      if(s===1)ball(0xd89a39,.08,.006,.04,.019,.068,.059,0,-.49);
    });
    const hand=joint(low,'hand'+s,0,-.356,.01);
    build(hand,({ball})=>{
      ball(skin,0,0,0,.062,.096,.063);
      ball(skin,-s*.046,.022,.035,.029,.061,.035,s*.21);
    });
    return {arm,low,hand,s};
  });
  const {rod,line}=rodInHand(arms[1].hand);
  function pose(mood='guarded',t=0,talking=false,prop='none'){
    const {sin,cos}=Math;
    const [pitch,smile,dip,tilt,lean,lift]=expressions[mood]||expressions.guarded;
    const breath=sin(t*2.16),beat=talking?sin(5.42*t):0;
    const speech=talking?Math.abs(sin(10*t)*.68+cos(15*t)*.31):0;
    const blink=Math.max(.08,Math.min(1,Math.abs(((t+1.1)%4.37)-2.3)*12));
    body.position.y=.89+breath*.003;
    body.rotation.x=lean+breath*.006;
    head.rotation.set(dip+beat*.033+sin(t*2.7)*.01,-.054+.038*sin(t*1.67),tilt+.023*sin(t*1.15));
    jaw.position.y=.05-speech*.012;
    lips.scale.y=1+2.25*speech;
    lips.position.y=.072-speech*.002;
    for(const {eye,brow,corner,whiskers,s} of face){
      eye.scale.y=blink*(mood==='annoyed'?.68:1);
      brow.rotation.z=s*pitch;
      brow.position.y=.237+lift+.003*beat+(mood==='curious'?s*.009:0);
      corner.rotation.z=s*smile;
      corner.position.y=.072+smile*.009;
      whiskers.position.y=.097+speech*.004+smile*.017;
    }
    rod.visible=prop==='rod';
    for(const {arm,low,hand,s} of arms){
      const holding=rod.visible&&s===1;
      const wave=talking&&s===-1&&mood!=='annoyed'?.5+.44*sin(t*3.7):0;
      arm.rotation.set(holding?-.22:-.069-wave*.15,0,s*(holding?.51:.231+.014*breath+.134*wave));
      low.rotation.set(holding?-1.343+beat*.045:-.09-.72*wave,0,s*(holding?.81:-.14));
      hand.rotation.x=holding?1.24:.087;
      if(holding){
        // Keep the rod upright as the elbow lifts and its float suspended.
        rod.quaternion.copy(body.quaternion).multiply(arm.quaternion).multiply(low.quaternion).multiply(hand.quaternion).invert();
        rod.rotateY(.47);rod.rotateZ(.039*sin(2.7*t));
        line.rotation.z=-.039*sin(2.7*t)+.06*sin(2.7*t-.55);
      }
    }
  }
  pose();
  return {root,pose};
}
