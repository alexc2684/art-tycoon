// Test data for Harborlight. Kept apart from the owner's real inventory and saves.
export const scenes = { first: 'First visit', return: 'Return visit', offer: 'Negotiation' };
export const limit=3;
export const dollars=n=>'$'+n.toLocaleString('en-US');
const choices=(...items)=>items.map(([id,label])=>({id,label}));
const buy=['price','What’s your budget?'];
const giveSpace=['space','Take all the time you need.'];
const flashback=['mitten','That red mitten on the breakwater?'];
const aboutKid=['family','Who’s the picture for?'];
const sail=['sea','What caught your eye about that sail?'];
const stop=['bye','See you around, Bob.'];
const hardSell=['push','If you like it, buy it today.'];
const first='You’re the kid from the coffee shop. Your gran used to let me look around without buying a thing.';
const mitten='My kid used to wave a red mitten from the breakwater when I came in. Same shade as that sail.';
const house='My youngest just got the keys to a first place. Nothing on the walls yet but a nail and a little dust.';
const bid=2200, ceiling=2500;
function offerChoices(price){
 return choices(['deal','I can do '+dollars(price)+'.'],['counter',price===bid?'Could you meet me at $2,600?':'I can’t go below $2,600.'],['pass','Let’s leave it for today.']);
}
export function start(mode='first',prior=null) {
 if(!Object.hasOwn(scenes,mode)) throw new Error('Unrecognized visit');
 const returning=mode==='return', selling=mode==='offer';
 // Pick a true callback on a linked visit. A standalone return is a preset.
 const memory=returning?(prior?.memory??'mitten'):'';
 const recall=memory==='mitten'?flashback:memory==='home'?['home','How’s the new place coming along?']:['coffee','Coffee’s still on the house.'];
 const line=selling?'You’re asking $2,800 for The Red Sail. I’ve got $2,200. Would that do it?':returning?
   (memory==='mitten'?'Walked past twice. That bit of red still gets me. You remember why?':
    memory==='home'?'Here I am again. Still got a bare wall to do something about.':'Back again. I was hoping you’d still have that red sail.'):first;
 return {mode,opening:line,line,turn:0,mood:returning?'curious':selling?'wistful':'guarded',
  memory,trust:0,amount:selling?bid:null,prop:'none',outcome:'',topic:'',done:false,
  choices:selling?offerChoices(bid):returning?choices(recall,['sea','How was the water this morning?'],hardSell):
   choices(['coffee','Still take your coffee black?'],sail,giveSpace)};
}
const normalize=t=>t.toLowerCase().replace(/[’‘]/g,"'").replace(/-/g,' ').trim();
function valueOf(t) {
 const m=t.replace(/(\d),(?=\d{3}\b)/g,'$1').match(/(?:^|[\s$])(\d+(?:\.\d+)?)\s*(k\b|thousand\b)?/i);
 if(!m) return null;
 const n=Number(m[1])*(m[2]?1000:1);
 return n>0&&n<=1e6&&Number.isInteger(n)?n:null;
}
function classify(t,s){
 if(/\b(who are you|what'?s your name|tell me about yourself|what do you do|live here)\b/.test(t))return 'name';
 if(/\b(how old are you|are you retired|how long have you)\b/.test(t))return 'retire';
 if(/\b(how are you|how's it going|how have you been|how was your day)\b/.test(t))return 'greet';
 if(/\b(sorry|apologi\w*|forgive|my bad)\b/.test(t))return 'sorry';
 if(/\b(what|which)\b.*\b(like|looking for|style|art|kind)\b/.test(t))return 'art';
 if(/\b(shut up|idiot|stupid|loser|moron|old fool|creep|fuck off|jerk|hate you|get lost|get out)\b/.test(t))return 'insult';
 if(/\b(bye|goodbye|good bye|see you|see ya|later bob|gotta go|take care|good day|leave you to it|farewell)\b/.test(t))return 'bye';
 if(/\b(no deal|pass|have to decline|can't do that|keep it|walk away|forget it|no thanks|never mind|not for sale)\b/.test(t)||s.amount&&/^(no|nah|nope)\b/.test(t))return 'pass';
 if(s.amount&&/^(yes|yeah|ok|okay|sure|you got it|sold|deal|sounds good|that works|i accept|agreed|fair enough|done|let's do it)\b/.test(t)&&!valueOf(t))return 'deal';
 if(valueOf(t)&&(s.amount||/[$]|\b(offer|sell|pay|dollars|take|asking|bucks|price|for|how about|do)\b/.test(t)||/^\d/.test(t)))return 'counter';
 if(/\b(no rush|no pressure|take your time|take all|look around|free to|have a look|just look|browse|don't have to|no need|no obligation|welcome to|make yourself|at home|all yours|of course|free to look)\b/.test(t))return 'space';
 if(/\b(buy it|buy now|pay up|hurry|pay me|last chance|only today|wasting|waste|buy something|sold today|pay or|someone else|better buy|gonna buy|going to buy)\b/.test(t))return 'push';
 if(/\b(mitten\w*|glove\w*|breakwater|waving|waved|wave at|little hand)\b/.test(t))return /\b(blue|green|yellow|white|purple|orange|pink|black)\b/.test(t)?'wrong':'mitten';
 if(/\b(coffee|black|sugar|cream|cafe|café|cup|decaf|espresso|milk)\b/.test(t))return 'coffee';
 if(/\b(gran|grandma\w*|grandmother\w*|granny|inherit\w*)\b/.test(t))return 'gran';
 if(/\b(rod|tackle|teach me|take me fishing|let's fish|go fishing|borrow|drive your boat)\b/.test(t))return 'rod';
 if(/\b(house|place|apartment|home|keys|wall|kitchen|nail|hall|move in|moved in)\b/.test(t))return 'home';
 if(/\b(kid\w*|grandkid\w*|daughter|son|family|child\w*|grandchild\w*|who|gift|present|dad|father|proud|grandpa|for you|lucky)\b/.test(t))return 'family';
 if(/\b(price|how much|cost\w*|budget|afford|sale|offer|deal|expensive|less|higher|discount|buy|asking|pay|worth|money|charge|bid|cheap)\b/.test(t))return 'price';
 if(/\b(age|how old|retir\w*|how long|when did you)\b/.test(t))return 'retire';
 if(/\b(your name|introduce)\b/.test(t))return 'name';
 if(/\b(boat\w*|fish\w*|sea|ocean|work|lobster\w*|catch|cod|dock|water|past|sail\w*|haddock|tide\w*|story|trip|trip\w*|weather|job|storm\w*|harbou?r|wharf|red|shore|waves|ship|port)\b/.test(t))return 'sea';
 if(/\b(art\w*|paint\w*|linocut|oil|print|picture|frame\w*|piece|gallery|color|show|looking|caught|eye|interest\w*|landscape|like|draw\w*|brings|after|taste)\b/.test(t))return 'art';
 if(/\b(hi|hey|hello|howdy|morning|how are|how's|welcome|how you|what's up|good to see|good afternoon)\b/.test(t))return 'greet';
 if(/\b(sweet|beautiful|love|lovely|nice|wonderful|great|special|thanks|thank you|glad|beautiful|remember|more|tell me|why|what happened|wow|good|yeah|yes|please)\b/.test(t))return 'kind';
 return 'other';
}
function replies(s) {
 const {memory:m,topic:k,turn:n}=s;
 if(s.amount)return offerChoices(s.amount);
 if(k==='push'||k==='wrong')return choices(['sorry','Sorry, Bob. I got that wrong.'],giveSpace,stop);
 if(s.mode==='return'&&k==='rod')return choices(['kind','I’d be there before sunrise.'],['space','No hurry. I’d enjoy the company.'],stop);
 if(s.mode==='return'&&s.trust>0)return choices(['rod','Think you could teach me to fish?'],['family','You sound proud of your kid.'],giveSpace);
 if(k==='coffee'||k==='greet'||k==='gran'||k==='name'||k==='space')return n===1?choices(sail,aboutKid,hardSell):choices(aboutKid,['space','Stay as long as you like.'],stop);
 if(m==='mitten'&&k!=='mitten'&&s.mode!=='return')return choices(['mitten','Did you wave back?'],['family','Does your kid still live nearby?'],buy);
 if(m==='home')return choices(['home','Where would they hang it?'],['sea','Did they ever fish with you?'],buy);
 if(k==='mitten'||k==='rod')return choices(['family','You must miss those days.'],['sea','Do you still go out every day?'],buy);
 return choices(aboutKid,sail,stop);
}
function bargain(s,k,text) {
 const previous=s.amount, offer=valueOf(text);
 if(k==='price'&&!previous&&s.turn===limit-1)return ['decline',null,'I’ll check the envelope in my tackle box tonight. Best I do that before I make an offer.','No sale'];
 if(k==='pass')return ['decline',null,'No hard feelings. I’ll keep the nail in the wall for now.','No sale'];
 if(k==='deal'&&previous || offer&&offer<=ceiling){
   const amount=offer||previous;
   return ['accept',amount,dollars(amount)+' it is. Wrap it plain. My kid’ll want to open it without me helping.','Sold for '+dollars(amount)];
 }
 if(previous&&s.turn>=1 || s.turn>=2)return ['decline',null,'Can’t stretch that far. I’d still like to come look at it now and then.','No sale'];
 const next=previous?ceiling:bid;
 return ['counter',next,previous?'I can get to $2,500. That’s my last dollar for the picture.':'I’ve got $2,200 set aside. Could you make that work?',''];
}
export function reply(s,raw,action=''){
 const text=raw.trim().slice(0,300);
 if(s.done||!text)return null;
 const selected=s.choices.find(a=>a.id===action&&a.label===text);
 let k=selected?.id||classify(normalize(text),s);
 const n=s.turn+1,again=s.topic===k,ret=s.mode==='return',last=n===limit;
 let {trust,memory,amount}=s, line='',outcome='',intent='chat',price=null,prop='none',mood='curious';
 if(k==='bye'||k==='insult'){
   line=k==='bye'?'Right then. Tide won’t wait for me. See you around.':'I’ll take my business down the street.';
   intent='walk';mood=k==='bye'?'guarded':'annoyed';outcome='Bob left the gallery'; if(k==='insult')trust-=2;
 }else if(k==='push'&&!s.amount){
   trust-=2;mood='annoyed';
   line='I’ve had a lifetime of folks telling me when the tide turns. I can manage without a sales pitch.';
   if(again||last){line='I came in for a look. That’s enough for today.';outcome='Bob left the gallery';intent='walk'}
 }else if(s.amount||['price','counter','deal','pass'].includes(k)){
   const b=bargain(s,k,text);
   [intent,price,line,outcome]=b;
   amount=price;mood=intent==='accept'?'warm':intent==='counter'?'guarded':'wistful';
 }else{
   const knows=memory==='mitten',correct=k==='mitten'&&knows,remembers=ret&&((k==='home'&&memory==='home')||(k==='coffee'&&!knows&&memory!=='home'));
   if(correct||remembers){trust+=2;intent='remember'}
   else if(k==='wrong')trust--;
   else if(['coffee','gran','space','kind','family','home','sea','sorry','rod'].includes(k)&&!again)trust++;
   mood=k==='wrong'?'guarded':trust>=2?'warm':trust<0?'guarded':'curious';
   switch(k){
    case 'coffee':line=remembers?'Black, two sugars. You remember. That shop was the only light on when I came in.':again?'Sugar’s for the second cup. First one’s just to get my hands warm.':'Black. Two sugars. You were the only one who’d fill my thermos before the sun came up.';break;
    case 'gran':line=again?'She kept a chair for me right there by the window.':'She used to pay me in coffee for fixing that door. Still sticks, I see.';break;
    case 'greet':line=again?'Still here. Can’t seem to walk past that boat.':'Afternoon. Been on my feet since four, so I’ll be quick. That little red sail’s got my attention.';break;
    case 'name':line='Bob. Fished out of this cove all my life. For a while there, you knew me as “black, two sugars.”';break;
    case 'wrong':line=knows?'Red, actually. You could pick it out through a mile of fog.':'You’ve got me mixed up with somebody else. I’m here about that boat.';break;
    case 'retire':line='Fifty-six. Supposed to be winding down. Still wake up at four and check the wind.';break;
    case 'rod':line='First thing I’d teach you is how to sit still. Took me half my life to learn.';break;
    case 'mitten':line=correct?(ret?'You remembered. All these years later, I still look for that little hand when I round the point.':'I’d give the horn two taps. Most of the harbor knew when my kid was there.'):'Aye, a red one. My youngest waved it every time I came in past the breakwater.';memory='mitten';break;
    case 'sea':case 'art':
      intent='art';
      if(ret&&k==='sea'&&n===1)line='Flat as a dinner plate. Had my granddaughter out by six and she caught the only fish.';
      else if(knows||again)line='See how low she sits? That’s a boat heading home with a full hold. Best feeling there is.';
      else {line=mitten;memory='mitten';mood='wistful'}break;
    case 'family':case 'home':
      if(memory==='home'||again||remembers)line='Over the kitchen table, I reckon. Some mornings you need a bit of sea with your coffee.';
      else {line=house;if(!knows)memory='home';mood='wistful'}break;
    case 'space':line=again?'Good. I could spend a while with that one.':'Glad you said that. It’s the little boat I keep coming back to.';break;
    case 'sorry':line='Fair enough. We’ve all hauled up an empty trap or two.';break;
    case 'kind':line=knows?'One winter I got home late. That kid stood out there in the dark, still waving.':'It’s for my youngest. Just moved into a place with a view of a brick wall.';if(!knows)memory='home';break;
    default:line=n===1?'I’m a little slow on the uptake today. Half my head’s still out on the water.':'Ask me about that boat and I might have a better answer.';
   }
   if(ret&&trust>=3&&n>=2){
     line=k==='family'?'Prouder than I let on. Here, take my old rod. I’ll teach you the way I taught my kid.':'Here, take my old rod. Meet me at the wharf at six tomorrow and I’ll show you how to use it.';
     intent='milestone';prop='rod';mood='warm';outcome='Bob gave you his fishing rod';
   }else if(last||again&&n===2){
     if(trust<0){line='I’ll leave it there. Good afternoon.';mood='guarded'}
     else if(k==='rod'){line='Come down to the wharf sometime. We’ll see how long you can sit still.'}
     else if(k==='home'){line='Above the kitchen table. I’ll go over tonight and measure the wall.'}
     else if(k==='family'){line=knows?'Just up the hill. First home of their own. I’ll bring them by to see that sail.':'It’s for my youngest’s first home. I’ll measure the wall tonight.'}
     else if(k==='mitten'&&knows){line='Two taps on the horn, every time. Thanks for letting an old man ramble.'}
     else if(k==='mitten'||k==='sea'||k==='art'){line=knows?'I’ll bring my kid by to see that sail. Thanks for listening.':s.memory==='home'?'Every Saturday. I’ll have to bring my kid by to see this one.':'That little boat reminds me of home. I’ll bring my kid by to see it.'}
     else line=trust>=2?'Your gran was good company, too. I’ll come back when the boats are in.':'Time I got back to the wharf. Thanks for the look.';
     if(memory==='mitten'&&!knows||memory==='home'&&k!=='family'&&k!=='home')memory=s.memory;
     outcome='Visit complete';
   }
 }
 if(last&&!outcome)outcome='Visit complete';
 const next={...s,line,turn:n,mood,trust,topic:k,memory,prop,amount,outcome,done:!!outcome};
 next.choices=next.done?[]:replies(next);
 return {next,text,intent,price};
}
export function request(state,decision,turns){
 const {next,text,intent,price}=decision;
 const facts=[
  'You just said: '+state.line.slice(0,210),
  'The owner, mid-20s, worked at the coffee shop before inheriting Grandma’s art gallery. The Red Sail is a linocut.',
  state.mode==='return'?'A repeat visit.':'',
  state.memory==='mitten'?'The owner heard how your youngest waved a red mitten on the breakwater as you motored home.':'',
  next.prop==='rod'?'Offer your old fishing rod for a lesson tomorrow.':next.amount?'Use the authorized price for this simulated negotiation.':'',
  'Story beat for this reply, adapt to their exact words: '+next.line,
  next.done?'This is the last line.':''
 ].filter(Boolean).join(' ');
 return {id:'bob',place:'Harborlight Gallery',city:'Alder Cove',day:state.mode==='return'?2:1,
  work:null,mood:next.mood,amount:price,intent,history:turns.map(t=>({owner:t.text,reply:t.line})),message:text,
  options:next.choices.map(c=>c.label),facts};
}

