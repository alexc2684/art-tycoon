import * as awareness from './awareness.js';
import {optedIn,setPreference,supportsLive,pendingLine,requestLine} from './conversation-ui.js';
import {beginConversation,prepareTurn} from './conversation.js';
import {Career} from './career.js';
import {campaign} from './cloud.js';
import {firstName} from './foundation.js';
import {Journal,btn,esc,choosePage,panel} from './book.js';
import {days,time,dollars} from './rules.js';
import {Town} from './town.js';
import {keepsake} from './keepsakes.js';

const $=id=>document.getElementById(id);
const seed=()=>Math.floor(Math.random()*4294967296);
const keys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e','enter',' ','backspace','shift','m','r','?','h','escape','1','2','3','4']);
export function bindKeyboard(game,afterKey){
 // Option can change the character reported for a held physical key. A
 // modifier must never suppress its release or turn a shortcut into motion.
 const held=new Map();
 window.addEventListener('keyup',e=>{
  const key=e.key.toLowerCase(),code=e.code||key;
  const released=held.get(code)||key;
  held.delete(code);
  if(keys.has(released))game.key(released,false)
 });
 window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(e.ctrlKey||e.altKey||e.metaKey){
   // Some platforms omit keyup entirely for keys released under Command.
   if(key==='meta'){game.keys.clear();held.clear()}
   return
  }
  if(!keys.has(key)||e.target.tagName==='BUTTON'&&['enter',' '].includes(key))return;
  if(!e.repeat)held.set(e.code||key,key);
  e.preventDefault();game.hover='';game.key(key,true,e.repeat);afterKey()
 });
 window.addEventListener('blur',()=>{held.clear();game.keys.clear()})
}
export function bindWorldActions(game,afterAction){
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]');
  if(!button?.dataset.act)return;
  game.hover='';game.action(button.dataset.act);afterAction()
 });
}
// Native horizontal scrolling handles swipes and trackpads. The buttons,
// keyboard and mouse wheel step through the same snap points.
function bindPortfolio(folio,start,select){
 const track=folio.querySelector('.works-track'),slides=[...track.children];
 const count=folio.querySelector('.work-count'),controls=folio.querySelectorAll('[data-step]');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let index=-1,lastWheel=-Infinity;
 function sync(){
  const next=Math.max(0,Math.min(slides.length-1,Math.round(track.scrollLeft/track.clientWidth)));
  if(index===next)return;
  index=next;select?.(slides[index].dataset.work);
  count.textContent=(index+1)+' of '+slides.length;
  slides.forEach((slide,i)=>{slide.inert=i!==index});
  for(const button of controls)button.disabled=index+Number(button.dataset.step)<0||index+Number(button.dataset.step)>=slides.length;
 }
 function move(step){
  track.scrollTo({left:(index+step)*track.clientWidth,behavior:reduced.matches?'instant':'smooth'})
 }
 track.scrollLeft=start*track.clientWidth;
 sync();
 track.addEventListener('scroll',sync);
 for(const button of controls)button.addEventListener('click',()=>move(Number(button.dataset.step)));
 track.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
  const step=Math.sign(e.deltaY);
  if(index+step<0||index+step>=slides.length)return;
  e.preventDefault();
  if(e.timeStamp-lastWheel>300)move(step);
  lastWheel=e.timeStamp
 },{passive:false});
 return move
}
export function mount(game,makeCampaign=campaign){
 const folio=$('folio'),actions=$('actions'),almanac=$('almanac'),nudge=$('nudge');
 const sim=new Career(seed()),book=new Journal(sim);
 let saveIssue='',status='',dirty=true,clock=0,saveIn=15,view,route='',page=null,
  lastHUD='',lastTime='',lastHint='',message='',fade=0,paused=false;
 const cloud=makeCampaign({
  show:next=>{
   // Restoring a session may finish while the player is reviewing Settings.
   if(route==='settings'&&page.back==='menu'&&next.style==='title-screen'&&!cloud.busy)return;
   display(next,'cloud')
  },
  play(raw,fresh){
   town.cancel();sim.restore(raw);awareness.bind(sim,town);clock=0;paused=false;game.load(sim.s.location);
   lastTime=lastHint='';dismiss();flash(fresh?'Welcome to Harborlight.':'Welcome back to Harborlight.')
  },
  notify(issue,detail){
   saveIssue=issue;status=detail;lastTime='';
   const warning=folio.querySelector('.savewarning');
   if(warning){warning.hidden=!issue;warning.textContent=issue}
   const saved=folio.querySelector('.save-status');
   if(saved)saved.textContent=detail
  }
 });
 book.live=optedIn();
 let cancelLine=null;
 const abortReply=()=>{if(cancelLine)cancelLine();cancelLine=null};
 const town=new Town(game);
 awareness.bind(sim,town);
 // A new route, approach or panel supersedes older input, whether it came
 // from a world action, an on-screen control or a career shortcut.
 game.beforeAction=()=>{game.cancelPointers?.();town.cancel()};
 function refresh(){
  view=sim.view();dirty=false;
 }
 refresh();town.update(0,view);
 function flash(msg,seconds=5){
  if(!msg)return;
  message=msg;fade=seconds
 }
 function save(manual=false){
  if(!cloud.active)return;
  sim.s.location=game.place;saveIn=15;
  return cloud.save(sim.snapshot(),manual)
 }
 const touch=()=>{dirty=true;lastHUD='';save()};
 function dismiss(){
  if(!cloud.active||cloud.busy)return;
  abortReply();
  if(folio.open)folio.close();
  document.body.classList.remove('inbook');
  awareness.leave(sim);
  folio.innerHTML='';town.setSpeaking(null);route='';page=null;
  $('world').focus({preventScroll:true});
  game.keys.clear();game.stick=null;
  if(sim.notice){flash(sim.notice);sim.notice=''}
  touch()
 }
 function display(next,to){
  abortReply();
  game.beforeAction();
  game.keys.clear();game.stick=null;
  if(!game.crossing&&!game.entry)game.stop();
  if(to!=='cloud'&&to!=='settings')touch();
  const calendar=['clock','speed','wait'].includes(to.split(':')[0]);
  page=calendar?book.clock(status):next;route=to;
  const warning='<div class="savewarning" role="alert"'+(saveIssue?'':' hidden')+'>'+esc(saveIssue)+'</div>';
  town.setSpeaking(page.speaker||null);
  folio.className=page.style;
  folio.setAttribute('aria-label',page.title);
  folio.innerHTML=page.style==='title-screen'?page.body:
   '<div class="top">'+(page.back?btn(page.back,'←','prev'):'')+
   '<div><b>'+esc(page.eyebrow)+'</b><h2>'+esc(page.title)+'</h2></div>'+
   (calendar?btn('settings','Settings','open-settings'):'')+
   (to==='cloud'||to==='settings'&&!cloud.active?'':btn('close','×','quit'))+
   '</div><div class="body">'+warning+page.body+'</div>';
  folio.querySelector('.quit')?.setAttribute('aria-label','Close');
  folio.querySelector('.prev')?.setAttribute('aria-label','Back');
  for(const img of folio.querySelectorAll('[data-art]'))img.src=window.artPack[img.dataset.art];
  document.body.classList.add('inbook');
  if(!folio.open)folio.showModal();
  if(page.style==='portfolio'){
   const current=page;
   page.move=bindPortfolio(folio,page.start,k=>{if(page===current)awareness.select(sim,current.artist,k)})
  }
  (folio.querySelector('#cloudEmail,#cloudCode,#cloudBeta,#voiceMode:enabled')||folio.querySelector('.quit')||folio.querySelector('button:not(:disabled)')||folio).focus({preventScroll:true});
 }
 function walk(target){
  game.beforeAction();
  if(folio.open)dismiss();
  if(target?.type==='talk')awareness.approach(sim,target.id);
  if(!target||!town.approach(target,interact))flash('They’ve moved. Choose Here to find them again.');
 }
 function interact(t){
  if(t.type==='talk')navigate('approached:'+t.id);
  else if(t.type==='hang')navigate('inventory:stock:'+t.slot);
  else navigate(t.owner?'view:'+t.id+':sample:'+t.owner:'inspect:'+t.id)
 }
 function travel(place){
  game.beforeAction();
  if(folio.open)dismiss();
  if(game.place)game.load(null);
  if(place==='waterfront'||place==='street'){
   game.go(place==='waterfront'?{x:-11.54,z:6.73}:{x:-3.48,z:4.54})
  }else game.visit(place)
 }
 // The calendar covers the scene. Run travel before each minute of
 // browsing, including after comparing frames or admitting a new visitor.
 function waitForArrival(){
  const scene=sim.view();
  town.update(0,scene);
  for(let i=0;i<20&&!town.arrived;i++)town.update(.05,scene);
  return town.arrived
 }
 function navigate(to){
  const [act,x,y,z,who]=to.split(':'),s=sim.s;
  book.present=town.arrived?s.visit?.id:null;
  if(cloud.busy)return;
  if(act==='close'){dismiss();return}
  if(cancelLine)return;
  if(act==='settings'||act==='voice'){
   if(act==='voice'){
    if(route!=='settings'||!supportsLive())return;
    book.live=!book.live;setPreference(book.live)
   }
   const body='<button type="button" id="voiceMode" data-career="voice" aria-pressed="'+book.live+
    '" aria-describedby="voiceNotice"'+(supportsLive()?'':' disabled')+'>'+
    'Live dialogue<span aria-hidden="true">'+(book.live?'On':'Off')+'</span></button>'+
    '<p id="voiceNotice">When live dialogue is on, your replies and scene details go to the AI service.</p>';
   return display(panel('Settings',body,cloud.active?'clock':'menu','narrow settings','Alder Cove'),'settings')
  }
  if(['cloud','new','load','slot','menu'].includes(act)){
   const field=x==='send'&&$('cloudEmail')||x==='verify'&&$('cloudCode')||x==='unlock'&&$('cloudBeta');
   if(field&&!field.reportValidity())return;
   return cloud.handle(to,field?(x==='unlock'?field.value:field.value.trim()):'')
  }
  if(!cloud.active)return;
  if(['ask','say','typed','pitch'].includes(act)){
   if(act!=='pitch'&&page?.speaker!==x)return;
   const text=act==='typed'?$('replyText')?.value:act==='pitch'?$('pitchText')?.value:'';
   if(act==='pitch'&&s.visit?.id===x&&s.people[x].met)beginConversation(sim,x);
   const ticket=prepareTurn(sim,to,text||'');
   if(!ticket){if(act==='typed')$('replyText')?.focus();return}
   const finish=out=>{
    cancelLine=null;
    if(!folio.open)return;
    if(!out){display(book.talk(x),'chat:'+x);return}
    display(book.completedTurn(out),out.offer?'offer:'+x:'chat:'+x)
   };
   if(!ticket.packet||!book.live){finish(ticket.commit());return}
   if(!ticket.reserveLive()){
    finish(ticket.commit({fallback:true,reason:'encounter_limit'}));return
   }
   // display saves the reservation before pendingLine starts the request.
   display(book.talk(x,'',true),'thinking:'+x);
   cancelLine=pendingLine(ticket,finish,(packet,signal)=>requestLine(packet,signal,cloud.dialogueFetch));
   return
  }
  if(act==='travel'){travel(x);return}
  if(act==='walk'||act==='talk'){
   const target=town.here().find(t=>act==='talk'?t.type==='talk'&&t.id===x:
    t.type===x&&(!y||t.id===y)&&(!z||+z===t.slot)&&(!who||who===t.owner));
   walk(target);return
  }
  if(act==='open'){
   if(game.place!=='gallery')return travel('gallery');
   game.cancelPointers?.();
   if(s.open)sim.close();
   else if(!sim.open()){navigate('clock');return}
   touch();return
  }
  if(act==='pause'){paused=!paused;flash(paused?'Time paused · Space resumes':'Clock running');return}
  if(act==='save'){save(true);return navigate('clock')}
  if(act==='zoom'||act==='view'||act==='show'||act==='inspect')sim.notice='';
  if(act==='tomorrow'){clock=0;paused=false}
  display(choosePage(book,to,{status,waitForArrival,items:town.here(),price:$('price')?.value}),to);
 }
 almanac.innerHTML=btn('clock','<span></span><strong></strong><span></span>');
 const clockButton=almanac.firstElementChild;
 clockButton.title='Calendar, settings and saves (T)';
 function hud(){
  const s=sim.s,v=s.visit,near=town.near(),indoor=game.place==='gallery';
  const hidden=game.paused||game.wide||folio.open||!!game.entry||!!game.crossing;
  almanac.hidden=hidden;actions.hidden=hidden;
  if(hidden){nudge.hidden=true;return}
  const stamp=[s.day,s.minute,s.cash,paused,s.open,s.speed,saveIssue].join();
  if(stamp!==lastTime){
   lastTime=stamp;
   clockButton.children[0].textContent=days[(s.day-1)%7].slice(0,3)+' '+s.day+' · '+(paused?'Paused':time(s.minute));
   clockButton.children[1].textContent=dollars(s.cash);
   clockButton.children[2].textContent=saveIssue?'Unsaved':s.open?'Open':'';
   clockButton.children[2].className=saveIssue?'risk':'';
   clockButton.children[2].hidden=!s.open&&!saveIssue;
   clockButton.title=saveIssue?'Unsaved · Open the clock to retry':'Calendar, settings and saves (T)';
  }
  const call=indoor&&v&&town.arrived?'talk:'+v.id:null;
  const nearby=near&&(!game.near()||game.near().id==='steps')&&!game.atDoor()&&!town.pending;
  const marker=nearby?near.type+near.id+near.slot:'';
  const busy=!!(game.route.length||town.pending);
  const end=s.minute>=s.rules.night*60;
  const key=[game.place,s.open,s.unread,s.pinnedGift,call,marker,paused,end,s.minute>=s.rules.hours[1]*60,!!s.firstVisit,busy].join();
  if(key!==lastHUD){
   lastHUD=key;
   const caption=nearby?(near.type==='talk'?'Talk to '+firstName(near.id):near.type==='inspect'?'Inspect artwork':'Hang a work'):'';
   const open=indoor?btn('open',s.open?'Close doors':s.minute>=s.rules.hours[1]*60?'After hours':'Open gallery','hot'):
    !s.firstVisit?btn('travel:gallery','To gallery','hot'):'';
   actions.innerHTML=(paused?btn('pause','Resume clock','call'):end?btn('sleep','Finish the day','call'):call?btn(call,'Talk to '+firstName(v.id),'call'):
     nearby?btn('near',esc(caption),'call'):'')+
    '<div class="dock">'+btn('here','Here')+btn('inventory','Artwork')+
    btn('journal',(s.pinnedGift?keepsake(s.pinnedGift):'')+'Journal'+(s.unread?'<i></i>':''))+open+'</div>';
  }
  let tip='';
  if(!busy){
   if(fade>0)tip=esc(message);
   else if(!s.firstVisit&&!indoor&&s.day===1&&!game.near())tip='<div><b>Your first morning</b>Grandma left you Harborlight and four works. Open the gallery to meet your first customer.</div>';
   else if(indoor&&v)tip=esc(firstName(v.id)+' · '+(town.arrived?v.remark:'On the way to the wall…'));
   else if(indoor&&!s.open&&s.minute<s.rules.hours[1]*60)tip='Open the doors to welcome collectors. The clock pauses while you talk.';
   else if(s.open&&v)tip=esc(firstName(v.id)+' is at Harborlight.');
   else if(indoor&&s.open)tip='Open until '+time(s.rules.hours[1]*60)+' · Invite a collector from your journal.';
  }
  if(tip!==lastHint){nudge.innerHTML=tip;lastHint=tip}
  nudge.hidden=!tip
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-career]');
  if(!button?.dataset.career||button.disabled)return;
  e.preventDefault();
  if(cancelLine&&button.dataset.career!=='close')return;
  if(button.dataset.career==='near')walk(town.near());
  else navigate(button.dataset.career)
 });
 function escape(){
  if(route==='cloud'||route==='settings'){if(page.back)navigate(page.back);return}
  dismiss()
 }
 folio.addEventListener('cancel',e=>{e.preventDefault();escape()});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(folio.open){
   e.stopImmediatePropagation();
   if(e.isComposing||e.keyCode===229)return;
   if(k==='escape'){e.preventDefault();escape()}
   else if(page?.move&&(k==='arrowleft'||k==='arrowright')){
    e.preventDefault();if(!e.repeat)page.move(k==='arrowleft'?-1:1)
   }
   else if(cancelLine){if(k==='enter'||k===' ')e.preventDefault();return}
   else if(e.target.tagName==='TEXTAREA'||e.target.id==='replyText'){
    if(e.target.id==='replyText'&&k==='enter'&&!e.shiftKey){
     e.preventDefault();if(!e.repeat&&page?.speaker)navigate('typed:'+page.speaker)
    }
    return
   }
   else if(['1','2','3'].includes(k)&&e.target.tagName!=='INPUT'){
    const option=folio.querySelector('[data-reply="'+k+'"]');
    if(option?.dataset?.career){e.preventDefault();if(!e.repeat)navigate(option.dataset.career)}
   }
   else if(k==='backspace'&&e.target.tagName!=='INPUT'&&page?.back){e.preventDefault();navigate(page.back)}
   else if(k==='enter'&&e.target.id==='price'){e.preventDefault();navigate('setprice:'+route.split(':')[1])}
   else if(k==='enter'&&['cloudEmail','cloudCode','cloudBeta'].includes(e.target.id)){
    e.preventDefault();if(!e.repeat)navigate({cloudEmail:'cloud:send',cloudCode:'cloud:verify',cloudBeta:'cloud:unlock'}[e.target.id])
   }
   return
  }
  if(e.target.tagName==='BUTTON'&&['enter',' '].includes(k))return;
  if(game.paused||game.wide||game.entry||game.crossing||e.repeat)return;
  if(['w','a','s','d','e','arrowup','arrowdown','r','m','h','?','escape','backspace','1','2','3','4'].includes(k))town.cancel();
  const shortcut={j:'journal',t:'clock',i:'inventory',n:'here',o:'open',' ':'pause'}[k];
  if(shortcut){e.preventDefault();e.stopImmediatePropagation();navigate(shortcut)}
  else if((k==='e'||k==='enter')&&(!game.near()||game.near().id==='steps')&&!game.atDoor()){
   const t=town.near();
   if(t){e.preventDefault();e.stopImmediatePropagation();walk(t)}
  }
 },true);
 for(const el of [$('pad'),$('header'),$('bar'),$('foot')])el.addEventListener('pointerdown',()=>town.cancel());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 window.addEventListener('pagehide',()=>{if(cancelLine)dismiss();else save()});
 cloud.start();
 return {
  town,walk,syncHud:hud,
  blocked:()=>folio.open,
  tick(dt){
   const s=sim.s;
   if(!cloud.active){hud();return}
   if(s.location!==game.place){s.location=game.place;touch()}
   const active=!game.paused&&!game.wide&&!folio.open&&!document.hidden;
   if(active){
    if(!paused&&!town.pending){
     clock+=dt*s.rules.minutesPerSecond*s.speed;
     if(clock>=1){
      const t=Math.floor(clock);clock-=t;
      const before=s.sequence;
      sim.advance(t,town.arrived);
      dirty=true;
      if(before!==s.sequence)save()
     }
    }
    fade=Math.max(0,fade-dt);saveIn-=dt;
    if(saveIn<=0)save();
    if(sim.notice){flash(sim.notice);sim.notice=''}
   }
   if(dirty)refresh();
   awareness.track(sim);
   town.update(folio.open&&!page?.speaker?0:dt,view);
   hud();
  }
 }
}
