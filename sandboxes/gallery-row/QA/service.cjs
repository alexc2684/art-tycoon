'use strict';
require('./mock-only.cjs');
// Exercise both request formats without network access or a real credential.
const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');
const {Readable} = require('node:stream');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHandler} = require('../api/dialogue.js');
const {createService,validate} = require('../server/dialogue-service.cjs');
const {quota} = require('../server/quota.cjs');
const lineCheck=import('../World/quarry/line-check.mjs');
const voices = require('../World/quarry/voices.json');
const env = {OPENAI_API_KEY:'mock-key-only',OPENAI_MODEL:'qa-model'};
const session = '34567ddf-afcc-478b-8712-777225e6c602';
const packet = {id:'bob', scene:'gallery', day:2, turn:2, final:true, topic:'social', intent:'social',
  message:'Take your time.', work:'The Red Sail', mood:'relaxed', memory:'We met before.',
  history:[{owner:'Good morning.',reply:'Morning.'}], fallback:'That suits me.', clue:'', session};
const witnessed={time:'Late afternoon',activity:'The room is quiet',nearby:['Inés'],objects:['brass lamp'],detail:'A blue boat sits beneath a pale sky in the framed print',heard:['Inés: I like this quiet light'],reaction:'I like the small blue boat'};
const reserve = async()=>null;
const calls = [];
const usage = {input_tokens:250,output_tokens:18,total_tokens:268};
const line = 'Thanks. I can use a moment to think.';
function response(record={line}) {
  return {ok:true,headers:{get:()=> 'req_mock'},json:async()=>({
    id:'resp_mock',model:'qa-model-pinned',status:'completed',usage,
    output:[{content:[{type:'output_text',text:JSON.stringify(record)}]}]
  })};
}
function service(provider,options={}) {
  return createService({env,reserve,...options,fetch:async(url,config)=>{
    calls.push({url,prompt:JSON.parse(config.body),signal:config.signal});
    return provider(url,config);
  }});
}
const local = {host:'127.0.0.1:52920',origin:'http://127.0.0.1:52920','content-type':'application/json; charset=utf-8'};
async function http(handler,body=packet,headers=local,method='POST',stream=false) {
  const raw = Buffer.from(typeof body==='string'?body:JSON.stringify(body));
  const req = Object.assign(Readable.from([raw.subarray(0,23),raw.subarray(23)]),{headers, method});
  if (!stream) req.body=body;
  const res = Object.assign(new EventEmitter(),{
    writeHead(status,meta){this.status=status;this.meta=meta;},
    end(text){this.payload=JSON.parse(text);}
  });
  await handler(req,res);
  assert.equal(res.meta['cache-control'],'no-store');
  assert(!JSON.stringify(res.payload).includes(env.OPENAI_API_KEY));
  return res;
}

