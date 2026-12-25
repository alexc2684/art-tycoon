
'use strict';
const el=id=>document.getElementById(id), app=el('app'), layer=el('overlay');
const art=id=>window.artPack?window.artPack[id]:'art/'+id+(['d','v'].includes(id[0])?'.png':'.jpg');
const face=(id,size=58)=>id>=48?
  `<i class="face neighborFace" aria-hidden="true" style="width:${size}px;height:${size}px;background-position:${(id%2)*100}% ${id<50?0:100}%"></i>`:`<img alt="" class="face" style="width:${size}px;height:${size}px" src="${art('p'+id)}">`;
const img=(w,cls='')=>`<img class="${cls}" alt="${works[w].name}" src="${art('w'+w)}">`;
const ico={
 nearby:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
 cafe:'M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 10h2a3 3 0 1 1 0 6h-2M6 6c-2-2 2-2 0-4m5 4c-2-2 2-2 0-4M2 22h17',
 grocery:'M12 7c-4-1-4 4-6 6-5 6 0 9 6 9s11-3 6-9c-2-2-2-7-6-6zm0 0-2-5m2 5q1-5 7-5-1 5-7 5z',
 arrow:'M3 12h17m-6-6 6 6-6 6',back:'M21 12H4m6-6-6 6 6 6',down:'m6 9 6 6 6-6',
 x:'m6 6 12 12M18 6 6 18',check:'m4 13 5 5L20 6',question:'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3v.2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 mute:'M11 4 6 9H3v6h3l5 5zM16 9l6 6m0-6-6 6',volume:'M11 4 6 9H3v6h3l5 5zM15 8q4 4 0 8m3-11q7 7 0 14',
 works:'M3 4h18v16H3zM3 17l6-6 4 4 2-2 6 6M16 8h.1',
 ledger:'M4 4h16v17H4zM8 4v17m4-12h5m-5 4h5',
 staff:'M10 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M1 20v-2q0-4 6-4t6 4v2M17 5a3 3 0 1 1 0 6m-1 3q6 0 6 5v1',
 shop:'M5 12V6q0-2 2-2h10q2 0 2 2v6M2 18v-6q0-3 3-1l1 3h12l1-3q3-2 3 1v6zM5 18v3m14-3v3',
 mail:'M2 5h20v14H2zM2 6l10 8L22 6',
 fair:'M3 10h18L19 4H5zM5 10v10h14V10M9 20v-6h5v6M2 10v1a3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5 0v-1',
 pause:'M8 5v14m8-14v14',play:'M6 4v16l14-8z',next:'M4 5v14l12-7ZM20 5v14',
 trophy:'M6 3h12v5q0 7-6 7T6 8zM6 5H2v2q0 5 5 5m11-7h4v2q0 5-5 5m-5 3v5m-5 1h10',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
 note:'M4 3h16v13l-5 5H4zM15 21v-5h5M8 8h8m-8 4h6',menu:'M4 6h16M4 12h16M4 18h16',
 plus:'M5 12h14M12 5v14',swap:'M3 7h17l-4-4M21 17H4l4 4',
 door:'M4 20h16M6 20V4h12v16M14 12h.1',
 star:'m12 2 3 7 7 .5-5.5 5 1.5 7-6-4-6 4 1.5-7L2 9.5 9 9z',
 info:'M12 11v6m0-10v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0'
};
const icon=(k,w=20)=>`<svg class="ic" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k==='pause'?3.5:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ico[k]}"/></svg>`;
const btn=(act,txt,cls='',attr='')=>`<button type="button" class="${cls}" data-act="${act}" ${attr}>${txt}</button>`;
const ib=(act,k,title)=>btn(act,icon(k),'iconbtn',`title="${title}" aria-label="${title}"`);
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const tags=(n,tail)=>`<span class="tag">${n}</span>${tail?' '+tail:''}`;
const mark='<span class="mark"></span>';
const artLogo=`${mark}<b>Art Tycoon</b>`;
const utc=location.search.includes('unreal=1');
const touchUI=!utc&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches);
if(touchUI){
  document.documentElement.classList.add('touch');
  // Keep counteroffers inside the visible area above the keyboard.
  const viewport=window.visualViewport;
  if(viewport){
    const sizeSheet=()=>{
      if(viewport.scale>1.02)return;
      const root=document.documentElement.style;
      root.setProperty('--sheetH',viewport.height+'px');
      root.setProperty('--sheetTop',viewport.offsetTop+'px');
    };
    viewport.addEventListener('resize',sizeSheet);
    viewport.addEventListener('scroll',sizeSheet);
    window.addEventListener('focusin',()=>requestAnimationFrame(sizeSheet));
    sizeSheet()
  }
}
const touchCopy=(normal,short)=>'<span class="longText">'+normal+'</span><span class="shortText">'+short+'</span>';

