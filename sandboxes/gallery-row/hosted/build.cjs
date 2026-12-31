'use strict';
// The production night edition (Supabase, Eric and the Copper Harp) is newer
// than the standalone campaign. Use the verified release as an immutable input.
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const baseline = '6ca504060f63655ef2bcbcfe04213c652b21456e';

function liveDialogue() {
  let account = null, cloud = null, onChange = null;
  const active = () => !!account && location.protocol === 'https:';
  function connect(client) {
    cloud = client;
    client.onAccountChange(user => {
      const id = user?.email_confirmed_at && !user.is_anonymous ? user.id : null;
      if (account === id) return;
      account = id;
      onChange?.();
    });
    return client;
  }
  function setup(fn) {
    onChange = fn;
    fn();
  }
  async function send(url, options) {
    const id = account;
    if (!active() || url !== '/api/dialogue') throw Error('Sign in to use live dialogue.');
    const session = await cloud.getSession();
    if (!session?.access_token || session.user?.id !== id || account !== id || options.signal.aborted)
      throw Error('Sign-in changed.');
    const response = await fetch(url, {...options, headers:{
      ...options.headers, authorization:'Bearer ' + session.access_token
    }});
    if (account !== id) throw Error('Sign-in changed.');
    return response;
  }
  return {active, connect, setup, send};
}

function build(source) {
  if (createHash('sha1').update(source).digest('hex') !== baseline)
    throw Error('Unexpected night edition. Reconcile the current deployment before building.');
  let html = source.toString('utf8');
  function replace(before, after) {
    if (!html.includes(before) || html.indexOf(before)!==html.lastIndexOf(before))
      throw Error('Night edition hook missing or ambiguous: '+before.slice(0,38));
    html = html.replace(before,()=>after);
  }
  // Share the cloud save client's refresh and PKCE flow. Never copy its tokens into a save.
  replace('var galleryCloud=(()=>{','const dialogueAuth=('+liveDialogue.toString()+')();var galleryCloud=(()=>{');
  replace('var Xr=async()=>{','let cloudReady;var Xr=()=>cloudReady??=(async()=>{');
  replace('return ss(nightConfig,t)},ni=Xr','return dialogueAuth.connect(ss(nightConfig,t))})().catch(error=>{cloudReady=null;throw error}),ni=Xr');
  replace('initialize(){ni&&sr("callback",ni.code)}','initialize(){if(ni)sr("callback",ni.code);else Xr().catch(()=>{})}');
  replace('<label for="cloud-email">Email address</label>', '<p>Signing in turns on live dialogue by default. Your replies and scene details go to the AI service. You can switch it off in any conversation.</p><label for="cloud-email">Email address</label>');
  replace('function vc(){return false}', 'function vc(){return dialogueAuth.active()}');
  replace('window.localStorage.getItem(Np)==="1"', 'window.localStorage.getItem(Np)!=="0"');
  replace('a.live=Up();let M=null,','a.live=false;let M=null,');
  replace('cloudDesk.initialize();',`dialogueAuth.setup(()=>{
    a.live=Up();
    if(M){G();return}
    if(g?.speaker && y.startsWith("chat:")){
      const draft=Hn("replyText")?.value;
      Z(a.talk(g.speaker),y);
      if(draft && Hn("replyText"))Hn("replyText").value=draft;
    }
  });cloudDesk.initialize();`);
  replace('async function dy(i,e,t=globalThis.fetch)', 'async function dy(i,e,t=dialogueAuth.send)');
  replace('if(!Ve.packet||!a.live)', 'if(!Ve.packet||!a.live||!vc())');
  // Allow the session refresh, server-side account check and model reply to complete.
  replace('function Bp(i,e,t=dy,n=3e3)', 'function Bp(i,e,t=dy,n=6500)');
  return html;
}

if (require.main === module) {
  const [, , src='night.html', dest='public/index.html'] = process.argv;
  fs.writeFileSync(dest,build(fs.readFileSync(src)));
}
module.exports = {build};
