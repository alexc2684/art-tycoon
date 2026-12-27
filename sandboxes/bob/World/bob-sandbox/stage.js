import * as T from 'three';
import {person} from '../person.js';
import {fisherman} from './bob.js';

// Both views share the same orthographic composition, including when a preview
// is embedded in a viewer without WebGL. Only the local, isolated actors move.
export function stage(images) {
  const canvas=document.querySelector('#actors'),stage=document.querySelector('#stage');
  const player=document.querySelector('#owner'),client=document.querySelector('#customer');
  const still=window.matchMedia('(prefers-reduced-motion: reduce)');
  player.src=images.host;
  client.src=images.guarded;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);
  camera.position.set(0,0,6);
  const host=person('host',0,true),bob=fisherman();
  scene.add(host.root,bob.root);
  const hemi=new T.HemisphereLight(0xfff6e4,0xf9c9b1,1.63);
  scene.add(hemi);
  for(const [color,lux,xyz] of [[0xffe5c3,2.58,[-4,6,5]],[0xffedd6,1.32,[3,3,4]],[0xffd090,2.5,[4,5,-3]]]){
    const lamp=new T.DirectionalLight(color,lux);
    lamp.position.set(...xyz);
    scene.add(lamp);
  }
  let rnd=null, mood='guarded', prop='none', speaker='',until=0,now=0,dirty=true;
  try {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(gl)rnd=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  } catch { rnd=null }
  const fallback=()=>{canvas.hidden=true;stage.classList.remove('live3d');rnd=null};
  canvas.addEventListener('webglcontextlost',fallback);
  function layout(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    // Top of the dialogue meets the actors at the waist. Keep the face
    // silhouettes clear of both the toolbar and The Red Sail.
    const scale=Math.min(w*.42,(h-(w<600?40:57))*.98);
    const top=Math.max(w<641?64:76,Math.min((h-scale*.97)*.82,h-scale*1.8));
    const shift=Math.min(w*.267,Math.max(w*.203,scale*.705),Math.max(420,scale*.71));
    const floor=top+scale*1.94;
    function place(img,x) {
      img.style.width=scale*1.8+'px';
      img.style.left=w/2+x-scale*.9+'px';
      img.style.top=floor-2.25*scale+'px';
    }
    place(player,-shift);place(client,shift);
    const height=Math.ceil(floor+.015*scale);
    const frame=document.querySelector('#print');
    frame.style.width=Math.min(scale*.54,w*.265,h*.51)+'px';
    frame.style.top=Math.floor(Math.min((h+Math.min(110,h*.24))*.5,top+scale*(w<641?.41:.55)))+'px';
    if(rnd){
      rnd.setPixelRatio(Math.min(devicePixelRatio||1,1.8));
      rnd.setSize(w,Math.min(height,h+94));
      camera.left=-w/scale/2;camera.right=-camera.left;
      camera.top=floor/scale;camera.bottom=(floor-Math.min(height,h+94))/scale;camera.updateProjectionMatrix();
      host.root.position.x=-shift/scale;bob.root.position.x=shift/scale;
    }
    dirty=true;
  }
  let last=0;
  function draw(t){
    if(!rnd)return;
    if(!dirty&&(still.matches||t-last<1000/30-1)){requestAnimationFrame(draw);return}
    dirty=false;last=t;now=still.matches?0:t/1000;
    const speaking=!still.matches&&t<until;
    const you=speaking&&speaker==='you';
    host.animate(now,.01,0,you);host.root.rotation.y=.83;
    const head=host.root.getObjectByName('head');
    head.rotation.y=.065+Math.sin(now*.95)*.06;
    head.rotation.x+=(you?.02:.006)*Math.sin(4*now);
    host.root.getObjectByName('body').position.y=.025+.004*Math.sin(2*now);
    bob.root.rotation.y=-.55;
    bob.pose(mood,now,speaking&&speaker==='bob',prop);
    try {rnd.render(scene,camera);stage.classList.add('live3d')}
    catch {fallback();return}
    requestAnimationFrame(draw);
  }
  const observer=new ResizeObserver(layout);
  observer.observe(stage);
  layout();requestAnimationFrame(draw);
  return (s,role='bob')=>{
    mood=s.mood;prop=s.prop;client.src=images[prop==='rod'?'rod':mood];
    speaker=role;until=performance.now()+(role==='you'?820:Math.min(4000,450+s.line.length*29));dirty=true;
  };
}
