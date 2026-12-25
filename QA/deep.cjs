
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const dir='Content/Gallery/';
const code=['cast','ensemble','voices','neighbors','block','sim','cameos','backstories','negotiation','encounters','conversation'].map(f=>fs.readFileSync(dir+f+'.js','utf8')).join('\n');
vm.runInNewContext(code+`
assert.equal(artists.length,24);
assert.equal(people.length,28);
assert.equal(works.length,96);
assert.equal(asks.length,people.length);
assert.equal(new Set(works.map(w=>w.name)).size,96);
for(let i=0;i<24;i++){
 assert.equal(works[firstWork(i)].a,i);assert.equal(works[seriesStart(i)].a,i);
 assert.equal(works[firstWork(i)+1].a,i);assert.equal(works[seriesStart(i)+1].a,i);
 assert(people[i].likes.some(a=>works.some(w=>w.a===a&&w.price<=people[i].cap)));
}
const base=(mode=1)=>startGame(mode,'Gallery',[0,2,4,6,1]);
assert.throws(()=>startGame(0,'Invalid',[0,0,1,2,3]));
for(let i=0;i<4;i++){
 let g=base(i);for(let j=0;j<12;j++){choose(g,1);settle(g);if(g.state==='bankrupt')break;nextMonth(g)}
 assert.equal(g.state,i===3?'playing':'bankrupt');
}
let g=base();switchDoor(g);listen(g,0);pitch(g,0,0,2);assert(g.contacts[0].lost);
for(let k=0;k<99;k++){g.until=0;g.visitors=[];arrive(g);assert(!g.visitors.some(v=>v.id===0))}
assert(attend(g));assert(!attend(g));assert(!g.open);
for(let i=4;i<24;i++)assert(signArtist(g,i,true));assert.equal(unlocked(g).length,48);
leaveVenue(g);
artists.forEach((a,i)=>{for(let j=0;j<2;j++){
 const id=firstWork(i)+j;assert(recordSale(g,id,works[id].price,'test',true));
 assert(!recordSale(g,id,works[id].price,'test',true));
}});
assert.equal(unlocked(g).length,48);
for(const w of unlocked(g))assert(recordSale(g,w.id,w.price,'test',true));
assert.equal(g.sold,96);assert.equal(unlocked(g).length,0);assert(g.wall.every(id=>id===null));
let m=base();reputation(m,72);assert.equal(m.inbox.length,4);assert(signArtist(m,5,false));assert(!signArtist(m,5,false));
order(m,'advisor');let msg=m.inbox[0];assert(mailSale(m,msg));assert(!mailSale(m,msg));
let x=base();hire(x,0);hire(x,1);assert.equal(bill(x),7800);x.leaving.push(0);choose(x,0);settle(x);assert.equal(x.cash,9800);nextMonth(x);assert.equal(bill(x),6400);
let z=base(2);for(let i=0;i<30;i++)advanceDay(z);assert.equal(z.state,'decision');choose(z,0);assert.equal(z.state,'report');assert.equal(z.cash,4300);
let all=0;
for(let i=0;i<4096;i++){
 let h=base(1);for(let j=0;j<12;j++){if(!choose(h,(i>>j)&1))assert(choose(h,1));settle(h);if(h.state==='bankrupt')break;nextMonth(h)}
 if(h.state==='bankrupt')all++;
}
assert.equal(all,4096);
console.log('OK all 4 budgets, 4096 no-sale runs, mail safety, payroll, lost contact, every original, fair exclusivity, automatic rollover.');
`,{assert,console})
