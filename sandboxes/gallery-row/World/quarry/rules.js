// All currency is in whole dollars. A new game snapshots editable balance settings.
export const BALANCE={
  startingCash:1250, weeklyRent:265, commission:.5, maxArtists:2,
  hours:[9,18], start:8, night:20, minutesPerSecond:1, visitGap:[20,58],
  holdDays:2, productionDays:5, reviewDays:4, adviseTrust:16,
  weights:{aesthetic:.35,motive:.20,value:.20,trust:.10,standing:.05,pitch:.05,context:.05},
  threshold:{buy:.71,counter:.635,hold:.57,think:.515,another:.395},
  discount:.06, priceCap:1.45
};
export const PITCH={
  story:'Tell the artist’s story', emotion:'Describe the feeling', technique:'Look at the technique',
  personal:'Connect it to their life', space:'Imagine it in the room', market:'Talk about the artist’s career'
};
export const LOCATIONS={street:'Gallery Row',waterfront:'Waterfront',steps:'Quarry Steps',insurance:'Cove Insurance',cafe:'Quarry Coffee',gallery:'Harborlight Gallery'};
export const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const dollars=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US');
export const time=m=>(Math.floor(m/60)%12||12)+':'+String(Math.floor(m%60)).padStart(2,'0')+(m<720?' am':' pm');
export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
export const push=(a,item,limit)=>{a.push(item);if(a.length>limit)a.splice(0,a.length-limit)};
export const date=s=>days[(s.day-1)%7]+' · Day '+s.day;
export const saveKey='harborlight.alder.v2.1';

