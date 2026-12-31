import {validConversation} from './conversation.js';
import {completed} from './collections.js';
import {Network,opportunities} from './network.js';
import {ARTISTS,COLLECTORS,PEOPLE,WORKS} from './content.js';
import {IDS,firstName} from './foundation.js';
import {edition} from './artists.js';
import {saveKey,dollars} from './rules.js';

export class Career extends Network {
 place(id){
  if(this.s.visit?.id===id)return 'gallery';
  const plan=PEOPLE[id].schedule;
  return plan.filter(([hour])=>hour*60<=this.s.minute).at(-1)?.[1]??null
 }
 view(){
  const sample=k=>k?{id:k,title:this.works[k].title,artist:PEOPLE[this.works[k].artist].name,asset:this.works[k].asset}:null;
  const people={};
  for(const id of IDS){
   const artist=ARTISTS.includes(id);
   people[id]={name:PEOPLE[id].name,artist,place:this.place(id),sample:artist?sample(this.sample(id)):null};
  }
  return {people,wall:this.s.wall.map(sample),visit:this.s.visit}
 }
 open(){
  const s=this.s;
  if(s.open||s.minute>=s.rules.hours[1]*60)return false;
  if(s.minute<s.rules.hours[0]*60)this.advance(s.rules.hours[0]*60-s.minute);
  s.open=true;
  this.dispatchVisitor();
  return true
 }
 close(){
  this.s.open=false;this.endVisit();
 }
 dispatchVisitor(){
  const s=this.s;
  if(!s.open||s.visit||s.minute<s.nextVisit)return;
  const collection=COLLECTORS.find(id=>{
   const k=this.held(id);
   return k&&s.art[k].reservation.since<s.day&&s.people[id].lastVisit!==s.day;
  });
  const top=s.queue.find(q=>q.day<=s.day);
  const due=COLLECTORS.find(id=>{
   const p=s.people[id];return p.returnDay&&p.returnDay<=s.day&&p.lastVisit!==s.day
  });
  const pool=COLLECTORS.filter(id=>this.place(id)&&s.people[id].lastVisit!==s.day);
  const choice=pool.map(id=>({id,n:this.random()+.12*Math.min(5,s.day-s.people[id].lastVisit)+
    .29*Number(this.active(id).length>0)+Math.min(.3,s.people[id].trust*.004)})).sort((a,b)=>b.n-a.n)[0];
  const id=!s.firstVisit?'bob':collection||top?.id||due||choice?.id;
  if(id)this.startVisit(id);else s.nextVisit=s.minute+10;
 }
 advance(minutes=1,arrived=true){
  const s=this.s;
  for(let i=0;i<minutes&&s.minute<s.rules.night*60;i++){
   s.minute++;
   if(s.open&&s.minute>=s.rules.hours[1]*60){
    this.close();this.notice='The gallery closed for the evening.'
   }
   if(s.open){if(s.visit)this.visitTick(typeof arrived==='function'?arrived():arrived);else this.dispatchVisitor()}
  }
 }
 tomorrow(){
  const s=this.s;
  this.close();
  for(const id of ARTISTS){
   const p=s.people[id],a=p.career;
   if(a.pending?.work&&(s.wall.includes(a.pending.work)||s.art[a.pending.work].status==='sold'))a.pending=null;
  }
  if(s.day%7===0){
   this.pay('Gallery rent',-s.rules.weeklyRent);
   this.letter(null,'Weekly rent paid',dollars(s.rules.weeklyRent)+' went to the landlord. Consignments never require cash up front.');
  }
  s.day++;s.minute=s.rules.start*60;s.nextVisit=0;
  for(const id of COLLECTORS){
   const p=s.people[id];
   p.deal=null;
   if(p.returnDay&&p.returnDay+2<s.day){p.returnDay=0;p.interest=null}
   if(p.buys.length&&p.buys.at(-1).day===s.day-1){
    const t=PEOPLE[id].taste;
    p.need=completed(p)?'A gift for a friend':this.pick(['A second work to go with '+this.works[p.buys.at(-1).work].title,'Something new in '+t.subjects[0],'A smaller piece for a friend']);
    this.learn(id,p.need+'.');
   }
  }
  for(const [work,a] of Object.entries(s.art)){
   if(!a.reservation||a.reservation.until>=s.day)continue;
   const {id}=a.reservation;
   a.reservation=null;a.status=s.wall.includes(work)?'displayed':'storage';
   this.record(work,'released',{id});this.letter(id,'Hold expired',this.works[work].title+' is available again.');
   this.emit('ReservationExpired',{id,work})
  }
  for(const o of this.active())if(o.due&&s.day>o.due)this.resolve(o,false);
  for(const id of ARTISTS){
   this.artistDay(id);
   const a=s.people[id].career;
   if(!a.contract)a.pending=null;
   if(a.contract&&s.day>=a.requestDay+3)this.request(id);
  }
  this.mail();
  if(s.day%3===0){
   const undiscovered=ARTISTS.filter(id=>!s.people[id].career.invited&&!s.people[id].career.studio);
   const id=this.pick(undiscovered);
   if(id){
    this.unlock(id,'An invitation to see the work came by post.');
    this.letter(id,'A note from '+firstName(id),'“I knew your grandmother. Come say hello and I’ll show you what I’ve been making.” Check the Artists page in your journal to find '+firstName(id)+'.');
   }
  }
  this.emit('DayAdvanced',{day:s.day});
  this.notice='Day '+s.day+' · '+(s.unread?s.unread+' unread letters':'A new morning in Alder Cove.')
 }
 snapshot(){return JSON.stringify(this.s)}
 restore(raw){
  const s=JSON.parse(raw);
  const works={...WORKS};
  for(const key of Object.keys(s.art)){
   if(!Object.hasOwn(works,key)){
    const [base,n]=key.split('~');
    if(!Object.hasOwn(WORKS,base)||!Number.isSafeInteger(+n)||+n<1)throw Error('Unknown edition');
    const w=edition(base,+n);
    if(w.id!==key)throw Error('Invalid edition');
    works[key]=w;
   }
  }
  validate(s,works);
  // JSON duplicates the deal held in the pitch history. Relink the same
  // offer so returning to a work after a refusal cannot reset its penalty.
  for(const p of Object.values(s.people)){
   const d=p.deal,cached=d&&p.pitches[d.work];
   if(cached&&['id','work','day','kind','asking','counter'].every(key=>cached.result[key]===d[key])){
    if(cached.result.firm&&!d.firm){d.firm=true;d.reason=cached.result.reason}
    cached.result=d
   }
  }
  this.s=s;this.works=works;this.notice='';return this
 }
}

