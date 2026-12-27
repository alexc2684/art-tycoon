import '../sandboxes/gallery-row/QA/mock-only.cjs';
// No network. Check recorded real-provider outcomes against the current
// campaign and rendered journal. Never count these replays as new calls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Career} from '../sandboxes/gallery-row/World/quarry/career.js';
import {Journal,choosePage,esc} from '../sandboxes/gallery-row/World/quarry/book.js';
import {beginConversation,prepareTurn} from '../sandboxes/gallery-row/World/quarry/conversation.js';
import {PEOPLE,ARTISTS} from '../sandboxes/gallery-row/World/quarry/content.js';
const sources=process.argv.slice(2),attempts=[],requests=new Set(),cast=new Map(),runs=[];
assert(sources.length);
function campaign(g){
 const s=JSON.parse(g.snapshot());
 for(const p of Object.values(s.people))if(p.conversation){
  const c=p.conversation;
  delete c.last;delete c.attempts;delete c.source;
  c.history.forEach(h=>delete h.reply);
 }
 return s
}
const median=rows=>{
 const a=rows.map(e=>e.elapsed).toSorted((x,y)=>x-y),i=Math.floor(a.length/2);
 return a.length?(a[i]+a[a.length-1-i])/2:null
};
for(const path of sources){
 const log=JSON.parse(readFileSync(path,'utf8'));
 assert.equal(log.mode,'game deadlines','Exclude extended diagnostic runs.');
 const original=log.exchanges;
 const done=original.filter(x=>x.accepted);
 runs.push({path,digest:log.digest,total:original.length,delivered:done.length,median:median(original)});
 for(const id of Object.keys(PEOPLE)){
  const g=new Career(20261226),artist=ARTISTS.includes(id);
  function outdoors(){
   const h=PEOPLE[id].schedule.find(v=>v[1])?.[0]||8;
   g.advance(Math.max(0,h*60-g.s.minute));
   g.s.location=['insurance','cafe'].includes(g.place(id))?g.place(id):null
  }
  if(artist)outdoors();else{
   g.s.location='gallery';assert(g.open());
   if(g.s.visit.id!==id){g.endVisit();assert(g.startVisit(id))}
   g.advance(3)
  }
  beginConversation(g,id,true);
  const rows=original.filter(x=>x.id===id);assert(rows.length);
  if(rows[0].day===2){
   prepareTurn(g,'ask:'+id+':'+(artist?'practice':'need')).commit();
   g.tomorrow();outdoors();beginConversation(g,id,true)
  }
  const written=new Career(1).restore(g.snapshot());
  for(const r of rows){
   const key=r.topic;
   const route=key==='pitch'?'pitch:bob:boat:personal':'typed:'+id;
   const text=key==='pressure'?'Hurry up!':key==='pitch'?'I think they’d spot that sail from across the room.':
    id==='bob'&&key==='need'?'It’s $2,800. Where would you hang it?':id==='bob'&&key==='taste'?'What would they recognize from home?':PEOPLE[id].dialogue.find(n=>n.id===key).ask;
   const ticket=prepareTurn(g,route,text);
   assert.equal(ticket.packet.topic,key);
   assert.equal(ticket.packet.day,r.day);
   assert.equal(ticket.packet.final,r.final);
   if(r.accepted){
    assert(r.requestId&&r.usage.output_tokens&&r.generated&&!requests.has(r.requestId));
    requests.add(r.requestId);
    cast.set(id,(cast.get(id)||0)+1)
   }
   assert(ticket.reserveLive());
   const result=ticket.commit({fallback:!r.accepted,line:r.generated,reason:r.reason});
   prepareTurn(written,route,text).commit();
   assert.equal(result.conversation.turns,r.turn);
   assert.equal(result.conversation.source,r.source);
   const screen=new Journal(g).completedTurn(result);
   assert(screen.body.includes(esc(result.conversation.last)));
   assert(screen.body.includes('data-source="'+r.source+'"'));
   if(key==='pitch'){
    for(const game of [g,written]){
     choosePage(new Journal(game),'deal:bob:full');
     assert.equal(game.s.cash,4050);game.tomorrow();
    }
   }
   assert.deepEqual(campaign(g),campaign(written));
   assert.equal(new Career().restore(g.snapshot()).snapshot(),g.snapshot());
   attempts.push(r);
  }
 }
}
const usage=type=>attempts.reduce((n,x)=>n+(x.usage?.[type]||0),0);
console.log(JSON.stringify({replayOnly:true,html:createHash('sha256').update(readFileSync(new URL('../sandboxes/gallery-row/dist/Gallery-Row-3D.html',import.meta.url))).digest('hex'),runs,attempts:attempts.length,accepted:requests.size,perCharacter:Object.fromEntries(cast),medianAll:median(attempts),medianDelivered:median(attempts.filter(x=>x.accepted)),max:Math.max(...attempts.map(x=>x.elapsed)),fallbacks:attempts.filter(x=>!x.accepted).reduce((a,x)=>({...a,[x.reason]:(a[x.reason]||0)+1}),{}),input:usage('input_tokens'),output:usage('output_tokens')},null,2));
