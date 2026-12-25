// Side-effect-free simulation core for the benchmark branch. Only the host
// supplies verified events, work IDs, day, and money. Never parse a purchase
// out of generated dialogue. State is plain JSON so visits can be resumed.
const fs=require('node:fs'),path=require('node:path');
const load=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'));
const minds=load('minds.json'),catalog=load('catalog.json');
const cast=['orchard','neighborhood','collectors','clients'].flatMap(f=>load('personas/'+f+'.json'));
const clamp=n=>Math.max(0,Math.min(1,n));
const round=n=>Math.round(n*1000)/1000;
function start(id){
 const seed=minds[id];
 return {id,personality:{...seed.personality},motivations:{...seed.motivations},emotion:{...seed.emotion},
   memory:{visits:[],promises:{},purchases:[],experiences:[],conversations:[]},
   relationships:{owner:{trust:.28,familiarity:0,respect:.44},
    [seed.peer]:{trust:seed.peerTrust,respect:.58,familiarity:.67,history:seed.tie}},
   interest:{},evidence:[],day:0,year:1,annualUnits:0,readiness:.08};
}
function advance(state,ev){
 const s=structuredClone(state),p=cast[s.id],a=s.personality,m=s.motivations,e=s.emotion;
 const owner=s.relationships.owner,mem=s.memory;
 if(!Number.isInteger(ev.day)||ev.day<s.day)throw Error('Invalid visit date');
 const elapsed=ev.day-s.day;
 if(elapsed){
   const reset=1-Math.exp(-elapsed/7);
   for(const k of Object.keys(e))e[k]+=reset*(minds[s.id].emotion[k]-e[k]);
   if(s.day&&elapsed>1)s.readiness*=.84;
   mem.visits.push({day:ev.day,place:ev.place||'gallery'});
   if(Math.ceil(ev.day/360)>s.year){s.year=Math.ceil(ev.day/360);s.annualUnits=0}
   s.day=ev.day;
 }
 const old=s.readiness;
 const learn=(k,n)=>{
   const key=s.day+'/'+k;
   if(s.evidence.includes(key)){e.boredom+=.12;return 0}
   s.evidence.push(key);return n;
 };
 const work=catalog.works[ev.work],related=work&&p.likes.includes(work[2]);
 let intent='listen',amount=null;
 if(ev.promise&&!mem.promises[ev.promise])mem.promises[ev.promise]={day:s.day,status:'open'};
 if(ev.delivered&&mem.promises[ev.delivered]?.status==='open'){
   mem.promises[ev.delivered].status='kept';owner.trust+=.19;owner.respect+=.12;s.readiness+=.09;
 }
 if(ev.broken&&mem.promises[ev.broken]?.status==='open'){
   mem.promises[ev.broken].status='broken';owner.trust-=.32;owner.respect-=.18;e.frustration+=.35;s.readiness-=.4;
 }
 if(ev.experience&&work){
   const peer=s.relationships[ev.peer];
   if(!peer||ev.peer==='owner')throw Error('Unknown connection');
   const gain=learn('experience'+ev.work,1)*(.13+.23*a.openness+.15*m.discovery+.2*peer.trust);
   if(gain){
     mem.experiences.push({day:s.day,peer:ev.peer,work:ev.work,detail:ev.experience});
     s.interest[ev.work]=clamp((s.interest[ev.work]||0)+gain);
     peer.familiarity+=.08;peer.respect+=.06;peer.trust+=.025;e.excitement+=.15;
   }
 }
 const fit=!!(related||s.interest[ev.work]>=.45);
 const allIn=ev.price,listed=work?.[1],limit=work?Math.min(p.cap,listed):0;
 const available=!!work&&ev.stock?.includes(ev.work)&&!mem.purchases.some(x=>x.work===ev.work)
    &&s.annualUnits<p.units;
 const within=Number.isSafeInteger(allIn)&&allIn>0&&allIn<=limit;
 const floor=limit?Math.round(limit*p.opening/25)*25:0;
 owner.familiarity+=.04+.03*m.friendship;
 if(ev.social){
   intent='banter';owner.trust+=.04*m.friendship;e.mood+=.04;e.boredom-=.03;
 }else if(ev.pressure||ev.boundary){
   owner.trust-=ev.boundary?.34:.17;owner.respect-=.2;e.frustration+=.33+.18*a.introversion;e.mood-=.23;
   s.readiness-=.31;intent='decline';
 }else{
   if(ev.welcome){s.readiness+=learn('welcome',.04+.06*a.curiosity);owner.trust+=.04}
   if(ev.space){const n=learn('space',.1*a.introversion);s.readiness+=n;owner.trust+=n;e.frustration-=n}
   if(ev.detail&&work){
     const n=learn('detail'+ev.work,.08+.08*a.curiosity+.07*m.discovery);
     s.readiness+=fit?n:-.06;e.excitement+=fit?n:-.05;owner.respect+=.05;
   }
   if(ev.proof){
     const n=learn('proof',.12+.08*m.investment+.07*a.status*m.prestige);
     owner.trust+=n;owner.respect+=n/2;s.readiness+=n;e.mood+=.04;
   }
   if(ev.question&&s.readiness<.35)intent='explain';
   if(work&&!fit)intent='unconvinced';
   else if(work&&!available)intent='unavailable';
   else if(allIn!==undefined){
     if(!within){intent='over_budget';s.readiness-=.12;e.frustration+=.09}
     else{
       const last=s.offers?.[ev.work];
       if(last===undefined)s.readiness+=learn('offer'+ev.work,.09+.10*owner.trust);
       else if(allIn<last)s.readiness+=learn('concession'+ev.work,.06+.03*owner.trust);
       (s.offers??={})[ev.work]=allIn;
       const threshold=.66+.09*a.introversion+.07*m.investment-.06*e.excitement;
       if(ev.close&&s.readiness>=threshold&&owner.trust>=.46&&owner.respect>=.38&&e.frustration<.56){
         intent='accept';amount=allIn;
       }else if(s.readiness>=.36){intent='counter';amount=Math.min(floor,allIn);if(amount===allIn){intent='consider';amount=null}}
       else intent='consider';
     }
   }else if(fit)intent='interested';
 }
 for(const r of Object.values(s.relationships))for(const k of ['trust','respect','familiarity'])r[k]=round(clamp(r[k]));
 for(const k in e)e[k]=round(clamp(e[k]));
 s.readiness=round(clamp(s.readiness-.025*e.boredom-.04*e.frustration));
 s.nextVisit=s.day+Math.max(2,Math.round(p.days*(1.14-owner.familiarity*.15-owner.trust*.25+e.frustration*.62)));
 s.decision={intent,amount,work:ev.work??null,fit,available,prior:round(old),readiness:s.readiness};
 return s;
}
function settle(state,{work,price,stock,day}){
 const s=structuredClone(state),p=cast[s.id],d=s.decision,w=catalog.works[work];
 if(!d||d.intent!=='accept'||d.work!==work||d.amount!==price||s.day!==day||!w||!stock.includes(work)
    ||!Number.isSafeInteger(price)||price<=0||price>Math.min(w[1],p.cap)||s.annualUnits>=p.units
    ||s.memory.purchases.some(x=>x.work===work)||(!p.likes.includes(w[2])&&!(s.interest[work]>=.45)))return null;
 s.annualUnits++;s.memory.purchases.push({work,price,day});s.decision=null;s.readiness=.08;
 return s;
}
function remember(state,owner,reply){
 const s=structuredClone(state);
 s.memory.conversations.push({day:s.day,owner,reply});
 s.memory.conversations=s.memory.conversations.slice(-12);return s;
}
module.exports={start,advance,remember,settle,cast,catalog,minds};
