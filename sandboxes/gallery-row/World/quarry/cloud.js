// One row per account, including accounts created before there were multiple slots.
// Keep the owner's original JSON shape readable without requiring a database migration.
import {Career} from './career.js';
import {btn,buttons,esc,panel,primary} from './book.js';
import {dollars,time} from './rules.js';

const intentKey='harborlight.auth.intent';
const maxBytes=12*1024*1024;
const conflict='This cloud save changed on another device. Load the latest version to continue.';
const signInAgain='Your session changed. Sign in again to access your saves.';
const note=text=>text?'<p class="note" role="status">'+esc(text)+'</p>':'';
const summary=s=>'Day '+s.day+' · '+time(s.minute)+' · '+dollars(s.cash);
const title=mode=>mode==='new'?'New Game':'Load Game';
const date=iso=>new Date(iso).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});

export function readSlots(row){
 if(!row)return [null,null,null];
 const data=row.save;
 if(data?.version===1&&Array.isArray(data.slots)&&data.slots.length===3)return data.slots;
 if(data?.version===1&&data.people&&data.art)return [{state:data,savedAt:row.updated_at},null,null];
 throw Error('Unrecognized save format')
}

// Auth only starts on the hosted build. Supabase remembers and refreshes its own session.
async function loadSDK(){
 // Keep the cloud client in the standalone bundle without a CDN dependency.
 const compressed=Uint8Array.from(atob(__AUTH_GZIP__),c=>c.charCodeAt(0));
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
 const src=URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type:'text/javascript'}));
 try{return await import(src)}finally{URL.revokeObjectURL(src)}
}

export async function connectCloud(){
 if(typeof __GALLERY_URL__==='undefined'||!__GALLERY_URL__||location.protocol==='file:')return null;
 const {createClient}=await loadSDK();
 return createClient(__GALLERY_URL__,__GALLERY_KEY__,{auth:{flowType:'pkce',detectSessionInUrl:false}})
}

