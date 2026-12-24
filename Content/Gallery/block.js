'use strict';

// Preserve the original visitor IDs and the order used by existing saves.
const originalBuyers=people.length;
for(const {person,voice,ask} of newNeighbors){
  people.push(person);
  buyerVoices.push(voice);
  asks.push(ask);
}
// Stagger familiar buyers and newcomers, then rotate one seat per day.
const regulars=[24,0,7,26,5,25,3,27,12,8,11,15];
const whereabouts=s=>s.meeting?'fair':s.outing||'gallery';
const shopNames={cafe:'Half Moon Coffee',grocery:'Lucky Pear Grocery'};
const counterGoods={
  cafe:{item:'Cardamom coffee',gift:'coffee',price:4},
  grocery:{item:'Paper bag of pears',gift:'pears',price:3}
};
const dailySpecials={
  cafe:['A foam pigeon. The barista swears it was a swan.','A moon in your cup, with a cinnamon eclipse.','A tiny foam portrait of the man behind you.','The barista names your latte after a local pigeon.'],
  grocery:['The smallest pear wears a little paper crown.','A pair of pears. The grocer ties them together with a bow.','One pear has a sticker that says “Best in Show.”','Your receipt includes a pencil sketch of your pears.']
};
function counterPrice(s){
  return s.outing==='cafe'&&s.stamps===4?0:counterGoods[s.outing]?.price;
}
function buyTreat(s){
  const place=s.outing,goods=counterGoods[place],price=counterPrice(s),day=blockDay(s);
  if(s.state!=='playing'||!goods||s.meeting||s.treat?.day===day||!cover(s,price))return false;
  post(s,shopNames[place]+' · '+goods.item,-price,'Neighborhood');
  if(place==='cafe')s.stamps=((s.stamps||0)+1)%5;
  s.treat={day,place};
  return true;
}
function haveTreat(s){
  return s.treat?.day===blockDay(s)&&s.treat.shared===undefined;
}
// One shift contains six people. A few stay on and others change shops
// tomorrow. Keep current gallery visitors out of the street at all times.
function aroundTown(s,place=whereabouts(s)){
  if(place==='fair')return (s.fairGuests||[]).filter(i=>!s.contacts[i].lost);
  if(!shopNames[place])return [];
  const ids=regulars.filter(i=>!s.contacts[i].lost&&!s.visitors.some(v=>v.id===i));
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
    if(m.choice!==undefined)m.bond++;
  }
  return m;
}
function replyToNeighbor(s,i,choice){
  const m=s.contacts[i]?.social;
  if(!m||!aroundTown(s).includes(i)||m.choice!==undefined||!neighborStories[i].options[choice])return false;
  m.choice=choice;m.replied=blockDay(s);m.bond++;return true;
}
function shareTreat(s,i){
  const m=s.contacts[i]?.social;
  if(!m||!aroundTown(s).includes(i)||m.choice===undefined||!haveTreat(s))return false;
  m.bond++;s.treat.shared=i;m.gift=s.treat.place;return true;
}
function neighborMemory(s,i){
  const c=s.contacts[i],m=c.social,story=neighborStories[i];
  if(!m||!story)return '';
  if(c.bought.length)return story.collector.replace('{title}',works[c.bought.at(-1)].name);
  if(m.choice===undefined)return '';
  if(m.replied===blockDay(s))return story.options[m.choice][1];
  return m.days>=3?story.friend:story.options[m.choice][2];
}
// A postcard is a promise to show a specific edition, never an off-site sale.
// The viewing starts only once the player explicitly walks back with them.
function postcard(s,i,id){
  const m=s.contacts[i]?.social,w=works[id];
  if(!m||m.bond<2||m.viewed===s.month||!aroundTown(s).includes(i)||!s.wall.includes(id)||!w)return false;
  if(!compatible(s,i,w))return false;
  m.wish=id;
  return true;
}
function walkBack(s,i){
  const c=s.contacts[i],m=c?.social,id=m?.wish;
  if(s.state!=='playing'||!aroundTown(s).includes(i)||m?.viewed===s.month||!s.wall.includes(id)
    ||!compatible(s,i,works[id])||s.visitors.length>=3)return false;
  leaveVenue(s);
  s.open=true;s.firstOpen=true;s.guided=true;
  const place=[0,1,2].find(n=>!s.visitors.some(v=>v.place===n));
  c.seen++;m.viewed=s.month;delete m.wish;
  s.visitors.push({id:i,place,ttl:s.items.includes(0)?11:8,heard:false,postcard:id});
  return true;
}
function requestedWork(s,i){
  const id=s.visitors.find(v=>v.id===i)?.postcard;
  return id!==undefined&&s.wall.includes(id)&&compatible(s,i,works[id])?works[id]:null;
}

// A coffee buys a longer conversation. The fruit gives the next guest
// a reason to linger. Sharing either one builds a friendship instead.
function enjoyTreat(s){
  if(!haveTreat(s))return false;
  s.treat.shared=null;
  if(s.treat.place==='cafe')s.coffee=blockDay(s);
  else s.fruitBowl=true;
  return true;
}
function catPick(s){
  const day=blockDay(s);
  // Biscuit tends to sit on whatever has just been hung.
  if(s.biscuit?.day!==day){
    s.biscuit={day,id:s.wall[(day+2)%s.wall.length],pats:(s.biscuit?.pats||0)+1};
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
