// A visit remembers its progress. The only durable dialogue data are the
// game's own subjects and verified NPC lines. Never persist an input buffer.
import * as awareness from './awareness.js';
import {PEOPLE} from './content.js';
import {PITCH} from './rules.js';
import voices from './voices.json' with {type:'json'};
import {interpret} from './intent.js';
import {validLine} from './line-check.mjs';

const pubLines={};
const statusTopics=new Set(['social','repeat','exit','pressure','followup','repair','pitch','portfolio']);
const artTopics=new Set(['practice','goal','portfolio','names','water','proof','proofing','guide','labels','blank','number','paper','color','time','table','coast','privacy','price','wash','street','night']);
const practiceQuestions={ruby:'How do you get those white lines in your prints?',kit:'Why take photographs before sunrise?'};
const portfolioLines={
 ruby:'I brought a few prints. Mind the edges, the ink takes its time.',
 may:'I brought some paintings. Look at the light in the windows.',
 ines:'I’ve got a few oils with me. You’ll know which ones I painted before lunch.',
 kit:'I have some prints here. The light changes from one to the next.'
};
// The invitation is an explicit choice after the spoken answer. It never
// spends a reply, gets rewritten by a provider, or opens the work by itself.
export function invitesToBrowse(c){
 return c.done&&c.turns>=2&&!['pressure','exit','repair'].includes(c.history.at(-1).topic)&&
  c.history.some(h=>artTopics.has(h.topic))
}
const named=(id,topic)=>PEOPLE[id].dialogue.find(n=>n.id===topic);
const label=id=>PEOPLE[id].name.split(' ')[0];
const lastWhere=(a,test)=>a.findLast(test);
const prompt=(id,topic)=>named(id,topic)?.ask;
const activeBuyer=(s,id)=>s.location==='gallery'&&s.visit?.id===id;
const brief=(s,max)=>String(s||'').replace(/\s+/g,' ').trim().slice(0,max);
const guest=(s,id)=>lastWhere(s.events,e=>e.id===id&&['ReferralGenerated','CommitmentFulfilled','CommitmentBroken','Introduction','RepresentationEnded','RelationshipRepaired'].includes(e.type))?.n||0;
function recall(g,id){
 const p=g.s.people[id],artist=p.career;
 const pending=g.active(id).filter(v=>v.from===id&&v.promise).sort((a,b)=>(a.due||Infinity)-(b.due||Infinity))[0];
 if(pending)return {type:'promise',work:pending.work,detail:'Open gallery commitment: '+pending.label+(pending.work?' for '+g.works[pending.work].title:'')+'.'};
 const held=g.held(id);
 if(p.deal||held){
  const key=p.deal?.work||held;
  return {type:held?'held':'offer',work:key,detail:(held?'Reservation for ':'Open offer on ')+g.works[key].title+'.'}
 }
 const latest=lastWhere(p.memory,m=>['CommitmentFulfilled','CommitmentBroken','Repair'].includes(m.type));
 const o=latest?.request&&g.s.opportunities.find(v=>v.id===latest.request&&v.finished&&g.s.day-v.finished<=2);
 if(artist&&o?.action==='show'&&o.work){
  const w=g.works[o.work],sold=g.s.art[o.work].status==='sold';
  if(o.status==='completed')return {type:'show',work:o.work,detail:'The gallery hung '+w.title+' as promised.'};
  if(o.status==='expired')return {type:'missed',work:o.work,detail:w.title+(sold?' sold before the promised exhibition.':' missed its promised exhibition.')};
 }
 if(artist&&artist.warning)return {type:'warning',detail:'The artist raised a concern about representation.'};
 const memory=lastWhere(p.memory,m=>['Referred','Conversation','CommitmentBroken','CommitmentFulfilled','Held','Bought','Pressed','Declined','Given time'].includes(m.type));
 if(!memory)return null;
 if(memory.type==='Referred'&&PEOPLE[memory.from])return {type:'referral',detail:label(memory.from)+' recommended Harborlight.'};
 if(memory.type==='Conversation'&&p.talked[memory.node]){
  const n=named(id,memory.node);
  if(n&&n.id!=='budget')return {type:'topic',detail:n.reveal};
 }
 if(memory.type==='Bought'&&g.works[memory.work])return {type:'bought',detail:'Bought '+g.works[memory.work].title+'.'};
 if(memory.type==='Held'&&g.held(id))return {type:'held',detail:'The gallery reserved '+g.works[g.held(id)].title+'.'};
 if(memory.type==='CommitmentBroken')return {type:'warning',detail:'A commitment to the artist was missed.'};
 return null
}
function attitude(p){
 return [
  p.career?.warning||p.career?.satisfaction<45?'disappointed in the gallery':p.affinity>12?'warm':p.affinity<0?'cool':'cordial',
  p.trust>=10?'willing to rely on the owner':p.trust<0?'guarded':'still making up your mind',
  p.respect>=10?'values their judgment':'independent minded',
  p.familiarity>=10?'familiar face':'new acquaintance'
 ].join(', ')
}
function opener(g,id,greeting,memory){
 const p=g.s.people[id];
 if(p.deal||g.held(id))return greeting;
 if(id==='bob'&&activeBuyer(g.s,id)&&(!awareness.enabled()||g.s.wall[g.s.visit.slot]==='boat')&&!p.buys.length&&!p.talked.need&&g.s.art.boat.status==='displayed'&&g.canOffer('boat',id))return 'How much for the one with the red sail?';
 if(memory?.type==='promise'&&memory.work)return 'How are things coming along with '+g.works[memory.work].title+'?';
 if(memory?.type==='referral')return memory.detail+' I wanted to see for myself.';
 if(memory?.type==='show'){
  if(id==='ruby')return 'You put it where people could see it. Did anybody stop?';
  return 'I saw '+g.works[memory.work].title+' on the wall. Thanks for making room for it.'
 }
 if(memory?.type==='missed'){
  if(id==='ruby'&&g.s.art[memory.work].status==='sold')return 'You sold it. I wanted people to see the series together.';
  return 'We talked about showing '+g.works[memory.work].title+'. I kept waiting to see it on the wall.'
 }
 if(memory?.type==='warning')return 'That last promise fell through. I’d like to hear what you have in mind.';
 return g.place(id)==='tavern'&&[PEOPLE[id].hello,PEOPLE[id].returning].includes(greeting)?pubLines[id]?.[0]||greeting:greeting
}
export function beginConversation(g,id,approach=false){
 const s=g.s,p=s.people[id],previous=p.conversation,occasion=guest(s,id);
 const atPub=g.place(id)==='tavern',memory=recall(g,id);
 if(previous&&(!atPub||previous.atPub)&&previous.day===s.day&&previous.visits===p.visits&&occasion<=previous.event)
  return awareness.opening(g,id,previous,PEOPLE,memory);
 const greeting=g.greet(id);
 p.conversation={atPub,day:s.day,visits:p.visits,event:s.sequence,turns:0,done:false,
  last:opener(g,id,greeting,memory),history:[],source:'opening'};
 return awareness.opening(g,id,p.conversation,PEOPLE,memory)
}
function needsRepair(g,id){return ['missed','warning'].includes(recall(g,id)?.type)||g.s.people[id].career?.warning}
function canContinue(g,id,topic){
 const s=g.s,p=s.people[id];
 return !!(activeBuyer(s,id)&&!p.deal&&p.talked.need&&p.talked.taste&&(named(id,topic)||p.conversation.history.some(h=>named(id,h.topic)))&&g.inventory().some(k=>g.canOffer(k,id))||
  p.deal&&p.deal.kind==='counter'||needsRepair(g,id)||g.active(id).some(o=>o.action==='connect'))
}
const idle=[
 ['social','How’s your day going?'],['repeat','We can leave that for another day.'],['exit','I’ll let you get back to it.']
];
function suggestionsFor(g,id,c){
 return awareness.choices(g,id,c,PEOPLE,baseSuggestions(g,id,c))
}
function baseSuggestions(g,id,c){
 const p=g.s.people[id];
 if(c.done)return [];
 const nodes=g.nodes(id);
 const weight=n=>Number(n.id==='harp')*10+Number(n.requires?.day>1)*3+Number(!!n.requires?.sale)*2+Number(!!n.requires?.node&&n.id!=='budget')+Number(['need','practice','goal','taste','mitten'].includes(n.id))*2;
 nodes.sort((a,b)=>weight(b)-weight(a));
 const out=nodes.map(n=>({key:n.id,text:n.id==='practice'&&practiceQuestions[id]||n.ask,route:'ask:'+id+':'+n.id}));
 const mem=recall(g,id),used=key=>c.history.some(h=>h.topic===key);
 const special=(key,text)=>({key,text,route:'say:'+id+':'+key});
 if(p.career&&!p.career.studio&&!p.career.portfolioOffered&&!c.history.some(h=>artTopics.has(h.topic))&&
    !out.slice(0,3).some(o=>artTopics.has(o.key)))out.unshift(special('portfolio','Can you tell me about your work?'));
 if(id==='bob'&&!c.turns&&!p.talked.need&&activeBuyer(g.s,id)&&(!awareness.enabled()||g.s.wall[g.s.visit.slot]==='boat')&&g.canOffer('boat',id)&&g.s.art.boat.status==='displayed'){
  return [{key:'need',text:'Who’s it for?',route:'ask:bob:need'},special('followup','Want a closer look at the print?'),special('exit','Take your time. I’ll be over here.')]
 }
 if(needsRepair(g,id)&&!used('repair'))out.unshift(special('repair','I let you down. What needs to change?'));
 if(mem?.type==='show'&&!used('followup')){
  const events=g.s.art[mem.work].history,day=g.s.opportunities.findLast(v=>v.work===mem.work&&v.promise)?.finished;
  const shown=events.findIndex(h=>h.event==='displayed'&&h.day===day);
  const viewed=events.some((h,i)=>h.event==='viewed'&&(h.day>day||h.day===day&&shown>=0&&i>shown));
  out.unshift(special('followup',viewed?'Someone stopped to look.':'I haven’t seen anyone stop yet.'))
 }
 if(c.turns===2&&p.deal?.kind==='counter')out.unshift(special('followup','Is there any room on the price?'));
 if(c.turns===2&&activeBuyer(g.s,id)&&id!=='bob'&&!p.deal)out.unshift(special('followup','Would you like to see a piece?'));
 for(const [key,text] of idle.slice().sort(([a],[b])=>Number(used(a))-Number(used(b))))out.push(special(key,text));
 return out.slice(0,3)
}
export function suggestions(g,id){return suggestionsFor(g,id,beginConversation(g,id))}
const sceneNotes={buy:'interested',hold:'wants time to decide',counter:'wants to negotiate',another:'prefers a different work',later:'undecided',reject:'declines this piece'};
const offerWords={buy:'I’d like to see the terms.',hold:'I’d like some time with this decision.',counter:'I’d like to discuss the price.',another:'I’d rather see a different piece.',later:'I need to think it over.',reject:'I’ll pass on this one.'};
// Preserve the authored beat when its usual wording would invite a fourth
// turn. Counter amounts are inserted by the game from the signed-off offer.
const conclusions={
 bob:{buy:'I’ve been standing here grinning like a fool. Wrap it up for me.',
  another:'I keep thinking about the water. I’d like something that takes me back out there.',
  hold:'Set it aside till I get back from the boats tomorrow.',counter:'I like it. I could shake on {price}.'},
 stella:{taste:'I check exhibition history and auction records. “Too early to tell” can be a perfectly honest answer.',
  hold:'Give me a day with the exhibition history. I’d like it off the market in the meantime.'},
 ethan:{another:'I’d like a different view. Someplace a long way from the office.',
  later:'I’ll think it over on the walk home. I make better decisions out of that chair.',
  hold:'I’d like you to keep it for me while I measure the wall one more time.',counter:'I wrote down {price} before I came in. That’s my offer.'},
 andy:{garden:'Mom tied up a bunch for you. If I could find a painting that did that to a room, I’d buy it myself.',
  another:'Let’s try a landscape. A still life could work too.',later:'I want to check the swatches in daylight. Let’s pick this up tomorrow.',
  hold:'Please hold it while I run it by the client. I’ll keep the measurements handy.',counter:'I can get a yes today at {price}.'},
 julia:{shift:'Rosemary cold brew sounded terrible on paper. In the cup, somehow, also terrible.',
  another:'I’d love softer edges. I like it when the colors run together a little.',
  hold:'Save it for me till tomorrow, please. I have to count some very small bills.',counter:'I could swing {price}. Just.'},
 sam:{another:'I’d like a little more breathing room.',hold:'Please put it aside for a day while I check the light in the studio.',
  counter:'I’ve got {price} in the studio fund. That’s what I can offer.'},
 nia:{another:'I’m looking for that little glow you see in windows at dusk.',
  later:'I’d like to look again in the afternoon light, after lessons tomorrow.',
  hold:'Please keep it for a day. I’d like to walk through the music room with it in mind.',counter:'I can offer {price}, if that works for you and the artist.'},
 teo:{taste:'Pictures of lit windows. They make a place feel less empty.',budget:'Under fifteen hundred, I think. I’d like enough left over for a kitchen table.',
  another:'I keep coming back to the ones with windows.',later:'I’d like to walk home and think about it. Tomorrow might be better.',
  hold:'Please hold it till tomorrow. I want to check how wide the wall is.',reject:'I can’t really see myself living with it. Sorry.'},
 ruby:{proofing:'Every one. That little slip by the wing tells me which print came first.'},
 may:{practice:'Same water, more pigment. I painted this yellow right over the dark blue, where thin watercolor would have gone green.'}
};
function terminal(line,voice,id,topic){
 if(!line.includes('?'))return line||voice.closing;
 const end=conclusions[id]?.[topic];
 if(end)return end.replace('{price}',line.match(/\$[\d,]+/)?.[0]||'the price shown');
 return line.replace(/\?([”’"']?)(?=\s|$)/g,'.$1').trim()||voice.closing
}
function topical(g,id,topic,selected,voice){
 const p=g.s.people[id],m=recall(g,id);
 if(topic==='portfolio')return portfolioLines[id];
 if(topic==='repair'&&needsRepair(g,id))return 'Give me something I can see. A place on the wall, or time to talk properly about the work.';
 if(topic==='followup'){
  if(id==='bob'&&!p.talked.need&&activeBuyer(g.s,id)&&g.s.wall[g.s.visit.slot]==='boat'&&g.canOffer('boat',id))return 'Aye. I can see the cut marks in that wake from here.';
  if(p.deal?.kind==='counter')return 'That’s as far as I can go. You’ve got my offer.';
  if(m?.type==='show')return 'Having the work out there matters to me. Thanks for telling me.';
  return 'Show me what you had in mind.'
 }
 if(topic==='pressure'){
  if(p.pressureDay!==g.s.day){
   p.pressureDay=g.s.day;g.change(id,{trust:-2,affinity:-1},'Ignored a boundary');g.remember(id,'Pressed',{},-2)
  }
  return voice.pressure
 }
 if(topic==='exit'||topic==='repeat')return voice.goodbye;
 return selected?voice.social:voice.closing
}
// A locked question has no approved answer yet. Don't send its hidden
// subject or journal text to a provider. This is separate from asking
// about something the resident has already told the player.
const privateReply={
 bob:'That’s a story for a longer walk down the wharf.',
 stella:'I’d prefer to keep that to myself.',
 ethan:'Oh, I’m a little shy about that one. Even off the clock.',
 andy:'I’d have to think about how much of that I can tell you.',
 julia:'Oh, I’m keeping that one behind the counter for now.',
 sam:'I’m not quite ready to talk about that.',
 nia:'That’s a story I’d like to save for another day.',
 teo:'I’m still figuring out how to say it.',
 eric:'I’ll keep my notes on that one to myself for now.',
 ruby:'I’d rather stick to the prints for now.',
 may:'I’m keeping that part to myself a little longer.',
 ines:'Ah, you’ll have to give me a little time on that one.',
 kit:'I’d rather leave that out of the picture.'
};
// Older saves sometimes stored the stock acknowledgment as the last turn.
// Keep the last substantive statement without replaying a discovery.
export function lastReply(id,c){
 if(!c.done||c.last!==voices[id].ack)return c.last;
 return c.history.findLast(h=>h.reply!==c.last&&!/[?？]/.test(h.reply))?.reply||privateReply[id]
}
function safeRoute(id,topic){return named(id,topic)?.ask||({portfolio:'Can you tell me about your work?',repeat:'Let’s leave that there.',pressure:'The owner pressed the issue.',social:'A few words in passing.',exit:'Goodbye.',repair:'An apology.',followup:'A follow-up about the work.',pitch:'A recommendation.'})[topic]}

// A general pet question can come before the vet conversation or after an
// earlier visit. Answer it without awarding the cat discovery or its follow-up.
function casualPetReply(id,topic,message){
 if(id==='ethan'&&topic==='repeat'&&/^(?:do (?:you|u) have|(?:you|u) got|have (?:you|u) got|got) (?:any |a )?(?:pets?|cats?)[?!.]*$/i.test(message))
  return 'I do, a cat. I’m pretty sure he thinks I work for him.'
}

// Draft on a separate Career so even a seeded offer, with nested events and
// mail, has no observable effects before acceptance. Superseded drafts die.
export function prepareTurn(g,route,typed=''){
 const [act,id,key,pitch]=route.split(':');
 if(!Object.hasOwn(PEOPLE,id)||!['ask','say','typed','pitch'].includes(act))return null;
 const baseline=g.snapshot(),original=g.s;
 const draft=new g.constructor(1).restore(baseline);
 draft.notice=g.notice;
 awareness.inherit(g,draft);
 const c=beginConversation(draft,id),p=draft.s.people[id],v=voices[id],s=draft.s;
 const choices=suggestionsFor(draft,id,c);
 const scene=awareness.scene(g,id,PEOPLE,act==='pitch'?key:'',act==='typed'?brief(typed,300):'');
 if(c.done&&act!=='pitch')return null;
 let message=brief(typed,300),subject,topic,intent,reply,clue='',work='',offer=null,skip=false,revisit=false,grounded=null;
 const memory=recall(draft,id),mood=attitude(p);
 if(act==='pitch'){
  if(!activeBuyer(s,id)||!Object.hasOwn(s.art,key)||!draft.canOffer(key,id))return null;
  const already=p.pitches[key]?.day===s.day&&p.pitches[key].result?.asking===s.art[key].price;
  offer=draft.recommend(id,key,pitch);
  if(!offer)return null;
  work=key;topic=intent='pitch';
  subject=message||PITCH[pitch]||'Let the work speak for itself.';
  if(c.done||already){
   // After the cap only inspect the terms. Do not spend a fourth turn,
   // ask the model, or repeat any relationship effect on a re-render.
   return pending(g,draft,original,baseline,id,c,null,offer,null)
  }
  clue=sceneNotes[offer.kind];
  reply=offer.reason||offerWords[offer.kind];
  skip=offer.kind==='counter'||offer.kind==='hold'||/[$0-9]/.test(reply)||!!message&&interpret(id,message,[],[])==='@unsafe'
 }else{
  if(act==='typed'){
   if(!message||typed.length>300)return null;
   let result=interpret(id,message,draft.nodes(id),PEOPLE[id].dialogue);
   if(result==='@unsafe'){skip=true;result='@social'}
   if(result==='@social'&&needsRepair(draft,id)&&/\b(?:sorry|apologize|apologise|let you down)\b/i.test(message))result='@repair';
   const matching=choices.find(o=>o.text.toLowerCase()===message.toLowerCase());
   const exact=PEOPLE[id].dialogue.some(n=>n.ask.toLowerCase()===message.toLowerCase());
   if(!skip&&!exact&&(!matching||matching.key==='scene')&&!['@exit','@pressure','@repair'].includes(result))
    grounded=awareness.answer(scene,message,PEOPLE,matching?.key==='scene');
   topic=grounded?.topic||matching?.key||result.replace(/^@/,'');
   if(topic==='repeat'&&!matching){
    const all=PEOPLE[id].dialogue;
    const known=interpret(id,message,all.filter(n=>p.talked[n.id]),all);
    if(!known.startsWith('@')){topic=known;revisit=true}
    else reply=privateReply[id]
   }
  }else{
   const choice=choices.find(o=>o.route===route);
   if(!choice)return null;
   subject=choice.text;
   if(choice.key==='scene')grounded=awareness.answer(scene,subject,PEOPLE,true);
   topic=grounded?.topic||choice.key
  }
  if(grounded?.clarify){
   let used=false;
   return {id,packet:null,commit(){
    if(used||original!==g.s||g.snapshot()!==baseline)return null;
    used=true;return {id,clarification:grounded.reply}
   }}
  }
  if(grounded){reply=grounded.reply;skip=true}
  const node=named(id,topic);
  if(node){
   // Reuse the already revealed answer and its normal validation. Only
   // the first discovery may grant trust or schedule story events.
   reply=revisit?node.say:draft.ask(id,topic);
   if(!reply)return null;
   clue=node.reveal;
   intent='discover';
   // Financial disclosures use the exact, intentionally approximate
   // authored wording. No hidden ceilings go to the model.
   skip=topic==='budget'
  }else{
   if(!statusTopics.has(topic))return null;
   intent=topic;
   reply??=topical(draft,id,topic,c.turns<1,v);
   skip=skip||topic==='portfolio'||topic==='repeat'||topic==='repair'||topic==='followup'&&!!p.deal
  }
 }
 const turn=c.turns+1;
 const final=turn>=3||['exit','pressure'].includes(intent)||intent==='pitch'&&offer.kind!=='counter'||turn>=2&&!canContinue(draft,id,topic);
 if(final)reply=terminal(reply,v,id,offer?.kind||topic);
 if(intent==='social'&&final)reply=v.closing;
 const casual=casualPetReply(id,topic,message);
 if(casual){topic=intent='social';reply=casual;skip=false}
 // A spoken counter and a price-range answer stay in the game. Do not
 // forward their numbers when the player asks a subsequent question.
 const history=c.history.map(h=>({owner:h.owner,reply:h.topic==='budget'?'Discussed a price range.':/[$0-9]/.test(h.reply)?'Discussed terms.':h.reply}));
 const visible=scene?scene.work?.id:work||(activeBuyer(s,id)?id==='bob'&&s.art.boat.status==='displayed'&&!p.buys.length?'boat':s.wall[s.visit.slot]:'');
 const art=visible&&draft.works[visible];
 const packet={id,scene:draft.place(id)||s.location||'street',day:s.day,turn,final,topic,intent,
  message:message||subject,work:art?[art.title,art.medium,art.size].join(' · '):'',mood,memory:brief(memory?.detail,260),history,fallback:reply,clue};
 if(scene)packet.context=scene.context;
 const spoken={owner:safeRoute(id,topic),topic,work,reply};
 c.turns=turn;c.done=final;c.source='written';c.last=reply;c.event=draft.s.sequence;
 c.history.push(spoken);
 if(p.career&&!p.career.studio&&invitesToBrowse(c)){
  draft.unlock(id,'Offered to show more work.');
  p.career.portfolioOffered=true;
  c.event=s.sequence;
  if(intent==='social'||intent==='repeat'){
   c.last=spoken.reply=portfolioLines[id];
   skip=true
  }
 }
 return pending(g,draft,original,baseline,id,c,skip?null:packet,offer,spoken,scene)
}
function pending(game,draft,original,baseline,id,c,packet,offer,spoken,scene){
 let applied=false,reserved=false;
 return {id,packet,offer,turn:c.turns,reserveLive(){
  if(!packet||applied||reserved||game.s!==original||game.snapshot()!==baseline)return false;
  const current=game.s.people[id].conversation;
  if(!current||current.done||(current.attempts||0)>=3)return false;
  // Charge only the request allowance up front. Leaving or reloading
  // cancels the turn, but cannot undo a provider call already started.
  current.attempts=c.attempts=(current.attempts||0)+1;
  reserved=true;baseline=game.snapshot();
  return true
 },commit(result){
  if(applied||original!==game.s||game.snapshot()!==baseline)return null;
  if(scene&&packet){
   const now=awareness.scene(game,id,PEOPLE,spoken?.work);
   if(!now||now.place!==scene.place||now.work?.id!==scene.work?.id)return null
  }
  applied=true;
  if(spoken&&packet&&result){
   if(result.fallback===false&&validLine(result.line,packet)){
    // Collapse overlapping pause marks without changing the approved wording.
    c.last=spoken.reply=result.line.replace(/[—–]\s*(?:\.{2,}|…)\s*(?=\p{L})/gu,'… ');c.source='live'
   }else c.source='fallback'
  }
  game.s=draft.s;game.notice=draft.notice;
  if(offer)awareness.pitched(game,id,offer.work);
  return {id,offer,conversation:c,spoken:!!spoken}
 }}
}
export function validConversation(p,id,s,works){
 const c=p.conversation;
 if(p.pressureDay!==undefined&&(!Number.isSafeInteger(p.pressureDay)||p.pressureDay<1||p.pressureDay>s.day))return false;
 if(c===undefined)return true;
 if(!c||c.attempts!==undefined&&(!Number.isInteger(c.attempts)||c.attempts<0||c.attempts>3)||!Number.isInteger(c.turns)||c.turns<0||c.turns>3||typeof c.done!=='boolean'||c.turns===3&&!c.done||
   !Number.isInteger(c.day)||c.day<1||c.day>s.day||!Number.isInteger(c.visits)||c.visits<0||c.visits>p.visits||
   !Number.isSafeInteger(c.event)||c.event<0||c.event>s.sequence||!['opening','live','written','fallback'].includes(c.source)||
   !Array.isArray(c.history)||c.history.length!==c.turns||typeof c.last!=='string'||!c.last||c.last.length>520||
   (c.history.length&&c.last!==c.history.at(-1)?.reply))return false;
 return c.history.every(h=>h&&typeof h.topic==='string'&&
   (statusTopics.has(h.topic)&&!(h.topic==='portfolio'&&!p.career)||named(id,h.topic)&&p.talked[h.topic])&&
   h.owner===safeRoute(id,h.topic)&&typeof h.reply==='string'&&h.reply.length>0&&h.reply.length<=520&&
   (h.topic==='pitch'?Object.hasOwn(works,h.work):h.work===''))
}
