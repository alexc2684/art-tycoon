'use strict';

// Preserve the original visitor IDs and the order used by existing saves.
const originalBuyers=people.length;
for(const {person,voice,ask,interview} of newNeighbors){
  people.push(person);
  buyerVoices.push(voice);
  asks.push(ask);firstInterview.push(interview);
}
// Stagger familiar buyers and newcomers, then rotate one seat per day.
const regulars=[24,0,7,26,5,25,3,27,12,8,11,15];
const whereabouts=s=>s.meeting?'fair':s.outing||'gallery';
const shopNames={cafe:'Half Moon Coffee',grocery:'Lucky Pear Grocery'};
const counterGoods={
  cafe:{item:'Cardamom coffee',price:4},
  grocery:{item:'Paper bag of pears',price:3}
};
const dailySpecials={
  cafe:['A foam pigeon. The barista swears it was a swan.','A moon in your cup, with a cinnamon eclipse.','A tiny foam portrait of the man behind you.','The barista names your latte after a local pigeon.'],
  grocery:['The smallest pear wears a little paper crown.','A pair of pears. The grocer ties them together with a bow.','One pear has a sticker that says “Best in Show.”','Your receipt includes a pencil sketch of your pears.']
};
function counterPrice(s){
  return s.outing==='cafe'&&s.stamps===4?0:counterGoods[s.outing]?.price;
}
function purchaseToday(s,place){
  return s.orders?.[place]===blockDay(s)||(s.treat?.day===blockDay(s)&&s.treat.place===place);
}
function buyTreat(s){
  const place=s.outing,goods=counterGoods[place],price=counterPrice(s);
  if(s.state!=='playing'||!goods||s.meeting||purchaseToday(s,place)||!cover(s,price))return false;
  if(place==='grocery'&&s.fruitBowl)return false;
  post(s,shopNames[place]+' · '+goods.item,-price,'Neighborhood');
  (s.orders??={})[place]=blockDay(s);
  if(place==='cafe'){
    s.stamps=((s.stamps||0)+1)%5;
    s.coffee=blockDay(s);
  }else s.fruitBowl=true;
  return true;
}
// One shift contains six people. A few stay on and others change shops
// tomorrow. Keep current gallery visitors out of the street at all times.
function aroundTown(s,place=whereabouts(s)){
  if(place==='fair')return (s.fairGuests||[]).filter(i=>!s.contacts[i].lost&&!s.followups.some(t=>t.i===i));
  if(!shopNames[place])return [];
  const ids=regulars.filter(i=>!s.contacts[i].lost&&!s.followups.some(t=>t.i===i)&&!s.visitors.some(v=>v.id===i));
  if(!ids.length)return [];
  const offset=ids.length-(blockDay(s)-1)%ids.length;
  const shift=ids.slice(offset).concat(ids.slice(0,offset));
  const split=Math.min(3,Math.ceil(ids.length/2));
  return place==='cafe'?shift.slice(0,split):shift.slice(split,6);
}
function fairCrowd(s){
  if(s.fairGuestMonth===s.month)return;
  const familiar=regulars.filter(i=>s.contacts[i].social&&!s.contacts[i].lost)
    .sort((a,b)=>s.contacts[b].social.last-s.contacts[a].social.last);
  const at=(s.month*5)%regulars.length;
  const locals=regulars.slice(at).concat(regulars.slice(0,at));
  s.fairGuests=[...new Set([...familiar.slice(0,2),...locals])].filter(i=>!s.contacts[i].lost).slice(0,4);
  s.fairGuestMonth=s.month;
}
function visitShop(s,place){
  if(s.state!=='playing'||s.meeting||!shopNames[place])return false;
  s.outing=place;
  return true;
}
function returnToFair(s){
  if(!s.fair||s.state!=='playing'||s.meeting||s.outing)return false;
  s.open=false;s.visitors=[];s.until=0;s.meeting=true;
  return true;
}
function leaveVenue(s){
  s.meeting=false;s.outing=null;
}
function neighborRank(c){
  if(c.bought.length)return c.bought.length>1?'Regular collector':'Collector';
  const n=c.social?.bond||0;
  return n>=4?'Friend':n>=2?'Familiar face':n?'Acquaintance':'New face';
}
function meetNeighbor(s,i){
  if(!aroundTown(s).includes(i))return null;
  const c=s.contacts[i],day=blockDay(s);
  const m=c.social??={met:whereabouts(s),bond:0,days:0};
  if(m.last!==day){
    m.days++;m.last=day;m.place=whereabouts(s);
    if(m.followed){
      m.bond++;
      m.returns=(m.returns||0)+1;
    }
  }
  return m;
}
function replyToNeighbor(s,i,choice){
  const m=s.contacts[i]?.social;
  if(!m||!aroundTown(s).includes(i)||m.choice!==undefined||!neighborStories[i].options[choice])return false;
  m.choice=choice;m.bond++;return true;
}
function followConversation(s,i){
  const m=s.contacts[i]?.social;
  if(!m||m.choice===undefined||m.followed||!aroundTown(s).includes(i))return false;
  m.followed=true;m.returns=0;m.bond++;return true;
}
function neighborMemory(s,i){
  const c=s.contacts[i],m=c.social,story=neighborStories[i];
  if(!m||!story)return '';
  const option=story.options[m.choice];
  if(!option)return story.question;
  if(!m.followed)return option[1];
  if(!m.returns)return option[3];
  if(m.returns===1)return option[4];
  if(c.bought.length)return story.collector.replace('{title}',works[c.bought.at(-1)].name);
  return story.friend;
}
function askAboutArt(s,i){
  const m=s.contacts[i]?.social;
  if(!m?.followed||m.choice===undefined||m.bond<2||!aroundTown(s).includes(i))return false;
  m.askedArt=true;return true;
}
// A postcard is a promise to show an original work, never an off-site sale.
// The viewing starts only once the player explicitly walks back with them.
function postcard(s,i,id){
  const m=s.contacts[i]?.social,w=works[id];
  if(!m?.askedArt||m.bond<2||m.viewed===s.month||!aroundTown(s).includes(i)||!s.wall.includes(id)||!w)return false;
  if(m.cardDay===blockDay(s)||!saleable(s,id))return false;
  m.cardDay=blockDay(s);
  if(!compatible(s,i,w)){trackArt(s,id,'passes');return false}
  trackArt(s,id,'interest');m.wish=id;
  return true;
}
function walkBack(s,i){
  const c=s.contacts[i],m=c?.social,id=m?.wish;
  if(s.state!=='playing'||!aroundTown(s).includes(i)||m?.viewed===s.month||!s.wall.includes(id)
    ||!compatible(s,i,works[id])||s.visitors.length>=3)return false;
  leaveVenue(s);
  s.open=true;s.firstOpen=true;s.guided=true;
  const place=[0,1,2].find(n=>!s.visitors.some(v=>v.place===n));
  c.seen++;m.viewed=s.month;delete m.wish;sampleWall(s);
  c.recent=++s.arrivals;c.lastKind='browse';
  s.visitors.push({id:i,kind:'browse',turn:c.seen,serial:s.arrivals,focus:id,variant:i%5,place,ttl:s.items.includes(0)?11:8,heard:false,postcard:id});
  return true;
}
function requestedWork(s,i){
  const id=s.visitors.find(v=>v.id===i)?.postcard;
  return id!==undefined&&s.wall.includes(id)&&compatible(s,i,works[id])?works[id]:null;
}

function catPick(s){
  const day=blockDay(s);
  // Biscuit tends to sit on whatever has just been hung.
  const ids=onView(s);
  if(!ids.length)return null;
  if(s.biscuit?.day!==day||!ids.includes(s.biscuit.id)){
    s.biscuit={day,id:ids[(day+2)%ids.length],pats:(s.biscuit?.pats||0)+1};
  }
  return s.biscuit;
}
function fairVisits(s){
  return s.booths.filter(i=>s.fairConvos?.[i]===s.month);
}
function pinRibbon(s,i){
  if(!s.meeting||s.ribbon?.month===s.month||!s.booths.includes(i)||fairVisits(s).length!==s.booths.length)return false;
  s.ribbon={month:s.month,artist:i};
  reputation(s,1);
  return true;
}
