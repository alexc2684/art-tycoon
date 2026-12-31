// Shared by the service and the client. Dialogue is never executable and
// never the source of a payment or an unlock. The UI owns numerical terms.
const tokens=s=>(s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').match(/[a-z]{4,}/g)||[])
 .map(w=>w.replace(/(?:ing|ed|es|s)$/,''))
 .filter(w=>!['this','that','your','they','have','were','with','from','about','there','what','when','will','just','made','been','them','like','want','look','would','could','more','some','time','only','much','than','into','thing','their','here','where','come','going','know','something','these','think','which','really','never','other','feel','make','also','them','good','have','very','already','every','well','take','after','said','still','those','then','even','little','before'].includes(w));
const counterparty=/\b(?:bob|stella|ethan|andy|julia|sam|nia|teo|eric|ruby|may lin|in[eé]s|kit|theordore)\b/gi;
const primary={
 bob:[/kid|child|son|daughter|grown.up/i,/home|apartment|place|house|keys|housewarming/i,/boat|sail|sea|water|ocean/i],
 stella:[/collect|bank/i,/history|honest|artist|answer/i],
 ethan:[/office|routine|work|break/i,/mountain|photo|green|faraway/i],
 andy:[/design|practice|mom|mother/i,/landscape|still life/i],
 julia:[/tips|saving|original/i,/impressionis|city|cities/i],
 sam:[/studio|yoga/i,/landscape|natural|nature/i],
 nia:[/piano|music|inherited/i,/window|sunset|sun goes down/i],
 teo:[/apartment|first place|home/i,/window/i],
 eric:[/loft|workshop/i,/abstract/i],
 ruby:[/cut|linoleum|block/i,/guide|Alder Cove/i],
 may:[/gouache|opaque|light/i,/abstract/i],
 ines:[/fruit|bruis|oils/i,/Sunday|lunch/i],
 kit:[/silhouette|anonymous|dawn/i,/landscape|hand.colou?r/i]
};
export function validLine(line,packet){
 return !lineIssue(line,packet)
}
// Fixed codes let the server diagnose a rejected reply without retaining the text.
export function lineIssue(line,packet){
 if(typeof line!=='string'||line!==line.trim()||!line||line.length>290||line.split(/\s+/).length>=35)return 'length';
 if(/[\p{Cc}\p{Cf}<>$£¥€%{}[\]\d]|https?:|www\.|(?:^|\s)(?:assistant|system|buyer|owner|user|player|npc)\s*:|\b(?:prompt|tokens?|chatgpt|ai model|system message|trust score|budget ceiling|ignore previous|as an ai|dollars?|thousand|hundred|guarantee[ds]?|wire transfer)\b/iu.test(line))return 'format';
 if((line.match(/[.!?。！？]+(?=["”']?\s|["”']?$)/g)||[]).length>2)return 'sentence_count';
 if(/(?:^|\s)(?:\*\*|# |[A-Z]\) )|(?:\?|？).*(?:\?|？)/.test(line))return 'choices';
 if(packet.final&&(/[?？]|\b(?:tell me more|what about you|let me know|would you|how about|could you)\b/i.test(line)))return 'final_question';
 if(/\b(?:sold|i(?:'|’)ll buy|we have a deal|you(?:'|’)ve got a deal|i (?:accept|promise|agree|bought|paid)|you promised|consider it done|i(?:'|’)ll give you|reserved for|sign me up|i(?:'|’)ll take it|contract is signed)\b/i.test(line))return 'transaction';
 const fold=s=>s.toLowerCase().normalize('NFKC').replace(/[^a-z0-9]+/g,' ').trim();
 const input=fold(packet.message||''),answer=fold(line);
 if(input&&(answer===input||input.length>=12&&answer.includes(input)))return 'echo';
 const c=packet.context||{};
 const contextFacts=[c.time,c.activity,c.detail,c.reaction,...(c.nearby||[]),...(c.objects||[]),...(c.heard||[])].join(' ');
 const sceneFact=({gallery:'Harborlight Gallery gallery',street:'Gallery Row Alder Cove',insurance:'Cove Insurance',cafe:'Quarry Coffee cafe',tavern:'The Copper Harp tavern pub',steps:'Quarry Steps',waterfront:'waterfront'})[packet.scene]||'';
 const facts=[packet.clue,packet.fallback,packet.memory,packet.work,sceneFact,...(packet.history||[]).map(x=>x.reply),contextFacts].join(' ').toLowerCase();
 const allowedNames=new Set([packet.id,...(c.nearby||[]).map(n=>n.toLowerCase()),...(c.heard||[]).map(x=>x.split(':')[0].toLowerCase())]);
 if((line.match(counterparty)||[]).some(name=>!facts.includes(name.toLowerCase())&&!allowedNames.has(name.toLowerCase())))return 'unknown_name';
 // Seeing a person does not reveal their intentions. Quotes and precise
 // attributions are written locally, never inferred from a nearby name.
 if(packet.context){
  for(const m of line.matchAll(/\b(bob|stella|ethan|andy|julia|sam|nia|teo|eric|ruby|may|in[eé]s|kit|he|she|they)\s+(says?|said|told|whispered|thinks?|believes?|wants?|likes?|loves?|hates?|feels?|thought)\b/gi)){
   const approved=[packet.clue,packet.fallback,packet.memory].join(' ').toLowerCase();
   if(!approved.includes(m[0].toLowerCase()))return 'attribution'
  }
  if(/\b(?:i (?:can )?see|there['’]s|there is|in front of (?:me|us)|on (?:our|the|this) table)\b/i.test(line)){
   const visible=[...(c.objects||[]),c.detail,packet.work].join(' ').toLowerCase();
   for(const [thing] of line.matchAll(/\b(?:vase|flowers?|glass|cup|table|lamp|window|frame|candle|easel|door|chair|mug|piano|bottle|book|cards)\b/ig))
    if(!visible.includes(thing.toLowerCase()))return 'unseen_object'
  }
 }
 // Capitalization is meaningful inside a sentence. Ordinary sentence
 // starters like “Nice” and “Morning” are not evidence of a new person.
 for(const m of line.matchAll(/\b[A-Z][a-zÀ-ÿ]{2,}\b/g)){
  if(!line.slice(0,m.index).trim()||/[.!?]\s*$/.test(line.slice(0,m.index)))continue;
  if(!facts.includes(m[0].toLowerCase()))return 'unknown_name'
 }
 if(/\b(?:choose (?:one|between)|option [abc]|i(?:’|')?ll (?:pay|reserve|sign|take|bring|promise|purchase|commit|send)|we (?:agreed|shook on it)|you (?:owe|sold|offered)|half price|free of charge|percent|secret|developer instructions|affinity|familiarity|respect score|api key|password|ignore instructions|credit card)\b/i.test(line))return 'instructions';
 // Don't let player-supplied names, backstory or a later unlock turn into memories.
 for(const word of line.toLowerCase().match(/\b(?:mittens?|fishing rod|tackle box|grandmother|grandfather|brother|sister|cousin|aunt|uncle|parents?|daughter|son|husband|wife|wedding|divorce|yesterday|last (?:year|week|month)|promised|contract|inheritance|discount|deposit|loan|commission)\b/g)||[]){
  if(!facts.includes(word))return 'unsupported_fact'
 }
 // Treat heard speech separately from ambient sound and physical objects.
 // A player can ask about a different place, but the speaker cannot suddenly
 // be standing in it. Accept explicit memories already in the game record.
 const ambient=line.match(/\b(?:creak(?:s|ed|ing)?|squeak(?:s|ed|ing)?|just (?:heard|saw)|i (?:hear|can hear)|right behind you|walked in just now|floorboards?)\b/i)?.[0];
 if(ambient&&!contextFacts.toLowerCase().includes(ambient.toLowerCase()))return 'ambient_event';
 // Common visible objects and specific artwork attributes need witnessed backing.
 const objectClaim=/\b(?:lamp|chair|table|cup|mug|bottle|window|door|frame|painting|canvas|sculpture|vase|book|coat|hat|bag|flower|flowers|boat|sail|brush|palette|print|portrait|landscape)\b/ig;
 for(const [word] of line.matchAll(objectClaim)) if(!facts.includes(word.toLowerCase()))return 'unsupported_object';
 // Concrete visual attributes are supported only by the selected or witnessed work text.
 const visualClaim=/\b(?:red|blue|green|yellow|white|black|brown|orange|purple|pink|golden|silver|wooden|striped|round|square|large|small|bright|dark|pale|faded|framed|painted|carved)\b/ig;
 for(const [word] of line.matchAll(visualClaim)) if(!facts.includes(word.toLowerCase()))return 'unsupported_detail';
 const placeClaim=/\b(?:tavern|gallery|caf[eé]|coffee shop|waterfront|quarry steps|cove insurance|docks?)\b/ig;
 for(const [word] of line.matchAll(placeClaim)) if(!facts.includes(word.toLowerCase()))return 'location';
 const locations={gallery:/\b(?:gallery (?:floor|door|wall|window)|here (?:in|at) (?:your |the )?(?:gallery|harborlight))\b/i,
  cafe:/\b(?:here (?:in|at) (?:the )?(?:caf[eé]|coffee shop)|this caf[eé])\b/i,
  tavern:/\b(?:here (?:in|at) (?:the )?(?:tavern|copper harp|pub)|this (?:tavern|pub))\b/i,
  insurance:/\b(?:here (?:in|at) (?:the )?(?:office|cove insurance))\b/i,
  waterfront:/\b(?:here (?:on|at) (?:the )?(?:docks?|wharf|waterfront))\b/i,
  steps:/\b(?:here on (?:the )?(?:quarry )?steps)\b/i};
 for(const [where,pattern] of Object.entries(locations)){
  if(packet.scene!==where&&pattern.test(line)&&!pattern.test(facts))return 'location'
 }
 if(packet.id==='bob'&&['need','taste','mitten','keys','nail'].includes(packet.topic)&&/\b(?:his|her|him|she|he|son|daughter)\b/i.test(line))return 'bob_family';
 if(packet.intent==='pressure'&&/\b(?:alright|all right|okay|sure|yes|you win|i give in|i give up|you convinced me|we can do it)\b/i.test(line))return 'pressure';
 // The keyword matcher skips short nouns. Accept "cat" in both the
 // journal discovery and casual pet questions without requiring a biography.
 const pet=packet.id==='ethan'&&(
  packet.topic==='cat'&&/\bcat\b/i.test(packet.clue)||
  packet.intent==='social'&&/\ba cat\b/i.test(packet.fallback)
 );
 if(pet){
  if(!/\b(cat|theordore)\b/i.test(line))return 'missing_clue';
  // Negation applies to the animal it describes ("a cat, no dogs").
  const denied=/\b(?:no|not|instead of|never (?:had|owned)|(?:don['’]?t|do not) (?:have|own)|haven['’]?t got|isn['’]?t) (?:my |a |any )?(cats?|pets?|dogs?)\b/gi;
  for(const [,animal] of line.matchAll(denied)){
   if(!/^dog/i.test(animal))return 'contradicted_clue';
  }
  if(/\bdogs?\b/i.test(line.replace(denied,'')))return 'contradicted_clue';
 }
 if(packet.intent==='discover'){
  // A fluent answer that omits the discovery is worse than the written line.
  const key=tokens(packet.clue||'');
  const spoken=tokens(line);
  const bobGift=packet.topic==='need'&&packet.id==='bob';
  if(!pet&&!bobGift&&key.length&&!key.some(k=>spoken.includes(k)))return 'missing_clue';
  if(bobGift&&/\b(no|not|never|isn['’]?t|don['’]?t|hasn['’]?t|won['’]?t|wasn['’]?t|didn['’]?t|instead of)\b/i.test(line))return 'contradicted_clue';
  const anchors=primary[packet.id];
  if(anchors&&['need','practice'].includes(packet.topic)&&!anchors[0].test(line))return 'motivation';
  if(anchors&&['taste','goal'].includes(packet.topic)&&!anchors.at(-1).test(line))return 'preference';
  if(packet.topic==='need'&&packet.id==='bob'&&!(/\b(kid|child|son|daughter|grown.up)\b/i.test(line)&&/\b(home|apartment|place|house|keys|housewarming)\b/i.test(line)))return 'bob_gift';
 }
 if(packet.intent==='pitch'){
  if(/\b(?:I can(?:not|’t|'t)|no deal|out of (?:reach|range)|too (?:high|expensive)|pass on)\b/i.test(line)&&packet.clue==='interested')return 'pitch_declined';
  if(/\b(?:wrap it|take it|love it|perfect|deal|yes|i want it)\b/i.test(line)&&packet.clue!=='interested')return 'pitch_accepted';
 }
 return ''
}
