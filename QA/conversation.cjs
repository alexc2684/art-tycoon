const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['cast','ensemble','voices','sim','cameos','backstories','negotiation','encounters','conversation','campaign'].map(f=>fs.readFileSync('Content/Gallery/'+f+'.js','utf8')).join('\n');
function check(){
 const base=()=>startGame(1,'Testing',[0,2,4,6,1]);
 const restore=s=>loadCampaign(JSON.parse(JSON.stringify(s)));
 const firstBids=new Set(),holds=new Set(),stories=new Set();
 for(const [role,cast] of [['a',artists],['v',people],['b',whoBuys]]){
  for(let i=0;i<cast.length;i++){
   const key=role+i;let s=base();
   for(let turn=0;turn<(role==='b'?2:3);turn++){
    if(role==='v'){
     s.visitors=[];const v=plannedVisit(s,i,0,true);
     const assigned={...v,focus:0,bid:2700,occurrence:1};
     const offer=introFor(s,{...assigned,kind:'offer'}),hold=introFor(s,{...assigned,kind:'hold'});
     assert(offer.includes('$2,700')&&offer.includes(works[0].name)&&!offer.includes('@'));
     assert(/two days/i.test(hold)&&hold.includes(works[0].name));
     firstBids.add(offer);holds.add(hold);
     assert(memoryLine(s,{...assigned,revisit:true,prev:{status:'sold',work:0}}).includes(works[0].name));
    }
    if(role==='b'&&turn)s.dealHistory={[key]:{status:'signed'}};
    const t=lineChoices(s,key),topic=t.available.at(-1);
    assert(t.questions[topic]&&t.lines[topic],key);
    assert(!stories.has(t.lines[topic]),key+' reused a line');
    stories.add(t.lines[topic]);
    assert(tellStory(s,key,topic));assert(!tellStory(s,key,topic));
    assert(!tellStory(s,key,t.available[0]));assert.equal(s.cash,18000);
    s=restore(s);assert.equal(lineChoices(s,key).used,topic);s.month++;
   }
   if(role==='v'){s.visitors=[];plannedVisit(s,i,0);assert.equal(s.rep,1)}
   assert.equal(lineChoices(s,key).available.length,0);
  }
 }
 assert.equal(stories.size,156);assert.equal(firstBids.size,24);assert.equal(holds.size,24);
 const g=base();reputation(g,12);const m=g.inbox[0];
 assert(mailIntro(g,m).includes('Bay Ridge'));assert(tellStory(g,'a4',0));
 assert(counterArtist(g,m,150,50));assert(m.answer.includes('lift'));assert(counterArtist(g,m,500,60));assert(closeDeal(g,m));
 const old=base();switchDoor(old);delete old.stories;delete old.arrivals;delete old.contracts;delete old.followups;
 old.visitors=[{id:0,ttl:5,place:0,heard:true,topic:'art'}];
 const read=restore(old);assert.equal(read.visitors[0].kind,'browse');assert(tellStory(read,'v0',1));
 assert.equal(studioRate(read,4),50);assert.equal(lineChoices(restore(read),'v0').used,1);
 console.log('Passed 156 character exchanges, saved follow-ups, 24 bids, 24 holds, Dalia’s terms and an older save.');
}
vm.runInNewContext(code+'\n;('+check.toString()+')()',{assert,console});
