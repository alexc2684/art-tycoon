// This exercises the packaged browser UI. Every provider response here is a
// controlled fixture, never evidence of a call to a real language model.
// The browser context stays offline. No game state is injected or edited.
'use strict';
const assert=require('node:assert/strict');
const {waitForSave}=require('./cloud-fixture.cjs');
const frames=['ruby-typing','ruby-closed','bob-open','bob-model-fixture','bob-fallback','bob-closed'];
const gift='Is this a gift for someone special?';
const modelLine='A housewarming gift for my kid’s first home. I’ve carried enough boxes up those stairs.';
const fakeLine='I was already walking back to the wharf.';
const endpoint='/api/dialogue';
const modeKey='harborlight.dialogue.live';
const steps=[
  ...Array.from({length:3},()=>({topic:'need',turn:1,final:false,mode:'cancel'})),
  {topic:'need',turn:1,final:false,mode:'success'},
  {topic:'taste',turn:2,final:false,mode:'failure'},
  {topic:'mitten',turn:3,final:true,mode:'deadline'}
];

function validateRequest(req,index) {
  const packet=req.postDataJSON();
  assert.equal(req.method(),'POST');
  assert.match(req.headers()['content-type']||'',/application\/json/i);
  assert(index<steps.length,'Unexpected extra model call');
  const expected=steps[index];
  assert.equal(packet.id,'bob');
  assert.equal(packet.turn,expected.turn);
  assert.equal(packet.final,expected.final);
  assert.equal(packet.topic,expected.topic);
  assert.equal(packet.day,1);
  assert.equal(packet.scene,'gallery');
  assert.equal(packet.intent,'discover');
  assert(typeof packet.session==='string'&&packet.session.length>0,'Missing conversation session');
  assert.equal(typeof packet.message,'string');
  assert(packet.message.length>0&&packet.message.length<=300);
  if(expected.turn===1)assert.equal(packet.message,gift);
  assert(Array.isArray(packet.history)&&packet.history.length===expected.turn-1);
  assert(!JSON.stringify(packet.history).includes(gift),'Raw typed text copied into model history');
  if(expected.turn>1)assert.equal(packet.history[0].reply,modelLine);
  assert.equal(typeof packet.fallback,'string');
  assert(packet.fallback.trim().length);
  // Never write the session token or the player's text into QA logs.
  const fields=['id','scene','day','turn','final','topic','intent','message','work','mood','memory','history','fallback','clue','session','context'];
  const context=packet.context;
  assert.deepEqual(Object.keys(context).sort(),['activity','detail','heard','nearby','objects','reaction','time']);
  assert.match(context.time,/^\d{1,2}:\d{2} [ap]m$/);
  assert.equal(context.heard.length,0,'No pub chatter in the gallery');
  assert.equal(typeof context.reaction,'string');
  assert.equal(typeof context.activity,'string');
  assert(Array.isArray(context.objects)&&Array.isArray(context.nearby));
  assert(!JSON.stringify(context).includes(gift),'Player line copied into perception');
  const details={'The Red Sail':'red sail','Last Light':'orange window','Three Pears':'pears'};
  const title=packet.work.split(' · ')[0];
  assert(Object.hasOwn(details,title)&&context.detail.includes(details[title]),'Detail must match the viewed work');
  assert.deepEqual(Object.keys(packet).sort(),fields.sort(),'Unexpected dialogue packet fields');
  return expected;
}

function latch(){
  let release;
  const pending=new Promise(resolve=>{release=resolve});
  return {pending,release};
}
async function withTimeout(promise,ms,detail){
  let timer;
  try {
    return await Promise.race([promise,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Timeout waiting for '+detail)),ms);
    })]);
  }finally{clearTimeout(timer)}
}

