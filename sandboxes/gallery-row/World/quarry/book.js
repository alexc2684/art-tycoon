import {beginConversation,prepareTurn,closedLine,invitesToBrowse} from './conversation.js';
import {composer,status} from './conversation-ui.js';
// The book returns view descriptions. The browser adapter supplies navigation,
// focus, assets and persistence. No hidden compatibility values are rendered.
import {ARTISTS,COLLECTORS,PEOPLE} from './content.js';
import {IDS,firstName} from './foundation.js';
import {PITCH,LOCATIONS,time,date,dollars} from './rules.js';
import {opportunities} from './network.js';
import {collection,completed,COLLECTION_SIZE} from './collections.js';
import {keepsake} from './keepsakes.js';

export const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const btn=(route,text,css='',disabled=false)=>'<button data-career="'+esc(route)+'" class="'+css+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
export const primary=(route,text,disabled=false)=>btn(route,text,'primary',disabled);
export const rows=(...labels)=>'<div class="rows">'+labels.filter(Boolean).join('')+'</div>';
export const buttons=(...labels)=>'<div class="buttons">'+labels.filter(Boolean).join('')+'</div>';
const label=t=>'<span class="label">'+esc(t)+'</span>';
const note=(text,title='')=>'<div class="note">'+(title?'<strong>'+esc(title)+'</strong>':'')+esc(text)+'</div>';
const p=t=>'<p>'+esc(t)+'</p>';
const small=t=>'<small>'+esc(t)+'</small>';
const list=items=>items.length?'<ul class="notes">'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'';
const tags=items=>items.filter(Boolean).map(t=>'<span class="tag">'+esc(t)+'</span>').join('');
const receipt=(text,value)=>'<div class="receipt"><span>'+esc(text)+'</span><strong>'+esc(value)+'</strong></div>';
const percent=v=>Math.round(v*100)+'%';
const slotName=i=>['Left','Center','Right'][i];
const pronoun=id=>firstName(id);
const rep=(n,base,ok,great)=>n>=23?great:n>=9?ok:n<0?'Strained':base;
const schedule=id=>PEOPLE[id].schedule.map(([h,place])=>time(h*60)+' · '+(LOCATIONS[place]||'Off duty')).join('  /  ');
const line=t=>'<p class="say">“'+esc(t)+'”</p>';
// Older saves can have a completed art conversation and an introduction
// from before the portfolio choice existed. Honor that invitation too.
const portfolioQuestion=p=>p.career?.invited&&!p.career.studio&&p.conversation&&invitesToBrowse(p.conversation);
const grid=cards=>'<div class="grid">'+cards.join('')+'</div>';
const progress=p=>completed(p)?'Collection complete':p.buys.length+' of '+COLLECTION_SIZE+' works';
const chapter=['Why I collect','A personal memory','A gift for you'];
const storyNote=(frame,id)=>'<div class="collector-note">'+label(chapter[frame.stage-1])+
 line(frame.quote)+small(firstName(id)+' · Day '+frame.day)+'</div>';
const giftCard=(id,story)=>'<div class="gift-card">'+keepsake(id)+'<div><strong>'+esc(story.gift)+'</strong>'+
 small(story.description)+'</div></div>';
