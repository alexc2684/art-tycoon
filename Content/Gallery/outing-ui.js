'use strict';

function locationLabel(){
  if(s.meeting)return fairs[(s.month-1)%12]+' · '+(s.fairPitched?'Pitch used':'One pitch');
  return shopNames[s.outing]+' · '+balance(s);
}
function blockMap(){
  const stops=Object.entries(shopNames).map(([place,name])=>{
    const guests=aroundTown(s,place);
    const list=guests.map(i=>people[i].name.split(' ')[0]).join(' · ');
    return btn('visit:'+place,`<span class="shopSign ${place}">${icon(place,36)}</span>
      <span class="grow"><b>${name}</b><small>${list||'Quiet today'}</small></span>
      <span class="locals">${guests.map(i=>face(portrait(i),36)).join('')}</span>${icon('arrow')}`,'walkLink');
  }).join('');
  modal(dateText(s),'Orchard Street',`<div class="blockStops">${stops}
    ${btn('fair',`<span class="shopSign market">${icon('fair',32)}</span><span class="grow"><b>${fairs[(s.month-1)%12]}</b><small>Art fair · ${s.fair?'Pass valid this month':s.day>28?'Opens next month':'$450 · 2 days'}</small></span>${icon('arrow')}`,'walkLink')}</div>
`,'outing');
}
function neighborList(){
  const ids=aroundTown(s);
  return ids.length?`<div class="neighborList">${ids.map(i=>{
    const c=s.contacts[i],p=people[i];
    return btn('chat:'+i,face(portrait(i),50)+`<span><b>${p.name}</b><small>${c.social?neighborRank(c):p.job}</small></span>`);
  }).join('')}</div>`:'<p>It’s quiet here today.</p>';
}
function counterMenu(){
  const place=s.outing,goods=counterGoods[place],price=counterPrice(s);
  if(!goods)return;
  const coffee=place==='cafe',purchased=purchaseToday(s,place);
  const stamp=coffee?`<div class="stamps" aria-label="${s.stamps||0} of 4 stamps">${[1,2,3,4].map(n=>`<i class="${n<=s.stamps?'inked':''}">✳</i>`).join('')}<small>${price?'Fifth cup free':'Next cup free'}</small></div>`:'';
  const stocked=!coffee&&s.fruitBowl;
  const label=coffee?'Cardamom coffee':'Pears for the gallery';
  const order=purchased||stocked?`<div class="purchase">${stocked&&!purchased?'The gallery fruit bowl is full.':dailySpecials[place][blockDay(s)%4]}</div>`:
    btn('treat',label+' · '+(price?cash(price):'Free')+icon('plus'),'primary',dis(!cover(s,price)));
  const other=place==='cafe'?'grocery':'cafe';
  modal('Orchard Street · '+balance(s),shopNames[place],`${order}${stamp}
    <h4>Here today</h4>${neighborList()}
    ${btn('biscuit',s.biscuit?.day===blockDay(s)?'Biscuit’s pick today':'Pet Biscuit, the shop cat','textbtn')}
    <div class="actions">${btn('visit:'+other,shopNames[other]+icon('arrow',16),'textbtn')}${btn('home','Back to gallery','outline')}</div>`,world?'outing':'outing required');
}
function returnToFloor(){
  if(s.meeting)fairBoard();
  else counterMenu();
}
function neighborChat(i,topic='story',remark=''){
  const m=meetNeighbor(s,i);
  if(!m)return;
  const story=neighborStories[i],c=s.contacts[i],p=people[i];
  const art=topic==='art'&&m.askedArt;
  const wish=works[m.wish],ready=wish&&s.wall.includes(wish.id)&&compatible(s,i,wish);
  const option=story.options[m.choice];
  const answer=art?(remark||(ready?`Could we see ${wish.name} at your gallery?`:buyerVoices[i].art)):neighborMemory(s,i);
  let choices='';
  if(art){
    if(ready){
      choices=`<div class="wish">${img(wish.id)}<span>${nameOf(wish.a)} · ${cash(wish.price)}</span></div>`+
        (s.visitors.length>=3?'<p>The gallery is full.</p>':btn('bring:'+i,'Walk back together '+icon('arrow'),'primary'));
    }else if(m.viewed!==s.month){
      const cards=onView(s).filter(id=>saleable(s,id)&&!c.bought.includes(id));
      if(m.cardDay===blockDay(s))choices='<p class="hint">Try again tomorrow with another work.</p>';
      else if(!cards.length)choices=btn('home','Return to the gallery to hang new work','listen');
      else choices=`<h4>Show one postcard today</h4><div class="wallmini">${cards.map(id=>
        btn('showcard:'+i+':'+id,`${img(id)}<small>${artists[works[id].a].name.split(' ')[0]}</small><b>${cash(works[id].price)}</b>`)).join('')}</div>`;
    }
  }else if(!option){
    choices=`<div class="choices">${story.options.map(([t],k)=>btn('reply:'+i+':'+k,t+icon('arrow',16))).join('')}</div>`;
  }else if(!m.followed){
    choices=btn('continueChat:'+i,option[2]+icon('arrow',16),'listen');
  }else if(m.viewed!==s.month){
    choices=btn('taste:'+i,story.artAsk+icon('arrow',16),'listen');
  }
  const back=s.meeting?'Fair guide':shopNames[s.outing];
  modal(p.job+' · '+neighborRank(c),p.name,`<div class="identity large">${face(portrait(i),72)}<p class="grow quote">“${esc(answer)}”</p></div>
    ${choices}<div class="actions">${btn('neighbors',icon('back',16)+back,'textbtn')}${world?btn('dismiss','See you around','textbtn'):''}</div>`,'outing');
}
function neighborNote(i){
  const c=s.contacts[i],m=c.social;
  if(!m||c.lost)return '';
  const now=['cafe','grocery'].find(place=>aroundTown(s,place).includes(i));
  return `<div class="neighborStatus"><small>${neighborRank(c)} · ${neighborStories[i].habit}</small>
    ${now?btn('visit:'+now,shopNames[now]+icon('arrow',15),'textbtn'):''}</div>`;
}
function outingAction(k,args,i,j){
  switch(k){
    case 'nearby':blockMap();break;
    case 'visit':
      if(visitShop(s,args[0])){forceHide();refresh();if(!world)counterMenu()}
      break;
    case 'home':case 'exitfair':
      leaveVenue(s);forceHide();refresh();break;
    case 'neighbors':case 'counter':
      if(k==='counter'&&!s.outing)return false;
      if(s.meeting)fairBoard();else counterMenu();break;
    case 'treat':buyTreat(s);refresh();counterMenu();break;
    case 'chat':neighborChat(i);break;
    case 'reply':if(replyToNeighbor(s,i,j))neighborChat(i);break;
    case 'continueChat':if(followConversation(s,i))neighborChat(i);break;
    case 'taste':if(askAboutArt(s,i))neighborChat(i,'art');break;
    case 'showcard':{
      const p=people[i],w=works[j];
      if(postcard(s,i,j))neighborChat(i,'art');
      else if(w&&p)neighborChat(i,'art',w.price>p.cap?`${cash(w.price)} is more than I can spend.`:`I’d pass on ${w.name}. I’m more interested in ${motifs[p.likes.find(a=>a<4)]}.`);
      break;
    }
    case 'bring':
      if(walkBack(s,i)){forceHide();refresh();focusArt=null;talk(i)}
      break;
    case 'reenter':
      if(returnToFair(s)){prepareFair();forceHide();refresh();if(!world)fairBoard()}
      break;
    default:return false;
  }
  return true;
}

