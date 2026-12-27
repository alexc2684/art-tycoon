import './mock-only.cjs';
// Verify the authored catalog, then traverse every branch using the same
// simulation the browser uses. No hidden stats or inventory are set by hand.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ARTISTS,COLLECTORS,EDGES,PEOPLE,PLAYER,RESPONSES,WORKS} from '../World/quarry/content.js';
import source from '../World/quarry/cast.json' with {type:'json'};
import {Career} from '../World/quarry/career.js';
import {LOCATIONS,PITCH} from '../World/quarry/rules.js';

const all=[...COLLECTORS,...ARTISTS];
const works=Object.values(WORKS);
const unique=(a,context)=>assert.equal(new Set(a).size,a.length,context);
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
const text=s=>typeof s==='string'&&s.trim().length>0;
const words=a=>Array.isArray(a)&&a.length&&a.every(text);
const sim=new Career();
assert.deepEqual(sim.s.wall,['bay','fruit','boat']);
assert.deepEqual(PLAYER,source.you);
for(const [key,draft] of Object.entries(source)){
 if(draft.role==='Player')continue;
 assert.equal(PEOPLE[key].name,draft.name);
 assert.equal(PEOPLE[key].history,draft.history);
 assert.equal(PEOPLE[key].role,draft.role==='Neighbor'?'neighbor':'collector');
}
assert.equal(Object.keys(PEOPLE).length,all.length);
assert(ARTISTS.length>=3&&ARTISTS.length<=5);
assert(COLLECTORS.length>=8&&COLLECTORS.length<=12);
assert(works.length>=25&&works.length<=40);
unique(all,'character IDs');
unique(works.map(w=>w.title),'titles');
unique(works.map(w=>w.asset),'art filenames');
const images=[];
for(const w of works){
 assert.equal(WORKS[w.id],w);
 assert(ARTISTS.includes(w.artist));
 for(const key of ['title','description','medium','size','style','tone'])assert(text(w[key]),w.id+' '+key);
 for(const key of ['subjects','colors','tags'])assert(words(w[key]),w.id+' '+key);
 assert(w.subjects.every(s=>unit(w.weights[s])));
 assert(unit(w.abstraction)&&unit(w.complexity));
 assert(Number.isInteger(w.year)&&Number.isInteger(w.release));
 assert(Number.isInteger(w.price)&&w.price>0&&Number.isInteger(w.cost)&&w.cost>=0&&w.cost<w.price);
 assert.equal(w.release<0,w.cost===0);
 const bytes=readFileSync(new URL('../Content/Gallery/art/'+w.asset+'.webp',import.meta.url));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
 images.push(createHash('sha256').update(bytes).digest('hex'));
}
unique(images,'unique encoded images');
for(const [id,asset,price] of [['bay','cove-window',3400],['fruit','cove-fruit',3200],['boat','cove-boat',2800]]){
 assert.equal(WORKS[id].asset,asset);assert.equal(WORKS[id].price,price);
}
for(const {from,to,type,strength} of EDGES){
 assert(from!==to&&all.includes(from)&&all.includes(to)&&unit(strength)&&text(type));
}
unique(EDGES.map(e=>[e.from,e.to].sort().join('/')),'undirected edges');
for(const id of all){
 const p=PEOPLE[id];
 assert.equal(p.id,id);
 for(const k of ['name','job','history','goal','hello','returning'])assert(text(p[k]),id+' '+k);
 assert(words(p.interests)&&words(p.traits));
 assert(p.schedule.some(([,place])=>place));
 for(const [i,[hour,place]] of p.schedule.entries()){
  assert(Number.isInteger(hour)&&hour>=0&&hour<=24);
  assert(!i||hour>p.schedule[i-1][0]);
  assert(place===null||Object.hasOwn(LOCATIONS,place));
 }
 unique(p.dialogue.map(n=>n.id),id+' topic IDs');
 for(const n of p.dialogue){
  assert([n.id,n.ask,n.say,n.reveal].every(text));
  assert(Number.isInteger(n.trust)&&Number.isInteger(n.affinity));
  assert(!n.requires.node||p.dialogue.some(x=>x.id===n.requires.node));
 }
 if(p.career){
  const c=p.career;
  for(const k of ['technical','originality','consistency','ambition','productivity','market','critical','need','reliability','freedom','commercial','confidence','loyalty','sensitivity','risk']){
   assert(unit(c[k]/100),id+' '+k);
  }
  assert(p.schedule.some(([,place])=>place===p.studio));
  const stock=works.filter(w=>w.artist===id);
  assert(stock.filter(w=>w.release===0).length>=2);
  const planned=stock.filter(w=>w.release>0).map(w=>w.release).sort((a,b)=>a-b);
  assert(planned.length>0);
  assert.deepEqual(planned,planned.map((_,i)=>i+1));
 }else{
  const t=p.taste;
  for(const k of ['styles','subjects','dislikes','media','colors','tones'])assert(words(t[k]),id+' '+k);
  for(const k of ['sensitivity','openness','impulse','reputation','reliance'])assert(unit(t[k]),id+' '+k);
  assert(t.budget[0]>0&&t.budget[1]>t.budget[0]&&Object.hasOwn(PITCH,t.pitch));
  assert(works.filter(w=>w.release<=0&&w.price<=t.budget[1]).length>=2);
  assert(sim.friends(id).some(f=>COLLECTORS.includes(f.id)));
  assert(sim.friends(id).some(f=>ARTISTS.includes(f.id)));
  for(const key of ['buy','reject','decline','another','later','hold','counter','over','interest','thanks'])assert(text(RESPONSES[id][key]));
  assert.equal(RESPONSES[id].counter.split('{price}').length,2);
 }
}
unique(Object.values(RESPONSES).flatMap(o=>Object.values(o)),'distinct spoken reactions');

