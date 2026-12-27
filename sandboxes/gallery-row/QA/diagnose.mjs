import './mock-only.cjs';
// This command is intentionally outside the browser bundle. It reads a copy
// of the exported save, never the player's browser profile or local game.
import {readFileSync} from 'node:fs';
import {Career,validate} from '../World/quarry/career.js';
import {COLLECTORS,ARTISTS,PEOPLE,EDGES} from '../World/quarry/content.js';
import {PITCH} from '../World/quarry/rules.js';
import {opportunities} from '../World/quarry/network.js';

const args=process.argv.slice(2);
function arg(flag,otherwise){
 const index=args.indexOf('--'+flag);return index<0?otherwise:args[index+1]
}
const g=new Career(Number(arg('seed',1708)));
if(arg('save')&&!args.includes('--reset'))g.restore(readFileSync(arg('save'),'utf8'));
if(args.includes('--open'))g.open();
const advance=Number(arg('minutes',0)),days=Number(arg('days',0));
if(![advance,days].every(n=>Number.isSafeInteger(n)&&n>=0)||days>3650)throw Error('Invalid time step');
for(let i=0;i<days;i++)g.tomorrow();
g.advance(advance);
const id=arg('person','bob'),work=arg('work','boat'),pitch=arg('pitch','personal');
if(!Object.hasOwn(PEOPLE,id)||!Object.hasOwn(g.works,work)||!Object.hasOwn(PITCH,pitch))throw Error('Unknown character, work or pitch');
const s=g.s;
validate(s,g.works);
const details={calendar:{day:s.day,minute:s.minute,open:s.open,visit:s.visit,queue:s.queue,seed:s.seed},
 person:PEOPLE[id],state:s.people[id],artwork:g.works[work],inventory:s.art[work],
 decision:COLLECTORS.includes(id)?g.evaluate(id,work,pitch):null,schedules:Object.fromEntries(Object.entries(PEOPLE).map(([k,p])=>[k,{current:g.place(k),hours:p.schedule}])),
 artists:Object.fromEntries(ARTISTS.map(k=>[k,s.people[k].career])),links:EDGES,
 triggers:opportunities,active:g.active(),scheduled:s.scheduled,ledger:s.ledger,cash:s.cash,events:s.events};
console.log(args.includes('--snapshot')?g.snapshot():JSON.stringify(details,null,2));
