import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const skinColors=['#f3bd93','#ac6142','#7c432e','#e6a679','#bd7850','#ffceaa','#653726','#c48a64'];
// Portrait palettes. Skin, hairstyle, hair color, jacket, trousers, accent, glasses.
const clients=[
 [1,2,0,0,0,1],[3,0,0,1,1,4,true],[5,3,4,2,0,5],[4,5,0,3,3,0],
 [4,4,0,4,0,5],[2,1,4,5,1,4],[0,4,2,6,2,3,true],[3,1,0,7,0,5],
 [5,0,3,8,4,0],[2,3,4,9,0,1,true],[3,0,0,6,2,2],[4,6,0,1,1,3],
 [2,1,0,10,0,0],[7,4,0,1,3,5],[5,5,1,5,1,2],[7,3,4,11,2,4],
 [5,2,5,3,0,1,true],[2,0,0,12,0,0],[3,3,0,13,1,5],[0,1,2,6,3,3],
 [3,7,2,5,4,0],[2,7,0,14,0,5],[5,8,4,6,2,4],[3,1,0,9,2,5,true],
 [0,3,1,6,3,3,true],[2,1,0,11,0,1],[6,4,0,13,2,2],[4,5,0,7,1,5]
];
const makers=[
 [3,3,0,8,1,5],[2,1,0,7,0,4,true],[7,4,0,5,1,1],[0,1,1,6,3,2],
 [7,7,0,1,2,5],[2,1,4,2,3,0,true],[3,1,0,6,0,2],[5,0,3,2,1,4],
 [7,0,0,4,1,5],[2,8,0,12,1,1,true],[5,7,1,9,4,3],[7,0,0,6,0,5],
 [3,3,4,7,1,0],[2,6,0,13,2,1],[0,9,6,2,3,5],[4,1,0,10,0,0],
 [1,1,0,4,0,5],[0,3,0,2,4,0],[3,7,7,12,3,4],[6,5,0,7,0,3],
 [4,7,0,6,2,5,true],[5,1,4,5,3,0],[3,4,0,11,1,4],[3,5,0,4,1,1]
];
const hosts=[[3,4,0,9,0,0],[1,1,0,1,1,1],[0,3,1,6,2,3],[2,2,0,11,0,4],[5,0,3,5,3,1],[4,7,0,7,1,5,true]];
const coats=['#bb692e','#25364d','#202324','#536070','#db612f','#526348','#c2a47c','#3f6382','#ab3328','#195c56','#654770','#984960','#3f4647','#d99118','#b66681'];
const cloth=['#25262e','#263444','#4b3731','#435567','#e2cfab'];
const trim=['#d74b27','#fcbb35','#327270','#4778b7','#e8dbc3','#f4ecdb'];
const hairColors=['#261b19','#a44324','#653e2d','#d9a251','#c5bdb0','#244265','#426947','#af346d'];
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
const white=0xfff9e9,ink=0x171b21,brass=0xdfa448;
const shade=(col,amount=.72)=>new T.Color(col).multiplyScalar(amount);
function loft(rows,n=16){
 const geo=new T.BufferGeometry(),p=[],ix=[];
 for(let j=0;j<rows.length;j++){
  const [y,w,d,z=0]=rows[j];
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n;p.push(w*Math.sin(a),y,z+d*Math.cos(a));
    if(j){let a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;ix.push(a,b,b+n,a,b+n,a+n)}
  }
 }
 for(let i=1;i<n-1;i++){let k=(rows.length-1)*n;ix.push(0,i+1,i,k,k+i,k+i+1)}
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);geo.computeVertexNormals();return geo;
}
const sphere=new T.SphereGeometry(1,12,8), detail=new T.SphereGeometry(1,8,6);
function build(part,fn){
 const bits=[],matrix=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),size=new T.Vector3();
 function form(geom,color,x=0,y=0,z=0,w=1,h=1,d=1,rz=0,rx=0,ry=0){
   // Keep shared sphere and loft vertices indexed across the cached cast.
   const g=geom.clone();g.deleteAttribute('uv');
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   matrix.compose(v.set(x,y,z),q.setFromEuler(new T.Euler(rx,ry,rz)),size.set(w,h,d));g.applyMatrix4(matrix);
   const col=new T.Color(color),buffer=new Float32Array(g.attributes.position.count*3);
   for(let j=0;j<buffer.length;j+=3)col.toArray(buffer,j);
   g.setAttribute('color',new T.BufferAttribute(buffer,3));bits.push(g);
 }
 const oval=(c,x,y,z,w,h,d,rz,rx,ry)=>form(Math.max(w,h,d)<.065?detail:sphere,c,x,y,z,w,h,d,rz,rx,ry);
 const block=(c,x,y,z,w,h,d,r=.008,rz=0,rx=0,ry=0)=>form(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,1,1,1,rz,rx,ry);
 const shape=(c,rows)=>form(loft(rows),c);
 const line=(c,points,r=.006)=>form(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),Math.max(5,points.length*2),r,5,false),c);
 fn({form,oval,block,shape,line});
 const mesh=new T.Mesh(mergeGeometries(bits,false),mat);mesh.castShadow=true;mesh.receiveShadow=true;part.add(mesh);
 for(const o of bits)o.dispose();
}
const prefabs=new Map();
function generatedGuest(id){
 const n=Math.max(0,id-28),pick=(size,step,offset=0)=>(n*step+offset)%size;
 return [pick(8,5,1),pick(10,3,2),pick(8,5,4),pick(15,7,3),pick(5,2,1),pick(6,5,2),n%7===0];
}
function mannequin(role,id,harbor){
 const isHost=role==='host',roster=isHost?hosts:role==='artist'?makers:role==='staff'?[hosts[3],clients[3]]:clients;
 const who=roster[id]||generatedGuest(id);
 const [face,cut,hair,outer,bot,acc,glasses]=who;
 const skipper=harbor&&isHost&&id===0;
 const skin=skinColors[face],lock=skipper?0x61392b:hairColors[hair],shell=skipper?0xefa92e:coats[outer];
 const pants=skipper?0x305674:cloth[bot],accent=trim[acc];
 const slim=[2,3,4,7].includes(cut),long=slim&&cut!==4,beard=([3,5,11,22,27].includes(id)&&role==='guest')||(role==='artist'&&[11,15,21].includes(id))||(role==='staff'&&id===1);
 const root=new T.Group(),joint=(name,par,x,y,z)=>{const a=new T.Group();par.add(a);a.position.set(x,y,z);a.name=name;return a};
 const hips=joint('hips',root,0,.904,0),body=joint('body',hips,0,.025,0),head=joint('head',body,0,.554,.015);
 const width=slim?.945:1;
 head.scale.set(1.16,1.075,1.115);
 root.scale.setScalar(isHost?1:(.946+((id*13+7)%11)*.009));
 build(body,({oval,block,shape,line})=>{
   // A flared coat with a folded hem, inset pockets and a raised storm flap.
   const hem=long?-.123:-.092;
   shape(shell,[[hem,.25*width,.184],[hem+.026,.252*width,.185],[.085,.219*width,.16],[.202,.221*width,.155],[.328,.243*width,.153],[.397,.237*width,.141],[.447,.189*width,.104],[.47,.092,.086]]);
   shape(shade(shell,.8),[[hem-.009,.245*width,.177],[hem+.004,.25*width,.184]]);
   shape(skin,[[.407,.074,.077],[.57,.073,.073]]);
   if(isHost){
     shape(shade(shell,1.1),[[.284,.232*width,.161],[.295,.242*width,.164],[.384,.251*width,.149],[.436,.207*width,.121],[.456,.146,.102]]);
     // Gathered hood under the scarf, leaving room for the cross-body strap.
     oval(shade(shell,.87),0,.387,-.098,.184,.103,.079);
     oval(shade(shell,1.13),0,.4,-.089,.186,.094,.084);
     line(shade(shell,.65),[[0,.377,.154],[0,.285,.164],[0,.214,.158],[0,.089,.163],[0,hem,.183]],.006);
   }else{
     oval(white,0,.353,.095,.112,.12,.067);
     for(const side of [-1,1])line(shade(shell,1.2),[[.113*side,.427,.076],[.151*side,.39,.12],[.079*side,.272,.147],[.008*side,.195,.152]],.026);
   }
   for(const side of [-1,1]) {
     const tilt=side*.39;
     block(shade(shell,.71),.138*side,.038,.129,.103,.034,.018,.007,.11*side,0,tilt);
     block(shade(shell,1.1),.138*side,.049,.134,.107,.029,.017,.006,.11*side,0,tilt);
   }
   for(let j=0;j<3;j++)oval(brass,.01,.163-j*.081,.159+.008*j,.011,.011,.008);
   if(slim||isHost||role==='staff'){
     oval(accent,0,.475,-.005,.15,.058,.139);
     oval(shade(accent,.82),.003,.446,.051,.149,.041,.115,-.105);
     block(accent,-.076,.37,.167,.064,.157,.041,.015,-.28);
     block(shade(accent,1.37),-.09,.321,.188,.062,.012,.006,.003,-.28);
   }else{
     shape(white,[[.421,.109,.098],[.476,.097,.088]]);
     block(accent,0,.335,.158,.038,.16,.012,.004);oval(accent,0,.414,.145,.03,.033,.02);
   }
   if(isHost){
     const leather=0x8c4829, flap=0xb96b37;
     // Positive Z is the character's front. Sling the bag on their left hip.
     line(leather,[[.185,.409,.111],[.186,.449,.018],[.171,.423,-.112],[.088,.327,-.177],[.01,.217,-.173],[-.17,.005,-.174]],.023);
     line(leather,[[.185,.41,.119],[.106,.308,.15],[-.03,.165,.163],[-.177,.021,.107],[-.229,-.022,0],[-.209,-.049,-.124]],.021);
     block(brass,.107,.344,-.191,.058,.027,.012,.005,-.66);
     block(0x854127,-.146,-.066,-.189,.283,.234,.115,.026,-.058);
     block(shade(leather,.63),-.146,-.025,-.247,.288,.127,.024,.012,-.058);
     block(flap,-.146,-.013,-.248,.29,.128,.044,.017,-.058);
     block(leather,-.145,-.089,-.263,.043,.076,.018,.007);
     block(brass,-.145,-.077,-.279,.049,.042,.012,.005);
     oval(white,-.137,.312,.155,.031,.031,.01,0,0,-.43);
     oval(0xd75b35,-.142,.315,.163,.017,.017,.008,0,0,-.43);
   }
 });
 build(head,({oval,block,shape,line,form})=>{
   shape(skin,[[-.028,.04,.046,.046],[-.012,.087,.087,.036],[.023,.119,.118,.021],[.079,.145,.139,.01],[.154,.148,.15,.003],[.218,.147,.138],[.282,.123,.111],[.308,.077,.08]]);
   for(let s of [-1,1]){
     oval(skin,s*.143,.111,0,.031,.043,.026);
     oval(shade(skin,.73),s*.15,.105,.021,.012,.019,.006);
     if(slim)oval(brass,s*.151,.068,.019,.013,.019,.011);

     // Warm cheeks and simple painted eyes read clearly at gameplay distance.
     oval(new T.Color(skin).lerp(new T.Color(0xbf4a35),.23),s*.082,.081,.122,.027,.012,.006,0,0,s*.54);
     oval(0x342521,s*.057,.119,.145,.014,.022,.008,0,0,s*.29);
     oval(white,s*.057-.003,.128,.152,.0045,.005,.003);
     line(shade(lock,.72),[[s*.034,.164,.151],[s*.061,.169,.142],[s*.084,.161,.125]],.006);
     if(glasses){
       form(new T.TorusGeometry(.045,.005,5,18),ink,s*.059,.13,.16,1,.92,1,0,0,s*.23);
       line(ink,[[s*.104,.13,.15],[s*.14,.138,.078],[s*.147,.135,.01]],.004)
     }
   }
   if(glasses)block(ink,0,.137,.163,.041,.007,.005,.002);
   oval(shade(skin,.94),0,.085,.149,.017,.018,.015);
   line(slim?0x913e33:0x6b3427,[[-.029,.049,.142],[0,.04,.146],[.031,.05,.141]],.0045);
   if(beard){
     oval(lock,0,.015,.058,.107,.06,.086);
     for(let s of [-1,1])oval(lock,s*.086,.051,.073,.036,.069,.051,-s*.42);
     oval(lock,0,.063,.14,.054,.012,.011);
   }
   if(cut!==8){
     oval(lock,0,.22,-.029,.166,.13,.162);
     oval(shade(lock,.84),0,.124,-.081,.157,.135,.112);
     for(let s of [-1,1])oval(lock,s*.131,.183,-.006,.033,.081,.085,.02*s);
   }
   if(cut===0||cut===4||cut===7||cut===3){
     oval(lock,-.042,.26,.078,.129,.069,.09,.25);
     oval(shade(lock,1.06),.095,.235,.081,.069,.058,.059,-.38);
     if(cut===3||cut===7){
       const bottom=cut===3?.002:-.17;
       for(let s of [-1,1])oval(lock,.142*s,.157+bottom/2,-.025,.049,.166-bottom/2,.131,-.01);
       oval(lock,0,.127+bottom/2,-.123,.171,.18-bottom/2,.092);
     }
     if(cut===4){
       // Swept sections, a paprika ribbon and a coiled knot catch the back light.
       for(const side of [-1,1]){
         oval(lock,.067*side,.193,-.109,.094,.135,.088,.42*side);
         oval(shade(lock,1.11),.149*side,.167,.053,.021,.068,.043,.16*side);
       }
       oval(accent,.005,.281,-.139,.111,.032,.1,-.15);
       oval(shade(lock,.9),.012,.338,-.151,.111,.101,.112);
       oval(shade(lock,1.12),.042,.349,-.175,.083,.082,.086,-.44);
       oval(lock,-.027,.335,-.18,.082,.077,.084,.58);
     }
   }
   if(cut===1||cut===2){
     const cloud=cut===2;
     if(cloud)oval(lock,0,.24,-.055,.239,.228,.201);
     for(let j=0;j<(cloud?27:14);j++){
       const a=j*2.4,r=(cloud?.189:.123)*Math.sqrt((j+1)/(cloud?27:14));
       oval(shade(lock,.84+(j%4)*.12),Math.sin(a)*r,.346-r*r*(cloud?3.7:4),-.009+Math.cos(a)*r,.064,.067,.063);
     }
   }
   if(cut===5||cut===6){
     const hat=cut===6?(role==='artist'?0xe59927:0x194b78):(role==='artist'?shell:0x9a3c2a);
     oval(hat,0,.27,-.016,.18,.143,.173);
     oval(shade(hat,.86),0,.23,-.007,.187,.055,.179,cut===6?.25:0);
     if(cut===6)oval(hat,0,.286,.089,.17,.071,.092,-.27);
   }
   if(cut===9)for(let j=0;j<7;j++)oval(lock,0,.353-j*.005,.11-j*.041,.051,.095,.039,0,-.3);
 });
 for(let side of [-1,1]){
   let thigh=joint('thigh'+side,hips,side*.103,0,0),shin=joint('shin'+side,thigh,0,-.418,0),foot=joint('foot'+side,shin,0,-.415,0);
   let arm=joint('arm'+side,body,side*.228*width,.369,0),low=joint('low'+side,arm,0,-.31,0);
   build(thigh,({shape})=>shape(pants,[[-.444,.077,.085],[-.397,.079,.086],[-.255,.093,.095],[-.15,.097,.102],[-.066,.086,.09],[.022,.08,.081]]));
   build(shin,({shape})=>{
     shape(pants,[[-.381,.066,.068],[-.345,.069,.076],[-.14,.082,.091,-.009],[-.033,.077,.085],[.021,.076,.083]]);
     shape(isHost?0x8eafbc:shade(pants,1.17),[[-.363,.071,.078],[-.357,.074,.08],[-.316,.074,.081],[-.311,.069,.078]]);
   });
   build(foot,({block,oval})=>{
     let shoe=isHost?0x263d49:0x35282a;
     block(shoe,0,.012,.008,.135,.14,.174,.046);
     oval(shoe,0,-.011,.067,.072,.054,.137);
     block(shade(shoe,.57),0,-.054,.062,.147,.036,.274,.017);
     if(isHost){
       block(0xe7ceb0,0,-.036,.061,.148,.018,.271,.008);
       block(0xb96938,0,.054,-.077,.035,.069,.019,.008);
     }
   });
   build(arm,({oval,shape})=>{
     oval(shell,0,-.016,0,.094,.102,.101);
     shape(shell,[[-.335,.068,.067],[-.265,.073,.082],[-.065,.089,.094],[.008,.088,.091]]);
   });
   build(low,({shape,oval})=>{
     shape(shell,[[-.234,.066,.072],[-.19,.071,.077],[-.065,.073,.082],[.015,.066,.07]]);
     shape(shade(shell,.83),[[-.241,.067,.073],[-.237,.071,.076],[-.199,.074,.081]]);
     oval(white,0,-.241,0,.056,.022,.057);
     oval(skin,0,-.304,.008,.046,.079,.05);
     oval(skin,-side*.034,-.281,.038,.024,.045,.023,.15*side);
   })
 }
 return root;
}
export function person(role,id,harbor=true){
 const k=role+id+(harbor&&role==='host'&&id===0?':coast':'');
 if(!prefabs.has(k))prefabs.set(k,mannequin(role,id,harbor));
 const root=prefabs.get(k).clone(),get=name=>root.getObjectByName(name);
 const hips=get('hips'),body=get('body'),head=get('head');
 const joints=[-1,1].map(side=>({side,thigh:get('thigh'+side),shin:get('shin'+side),shoe:get('foot'+side),arm:get('arm'+side),low:get('low'+side)}));
 const offset=(id+root.scale.x)*3.44;
 let phase=0,blend=0;
 function animate(t,dt,dist,talk=false,sitting=false){
   const spd=dist/Math.max(.001,dt);
   const target=T.MathUtils.clamp(spd/1.1,0,1);
   blend+=(target-blend)*(1-Math.exp(-dt*16));
   const stride=.37+Math.min(.26,spd*.057);
   phase+=dist*Math.PI/(stride*1.49);
   hips.position.y=.904+blend*(.016*Math.cos(phase*2)-.009);
   body.rotation.y=Math.sin(phase)*.092*blend;
   body.rotation.x=.035*spd;
   head.rotation.y=(1-blend)*(talk?.055:.17)*Math.sin(.95*t+offset)-.56*body.rotation.y;
   head.rotation.x=(talk?.045:.019)*Math.sin(t*(talk?4:1.53)+offset)-body.rotation.x*.6;
   if(sitting)hips.position.y=.566;
   for(let {side,thigh,shin,shoe,arm,low} of joints){
     const beat=phase+(side===1?0:Math.PI),a=Math.sin(beat)*blend;
     thigh.rotation.x=-a*stride-.045*blend;
     shin.rotation.x=.04+(.1+.83*Math.pow(Math.max(0,Math.cos(beat)),2))*blend;
     shoe.rotation.x=-thigh.rotation.x-shin.rotation.x+.18*Math.max(0,Math.cos(beat))*blend;
     arm.rotation.z=side*(.16+.022*Math.sin(t*1.7+offset));
     arm.rotation.x=a*stride*.9+.075+(talk&&side===1?-.29:0);
     if(sitting){thigh.rotation.x=-1.48;shin.rotation.x=1.56;shoe.rotation.x=-.08;arm.rotation.x=-.41}
     low.rotation.x=sitting?-.99:-.19-.3*blend-(talk&&side===1?.64+.19*Math.sin(t*3):0);
   }
 }
 return {root,animate};
}