let checked=0;
for(const id of COLLECTORS){
 for(const w of works){
  for(const pitch of ['',...Object.keys(PITCH)]){
   const limit=PEOPLE[id].taste.budget[1];
   const f=sim.evaluate(id,w.id,pitch);
   assert(unit(f.score)&&Object.values(f.factors).every(unit));
   assert(Math.abs(Object.values(f.weights).reduce((a,b)=>a+b,0)-1)<1e-9);
   assert.equal(f.affordable,w.price<=limit);
   assert.equal(sim.evaluate(id,w.id,pitch,limit+1).affordable,false);
   checked++;
  }
 }
}
assert(sim.evaluate('bob','boat','personal').score>sim.evaluate('bob','ridge','personal').score);
assert(sim.evaluate('ethan','ridge','emotion').score>sim.evaluate('ethan','boat','emotion').score);
assert(sim.evaluate('andy','air').dislike);
assert(sim.evaluate('julia','neon','story').score>sim.evaluate('julia','cardinal','story').score);

const speak=(g,id)=>{
 if(!g.place(id))return;
 if(!g.s.people[id].met)assert.equal(g.greet(id),PEOPLE[id].hello);
 for(let n;(n=g.nodes(id)[0]);){
  assert.equal(g.ask(id,n.id),n.say,id+' '+n.id);
  assert(g.s.people[id].notes.includes(n.reveal));
  const state=g.snapshot();
  assert.equal(g.ask(id,n.id),false);
  assert.equal(g.snapshot(),state,'Repeated topic changed state');
 }
};
const buy={bob:'boat',stella:'platform',ethan:'ridge',andy:'fruit',julia:'neon',sam:'fox',nia:'lamps',teo:'yellow'};
let topics=0;
for(const id of all){
 let g=new Career();
 const k=buy[id],artist=WORKS[k]?.artist;
 for(let day=1;day<=8;day++){
  while(g.s.minute<g.s.rules.night*60){
   if(artist&&WORKS[k].release===0&&!g.s.art[k].source&&g.place(artist)){
    speak(g,artist);
    assert(g.studio(artist));assert(g.acquire(k,'consignment'));
   }
   speak(g,id);
   if(k&&g.s.art[k].source&&!g.s.people[id].buys.length&&g.s.people[id].met&&g.s.minute>=12*60&&g.s.minute<13*60){
    assert(g.open());
    if(g.s.visit?.id!==id){
     if(g.s.visit)g.endVisit();
     assert(g.startVisit(id));
    }
    g.advance(5);
    const deal=g.recommend(id,k,PEOPLE[id].taste.pitch);
    if(deal.kind==='hold')assert(g.negotiate(id,'reserve'));
    else assert(g.negotiate(id,deal.kind==='counter'?'counter':'full'),id+' '+deal.kind);
    g.close();
   }
   g.advance(Math.min(60-g.s.minute%60,60));
  }
  g.tomorrow();
  g=new Career().restore(g.snapshot());
 }
 if(k)assert.equal(g.s.people[id].buys[0]?.work,k,id+' sale');
 const done=Object.keys(g.s.people[id].talked);
 assert.deepEqual(done.sort(),PEOPLE[id].dialogue.map(n=>n.id).sort(),id+' unreachable topics');
 topics+=done.length;
}
console.log(all.length+' characters, '+EDGES.length+' relationships, '+works.length+' unique artworks, '+checked+' pitch evaluations, '+topics+' dialogue topics with repeat protection and '+COLLECTORS.length+' distinct buyer sales passed.');
