'use strict';
// Page routes run inside isolateGame's offline context. The browser still uses
// the shipped Auth and PostgREST clients. No auth state is injected or saved.
const assert=require('node:assert/strict');
const host='https://gallery-test.supabase.co';
const betaPassword='fixture-only-password';
const key='sb_publishable_mock_only_for_gallery_row_tests';
const player={id:'11111111-1111-4111-8111-111111111111',email:'player@example.invalid'};
const token='123456';

// Standalone checks can run after a menu-only build. Keep their configured
// test page separate from dist, and never substitute a specified release.
function testGame(){
  const path=require('node:path'),fs=require('node:fs');
  const {build}=require('../sandboxes/gallery-row/QA/quarry.cjs');
  const dest=path.resolve(__dirname,'../.quality/cloud-save/game.html');
  build(dest,{SUPABASE_URL:host,SUPABASE_PUBLISHABLE_KEY:key});
  return fs.readFileSync(dest);
}

function createStore({initialState,issue}){
  // Like PostgreSQL, return microseconds and an explicit UTC offset. Patches
  // must preserve the exact revision, including sub-millisecond precision.
  let revision=0;
  const stamp=()=>'2026-12-30T09:00:00.'+String(++revision).padStart(6,'0')+'+00:00';
  const store={
    row:initialState?{user_id:player.id,save:{version:1,slots:[{state:initialState,savedAt:stamp()},null,null]},updated_at:stamp()}:null,
    stamp,failWrites:false,failedWrites:0,reads:0,betaChecks:0,betaUnlocks:0,betaFailures:0,
    betaUnlocked:false,
    async handler(route){
      const req=route.request(),method=req.method(),url=new URL(req.url());
      const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, PATCH',
        'access-control-allow-headers':req.headers()['access-control-request-headers']||'*'};
      const reply=(json,status=200)=>route.fulfill({json,headers,status});
      try{
        if(method==='OPTIONS')return reply({});
        const body=req.postDataJSON();
        if(url.origin===host)assert(req.headers().apikey===key,'Wrong fixture publishable key');
        else assert(req.headers().apikey?.startsWith('sb_publishable_'),'Expected a publishable key');
        if(url.pathname==='/auth/v1/otp'||url.pathname==='/auth/v1/verify'){
          assert.equal(method,'POST');
          assert.equal(body.email,player.email);
          if(url.pathname==='/auth/v1/otp')return reply({});
          assert.equal(body.type,'email');
          if(body.token==='000000')return reply({code:'otp_expired',message:'Invalid code'},403);
          assert.equal(body.token,token);
          // Every successful authentication is a fresh beta session. The
          // access token stays deterministic so tests can assert it never
          // leaks into a saved campaign or dialogue packet.
          store.betaUnlocked=false;
          return reply({user:player,access_token:'mock-player',refresh_token:'mock-refresh',expires_in:3600});
        }
        assert(req.headers().authorization==='Bearer mock-player','Expected a mock session');
        if(url.pathname==='/auth/v1/user')return reply(player);
        if(url.pathname==='/auth/v1/logout'){
          store.betaUnlocked=false;
          return reply({});
        }
        assert.equal(url.pathname,'/rest/v1/gallery_saves');
        assert(store.betaUnlocked,'Cloud request while the beta is locked');
        if(method!=='POST')assert.equal(url.searchParams.get('user_id'),'eq.'+player.id);
        if(method==='GET'){
          if(url.searchParams.get('select')==='updated_at,revision:save->>revision'){
            return reply(store.row?[{updated_at:store.row.updated_at,revision:store.row.save.revision??null}]:[]);
          }
          assert.equal(url.searchParams.get('select'),'save,updated_at');
          store.reads++;
          return reply(store.row?[store.row]:[]);
        }
        if(method==='POST'){
          assert(!store.row,'Cannot insert twice for one user');
          assert.equal(body.user_id,player.id);
        }else{
          assert.equal(method,'PATCH');
          assert.equal(url.searchParams.get('updated_at'),'eq.'+store.row.updated_at);
          if(store.row.save.revision)assert.equal(url.searchParams.get('save->>revision'),'eq.'+store.row.save.revision);
        }
        const {save}=body;
        assert.equal(save.version,1);
        assert(Array.isArray(save.slots)&&save.slots.length===3,'Expected three save slots');
        for(const slot of save.slots)if(slot!==null){
          assert(Number.isInteger(slot.state.day)&&slot.state.day>0&&Number.isFinite(Date.parse(slot.savedAt)),'Invalid slot snapshot');
        }
        const serialized=req.postData();
        for(const secret of [player.email,'mock-player','mock-refresh',betaPassword])assert(!serialized.includes(secret),'Account data in campaign');
        if(store.failWrites){
          // The server dropped a write and its response was truncated. This
          // exercises the SDK error path without hiding any console errors.
          store.failedWrites++;
          return route.fulfill({headers,contentType:'application/json',body:'[{'});
        }
        store.row={user_id:player.id,save,updated_at:stamp()};
        return reply([store.row]);
      }catch(error){
        issue(error);
        return route.abort('blockedbyclient');
      }
    }
  };
  // The beta gate is a same-origin API, unlike Supabase Auth/PostgREST. Keep
  // it as a separate handler so every browser test can intercept it without
  // ever reaching a provider or a real account.
  store.betaHandler=async route=>{
    const req=route.request(),url=new URL(req.url());
    const reply=(json,status=200)=>route.fulfill({json,status});
    try{
      assert.equal(req.headers().origin,url.origin);
      assert.equal(req.method(),'POST');
      assert.equal(url.pathname,'/api/beta');
      assert.equal(req.headers().authorization,'Bearer mock-player','Expected a mock beta session');
      const body=req.postDataJSON()||{};
      if(Object.prototype.hasOwnProperty.call(body,'password')){
        assert.deepEqual(Object.keys(body),['password'],'Unexpected beta unlock payload');
        if(body.password!==betaPassword){
          store.betaFailures++;
          return reply({ok:false},403);
        }
        store.betaUnlocked=true;
        store.betaUnlocks++;
        return reply({ok:true});
      }
      assert.deepEqual(body,{},'Expected an empty beta session check');
      store.betaChecks++;
      return reply({ok:store.betaUnlocked});
    }catch(error){
      issue(error);
      return route.abort('blockedbyclient');
    }
  };
  return store;
}

