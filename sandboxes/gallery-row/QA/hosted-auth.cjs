'use strict';
require('./mock-only.cjs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {EventEmitter} = require('node:events');
const {createHandler: createDialogueHandler} = require('../api/dialogue.js');
const {createHandler: createBetaHandler} = require('../api/beta.js');

const password = 'mock-only-high-entropy-beta-password-7f9b3d1e4a6c8b2d';
const passwordDigest = crypto.createHash('sha256').update(password).digest('hex');
const env = {VERCEL:'1', VERCEL_ENV:'production', DIALOGUE_ENABLED:'1',
  SUPABASE_URL:'https://abc.supabase.co', SUPABASE_PUBLISHABLE_KEY:'mock-pub',
  BETA_PASSWORD_SHA256:passwordDigest};
const user = {id:'5ea5caaa-12ce-482d-ac31-2223cf18da10', role:'authenticated',
  is_anonymous:false, email_confirmed_at:'2026-01-01T00:00:00Z'};
const sessions = {
  first:'34567ddf-afcc-478b-8712-777225e6c602',
  changed:'bc051e40-baa9-460e-8d7a-2ccf4a297fe8'
};
function token(sessionId=sessions.first, id=user.id, marker='initial') {
  const header = Buffer.from(JSON.stringify({alg:'none',typ:'JWT',marker})).toString('base64url');
  const payload = Buffer.from(JSON.stringify({sub:id,session_id:sessionId})).toString('base64url');
  return `${header}.${payload}.mock-signature-${marker}`;
}
const firstToken = token();
const refreshedToken = token(sessions.first,user.id,'refresh');
const changedToken = token(sessions.changed);
const packet = {id:'bob', scene:'gallery', day:1, turn:1, final:false, topic:'social',
  intent:'social', message:'Good morning.', work:'', mood:'relaxed', memory:'', history:[],
  fallback:'Morning.', clue:'', session:'34567ddf-afcc-478b-8712-777225e6c602'};
const reply = {line:'Good morning to you.', fallback:false};

function response() {
  return Object.assign(new EventEmitter(),{
    writeHead(status,meta){this.status=status;this.meta=meta;},
    end(text){this.payload=JSON.parse(text);}
  });
}

function baseHeaders(auth=firstToken) {
  return {host:'gallery.invalid', origin:'https://gallery.invalid',
    'content-type':'application/json', authorization:'Bearer '+auth};
}

function assertNoSecrets(label, result, calls=[]) {
  for (const secret of [password,passwordDigest,crypto.createHash('sha256').update('rotated-secret').digest('hex'),
    firstToken,refreshedToken,changedToken,
    env.SUPABASE_PUBLISHABLE_KEY,'private diagnostics']) {
    assert(!JSON.stringify([result.meta,result.payload,calls]).includes(secret),label);
  }
}

async function invokeBeta(label, {body={}, auth=firstToken, headers={}, envOverrides={},
    verify=()=>Response.json(user), expected, lookups, method='POST'}={}) {
  const requests = [];
  const handler = createBetaHandler({env:{...env,...envOverrides},fetch:async (url,options)=>{
    requests.push(new Request(url,options));
    return verify();
  }});
  const req = {method, url:'/api/beta', headers:{...baseHeaders(auth),...headers}, body:{...body}};
  const res = response();
  await handler(req,res);
  assert.equal(res.status,expected,label);
  assert.equal(res.meta['cache-control'],'no-store',label);
  if (lookups!==undefined) assert.equal(requests.length,lookups,label);
  for (const request of requests) {
    assert.equal(request.url,env.SUPABASE_URL+'/auth/v1/user',label);
    assert.equal(request.method,'GET',label);
    assert.equal(request.headers.get('apikey'),env.SUPABASE_PUBLISHABLE_KEY,label);
    assert.equal(request.headers.get('authorization'),req.headers.authorization,label);
    assert.equal(request.redirect,'error',label);
  }
  assertNoSecrets(label,res);
  return {res,requests};
}

async function checkDialogue(label, statuses, {method='POST', overrides={}, body=packet,
    verify=()=>Response.json(user), lookups=1, cookie, auth=firstToken, envOverrides={}}={}) {
  const requests = [], calls = [];
  const handler = createDialogueHandler(async (...args)=>{
    calls.push(args);
    return reply;
  }, {env:{...env,...envOverrides}, fetch:async (url,options)=>{
    requests.push(new Request(url,options));
    return verify();
  }});
  const reqHeaders = {...baseHeaders(auth)};
  if (cookie!==undefined) reqHeaders.cookie = cookie;
  const req = {method, headers:{...reqHeaders,...overrides}, body:{...body}};
  const res = response();
  await handler(req,res);
  assert(statuses.includes(res.status),label+' returned '+res.status);
  assert.equal(res.meta['cache-control'],'no-store',label);
  assert.equal(requests.length,lookups,label);
  for (const request of requests) {
    assert.equal(request.url,env.SUPABASE_URL+'/auth/v1/user',label);
    assert.equal(request.method,'GET',label);
    assert.equal(request.headers.get('apikey'),env.SUPABASE_PUBLISHABLE_KEY,label);
    assert.equal(request.headers.get('authorization'),req.headers.authorization,label);
    assert.equal(request.redirect,'error',label);
  }
  assertNoSecrets(label,res,calls);
  if (res.status===200) {
    assert.deepEqual(res.payload,reply,label);
    assert.equal(calls.length,1,label);
    assert.deepEqual(calls[0][0],{...body,session:user.id},label);
  } else {
    assert.equal(calls.length,0,label);
    assert.equal(res.payload.fallback,true,label);
    assert.equal(res.payload.line,'',label);
  }
  return {res,requests};
}

function cookieValue(result,label) {
  const setCookie = result.res.meta['set-cookie'];
  assert(setCookie!==undefined,label);
  const line = Array.isArray(setCookie) ? setCookie.find(value=>value.startsWith('__Host-art-beta=')) : setCookie;
  assert.equal(typeof line,'string',label);
  const attrs = line.split(';').map(value=>value.trim());
  assert.match(attrs[0],/^__Host-art-beta=[^;]+$/,label);
  for (const required of ['HttpOnly','Secure','SameSite=Strict','Path=/']) assert(attrs.includes(required),label);
  const value = attrs[0].slice('__Host-art-beta='.length);
  assert(value && !value.includes(password) && !value.includes(firstToken),label);
  return `__Host-art-beta=${value}`;
}

async function wrongPasswordRateLimit() {
  const requests = [];
  const handler = createBetaHandler({env,fetch:async (url,options)=>{
    requests.push(new Request(url,options));
    return Response.json(user);
  }});
  for (let attempt=1; attempt<=9; attempt++) {
    const res = response();
    await handler({method:'POST',url:'/api/beta',headers:baseHeaders(),body:{password:'wrong-password'}},res);
    assert.equal(res.status,attempt<=8?403:429,`wrong password attempt ${attempt}`);
    assert.equal(res.meta['set-cookie'],undefined,`wrong password attempt ${attempt}`);
    assertNoSecrets(`wrong password attempt ${attempt}`,res);
  }
}

async function run() {
  // Hosted beta login: status, password verification and cookie issuance are all mocked.
  const locked = await invokeBeta('locked status',{body:{},expected:200,lookups:1});
  assert.deepEqual(locked.res.payload,{ok:false});
  assert.equal(locked.res.meta['set-cookie'],undefined);
  const wrong = await invokeBeta('wrong beta password',{body:{password:'wrong-password'},expected:403,lookups:1});
  assert.equal(wrong.res.meta['set-cookie'],undefined,'wrong password must not set a cookie');
  const login = await invokeBeta('correct beta password',{body:{password},expected:200,lookups:1});
  assert.deepEqual(login.res.payload,{ok:true},'correct password response');
  const cookie = cookieValue(login,'correct password cookie');
  const status = await invokeBeta('unlocked status',{body:{},headers:{cookie},expected:200,lookups:1});
  assert.deepEqual(status.res.payload,{ok:true},'unlocked status response');
  await invokeBeta('refreshed token keeps beta status',{body:{},auth:refreshedToken,headers:{cookie},expected:200,lookups:1});
  const changed = await invokeBeta('changed session rejects beta status',{body:{},auth:changedToken,headers:{cookie},expected:200,lookups:1});
  assert.deepEqual(changed.res.payload,{ok:false});
  await wrongPasswordRateLimit();

  await invokeBeta('beta wrong method',{method:'GET',expected:405,lookups:0});
  await invokeBeta('beta wrong content type',{headers:{'content-type':'text/plain'},expected:415,lookups:0});
  await invokeBeta('wrong origin',{headers:{origin:'https://other.invalid'},expected:403,lookups:0});
  await invokeBeta('malformed JWT',{auth:'not-a-jwt',body:{},expected:401,lookups:1});
  await invokeBeta('unverified beta account',{body:{password},verify:()=>Response.json({...user,email_confirmed_at:null}),expected:401,lookups:1});
  await invokeBeta('missing beta secret',{body:{password},envOverrides:{BETA_PASSWORD_SHA256:''},expected:503,lookups:0});

  // Existing hosted dialogue negatives remain, with the beta cookie required only for success.
  for (const expected of [false,true]) {
    const probe = createDialogueHandler(()=>assert.fail('probe must never call the service'),
      {env:{...env,DIALOGUE_QUOTA:'regional',OPENAI_API_KEY:expected?'test-only':''}});
    for (const url of ['/api/dialogue','/api/dialogue?status=1','/api/dialogue?release=test&status=1']) {
      await probe({method:'GET',url}, {
        writeHead(status){assert.equal(status,200);},
        end(body){assert.deepEqual(JSON.parse(body),{configured:expected,generationTested:false});}
      });
    }
  }
  const denied = [401,403];
  await checkDialogue('wrong method',[405],{method:'PUT',lookups:0});
  await checkDialogue('wrong origin',[403],{overrides:{origin:'https://other.invalid'},lookups:0});
  await checkDialogue('wrong content type',[415],{overrides:{'content-type':'text/plain'},lookups:0});
  for (const [label,authorization] of [['missing bearer',undefined],['wrong scheme','Basic '+firstToken],['empty bearer','Bearer ']]) {
    await checkDialogue(label,denied,{overrides:{authorization},lookups:0});
  }
  await checkDialogue('missing beta cookie',denied,{lookups:1});
  await checkDialogue('invalid beta cookie',denied,{cookie:'__Host-art-beta=not-a-valid-cookie',lookups:1});
  await checkDialogue('rejected token',denied,{cookie,verify:()=>Response.json({message:'private diagnostics'},{status:401})});
  for (const [label,invalid] of [
    ['invalid user ID',{id:'invalid'}], ['wrong role',{role:'anon'}],
    ['anonymous user',{is_anonymous:true}], ['unconfirmed user',{email_confirmed_at:null}]
  ]) {
    await checkDialogue(label,denied,{cookie,verify:()=>Response.json({...user,...invalid})});
  }
  await checkDialogue('auth server outage',[503],{cookie,verify:()=>new Response('private diagnostics',{status:503})});
  await checkDialogue('auth network failure',[503],{cookie,verify:()=>{throw Error('private diagnostics');}});
  await checkDialogue('verified account',[200],{cookie});
  await checkDialogue('same account with refreshed token',[200],{cookie,auth:refreshedToken});
  await checkDialogue('cookie rejected after session change',denied,{cookie,auth:changedToken});
  await checkDialogue('cookie rejected after secret rotation',denied,{cookie,envOverrides:{
    BETA_PASSWORD_SHA256:crypto.createHash('sha256').update('rotated-secret').digest('hex')
  }});
  await checkDialogue('same account with new client session',[200],{
    body:{...packet,session:'bc051e40-baa9-460e-8d7a-2ccf4a297fe8'},cookie
  });
  console.log('Mock hosted authentication passed beta login, cookie binding, request validation, account checks, outages and session refresh/change checks.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