export const panel=(title,body,back='',style='narrow',eyebrow='Harborlight Gallery')=>({title,body,back,style,eyebrow});
export class Book{
 constructor(game){this.game=game}
 get s(){return this.game.s}
 get works(){return this.game.works}
 status(k){
  const a=this.s.art[k];
  return a.reservation?'Held for '+firstName(a.reservation.id)+' through day '+a.reservation.until:
    a.status==='displayed'?slotName(this.s.wall.indexOf(k))+' wall':
    a.status==='sold'?'Sold to '+firstName(a.owner):
    a.status==='available'?'Available from the artist':'In storage'
 }
 card(k,to='inspect:'+k){
  const w=this.works[k],a=this.s.art[k],price=a.status==='sold'?a.history.at(-1).amount:a.price;
  return btn(to,'<img class="thumbnail" data-art="'+esc(w.asset)+'" alt="'+esc(w.title)+'">'+
   '<span class="cardcopy"><strong>'+esc(w.title)+'</strong>'+firstName(w.artist)+' · '+dollars(price)+small(this.status(k))+'</span>')
 }
 tabs(items,selected){return '<div class="tabs">'+items.map(([r,t])=>btn(r,t,r===selected?'active':'')).join('')+'</div>'}
 inventory(tab='wall',slot=''){
  const g=this.game,s=this.s;
  let body=this.tabs([['inventory:wall','On view'],['inventory:stock','Collection'],['inventory:sold','Sold'],['ledger','Ledger']],'inventory:'+tab);
  const pick=slot!=='';
  const works=g.inventory(true).filter(k=>tab==='sold'?s.art[k].status==='sold':s.art[k].status!=='sold'&&(!pick||s.wall[slot]!==k));
  if(tab==='wall'){
   body+=grid(s.wall.map((k,i)=>k?this.card(k):btn('inventory:stock:'+i,
    '<span class="thumbnail" style="display:grid;place-items:center;font:40px var(--serif)">+</span><span class="cardcopy"><strong>Empty frame</strong>'+slotName(i)+' wall</span>')));
   body+=p('Three places on the wall. Select a work to see it up close, change the price or put it away.')+buttons(primary('inventory:stock','See the whole collection'));
  }else{
   if(pick)body=note('Select a piece for the '+slotName(slot).toLowerCase()+' frame. The previous work goes into storage.');
   body+=works.length?grid(works.map(k=>this.card(k,pick?'hang:'+k+':'+slot:'inspect:'+k))):
    p(tab==='sold'?'Completed sales will appear here.':'Ask an artist about their work. Consignment costs nothing up front.');
  }
  return panel(pick?'Hang a work':tab==='sold'?'Sales archive':'The collection',body,pick?'inventory':'','',dollars(s.cash)+' available')
 }
 inspect(k,context='',who=''){
  const g=this.game,s=this.s,w=this.works[k],a=s.art[k],artist=w.artist,person=PEOPLE[artist],slot=s.wall.indexOf(k);
  const show=context==='show',portfolio=context==='portfolio',sample=context==='sample';
  const back=show?'recommend:'+who:portfolio?'portfolio:'+artist+':'+k:sample?'here':context==='journal'?'entry:'+(who||artist):'inventory:'+(a.status==='sold'?'sold':'stock');
  const backTo='view:'+k+':'+context+':'+who;
  let detail='<h3>'+esc(person.name)+'</h3>'+small([w.medium,w.year,w.size].join(' · '))+p(w.description)+
   tags([w.style,...w.subjects,w.tone,...w.colors])+receipt(a.status==='sold'?'Sold for':'Asking price',dollars(a.status==='sold'?a.history.at(-1).amount:a.price))+
   '<p class="quiet">'+esc(this.status(k))+'</p>';
  const promised=g.active(artist).some(o=>o.action==='show'&&o.work===k);
  if(context==='journal'&&COLLECTORS.includes(who)){
   const frame=collection(g,who).frames.find(f=>f.work===k);
   if(frame)detail=storyNote(frame,who)+detail;
  }
  if(promised)detail+=note('You promised to show this work. Hang it before selling it to keep your word.','A promise to '+firstName(artist));
  if(show){
   const closed=s.people[who].conversation?.done;
   if(!closed)detail+='<label for="pitchText">A personal note (optional)</label><textarea id="pitchText" maxlength="300" rows="2" placeholder="What would you point out?"></textarea>';
   detail+=label((closed?'Check interest with ':'Present it to ')+firstName(who))+
    rows(...Object.entries(PITCH).map(([id,t])=>btn('pitch:'+who+':'+k+':'+id,t+'  →')),btn('pitch:'+who+':'+k+':','Let the work speak'));
  }else if(portfolio&&g.stock(artist).includes(k)){
   const fee=s.people[artist].career.contract?.commission??s.rules.commission;
   detail+=p('Buy it outright to keep the full resale price, or let the artist retain ownership until it sells.')+
    rows(primary('acquire:'+k+':consignment','Consign · keep '+percent(fee)+' of sale'),
     btn('acquire:'+k+':direct','Buy outright · '+dollars(w.cost),'',s.cash<w.cost))+small('Available cash · '+dollars(s.cash));
  }else if(sample||!a.source){
   detail+=p('Meet '+firstName(artist)+' at '+LOCATIONS[person.studio]+' to talk about the work.');
   if(sample&&g.place(artist))detail+=rows(primary('walk:talk:'+artist,'Meet '+firstName(artist)));
  }else if(a.status!=='sold'){
   const customer=s.visit?.id;
   if(customer&&this.present===customer&&s.location==='gallery'&&g.canOffer(k,customer)&&s.people[customer].met)
    detail+=rows(primary('show:'+customer+':'+k,'Recommend to '+firstName(customer)));
   detail+=buttons(btn('choose:'+k,slot<0?'Hang on the wall':'Move to another wall'),slot>=0&&btn('remove:'+slot,'Store'),!a.reservation&&btn('price:'+k,'Edit price'));
   detail+=small(a.source==='consignment'?'Consigned · gallery keeps '+percent(a.commission):a.source==='direct'?'Owned · paid '+dollars(a.cost):'From your grandmother’s collection');
  }
  if(!show&&!sample&&a.history.length)detail+=label('Provenance')+list(a.history.slice(-5).reverse().map(h=>'Day '+h.day+' · '+h.event+(h.id?' by '+firstName(h.id):'')+(h.amount?' · '+dollars(h.amount):'')));
  return panel(w.title,'<div class="split">'+btn('zoom:'+backTo,'<img data-art="'+esc(w.asset)+'" alt="'+esc(w.title)+'">Enlarge artwork','sheet')+'<div>'+detail+'</div></div>',back,'','Artwork · '+w.medium)
 }
 price(k){
  return panel('Set the asking price',p(this.works[k].title+' · reference price '+dollars(this.works[k].price))+
    '<label for="price">Asking price in dollars</label><input id="price" type="number" step="1" min="1" max="'+this.works[k].price*3+'" value="'+this.s.art[k].price+'">'+
    p('A lower price may make the work accessible, but artists remember deep cuts.')+buttons(primary('setprice:'+k,'Update price')),'inspect:'+k);
 }
 choose(k){
  return panel('Choose a wall',p(this.works[k].title+' will take this spot. Any work it replaces goes to storage.')+rows(...this.s.wall.map((other,i)=>
   btn('hang:'+k+':'+i,slotName(i)+' · '+esc(other?this.works[other].title:'Empty'),' ',other===k))),'inspect:'+k);
 }
 here(items){
  const groups=items.filter(t=>t.type==='talk').map(t=>{
   const person=PEOPLE[t.id],where=this.game.place(t.id);
   return btn('walk:talk:'+t.id,'<span>'+esc(person.name)+small(person.job+' · '+(LOCATIONS[where]||'On the way'))+'</span>→')
  });
  const things=items.filter(t=>t.type!=='talk').map(t=>btn('walk:'+t.type+':'+(t.id||'')+':'+(t.slot??'')+':'+(t.owner||''),
    esc(t.type==='hang'?slotName(t.slot)+' frame · Empty':this.works[t.id].title)+' →'));
  return panel('Here today',(groups.length?label('Walk over and talk')+rows(...groups):p('Nobody is here right now. Try again earlier in the day.'))+
    (things.length?label('Take a closer look')+rows(...things):''),'','narrow',LOCATIONS[this.s.location||'street'])
 }
 talk(id,say='',pending=false){
  const g=this.game,s=this.s,p=s.people[id],artist=p.career,buyer=PEOPLE[id].taste;
  const c=beginConversation(g,id);
  const invitation=portfolioQuestion(p);
  const answer=invitation?c.last+' Do you want to see my other works?':say||c.last;
  let body='<div class="utterance" aria-live="polite">'+line(answer)+'</div>'+status(say&&!invitation?{...c,source:'written'}:c,pending,invitation);
  if(pending)return {...panel(PEOPLE[id].name,body+'<p class="typing" role="status">Waiting for '+esc(firstName(id))+'…</p>'+buttons(btn('close','Leave')),'','chat exchange',PEOPLE[id].job),speaker:id};
  if(!c.done)body+=composer(this,id,c,esc);
  body+='<div class="next-actions">';
  const held=g.held(id);
  if(held&&s.location==='gallery'&&s.visit?.id===id&&s.art[held].reservation.since<s.day)
   body+=rows(primary('pitch:'+id+':'+held+':personal','Collect '+esc(g.works[held].title)));
  const connects=g.active(id).filter(o=>o.action==='connect'&&o.buyer===id);
  if(invitation)body+=buttons(primary('portfolio:'+id,'Yes, show me'),btn('close','Maybe later'));
  else if(artist?.studio||artist?.portfolioOffered)body+=rows(primary('portfolio:'+id,'See '+firstName(id)+'’s work  →'));
  if(buyer&&s.location==='gallery'&&s.visit?.id===id)
   body+=rows(primary('recommend:'+id,completed(p)?'Recommend a gift  →':'Recommend a work  →'),p.deal&&btn('offer:'+id,'Resume the offer'));
  else if(buyer)body+=rows(btn('invite:'+id,s.queue.some(q=>q.id===id)?'Visit arranged':'Invite to Harborlight','',s.inviteDay===s.day||s.queue.some(q=>q.id===id)));
  if(connects.length)body+=rows(...connects.map(o=>btn('connect:'+o.artist+':'+id,'Introduce '+firstName(o.artist))));
  if(artist&&!artist.studio&&!artist.portfolioOffered&&c.done)body+=small('Ask about the art next time you talk.');
  if(c.done&&s.location==='gallery'&&s.visit?.id===id&&!p.deal)body+=small('Choose a work to see their decision. You can still review the terms.');
  body+=buttons(btn('entry:'+id,'Journal'),!invitation&&btn('close','Leave'))+'</div>';
  return {...panel(PEOPLE[id].name,body,'','chat exchange',PEOPLE[id].job),speaker:id}
 }
 completedTurn(out){
  if(!out)return null;
  const {id,offer,conversation:c,spoken}=out;
  if(!offer)return this.talk(id);
  return this.offer(id,offer,spoken?c:null,!spoken);
 }
 recommend(id){
  const g=this.game,p=this.s.people[id],stock=g.inventory().filter(k=>g.canOffer(k,id));
  const body=(p.notes.length?note(p.notes.slice(-5).join(' '),'From your journal'):note('You haven’t learned much yet. Ask a question or let them look around.'))+
   (p.budgetKnown?small(g.approximate(id)):'')+
   (stock.length?grid(stock.map(k=>this.card(k,'show:'+id+':'+k))):pEmpty());
  function pEmpty(){return note('No works are available. Consignments have no upfront cost.')}
  return panel('Show '+firstName(id)+' a work',body,'chat:'+id,'',completed(p)?'Shopping for a gift':'Recommendation')
 }
 offer(id,d,c=null,termsOnly=false){
  if(!d)return this.recommend(id);
  const s=this.s,a=s.art[d.work],w=this.works[d.work],valid=s.people[id].deal?.work===d.work;
  const fee=amount=>a.source==='consignment'?Math.round(amount*(1-a.commission)):0;
  const sale=(key,text,price)=>primary('deal:'+id+':'+key,text+' · '+dollars(price)+(fee(price)?'  /  Keep '+dollars(price-fee(price)):''));
  const canReserve=valid&&d.kind!=='counter'&&!this.game.held(id)&&d.asking<=PEOPLE[id].taste.budget[1];
  const decision={buy:'Ready to buy',reject:'Passes on this piece',another:'Would prefer another piece',later:'Needs more time',hold:'Would like a hold',counter:'Counteroffer'};
  const spoken=c?line(c.last)+status(c):termsOnly?
   (d.firm?'<div role="status">'+note(d.reason,'Price declined')+'</div>':''):line(d.reason);
  let body=spoken+(c||termsOnly?label(decision[d.kind]):'')+note(d.note,'In your journal')+receipt(w.title,dollars(d.asking));
  if(this.game.active(w.artist).some(o=>o.action==='show'&&o.work===d.work))
   body+=note('A sale before the work goes on view will break your promise to '+firstName(w.artist)+'.');
  if(valid){
   body+=rows(d.kind==='counter'&&sale('counter','Accept offer',d.counter),
    d.kind!=='hold'&&sale('full',d.kind==='buy'?'Make the sale':'Hold the price',d.asking),
    d.kind!=='hold'&&btn('deal:'+id+':discount','Offer '+percent(s.rules.discount)+' off · '+dollars(Math.round(d.asking*(1-s.rules.discount)))),
    canReserve&&btn('deal:'+id+':reserve','Reserve through day '+(s.day+s.rules.holdDays)),
    d.kind==='hold'&&btn('deal:'+id+':wait','Give it a day'),btn('deal:'+id+':decline','Politely decline'));
  }
  body+=buttons(btn('recommend:'+id,'Show another'),btn('chat:'+id,s.people[id].conversation?.done?'Back to '+firstName(id):'Keep talking'));
  return {...panel(PEOPLE[id].name,body,'recommend:'+id,'chat','A response to your recommendation'),speaker:id}
 }
 portfolio(id,selected){
  const g=this.game,s=this.s,person=PEOPLE[id],a=s.people[id].career,works=g.portfolioWorks(id),r=a.pending;
  const slides=works.map(k=>{
   const w=this.works[k],available=s.art[k].status==='available',route='view:'+k+':portfolio:'+id;
   const picture='<img data-art="'+esc(w.asset)+'" alt="'+esc(w.title)+'" draggable="false">';
   return '<section class="work-slide">'+btn(route,picture,'work-frame')+
    '<div class="work-caption">'+label(w.medium+' · '+w.year)+'<h3>'+esc(w.title)+'</h3>'+p(w.description)+
    '<div class="work-terms">'+primary(route,available?'View details & terms':'View details')+
    '<strong>'+esc(available?dollars(s.art[k].price):this.status(k))+'</strong></div></div></section>'
  });
  const start=Math.max(0,selected?works.indexOf(selected):works.findIndex(k=>s.art[k].status==='available'));
  let body='<div class="works-track" aria-label="Artwork" role="group">'+slides.join('')+'</div>'+
   '<div class="work-nav"><button data-step="-1" aria-label="Previous artwork">← Previous</button>'+
   '<span class="work-count" aria-live="polite">'+(start+1)+' of '+works.length+'</span>'+
   '<button data-step="1" aria-label="Next artwork">Next →</button></div>';
  if(a.warning)body+=note('Arrange a feature or meet to repair the relationship before day '+(a.warning+3)+'.','Representation at risk');
  if(r)body+=note(r.body+' You’ll have '+opportunities[r.kind].days+' days.',firstName(id)+' has a request')+
   buttons(primary('promise:'+id+':yes','Make a promise'),btn('promise:'+id+':no','Pass for now'));
  body+=buttons(btn('support:'+id,'Promotion & support'),!a.contract&&btn('rep:'+id,'Representation'),btn('entry:'+id,'Artist journal'));
  const heading=a.contract?'Represented · '+percent(a.contract.commission)+' gallery commission':'Selected works';
  return {...panel(person.name,body,'chat:'+id,'portfolio',heading),start}
 }
 support(id){
  const a=this.s.people[id].career,s=this.s;
  const own=this.game.windowWork(id);
  return panel('Support '+firstName(id),p(PEOPLE[id].career.approach)+note('Each painting can have one turn in the window. An artist profile can earn critical attention. Choose one per artist each day.')+
   (a.lastSupport===s.day?p('You’ve already arranged something today.'):rows(
    btn('promote:'+id+':window',own?'Feature '+esc(this.works[own].title):'Hang a work you haven’t featured yet','',!own),
    btn('promote:'+id+':press','Commission an artist profile · $75','',s.cash<75),
    (a.warning||a.satisfaction<45||a.otherOffer)&&primary('promote:'+id+':repair','Sit down and repair the relationship'))),'portfolio:'+id)
 }
 rep(id){
  const g=this.game,s=g.s;
  return panel('Represent '+firstName(id)+'?',p('Your gallery can support '+s.rules.maxArtists+' artists. You’ll get early access to new work. Existing consignments keep their split.')+
    note('Every '+s.rules.reviewDays+' days, '+firstName(id)+' will look for '+(PEOPLE[id].career.freedom>60?'promotion':'sales')+'. Sustained neglect can end an agreement.')+
    (g.canRepresent(id)?rows(primary('sign:'+id+':default','Keep '+percent(s.rules.commission)+' on future sales'),btn('sign:'+id+':artist','Keep 40% · give the artist a larger share')):
    p('Talk about their goals, source a piece or promote their work first. You’ll also need space on your roster.')),'portfolio:'+id)
 }
}

