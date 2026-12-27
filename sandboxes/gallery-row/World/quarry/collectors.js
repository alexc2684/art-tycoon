import {Foundation,firstName} from './foundation.js';
import {PEOPLE,COLLECTORS,RESPONSES} from './content.js';
import {clamp,dollars,PITCH} from './rules.js';
import {collection,completed,COLLECTION_SIZE,giftResponse} from './collections.js';
const lower=s=>String(s).toLowerCase();
const overlap=(values,likes)=>values.some(x=>likes.map(lower).includes(lower(x)));
const motivePitches={gift:'personal',investment:'market',escape:'emotion',decoration:'space',identity:'technique',business:'space',memory:'story',home:'space'};

// The diagnostics and the actual visit share a pure evaluation. Only an actual
// pitch consumes randomness. A reload or repeated click cannot re-roll a deal.
export class Collectors extends Foundation {
 evaluate(id,k,pitch='',amount=this.s.art[k].price,roll=.5){
  const s=this.s,p=s.people[id],t=PEOPLE[id].taste,w=this.works[k],a=s.people[w.artist].career;
  const [floor,limit]=t.budget;
  const style=overlap([w.style],t.styles),subject=overlap([...w.subjects,...w.tags],t.subjects);
  const medium=overlap([w.medium],t.media),color=overlap(w.colors,t.colors),tone=overlap([w.tone],t.tones);
  const dislike=overlap([...w.subjects,w.style,...w.tags],t.dislikes);
  const aesthetic=clamp(.09+t.openness*.13+.21*style+.35*subject+.14*medium+.11*color+.13*tone-.47*dislike);
  const prior=p.buys.filter(sale=>this.works[sale.work].artist===w.artist).length;
  const requested=s.opportunities.some(o=>o.status==='active'&&o.buyer===id&&o.artist===w.artist&&o.action==='sell');
  const sentimental=['gift','memory'].includes(t.motivation);
  const investor=t.motivation==='investment';
  const fit=investor?(.32+a.market/180+a.critical/330):sentimental?(.13+.65*subject+.19*tone):
    .19+.36*subject+.18*color+.17*style+.13*medium;
  const motive=clamp(fit+.16*requested+.075*Math.min(prior,2)+.08*(p.interest===k)-.18*dislike);
  const currentNeed=completed(p)?0:p.need.includes('smaller')?(w.size==='Small'?.13:-.14):
   p.need.includes('second work')&&prior?.1:0;
  const value=clamp(1-Math.max(0,(amount-floor)/Math.max(1,limit-floor))*(.12+.34*t.sensitivity)
    -Math.max(0,amount/w.price-1)*(.65+t.sensitivity));
  const trust=clamp(.34+p.trust/52+p.respect/135+p.affinity/320);
  const standing=clamp(.24+a.market/185+a.critical/300+.05*prior);
  const relevant=t.pitch===pitch||motivePitches[t.motivation]===pitch;
  const personal=p.notes.length>0;
  const delivery=pitch?(relevant?(pitch==='personal'&&!personal?.46:1):.46):.26;
  const context=clamp(.18+t.impulse*.32+p.readiness*.36+roll*.27);
  const factors={aesthetic,motive:clamp(motive+currentNeed),value,trust,standing,pitch:delivery,context};
  const weights={...s.rules.weights};
  weights.motive*=sentimental?1.35:1;
  weights.standing*=investor?3.4:1;
  weights.standing*=.45+t.reputation;
  weights.trust*=.6+t.reliance;
  weights.value*=.65+t.sensitivity*.7;
  const total=Object.values(weights).reduce((v,b)=>v+b,0);
  let score=0;
  for(const key of Object.keys(weights)){
   weights[key]/=total;score+=factors[key]*weights[key];
  }
  score+=.045*(p.readiness-.4)+.03*(t.impulse-.45)-.045*Math.min(3,p.pitches[k]?.misses||0);
  return {weights,factors,score:clamp(score),limit,affordable:amount<=limit,dislike,subject,style,color,medium,tone,requested}
 }
 clue(id,k,why){
  const t=PEOPLE[id].taste,w=this.works[k],f=this.evaluate(id,k);
  if(why==='budget')return this.approximate(id);
  if(f.dislike)return 'Avoids '+t.dislikes.join(' and ').toLowerCase()+'.';
  if(f.subject)return 'Drawn to '+([...w.subjects,...w.tags].find(x=>overlap([x],t.subjects))==='maritime'?'the sea':[...w.subjects,...w.tags].find(x=>overlap([x],t.subjects)))+'.';
  if(f.medium)return 'Stops for '+w.medium.toLowerCase()+'.';
  if(f.style)return 'Likes '+w.style+'.';
  if(f.color)return 'Notices '+w.colors.find(x=>overlap([x],t.colors))+' tones.';
  if(f.tone)return 'Looks for a '+w.tone+' mood.';
  return 'Would like to see more '+t.subjects[0]+'.'
 }
 chooseWall(id,exclude=null){
  const {wall,people}=this.s;
  const scores=wall.map((k,slot)=>{
   if(!k||k===exclude||!this.canOffer(k,id))return -1;
   const f=this.evaluate(id,k);
   return f.factors.aesthetic*.55+f.factors.motive*.32+.11*(slot===1)+
    .17*(people[id].interest===k)+.09*this.random();
  });
  return Math.max(...scores)<0?null:scores.indexOf(Math.max(...scores))
 }
 held(id){
  return this.inventory().find(k=>this.s.art[k].reservation?.id===id)
 }
 startVisit(id){
  const s=this.s,p=s.people[id];
  if(!s.open||s.visit||!COLLECTORS.includes(id))return false;
  const held=this.held(id);
  const slot=held?(s.wall.includes(held)?s.wall.indexOf(held):null):this.chooseWall(id);
  s.queue=s.queue.filter(q=>q.id!==id);
  s.firstVisit=true;p.visits++;p.lastVisit=s.day;p.known=true;
  p.readiness=clamp(.32+.3*this.random()+.2*PEOPLE[id].taste.impulse+(p.returnDay?.28:0));
  s.visit={id,slot,held:held||null,elapsed:0,observed:false,compared:false,remark:'Looking around the gallery',duration:36+Math.floor(this.random()*22)};
  this.emit('VisitorArrived',{id});this.notice=firstName(id)+' came in.';
  return true
 }
 observe(){
  const s=this.s,v=s.visit;if(!v||v.observed)return;
  const p=s.people[v.id],k=s.wall[v.slot];
  v.observed=true;
  if(v.held){
   v.remark='“Can we finish up with '+this.works[v.held].title+'?”';
   this.notice=firstName(v.id)+' came back for '+this.works[v.held].title+'.';
   return
  }
  if(!k||!this.canOffer(k,v.id)){v.remark='Is there anything else in storage?';return}
  const f=this.evaluate(v.id,k),title=this.works[k].title;
  const budget=!f.affordable||f.factors.value<.62;
  v.duration+=Math.round(40*f.factors.aesthetic);
  v.remark=p.interest===k?'Came back for another look at '+title+'.':
   budget?'“What are you asking for '+title+'?”':
   f.dislike?'Glances at '+title+' and turns away.':
   f.factors.aesthetic>.65?'Lingers at '+title+'. “'+RESPONSES[v.id].interest+'”':
   f.factors.aesthetic>.42?'“I wonder how '+title+' would look at home.”':'“Do you have anything a little different?”';
  if(f.factors.aesthetic>.55)p.interest=k;
  this.learn(v.id,this.clue(v.id,k,budget?'budget':''),budget);
  this.record(k,'viewed',{id:v.id});this.emit('ArtworkViewed',{id:v.id,work:k});
  this.notice=firstName(v.id)+' · '+v.remark
 }
 endVisit(remark=''){
  const s=this.s;if(!s.visit)return;
  const {id}=s.visit;
  s.visit=null;
  s.nextVisit=s.minute+s.rules.visitGap[0]+Math.floor(this.random()*(s.rules.visitGap[1]-s.rules.visitGap[0]+1));
  if(remark)this.notice=firstName(id)+' '+remark;
  this.emit('VisitorLeft',{id,remark})
 }
 visitTick(arrived=true){
  const s=this.s,v=s.visit;
  if(!v||!arrived)return;
  const {id,slot}=v,p=s.people[id],k=s.wall[slot];
  v.elapsed++;
  if(v.elapsed>=3&&!v.observed)this.observe();
  if(v.held){
   if(v.elapsed>=Math.max(80,v.duration))this.endVisit('will return for the reserved work.');
   return
  }
  if(!v.compared&&v.elapsed>=Math.round(v.duration*.5)){
   v.compared=true;
   const other=this.chooseWall(id,k);
   if(other!=null&&(!k||this.evaluate(id,k).score<.59||this.random()<.26)){
    v.slot=other;v.observed=false;v.elapsed=0;v.duration=24;
    v.remark='Walks over to compare '+this.works[s.wall[other]].title+'.';return;
   }
  }
  if(v.elapsed<v.duration)return;
  // Bob waits for a first conversation. His tutorial stays available after closing.
  if(id==='bob'&&p.visits===1&&!p.buys.length&&!Object.keys(p.pitches).length&&v.elapsed<135)return;
  if(k&&this.canOffer(k,id)&&!p.deal&&!s.art[k].reservation&&!(id==='bob'&&!p.buys.length)){
   const f=this.evaluate(id,k,'',s.art[k].price,this.random());
   if(f.affordable&&!f.dislike&&f.score>=s.rules.threshold.buy+.035&&p.readiness>.55){
    this.settle(id,k,s.art[k].price,'Walk-in');return;
   }
   if(f.score>.51){
    p.interest=k;p.returnDay=s.day+1;
    this.endVisit('will think about '+this.works[k].title+'.');return;
   }
  }
  this.endVisit('left the gallery.')
 }
 invite(id){
  const p=this.s.people[id],s=this.s;
  if(!p?.known||!COLLECTORS.includes(id)||s.queue.some(q=>q.id===id)||s.visit?.id===id||s.inviteDay===s.day)return false;
  s.queue.unshift({id,day:s.day});s.inviteDay=s.day;
  if(!s.visit)s.nextVisit=s.minute+2;
  return true
 }
 recommend(id,k,pitch=''){
  const s=this.s,p=s.people[id],a=s.art[k],t=PEOPLE[id]?.taste;
  if(!t||!this.canOffer(k,id)||!p.met||(pitch&&!PITCH[pitch]))return null;
  if(p.deal?.work===k&&p.deal.day===s.day)return p.deal;
  const prior=p.pitches[k]||{misses:0},same=prior.day===s.day;
  if(a.reservation?.since===s.day)return {...prior.result,kind:'hold',reason:RESPONSES[id].hold};
  if(same&&prior.result){
   if(['buy','hold','counter'].includes(prior.result.kind)&&a.price===prior.result.asking&&!a.reservation)p.deal=prior.result;
   if(a.price===prior.result.asking)return prior.result;
  }
  const f=this.evaluate(id,k,pitch,a.price,this.random());
  const th=s.rules.threshold;
  const hold=a.reservation?.id===id,returning=p.interest===k&&p.returnDay&&p.returnDay<=s.day;
  const over=a.price>f.limit,far=a.price>f.limit*1.18;
  const kind=hold&&a.reservation.since>=s.day?'hold':hold&&!over?'buy':far?'reject':f.dislike?'another':
   f.score>=th.buy&&!over?(p.readiness<.4&&!returning&&!hold?'hold':'buy'):
   f.score>=th.counter?'counter':over?'reject':f.score>=th.hold?'hold':
   f.score>=th.think?'later':f.score>=th.another?'another':'reject';
  const budget=over||kind==='counter';
  const note=this.clue(id,k,budget?'budget':'');
  this.learn(id,note,budget);
  const counter=Math.min(f.limit,Math.round(a.price*(.9+.04*this.random())));
  const line=kind==='reject'&&!over?'decline':kind;
  const giftLine=completed(p)&&giftResponse(id,line);
  const reason=(giftLine||RESPONSES[id][line]).replace('{price}',dollars(counter));
  const result={id,work:k,kind,day:s.day,pitch,counter,reason,note,asking:a.price};
  const failed=['reject','another'].includes(kind);
  p.pitches[k]={day:s.day,misses:prior.misses+Number(failed),result};
  p.deal=failed||kind==='later'?null:result;
  if(!failed){
   p.interest=k;
   if(kind!=='buy')p.returnDay=s.day+1;
   if(!prior.day)this.emit('Interest',{id,work:k});
  }else if(Object.values(p.pitches).filter(a=>a.day===s.day&&a.misses).length>=2)this.change(id,{trust:-3,affinity:-1},'Repeated poor recommendations');
  this.remember(id,'Recommended',{work:k,kind},failed?-1:1);
  this.emit('ArtworkRecommended',{id,work:k,kind,pitch});return result
 }
 negotiate(id,action){
  const s=this.s,p=s.people[id],d=p?.deal;
  if(!d||!this.canOffer(d.work,id)||d.day!==s.day||d.asking!==s.art[d.work].price)return false;
  const k=d.work;
  if(action==='decline'||action==='wait'){
   p.deal=null;p.returnDay=action==='wait'?s.day+1:0;
   this.remember(id,action==='wait'?'Given time':'Declined',{work:k});
   if(s.visit?.id===id)this.endVisit('headed out.');
   return true
  }
  if(action==='reserve'){
   const a=s.art[k];if(d.kind==='counter'||a.reservation||this.held(id)||d.asking>PEOPLE[id].taste.budget[1])return false;
   a.status='reserved';a.reservation={id,since:s.day,until:s.day+s.rules.holdDays,price:d.asking};
   this.record(k,'reserved',{id});p.deal=null;p.returnDay=s.day+1;
   this.emit('ArtworkReserved',{id,work:k});this.remember(id,'Held',{work:k});
   if(s.visit?.id===id)this.endVisit('will come back tomorrow.');
   return true
  }
  if(!['full','discount','counter'].includes(action)||action==='counter'&&d.kind!=='counter')return false;
  const amount=action==='counter'?d.counter:action==='discount'?Math.round(d.asking*(1-s.rules.discount)):d.asking;
  const f=this.evaluate(id,k,d.pitch,amount);
  if(!f.affordable||d.kind==='hold'||d.kind==='counter'&&action!=='counter'&&
    f.score+(action==='discount'?.053/(1+p.discounts):0)<s.rules.threshold.buy){
   if(!d.firm){
    d.firm=true;this.change(id,{trust:-2},'Pressed for a higher price');
    this.remember(id,'Pressed',{work:k},-2)
   }
   d.reason=RESPONSES[id].over;
   return false
  }
  return this.settle(id,k,amount,'Recommendation')
 }
 settle(id,k,amount,source){
  const s=this.s,p=s.people[id],a=s.art[k],artist=this.works[k]?.artist;
  if(!this.canOffer(k,id)||!PEOPLE[id]?.taste||!Number.isInteger(amount)||amount<1||amount>PEOPLE[id].taste.budget[1])return false;
  if(a.reservation&&a.reservation.since===s.day)return false;
  const fee=a.source==='consignment'?Math.round(amount*(1-a.commission)):0;
  const slot=s.wall.indexOf(k);if(slot>=0)this.remove(slot,false);
  a.status='sold';a.owner=id;a.reservation=null;
  this.record(k,'sold',{id,amount,fee});
  this.pay('Sale',amount,k,id);
  if(fee)this.pay('Artist paid',-fee,k,artist);
  const discounted=amount<a.price;
  const sale={work:k,day:s.day,amount,fee,source};
  p.buys.push(sale);
  p.interest=null;p.deal=null;p.returnDay=0;p.readiness=0;
  if(discounted)p.discounts++;
  this.change(id,{trust:7+(discounted?Math.round(3/p.discounts):0),affinity:3,respect:5},'A good match');
  this.remember(id,'Bought',{work:k,amount},7);this.learn(id,this.clue(id,k));
  for(const buyer of COLLECTORS){
   const other=s.people[buyer];
   if(other.deal?.work===k)other.deal=null;
   if(other.interest===k){other.interest=null;other.returnDay=0}
  }
  if(s.visit?.id===id)this.endVisit();
  s.recognition=clamp(s.recognition+2,0,100);
  this.emit('ArtworkSold',{...sale,id,artist,discounted});
  const name=firstName(id),stage=p.buys.length;
  let title=this.works[k].title+' sold for '+dollars(amount);
  let body=(stage>COLLECTION_SIZE?name+' bought it as a gift. ':name+' took it home. ')+
   (fee?dollars(fee)+' went to '+firstName(artist)+'. ':'')+dollars(amount-fee)+' received by Harborlight.';
  if(stage<=COLLECTION_SIZE){
   const story=collection(this,id);
   body+=' '+name+' wrote, “'+story.frames.at(-1).quote+'”';
   if(story.complete){
    this.emit('CollectionCompleted',{id,work:k});
    title=name+'’s collection complete · '+title;
    body+=' Keepsake received · '+story.gift+'.';
   }
  }
  this.letter(id,title,body);
  return sale
 }
}
