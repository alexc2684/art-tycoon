import {Collectors} from './collectors.js';
import {firstName,titles} from './foundation.js';
import {WORKS,PEOPLE,ARTISTS} from './content.js';
import {clamp,push} from './rules.js';

export function edition(base,number){
 const w=WORKS[base],id=base+'~'+number;
 return {...w,id,title:w.title+' · Print '+number,medium:'Signed print',size:'Small',
  description:'A signed reproduction on cotton paper. '+w.description,
  price:Math.round(w.price*.42),cost:Math.round(w.price*.22)}
}

export class Artists extends Collectors {
 constructor(...args){
  super(...args);
  this.on('ArtworkSold',e=>this.saleImpact(e));
  this.on('ArtworkViewed',e=>{
   const id=this.works[e.work].artist,p=this.s.people[id];
   if(p.exhibitDay===this.s.day)return;
   p.exhibitDay=this.s.day;
   p.viewDays=(p.viewDays||0)+1;
   if(p.viewDays%3===0)this.recognition(id,1,0,'On view');
  });
  this.on('Interest',e=>{
   const id=this.works[e.work].artist;
   if(!this.s.seen['interest:'+e.id+':'+id]){
    this.s.seen['interest:'+e.id+':'+id]=true;this.recognition(id,1,0,'New collector interest')
   }
  })
 }
 recognition(id,commercial,critical,reason){
  const a=this.s.people[id].career;
  const before=a.market,prior=a.critical;
  a.market=clamp(a.market+commercial,0,100);a.critical=clamp(a.critical+critical,0,100);
  if(Math.floor(before/15)<Math.floor(a.market/15)||Math.floor(prior/15)<Math.floor(a.critical/15)){
   const milestone=critical>commercial?'Recognized by local curators':'Growing collector demand';
   push(a.milestones,{day:this.s.day,text:milestone+' · '+reason},15);
  }
  this.emit('ArtistReputationChanged',{id,commercial:a.market-before,critical:a.critical-prior,reason});
 }
 satisfaction(id,delta){const a=this.s.people[id].career;a.satisfaction=clamp(a.satisfaction+delta,0,100)}
 saleImpact({artist:id,work,id:buyer,amount,fee,discounted}){
  const s=this.s,a=s.people[id].career,c=PEOPLE[id].career;
  const repeat=a.sold.some(x=>x.buyer===buyer);
  const undersold=amount<this.works[work].price*.88;
  a.lastSale=s.day;a.sold.push({buyer,work,day:s.day,amount,fee});
  a.average=Math.round(a.sold.reduce((n,x)=>n+x.amount,0)/a.sold.length);
  push(a.milestones,{day:s.day,text:this.works[work].title+' went to '+firstName(buyer)+'.'},15);
  this.recognition(id,3+Number(repeat)*2+Math.floor(this.random()*3),undersold?-1:!discounted&&c.originality>70?1:0,'Sale');
  const penalty=(discounted?Math.ceil(c.sensitivity/12):0)+(undersold?9:0);
  this.satisfaction(id,4+Math.round(c.commercial/20)+(fee?3:0)-penalty);
  this.change(id,{trust:6+(fee?3:0)-penalty,respect:undersold?-2:3},'Placement');
  this.remember(id,'Sold',{work,buyer,amount,fee},7-penalty);
  if(penalty>5)this.letter(id,'A word about pricing','“Please speak to me before cutting the price on my next piece.”');
 }
 sample(id){
  return this.stock(id,true).find(k=>this.s.art[k].publicDay<=this.s.day)||null
 }
 stock(id,publicView=false){
  const p=this.s.people[id],a=p.career;
  if(!publicView&&!a.studio)return [];
  return a.made.filter(k=>this.s.art[k].status==='available'&&
    (this.s.art[k].publicDay<=this.s.day||!publicView&&(a.contract||p.trust>=this.s.rules.adviseTrust))).reverse()
 }
 portfolioWorks(id){
  const a=this.s.people[id].career;
  if(!a.studio)return [];
  // Start with a different piece from the public easel. Keep the original
  // three in catalogue order even after a sale, and lead with new releases.
  const stock=this.stock(id);
  const originals=a.made.filter(k=>WORKS[k]?.release===0&&(stock.includes(k)||this.s.art[k].source));
  return [...stock.filter(k=>!originals.includes(k)),...originals]
 }
 unlock(id,source){
  const p=this.s.people[id];
  if(p.career.invited)return false;
  p.career.invited=true;p.known=true;
  this.learn(id,source);
  this.remember(id,'Introduction',{source},3);
  this.emit('Introduction',{id,source});return true
 }
 availableStudio(id){
  const s=this.s,p=s.people[id];
  return p.career.invited||p.trust>=10||id==='ruby'||p.met&&s.day>=2&&p.trust>=5
 }
 // Existing saves and introductions use "studio" for the first viewing.
 // At this level the artist shares the work in person, without travel.
 studio(id){
  const p=this.s.people[id],a=p.career;
  if(!p.met||!this.availableStudio(id))return false;
  if(!a.studio){
   a.studio=true;
   this.learn(id,PEOPLE[id].career.approach);
   this.change(id,{trust:4,respect:3},'Looked through the work');
   this.emit('StudioVisited',{id});
  }
  return true
 }
 acquire(k,source){
  const s=this.s,w=this.works[k],id=w?.artist,p=s.people[id],a=s.art[k];
  if(!w||!this.stock(id).includes(k)||!['direct','consignment'].includes(source))return false;
  if(source==='direct'&&s.cash<w.cost)return false;
  if(source==='direct'){
   this.pay('Acquisition',-w.cost,k,id);a.cost=w.cost;a.owner='gallery';
  }else a.commission=p.career.contract?.commission??s.rules.commission;
  a.source=source;a.status='storage';
  this.record(k,source,{cost:a.cost,commission:a.commission});
  this.change(id,{trust:source==='direct'?7:4,respect:2},source);
  this.satisfaction(id,source==='direct'?Math.round(PEOPLE[id].career.need/10):1);
  this.remember(id,'Acquired',{work:k,source},4);this.emit('Acquired',{id,work:k,source});
  return true
 }
 canRepresent(id){
  const p=this.s.people[id];
  return p.career.studio&&!p.career.contract&&p.career.satisfaction>=35&&p.trust>=this.s.rules.adviseTrust&&
    ARTISTS.filter(x=>this.s.people[x].career.contract).length<this.s.rules.maxArtists
 }
 represent(id,commission=this.s.rules.commission){
  if(!this.canRepresent(id)||![this.s.rules.commission,.4].includes(commission))return false;
  const s=this.s,p=s.people[id],a=p.career;
  a.contract={commission,day:s.day,review:s.day+s.rules.reviewDays,expectation:PEOPLE[id].career.freedom>60?'promote':'sell'};
  a.warning=0;a.otherOffer=0;this.satisfaction(id,commission<.5?9:3);
  this.remember(id,'Representation',{commission},6);
  this.emit('RepresentationEstablished',{id,commission});return true
 }
 windowWork(id){
  const s=this.s;
  return s.wall.find(k=>k&&this.works[k].artist===id&&!s.art[k].featuredDay)
 }
 promote(id,kind){
  const s=this.s,p=s.people[id],a=p.career,c=PEOPLE[id].career;
  if(!a.studio||a.lastSupport===s.day||!['press','window','repair'].includes(kind))return false;
  if(kind==='press'&&s.cash<75)return false;
  const feature=kind==='window'?this.windowWork(id):null;
  if(kind==='window'&&!feature)return false;
  if(kind==='repair'&&!(a.warning||a.satisfaction<45||a.otherOffer))return false;
  a.lastSupport=s.day;
  if(kind==='repair'){
   a.otherOffer=0;
   this.satisfaction(id,18);
   this.change(id,{trust:5,affinity:2},'Repair');
   this.remember(id,'Repair',{},5);this.emit('RelationshipRepaired',{id});
   return true
  }
  a.lastPromo=s.day;
  if(feature){
   s.art[feature].featuredDay=s.day;
   this.record(feature,'featured',{id})
  }
  if(kind==='press')this.pay('Studio feature',-75,null,id);
  const liked=(kind==='press'?(c.freedom>50||c.ambition>70):c.commercial>50);
  this.satisfaction(id,liked?12:5);
  this.change(id,{trust:liked?5:3,respect:3},kind);
  this.recognition(id,kind==='window'?4:1,kind==='press'?5:1,'Promotion');
  this.remember(id,'Support',{kind,work:feature},5);this.emit('Promoted',{id,kind,work:feature});
  return true
 }
 release(id){
  const s=this.s,p=s.people[id],a=p.career,c=PEOPLE[id].career;
  const planned=titles.filter(k=>WORKS[k].artist===id&&s.art[k].status==='planned')
   .sort((x,y)=>WORKS[x].release-WORKS[y].release);
  let k=planned[0];
  if(!k){
   // Once the authored collection is complete, replace sold-out stock only
   // with explicitly numbered editions. Never relist an original.
   if(a.made.filter(j=>s.art[j].status!=='sold').length>=3)return;
   const options=titles.filter(j=>WORKS[j].artist===id&&s.art[j].status==='sold'&&
    !a.made.some(x=>x.startsWith(j+'~')&&s.art[x].status!=='sold'));
   if(!options.length)return;
   const base=this.pick(options),n=1+a.made.filter(x=>x.startsWith(base+'~')).length;
   const w=edition(base,n);k=w.id;this.works[k]=w;
   s.art[k]={owner:id,commission:0,cost:0,source:null,reservation:null,history:[]}
  }
  const w=this.works[k],early=a.contract||p.trust>=s.rules.adviseTrust;
  const factor=clamp(1+(a.market-c.market)*.004+(a.critical-c.critical)*.002,.9,s.rules.priceCap);
  Object.assign(s.art[k],{status:'available',price:Math.round(w.price*factor),releaseDay:s.day,publicDay:s.day+(early?1:0)});
  a.made.push(k);
  if(p.known)this.letter(id,(early?'First look · ':'New work · ')+w.title,
   'Ask '+firstName(id)+' about the new piece.'+(early?' You can see it one day before the public.':''));
  this.recognition(id,0,c.originality+this.random()*50>95?2:1,'New work');
  this.emit('Produced',{id,work:k})
 }
 artistDay(id){
  const s=this.s,p=s.people[id],a=p.career,c=PEOPLE[id].career;
  if(s.day>=a.next){
   this.release(id);
   a.next=s.day+this.productionInterval(id)+Number(a.satisfaction<30);
  }
  if(!a.contract)return;
  const others=ARTISTS.filter(k=>k!==id&&s.people[k].career.contract);
  const neglected=others.some(k=>s.people[k].career.lastPromo>a.lastPromo+1);
  if(s.day===a.contract.review){
   const prior=s.day-s.rules.reviewDays;
   const kept=a.lastSale>=prior||a.lastPromo>=prior;
   const matched=a.contract.expectation==='sell'?a.lastSale>=prior:a.lastPromo>=prior;
   this.satisfaction(id,matched?6:kept?-3:-17-Math.round(c.ambition/10)-(neglected?6:0));
   a.contract.review+=s.rules.reviewDays;
   if(!kept)this.change(id,{trust:-5},'Missed review');
   if(!a.otherOffer&&this.random()<(100-c.loyalty)/150){
    a.otherOffer=s.day+3;
    this.letter(id,'An offer from North Point','“They have offered me their front window. Can we sit down and make a plan?”');
   }
   this.letter(id,'Representation review · '+firstName(id),matched?'“It’s working. Let’s keep going.”':kept?'“Could we focus on '+(a.contract.expectation==='sell'?'finding a buyer':'getting the work seen')+' now?”':'“I haven’t heard from you. I need a sale or a feature before our next review.”');
  }
  if(a.otherOffer&&s.day>=a.otherOffer){a.otherOffer=0;this.satisfaction(id,-12)}
  if(a.satisfaction>=35)a.warning=0;
  if(a.satisfaction<35&&!a.warning){
   a.warning=s.day;
   this.letter(id,'Representation at risk · '+firstName(id),'Visit within three days to repair the agreement. A sale or a feature can also help.');
  }else if(a.warning&&s.day>=a.warning+3){
   a.contract=null;a.warning=0;a.otherOffer=0;
   this.change(id,{trust:-9},'Representation ended');
   this.letter(id,'Representation ended · '+firstName(id),'Existing consignments keep their agreed split. We can work together again after rebuilding trust.');
   this.emit('RepresentationEnded',{id});
  }
 }
}