// Navigation pages read only discovered knowledge. A location appears after
// the resident has been met or has contacted the gallery.
export class Journal extends Book{
 collectorWall(id){
  const story=collection(this.game,id),last=story.frames.at(-1);
  const frames=Array.from({length:COLLECTION_SIZE},(_,i)=>{
   const f=story.frames[i];
   if(!f)return '<div class="story-slot empty"><span class="story-frame">'+(i+1)+'</span>'+small('Empty')+'</div>';
   const w=this.works[f.work];
   return btn('view:'+f.work+':journal:'+id,'<span class="story-frame"><img data-art="'+esc(w.asset)+'" alt=""></span><span>'+esc(w.title)+'</span>','story-slot');
  });
  const title=firstName(id)+'’s collection';
  return '<section class="collector-wall"><div><div class="story-heading"><h3>'+esc(title)+'</h3>'+
   '<strong>'+story.count+' of '+COLLECTION_SIZE+'</strong></div><div class="story-frames">'+frames.join('')+'</div></div>'+
   (last?storyNote(last,id):'<div>'+label('Three empty frames')+p('The first work reveals why '+firstName(id)+' collects. The second brings a personal memory. The third earns you a keepsake.')+'</div>')+
   '</section>'+(story.complete?'<div class="story-reward">'+giftCard(id,story)+buttons(btn('pin:'+id,this.pinLabel(id)),btn('journal:keepsakes','All keepsakes'))+'</div>':'')
 }
 pinLabel(id){return this.s.pinnedGift===id?'Unpin from journal':'Pin to journal'}
 keepsakes(){
  const ids=COLLECTORS.filter(id=>completed(this.s.people[id]));
  return '<div class="story-heading"><h3>Gifts from collectors</h3><strong>'+ids.length+' of '+COLLECTORS.length+'</strong></div>'+
   (ids.length?'<div class="keepsake-shelf">'+ids.map(id=>{
    const story=collection(this.game,id);
    return '<section>'+label('From '+firstName(id))+giftCard(id,story)+
     buttons(btn('entry:'+id,'Read story'),btn('pin:'+id+':shelf',this.pinLabel(id),this.s.pinnedGift===id?'active':''))+'</section>'
   }).join('')+'</div>':p('Help a collector find three works to receive a personal gift. You can pin a favorite to your journal.'))
 }
 journal(tab='collectors'){
  const s=this.s,g=this.game;
  const nav=this.tabs([['journal:collectors','Collectors'],['journal:artists','Artists'],['journal:town','Townspeople'],['journal:opportunities','Opportunities'],['journal:post','Letters'+(s.unread?' ('+s.unread+')':'')],['journal:keepsakes','Keepsakes']],'journal:'+tab);
  let body='';
  if(tab==='keepsakes'){
   body=this.keepsakes();
  }else if(tab==='post'){
   body=[...s.letters].reverse().map(l=>note(l.body,'Day '+l.day+' · '+l.title)).join('')||p('No mail yet. Artist invitations and receipts arrive here.');
  }else if(tab==='opportunities'){
   body=g.active().map(o=>this.task(o)).join('')||p('No open requests. Talk with a neighbor or invite someone to view the collection.');
   const history=s.opportunities.filter(o=>o.status!=='active');
   if(history.length)body+=label('Earlier requests')+list(history.slice().reverse().map(o=>'Day '+o.finished+' · '+o.label+' · '+o.status));
  }else{
   const ids=(tab==='artists'?ARTISTS:tab==='town'?IDS:COLLECTORS).filter(id=>s.people[id].known);
   if(!ids.length)body=p(tab==='artists'?'Look for a working easel at the waterfront, the steps or inside a shop.':'Your grandmother knew everyone here. Choose Here to meet a neighbor, or open the gallery to welcome Bob.');
   else body=rows(...ids.map(id=>{
    const person=PEOPLE[id],a=s.people[id],where=g.place(id);
    return btn('entry:'+id,'<span class="portrait">'+esc(person.name[0])+'</span><span>'+esc(person.name)+
     small(person.job+' · '+(LOCATIONS[where]||'Off duty'))+small(a.career?.contract?'Represented':a.notes.at(-1)||'No notes yet')+'</span>'+
     (tab==='collectors'?'<span class="story-progress">'+progress(a)+'</span>':'')+'→','identity')
   }));
   if(tab==='collectors'&&!s.people.bob.buys.length)body+=note('Ask Bob about his plans. Try matching what he says to one of your grandmother’s paintings.','A first sale');
  }
  return panel('Journal',nav+body,'','',date(s))
 }
 task(o){
  return note(o.body+' '+(o.promise?'You gave your word. ':'')+(o.due?'Through day '+o.due+'. ':'')+
   (o.sourceRequired&&o.sourced?'Work acquired. ':'')+(o.promise?'A missed promise can put representation at risk.':''),
   o.label+' · '+firstName(o.from))
 }
 entry(id){
  const g=this.game,s=this.s,person=PEOPLE[id],r=s.people[id],a=r.career;
  const where=g.place(id),local=where===s.location||!s.location&&['steps','street','waterfront'].includes(where);
  let body=tags([rep(r.affinity,'New acquaintance','Friendly','Close friend'),rep(r.trust,'Getting acquainted','Trusted','Confidant'),rep(r.respect,'Forming an opinion','Respected','Highly regarded')]);
  body+=label('Today · '+(LOCATIONS[where]||'Off duty'))+small(schedule(id));
  if(local&&where)body+=buttons(btn('walk:talk:'+id,'Walk over to '+firstName(id)));
  else if(where)body+=buttons(btn('travel:'+where,'Go to '+LOCATIONS[where]));
  if(!a&&s.visit?.id!==id)body+=rows(btn('invite:'+id,s.queue.some(q=>q.id===id)?'Visit arranged':'Invite to the gallery','',s.inviteDay===s.day||s.queue.some(q=>q.id===id)));
  body+=g.active(id).map(o=>this.task(o)).join('');
  if(a&&a.pending)body+=note(a.pending.body,'Pending artist request');
  body+=label('What you know')+(r.notes.length?list(r.notes):small('No notes yet.'));
  if(r.budgetKnown)body+=p(g.approximate(id));
  if(a){
   if(a.studio){
    body+=tags([person.career.medium,person.career.style,...person.traits]);
    body+=note(a.contract?'The gallery keeps '+percent(a.contract.commission)+' on new consignments. Next review on day '+a.contract.review+'.':'No active agreement.',
     a.contract?'Represented · '+(a.warning?'At risk':a.satisfaction>68?'Pleased':a.satisfaction<46?'Concerned':'Settled'):'Independent artist');
    body+=receipt('Collector demand',rep(a.market-24,'Local','Growing','Established'))+
     receipt('Critical recognition',rep(a.critical-24,'Local','Growing','Established'));
    const stock=g.stock(id);
    body+=label('Available works')+(stock.length?grid(stock.map(k=>this.card(k,'view:'+k+':journal:'+id))):p('Waiting for new work.'));
   }
   if(a.milestones.length)body+=label('Milestones')+list(a.milestones.slice().reverse().map(m=>'Day '+m.day+' · '+m.text));
   if(a.sold.length)body+=label('Placed works')+grid(a.sold.map(b=>this.card(b.work,'view:'+b.work+':journal:'+id)));
  }else{
   const held=g.inventory().filter(k=>s.art[k].reservation?.id===id);
   if(held.length)body+=label('Reserved')+grid(held.map(k=>this.card(k)));
   if(r.buys.length)body+=label('Purchases')+list(r.buys.map(b=>'Day '+b.day+' · '+this.works[b.work].title+' · '+dollars(b.amount)));
  }
  return panel(person.name,(a?'':this.collectorWall(id))+body,'journal:'+(a?'artists':'collectors'),'',person.job)
 }
 clock(status){
  const s=this.s,rest=s.minute>=s.rules.night*60;
  return panel(date(s),'<div class="stamp">'+time(s.minute)+'</div>'+p((s.open?'Open · ':'Closed · ')+'Gallery hours '+time(s.rules.hours[0]*60)+' to '+time(s.rules.hours[1]*60)+'. Time pauses in menus and conversations.')+
   receipt('Cash',dollars(s.cash))+receipt('Rent on day '+(Math.ceil(s.day/7)*7),dollars(s.rules.weeklyRent))+
   receipt('Local reputation',s.recognition<10?'New arrival':s.recognition<30?'Familiar face':s.recognition<60?'Well connected':'Town fixture')+
   label('Clock speed')+this.tabs([['speed:0.5','Half speed'],['speed:1','Normal'],['speed:3','Triple speed']],'speed:'+s.speed)+
   rows(!rest&&btn('wait','Wait one hour'),primary('sleep','Finish the day'),btn('ledger','View transactions'),btn('journal:post','Letters · '+s.unread+' unread'))+
   label('Save & load')+small(status||'This browser saves your progress automatically. Export a copy to carry it to another browser.')+
   buttons(btn('save','Save now'),btn('export','Export'),btn('import','Load file'))+buttons(btn('new','Start over')),'','narrow','Alder Cove · Calendar')
 }
 ledger(){
  const s=this.s;
  return panel('Gallery ledger','<div class="stamp">'+dollars(s.cash)+'</div>'+small('Starting cash '+dollars(s.rules.startingCash)+' · '+dollars(s.rules.weeklyRent)+' rent every seven days')+
   ([...s.ledger].reverse().map(l=>receipt('Day '+l.day+' · '+(l.type==='Studio feature'?'Artist profile':l.type)+(l.work?' · '+this.works[l.work].title:'')+(l.id?' · '+firstName(l.id):''),dollars(l.amount))).join('')||p('Purchases, rent, sales and artist payments will appear here.')),'inventory','','Transactions')
 }
}

