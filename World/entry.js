import {mount as walk} from './walk.js';
import {studio} from './studio.js';

// Switch at the door. The inherited room owns its camera, floor, fixtures
// and movement. The fair, regional galleries and outings keep their maps.
export function mount(el,api){
 if(!api.harbor)return walk(el,api);
 const s=api.state;
 const key=()=>s.city==='haven'&&!s.outing&&!s.meeting?'studio'+s.capacity:'away';
 const create=kind=>kind==='away'?walk(el,api):studio(el,api);
 let kind=key(),current=create(kind);
 if(!current)return null;
 return {
   sync(){
     const next=key();
     if(next!==kind){current.release();kind=next;current=create(next)}
     else current.sync()
   },
   release:()=>current?.release(),mode:()=>current.mode(),state:()=>current.state(),
   watching:id=>current.watching(id),beginPlace:i=>current.beginPlace(i),
   recover:()=>current.recover(),approach:id=>current.approach(id)
 }
}
