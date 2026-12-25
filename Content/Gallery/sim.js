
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
  return upgradeVisits(s);
}
const blockDay=s=>(s.month-1)*monthDays+s.day;
const countBy=(s,a)=>total(works.filter(w=>w.a===a).map(w=>s.volumes[w.id]));
const firstWork=i=>i<8?2*i:32+2*(i-8), seriesStart=i=>i<8?16+i*2:64+2*(i-8);
const unlocked=s=>works.filter(w=>s.roster.includes(w.a)&&(w.id===firstWork(w.a)||w.id===firstWork(w.a)+1||countBy(s,w.a)>=2));
const pendingStory=s=>s.month<=12&&s.choices.length<s.month;
const qualified=s=>s.rep>=80&&s.roster.length>=6&&s.sold>=24;
const community=s=>s.choices.filter(v=>v===0).length;
const ending=s=>community(s)>=8?0:community(s)<=4?2:1;
const chapterEnding=s=>s.choices.map((a,i)=>chapters[i][8+a]);
function startGame(mode,name,wall){
  if(wall.length!==5||new Set(wall).size!==5||wall.some(w=>!works[w]||w>7))throw Error('Five opening works required');
  return {version:1,mode,name,wall:[...wall],cash:modes[mode][1],open:false,day:1,month:1,clock:0,speed:1,rep:0,sold:0,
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
  // Advisors and collectors write independently of the walk-in cast.
  const names=kind==='advisor'?whoBuys.slice(0,3):whoBuys.slice(3);
  const seq=s.mailIndex+s.month*2;
  const placed=s.placements||[];
  for(let offset=0;offset<names.length;offset++){
    const buyer=names[(seq+offset)%names.length];
    const id=s.wall.slice(seq%5).concat(s.wall.slice(0,seq%5)).find(k=>!placed.includes(buyer+'/'+k)&&!s.inbox.some(m=>m.buyer===buyer&&m.w===k&&m.m===s.month));
    if(id===undefined)continue;
    send(s,{type:kind,buyer,w:id,amount:Math.round(works[id].price*(kind==='advisor'?.9:1))});
    return;
  }
  s.stale=s.month;
}
function compatible(s,i,w){
  const p=people[i];
  return p.likes.includes(w.a)&&w.price<=p.cap&&!s.contacts[i].bought.includes(w.id);
}
function recordSale(s,id,price,buyer,local,guest){
  const w=works[id];s.volumes[id]++;s.sold++;
  const m=s.contacts[guest]?.social;
  if(m)m.letter={work:id,day:blockDay(s)};
  s.saleBook.push({id,edition:s.volumes[id],buyer,price,share:studioRate(s,w.a),month:s.month,day:s.day});
  if(countBy(s,w.a)===2)send(s,{type:'studio',a:w.a});
  post(s,`${w.name} #${s.volumes[id]} · ${buyer}`,price,'Sales');
  post(s,artists[w.a].name,galleryCut(s,w,price)-price,'Artist shares');
  reputation(s,1+(local&&s.items.includes(3)?1:0));
}
function mailSale(s,msg){
  if(msg.done||msg.m!==s.month||!msg.buyer)return false;
  (s.placements ||= []).push(msg.buyer+'/'+msg.w);
  msg.done=true;msg.read=true;recordSale(s,msg.w,msg.amount,msg.buyer,false);return true;
}
function arrive(s){
  if(!s.open||s.visitors.length>=3||s.until>0)return;
  const i=candidate(s);
  if(i===undefined)return;
  const pos=[0,1,2].find(x=>!s.visitors.some(v=>v.place===x));
  const visit=plannedVisit(s,i,pos);
  if(s.fruitBowl){visit.ttl+=2;s.fruitBowl=false}
  s.pointer=(i+1)%people.length;
  s.until=(s.items.includes(1)?3:4)-(s.rep>=50?1:0);
}
function switchDoor(s){
  s.open=!s.open;
  if(!s.open){s.visitors=[];return;}
  if(!s.firstOpen||!s.speed){s.firstOpen=true;s.speed=1}
  arrive(s);
}
function depart(s,i){s.visitors=s.visitors.filter(v=>v.id!==i)}
function secondQuestion(s,v){
  return v.heard&&s.coffee===blockDay(s)&&!v.second;
}
function listen(s,i,topic='pace'){
  const v=s.visitors.find(g=>g.id===i);
  if(!v||!['pace','art','price'].includes(topic))return false;
  if(v.heard){
    if(!secondQuestion(s,v)||topic===v.topic)return false;
    v.second=true;s.coffee=null;
  }
  if(!s.contacts[i].known){s.contacts[i].known=true;reputation(s,1)}
  v.heard=true;v.topic=topic;v.response=newReply(v);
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
            'Checked the time twice and asked which print I would take home.'][p.style];
      break;
    case 1: {
      const w=s.wall.map(k=>works[k]).find(w=>p.likes.includes(w.a)&&!c.bought.includes(w.id));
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
function pitch(s,i,id,tone){
  const p=people[i],c=s.contacts[i],w=works[id],v=s.visitors.find(g=>g.id===i);
  if(!v||c.lost||!s.wall.includes(id)||v.kind!=='browse')return null;
  if(tone===2&&p.style!==2){
    finishVisit(s,v,'lost',id);c.lost=true;reputation(s,-4);
    return ['Lost contact',p.leave,'Permanent departure · −4 reputation','warning'];
  }
  if(c.bought.includes(id))return null;
  if(w.price>p.cap){
    finishVisit(s,v,'budget',id);
    return ['Over budget',[`At ${cash(w.price)} I’d have to leave it here.`,`I like ${w.name}. I can’t justify that much today.`,`I should have asked the price before I fell for it.`][v.turn%3],'','click']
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
  if(!cashOut(s,v,id,w.price))return null;
  const response=c.bought.length===1?p.buy:[`I know exactly where ${w.name} is going.`,`I’ll make room beside ${works[c.bought.at(-2)].name}.`,`You remembered. I’ll pick up ${w.name} on Friday.`][v.turn%3];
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
  if(s.day===8&&s.rep>=3)order(s,'collector');
  if(s.day===16&&s.items.includes(2))order(s,'collector');
  if(s.day===22&&s.rep>=15)order(s,'advisor');
  if(s.day===27&&s.rep>=50)order(s,'collector');
  if(s.until>0)s.until--;
  for(const v of [...s.visitors]){
    observe(s,v);
    if(--v.ttl>0){thinkAgain(s,v);continue}
    const id=v.id;
    if(s.staff.includes(1)&&s.staffSales<2){
      const w=omarMatch(s,v);
      if(w){
        s.staffSales++;s.contacts[id].bought.push(w.id);remember(s,v,'sold',w.id);
        recordSale(s,w.id,w.price,`Omar for ${people[id].name}`,true,id);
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
  if(s.rep>=8)order(s,'advisor');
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