// Events that originate at a button. All booking and trust changes remain
// inside the simulation. The same paths are used by the headless UI tests.
export function choosePage(book,route,options={}){
 const [action,x,y,z]=route.split(':'),g=book.game,s=g.s;
 const message=(title,text,back='',next='close',label='Continue')=>panel(title,p(text)+rows(primary(next,label)),back);
 const problem=(text,back='')=>message('One moment',text,back,back||'close','Go back');
 switch(action){
 case 'here':return book.here(options.items||[]);
 case 'clock':return book.clock(options.status);
 case 'speed':s.speed=Number(x);return book.clock(options.status);
 case 'wait':g.advance(60,options.waitForArrival);return book.clock(options.status);
 case 'sleep':return panel('Finish day '+s.day+'?',p('The gallery will close. New visits and letters arrive tomorrow.')+
  (s.day%7===0?note('Rent of '+dollars(s.rules.weeklyRent)+' is due tonight.'):'')+
  list(g.active().filter(o=>o.due===s.day).map(o=>o.label+' ends tonight.'))+rows(primary('tomorrow','Start the next morning')),'clock');
 case 'tomorrow':g.tomorrow();return panel('Good morning',p(date(s))+(s.unread?s.letters.slice(-Math.min(s.unread,3)).reverse().map(l=>note(l.body,l.title)).join(''):p('The gallery opens at '+time(s.rules.hours[0]*60)+'.'))+buttons(primary('close','Start the day'),btn('journal:post','Read all letters')),'','narrow','Alder Cove');
 case 'ledger':return book.ledger();
 case 'journal':if(x==='post')s.unread=0;return book.journal(x);
 case 'pin':
  if(!COLLECTORS.includes(x)||!completed(s.people[x]))break;
  if(s.pinnedGift===x)delete s.pinnedGift;
  else s.pinnedGift=x;
  return y==='shelf'?book.journal('keepsakes'):book.entry(x);
 case 'entry':return book.entry(x);
 case 'inspect':return book.inspect(x);
 case 'view':if(y==='sample')g.learn(z,'Saw '+g.works[x].title+' on an easel.');return book.inspect(x,y,z);
 case 'inventory':return book.inventory(x,y);
 case 'choose':return book.choose(x);
 case 'hang':if(g.hang(x,+y))return book.inventory();break;
 case 'remove':if(g.remove(+x))return book.inventory('stock');break;
 case 'price':return book.price(x);
 case 'setprice':if(g.reprice(x,+options.price)||s.art[x].price===+options.price)return book.inspect(x);
  return problem('Use a whole dollar amount between $1 and '+dollars(g.works[x].price*3)+'.','price:'+x);
 case 'approached':{
  const prior=s.people[x].conversation;
  const c=beginConversation(g,x,true);
  return book.talk(x,prior===c&&c.done?closedLine(x):'')
 }
 case 'chat':return book.talk(x);
 case 'ask':case 'say':case 'typed':case 'pitch':{
  const t=prepareTurn(g,route,options.text||'');
  return (t&&book.completedTurn(t.commit()))||book.talk(x)
 }
 case 'invite':return g.invite(x)?message('Invitation sent',firstName(x)+' will be in the next group of visitors. Open the gallery to welcome them.'):problem('You can arrange one invitation per day.');
 case 'recommend':return book.recommend(x);
 case 'show':return book.inspect(y,'show',x);
 case 'offer':return book.offer(x,s.people[x].deal,null,!!s.people[x].conversation?.done);
 case 'deal':{
  const result=g.negotiate(x,y);
  if(!result)return book.offer(x,s.people[x].deal,null,!!s.people[x].conversation?.done);
  if(s.people[x].conversation)s.people[x].conversation.done=true;
  if(result.work){
   const story=collection(g,x),frame=story.frames.find(f=>f.work===result.work),w=g.works[result.work];
   const heading=frame?(story.complete?'Collection complete':'Work '+story.count+' of '+COLLECTION_SIZE):'Gift purchase';
   return panel('Sold to '+firstName(x),btn('inspect:'+result.work,'<img data-art="'+esc(w.asset)+'" alt=""><span><strong>'+esc(w.title)+'</strong>'+
    small(PEOPLE[w.artist].name+' · '+w.medium)+'</span>→','sale-art')+
    (frame?storyNote(frame,x)+(story.complete?giftCard(x,story):''):'')+
    receipt('Paid',dollars(result.amount))+(result.fee?receipt('To the artist',dollars(result.fee)):'')+
    receipt('Gallery proceeds',dollars(result.amount-result.fee))+
    buttons(primary('inventory:wall','Arrange the wall'),btn('entry:'+x,'See journal entry')),'','narrow','Harborlight receipt · '+heading);
  }
  return message(y==='reserve'?'Reserved':y==='wait'?'A little time':'Offer declined',
   y==='reserve'?firstName(x)+' can collect the work tomorrow. The hold runs through day '+(s.day+s.rules.holdDays)+'.':'The work stays available.')
 }
 case 'portfolio':{
  const person=s.people[x],a=person?.career;
  if(a&&(a.studio||(a.portfolioOffered||portfolioQuestion(person))&&g.studio(x)))return book.portfolio(x,y);
  break
 }
 case 'support':return book.support(x);
 case 'rep':return book.rep(x);
 case 'sign':if(g.represent(x,y==='artist'?.4:s.rules.commission))return book.portfolio(x);break;
 case 'promise':if(g.promise(x,y==='yes'))return book.portfolio(x);
  return problem('The requested piece is no longer waiting for a wall.','portfolio:'+x);
 case 'connect':if(g.introduce(x,y))return book.talk(y,'I’d love to see the rest of the series. Thanks for connecting us.');break;
 case 'promote':if(g.promote(x,y))return message('Support arranged',y==='repair'?'You made time to repair the agreement.':y==='press'?'The local paper will feature the artist.':'The new window feature is drawing attention.','portfolio:'+x,'portfolio:'+x,'Return to works');break;
 case 'acquire':if(g.acquire(x,y))return panel(g.works[x].title,p(y==='direct'?'You paid '+dollars(s.art[x].cost)+'. You own the work and keep the resale proceeds.':'The artist owns the work. Your gallery keeps '+percent(s.art[x].commission)+' when it sells.')+
   rows(primary('choose:'+x,'Hang it now'),btn('portfolio:'+g.works[x].artist,'See more works'),btn('inventory:stock','See collection')),'portfolio:'+g.works[x].artist);break;
 case 'zoom':{
  const w=g.works[y];
  return panel(w.title,'<img class="zoom" data-art="'+esc(w.asset)+'" alt="'+esc(w.title)+'">',route.slice(5),'',PEOPLE[w.artist].name)
 }
 case 'new':return panel('Start a new gallery?',p('This replaces your current local game. Export a save first to keep this one.')+buttons(btn('export','Export a copy'),primary('confirmNew','Replace local game')),'clock');
 }
 return problem('That action is no longer available. Check your journal for the latest news.')
}
