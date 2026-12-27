// Test the QA page generator and the thresholds without a browser. This
// suite must never count as a successful browser or gameplay run.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {build}=require('./web-check.cjs');
const {isolateGame}=require('./browser-network.cjs');
const {pacing,pixelStats,changed}=require('./browser-common.cjs');
const ticks=interval=>Array.from({length:91},(_,i)=>i*interval);
assert(pacing(ticks(16.7)).ok);
assert(!pacing(ticks(35)).ok);
assert(!pacing(ticks(16.7).slice(1)).ok);
const stutters=ticks(17);stutters[90]+=160;
assert(!pacing(stutters).ok);
assert.equal(pixelStats(new Uint8Array(400)).metrics.sd,0);
assert.equal(changed([0,0],[100,0]),.5);

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'art-qa-'));
try{
  const input=path.join(dir,'game.html'),output=path.join(dir,'check.html');
  const source='<!doctype html><html><head></head><body><canvas id="world"></canvas><script>window.key="harborlight.alder.v2.1";</script></body></html>';
  fs.writeFileSync(input,source);
  const result=build(input,output);
  assert.equal(result.career,true);assert.equal(fs.readFileSync(input,'utf8'),source);
  assert.throws(()=>build(input,output),/EEXIST/);
  const html=fs.readFileSync(output,'utf8');
  const scripts=text=>[...text.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  assert.match(html,/sandbox="allow-scripts"/);
  assert.equal(scripts(html).length,1);
  const outer=scripts(html)[0];
  new vm.Script(outer);
  const begin=outer.indexOf(')("\\u003c!doctype html>');
  assert(begin>0);
  const inner=JSON.parse(outer.slice(begin+2,-2));
  assert.match(inner,/Content-Security-Policy/);
  assert.match(inner,/connect-src 'none'/);
  assert.equal(scripts(inner).length,3);
  for(const code of scripts(inner))new vm.Script(code);
  assert(inner.includes('talk:bob'));
  assert(inner.includes('deal:bob:full'));
  console.log('Browser helper thresholds and isolated page generation verified');
}finally{fs.rmSync(dir,{recursive:true,force:true})}

// No browser or HTTP client. Simulate both a local check and --production
// with a fake static response, including an unmocked same-origin POST.
async function checkNetwork(production){
  const html=Buffer.from('<!doctype html>'),errors=[],reads=[];
  const response={status:()=>200,body:async()=>html};
  const context={
    request:{get:async(url,options)=>{reads.push([url,options]);return response}},
    route(pattern,handler){assert.equal(pattern,'**/*');this.http=handler},
    routeWebSocket(pattern,handler){assert.equal(pattern,'**/*');this.socket=handler}
  };
  const url=await isolateGame(context,html,e=>errors.push(e),production);
  const invoke=(href,method='POST',nav=false)=>context.http({
    request:()=>({url:()=>href,method:()=>method,isNavigationRequest:()=>nav}),
    fulfill:document=>document,abort:reason=>reason,continue:()=>assert.fail('Request escaped')
  });
  assert.deepEqual(invoke(url,'GET',true),production?{response}:{body:html,contentType:'text/html; charset=utf-8'});
  for(const endpoint of [new URL('/api/dialogue',url).href,'http://127.0.0.1:52920/api/dialogue',
                         'https://api.openai.com/v1/responses',url]){
    assert.equal(invoke(endpoint),'blockedbyclient');
  }
  assert.equal(invoke(url+'?query=private','GET',true),'blockedbyclient');
  assert.equal(context.socket({close:()=>true}),true);
  assert.equal(errors.length,6);
  assert(!errors.join(' ').includes('private'));
  assert.deepEqual(reads,production?[['https://art-tycoon.vercel.app/',{maxRedirects:0}]]:[]);
  if(production){
    await assert.rejects(isolateGame(context,Buffer.from('unexpected'),assert.fail,true),/different build/);
    response.status=()=>302;
    await assert.rejects(isolateGame(context,html,assert.fail,true),/directly/);
  }
}
Promise.all([checkNetwork(false),checkNetwork(true)])
  .then(()=>console.log('Browser QA blocks unmocked provider, dialogue and WebSocket requests'))
  .catch(error=>{console.error(error);process.exitCode=1});