// The regular network guard in browser.cjs still rejects every unplanned URL.
// Deferred delivery lets the test close the panel before the first result and
// forces the client deadline on the last desktop response.
async function installFixture(page,standalone,touch){
  const target=new URL(endpoint,standalone).href;
  const requests=steps.map(()=>({started:latch(),deliver:latch(),finished:latch()}));
  let count=0;
  const problems=[];
  const handler=async route=>{
    const index=count++, gate=requests[index];
    let mode;
    try{
      const step=validateRequest(route.request(),index);
      mode=step.mode;
      gate.started.release();
      if(mode==='cancel'||(mode==='deadline'&&!touch))await gate.deliver.pending;
      if(mode==='deadline'&&touch){
        await route.fulfill({status:200,contentType:'application/json',body:'{"line":'});
        return;
      }
      const fixture=mode==='success'?{line:modelLine,model:'qa-fixture',fallback:false}
        :mode==='failure'?{fallback:true,reason:'provider_busy',model:'qa-fixture'}
        :{line:fakeLine,model:'qa-fixture',fallback:false};
      await route.fulfill({status:200,json:fixture});
    }catch(error){
      // An AbortController can close these two responses before fulfillment.
      if(!['cancel','deadline'].includes(mode)||!/abort|closed|cancel|no resource|invalid interception|already handled/i.test(error.message)){
        problems.push('Request '+(index+1)+' · '+error.message.slice(0,160));
        await route.fulfill({status:200,json:{fallback:true,reason:'bad_request'}}).catch(()=>{});
      }
    }finally{gate?.started.release();gate?.finished.release()}
  };
  await page.route(target,handler);
  return {
    verify(n){
      assert.deepEqual(problems,[]);
      assert.equal(count,n,'Unexpected number of model requests');
    },
    async started(n){
      await withTimeout(requests[n-1].started.pending,4000,'fixture request '+n);
      this.verify(n)
    },
    async finish(n){
      requests[n-1].deliver.release();
      await withTimeout(requests[n-1].finished.pending,3000,'fixture delivery '+n);
      this.verify(n)
    },
    async cleanup(){
      for(const gate of requests)gate.deliver.release();
      await page.unroute(target,handler);
    }
  }
}

// Confirm every control can actually be scrolled into and hit within the
// dialog's own scrolling body. Restore the original position before capture.
async function inspectComposer(panel){
  const errors=[],body=panel.querySelector('.body');
  const scroll=body.scrollTop;
  for(const el of panel.querySelectorAll('[data-reply], #replyText, #replySend, .quit')){
    el.scrollIntoView({block:'nearest',behavior:'instant'});
    const r=el.getBoundingClientRect(),name=el.id||el.dataset.career||el.className;
    if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5||!r.width||!r.height)
      errors.push(name+' outside visible panel');
    if(!el.disabled&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
      errors.push(name+' obscured');
    if(el.scrollWidth>el.clientWidth+2)errors.push(name+' horizontally clipped');
  }
  body.scrollTop=scroll;
  return errors;
}

// Keep the diagnostic source available to QA without showing players a
// delivery badge, provider error or the dialogue preference in the composer.
async function checkDialoguePanel(panel,status){
  const final=await status.evaluate(el=>el.classList.contains('utterance'));
  const progress=await status.innerText();
  const source=await status.getAttribute('data-source');
  if(final){
    assert(progress.trim(),'Completed dialogue has no visible final reply');
    assert.equal(await panel.locator('.dialog-status').count(),0);
    assert.doesNotMatch(await panel.innerText(),/Conversation complete/);
  }else if(source==='pending'){
    // A held provider response must replace the conversation body entirely:
    // no old authored line, quoted player text or editable composer can flash
    // while the request is in flight.
    assert.equal(await status.getAttribute('role'),'status');
    assert.equal(await status.getAttribute('aria-live'),'polite');
    assert.match(await status.getAttribute('aria-label'),/writing|reply/i);
    assert.equal(progress.trim(),'');
    assert.equal(await status.locator('.typing-dots i:visible').count(),3);
    assert(!await panel.page().locator('#nudge').isVisible());
    assert.equal(await panel.locator('.utterance, #replyText, #replySend, [data-reply]').count(),0,
      'Pending dialogue exposed previous text or an active composer');
    const leave=panel.getByRole('button',{name:'Leave',exact:true});
    assert(await leave.isVisible(),'Pending dialogue has no visible cancellation control');
    assert.equal(await leave.isEnabled(),true);
    assert.doesNotMatch(await panel.innerText(),/Conversation complete|Your reply|One more reply|One reply so far|Thinking…|Is this a gift for someone special\?|A housewarming gift/);
  }else{
    assert.match(progress,/^(?:Your choice|One more reply|One reply so far|Your reply)$/);
  }
  assert.equal(await panel.locator('#voiceMode,.live-switch,[data-career="settings"],[data-career^="voice:"]').count(),0);
  assert.doesNotMatch(await panel.innerText(),
    /^(?:Live|Written)(?:\s+(?:on|off|fallback))?$|Written fallback|Response filtered|Request limit reached|AI (?:provider|timed out|unavailable|busy|credits|service)|provider_(?:busy|verification_required)|qa-fixture|mock-player|mock-refresh/im);
}

