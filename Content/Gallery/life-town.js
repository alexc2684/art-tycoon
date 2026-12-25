'use strict';
(function(h){
 const {B,S,D,btn,icon,art,face,panel,hide,city,place,who,esc,toast,save,money,artistFace,work,image}=h;
 const first=id=>who(id).name.split(' ')[0];
 const staffNames=['Cleo Price','Omar Vega'];
 function map(){
   const s=h.s;
   const stop=(key,k,title,sub)=>h.card(icon(k,23),title,sub,'go:'+key,place()===key);
   panel(h.date(),city(s.city),`<div class="mapGrid">
   ${stop('town','town',s.city==='haven'?'Harbor walk':'Main street','Explore on foot')}
   ${stop('gallery','gallery',s.name,'Your gallery')}
   ${stop('cafe','cafe','Half Moon Coffee',S.crowd(s,'cafe').map(first).join(', '))}
   ${stop('grocery','grocery','Lucky Pear Grocery',S.crowd(s,'grocery').map(first).join(', '))}
   ${stop('fair','fair',s.basel?'Art Basel':'Art fair',s.lastFair===week()?'Pass valid':'$150 weekly pass')}
   ${stop('home','home',s.city==='haven'?'Your cottage':'Home','Rest or change clothes')}
   </div>
   <h4>House calls</h4><div class="peopleHere">${S.locals(s).map((id,i)=>btn('go:house'+i,face(id,48)+first(id),'paperGuest')).join('')}</div>
   ${h.card(icon('travel'),'Ferry & rail','Travel and open new galleries','travel')}
   ${h.card(icon('business'),'Frame shop shift',s.shift===s.day?'Worked today':s.hour>19?'Closed for the evening':'4 hours · earn $620','shift',s.shift===s.day||s.hour>19)}`,'mapPaper')
 }
 const week=()=>Math.ceil(h.s.day/7);
 function fair(){
   const s=h.s;
   if(s.meeting)return fairBoard();
   const paid=s.lastFair===week();
   panel('Through day '+(7*week()),s.basel?'Art Basel':city(s.city)+' Art Fair',`<img class="sceneImg" src="${art('s4')}" alt="A bustling art fair">
   <p>${paid?'Your pass is still valid.':'Meet four artists, award a ribbon and pitch one studio this week.'}</p>
   ${btn('attend',paid?'Return to fair '+icon('arrow'):'Buy pass · $150 '+icon('arrow'),'primary',!paid&&s.cash<150)}`,'small')
 }
 function attend(){
   const s=h.s;
   if(s.lastFair!==week()){
     if(!B.spend(s,'Art fair pass',150))return;
     s.lastFair=week();s.ribbon=null;s.fairConvos={};s.fairPitched=false;
     const all=artists.map((_,i)=>i),off=7*(week()-1)%24;
     const list=all.slice(off).concat(all.slice(0,off));
     s.booths=[...list.filter(i=>!s.roster.includes(i)),...list.filter(i=>s.roster.includes(i))].slice(0,4);
   }
   s.meeting=true;h.act('go:fair');
   if(!h.world)fairBoard()
 }
 function fairBoard(){
   const s=h.s;if(!s.meeting)return fair();
   const all=s.booths.every(i=>s.fairConvos?.[i]);
   panel(s.basel?'Art Basel':'Art fair','At the booths',`<div class="booths">${s.booths.map(i=>btn('meet:'+i,`${artistFace(i,62)}<h3>${artists[i].name}</h3><small>${s.fairConvos[i]?'✓ ':''}${artists[i].medium}</small>`,'')).join('')}</div>
   ${s.ribbon?`<p class="prize">${icon('goals')} Blue ribbon · ${artists[s.ribbon.artist].name}</p>`:all?btn('ballot','Award a blue ribbon '+icon('goals'),'listen'):'<small>Ask each artist about their work to award a ribbon.</small>'}
   ${btn('neighbors','Talk to visitors '+icon('chat'),'listen')}${btn('go:town','Leave fair','textbtn')}`,'fairGuide')
 }
 async function support(id,intent,question,fact,back,after){
   const p=D.cast.find(x=>x.id===id),s=h.s;
   const hist=(s.castHistory??={})[id]??=[];
   const artist=id.startsWith('a'),look=artist?artistFace(+id.slice(1),68):HarborPortrait(42+Number(id.slice(-1)),68);
   const ticket=h.waiting(id,p.role,p.name,look);
   const reply=await h.phrase({id,intent,place:h.locationName(),city:city(s.city),day:s.day,mood:'open to talking',facts:fact,history:hist.slice(-4),message:question,options:[],work:null,amount:null});
   if(ticket!==h.ticket||s!==h.s)return;
   h.busy=false;h.lastModel=reply?.model||'offline';
   const line=reply?.line||fact;
   hist.push({owner:question,reply:line});s.castHistory[id]=hist.slice(-8);
   panel(p.role,p.name,`<div class="speech">${look}<p class="quote">“${esc(line)}”</p></div>${after()}${btn(back,icon('back')+' Back','textbtn')}`,'sideTalk')
 }
 function artistOptions(i){
   const s=h.s;
   if(s.roster.includes(i))return btn('studio:'+i,'View studio '+icon('arrow'),'listen');
   if(s.fairPitched)return '<p>Your next pitch opens next week.</p>';
   return `<h4>Offer representation · $450 freight</h4><div class="choices compact">${[0,1,2].map(j=>(i+j)%3).map(j=>btn('pitchArtist:'+i+':'+j,pitches[j]+icon('arrow',16),'',s.cash<450)).join('')}</div>`;
 }
 function meet(i){
   const s=h.s;if(!s.meeting||!s.booths.includes(i))return;
   const a=artists[i],w=i<8?2*i:32+2*(i-8);
   panel(a.medium+' · '+a.home,a.name,`<div class="duo">${image(w)}${image(w+1)}</div><p class="quote">“${a.quote}”</p>
    ${btn('askArtist:'+i,'What would make a good show? '+icon('chat'),'listen')}
    ${artistOptions(i)}${btn('fairboard',icon('back')+' Fair guide','textbtn')}`,'speaker')
 }
 function pitch(i,j){
  const s=h.s,a=artists[i];
  if(!a||s.fairPitched||s.roster.includes(i)||!s.meeting||!s.booths.includes(i)||s.cash<450)return;
  const ok=j===a.want;s.fairPitched=true;
  if(ok)B.sign(s,i);
  else if(!s.mail.some(m=>m.artist===i&&!m.done))s.mail.unshift({day:s.day,artist:i,title:a.name,body:'Could we put the agreement in writing? I can work with $650 freight and a 55% share.'});
  const text=ok?a.yes:'I need to think about it. I’ll send you my terms in writing.';
  support('a'+i,ok?'milestone':'decline',pitches[j],text,'fairboard',()=>ok?btn('works','See the collection','primary'):btn('mail','Open mail','primary'))
 }
 function journal(group='buyers'){
  const s=h.s;
  const tabs=h.tabs([['journal:buyers','Customers'],['journal:artists','Artists'],['journal:town','Other people']],'journal:'+group);
  const customers=Object.values(s.social).filter(q=>q.met).sort((a,b)=>b.day-a.day);
  const list=group==='buyers'?customers.map(q=>h.card(face(q.id),who(q.id).name,S.rank(s,q.id)+' · '+who(q.id).job,'person:'+q.id)).join(''):
   group==='artists'?artists.map((a,i)=>s.roster.includes(i)||s.castHistory?.['a'+i]?h.card(artistFace(i),a.name,a.medium+(s.roster.includes(i)?' · Represented':' · Met at the fair'),'studio:'+i):'').join(''):
   staffNames.map((name,i)=>h.card(HarborPortrait(42+i,50),name,s.staff.includes(i)?'On staff':'Available to hire','assist:'+i)).join('')+
   rivals.map((r,i)=>h.card(HarborPortrait(87+i,50),r.name,r.gallery+' · '+city(r.city),'rival:'+i)).join('')+
   D.cast.filter(p=>p.id.startsWith('mail')&&s.mail.some(m=>m.contact===p.id)).map(p=>h.card(HarborPortrait(81+Number(p.id.slice(4)),50),p.name,p.role,'mail')).join('');
  panel('People','Journal',tabs+(list||'<p>Meet your first visitor at the gallery or in town.</p>'))
 }
 const rivals=[{name:'Adelaide North',gallery:'Bridge Street Art',city:'boston',line:'Adelaide built a reputation finding artists before their first review. She looks for a strong local following.'},{name:'Ramón Vega',gallery:'Lake Editions',city:'chicago',line:'Ramón invites printmakers into his own workshop. Artists who struggle with freight often take him up on it.'},{name:'Vivian Fox',gallery:'Fox & Vale',city:'nyc',line:'Vivian courts artists with waiting lists. A studio grant can help you keep a rising star.'}];
 function person(i){
   const s=h.s,q=s.social[i],p=who(i);if(!q?.met)return;
   const now=['cafe','grocery','town'].find(place=>S.crowd(s,place).includes(i)),here=h.choicesHere().includes(i);
   const last=q.memory.conversations.at(-1);
   panel(S.rank(s,i),p.name,`<div class="identity">${face(i,70)}<div><h3>${p.job}</h3><small>Last seen on day ${q.lastSeen||q.day}</small></div></div>
    ${last?`<p class="quote">“${esc(last.reply)}”</p>`:''}
    ${q.promise?'<h4>Promised</h4>'+esc(q.promise.key):''}
    ${q.clues.length?'<h4>Observations</h4>'+q.clues.map(line=>`<div class="bayItem">${esc(line)}</div>`).join(''):''}
    ${q.grudges.length?'<h4>Unresolved</h4>'+esc(q.grudges.at(-1).reason):''}
    ${q.memory.purchases.length?'<h4>Collection</h4>'+q.memory.purchases.map(t=>h.row(work(t.work).name,money(t.price))).join(''):''}
    ${here?btn('chat:'+i,'Talk '+icon('chat'),'primary'):now?btn('go:'+now,'Find at '+h.places[now]+icon('arrow'),'primary'):''}
    ${!here&&!q.lost&&q.friendship>.15&&!s.queue.includes(i)?btn('schedule:'+i,'Invite to gallery','listen'):''}
    ${btn('journal',icon('back')+' Journal','textbtn')}`)
 }
 function studio(i){
   const s=h.s,a=artists[i],w=s.career[i]||{sales:0,loyalty:50};
   panel(a.medium,a.name,`<div class="identity">${artistFace(i,75)}<p>${a.bio}</p></div>${h.row('Originals sold',w.sales)}${h.row('Gallery relationship',!s.roster.includes(i)?'Independent':w.loyalty>=80?'Loyal':w.loyalty>=50?'Steady':'At risk')}
     <div class="bayGrid">${works.filter(x=>x.a===i).map(x=>`<div class="bayTile">${image(x.id)}<small>${x.name} · ${s.volumes[x.id]?'Sold':money(x.price)}</small></div>`).join('')}</div>
     ${btn('journal:artists',icon('back')+' Artists','textbtn')}`)
 }
 function mail(){
   const s=h.s;const messages=s.mail.map((m,i)=>{
    m.read=true;const w=m.work!=null?work(m.work):null;
    return `<div class="bayItem">${w?image(m.work,'stampArt'):''}<div class="grow"><small>Day ${m.day}</small><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p>
      ${m.contact&&!m.done&&S.stock(s).includes(m.work)?`<div class="miniActions">${btn('mailSell:'+i,'Sell · '+money(m.price))}${!m.counter?btn('mailCounter:'+i,'Counter'):''}${btn('mailPass:'+i,'Pass')}</div>`:m.contact?'<small>'+esc(m.outcome||'No longer available')+'</small>':''}
      ${m.artist!=null&&!m.done&&!s.roster.includes(m.artist)?`<div class="miniActions">${btn('contract:'+i,'Sign · $650','',s.cash<650)}${!m.counter?btn('freight:'+i,'Counter'):''}${btn('mailPass:'+i,'Pass')}</div>`:''}
    </div></div>`
   }).join('');
   panel('Mailbox','Letters',messages+h.card(icon('mail'),'Grandma’s envelope','The day you came home','letters'))
 }
 function morning(){
   const s=h.s;
   if(s.day%3===0&&s.day!==s.inquiryDay){
    const id=S.stock(s)[0];if(id==null)return;
    const c='mail'+((s.day/3-1)%6),p=D.cast.find(x=>x.id===c);
    const amount=Math.round(work(id).price*.9/25)*25;
    s.mail.unshift({day:s.day,title:p.name,body:'I saw '+work(id).name+' in the window. Would you take '+money(amount)+'?',work:id,price:amount,contact:c});s.inquiryDay=s.day
   }
 }
 function counter(){
   const s=h.s,cafe=place()==='cafe';
   const bought=cafe?s.coffeeDay===s.day:s.fruit;
   panel('At the counter · '+money(s.cash),h.locationName(),`
    ${bought?'<p>'+(cafe?'A little lighthouse in the foam.':'The gallery fruit bowl is full.')+'</p>':btn('order',cafe?'Cardamom coffee · '+(s.stamps===4?'Free':'$4'):'Pears for the gallery · $3','primary',s.cash<(cafe?(s.stamps===4?0:4):3))}
    ${cafe?`<div class="stamps">${[1,2,3,4].map(i=>`<i class="${s.stamps>=i?'inked':''}">✳</i>`).join('')}<small>Fifth cup free</small></div>`:''}
    <h4>Here now</h4>${h.choicesHere().map(i=>h.card(face(i),who(i).name,who(i).job,'chat:'+i)).join('')}
    ${btn('biscuit','Pet Biscuit','textbtn')}`,'small')
 }
 function assistant(i){
   const s=h.s,employed=s.staff.includes(i);
   support('staff'+i,'staff',employed?'How’s the gallery doing?':'What could you help me with?',employed?i?'I’ll follow up with visitors who are still thinking about a purchase.':'I’ll keep an eye on which paintings people come back to and let you know.':i?'I can close a sale when a customer has had a chance to think it over.':'I can welcome people and see which paintings they spend time with.','journal:town',()=>btn('business',employed?'Manage team':'Hiring terms','listen'))
 }
 h.register({map,travelMap:map,story:()=>journal(),journal,person:id=>person(+id),artists:()=>journal('artists'),studio:i=>studio(+i),
 rival:i=>panel(rivals[i].gallery,rivals[i].name,`<p>${rivals[i].line}</p>${btn('business','Studio opportunities','listen')}`,'small'),
 schedule:i=>{h.s.queue.push(+i);hide();toast('Invitation sent to '+first(+i)+'.')},assist:i=>assistant(+i),
 fair,attend,fairboard:fairBoard,booth:i=>meet(+i),meet:i=>meet(+i),exitfair:()=>h.act('go:town'),
 askArtist:i=>{const s=h.s;s.fairConvos[i]=true;support('a'+i,'artist','What would make a good show?',+i===0?'I’d like to check the wall labels. I want to keep the addresses of those windows private.':fairReplies[i],'fairboard',()=>artistOptions(+i))},
 pitchArtist:(i,j)=>pitch(+i,+j),
 ballot:()=>panel('Fair visitors','Pin a blue ribbon',h.s.booths.map(i=>h.card(artistFace(i),artists[i].name,artists[i].medium,'ribbon:'+i)).join(''),'small'),
 ribbon:i=>{const s=h.s;if(!s.ribbon&&s.booths.includes(+i)&&s.booths.every(j=>s.fairConvos[j])){s.ribbon={artist:+i,month:s.month};s.rep=Math.min(100,s.rep+1);h.refresh()}fairBoard()},
 home:()=>h.act('go:gallery'),visit:t=>h.act('go:'+t),counter,mail,
 mailSell:i=>{const s=h.s,m=s.mail[i];if(m?.contact&&!m.done&&B.book(s,D.cast.find(x=>x.id===m.contact).name,m.work,m.price)){m.done=true;m.outcome='Sold'}mail()},
 mailCounter:i=>{const m=h.s.mail[i];if(!m?.contact||m.done||m.counter)return;m.counter=true;m.price=Math.floor(work(m.work).price*.97);m.body='I can stretch to '+money(m.price)+' for '+work(m.work).name+'. That’s my final offer.';mail()},
 mailPass:i=>{const m=h.s.mail[i];if(m&&!m.done){m.done=true;m.outcome='Declined'}mail()},
 freight:i=>{const m=h.s.mail[i];m.counter=true;m.body='I can accept a 50% share if you still cover the $650 freight.';mail()},
 contract:i=>{const s=h.s,m=s.mail[i];if(!m.done&&B.sign(s,m.artist,650)){s.contracts[m.artist]=m.counter?50:55;m.done=true}mail()},
 order:()=>{const s=h.s,cafe=place()==='cafe';if(cafe&&s.coffeeDay!==s.day&&B.spend(s,'Coffee',s.stamps===4?0:4)){s.coffeeDay=s.day;s.stamps=((s.stamps||0)+1)%5}else if(place()==='grocery'&&!s.fruit&&B.spend(s,'Pears',3))s.fruit=true;counter()},
 biscuit:()=>{const s=h.s,i=S.stock(s);panel('Shop cat','Biscuit',i.length?`<div class="bayDeal">${image(i[s.day%i.length])}<p>Biscuit settles on your postcard of ${work(i[s.day%i.length]).name}.</p></div>`:'<p>Biscuit is asleep in the empty postcard box.</p>','small')},
 shift:()=>{const s=h.s;if(s.hour>19||s.shift===s.day)return;s.hour+=4;s.shift=s.day;B.post(s,'Framing shift',620);hide();toast('Four hours framing · +$620')}
 });
 Object.assign(h,{morning,map})
})(window.Bay);
