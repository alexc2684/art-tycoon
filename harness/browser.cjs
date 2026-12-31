// Run against the shipped, standalone HTML. No server, network, bundler hooks or game globals.
// node harness/browser.cjs <absolute game project> <absolute evidence directory>
// Exit 0 = passed, 1 = failure, 2 = unavailable. Chromium must support sandboxing and WebGL 2.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const [game, out] = process.argv.slice(2);
if (!game || !out || !path.isAbsolute(game) || !path.isAbsolute(out)) {
  console.error('Usage: node harness/browser.cjs <absolute project path> <absolute output directory>');
  process.exit(1);
}
fs.mkdirSync(out, {recursive:true});
const hasCareer=fs.existsSync(path.join(game,'World/quarry/foundation.js'));
const hasDialogue=fs.existsSync(path.join(game,'World/quarry/intent.js'));
const firstSale=require('./web-career.cjs');
const dialogue=require('./web-dialogue.cjs');
const {isolateGame}=require('./browser-network.cjs');
const {installCloud,waitForSave}=require('./cloud-fixture.cjs');
const chapters=['conversation','inspection','offer','journal','morning','reload'];
const result = {ok:false, checks:[], shots:[], careerShots:[], dialogueShots:[], errors:[], warnings:[], pacing:{}, images:{}};
const {views,rooms,observeAudio,hudProblems,pixelStats,changed,pacing}=require('./browser-common.cjs');
const scenes = ['street','map', ...Object.keys(rooms), 'steps'];
const compact = value => String(value).replace(/data:[^\s'"]{120,}/g,'[data URL]').slice(0,750);
const check = (name,ok,detail) => result.checks.push({name,ok,detail});
const save = () => fs.writeFileSync(path.join(out,'result.json'), JSON.stringify(result,null,2)+'\n');
const round = n => Math.round(n * 10) / 10;
let canvas, browser;

function unavailable(message) {
  result.unavailable = true;
  const lines=String(message).replace(/\x1b\[[0-9;]*m/g,'').split('\n');
  const decisive=lines.filter(line=>/FATAL|process did exit|error while loading|not found|Sandbox initialization/i.test(line));
  check('Browser availability',false,compact([lines[0],...new Set(decisive)].join(' · ')));
  fs.writeFileSync(path.join(out,'launch.log'),lines.join('\n'));
}

// Analyze the center of each real screenshot so working DOM controls cannot mask a blank game.
async function inspect(buffer) {
  const image = await canvas.loadImage(buffer);
  const ctx = canvas.createCanvas(96,64).getContext('2d');
  ctx.drawImage(image,image.width*.12,image.height*.23,image.width*.76,image.height*.53,0,0,96,64);
  const {data} = ctx.getImageData(0,0,96,64);
  return pixelStats(data);
}

async function sheet(labels=scenes,kind='sheet') {
  const board = canvas.createCanvas(1500,1910), pen = board.getContext('2d');
  const shots=kind==='sheet'?result.shots:result[kind+'Shots'];
  pen.fillStyle='#142f2e';pen.fillRect(0,0,board.width,board.height);
  for (const {name,touch} of views) {
    for (const [index,scene] of labels.entries()) {
      const file=name+'-'+scene+'.png';
      const x=touch?index*250+6:(index%2)*750+8;
      const y=touch?1350:Math.floor(index/2)*450;
      pen.fillStyle='#fff5d8';pen.font='bold 17px sans-serif';pen.fillText(name+' / '+scene,x+2,y+22);
      if (!shots.includes(file)) continue;
      const img=await canvas.loadImage(path.join(out,file));
      const w=touch?238:734;
      pen.drawImage(img,x,y+31,w,w*img.height/img.width);
    }
  }
  fs.writeFileSync(path.join(out,kind+'.jpg'), board.toBuffer('image/jpeg',92));
}

async function exercise(html,profile) {
  const {name,width,height,touch}=profile;
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,
    hasTouch:touch,isMobile:touch,offline:true,serviceWorkers:'block'});
  let phase='boot';
  const issue = message => result.errors.push(name+'/'+phase+': '+compact(message));
  try {
    // An opaque about:blank origin rejects real localStorage. Supply the
    // exact packaged document to a private, offline browser origin instead.
    const standalone=await isolateGame(context,html,issue);
    const page=await context.newPage();
    const cloud=await installCloud(page,html,touch,issue);
    page.setDefaultTimeout(30000);
    page.on('pageerror',issue);
    page.on('crash',()=>issue('Page crashed'));
    page.on('console',msg=>{
      if (msg.type()==='error' || /GL_INVALID_|GL_OUT_OF_MEMORY|WebGL: CONTEXT_LOST/.test(msg.text())) issue(msg.text());
      else if (msg.type()==='warning' && result.warnings.length<20) result.warnings.push(compact(msg.text()));
    });
    const activate = async selector => {
      const button=page.locator(selector);
      if (touch) await button.tap(); else await button.click();
    };
    // Observe the native detached Audio element. Do not change play, timing or autoplay results.
    await page.addInitScript(observeAudio);
    await page.goto(standalone,{waitUntil:'load'});
    await page.waitForFunction(()=>document.querySelector('#intro')?.hidden ||
      document.querySelector('#intro p')?.textContent!=='Opening the shops…');
    const boot=await page.evaluate(async()=>{
      await document.fonts.ready;
      const gl=document.querySelector('#world')?.getContext('webgl2');
      return {intro:document.querySelector('#intro')?.hidden, text:document.querySelector('#intro p')?.textContent,
        live:!!gl&&!gl.isContextLost(), fonts:[...document.fonts].map(f=>[f.family,f.status])};
    });
    assert(boot.live&&boot.intro,'WebGL startup failed: '+boot.text);
    check(name+' / fonts',boot.fonts.length>=2&&boot.fonts.every(([,status])=>status==='loaded'),JSON.stringify(boot.fonts));
    if(cloud){
      phase='sign in and start a new game';
      await cloud.enter('new');
      check(name+' / account',cloud.read().day===1,'Started a new gallery in slot one with a mock email code');
    }
    const capture=async scene=>{
      const file=name+'-'+scene+'.png';
      const problems=await page.evaluate(hudProblems);
      check(name+'/'+scene+' / HUD',problems.length===0,problems.join(', ')||'Visible controls fit and are unobstructed');
      const png=await page.screenshot({path:path.join(out,file),type:'png'});
      result.shots.push(file);
      const {values,metrics}=await inspect(png);
      result.images[file]=metrics;
      check(name+'/'+scene+' / world',metrics.sd>9 && metrics.colors>=15,JSON.stringify(metrics));
      return values;
    };
    const street=await capture('street');
    phase='frame pacing';
    await page.evaluate(()=>{
      window.__qaFrameTimes=[];
      const tick=t=>{ if(window.__qaFrameTimes.push(t)<91)requestAnimationFrame(tick) };
      requestAnimationFrame(tick);
    });
    await page.waitForFunction(()=>window.__qaFrameTimes.length===91);
    const times=await page.evaluate(()=>window.__qaFrameTimes);
    const timing=pacing(times);
    result.pacing[name]=timing;
    check(name+' / frame pacing',timing.ok,timing.detail);
    phase='help and music';
    const audio=async (active,room)=>page.waitForFunction(({want,room})=>{
      const track=[...window.__qaAudio][0];
      const src=room==='cafe'||room==='tavern'?window.shopSongs[room]:window.artSong;
      return track && track.src===src && track.loop && !track.error && track.volume>0 && !track.muted &&
        track.paused!==want && (!want||track.currentTime>.02) &&
        document.querySelector('#music').getAttribute('aria-pressed')===String(want);
    },{want:active,room});
    if (touch) await activate('#help');else await page.keyboard.press('h');
    await page.locator('#shade').waitFor({state:'visible'});await audio(true);
    await activate('#shade button');await page.locator('#shade').waitFor({state:'hidden'});
    await activate('#music');await audio(false);
    await activate('#help');await activate('#shade button');await audio(false);
    await activate('#music');await audio(true);
    check(name+' / music and help',true,'Gesture started embedded track, mute held across help, resume succeeded');
    phase='movement';
    if(touch){
      assert(await page.locator('#pad').isVisible(),'Thumbstick missing');
      await page.touchscreen.tap(Math.round(width*.38),Math.round(height*.76));
    }else await page.keyboard.down('a');
    const elapsed=async ms=>{
      const start=await page.evaluate(()=>performance.now());
      await page.waitForFunction(deadline=>performance.now()>=deadline,start+ms);
    };
    await elapsed(380);
    if(!touch)await page.keyboard.up('a');
    const moved=changed(street,(await inspect(await page.screenshot())).values);
    check(name+' / '+(touch?'tap to walk':'keyboard walk'),moved>.035,round(100*moved)+'% changed world samples');
    await page.keyboard.press('r');
    phase='map';
    const map=async()=>{
      if(touch)await activate('#map');else await page.keyboard.press('m');
      await page.locator('#bar').waitFor({state:'visible'});
      const ids=await page.locator('#bar button').evaluateAll(nodes=>nodes.map(el=>el.dataset.act));
      assert.deepEqual(ids,['go:insurance','go:gallery','go:steps','go:cafe']);
    };
    await map();
    const previous=[street];
    const distinct=async id=>{
      const pixels=await capture(id);
      const delta=Math.min(...previous.map(old=>changed(old,pixels)));
      check(name+'/'+id+' / scene change',delta>.10,'Closest earlier view differs by '+round(delta*100)+'%');
      previous.push(pixels);
    };
    await distinct('map');
    for(const [id,title] of Object.entries(rooms)){
      phase='visit '+id;
      if (id!=='gallery')await map();
      await activate('#bar button[data-act="go:'+id+'"]');
      await page.waitForFunction(expected=>document.querySelector('#name').textContent===expected &&
        !document.querySelector('#pad').hidden && !document.querySelector('#back').hidden, title);
      await distinct(id);await audio(true,id);
      if(touch)await activate('#back');else await page.keyboard.press('Escape');
      await page.waitForFunction(expected=>document.querySelector('#name').textContent==='Gallery Row' &&
        !document.querySelector('#visit').hidden && document.querySelector('#visit').textContent.includes(expected),title);
      await audio(true);
      check(name+' / return from '+id,true,'Same storefront exit prompt and street music');
      await page.keyboard.press('r');
    }
    phase='steps';
    await map();await activate('#bar button[data-act="go:steps"]');
    await page.waitForFunction(()=>!document.querySelector('#hint').hidden && document.querySelector('#hint').textContent.includes('M for the map'));
    await elapsed(1450);
    await distinct('steps');await audio(true);
    const tracks=await page.evaluate(()=>window.__qaAudio.size);
    check(name+' / audio continuity',tracks===1,tracks+' playback element(s) across all visits');
    if(hasCareer){
      phase='opening the gallery';
      await page.keyboard.press('r');await map();
      await activate('#bar button[data-act="go:gallery"]');
      await page.waitForFunction(()=>document.querySelector('#name').textContent==='Harborlight Gallery'
        &&!document.querySelector('#pad').hidden&&!document.querySelector('#back').hidden);
      const read=cloud?.read||(()=>page.evaluate(()=>{
        const raw=JSON.parse(localStorage.getItem('harborlight.alder.v2.1')||'{}');
        return raw.s||raw.state||raw;
      }));
      const waitSave=(ok,timeout)=>waitForSave(read,ok,timeout);
      const button=id=>page.locator('[data-career="'+id+'"]:visible').first();
      const action=async(id,timeout=15000)=>{
        phase=id;
        const b=button(id);
        if(touch)await b.tap({timeout});else await b.click({timeout});
      };
      const hasText=async re=>re.test(await page.locator('#folio').innerText());
      const record=(label,ok,detail)=>check(name+' / '+label,ok,detail);
      const mark=async(label,shots=result.careerShots)=>{
        const file=name+'-'+label+'.png';
        const issues=await page.evaluate(()=>{
          const f=document.querySelector('#folio'),issues=[];
          if(!f||!f.getClientRects().length)return [];
          const r=f.getBoundingClientRect();
          if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)issues.push('Folio outside viewport');
          for(const el of [f,...f.querySelectorAll('.body,button,textarea')]){
            if(el.getClientRects().length&&el.scrollWidth>el.clientWidth+2)issues.push((el.dataset.career||'Panel')+' overflows');
          }
          return issues;
        });
        record(label+' panel',!issues.length,issues.join(', ')||'No horizontal clipping');
        // Keep the immediate layout check above, then capture the open panel
        // once its entrance animation has finished (especially after a reload).
        const panel=page.locator('#folio[open]');
        await panel.waitFor({state:'visible'});
        await panel.evaluate(async el=>{
          await Promise.all(el.getAnimations().map(animation=>animation.finished));
          if(getComputedStyle(el).opacity!=='1')throw Error('Panel is still transparent after opening');
        });
        await page.screenshot({path:path.join(out,file)});
        shots.push(file);
      };
      // In our disposable context only, reject a later write after an
      // acknowledged save. Recover through the same UI the player uses.
      const waitStatus=pattern=>page.locator('#folio').getByText(pattern).first().waitFor({timeout:7000});
      await action('clock');await action('save');
      await waitStatus(/Saved · Day/);
      record('Manual save',await hasText(/Saved · Day/),'Initial manual save acknowledged');
      await action('close');
      const checkAction=async(id,timeout)=>{
        if(id==='deal:bob:full'){
          // Wait for earlier writes before failing the transaction itself.
          await waitSave(s=>s.people.bob.deal?.work==='boat');
          if(cloud)cloud.store.failWrites=true;
          else await page.evaluate(()=>{
            window.__write=Storage.prototype.setItem;
            Storage.prototype.setItem=function(key,value){
              if(key.startsWith('harborlight.alder.'))throw new DOMException('Quota exceeded','QuotaExceededError');
              return window.__write.call(this,key,value)
            };
          });
        }
        await action(id,timeout);
        if(id==='open'){
          if(!touch)await page.setViewportSize({width:800,height:450});
          const saved=await waitSave(s=>s.visit?.observed,90000);
          const info=await page.evaluate(remark=>{
            const n=document.getElementById('nudge'),rect=n.getBoundingClientRect();
            const clear=['#pad','#actions button','#header button','#almanac button'].every(sel=>
              [...document.querySelectorAll(sel)].every(el=>{
                const r=el.getBoundingClientRect();
                return !r.width||!r.height||rect.right<=r.left||rect.left>=r.right||rect.bottom<=r.top||rect.top>=r.bottom;
              })
            );
            return {ok:!!rect.width&&!!rect.height&&rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight&&
              clear&&n.textContent.includes(remark),w:innerWidth,h:innerHeight,text:n.textContent}
          },saved.visit.remark);
          record('Visible reaction',info.ok,info.w+' × '+info.h+' · '+info.text);
          await page.screenshot({path:path.join(out,name+'-reaction.png')});
          if(!touch)await page.setViewportSize({width,height});
        }
        if(id==='deal:bob:full'){
          await waitStatus(/Unsaved progress/);
          const failure=cloud?cloud.store.failedWrites>0&&!await button('export').isVisible():await button('export').isVisible();
          record('Write failure',failure&&!(await read()).ledger.length,
            'Failed autosave warned the player and left the last good save unchanged');
          await action('close');
          await page.locator('#almanac .risk:visible').waitFor({timeout:5000});
          await action('clock');
          record('Save warning',await hasText(/Unsaved progress/)&&!await hasText(/Saved · Day/),'Calendar shows the latest failure');
          if(cloud)cloud.store.failWrites=false;
          else await page.evaluate(()=>{Storage.prototype.setItem=window.__write;delete window.__write});
          await action('save');
          await waitStatus(/Saved · Day/);
          record('Retry',await hasText(/Saved · Day/)&&!await hasText(/Unsaved progress/),'Restored storage acknowledges the retry');
        }
      };
      const saved=await firstSale({action:checkAction,check:record,hasText,mark,save:waitSave,
        close:async()=>{if(await button('close').isVisible())await action('close')}});
      phase='reload';
      await page.reload({waitUntil:'load'});
      await page.waitForFunction(()=>document.querySelector('#intro')?.hidden);
      if(cloud){
        await cloud.enter('load');
        // Re-save the restored simulation. Reading the same untouched mock
        // row twice would miss a bug in loading its contents into the game.
        const previous=cloud.store.row;
        await action('clock');await action('save');
        await waitStatus(/Saved · Day/);
        assert(cloud.store.row!==previous,'No cloud write after reloading');
        await action('close');
      }
      await action('journal');
      const restored=await read();
      const equal=part=>JSON.stringify(part(saved))===JSON.stringify(part(restored));
      record('Reload',await hasText(/Bob/i)&&saved.cash===restored.cash&&saved.day===restored.day
        &&equal(s=>s.ledger)&&equal(s=>s.people.bob.buys)&&equal(s=>s.people.bob.notes)
        &&equal(s=>s.wall)&&equal(s=>s.art.boat),
        'Bob’s journal, date, cash, ledger, single sale, ownership, wall and learned details across a real page reload');
      await mark('reload');
      if(hasDialogue){
        phase='short conversations';
        await dialogue({page,profile,action,read,record,standalone,cloud,
          capture:label=>mark(label,result.dialogueShots),
          stage:label=>{phase='dialogue / '+label}});
      }
    }
  } catch(err) {
    issue(err.message);
    check(name+' / '+phase,false,compact(err.message));
    const page=context.pages()[0];
    if (page) await page.screenshot({path:path.join(out,name+'-failure.png'),timeout:3000}).catch(()=>{});
  } finally {
    await context.close();
  }
}

