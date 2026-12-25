'use strict';
const inboxItem=id=>s.inbox.find(m=>m.id===id);
function mailEntry(m){
 if(m.type==='postcard'){
   const text=neighborStories[m.guest].collector.replace('{title}',works[m.w].name);
   return `<div class="entry">${face(portrait(m.guest))}<div class="grow"><small>${months[(m.m-1)%12]} ${m.d} · Postcard</small><h3>${people[m.guest].name}</h3><p>${esc(text)}</p></div>${img(m.w,'stamp')}</div>`;
 }
 const a=artists[m.a],w=works[m.w],letter=m.type==='letter',studio=m.type==='studio',buy=!!m.buyer;
 const open=dealNow(s,m),expired=buy&&!m.done&&m.m!==s.month;
 const person=letter?people[m.visitor].name:buy?m.buyer:a.name;
 const small=letter?'Follow-up':studio?'Studio visit':buy?'Purchase inquiry':'Consignment';
 const when=months[(m.m-1)%12].slice(0,3)+' '+m.d;
 let message='',buttons='',terms='';
 const picture=letter?face(portrait(m.visitor)):buy?img(m.w,'stamp'):face(headshot(m.a));
 if(studio){
   message=`Two pieces found homes. I’ve sent ${works[seriesStart(m.a)].name} and ${works[seriesStart(m.a)+1].name} for the next show.`;
   buttons=btn('works','View collection','outline');
 }else if(letter){
   message=m.body;
   if(m.amount)terms=pair('Sold by reservation',cash(m.amount));
 }else{
   const t=artistTerms(m);
   const status=expired?'Expired':buy&&!m.done&&promisedPiece(s,m.w)?'Reserved for a visitor':m.status||'';
   message=m.done&&m.status!=='Withdrawn'?(buy?w.name:`${a.medium} · ${a.home}`):m.answer||mailIntro(s,m);
   if(m.done&&m.status==='Sold')terms+=pair('Sale price',cash(m.amount));
   if(m.done&&m.status==='Signed')terms+=pair(cash(t.freight)+' freight',t.share+'% to artist');
   if(status)terms+=`<div class="dealLabel">${status}</div>`;
   if(open){
     const offer=buy?cash(m.amount)+' for '+w.name:cash(t.freight)+' freight';
     const split=buy?cash(galleryCut(s,w,m.amount))+' to you':t.share+'% to artist · '+(100-t.share)+'% to you';
     terms+=pair(offer,split);
     buttons=`<div class="dealBtns">
       ${btn('accept:'+m.id,buy?'Sell':m.status==='Agreed'?'Sign deal':'Sign','outline acceptDeal',dis(!buy&&!cover(s,t.freight)))}
       ${m.final?'':btn('counter:'+m.id,'Counter','outline')}
       ${btn('decline:'+m.id,'Decline','textbtn')}</div>
       ${!buy&&!cover(s,t.freight)?'<small>Freight exceeds your balance.</small>':''}`;
   }
 }
 return `<section class="dealCard"><div class="identity">${picture}<div class="grow"><small>${when} · ${small}</small><h3>${esc(person)}</h3></div></div><p>${esc(message)}</p>${terms}${buttons}</section>`;
}
function mailbox(){
 const messages=s.inbox.slice().sort((a,b)=>Number(!!dealNow(s,b))-Number(!!dealNow(s,a))||b.id-a.id);
 const body=messages.map(mailEntry).join('');
 for(const t of s.inbox)t.read=true;
 modal('Correspondence','Mail',`${vacancyButtons()}<p class="hint">Purchase offers expire at the end of day 30.</p>${s.stale===s.month?btn('works','These buyers need a new hang · Change works','listen'):''}${body||'<p>A personal recommendation that sells can bring a referral at 3 reputation. Artist proposals start at 12.</p>'}`);
}
function offerForm(m,guest=null){
 const buyer=guest||m.buyer;
 const w=works[guest?guest.focus:m.w],base=guest?guest.bid:m.amount;
 const name=guest?people[guest.id].name:buyer?m.buyer:artists[m.a].name,t=buyer?null:artistTerms(m);
 const initial=buyer?Math.max(base+50,w.price):Math.max(0,t.freight-300);
 const form=buyer?
 `<div class="identity">${img(w.id,'stamp')}<div><h3>${w.name}</h3><small>Listed at ${cash(w.price)} · Offered ${cash(base)}</small></div></div>
 <label class="offerField">Your price ($)<input id="dealPrice" type="number" inputmode="numeric" min="${base+1}" max="50000" step="1" value="${initial}"></label>
 <p class="hint">One counter. An excessive ask can end the sale.</p>`:
 `<div class="identity">${face(headshot(m.a))}<div><h3>${artists[m.a].medium} · ${artists[m.a].home}</h3><small>Current offer · ${cash(t.freight)} freight & ${t.share}% to the artist</small></div></div>
 <label class="offerField">You cover ($)<input id="dealPrice" type="number" inputmode="numeric" min="0" max="900" step="1" value="${initial}"></label>
 <label class="offerField">Artist’s share<select id="dealShare">${[45,50,55,60,65].map(x=>`<option value="${x}" ${x===t.share?'selected':''}>${x}%</option>`).join('')}</select></label>
 <p class="hint">Freight is paid once. The split applies to each work sold. ${m.rounds?'One counter left.':'Two counters available.'}</p>`;
 modal('Counteroffer',esc(name),`${form}<div id="dealMath" aria-live="polite"></div>
  ${btn((guest?'returnBid:':'propose:')+(guest?guest.id:m.id),'Send counter '+icon('arrow'),'primary','id="sendTerms"')}
  ${btn(guest?'resumeVisit:'+guest.id:'mail','Back','textbtn')}`,'small');
 const update=()=>{
  const field=el('dealPrice'),n=field.valueAsNumber,rate=Number(el('dealShare')?.value);
  let valid=Number.isInteger(n)&&field.checkValidity();
  if(!buyer&&n===t.freight&&rate===t.share)valid=false;
  el('sendTerms').disabled=!valid;
  const sample=buyer?w:works[firstWork(m.a)];
  el('dealMath').innerHTML=!valid?`<small>${buyer?'Enter a whole dollar amount higher than the offer.':'Change the split or enter freight between $0 and $900.'}</small>`:
   buyer?pair('Gallery proceeds',cash(galleryCut(s,w,n))):
   pair('Your cut on '+sample.name,cash(sample.price-pctof(sample.price,rate)))+
   pair('After freight on the first sale',cash(sample.price-pctof(sample.price,rate)-n));
 };
 el('dealPrice').oninput=update;if(el('dealShare'))el('dealShare').onchange=update;update()
}
function handleMail(k,i){
 const m=inboxItem(i);if(!dealNow(s,m))return mailbox();
 if(k==='counter'&&!m.final)return offerForm(m);
 if(k==='propose'){
   if(!el('dealPrice'))return;
   const price=el('dealPrice').valueAsNumber;
   if(m.buyer?counterBuyer(s,m,price):counterArtist(s,m,price,Number(el('dealShare').value)))ATSound.play('mail');
 }else if(k==='decline'){declineOffer(s,m)}
 else if(k==='accept'){
   if(!closeDeal(s,m))return toast('Offer no longer available.');
   ATSound.play('sale');bonus()
 }
 refresh();mailbox();
 if(k==='propose'){
   const card=layer.querySelector('[data-act="accept:'+m.id+'"]')?.closest('.dealCard');
   if(card)card.scrollIntoView({block:'nearest'});
 }
 if(m.done)toast(m.status==='Sold'?`${works[m.w].name} sold · ${cash(galleryCut(s,works[m.w],m.amount))} to the gallery`:m.status==='Signed'?`${artists[m.a].name} signed · ${studioRate(s,m.a)}% to the artist`:m.status)
}
function directReward(){
 return s.direct%3===0?' · +2 reputation for personal sales':'';
}
function specificVisit(i,v,p){
 const w=works[v.focus],present=readyHang(s,v);
 let actions='',artwork='',intro=v.answer||introFor(s,v);

 const sell=price=>`<span>${cash(price)} · You keep ${cash(galleryCut(s,w,price))}</span>`;
 const leave=btn('pass:'+i,'Decline','textbtn');
 const wait=btn('dismiss','Let them browse','textbtn');
 const left=`${Math.min(v.ttl,31-s.day)} days left`;
 if(v.kind==='favor'){
   const pair=cameos[i];
   actions=btn('favor:'+i,pair.help+icon('arrow'),'primary',dis(s.lastHelp===nowDay(s)))+`<p class="hint">${s.lastHelp===nowDay(s)?'Already helped someone today.':'+2 reputation'}</p>`;
 }else{
   artwork=`<div class="wanted">${img(w.id,'stamp')}<div class="grow"><h3>${w.name}</h3><small>${artists[w.a].name} · ${w.medium} · ${cash(w.price)}</small></div>${v.mate!=null?img(v.mate,'stamp'):''}</div>`;
   if(!present){
    const missing=!s.wall.includes(w.id)?w.id:v.mate;
    let help=v.kind==='pair'?`Hang ${w.name} and ${works[v.mate].name} in neighboring numbered frames.`:`Hang ${w.name} in a frame, then come back.`;
    actions=`<p>${help}</p>${btn(s.wall.includes(missing)?'works':'available:'+missing,'Choose a wall '+icon('arrow'),'primary')}`;
   }else if(v.kind==='offer'){
    actions=`<div class="payLine">${sell(v.bid)}</div>${btn('finishBid:'+i,'Take '+cash(v.bid)+icon('arrow'),'primary')}${v.final?'':btn('bid:'+i,'Counter','listen')}`;
   }else if(v.kind==='hold'){
    const possible=s.day<=28;
    actions=`<p>Keep this title on view through day ${Math.min(30,s.day+2)}.</p><div class="payLine">${sell(v.bid)}</div>${btn('hold:'+i,possible?'Reserve for two days':'Too late this month','primary',dis(!possible))}`;
   }else{
    intro=v.kind==='pair'?`Now I can see them together. I’ll take ${w.name}.`:`There it is. I’m glad I got to see it in person. I’ll take it.`;
    actions=`<div class="payLine">${sell(w.price)}</div>${btn('match:'+i,'Sell this work '+icon('arrow'),'primary')}`;
   }
 }

 modal(`${visitTypes[v.kind]}   /   ${left}`,p.name,
  `<div class="identity large">${face(portrait(i),76)}<p class="quote">“${esc(intro)}”</p></div>${artwork}
  ${actions}${observations(i,true)}
  <div class="actions">${wait}${leave}</div>`,'speaker encounter')
}
function visitChoice(k,i){
 const v=byId(i),p=people[i];if(!v)return hide();
 const w=works[v.focus];
 if(k==='resumeVisit')return talk(i);
 if(k==='pass'){
  const line=v.kind==='favor'?cameos[i].nope:null;
  finishVisit(s,v,'passed');hide();if(line)toast(line);return
 }
 if(k==='bid'&&v.kind==='offer')return offerForm(null,v);
 if(k==='returnBid'){
  const result=bidBack(s,v,el('dealPrice')?.valueAsNumber);
  if(result==='gone'){refresh();return outcome('Offer withdrawn','“That’s more than I can justify. I’ll leave it here.”',`${p.name} has left the gallery.`)}
  return talk(i)
 }
 if(k==='favor'||k==='hold'){
  if(!promiseVisit(s,v))return talk(i);
  refresh();
  return k==='favor'?outcome('A small favor','“'+esc(cameos[i].reply)+'”','+2 reputation · Watch for a note in the mail.',face(portrait(i),86)):
  outcome('On hold',`“I’ll come back for ${w.name}.”`,`Leave it on view through day ${s.day+2} for ${cash(v.bid)}. Changing frames is fine.`,img(v.focus,'keepsake'));
 }
 if(!readyHang(s,v))return talk(i);
 if(k==='match'&&!['hunt','pair'].includes(v.kind)||k==='finishBid'&&v.kind!=='offer')return talk(i);
 const amount=v.kind==='offer'?v.bid:w.price;
 if(!cashOut(s,v,v.focus,amount))return hide();
 const tail=directReward();bonus();refresh();ATSound.play('sale');
 outcome('Sold','“'+esc(s.contacts[i].bought.length===1?p.buy:[`I’ll make room beside ${works[s.contacts[i].bought.at(-2)].name}.`,`It’s a deal. Can I pick up ${w.name} on the way home?`,`It’s a deal. I’m glad I came back.`][v.turn%3])+'”',`${w.name} · ${cash(galleryCut(s,w,amount))} to the gallery${tail}`,`<div class="receipt">${face(portrait(i),100)}${img(w.id)}</div>`)
}


