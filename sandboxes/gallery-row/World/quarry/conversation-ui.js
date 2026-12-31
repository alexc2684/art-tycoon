import {suggestions,fallbackNote} from './conversation.js';

export const preference='harborlight.dialogue.live';
export function supportsLive(){
 return typeof location!=='undefined'&&/^https?:$/.test(location.protocol)
}
export function optedIn(){
 if(!supportsLive())return false;
 try{return window.localStorage.getItem(preference)==='1'}catch{return false}
}
export function setPreference(on){
 try{window.localStorage.setItem(preference,on?'1':'0')}catch{}
}
export function composer(book,id,c,esc){
 const options=suggestions(book.game,id);
 const controls=options.map(({text,route},i)=>'<button data-career="'+esc(route)+'" data-reply="'+(i+1)+'"><kbd>'+(i+1)+'</kbd><span>'+esc(text)+'</span></button>').join('');
 return '<div class="reply-grid" role="group" aria-label="Suggested replies">'+controls+'</div>'+
 '<div class="reply-row"><textarea id="replyText" aria-label="Your reply" rows="1" maxlength="300" placeholder="Write your own reply…" enterkeyhint="send" autocomplete="off"></textarea>'+
 '<button id="replySend" data-career="typed:'+id+'" class="primary" aria-label="Send reply">Send</button></div>'+
 (supportsLive()?'<div class="live-switch"><button data-career="voice:'+id+'" type="button" id="voiceMode" aria-pressed="'+!!book.live+'">'+
 (book.live?'Live on':'Live off')+'</button><span>'+(book.live?'Your replies and scene context go to the AI service. Tap for local play.':'Enable to send your replies and scene context to the game’s AI service.')+'</span></div>':'')
}
export function status(c,pending=false,invitation=false){
 const labels={written:'Written',fallback:'Written fallback',live:'Live',opening:''};
 const note=!pending&&c.source==='fallback'&&fallbackNote(c);
 const source='<span>'+(pending?'Thinking…':labels[c.source])+'</span>';
 return '<div class="dialog-status" data-turns="'+c.turns+'" data-source="'+(pending?'pending':c.source)+'"><span>'+
 (invitation?'Your choice':c.done?'Conversation complete':c.turns===2?'One more reply':c.turns?'One reply so far':'Your reply')+'</span>'+
 (note?'<div role="status">'+source+' · '+note+'</div>':source)+'</div>'
}
let session='';
export async function requestLine(packet,signal,send=globalThis.fetch){
 if(!session)session=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 const response=await send('/api/dialogue',{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',
  headers:{'content-type':'application/json'},body:JSON.stringify({...packet,session}),signal});
 let r;
 try{r=await response.json()}catch{}
 if(!response.ok){
  const reason=response.status===401?'sign_in_required':response.status===429?'rate_limit':'unavailable';
  return {fallback:true,reason:typeof r?.reason==='string'?r.reason:reason}
 }
 if(!r||r.fallback!==false||typeof r.line!=='string'||typeof r.model!=='string')return {fallback:true,reason:r?.reason||'invalid_response',
  model:r?.model,requestId:r?.requestId,usage:r?.usage,latencyMs:r?.latencyMs};
 return r
}
// Time out even if a broken transport ignores AbortSignal. The callback is
// consumed by the first settled branch only. Exiting a scene aborts silently.
export function pendingLine(ticket,complete,send=requestLine,ms=3000){
 const controller=new AbortController();let open=true;
 const settle=res=>{
  if(!open)return;
  open=false;clearTimeout(timer);controller.abort();complete(ticket.commit(res))
 };
 const timer=setTimeout(()=>settle({fallback:true,reason:'timeout'}),ms);
 Promise.resolve().then(()=>open?send(ticket.packet,controller.signal):null)
  .then(result=>settle(result||{fallback:true}),()=>settle({fallback:true,reason:'unavailable'}));
 return ()=>{open=false;clearTimeout(timer);controller.abort()}
}