let slot=1;
// Keep earlier builds playable. Read an original slot until its first
// neighborhood autosave, then keep the two campaigns independent.
const keyFor=i=>'arttycoon-orchard-save-'+i;
const slotData=i=>localStorage.getItem(keyFor(i))??localStorage.getItem('arttycoon-les-save-'+i);
try{slot=Number(localStorage.getItem('at-orchard-slot')??localStorage.getItem('at-slot'))||1}catch{}
let storageKey=keyFor(slot),fresh=false;
let closingMonth=false,s=null,mode=1,custom='Side Street',selection=[],screen='',tab='',focusArt=null,fairPick=null,clockTick=0,soundOn=false,toastTimer,touring=false,lastSave=true;
const audioBtn=()=>ib('sound',soundOn?'volume':'mute',soundOn?'Sound off':'Sound on');
function readGame(){
  try{const g=JSON.parse(slotData(slot));return loadCampaign(g)}catch{return null}
}
function save(){
  if(!s||screen!=='game')return;
  try{localStorage.setItem(storageKey,JSON.stringify(s));lastSave=true}catch{if(lastSave)toast('Storage blocked. Progress lasts this session.');lastSave=false}
}
function toast(t){
  const n=el('notice'); n.textContent=t;n.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('visible'),3400);
}
function title(){
  leaveWorld();scrollTo(0,0);
  screen='title';forceHide();
  const old=fresh?null:readGame();
  const hasSaves=[1,2,3].some(i=>{try{return !!slotData(i)}catch{return false}});
  app.innerHTML=`<section class="jacket">
  <div class="cover"><div class="jackethead"><div class="row">${mark}<span class="micro">Lower East Side &nbsp; / &nbsp; NYC</span></div><div class="row">${audioBtn()}${ib('help','question','How to play')}</div></div>
  <div class="coverinner">
    <div class="titleword"><h1>Art<br>Tycoon</h1><span class="flare" aria-hidden="true">✳</span></div>
    <p class="slogan">Build a premier NYC gallery. Pay rent for a year, sell 24 originals, represent 6 artists and reach 80 reputation.</p>
    ${old&&old.state!=='bankrupt'?`<div class="resume"><button class="primary" data-act="resume"><span>Continue · ${esc(old.name)}</span>${icon('arrow',25)}</button><p class="micro">${dateText(old)} &nbsp; / &nbsp; ${balance(old)}</p>${btn('restart','Start a new gallery','textbtn')}</div>`:
    `<label for="newName" class="micro">Gallery name</label>
    <input id="newName" maxlength="26" type="text" enterkeyhint="done" value="${esc(custom)}" placeholder="Side Street" autocomplete="off">
    <div class="modes">${modes.map(([level,n],i)=>btn('mode:'+i,`<b>${level}</b><span>${i===3?'Unlimited':cash(n)}</span>`,i===mode?'active':'',`aria-pressed="${i===mode}"`)).join('')}</div>
    ${btn('start',`<span>Choose your collection</span>${icon('arrow',25)}`,'primary')}`}
  </div><div class="imprint"><span>18 Orchard Street</span>${hasSaves?btn('slots','Saved galleries','textbtn'):'<span>Manhattan, NY</span>'}</div></div>
  <div class="poster" role="img" aria-label="Sunset outside a Lower East Side gallery" style="background-image:url('${art('street')}')"></div></section>`;
}
function curate(){
  if(screen!=='curate')scrollTo(0,0);
  screen='curate';
  app.innerHTML=`<section class="curate"><div class="booktop">${btn('title',icon('back')+' Back','textbtn')}<span class="lockup">${artLogo}</span><span class="row">${audioBtn()}${ib('help','question','How to play')}</span></div>
  <div class="curatehead"><div><div class="micro red">Opening exhibition</div><h2>Choose five works</h2></div>
    <div class="opennote">On consignment · No upfront cost<br>Opening sales split 50/50 with the artist.</div>
  </div>
  ${openingAdvice()}
  <div class="grid artgrid">${works.slice(0,8).map(w=>{let pos=selection.indexOf(w.id);return btn('select:'+w.id,`<div class="thumb">${img(w.id)}<i>${pos<0?icon('plus'):pos+1}</i></div><div class="artcap"><b>${w.name}</b><span>${cash(w.price)}</span></div><div class="artistline">${artists[w.a].name} · ${w.medium}</div>`,pos<0?'artcard':'artcard picked',`aria-pressed="${pos>=0}"`)}).join('')}</div>
  <div class="curatefoot"><div class="row"><div class="count">${selection.length}<small> / 5</small></div>${btn('autopick','Auto-pick five','textbtn')}</div>
    ${btn('hang','Hang the show '+icon('arrow',23),'primary',selection.length===5?'':'disabled')}</div></section>`;
}
function modal(label,t,body,opts=''){
  const required=opts.includes('required');
  clearTimeout(toastTimer);el('notice').classList.remove('visible')
  tab=label;ATSound.dialogue(true);
  layer.innerHTML=`<div class="scrim"><section class="dialog ${opts}" role="dialog" aria-modal="true" aria-label="${esc(t)}"><header><div><div class="micro red">${label}</div><h2>${t}</h2></div>${required?'':ib('dismiss','x','Close')}</header><div class="inside">${body}</div></section></div>`;
  app.inert=true;layer.querySelector('button:not([disabled])')?.focus({preventScroll:true}); if(screen==='game'){clocks();save()}
}
function hide(){
  if(layer.querySelector('.required'))return;
  if(!world&&screen==='game'&&(s.meeting||s.outing))return returnToFloor();
  closingMonth=false;
  layer.innerHTML='';tab='';ATSound.dialogue(false);app.inert=false;
  if(screen==='game')refresh();
}
function forceHide(){layer.innerHTML='';tab='';ATSound.dialogue(false);app.inert=false}
const news=()=>s.inbox.filter(m=>!m.read).length;
const currentSpeed=()=>tab||touring||s.outing||s.meeting||world?.busy()||s.state!=='playing'||!s.firstOpen?0:s.speed;
function clocks(){
  const speed=s.speed||s.lastSpeed||1,next=speed===1?2:speed===2?4:1;
  el('clock').innerHTML=`${btn('pause',icon(currentSpeed()?'pause':'play',17),'clockbtn',`title="${currentSpeed()?'Pause':'Play'}" aria-label="${currentSpeed()?'Pause':'Play'}"`)}
  ${[1,2,4].map(i=>btn('speed:'+i,i+'×','clockbtn desktopSpeed '+(currentSpeed()===i?'on':''))).join('')}
  ${btn('cycle',speed+'×','clockbtn touchSpeed'+(currentSpeed()?' on':''),`aria-label="Speed ${speed}×. Tap for ${next}×"`)}`;
}
function refresh(){
  if(screen!=='game')return;
  save();
  el('firstShow').innerHTML=lessonBox();
  el('money').innerHTML=`<span class="micro">Balance</span><strong class="${!cover(s,bill(s))?'red':''}">${balance(s)}</strong>`;
  el('fame').innerHTML=`<span class="micro">Reputation <b>${s.rep}</b></span><span class="track"><i style="width:${s.rep}%"></i></span>`;
  el('when').setAttribute('aria-label',dateText(s)+'. End month');
  el('when').innerHTML=`<span class="micro longText">Year ${Math.ceil(s.month/12)} &nbsp;·&nbsp; Day ${s.day}/30</span><strong class="longText">${months[(s.month-1)%12]} ${s.day}</strong><span class="shortText micro">End month</span><strong class="shortText">${months[(s.month-1)%12].slice(0,3)} ${s.day} ›</strong>`;
  el('status').innerHTML=btn('door',`<i></i>${s.open?'Open':'Closed'}${icon('down',16)}`,'door '+(s.open?'isOpen':''),`aria-label="${s.open?'Close gallery':'Open gallery'}" title="${s.open?'Close gallery':'Open gallery'}"`);
  el('chapter').innerHTML=pendingStory(s)?btn('story',`${icon('note')}<span>${chapters[s.month-1][0]}</span><i></i>`,'ribbon'):btn('goal',`${icon('trophy')}<span>${s.awarded?'Premier gallery':s.sold<24?s.sold+' of 24 sales':s.roster.length<6?s.roster.length+' of 6 artists':s.rep<80?s.rep+' of 80 reputation':s.history.length<12?s.history.length+' of 12 months paid':'Ready for review'}</span>`,'ribbon');
  el('expense').innerHTML=btn('ledger',`${icon('ledger',16)} ${cash(bill(s))} due on day 30`,'ribbon');
  if(world)world.sync();else{
  el('wall').innerHTML=s.wall.map((id,i)=>{
    const w=works[id],title=w?w.name+' · '+cash(w.price):'Fill wall '+(i+1);
    return btn('piece:'+i,w?img(id)+'<span>'+w.name+'</span>':icon('plus',29)+'<span>'+title+'</span>',w?'framed':'framed vacant',`style="left:${22.15+i*14.25}%" title="${title}" aria-label="${title}"`);
  }).join('');
  el('deco').innerHTML=s.items.map(i=>`<div class="prop prop${i}">${decor[i]}</div>`).join('');
  let peeps=el('people');
  [...peeps.children].forEach(n=>{if(!s.visitors.some(x=>x.id===+n.dataset.id))n.remove()});
  for(let v of s.visitors){
    if(!el('visit'+v.id))peeps.insertAdjacentHTML('beforeend',btn('talk:'+v.id,`<span class="ground"></span><span class="figure">${v.id<originalBuyers?'<img alt="" src="'+art('v'+v.id)+'">':face(portrait(v.id),82)}</span><span class="nameTag">${people[v.id].name.split(' ')[0]} <b>···</b></span>`,'guest pos'+v.place,`data-id="${v.id}" id="visit${v.id}" aria-label="Speak with ${people[v.id].name}"`));
    el('visit'+v.id).querySelector('b').textContent=visitTag(s,v)||'···';
    el('visit'+v.id).title=`${people[v.id].name} · ${v.ttl} days left`;
  }
  el('floor').classList.toggle('shut',!s.open);
  el('first').innerHTML=!s.firstOpen?`<div class="openingTip">${btn('door','Open gallery '+icon('arrow'),'primary')}${btn('help','First day guide','textbtn')}</div>`:!s.open?btn('door','Reopen gallery '+icon('arrow'),'primary'):!s.visitors.length?`<div class="wait">${s.contacts.every(c=>c.lost)?'Check your mail for new business.':currentSpeed()?'Waiting for visitors…':'Time paused'}</div>`:'';
  }
  el('nav').innerHTML=[['works','Collection'],['staff','People'],['shop','Furnish'],['mail','Mail'],['nearby','Nearby'],['fair','Art fair'],['ledger','Ledger'],['trophy','Goals']].map(([k,t])=>btn(k,`${icon(k,23)}${touchCopy(t,k==='works'?'Art':k==='fair'?'Fair':k==='nearby'?'Town':t)}${k==='mail'&&news()?`<em>${news()}</em>`:k==='fair'&&s.fair?`<em class="used">✓</em>`:''}`,'tool')).join('');
  if(!world){
  el('floor').classList.toggle('live',!!currentSpeed());
  el('floor').classList.toggle('late',s.day>21);
  if(!s.guided&&s.open&&s.visitors.length&&s.month===1)el('first').innerHTML=btn('greet:'+s.visitors[0].id,'Talk to '+people[s.visitors[0].id].name.split(' ')[0]+' '+icon('arrow',16),'ribbon guideStart');
  }
  clocks();
}
const decor=fixtures.map((f,i)=>'<img src="'+art('d'+i)+'" alt="'+f.name+'">');
function gallery(){
  screen='game';forceHide();scrollTo(0,0);
  if(s.meeting)prepareFair();
  if(world&&worldState===s){refresh();if(s.state!=='playing')report();return}
  leaveWorld();
  app.innerHTML=`<section class="studio"><header class="hud">
  <div class="brand"><button class="brandlink" data-act="menu">${mark}<span>${esc(s.name)}</span></button><div id="status"></div></div>
  <button id="money" data-act="ledger" class="stat"></button><button id="fame" class="stat" data-act="goal"></button>
  <button id="when" data-act="end" class="stat"></button><div id="clock"></div>
  <div class="hudright"><span id="tune">${audioBtn()}</span>${ib('menu','menu','Game menu')}</div></header>
  <aside id="firstShow" aria-label="First show guide"></aside>
  <div class="outside"><div id="loft" hidden></div><div id="floor"><img class="room" alt="Orchard Street gallery" src="${art('room')}">
  ${climate()}<div id="wall"></div><div id="deco"></div><div id="people"></div><div id="first"></div></div>
  <div class="ribbons"><div id="chapter"></div><div id="expense"></div></div>
  ${utc?btn('tour','3D tour '+icon('arrow',16),'tour ribbon'):btn('view:0','View show '+icon('arrow',16),'tour ribbon')}</div>
  <footer class="dock"><nav id="nav"></nav>${btn('end','End month '+icon('next',17),'monthend')}</footer>
  </section>`;
  mountWorld();refresh();
  if(s.legacySlots&&s.state==='playing'&&!s.meeting&&!s.outing){
    delete s.legacySlots;save();
    modal('Your saved gallery','Sold works have moved',`<p>Each original can now sell only once. Past sales and cash are unchanged. Choose new work for the empty frames.</p>${vacancyButtons()}${btn('works','See collection','listen')}`,'small');
  }else if(s.meeting&&!world)fairBoard();
  else if(s.outing&&!world)counterMenu();
  else if(s.state==='decision')story();
  else if(s.state!=='playing')report();
}


