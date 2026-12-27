// Stella, a former investment banker in her 50s building her first collection.
// The three poses share one head, body and pair of shoes on Gallery Row's metre scale.
import * as T from 'three';
import {part, joint} from './neighbors.js';

const sides = [-1, 1];
const skin = 0xc67c52, silver = 0xe2d6c7, shadow = 0x74665d, brass = 0xefb343;
const suit = 0x522639, lapel = 0x5e3046, ivory = 0xffedc8, frame = 0x522034;
const {PI, cos, sin} = Math;

// A changing elliptical cross-section along a swept lock of hair.
function lock(add, tint, sections) {
  const vertices = [], indices = [], segments = 24;
  sections.forEach(([x,y,z,rx,ry,rz], i) => {
    for (let j = 0; j < segments; j++) {
      const a = j * 2 * PI / segments;
      vertices.push(x + rx*cos(a), y + ry*cos(a), z + rz*sin(a));
      if (i > 0) {
        const u = (i-1)*segments+j, v = (i-1)*segments+(j+1)%segments;
        indices.push(u, v, u+segments, v, v+segments, u+segments);
      }
    }
  });
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  add(mesh, tint, 0, 0, 0);
}

function headModel(head) {
  part(head, ({shape, ball, seam, add}) => {
    shape(skin,0,0,0,[[-.212,.07,.082,.035],[-.202,.108,.125,.025],
      [-.169,.161,.157,.015],[-.119,.203,.182],[-.04,.216,.195],
      [.061,.213,.19],[.142,.185,.154],[.197,.126,.109],[.214,.06,.061]]);
    // The ends tuck back under the jaw, leaving a strip of darker hair at each temple.
    shape(silver,0,0,-.105,[[-.207,.165,.082],[-.196,.241,.134],
      [-.17,.284,.16],[-.126,.305,.17],[-.07,.31,.183],[.001,.299,.197],
      [.078,.277,.213],[.149,.241,.217],[.215,.189,.18,.017],
      [.254,.115,.129,.038],[.269,.048,.071,.05],[.271,.014,.024,.05]]);
    for (const s of sides) {
      ball(shadow,s*.178,-.037,.038,.068,.153,.094,-s*.26);
      ball(silver,s*.208,-.017,-.018,.09,.174,.119,s*.29);
      ball(skin,.211*s,-.078,.091,.044,.055,.04);
      ball(brass,.218*s,-.123,.128,.022,.022,.019);
      ball(0xe49166,.115*s,-.105,.154,.032,.012,.01,0,.53*s);
    }
    lock(add,silver,[
      [-.242,-.189,.003, .001, .001,.001],[-.265,-.167,.011,-.019,-.021,.041],
      [-.281,-.129,.014,-.03,-.009,.065],[-.278,-.055,.02,-.038,-.009,.088],
      [-.257,.017,.04,-.045,.003,.099],[-.222,.091,.056,-.055,.019,.11],
      [-.17,.15,.081,-.047,.049,.112],[-.118,.177,.102,-.029,.054,.112],
      [-.09,.174,.118,-.017,.042,.089],[-.062,.175,.114,-.001,.002,.001]
    ]);
    lock(add,silver,[
      [-.126,.175,.088,0,.001,.001],[-.112,.19,.115,-.014,.044,.064],
      [-.085,.206,.122,-.019,.059,.097],[-.047,.213,.13,-.008,.064,.108],
      [.002,.209,.135,.01,.074,.108],[.066,.191,.128,.022,.081,.116],
      [.128,.152,.109,.046,.078,.124],[.18,.103,.092,.054,.073,.127],
      [.215,.043,.061,.054,.049,.119],[.242,.007,.03,.042,.032,.097],
      [.26,-.014,.006,.016,.02,.065],[.269,-.025,-.01,.001,.001,.001]
    ]);
    ball(0xdc885a,0,-.08,.196,.03,.029,.028);
    // Swept browline frames with a clear opening. No transparent polygons over the eyes.
    for (const s of sides) {
      const rim = [[.015,-.038,.221],[.046,-.024,.218],[.115,-.017,.206],
        [.158,-.02,.19],[.139,-.068,.197],[.108,-.083,.207],
        [.06,-.083,.216],[.031,-.072,.22],[.015,-.038,.221]];
      const reflect = pts => pts.map(([x,y,z])=>[x*s,y,z]);
      seam(frame,reflect(rim),.007);
      seam(frame,reflect(rim.slice(0,4)),.01);
      seam(frame,reflect([[.15,-.021,.19],[.174,-.018,.177],[.221,-.042,.084]]),.007);
    }
    seam(frame,[[-.019,-.043,.22],[0,-.037,.222],[.019,-.043,.22]],.007);
  });
  const eyes = joint(head,'Eyes',0,-.047,.186);
  part(eyes, ({ball})=>{
    for(const s of sides) {
      ball(0x321e1a,s*.077,0,0,.017,.026,.011,0,s*.31);
      ball(0xfff3d8,s*.077-.003,.009,.01,.004,.005,.003);
    }
  });
  return eyes;
}

