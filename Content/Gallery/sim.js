
'use strict';
const rent=3900, utilities=400, monthDays=30, fairFee=450, freight=900;
const total=xs=>xs.reduce((sum,n)=>sum+n,0);
const cash=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US');
const dateText=(s)=>`${months[(s.month-1)%12]} ${s.day} · Year ${Math.ceil(s.month/12)}`;
const yearMonth=(s)=>`${months[(s.month-1)%12]} · Year ${Math.ceil(s.month/12)}`;
const balance=s=>s.mode===3?'∞':cash(s.cash);
const cover=(s,n)=>s.mode===3||s.cash>=n;
const hostPlan=s=>hostPlans[s.hostLevel||0];
const wage=(s,i)=>s.legacyPay?.[i]??(i===0?hostPlan(s).cost:staff[i].cost);
const bill=s=>rent+utilities+total(s.staff.map(i=>wage(s,i)));
function emptyContact(){return {seen:0,known:false,lost:false,bought:[],rapport:0,note:'',observations:[]}}
function loadCampaign(s){
  if(!s||s.version!==1||s.wall?.length!==5||!Array.isArray(s.contacts))return null;
  if(s.contacts.length!==people.length){
    if(typeof originalBuyers==='undefined'||s.contacts.length!==originalBuyers)return null;
    while(s.contacts.length<people.length)s.contacts.push(emptyContact());
  }
  // Earlier versions ended the fair on exit, so don't issue a second pitch.
  if(s.fair&&s.fairPitched===undefined)s.fairPitched=!s.meeting;
  // Keep current signed contracts intact until the next rent bill.
  if(s.hostLevel===undefined){
    s.hostLevel=0;
    s.legacyPay=Object.fromEntries(s.staff.map(i=>[i,[850,1250][i]]));
  }
  for(const c of s.contacts){
    c.note??='';c.observations??=[];
  }
  s.saleBook??=[];
  return restoreInventory(upgradeVisits(s));
}
const blockDay=s=>(s.month-1)*monthDays+s.day;
const countBy=(s,a)=>total(works.filter(w=>w.a===a).map(w=>s.volumes[w.id]));
const firstWork=i=>i<8?2*i:32+2*(i-8), seriesStart=i=>i<8?16+i*2:64+2*(i-8);
// IDs never change. Legacy sales keep their original receipts and cash even if
// more than one copy had been sold. Any such title is now permanently retired.
function inStock(s,id){
 const w=works[id];
 return Number.isInteger(id)&&!!w&&!s.volumes[id]&&s.roster.includes(w.a)&&
   (id===firstWork(w.a)||id===firstWork(w.a)+1||countBy(s,w.a)>=2);
}
const unlocked=s=>works.filter(w=>inStock(s,w.id));
const onView=s=>s.wall.filter(id=>inStock(s,id));
const reserveStock=s=>unlocked(s).filter(w=>!s.wall.includes(w.id));
const saleable=(s,id)=>inStock(s,id)&&!promisedPiece(s,id);
function restoreInventory(s){
 s.activity??={};
 const retired=new Set();
 for(const entry of s.saleBook)if(works[entry.id])retired.add(entry.id);
 for(const c of s.contacts)for(const id of c.bought)if(works[id])retired.add(id);
 for(const id of retired)if(!s.volumes[id])s.volumes[id]=1;
 s.wall=s.wall.map((id,j)=>inStock(s,id)&&s.wall.indexOf(id)===j?id:null);
 const held=new Set();
 s.followups=s.followups.filter(t=>{
  if(t.kind!=='hold')return true;
  if(!inStock(s,t.w)||!s.wall.includes(t.w)||held.has(t.w))return false;
  held.add(t.w);return true;
 });
 for(const m of s.inbox)if(m.buyer&&!m.done&&!inStock(s,m.w))endInquiry(m);
 for(const c of s.contacts)if(c.social?.wish!=null&&!saleable(s,c.social.wish))delete c.social.wish;
 for(const v of s.visitors)if(v.kind!=='favor'&&(!saleable(s,v.focus)||(v.mate!=null&&!saleable(s,v.mate))))resetInterest(s,v);
 if(!s.originals){s.originals=true;s.legacyActivity=true;s.legacySlots=s.wall.filter(id=>id===null).length}
 return s;
}
function endInquiry(m){m.done=true;m.status='No longer available';m.read=true}
function resetInterest(s,v){
 v.kind='browse';
 for(const key of ['mate','postcard','bid','ceiling','answer','counter','final'])delete v[key];
 v.focus=onView(s).find(id=>compatible(s,v.id,works[id]))??onView(s).find(id=>saleable(s,id))??null;
}
function clearInterest(s,id,owner){
 for(const v of s.visitors){
   if(v.id===owner||v.kind==='favor')continue;
   if(v.focus===id||v.mate===id||v.postcard===id)resetInterest(s,v);
 }
 for(const c of s.contacts)if(c.social?.wish===id)delete c.social.wish;
}
function hangWork(s,pos,id,breakPromise=false){
 if(!Number.isInteger(pos)||pos<0||pos>=5||!inStock(s,id)||s.wall[pos]===id)return false;
 const old=s.wall[pos],other=s.wall.indexOf(id);
 if(other<0&&promisedPiece(s,old)){
  if(!breakPromise)return false;
  cancelHold(s,old);
 }
 if(other>=0)s.wall[other]=old;
 s.wall[pos]=id;s.stale=0;
 if(s.lesson&&old===null&&other<0)s.lesson.rehung=true;
 if(s.open)sampleWall(s);
 return true;
}
function trackArt(s,id,event){
 const w=works[id];if(!w)return;
 const row=(s.activity??={})[w.a]??={days:0,interest:0,passes:0};
 row[event]++;
}
// Count a day once per artist, even when several of their works share a wall.
function sampleWall(s){
 for(const id of onView(s)){
  const a=works[id].a;
  if(s.activity?.[a]?.lastDay===blockDay(s))continue;
  trackArt(s,id,'days');s.activity[a].lastDay=blockDay(s);
 }
}
function artistStats(s,a){
 const row=s.activity?.[a]||{};
 const receipts=s.saleBook.filter(x=>works[x.id]?.a===a);
 return {days:row.days||0,interest:row.interest||0,passes:row.passes||0,sold:countBy(s,a),
  net:total(receipts.map(x=>x.price-pctof(x.price,x.share??50)))};
}
const pendingStory=s=>s.month<=12&&s.choices.length<s.month;
const qualified=s=>s.rep>=80&&s.roster.length>=6&&s.sold>=24;
const community=s=>s.choices.filter(v=>v===0).length;
const ending=s=>community(s)>=8?0:community(s)<=4?2:1;
const chapterEnding=s=>s.choices.map((a,i)=>chapters[i][8+a]);
function startGame(mode,name,wall){
  if(wall.length!==5||new Set(wall).size!==5||wall.some(w=>!works[w]||w>7))throw Error('Five opening works required');
  return {version:1,originals:true,activity:{},mode,name,wall:[...wall],cash:modes[mode][1],open:false,day:1,month:1,clock:0,speed:1,rep:0,sold:0,
    volumes:works.map(()=>0),roster:[0,1,2,3],visitors:[],staff:[],leaving:[],items:[],log:[],choices:[],inbox:[],joins:[],history:[],placements:[],
    contacts:people.map(emptyContact),pointer:0,until:0,fair:false,staffSales:0,
    hostLevel:0,legacyPay:{},saleBook:[],arrivals:0,contracts:{},followups:[],
    state:'playing',awarded:false,report:null,mailIndex:0,firstOpen:false,begin:modes[mode][1]};
}
function post(s,label,value,category){
  s.cash+=value;s.log.push({day:s.day,label,value,category});
}
function send(s,obj){
  s.inbox.unshift({id:++s.mailIndex,m:s.month,d:s.day,read:false,done:false,...obj});
}
function reputation(s,n){
  s.rep=Math.max(0,Math.min(s.rep+n,100));
  [12,30,50,68].forEach((target,i)=>{
    const a=4+i;
    if(s.rep>=target&&!s.roster.includes(a)&&!s.joins.includes(a)){
      s.joins.push(a);send(s,{type:'artist',a});
    }
  });
}
function signArtist(s,a,viaFair,terms={freight,share:50}){
  if(s.roster.includes(a)||a<4||a>=artists.length)return false;
  if(!viaFair){
    if(!s.joins.includes(a)||!cover(s,terms.freight)||!Number.isInteger(terms.freight)||terms.freight<0||terms.freight>freight||![45,50,55,60,65].includes(terms.share))return false;
    post(s,`Shipping · ${artists[a].name}`,-terms.freight,'Program');
  }
  s.contracts[a]=viaFair?{share:50,freight:0,from:'fair'}:{...terms,from:'mail'};
  s.roster.push(a);
  for(const msg of s.inbox)if(msg.type==='artist'&&msg.a===a&&!msg.done){msg.done=true;msg.read=true;msg.status=viaFair?'Signed at the fair':'Signed'}
  reputation(s,3);return true;
}
function order(s,kind){
 const names=kind==='advisor'?whoBuys.slice(0,3):whoBuys.slice(3);
 const seq=s.mailIndex+s.month*2;
 const placed=s.placements||[];
 // A sold or promised original can never be a new lead. A busy wall gets
 // priority, and one piece cannot attract a stack of simultaneous letters.
 const pool=s.wall.slice(seq%5).concat(s.wall.slice(0,seq%5)).filter(k=>saleable(s,k)&&
   !s.inbox.some(m=>m.buyer&&m.w===k&&m.m===s.month));
 const demand=id=>{const a=works[id].a;return (s.activity?.[a]?.interest||0)+countBy(s,a)};
 pool.sort((a,b)=>demand(b)-demand(a));
 for(let offset=0;offset<names.length;offset++){
   const buyer=names[(seq+offset)%names.length];
   const id=pool.find(k=>!placed.includes(buyer+'/'+k));
   if(id===undefined)continue;
   const base=kind==='advisor'?.77:.83;
   const rate=Math.min(.97,base+s.rep/1000+Math.min(.04,demand(id)*.01));
   send(s,{type:kind,buyer,w:id,amount:inMoney(works[id].price*rate)});
   trackArt(s,id,'interest');return true;
 }
 s.stale=s.month;return false;
}
function compatible(s,i,w){
 const p=people[i];
 return !!w&&!!p&&saleable(s,w.id)&&p.likes.includes(w.a)&&w.price<=p.cap&&!s.contacts[i].bought.includes(w.id);
}
// Every channel books through here before updating its own visit or letter.
// A held work may leave only with the matching, due reservation.
function recordSale(s,id,price,buyer,local,guest,reservation=null){
 if(s.state!=='playing'||!inStock(s,id)||!Number.isInteger(price)||price<1)return false;
 if(promisedPiece(s,id)&&!(reservation&&reservation.kind==='hold'&&s.followups.includes(reservation)&&reservation.w===id&&
   reservation.i===guest&&reservation.amount===price&&reservation.due<=nowDay(s)&&s.wall.includes(id)))return false;
 const w=works[id],pos=s.wall.indexOf(id),c=s.contacts[guest];
 if(c&&(c.lost||c.bought.includes(id)))return false;
 s.volumes[id]=1;s.sold++;
 if(pos>=0)s.wall[pos]=null;
 const visit=c&&s.visitors.find(v=>v.id===guest);
 if(visit&&visit.focus!==id)trackArt(s,id,'interest');
 if(c){
   c.bought.push(id);
   if(c.social)c.social.letter={work:id,day:blockDay(s)};
 }
 s.saleBook.push({id,buyer,price,share:studioRate(s,w.a),month:s.month,day:s.day});
 for(const m of s.inbox)if(m.buyer&&m.w===id&&!m.done)endInquiry(m);
 clearInterest(s,id,guest);
 if(countBy(s,w.a)===2)send(s,{type:'studio',a:w.a});
 post(s,w.name+' · '+buyer,price,'Sales');
 post(s,artists[w.a].name,galleryCut(s,w,price)-price,'Artist shares');
 reputation(s,1+(local&&s.items.includes(3)?1:0));
 if(s.lesson){s.lesson.sold=true;s.lesson.rehung=false;s.lesson.artist=w.a}
 return true;
}
function mailSale(s,msg){
 if(!msg||!msg.buyer||!s.inbox.includes(msg)||!dealNow(s,msg))return false;
 if(!recordSale(s,msg.w,msg.amount,msg.buyer,false))return false;
 (s.placements ||= []).push(msg.buyer+'/'+msg.w);
 msg.done=true;msg.status='Sold';msg.read=true;return true;
}
function arrive(s){
  if(!s.open||s.visitors.length>=3||s.until>0||!onView(s).length)return;
  const i=candidate(s);
  if(i===undefined)return;
  const pos=[0,1,2].find(x=>!s.visitors.some(v=>v.place===x));
  const visit=plannedVisit(s,i,pos);
  if(visit.serial===1&&i===0&&s.lesson&&visit.kind==='browse')visit.welcome=true;
  if(s.fruitBowl){visit.ttl+=2;s.fruitBowl=false}
  s.pointer=(i+1)%people.length;
  s.until=(s.items.includes(1)?3:4)-(s.rep>=50?1:0);
}
function switchDoor(s){
  s.open=!s.open;
  if(!s.open){s.visitors=[];return;}
  if(!s.firstOpen||!s.speed){s.firstOpen=true;s.speed=1}
  sampleWall(s);arrive(s);
}
function depart(s,i){s.visitors=s.visitors.filter(v=>v.id!==i)}
function secondQuestion(s,v){
  return v.heard&&!v.second&&(v.welcome||s.coffee===blockDay(s));
}
function listen(s,i,topic='pace'){
  const v=s.visitors.find(g=>g.id===i);
  if(!v||!['pace','art','price'].includes(topic))return false;
  if(v.heard){
    if(!secondQuestion(s,v)||topic===v.topic)return false;
    v.previousReply=v.response;v.second=true;if(!v.welcome)s.coffee=null;
  }
  if(!s.contacts[i].known){s.contacts[i].known=true;reputation(s,1)}
  const topics=s.contacts[i].topics??=[];
  if(!topics.includes(topic))topics.push(topic);
  v.heard=true;v.topic=topic;v.response=newReply(v);
  if(s.lesson)s.lesson.listened=true;
  return true;
}
const budgetBand=p=>p.cap<4000?0:p.cap<5000?1:p.cap<6000?2:3;
function guestReply(v){return v.response||newReply(v)}
const canObserve=(s,v)=>s.open&&s.staff.includes(0)&&
  (v.findings||0)<hostPlan(s).limit&&s.contacts[v.id].observations.length<3;