const pad=(n)=>String(n).padStart(2,'0');
const dis=b=>b?'disabled':'';
const dif=(n)=>n>0?'+'+cash(n):cash(n);
const byId=i=>s.visitors.find(v=>v.id===i);
const headshot=i=>i<8?i:i+8;
const portrait=i=>i<8?8+i:i+24;
const nameOf=i=>artists[i].name;
const bar=(x,n)=>`<span class="track"><i style="width:${Math.min(100,x/n*100)}%"></i></span>`;
const pair=(label,n,cls='')=>`<div class="pair ${cls}"><span>${label}</span><b>${n}</b></div>`;
const rows=(items)=>items.map(([k,v,c])=>pair(k,v,c)).join('');
const outcome=(title,words,sub,graphic='',next='dismiss',action='Back to gallery')=>modal('Orchard Street',title,`${graphic}<p class="quote">${words}</p>${sub?`<p>${sub}</p>`:''}${title==='Sold'&&s.wall.includes(null)?btn('replace:'+s.wall.indexOf(null),'Choose a replacement '+icon('arrow'),'primary')+btn('dismiss','Back to gallery','textbtn'):btn(next,action+' '+icon('arrow'),'primary')}`,'small');
function help(){
  modal('Guide','How to play',`<div class="guide">
  <h3>Earn a place in New York</h3><p>Finish a year with 80 reputation, six artists, 24 sales and enough cash to pay the last bill. You can renew until you qualify.</p>
  <h3>First day</h3><p>Open, select a visitor, and ask a question before you pitch. Find staff under People. Use ${touchUI?'Art':'Collection'} for exhibitions, Mail for buyers and Goals to track your progress.</p><h3>Set the pace</h3><p>Hang five works and open the door. Select a visitor to talk. The clock pauses inside panels. Closing sends your guests home. Time still passes until you pause it.</p>
  <h3>Listen before selling</h3><p>Learn a visitor’s taste, pace and budget over several visits. Two different topics build familiarity. Regulars may bid or request a hold. Coffee lets you ask a second question that day. Cleo can add up to three observations per visitor over time. An invitation gives you another chance to ask. Push the wrong buyer and you lose them forever. Sold originals leave the gallery. Fill the empty wall with a new work from your artists. Compare interest and sales under Collection → Artists.</p>
  <h3>Build a following</h3><p>Read mail, change the hang, and make a story choice each month. Negotiate in Mail or pitch an artist at the monthly fair by day 28. Two sales by one artist unlock two more works. Meet your monthly brief for a bonus.</p>
  <h3>Watch the ledger</h3><p>Artists start at 50%. A counteroffer can change the split. Rent, overhead and wages post on day 30. Negative cash after settlement ends your lease, except in Sandbox.</p>
  <h3>Orchard Street</h3><p>Choose ${touchUI?'Town':'Nearby'} to visit the shops. Ask a neighbor about art and choose one postcard per person each day. A fair pass lasts all month.</p>
  ${touchUI?'<p class="hint">Tap the speed to cycle through 1×, 2× and 4×. Tap the date to review the bill and end a month.</p>':'<p class="hint">Space · Pause &nbsp; / &nbsp; 1, 2, 4 · Speed &nbsp; / &nbsp; O · Door &nbsp; / &nbsp; Esc · Back</p>'}</div>`);
}
function menu(){
  modal('Art Tycoon','Gallery menu',`<div class="choices">
    ${btn('dismiss','Resume '+icon('play'))}
    ${btn(s.lesson?'skipLesson':'restartLesson',s.lesson?'Skip opening guide':'Show opening guide')}
    ${world?btn('controls','Walk & build controls '+icon('question'))+btn('avatarMenu','Your look '+icon('staff'))+(utc?btn('tour','Unreal exhibition '+icon('arrow')):''):''}${btn('help','How to play '+icon('question'))}${btn('journal','Story journal '+icon('note'))}
    ${touchUI&&!s.meeting?btn('end','End month '+icon('calendar')):''}
    ${btn('slots','Saved galleries '+icon('ledger'))}${btn('motion',`Motion <b>${motion?'On':'Off'}</b>`)}${btn('sound',`Sound <b>${soundOn?'On':'Off'}</b>`)}
    ${btn('changeView',world?'Use illustrated view':'Try 3D gallery')}
    ${btn('leave','Save & return to title '+icon('arrow'))}
  </div><p class="hint">${lastSave?'Autosaved locally · Slot '+slot:'Local saving is unavailable'}</p>`,'small');
}
function slots(){
  let body='';
  for(let i=1;i<=3;i++){
    let old;try{old=JSON.parse(slotData(i))}catch{}
    body+=`<div class="slot"><div class="grow"><div class="micro">Gallery ${i}${slot===i?' · Current':''}</div><h3>${old?esc(old.name):'Vacant'}</h3>${old?`<small>${dateText(old)} · ${balance(old)}${old.state==='bankrupt'?' · Closed':''}</small>`:''}</div>${old?btn('load:'+i,'Load','outline'):''}${btn('new:'+i,'New','outline')}</div>`;
  }
  modal('Local saves','Saved galleries',body,'small');
}
function collection(pos){
  const items=unlocked(s),picking=pos!=null,empty=picking&&s.wall[pos]===null;
  const choices=empty?reserveStock(s):items;
  const heading=!picking?'Collection':empty?'Fill wall '+(pos+1):'Replace '+works[s.wall[pos]].name;
  const byWall=(a,b)=>Number(s.wall.includes(b.id))-Number(s.wall.includes(a.id));
  const cards=choices.sort(byWall).map(w=>{
    const i=s.wall.indexOf(w.id),installed=i>=0;
    const action=picking?'swap:'+pos+':'+w.id:installed?'piece:'+i:'available:'+w.id;
    const label=promisedPiece(s,w.id)?'Reserved':installed?'Wall '+(i+1):'Available';
    return btn(action,`${img(w.id)}<b>${w.name}</b><small>${nameOf(w.a)}</small><small>${cash(w.price)} · ${label}</small>`,installed?'libcard installed':'libcard',dis(i===pos));
  }).join('');
  const moved=empty&&onView(s).length?`<details class="moveWork"><summary>Move a displayed work here</summary><div class="library">${onView(s).map(id=>btn('swap:'+pos+':'+id,img(id)+'<b>'+works[id].name+'</b><small>From wall '+(s.wall.indexOf(id)+1)+'</small>','libcard')).join('')}</div></details>`:'';
  const more=items.length&&reserveStock(s).length===0&&s.wall.includes(null)?
    `<p>Your artists have no more work in storage. Sell two originals by one artist to unlock another pair, or sign someone new.</p><div class="actions">${btn('mail','Check Mail','outline')}${btn('fair','Art fair','outline')}</div>`:'';
  modal(heading,picking?'Choose an original':'Your collection',
    `${picking?'':saleTabs(false)+vacancyButtons()+visitBriefs()}
    ${empty&&choices.length?'<p class="lessonTip">Select a work to hang it on consignment. You pay the artist when it sells.</p>':''}
    ${inventoryActions()}${more}
    ${cards?`<div class="library">${cards}</div>`:''}
    ${moved}${picking?btn('works','Back to collection','textbtn'):renderBrief()}`,'wide');
}
function detail(w,i){
  if(!w||!inStock(s,w.id))return collection();
  const a=artists[w.a];
  const places=s.wall.map((k,j)=>btn('swap:'+j+':'+w.id,k==null?icon('plus',21)+'<small>Empty</small>':img(k),k==null?'vacantChoice':'',`title="${k==null?'Empty wall '+(j+1):works[k].name}"`)).join('');
  modal(a.medium+'   /   '+a.home,w.name,`<div class="split"><div>${img(w.id,'heroArt')}</div><div><div class="identity">${face(headshot(w.a))}<div><h3>${a.name}</h3><small>${a.trait}</small></div></div><p>${a.bio}</p>
  ${pair('Asking price',cash(w.price))}${pair('Your share',cash(galleryCut(s,w)))}${pair('Artist’s share',studioRate(s,w.a)+'%')}
  ${i===undefined?`<h4>Hang on consignment</h4><div class="wallmini">${places}</div>`:btn('replace:'+i,'Swap work '+icon('swap'),'primary')}</div></div>`,'wide');
}
function observations(i,visiting=false){
  const c=s.contacts[i],v=byId(i);
  let lines=c.observations.map((e,j)=>`<li>${e.visit!==c.observations[j-1]?.visit?'<small>Visit '+e.visit+'</small> ':''}${esc(e.text)}</li>`).join('');
  if(visiting&&v&&canObserve(s,v)){
    let wait=2-((v.daysWithHost||0)%2);
    if(wait<v.ttl&&s.day+wait<=30)lines+=`<li class="nextNote">Next observation in ${wait} open day${wait===1?'':'s'}</li>`;
  }
  return lines?`<div class="fieldNotes"><div class="micro">Cleo noticed</div><ul>${lines}</ul></div>`:'';
}
function talk(i){
  const p=people[i],v=byId(i),c=s.contacts[i];
  if(!v)return;
  if(v.kind!=='browse')return specificVisit(i,v,p);
  const prompts=questionsFor(s,v);
  if(focusArt!==null&&(!v.heard||!s.wall.includes(focusArt)||!saleable(s,focusArt)))focusArt=null;
  const request=requestedWork(s,i);
  if(request){
    return modal(p.job+' · '+neighborRank(c),p.name,`<div class="identity large">${face(portrait(i),78)}<p class="quote">“There it is! I’ll take it.”</p></div>
      <div class="wish">${img(request.id)}<div><h3>${request.name}</h3><small>${nameOf(request.a)} · ${cash(galleryCut(s,request))} to the gallery</small></div></div>
      ${btn('wrap:'+i+':'+request.id,'Sell for '+cash(request.price)+icon('arrow'),'primary wrapOrder')}
      <div class="actions">${btn('dismiss','Let them browse','textbtn')}${btn('pass:'+i,'Say goodbye','textbtn')}</div>`,'speaker');
  }
  const q=v.heard?guestReply(v):introFor(s,v);
  const options=Object.entries(prompts).filter(([topic])=>topic!==v.topic).map(([topic,line])=>
    btn(topic==='pace'?'listen:'+i:'ask:'+i+':'+topic,line+icon('arrow',15))).join('');
  modal(`${p.job}   /   Visit ${c.seen}`,p.name,
  `<div class="identity large">${face(portrait(i),78)}<div class="grow"><p class="quote">“${esc(q)}”</p></div></div>
  ${v.previousReply?`<div class="earlierClue"><b>Earlier</b> ${esc(v.previousReply)}</div>`:''}
  ${lessonInTalk(v)}
  ${!v.heard||secondQuestion(s,v)&&focusArt===null?`<div class="askBlock">${options}</div>`:''}
  ${observations(i,true)}
  ${!v.heard?'':!onView(s).some(id=>saleable(s,id))?btn('works','Hang an available work','listen'):`<h4>Recommend a work</h4><div class="wallmini">${onView(s).map(k=>{const w=works[k],reserved=promisedPiece(s,k);return btn('offer:'+i+':'+k,`${img(k)}<small>${nameOf(w.a).split(' ')[0]}</small><b>${reserved?'Reserved':cash(w.price)}</b>`,focusArt===k?'chosen':'',`title="${w.name}" ${dis(reserved)}`)}).join('')}</div>`}
  ${focusArt===null?'':`<h4>${works[focusArt].name} · Your approach</h4><div class="choices compact">
  ${pitchLines(i,focusArt).map((t,j)=>btn(`pitch:${i}:${focusArt}:${j}`,`<span>“${t}”</span><small>${['Give space','Explain','Pressure'][j]}</small>`,j===2?'risk':'')).join('')}</div>`}
  <div class="actions">${btn('dismiss','Let them browse','textbtn')}${btn('pass:'+i,'Say goodbye','textbtn')}</div>`,'conversation');
}
function visitorRow(c,i){
  if(!c.seen&&!c.social)return '';
  const p=people[i];
  const pending=s.followups.find(t=>t.i===i);
  const status=c.last?.due>nowDay(s)?`<small>Ready in ${c.last.due-nowDay(s)}d</small>`:pending?'<small>Following up</small>':c.lost?'<b class="red">Lost</b>':byId(i)?btn('talk:'+i,'Talk','outline'):!canInvite(c)||s.appointment===s.month?'':btn('invite:'+i,'Invite','outline',dis(!s.open||s.visitors.length>=3));
  return `<section class="contact"><div class="identity">${face(portrait(i))}<div class="grow"><h3>${p.name}</h3><small>${p.job}${c.seen?' · '+c.seen+' visit'+(c.seen===1?'':'s'):''}${hasRelationship(c)?' · Familiar':''}</small></div>${status}</div>
  ${c.last?.status&&c.last.status!=='sold'&&works[c.last.work]?`<small class="memory">Last visit · ${({sold:'Bought',passed:'Passed on',budget:'Too much for',withdrawn:'Withdrew offer for',placed:'Reserved',considering:'Considering',broke:'Missed',helped:'You helped them',lost:'Left for good'})[c.last.status]||'Saw'} ${['helped','lost'].includes(c.last.status)?'':works[c.last.work].name}</small>`:''}
  ${c.bought.length?`<div class="pastBuys"><small>Purchased</small> ${c.bought.map(k=>works[k].name).join(' · ')}</div>`:''}
  ${c.topics?.length?`<small class="memory">Discussed · ${c.topics.map(t=>({art:'taste',price:'budget',pace:'pace'})[t]).join(' · ')}</small>`:''}
  ${neighborNote(i)}${observations(i)}</section>`;
}
function staffing(){
  const host=s.staff.includes(0),pending=s.leaving.includes(0),omar=s.staff.includes(1);
  const action=i=>btn('hire:'+i,s.leaving.includes(i)?'Keep':'End contract','outline');
  const rate=i=>`${cash(wage(s,i))}/mo`;
  const term=i=>s.leaving.includes(i)?'Ends on day 30':s.legacyPay[i]?`${rate(i)} this month · ${cash(staff[i].cost)}/mo next month`:rate(i);
  return `<section class="teamMember"><div class="identity"><div class="letter">C</div><div class="grow"><h3>Cleo Price</h3><small>${host?hostPlan(s).name+' · '+term(0):'Visitor research'}</small></div>${host?action(0):''}</div>
  <p>One clue every two open days with a visitor. Three clues total per person, across visits.</p>
  <div class="hostPlans">${hostPlans.map((tier,t)=>{
    const current=host&&t===s.hostLevel,lower=host&&t<s.hostLevel;
    return btn(host?'promote:'+t:t===0?'hire:0':'startHost:'+t,`<b>${tier.name}</b><strong>${cash(current?wage(s,0):tier.cost)}<small>/mo</small></strong><small>${tier.limit} ${t?'clues':'clue'} per visit</small><span>${current?'Current':lower?'Included':host?'Promote':'Hire'}</span>`,current?'current':'',dis(lower||current||pending));
  }).join('')}</div></section>
  <div class="entry"><div class="letter">O</div><div class="grow"><h3>Omar Vega</h3><small>Sales assistant · ${omar?term(1):rate(1)}</small><p>${staff[1].bonus}</p></div>${omar?action(1):btn('hire:1','Hire','outline')}</div>
  ${pair('Monthly payroll',cash(bill(s)-rent-utilities))}
  <p class="hint">The full monthly rate applies when you hire or promote. Contracts end after payday on day 30.</p>`;
}
function peopleBook(group=0){
  const tabs=['Visitors','Artists','Assistants'].map((t,i)=>btn('group:'+i,t,i===group?'active':'')).join('');
  let body='';
  if(!group)body=s.contacts.map(visitorRow).join('')||'<p>Your first visitors will appear here when you open.</p>';
  if(group===1)body=s.roster.map(i=>`<div class="entry">${face(headshot(i))}<div class="grow"><h3>${nameOf(i)}</h3><small>${artists[i].home} · ${artists[i].medium} · ${studioRate(s,i)}% artist share</small><p>${artists[i].bio}</p><b>${countBy(s,i)} sold · ${countBy(s,i)>=2?'Both series unlocked':'2 sales unlock a new series'}</b></div></div>`).join('');
  if(group===2)body=staffing();
  modal('Address book','People',`<div class="tabs">${tabs}</div>${group===0?'<p class="hint">Invite one past visitor or familiar neighbor each month while open.</p>':''}${body}`);
}
function saleTabs(which){
  return `<div class="tabs">${btn('works','Collection',!which?'active':'')}${btn('performance','Artists',which==='artists'?'active':'')}${btn('archive','Sold · '+s.sold,which===true?'active':'')}</div>`;
}
function salesArchive(){
  const receipts=new Map();
  for(const sale of [...s.saleBook].reverse()){
    if(!receipts.has(sale.id))receipts.set(sale.id,[]);
    receipts.get(sale.id).push(sale);
  }
  for(const w of works)if(s.volumes[w.id]&&!receipts.has(w.id))receipts.set(w.id,[]);
  const pieces=Array.from(receipts,([id,sales])=>{
    const w=works[id],label=s.volumes[id]>1?'Past sales':sales.length?cash(sales[0].price):'Sold';
    return `<details class="soldRow"><summary>${img(id,'stamp')}<div class="grow"><h3>${w.name}</h3><small>${nameOf(w.a)}</small></div><b>${label}</b>${icon('down',16)}</summary>
    ${sales.map(e=>pair(`<small>${months[(e.month-1)%12].slice(0,3)} ${e.day}, Year ${Math.ceil(e.month/12)}</small><br>${esc(e.buyer)}`,cash(e.price)+' · '+cash(e.price-pctof(e.price,e.share??50))+' to you')).join('')}
    ${s.volumes[id]>sales.length?'<p class="hint">Some sales predate detailed receipts.</p>':''}</details>`;
  }).join('');
  modal('Sales archive','Sold works',saleTabs(true)+(pieces||'<p>Sold originals will appear here.</p>'));
}
function shop(){
  modal('Interiors','Furnish the gallery',(world?'<p class="hint">Choose a piece to place it in the overhead view.</p>':'')+fixtures.map((f,i)=>`<div class="entry"><div class="furn">${decor[i]}</div><div class="grow"><h3>${f.name}</h3><p>${f.bonus}</p></div>${s.items.includes(i)?world?btn('move:'+i,'Move','outline'):'<b>Installed</b>':btn('buy:'+i,'Buy · '+cash(f.cost),'outline',dis(!cover(s,f.cost)))}</div>`).join('')+pair('Balance',balance(s)));
}
function fairStart(){
  if(s.meeting)return fairBoard();
  const returning=s.fair,late=s.day>28;
  const line=returning?
    `Your pass is good through day 30. ${s.fairPitched?'You’ve used your pitch. The booths and visitors are still here.':'You still have one artist pitch.'} Returning closes the gallery and sends visitors home.`:
    late?'Book by day 28 next month.':'Close the gallery for two days. Talk to visitors, browse the booths and pitch one artist. Come back free all month.';
  modal('Art fair   /   '+months[(s.month-1)%12],fairs[(s.month-1)%12],`<img class="sceneImg" src="${art('s4')}" alt="A busy art fair"><p>${line}</p>
  ${returning?btn('reenter','Return to fair · Free '+icon('arrow'),'primary'):late?'':btn('attend','Attend · $450 '+icon('arrow'),'primary',dis(!cover(s,fairFee)))}`);
}
function prepareFair(){
  fairCrowd(s);
  const eligible=artists.map((a,i)=>i).filter(i=>!s.roster.includes(i));
  const all=eligible.length===0;
  if(!s.booths||s.boothMonth!==s.month){
    const pool=all?s.roster:[...eligible];
    s.booths=pool.slice(0,1);
    const rem=pool.slice(1);
    while(s.booths.length<4&&rem.length)s.booths.push(rem.splice(Math.floor(Math.random()*rem.length),1)[0]);
    s.boothMonth=s.month;
  }
  return all;
}
function fairBoard(){
  const all=prepareFair();
  const line=s.fairPitched?'Pitch used · Come and go all month':all?'Book one artist talk for a collector introduction.':'One artist pitch · Unlimited conversations';
  modal(fairs[(s.month-1)%12],'Around the fair',`<p>${line}</p><div class="booths">${s.booths.map(i=>btn((world?'booth:':'meet:')+i,`${face(headshot(i),64)}<h3>${nameOf(i)}</h3><small>${artists[i].medium}</small>`)).join('')}</div>
  ${fairPassport()}<h4>On the floor</h4>${neighborList()}
  <div class="actions">${world?btn('dismiss','Walk the fair','textbtn'):''}${btn('exitfair','Leave fair','outline')}</div>`,world?'fairGuide':'fairGuide required');
}
function meet(i){
  if(!s.meeting||!s.booths.includes(i))return;
  const a=artists[i],j=firstWork(i),talked=s.fairConvos?.[i]===s.month;
  const slot=(s.month+i)%3;
  const lines=fairLines(a,slot).map((t,k)=>[k,t]);
  const opts=lines.slice(slot).concat(lines.slice(0,slot));
  const detail=talked?'':btn('artistChat:'+i,'What would make a good show?'+icon('arrow',17),'listen');
  modal(a.medium+'   /   '+a.home,a.name,`<div class="duo">${img(j)}${img(j+1)}</div><p class="quote">“${talked?fairReplies[i]:a.quote}”</p>${detail}
   ${s.fairPitched?'':`<h4>Use your pitch</h4><div class="choices compact">${opts.map(([k,t])=>btn('pitchFair:'+i+':'+k,t+icon('arrow',17))).join('')}</div>`}
   ${btn('fairboard',icon('back',16)+' Fair guide','textbtn')}`,world?'speaker':'required');
}
function pitchArtist(i,j){
  if(!s.meeting||s.fairPitched||!s.booths.includes(i)||!pitches[j])return;
  const a=artists[i],ok=a.want===j,alumni=s.roster.includes(i);
  s.fairPitched=true;
  if(!ok&&!alumni&&!s.inbox.some(m=>m.type==='artist'&&m.a===i&&!m.done)){
    if(!s.joins.includes(i))s.joins.push(i);
    send(s,{type:'artist',a:i,terms:{freight:900,share:55},answer:'I’ve had time to think about the fair. Would these terms work?'});
  }
  if(ok){
    if(alumni){order(s,'collector');reputation(s,3)}else signArtist(s,i,true);
    ATSound.play('win');
  }
  refresh();
  modal('Art fair',ok?(alumni?'A full audience':'New artist'):'Another time',
    `<div class="identity">${face(headshot(i),84)}<p class="quote">“${ok?a.yes:['I need the final say on the labels.','I need to know when I’ll be paid.','I’d like the neighborhood to be part of this.'][a.want]}”</p></div>
     <p>${ok?(alumni?'A collector has written to you.':a.name+' joins your gallery · +3 reputation'):alumni?'We can try again next month.':'You can still negotiate by mail.'}</p>
     ${btn(world?'dismiss':'fairboard','Keep exploring '+icon('arrow'),'primary')}${btn('exitfair','Back to gallery','textbtn')}`,world?'small':'small required');
}

