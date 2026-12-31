'use strict';
require('./mock-only.cjs');
const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');
const {createHandler} = require('../api/dialogue.js');

const {createHandler:createBeta} = require('../api/beta.js');
const digest = value=>require('node:crypto').createHash('sha256').update(value).digest('hex');
const password = 'fixture-only-password';
const env = {BETA_PASSWORD_SHA256:digest(password),BETA_GRANT_KEY:digest('test-only-signing-key'),
  VERCEL:'1', VERCEL_ENV:'production', DIALOGUE_ENABLED:'1',
  SUPABASE_URL:'https://abc.supabase.co', SUPABASE_PUBLISHABLE_KEY:'mock-pub'};
const token = 'mock-header.mock-payload.mock-signature';
const headers = {host:'gallery.invalid', origin:'https://gallery.invalid',
  'content-type':'application/json', authorization:'Bearer '+token};
const user = {id:'5ea5caaa-12ce-482d-ac31-2223cf18da10', role:'authenticated',
  is_anonymous:false, email_confirmed_at:'2026-01-01T00:00:00Z'};
const packet = {id:'bob', scene:'gallery', day:1, turn:1, final:false, topic:'social',
  intent:'social', message:'Good morning.', work:'', mood:'relaxed', memory:'', history:[],
  fallback:'Morning.', clue:'', session:'34567ddf-afcc-478b-8712-777225e6c602'};
const reply = {line:'Good morning to you.', fallback:false};

async function check(label, statuses, {method='POST', overrides={}, body=packet,
    verify=()=>Response.json(user), lookups=1}={}) {
  const requests = [], calls = [];
  const handler = createHandler(async (...args)=>{
    calls.push(args);
    return reply;
  }, {env, fetch:async (url,options)=>{
    requests.push(new Request(url,options));
    return verify();
  }});
  const req = {method, headers:{...headers,...overrides}, body:{...body}};
  const res = Object.assign(new EventEmitter(),{
    writeHead(status,meta){this.status=status;this.meta=meta;},
    end(text){this.payload=JSON.parse(text);}
  });
  await handler(req,res);
  assert(statuses.includes(res.status), label+' returned '+res.status);
  assert.equal(res.meta['cache-control'],'no-store',label);
  assert.equal(requests.length,lookups,label);
  for (const request of requests) {
    assert.equal(request.url,env.SUPABASE_URL+'/auth/v1/user',label);
    assert.equal(request.method,'GET',label);
    assert.equal(request.headers.get('apikey'),env.SUPABASE_PUBLISHABLE_KEY,label);
    assert.equal(request.headers.get('authorization'),headers.authorization,label);
    assert.equal(request.redirect,'error',label);
  }
  for (const secret of [password,env.BETA_GRANT_KEY,env.BETA_PASSWORD_SHA256,token,env.SUPABASE_PUBLISHABLE_KEY,'private diagnostics']) {
    assert(!JSON.stringify([res.meta,res.payload,calls]).includes(secret),label);
  }
  if (res.status===200) {
    assert.deepEqual(res.payload,reply,label);
    assert.equal(calls.length,1,label);
    assert.deepEqual(calls[0][0],{...body,session:user.id},label);
  } else {
    assert.equal(calls.length,0,label);
    assert.equal(res.payload.fallback,true,label);
    assert.equal(res.payload.line,'',label);
  }
}

