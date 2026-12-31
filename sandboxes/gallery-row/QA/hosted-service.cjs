'use strict';
require('./mock-only.cjs');
const assert = require('node:assert/strict');
const {regionalQuota} = require('../server/hosted-quota.cjs');
const {createService} = require('../server/dialogue-service.cjs');
const session='552f825d-a4fd-45e0-8351-d952e6eda531';
const packet={id:'bob',scene:'tavern',day:1,turn:1,final:false,topic:'social',intent:'social',
  message:'Nice night.',work:'',mood:'relaxed',memory:'',history:[],fallback:'It is.',clue:'',session};
async function run() {
  let time = Date.UTC(2026,11,30), data = new Map();
  const options = {daily:4,perSession:3,perMinute:2,now:()=>time,
    cache:()=>({get:key=>data.get(key),set:(key,value)=>data.set(key,value)})};
  const take = regionalQuota(options);
  assert.deepEqual(await Promise.all([take(session),take(session),take(session)]),[null,null,'rate_limit']);
  assert(!JSON.stringify([...data]).includes(session));
  time+=60000;
  assert.equal(await take(session),null);
  assert.equal(await regionalQuota(options)(session),'session_limit');
  assert.equal(await regionalQuota(options)('second'),null);
  assert.equal(await take('third'),'daily_limit');
  time+=86400000;
  assert.equal(await take(session),null);
  for (const cache of [()=>{throw Error()},()=>({get:()=>null,set:()=>{}})])
    assert.equal(await regionalQuota({...options,cache})(session),'quota_unavailable');

  const env={VERCEL:'1',VERCEL_ENV:'production',DIALOGUE_ENABLED:'1',DIALOGUE_QUOTA:'regional'};
  const requests=[];
  const fetch=async (url,opts)=>{
    requests.push({url,opts});
    return Response.json({status:'completed',output_text:JSON.stringify({line:'Nice to slow down for a moment.'})});
  };
  const service=createService({env,fetch,reserve:async()=>null});
  assert.equal((await service(packet)).reason,'not_configured');
  process.env.VERCEL_OIDC_TOKEN='fixture-only';
  assert.equal((await createService({env,fetch,reserve:async()=>'daily_limit'})(packet)).reason,'daily_limit');
  assert.equal(requests.length,0);
  const out=await service(packet);
  assert.equal(out.fallback,false,JSON.stringify(out));
  assert.equal(requests.length,1);
  const {url,opts}=requests[0];
  assert.equal(url,'https://ai-gateway.vercel.sh/v1/responses');
  assert.equal(opts.headers.authorization,'Bearer fixture-only');
  assert.equal(opts.redirect,'error');
  const prompt=JSON.parse(opts.body);
  assert.equal(prompt.model,'openai/gpt-6.2-sol');
  assert.equal(prompt.reasoning.effort,'low');
  assert.equal(prompt.store,false);
  assert.equal(prompt.text.format.strict,true);
  assert(!opts.body.includes(session) && !opts.body.includes('fixture-only'));
  assert(!JSON.stringify(out).includes('fixture-only'));
  // A configured production key routes every character directly to Sol.
  let line='Yes, I have a cat.';
  const direct=createService({env:{...env,OPENAI_API_KEY:'mock-only'},reserve:async()=>null,fetch:async(url,opts)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    const body=JSON.parse(opts.body);
    assert.equal(body.model,'gpt-6.2-sol');
    assert.equal(body.reasoning.effort,'low');
    assert.equal(body.max_output_tokens,420);
    assert.equal(body.store,false);
    return Response.json({output_text:JSON.stringify({line})});
  }});
  const pets={...packet,id:'ethan',topic:'cat',intent:'discover',scene:'insurance',message:'do u have any pets',
    clue:'His cat Theordore naps in the recycling tray.',fallback:'I have a cat named Theordore.'};
  assert.equal((await direct(pets)).line,line);
  for (const [answer,issue] of [['My dog sleeps in the tray.','missing_clue'],['Yes. A cat. Theordore.','sentence_count'],
    ['I’ll buy a cat.','transaction'],['I don’t have a cat.','contradicted_clue']]){
    line=answer;
    const rejected=await direct(pets);
    assert.equal(rejected.reason,'unsafe_reply');
    assert.equal(rejected.issue,issue);
    assert.equal(rejected.line,'');
  }
  // Match the exact rejection observed on the hosted tavern greeting.
  const greeting={...packet,id:'julia',message:'Hi Julia',fallback:'Hey, you. It’s nice to talk without the grinder going.'};
  const deniedCases=[
    [403,'customer_verification_required','provider_verification_required'],
    [402,'insufficient_credits','provider_credits_exhausted'],
    [429,'insufficient_quota','provider_credits_exhausted'],
  ];
  for (const [status,type,reason] of deniedCases) {
    let calls=0, reservations=0;
    const limited=createService({env,now:()=>time,reserve:async()=>{reservations++;return null},fetch:async()=>{
      if (++calls===1) return Response.json({error:{type,message:'private error detail'}},{status});
      return Response.json({output_text:JSON.stringify({line:'Hey, you. It’s nice to talk without the grinder going.'})});
    }});
    const failure=await limited(greeting);
    assert.equal(failure.reason,reason);
    assert(!JSON.stringify(failure).includes('private error detail'));
    assert.equal((await limited({...greeting,session:'synthetic-second-session-01'})).reason,reason);
    assert.equal(calls,1);assert.equal(reservations,1);
    time+=30001;
    assert.equal((await limited(greeting)).fallback,false);
    assert.equal(calls,2);assert.equal(reservations,2);
  }
  delete process.env.VERCEL_OIDC_TOKEN;
  console.log('Mock gateway, production identity, quota, concurrent reservations, failures and UTC rollover passed.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
