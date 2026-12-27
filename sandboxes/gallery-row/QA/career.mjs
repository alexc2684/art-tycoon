import './mock-only.cjs';
import assert from 'node:assert/strict';
import {Career,validate,storage} from '../World/quarry/career.js';
import {BALANCE,saveKey} from '../World/quarry/rules.js';
import {PEOPLE,WORKS,COLLECTORS,ARTISTS} from '../World/quarry/content.js';
import {opportunities} from '../World/quarry/network.js';
import {Journal} from '../World/quarry/book.js';

const ok=assert.ok;
let checked=0,roundtrips=0;
function verify(label,fn){fn();checked++;console.log('PASS',label)}
const save=g=>{
 const text=g.snapshot(),copy=new Career(999).restore(text);
 assert.equal(copy.snapshot(),text);roundtrips++;
 return copy
};
const customer=(id,seed=1)=>{
 const g=new Career(seed);ok(g.open());
 if(id!=='bob'){g.endVisit();ok(g.startVisit(id))}
 g.greet(id);return g
};
function visit(g,id){
 g.greet(id);
 for(const n of [...g.nodes(id)])g.ask(id,n.id);
 ok(g.studio(id),id+' studio unavailable')
}
function contract(g,id='ruby'){
 visit(g,id);
 for(const n of g.nodes(id))g.ask(id,n.id);
 ok(g.acquire(g.stock(id)[0],'consignment'));ok(g.represent(id));
 ok(!g.represent(id));
}
verify('A blank journal reveals no hidden tastes, and the same topic cannot be farmed',()=>{
 const g=new Career(),book=new Journal(g);
 ok(!book.journal().body.includes('sea.'));
 ok(!book.journal('artists').body.includes('Ruby'));
 ok(g.open());assert.equal(g.s.visit.id,'bob');g.greet('bob');
 ok(!g.ask('bob','rod'));ok(g.ask('bob','need'));
 const before=g.snapshot();for(let i=0;i<60;i++)ok(!g.ask('bob','need'));
 assert.equal(g.snapshot(),before);
 ok(book.entry('bob').body.includes('housewarming'));ok(!g.s.people.bob.budgetKnown);
 ok(g.ask('bob','budget'));ok(g.s.people.bob.budgetKnown)
});
verify('Observation reveals a clue only after arrival, even with a blocked door',()=>{
 const g=new Career();g.open();g.advance(60,false);
 assert.equal(g.s.people.bob.notes.length,0);g.advance(4,true);
 ok(g.s.visit.observed);ok(g.s.people.bob.notes.length);ok(!g.s.people.bob.met);
 ok(g.s.events.some(e=>e.type==='ArtworkViewed'));save(g);
 g.close();g.advance(600);ok(!g.open());ok(!g.s.visit);
});
verify('Different collectors, different pictures, per-person weights and bounded uncertainty',()=>{
 const g=new Career();
 const f=(id,k,roll=.5)=>g.evaluate(id,k,'personal',WORKS[k].price,roll);
 assert.deepEqual(Object.values(BALANCE.weights),[.35,.2,.2,.1,.05,.05,.05]);
 ok(f('bob','boat').score>f('stella','boat').score+.12);
 ok(f('bob','boat').score>f('bob','fruit').score+.22);
 ok(f('stella','boat').weights.standing>f('bob','boat').weights.standing);
 for(const id of COLLECTORS)for(const k of Object.keys(WORKS)){
  const a=f(id,k,0),b=f(id,k,1);
  ok(b.score>=a.score&&b.score-a.score<.03);
  ok(Math.abs(Object.values(a.weights).reduce((x,y)=>x+y)-1)<1e-8);
 }
});
verify('A hard budget ceiling overrides maximum trust and a perfect subject',()=>{
 const g=customer('bob');g.change('bob',{trust:100,affinity:100,respect:100},'test');
 ok(g.reprice('boat',6500));assert.equal(g.recommend('bob','boat','personal').kind,'reject');
 for(const action of ['full','discount','reserve','counter'])ok(!g.negotiate('bob',action));
 ok(!g.settle('bob','boat',6500,'Walk-in'));assert.equal(g.s.cash,BALANCE.startingCash)
});
verify('All six decisions, useful negative reactions and lightweight negotiations',()=>{
 const kinds=new Set();
 for(const [id,k] of [['bob','bay'],['bob','boat'],['stella','bay'],['stella','fruit'],['stella','boat'],['andy','boat']]){
  const g=customer(id),d=g.recommend(id,k,PEOPLE[id].taste.pitch);
  ok(d.note&&d.reason&&!d.reason.includes('{price}'));kinds.add(d.kind);
  const before=g.snapshot();g.recommend(id,k,'technique');assert.equal(g.snapshot(),before);
  if(d.kind==='counter'){
   ok(!g.negotiate(id,'full'));ok(g.negotiate(id,'counter'));
   assert.equal(g.s.ledger.at(-1).amount,d.counter);
   ok(!g.negotiate(id,'counter'));
  }
 }
 assert.deepEqual([...kinds].sort(),['another','buy','counter','hold','later','reject']);
});
verify('Reservations lock against rival buyers, follow the work and expire on schedule',()=>{
 const g=customer('bob');g.recommend('bob','moon','personal');ok(g.negotiate('bob','reserve'));
 ok(g.hang('moon',1));ok(!g.canOffer('moon','andy'));ok(!g.reprice('moon',1));
 const waiting=save(g);waiting.tomorrow();waiting.tomorrow();
 ok(waiting.s.art.moon.reservation);waiting.tomorrow();
 assert.equal(waiting.s.art.moon.reservation,null);assert.equal(waiting.s.art.moon.status,'displayed');
 ok(waiting.canOffer('moon','andy'));save(waiting);
 g.tomorrow();g.open();assert.equal(g.s.visit.id,'bob');
 ok(g.recommend('bob','moon','personal'));ok(g.negotiate('bob','full'));
 ok(!g.s.art.moon.reservation);ok(!g.s.wall.includes('moon'));save(g)
});
verify('Repricing invalidates an outstanding agreement, and moving a work never clones it',()=>{
 const g=customer('bob');g.recommend('bob','boat','personal');
 ok(g.reprice('boat',2400));ok(!g.negotiate('bob','full'));
 for(const n of [-4,0,'25',Infinity,1.05,1000000])ok(!g.reprice('boat',n));
 ok(g.hang('boat',0));ok(g.hang('boat',1));assert.deepEqual(g.s.wall,[null,'boat',null]);
 ok(g.remove(1));ok(!g.remove(1));save(g)
});
verify('Direct purchase, consignment, automated payment and duplicate settlement protection',()=>{
 for(const model of ['consignment','direct']){
  const g=customer('andy');visit(g,'ruby');const before=g.s.cash;
  ok(g.acquire('headland',model));ok(!g.acquire('headland',model));ok(g.hang('headland',1));
  const market=g.s.people.ruby.career.market;
  const f=g.evaluate('sam','fox').factors.standing;
  g.recommend('andy','headland','space');
  const h=save(g),result=h.negotiate('andy','full');ok(result);
  const fee=model==='direct'?0:680;
  assert.equal(result.fee,fee);
  assert.equal(h.s.cash,before+1360-fee-(model==='direct'?WORKS.headland.cost:0));
  assert.equal(h.s.people.ruby.career.earnings,fee||WORKS.headland.cost);
  ok(h.s.people.ruby.career.market>market);
  ok(h.evaluate('sam','fox').factors.standing>f);
  const snapshot=h.snapshot();
  ok(!h.settle('andy','headland',1360,'Walk-in'));ok(!h.negotiate('andy','full'));
  assert.equal(h.snapshot(),snapshot);ok(!h.hang('headland',0));save(h);
 }
});
verify('Studio access, early releases, bounded pricing and two separate dimensions of recognition',()=>{
 const g=new Career();g.greet('kit');ok(!g.studio('kit'));ok(!g.stock('kit').length);
 contract(g);const a=g.s.people.ruby.career;
 const critical=a.critical;
 ok(g.promote('ruby','press'));assert.equal(a.critical,critical+5);ok(!g.promote('ruby','press'));
 const day=a.next;while(g.s.day<day)g.tomorrow();
 ok(g.stock('ruby').includes('cherry'));ok(!g.stock('ruby',true).includes('cherry'));
 g.tomorrow();ok(g.stock('ruby',true).includes('cherry'));
 for(let i=0;i<30;i++)g.tomorrow();
 for(const k of Object.keys(WORKS))ok(g.s.art[k].price<=WORKS[k].price*BALANCE.priceCap+1);
 save(g)
});
verify('Promises have both consequences and repair paths. Warning precedes dismissal',()=>{
 const g=new Career();contract(g);
 ok(g.promise('ruby',true));const o=g.active('ruby').find(o=>o.promise);
 assert.equal(o.kind,'showcase');
 const kept=save(g);ok(kept.hang(o.work,1));ok(!kept.active().some(r=>r.id===o.id));
 const p=g.s.people.ruby,trust=p.trust;
 while(g.s.day<=o.due)g.tomorrow();
 ok(p.trust<trust);ok(p.memory.some(m=>m.type==='CommitmentBroken'));
 for(let n=0;n<30&&!p.career.warning;n++)g.tomorrow();
 ok(p.career.warning&&p.career.contract);
 const repaired=save(g);ok(repaired.promote('ruby','repair'));ok(repaired.s.people.ruby.career.contract);
 for(let n=0;n<4;n++)g.tomorrow();
 ok(!p.career.contract);ok(g.s.events.some(e=>e.type==='RepresentationEnded'));
 save(g)
});
verify('Debt never blocks consignment or a return to positive cash',()=>{
 const g=new Career(33,{startingCash:0});
 for(let n=0;n<7;n++)g.tomorrow();ok(g.s.cash<0);
 visit(g,'ruby');ok(!g.acquire('headland','direct'));ok(g.acquire('headland','consignment'));
 g.open();g.greet('bob');g.ask('bob','need');g.recommend('bob','headland','personal');ok(g.negotiate('bob','full'));
 ok(g.s.cash>0);save(g)
});
verify('All twelve opportunity templates support exactly-once resolution and expiration',()=>{
 for(const kind of Object.keys(opportunities)){
  const g=new Career(),args={from:'bob',artist:'ruby',buyer:'andy',body:'Test'};
  const o=g.create(kind,args);ok(o);ok(!g.create(kind,args));ok(g.resolve(o,true));
  const before=g.snapshot();ok(!g.resolve(o,true));ok(!g.create(kind,args));assert.equal(g.snapshot(),before);
  const other=new Career(),q=other.create(kind,args);ok(other.resolve(q,false));ok(!other.resolve(q,true));
 }
});
verify('Safe restore, backup recovery, storage errors and invalid saves leave state intact',()=>{
 const db=new Map(),access=()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)});
 const g=new Career(),v=storage(g,access);ok(v.save());g.open();ok(v.save());
 const backup=db.get(saveKey+'.backup');db.set(saveKey,'broken');const h=new Career(),vault=storage(h,access);
 assert.match(vault.load(),/Recovered/);assert.equal(h.snapshot(),backup);
 ok(!vault.save());assert.equal(db.get(saveKey),'broken');
 ok(vault.save(true));ok(!storage(h,()=>{throw Error('disabled')}).save());
 const before=h.snapshot();
 for(const change of [s=>s.cash++,s=>s.wall.push('boat'),s=>s.wall[1]='boat',s=>s.people.bob=null,s=>s.version++,s=>delete s.art.bay]){
  const data=JSON.parse(before);change(data);
  assert.throws(()=>h.restore(JSON.stringify(data)));assert.equal(h.snapshot(),before);
 }
});
verify('Numbered print production after sell-through never resurrects an original',()=>{
 const g=customer('bob');visit(g,'ruby');
 for(let n=0;n<26;n++)g.tomorrow();
 for(const k of g.stock('ruby'))ok(g.acquire(k,'consignment'));
 for(const k of g.inventory().filter(k=>g.works[k].artist==='ruby'))ok(g.settle('stella',k,g.s.art[k].price,'Walk-in'));
 for(let n=0;n<10;n++)g.tomorrow();
 const editions=g.stock('ruby');ok(editions.length);ok(editions.every(k=>k.includes('~')));
 for(const k of editions)assert.equal(g.s.art[k.split('~')[0]].status,'sold');
 save(g)
});
verify('A returning collector walks to the held work and never auto-buys a substitute',()=>{
 for(let seed=1;seed<=100;seed++){
  const g=customer('bob',seed);g.s.location='gallery';
  g.advance(3);g.ask('bob','need');g.recommend('bob','moon','personal');
  ok(g.negotiate('bob','reserve'));g.tomorrow();g.open();g.advance(10);
  assert.equal(g.s.visit.held,'moon');assert.equal(g.s.visit.slot,null);
  const h=save(g);h.advance(160);
  ok(!h.s.people.bob.buys.length);ok(h.s.art.moon.reservation);
  ok(g.hang('moon',1));assert.equal(g.s.visit.slot,1);
  ok(new Journal(g).talk('bob').body.includes('pitch:bob:moon:personal'));
  assert.equal(g.recommend('bob','moon','personal').kind,'buy');
  ok(g.negotiate('bob','full'));ok(!g.s.art.moon.reservation);
 }
});
verify('The visitor follows moved artwork and releases the room if the guide is skipped',()=>{
 const g=new Career();g.open();g.advance(5);
 const v=g.s.visit,work=g.s.wall[v.slot],target=(v.slot+1)%3;
 ok(v.observed);ok(g.hang(work,target));assert.equal(v.slot,target);ok(!v.observed);
 ok(g.remove(target));ok(v.slot!==target);ok(!v.observed);
 for(let i=0;i<3;i++)g.remove(i);
 assert.equal(v.slot,null);g.advance(370);
 ok(g.s.events.some(e=>e.type==='VisitorArrived'&&e.id!=='bob'));
});
verify('Bad references in delayed events and offers cannot reach the running simulation',()=>{
 const g=customer('bob');g.ask('bob','need');g.recommend('bob','boat','personal');
 const before=g.snapshot();
 for(const change of [s=>s.scheduled.push({type:'referral',id:'no',due:1}),s=>s.opportunities[0].from='no',
  s=>s.people.bob.deal.work='absent',s=>s.queue.push({id:'no',day:1}),s=>s.ledger.push({amount:0,balance:s.cash,type:'Sale',work:'missing'})]){
  const input=JSON.parse(before);change(input);assert.throws(()=>g.restore(JSON.stringify(input)));assert.equal(g.snapshot(),before)
 }
});
verify('An impossible request is never generated when an artist has only disliked works left',()=>{
 const g=new Career(12);visit(g,'may');
 for(const k of ['yellow','lamps']){g.acquire(k,'consignment');g.settle('andy',k,g.s.art[k].price,'Walk-in')}
 g.schedule('referral','andy','bob','may');g.tomorrow();g.tomorrow();
 ok(!g.active().some(o=>o.kind==='artist'&&o.buyer==='bob'&&o.artist==='may'));
});
verify('An exhibition promise requires the promised work to be hung, even across a reload',()=>{
 const g=customer('bob');contract(g);ok(g.promise('ruby',true));
 const find=h=>h.s.opportunities.find(o=>o.promise&&o.action==='show');
 const o=find(g);assert.equal(o.work,'moon');ok(!g.s.wall.includes(o.work));
 const h=save(g),q=find(h);
 ok(h.hang('fox',1));assert.equal(q.status,'active');
 ok(h.hang(q.work,1));assert.equal(q.status,'completed');
 const trust=h.s.people.ruby.trust;ok(h.remove(1));ok(h.hang(q.work,1));
 assert.equal(h.s.people.ruby.trust,trust);
 assert.equal(h.s.events.filter(e=>e.type==='CommitmentFulfilled'&&e.request===q.id).length,1);
 const offer=g.recommend('bob',o.work,'personal');
 ok(new Journal(g).offer('bob',offer).body.includes('break your promise'));
 ok(g.negotiate('bob','full'));assert.equal(o.status,'expired');
 ok(g.s.people.ruby.memory.some(m=>m.type==='CommitmentBroken'));
 ok(!g.s.events.some(e=>e.type==='CommitmentFulfilled'&&e.request===o.id));
 save(g);save(h)
});
verify('Only a public feature fulfills a promotion request. A private repair leaves it open',()=>{
 const g=new Career();contract(g);ok(g.promise('ruby',false));
 const o=g.create('direction',{from:'ruby',artist:'ruby',body:'Feature my work.',promise:true});
 const f=g.create('favor',{from:'bob',artist:'ruby',body:'Tell the town about Ruby.'});
 g.satisfaction('ruby',-35);
 const a=g.s.people.ruby.career,market=a.market,critical=a.critical;
 ok(g.promote('ruby','repair'));ok(!a.lastPromo);ok(g.s.events.some(e=>e.type==='RelationshipRepaired'));
 assert.equal(o.status,'active');assert.equal(f.status,'active');assert.equal(market,a.market);assert.equal(critical,a.critical);
 for(const method of ['window','press']){
  const h=save(g);ok(!h.promote('ruby',method));h.tomorrow();ok(h.promote('ruby',method));
  for(const request of [o,f])assert.equal(h.s.opportunities.find(x=>x.id===request.id).status,'completed');
  assert.equal(h.s.events.filter(e=>e.type==='CommitmentFulfilled'&&e.request===o.id).length,1);
  save(h)
 }
});
verify('A counteroffer cannot turn into a full price sale by putting it on hold',()=>{
 const g=customer('andy'),offer=g.recommend('andy','boat','space');
 assert.equal(offer.kind,'counter');ok(!g.negotiate('andy','full'));
 ok(!new Journal(g).offer('andy',offer).body.includes('deal:andy:reserve'));
 ok(!g.negotiate('andy','reserve'));ok(!g.s.art.boat.reservation);
 const h=save(g);ok(h.negotiate('andy','counter'));assert.equal(h.s.ledger.at(-1).amount,offer.counter)
});
verify('An introduction, studio, series and price request each respond only to matching events',()=>{
 const g=new Career();
 const make=(kind,details={})=>g.create(kind,{from:'ruby',artist:'ruby',promise:true,body:'Request',...details});
 const intro=make('introduce',{buyer:'andy'}),studio=make('introduction'),series=make('series'),price=make('pricing');
 const meeting=make('referral',{buyer:'andy'});
 g.greet('bob');ok(!g.introduce('ruby','bob'));assert.equal(intro.status,'active');assert.equal(meeting.status,'active');
 g.greet('andy');assert.equal(meeting.status,'completed');ok(g.introduce('ruby','andy'));ok(!g.introduce('ruby','andy'));
 assert.equal(intro.status,'completed');assert.equal(studio.status,'active');visit(g,'ruby');assert.equal(studio.status,'completed');
 ok(g.acquire('headland','consignment'));assert.equal(series.status,'active');
 const h=save(g);ok(h.settle('andy','headland',1200,'Recommendation'));
 assert.equal(h.s.opportunities.find(o=>o.id===price.id).status,'expired');
 ok(g.settle('andy','headland',1360,'Recommendation'));assert.equal(series.status,'completed');assert.equal(price.status,'completed');
 save(g)
});
verify('Only new works earn window credit and only visitors generate exhibition exposure',()=>{
 const g=new Career();g.greet('ruby');ok(g.studio('ruby'));
 ok(g.promote('ruby','window'));const after=g.s.people.ruby.career.market;
 let h=save(g);
 for(let i=0;i<12;i++){
  h.tomorrow();ok(!h.promote('ruby','window'));ok(!h.canRepresent('ruby'));
 }
 assert.equal(h.s.people.ruby.career.market,after);
 ok(h.hang('boat',1));ok(!h.promote('ruby','window'));
 ok(h.hang('moon',1));ok(h.promote('ruby','window'));ok(h.s.art.moon.featuredDay);
 h=save(h);h.tomorrow();ok(!h.promote('ruby','window'));
 const visits=new Career();visits.remove(0);visits.remove(1);
 const ruby=visits.s.people.ruby,baseline=ruby.career.market;
 for(let i=0;i<3;i++){
  ok(visits.open());visits.advance(5);visits.tomorrow()
 }
 assert.equal(ruby.viewDays,3);assert.equal(ruby.career.market,baseline+1);
 save(visits)
});
let chains=0,offers=0,walkIns=0;
verify('Reproducible multi-day runs with different referral timing, studio inventory and demand',()=>{
 for(let seed=1;seed<=100;seed++){
  let g=new Career(seed);
  g.open();g.advance(5);g.greet('bob');g.ask('bob','need');g.ask('bob','taste');
  const d=g.recommend('bob','boat','personal');assert.equal(d.kind,'buy');
  ok(g.negotiate('bob','full'));g=save(g);g.tomorrow();
  visit(g,'ruby');ok(g.acquire('headland','consignment'));ok(g.hang('headland',2));
  if(!g.s.queue.length)g.tomorrow();
  const id=g.s.queue[0]?.id;ok(id);g.open();g.advance(4);g.greet(id);
  const op=g.active().find(o=>o.kind==='artist'&&o.buyer===id);
  if(op){
   const proposal=g.recommend(id,'headland',PEOPLE[id].taste.pitch);
   if(proposal.kind==='buy'||proposal.kind==='counter'){
    ok(g.negotiate(id,proposal.kind==='buy'?'full':'counter'));ok(op.status==='completed');chains++;
   }
  }
  if(g.s.visit)g.endVisit();
  for(let day=0;day<8;day++){
   g=save(g);g.open();
   for(let j=0;j<10;j++){
    g.advance(50);
    if(g.s.visit&&g.s.visit.observed){
     const who=g.s.visit.id;g.greet(who);
     const choices=g.inventory().filter(k=>g.canOffer(k,who));if(!choices.length)continue;
     const x=g.pick(choices);
     const offer=g.recommend(who,x,g.pick(['story','market','space','emotion','personal','technique']));
     offers++;if(offer.kind==='buy')g.negotiate(who,'full');
     else if(offer.kind==='counter')g.negotiate(who,'counter');
     else if(offer.kind==='hold')g.negotiate(who,'reserve');
    }
   }
   if(day%2===0){
    const artist=ARTISTS[day/2];visit(g,artist);
    const k=g.stock(artist)[0];if(k){g.acquire(k,'consignment');g.hang(k,day%3)}
   }
   g.tomorrow();validate(g.s,g.works);
  }
  walkIns+=COLLECTORS.flatMap(id=>g.s.people[id].buys).filter(b=>b.source==='Walk-in').length;
 }
 assert.equal(chains,100);ok(walkIns>0)
});
console.log(checked+' career scenarios, '+chains+' independent referral chains, '+offers+' recommendations, '+walkIns+' walk-in purchases and '+roundtrips+' exact save round trips passed.');
