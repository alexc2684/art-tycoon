import {bindPointers} from './pointers.js';
import {mount,bindWorldActions,bindKeyboard} from './desk.js';
import * as T from 'three';
import {bindMusic} from './music.js';
import {RowGame} from './play.js';
import {places,byId} from './row.js';

const $=s=>document.querySelector(s),canvas=$('#world'),pad=$('#pad');
const motion=matchMedia('(prefers-reduced-motion: reduce)'),touch=matchMedia('(pointer:coarse)');


function controls(game,desk){
 const setMusic=bindMusic($('#music'));
 let last='',place=null,touched=false;
 function sync(){
   const g=game,id=g.place,near=g.near(),topic=id?null:byId(g.goal),peek=!id&&g.hover?.startsWith('go:')?byId(g.hover.slice(3)):null;
   const info=near?.id==='steps'&&g.p.z< -3.9;
   const passing=!!(g.entry||g.crossing||g.goal==='leave');
   const key=[id,passing,g.paused,g.wide,near?.id,topic?.id,peek?.id,touched,info].join('/');
   if(key===last)return;
   last=key;
   if(id!==place)setMusic(id);
   if(id!==place&&!g.throughDoor&&!motion.matches)$('#veil').animate([{opacity:.94},{opacity:0}],{duration:270});
   place=id;
   $('#area').textContent=id?'Gallery Row':'Quarry Steps';
   $('#name').textContent=byId(id)?.name??'Gallery Row';
   $('#map').hidden=!!id;$('#map span').textContent=g.wide?'Walk':'Map';
   $('#back').hidden=!id;$('#shade').hidden=!g.paused;
   // Swap both sets of controls in the input event, before the next frame.
   if($('#bar').hidden===g.wide)desk.syncHud();
   $('#bar').hidden=!g.wide;$('#foot').hidden=!!g.wide;
   pad.hidden=!!(g.paused||g.wide||passing);
   $('#visit').hidden=!near||info;
   if(near&&!info)$('#visit').innerHTML='<kbd>E</kbd>'+(near.id==='steps'?'Climb the steps':'Enter '+near.name);
   const hint=topic?'Walking to '+topic.name:peek?peek.name:!touched?'WASD to walk · Drag to look around · Click a shop':info?'Drag to look around · M for the map':'';
   $('#hint').hidden=!!id||!hint;
   $('#hint').textContent=hint;
   if(g.wide)$('#bar').innerHTML=places.map((p,i)=>
     '<button data-act="go:'+p.id+'"><span class="number">'+(i+1)+'</span>'+p.name+'</button>').join('');
 }
 function interacted(){touched=true}
 bindPointers(game,desk,canvas,pad,touch,interacted,sync);
 bindWorldActions(game,()=>{interacted();sync();canvas.focus({preventScroll:true})});
 bindKeyboard(game,()=>{interacted();sync()});
 return sync;
}
async function run(){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
 if(!gl)throw Error('Open this file in a browser with WebGL 2 and hardware acceleration enabled.');
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.08;
 const art={};
 const load=new T.TextureLoader();
 await Promise.all(Object.entries({bay:'window',boat:'boat',fruit:'fruit'}).map(async([id,name])=>{
   const t=await load.loadAsync(window.artPack['cove-'+name]);
   t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;art[id]=t;
 }));
 const g=new RowGame(art,renderer,touch.matches);
 function resize(){
   const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(2820000/(w*h))));
   renderer.setSize(w,h,false);g.resize(w,h)
 }
 resize();
 window.addEventListener('resize',resize);
 const desk=mount(g),sync=controls(g,desk);let previous;
 function loop(now){
   let dt=previous===undefined?0:Math.min((now-previous)/1000,.09);previous=now;
   const elapsed=dt;
   while(dt>.025){g.update(.025);dt-=.025}
   g.update(dt);sync();desk.tick(elapsed);renderer.render(g.scene,g.cam);
   requestAnimationFrame(loop);
 }
 loop(performance.now());$('#intro').hidden=true;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error('The 3D view was interrupted. Reload this file to restart.')});
}
function error(message){$('#intro p').textContent=message;$('#intro').hidden=false}
run().catch(e=>{console.error(e);error(e.message||'The 3D scene could not load. Open the downloaded file in a current desktop browser.')});