function ledger(){
  const shares=total(s.log.filter(x=>x.category==='Artist shares').map(x=>x.value));
  const sales=total(s.log.filter(x=>x.category==='Sales').map(x=>x.value));
  modal('Accounts   /   '+yearMonth(s),'Ledger',`<div class="twocol"><div>${rows([['Opening balance',s.mode===3?'∞':cash(s.begin)],['Gross sales',cash(sales)],['Artist shares',cash(shares)],['Other income & costs',dif(s.cash-s.begin-sales-shares)],['Cash now',balance(s),'bold']])}</div>
  <div>${rows([['Rent',cash(rent)],['Operating costs',cash(utilities)],['Payroll',cash(bill(s)-rent-utilities)],['Due on day 30',cash(bill(s))],['After bills',s.mode===3?'∞':cash(s.cash-bill(s)),cover(s,bill(s))?'bold':'red bold']])}</div></div>
  ${btn('performance','Compare artists '+icon('arrow',16),'listen')}<h4>Transactions</h4>${entries()||'<p>No entries yet.</p>'}${s.history.length?'<h4>Previous months · Net</h4>'+s.history.slice().reverse().map(obj=>pair(obj.month+' · '+obj.sales+' sales',dif(obj.net))).join(''):''}`,'wide');
}
const entries=()=>s.log.slice().reverse().map(t=>pair(`<small>${pad(t.day)}</small> &nbsp; ${t.label}`,dif(t.value))).join('');
function briefInfo(){
  const sales=s.log.filter(t=>t.category==='Sales');
  let goal=[
   ['Sell three originals',sales.length,3],
   ['Earn $12,000 in gross sales',total(sales.map(x=>x.value)),12000],
   ['Sell work by three artists',new Set(s.log.filter(x=>x.category==='Artist shares').map(t=>t.label)).size,3],
   ['Attend the art fair and make two sales',Math.min(2,sales.length)+Number(s.fair),3],
  ][(s.month-1)%4];
  return goal;
}
function bonus(){
  if(!s||screen!=='game'||s.state!=='playing'||s.bonus===s.month)return;
  let [t,n,k]=briefInfo();if(n>=k){s.bonus=s.month;post(s,'Arts fund · '+t,650,'Program');reputation(s,2);toast('Monthly brief complete · +$650 · +2 reputation');ATSound.play('win')}
}
function goal(){
  const [t,v,m]=briefInfo();
  modal('Career','Premier in NYC',`<div class="objectives">${[['Reputation',s.rep,80],['Artists',s.roster.length,6],['Sales',s.sold,24],['Months paid',s.history.length,12]].map(([n,x,y])=>`<div>${pair(n,x+' / '+y)}${bar(x,y)}</div>`).join('')}</div>
  <p>Pay your bills and meet all four targets at month-end. Your story choices decide the ending.</p>
  <h4>${months[(s.month-1)%12]} brief · $650 & 2 reputation</h4>
  ${pair(t,s.bonus===s.month?'Complete':v.toLocaleString()+' / '+m.toLocaleString())}${btn('journal','Story journal '+icon('arrow'),'listen')}
  ${renderBrief()}${pair('Personal sales',s.direct||0)}<p class="hint">Every third personal sale adds 2 reputation and a chance for a collector referral.</p><h4>Accolades</h4>${awards.map(([n,d,f])=>`<div class="badge ${f(s)?'earned':''}">${icon(f(s)?'trophy':'star')}<div><b>${n}</b><small>${d}</small></div></div>`).join('')}`);
}
function journal(){
  modal('The fifth wall','Story journal',`${pendingStory(s)?btn('story','Play · '+chapters[s.month-1][0]+icon('arrow'),'primary'):''}
  ${s.choices.map((k,i)=>`<div class="entry"><img class="memo" src="${art('c'+i)}" alt=""><div class="grow"><small>${months[i]} · ${chapters[i][0]}</small><h3>${chapters[i][2+k*3]}</h3><p>${chapters[i][8+k]}</p></div></div>`).join('')||'<p>The first page starts when you choose who gets opening night.</p>'}
  ${s.awarded?btn('epilogue','Revisit the ending '+icon('arrow'),'listen'):''}`);
}
function story(){
  if(!pendingStory(s))return journal();
  let i=s.month-1,t=chapters[i],n=t[1],gone=p=>s.contacts[p].lost;
  let scene='s'+i;
  if((i===1||i===7)&&gone(0)){n=n.replace('Nia wants her students','The school wants its students').replace('Nia has','The school has');scene='c'+i}
  if(i===4&&gone(1))n=n.replace('Ken’s clients','An advisory group');
  if(i===8&&gone(2))scene='c8';
  modal(`The fifth wall   /   ${pad(i+1)} of 12`,t[0],`<img class="sceneImg" alt="" src="${art(scene)}">
  ${i?`<p class="echo">${lines[i-1][s.choices[i-1]]}</p>`:''}<p class="narrative">${n}</p>${i===0?'<p class="hint">Your choices shape the ending.</p>':''}
  <div class="choices">${[0,1].map(k=>{let a=t[3+k*3],r=t[4+k*3];return btn('choice:'+k,`<span>${t[2+3*k]}</span><small>${dif(a)} &nbsp; · &nbsp; ${r>0?'+':''}${r} rep</small>`,'',dis(a<0&&!cover(s,-a)))}).join('')}</div>`,s.state==='decision'?'required':'');
}
function confirmEnd(){
  closingMonth=false;
  modal('Day '+s.day+' of 30','End '+months[(s.month-1)%12]+'?',`<p>Send visitors home, skip ${30-s.day} days and settle rent, operating costs and payroll. Unanswered offers expire.</p>${pair('Amount due',cash(bill(s)))}${pair('After bills',s.mode===3?'∞':cash(s.cash-bill(s)),cover(s,bill(s))?'':'red')}
  ${cover(s,bill(s))?'':'<p class="red">A negative balance ends your lease.</p>'}
  <div class="actions">${btn('dismiss','Back','textbtn')}${btn('settle',pendingStory(s)?'Decide this month’s story':'Settle bills','primary')}</div>`,'small');
}
function report(){
  clearTimeout(toastTimer);el('notice').classList.remove('visible');
  const b=s.state==='bankrupt',w=s.state==='premier',end=ending(s);
  const title=b?'The last night':w?'Premier in NYC':s.month===12?'Lease renewed':'Month in review';
  const text=b?'The shutter comes down on Orchard Street. Lenny’s key goes back on its hook, waiting for the next tenant.':w?`<b>${endings[end][0]}</b> · ${epilogueText(end)}`:s.month===12?'You kept the doors open for a year. Your decisions stand. Renew and keep working toward premier status.':'';
  modal(s.report.month,title,`${text?`<img class="sceneImg" src="${art(w?endingArt(end):b?'e0':'e1')}" alt=""><p class="narrative">${text}</p>`:''}
  ${w||b?'<div class="recap"><div><strong>'+s.sold+'</strong><small>Career sales</small></div><div><strong>'+s.roster.length+'</strong><small>Artists</small></div><div><strong>'+s.history.length+'</strong><small>Months</small></div></div>':''}
  ${rows([['Sold in '+s.report.month.split(' · ')[0],s.report.sales],['Net this month',dif(s.report.net)],['Balance after bills',balance(s),'bold'],['Reputation',s.rep+' / 100']])}
  <details><summary>View transactions</summary>${entries()}</details>
  ${b?btn('over','Start again '+icon('arrow'),'primary'):btn('nextmonth',w?'Keep playing '+icon('arrow'):'Begin '+months[s.month%12]+' '+icon('arrow'),'primary')}
  ${btn('leave','Save & return to title','textbtn')}`,'required');
}
function endingArt(i){
  if(i===0&&s.contacts[0].lost)return 's7';
  if(i===2&&s.contacts[2].lost)return 's11';
  return 'e'+(2+i)
}
function epilogueText(i){
  return endings[i][1].replace('Nia’s students',s.contacts[0].lost?'Local students':'Nia’s students').replace('Vera buys',s.contacts[2].lost?'The hotel buys':'Vera buys')
}
function housekeep(){
  bonus();refresh();if(s.state==='decision')story();else if(s.state!=='playing')report();
}
function setSlot(i){
  slot=i;storageKey=keyFor(i);try{localStorage.setItem('at-orchard-slot',String(i))}catch{}
}
function switchGame(action,i){
  setSlot(i);s=readGame();
  if(action==='load'&&s){fresh=false;gallery();return}
  fresh=true;custom='Side Street';s=null;title();
}
let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function motionPref(){
  document.body.classList.toggle('still',!motion);
  try{localStorage.setItem('at-motion',String(motion))}catch{}
}
try{if(localStorage.getItem('at-motion'))motion=localStorage.getItem('at-motion')==='true'}catch{}
motionPref();
function act(a){
  const [k,...args]=a.split(':'),[i,j,l]=args.map(Number);
  if(k==='sound'){
    soundOn=!soundOn;ATSound.enable(soundOn);try{localStorage.setItem('at-music',String(soundOn))}catch{}ATSound.play('open');
    if(screen==='game'){el('tune').innerHTML=audioBtn();if(tab==='Art Tycoon')menu()}
    else{const v=document.querySelector('[data-act="sound"]');if(v)v.outerHTML=audioBtn()}return
  }
  if(k!=='speed')ATSound.play('select');
  if(k==='title'){title();return}
  if(k==='help'){help();return}
  if(k==='dismiss'){hide();return}
  if(k==='slots'||k==='restart'){slots();return}
  if(k==='load'){switchGame('load',i);return}
  if(k==='new'){
    let occupied=false;try{occupied=!!slotData(i)}catch{}
    if(occupied){modal('Gallery '+i,'Replace this save?',`<p>Your previous gallery will be replaced when you hang the new show.</p>${btn('replaceSave:'+i,'Start a new gallery','primary')}${btn('slots','Back','textbtn')}`,'small');return}
    switchGame('new',i);return
  }
  if(k==='replaceSave'){switchGame('new',i);return}
  if(k==='resume'){s=readGame();if(s)gallery();return}
  if(k==='mode'){
    mode=i;document.querySelectorAll('.modes button').forEach((b,n)=>{b.classList.toggle('active',n===i);b.setAttribute('aria-pressed',n===i)});return
  }
  if(k==='skipLesson'){
    if(screen==='curate'){guiding=false;curate()}
    else if(s){s.lesson=null;hide()}
    return
  }
  if(k==='start'){guiding=true;custom=el('newName').value.trim()||'Side Street';selection=[];curate();return}
  if(k==='autopick'){selection=[0,2,4,6,1];curate();scrollTo(0,0);return}
  if(k==='select'){
    if(selection.includes(i))selection=selection.filter(w=>w!==i);
    else if(selection.length<5)selection.push(i);else{toast('Remove a work to choose another.');return}
    const y=window.scrollY;curate();scrollTo(0,y);return
  }
  if(k==='hang'&&selection.length===5){s=startGame(mode,custom,selection);if(guiding)s.lesson={};fresh=false;gallery();ATSound.play('open');return}
  if(!s||screen!=='game')return;
  if(outingAction(k,args,i,j))return;
  if(k==='menu'){menu();return}
  if(k==='restartLesson'){s.lesson={};hide();return}
  if(k==='performance')return performanceReport();
  if(k==='visitorTask')return talk(i);
  if(k==='controls'){controls3D();return}
  if(k==='changeView'){classicSession=!!world;leaveWorld();gallery();return}
  if(k==='avatarMenu')return avatarMenu();
  if(k==='avatar'){s.loft.avatar=i;hide();return}
  if(k==='recover'){hide();world.recover();return}
  if(k==='booth'){if(s.meeting&&s.booths.includes(i))meet(i);return}
  if(k==='follow'){
    const v=byId(i);
    if(!v||!s.staff.includes(1)||s.staffSales>=2||v.kind!=='browse')return;
    const w=omarMatch(s,v);
    if(w){
      if(!recordSale(s,w.id,w.price,'Omar for '+people[i].name,true,i))return;
      s.staffSales++;remember(s,v,'sold',w.id);
      depart(s,i);bonus();refresh();ATSound.play('sale');
      outcome('Sold',people[i].name+' chose '+w.name+'.',cash(galleryCut(s,w))+' to the gallery',img(w.id,'keepsake'))
    }else outcome('No sale','“I’ll let them keep looking.”','Try a different hang while they’re here.');
    return
  }
  if(k==='motion'){motion=!motion;motionPref();menu();return}
  if(k==='leave'||k==='over'){save();fresh=k==='over';s=null;title();return}
  if(k==='door'){switchDoor(s);ATSound.play(s.open?'open':'close');refresh();return}
  if(k==='cycle')return act('speed:'+({1:2,2:4,4:1}[s.speed||s.lastSpeed||1]));
  if(k==='pause'||k==='speed'){
    if(!s.firstOpen)s.firstOpen=true;
    if(s.speed)s.lastSpeed=s.speed;
    s.speed=k==='pause'?(s.speed?0:s.lastSpeed||1):i;
    if(k==='speed')s.clock=0;
    refresh();return
  }
  if(k==='view')return tourPage(i);
  if(k==='invite'){
    if(invite(s,i)){hide();ATSound.play('open');focusArt=null;if(world)world.approach('guest:'+i);else talk(i)}
    else toast('Open the gallery and make room for a visitor.');
    return
  }
  if(k==='submit'){
    if(submitShow(s)){hide();ATSound.play('win');outcome(assignment(s)[0],'The arts calendar picks up your show. Three days pass in a blur.',dif(s.log.at(-1).value)+' · +'+bonusRep(s)+' reputation', '<img class="sceneImg" src="'+art('s10')+'" alt="">')}
    return
  }
  if(k==='archive')return salesArchive();
  if(k==='works')return collection();
  if(k==='replace')return collection(i);
  if(k==='piece')return s.wall[i]===null?collection(i):detail(works[s.wall[i]],i);
  if(k==='available')return inStock(s,i)?detail(works[i]):collection();
  if(k==='swap'||k==='breakHold'){
    if(k==='swap'&&promisedPiece(s,s.wall[i])&&!s.wall.includes(j))return modal('Reserved original','Break this hold?',`<p>Replacing ${works[s.wall[i]].name} will cancel the reservation and the promised sale.</p>${btn('breakHold:'+i+':'+j,'Cancel hold & replace','primary')}${btn('dismiss','Keep it on view','textbtn')}`,'small');
    if(!hangWork(s,i,j,k==='breakHold'))return collection();
    hide();
    const waiting=s.visitors.find(v=>['hunt','pair'].includes(v.kind)&&readyHang(s,v));
    toast(waiting?people[waiting.id].name+' is ready to look.':'On view · '+works[j].name);return
  }
  if(k==='talk'||k==='greet'){if(world){if(tab)hide();world.approach('guest:'+i);return}s.guided=true;focusArt=null;talk(i);return}
  if(k==='listen'||k==='ask'){listen(s,i,k==='ask'?args[1]:'pace');talk(i);return}
  if(k==='offer'){if(!s.wall.includes(j)||!saleable(s,j)||!byId(i)?.heard)return;focusArt=j;talk(i);requestAnimationFrame(()=>{const v=layer.querySelector('.inside');if(!v)return;const choices=v.querySelector('.choices');if(choices&&touchUI)choices.scrollIntoView({block:'nearest'});else v.scrollTop=v.scrollHeight});return}
  if(['pass','bid','returnBid','resumeVisit','finishBid','match','favor','hold'].includes(k))return visitChoice(k,i);
  if(k==='ribbon'){
    if(pinRibbon(s,i)){ATSound.play('win');refresh()}
    return fairBoard();
  }
  if(k==='ballot')return ballot();
  if(k==='biscuit')return biscuit();
  if(k==='pitch'||k==='wrap'){
    if(k==='wrap'&&requestedWork(s,i)?.id!==j)return;
    let o=pitch(s,i,j,k==='wrap'?people[i].style:l);if(!o)return hide();
    if(o[0]==='Sold')o[2]+=directReward();
    ATSound.play(o[3]);bonus();refresh();
    outcome(o[0],'“'+o[1]+'”',o[2],`<div class="receipt">${face(portrait(i),100)}${img(j)}</div>`);return
  }
  if(k==='staff'||k==='group')return peopleBook(i||0);
  if(k==='promote'||k==='startHost'){hire(s,0,i);refresh();peopleBook(2);return}
  if(k==='hire'){
    if(s.staff.includes(i)){if(s.leaving.includes(i))s.leaving=s.leaving.filter(x=>x!==i);else s.leaving.push(i)}
    else hire(s,i);refresh();peopleBook(2);return
  }
  if(k==='shop')return shop();
  if((k==='buy'||k==='move')&&world){hide();world.beginPlace(i);return}
  if(k==='buy'){fixture(s,i);refresh();shop();return}
  if(k==='ledger')return ledger();
  if(k==='mail')return mailbox();
  if(['accept','counter','propose','decline'].includes(k))return handleMail(k,i);
  if(k==='fair')return fairStart();
  if(k==='attend'){if(attend(s)){ATSound.play('fair');bonus();prepareFair();forceHide();refresh();if(!world)fairBoard()}return}
  if(k==='fairboard')return fairBoard();
  if(k==='artistChat'&&s.meeting&&s.booths.includes(i)){
    (s.fairConvos??={})[i]=s.month;
    meet(i);return;
  }
  if(k==='meet')return meet(i);
  if(k==='pitchFair')return pitchArtist(i,j);
  if(k==='story')return story();
  if(k==='choice'){
    const t=chapters[s.month-1];if(!choose(s,i))return;
    forceHide();refresh();
    const n=s.month-1,cont=closingMonth;closingMonth=false;outcome(t[0],t[8+i],`${dif(t[3+i*3])} · ${t[4+i*3]} reputation`,`<img class="sceneImg" alt="" src="${art('c'+n)}">`,s.state==='playing'?cont?'end':'dismiss':'result',s.state==='playing'?cont?'Review & settle bills':'Back to gallery':'See the ledger');
    if(s.state!=='playing'){layer.querySelector('.dialog').classList.add('required');layer.querySelector('header button')?.remove()}return
  }
  if(k==='result')return report();
  if(k==='journal')return journal();
  if(k==='epilogue')return outcome(endings[ending(s)][0],epilogueText(ending(s)),'Premier in NYC',`<img class="sceneImg" src="${art(endingArt(ending(s)))}" alt="">`);
  if(k==='trophy'||k==='goal')return goal();
  if(k==='end')return confirmEnd();
  if(k==='settle'){
    if(pendingStory(s)){closingMonth=true;story();return}
    settle(s);housekeep();return
  }
  if(k==='nextmonth'){nextMonth(s);gallery();return}
  if(k==='tour'&&utc){forceHide();touring=true;const request='AT_TOUR|'+s.wall.map(id=>id??-1).join('|')+'|'+total(s.items.map(n=>1<<n));
    if(window.ue?.orchard?.visit)window.ue.orchard.visit(request);
    else {document.title=request;setTimeout(()=>{if(touring){window.returnFromTour();toast('Tour unavailable in this window.')}},1800)}
    clocks()}
}
window.returnFromTour=()=>{touring=false;document.title='ART_READY';refresh()};
document.addEventListener('click',e=>{
  if(!soundOn&&!e.target.closest('[data-act="sound"]')){
    try{if(localStorage.getItem('at-music')==='true'){soundOn=true;ATSound.enable(true);let n=document.querySelector('[data-act="sound"]');if(n)n.outerHTML=audioBtn()}}catch{}
  }
  if(e.target.classList.contains('scrim')){hide();return}
  const target=e.target.closest('[data-act]');
  if(!target||target.disabled||target.classList.contains('scrim')&&e.target!==target)return;
  act(target.dataset.act);
});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
  if(e.key==='Escape'){if(tab)hide();else if(screen==='game')menu();else if(screen==='curate')title();return}
  if(e.target.tagName==='TEXTAREA')return;
  if(e.target.tagName==='INPUT'){
    if(e.key==='Enter'&&e.target.id==='newName')act('start');
    if(e.key==='Enter'&&e.target.id==='dealPrice'&&!el('sendTerms')?.disabled)el('sendTerms')?.click();
    return
  }
  if(tab||screen!=='game'||touring)return;
  const key={' ':'pause','1':'speed:1','2':'speed:2','4':'speed:4',o:'door',m:'mail',n:'nearby',f:'fair',l:'ledger',c:'works',g:'goal'}[e.key.toLowerCase()];
  if(key){e.preventDefault();act(key)}
});
document.addEventListener('visibilitychange',()=>{ATSound.pause(document.hidden);if(document.hidden)save();clockTick=performance.now()});
window.addEventListener('pagehide',save);
setInterval(()=>{
 const now=performance.now(),dt=Math.min(now-clockTick,500);clockTick=now;
 if((document.hidden&&!utc)||screen!=='game'||!currentSpeed())return;
 s.clock+=dt*s.speed;
 const dayMs=world?5200:3100;
 if(s.clock<dayMs)return;
 s.clock-=dayMs;
 let before=news(),sold=s.sold,staffSales=s.staffSales,priorBids=s.visitors.filter(v=>v.kind==='offer').map(v=>v.serial),priorNotes=s.contacts.map(c=>c.observations.length);
 advanceDay(s);
 if(s.state==='playing'&&sold!==s.sold){ATSound.play('sale');toast(staffSales!==s.staffSales?'Omar completed a sale. See the ledger.':'Reservation sold · See Mail')}
 else if(s.state==='playing'&&s.contacts.some((c,i)=>c.observations.length>priorNotes[i])){
   const guest=people[s.contacts.findIndex((c,i)=>c.observations.length>priorNotes[i])];
   toast('Cleo noticed something about '+guest.name+'.');
 }
 else if(news()>before){ATSound.play('mail');toast('New mail · Check your inbox')}
 else if(s.open){
  const bid=s.visitors.find(v=>v.kind==='offer'&&!priorBids.includes(v.serial));
  if(bid)toast(people[bid.id].name+' has a bid for '+works[bid.focus].name+'.')
 }
 housekeep();
},120);

