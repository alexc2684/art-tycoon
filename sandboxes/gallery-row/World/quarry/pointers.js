export function bindPointers(game,desk,canvas,pad,touch,interacted,sync){
 const pointer=new Map(),tapLimit=5;
 let steering=null;
 const blocked=()=>game.paused||desk.blocked()||!!game.crossing;
 // Walking and mouse look can coexist. An earlier press must no longer
 // count as a tap if the player has since started steering.
 function consumeTaps(){for(const p of pointer.values())p.consumed=true}
 game.consumeTaps=consumeTaps;
 const hit=e=>{
   const x=2*e.clientX/innerWidth-1,y=1-2*e.clientY/innerHeight;
   return desk.town.hit(x,y)||game.hit(x,y);
 };
 const gap=()=>{const [a,b]=[...pointer.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||blocked())return;
   desk.town.cancel();
   canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   pointer.set(e.pointerId,{x:e.clientX,y:e.clientY,move:0});
   if(pointer.size>1)consumeTaps();
 });
 canvas.addEventListener('pointermove',e=>{
   if(blocked())return;
   const p=pointer.get(e.pointerId);
   if(!p){
     if(e.pointerType==='mouse'){
       const target=hit(e);
       game.hover=target?.id||'';
       canvas.style.cursor=target?.id?'pointer':target?.pos?'crosshair':'grab';
     }
     return;
   }
   const prior=pointer.size===2?gap():0;
   const x=e.clientX-p.x,y=e.clientY-p.y;
   p.x=e.clientX;p.y=e.clientY;p.move+=Math.hypot(x,y);
   if(prior>0){game.zoom(Math.log(prior/Math.max(1,gap())));return}
   if(p.move>tapLimit){
     p.consumed=true;
     interacted();game.hover='';canvas.style.cursor='grabbing';
     game.orbit(x*(touch.matches?.007:.005),y*.004)
   }
 });
 canvas.addEventListener('pointerup',e=>{
   const p=pointer.get(e.pointerId);
   pointer.delete(e.pointerId);canvas.style.cursor='grab';game.hover='';
   if(!p||p.consumed||blocked()||p.move+Math.hypot(p.x-e.clientX,p.y-e.clientY)>tapLimit)return;
   const a=hit(e);interacted();
   if(a?.type)desk.walk(a);
   else if(a?.id)game.action(a.id);
   else if(a?.pos)game.go(a.pos);
   sync()
 });
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
   if(pointer.delete(e.pointerId)&&!pointer.size)canvas.style.cursor='grab'
 });
 canvas.addEventListener('pointerleave',()=>game.hover='');
 canvas.addEventListener('wheel',e=>{
   if(blocked())return;
   e.preventDefault();game.zoom(e.deltaY*.0013)
 },{passive:false});
 function steer(e){
   const rect=pad.getBoundingClientRect(),x=e.clientX-rect.x-rect.width/2,y=e.clientY-rect.y-rect.height/2;
   const m=Math.max(32,Math.hypot(x,y));game.stick={x:x/m,z:-y/m};
   pad.firstElementChild.style.transform='translate('+x/m*29+'px,'+y/m*29+'px)';
 }
 function release(e){
   if(e&&steering!==e.pointerId)return;
   steering=null;game.stick=null;pad.firstElementChild.style.transform=''
 }
 pad.addEventListener('pointerdown',e=>{
   if(blocked()||game.wide||steering!==null||e.button!==0)return;
   consumeTaps();game.finishCrossing();game.stop();interacted();
   steering=e.pointerId;pad.setPointerCapture(steering);steer(e)
 });
 pad.addEventListener('pointermove',e=>{
   if(!blocked()&&steering===e.pointerId&&pad.hasPointerCapture(steering))steer(e)
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,release);
 // A captured pointer can outlive the control that received its press.
 // Discard both the native capture and its pending action before opening UI.
 function cancel(){
   for(const id of pointer.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
   pointer.clear();canvas.style.cursor='grab';game.hover='';
   if(steering!==null&&pad.hasPointerCapture(steering))pad.releasePointerCapture(steering);
   release()
 }
 game.cancelPointers=cancel;
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
}