async function run(){
  const html=fs.readFileSync(path.join(game,'dist/Gallery-Row-3D.html'),'utf8');
  let chromium;
  try {
    ({chromium}=require('playwright-core'));
    // Some development machines have a second, matched browser/runtime pair.
    // Never change sandboxing, request downloads or open a user's browser profile.
    if(!process.env.CHROMIUM_PATH&&!fs.existsSync(chromium.executablePath())){
      const cached=path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
      if(fs.existsSync(cached)&&fs.existsSync(require(cached).chromium.executablePath()))chromium=require(cached).chromium;
    }
    canvas=require('@napi-rs/canvas');
    browser=await chromium.launch({chromiumSandbox:true,headless:true,timeout:20000,executablePath:process.env.CHROMIUM_PATH||undefined});
  } catch(error) {return unavailable(error.message)}
  result.chromium=browser.version();
  const page=await browser.newPage({offline:true});
  const webgl=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  await page.close();
  if(!webgl)return unavailable('Chromium has no WebGL 2 context');
  for(const view of views)await exercise(html,view);
  check('Complete browser evidence',result.shots.length===views.length*scenes.length,result.shots.length+' captures');
  check('Console, network and runtime',result.errors.length===0,result.errors.join('\n')||'No external requests or browser errors');
  if(result.shots.length)await sheet();
  if(hasCareer){
    check('Complete career evidence',result.careerShots.length===views.length*chapters.length,result.careerShots.length+' captures');
    if(result.careerShots.length)await sheet(chapters,'career');
  }
  if(hasDialogue){
    const expected=views.flatMap(view=>dialogue.frames.map(frame=>view.name+'-'+frame+'.png'));
    check('Complete dialogue evidence',expected.every(file=>result.dialogueShots.includes(file)),
      result.dialogueShots.length+' captures. Browser responses use an intercepted fixture, with no live provider access.');
    if(result.dialogueShots.length)await sheet(dialogue.frames,'dialogue');
  }
}
(async()=>{
  save();
  try {await run()} catch(e) {check('Browser suite',false,compact(e.stack))}
  finally {
    if(browser)await browser.close().catch(e=>check('Close browser',false,compact(e.message)));
    result.ok=!result.unavailable&&result.checks.length>0&&result.checks.every(c=>c.ok);
    save();
    for(const c of result.checks.filter(c=>!c.ok))console.error(c.name+' — '+c.detail);
    console.log('Browser:',result.ok?'passed':result.unavailable?'unavailable':'failed',result.shots.length+' screenshots');
    process.exitCode=result.ok?0:result.unavailable?2:1;
  }
})();