export function campaign({show,play,notify},connect=connectCloud){
 let db,user,mode='',selected=0,viewed=null,active=null,task=0,busy=false;
 let email='',checking=false,screen='home',pending=null;
 // This identifier only discards stale UI in other tabs. The server verifies
 // the bearer token and binds beta access to its authenticated session.
 let loginId=null;
 function sessionId(session){
  if(!session)return null;
  try{
   const body=session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
   return JSON.parse(atob(body)).session_id
  }catch{return null}
 }
 const live=id=>user?.id===id;
 const account=()=>user?'<small class="account">'+esc(user.email)+'</small>':'';
 const back=()=>active?'clock':'menu';
 function render(page,where){
  screen=where;show(page)
 }
 function home(message=''){
  const artwork='<svg class="sunrise" viewBox="0 0 96 36" aria-hidden="true"><path d="M1 27h94M16 32h64M29 27a19 19 0 0 1 38 0M48 0v5M23 5l5 5m45-5-5 5M13 17l8 3m62-3-8 3"/></svg>';
  const body='<div class="cover">'+artwork+'<span class="town-name">Alder Cove</span><h2>Art Tycoon</h2>'+
   '<div class="start-options">'+btn('new','New Game','begin')+btn('load','Load Game')+btn('settings','Settings')+'</div>'+
   note(message)+(user?'<div class="signed">'+account()+btn('cloud:logout','Sign out')+'</div>':'')+'</div>';
  render(panel('Art Tycoon',body,'','title-screen'),'home')
 }
 function login(message=''){
  const signup=mode==='new';
  const fields=checking?
   '<p>Check <strong>'+esc(email)+'</strong>. Open the link in this browser or enter the code from your email.</p>'+
   '<label class="label" for="cloudCode">Email code</label><input id="cloudCode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" pattern="[0-9]{6,10}" required>'+
   buttons(primary('cloud:verify','Sign in'),btn('cloud:email','Change email or resend')):
   '<p>'+(signup?'Enter your email to create an account or sign in. Your new gallery will be saved to the cloud.':'Sign in with the email you used to save your gallery.')+'</p>'+
   '<label class="label" for="cloudEmail">Email address</label><input id="cloudEmail" type="email" autocomplete="email" required maxlength="254" value="'+esc(email)+'">'+
   buttons(primary('cloud:send',signup?'Sign up or sign in':'Send sign-in email'));
  render(panel(title(mode),note(message)+fields,'menu'),'login')
 }
 function beta(message=''){
  const fields='<label class="label" for="cloudBeta">Beta password</label>'+
   '<input id="cloudBeta" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="256" required>'+
   buttons(primary('cloud:unlock','Continue'),!active&&btn('cloud:logout','Sign out'));
  render(panel(title(mode),account()+note(message)+fields,back(),'narrow','Private beta'),'beta')
 }
 function problem(message,retry=mode){
  render(panel(title(mode),note(message)+buttons(retry&&primary(retry,'Try again'),btn(back(),active?'Back to game':'Main menu')),back()),'error')
 }
 function list(){
  const slots=readSlots(viewed);
  const rows=slots.map((entry,i)=>{
   let label='Empty slot',stamp='',invalid=false;
   if(entry!==null){
    try{
     const checked=new Career().restore(JSON.stringify(entry.state));
     label=summary(checked.s);stamp='<small>'+esc(date(entry.savedAt))+'</small>'
    }catch{label='Incompatible save';invalid=true}
   }
   return btn('slot:'+(i+1),'<span class="slot-index">'+(i+1)+'</span><span><strong>'+label+'</strong>'+stamp+'</span>',
    'save-slot',invalid||(!entry&&mode==='load'))
  }).join('');
  const empty=mode==='load'&&slots.every(s=>s===null);
  render(panel(title(mode),account()+'<p>'+(empty?'No games saved yet.':mode==='new'?'Choose a slot for your new gallery.':'Choose a gallery to resume.')+'</p>'+
   '<div class="rows">'+rows+'</div>'+(empty?buttons(primary('new','New Game')):''),back(),'narrow','Cloud saves'),'slots')
 }
 function signOut(message){
  task++;active=user=viewed=pending=loginId=null;busy=checking=false;email='';mode='';
  notify('','');home(message)
 }
 async function session(){
  const {data,error}=await db.auth.getSession();
  if(error)throw error;
  return data.session||null
 }
 // Use the same refreshed credentials as cloud saves. A response belongs
 // only to the campaign that requested it, even across same-account reloads.
 async function dialogueFetch(url,options){
  const run=active;
  const current=()=>active===run&&live(run.owner)&&!options.signal?.aborted;
  if(!run||url!=='/api/dialogue'||!current())throw Error('Sign in to use live dialogue.');
  const {data,error}=await db.auth.getSession();
  const session=data?.session;
  if(error||!session?.access_token||session.user?.id!==run.owner||!current())throw Error(signInAgain);
  const response=await fetch(url,{...options,redirect:'error',headers:{
   ...options.headers,authorization:'Bearer '+session.access_token
  }});
  if(!current())throw Error(signInAgain);
  return response
 }
 async function openSlots(ticket,password){
  const current=await session();
  if(ticket!==task)return;
  if(!current){if(active)return signOut(signInAgain);user=null;return login()}
  if(user&&current.user.id!==user.id)return signOut(signInAgain);
  user=current.user;loginId=sessionId(current);
  // All entry points, including restored sessions and email callbacks, must
  // pass the same server check before we even read the player's slots.
  viewed=null;
  const response=await fetch('/api/beta',{
   method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
   headers:{'content-type':'application/json',authorization:'Bearer '+current.access_token},
   body:JSON.stringify({password}),signal:AbortSignal.timeout(10000)
  }).catch(()=>null);
  const result=response?.ok?await response.json().catch(()=>null):null;
  if(ticket!==task)return;
  if(password===undefined&&result?.ok===false)return beta();
  if(response?.status===403&&password!==undefined)return beta('Incorrect beta password.');
  if(response?.status===429)return beta('Too many attempts. Try again in a minute.');
  if(response?.status===401)return beta('Sign out and verify your email again.');
  if(result?.ok!==true)return beta('Could not verify beta access. Try again.');
  const {data,error}=await db.from('gallery_saves').select('save,updated_at').eq('user_id',user.id)
   .abortSignal(AbortSignal.timeout(20000)).maybeSingle();
  if(ticket!==task)return;
  if(error)throw error;
  viewed=data;list()
 }
 async function write(owner,row,index,raw){
  const slots=readSlots(row).slice();
  slots[index]={state:JSON.parse(raw),savedAt:new Date().toISOString()};
  const save={version:1,slots,revision:crypto.randomUUID()};
  if(new Blob([JSON.stringify(save)]).size>maxBytes)throw Error('Too large');
  if((await session())?.user.id!==owner||!live(owner))throw Error(signInAgain);
  const table=db.from('gallery_saves');
  // The timestamp protects older single-save rows. A revision also protects
  // databases where the timestamp has only second precision.
  let query=row?table.update({save}).eq('user_id',owner).eq('updated_at',row.updated_at):
   table.insert({user_id:owner,save});
  if(row?.save.revision)query=query.eq('save->>revision',row.save.revision);
  const {data,error,status}=await query.select('updated_at').abortSignal(AbortSignal.timeout(20000)).maybeSingle();
  if(status===413||error?.code==='23514')throw Error('Too large');
  if(error?.code==='23505'||(!error&&!data))throw Error(conflict);
  if(error)throw error;
  return {save,updated_at:data.updated_at}
 }
 // Only one request per campaign can be in flight. Coalesce intermediate
 // autosaves, and acknowledge Save now only after the last snapshot commits.
 function save(raw,manual=false){
  const run=active;
  if(!run)return;
  if(!manual&&!run.saving&&(run.failed||run.raw===raw))return;
  if(run.conflict)return notify('Unsaved progress. '+conflict,'');
  run.next=raw;run.manual||=manual;
  if(!run.saving)run.saving=flush(run);
  return run.saving
 }
 async function flush(run){
  notify('','Saving…');
  try{
   while(active===run&&run.next){
    const raw=run.next;run.next=null;
    run.row=await write(run.owner,run.row,run.index,raw);
    if(active!==run)return false;
    run.raw=raw;
    if(run.next===raw)run.next=null
   }
   if(active!==run)return false;
   run.failed=false;
   notify('',(run.manual?'Saved · Day '+JSON.parse(run.raw).day:'Autosaved')+' · Slot '+(run.index+1));
   return true
  }catch(error){
   if(active!==run)return false;
   run.failed=true;run.conflict=error.message===conflict;
   notify('Unsaved progress. '+(run.conflict?conflict:error.message==='Too large'?'Your cloud saves exceed 12 MiB.':'Check your connection and press Save now to retry.'),'');
   return false
  }finally{run.saving=null;run.manual=false}
 }
 async function choose(ticket){
  const owner=user.id,index=selected-1,row=viewed;
  if((await session())?.user.id!==owner||ticket!==task||!live(owner)){
   if(ticket===task)signOut(signInAgain);
   return
  }
  const fresh=mode==='new';
  if(!fresh){
   // A slot can stay on screen while the player goes offline or another
   // device saves. Recheck the revision before leaving the current gallery.
   const {data,error}=await db.from('gallery_saves').select('updated_at,revision:save->>revision')
    .eq('user_id',owner).abortSignal(AbortSignal.timeout(20000)).maybeSingle();
   if(ticket!==task||!live(owner))return;
   if(error)throw error;
   if(!data||data.updated_at!==row.updated_at||data.revision!==(row.save.revision??null))throw Error(conflict)
  }
  const raw=fresh?new Career(Math.floor(Math.random()*4294967296)).snapshot():JSON.stringify(readSlots(row)[index].state);
  new Career().restore(raw);
  const next=fresh?await write(owner,row,index,raw):row;
  if(ticket!==task||!live(owner))return;
  active={owner,index,row:next,raw};viewed=null;screen='play';busy=false;
  notify('','Cloud autosave · Slot '+selected);
  play(raw,fresh)
 }
 function start(){
  home();
  const ticket=++task;
  pending=Promise.resolve().then(connect).then(async client=>{
   if(!client)return;
   db=client;
   db.auth.onAuthStateChange((event,session)=>{
    if(user&&event!=='INITIAL_SESSION'&&(session?.user.id!==user.id||sessionId(session)!==loginId))signOut(signInAgain)
   });
   const url=new URL(location.href);
   const code=url.searchParams.get('code'),error=url.searchParams.has('error')||url.hash.startsWith('#error');
   if(code||error){
    mode=localStorage.getItem(intentKey)==='new'?'new':'load';
    for(const k of ['code','error','error_code','error_description'])url.searchParams.delete(k);
    history.replaceState(null,'',url.pathname+url.search);
    if(error||(await db.auth.exchangeCodeForSession(code)).error)throw Error('Link expired');
    if(ticket===task)await openSlots(ticket)
   }else{
    const current=await session();
    if(ticket===task){user=current?.user;loginId=sessionId(current);home()}
   }
  }).catch(()=>{
   if(ticket===task)home('Could not restore your sign-in. Please try again.')
  });
  return pending
 }
 async function handle(to,value=''){
  if(busy)return;
  if(to==='cloud:unlock'&&(screen!=='beta'||!user||!value))return;
  if(to==='cloud:email'){checking=false;return login()}
  const [act,n]=to.split(':');
  if(act==='slot'){
   if(screen!=='slots'||![1,2,3].includes(+n))return;
   selected=+n;
   const entry=readSlots(viewed)[selected-1];
   if(mode==='load'&&!entry)return;
   if((mode==='new'&&entry)||active){
    const text=mode==='new'?'Start a new gallery in Slot '+n+'? This replaces the existing save.':'Leave your current game and load Slot '+n+'?';
    return render(panel(mode==='new'?'Replace save?':'Load game?',note(text)+buttons(btn(mode,'Cancel'),primary('cloud:replace',mode==='new'?'Replace save':'Load game')),mode),'confirm')
   }
  }
  if(to==='cloud:replace'&&screen!=='confirm')return;
  if(to==='cloud:discard'&&screen!=='discard')return;
  if(act==='new'||act==='load'){mode=act;checking=false}
  const ticket=++task;
  busy=true;
  try{
   if(to==='menu'||to==='cloud:discard'){
    if(to==='menu'&&active&&(active.saving?!(await active.saving):active.failed)){
     if(ticket!==task)return;
     return render(panel('Leave without saving?',note('Cloud saving failed. Your latest changes will be lost.')+
      buttons(btn('clock','Go back'),primary('cloud:discard','Leave anyway')),'clock'),'discard')
    }
    if(ticket!==task)return;
    active=viewed=null;checking=false;email='';notify('','');return home()
   }
   render(panel(title(mode),note(act==='slot'||to==='cloud:replace'?'Opening gallery…':'Connecting…')),'busy');
   await pending;
   if(ticket!==task)return;
   if(!db)return problem('Cloud access is required. Open the hosted game with Supabase configured.','');
   if(to==='cloud:logout'){
    const signedIn=user;user=null;
    const {error}=await db.auth.signOut({scope:'local'});
    if(ticket!==task)return;
    if(error&&await session()){user=signedIn;throw error}
    return signOut('Signed out.')
   }
   if(to==='cloud:send'){
    email=value;
    localStorage.setItem(intentKey,mode);
    const {error}=await db.auth.signInWithOtp({email,options:{shouldCreateUser:mode==='new',emailRedirectTo:location.origin+'/'}});
    if(error)throw error;
    if(ticket!==task)return;
    checking=true;return login()
   }
   if(to==='cloud:verify'){
    const {error}=await db.auth.verifyOtp({email,token:value,type:'email'});
    if(error)throw error;
    if(ticket!==task)return;
    checking=false;email=''
   }
   if(act==='slot'||to==='cloud:replace')return await choose(ticket);
   if(active?.saving)await active.saving;
   if(ticket===task)await openSlots(ticket,to==='cloud:unlock'?value:undefined)
  }catch(error){
   if(ticket!==task)return;
   if(to==='cloud:logout')return home('Could not confirm sign-out. Please try again.');
   if(to==='cloud:send')return login(error.status===429?'Please wait before requesting another email.':mode==='load'?'Could not send a sign-in email. Check your address or choose New Game to sign up.':'Could not send an email. Check your address and try again.');
   if(to==='cloud:verify'&&checking)return login('Invalid or expired code. Try again or request a new email.');
   problem(error.message===conflict?conflict:error.message==='Too large'?'Your cloud saves exceed 12 MiB.':'Could not open your cloud saves. Check your connection and try again.')
  }finally{if(ticket===task)busy=false}
 }
 return {start,handle,save,dialogueFetch,get active(){return !!active},get busy(){return busy}}
}
