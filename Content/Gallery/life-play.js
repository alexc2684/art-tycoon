'use strict';
(function(h){
 const {app,by,icon,btn,esc,art,image,face,artistFace,panel,toast,hide,save,read,who,work,place,date,time,money,locationName,city,B,S}=h;
 const looks=['Ochre & denim','Midnight blue','Studio linen','Mulberry','Olive twill','Denim'];
 let draft={owner:'',name:'Harborlight',look:0};
 let last=performance.now(),lastWrite=0;
 const stamp='<span class="mark"></span>';
 const portrait=(k,r=64)=>HarborPortrait(k,r,true);
 function release(){
   h.world?.release();h.world=null;document.body.classList.remove('inLoft')
 }
 function title(){
   release();h.s=null;hide();const old=read(h.slot);
   const previous=(()=>{try{return [1,2,3].some(i=>localStorage.getItem('arttycoon-orchard-save-'+i)||localStorage.getItem('arttycoon-les-save-'+i))}catch{return false}})();
   app.innerHTML=`<section class="landing">
    <div class="introPage"><div class="row">${stamp}<span class="micro">Alder Cove &nbsp; / &nbsp; New England</span></div>
    <div class="coverTitle"><h1>Art<br>Tycoon<i>✳</i></h1><p>Grandma left you her gallery.<br>What will you make of it?</p>
    ${old?btn('resume','Continue '+esc(old.name)+icon('arrow'),'primary')+btn('new','New story','textbtn'):btn('new','Come home '+icon('arrow',23),'primary')}
    ${old?`<small>Day ${old.day} · ${city(old.city)} · ${money(old.cash)}</small>`:''}</div>
    <div class="row landingFoot">${btn('slots','Saved galleries','textbtn')}${previous&&!window.artPack?'<a href="classic.html">Orchard Street saves</a>':btn('about','How to play','textbtn')}</div></div>
    <div class="bayCover" aria-label="The inherited gallery on the harbor in Alder Cove" role="img" style="background-image:url('${art('cove-room')}')"></div></section>`;
 }
 function slots(){
  panel('On this device','Saved galleries',[1,2,3].map(i=>{
   const g=read(i);return `<div class="bayItem"><div class="grow"><small>Slot ${i}</small><h3>${g?esc(g.name):'Empty'}</h3>${g?`<small>${city(g.city)} · Day ${g.day} · ${money(g.cash)}</small>`:''}</div>${g?btn('load:'+i,'Play','outline'):''}${btn('new:'+i,'New','outline')}</div>`
  }).join('')+(!window.artPack?'<a class="archiveLink" href="classic.html">Open Orchard Street campaign ↗</a>':''),'small')
 }
 function newGame(n){
  const slot=+n||[1,2,3].find(i=>!read(i))||h.slot;
  if(read(slot)){panel('Slot '+slot,'Replace '+read(slot).name+'?',`<p>This replaces the gallery once you start.</p>${btn('create:'+slot,'Start fresh','primary')}${btn('slots','Choose another slot','textbtn')}`,'small');return}
  create(slot)
 }
 function create(n){
  if(h.s)save();release();h.s=null;h.slot=+n;hide();
  draft={owner:'',name:'Harborlight',look:0};
  app.innerHTML=`<section class="landing setup"><div class="bayCover" style="background-image:url('${art('cove-room')}')"></div><div class="introPage">
   ${btn('title',icon('back')+' Back','textbtn')}
   <div class="customize"><div class="micro red">A new chapter</div><h2>Back to Alder Cove</h2>
   <p>You hand in your office badge and take the last ferry home. In your coat pocket, an envelope from Grandma.</p>
   <div class="lookGrid">${looks.map((n,i)=>btn('pickLook:'+i,portrait(i),'appearance'+(!i?' selected':''),false,`aria-label="${n}" aria-pressed="${!i}"`)).join('')}</div>
   <label>Your name<input autocomplete="off" id="newOwner" placeholder="Alex" maxlength="22"></label>
   <label>Gallery name<input id="newGallery" autocomplete="off" maxlength="26" value="Harborlight"></label>
   ${btn('begin','Open the envelope '+icon('arrow'),'primary')}</div>
   <div class="micro">Spring · Year 1</div></div></section>`;
 }
 function begin(){
  const s=h.s=B.init({schema:2,name:by('newGallery').value.trim()||'Harborlight',owner:by('newOwner').value.trim()||'Alex',
   day:1,hour:8,season:0,city:'haven',cash:1250,rep:0,...B.inheritance(),staff:[],roster:[0,1,2,3],items:[],saleBook:[],log:[],mail:[],visitors:[],social:{},decor:{wall:0,floor:0,lights:0},loft:{avatar:draft.look,furniture:{}},open:false,outing:null,meeting:false,speed:1,guided:true,paused:false,visited:{gallery:true},learned:{},queue:[],notes:[],bookmarks:[],records:[],badges:[],lastFair:0,archived:[]});
  B.note(s,'Nia Brooks','Your grandmother saved me a seat at every opening. I’d love to see what you’ve hung. I’ll come by when you open the door.');
  mount();letter()
 }
 function letter(){
   const s=h.s;
   panel('A letter from Grandma','Dear '+s.owner+',',`<div class="letterPage"><p>I left the key under the blue pot. The handle still sticks a little.</p><p>The three pictures are yours. I hung them the way I liked them. Move them around until the room feels like yours.</p><p>There’s ${money(1250)} in the desk and a note from Nia. She’d like to visit.</p><p>Love,<br><em>Grandma</em></p></div>
    ${btn('go:gallery','Look around '+icon('arrow'),'primary')}${btn('works','Arrange the paintings','textbtn')}`,'small')
 }
 function look(){
   panel('Wardrobe','Your look',`<div class="outfitGrid">${looks.map((n,i)=>btn('wear:'+i,portrait(i,70)+'<span>'+n+'</span>',i===h.s.loft.avatar?'selected':'' )).join('')}</div>`)
 }
 function choicesHere(){
  const s=h.s,at=place();
  if(at==='home')return [];
  if(at==='gallery')return s.visitors.map(v=>v.id);
  return S.crowd(s,at);
 }
 function mount(){
   const s=h.s;release();hide();
   app.innerHTML=`<section class="studio bayStudio">
     <div class="bayHud"><div id="where"></div><div id="clockBay"></div><div id="funds"></div><div class="bayTools">${btn('menu',icon('menu',22),'iconbtn',false,'aria-label="Menu"')}</div></div>
     <div class="outside"><div id="loft"></div><div id="paperView" hidden></div><div class="bayTip" id="bayTip"></div><div id="localAction"></div></div>
     <div id="bayDock"></div></section>`;
   if(!h.classic&&window.Orchard3D){
    try{
     h.world=Orchard3D.mount(by('loft'),{harbor:true,state:s,name:s.name,esc,unreal:location.search.includes('unreal=1'),
      motion:()=>!s.reduced,blocked:()=>h.dialog||h.busy,tag:v=>v?.focus!=null&&v.studied?'Looking':'',
      work,first:i=>i<8?2*i:32+2*(i-8),artist:i=>artists[i].name,guest:i=>who(i).name,employee:i=>staff[i]?.name||'Assistant',
      face:i=>face(i,42),neighbors:choicesHere,locals:()=>S.locals(s).map(id=>({id,name:who(id).name.split(' ')[0]})),placeLabel:locationName,image:h.artwork,itemName:i=>fixtures[i].name,
      fairName:()=>s.basel?'Art Basel':city(s.city)+' Art Fair',price:i=>money(fixtures[i].cost),notify:toast,clock:()=>{},save,
      run:command=>h.act(command),buy:i=>h.furnish(i),applied:refresh});
    }catch(e){console.error('Alder Cove world',e)}
   }
   by('loft').hidden=!h.world;by('paperView').hidden=!!h.world;
   document.body.classList.toggle('inLoft',!!h.world);last=performance.now();refresh();save()
 }
 function load(n){
  const s=read(+n);if(!s)return title();
  h.slot=+n;h.s=s;B.init(s);s.paused=false;mount();if(B.event(s))h.event()
 }
 function hud(){
   if(!h.s||!by('clockBay'))return;
   const s=h.s;
   by('clockBay').innerHTML=btn('pause',icon(s.paused?'play':'pause',16)+'<span>'+time()+'</span>','bayClock',false,'aria-label="'+(s.paused?'Resume':'Pause')+'"')+
   btn('sleep',`<span class="longDate">${date()}</span><span class="shortDate">Day ${s.day}</span>`,'whenBay');
   by('funds').innerHTML=btn('ledger',money(s.cash),'bayMoney')+btn('goals',icon('goals',16)+s.rep,'bayRep',false,'aria-label="Reputation and goals"')
 }
 function refresh(){
   const s=h.s;if(!s||!by('where'))return;
   const at=place(),gal=at==='gallery';hud();
   by('where').innerHTML=btn('map',`${stamp}<span>${esc(locationName())}</span>`,'bayName');
   const quick=gal?['door',s.open?'Close gallery':'Open gallery','door']:at==='home'?['sleep','Sleep','sleep']:at==='fair'?['fairboard','Booths','fair']:at==='town'?['map','Town map','town']:at.startsWith('house')?['chat:'+choicesHere()[0],'Talk to '+who(choicesHere()[0]).name.split(' ')[0],'chat']:['counter',at==='cafe'?'Coffee':'Groceries',at];
   by('localAction').innerHTML=btn(quick[0],icon(quick[2],17)+quick[1],gal&&!s.open?'locationAction hot':'locationAction')+(!gal?btn(at==='town'?'go:gallery':'go:town',icon('exit',17)+(at==='town'?'Gallery':'Leave'),'locationAction'):'');
   const contacts=choicesHere();
   const guide=!s.skip&&!s.saleBook.length&&gal&&s.open&&contacts.length?'Meet '+who(contacts[0]).name.split(' ')[0]:null;
   by('bayTip').innerHTML=guide?btn(s.open&&contacts.length?'chat:'+contacts[0]:s.open?'neighbors':'door',guide+icon('arrow',15),'bayPill'):gal&&!s.open?btn('works','Arrange paintings '+icon('works',16),'bayPill'):'';
   const dock=[['map','town','Map'],['works','works','Hang art'],['neighbors','chat','Here'],['journal','journal','Journal'],['mail','mail','Mail'],['business','business','Manage'],['goals','goals','Goals'],[at==='home'?'sleep':'go:home',at==='home'?'sleep':'home',at==='home'?'Sleep':'Home']];
   by('bayDock').innerHTML=dock.map(([a,k,n])=>btn(a,icon(k,22)+`<span>${n}</span>${(a==='neighbors'&&contacts.length||a==='mail'&&s.mail.some(m=>!m.read))?'<i></i>':''}`,'bayTool')).join('');
   if(h.world)h.world.sync();else{
     const view=by('paperView');view.style.backgroundImage=`url("${art(at==='fair'?'s4':'cove-room')}")`;
     view.innerHTML=`<div class="paperInner"><h2>${esc(locationName())}</h2>${gal?`<div class="hangStrip">${s.wall.slice(0,s.capacity).map((id,i)=>btn('piece:'+i,id==null?icon('plus'):image(id),'')).join('')}</div>`:''}<div class="row">${contacts.map(i=>btn('chat:'+i,face(i,58)+who(i).name.split(' ')[0],'paperGuest')).join('')}</div>${!gal?btn(quick[0],quick[1],'primary'):''}</div>`
   }
 }
 function go(target){
   const s=h.s;if(!Object.hasOwn(h.places,target))return;
   if(target==='fair'&&!s.meeting)return h.act('fair');
   if(target!=='gallery'&&s.open){s.open=false;s.visitors=[]}
   s.meeting=target==='fair';s.outing=target==='gallery'||s.meeting?null:target;s.visited[target]=true;
   if(target==='gallery'&&s.loft?.p?.z>5.5){s.loft.p={x:0,z:4.2,f:Math.PI};s.loft.yaw=0}
   hide();refresh()
 }
 function enter(id){
   const s=h.s;if(!s.open||s.visitors.length>=3)return false;
   if(id==null)id=S.arrival(s);
   if(id==null||s.visitors.some(v=>v.id===id))return false;
   const focus=S.focus(s,id),index=[0,1,2].find(n=>!s.visitors.some(v=>v.place===n));
   s.visitors.push({id,focus,place:index,since:s.hour,until:s.hour+(s.fruit?4:2.5)+(s.items.includes(0)?.75:0)});
   if(s.fruit)s.fruit=false;
   s.seenToday??=[];s.seenToday.push(id);s.nextArrival=s.hour+(s.adsUntil>=s.day?.42:1.05);
   return true;
 }
 function door(){
  const s=h.s;if(place()!=='gallery')return go('gallery');
  if(s.open){s.open=false;s.visitors=[]}
  else{s.open=true;s.firstOpen=true;s.paused=false;enter(s.queue.shift());}
  refresh()
 }
 function tick(seconds){
   const s=h.s;if(!s||s.paused||h.dialog||h.busy||h.world?.mode()==='plan'||document.hidden)return;
   const old=Math.floor(s.hour*60);s.hour=Math.min(24,s.hour+seconds/64);
   if(s.hour>=24){h.act('night');return}
   if(old===Math.floor(s.hour*60))return;
   let dirty=false;
   if(s.open){
     for(const v of [...s.visitors]){
       if(v.focus!=null&&s.wall.includes(v.focus)){
         const wall=h.world?.watching?.(v.id);
         const studying=wall===undefined||wall===v.focus;
         if(studying)S.observe(s,v.id,v.focus,s.staff.includes(0)?2:1);
         if(studying&&!v.studied&&s.hour-v.since>.2){v.studied=true;dirty=true}
       }
       if(s.hour>=v.until){
         if(s.staff.includes(1))h.assistSale?.(v);
         s.visitors=s.visitors.filter(x=>x!==v);dirty=true
       }
     }
     if(s.hour>=(s.nextArrival||0)&&s.visitors.length<3){dirty=enter(s.queue.shift())||dirty;s.nextArrival=Math.max(s.hour+.3,s.nextArrival||0)}
   }
   if(dirty||old%10===0)refresh();else hud();
   if(performance.now()-lastWrite>3000){save();lastWrite=performance.now()}
 }
 function menu(){
   const s=h.s;
   panel('Art Tycoon',s.name,`<div class="choices">
    ${btn('dismiss','Resume '+icon('play'))}${btn('look','Your look '+icon('chat'))}${btn('slots','Saved galleries '+icon('journal'))}
    ${btn('about','How to play '+icon('arrow'))}${btn('viewMode',h.world?'Illustrated view':'Walk in 3D')}
    ${btn('dialogueMode','Dialogue · '+(s.localOnly?'Offline':h.noService||!/^https?:$/.test(location.protocol)&&!window.webkit?.messageHandlers?.galleryVoice?'Offline':h.lastModel==='offline'?'Fallback':h.lastModel==='gpt-6-luna'?'Luna':h.lastModel==='gpt-6.2-sol'?'Sol':'Auto'))}
    ${btn('motion','Motion '+(s.reduced?'off':'on'))}${btn('sound','Music '+(h.music?'on':'off'))}
    ${btn('skip',s.skip?'Show first-day hints':'Hide first-day hints')}${btn('title','Save & return to title '+icon('exit'))}</div>
    <small class="savedState">${h.saved?'Saved on this device · Slot '+h.slot:'Storage unavailable'}</small>`,'small')
 }
 function about(){
   panel('Alder Cove','How to play',`<div class="guide"><h3>First morning</h3><p>Open your gallery. Let someone look, ask what catches their eye, then show them a painting. Agree on a price and confirm the sale. Each original sells once.</p>
   <h3>A day in town</h3><p>Visit people in town or at home. Follow up on favors and promises. Your journal fills as you learn. Sleep at home or tap the date to end the day.</p>
   <h3>Walking</h3><p>Tap a destination, drag to look, or use WASD and E. R resets your position. Use the map to travel instantly. Build mode pauses time.</p>
   <h3>Conversations</h3><p>Tap a reply or write your own. Connected games send the conversation and fictional character context to OpenAI for dialogue. Decisions and saves stay in the game.</p>
   <h3>A bigger gallery</h3><p>Check the ledger before weekly expenses. Meet artists at the fair, or explore new locations under Manage.</p></div>`+(h.s&&h.world?btn('reset','Reset position','outline'):'' ))
 }
 Object.assign(h,{mount,refresh,enter,choicesHere,letter,tick});
 h.register({new:newGame,create,begin,resume:()=>load(h.slot),load,slots,letters:letter,menu,about,controls:about,go,door,look,
 title:()=>{save();title()},pickLook:i=>{draft.look=+i;document.querySelectorAll('.appearance').forEach((b,j)=>{b.classList.toggle('selected',j===+i);b.setAttribute('aria-pressed',String(j===+i))})},
 wear:i=>{h.s.loft.avatar=+i;hide()},pause:()=>{h.s.paused=!h.s.paused;hud()},reset:()=>{hide();h.world?.recover()},
 dialogueMode:()=>{h.s.localOnly=!h.s.localOnly;h.noService=false;h.lastModel='';menu()},motion:()=>{h.s.reduced=!h.s.reduced;menu()},sound:()=>{h.music=!h.music;ATSound.enable(h.music);menu()},
 viewMode:()=>{h.classic=!!h.world;mount()}});
 setInterval(()=>{const now=performance.now(),dt=Math.min(.75,(now-last)/1000);last=now;tick(dt)},180);
 title();
 if(location.search.includes('unreal=1'))document.title='ART_READY';
})(window.Bay);
