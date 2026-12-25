'use strict';
(function(h){
 const {esc,money,icon,btn,by,art,image,face,who,work,B,S,D,panel,place,city,save,hide,toast}=h;
 const first=id=>who(id).name.split(' ')[0];
 const mood=q=>q.emotion.frustration>.55?'upset':q.emotion.boredom>.46?'losing interest':q.readiness>.64?'engaged':q.emotion.mood>.66?'warm':'reserved';
 const original=i=>people[i]||newNeighbors[i-24]?.person;
 const taste=i=>buyerVoices[i]?.art||newNeighbors[i-24]?.voice?.art||'I keep thinking about '+D.catalog.tastes[who(i).likes[0]].split(' — ')[1]+'.';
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
   if(q.returnFor!=null&&S.stock(h.s).includes(q.returnFor))return 'studio';
   if(q.favorDue&&q.favorDue<=h.s.day&&!q.thanked)return 'thanks';
   if(q.memory.purchases.length>0&&q.lastThanks!==q.memory.purchases.length)return 'collection';
   if(place()!=='gallery'&&neighborStories[id])return 'story';
   return 'hello'
 }
 function favorFor(id,q){
   if(cameos[id]&&(q.favorLocation||place())==='gallery')return cameos[id];
   const target=D.catalog.tastes[who(id).likes[0]].split(' — ')[0];
   return {line:'Do you have a spare catalogue? I’d like to see more by '+target+'.',help:'Lend the catalogue',
     reply:'Thanks. I’ll bring it back when I’m done.',later:'I left the catalogue in your mailbox. I marked a page by '+target+' with a paper clip.'}
 }
 function baseLine(id,a,w,q,d){
   const p=who(id),x=original(id),story=neighborStories[id],friend=who(D.minds[id].peer),title=work(w)?.name||'this one';
   const priceTag=money(d.amount),last=q.memory.purchases.at(-1);
   if(a==='greet'){
    if(q.topic==='grudge')return q.grudges.at(-1)?.reason==='Missed a promise'?'I waited for those measurements. I wish you’d let me know.':'I haven’t forgotten how you pushed me last time.';
    if(q.topic==='promise')return 'Did you get those measurements for me?';
    if(q.topic==='studio')return 'I went to the studio with '+friend.name.split(' ')[0]+'. I want another look at '+work(q.returnFor).name+'.';
    if(q.topic==='thanks'){q.thanked=true;return favorFor(id,q).later}
    if(q.topic==='collection'){q.lastThanks=q.memory.purchases.length;return story?.collector?.replace('{title}',work(last.work).name)||'I finally found a spot for '+work(last.work).name+'.'}
    if(q.topic==='story'){
      if(q.storyChoice==null)return story.question;
      if(q.followed&&q.friendship>.32&&q.storyDay<h.s.day)return story.friend;
      return story.options[q.storyChoice][q.followed?(q.storyDay===h.s.day?3:4):1];
    }
    if(place()!=='gallery'){
      if(q.memory.visits.length>1)return story?.friend||'How are things at the gallery?';
      const name=first(id);
      if(place().startsWith('house'))return 'Hi, I’m '+name+'. Come in. You must be the one who took over the gallery.';
      if(place()==='cafe')return 'Go ahead, I’m still deciding. I’m '+name+', by the way.';
      if(place()==='grocery')return 'I think you dropped your receipt. I’m '+name+'.';
      if(place()==='fair')return 'I’m '+name+'. Have you had a chance to see the booths yet?';
      return 'I’m '+name+'. Have we met? I think I’ve seen you at the gallery.'
    }
    return q.memory.visits.length>1?'I wanted to see what you’ve hung since I was here last.':x?.intro||'I’m just looking around. Could you tell me about the show?';
   }
   if(a==='reply')return story.options[q.storyChoice][1];
   if(a==='follow')return story.options[q.storyChoice][3];
   if(a==='favor')return favorFor(id,q).line;
   if(a==='help')return favorFor(id,q).reply;
   if(a==='studio')return 'Tomorrow works. I’ll ask '+friend.name.split(' ')[0]+' to come along.';
   if(a==='gossip')return 'You might like '+friend.name+'. We keep crossing paths in town.';
   if(a==='invite')return 'I’d like that. I’ll come by when you open.';
   if(a==='promise')return 'All right. Let me know when you have the measurements.';
   if(a==='deliver')return 'Thanks for remembering. Now I can see how much room it needs.';
   if(a==='apologize')return 'I appreciate you saying that. Let’s take this slowly.';
   if(a==='pressure')return 'I don’t like being rushed. I’ll pass.';
   if(a==='experience')return 'Seeing how it was made changed my mind about '+title+'. I’d like to look again.';
   if(a==='space')return 'Thank you. It’s easier to picture it at home when I’ve got a minute.';
   if(a==='proof')return 'Thanks. I like knowing the artist signed off on it.';
   if(a==='chat')return taste(id);
   if(a==='free')return 'I’m not quite sure how to answer that. Could we start with the work?';
   if(d.intent==='over_budget')return 'I like it, but that’s more than I can spend.';
   if(d.intent==='unavailable')return 'I’ll have to leave it for another time.';
   if(d.intent==='unconvinced')return 'I’d pass on '+title+'. '+taste(id);
   if(d.intent==='accept')return 'Yes, I’ll take '+title+' for '+priceTag+'.';
   if(d.intent==='counter')return 'Could we start at '+priceTag+'?';
   if(d.intent==='consider')return 'I’m interested. I’d like to understand a little more about it before I decide.';
   return 'I keep coming back to '+title+'. '+taste(id)
 }
 function choices(id,q,act,w,d){
   const here=place(),at=here==='gallery',story=neighborStories[id],list=[];
   const add=(action,label,more={})=>list.push({action,label,...more});
   if(q.grudges.length){
     if(q.days.apologize!==h.s.day)add('apologize',q.grudges.at(-1).reason==='Missed a promise'?'I’m sorry I left you waiting.':'I’m sorry I pushed you.',{fixed:true});
     if(q.lost||act==='greet')return list
   }
   if(d.intent==='accept'||d.intent==='counter')return list;
   if(!at&&story&&q.topic==='story'&&q.storyChoice==null&&act==='greet')return story.options.map(([label],k)=>({action:'reply',label,k,fixed:true}));
   if(act==='favor'){add('help',favorFor(id,q).help,{fixed:true});return list}
   if(!at&&story&&q.topic==='story'&&q.storyChoice!=null&&!q.followed&&['reply','greet'].includes(act)){
     add('follow',story.options[q.storyChoice][2],{fixed:true});return list;
   }
   const day=h.s.day;
   if(q.promise)add('deliver','Here are the measurements I promised.');
   if(at){
     if(S.canArrange(h.s,id,w))add('studio','Would you and '+first(D.minds[id].peer)+' like to visit the studio tomorrow?',{fixed:true,w});
     if(q.days.chat!==day)add('chat','What catches your eye?');
     if(w!=null&&q.days.art!==day)add('art','What do you think of '+work(w).name+'?',{w});
     if(q.days.space!==day)add('space','I’ll give you a minute.');
     if(w!=null&&q.days.proof!==day)add('proof','Here’s the artist’s signed record.',{w});
     if(w!=null&&!q.promise&&q.days.promise!==day)add('promise','I can get the dimensions for you.',{w});
   }else{
     if(q.days.gossip!==day)add('gossip','Who do you know around here?');
     if(q.days.favor!==day&&!q.favors.length&&q.friendship>.09)add('favor','Need a hand with anything?');
     if(q.friendship>=.1&&q.days.chat!==day)add('chat',story?.artAsk||'What kind of art do you like?');
     if(!h.s.queue.includes(id)&&q.friendship>.09)add('invite','Stop by the gallery sometime.');
   }
   return list.slice(0,3)
 }
 function render(ctx){
  const {id,q,w,options,line,decision:d}=ctx,p=who(id),s=h.s,x=w==null?null:work(w);
  const at=place()==='gallery',offer=d.intent==='counter',accepted=d.intent==='accept';
  const prompts=options.map((o,j)=>btn('say:'+j,esc(o.spoken||o.label)+icon('arrow',16),'')).join('');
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
   }else if(!s.queue.includes(id)&&q.friendship>=.09&&!options.some(o=>o.action==='invite'))extras.push(btn('inviteGuest','Invite over',''));
   if(!q.days.help&&ctx.act!=='favor'&&q.friendship>.17&&!options.some(o=>o.action==='favor'))extras.push(btn('askFavor','Offer help',''));
   if(!h.noService&&!s.localOnly&&(/^https?:$/.test(location.protocol)||window.webkit?.messageHandlers?.galleryVoice))extras.push(btn('write','Type a reply',''));
  }
  panel(p.job+' · '+S.rank(s,id),p.name,`<div class="speech">${face(id,75)}<p class="quote">“${esc(line)}”</p></div>
    ${prompts?`<div class="choices">${prompts}</div>`:''}${terms}${deal}
    ${extras.length?`<div class="miniActions">${extras.join('')}</div>`:''}<div id="writeHere"></div>
    <div class="actions">${btn('dismiss',at?'Let them look':'See you around','textbtn')}${at?btn('bye','Say goodbye','textbtn'):btn('neighbors','Others here','textbtn')}</div>`,'sideTalk');
  h.chat=ctx;
 }
 async function talk(id,a='greet',message='Hello.',w,amount,k){
   const s=h.s;if(!h.choicesHere().includes(id)||h.busy)return;
   const v=s.visitors.find(v=>v.id===id),p=who(id),before=S.get(s,id),firstVisit=!before.met;
   if(w===undefined)w=place()==='gallery'?(v?.focus??S.focus(s,id)):null;
   if(w!=null&&!S.stock(s).includes(w)){w=null;if(v)v.focus=null}
   if(v&&w!=null)v.focus=w;
   const raw=S.turn(s,id,{action:a,work:w,price:amount,place:place(),message});
   const q=raw.q,d=q.decision,story=neighborStories[id];
   if(a==='greet')q.topic=greetingTopic(id,q);
   if(a==='favor')q.favorLocation=place();
   if(a==='reply'){q.storyChoice=k;q.storyDay=s.day}
   if(a==='follow'){q.followed=true;q.storyDay=s.day}
   if(a==='help'){q.favorDue=s.day+2;s.rep=Math.min(100,s.rep+1)}
   if(a==='invite'&&!s.queue.includes(id))s.queue.push(id);
   const fallback=baseLine(id,a,w,q,d);
   const options=choices(id,q,a,w,d),talkingMoney=d.amount!=null;
   const intent=({listen:'greet',explain:'chat',interested:'interest',unavailable:'decline',over_budget:'decline',unconvinced:'decline',banter:'chat',consider:'interest'})[d.intent]||d.intent;
   const kind=({help:'milestone',gossip:'gossip',promise:'promise',studio:'milestone',deliver:'remember',invite:'promise',apologize:'milestone',art:'art',favor:'favor',free:'chat',greet:firstVisit?'greet':q.memory.visits.length>1?'remember':'greet'})[a]||(['close','offer'].includes(a)&&!talkingMoney?'milestone':intent);
   const facts=[...raw.facts,'Respond as the customer. '+(a==='free'?'Answer their actual question. You have not agreed to a sale.':'The intended meaning of your line is: '+fallback),
    a==='art'?'You '+(d.fit?'like':'do not usually collect')+' this artist.':'',a==='reply'||a==='follow'||!v&&a==='greet'?'Stay on this exact social topic. No art pitch.':'',
    talkingMoney?(d.intent==='counter'?'Your bid is flexible.':'Accept the exact sale.'):''].filter(Boolean).join(' ').slice(0,880);
   const payload={id,intent:kind,work:w!=null&&w<96?w:null,amount:d.amount,place:h.locationName(),city:city(s.city),day:s.day,mood:mood(q),facts,history:before.history.slice(-5),message:message.slice(0,500),options:options.some(o=>o.fixed)?[]:options.map(x=>x.label)};
   const ticket=waiting(id,p.job,p.name,face(id,75));
   const answer=await phrase(payload);
   if(ticket!==h.ticket||h.s!==s)return;
   h.busy=false;h.lastModel=answer?.model||'offline';
   const line=answer?.line||fallback;
   if(answer?.choices?.length===options.length)options.forEach((o,i)=>{if(!o.fixed&&!['invite','promise','deliver','help','proof'].includes(o.action))o.spoken=answer.choices[i]});
   S.remember(s,id,message,line);
   render({id,act:a,q:s.social[id],decision:d,options,w,line})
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
 h.register({chat:id=>talk(+id),talk:id=>talk(+id),neighbors:showEveryone,openNow:()=>{hide();h.act('door')},say:i=>{const o=h.chat.options[+i];if(o)return turn(o.action,o.spoken||o.label,o.w,null,o.k)},
 proof:()=>turn('proof','I can show you the artist’s signed record.'),push:()=>turn('pressure','I need an answer right now.'),inviteGuest:()=>turn('invite','Come by the gallery when we open.'),askFavor:()=>turn('favor','What can I help you with?'),
 price:i=>offer(+i),makeOffer:i=>{const n=by('askPrice').valueAsNumber;if(by('askPrice').checkValidity()&&Number.isInteger(n))return turn('offer','How about '+price(n)+'?',+i,n)},
 acceptBid:()=>{const c=h.chat;return turn('close','I can do '+price(c.decision.amount)+'. Shall we make it official?',c.w,c.decision.amount)},
 sell,show,discuss:i=>turn('art','What do you think of '+work(+i).name+'?',+i),restoreChat:()=>render(h.chat),
 showTo:i=>panel('On view',work(+i).name,h.s.visitors.map(v=>h.card(face(v.id),who(v.id).name,'Show this work','present:'+v.id+':'+i)).join(''),'small'),
 present:(id,w)=>talk(+id,'art','What do you think of '+work(+w).name+'?',+w),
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
