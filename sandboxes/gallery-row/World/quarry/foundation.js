import {PEOPLE,WORKS,COLLECTORS,ARTISTS} from './content.js';
import {BALANCE,clamp,push,dollars} from './rules.js';

export const IDS=[...COLLECTORS,...ARTISTS];
export const titles=Object.keys(WORKS);
const positions=['bay','fruit','boat'];
const dict=(ids,make)=>Object.fromEntries(ids.map(id=>[id,make(id)]));
export const firstName=id=>PEOPLE[id].name.split(' ')[0];
export function initial(seed=1708,settings={}){
 const rules={...structuredClone(BALANCE),...settings};
 return {
  version:1,rules,seed:seed>>>0,day:1,minute:rules.start*60,speed:1,open:false,
  wall:positions.slice(),cash:rules.startingCash,ledger:[],recognition:0,
  visit:null,nextVisit:0,queue:[],inviteDay:0,firstVisit:false,location:null,
  people:dict(IDS,id=>{
   const career=PEOPLE[id].career;
   return {met:false,known:false,affinity:0,trust:0,respect:0,familiarity:0,notes:[],memory:[],talked:{},
    buys:[],pitches:{},discounts:0,interest:null,returnDay:0,deal:null,visits:0,lastVisit:0,
    need:PEOPLE[id].taste?.need||'',readiness:0,budgetKnown:false,exhibitDay:0,personalDay:0,
    ...(career?{career:{market:career.market,critical:career.critical,invited:false,studio:false,
    earnings:0,satisfaction:55,contract:null,sold:[],made:[],milestones:[],next:0,
    lastSale:0,lastPromo:0,warning:0,otherOffer:0,requestDay:0,average:0}}:{})}
  }),
  art:dict(titles,id=>{
   const w=WORKS[id],inherited=w.release<0,shown=positions.includes(id);
   return {status:shown?'displayed':inherited?'storage':w.release?'planned':'available',
    owner:inherited?'gallery':w.artist,source:inherited?'inheritance':null,commission:0,price:w.price,
    cost:0,reservation:null,history:shown?[{day:1,event:'displayed',slot:positions.indexOf(id)}]:[],
    releaseDay:w.release>0?null:1,publicDay:1}
  }),
  opportunities:[],letters:[],events:[],sequence:0,scheduled:[],seen:{},unread:0
 };
}

