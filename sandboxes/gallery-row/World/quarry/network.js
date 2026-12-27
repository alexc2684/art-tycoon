import {Artists} from './artists.js';
import {PEOPLE,EDGES,ARTISTS,COLLECTORS,RESPONSES} from './content.js';
import {firstName} from './foundation.js';
import {clamp,LOCATIONS} from './rules.js';

const meetingSpot=id=>(PEOPLE[id].studio==='waterfront'?'the ':'')+LOCATIONS[PEOPLE[id].studio];

export const opportunities={
 gift:{action:'sell',label:'A housewarming gift',days:0},
 business:{action:'sell',label:'Room for a view',days:7},
 home:{action:'sell',label:'The first empty wall',days:7},
 artist:{action:'sell',label:'A second look',days:9},
 introduction:{action:'studio',label:'Meet a local artist',days:7},
 referral:{action:'meet',label:'A good word',days:6},
 favor:{action:'feature',label:'A favor in the neighborhood',days:5},
 series:{action:'series',label:'Find a home for the series',days:8},
 showcase:{action:'show',label:'A place on the wall',days:4},
 introduce:{action:'connect',label:'Introduce a collector',days:5},
 pricing:{action:'price',label:'Hold the line',days:6},
 direction:{action:'feature',label:'A change of direction',days:6}
};
export class Network extends Artists {
 constructor(...args){
  super(...args);
  this.on('ArtworkSold',e=>this.afterSale(e));
  this.on('StudioVisited',e=>this.fulfill('studio',e));
  this.on('Mounted',e=>this.fulfill('show',e));
  this.on('Promoted',e=>this.fulfill('feature',e));
  this.on('Met',e=>this.fulfill('meet',e));
  this.on('RepresentationEstablished',e=>this.request(e.id));
  this.on('Acquired',e=>{
   for(const o of this.active())if(o.action==='sell'&&o.artist===e.id)o.sourced=true;
  })
 }
 friends(id){
  return EDGES.filter(e=>e.from===id||e.to===id).map(e=>({...e,id:e.from===id?e.to:e.from})).sort((a,b)=>b.strength-a.strength)
 }
 nodes(id){
  const s=this.s,p=s.people[id];
  return PEOPLE[id].dialogue.filter(n=>{
   const r=n.requires||{};
   return !p.talked[n.id]&&(!r.node||p.talked[r.node])&&
    (r.trust==null||p.trust>=r.trust)&&(r.affinity==null||p.affinity>=r.affinity)&&
    (!r.day||s.day>=r.day)&&(!r.hour||s.minute>=r.hour*60)&&(!r.until||s.minute<r.until*60)&&
    (!r.sale||p.buys.length||p.career?.sold.length)&&(!r.event||s.seen[r.event])
  })
 }
 ask(id,node){
  const p=this.s.people[id],n=this.nodes(id).find(v=>v.id===node);
  if(!p.met||!n)return false;
  p.talked[node]=this.s.day;
  this.learn(id,n.reveal,node==='budget');
  this.change(id,{trust:n.trust||0,affinity:n.affinity||0,familiarity:2,respect:n.respect||1},node);
  this.remember(id,'Conversation',{node},n.trust||0);
  if(n.id==='need'&&!p.buys.length){
   const kind=id==='bob'?'gift':id==='teo'?'home':['ethan','sam','andy'].includes(id)?'business':null;
   if(kind)this.create(kind,{from:id,buyer:id,body:p.need+'. Recommend a fitting piece and complete a sale.'});
  }
  if(!p.career&&p.trust>=6){
   const friend=this.friends(id).find(e=>ARTISTS.includes(e.id)&&!this.s.people[e.id].career.invited);
   if(friend&&!p.vouched){
    p.vouched=true;this.schedule('introduction',id,friend.id);
   }
  }
  if(p.career&&p.trust>=8&&!p.career.invited)this.unlock(id,'Invited after a conversation about the work.');
  if(p.trust>=10&&!p.career){
   const f=this.friends(id).find(e=>ARTISTS.includes(e.id)&&this.s.people[e.id].career.studio);
   if(f)this.create('favor',{from:id,artist:f.id,body:'Help '+firstName(f.id)+' reach a wider audience. Arrange a press profile or a spot in the gallery window.'});
  }
  this.emit('Conversation',{id,node});
  return n.say
 }
 greet(id){
  const p=this.s.people[id],first=!p.met,greeting=this.meet(id);
  this.fulfill('meet',{id});
  if(first)return greeting;
  if(p.career?.warning)return 'I need to know you’re still behind my work. Can we talk about our agreement?';
  if(p.memory.at(-1)?.type==='CommitmentBroken')return 'I was counting on you. Maybe we should start with something smaller.';
  if(p.deal)return p.deal.reason;
  const held=this.held(id);
  if(held)return 'I’ve been thinking about '+this.works[held].title+'. Is it still set aside for me?';
  if(p.interest&&p.returnDay&&this.canOffer(p.interest,id))return 'I keep thinking about '+this.works[p.interest].title+'. Can we see it again?';
  if(p.buys.length&&p.buys.at(-1).day<this.s.day&&!p.thanked){
   p.thanked=true;return RESPONSES[id].thanks
  }
  return greeting
 }
 active(id=null){return this.s.opportunities.filter(o=>o.status==='active'&&(!id||[o.from,o.buyer,o.artist].includes(id)))}
 create(kind,details){
  const s=this.s,t=opportunities[kind],{from,buyer,artist,work}=details;
  const key=[kind,from,buyer,artist,work].join(':');
  if(s.seen[key]||this.active().some(o=>o.kind===kind&&(o.from===from||buyer&&o.buyer===buyer&&o.artist===artist)))return false;
  const o={...details,kind,key,id:'request-'+(s.sequence+1),action:t.action,label:t.label,
   day:s.day,due:t.days?s.day+t.days:null,status:'active',reward:5,consequence:details.promise?8:2};
  s.seen[key]=true;s.opportunities.push(o);s.people[from].known=true;
  if(o.promise){
   this.remember(from,'CommitmentMade',{opportunity:o.id});
   this.emit('CommitmentMade',{id:from,request:o.id})
  }
  this.emit('OpportunityCreated',{request:o.id,kind,from});
  this.letter(from,t.label,o.body);
  return o
 }
 resolve(o,ok){
  if(!o||o.status!=='active')return false;
  const s=this.s,p=s.people[o.from],impact=ok?o.reward:-o.consequence;
  o.status=ok?'completed':'expired';o.finished=s.day;
  this.change(o.from,{trust:impact,affinity:ok?3:-1,respect:ok?2:-1},o.label);
  if(p.career)this.satisfaction(o.from,ok?11:-14);
  const event=o.promise?(ok?'CommitmentFulfilled':'CommitmentBroken'):(ok?'OpportunityCompleted':'OpportunityExpired');
  this.remember(o.from,event,{request:o.id},impact);
  if(o.promise)this.emit(event,{id:o.from,request:o.id});
  if(ok)s.recognition=clamp(s.recognition+2,0,100);
  this.emit(ok?'OpportunityCompleted':'OpportunityExpired',{id:o.from,request:o.id});
  this.letter(o.from,o.label+(ok?' · Complete':' · Missed'),ok?firstName(o.from)+' put in a good word for Harborlight.':
    o.promise?'“You said I could count on you. Please talk to me before making another promise.”':'The window has passed. You can still work together.');
  return true
 }
 fulfill(action,e){
  for(const o of this.active()){
   if(o.action!==action)continue;
   if(action==='meet'&&o.buyer===e.id||action==='studio'&&o.artist===e.id||
    action==='show'&&o.work===e.work||action==='feature'&&o.artist===e.id||
    action==='connect'&&o.artist===e.artist&&o.buyer===e.buyer)this.resolve(o,true);
  }
 }
 schedule(type,from,id,artist=null,delay=1){
  const s=this.s,key=[type,from,id,artist].join('/');
  if(s.seen[key])return;
  s.seen[key]=true;
  s.scheduled.push({type,from,id,artist,due:s.day+delay});
 }
 afterSale(e){
  const {id,work,artist}=e,s=this.s,p=s.people[id];
  for(const o of this.active()){
   if(o.action==='sell'&&o.buyer===id&&(!o.artist||artist===o.artist&&(!o.sourceRequired||s.art[work].source!=='inheritance')))
    this.resolve(o,true);
   if(o.artist===artist){
    if(o.action==='series'&&s.art[work].source!=='inheritance')this.resolve(o,true);
    if(o.action==='price')this.resolve(o,!e.discounted&&e.amount>=this.works[work].price*.94);
    // A promise to display a particular work can only be kept by mounting it.
    // A sale out of storage makes that commitment impossible.
    if(o.action==='show'&&o.work===work)this.resolve(o,false);
   }
  }
  if(p.trust<4)return;
  const friends=this.friends(id);
  const intro=friends.find(f=>ARTISTS.includes(f.id)&&!s.people[f.id].career.invited);
  if(intro)this.schedule('introduction',id,intro.id);
  // A referral inherits context from the sold piece and a real social edge.
  const candidates=friends.filter(f=>COLLECTORS.includes(f.id)&&!s.seen[['referral',id,f.id,artist].join('/')]);
  if(!candidates.length)return;
  const scored=candidates.map(f=>({...f,score:this.random()*.18+f.strength+
   .55*Math.max(0,...this.stockForReferral(artist).map(k=>{
    const fit=this.evaluate(f.id,k);
    return this.canSourceFor(f.id,k)&&fit.affordable&&!fit.dislike?fit.score:0
   }))}));
  const f=scored.sort((a,b)=>b.score-a.score)[0];
  if(p.buys.length===1||this.random()<.3+f.strength*.55)
   this.schedule('referral',id,f.id,artist,1+Number(this.random()>.77));
 }
 canSourceFor(id,k){
  const a=this.s.art[k];return !a.reservation||a.reservation.id===id
 }
 stockForReferral(artist){
  return Object.keys(this.s.art).filter(k=>this.works[k].artist===artist&&!['planned','sold'].includes(this.s.art[k].status))
 }
 mail(){
  const s=this.s;
  for(const {type,id,from,artist} of s.scheduled.filter(q=>q.due<=s.day)){
   const p=s.people[id];p.known=true;
   const source=firstName(from)+' introduced you.';
   if(type==='introduction'){
    if(this.unlock(id,source)&&!p.career.studio)this.create('introduction',{from,artist:id,
     body:'Meet '+PEOPLE[id].name+' at '+meetingSpot(id)+' and ask about the work. Take a look when '+firstName(id)+' offers.'});
   }else{
    this.learn(id,source);
    this.remember(id,'Referred',{from,artist},4);this.change(id,{trust:4},'Referral');
    this.emit('ReferralGenerated',{from,id,artist});
    if(!s.queue.some(q=>q.id===id))s.queue.push({id,day:s.day});
    if(!p.met)this.create('referral',{from,buyer:id,body:'Meet '+PEOPLE[id].name+'. '+firstName(from)+' sent them to the gallery.'});
    const stock=this.stockForReferral(artist).filter(k=>s.art[k].source!=='inheritance'&&s.art[k].price<=PEOPLE[id].taste.budget[1]);
    const viable=stock.some(k=>{
     const f=this.evaluate(id,k,PEOPLE[id].taste.pitch);
     return !f.dislike&&f.score>=.50&&this.canSourceFor(id,k)
    });
    if(viable){
     this.unlock(artist,firstName(from)+' told you where to find '+firstName(artist)+'.');
     this.create('artist',{from,buyer:id,artist,sourceRequired:true,
      body:firstName(id)+' wants to see another work by '+firstName(artist)+'. Meet '+firstName(artist)+' at '+meetingSpot(artist)+', ask about the art and sell a new piece to '+firstName(id)+'.'});
     this.recognition(artist,1,1,'Referral');
    }
   }
  }
  s.scheduled=s.scheduled.filter(q=>q.due>s.day);
 }
 request(id){
  const s=this.s,p=s.people[id],a=p.career;
  if(!a.contract||this.active(id).some(o=>o.promise)||a.pending)return;
  const k=this.inventory().find(k=>this.works[k].artist===id&&!s.wall.includes(k));
  const customer=COLLECTORS.find(x=>s.people[x].met&&s.people[x].trust>0&&!s.seen[['introduce',id,x,id,null].join(':')]);
  const opts=[
   k&&['showcase','Could you hang '+this.works[k].title+' in the gallery?',{work:k}],
   customer&&['introduce','Introduce me to '+firstName(customer)+' when you see them.',{buyer:customer}],
   ['series','Could you find a collector for one of my new pieces?'],
   ['pricing','Sell my next piece at the agreed price, without discounts.'],
   ['direction','Give my new work a feature. A press note or the shop window would help.']
  ].filter(Boolean).filter(([kind,,d])=>!s.seen[[kind,id,d?.buyer,id,d?.work].join(':')]);
  const opt=k&&opts[0]?.[0]==='showcase'?opts[0]:this.pick(opts);
  if(opt){
   const [kind,body,extra]=opt;
   a.pending={kind,body,...extra};a.requestDay=s.day;
   this.letter(id,'A request from '+firstName(id),body+' Come by if you can commit.');
  }
 }
 promise(id,accept){
  const a=this.s.people[id].career,r=a.pending;
  if(!r||!a.contract)return false;
  a.pending=null;a.requestDay=this.s.day;
  if(!accept)return true;
  if(r.work&&(!this.canOffer(r.work)||this.s.wall.includes(r.work)))return false;
  return this.create(r.kind,{...r,from:id,artist:id,promise:true});
 }
 introduce(artist,buyer){
  const o=this.active().find(o=>o.action==='connect'&&o.artist===artist&&o.buyer===buyer);
  if(!o)return false;
  this.change(buyer,{respect:4,trust:2},'Introduction');
  this.recognition(artist,2,2,'Introduction');this.learn(buyer,'Met '+PEOPLE[artist].name+' through the gallery.');
  return this.resolve(o,true)
 }
}