async function exerciseBudget(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alder-quota-test-'));
  try {
    let time=Date.UTC(2026,11,26);
    const options = {DIALOGUE_MINUTE_LIMIT:'1', DIALOGUE_SESSION_LIMIT:'2', DIALOGUE_DAILY_LIMIT:'3'};
    const make=()=>quota(options,false,null,()=>time,dir);
    const take=make();
    assert.equal(await take('a'),null);
    assert.equal(await take('a'),'rate_limit');
    time+=60_000;
    assert.equal(await take('a'),null);
    time+=60_000;
    assert.equal(await take('a'),'session_limit');
    assert.equal(await take('b'),null);
    assert.equal(await make()('c'),'daily_limit');
    time+=86400000;
    assert.equal(await take('a'),null);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
  const hosted = {KV_REST_API_URL:'https://quota.invalid',KV_REST_API_TOKEN:'mock-budget-only'};
  const replies=[0,1,2,3,'oops'];
  const take=quota(hosted,true,async(url,opts)=>{
    assert.equal(url,hosted.KV_REST_API_URL);
    assert.equal(JSON.parse(opts.body)[0],'EVAL');
    assert(!opts.body.includes(session));
    return {ok:true,json:async()=>({result:replies.shift()})};
  });
  for(const reason of [null,'daily_limit','session_limit','rate_limit','quota_unavailable'])assert.equal(await take(session),reason);
}

async function exerciseLocal(){
  const env = {OLLAMA_MODEL:'qa-voice:small',OPENAI_API_KEY:'mock-key-only'};
  const model = env.OLLAMA_MODEL;
  const meta = {details:{format:'gguf'},model_info:{'general.architecture':'test'}};
  let count=0;
  const noNetwork = service(()=>{throw Error('must not reach provider')},{env:{...env,OLLAMA_MODEL:'some:cloud'}});
  const before=calls.length;
  assert.equal((await noNetwork(packet)).reason,'local_model_invalid');
  assert.equal(calls.length,before);
  const reject=service(()=>({ok:true,json:async()=>({...meta,remote_host:'https://other.invalid'})}),{env});
  assert.equal((await reject(packet)).reason,'local_model_unavailable');
  assert.equal(calls.length,before+1,'No chat for a remote alias');
  const mock=service((url,opts)=>{
    assert.equal(opts.redirect,'error');
    assert(!opts.headers.authorization);
    assert(!opts.body.includes(session));
    assert(!opts.body.includes(env.OPENAI_API_KEY));
    const data=JSON.parse(opts.body);
    assert.equal(data.model,model);
    if (url==='http://127.0.0.1:11434/api/show') return {ok:true,json:async()=>meta};
    assert.equal(url,'http://127.0.0.1:11434/api/chat');
    assert.equal(data.think,false);
    assert.equal(data.stream,false);
    assert.deepEqual(data.format.required,['line']);
    assert.equal(data.messages[1].role,'user');
    return {ok:true,json:async()=>({model,done:true,done_reason:'stop',prompt_eval_count:42,eval_count:12,
      message:{content:JSON.stringify({line})}})};
  },{env,deadlineMs:20000,reserve:async()=>{count++;return null}});
  const out=await mock(packet);
  assert.equal(out.fallback,false);
  assert.equal(out.line,line);
  assert.equal(out.model,model);
  assert.match(out.requestId,/^local-/);
  assert.equal(out.usage.total_tokens,54);
  assert.equal(count,1,'Diagnostic still reserves one request');
  const hosted = service(url=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    return response();
  },{env:{...env,VERCEL:'1',DIALOGUE_ENABLED:'1'}});
  assert.equal((await hosted(packet)).fallback,false);
}

