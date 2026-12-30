// Runs only in a sandboxed iframe in the optional local WebGL companion.
// The browser gate still requires native events, real saves and HUD captures.
'use strict';
module.exports=async function webTour({views,rooms,hudProblems,pixelStats,pacing,changed,firstSale,career,report,errors}){
  const $=selector=>document.querySelector(selector);
  const show=el=>!!el&&!!el.getClientRects().length;
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  let name='launch',stage='startup',count=0,fail=0,images=0;
  function check(label,ok,detail){
    count++; if(!ok) fail++;
    report({check:{label:name+' / '+label,ok:!!ok,detail},count,fail});
  }
  function phase(text){stage=text;report({phase:name+' / '+text})}
  async function wait(test,label,timeout=24000){
    const start=performance.now();
    while(!test()){
      if(performance.now()-start>timeout)throw Error('Timed out waiting for '+label);
      await frame();
    }
  }
  const key=(k,down)=>$('#world').dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,bubbles:true,cancelable:true}));
  const press=k=>{key(k,true);key(k,false)};
  async function click(selector,timeout=10000){
    await wait(()=>[...document.querySelectorAll(selector)].some(el=>show(el)&&!el.disabled),selector,timeout);
    const el=[...document.querySelectorAll(selector)].find(el=>show(el)&&!el.disabled);
    el.scrollIntoView({block:'nearest',behavior:'instant',container:'nearest'});
    await frame();
    const r=el.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    if(!el.contains(hit))throw Error(selector+' covered by '+(hit?.id||hit?.tagName||'edge'));
    el.click();await frame();
  }
  async function audio(active,room){
    const src=room==='cafe'||room==='tavern'?window.shopSongs[room]:window.artSong;
    const ok=()=>{const track=[...window.__qaAudio][0];
      return track&&track.src===src&&track.loop&&!track.error&&track.volume>0&&!track.muted
        && track.paused!==active && (!active||track.currentTime>.02)
        && $('#music').getAttribute('aria-pressed')===String(active)};
    try{await wait(ok,'music',3000)}catch{}
    check(stage+' / '+(room||'street')+' music '+(active?'on':'off'),ok(),'Expected looping track, active control state and playback clock');
  }
  async function scene(label,record=true){
    // Read in the same animation frame as the game draw. WebGL clears a
    // non-preserved drawing buffer after the browser composites the page.
    await frame();await frame();
    const world=$('#world'), small=document.createElement('canvas');
    small.width=96;small.height=64;
    const ctx=small.getContext('2d');
    ctx.drawImage(world,world.width*.12,world.height*.23,world.width*.76,world.height*.53,0,0,96,64);
    const {values,metrics}=pixelStats(ctx.getImageData(0,0,96,64).data);
    if(record){
      const issues=hudProblems();
      check(label+' HUD',!issues.length,issues.join(', ')||'Visible controls fit and are unobstructed');
      check(label+' world',metrics.sd>9&&metrics.colors>=15,JSON.stringify(metrics));
      const shot=document.createElement('canvas'),scale=Math.min(1,960/world.width,960/world.height);
      shot.width=Math.round(world.width*scale);shot.height=Math.round(world.height*scale);
      shot.getContext('2d').drawImage(world,0,0,shot.width,shot.height);
      report({image:shot.toDataURL('image/jpeg',.9),caption:name+' / '+label});images++;
    }
    return values;
  }
  async function map(){
    await click('#map');await wait(()=>show($('#bar')),'map');
    const ids=[...document.querySelectorAll('#bar button')].map(b=>b.dataset.act);
    check('Map',ids.join(',')==='go:insurance,go:gallery,go:steps,go:cafe',ids.join(', '));
  }
  async function enter(id){
    await click('#bar [data-act="go:'+id+'"]');
    await wait(()=>$('#name').textContent===rooms[id]&&!$('#pad').hidden&&show($('#back')),rooms[id]);
  }
  async function play(profile){
    name=profile.name;
    const {width,height}=profile;
    phase('viewport');
    report({size:[width,height]});
    await wait(()=>innerWidth===width&&innerHeight===height,width+' × '+height);
    press('r');await delay(500);
    phase('street');const street=await scene('street'),prior=[street];
    const distinct=async id=>{
      const pixels=await scene(id);
      const delta=Math.min(...prior.map(p=>changed(p,pixels)));
      check(id+' / change',delta>.10,Math.round(delta*1000)/10+'% changed');prior.push(pixels)
    };
    phase('frame pacing');await delay(400);
    const times=[];
    for(let i=0;i<91;i++)times.push(await frame());
    const timing=pacing(times);check('Frame pacing',timing.ok,timing.detail);
    phase('help and sound');await click('#help');await wait(()=>show($('#shade')),'help');await audio(true);
    await click('#shade button');await click('#music');await audio(false);
    await click('#help');await click('#shade button');await audio(false);await click('#music');await audio(true);
    phase('walk');key('a',true);await delay(380);key('a',false);
    const delta=changed(street,await scene('walk',false));
    check('Walk',delta>.035,Math.round(delta*1000)/10+'% changed after A');
    press('r');await map();await distinct('map');
    for(const [id,title] of Object.entries(rooms)){
      phase(title);if(id!=='gallery')await map();
      await enter(id);await distinct(id);await audio(true,id);
      if(name==='portrait')await click('#back');else press('Escape');
      await wait(()=>$('#name').textContent==='Gallery Row'&&!$('#visit').hidden&&$('#visit').textContent.includes(title),'return from '+title);
      await audio(true);
      check('Exit '+title,true,'Same storefront prompt');press('r');
    }
    phase('steps');await map();await click('#bar [data-act="go:steps"]');
    await wait(()=>!$('#hint').hidden&&$('#hint').textContent.includes('M for the map'),'overlook');
    await delay(1450);await distinct('steps');await audio(true);
    check('Music continuity',window.__qaAudio.size===1,window.__qaAudio.size+' player(s)');press('r');
  }
  try{
    await wait(()=>$('#intro')?.hidden||$('#intro p')?.textContent!=='Opening the shops…','WebGL startup');
    if(!$('#intro')?.hidden)throw Error($('#intro p')?.textContent||'Could not start WebGL');
    await document.fonts.ready;
    const gl=$('#world').getContext('webgl2');
    if(!gl||gl.isContextLost())throw Error('No WebGL 2');
    const fonts=[...document.fonts].map(f=>f.family+' '+f.status);
    check('Fonts',fonts.length>=2&&[...document.fonts].every(f=>f.status==='loaded'),fonts.join(', '));
    const start=document.createElement('button');
    start.textContent='Start WebGL checks';
    start.style.cssText='position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:9999;padding:28px;font-size:30px;white-space:nowrap';
    document.body.append(start);
    phase('press Start WebGL checks inside the game');
    await new Promise(resolve=>start.addEventListener('click',resolve,{once:true}));
    start.remove();
    for(const profile of views) {
      try{await play(profile)}
      catch(e){check(stage,false,e.message);press('Escape');press('r')}
    }
    check('Views',images===views.length*6,images+' WebGL frames');
    if(career){
      phase('first sale');press('r');await map();await enter('gallery');
      const visible=cmd=>[...document.querySelectorAll('[data-career="'+cmd+'"]')].some(show);
      const action=async(cmd,timeout)=>{phase(cmd);await click('[data-career="'+cmd+'"]',timeout)};
      await firstSale({action,check,
        close:async()=>{if(visible('close'))await action('close')},
        hasText:re=>re.test($('#folio')?.innerText||''),
        mark:async label=>{report({note:label+' · '+($('#folio')?.innerText||document.body.innerText).slice(0,350)})},
        save:async ok=>{
          let s;
          await wait(()=>{s=JSON.parse(localStorage.getItem('harborlight.alder.v2.1')||'{}');s=s.s||s.state||s;return ok(s)},'saved career',7000);
          return s
        }});
    }
  }catch(e){check(stage,false,String(e.message||e))}
  finally{
    for(const track of window.__qaAudio)track.pause();
    check('Runtime',!errors.length,errors.join(' · ').slice(0,700)||'No intercepted errors or blocked resource requests');
    report({done:true,count,fail});
  }
};