async function testAdmission() {
  let profile={...user,user_metadata:{display:'Test'}},writes=0,rejectWrite=false;
  const requests=[];
  const mockAuth=async(url,options)=>{
    const request=new Request(url,options);
    requests.push(request);
    if(request.method==='GET')return Response.json(profile);
    if(rejectWrite)return Response.json({message:'private diagnostics'},{status:503});
    const {data}=await request.clone().json();
    profile.user_metadata={...profile.user_metadata,...data};
    writes++;
    return Response.json(profile);
  };
  const api=createBeta({env,fetch:mockAuth});
  async function submit(body,status,ok,{handler=api,method='POST',overrides={},calls=1}={}) {
    const requestHeaders={...headers,...overrides};
    const res={
      writeHead(code,meta){this.status=code;this.meta=meta},
      end(text){this.body=JSON.parse(text)}
    };
    requests.length=0;
    await handler({method,headers:requestHeaders,body},res);
    assert.equal(res.status,status);
    assert.equal(res.meta['cache-control'],'no-store');
    assert.deepEqual(res.body,{ok});
    assert.equal(requests.length,calls);
    for(const [index,request] of requests.entries()){
      assert.equal(request.url,env.SUPABASE_URL+'/auth/v1/user');
      assert.equal(request.headers.get('authorization'),requestHeaders.authorization);
      assert.equal(request.headers.get('apikey'),env.SUPABASE_PUBLISHABLE_KEY);
      assert.equal(request.redirect,'error');
      assert.equal(request.method,index===0?'GET':'PUT');
      if(index===1){
        const update=await request.json();
        assert.deepEqual(Object.keys(update),['data']);
        assert.deepEqual(Object.keys(update.data),['art_tycoon_beta']);
        assert.match(update.data.art_tycoon_beta,/^[a-f0-9]{64}$/);
        for(const secret of [env.BETA_GRANT_KEY,env.BETA_PASSWORD_SHA256,password,token])
          assert(!JSON.stringify(update).includes(secret));
      }
    }
  }
  await submit({},405,false,{method:'GET',calls:0});
  await submit({},403,false,{overrides:{origin:'https://other.invalid'},calls:0});
  await submit({},415,false,{overrides:{'content-type':'text/plain'},calls:0});
  await submit({},401,false,{overrides:{authorization:undefined},calls:0});
  for(const key of ['BETA_GRANT_KEY','BETA_PASSWORD_SHA256']){
    await submit({password},503,false,{handler:createBeta({env:{...env,[key]:''},fetch:mockAuth}),calls:0});
  }
  profile.email_confirmed_at=null;
  await submit({password},401,false);
  profile.email_confirmed_at=user.email_confirmed_at;
  await submit({},200,false);
  await submit({password:'incorrect'},403,false);
  await check('email alone cannot use dialogue',[403]);
  rejectWrite=true;
  await submit({password},503,false,{calls:2});
  rejectWrite=false;
  await submit({},200,false);
  assert.equal(writes,0);
  await submit({password},200,true,{calls:2});
  assert.equal(profile.user_metadata.display,'Test');
  const approved=structuredClone(profile);
  // A different device and a rotated invitation password preserve admission.
  const newLogin=createBeta({env:{...env,BETA_PASSWORD_SHA256:digest('new-password')},fetch:mockAuth});
  await submit({},200,true,{handler:newLogin,overrides:{authorization:'Bearer fresh-login'}});
  await submit({password},200,true);
  assert.equal(writes,1);
  // Metadata can be edited by its owner. A copied or fabricated value is insufficient.
  profile.id='83ecf354-43dd-4069-accd-2c66fc9ef61f';
  await submit({},200,false);
  await check('copied admission',[403],{verify:()=>Response.json(profile)});
  for(const grant of [true,'0'.repeat(64)]){
    profile.user_metadata.art_tycoon_beta=grant;
    await submit({},200,false);
  }
  for(let i=0;i<8;i++)await submit({password:'guess'},403,false);
  await submit({password:'guess'},429,false);
  assert.equal(writes,1);
  user.user_metadata=approved.user_metadata;
}

async function run() {
  await testAdmission();
  for (const expected of [false,true]) {
    const probe = createHandler(()=>assert.fail('probe must never call the service'),
      {env:{...env,DIALOGUE_QUOTA:'regional',OPENAI_API_KEY:expected?'test-only':''}});
    for (const url of ['/api/dialogue','/api/dialogue?status=1','/api/dialogue?release=test&status=1']) {
      await probe({method:'GET',url}, {
        writeHead(status){assert.equal(status,200);},
        end(body){assert.deepEqual(JSON.parse(body),{configured:expected,generationTested:false});}
      });
    }
  }
  const denied = [401,403];
  await check('wrong method',[405],{method:'PUT',lookups:0});
  await check('wrong origin',[403],{overrides:{origin:'https://other.invalid'},lookups:0});
  await check('wrong content type',[415],{overrides:{'content-type':'text/plain'},lookups:0});
  for (const [label,authorization] of [['missing bearer',undefined],['wrong scheme','Basic '+token],['empty bearer','Bearer ']]) {
    await check(label,denied,{overrides:{authorization},lookups:0});
  }
  await check('rejected token',denied,{verify:()=>Response.json({message:'private diagnostics'},{status:401})});
  for (const [label,invalid] of [
    ['invalid user ID',{id:'invalid'}], ['wrong role',{role:'anon'}],
    ['anonymous user',{is_anonymous:true}], ['unconfirmed user',{email_confirmed_at:null}]
  ]) {
    await check(label,denied,{verify:()=>Response.json({...user,...invalid})});
  }
  await check('auth server outage',[503],{verify:()=>new Response('private diagnostics',{status:503})});
  await check('auth network failure',[503],{verify:()=>{throw Error('private diagnostics');}});
  await check('verified account',[200]);
  await check('same account with new client session',[200],{
    body:{...packet,session:'bc051e40-baa9-460e-8d7a-2ccf4a297fe8'}
  });
  console.log('Mock beta admission passed first login, new device, rotation, forged grants, outages, cooldown and dialogue checks.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
