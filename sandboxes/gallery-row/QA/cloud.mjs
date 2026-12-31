import './mock-only.cjs';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {Career} from '../World/quarry/career.js';
import {campaign,readSlots} from '../World/quarry/cloud.js';
import {build} from './quarry.cjs';

const host='https://gallery-test.supabase.co',origin='https://gallery.invalid/';
assert.throws(()=>build(undefined,{SUPABASE_URL:host,SUPABASE_PUBLISHABLE_KEY:'sb_secret_dummy'}),/sb_publishable/);
assert.throws(()=>build(undefined,{SUPABASE_URL:host}),/sb_publishable/);
const player={id:'11111111-1111-4111-8111-111111111111',email:'player@example.invalid'};
const other={id:'22222222-2222-4222-8222-222222222222',email:'other@example.invalid'};
const memory=new Map();
globalThis.localStorage={
 getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)
};
globalThis.location=new URL(origin);
globalThis.history={replaceState:(_s,_title,url)=>{globalThis.location=new URL(url,origin)}};
let page,status,issue,played,launches=0;
const ui={
 show:p=>{page=p},
 play:raw=>{played=new Career().restore(raw);launches++},
 notify:(error,detail)=>{issue=error;status=detail}
};
const offline=campaign(ui);
await offline.start();
for(const action of ['new','load']){
 await offline.handle(action);
 assert.match(page.body,/Cloud access is required/);
 assert(!offline.active);
}

// Use the production SDK for both Auth and PostgREST. Only the HTTP transport is mocked.
const emails=[],writes=[],errors=[];
let row=null,delay,revision=0,exchanges=0,reads=0;
const betaPassword='fixture-only-password';
let unlocked=false,betaUnavailable=false;
globalThis.fetch=async (url,options)=>{
 assert.equal(url,'/api/beta');
 assert.equal(options.redirect,'error');
 assert.equal(options.credentials,'same-origin');
 assert.equal(options.method,'POST');
 assert.equal(options.headers.authorization,'Bearer mock-'+player.id);
 const body=JSON.parse(options.body);
 if(betaUnavailable)return Response.json({ok:false},{status:503});
 if(body.password===betaPassword)unlocked=true;
 return Response.json({ok:unlocked},{status:unlocked||!body.password?200:403})
};
const stamp=()=>'2026-12-30T09:00:00.'+String(++revision).padStart(6,'0')+'+00:00';
const session=user=>Response.json({user,access_token:'mock-'+user.id,refresh_token:'mock-refresh',expires_in:3600});
function pause(method){
 const started=Promise.withResolvers(),done=Promise.withResolvers();
 delay={method,started,done};
 return {started:started.promise,resume:done.resolve}
}
async function fixture(input,{method,body,headers}){
 const {origin:service,pathname,searchParams:q}=new URL(input),data=body&&JSON.parse(body);
 assert.equal(service,host);
 if(pathname==='/auth/v1/otp'){
  assert.equal(q.get('redirect_to'),origin);
  assert.equal(data.email,player.email);
  assert(data.code_challenge);
  emails.push(data.create_user);return Response.json({})
 }
 if(pathname==='/auth/v1/token'){
  assert.equal(q.get('grant_type'),'pkce');
  assert.equal(data.auth_code,'mock-link');assert(data.code_verifier);
  exchanges++;return session(player)
 }
 if(pathname==='/auth/v1/verify'){
  assert.equal(data.type,'email');
  if(data.token==='000000')return Response.json({code:'otp_expired',message:'Invalid code'},{status:403});
  assert.equal(data.token,'123456');
  return session(data.email===other.email?other:player)
 }
 if(pathname==='/auth/v1/logout'){
  assert.equal(q.get('scope'),'local');
  return Response.json({message:'Mock revocation failure'},{status:400})
 }
 assert.equal(pathname,'/rest/v1/gallery_saves');
 assert(unlocked,'Cloud request before the beta password was accepted');
 if(method==='GET')reads++;
 assert(!body?.includes(betaPassword));
 assert.equal(new Headers(headers).get('authorization'),'Bearer mock-'+player.id);
 if(method!=='POST')assert.equal(q.get('user_id'),'eq.'+player.id);
 if(delay?.method===method){
  const {started,done}=delay;delay=null;started.resolve();await done.promise
 }
 if(method==='GET'){
  if(q.get('select')==='updated_at,revision:save->>revision'){
   return Response.json(row?[{updated_at:row.updated_at,revision:row.save.revision??null}]:[])
  }
  assert.equal(q.get('select'),'save,updated_at');
  return Response.json(row?[row]:[])
 }
 writes.push(data.save);
 if(method==='POST'){
  assert.equal(data.user_id,player.id);
  if(row)return Response.json({code:'23505'},{status:409})
 }else{
  assert.equal(method,'PATCH');
  assert.deepEqual(Object.keys(data),['save']);
  if(q.get('updated_at')!=='eq.'+row.updated_at)return Response.json([]);
  if(row.save.revision&&q.get('save->>revision')!=='eq.'+row.save.revision)return Response.json([])
 }
 row={save:data.save,updated_at:stamp()};
 return Response.json([{updated_at:row.updated_at}])
}
function client(){
 return createClient(host,'sb_publishable_mock',{
  auth:{flowType:'pkce',detectSessionInUrl:false,autoRefreshToken:false,storage:localStorage},
  global:{fetch:async(...args)=>{
   // The SDK converts transport errors into normal failures. Surface assertion errors separately.
   try{return await fixture(...args)}catch(error){errors.push(error);return Response.json({message:'Fixture mismatch'},{status:400})}
  }}
 })
}
const initial=client(),start=campaign(ui,()=>initial);
await start.start();
await start.handle('load');
await start.handle('cloud:send',player.email);
await start.handle('cloud:verify','000000');
assert.match(page.body,/Invalid or expired/);
await start.handle('menu');
await start.handle('new');
await start.handle('cloud:send',player.email);
assert.deepEqual(emails,[false,true],'Only New Game may create a new account');

