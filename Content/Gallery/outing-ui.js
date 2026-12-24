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
    <p class="hint">Time pauses in the shops. The crowd changes each day.</p>`,'outing');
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
  const purchase=s.treat?.day===blockDay(s)?s.treat:null;
  const stamp=place==='cafe'?`<div class="stamps" aria-label="${s.stamps||0} of 4 stamps">${[1,2,3,4].map(n=>`<i class="${n<=s.stamps?'inked':''}">✳</i>`).join('')}<small>${price?'Fifth cup free':'On the house'}</small></div>`:'';
  let order;
  if(purchase){
    const bought=counterGoods[purchase.place];
    order=`<div class="purchase"><b>${bought.item}</b><p>${dailySpecials[purchase.place][blockDay(s)%4]}</p>
      <small>${haveTreat(s)?'Share with a neighbor today.':purchase.shared===null?(purchase.place==='cafe'?(s.coffee===blockDay(s)?'One extra gallery question today.':'Coffee finished.'):(s.fruitBowl?'Your next walk-in will stay two extra days.':'Fruit bowl emptied.')):'Shared with '+people[purchase.shared].name+'.'} One treat a day.</small></div>`;
    if(haveTreat(s))order+=btn('enjoy',purchase.place==='cafe'?'Drink coffee · Extra question today':'Fill gallery fruit bowl · +2 days for next walk-in','listen');
  }else{
    order=btn('treat',goods.item+' · '+(price?cash(price):'Free')+icon('plus'),'primary',dis(!cover(s,price)));
    if(!cover(s,price))order+='<p class="hint">Not enough cash.</p>';
  }
  const other=place==='cafe'?'grocery':'cafe';
  modal('Orchard Street · '+balance(s),shopNames[place],`${order}${stamp}
    <h4>Here today</h4>${neighborList()}
    ${btn('biscuit',s.biscuit?.day===blockDay(s)?'Biscuit’s pick today':'Pet Biscuit, the shop cat','textbtn')}
    <div class="actions">${btn('visit:'+other,shopNames[other]+icon('arrow',16),'textbtn')}${btn('home','Back to gallery','outline')}</div>`,world?'outing':'outing required');
}
function returnToFloor(){
  if(world)hide();
  else if(s.meeting)fairBoard();
  else counterMenu();
}
function neighborChat(i,remark=''){
  const m=meetNeighbor(s,i);
  if(!m)return;
  const here=whereabouts(s),story=neighborStories[i],c=s.contacts[i],p=people[i];
  const answered=m.choice!==undefined,first=p.name.split(' ')[0],price=counterPrice(s);
  let choices='',line=remark||neighborMemory(s,i);
  // Seeing the work at home and the consequence of a player's earlier advice
  // are separate memories, even when the first conversation led to a sale.
  if(answered&&!remark&&m.days===2&&c.bought.length)line=story.options[m.choice][2]+' '+line;
  const wish=works[m.wish];
  if(!answered){
    choices=`<p class="quote">“${story.question}”</p><div class="choices compact">${story.options.map(([t],k)=>btn('reply:'+i+':'+k,t+icon('arrow',16))).join('')}</div>`;
  }else{
    if(m.viewed===s.month)choices='<p class="hint">You’ve already had a private viewing together this month.</p>';
    else if(m.bond>=2){
      if(wish&&s.wall.includes(m.wish)&&compatible(s,i,wish)){
        choices=`<div class="wish">${img(wish.id)}<p>“Can we see <b>${wish.name}</b> at your gallery?”</p></div>`+
          (s.visitors.length>=3?'<p class="hint">Make room in the gallery first.</p>':btn('bring:'+i,'Walk back with '+first+icon('arrow'),'primary'));
      }else{
        choices=`<h4>Show a postcard</h4><div class="wallmini">${s.wall.map(id=>
          btn('showcard:'+i+':'+id,`${img(id)}<small>${artists[works[id].a].name.split(' ')[0]}</small><b>${c.bought.includes(id)?'Owned':cash(works[id].price)}</b>`,'',dis(c.bought.includes(id)))).join('')}</div>`;
      }
    }else if(haveTreat(s)){
      choices=btn('share:'+i,'Share your '+counterGoods[s.treat.place].gift+icon('arrow'),'primary');
    }else if(s.outing&&s.treat?.day!==blockDay(s)&&cover(s,price)){
      choices=btn('give:'+i,`Share ${counterGoods[s.outing].gift} · ${price?cash(price):'Free'}${icon('arrow')}`,'primary');
    }
    if(m.bond<2)choices+='<p class="hint">Catch up another day or share a treat to show your art.</p>';
  }
  const bringBack=here==='fair'?'Fair floor':shopNames[here];
  modal(p.job+' · '+neighborRank(c),p.name,`<div class="identity">${face(portrait(i),82)}<p class="grow">${story[here]}</p></div>
    ${line?`<p class="recollection">${line}</p>`:''}
    ${answered?`<p class="quote">“${buyerVoices[i].art}”</p>`:''}${choices}
    ${notebook(i)}<div class="actions">${btn('neighbors',icon('back',16)+bringBack,'textbtn')}${world?btn('dismiss','Keep walking','outline'):''}</div>`,'outing');
}
function neighborNote(i){
  const c=s.contacts[i],m=c.social;
  if(!m)return '';
  const where=m.met==='fair'?'the fair':shopNames[m.met],story=neighborStories[i];
  const now=['cafe','grocery'].find(place=>aroundTown(s,place).includes(i));
  return `<div class="recollection"><b>${neighborRank(c)}</b> · Met at ${where}<br>${story.habit}.
    ${m.choice!==undefined?`<p>“${buyerVoices[i].art}”</p>`:''}
    ${now&&!c.lost?btn('visit:'+now,'Find at '+shopNames[now]+icon('arrow',15),'textbtn'):''}</div>`;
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
      if(s.meeting)fairBoard();else counterMenu();break;
    case 'treat':buyTreat(s);refresh();counterMenu();break;
    case 'enjoy':
      enjoyTreat(s);
      counterMenu();break;
    case 'chat':neighborChat(i);break;
    case 'reply':replyToNeighbor(s,i,j);neighborChat(i);break;
    case 'give':case 'share':{
      if(k==='give'&&!buyTreat(s))break;
      if(shareTreat(s,i)){
        refresh();
        neighborChat(i,s.treat.place==='cafe'?'You split the coffee. The barista draws half a moon on each cup.':'You each take a pear. The paper bag becomes a tiny hat.');
      }
      break;
    }
    case 'showcard':{
      const p=people[i],w=works[j];
      if(postcard(s,i,j))neighborChat(i);
      else if(w&&p)neighborChat(i,w.price>p.cap?'“That’s a little steep for me.”':`“${w.name} is lovely. I’m looking for ${motifs[p.likes[0]]}.”`);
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
  const {id,pats}=catPick(s);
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
