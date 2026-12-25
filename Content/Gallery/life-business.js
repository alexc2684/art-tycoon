'use strict';
window.LifeBusiness=(()=>{
 const {catalog,buyers}=BayData,W=catalog.works;
 const names=BayData.cast.filter(x=>/^a\d+$/.test(x.id)).map(x=>x.name);
 const cities=[
  {id:'haven',name:'Alder Cove',cost:4500,rent:350},
  {id:'boston',name:'Boston',cost:8500,rent:850},
  {id:'chicago',name:'Chicago',cost:10500,rent:760},
  {id:'nyc',name:'New York',cost:24500,rent:1750}];
 const location=id=>cities.find(c=>c.id===id);
 const dollars=x=>'$'+x.toLocaleString('en-US'),rep=(s,n)=>s.rep=Math.min(100,Math.max(0,s.rep+n));
 const seasons=['Spring','Summer','Autumn','Winter'];
 const base=()=>({wall:[null,null,null,null,null],capacity:2,items:[],decor:{wall:0,floor:0,lights:0},loft:{furniture:{},avatar:0}});
 function inheritance(){
   const extra=[['Last Light',3400,0,'Gouache'],['Three Pears',3200,2,'Oil'],['The Red Sail',2800,10,'Linocut']];
   return {capacity:3,inherited:[96,97,98],extra,wall:[96,97,98,null,null],volumes:Array(99).fill(0),coveEdition:1}
 }
 const owned=(s,w)=>(s.inherited||[0,4]).includes(w);
 function init(s){
   for(const [k,v] of Object.entries({...base(),day:1,hour:8,season:0,city:'haven',cash:1250,rep:0,volumes:Array(96).fill(0),
    roster:[0,1,2,3],staff:[],log:[],mail:[],social:{},visitors:[],saleBook:[],branches:{},career:{},press:[],extra:[],damaged:[],contracts:{},seenToday:[],milestones:{}}))s[k]??=v;
   if(s.schema===2&&!s.coveEdition){
     // Earlier saves keep their exact receipts, existing titles and consignment terms.
     s.inherited=[0,4];s.coveEdition=1;
     const town=s.city==='haven'?s:s.branches.haven;
     const untouched=s.city==='haven'&&s.day===1&&s.capacity===2&&s.wall[0]===0&&s.wall[1]===4&&!s.saleBook.length&&!s.extra.length&&!s.mail.some(x=>x.work!=null)&&
       !Object.values(s.social).some(q=>q.promise||q.studioVisit||q.observed?.[0]||q.observed?.[4]||q.days?.art);
     if(untouched){
       Object.assign(s,inheritance());
       for(const v of s.visitors){if(v.focus===0)v.focus=96;else if(v.focus===4)v.focus=97}
     }else if(town&&town.capacity===2){
       const id=96+s.extra.length;
       s.extra.push(inheritance().extra[2]);s.volumes[id]=0;
       s.inherited.push(id);town.capacity=3;town.wall[2]=id;
     }
   }
   s.queue??=[];s.month=Math.ceil(s.day/28);W.splice(96,W.length-96,...s.extra);
   return s
 }
 function post(s,label,value){
   if(!Number.isSafeInteger(value))throw Error('Ledger entries must use whole dollars');
   s.cash+=value;s.log.push({day:s.day,city:s.city,label,value});return s.cash
 }
 function spend(s,label,n){if(!Number.isSafeInteger(n)||n<0||n>s.cash)return false;post(s,label,-n);return true}
 function note(s,title,body){s.mail.unshift({title,body,day:s.day,read:false});s.mail=s.mail.slice(0,100)}
 const offered=(s,w)=>Number.isInteger(w)&&W[w]&&!s.volumes[w]&&!s.damaged.includes(w)&&(owned(s,w)||s.roster.includes(W[w][2]));
 function available(s){
   const hung=new Set([s.wall,...Object.values(s.branches).map(x=>x.wall)].flat());
   return W.map((_,i)=>i).filter(id=>offered(s,id)&&!hung.has(id))
 }
 function ensureSupply(s){
   if(available(s).length>=2)return;
   for(const a of s.roster){
     if(W.some((w,i)=>w[2]===a&&offered(s,i)))continue;
     const n=s.extra.length,base=W.find(w=>w[2]===a);
     const title=['Ebb','Inlet','Sea glass','Windward','Lightship','Orchard','Jetty','Crossing'][n%8]+' study '+(1+Math.floor(n/8));
     const work=[title,base[1],a,'Monotype'];s.extra.push(work);W.push(work);s.volumes.push(0);
     note(s,names[a],`I’ve sent a new monotype, ${title}. It’s ready when a wall opens up.`);
     if(available(s).length>=3)break;
   }
 }
 const rate=(s,w)=>owned(s,w)?0:s.contracts[W[w][2]]??50;
 const take=(s,w,n)=>n-Math.round(n*rate(s,w)/100);
 function book(s,id,w,n,city=s.city){
   const branch=city===s.city?s:s.branches[city],person=buyers[id];
   if(!offered(s,w)||!branch?.wall.includes(w)||!Number.isSafeInteger(n)||n<1||n>W[w][1])return false;
   if(typeof id==='number'){
     const q=s.social[id];
     if(!person||q?.lost||person.cap<n||q?.memory?.purchases.some(e=>e.work===w))return false;
     if(!person.likes.includes(W[w][2])&&!(q?.interest[w]>=.45))return false;
     if(q?.year===Math.ceil(s.day/112)&&q.annualUnits>=person.units)return false;
   }
   const [title,,a]=W[w],net=take(s,w,n);
   branch.wall[branch.wall.indexOf(w)]=null;s.volumes[w]=1;
   post(s,location(city).name+' · '+title,n);if(net<n)post(s,names[a]+' · artist share',net-n);
   s.saleBook.push({id,work:w,price:n,net,day:s.day,city,artistId:a,share:rate(s,w)});
   const artist=s.career[a]??={sales:0,loyalty:50};artist.sales++;artist.loyalty=Math.min(100,artist.loyalty+7);
   rep(s,artist.sales===3?5:2);
   if(artist.sales===3)note(s,names[a]+' has a waiting list','Other galleries have noticed. A studio grant can help keep your partnership strong.');
   for(const v of s.visitors)if(v.focus===w)v.focus=null;
   ensureSupply(s);return true
 }
 const roomRent=(id,n)=>Math.max(0,n-(id==='haven'?3:2))*130;
 function weekly(s){
   return location(s.city).rent+roomRent(s.city,s.capacity)+(s.staff.includes(0)?325:0)+(s.staff.includes(1)?450:0)+
    Object.entries(s.branches).reduce((n,[id,b])=>n+location(id).rent+300+roomRent(id,b.capacity),0)+(s.insured?95:0)
 }
 const proceeds=(s,id=s.city)=>Math.round(location(id).cost*.45+((id===s.city?s:s.branches[id]).capacity-2)*500);
 function citiesView(s){
   return cities.map(c=>{
     const owned=c.id===s.city||!!s.branches[c.id],needsCity=c.id==='nyc'&&!s.regional;
     return {...c,owned,unlocked:owned||!needsCity&&s.cash>=c.cost,reason:owned?'Your gallery':needsCity?'Open in Boston or Chicago first':s.cash<c.cost?dollars(c.cost-s.cash)+' more to unlock':'Ready to open'};
   })
 }
 function move(s,id,mode){
   const c=citiesView(s).find(x=>x.id===id);
   if(c&&id!==s.city&&c.owned&&s.branches[id]&&mode==='sell'){
     const value=proceeds(s,id);delete s.branches[id];
     post(s,'Transfer '+c.name+' lease',value);
     return 'Sold the '+c.name+' lease for '+dollars(value)+'.';
   }
   if(!c||id===s.city||!c.unlocked||!(c.owned?mode==='visit':['keep','sell'].includes(mode)))return 'That route isn’t available.';
   const old=s.city,dest=s.branches[id]||base(),avatar=s.loft.avatar;
   if(!c.owned&&!spend(s,'Open in '+c.name,c.cost))return 'Not enough cash.';
   if(mode==='sell')post(s,'Transfer '+location(old).name+' lease',proceeds(s));
   else s.branches[old]={wall:s.wall,capacity:s.capacity,decor:s.decor,items:s.items,loft:s.loft};
   delete s.branches[id];Object.assign(s,dest);s.city=id;s.loft.avatar=avatar;
   if(['boston','chicago'].includes(id))s.regional=true;
   if(!c.owned&&id==='haven')s.capacity=3;
   if(!c.owned)for(let i=0;i<s.capacity;i++){ensureSupply(s);s.wall[i]=available(s)[0]??null}
   s.open=false;s.visitors=[];s.meeting=false;s.outing=null;s.seenToday=[];
   note(s,'Keys to '+c.name,mode==='sell'?'The lease transfer is complete. The unsold work is back in your collection.':location(old).name+' is under management. Watch the weekly statement for sales and fees.');
   (s.visited??={}).gallery=true;return 'Welcome to '+c.name+'.'
 }
 function sign(s,a,fee=450){
   if(!names[a]||s.roster.includes(a)||!spend(s,'Freight · '+names[a],fee))return false;
   s.roster.push(a);s.career[a]={sales:s.career[a]?.sales||0,loyalty:55};rep(s,3);
   note(s,names[a],'The crates have arrived. You can hang my originals in your next show.');return true
 }
 function choices(s){
   const list=[];
   const add=(id,title,cost,detail,group='Gallery',enabled=true)=>list.push({id,title,cost,detail,group,disabled:!enabled||(cost>0&&s.cash<cost)});
   if(s.capacity<5)add('space','Rent a larger room',s.capacity*700,(s.capacity+1)+' works · +$130 a week');
   add('advertising','Advertise in the arts calendar',180,s.adsUntil>=s.day?'Booked through day '+s.adsUntil:'More traffic for 3 days','Gallery',!(s.adsUntil>=s.day));
   add('insurance',s.insured?'End insurance':'Insure the gallery',s.insured?0:120,s.insured?'Cancel before next bill':'$95 a week · theft, fire and water');
   for(const i of [0,1])add('staff-'+i,(s.staff.includes(i)?'Release ':'Hire ')+['Cleo Price','Omar Vega'][i],0,
     ['Research · $325 a week','Follow-up sales · $450 a week'][i],'Team');
   const rival=names.findIndex((_,id)=>!s.roster.includes(id)&&id>=8);
   if(rival>=0)add('rival','Recruit '+names[rival],1100,'Win a rival’s artist · 12 reputation','Studios',s.rep>=12);
   for(const a of s.roster)if((s.career[a]?.sales||0)>=2)add('grant-'+a,'Back '+names[a],450,'Studio grant · strengthens loyalty','Studios',(s.career[a]?.loyalty||0)<95);
   if(s.city==='nyc'&&!s.premier)add('premier','Move to West 24th Street',9000,'Chelsea · 40 reputation','Honors',s.rep>=40);
   if(!s.basel)add('basel','Apply for a premier Art Basel booth',4200,'55 reputation · 8 artists · 15 sales','Honors',s.rep>=55&&s.roster.length>=8&&s.saleBook.length>=15);
   return list
 }
 function act(s,id){
   const choice=choices(s).find(x=>x.id===id);if(!choice||choice.disabled)return 'Unavailable.';
   if(id==='rival'){const artist=names.findIndex((_,i)=>!s.roster.includes(i)&&i>=8);return sign(s,artist,choice.cost)?names[artist]+' joined you.':'Unavailable.'}
   if(choice.cost&&!spend(s,choice.title,choice.cost))return 'Not enough cash.';
   if(id==='space'){s.capacity++;s.expanded=true}
   if(id==='insurance')s.insured=!s.insured;
   if(id==='advertising')s.adsUntil=s.day+2;
   if(id.startsWith('staff-')){const n=+id.slice(-1);s.staff=s.staff.includes(n)?s.staff.filter(x=>x!==n):s.staff.concat(n)}
   if(id.startsWith('grant-'))s.career[+id.slice(6)].loyalty=100;
   if(id==='premier'){s.premier=true;rep(s,6)}
   if(id==='basel'){s.basel=true;rep(s,10);note(s,'Art Basel','Your application was accepted. The central aisle is yours. Your next fair will open there.')}
   return choice.title+' ✓'
 }
 function sleep(s){
   if(s.pending)return;
   if(s.day%7===0){
     for(const [city,b] of Object.entries(s.branches)){
       if(!b.wall.some(id=>offered(s,id))){
         ensureSupply(s);b.wall[0]=available(s)[0]??null;
       }
       const w=b.wall.find(id=>offered(s,id));
       if(w!=null){
         const buyer=buyers.find(p=>p.cap>=W[w][1]&&p.likes.includes(W[w][2])&&!s.social[p.id]?.lost&&
           s.saleBook.filter(r=>r.id===p.id&&Math.ceil(r.day/112)===Math.ceil(s.day/112)).length<p.units);
         if(buyer&&book(s,buyer.id,w,W[w][1],city)){
           if(window.LifeSocial)LifeSocial.recordManaged(s,buyer.id,w,W[w][1]);
           note(s,location(city).name+' sale',buyer.name+' bought '+W[w][0]+' through your manager.');
           b.wall[b.wall.indexOf(null)]=available(s)[0]??null;
         }
       }
     }
     post(s,'Weekly expenses',-weekly(s));
     if(s.rep>=78&&s.saleBook.length>=24&&s.roster.length>=9&&!s.topFive){s.topFive=true;note(s,'Art Magazine','Your gallery made our annual Top Five. We’ll send a stack of copies for the front desk.')}
   }
   s.day++;s.hour=8;s.season=Math.floor((s.day-1)/28)%4;
   s.seenToday=[];s.open=false;s.visitors=[];s.outing='home';s.meeting=false;s.paused=false;
   for(const rec of s.damaged.splice(0))note(s,'Back from restoration',W[rec][0]+' is ready to hang again.');
   if(s.day%4===0){
    const order=['journalist','flood','poaching','celebrity','controversy','theft','fire'];
    s.pending=order[(Math.floor(s.day/4)-1)%order.length];
   }
   return s
 }
 const events={
  journalist:['The local arts column','A reporter asks whether your grandmother kept an unofficial discount for neighbors.',['Show the old price book','Decline the interview']],
  flood:['A burst pipe','Water drips onto the gallery floor. The conservator can come today.',['Hire the conservator','Move the work yourself']],
  fire:['Smoke in the back room','A faulty lamp scorched the wall. Repairs can start before the next opening.',['Hire a restorer','Close the room for cleaning']],
  theft:['A broken window','A painting has disappeared. A neighbor saw a van outside just before dawn.',['File an insured claim','Organize a search']],
  poaching:['A rival’s offer','A rival wants an exclusive contract with one of your artists.',['Fund the next show · $450','Let them decide']],
  celebrity:['An unexpected guest','Film star Frankie Vale has a free afternoon and wants to visit privately.',['Offer a private viewing','Keep the doors open']],
  controversy:['A disputed attribution','A studio assistant says the catalogue omits their credit. A critic is asking questions.',['Investigate and correct it','Defend the catalogue']]
 };
 function event(s){
   if(!s.pending)return null;
   const [title,defaultBody,labels]=events[s.pending],dmg=['theft','flood','fire'].includes(s.pending);
   const artist=s.roster.slice().sort((a,b)=>(s.career[b]?.sales||0)-(s.career[a]?.sales||0))[0];
   const gallery=['Bridge Street Art','Lake Editions','Fox & Vale'][Math.floor(s.day/28)%3];
   const featured=s.wall.find(id=>offered(s,id));
   let body=defaultBody;
   if(s.pending==='poaching')body=gallery+' offered '+names[artist]+' a solo show in exchange for an exclusive contract. Do you want to match the offer?';
   if(s.pending==='controversy')body='An assistant in '+names[artist]+'’s studio says the show catalogue left out their credit. The arts editor wants a comment.';
   if(s.pending==='theft')body=featured==null?'Someone broke the front window and took the office equipment.':'The frame that held '+W[featured][0]+' is empty. A neighbor saw a van outside before dawn.';
   const cost=dmg?(s.insured?75:950):s.pending==='poaching'?450:0;
   const options=labels.map((text,i)=>({id:String(i),label:!i&&dmg?(s.insured?'Use insurance · $75 deductible':s.pending==='theft'?'Pay for recovery · $950':'Repair the damage · $950'):text,disabled:!i&&cost>0&&s.cash<cost}));
   return {id:s.pending,title,body,options,artist}
 }
 function resolve(s,id){
   const e=event(s);if(!e||!e.options.some(o=>o.id===String(id)&&!o.disabled))return '';
   const yes=String(id)==='0';let msg;
   if(e.id==='poaching'){
     const a=e.artist;
     const c=s.career[a]??={sales:0,loyalty:50};
     if(yes){spend(s,'Artist retention',450);c.loyalty=100}
     else c.loyalty-=35;
     if(c.loyalty<40&&s.roster.length>2){
       s.roster=s.roster.filter(k=>k!==a);
       for(const branch of [s,...Object.values(s.branches)])branch.wall=branch.wall.map(w=>w!=null&&!owned(s,w)&&W[w][2]===a?null:w);
       msg=names[a]+' signed with the rival. Their unsold work returned to the studio.';rep(s,-2);ensureSupply(s)
     }else msg=names[a]+' stayed for another show.';
   }else if(e.id==='celebrity'){
     const w=s.wall.find(id=>offered(s,id));
     if(yes&&w!=null&&book(s,'Frankie Vale',w,W[w][1])){s.starSale=true;msg='Frankie Vale bought '+W[w][0]+'.';rep(s,4)}
     else{rep(s,1);msg=yes?'The empty wall made for a short visit.':'Your neighbors enjoyed the open house.'}
   }else if(['theft','fire','flood'].includes(e.id)){
     if(yes){spend(s,'Recovery · '+e.title,s.insured?75:950);msg='The collection is safe.'}
     else{
       const slot=s.wall.findIndex(id=>offered(s,id));
       if(slot>=0){s.damaged.push(s.wall[slot]);s.wall[slot]=null}
       rep(s,-2);msg=slot>=0?'One original is off view until tomorrow.':'The gallery needs time to recover.';
     }
   }else if(e.id==='journalist'){
     const delta=yes?(s.rep>8?4:-1):1;rep(s,delta);msg=yes?(delta>0?'The paper calls the gallery a local institution.':'The columnist questions your pricing.'):'The neighbors appreciate your discretion.';
   }else{
     const c=s.career[e.artist]??={sales:0,loyalty:50};
     c.loyalty=Math.min(100,Math.max(0,c.loyalty+(yes?8:-15)));
     rep(s,yes?3:-5);msg=yes?'The revised credit earns the studio’s trust.':'The controversy spreads to the city papers.'
   }
   s.pending=null;note(s,e.title,msg);return msg
 }
 function goals(s){
   return [['Carry on the gallery','Sell an inherited painting.',s.saleBook.some(x=>owned(s,x.work))],
    ['Settle in','Make a friend in town.',Object.values(s.social).some(q=>q.friendship>.32)],
    ['More room','Rent a larger gallery.',s.expanded||s.capacity>(s.city==='haven'?3:2)],['A second address','Open in Boston or Chicago.',s.regional],
    ['A rising artist','Sell three originals by one artist.',Object.values(s.career).some(c=>c.sales>=3)],
    ['A familiar face on screen','Sell to Frankie Vale.',s.starSale],['Chelsea','Open on West 24th Street in New York.',s.premier],
    ['Art Basel','Win a premier booth.',s.basel],['Art Magazine','Make the Top Five at the weekly review with 78 reputation, 24 sales and 9 artists.',s.topFive]
   ].map(([title,detail,done])=>({title,detail,done:!!done}))
 }
 return {inheritance,owned,roomRent,init,post,spend,book,available,sign,choices,act,cities:citiesView,move,sleep,event,resolve,goals,take,rate,weekly,proceeds,note,ensureSupply,offered,seasons};
})();