let world=null,worldState=null,classicSession=false;
function leaveWorld(){
  if(world){world.release();world=null;worldState=null}
  document.body.classList.remove('inLoft');
}
function mountWorld(){
  if(classicSession||typeof Orchard3D==='undefined')return;
  const stage=el('loft');stage.hidden=false;
  try{
    world=Orchard3D.mount(stage,{
     name:s.name,state:s,esc,unreal:utc,
     motion:()=>motion,blocked:()=>!!tab||touring||screen!=='game'||s.state!=='playing',
     tag:v=>visitTag(s,v),
     work:id=>works[id]?({...works[id],artist:artists[works[id].a].name}):null,
     first:firstWork,artist:nameOf,guest:i=>people[i].name,employee:i=>staff[i].name,
     face:i=>face(portrait(i),43),neighbors:()=>aroundTown(s),placeLabel:locationLabel,image:i=>art('w'+i),itemName:i=>fixtures[i].name,
     fairName:()=>fairs[(s.month-1)%12],price:i=>cash(fixtures[i].cost),notify:toast,clock:clocks,
     run:sceneAction,save,
     buy:i=>{if(!cover(s,fixtures[i].cost)){toast('Not enough cash.');return false}fixture(s,i);return s.items.includes(i)},
     applied:()=>{ATSound.play('select');refresh()}
    });
  }catch(error){console.error('Unable to render the 3D gallery',error)}
  if(world){worldState=s;document.body.classList.add('inLoft')}
  else{stage.hidden=true;toast('3D is unavailable here. Opening the illustrated view.')}
}
function sceneAction(command){
 const [kind,n]=command.split(':'),i=Number(n);
 if(kind==='talk'){
   if(!byId(i))return;
   s.guided=true;focusArt=null;talk(i);return
 }
 if(kind==='meet'){meet(i);return}
 if(kind==='assist')return assistantChat(i);
 if(kind==='controls')return controls3D();
 if(kind==='care'){
   const done=s.loft.watered===s.month;
   if(!done){s.loft.watered=s.month;reputation(s,1);ATSound.play('step');refresh()}
   outcome('The ficus',done?'The soil is still damp.':'You water the ficus and turn the leaves toward the light.',done?'Water again next month.':'A welcoming gallery · +1 reputation',`<img class="keepsake" src="${art('d1')}" alt="">`);
   return
 }
 if(kind==='sculpture'){
   return outcome('The long way home','A single line doubles back on itself, like the train you take to the end of the line.', 'Cast bronze on limestone · +1 reputation per floor sale',`<img class="keepsake" src="${art('d3')}" alt="">`);
 }
 if(kind==='exitfair')return modal('Art fair','Leave the fair?',`<p>Your pass lets you return free this month.</p>${btn('exitfair','Leave fair','primary')}${btn('dismiss','Keep exploring','textbtn')}`,'small');
 if(kind==='story'&&!pendingStory(s))return journal();
 act(command)
}
function controls3D(){
 if(touchUI)return modal('Orchard Street','Touch controls',`<div class="guide walkGuide">
 <h3>Walk & look</h3><p>Use the thumbstick or tap the floor. Drag to turn. Pinch to zoom. You can walk with one thumb and turn with the other.</p>
 <h3>Interact</h3><p>Tap a person, their portrait, or an object to walk over. At a fair, tap Booths to talk directly.</p>
 <h3>Build</h3><p>Tap Build, then a numbered painting or an item. Tap or drag to reposition it. Pan with two fingers and pinch for a closer view. Tap Place to confirm.</p></div>
 ${btn('recover','Reset position','listen')}${btn('help','Gallery guide '+icon('arrow'),'listen')}`);

 modal('Orchard Street','Getting around',`${btn('recover','Reset position','listen')}<div class="guide walkGuide">
 <h3>Walk the floor</h3><p>Use WASD or the thumbstick. Drag or use the arrow keys to turn, scroll to zoom and hold Shift to run. Click the floor to walk there. C centers your camera. Press R to return to the entrance.</p>
 <h3>Meet people</h3><p>Walk up and press E, or select a person to approach them. Use their portrait to find them across the room. Try the art, mail desk and front door, too.</p>
 <h3>Build</h3><p>Press B to switch views. Open Furnish to add a piece. Select a numbered work to create a freestanding wall. Rehang sends it back. Drag it into place, R to rotate, Enter to confirm, Esc to cancel. Time pauses while building.</p>
 <h3>Head outside</h3><p>Walk through the glass doors to Orchard Street. Find a shop on either side of the gallery, or choose Nearby. The red sign takes you to the fair.</p></div>${btn('help','Gallery guide '+icon('arrow'),'listen')}`);
}
function assistantChat(i){
 const a=staff[i],intro=staffLine(s,i);
 let choices='';
 if(i===0){
   const reports=s.contacts.map((c,j)=>({j,c})).filter(o=>o.c.observations.length&&byId(o.j));
   choices=reports.map(({j})=>`<h4>${people[j].name}</h4>${observations(j,true)}`).join('')||'<p class="hint">Give Cleo two open days with a guest for a new observation.</p>';
 }else{
   const warm=s.visitors.filter(v=>canFollowUp(s,v));
   choices=pair('Closed this month',s.staffSales+' / 2')+(s.staffSales<2?warm.map(v=>btn('follow:'+v.id,'Follow up with '+people[v.id].name+icon('arrow'),'listen')).join('')||'<p class="hint">Ask a question first. Omar can help returning visitors or follow up near the end of a visit.</p>':'');
 }
 modal(a.job,a.name,`<p class="quote">“${intro}”</p>${choices}${btn(i===0?'staff':'ledger',i===0?'Open address book':'See ledger','listen')}${btn('group:2','Manage staff','textbtn')}`,'speaker');
}
function avatarMenu(){
  modal('Gallery owner','Your look',`<div class="outfits">${['Pine & paprika','Midnight blue','Studio linen','Mulberry','Olive twill','Denim'].map((t,i)=>btn('avatar:'+i,`<i style="background:${['#195c56','#25364d','#c2a47c','#984960','#526348','#3f6382'][i]}"></i>${t}`+(s.loft.avatar===i?icon('check',18):''),'outline')).join('')}</div><p class="hint">Each look changes your hair, face and outfit.</p>`);
}


title();
if(utc){
  document.title='ART_READY';
  function sizeDesk(){
    const scale=Math.min(1,innerWidth/1110,innerHeight/700);
    document.documentElement.style.setProperty('--viewHeight',innerHeight/scale+'px');
    document.documentElement.style.setProperty('--viewWidth',innerWidth/scale+'px');
    document.body.style.zoom=scale;
    document.body.classList.add('unreal');
  }
  sizeDesk();window.addEventListener('resize',sizeDesk);
}
