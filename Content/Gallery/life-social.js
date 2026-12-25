'use strict';
// Game adapter for the same five-layer model used by the conversation trials.
// Only recognized, visible player actions are allowed to change a deal.
window.LifeSocial=(()=>{
 const {buyers,minds,catalog}=BayData,M=HarborMind;
 const art=i=>catalog.works[i];
 const bound=n=>Math.max(0,Math.min(1,n));
 const stock=s=>s.wall.filter(id=>LifeBusiness.offered(s,id));
 const pick=(s,id)=>s.social[id]??=(Object.assign(M.start(id),{met:false,observed:{},clues:[],days:{},friendship:0,rivalry:0,grudges:[],secrets:[],invitations:[],favors:[],promise:null}));
 const first=id=>buyers[id].name.split(' ')[0];
 function get(s,id){
   const q=pick(s,id),r=q.relationships.owner;
   return {...r,met:q.met,readiness:q.readiness,mood:q.emotion.mood,visits:q.memory.visits.length,lost:!!q.lost,clues:q.clues,
    bought:q.memory.purchases.map(x=>x.work),history:q.memory.conversations.map(({owner,reply})=>({owner,reply})),nextDay:q.nextVisit||1};
 }
 function rank(s,id){
   const q=pick(s,id);
   return q.lost?'Estranged':q.rivalry>.45?'Rival':q.friendship>.62?'Close friend':q.friendship>.32?'Friend':q.memory.purchases.length?'Collector':q.relationships.owner.familiarity>.25?'Familiar face':q.met?'Acquaintance':'New face'
 }
 function clue(q,text){if(text&&!q.clues.includes(text)){q.clues.push(text);q.clues=q.clues.slice(-7)}}
 const locals=s=>({haven:[0,5,25],boston:[54,59,74],chicago:[62,80,101],nyc:[90,95,105]})[s.city];
 function crowd(s,place){
   if(/^house[0-2]$/.test(place))return [locals(s)[Number(place.at(-1))]];
   if(place==='home')return [];
   const opening=[25,0,7,26,5,27,24,11,3,2,1,15];
   const region=['haven','boston','chicago','nyc'].indexOf(s.city);
   const base=region*21+Math.floor((s.day-1)/3)*7;
   const shift=(s.day-1)%3;
   const offset={cafe:0,grocery:3,town:6,fair:9}[place]??0;
   const residents=opening.map((x,i)=>i%3===0||base===0?x:(x+base)%buyers.length);
   const rotated=residents.slice(shift).concat(residents.slice(0,shift)).slice(offset,offset+3);
   const extra=Array.from({length:buyers.length},(_,i)=>(base+s.day*11+offset+i)%buyers.length);
   return [...new Set(rotated.concat(extra))].filter(id=>!s.visitors.some(v=>v.id===id)).slice(0,3);
 }
 function focus(s,id){
   const q=s.social[id],p=buyers[id],options=stock(s);
   const points=w=>(p.likes.includes(art(w)[2])?6:0)+(art(w)[1]<=p.cap?2:0)+(q?.interest[w]||0)*7+(q?.observed[w]||0)/200+(q?.returnFor===w?15:0);
   return options.sort((a,b)=>points(b)-points(a))[0]??null;
 }
 function arrival(s){
   const eligible=id=>!s.visitors.some(v=>v.id===id)&&!s.seenToday?.includes(id)&&!s.social[id]?.lost;
   if(s.day===1&&eligible(0))return 0;
   const roster=buyers.map(p=>p.id).filter(eligible);
   const priority=id=>{
    const q=s.social[id],p=buyers[id],fit=stock(s).some(w=>p.likes.includes(art(w)[2])&&art(w)[1]<=p.cap);
    const due=q?.nextVisit&&q.nextVisit<=s.day;
    return (due?8:q?.met?-2:1)+(fit?4:0)+((id*173+s.day*41+(s.seenToday?.length||0)*61)%109)/100;
   };
   return roster.sort((a,b)=>priority(b)-priority(a))[0]??null;
 }
 function observe(s,id,w,minutes){
   if(!stock(s).includes(w)||minutes<=0)return;
   const q=pick(s,id),p=buyers[id],x=art(w),liked=p.likes.includes(x[2])||q.interest[w]>=.45;
   if(q.observationDay!==s.day){q.observationDay=s.day;q.today={}}
   const n=q.today[w]=(q.today[w]||0)+minutes;
   q.observed[w]=(q.observed[w]||0)+minutes;
   if(n>=12&&q.days['linger'+w]!==s.day){
     q.days['linger'+w]=s.day;q.met=true;q.lastSeen=s.day;
     clue(q,liked?'Lingering over '+x[0]+' · '+x[3].toLowerCase():'Moved on quickly from '+x[0]);
     if(liked)q.readiness=bound(q.readiness+.055)
   }
   if(liked&&n>=35&&q.observed[w]>n)clue(q,'Came back for '+x[0]+' · '+catalog.tastes[x[2]].split(' — ')[1]+'.');
   return {evidence:n}
 }
 function remember(s,id,owner,reply){s.social[id]=M.remember(pick(s,id),owner,reply)}
 function turn(s,id,ev){
   const p=buyers[id],a=ev.action,d=s.day,old=pick(s,id),place=ev.place||'gallery',w=ev.work??null;
   const event={day:d,place,stock:stock(s)};
   const once=k=>{if(old.days[k]===d)return false;old.days[k]=d;return true};
   const social=['social','reply','follow','personal','ask','finish','chat','free','help','favor','gossip','apologize','invite'];
   const gain=once(a);old.met=true;old.lastSeen=d;
   if(a==='greet'&&gain)event.welcome=true;
   if(social.includes(a)&&gain)event.social=true;
   if(a==='space')event.space=true;
   if(a==='proof'&&gain)event.proof=true;
   if(a==='pressure')event.pressure=true;
   if(a==='promise'&&!old.promise){old.promise={day:d,work:w,key:'measurements for '+(art(w)?.[0]||'the wall')+' on day '+d};event.promise=old.promise.key}
   if(a==='deliver'&&old.promise){event.delivered=old.promise.key;old.promise=null}
   if(w!=null&&['art','proof','offer','close','experience'].includes(a))event.work=w;
   if(a==='art')event.detail=true;
   if(a==='experience'&&w!=null){
     event.detail=true;event.peer=minds[id].peer;
     event.experience=first(event.peer)+' brought you to the studio to see '+art(w)[0]+' being made.';
   }
   if(a==='studio'&&canArrange(s,id,w)){
     old.studioVisit={work:w,city:s.city,day:d+1};
     clue(old,'Studio visit with '+first(minds[id].peer)+' · day '+(d+1));
   }
   if(a==='offer'||a==='close'){
     event.price=ev.price;
     const opening=w==null?0:Math.round(Math.min(p.cap,art(w)[1])*p.opening/25)*25;
     event.close=a==='close'||ev.price<=opening||old.decision?.intent==='counter'&&ev.price<old.offers?.[w];
   }
   const q=s.social[id]=M.advance(old,event),r=q.relationships.owner;
   if(!gain)r.familiarity=old.relationships.owner.familiarity;
   if(gain&&social.includes(a)){
     if(q.friendDay!==d){q.friendDay=d;q.dailyGain=0}
     const inc=Math.min(.13-q.dailyGain,.045+.05*q.motivations.friendship);
     q.friendship=bound(q.friendship+inc);q.dailyGain+=inc;
   }
   if(a==='pressure'&&gain){
     q.rivalry=bound(q.rivalry+.39);q.grudges.push({day:d,reason:'Pushed for a decision'});q.lost=r.trust<.14;
   }
   if(a==='apologize'&&gain&&q.grudges.length){
     q.lost=false;q.rivalry=bound(q.rivalry-.4);q.emotion.frustration*=.4;r.trust=bound(r.trust+.14);r.respect=bound(r.respect+.14);q.grudges.pop()
   }
   if(a==='help'&&gain){q.favors.push({day:d});r.trust=bound(r.trust+.12);q.friendship=bound(q.friendship+.14)}
   if(a==='invite'&&gain)q.invitations.push({day:d});
   if(a==='gossip'&&gain){const rel=q.relationships[minds[id].peer];rel.familiarity=bound(rel.familiarity+.08);clue(q,'Knows '+buyers[minds[id].peer].name+'.')}
   if(a==='art'&&w!=null){
     if(!q.decision.fit)q.passed=w;
     if(q.returnFor===w)delete q.returnFor;
     clue(q,q.decision.fit?'Interested in '+art(w)[0]+'.':'Passed on '+art(w)[0]+'.');
   }
   if(q.friendship>.35&&!q.secrets.length){q.secrets.push(p.reservation);clue(q,p.reservation)}
   if(a==='proof'&&s.coffeeDay===d&&s.usedCoffee!==d){r.trust=bound(r.trust+.08);q.readiness=bound(q.readiness+.09);s.usedCoffee=d}
   if(a==='space'&&gain)q.nextVisit=Math.max(d+1,q.nextVisit-2);
   q.memory.visits=q.memory.visits.slice(-16);q.evidence=q.evidence.slice(-32);
   const intent=q.decision.intent;
   const last=q.memory.purchases.at(-1),peer=buyers[minds[id].peer];
   const facts=[last?'Previously bought '+art(last.work)[0]+'.':'',q.promise?'You are waiting for '+q.promise.key+'.':'',
    q.memory.experiences.at(-1)?.detail||'',a==='gossip'?peer.name+' is your acquaintance. '+minds[id].tie:'',
    'Current relationship: '+rank(s,id)+'.',intent==='over_budget'?'You cannot afford the total.':intent==='unconvinced'?'This work misses your taste.':intent==='unavailable'?'The work is unavailable or your collection is full.':''].filter(Boolean);
   return {intent,amount:q.decision.amount,work:w,facts,q};
 }
 function canSell(s,id,w,price){
  const q=s.social[id];
  return !!q&&!q.lost&&!!M.settle(q,{work:w,price,stock:stock(s),day:s.day})
 }
 function sold(s,id,w,price){
   const q=s.social[id];if(!q||!s.volumes[w])return false;
   const paid=M.settle(q,{work:w,price,stock:[w],day:s.day});if(!paid)return false;
   s.social[id]=paid;paid.relationships.owner.trust=bound(paid.relationships.owner.trust+.1);
   paid.nextVisit=s.day+Math.max(2,Math.round(buyers[id].days*(1-paid.friendship*.4)));return true;
 }
 function canArrange(s,id,w){
   const q=s.social[id];
   return !!q&&!q.lost&&!q.studioVisit&&q.passed===w&&stock(s).includes(w)&&!q.interest[w]&&q.relationships.owner.trust>=.28
 }
 function morning(s){
   for(let q of Object.values(s.social)){
     if(q.studioVisit?.day<=s.day){
       const {work:w,city}=q.studioVisit,id=q.id,peer=minds[id].peer;
       delete q.studioVisit;
       if(q.lost||city!==s.city||!stock(s).includes(w)){
         LifeBusiness.note(s,buyers[id].name,'Let’s leave the studio visit for another time.');
       }else{
         const detail=first(peer)+' took you to see how the artist made '+art(w)[0]+'.';
         q=s.social[id]=M.advance(q,{day:s.day,place:'studio',stock:stock(s),work:w,peer,experience:detail});
         const again=q.decision.fit;
         clue(q,(again?'Wants a second look at ':'Still unsure about ')+art(w)[0]+' after visiting the studio.');
         if(again){
           q.returnFor=w;q.nextVisit=s.day;
           if(!s.queue.includes(id))s.queue.push(id);
         }
         LifeBusiness.note(s,buyers[id].name,first(peer)+' took me to the studio. '+(again?'I’d like another look at '+art(w)[0]+'. I’ll stop by when you open.':'I’m glad I went, but '+art(w)[0]+' still isn’t for me.'));
       }
     }
     if(q.promise&&s.day-q.promise.day>3){
       const x=M.advance(q,{day:s.day,broken:q.promise.key,stock:[]});
       x.grudges.push({day:s.day,reason:'Missed a promise'});x.promise=null;x.rivalry=bound(x.rivalry+.28);
       s.social[q.id]=x;s.mail.unshift({day:s.day,title:buyers[q.id].name,body:'I needed those measurements before I could make a decision. I wish you’d told me you were busy.'})
     }
   }
 }
 function recordManaged(s,id,w,price){
   const q=pick(s,id);q.met=true;q.memory.purchases.push({day:s.day,work:w,price});
   if(q.year!==Math.ceil(s.day/112)){q.year=Math.ceil(s.day/112);q.annualUnits=0}
   q.annualUnits++;q.nextVisit=s.day+buyers[id].days;
 }
 return {locals,recordManaged,get,crowd,arrival,focus,observe,turn,canArrange,canSell,sold,remember,rank,morning,stock};
})();
