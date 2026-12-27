require('./mock-only.cjs');
// Check the shipped track and browser gesture lifecycle without playing audio.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {build}=require('./quarry.cjs');

async function checkBundle(){
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'quarry-audio-'));
  const file=path.join(scratch,'preview.html');
  try{
    build(file);
    const html=fs.readFileSync(file,'utf8');
    const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
    assert.equal(scripts.length,2);
    new vm.Script(scripts[1]);
    const env={window:{}};
    vm.runInNewContext(scripts[0],env);
    const {WORKS}=await import('../World/quarry/works.js');
    const keys=Object.values(WORKS).map(w=>w.asset).sort();
    assert.deepEqual(keys.filter(k=>k.startsWith('cove-')),['cove-boat','cove-fruit','cove-window']);
    assert.equal(keys.length,32);
    assert.deepEqual(Object.keys(env.window.artPack).sort(),keys);
    for(const key of keys)assert.equal(env.window.artPack[key],'data:image/webp;base64,'+
      fs.readFileSync(path.join(__dirname,'../Content/Gallery/art',key+'.webp')).toString('base64'));
    const src=env.window.artSong;
    assert.match(src,/^data:audio\/mpeg;base64,/);
    assert.equal(html.split('data:audio/mpeg;base64,').length,2);
    assert(Buffer.from(src.split(',')[1],'base64').equals(fs.readFileSync(path.join(__dirname,'../Content/Gallery/art/score.mp3'))));
    assert(html.includes('id="music"'));
  } finally {
    fs.rmSync(scratch,{recursive:true,force:true});
  }
}
function prepare(bindMusic){
  let plays=0,instances=0,blocked=false,track;
  global.window={artSong:'embedded score'};
  global.document=Object.assign(new EventTarget(),{hidden:false});
  global.Audio=class {
    constructor(src){
      assert.equal(src,window.artSong);this.paused=true;this.currentTime=0;instances++;track=this;
    }
    async play(){
      plays++;
      if(blocked)throw Error('NotAllowedError');
      this.paused=false;
    }
    pause(){this.paused=true}
  };
  const button=Object.assign(new EventTarget(),{contains:el=>el===button,setAttribute(k,v){this[k]=v}});
  bindMusic(button);
  function gesture(type,extra={}){
    document.dispatchEvent(Object.assign(new Event(type),extra));
  }
  const visibility=hidden=>{document.hidden=hidden;gesture('visibilitychange')};
  return {button,track,gesture,visibility,plays:()=>plays,instances:()=>instances,block:b=>blocked=b};
}
(async()=>{
  await checkBundle();
  const {bindMusic}=await import('../World/quarry/music.js');
  for(const first of ['keydown','pointerdown','touchend','pointerup','click','button']){
    const {button,track,gesture,visibility,plays,instances}=prepare(bindMusic);
    const toggle=()=>button.dispatchEvent(new Event('click'));
    visibility(true);visibility(false);assert.equal(plays(),0);
    if(first==='button')toggle();
    else gesture(first,{pointerType:'mouse'});
    await Promise.resolve();
    assert.equal(track.loop,true);assert.equal(track.volume,.52);
    assert.equal(track.paused,false);assert.equal(button['aria-pressed'],'true');
    track.currentTime=21;
    for(let i=0;i<10;i++){gesture('keydown');gesture('pointerup');gesture('click')}
    assert.equal(plays(),1);
    visibility(true);assert(track.paused);
    visibility(false);await Promise.resolve();assert.equal(plays(),2);
    toggle();assert(track.paused);
    gesture('keydown');visibility(true);visibility(false);assert(track.paused);
    assert.equal(plays(),2);assert.equal(button['aria-pressed'],'false');
    toggle();await Promise.resolve();assert.equal(plays(),3);
    assert(!track.paused);assert.equal(track.currentTime,21);assert.equal(instances(),1);
  }
  const {button,track,gesture,block}=prepare(bindMusic);
  block(true);gesture('keydown');await Promise.resolve();
  assert(track.paused);assert.equal(button['aria-pressed'],'false');
  block(false);gesture('touchend');await Promise.resolve();
  assert(!track.paused);assert.equal(button['aria-pressed'],'true');
  console.log('Verified original MP3, gesture unlock, retry, loop, volume, mute, tab resume, and uninterrupted play.');
})().catch(e=>{console.error(e);process.exitCode=1});
