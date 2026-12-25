'use strict';
(function(h){
 const {esc,money,icon,btn,by,art,image,face,who,work,B,S,D,panel,place,city,save,hide,toast}=h;
 const first=id=>who(id).name.split(' ')[0];
 const mood=q=>q.emotion.frustration>.55?'upset':q.emotion.boredom>.46?'losing interest':q.readiness>.64?'engaged':q.emotion.mood>.66?'warm':'reserved';
 const price=n=>money(n);
 function showEveryone(){
   const s=h.s,here=h.choicesHere();
   panel(h.locationName(),'Here today',`${here.map(id=>{
     const p=who(id),v=s.visitors.find(x=>x.id===id);
     const hint=v?.studied&&v.focus!=null?'Looking at '+work(v.focus).name:p.job;
     return h.card(face(id),p.name,hint,'chat:'+id)
   }).join('')||'<p>It’s quiet here right now.</p>'}
   ${place()==='gallery'?s.staff.map(i=>h.card(HarborPortrait(i+44,48),staff[i].name,staff[i].job,'assist:'+i)).join(''):''}
   ${place()==='gallery'&&!s.open?btn('openNow','Open gallery','primary'):''}
   ${place()==='fair'?btn('fairboard','Visit the booths','listen'):''}
   ${btn('map','Go somewhere else '+icon('arrow'),'textbtn')}`,'small')
 }
 function waiting(id,job,name,portrait){
   panel(job,name,`<div class="speech">${portrait}<div class="loadingLine" role="status" aria-label="Thinking"><i></i><i></i><i></i></div></div>`,'sideTalk');
   h.busy=true;const ticket=h.ticket;
   return ticket;
 }
 async function phrase(packet){
   const s=h.s;
   const native=window.webkit?.messageHandlers?.galleryVoice;
   if((!native&&!/^https?:$/.test(location.protocol))||s.localOnly||h.noService)return null;
   const controller=h.abort=new AbortController(),timeout=setTimeout(()=>controller.abort(),11000);
   try{
     let result;
     if(native)result=await Promise.race([native.postMessage(packet),new Promise(resolve=>controller.signal.addEventListener('abort',()=>resolve(null)))]);
     else{
       const response=await fetch('api/dialogue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet),signal:controller.signal});
       if(!response.ok){if([403,404,405,503].includes(response.status))h.noService=true;return null}
       result=await response.json();
     }
     if(result?.reason==='not_configured')h.noService=true;
     if(result?.fallback||!result?.line)return null;
     if(!['gpt-6-luna','gpt-6.2-sol'].includes(result.model))return null;
     return result;
   }catch{return null}finally{clearTimeout(timeout);if(h.abort===controller)h.abort=null}
 }
 function cancel(){h.busy=false;h.abort?.abort();h.abort=null}
 function greetingTopic(id,q){
   if(q.lost||q.grudges.length)return 'grudge';
   if(q.promise)return 'promise';
   if(place()==='gallery'&&q.returnFor!=null&&S.stock(h.s).includes(q.returnFor))return 'studio';
   if(q.favorDue&&q.favorDue<=h.s.day&&!q.thanked)return 'thanks';
   if(q.memory.purchases.length>0&&q.lastThanks!==q.memory.purchases.length)return 'collection';
   if(place()==='gallery')return 'gallery';
   if(q.updateDue&&q.updateDue<=h.s.day)return 'news';
   return 'local'
 }
 // Favors only appear once a relationship exists. Each item can actually be
 // borrowed or supplied in the scene, and the later line refers to that item.
 function favorFor(id,q){
   const artist=D.catalog.tastes[who(id).likes[0]].split(' — ')[0];
   const requests=[
    ['Could I borrow a catalogue? I’d like to see more by '+artist+'.','Of course. Take this copy.','Thanks. I’ll drop it back at the gallery.','I left the catalogue in your mailbox. I marked my favorite page.'],
    ['Could I have a couple of gallery cards? A friend asked me for the address.','Sure, here are two.','Thanks. My handwriting would’ve sent them to the wrong street.','Those cards came in handy. My friend wanted one for a neighbor, too.'],
    ['Could you write down the name of that artist, '+artist+'? I want to look up the rest of their work.','Sure. I’ll put it on the back of this card.','Thanks, I’ll look them up when I get home.','I found a whole series by '+artist+'. Thanks for writing the name down.'],
    ['Could I borrow your tape measure? I want to check how much wall space I have.','Sure. Bring it back when you’re done.','Thanks. I’ve been guessing and I don’t trust my eye.','Your tape measure’s back on the desk. I was off by a good six inches.']
   ];
   const [line,help,reply,later]=requests[q.requestKind??0];
   return {line,help,reply,later}
 }
 function baseLine(id,a,w,q,d,k,scene){
   const story=D.lines[id],friend=who(D.minds[id].peer),title=work(w)?.name||'this one';
   const priceTag=money(d.amount),last=q.memory.purchases.at(-1);
   if(a==='greet'){
    if(scene)return scene.line;
    if(q.topic==='grudge')return q.grudges.at(-1)?.reason==='Missed a promise'?'I waited for those measurements. I wish you’d let me know.':'Last time I felt pushed into making a decision.';
    if(q.topic==='promise')return 'Did you get the measurements for '+(work(q.promise.work)?.name||'that piece')+'?';
    if(q.topic==='studio')return 'I went to the studio with '+friend.name.split(' ')[0]+'. I want another look at '+work(q.returnFor).name+'.';
    if(q.topic==='thanks')return favorFor(id,q).later;
    if(q.topic==='collection')return 'I’m glad I went with '+work(last.work).name+'. I keep noticing new things in it.';
    if(q.topic==='news')return story.later;
    if(!q.enteredGallery&&S.stock(h.s).length)return story.gallery;
    if(!S.stock(h.s).length)return 'Looks like I caught you between shows. I’ll come back when the work’s up.';
    if(q.enteredGallery===h.s.day)return 'I’m still looking around, thanks.';
    return q.galleryWork!=null&&S.stock(h.s).includes(q.galleryWork)?'I came back for another look at '+work(q.galleryWork).name+'.':'Good to see you. What’s on the walls today?';
   }
   if(a==='reply'||a==='follow')return k.line;
   if(a==='personal')return story.day;
   if(a==='ask')return story.answer;
   if(a==='finish')return story.reply;
   if(a==='favor')return favorFor(id,q).line;
   if(a==='help')return favorFor(id,q).reply;
   if(a==='studio')return 'Tomorrow works. I’ll ask '+friend.name.split(' ')[0]+' to come along.';
   if(a==='gossip')return 'I know '+friend.name+'. If you two haven’t met yet, I think you’d get along.';
   if(a==='invite')return 'I’d like that. I’ll stop by when you open.';
   if(a==='promise')return 'Thanks. I’ll check how much space I have in the meantime.';
   if(a==='deliver')return 'Thanks for remembering. Now I can see how much room it needs.';
   if(a==='apologize')return 'I appreciate you saying that. Let’s start over.';
   if(a==='pressure')return 'I don’t like being rushed. I’ll pass.';
   if(a==='space')return 'Thanks. I’ll let you know if I have any questions.';
   if(a==='proof')return 'Thanks. I like knowing the artist signed off on it.';
   if(a==='chat')return story.taste;
   if(a==='free')return 'Sorry, I missed that. Could you say it again?';
   if(d.intent==='over_budget')return 'That’s more than I can spend.';
   if(d.intent==='unavailable')return 'I’ll have to leave it for another time.';
   if(d.intent==='unconvinced')return 'I don’t think '+title+' is for me.';
   if(d.intent==='accept')return 'Yes, I’ll take '+title+' for '+priceTag+'.';
   if(d.intent==='counter')return 'Would you take '+priceTag+'?';
   if(d.intent==='consider')return 'I’d like to think it over before I commit.';
   if(d.fit&&w!=null){
     if(q.interest[w]>=.45&&!who(id).likes.includes(work(w).a))return 'I didn’t expect to like it this much. The studio visit made a difference.';
     if(title==='Last Light')return 'That one lit window makes me wonder who’s still up in the cottage.';
     if(title==='Three Pears')return 'I like the purple in the shadows. I wouldn’t have thought to put it next to that yellow.';
     if(title==='The Red Sail')return 'I like how the sail catches the wind. You can almost feel the boat tip.';
     if(w>=96)return 'I’d like to take a closer look at '+title+'.';
     return [
       'I keep going back to those windows. Each one looks like a different evening.',
       'You can see the cut edges up close. From here it all fits together.',
       'I like the way the light falls across the table.',
       'I love what the black and white does to that street.',
       'Look at that brushwork. I’d like to stand back and see the whole thing.',
       'I didn’t see the individual threads until I got close.',
       'I like how the reflection curves around the surface.',
       'It feels like someone just stepped out of the room.',
       'That bit of light on the pavement caught my eye.',
       'I thought it was all one color from over there.',
       'I like those little lines the blade leaves in the print.',
       'You can almost see the next step.',
       'It’s the water that does it for me. Right where the wave breaks.',
       'I keep looking at the pattern in the fabric.',
       'I like that you can still see the older paint underneath.',
       'Those shadows make me want to see what’s around the corner.',
       'I didn’t know a leaf could leave that much detail on paper.',
       'I like how far back you can see in this one.',
       'I didn’t expect it to be that size. I’d love to see it from the side.',
       'That reminds me of my first train ride into the city.',
       'Up close, I can see how much work went into fitting those pieces together.',
       'I keep looking at the sky over those boats.',
       'Those petals are so thin you can almost see through them.',
       'I like the shadow it casts almost as much as the piece itself.'
     ][work(w).a]
   }
   return 'Could I have a closer look?'
 }
 function choices(id,q,act,w,d,k,scene){
   const at=place()==='gallery',story=D.lines[id],list=[];
   const add=(action,label,more={})=>list.push({action,label,...more});
   if(q.grudges.length){
     if(q.days.apologize!==h.s.day)add('apologize',q.grudges.at(-1).reason==='Missed a promise'?'I’m sorry I left you waiting.':'I’m sorry I pushed you.');
     if(q.lost||act==='greet')return list
   }
   if(d.intent==='accept'||d.intent==='counter')return list;
   if(scene)return scene.options;
   if(act==='favor'){add('help',favorFor(id,q).help);return list}
   if(act==='personal'){add('ask',story.ask);return list}
   if(act==='ask'){add('finish',story.follow);return list}
   if(act==='reply'&&k.ask)return [{action:'follow',label:k.ask,k:{line:k.answer}}];
   const day=h.s.day;
   if(q.promise)add('deliver','Here are the measurements I promised.');
   if(at){
     if(S.canArrange(h.s,id,w))add('studio','Would you and '+first(D.minds[id].peer)+' like to visit the studio tomorrow?',{w});
     if(q.days.chat!==day)add('chat','What kind of art do you like?');
     if(w!=null&&q.days.art!==day)add('art','What do you think of '+work(w).name+'?',{w});
     if(q.days.space!==day)add('space','I’ll give you a minute.');
     if(w!=null&&q.days.proof!==day)add('proof','Here’s the artist’s signed record.',{w});
     if(w!=null&&!q.promise&&q.days.promise!==day)add('promise','I can get the dimensions for you.',{w});
   }else{
     if(!q.days.personal&&act!=='free'&&act!=='invite')add('personal','How’s your day going?');
     if(q.friendship>=.1&&q.days.chat!==day)add('chat','What kind of art do you like?');
     if(!h.s.queue.includes(id)&&q.friendship>.09)add('invite','You’re welcome to stop by the gallery.');
     if(q.friendship>.17&&q.days.gossip!==day)add('gossip','Anyone around here I should meet?');
     if(q.days.favor!==day&&!q.favors.length&&q.friendship>.2)add('favor','Anything I can help you with?');
   }
   return at?list.slice(0,3):list
 }
 function render(ctx){
  const {id,q,w,options,line,decision:d}=ctx,p=who(id),s=h.s,x=w==null?null:work(w);
  const at=place()==='gallery',offer=d.intent==='counter',accepted=d.intent==='accept';
  const topicActions=['chat','invite','gossip','favor'];
  const links=options.map((o,j)=>({button:btn('say:'+j,esc(o.label)+icon('arrow',16),''),extra:!at&&topicActions.includes(o.action)}));
  const prompts=links.filter(l=>!l.extra).map(l=>l.button).join('');
  const otherTopics=links.filter(l=>l.extra).map(l=>l.button).join('');
  const terms=(x&&at)?`<div class="bayDeal">${image(w)}<div class="grow"><b>${esc(x.name)}</b><small>${x.artist} · ${money(x.price)}</small></div>
    ${!offer&&!accepted?btn('price:'+w,'Offer','outline'):''}</div>`:'';
  const deal=accepted?btn('sell','Sell for '+money(d.amount)+icon('arrow'),'primary'):offer?
     `<div class="choices">${btn('acceptBid','Accept '+money(d.amount)+icon('check'),'')}${btn('price:'+w,'Counteroffer '+icon('arrow'),'')}</div>`:'';
  const extras=[];
  if(!accepted&&!q.lost){
   if(at){
    extras.push(btn('show','Show art',''));
    if(w!=null&&q.days.proof!==s.day&&!options.some(o=>o.action==='proof'))extras.push(btn('proof','Show records',''));
    if(!q.days.pressure||q.days.pressure!==s.day)extras.push(btn('push','Press for a decision','warn'));
   }
   if(otherTopics)extras.push(btn('topics','Change subject',''));
   if(at&&!q.days.help&&!offer&&ctx.act!=='favor'&&q.friendship>.2&&!options.some(o=>o.action==='favor'))extras.push(btn('askFavor','Offer help',''));
   if(!h.noService&&!s.localOnly&&(['127.0.0.1','localhost'].includes(location.hostname)||h.lastModel?.startsWith('gpt-')||window.webkit?.messageHandlers?.galleryVoice))extras.push(btn('write','Type a reply',''));
  }
  const heading=q.memory.conversations.length===1&&!q.memory.purchases.length?p.job:p.job+' · '+S.rank(s,id);
  panel(heading,p.name,`<div class="speech">${face(id,75)}<p class="quote">“${esc(line)}”</p></div>
    ${prompts?`<div class="choices">${prompts}</div>`:''}${terms}${deal}
    ${extras.length?`<div class="miniActions">${extras.join('')}</div>`:''}<div id="moreTopics" class="choices" hidden>${otherTopics}</div><div id="writeHere"></div>
    <div class="actions">${btn('dismiss',at?'Let them look':'See you around','textbtn')}${at?btn('bye','Say goodbye','textbtn'):btn('neighbors','Others here','textbtn')}</div>`,'sideTalk');
  h.chat=ctx;
 }
 // Keep a suggested reply attached to its own action. Free-form suggestions
 // can only send text. The price controls remain the only way to make a bid.
 function consistent(line,seed,linked,options){
   // Preserve the premise of an authored follow-up. Never display the player's
   // pending question as the visitor's speech, even if generation drifts.
   const clean=t=>t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
   if(options.some(o=>(' '+clean(line)+' ').includes(' '+clean(o.label)+' ')))return false;
   if(!linked)return true;
   if(line.includes('?')&&!seed.includes('?'))return false;
   const words=clean(seed).split(' ').filter(w=>w.length>3);
   const actual=new Set(clean(line).split(' '));
   return words.filter(w=>actual.has(w)).length>=Math.ceil(words.length*.65)
 }
 function suggestions(answer){
   if(!answer?.choices?.length)return [];
   return [...new Set(answer.choices)].filter(label=>label.length<=88&&!/^(ask|say|tell (?:him|her|them)|express|share|mention|suggest|comment|follow up|offer|react|find out|wonder|describe|respond|request)\b/i.test(label)&&
     !/\$|\b(?:owner|customer|buyer|npc|ask a|follow.up|respond to|acknowledge|I’ll pay|I accept|sold)\b/i.test(label))
     .slice(0,2).map(label=>({action:'free',label}))
 }
 async function talk(id,a='greet',message='Hello.',w,amount,k){
   const s=h.s;if(!h.choicesHere().includes(id)||h.busy)return;
   const at=place()==='gallery',v=s.visitors.find(v=>v.id===id),p=who(id),before=S.get(s,id);
   const prior=s.social[id],resume=prior.pausedChat;
   if(a==='greet'&&!at&&resume?.place===place()&&resume.day===s.day&&!prior.lost&&!prior.grudges.length&&!prior.promise){
     return render({...resume,id,q:prior,w:null,decision:prior.decision})
   }
   if(w===undefined)w=at?(v?.focus??S.focus(s,id)):null;
   if(w!=null&&!S.stock(s).includes(w)){w=null;if(v)v.focus=null}
   if(v&&w!=null)v.focus=w;
   const raw=S.turn(s,id,{action:a,work:w,price:amount,place:place(),message});
   const q=raw.q,d=q.decision;
   // Preserve earlier conversations in the save. Only send turns written
   // under the new script to the model, so retired setups cannot leak back.
   if(!q.conversationVersion){
     q.conversationVersion=2;q.currentTurns=0;
     q.introduced=before.history.length>1||before.bought.length>0||!!q.promise;
   }
   const known=!!q.introduced;
   if(a==='greet')q.topic=greetingTopic(id,q);
   const scene=a==='greet'&&q.topic==='local'?BayScenes.opening(s,id,place(),known):null;
   if(a==='favor')q.requestKind=at?id%4:id%2;
   if(a==='help'){q.favorDue=s.day+2;s.rep=Math.min(100,s.rep+1)}
   if(a==='invite'&&!s.queue.includes(id))s.queue.push(id);
   if(a==='art'&&d.fit)q.galleryWork=w;
   const fallback=baseLine(id,a,w,q,d,k,scene);
   const options=choices(id,q,a,w,d,k,scene),talkingMoney=d.amount!=null;
   const intent=({listen:'greet',explain:'chat',interested:'interest',unavailable:'decline',over_budget:'decline',unconvinced:'decline',banter:'chat',consider:'interest'})[d.intent]||d.intent;
   const kind=({help:'milestone',gossip:'gossip',promise:'promise',studio:'milestone',deliver:'remember',invite:'promise',apologize:'milestone',art:'art',favor:'favor',free:'chat',greet:known?'remember':'greet'})[a]||(['close','offer'].includes(a)&&!talkingMoney?'milestone':intent);
   const social=!at&&!['chat','invite','deliver','studio','favor','help'].includes(a);
   const linked=options.some(o=>['follow','ask','finish'].includes(o.action));
   const facts=[
    a==='free'?'Respond directly to the latest question. The suggested lines are for the player to say next.':
      'Your answer, in your own voice: “'+fallback+'”',
    social?'Keep to this conversation. No new topic.':'',
    a==='art'?'You '+(d.fit?'like':'do not usually collect')+' this artist.':'',
    talkingMoney?(d.intent==='counter'?'Make this exact bid.':'Agree to this exact price.'):'',
    at&&w>=96?'The work under discussion is '+work(w).name+' by '+work(w).artist+' ('+work(w).medium+').':'',
    ...raw.facts
   ].filter(Boolean).join(' ').slice(0,890);
   const history=q.currentTurns?before.history.slice(-Math.min(5,q.currentTurns)):[];
   const payload={id,intent:kind,work:at&&w!=null&&w<96?w:null,amount:d.amount,place:h.locationName(),city:city(s.city),day:s.day,mood:mood(q),facts,history,message:message.slice(0,500),
     options:a==='free'?['Can you tell me more about that?','How did you feel about it?']:[]};
   // The first outside greeting is a complete exchange with two authored
   // branches. It is immediate, and cannot be rewritten independently of them.
   let answer=null;
   const callback=a==='greet'&&['news','collection','thanks','grudge','studio','promise'].includes(q.topic);
   if(!scene&&!callback){
     const ticket=waiting(id,p.job,p.name,face(id,75));
     answer=await phrase(payload);
     if(ticket!==h.ticket||h.s!==s)return;
     h.busy=false;
     const needsDetail=linked||a==='chat'||(at&&a==='greet'&&!q.enteredGallery);
     if(answer&&!consistent(answer.line,fallback,needsDetail,options))answer=null;
     h.lastModel=answer?.model||'offline';
   }
   if(a==='greet'){
     q.introduced=true;
     if(at)q.enteredGallery=s.day;
     if(q.topic==='thanks')q.thanked=true;
     if(q.topic==='collection')q.lastThanks=q.memory.purchases.length;
     if(q.topic==='news')delete q.updateDue;
   }
   if(a==='finish')q.updateDue=s.day+1;
   const line=answer?.line||fallback;
   const shown=a==='free'?[...suggestions(answer),...options.filter(o=>!at&&['invite','chat','favor','gossip'].includes(o.action))]:options;
   if(!at&&(linked||scene))q.pausedChat={act:a,day:s.day,place:place(),options:shown,line};
   else delete q.pausedChat;
   q.currentTurns=Math.min(5,q.currentTurns+1);S.remember(s,id,message,line);
   render({id,act:a,q:s.social[id],decision:d,options:shown,w,line,source:answer?.model||'written'})
 }
 function turn(action,message,w,price,k){
   const c=h.chat;if(c)return talk(c.id,action,message,w===undefined?c.w:w,price,k)
 }
 function offer(w,proposed){
   const {id}=h.chat,x=work(w),s=h.s;
   const minimum=Math.round(x.price*.55/25)*25;
   panel(who(id).name,'Name a price',`<div class="bayDeal">${image(w)}<div><h3>${esc(x.name)}</h3><small>Listed at ${money(x.price)}</small></div></div>
    <label class="priceLabel">Your price ($)<input type="number" id="askPrice" value="${x.price}" min="${minimum}" max="${x.price}" step="1" inputmode="numeric"></label>
    <input type="range" id="haggle" min="${minimum}" max="${x.price}" step="25" value="${x.price}" aria-label="Negotiate price">
    <div id="netPreview"></div>${btn('makeOffer:'+w,'Make offer '+icon('arrow'),'primary')}${btn('restoreChat','Back','textbtn')}`,'small');
   const price=by('askPrice'),slider=by('haggle');
   function update(){const n=price.valueAsNumber;const valid=Number.isInteger(n)&&price.checkValidity();by('netPreview').textContent=valid?money(B.take(s,w,n))+' to the gallery':money(minimum)+' – '+money(x.price);h.layer.querySelector('[data-act^="makeOffer"]').disabled=!valid}
   if(proposed!==undefined){price.value=proposed;slider.value=proposed}
   price.oninput=()=>{slider.value=price.value;update()};slider.oninput=()=>{price.value=slider.value;update()};update();
 }
 function sell(){
   const {id,w,decision}=h.chat,p=decision.amount,s=h.s;
   if(!S.canSell(s,id,w,p)||!s.visitors.some(v=>v.id===id)||!B.book(s,id,w,p)){hide();return toast('That offer is no longer available.')}
   S.sold(s,id,w,p);s.visitors=s.visitors.filter(v=>v.id!==id);
   const net=B.take(s,w,p);h.refresh();
   panel('Sold · '+who(id).name,work(w).name,`<div class="receipt">${face(id,82)}${image(w)}</div>
     ${h.row('Sale price',money(p))}${h.row('To the artist',money(p-net))}${h.row('To the gallery',money(net))}
     ${btn('works','Hang the next work '+icon('arrow'),'primary')}${btn('dismiss','Back to gallery','textbtn')}`,'small');
 }
 function assistSale(v){
   const s=h.s,q=s.social[v.id];if(!q?.met||q.lost||q.readiness<.48||s.assisted>=2)return;
   const w=v.focus;if(w==null||!S.stock(s).includes(w))return;
   const n=work(w).price;S.turn(s,v.id,{action:'close',work:w,price:n,place:'gallery'});
   if(S.canSell(s,v.id,w,n)&&B.book(s,v.id,w,n)){S.sold(s,v.id,w,n);s.assisted=(s.assisted||0)+1;B.note(s,'Omar Vega',first(v.id)+' took '+work(w).name+' for '+money(n)+'.')}
 }
 function show(){
   const s=h.s;panel('Viewing with '+first(h.chat.id),'Choose a painting',`<div class="displayWall">${S.stock(s).map(id=>btn('discuss:'+id,image(id)+'<b>'+esc(work(id).name)+'</b>','bayTile')).join('')||'Hang a painting first.'}</div>${btn('restoreChat','Back','textbtn')}`,'small')
 }
 h.register({chat:id=>talk(+id),talk:id=>talk(+id),neighbors:showEveryone,openNow:()=>{hide();h.act('door')},say:i=>{const o=h.chat.options[+i];if(o)return turn(o.action,o.label,o.w,null,o.k)},
 proof:()=>turn('proof','I can show you the artist’s signed record.'),push:()=>turn('pressure','I need an answer right now.'),inviteGuest:()=>turn('invite','Come by the gallery when we open.'),askFavor:()=>turn('favor','What can I help you with?'),
 price:i=>offer(+i),makeOffer:i=>{const n=by('askPrice').valueAsNumber;if(by('askPrice').checkValidity()&&Number.isInteger(n))return turn('offer','How about '+price(n)+'?',+i,n)},
 acceptBid:()=>{const c=h.chat;return turn('close','I can do '+price(c.decision.amount)+'. Shall we make it official?',c.w,c.decision.amount)},
 sell,show,discuss:i=>turn('art','What do you think of '+work(+i).name+'?',+i),restoreChat:()=>render(h.chat),
 showTo:i=>panel('On view',work(+i).name,h.s.visitors.map(v=>h.card(face(v.id),who(v.id).name,'Show this work','present:'+v.id+':'+i)).join(''),'small'),
 present:(id,w)=>talk(+id,'art','What do you think of '+work(+w).name+'?',+w),
 topics:()=>{const box=by('moreTopics');box.hidden=!box.hidden;if(!box.hidden)box.scrollIntoView({block:'nearest'})},
 write:()=>{by('writeHere').innerHTML=`<form class="talkBox"><input id="writeText" maxlength="340" autocomplete="off" placeholder="Say something…" aria-label="Your reply">${btn('sendLine','Send','primary')}</form>`;by('writeText').focus();by('writeHere').querySelector('form').onsubmit=e=>{e.preventDefault();h.act('sendLine')}},
 sendLine:()=>{
   const msg=by('writeText').value.trim(),w=h.chat?.w;
   const bid=msg.match(/(?:\$\s*|\b(?:how about|would you take|i can do|for)\s+)(\d{1,3}(?:,\d{3})+|\d{3,6})\b/i);
   if(place()==='gallery'&&w!=null&&bid)return offer(w,Number(bid[1].replaceAll(',','')));
   if(msg)return turn('free',msg)
 },
 bye:()=>{const s=h.s;s.visitors=s.visitors.filter(v=>v.id!==h.chat.id);hide()}
 });
 Object.assign(h,{phrase,waiting,cancel,assistSale})
})(window.Bay);