// Opening the email link starts a fresh page with the same browser storage.
globalThis.location=new URL('?from=mail&code=mock-link',origin);
const db=client(),cloud=campaign(ui,()=>db);
await cloud.start();
assert.equal(exchanges,1);
assert.equal(location.href,origin+'?from=mail');
assert.equal(page.title,'New Game');
assert.match(page.body,/id="cloudBeta" type="password"/);
await cloud.handle('slot:1');
await cloud.handle('cloud:replace');
await cloud.handle('cloud:unlock','wrong');
assert.match(page.body,/Incorrect beta password/);
await cloud.handle('menu');
await cloud.handle('load');
assert.match(page.body,/id="cloudBeta"/);
betaUnavailable=true;
await cloud.handle('cloud:unlock',betaPassword);
assert.match(page.body,/Could not verify beta access/);
betaUnavailable=false;
await cloud.handle('new');
assert.match(page.body,/id="cloudBeta"/);
assert.equal(reads,0);
assert.equal(launches,0);
await cloud.handle('cloud:unlock',betaPassword);
assert.equal(reads,1);
assert(!JSON.stringify([...memory]).includes(betaPassword));
assert.match(page.body,/slot:3/);
assert.equal(writes.length,0);
assert.equal(launches,0);
await assert.rejects(cloud.dialogueFetch('/api/dialogue',{}),/Sign in/);

// Another device creates a legacy single save while this device sees an empty slot.
const legacy=new Career(200);legacy.tomorrow();
row={save:legacy.s,updated_at:stamp()};
await cloud.handle('slot:1');
assert.match(page.body,/another device/);
assert(!cloud.active);
await cloud.handle('new');await cloud.handle('slot:1');
assert.match(page.body,/cloud:replace/);
assert.equal(writes.length,1);
row.updated_at=stamp();
await cloud.handle('cloud:replace');
assert.match(page.body,/another device/);
assert.equal(row.save,legacy.s);
assert.equal(launches,0);