function tailoring(body) {
  part(body, ({shape,box,ball,add}) => {
    shape(suit,0,0,0,[[.748,.212,.139],[.755,.238,.163],[.777,.246,.17],
      [.892,.23,.16],[1.006,.212,.149],[1.127,.244,.168],
      [1.226,.25,.148],[1.287,.213,.137],[1.325,.15,.108]]);
    shape(ivory,0,0,.023,[[1.046,.016,.137],[1.127,.067,.154],
      [1.22,.102,.143],[1.312,.097,.125],[1.412,.081,.082]]);
    shape(ivory,0,0,.02,[[1.281,.086,.094],[1.313,.107,.118],[1.359,.123,.122],
      [1.384,.117,.116],[1.397,.095,.098]]);
    for(const s of sides) {
      // Offset lapels and flaps follow the curve of the coat.
      const points = [[.083,1.308],[.182,1.255],[.128,1.25],[.169,1.203],[0,1.037],[.039,1.13]];
      const path = new T.Shape(points.map(([x,y])=>new T.Vector2(s*x,y)));
      const panel = new T.ExtrudeGeometry(path,{depth:.039,bevelThickness:.004,bevelSize:.004,bevelSegments:2});
      const verts = panel.getAttribute('position');
      for(let i=0;i<verts.count;i++){
        const x=verts.getX(i),y=verts.getY(i);
        verts.setZ(i,verts.getZ(i)+.15-1.7*x*x-1.64*(y-1.14)**2);
      }
      panel.computeVertexNormals();
      add(panel,lapel,0,0,0);
      box(lapel,.156*s,.907,.13,.112,.045,.028,.009,.055*s,.55*s);
    }
    ball(brass,0,.958,.158,.027,.027,.014);
  });
}

function trousers(root) {
  part(root,({box,ball,shape})=>{
    for (const s of sides) {
      const x=.118*s;
      shape(0x403c3e,x,0,0,[[.17,.089,.095],[.177,.094,.097],[.46,.098,.1],
        [.685,.112,.119],[.755,.112,.123],[.795,.107,.106],[.815,.084,.08]]);
      ball(skin,x,.143,0,.077,.079,.074);
      box(0x34191d,x,.022,.037,.205,.044,.308,.018);
      box(0x582830,x,.077,.024,.202,.111,.269,.047);
      ball(0x602d33,x,.073,.107,.1,.054,.08);
      box(0x703740,x,.12,.096,.162,.029,.069,.013,0,0,.24);
    }
  });
}

function catalogue(parent) {
  const book=joint(parent,'Auction catalogue',0,1.065,.459);
  book.rotation.x=.25;
  for(const s of sides) {
    const cover=joint(book,'Cover',0,0,0);
    cover.rotation.y=s*.37;
    part(cover,({box,add})=>{
      box(0x24442f,s*.133,0,0,.271,.276,.022,.009);
      box(0xffe9ba,s*.132,.002,-.024,.253,.264,.037,.01);
      box(0xfff6d9,s*.132,.002,-.045,.249,.262,.008,.003);
      if(s<0)return;
      box(0xddbb78,.136,.016,.013,.186,.14,.007,.003);
      box(0xfcd89d,.136,.016,.018,.166,.12,.005,.001);
      // A miniature landscape in three planes on the front of the catalogue.
      const ridge=(c,z,ys)=>{
        const edge=ys.map((y,i)=>new T.Vector2(.053+.166*i/(ys.length-1),y));
        edge.push(new T.Vector2(.219,-.044),new T.Vector2(.053,-.044));
        add(new T.ShapeGeometry(new T.Shape(edge)),c,0,0,z);
      };
      ridge(0x9da897,.022,[.028,.021,.04,.054,.04,.055]);
      ridge(0x73794d,.023,[.004,.019,.006,.016,.036,.042]);
      ridge(0x304d36,.024,[-.028,-.014,-.018,-.001,.007,.025]);
    });
  }
}

