// Shared between the isolated Playwright gate and the interactive browser
// companion. DOM helpers must be serializable, with no server-side closures.
'use strict';
const views = [
  {name:'desktop', width:1440, height:810, touch:false},
  {name:'portrait', width:390, height:844, touch:true}
];
const rooms = {gallery:'Harborlight Gallery', insurance:'Cove Insurance', cafe:'Quarry Coffee'};

function observeAudio(){
  const proto=HTMLMediaElement.prototype, play=proto.play;
  window.__qaAudio=new Set();
  proto.play=function(...args){window.__qaAudio.add(this);return Reflect.apply(play,this,args)};
}

function hudProblems(){
  const issues=[], rects=[];
  const nodes=document.querySelectorAll('#title,#header button,#foot button,#hint,#bar button,#pad,#almanac button,#actions button,#nudge button');
  const world=document.querySelector('#world');
  if (!document.querySelector('#intro').hidden || world.getContext('webgl2').isContextLost()) issues.push('WebGL lost');
  if (world.clientWidth!==innerWidth||world.clientHeight!==innerHeight) issues.push('Canvas does not fill viewport');
  for (const el of nodes){
    const r=el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const id=el.id || el.dataset.act || el.dataset.career;
    if (r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
        el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2) issues.push(id+' clipped');
    if (el.matches('button,#pad')&&!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))) issues.push(id+' covered');
    for (const other of rects) {
      if (Math.min(r.right,other.r.right)-Math.max(r.left,other.r.left)>1 &&
          Math.min(r.bottom,other.r.bottom)-Math.max(r.top,other.r.top)>1) issues.push(id+' overlaps '+other.id);
    }
    rects.push({id,r});
  }
  return issues;
}

function pixelStats(data){
  const round=n=>Math.round(n*10)/10;
  const values = [], colors = new Set();
  for (let i=0; i<data.length; i+=4) {
    const [r,g,b] = [data[i],data[i+1],data[i+2]];
    values.push(.21*r+.72*g+.07*b);
    colors.add((r>>4)*256+(g>>4)*16+(b>>4));
  }
  const mean = values.reduce((a,b)=>a+b)/values.length;
  const sd = Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/values.length);
  return {values, metrics:{mean:round(mean),sd:round(sd),colors:colors.size}};
}
const changed = (a,b) => a.filter((v,i)=>Math.abs(b[i]-v)>12).length/a.length;

function pacing(times){
  const intervals=times.slice(1).map((t,i)=>Math.round((t-times[i])*10)/10);
  const sorted=[...intervals].sort((a,b)=>a-b);
  const ok=intervals.length===90 && sorted[0]>0 && sorted[45]<=34 && sorted[85]<=51 && sorted[89]<=150;
  const detail=intervals.length+' intervals · median '+sorted[45]+' ms · p95 '+sorted[85]+' ms · peak '+sorted[89]+' ms';
  return {units:'milliseconds', intervals,median:sorted[45],p95:sorted[85],over50:intervals.filter(ms=>ms>50).length,ok,detail};
}

module.exports={views,rooms,observeAudio,hudProblems,pixelStats,changed,pacing};
