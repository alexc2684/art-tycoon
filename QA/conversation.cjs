const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['cast','ensemble','voices','neighbors','block','sim','cameos','backstories','negotiation','encounters','conversation','campaign','deals-ui'].map(f=>fs.readFileSync('Content/Gallery/'+f+'.js','utf8')).join('\n');
function check(){
 function actions(html){
  return Array.from(html.matchAll(/data-act="([^"]+)"/g),m=>m[1]);
 }
 const base=()=>startGame(1,'Testing',[0,2,4,6,1]);
 const restore=s=>loadCampaign(JSON.parse(JSON.stringify(s)));
 const firstBids=new Set(),holds=new Set();
 for(let i=0;i<people.length;i++){
  let s=base();
  for(let turn=0;turn<3;turn++){
     s.visitors=[];const v=plannedVisit(s,i,0,true);
     const assigned={...v,focus:0,bid:2700,occurrence:1};
     const offer=introFor(s,{...assigned,kind:'offer'}),hold=introFor(s,{...assigned,kind:'hold'});
     assert(offer.includes('$2,700')&&offer.includes(works[0].name)&&!offer.includes('@'));
     assert(/two days/i.test(hold)&&hold.includes(works[0].name));
     firstBids.add(offer);holds.add(hold);
     assert(memoryLine(s,{...assigned,revisit:true,prev:{status:'sold',work:0}}).includes(works[0].name));
     s=restore(s);s.month++;
   }
 }
 assert.equal(firstBids.size,people.length);assert.equal(holds.size,people.length);
 const g=base();reputation(g,12);const m=g.inbox[0];
 assert(mailIntro(g,m).includes('Bay Ridge'));
 assert(counterArtist(g,m,150,50));assert(m.answer.includes('lift'));assert(counterArtist(g,m,500,60));assert(closeDeal(g,m));
 const old=base();switchDoor(old);delete old.arrivals;delete old.contracts;delete old.followups;
 old.contacts[0].note='saved note';
 old.visitors=[{id:0,ttl:5,place:0,heard:true,topic:'art'}];
 const read=restore(old);assert.equal(read.visitors[0].kind,'browse');assert.equal(read.contacts[0].note,'saved note');
 assert.equal(studioRate(read,4),50);
 // Render both transaction panels with a save that already had personal replies.
 const game=base();
 game.stories={a7:{at:1,heard:[0]},v10:{at:22,heard:[1]}};
 game.joins=[7];send(game,{type:'artist',a:7});
 game.roster.push(8);game.wall[2]=33;
 game.visitors=[{id:10,serial:22,kind:'hold',focus:33,bid:2275,ttl:3,occurrence:1}];
 globalThis.s=restore(game);
 const eve=mailEntry(s.inbox[0]);
 assert.match(eve,/Eve Pike/);
 assert.deepEqual(actions(eve),['accept:1','counter:1','decline:1']);
 specificVisit(10,s.visitors[0],people[10]);
 assert.equal(panel.title,'Ethan Liang');
 assert.match(panel.body,/After the Last Train/);
 assert.deepEqual(actions(panel.body),['hold:10','dismiss','pass:10']);
 assert.doesNotMatch(eve+panel.body,/asideTalk|asideReply|Why paint the empty room|Which table gets the view/);
 console.log('Passed 28 first bids, 28 holds, return lines, saved notes, counteroffers and streamlined mail and reservation screens.');
}
const panel={};
vm.runInNewContext(code+'\n;('+check.toString()+')()',{
 assert,console,panel,esc:String,headshot:Number,portrait:Number,
 icon:()=>'',face:()=>'',img:()=>'',observations:()=>'',dis:()=>'',
 btn:(act,txt)=>`<button data-act="${act}">${txt}</button>`,pair:(a,b)=>a+' '+b,
 modal:(label,title,body)=>Object.assign(panel,{title,body})
});