module.exports=async function checkDialogue({page,profile,action,read,record,standalone,cloud,capture,stage}){
  const {touch,width,height}=profile;
  const panel=page.locator('#folio[open]');
  const input=panel.locator('#replyText'),send=panel.locator('#replySend');
  const suggestions=panel.locator('[data-reply]');
  const command=name=>panel.locator('[data-career="'+name+'"]').first();
  const stored=async(id,ready=()=>true)=>(await waitForSave(read,s=>ready(s.people[id]))).people[id];
  const newGame=async slot=>{
    await action('close');await action('clock');
    if(cloud){await action('menu');await cloud.enter('new',slot)}
    else{await action('new');await action('confirmNew')}
  };
  const reload=async()=>{
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>document.querySelector('#intro')?.hidden);
    if(cloud)await cloud.enter('load',2);
  };
  const toggle=panel.locator('#voiceMode');
  const press=el=>touch?el.tap({timeout:5000}):el.click({timeout:5000});
  const live=async()=>page.evaluate(key=>localStorage.getItem(key)==='1',modeKey);
  const turn=async(n,source)=>{
    // Reaching an outdoor character includes walking over from the spawn.
    const timeout=!source||source==='opening'?19000:5500;
    const state=panel.locator('[data-turns="'+n+'"]'+(source?'[data-source="'+source+'"]':''));
    await state.waitFor({state:'visible',timeout});
    await checkDialoguePanel(panel,state);
  };
  const verifyOpen=async label=>{
    await panel.evaluate(async el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    const errors=await panel.evaluate(inspectComposer);
    const commands=await suggestions.evaluateAll(els=>els.map(e=>e.dataset.career));
    assert.deepEqual(await suggestions.evaluateAll(els=>els.map(e=>e.dataset.reply)),['1','2','3']);
    assert.equal(commands.length,3,'Expected three distinct suggestions');
    assert.equal(new Set(commands).size,3);
    assert(await input.isEditable());
    assert.equal(await input.getAttribute('maxlength'),'300');
    assert(await send.isVisible());
    record(label+' controls',!errors.length,errors.join(', ')||'Three suggestions, text, send and exit controls fit');
  };
  const closed=async(id,n)=>{
    await turn(n);
    const saved=await stored(id,p=>p.conversation?.turns===n);
    assert.equal(saved.conversation.turns,n);
    assert(saved.conversation.done);
    assert.equal(await input.count(),0);
    assert.equal(await suggestions.count(),0);
    assert.equal(await send.count(),0);
    assert(!/[?？]\s*$/.test(saved.conversation.last),'The last line invites another turn');
    return saved
  };
  const number=async cmd=>{
    const ids=await suggestions.evaluateAll(els=>els.map(el=>el.dataset.career));
    const n=ids.indexOf(cmd)+1;
    assert(n>=1&&n<=3,'Missing shortcut for '+cmd);
    await panel.locator('.quit').focus();
    await page.keyboard.press(String(n));
  };
  const fixture=await installFixture(page,standalone,touch);
  try{
    stage('new session');
    await newGame(2);
    await action('here');await action('walk:talk:ruby');
    await turn(0,'opening');
    stage('composer');
    assert(!await live(),'Written mode must be the default');
    await verifyOpen('Waterfront');
    if(!touch){
      await page.setViewportSize({width:800,height:450});
      await verifyOpen('Waterfront 800 × 450');
    }
    const first=await waitForSave(read,s=>s.people.ruby.conversation?.turns===0);
    const keyProbe='1234 wasd j t i o h m r e ?';
    await input.pressSequentially(keyProbe);
    assert.equal(await input.inputValue(),keyProbe);
    await input.press('Backspace');
    assert.equal(await input.inputValue(),keyProbe.slice(0,-1));
    await input.press('Shift+Enter');
    assert.equal(await input.inputValue(),keyProbe.slice(0,-1)+'\n');
    await input.fill('   ');
    await input.press('Enter');
    await turn(0,'opening');
    assert.equal((await read()).minute,first.minute);
    assert.deepEqual((await stored('ruby')).talked,first.people.ruby.talked);
    fixture.verify(0);
    record('Typing isolation',true,'Number keys, movement, shortcuts, deletion and newlines stayed in the editor. A blank message spent no turn. The clock stayed paused.');
    await input.fill('How do those white lines get there?');
    await capture('ruby-typing');
    if(!touch)await page.setViewportSize({width,height});
    await input.fill('');
    await number('ask:ruby:practice');
    await turn(1,'written');
    const once=await stored('ruby',p=>p.conversation?.turns===1);
    assert(once.talked.practice&&!once.talked.goal);
    assert.equal(once.conversation.turns,1);
    assert.equal(await command('ask:ruby:practice').count(),0);
    stage('resume after reload');
    await reload();
    await action('here');await action('walk:talk:ruby');await turn(1);
    const back=await stored('ruby');
    assert.deepEqual(back.talked,once.talked);
    assert.equal(back.trust,once.trust);
    record('Resume short scene',true,'Number key chose the practice question once. Page reload preserved the remaining turn and trust.');
    await input.fill('What are you working toward?');
    if(touch)await press(send);else await input.press('Enter');
    await turn(2,'written');
    const ruby=await closed('ruby',2);
    assert(ruby.talked.goal);
    assert.match(await panel.locator('.utterance').innerText(),/Do you want to see my other works\?/);
    assert(await command('portfolio:ruby').isVisible());
    assert.equal(await command('portfolio:ruby').innerText(),'Yes, show me');
    fixture.verify(0);
    await capture('ruby-closed');
    await action('portfolio:ruby');
    assert.equal(await panel.locator('.works-track [data-art]').count(),3);
    assert(await command('support:ruby').isVisible());
    record('Two replies',true,'Ruby ended after practice and goal, offered her portfolio and made zero model requests.');
    await action('close');await action('clock');await action('settings');
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    assert.match(await panel.innerText(),/Live dialogue/i);
    assert.match(await panel.innerText(),/your replies and scene details/i);
    await press(toggle);
    assert(await live(),'Explicit live setting was not retained');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Escape');
    await command('settings').waitFor();
    await action('close');await action('travel:gallery');await action('open');
    await action('talk:bob',95000);await turn(0,'opening');
    stage('interrupted request');
    await verifyOpen('Gallery');
    await capture('bob-open');
    await input.fill(gift);
    assert.equal(await input.inputValue(),gift);
    const prior=await stored('bob',p=>p.conversation?.turns===0);
    await input.press('Enter');
    await fixture.started(1);await turn(0,'pending');
    await page.keyboard.press('1');
    assert.equal(await panel.locator('[data-reply]:enabled, #replySend:enabled').count(),0,'Submission still active during a pending turn');
    fixture.verify(1);
    if(touch)await press(panel.locator('.quit'));else await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden',timeout:3000});
    await fixture.finish(1);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert(!await panel.isVisible(),'A late line reopened a dismissed panel');
    const after=await stored('bob',p=>p.conversation?.attempts===1);
    assert.deepEqual(after.talked,prior.talked);
    assert.equal(after.trust,prior.trust);
    assert.equal(after.conversation?.turns||0,0);
    record('Interrupted reply',true,'Double input made one intercepted request. '+(touch?'Tapping Close':'Escape')+' cancelled the pending line, leaving no clue, trust change or turn.');
    await action('talk:bob');await turn(0);
    assert.equal(after.conversation.attempts,1);
    for(const n of [2,3]){
      await input.fill(gift);await press(send);await fixture.started(n);await turn(0,'pending');
      await press(panel.locator('.quit'));await fixture.finish(n);
      await stored('bob',p=>p.conversation?.attempts===n);
      if(n===2)await reload();
      await action('talk:bob',95000);await turn(0);
      assert.equal((await stored('bob')).conversation.attempts,n);
    }
    await input.fill(gift);await press(send);await turn(1,'fallback');fixture.verify(3);
    assert.equal((await stored('bob',p=>p.conversation?.turns===1)).trust,prior.trust+4);
    record('Cancelled call limit',true,'Three cancellations across a reload used the allowance. A fourth send used local writing and applied one discovery.');
    await newGame(3);
    await action('travel:gallery');await action('open');await action('talk:bob',95000);await turn(0,'opening');
    assert(await live());
    stage('model response fixture');
    await input.fill(gift);
    if(touch)await press(send);else await input.press('Enter');
    await fixture.started(4);await turn(1,'live');await fixture.finish(4);
    const bob=await stored('bob',p=>p.conversation?.turns===1);
    assert(bob.talked.need);
    assert((await panel.innerText()).includes(modelLine));
    assert(!JSON.stringify(await read()).includes(gift),'Raw typed text persisted');
    await capture('bob-model-fixture');
    record('Model response fixture',true,'An intercepted reply appeared without a source badge. The game retained the clue without saving the raw typed text.');
    stage('fallback');
    await number('ask:bob:taste');await fixture.started(5);await turn(2,'fallback');await fixture.finish(5);
    const fallback=await stored('bob',p=>p.conversation?.turns===2);
    assert(fallback.talked.taste);
    assert(/sea|fishing|trap/i.test(fallback.conversation.last));
    await capture('bob-fallback');
    record('Service refusal',true,'A provider-unavailable response preserved the authored clue and the final turn.');
    stage('last turn');
    const started=Date.now();
    await action('ask:bob:mitten');
    await fixture.started(6);await turn(3,'fallback');
    const elapsed=Date.now()-started;
    await fixture.finish(6);
    const done=await closed('bob',3);
    assert(done.talked.mitten&&/mitten/i.test(done.conversation.last));
    assert(!(await panel.innerText()).includes(fakeLine));
    const finalLine=await panel.locator('.utterance').last().innerText();
    assert.match(finalLine,/mitten/i,'Final reply was not visible in the panel');
    assert.doesNotMatch(await panel.innerText(),/Conversation complete/,'Generic completion label leaked into the final reply');
    if(!touch)assert(elapsed>=2600&&elapsed<4200,'Expected the three-second browser deadline, got '+elapsed+' ms');
    record(touch?'Invalid JSON':'Deadline',true,elapsed+' ms including browser input and rendering. Authored line completed turn three.');
    await capture('bob-closed');
    await page.keyboard.press('1');
    await turn(3);
    await action('close');
    await action('talk:bob');
    await turn(3);
    assert.equal(await panel.locator('.dialog-status').count(),0,'Reopened completed dialogue showed a generic status label');
    assert.equal(await panel.locator('.utterance').last().innerText(),finalLine,'Final reply changed after reopening the conversation');
    await action('recommend:bob');await action('show:bob:boat');await action('pitch:bob:boat:personal');
    await command('deal:bob:full').waitFor({state:'visible',timeout:5000});
    const offer=await waitForSave(read,s=>s.people.bob.deal?.work==='boat');
    assert.equal(offer.people.bob.conversation.turns,3);
    assert.equal(offer.ledger.length,0);
    fixture.verify(6);
    record('Business after cap',true,'The recommendation and deal panel remained accessible. No fourth reply, extra request or automatic charge.');
  }finally{await fixture.cleanup()}
};
module.exports.frames=frames;
module.exports.checkDialoguePanel=checkDialoguePanel;