export class Foundation {
 constructor(seed,settings) {
  this.s=initial(seed,settings);
  this.works={...WORKS};
  this.listeners={};
  this.notice='';
  for(const id of ARTISTS){
   const a=this.s.people[id].career;
   a.made=titles.filter(k=>WORKS[k].artist===id&&WORKS[k].release<=0);
   a.next=this.productionInterval(id)+1;
  }
 }
 random(){
  this.s.seed=(Math.imul(this.s.seed,1664525)+1013904223)>>>0;
  return this.s.seed/4294967296
 }
 pick(list){return list.length?list[Math.floor(this.random()*list.length)]:undefined}
 on(type,fn){(this.listeners[type]??=[]).push(fn)}
 emit(type,data={}){
  const s=this.s,event={n:++s.sequence,day:s.day,minute:s.minute,type,...data};
  push(s.events,event,240);
  for(const fn of this.listeners[type]||[])fn(event);
  return event
 }
 remember(id,type,detail={},impact=0){
  const p=this.s.people[id];
  push(p.memory,{day:this.s.day,type,...detail,impact},45)
 }
 change(id,values,reason){
  const p=this.s.people[id],delta={};
  for(const [key,n] of Object.entries(values)){
   const old=p[key];
   p[key]=clamp(old+n,-50,100);delta[key]=p[key]-old;
  }
  if(Object.values(delta).some(Boolean))this.emit('RelationshipChanged',{id,delta,reason})
 }
 letter(id,title,body){
  push(this.s.letters,{id,title,body,day:this.s.day},75);this.s.unread++;
  this.notice=title
 }
 learn(id,note,budget=false){
  const p=this.s.people[id];p.known=true;
  if(budget)p.budgetKnown=true;
  if(!note||p.notes.includes(note))return false;
  p.notes.push(note);
  this.remember(id,'Learned',{note});
  this.emit('PreferenceDiscovered',{id,note});
  return true
 }
 meet(id){
  const p=this.s.people[id];
  if(!p.met){
   p.met=p.known=true;
   this.change(id,{familiarity:4,affinity:1},'First meeting');
   this.remember(id,'Met');this.emit('Met',{id});
   return PEOPLE[id].hello
  }
  return PEOPLE[id].returning
 }
 pay(type,amount,work=null,id=null){
  const s=this.s;
  if(!Number.isSafeInteger(amount))throw Error('Invalid amount');
  s.cash+=amount;s.ledger.push({day:s.day,type,amount,work,id,balance:s.cash});
  if(type==='Artist paid'||type==='Acquisition'){
   s.people[id].career.earnings-=amount;
   this.emit('ArtistPaid',{work,id,amount:-amount});
  }
 }
 inventory(includeSold=false){
  return Object.keys(this.s.art).filter(k=>this.s.art[k].source&&(includeSold||this.s.art[k].status!=='sold'))
 }
 canOffer(k,id){
  const a=this.s.art[k];
  return !!a?.source&&a.status!=='sold'&&(!a.reservation||a.reservation.id===id)
 }
 record(k,event,details={}){
  push(this.s.art[k].history,{event,day:this.s.day,...details},80)
 }
 hang(k,slot){
  const s=this.s,a=s.art[k];
  if(!Number.isInteger(slot)||slot<0||slot>2||!a?.source||a.status==='sold')return false;
  const was=s.wall.indexOf(k),old=s.wall[slot],v=s.visit;
  const follow=v&&(was===v.slot||v.slot===slot||v.slot===null);
  if(old===k)return false;
  if(was>=0)s.wall[was]=null;
  if(old)this.remove(slot,false);
  s.wall[slot]=k;
  if(!a.reservation)a.status='displayed';
  if(follow)this.retarget(v.held?s.wall.indexOf(v.held):this.canOffer(k,v.id)?slot:this.chooseWall(v.id));
  this.record(k,'displayed',{slot});
  this.emit('Mounted',{work:k,slot});
  return true
 }
 retarget(slot){
  const v=this.s.visit;
  if(v)Object.assign(v,{slot:slot==null||slot<0?null:slot,elapsed:0,observed:false,compared:false,
   duration:48,remark:slot==null||slot<0?'Looking around the gallery':'Taking a closer look…'})
 }
 remove(slot,redirect=true){
  const s=this.s,k=s.wall[slot];
  if(!k)return false;
  if(!s.art[k].reservation)s.art[k].status='storage';
  s.wall[slot]=null;this.record(k,'stored');
  if(redirect&&s.visit?.slot===slot)this.retarget(s.visit.held?null:this.chooseWall(s.visit.id));
  return true
 }
 reprice(k,amount){
  const a=this.s.art[k];
  if(!this.canOffer(k)||!Number.isSafeInteger(amount)||amount<1||amount>this.works[k].price*3||amount===a.price)return false;
  a.price=amount;
  for(const id of COLLECTORS)if(this.s.people[id].deal?.work===k)this.s.people[id].deal=null;
  this.record(k,'priced',{amount});return true
 }
 approximate(id){
  const [lo,hi]=PEOPLE[id].taste.budget;
  return 'Around '+dollars(Math.floor(lo/100)*100)+' to '+dollars(Math.ceil(hi/100)*100)
 }
 productionInterval(id){
  const a=PEOPLE[id].career;
  return Math.max(2,Math.round(this.s.rules.productionDays+2-a.productivity/25+
   (/oil|sculpt/i.test(a.medium)?1:0)+(50-a.reliability)/60+this.random()*1.6))
 }
}