async function installCloud(page,html,touch,issue,initialState){
  // Old snapshots start directly in the world and keep their local save.
  if(!html.includes('data-cloud="required"'))return null;
  const origin=html.toString().match(/https:\/\/[a-z0-9-]+\.supabase\.co\b/)?.[0];
  assert(origin,'Missing Supabase origin in the cloud build');
  const store=createStore({initialState,issue});
  await page.route(origin+'/**',store.handler);
  await page.route('**/api/beta',store.betaHandler);
  const press=async id=>{
    const button=page.locator('[data-career="'+id+'"]:visible').first();
    if(touch)await button.tap();else await button.click();
  };
  let active=0;
  const read=()=>store.row?.save.slots[active-1]?.state;
  async function enter(mode,slot=1){
    const reads=store.reads;
    await press(mode);
    if(!active){
      await page.fill('#cloudEmail',player.email);
      await press('cloud:send');
      await page.fill('#cloudCode',token);
      await press('cloud:verify');
      await page.locator('#cloudBeta').waitFor();
      assert.equal(await page.locator('#cloudBeta').getAttribute('type'),'password');
      await page.fill('#cloudBeta',betaPassword);
      await press('cloud:unlock');
    }
    await selectSlot(slot,reads);
  }
  async function selectSlot(slot=1,reads=store.reads){
    await press('slot:'+slot);
    await page.locator('[data-career="here"]:visible').waitFor();
    assert(store.reads>reads,'The slot menu did not read the account save');
    active=slot;
    assert(read(),'Expected a persisted game after entering slot '+slot);
  }
  return {store,read,enter,selectSlot};
}

async function waitForSave(read,ok,timeout=7000){
  const deadline=Date.now()+timeout;
  while(Date.now()<deadline){
    const snapshot=await read();
    if(snapshot&&ok(snapshot))return snapshot;
    await new Promise(resolve=>setTimeout(resolve,80));
  }
  throw Error('Expected career update did not reach the save');
}

module.exports={testGame,createStore,installCloud,waitForSave,host,key,player,token,betaPassword};
