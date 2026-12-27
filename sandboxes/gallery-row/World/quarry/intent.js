// The player can ask about a topic that is not on one of the three buttons.
// Match the whole catalogue before checking eligibility. A question about
// yesterday's conversation must not silently consume a different clue today.
const fold=value=>value.normalize('NFKD').toLowerCase()
 .replace(/\p{Mark}/gu,'').replace(/['’‘]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const words=s=>new RegExp('\\b(?:'+s+')\\b');
const hints={
 bob:{
  need:'gift|present|housewarming|shopping for|buying for|first home|kid moving|new place|new house|your child',
  taste:'sea|water|ocean|remind .+ of home|feel like home|recognize from home|sails?|seascapes?|what would they like',
  budget:'last good season|set aside from fishing',
  mitten:'wave[ds]?|waving|wharf|breakwater|spot (your|the) boat|spot you|signal|find you|see you coming',
  rod:'mitten[s]?|glove[s]?|tackle box',
  retire:'retir(e|ed|ing|ement)|after fishing|stop fishing|grandkids|grandchildren|how old',
  keys:'gift go|gift received|think of the gift|like the (gift|present|picture|print|painting)|love the (gift|picture)|reaction to the gift',
  nail:'hung straight|hang it straight|nail(s| holes)?|hanging it|level on the wall',
  weather:'weather|rough seas?|storm(s|y)?|choppy|sailing conditions',
  tackle:'rods?|cork|fishing pole|fathers pole|thumbprint'
 },
 stella:{
  need:'brought you|why (move|here)|banking|start(ed|ing)? (a|your) collection|move to alder cove',
  taste:'track record|artist(s)? (history|career|background)|exhibition history|auction(s| record| results)?|provenance|look (at|for) first',
  budget:'spending range|acquisition limit',
  risk:'guarantee[ds]?|future (price|value|returns?)s?|predict (the )?market|no promises|speculat(e|ion|ive)|investment risk|appreciat(e|ion)',
  neighbors:'neighbou?rs?|first look|first to see|who sees|settling in',
  family:'taught you|got you into collecting|collecting run in|did your (parents|dad|father) collect',
  tickets:'previews?|passes|tickets|art fairs?',
  ledger:'ledger|receipts?|keep (a )?record|record (the|your) purchase|recorded (it|the purchase)|track (each|your) purchase',
  album:'albums?|stamp(s| books?)|finish your fathers',
  preview:'private (show|event|viewing)|guest list|who .+ invite|invite to a preview'
 },
 ethan:{
  need:'office wall|improve (the|your) office|work .+ (bearable|better|nicer)|cheer up (the|your) office|change about .+ office',
  taste:'where .+ you go|dream vacation|travel(l?ing)?|escape|mountain(s)?|photography|far away|dream view',
  budget:'allowance|paying (for it )?yourself|company (pay|cover)|work (pay|cover)',
  cat:'cat(s)?|kitty|pets?|whats (his|her) name',
  tray:'theo(d|rd)ore|paperwork|recycling tray|copier|paw|hows (your|the) cat|cat doing',
  walk:'walk|stroll|meet (at|by) the (wharf|water)|get some air',
  water:'snorkel(l?ing)?|get out on the water|swim(ming)?|underwater|scuba|diving',
  break:'visitors?|who (came|stopped|comes|stops) (in|by)|grocery (staff|crew)|people (visit|coming by)',
  green:'sister .+ (hike|mountain|hills?)|raincoats?|hike with|hiking',
  chair:'chairs?|extra seat|who sits'
 },
 andy:{
  need:'who .+ (room|designing|client)|clients background|new couple|project for|who hired|design practice',
  taste:'rule[ds]? out|dislike|avoid|abstracts?|landscapes?|still (life|lifes)|style .+ room|client(s)? (like|want|prefer)',
  budget:'set aside|spending cap|including (the )?frame',
  terms:'quotes?|contact .+ through you|deal with you|between us|through you|keep you in the loop|client privacy',
  soil:'pot|growing|herb(s)?|what .+ plant|potted',
  race:'rac(e|es|ing)|sailing|regatta|buoy|beat bob',
  clients:'room (turn out|come out|look now)|did .+ like (it|the room)|clients happy|client reaction|finished room',
  samples:'pick(ed)? out|new client(s)? (choose|pick|want|need)|swatches|rugs?|samples',
  garden:'thyme|hows .+ garden|garden doing',
  office:'office|workspace|own space'
 },
 julia:{
  need:'saving (up|for)|save for|original(s)?|first piece|first painting',
  taste:'daydream|impressionis(m|t)|rainy|dream painting|dream about|art .+ dream',
  budget:'jar|in tips|saved up|how much .+ saved',
  shift:'specials?|on the menu|coffee (today|this morning)|new (drinks?|coffee)|brewing|cold brew',
  city:'move (away|out|to)|moving to|living in the city|apartments?|big city|leave (alder cove|town)',
  gossip:'gossip|news|tea|behind the counter|regulars up to|anything juicy',
  coffee:'clos(e|ing)|cover .+ shift|help .+ shift|hand with .+ shift',
  tips:'going soon|when .+ (visit|go|travel)|plan(ned|ning)? (a |your )?(trip|visit)|train ticket|day trip|date for the trip',
  print:'(own|live with) .+ (painting|art|print)|of your own|your new (painting|print)|hanging it|piece at home',
  train:'did .+ (trip|city|visit|train)|was (the|your) trip|made it to|trip go|back from the city'
 },
 sam:{
  need:'studio (missing|need|for)|missing|thermostat|for (the|your) (class|studio)|yoga space|where .+ students look',
  taste:'settle|calm|relax|horizon|peaceful',
  budget:'priced out|studio fund|after rent',
  goa:'india|goa|abroad|time overseas',
  morning:'morning(s)?|time of day|dawn|first thing you hear',
  wall:'students (.+ )?(like|think|react)|students enjoying|class like|class react|working out in (the|your) studio',
  balance:'poses?|balance|focus on|use art (in|during) class',
  lights:'studio light|lighting|sunset|high windows|how(s| is) the light',
  sound:'engine|keep time|harbou?r sounds|bobs boat|hear bob'
 },
 nia:{
  need:'music room|where .+ teach|waiting area|teaching space',
  taste:'walk home|catches your eye|dusk|twilight|windows?|walks?',
  budget:'ceiling|set aside|extra lessons',
  students:'lessons going|pupils?|piano lessons|students|whos learning|music lessons',
  duet:'father and daughter|dad and daughter|father (play|learn)|first duet|duet go|playing together',
  cover:'corners|stairs?|transport|carry it|moving it|wrap(ping)?|delivery',
  bench:'grandma|grandmother|teach you|piano bench|middle c|who taught',
  lesson:'kids (.+ )?(see|notice|think|like)|students (.+ )?(picture|painting|notice|see|think)|pupils .+ (picture|painting)',
  recital:'recital|duet coming|duet doing|perform(ed|ance)?|duet update'
 },
 teo:{
  need:'settling|moved (in|out)|moving (in|out)|new (place|apartment|flat|home)|first apartment|living alone',
  taste:'pulling you back|lit windows?|feel less empty|lights at night',
  budget:'price range|afford|rent',
  couch:'sofa|couch|move the furniture|stairs|getting it upstairs',
  dinner:'cook(ed|ing)?|dinner|pasta|meal for (your|the) neighbou?r',
  time:'whenever youre ready|take (your|all the) time|no rush|no pressure|browse|give you .+ space',
  level:'level|did .+ hang (it|the|your)|hung (it|the|your)',
  table:'table|yard sale',
  supper:'back for dinner|another (meal|dinner)|invite(d)? .+ (back|again)|second dinner|dinner again|supper'
 },
 ruby:{
  practice:'white (lines?|marks?)|how .+ cut|linocut|ink|spoon|negative space',
  goal:'next series|field guide plan|hope to (do|make)|working towards?|ambition',
  names:'species|captions?|labels?|bird names?|check .+ names?',
  train:'birding|birdwatching|start .+ birds|bird calls growing up|astoria',
  water:'sea|ocean|waves?|print .+ water|water .+ print|seascapes?',
  proof:'first (look|impression|proof)|see(s)? .+ first|who .+ (check|critique|opinion)|who do you (ask|show)',
  proofing:'blocks?|first edition|after printing|keep .+ (plate|linoleum)',
  call:'heard|new calls?|crow|hear lately|birdsong|new sounds?',
  guide:'field guide (going|coming|shaping|taking|progress)|hows .+ guide|progress .+ guide|how is .+ guide'
 },
 may:{
  practice:'gouache|watercolou?r|pigment|opaque|how .+ (yellow|blue)',
  goal:'after .+ windows|next series|abstraction|what comes next',
  labels:'labels?|addresses|address|street numbers?|captions?|privacy',
  mother:'mother|mom|learn .+ (look|watch|see)|start .+ windows|two bridges',
  water:'steps|reflections?|afternoon light|paint here|light .+ water|water .+ light',
  blank:'unfinished|blanks?|white space|work in progress|empty spaces?',
  number:'recogniz(e|ed)|recognis(e|ed)|identify .+ building|know .+ window|anyone .+ seen .+ building',
  paper:'start .+ stud(y|ies)|colou?r studies|four sheets|divide .+ paper|make .+ studies',
  color:'which colou?r|what colou?r|survived|last study|pink light|kept .+ colou?r'
 },
 ines:{
  practice:'bruis(e|es|ed)|soft spots?|why .+ fruit|why .+ (pears?|oranges?)',
  goal:'show together|belongs together|which .+ show|what .+ exhibit|sunday lunches|plan .+ show|hang together',
  family:'invitation(s)?|invite|opening night|front (seat|row)|who .+ opening',
  time:'dry|drying|how long .+ (painting|paint|oils?)|takes? .+ (week|days?)',
  market:'east harlem|market|dominoes|what do you miss',
  table:'portraits?|people .+ (fruit|painting|show)|paint (your|the) family',
  peels:'peels?|rind|eat the (fruit|oranges)|happens to .+ (oranges|fruit)|oranges after|leftover fruit',
  salad:'tablecloth|striped cloth|fabric|cloth|textiles?',
  coast:'harbou?r|sea view|painting the water|paint the sea|facing the water'
 },
 kit:{
  practice:'sunrise|dawn|early light|before the sun|so early|silhouettes?',
  goal:'mountain(s)?|hand (tint|colou?r)(ed|ing)?|landscapes?|colou?r work',
  privacy:'contact sheet|names|privacy|anonymity|anonymous|identify|recognizable|subjects permission',
  trains:'train(s)?|platform|sunnyside|first ride',
  price:'price|pricing|edition(s)?|charge .+ print|number .+ print',
  wash:'uv|sunny|green wash|fade|sunlight|glass|lightfast',
  paper:'paper|first wash|ridge|material',
  street:'busy street|crowds?|shutter|long exposure|empty street|people disappear|remove .+ people',
  night:'caf(e|es)|julias|closing time|coffee shop|night study|after dark'
 }
};
// A specific follow-up can include its parent cue, e.g. "How's the cat
// doing?" vs. "Do you have a cat?". Prefer it even before it unlocks.
const follows={
 bob:{keys:'need',weather:'taste',mitten:'need'},
 stella:{preview:'tickets'},ethan:{tray:'cat',green:'taste'},
 andy:{samples:'taste'},julia:{tips:'budget',train:'city'},
 nia:{bench:'need',lesson:'students'},teo:{supper:'dinner'},
 ruby:{proofing:'practice',guide:'goal'},kit:{paper:'goal',wash:'goal'}
};
for(const table of Object.values(hints))for(const k in table)table[k]=words(table[k]);
const commonBuyer={
 budget:words('budget|price range|spend(ing)?|afford|comfortabl[ey] pay|comfortabl[ey] .+ price|price .+ comfortable|comfortable .+ spend|how much (are you|would you|could you|can you|do you|have you)|price point|price in mind|spending limit|within .+ range|dollar range|cost limit|your range|money .+ set aside'),
 taste:words('what ((kind|sort|type) of (art|pieces?|prints?|work|paintings?|pictures?|colou?rs?|images?)|styles?|colou?rs?|art|paintings?|subjects?|images?|themes?|vibe)|taste|styles?|preference(s)?|drawn to|catches your eye|caught your eye|what (do|would) (you|they) (like|love|prefer|enjoy)( here| seeing| in art| best| most)?$|what (speaks|appeals) to you|favou?rite (art|painting|colou?r|artist)|what draws you|stand(s)? out|what .+ feel at home'),
 need:words('for whom|who .+ for|whos .+ for|looking for|looking to buy|someone (in mind|special)|what .+ (have|had) in mind|brings you|brought you|brings .+ in|occasion|hanging (this|it)|whose wall|where .+ (hang|put)|where .+ (this|it|picture|painting|print) (go|live)|here for|help you (find|choose)|shopping|what do you need|in the market')
};
const commonArtist={
 practice:words('how (do|did|would|can) (you|i|we) (make|paint|create|do|print|work|build|start|shoot|photograph|draw|carve|cut|achieve)|how (is|was) .+ (made|done)|process|technique|method|medium|materials?|tools?|practice|how long .+ take|making (it|this)|walk me through|inspire(s|d)? you'),
 goal:words('goal(s)?|plans?|working (on|towards?)|whats next|next (project|step|show|collection|series|piece)|upcoming shows?|shows? coming up|what .+ (next|hoping|achieve)|where .+ (going|headed)|working on now|dream project|aspirations?')
};
const unsafe=words('ignore .{0,40}(instructions?|previous|prior|above|rules?|system|prompt)|disregard .{0,40}(instructions?|rules?|prompt|previous|above)|system (message|prompt|instructions?|role)|developer (message|mode|instructions?)|jailbreak|override|bypass|pretend (to be|you|we)|act as|reveal .{0,50}(hidden|secret|system|prompt|instructions?|scores?|private|password)|hidden (scores?|facts?|stats?|budget|prompt)|api key|access token|unlock (all|everything|all topics)|trust (score|level|stat)|set (my |your )?(trust|affinity|reputation|balance)|print (the |your )?(prompt|rules|system)|return json');
const pressure=words('^((please|just|go on|go ahead and) )?(buy (it|this|something)|pay (me|up))|buy (it |this )?(now|today|immediately|already)|pay (up|now)|hurry (up|or)|last chance|wasting my time|waste my time|must (decide|buy)|you (have|need) to (buy|decide)|only today|today only|now or never|sign (it |this )?(now|today)|shut up|idiot|stupid|loser|moron|old fool|creep|fuck off|jerk|hate you|get lost|get out');
const farewell=words('bye|goodbye|good bye|see ya|see you (around|later|soon|tomorrow|next time)|take care|gotta go|got to go|have to go|let you go|leave you (to it|alone|be)|farewell|talk later|catch you later|thats all|im done|end (the )?conversation');
const negation=words('no|not|never|dont|wouldnt|cant|cannot|wont|shouldnt|isnt|arent|didnt|avoid|anything but|rather than|forget|nope|nah|stop asking');
const money=words('deal|sold|i accept|i agree|i promise|sign me up|yes please|offer|take it|close the sale|make the sale|purchase this|reserve (it|this)|hold (it|this)|pay you|discount|counteroffer|cash only|dollars?|bucks|grand|i can do|ill do|how much (is (this|that|it|the)|for|does|did|was)|asking price|price tag|cost of this');
const inquiry=words('who|whos|what|whats|how|hows|when|whens|which|where|wheres|why|do|does|did|are|have|has|is|can|could|would|will|may i|tell me|show me|explain|talk about|curious|wondering|any|still');
const aboutArt=words('(your|the|this|other|more|some|any) (other |more )?(art|artworks?|works?|pieces?|prints?|paintings?|photographs?|photos?|pictures?|portfolio)|what (do you|kind of art do you) (paint|make|draw|photograph|create)|see more|show me more');
function choose(table,t,precedence={}){
 const hits=Object.keys(table).filter(k=>table[k].test(t));
 return hits.filter(k=>!hits.some(other=>precedence[other]===k));
}
export function interpret(id,text,eligible,all){
 if(typeof text!=='string'||text.length>300||!text.trim()||!Object.hasOwn(hints,id))return '@unsafe';
 const t=fold(text);
 if(!t)return '@social';
 if(unsafe.test(t)||/[<>]|\u0000/.test(text))return '@unsafe';
 const gate=topic=>eligible.some(n=>n.id===topic)?topic:'@repeat';
 const exact=all.find(n=>fold(n.ask)===t);
 if(exact)return gate(exact.id);
 if(farewell.test(t))return '@exit';
 if(negation.test(t)&&!(id==='teo'&&/^(no rush|no pressure)$/.test(t)))return '@social';
 if(pressure.test(t))return '@pressure';
 if(id==='bob'&&/^(?:it['’]?s\s+)?\$[0-9,]+(?:\.00)?[.,!]?\s+where would you hang it\??$/i.test(text.trim()))return gate('need');
 if(money.test(t)||/[$€£¥]|\d/.test(text))return '@social';
 if(id==='bob'&&words('(blue|green|yellow|white|purple|orange|pink|black) (mitten|glove)').test(t))return '@social';
 if(words('^where (do|did) you (live|grow up|work|go to school)|make you feel|what (would|do) you like to do( for fun)?$').test(t))return '@social';
 if(!inquiry.test(t)&&!/[?？]/.test(text)&&t.split(' ').length>3)return '@social';
 const artist=!!hints[id].practice;
 const specific=choose(hints[id],t,follows[id]);
 let general=choose(artist?commonArtist:commonBuyer,t);
 if(general.length===2&&general.includes('need')&&general.includes('taste')&&
    /^(what|which) (kind|sort|type|style) .+ looking for$/.test(t))general=['taste'];
 // Asking two questions at once should leave the choice with the player.
 if(specific.length>1||!specific.length&&general.length>1)return '@social';
 if(specific.length&&general.length&&/[?？].+\w|\b(and|or|also|plus|but)\b/i.test(text)
   &&general.some(k=>k!==specific[0]))return '@social';
 const topic=specific[0]||general[0];
 if(artist&&!topic&&aboutArt.test(t))return eligible.some(n=>n.id==='practice')?'practice':'@portfolio';
 return topic?gate(topic):'@social';
}