function fairLines(a,n){
 const detail=a.titles[0],local=a.home;
 return [
  [`You can write the label for ${detail} and approve the rest.`,`Your studio gets the last edit on the show text.`,`You’ll approve every label before we print it.`][n],
  [`We’ll wire your share the day each work sells.`,`I’ll put it in writing that you get paid the day each piece sells.`,`I’ll show you every receipt and settle your share that night.`][n],
  [`Let’s invite the neighborhood to a public talk with you and your guests.`,`Let’s host a talk and invite your neighbors from ${local}.`,`I’ll put ${detail} at the center of an open discussion.`][n]
 ];
}
function visitBriefs(){
 return s.followups.filter(t=>t.kind==='hold').map(t=>`<div class="pledge"><b>${works[t.w].name}</b> · Reserved for ${people[t.i].name} through day ${1+(t.due-1)%30} · ${cash(t.amount)}</div>`).join('')+
 s.visitors.filter(v=>v.kind==='hunt'||v.kind==='pair').map(v=>`<div class="pledge"><b>${people[v.id].name}</b> · ${readyHang(s,v)?'Ready to buy. Speak to them on the floor.':v.kind==='hunt'?'Hang '+works[v.focus].name:'Hang '+works[v.focus].name+' beside '+works[v.mate].name}</div>`).join('')
}