function passes(parent) {
  const pair=joint(parent,'Two art fair passes',.445,1.218,.274);
  for(const s of sides) {
    const ticket=joint(pair,'Art fair pass',s*.046,0,-s*.018);
    ticket.rotation.z=-.13-.23*s;
    part(ticket,({add,ball,limb})=>{
      const paper=new T.Shape();
      paper.moveTo(-.066,-.069);
      paper.lineTo(.066,-.069);paper.lineTo(.066,.159);paper.lineTo(.019,.159);
      paper.absarc(0,.159,.019,0,-PI,true);
      paper.lineTo(-.066,.159);paper.closePath();
      add(new T.ExtrudeGeometry(paper,{depth:.007,bevelThickness:.003,bevelSize:.003,bevelSegments:2}),
        s<0?0xe6a038:0xf8c458,0,0,0);
      const ink=0x7d4624;
      ball(ink,0,.068,.011,.024,.024,.003);
      for(let i=0;i<12;i++) {
        const a=PI*i/6;
        limb(ink,[.031*sin(a),.068+.031*cos(a),.011],[.043*sin(a),.068+.043*cos(a),.011],.004,.002);
      }
    });
  }
}

function stance(body,head,id) {
  const read=id==='read', warm=id==='tickets';
  const expression=joint(head,id+' expression',0,0,0);
  part(expression,({box,seam})=>{
    for (const s of sides)
      box(0x49342d,s*.082,warm?.052:.04,.173,.076,.023,.022,.011,s*(warm?-.18:read?.27:.08),s*.39);
    const y=warm?-.127:-.14;
    seam(0x722c25,[[-.039,y,.171],[0,warm?-.145:y+.003,.18],[.039,y,.171]],.006);
  });
  const arms=joint(body,id+' arms',0,0,0);
  part(arms,({limb,ball})=>{
    for (const s of sides) {
      const offer=warm&&s===1;
      const shoulder=[s*.205,1.21,.002];
      const elbow=read?[s*.31,.931,.061]:offer?[.311,.926,.06]:[s*.283,.935,.009];
      const hand=read?[s*.246,.997,.395]:offer?[.445,1.15,.29]:[s*.294,.693,.041];
      const at=t=>elbow.map((v,i)=>v+(hand[i]-v)*t);
      ball(suit,...shoulder,.1,.099,.105);
      limb(suit,shoulder,elbow,.101,.09);
      ball(suit,...elbow,.091,.091,.093);
      limb(suit,elbow,at(.62),.09,.087);
      const start=read?.5:offer?.43:.39, stop=read?.77:offer?.71:.77;
      limb(lapel,at(start),at(start+.04),.09,.098);
      limb(lapel,at(start+.04),at(stop-.04),.098,.098);
      limb(lapel,at(stop-.04),at(stop),.098,.089);
      limb(skin,at(stop-.045),hand,.056,.052);
      ball(skin,...hand,read?.078:.065,read?.068:.093,read?.067:.061,offer?-.57:0);
      ball(skin,hand[0]-s*.043,hand[1]+.019,hand[2]+.03,.031,.04,.027);
    }
  });
  if (read) catalogue(arms);
  if (warm) passes(arms);
  return {arms,expression};
}

export function stella() {
  const root=new T.Group();
  root.name='Stella';
  root.userData={ageRange:'50s',role:'Collector',background:'Former investment banker'};
  const body=joint(root,'Body',0,0,0), head=joint(body,'Head',0,1.584,.025);
  trousers(root);
  tailoring(body);
  const eyes=headModel(head);
  const poses=new Map(['appraise','read','tickets'].map(id=>[id,stance(body,head,id)]));
  let pose, time=0;
  function update(t=0) {
    time=t;
    const read=pose==='read', warm=pose==='tickets';
    body.position.y=.004*sin(t*2.3);
    head.rotation.set((read?.335:warm?-.04:.003)+.016*sin(t*1.72),
      (read?.035:.056)*cos(t*.94), (warm?-.051:read?-.03:0)+.012*sin(1.27*t));
    eyes.scale.y=.065+.935*T.MathUtils.smoothstep(Math.abs((t%4.63)-2.53),.017,.112);
    poses.get(pose).arms.position.y=(read?.004:warm?.008:.001)*sin(t*1.63);
  }
  function setPose(id) {
    if(!poses.has(id)) throw new RangeError('Unknown Stella pose '+id);
    pose=id;
    for(const [key,{arms,expression}] of poses) arms.visible=expression.visible=key===pose;
    update(time);
  }
  setPose('appraise');
  return {root,update,setPose};
}