// Reject partial writes and incompatible versions before replacing live state.
export function validate(s,works=WORKS){
 const require=(ok,msg)=>{if(!ok)throw Error('Cannot restore this gallery · '+msg)};
 require(s.version===1&&Number.isInteger(s.day)&&s.day>0&&Number.isInteger(s.minute)&&s.minute>=0&&s.minute<=1440,'calendar');
 require(Number.isSafeInteger(s.unread)&&s.unread>=0,'unread letters');
 require(s.rules?.hours?.length===2&&s.rules.threshold&&s.rules.weights&&Number.isFinite(s.rules.minutesPerSecond)&&s.speed>0,'settings');
 require(!s.location||['gallery','cafe','insurance'].includes(s.location),'place');
 require(!s.visit||COLLECTORS.includes(s.visit.id)&&s.open&&[0,1,2,null].includes(s.visit.slot),'visitor');
 require(['queue','events','opportunities','letters','ledger','scheduled'].every(a=>Array.isArray(s[a]))&&s.seen,'records');
 require(s.wall.length===3&&new Set(s.wall.filter(Boolean)).size===s.wall.filter(Boolean).length,'frames');
 for(const id of IDS){
  const p=s.people[id];
  require(p&&Array.isArray(p.buys)&&Array.isArray(p.memory)&&Array.isArray(p.notes)&&p.talked&&p.pitches&&
    [p.trust,p.affinity,p.respect,p.familiarity].every(Number.isFinite),'relationships');
  require(validConversation(p,id,s,works),'conversation');
  if(ARTISTS.includes(id))require(p.career&&(p.career.portfolioOffered===undefined||p.career.portfolioOffered===true&&p.career.invited)&&
   Array.isArray(p.career.made)&&p.career.made.every(k=>works[k]?.artist===id)&&
   Array.isArray(p.career.sold)&&Number.isFinite(p.career.satisfaction),'career');
 }
 const buyer=id=>COLLECTORS.includes(id),artist=id=>ARTISTS.includes(id);
 require(s.pinnedGift===undefined||buyer(s.pinnedGift)&&completed(s.people[s.pinnedGift]),'keepsake');
 const validWork=k=>typeof k==='string'&&Object.hasOwn(works,k);
 const validDeal=(d,id)=>d&&d.id===id&&validWork(d.work)&&Number.isInteger(d.day)&&
   Number.isSafeInteger(d.asking)&&Number.isSafeInteger(d.counter)&&typeof d.reason==='string'&&
   ['buy','hold','reject','another','later','counter'].includes(d.kind);
 const cfg=s.rules;
 require(Object.values(cfg.weights).every(Number.isFinite)&&[cfg.hours[0],cfg.hours[1],cfg.night,cfg.start,cfg.weeklyRent,
   cfg.startingCash,cfg.maxArtists,cfg.holdDays,cfg.reviewDays,cfg.productionDays,cfg.adviseTrust,...cfg.visitGap].every(Number.isSafeInteger),'timing');
 require(cfg.hours[1]>cfg.hours[0]&&cfg.night>=cfg.hours[1]&&cfg.night<=24&&cfg.start>=0&&cfg.start<cfg.night&&s.minute<=cfg.night*60&&
   cfg.minutesPerSecond>0&&cfg.minutesPerSecond<=60&&[.5,1,3].includes(s.speed)&&cfg.commission>=0&&cfg.commission<=1,'balance settings');
 require(Number.isSafeInteger(s.sequence)&&Number.isSafeInteger(s.seed)&&typeof s.open==='boolean'&&Number.isSafeInteger(s.nextVisit),'simulation');
 for(const q of s.queue)require(buyer(q.id)&&Number.isSafeInteger(q.day),'invitation');
 for(const q of s.scheduled)require(Number.isSafeInteger(q.due)&&IDS.includes(q.from)&&
   (q.type==='referral'&&buyer(q.id)&&artist(q.artist)||q.type==='introduction'&&artist(q.id)),'scheduled event');
 for(const o of s.opportunities)require(IDS.includes(o.from)&&(!o.buyer||buyer(o.buyer))&&(!o.artist||artist(o.artist))&&
   (!o.work||validWork(o.work))&&Object.hasOwn(opportunities,o.kind)&&opportunities[o.kind].action===o.action&&
   ['active','expired','completed'].includes(o.status)&&typeof o.body==='string'&&Number.isFinite(o.reward)&&Number.isFinite(o.consequence),'request');
 for(const id of IDS){
  const p=s.people[id];
  require(p.notes.every(n=>typeof n==='string')&&(!p.interest||validWork(p.interest))&&
   (!p.deal||validDeal(p.deal,id))&&typeof p.need==='string','known information');
  if(p.career){
   const a=p.career;
   require(artist(id)&&[a.market,a.critical,a.earnings,a.next].every(Number.isFinite)&&
    (!a.contract||Number.isSafeInteger(a.contract.review)&&a.contract.commission>=0&&a.contract.commission<=1)&&
    (!a.pending||Object.hasOwn(opportunities,a.pending.kind)&&(!a.pending.work||validWork(a.pending.work)))&&
    Array.isArray(a.milestones)&&a.sold.every(x=>validWork(x.work)&&buyer(x.buyer)),'contract');
  }
  for(const [k,x] of Object.entries(p.pitches))require(validWork(k)&&validDeal(x.result,id)&&x.result.work===k,'response')
 }
 for(const m of s.letters)require(typeof m.title==='string'&&typeof m.body==='string'&&(!m.id||IDS.includes(m.id)),'mail');
 const sold=new Set(),paid=new Set(),buys=new Set();
 let b=s.rules.startingCash;
 for(const l of s.ledger){
  require(Number.isSafeInteger(l.amount)&&l.balance===b+l.amount&&(!l.work||validWork(l.work))&&
   (!l.id||IDS.includes(l.id))&&['Acquisition','Sale','Artist paid','Studio feature','Gallery rent'].includes(l.type),'transaction');b=l.balance;
  if(l.type==='Sale'){require(!sold.has(l.work)&&s.art[l.work]?.owner===l.id,'sale');sold.add(l.work)}
  if(l.type==='Artist paid'){require(!paid.has(l.work)&&sold.has(l.work)&&works[l.work].artist===l.id,'commission');paid.add(l.work)}
 }
 for(const id of COLLECTORS)for(const sale of s.people[id].buys){
  const k=sale.work;
  require(!buys.has(k)&&s.art[k].owner===id&&sold.has(k)&&(!sale.fee||paid.has(k)),'purchase');
  buys.add(k)
 }
 require(Number.isSafeInteger(s.cash)&&s.cash===b,'balance');
 for(const k of s.wall)if(k)require(s.art[k]?.source&&['reserved','displayed'].includes(s.art[k].status),'wall');
 for(const k of Object.keys(works)){
  const a=s.art[k];
  require(a&&['available','planned','storage','sold','displayed','reserved'].includes(a.status)&&Number.isSafeInteger(a.price)&&a.price>0&&Array.isArray(a.history),'artwork');
  require(['inheritance','consignment','direct',null].includes(a.source)&&
   (a.status==='sold'?buyer(a.owner):a.source==='inheritance'||a.source==='direct'?a.owner==='gallery':a.owner===works[k].artist)&&
   Number.isFinite(a.commission)&&a.commission>=0&&a.commission<=1&&Boolean(a.source)===!['planned','available'].includes(a.status),'title');
  require(a.history.every(h=>!h.id||IDS.includes(h.id)),'history');
  require((a.status==='sold')===sold.has(k)&&sold.has(k)===buys.has(k),'ownership');
  require((a.status==='reserved')===!!a.reservation&&(!a.reservation||COLLECTORS.includes(a.reservation.id)),'hold');
  require(a.status!=='displayed'||s.wall.includes(k),'display')
 }
 if(s.visit)require(Number.isFinite(s.visit.elapsed)&&Number.isFinite(s.visit.duration)&&
   (!s.visit.held||validWork(s.visit.held)&&s.art[s.visit.held].reservation?.id===s.visit.id),'active viewing');
 require(new Set(s.opportunities.map(o=>o.key)).size===s.opportunities.length,'duplicate request');
 return true
}

export function storage(game,getStorage,key=saveKey){
 let locked=false;
 return {
  load(){
   let raw;
   try{raw=getStorage().getItem(key)}catch{return 'Autosave unavailable. Keep this window open or export a save.'}
   if(!raw)return '';
   try{game.restore(raw);return ''}
   catch{
    locked=true;
    try{const backup=getStorage().getItem(key+'.backup');if(backup){game.restore(backup);return 'Recovered a backup. Save manually to resume autosaving.'}}catch{}
    return 'Could not load this save. The original is protected. Export a copy before replacing it.'
   }
  },
  save(manual=false){
   if(locked&&!manual)return false;
   try{
    const data=game.snapshot(),db=getStorage(),previous=db.getItem(key);
    if(data===previous){locked=false;return true}
    if(previous&&!locked)db.setItem(key+'.backup',previous);
    db.setItem(key,data);
    locked=false;return true
   }catch{return false}
  }
 }
}
