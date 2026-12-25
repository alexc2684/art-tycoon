'use strict';
// A visit is a saved situation. The clock and rendering never roll a new offer.
const nowDay=s=>(s.month-1)*30+s.day;
const pickOne=items=>items[Math.floor(Math.random()*items.length)];
function mixBag(items){
 const a=items.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
const visitTypes={browse:'Looking around',offer:'An offer',favor:'A small favor',pair:'A pair of works',hold:'A second look',hunt:'From storage'};
function candidate(s){
 const valid=i=>!s.contacts[i].lost&&!(s.contacts[i].last?.due>nowDay(s))&&!s.followups.some(t=>t.i===i)&&!s.visitors.some(v=>v.id===i);
 if(!(s.arrivals||0)&&s.pointer<people.length&&valid(s.pointer))return s.pointer;
 const pool=people.map((_,i)=>i).filter(valid);
 const newcomers=pool.filter(i=>!s.contacts[i].seen);
 const regulars=pool.filter(i=>s.contacts[i].seen&&s.arrivals-(s.contacts[i].recent||0)>2);
 const group=regulars.length&&(!newcomers.length||Math.random()<.32)?regulars:newcomers.length?newcomers:pool;
 return pickOne(group.flatMap(i=>{
   const c=s.contacts[i];
   const fit=s.wall.some(j=>compatible(s,i,works[j]));
   return Array(2+Number(fit)+Math.min(2,c.rapport||0)).fill(i)
 }));
}
const noDup=(n,last)=>n===last?n+1:n;
const shortName=i=>people[i].name.split(' ')[0];
function plannedVisit(s,i,place,invited=false){
 const c=s.contacts[i],p=people[i],prev=c.lastKind;
 const first=s.arrivals===0&&i===0&&!c.seen;
 const familiar=hasRelationship(c);
 const on=s.wall.filter(j=>compatible(s,i,works[j]));
 const rack=unlocked(s).filter(w=>!s.wall.includes(w.id)&&compatible(s,i,w)).map(w=>w.id);
 let target=first&&on.includes(0)?0:pickOne(on.length?on:rack.length?rack:onView(s));
 const options=[];
 if(familiar&&on.length){options.push('offer');if(s.day<=27)options.push('hold')}
 if(familiar&&rack.length&&s.day<29)options.push('hunt');
 if(!first&&!c.favored&&s.lastHelp!==nowDay(s)&&s.arrivals%4===3)options.push('favor');
 if(familiar&&on.length&&unlocked(s).some(w=>w.id!==target&&saleable(s,w.id)&&w.a===works[target].a)&&s.day<29)options.push('pair');
 options.push('browse');
 const select=choices=>choices.find(k=>options.includes(k)&&k!==prev&&k!==s.lastKind);
 if(!s.kinds?.length)s.kinds=mixBag(['offer','hunt','favor','pair','hold','browse']);
 let kind=first?'browse':select(s.kinds)||select(mixBag(options))||options.find(k=>k!==prev)||'browse';
 // A signed guest may recognize a past purchase on a familiar wall.
 if(c.last?.status==='sold'&&kind==='browse'&&on.length&&prev!=='offer')kind='offer';
 if(c.last?.status==='considering'&&on.includes(c.last.work)){
   kind='browse';target=c.last.work;
 }
 if(kind==='hunt')target=pickOne(rack);
 s.kinds=s.kinds.filter(k=>k!==kind);
 const id=s.arrivals=(s.arrivals||0)+1;
 s.lastKind=kind;
 c.seen++;c.recent=id;c.lastKind=kind;
 const v={id:i,kind,place,familiar,heard:false,ttl:s.items.includes(0)?11:8,focus:target,serial:id,returning:invited,
   prev:c.last||null,turn:c.seen,letter:s.choices.at(-1),opening:s.day,variant:noDup(Math.floor(Math.random()*5),c.lastVariant)%6};
 c.lastVariant=v.variant;
 c.visitCounts??={};v.occurrence=c.visitCounts[kind]=(c.visitCounts[kind]||0)+1;
 if(kind==='browse'&&v.prev?.status==='sold'&&v.prev.work!==c.discussed){v.revisit=true;c.discussed=v.prev.work}
 if(kind==='pair')v.mate=pickOne(unlocked(s).filter(w=>w.a===works[target].a&&w.id!==target&&saleable(s,w.id))).id;
 if(kind==='offer'||kind==='hold'||kind==='browse'&&on.length&&familiar&&c.seen>1){
   v.ceiling=Math.min(p.cap,inMoney(works[target].price*(.97+Math.random()*.11+Math.min(c.rapport||0,4)*.012)));
   v.bid=Math.min(v.ceiling,inMoney(works[target].price*(.80+Math.random()*.12)));
 }
 if(kind==='hunt'||kind==='pair')v.ttl=Math.min(v.ttl,5,31-s.day);
 if(kind!=='favor'&&target!=null&&compatible(s,i,works[target]))trackArt(s,target,'interest');
 s.visitors.push(v);
 return v;
}
function upgradeVisits(s){
 s.arrivals??=total(s.contacts.map(c=>c.seen));
 s.contracts??={};s.followups??=[];
 for(const v of s.visitors){
   if(v.kind)continue;
   v.kind='browse';v.focus=v.postcard??s.wall.find(w=>compatible(s,v.id,works[w]))??s.wall[0];v.turn=s.contacts[v.id].seen;
   v.opening=s.day;v.variant=v.id%5;v.serial=s.arrivals+v.place;
 }
 return s;
}
function visitTag(s,v){
 if(!v)return '';
 if(v.kind==='offer')return 'Bid';
 if(v.kind==='hold')return 'Hold?';
 if(v.kind==='hunt'||v.kind==='pair')return readyHang(s,v)?'Ready':'Looking';
 if(v.kind==='favor')return 'Favor';
 return v.turn>1?'Back':'';
}
function remember(s,v,status,work,detail){
 const c=s.contacts[v.id];
 c.last={status,work,detail,month:s.month};c.rapport=Math.min(8,(c.rapport||0)+Number(['sold','helped','placed'].includes(status)));
}
function memoryLine(s,v){
 const past=v.prev,c=s.contacts[v.id],last=works[past?.work]||works[c.bought.at(-1)];
 if(past?.status==='passed'&&past.detail==='favor')return '';
 if(past?.status==='helped')return 'You helped me out last time. I haven’t forgotten.';
 if(past?.status==='considering'&&last)return saleable(s,last.id)?`I’ve had time to think about ${last.name}. Can we take another look?`:`Is ${last.name} spoken for? What else would you recommend?`;
 if(past?.status==='budget'&&last)return `${last.name} was beyond me last time.`;
 if(past?.status==='passed'&&last)return `I thought about ${last.name} on the way home.`;
 if(past?.status==='broke'&&last)return `I came back for ${last.name}, but it had moved.`;
 if(past?.status==='withdrawn'&&last)return `We were a long way apart on ${last.name}.`;
 if(v.revisit&&last)return returnLines[v.id][0].replace('#',last.name);
 if(past?.status==='sold'&&last)return [`I found a place for ${last.name}.`,`You should see ${last.name} in the morning.`,`${last.name} is the first thing people notice.`,`I’m still glad I went for ${last.name}.`][v.turn%4];
 if(v.returning)return 'Thanks for calling me in.';
 return '';
}
function introFor(s,v){
 const p=people[v.id],w=works[v.focus],t=v.turn||1,h=memoryLine(s,v);
 if(v.kind==='favor')return cameos[v.id].line;
 if(v.kind==='hold'&&v.occurrence===1)return returnLines[v.id][1].replace('#',w.name);
 if(v.kind==='offer'&&v.occurrence===1)return returnLines[v.id][2].replace('#',w.name).replace('@',cash(v.bid));
 if(v.kind==='pair')return [`Could you hang another piece by the same artist beside ${w.name}?`,`I’d like to see ${w.name} next to a second work by the same hand.`,`I can’t picture ${w.name} on its own. Have you got its companion?`][t%3];
 if(v.kind==='hunt')return [`Someone mentioned ${w.name}. Do you still have it in storage?`,`I came for ${w.name}, but I don’t see it here.`,`I’ve seen ${w.name} in a catalog. I’d rather see the real thing.`][v.variant%3];
 if(v.kind==='hold')return [`I’ll need a second opinion on ${w.name}. Can you leave it up for two days?`,`Someone else gets a vote. Would you keep ${w.name} on view until I hear back?`,`I won’t decide today. Could I see ${w.name} again in two days?`][v.variant%3];
 if(v.kind==='offer')return [
   `I’ll pick up ${w.name} myself. Would you take ${cash(v.bid)}?`,
   `I’ve measured twice. How close can you get to ${cash(v.bid)} on ${w.name}?`,
   `I can take ${w.name} with me today. Would ${cash(v.bid)} do it?`,
   `I wasn’t planning to buy anything. Could I take ${w.name} home for ${cash(v.bid)}?`
 ][v.variant%4];
 if(t===1){
   if(v.id!==0||v.variant%3===0)return p.intro;
   return v.variant%3===1?'My grandmother used to hum at the piano in the afternoon sun. I’d like something that feels like that.':'My students are voting on a picture for the piano. I’m holding out for the light in my grandmother’s kitchen.';
 }
 const openings=[
   `What’s on the wall today?`,
   onView(s).length?`I spotted ${works[onView(s)[0]].name} from the door.`:`Are you between shows?`,
   `I have a few minutes before my train. Surprise me.`,
   `Do you have anything that feels different from my last visit?`,
   `I walked right past this wall last time.`,
   `The way this room looks from the street made me turn around.`
 ];
 return h||openings[(v.variant+t)%openings.length];
}
// Keep each prompt and its answer together. Questions about a particular
// picture need evidence from that picture, so ask about the buyer's tastes.
function interview(v){
 const id=v.id,p=people[id],voice=buyerVoices[id],turn=v.turn||1;
 const [art,price,amount]=firstInterview[id];
 if(turn===1)return {pace:[asks[id],voice.pace],art:[art,voice.art],price:[price,amount]};
 const affordable=p.likes.filter(a=>works.some(w=>w.a===a&&w.price<=p.cap));
 const motif=motifs[affordable[(turn-1)%affordable.length]];
 const pace=[
  ['Would you like a little time?','Yes, thanks. I’ll find you when I’m ready.'],
  ['What would help you decide?','Talk me through how the artist made it.'],
  ['Would you like a recommendation?','Yes. Pick one for me and let’s decide now.']
 ][p.style];
 const ranges=['I’m thinking about three thousand dollars.','I can spend around four thousand dollars.','Around five thousand dollars.','About six thousand dollars.'][budgetBand(p)];
 return {
  pace:turn===2?['How can I help you choose?',p.clue]:pace,
  art:turn%2?[art,voice.art]:['What are you looking for today?',`I’m drawn to ${motif}.`],
  price:['What’s your budget this time?',ranges]
 };
}
function questionsFor(s,v){
 return Object.fromEntries(Object.entries(interview(v)).map(([topic,[question]])=>[topic,question]));
}
function newReply(v){return interview(v)[v.topic][1]}
function pitchLines(i,id){
 const w=works[id],a=artists[w.a],v=byId(i);
 const k=(i+id+(v?.turn||1))%4;
 return [
  [`I’ll leave you with ${w.name}.`,`Take a moment to look on your own.`,`I can step away while you look.`,`Take another lap. I’ll be at the desk.`][k],
  [`Let’s look at how ${a.name.split(' ')[0]} made this.`,`I have the studio notes for ${w.name}.`,`I can show you how the artist made ${w.name}.`,`Let me show you how the artist developed the idea for this piece.`][k],
  [`I’d choose ${w.name}. Are you ready to say yes right now?`,`This is my pick. Shall I write up the sale now?`,`I’d go with this one. Yes or no?`,`This is the one I’d take. Shall I wrap it now?`][k]
 ];
}
function readyHang(s,v){
 const ix=s.wall.indexOf(v.focus);
 return saleable(s,v.focus)&&ix!==-1&&(v.kind!=='pair'||Math.abs(ix-s.wall.indexOf(v.mate))===1&&s.wall.includes(v.mate)&&saleable(s,v.mate));
}
function finishVisit(s,v,reason,id){
 if(!v||!s.visitors.includes(v))return;
 remember(s,v,reason,id??v.focus,v.kind);depart(s,v.id);
}
function cashOut(s,v,id,price){
 if(!v||!s.visitors.includes(v)||!compatible(s,v.id,works[id])||!s.wall.includes(id)||!Number.isInteger(price)||price<1||price>people[v.id].cap)return false;
 if(!recordSale(s,id,price,people[v.id].name,true,v.id))return false;
 if(v.kind!=='offer')s.placementsMade=(s.placementsMade||0)+1;
 s.direct=(s.direct||0)+1;
 if(s.direct%3===0){reputation(s,2);order(s,'collector')}
 remember(s,v,'sold',id);depart(s,v.id);return true;
}
function bidBack(s,v,n){
 if(v?.kind!=='offer'||!saleable(s,v.focus)||v.final||!s.visitors.includes(v)||!Number.isInteger(n)||n<=v.bid||n>50000)return false;
 v.final=true;v.counter=n;
 if(n<=v.ceiling){v.bid=n;v.answer=`I’ll go to ${cash(n)}. Can we finish today?`}
 else if(n>v.ceiling*1.25){finishVisit(s,v,'withdrawn');return 'gone'}
 else{v.bid=v.ceiling;v.answer=`That’s too far. ${cash(v.bid)} is my last offer.`}
 return 'reply';
}
function promiseVisit(s,v){
 if(!s.visitors.includes(v)||!['favor','hold'].includes(v.kind))return false;
 if(v.kind==='hold'&&(!readyHang(s,v)||!compatible(s,v.id,works[v.focus])||!Number.isInteger(v.bid)||v.bid<1||v.bid>people[v.id].cap||s.day>28))return false;
 if(v.kind==='favor'&&s.lastHelp===nowDay(s))return false;
 if(v.kind==='favor'){
   s.lastHelp=nowDay(s);s.contacts[v.id].favored=true;reputation(s,2);
 }
 s.followups.push({due:nowDay(s)+2,i:v.id,w:v.focus,amount:v.bid,kind:v.kind});
 if(v.kind==='hold')clearInterest(s,v.focus,v.id);
 finishVisit(s,v,v.kind==='favor'?'helped':'placed');return true;
}
function promisedPiece(s,id){return s.followups.some(f=>f.kind==='hold'&&f.w===id)}
function deliverFollowups(s){
 const now=nowDay(s);
 for(const task of s.followups.filter(f=>f.due<=now)){
   const c=s.contacts[task.i];if(c.lost)continue;
   if(task.kind==='favor')send(s,{type:'letter',visitor:task.i,body:cameos[task.i].later});
   else if(s.wall.includes(task.w)&&!c.bought.includes(task.w)){
    const name=people[task.i].name;
    if(!recordSale(s,task.w,task.amount,name,false,task.i,task))continue;
    c.last={status:'sold',work:task.w,month:s.month};c.rapport++;
    send(s,{type:'letter',visitor:task.i,body:`Thank you for holding ${works[task.w].name}. I’m happy to take it at the price we agreed on.`,amount:task.amount});
   }else if(!c.bought.includes(task.w)){
    c.last={status:'broke',work:task.w,month:s.month};
    send(s,{type:'letter',visitor:task.i,body:`I couldn’t find ${works[task.w].name} when I came back. We’ll pass.`})
   }
 }
 s.followups=s.followups.filter(f=>f.due>now);
}
function canFollowUp(s,v){return !!v&&v.postcard===undefined&&v.kind==='browse'&&v.heard&&(v.ttl<=3||v.daysWithHost>=2||v.returning)}
function omarMatch(s,v){
 if(!canFollowUp(s,v))return null;
 return s.wall.map(i=>works[i]).find(w=>compatible(s,v.id,w)&&readyToBuy(s,v,w));
}


function thinkAgain(s,v){
 // An experienced guest who was left to look may initiate a lower bid.
 if(v.kind!=='browse'||!v.bid||v.heard||v.spoken||v.ttl!==3||!s.wall.includes(v.focus)||!saleable(s,v.focus))return false;
 v.kind='offer';s.contacts[v.id].lastKind='offer';
 v.answer='I’ve been back to '+works[v.focus].name+' twice now. Would you take '+cash(v.bid)+'?';
 return true;
}
function cancelHold(s,id){
 const failed=s.followups.filter(f=>f.w===id&&f.kind==='hold');
 for(const f of failed){
  s.contacts[f.i].last={status:'broke',work:id,month:s.month};
  s.contacts[f.i].rapport=Math.max(0,s.contacts[f.i].rapport-1);
  send(s,{type:'letter',visitor:f.i,body:`I thought you were keeping ${works[id].name} up. I’ve made other plans.`})
 }
 s.followups=s.followups.filter(f=>f.kind!=='hold'||f.w!==id);
}
