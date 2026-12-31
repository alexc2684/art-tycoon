import './mock-only.cjs';
// Run against the source and, optionally, the actual reconciled night bundle.
// Only the game rules and the pub's table loop are evaluated. No user data,
// browser globals, cloud client, credentials or network are available.
import './perception.mjs';
import './overheard.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import hosted from './night-fixture.cjs';
import profiles from '../World/quarry/voices.json' with {type:'json'};
import {Career} from '../World/quarry/career.js';
import {beginConversation,prepareTurn,suggestions} from '../World/quarry/conversation.js';
import {PEOPLE} from '../World/quarry/content.js';
import * as awareness from '../World/quarry/awareness.js';
import {visibleDetail,artistComment} from '../World/quarry/art-details.js';
import service from '../server/dialogue-service.cjs';

function exercise({Career,beginConversation,prepareTurn,suggestions,PEOPLE,awareness,Chatter}){
 const get=(id,minute=720,location='insurance')=>{
  const g=new Career(1708);g.s.minute=minute;g.s.location=location;
  beginConversation(g,id);return g
 };
 const query=(g,id,msg)=>prepareTurn(g,'typed:'+id,msg);
 const ask=(g,id,msg)=>query(g,id,msg).commit().conversation.last;
 const game=get('kit');
 const ids=Object.keys(PEOPLE),works=Object.values(game.works);
 assert.equal(ids.length,Chatter?13:12);assert.equal(works.length,Chatter?33:32);
 for(const w of works){
  assert(artistComment(w)&&visibleDetail(w),w.id);assert.equal(visibleDetail(w.id+'~2'),visibleDetail(w));
 }
 for(const id of ids){
  const g=get(id,Chatter?1150:720,Chatter?'tavern':null);
  const t=query(g,id,'Hello.');
  assert(t.packet?.context);assert.equal(t.packet.context.time,Chatter?'7:10 pm':'12:00 pm');
  service.validate({...t.packet,session:'00000000000000000000000000000000'});
  if(Chatter)assert.equal(t.packet.scene,'tavern');
 }
 const sample=game.view().people.kit.sample;
 assert.equal(sample.title,'Last Bus Home');
 const packet=query(game,'kit','Hello.').packet;
 assert.match(packet.work,/Last Bus Home/);assert.match(packet.context.detail,/umbrella/);
 assert(!JSON.stringify(packet).includes('First Train'));
 const before=game.snapshot(),t=query(game,'kit','What are you showing me?');
 assert.equal(t.packet,null);assert.equal(game.snapshot(),before);
 assert.match(t.commit().conversation.last,/Last Bus Home.*umbrella/);assert.equal(t.commit(),null);
 const finish=prepareTurn(game,'ask:kit:practice');assert(finish.commit().conversation.done);
 assert(game.studio('kit'));assert.equal(query(game,'kit','What about this one?'),null);
 const town={actors:new Map(),g:{place:'insurance'},time:0};
 awareness.bind(game,town);
 for(const id of ['ridge','platform','neon']){
  awareness.select(game,'kit',id);
  const scene=awareness.scene(game,'kit',PEOPLE);
  assert.equal(scene.work.id,id);assert(awareness.answer(scene,'What is this one called?',PEOPLE).reply.includes(scene.work.title));
  assert.equal(game.s.people.kit.conversation.turns,2)
 }
 awareness.leave(game);assert.equal(awareness.scene(game,'kit',PEOPLE).work.id,'neon');
 const restored=new Career().restore(game.snapshot());
 assert.equal(restored.s.people.kit.conversation.last,game.s.people.kit.conversation.last);
 const noWork=get('kit',720,'insurance');
 noWork.s.people.kit.career.made.forEach(k=>noWork.s.art[k].publicDay=20);
 const clarify=query(noWork,'kit','What are you showing me?');
 assert(clarify.commit().clarification);assert.equal(noWork.s.people.kit.conversation.turns,0);
 const b=new Career(6);b.s.location='gallery';b.s.minute=540;b.open();
 awareness.bind(b,{actors:new Map(),arrived:true});
 for(let i=0;i<44;i++){b.visitTick(true);awareness.track(b)}
 assert.match(b.s.visit.remark,/Last Light/);
 assert.match(beginConversation(b,'bob').last,/Last Light/);
 assert(suggestions(b,'bob').some(o=>o.text.includes('Last Light')));
 const choice=query(b,'bob','Which of the two paintings?').commit();
 assert.match(choice.clarification,/Last Light.*Red Sail/);
 assert.equal(b.s.people.bob.conversation.turns,0);
 const q=query(b,'bob','Hello.').packet;assert.match(q.work,/Last Light/);
 assert.match(q.context.reaction,/Last Light/);
 assert.match(ask(b,'bob','Which painting are you looking at?'),/Last Light/);
 const medium=suggestions(b,'bob').find(o=>o.text.includes('Last Light'));
 assert(medium,'After identifying the painting, keep the next choice tied to it');
 const next=prepareTurn(b,medium.route),typed=query(b,'bob',medium.text);
 assert.equal(next.packet,null);assert.equal(typed.packet,null);
 assert.match(ask(b,'bob','Which one were you looking at before?'),/Red Sail/);
 const r=new Career(6);r.s.location='gallery';r.open();r.observe();
 beginConversation(r,'bob');const pending=query(r,'bob','Hello.');
 r.hang('moon',r.s.visit.slot);assert.equal(pending.commit({fallback:true}),null);
 assert.match(beginConversation(r,'bob').last,/Night Crossing/);
 assert.equal(query(r,'bob','Hi.').packet.context.reaction,'');
 assert.match(ask(r,'bob','What are you looking at?'),/Night Crossing/);
 console.log('Verified',ids.length,'residents,',works.length,'artworks, Kit, browsing, save, Bob comparison and rehang.');
 if(!Chatter)return;
 const actor=(id,x,z)=>({id,still:true,place:'tavern',space:'tavern',root:{visible:true,position:{x,z},rotation:{y:0}}});
 for(const scenario of ['distant','behind wall','not present','heard']){
  const near=scenario==='heard';
  const g=get('ines',1150,'tavern'),chatter=new Chatter();
  const t={time:0,actors:new Map([['andy',actor('andy',2.3,-.6)],['ines',actor('ines',4.2,-1)],['teo',actor('teo',near?2:-5,2)]]),g:{place:'tavern'}};
  t.overheard=()=>chatter.heard;
  const teo=t.actors.get('teo');
  if(scenario==='behind wall'){teo.root.position={x:5.95,z:-1};}
  if(scenario==='not present'){teo.root.visible=false;}
  awareness.bind(g,t);
  const table=chatter.tables.find(r=>r.a==='andy');
  for(const elapsed of [34,38.1]){
   table.elapsed=elapsed;t.time=elapsed;chatter.update(t,{x:3,z:-.8},0)
  }
  assert.equal(chatter.heard.id,'ines');assert.equal(chatter.heard.with,'andy');
  assert.match(chatter.heard.line,/low vase/);
  awareness.approach(g,'teo');
  assert.equal(awareness.scene(g,'teo',PEOPLE).heard.some(e=>e.id==='ines'),near,scenario);
  awareness.approach(g,'ines');t.speaking='ines';chatter.update(t,{x:3,z:-.8},0);
  assert.equal(chatter.heard,null);
  const opt=suggestions(g,'ines').find(o=>o.text==='Why a low vase?');assert(opt);
  assert.match(prepareTurn(g,opt.route).commit().conversation.last,/laugh|faces/);
  assert.match(ask(g,'andy','Why a low vase?'),/Inés/);
  teo.root.position.x=2;teo.root.visible=true;
  assert.match(ask(g,'teo','Why a low vase?'),near?/Inés/:/missed/);
  assert.match(ask(g,'teo','What is Andy thinking?'),/can’t tell/);
  awareness.bind(g,t);assert.equal(awareness.scene(g,'ines',PEOPLE).heard.length,0)
 }
 // Another conversation can be closer to the player than the one
 // they're asking about. Never blend speakers or grant retroactive access.
 for(const nearby of [false,true]){
  const g=get('teo',1150,'tavern'),chatter=new Chatter();
  const t={time:0,g:{place:'tavern'},actors:new Map(),overheard:()=>chatter.heard};
  for(const [id,x,z] of [['teo',nearby?1.55:-4,2.35],['julia',3.47,1.88],['andy',2.3,-.6],['ines',4.2,-1]])
   t.actors.set(id,actor(id,x,z));
  awareness.bind(g,t);
  for(const elapsed of [34,38.1]){
   for(const pair of chatter.tables)pair.elapsed=elapsed;
   t.time=elapsed;chatter.update(t,{x:2.51,z:2.1},0)
  }
  assert.equal(t.overheard().id,'teo');
  awareness.approach(g,'teo');
  assert.match(awareness.scene(g,'teo',PEOPLE).context.heard[0],/Julia/);
  assert.match(ask(g,'teo','Why a low vase?'),nearby?/Inés/:/missed/);
  assert.match(ask(g,'teo','Who were you talking to?'),/Julia/);
  t.g.place=g.s.location='cafe';awareness.track(g);
  assert.equal(awareness.scene(g,'teo',PEOPLE).heard.length,0)
 }
 console.log('Hosted Copper Harp dialogue, suggested and typed replies, bystander and late arrival passed.');
}
exercise({Career,beginConversation,prepareTurn,suggestions,PEOPLE,awareness});
if(process.argv[2]){
 // Mirror the hosted service’s extra voice in this isolated test process.
 const hostedVoices=JSON.parse(fs.readFileSync(path.join(path.dirname(process.argv[2]),'voices.json')));
 Object.assign(profiles,hostedVoices);
 exercise(hosted(process.argv[2]));
}
