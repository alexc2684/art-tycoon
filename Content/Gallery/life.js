'use strict';
/* Alder Cove. The browser owns all game state. Each module registers actions;
   the only network operation in a conversation is phrasing a decided turn. */
window.Bay=(()=>{
 const by=id=>document.getElementById(id),app=by('app'),layer=by('overlay'),S=window.LifeSocial,B=window.LifeBusiness,D=window.BayData;
 const key=n=>'art-tycoon-alder-cove-'+n;
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
 const money=x=>(x<0?'−':'')+'$'+Math.abs(Math.round(x||0)).toLocaleString('en-US');
 const icons={
  arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',exit:'M9 3H4v18h5m-1-9h13m-5-5 5 5-5 5',
  close:'M6 6l12 12M18 6 6 18',pause:'M8 5v14m8-14v14',play:'M7 4v16l12-8z',
  town:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
  gallery:'M3 9l9-6 9 6zM5 12v6m5-6v6m4-6v6m5-6v6M3 21h18',
  works:'M3 4h18v16H3zM3 17l6-6 4 4 2-2 6 6M16 8h.1',
  journal:'M4 3h16v18H4zM8 3v18m4-13h5m-5 4h5m-5 4h3',
  mail:'M3 5h18v14H3zM3 6l9 7 9-7',shop:'M5 12V6q0-2 2-2h10q2 0 2 2v6M2 18v-6q0-3 3-1l1 3h12l1-3q3-2 3 1v6zM5 18v3m14-3v3',
  home:'M2 11l10-8 10 8M5 9v12h14V9m-9 12v-8h4v8',sleep:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  menu:'M4 6h16M4 12h16M4 18h16',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  goals:'M12 2l3 7 7 .5-5.5 5 1.5 7-6-4-6 4 1.5-7L2 9.5 9 9z',
  chat:'M3 4h18v13H9l-6 5zM7 9h10m-10 4h5',
  business:'M3 7h18v14H3zM8 7V3h8v4M3 11q9 4 18 0m-9 1v3',
  cafe:'M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h2a3 3 0 1 1 0 6h-2M6 5l1-3m4 3 1-3M2 22h18',
  grocery:'M3 10h18l-2 11H5zM7 10l4-7m6 7-4-7M9 14v3m6-3v3',
  fair:'M3 10h18L19 4H5zM5 10v10h14V10M9 20v-6h5v6M2 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0',
  travel:'M3 16l-1-5 10-4 10 4-2 5M6 9V5h12v4M12 5V2m0 6v8M2 20q2 2 5 0t5 0 5 0 5 0',
  plus:'M5 12h14M12 5v14',check:'M4 12l5 5L20 6',door:'M4 20h16M6 20V4h12v16M14 12h.1'
 };
 const icon=(k,w=20)=>`<svg aria-hidden="true" class="ic" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]||icons.arrow}"/></svg>`;
 const btn=(action,text,cls='bayBtn',disabled=false,attr='')=>`<button type="button" class="${cls}" data-act="${esc(action)}" ${disabled?'disabled':''} ${attr}>${text}</button>`;
 const art=id=>window.artPack?.[id]||'art/'+id+(['d','v'].includes(id[0])||id==='alder-cover'?'.png':id.startsWith('cove-')?'.webp':'.jpg');
 const studies=new Map();
 function artwork(id){
  if(id<96)return art('w'+id);
  // Artists can send new monotypes after selling their complete catalogue.
  // Keep every new composition stable across travel, saves and offline play.
  const w=D.catalog.works[id];
  if(w[0]==='Last Light')return art('cove-window');
  if(w[0]==='Three Pears')return art('cove-fruit');
  if(w[0]==='The Red Sail')return art('cove-boat');
  const key=id+'/'+w[2];if(studies.has(key))return studies.get(key);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');let seed=(id+1)*713+w[2]*125;
  const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const ink=['#ecbd73','#255e63','#d06042','#95b6b7','#27383c','#e9dfcb'];
  ctx.fillStyle=ink[(id+w[2])%6];ctx.fillRect(0,0,512,512);ctx.globalAlpha=.87;
  for(let k=0;k<16;k++){
   ctx.save();ctx.translate(512*rand(),512*rand());ctx.rotate((rand()-.5)*1.6);ctx.fillStyle=ink[Math.floor(rand()*6)];
   if(k%3===0){ctx.beginPath();ctx.arc(0,0,rand()*122+15,0,Math.PI*2);ctx.fill()}
   else ctx.fillRect(-30,-80,rand()*150+20,rand()*300+15);
   ctx.restore();
  }
  ctx.globalAlpha=.19;
  for(let k=0;k<8300;k++){ctx.fillStyle=k%2?'#ffedda':'#253129';ctx.fillRect(rand()*512,rand()*512,rand()*2,rand()*2)}
  const url=canvas.toDataURL('image/jpeg',.87);studies.set(key,url);return url
 }
 const image=(id,cls='bayArt')=>`<img class="${cls}" alt="${esc(work(id).name)}" src="${artwork(id)}">`;
 const face=(id,size=50)=>id>=28?HarborPortrait(id,size):id>=24?`<i class="face neighborFace" style="width:${size}px;height:${size}px;background-position:${id%2*100}% ${id>=26?100:0}%"></i>`:
  `<img class="face" alt="" src="${art('p'+(id<8?id+8:id+24))}" style="width:${size}px;height:${size}px">`;
 const artistFace=(id,size=50)=>`<img class="face" alt="" src="${art('p'+(id<8?id:id+8))}" style="width:${size}px;height:${size}px">`;
 const work=id=>{const x=D.catalog.works[id];return x?{id,name:x[0],price:x[1],a:x[2],medium:x[3],artist:artists[x[2]].name}:null};
 const row=(l,r)=>`<div class="bayRow"><span>${l}</span><b>${r}</b></div>`;
 const who=id=>D.buyers[id];
 const city=k=>({haven:'Alder Cove',boston:'Boston',chicago:'Chicago',nyc:'New York'})[k];
 const place=()=>h.s.meeting?'fair':h.s.outing||'gallery';
 const places={gallery:'Gallery',cafe:'Half Moon Coffee',grocery:'Lucky Pear Grocery',fair:'Art fair',town:'Town',home:'Your cottage',house0:'Nia’s house',house1:'Lenny’s house',house2:'Owen’s house'};
 const locationName=()=>place()==='gallery'?h.s.name:place()==='town'?city(h.s.city):place().startsWith('house')?who(S.crowd(h.s,place())[0]).name.split(' ')[0]+'’s house':place()==='home'&&h.s.city!=='haven'?'Your apartment':places[place()];
 const date=()=>['Spring','Summer','Autumn','Winter'][h.s.season]+' '+(1+(h.s.day-1)%28)+' · Year '+(1+Math.floor((h.s.day-1)/112));
 const time=()=>{const n=Math.min(1440,Math.floor(h.s.hour*60));return ((Math.floor(n/60)%12)||12)+':'+String(n%60).padStart(2,'0')+' '+(n>=720&&n<1440?'PM':'AM')};
 let timer;
 function toast(msg){if(!msg)return;const n=by('notice');n.textContent=msg;n.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('visible'),3100)}
 function read(n){try{const s=JSON.parse(localStorage.getItem(key(n)));return s?.schema===2?s:null}catch{return null}}
 function save(){
   if(!h.s)return;
   try{localStorage.setItem(key(h.slot),JSON.stringify(h.s));localStorage.setItem('baySlot',String(h.slot));h.saved=true}
   catch{if(h.saved)toast('Storage unavailable. This session won’t be saved.');h.saved=false}
 }
 function panel(label,title,body,cls='',back='dismiss'){
   h.ticket++;h.back=back;h.dialog=true;app.inert=true;clearTimeout(timer);by('notice').classList.remove('visible');
   layer.innerHTML=`<div class="scrim"><section class="dialog bayPanel ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header><div><div class="micro red">${esc(label)}</div><h2>${esc(title)}</h2></div>${back?btn(back,icon('close'),'iconbtn',false,'aria-label="Close"'):''}</header><div class="inside">${body}</div></section></div>`;
   layer.querySelector('button:not([disabled])')?.focus({preventScroll:true});h.abort?.abort();h.abort=null;save();
 }
 function hide(){
   h.busy=false;h.ticket++;h.abort?.abort();h.abort=null;h.dialog=false;app.inert=false;layer.innerHTML='';h.back='dismiss';h.refresh?.();
 }
 function actions(map){Object.assign(h.actions,map)}
 function act(key){
   const [k,...args]=key.split(':');if(!h.actions[k]){console.warn('Unknown action',key);return}
   if(h.busy&&key===h.back)h.cancel?.();
   if(h.busy&&key!==h.back&&k!=='dismiss'&&k!=='cancelLine')return;
   const dest=h.actions[k](...args);
   save();return dest;
 }
 const h={by,app,layer,S,B,D,esc,money,icon,btn,art,artwork,image,face,artistFace,work,who,row,city,place,places,locationName,date,time,toast,read,save,panel,hide,
  register:actions,actions:{dismiss:hide},act,slot:1,s:null,world:null,ticket:0,dialog:false,busy:false,back:'dismiss',saved:true,classic:false};
 try{h.slot=Math.min(3,Math.max(1,Number(localStorage.getItem('baySlot'))||1))}catch{}
 document.addEventListener('click',e=>{
   const button=e.target.closest('[data-act]');
   if(button&&!button.disabled){e.preventDefault();act(button.dataset.act)}
   else if(e.target.classList.contains('scrim')&&h.back)act(h.back)
 });
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&h.dialog&&h.back){act(h.back);return}
   if(h.dialog||!h.s||e.ctrlKey||e.altKey||e.metaKey||e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
   const key=({' ':'pause',Escape:'menu',j:'journal',m:'map',i:'works',l:'ledger',o:'door',f:'fair',g:'goals'})[e.key];
   if(key){e.preventDefault();act(key)}
 });
 window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 return h;
})();