// Refuse incompatible data, and preserve a legacy row until the first write.
assert.throws(()=>readSlots({save:{version:1,slots:[]}}));
row.save={...legacy.s,unread:'<invalid>'};
await cloud.handle('load');
assert.match(page.body,/Incompatible save/);
assert.match(page.body,/data-career="slot:1"[^>]*disabled/);
row.save=legacy.s;
await cloud.handle('load');
row.updated_at=stamp();
await cloud.handle('slot:1');
assert.match(page.body,/another device/);
assert.equal(launches,0,'The slot changed while the picker was open');
await cloud.handle('load');await cloud.handle('slot:1');
assert.equal(launches,1);
assert.deepEqual(played.s,legacy.s);
assert.equal(writes.length,2);

// Multiple saves during a pending write only commit the first and last state.
const first=pause('PATCH');
played.advance(1);
const saving=cloud.save(played.snapshot());
await first.started;
played.advance(1);
assert.equal(cloud.save(played.snapshot()),saving);
played.advance(1);
assert.equal(cloud.save(played.snapshot(),true),saving);
assert.match(status,/Saving/);
first.resume();
assert(await saving);
assert.equal(writes.length,4);
assert.deepEqual(row.save.slots[0].state,played.s);
assert.deepEqual(row.save.slots.slice(1),[null,null]);
assert.match(status,/Saved .*Slot 1/);
await cloud.save(played.snapshot());
assert.equal(writes.length,4);

// The server timestamp alone cannot detect two writes within the same tick.
row.save.revision='another-device';
played.advance(1);
assert.equal(await cloud.save(played.snapshot(),true),false);
assert.match(issue,/another device/);
await cloud.save(played.snapshot(),true);
assert.equal(writes.length,5,'Conflict must prevent blind retries');
await cloud.handle('menu');
assert.match(page.body,/cloud:discard/);
// An in-flight response cannot cross a campaign boundary. Never forward a
// refreshed token to a different URL, or send a request after cancellation.
await assert.rejects(cloud.dialogueFetch('https://other.invalid/',{}),/Sign in/);
await assert.rejects(cloud.dialogueFetch('/api/dialogue',{signal:AbortSignal.abort()}),/Sign in/);
const networkGuard=globalThis.fetch,requested=Promise.withResolvers(),reply=Promise.withResolvers();
globalThis.fetch=(url,options)=>{requested.resolve({url,options});return reply.promise};
try{
 const waiting=cloud.dialogueFetch('/api/dialogue',{method:'POST'});
 const {url,options}=await Promise.race([requested.promise,waiting]);
 assert.equal(url,'/api/dialogue');
 assert.equal(options.headers.authorization,'Bearer mock-'+player.id);
 assert.equal(options.redirect,'error');
 await cloud.handle('cloud:discard');
 assert(!cloud.active);
 reply.resolve(Response.json({line:'Late reply.'}));
 await assert.rejects(waiting,/session changed/);
}finally{globalThis.fetch=networkGuard}

// Changing accounts while fetching slots invalidates the late response.
const request=pause('GET'),loading=cloud.handle('load');
await request.started;
const result=await db.auth.verifyOtp({email:other.email,token:'123456',type:'email'});
assert.ifError(result.error);
assert.match(page.body,/session changed/);
const home=page;
request.resume();await loading;
assert.equal(page,home);
assert(!cloud.active);
assert.equal(launches,1);
// The SDK clears this browser's credentials even if revocation cannot be confirmed.
await cloud.handle('cloud:logout');
assert.equal((await db.auth.getSession()).data.session,null);
assert.match(page.body,/Signed out/);
assert.deepEqual(errors,[]);
console.log('Cloud authentication, link callback, slot validation, write conflicts, coalescing and account changes passed offline.');
