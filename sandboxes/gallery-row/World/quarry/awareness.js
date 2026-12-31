// Perception is local to one running campaign. Never serialize actors, the
// other tables' conversations or a player's raw question into a save.
import {canHear,surroundings} from './perception.js';
import {recordSpeech,recentSpeech,clearSpeech,speechFollowup} from './overheard.js';
import {artistComment,visibleDetail} from './art-details.js';

const scenes=new WeakMap();
const locations={gallery:'Harborlight Gallery',insurance:'Cove Insurance',cafe:'Quarry Coffee',
 tavern:'The Copper Harp',street:'Gallery Row',waterfront:'the waterfront',steps:'Quarry Steps'};
const venues=new Set(['gallery','insurance','cafe','tavern']);
const first=(people,id)=>people[id]?.name?.split(' ')[0]||'';
const list=items=>items.length>1?items.slice(0,-1).join(', ')+' and '+items.at(-1):items[0];
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const clock=m=>(Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0')+(m>=720?' pm':' am');
export function enabled(){
 try{return globalThis.localStorage?.getItem('harborlight.awareness')!=='0'}catch{return true}
}
export function bind(game,town){
 if(town)clearSpeech(town);
 scenes.set(game,{town,day:game.s.day,room:game.s.location});
}
export function inherit(game,draft){
 if(scenes.has(game))scenes.set(draft,scenes.get(game))
}
export function leave(game){
 const state=scenes.get(game);
 if(state){state.selection=null;state.pinned=null;state.pitch=null}
}
export function listen(town,event){
 if(town.g.place==='tavern'&&enabled())recordSpeech(town,event,canHear)
}
export function track(game){
 const state=scenes.get(game);
 if(!state)return;
 const {day,location,visit,wall}=game.s;
 if(state.day!==day||state.room!==location){
  bind(game,state.town);return
 }
 if(!visit||location!=='gallery'){state.gallery=null;return}
 const work=wall[visit.slot];
 if(!work||!visit.observed||state.town?.arrived===false)return;
 const old=state.gallery,number=game.s.people[visit.id].visits;
 if(old?.number===number&&old.id===visit.id&&old.work===work)return;
 const previous=old?.number===number&&old.id===visit.id?old.work:null;
 state.gallery={id:visit.id,number,work,previous};
}
export function approach(game,id){
 const state=scenes.get(game);
 if(state?.town&&game.s.location==='tavern'){
  const heard=recentSpeech(state.town,id,state.town.overheard?.()?.line);
  state.pinned=heard.length?{id,heard,at:state.town.time}:null
 }
}
export function pitched(game,id,work){
 const state=scenes.get(game);
 if(state)state.pitch={id,work,seen:game.s.wall[game.s.visit?.slot]}
}
export function select(game,id,work){
 const state=scenes.get(game);
 if(!state||!game.s.people[id]?.career?.studio||!game.portfolioWorks(id).includes(work))return;
 state.selection={id,work}
}
export function caption(work){
 return enabled()?artistComment(work):''
}
function validView(game,id,s){
 return s?.id===id&&s.number===game.s.people[id].visits
}
export function scene(game,id,people,shown='',question=''){
 if(!enabled())return null;
 const {s}=game,person=s.people[id],state=scenes.get(game),town=state?.town;
 const view=town?surroundings(town,id):null;
 const place=view?.place||game.place(id)||s.location||'street';
 const visitor=place==='gallery'&&s.location==='gallery'&&s.visit?.id===id?s.visit:null;
 let key='',previous='',remark='';
 if(visitor){
  const current=s.wall[visitor.slot];
  if(town?.arrived!==false)key=current||'';
  if(visitor.observed&&key)remark=visitor.remark||'';
  const past=state?.gallery;
  if(validView(game,id,past))previous=past.work===key?past.previous:past.work;
  const pitch=state?.pitch;
  if(pitch?.id===id&&pitch.seen===key&&game.canOffer(pitch.work,id))key=pitch.work;
  if(key!==current||shown&&shown!==current)remark=''
 }else if(person.career){
  const selected=state?.selection;
  if(selected?.id===id&&person.career.studio&&game.portfolioWorks(id).includes(selected.work))key=selected.work;
  else if(place===people[id].studio&&(!venues.has(place)||place===s.location)){
   const sample=game.sample(id),easel=town?.easel?.[id];
   if(sample&&(!easel||easel.sample?.id===sample)&&!s.wall.includes(sample))key=sample
  }
 }
 if(shown)key=shown;
 const work=game.works[key];
 const pin=state?.pinned;
 let heard=[];
 if(place==='tavern'&&town&&s.location==='tavern'){
  heard=pin?.id===id&&town.time-pin.at<20?pin.heard:recentSpeech(town,id);
  // A named or topical follow-up can concern another table. Look only
  // through exchanges this resident actually witnessed, one pair at a time.
  if(question&&!speechFollowup(heard,id,question)){
   const match=recentSpeech(town,id,'',question);
   if(match.length)heard=match
  }
 }
 const names=Array.from(new Set((view?.nearby||[]).map(n=>first(people,n)).filter(Boolean)));
 const time=clock(s.minute),objects=view?.objects?.slice(0,16)||[];
 const paired=heard.findLast(e=>e.id===id||e.with===id);
 const partner=first(people,view?.partner)||(paired?first(people,paired.id===id?paired.with:paired.id):'');
 const candidates=visitor?[...new Set([key,previous].filter(Boolean))].map(k=>game.works[k]).filter(Boolean):[];
 const context={time,activity:view?.activity||'',nearby:names,objects,
  detail:work?visibleDetail(work)||'':'',heard:heard.map(e=>first(people,e.id)+': '+e.line),
  reaction:remark.slice(0,250)};
 return {id,place,context,work,heard,visitor,previous:game.works[previous],partner,candidates,artist:!!person.career}
}
export function opening(g,id,c,people,memory){
 if(!c||c.turns||c.done||!enabled()||g.s.visit?.id!==id||g.s.location!=='gallery')return c;
 if(g.held(id)||g.s.people[id].deal||['promise','warning','missed','show','referral'].includes(memory?.type))return c;
 const state=scene(g,id,people);
 if(state.work?.id==='boat'&&id==='bob'&&!g.s.people[id].buys.length&&!g.s.people[id].talked.need){
  c.last='How much for the one with the red sail?'
 }else if(state.work){
  const quote=state.context.reaction.match(/“([^”]+)”/)?.[1];
  c.last=quote?.includes(state.work.title)?quote:'I’m looking at '+state.work.title+'.'+(quote?' '+quote:'')
 }else c.last='Give me a moment to look around.';
 return c
}
export function choices(g,id,c,people,options){
 if(c.done||c.turns>=2||!enabled())return options;
 const s=scene(g,id,people);
 const followed=c.history.some(h=>h.topic==='followup'||h.topic==='portfolio');
 let prompt='';
 if(followed){
  if(!s.visitor||!s.work||g.s.people[id].deal||g.held(id))return options;
  prompt='What’s the medium for '+s.work.title+'?'
 }else if(s.heard.length)prompt=speechFollowup(s.heard,id,'')?.question;
 if(!prompt&&s.work){
  if(s.visitor&&((id==='bob'&&s.work.id==='boat'&&!c.turns)||options[2]?.key==='budget'))return options;
  prompt=s.artist?'Tell me about '+s.work.title+'.':'What caught your eye in '+s.work.title+'?'
 }
 if(!prompt)return options;
 const choice={key:'scene',route:'say:'+id+':scene',text:prompt};
 const result=options.slice();
 result.splice(s.heard.length?0:2,0,choice);
 return result.slice(0,3)
}
const pointing=/\b(?:what (?:are you|re you) (?:showing|presenting|looking at|working on|painting|holding|displaying)|what have you (?:got|brought)|whats? (?:on|in) (?:your |the )?(?:easel|frame|picture|painting|print|photograph|photo|canvas)|which (?:one|work|painting|picture|piece|print|photo)|what(?:s| is) (?:this (?:one|piece|painting|print|work|photo|picture|called)|that (?:one|piece|painting|print|work|photo|picture|called)|it called|the title)|what(?:s| is) (?:this|that)$|(?:tell me|talk) about (?:this|that)|(?:describe|name|title of) (?:this|that|it|the (?:work|photo|piece|picture|painting|print))|(?:what|why) (?:caught your eye|made you stop)|what (?:do you|did you) (?:think of|notice|see in|like about) (?:it|this|that)|who (?:made|painted|took|created) (?:it|this|that)|why (?:did you|are you) (?:stop|look|linger|turn away)|how did you (?:make|paint|shoot|take) (?:this|that|it))\b/;
const speech=/\b(?:vase|overhear|overheard|just (?:hear|say|said)|what (?:did|were) .{0,24}(?:say|talking about)|what was that about|talking to|talking about|did you hear|who said|say that again)\b/;
function identify(work,artist,people){
 if(!work)return 'Which piece do you mean?';
 if(artist)return 'That’s '+work.title+'. '+artistComment(work);
 return 'I’m looking at '+work.title+' by '+people[work.artist].name+'. '+visibleDetail(work)
}
export function answer(s,message,people,explicit=false){
 if(!s)return null;
 const {id,heard,place,context,work,artist}=s,query=fold(message),local=reply=>({reply,topic:'followup'});
 if(/\b(?:what (?:is|was|are|were) .+ thinking|read .+ mind|private thoughts)\b/.test(query)&&!/\byou\b/.test(query))
  return local('I can’t tell what someone else is thinking.');
 if(place==='tavern'&&/\bwho (?:were|are) you (?:just )?(?:talking (?:to|with)|sitting (?:with|beside))\b/.test(query))
  return local(s.partner?'I was talking to '+s.partner+'.':'I’m talking with you.');
 if(work&&/\b(?:whats the medium|what (?:is the )?medium|what material|what is it made of)\b/.test(query))
  return local(work.title+' is '+(/^(?:signed print|linocut)$/i.test(work.medium)?'a ':'')+work.medium.toLowerCase()+(artist?'.':' by '+people[work.artist].name+'.'));
 if(s.heard.length){
  const follow=speechFollowup(heard,id,explicit?'':message);
  if(follow?.reply)return local(follow.reply)
 }
 if(place==='tavern'&&speech.test(query))return local('I missed that part. You’ll have to fill me in.');
 if(/\b(?:i heard|told me|said that|i was told|they say)\b/.test(query))
  return local('That’s what you heard. I can’t confirm it.');
 if(/\b(?:what time|whats the time|how late is it)\b/.test(query))return local('It’s '+context.time+'.');
 if(/\b(?:where (?:are we|are you now|are you standing|am i)|what (?:is this place|room|place are we)|which (?:room|place) are we)\b/.test(query))
  return local('We’re at '+(locations[place]||'Gallery Row')+'.');
 if(/\b(?:who(?:s| is| else is)? (?:else |standing )?(?:here|nearby|with you|next to you|around|at (?:the|your) table|beside you|in (?:the|this) room)|who (?:can|do) you see|who are you (?:talking|sitting) (?:to|with))\b/.test(query)){
  const names=s.partner&&/talking|sitting|table/.test(query)?[s.partner]:context.nearby;
  return local(names.length?'I can see '+list(names.slice(0,4))+'.':'I can’t make anyone else out from here.')
 }
 if(/\b(?:what (?:can|do) you see|whats (?:around|near|next to|beside|in front of) you|what(?:s| is) on (?:your|the) table|what is nearby)\b/.test(query)){
  const items=context.objects.filter(o=>!query.includes('table')||/glass|vase|cup|candle|flowers|mug|pint|cards/.test(o));
  return local(items.length?'I can see '+list(items.slice(0,4).map(o=>(o==='cards'?'':/^[aeiou]/.test(o)?'an ':'a ')+o))+'.':'I can’t see that clearly from here.')
 }
 if(/\b(?:what are you doing|what are you up to)\b/.test(query)&&!work)return local(context.activity||'I’ve stopped for a chat.');
 if(s.visitor&&/\b(?:just say|just said|repeat that|you mean|what were you thinking|say that again)\b/.test(query)){
  const last=context.reaction.match(/“([^”]+)”/)?.[1];
  if(last)return local(last);
  if(work)return local(identify(work,false,people))
 }
 if(s.candidates.length>1&&(/\b(?:which of (?:the|these|those) two|both of (?:them|those|these))\b/.test(query)||
    s.candidates.every(w=>query.includes(fold(w.title))))){
  return {clarify:true,reply:'Do you mean '+s.candidates.map(w=>w.title).join(' or ')+'?'}
 }
 if(s.previous&&query.includes(fold(s.previous.title)))return local('I was looking at '+s.previous.title+' before. '+visibleDetail(s.previous));
 if(s.previous&&/\b(?:previous|before|earlier|first one|other one)\b/.test(query)&&/\b(?:one|work|looking|picture|piece|painting|print)\b/.test(query))return local('The one I looked at before was '+s.previous.title+'.');
 if(explicit||pointing.test(query)||/^(?:whats? (?:the name|the title) of (?:this|that)|what are you doing|what is (?:this|that))$/.test(query)&&work||(work&&query.includes(fold(work.title))&&/\b(?:about|describe|what|why|how|which|tell)\b/.test(query))){
  return {reply:identify(work,artist,people),topic:artist&&work?'portfolio':'followup',clarify:!work}
 }
 return null
}
