require('./mock-only.cjs');
// Check the shipped tracks and browser gesture lifecycle without playing audio.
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
    const songs={score:env.window.artSong,...env.window.shopSongs};
    assert.deepEqual(Object.keys(songs).sort(),['cafe','score','tavern']);
    assert.equal(new Set(Object.values(songs)).size,3);
    assert.equal(html.match(/data:audio\/mpeg;base64,/g).length,3);
    for(const [name,src] of Object.entries(songs)){
      assert.match(src,/^data:audio\/mpeg;base64,/);
      assert(Buffer.from(src.split(',')[1],'base64').equals(fs.readFileSync(path.join(__dirname,'../Content/Gallery/art',name+'.mp3'))));
    }
    assert(html.includes('id="music"'));
  } finally {
    fs.rmSync(scratch,{recursive:true,force:true});
  }
}
function prepare(bindMusic){
  let plays=0,instances=0,blocked=false,track;
  global.window={artSong:'embedded score',shopSongs:{cafe:'Quarry Coffee',tavern:'The Copper Harp'}};
  const frames=new Map();
  let id=0;
  global.requestAnimationFrame=fn=>{frames.set(++id,fn);return id};
  global.cancelAnimationFrame=id=>frames.delete(id);
  function finishFades(){
    for(let i=0;i<2;i++){
      const callbacks=[...frames.values()];frames.clear();
      for(const fn of callbacks)fn(performance.now()+1000);
    }
    assert.equal(frames.size,0);
  }
  global.document=Object.assign(new EventTarget(),{hidden:false});
  global.Audio=class {
    constructor(src){
      assert.equal(src,window.artSong);this.src=src;this.paused=true;this.currentTime=0;instances++;track=this;
    }
    async play(){
      plays++;
      if(blocked)throw Error('NotAllowedError');
      this.paused=false;
    }
    pause(){this.paused=true}
  };
  const button=Object.assign(new EventTarget(),{contains:el=>el===button,setAttribute(k,v){this[k]=v}});
  const setMusic=bindMusic(button);
  function gesture(type,extra={}){
    document.dispatchEvent(Object.assign(new Event(type),extra));
  }
  const visibility=hidden=>{document.hidden=hidden;gesture('visibilitychange')};
  return {button,track,gesture,visibility,setMusic,finishFades,plays:()=>plays,instances:()=>instances,block:b=>blocked=b};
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
  {
    const {button,track,gesture,visibility,setMusic,finishFades,plays,instances}=prepare(bindMusic);
    const toggle=()=>button.dispatchEvent(new Event('click'));
    const visit=async(place,src)=>{
      setMusic(place);finishFades();await Promise.resolve();
      assert.equal(track.src,src);assert.equal(track.volume,.52);assert(track.loop);
    };
    const {artSong,shopSongs:{cafe,tavern}}=window;
    await visit('cafe',cafe);assert.equal(plays(),0,'Restoring an indoor save waits for a gesture');
    gesture('keydown');await Promise.resolve();track.currentTime=4;
    await visit(null,artSong);track.currentTime=21;
    await visit('gallery',artSong);await visit('insurance',artSong);
    assert.equal(plays(),2,'Rooms sharing the street score keep playing');
    await visit('tavern',tavern);assert(!track.paused);track.currentTime=7;
    await visit('tavern',tavern);assert.equal(plays(),3);
    await visit(null,artSong);assert.equal(track.currentTime,21);
    setMusic('cafe');setMusic(null);finishFades();
    assert.equal(track.src,artSong);assert.equal(plays(),4,'Cancelled visit keeps the current track');
    setMusic('cafe');toggle();finishFades();
    assert(track.paused);assert.equal(track.src,cafe);assert.equal(track.currentTime,4);
    await visit('tavern',tavern);gesture('click');assert.equal(plays(),4);
    toggle();await Promise.resolve();assert.equal(track.currentTime,7);assert(!track.paused);
    setMusic(null);visibility(true);finishFades();assert(track.paused);
    await visit('cafe',cafe);assert(track.paused);
    visibility(false);await Promise.resolve();assert(!track.paused);
    assert.equal(track.currentTime,4);assert.equal(instances(),1);
  }
  const {button,track,gesture,block}=prepare(bindMusic);
  block(true);gesture('keydown');await Promise.resolve();
  assert(track.paused);assert.equal(button['aria-pressed'],'false');
  block(false);gesture('touchend');await Promise.resolve();
  assert(!track.paused);assert.equal(button['aria-pressed'],'true');
  console.log('Verified all three MP3s, room changes, gesture unlock, retry, loop, volume, mute and resume.');
})().catch(e=>{console.error(e);process.exitCode=1});