function observe(s,v){
  if(!s.open||!s.staff.includes(0))return;
  v.daysWithHost=(v.daysWithHost||0)+1;
  if(!canObserve(s,v)||v.daysWithHost%2!==0)return;
  const c=s.contacts[v.id],p=people[v.id];
  let text;
  switch(c.observations.length){
    case 0:
      text=['Kept looking back at the work after I stepped away.',
            'Spent longer with the wall labels than the price sheet.',
            'Checked the time twice and asked which piece I would take home.'][p.style];
      break;
    case 1: {
      const w=s.wall.map(k=>works[k]).find(w=>w&&saleable(s,w.id)&&p.likes.includes(w.a)&&!c.bought.includes(w.id));
      text=w?'Kept coming back to '+motifs[w.a]+'.':'Asked if we had anything about '+motifs[p.likes[0]]+'.';
      break;
    }
    default:
      text=['Put the price sheet away when the conversation reached four thousand.',
            'Circled a few prices below five thousand.',
            'Asked whether five thousand would cover framing, too.',
            'Seemed comfortable talking about six thousand.'][budgetBand(p)];
  }
  c.observations.push({text,visit:c.seen});
  v.findings=(v.findings||0)+1;
}
// A conversation counts once per visit. A relationship requires some
// history, not just opening a panel or repeatedly selecting an answer.
const hasRelationship=c=>!!(c.bought.length||c.social?.bond>=2||c.last?.status==='considering'||c.topics?.length>=2||c.favored&&c.known);
function readyToBuy(s,v,w){
 const c=s.contacts[v.id];
 if(v.postcard===w.id||c.bought.length||c.social?.bond>=2||c.favored||v.second||v.familiar||v.revisit)return true;
 return w.price<=[4500,3400,3000,4500][s.mode]||v.id===0&&s.sold===0;
}
function pitch(s,i,id,tone){
  const p=people[i],c=s.contacts[i],w=works[id],v=s.visitors.find(g=>g.id===i);
  if(!v||c.lost||!saleable(s,id)||!s.wall.includes(id)||v.kind!=='browse'||![0,1,2].includes(tone))return null;
  if(tone===2&&p.style!==2){
    trackArt(s,id,'passes');finishVisit(s,v,'lost',id);c.lost=true;reputation(s,-4);
    return ['Lost contact',p.leave,'Permanent departure · −4 reputation','warning'];
  }
  if(c.bought.includes(id))return null;
  if(!v.heard&&v.postcard!==id){
    trackArt(s,id,'passes');finishVisit(s,v,'passed',id);
    return ['Too soon','You haven’t even asked what I’m looking for. I’ll come back another time.','Ask a question before recommending a work.','click'];
  }
  if(w.price>p.cap||!p.likes.includes(w.a)||tone!==p.style)trackArt(s,id,'passes');
  if(w.price>p.cap){
    finishVisit(s,v,'budget',id);
    return ['Over budget',[`At ${cash(w.price)} I’d have to leave it here.`,`I can’t justify spending that much on ${w.name} today.`,`That’s more than I can spend today.`][v.turn%3],'','click']
  }
  if(!p.likes.includes(w.a)){
    finishVisit(s,v,'passed',id);
    return ['A different eye',[`I keep looking past ${w.name} at the next wall.`,`I’m afraid ${w.name} would stay in the wrapping.`,`I know someone who’d love ${w.name}. It isn’t me.`][(i+v.turn)%3],'','click']
  }
  if(tone!==p.style){
    finishVisit(s,v,'passed',id);
    const decline=[
      'I’d rather look around on my own. I’ll come back another day.',
      'I wanted to hear how it was made before deciding. I’ll leave it today.',
      'I needed a clear recommendation. I’m out of time now.'
    ][p.style];
    return ['Maybe next time',decline,'','click'];
  }
  if(!readyToBuy(s,v,w)){
    finishVisit(s,v,'considering',id);
    c.last.due=blockDay(s)+2;
    return ['A second visit',`I like ${w.name}. At that price I’d like to think it over for a couple of days.`,'Invite them back through People after two days. The work is still for sale.','click'];
  }
  if(!cashOut(s,v,id,w.price))return null;
  const response=c.bought.length===1?p.buy:[`I know exactly where ${w.name} is going.`,`I’ll make room beside ${works[c.bought.at(-2)].name}.`,`I’ll take ${w.name}. Can I pick it up on Friday?`][v.turn%3];
  return ['Sold',response,`${w.name} · ${cash(galleryCut(s,w))} to the gallery`,'sale'];
}
function deliverLetters(s){
  s.contacts.forEach((c,i)=>{
    const note=c.social?.letter;
    if(!note||note.day>=blockDay(s))return;
    delete c.social.letter;
    if(!c.lost)send(s,{type:'postcard',guest:i,w:note.work,done:true});
  });
}
function advanceDay(s){
  if(s.state!=='playing'||s.meeting||s.outing)return;
  if(s.day===monthDays){
    if(pendingStory(s))s.state='decision';else settle(s);
    return;
  }
  s.day++;deliverFollowups(s);deliverLetters(s);
  if(s.open)sampleWall(s);
  // Buying through the inbox never generates more referrals on its own.
  if([8,22].includes(s.day)&&s.rep>=3&&s.referralMonth!==s.month&&s.placementsMade>=1){
    if(order(s,'collector'))s.referralMonth=s.month;
  }
  if(s.day===16&&s.items.includes(2)&&s.placementsMade>=1)order(s,'collector');
  if(s.day===27&&s.rep>=50&&s.placementsMade>=3)order(s,'advisor');
  if(s.until>0)s.until--;
  for(const v of [...s.visitors]){
    observe(s,v);
    if(--v.ttl>0){thinkAgain(s,v);continue}
    const id=v.id;
    if(s.staff.includes(1)&&s.staffSales<2){
      const w=omarMatch(s,v);
      if(w){
        if(recordSale(s,w.id,w.price,`Omar for ${people[id].name}`,true,id)){
          s.staffSales++;remember(s,v,'sold',w.id);
        }
      }
    }
    depart(s,id);
  }
  arrive(s);
}
function choose(s,k){
  if(!pendingStory(s)||![0,1].includes(k))return false;
  const c=chapters[s.month-1],delta=c[3+3*k];
  if(!cover(s,-delta)&&delta<0)return false;
  s.choices.push(k);post(s,c[2+3*k],delta,'Program');reputation(s,c[4+3*k]);
  if(s.state==='decision')settle(s);
  return true;
}
function settle(s){
  if(s.state!=='playing'&&s.state!=='decision')return;
  s.day=monthDays;deliverFollowups(s);
  post(s,'Monthly rent',-rent,'Rent');post(s,'Utilities & insurance',-utilities,'Operations');
  for(const i of s.staff)post(s,staff[i].name,-wage(s,i),'Payroll');
  s.report={month:yearMonth(s),net:s.cash-s.begin,end:s.cash,sales:s.log.filter(x=>x.category==='Sales').length};
  s.history.push(s.report);s.visitors=[];s.open=false;
  if(s.cash<0&&s.mode!==3)s.state='bankrupt';
  else if(s.month>=12&&qualified(s)&&!s.awarded){s.state='premier';s.awarded=true}
  else s.state='report';
}
function nextMonth(s){
  if(!['report','premier'].includes(s.state))return;
  s.staff=s.staff.filter(i=>!s.leaving.includes(i));s.leaving=[];s.month++;s.day=1;s.staffSales=0;s.fair=false;s.fairPitched=false;s.meeting=false;s.outing=null;s.until=0;s.state='playing';s.log=[];s.begin=s.cash;
  s.legacyPay={};
  if(!s.staff.includes(0))s.hostLevel=0;
  s.inbox=s.inbox.filter(m=>m.type==='artist'&&!m.done||m.m>=s.month-2);
  for(const m of s.inbox)if(m.buyer)m.read=true;
  s.open=false;s.speed=0;s.clock=0;deliverFollowups(s);deliverLetters(s);
  if(s.rep>=8&&s.placementsMade>=2)order(s,'advisor');
  s.placementsMade=0;
  if(s.rep>=20){let a=artists.findIndex((_,j)=>j>=8&&!s.roster.includes(j)&&!s.joins.includes(j));if(a>=8){s.joins.push(a);send(s,{type:'artist',a})}}
}
function attend(s){
  if(s.state!=='playing'||s.outing||s.fair||s.day>28||!cover(s,fairFee))return false;
  post(s,fairs[(s.month-1)%12],-fairFee,'Program');
  s.fair=true;s.fairPitched=false;s.visitors=[];s.open=false;s.until=0;advanceDay(s);advanceDay(s);
  s.meeting=true;return true;
}
function fixture(s,i){
  if(s.items.includes(i)||!cover(s,fixtures[i].cost))return;
  s.items.push(i);post(s,fixtures[i].name,-fixtures[i].cost,'Furniture');
}
function hire(s,i,level=0){
  if(!staff[i]||!hostPlans[level])return false;
  if(s.staff.includes(i)&&(i!==0||level<=s.hostLevel||s.leaving.includes(i)))return false;
  if(i===0)s.hostLevel=level;
  if(!s.staff.includes(i))s.staff.push(i);
  delete s.legacyPay[i];
  return true;
}