function biscuit(){
  if(!s.outing)return;
  const pick=catPick(s);
  if(!pick)return modal('Orchard Street','Biscuit','<p>There are no pictures on view for Biscuit to choose from.</p>'+btn('neighbors','Back to the shop','listen'),'small');
  const {id,pats}=pick;
  const note=['Biscuit drags this postcard under the counter. The jury has spoken.',
    'One slow blink, one paw on a corner. A glowing review.',
    'Biscuit remembers you. Today’s favorite has a very small bite mark.',
    'You get a headbutt. The winning postcard gets a nap.'][(pats-1)%4];
  modal('Orchard Street · Shop cat','Biscuit’s pick',`<div class="wish">${img(id)}<div><h3>${works[id].name}</h3><small>${nameOf(works[id].a)}</small></div></div>
    <p>${note}</p>${btn('neighbors',icon('back',16)+shopNames[s.outing],'textbtn')}`,'small');
}
function ballot(){
  if(!s.meeting||fairVisits(s).length!==s.booths.length)return;
  modal('Art fair · +1 reputation','Pin a blue ribbon',`<div class="booths">${s.booths.map(i=>
    btn('ribbon:'+i,`${img(firstWork(i))}<h3>${nameOf(i)}</h3>`)).join('')}</div>${btn('fairboard','Back to fair guide','textbtn')}`,world?'ballot':'ballot required');
}
function fairPassport(){
  if(s.ribbon?.month===s.month)return `<div class="prize">${icon('star')} Your blue ribbon · ${nameOf(s.ribbon.artist)}</div>`;
  const n=fairVisits(s).length,all=s.booths.length;
  if(n===all)return btn('ballot','Award a blue ribbon · +1 reputation'+icon('star'),'listen');
  return `<div class="stamps fairStamps">${s.booths.map(i=>`<i class="${s.fairConvos?.[i]===s.month?'inked':''}">✳</i>`).join('')}<small>Ask about ${all===1?'the artist’s show':'all '+all+' shows'} to award a ribbon.</small></div>`;
}