async function run(){
  const {lineIssue}=await lineCheck;
  const handler = createHandler(service(()=>response()),{local:true});
  for (const invalid of [{id:'you'},{id:'__proto__'},{turn:4},{day:0},{message:''},{message:'a'.repeat(301)},
    {final:false,turn:3},{memory:'x'.repeat(261)},{topic:'unknown\nhello'},{intent:'purchase'},
    {session:'bad'},{history:Array(3).fill(packet.history[0])},{history:[{...packet.history[0],trust:99}]},
    {model:'other'},{amount:2300},{deadlineMs:10000},{save:{}},{action:'sale'},{clue:null},
    {context:{}},{context:{...witnessed,extra:'bad'}},{context:{...witnessed,time:'x'.repeat(25)}},
    {context:{...witnessed,nearby:Array(14).fill('Inés')}},{context:{...witnessed,nearby:['Unknown']}},
    {context:{...witnessed,objects:Array(17).fill('chair')}},{context:{...witnessed,detail:'x'.repeat(201)}},
    {context:{...witnessed,heard:['Unknown: hi']}},{context:{...witnessed,reaction:'x'.repeat(251)}}]) {
    assert.throws(()=>validate({...packet,...invalid}),/Invalid dialogue/);
    assert.equal((await http(handler,{...packet,...invalid})).status,400);
  }
  for(const headers of [{...local, origin:'https://other.invalid'}, {...local, origin:undefined},
    {...local, origin:'null'},{...local, 'sec-fetch-site':'cross-site'},
    {...local,host:'staging.invalid',origin:'http://staging.invalid'}])assert.equal((await http(handler,packet,headers)).status,403);
  assert.equal((await http(handler,packet,local,'GET')).status,405);
  assert.equal((await http(handler,packet,{...local,'content-type':'text/plain'})).status,415);
  assert.equal((await http(handler,'not-json')).status,400);
  for(const stream of [true,false])assert.equal((await http(handler,'x'.repeat(16385),local,'POST',stream)).status,413);
  assert.equal(calls.length,0);
  const r = await http(handler,packet,local,'POST',true);
  assert.equal(r.status,200);
  assert.equal(r.payload.line,line);
  assert.equal(r.payload.fallback,false);
  assert.equal(r.payload.requestId,'req_mock');
  assert.equal(r.payload.model,'qa-model-pinned');
  assert.deepEqual(r.payload.usage,usage);
  assert(Number.isInteger(r.payload.latencyMs));
  const witnessedPacket={...packet,context:witnessed};
  assert.equal(validate(witnessedPacket).context,witnessed);
  assert.equal(lineIssue('I can see Inés beside the brass lamp.',witnessedPacket),'');
  assert.equal(lineIssue('Inés likes the brass lamp.',witnessedPacket),'attribution');
  assert.equal(lineIssue('I can see the vase on the table.',{...witnessedPacket,
    context:{...witnessed,objects:['table'],heard:['Inés: Pick a low vase.']}}),'unseen_object');
  assert.equal(lineIssue('I hear a floorboard creak.',witnessedPacket),'ambient_event');
  assert.equal(lineIssue('I saw a green sculpture.',witnessedPacket),'unsupported_object');
  assert.equal(lineIssue('I met Morgan yesterday.',witnessedPacket),'unknown_name');
  const backedService=service(()=>response({line:'I can see Inés beside the brass lamp.'}));
  assert.equal((await backedService(witnessedPacket)).fallback,false,'backed witnessed details pass shared guard');
  const fabricatedService=service(()=>response({line:'I saw a green sculpture.'}));
  const rejected=await fabricatedService(witnessedPacket);
  assert.equal(rejected.fallback,true);
  assert.equal(rejected.issue,'unsupported_object');
  assert.equal(Object.keys(voices).length,12);
  for (const [id,voice] of Object.entries(voices)) {
    const result=await http(handler,{...packet,id,fallback:voice.closing,context:witnessed},{...local,host:'staging.invalid',origin:'https://staging.invalid'});
    assert.equal(result.status,200);
    assert.equal(result.payload.fallback,false,id);
    const {url,prompt} = calls.at(-1);
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert(!JSON.stringify(prompt).includes(session));
    assert.equal(prompt.model,'qa-model');
    assert.equal(prompt.store,false);
    assert.equal(prompt.text.format.strict,true);
    assert.deepEqual(prompt.text.format.schema.required,['line']);
    const [system,user]=prompt.input;
    for (const word of [voice.name,voice.voice,voice.boundary,voice.example,'Final turn.'])assert(system.content.includes(word));
    const data=JSON.parse(user.content);
    assert.deepEqual(data.witnessed_context,witnessed);
    assert.equal(data.written_beat,'','Generic closer was supplied as a fact');
    assert.equal(data.latest_owner_line,packet.message);
    assert.equal(data.shared_memory,packet.memory);
    assert.deepEqual(data.recent_dialogue,packet.history);
  }
  const detail='I do, a cat. I’m pretty sure he thinks I work for him.';
  await http(handler,{...packet,id:'ethan',fallback:detail},local);
  assert.equal(JSON.parse(calls.at(-1).prompt.input[1].content).written_beat,detail);
  const prior = calls.length;
  for(const envOverride of [{},{...env,DIALOGUE_ENABLED:'0'},{...env,VERCEL:'1'},{...env,NODE_ENV:'production',DIALOGUE_ENABLED:'1'}]) {
    const result=await createService({env:envOverride,fetch:()=>{calls.push('unexpected')}})(packet);
    assert(result.fallback);
    assert(['not_configured','disabled','quota_unavailable'].includes(result.reason));
  }
  assert.equal(calls.length,prior);
  for(const provider of [
    ()=>response({line:'I can pay $1000.'}),
    ()=>response({line:'Would you like to go on?'}),
    ()=>response({line:'Wait. Come back. I need more time.'}),
    ()=>response({line:'word '.repeat(36)}),
    ()=>response({line,action:'sale'}),
    ()=>({ok:true,json:async()=>({output_text:'malformed'})}),
    ()=>({ok:true,json:async()=>({output:[{content:[{type:'refusal'}]}]})}),
    ()=>({ok:false,status:429}),
    ()=>{throw Error('private diagnostics')}
  ]){
    const before=calls.length;
    const out=await service(provider)(packet);
    assert(out.fallback);
    assert.equal(out.line,'');
    assert(!JSON.stringify(out).includes('private diagnostics'));
    assert.equal(calls.length-before,1,'No retries');
  }
  const never=()=>new Promise(()=>{});
  const slow=service(never,{deadlineMs:35});
  assert.equal((await slow(packet)).reason,'timeout');
  assert(calls.at(-1).signal.aborted);
  const controller=new AbortController();
  const pending=slow(packet,{signal:controller.signal});
  await new Promise(resolve=>setImmediate(resolve));
  controller.abort();
  assert.equal((await pending).reason,'cancelled');
  assert(calls.at(-1).signal.aborted);
  await exerciseBudget();
  await exerciseLocal();
  console.log('Mock service passed 12 voices, same-origin HTTP and local stream checks, input and output limits, timeout, cancellation, single-call fallback, local and hosted quotas, local-only model guard.');
}
run().catch(e=>{console.error(e);process.exitCode=1});

