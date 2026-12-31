// Store each beat once, with the people who could hear it at that instant.
// A table can supply one exchange, and a turn can reference just one table.
const conversations=new WeakMap(),seconds=90;
const names={andy:'Andy',ines:'Inés',teo:'Teo',eric:'Eric',julia:'Julia',ruby:'Ruby',bob:'Bob',stella:'Stella',ethan:'Ethan',sam:'Sam',nia:'Nia',may:'May',kit:'Kit'};
const norm=value=>value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function clearSpeech(town){conversations.delete(town)}
export function recordSpeech(town,event,canHear){
 const {id,with:partner,line,key}=event;
 if(!names[id]||!names[partner]||!key||!line)return false;
 let tables=conversations.get(town);
 if(!tables){tables=new Map();conversations.set(town,tables)}
 const pair=[id,partner].sort().join('|'),beats=tables.get(pair)||[];
 if(beats.some(b=>b.key===key))return false;
 const witnesses=[id,partner];
 for(const listener of town.actors.keys())
  if(listener!==id&&listener!==partner&&canHear(town,listener,id))witnesses.push(listener);
 const previous=beats.at(-1);
 const beat={id,with:partner,line,key,at:town.time,witnesses};
 tables.set(pair,previous&&town.time-previous.at<=seconds?[previous,beat]:[beat]);
 return true
}
export function recentSpeech(town,id,reference='',question=''){
 const tables=conversations.get(town);
 if(!tables)return [];
 let best=[],score=-Infinity;
 for(const beats of tables.values()){
  const heard=beats.filter(e=>town.time-e.at<=seconds&&e.witnesses.includes(id));
  const last=heard.at(-1);
  if(!last||question&&!speechFollowup(heard,id,question))continue;
  // Prefer the exact displayed remark if witnessed. Otherwise prefer a
  // conversation the resident took part in over another table's conversation.
  const match=reference&&heard.some(e=>e.key===reference||e.line===reference);
  const rank=(match?4:last.id===id||last.with===id?2:0)*seconds+last.at;
  if(rank>score){best=heard;score=rank}
 }
 return best
}
export function speechFollowup(events,id,message){
 const heard=events.filter(e=>e.witnesses.includes(id)),last=heard.at(-1);
 if(!last)return null;
 const q=norm(message||'');
 const vase=heard.find(e=>e.id==='ines'&&e.with==='andy'&&/low vase/i.test(e.line));
 if(vase&&(!q&&last===vase||/\b(?:vase|why flowers|whos laughing|see who|why so low)\b/.test(q))){
  const flowers=heard.some(e=>e.id==='andy'&&/thinking flowers/i.test(e.line));
  const reply=id==='ines'?(flowers?'Andy wanted flowers. ':'')+'I still want to see who’s laughing across the table.':
   id==='andy'?(flowers?'I suggested flowers. ':'')+'Inés wants to see the faces across the table.':
   'Inés wanted a low vase so she could see who was laughing.';
  return {question:'Why a low vase?',reply}
 }
 const about=Object.keys(names).find(k=>q.split(' ').includes(k));
 const target=about||( /\b(?:you just say|did you say)\b/.test(q)?id:null);
 let event=target?heard.findLast(e=>e.id===target):last;
 if(!event)return null;
 if(q&&!/\b(?:did (?:\w+ )?(?:just )?say|just said|say (?:that )?again|repeat that|what was that|talking about|who said|what did i (?:just )?hear)\b/.test(q)){
  const words=new Set(q.split(' ').filter(w=>w.length>=4&&!['what','where','which','were','your','that','this','about'].includes(w)));
  event=heard.findLast(e=>(!target||target===e.id)&&norm(e.line).split(' ').some(w=>words.has(w)));
  if(!event||!/^((what|why|how|who|which|where) |tell me about )/.test(q))return null
 }
 const self=event.id===id,name=names[event.id];
 return {question:self?'What did you just say?':'What did '+name+' just say?',
  reply:(self?'I said, “':name+' said, “')+event.line+'”'}
}
