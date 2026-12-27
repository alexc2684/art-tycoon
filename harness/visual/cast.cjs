// Exercise the dynamic Town adapter in addition to the original static
// storefront checks. Portrait lenses inspect models. The wider and phone
// views below use the gameplay camera, with visitors and the actual easels.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const [gameDir,out]=process.argv.slice(2).map(v=>path.resolve(v));
const result={ok:false,renderer:'CPU · Town schedule fixture, gameplay lenses and model close-ups',shots:[],checks:[],visible:{}};
fs.mkdirSync(out,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(out,name),data);
const load=file=>import(pathToFileURL(path.join(gameDir,'World/quarry',file)));
const check=(name,ok,detail)=>result.checks.push({name,ok:!!ok,detail});
async function run(){
  const {game:g,T,render,createCanvas}=await require('./runtime.cjs')(gameDir,true);
  const {Town}=await load('town.js');
  const {PEOPLE,ARTISTS,COLLECTORS,WORKS}=await load('content.js');
  const works=Object.values(WORKS),ids=[...COLLECTORS,...ARTISTS];
  // Use each person's first scheduled place at once. This deliberately puts
  // the maximum cast on screen, independent of clock progression.
  const people=Object.fromEntries(ids.map(id=>[id,{
    name:PEOPLE[id].name,artist:ARTISTS.includes(id),
    place:PEOPLE[id].schedule.find(([,where])=>where)?.[1],
    sample:works.find(w=>w.artist===id&&w.release===0)
  }]));
  const view={people,visit:null,wall:['bay','fruit','boat'].map(id=>WORKS[id])};
  const town=new Town(g),tick=()=>{g.update(.025);town.update(.025,view)};
  const settle=(n=100)=>{for(let i=0;i<n;i++)tick()};
  settle(2);
  const actors=Object.fromEntries([...town.actors].map(([id,a])=>[id,a.root]));
  const tags=new Map(),keys=[];
  function register(id,root){if(!root)throw Error('Missing '+id);keys.push(id);tags.set(root,keys.length)}
  register('player',g.player.root);
  for(const id of ids)register(id,actors[id]);
  for(const id of ARTISTS)register('easel-'+id,town.easel[id].print);
  // Keep the print's pixel count independent of its supporting frame and legs.
  register('stand-ines',town.easel.ines.root);
  for(const [i,frame] of g.rooms.gallery.frames.entries())register('slot-'+i,frame.root);
  const tag=o=>{for(let p=o;p;p=p.parent)if(tags.has(p))return tags.get(p);return 0};
  const sheet=createCanvas(1800,2100),p=sheet.getContext('2d');
  p.fillStyle='#153532';p.fillRect(0,0,sheet.width,sheet.height);p.fillStyle='#f9efd8';p.font='bold 17px Arial';
  function shot(id,caption,camera,required){
    const w=camera.aspect<1?390:800,h=camera.aspect<1?844:450;
    const {canvas,mask}=render(g.scene,camera,w,h,tag),counts=new Uint32Array(keys.length+1);
    for(const n of mask)counts[n]++;
    const index=result.shots.length,name=id+'.png';
    const x=(index%4)*450,y=Math.floor(index/4)*300;
    const scale=Math.min(435/w,252/h);
    p.drawImage(canvas,x+(450-w*scale)/2,y+8,w*scale,h*scale);p.fillText(caption,x+10,y+284);
    result.shots.push(name);save(name,canvas.toBuffer('image/png'));
    result.visible[id]=Object.fromEntries(keys.map((key,i)=>[key,counts[i+1]]));
    const evidence=[],failure=[];
    const silhouettes=id==='cafe'?['nia','ines','easel-ines','stand-ines','player']:
      id.startsWith('talk-')?Object.keys(required):
      /^(visit|center|left)-/.test(id)?['bob','player']:[];
    if(silhouettes.length){
      const atEdge=new Set();
      for(let i=0;i<mask.length;i++){
        const key=keys[mask[i]-1];
        if(!silhouettes.includes(key))continue;
        const x=i%w;
        if(x<3||x>=w-3||i<3*w||i>=(h-3)*w)atEdge.add(key);
      }
      check('Full silhouettes · '+id,!atEdge.size,atEdge.size?'Edge clipping on '+[...atEdge].join(', '):silhouettes.join(', ')+' clear all four edges');
    }
    for(const [key,min] of Object.entries(required)){
      const count=result.visible[id][key]||0,area=count/(w*h);
      if(area<min)failure.push(key+' missing or occluded');
      const root=actors[key];
      if(root&&min>=.02){
        const face=root.localToWorld(new T.Vector3(0,1.61,.045)).project(camera);
        const fx=Math.round((face.x+1)*w/2),fy=Math.round((1-face.y)*h/2);
        if(fx<4||fy<4||fx>=w-4||fy>=h-4||mask[fy*w+fx]!==tags.get(root))failure.push(key+' face occluded');
      }
      evidence.push(key+' '+(area*100).toFixed(2)+'%');
    }
    check(caption,!failure.length,[...failure,...evidence].join(', '));
  }
  const room=place=>{g.load(place);if(!place)g.reset();g.resize(800,450);settle()};
  for(const id of ids){
    const actor=town.actors.get(id);
    room(actor.space);
    const studio=town.easel[id];
    const center=actor.root.getWorldPosition(new T.Vector3());
    if(studio)center.lerp(studio.root.getWorldPosition(new T.Vector3()),.5);
    const a=studio?studio.root.rotation.y+(id==='ines'?-.33:0):actor.root.rotation.y;
    const lens=new T.PerspectiveCamera(45,16/9,.045,170);
    const aim=center.clone(),d=studio?3.14:2.72;
    aim.y+=1.07;
    lens.position.set(center.x+Math.sin(a)*d,center.y+1.54,center.z+Math.cos(a)*d);
    lens.lookAt(aim);
    shot(id,PEOPLE[id].name,lens,{[id]:.02,...(studio?{['easel-'+id]:.015}:{})});
  }
  for(const [place,caption,visible] of [
    [null,'Waterfront · full cast',{player:.003,bob:.002,andy:.001}],
    ['insurance','Insurance office · studio',{player:.025,ethan:.003,kit:.003,'easel-kit':.001}],
    ['cafe','Coffee shop · studio',{player:.025,julia:.003,nia:.003,ines:.003,'easel-ines':.001,'stand-ines':.001}]
  ]){
    room(place);shot(place||'street',caption,g.cam,visible);
  }
  room('gallery');
  view.visit={id:'bob',slot:2};tick();
  for(let i=0;i<900&&!town.arrived;i++)tick();
  check('Bob at The Red Sail',town.arrived,'Scheduled visitor reached the exhibition');
  settle(26);
  for(const [w,h] of [[800,450],[390,844]]){
    g.resize(w,h);settle(8);
    shot('visit-'+w,'Bob at the gallery · '+w+' × '+h,g.cam,{player:.018,bob:.003,'slot-2':.006});
  }
  for(const [slot,tag] of [[0,'left'],[1,'center']]){
    view.visit={id:'bob',slot};tick();
    for(let i=0;i<900&&!town.arrived;i++)tick();
    check('Bob at '+tag+' frame',town.arrived,'Viewing position reached');
    settle(26);
    for(const [w,h] of [[800,450],[390,844]]){
      g.resize(w,h);settle(8);
      shot(tag+'-'+w,'Bob at '+tag+' frame · '+w+' × '+h,g.cam,{player:.018,bob:.003,['slot-'+slot]:.006});
    }
  }
  view.visit=null;view.wall[2]=null;settle(450);
  g.resize(800,450);
  shot('sold','After the sale · empty hook',g.cam,{player:.03,'slot-0':.009,'slot-1':.009,'slot-2':.0002});
  view.wall=['ruby','may','kit'].map(id=>people[id].sample);settle(20);
  check('Studio and gallery exclusivity',view.wall.every(w=>!town.easel[w.artist].sample),
    'Hanging each studio sample removed the same print from its easel');
  for(const [w,h] of [[800,450],[390,844]]){
    g.resize(w,h);settle(8);
    shot('mounted-'+w,'New exhibition · '+w+' × '+h,g.cam,{player:.018,'slot-0':.006,'slot-1':.006,'slot-2':.006});
  }
  for(const width of [800,390]){
    for(const [slot,tag] of ['left','center','visit'].entries()){
      const visible=result.visible[tag+'-'+width]['slot-'+slot];
      const full=result.visible['mounted-'+width]['slot-'+slot];
      check('Unobstructed frame '+(slot+1)+' · '+width,full>0&&visible>=full*.995,visible+' of '+full+' pixels visible');
    }
  }
  view.wall=['bay','fruit','boat'].map(id=>WORKS[id]);
  // The narrow entry camera faces the staff. Walk over to each artist to
  // check the conversation camera without setting its orientation by hand.
  for(const [place,caption,staff,artist] of [
    ['cafe','Coffee shop','julia','ines'],
    ['insurance','Insurance office','ethan','kit']
  ]){
    room(place);g.resize(390,844);settle(8);
    shot(place+'-390',caption+' · 390 × 844',g.cam,{player:.025,[staff]:.006});
    town.approach({type:'talk',id:artist},target=>town.setSpeaking(target.id));
    for(let i=0;i<650&&town.pending;i++)tick();
    settle(26);
    check('Conversation · '+artist,town.speaking===artist&&town.portrait.blend===1,
      'Speaker '+(town.speaking||'none')+', camera blend '+town.portrait.blend);
    shot('talk-'+artist+'-390',PEOPLE[artist].name+' · conversation · 390 × 844',g.cam,{[artist]:.05});
    town.setSpeaking(null);settle(16);
  }
  save('sheet.jpg',sheet.toBuffer('image/jpeg',93));
  check('Cast and exhibition coverage',result.shots.length===ids.length+16&&ids.length===12,result.shots.length+' views');
}
run().catch(error=>check('Cast render',false,error.stack)).finally(()=>{
  result.ok=result.checks.length>0&&result.checks.every(c=>c.ok);
  save('result.json',JSON.stringify(result,null,2)+'\n');
  for(const c of result.checks.filter(c=>!c.ok))console.error(c.name+' — '+c.detail);
  console.log('Cast and gallery · '+result.shots.length+' views · '+result.checks.length+' checks');
  if(!result.ok)process.exitCode=1;
});
