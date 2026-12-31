import assert from 'node:assert/strict';
import {surroundings,canHear} from '../World/quarry/perception.js';
const actor=(x,z,yaw=0,space='cafe',visible=true,still=true)=>({space,still,root:{visible,position:{x,y:0,z},rotation:{y:yaw}}});
const town={g:{rooms:{cafe:{root:{position:{x:100,z:200}}},insurance:{root:{position:{x:-15.64,z:-.39}}}}},actors:new Map(),easel:{},wall:[],speaking:null,visit:null,arrived:false};
town.actors.set('julia',actor(100,201,0));
town.actors.set('sam',actor(101,202,Math.PI,'cafe'));
let view=surroundings(town,'julia');
assert.equal(view.place,'cafe');
assert.deepEqual(view.nearby,['sam']);
assert.ok(view.objects.includes('door'));
town.actors.get('julia').root.rotation.y=1.2;
assert.ok(surroundings(town,'julia').objects.includes('table'),'the cafe table is visible when facing it');
town.actors.get('julia').root.rotation.y=0;
assert.equal(view.partner,'');
assert.equal(canHear(town,'julia','sam'),true,'nearby people at cafe tables can hear one another');
town.actors.get('sam').root.position={x:100,y:0,z:196.5};
assert.equal(canHear(town,'julia','sam'),false,'an opaque back wall blocks sound');
town.actors.get('sam').root.position={x:101,y:0,z:202};
town.actors.get('julia').root.rotation.y=Math.PI;
view=surroundings(town,'julia');
assert.deepEqual(view.nearby,[],'facing controls sight');
assert.ok(!view.objects.includes('table'));
assert.equal(canHear(town,'julia','sam'),true,'hearing does not depend on facing');
town.actors.get('sam').root.position={x:104.9,y:0,z:201};
assert.equal(canHear(town,'julia','sam'),false,'opaque cafe side wall blocks sound');
town.actors.get('sam').root.position={x:103,y:0,z:201};
town.actors.get('sam').space='gallery';
assert.equal(canHear(town,'julia','sam'),false,'residents in separate spaces cannot hear');
town.actors.get('sam').space='cafe';town.actors.get('julia').still=false;
assert.equal(surroundings(town,'julia').activity,'I am walking.');
town.actors.get('julia').still=true;town.speaking='julia';
assert.equal(surroundings(town,'julia').partner,'player');
town.actors.get('julia').root.visible=false;
assert.deepEqual(surroundings(town,'julia'),{place:'',nearby:[],objects:[],activity:'',partner:''});

const pub={g:{rooms:{tavern:{root:{position:{x:16.1,z:-5.46}}}}},actors:new Map(),easel:{},wall:[],speaking:null,visit:null,arrived:false};
const pubOffset=pub.g.rooms.tavern.root.position;
const table={x:-2.49,z:2.18};
const bob=actor(pubOffset.x+table.x-.27,pubOffset.z+table.z+.96,-2.87,'tavern');
const ruby=actor(pubOffset.x+table.x+.27,pubOffset.z+table.z-.96,-1.71,'tavern');
pub.actors.set('bob',bob);pub.actors.set('ruby',ruby);
bob.partner=ruby.root.position;ruby.partner=bob.root.position;
assert.equal(surroundings(pub,'bob').place,'tavern');
assert.equal(surroundings(pub,'bob').partner,'ruby','partner positions resolve to current actor IDs');
assert.equal(canHear(pub,'bob','ruby'),true,'neighbors at a hosted tavern table can hear each other');
assert.ok(surroundings(pub,'bob').objects.includes('table'),'hosted tavern table is in view');
assert.ok(surroundings(pub,'bob').objects.includes('glass'),'table setting is tagged');
// Walk into and back out of the line of sight to an actual hosted tavern window.
bob.root.position={x:pubOffset.x,y:0,z:pubOffset.z};
bob.root.rotation.y=0;
assert.ok(!surroundings(pub,'bob').objects.includes('window'),'the window is beyond sight range at the initial position');
bob.root.position={x:pubOffset.x-1.83,y:0,z:pubOffset.z+3.6};
assert.ok(surroundings(pub,'bob').objects.includes('window'),'a resident entering the window sightline sees it');
bob.root.position={x:pubOffset.x,y:0,z:pubOffset.z};
assert.ok(!surroundings(pub,'bob').objects.includes('window'),'moving away removes the window from view');
// Partner identity follows the current position reference through a table swap.
const sam=actor(pubOffset.x-3.23,pubOffset.z-.88,0,'tavern');
pub.actors.set('sam',sam);
bob.partner=sam.root.position;
ruby.partner=sam.root.position;sam.partner=ruby.root.position;
assert.equal(surroundings(pub,'bob').partner,'sam','a swapped table partner resolves from the live actor map');
assert.equal(surroundings(pub,'ruby').partner,'sam');
assert.equal(surroundings(pub,'sam').partner,'ruby');
// Leaving the tavern ends shared-space hearing and removes room-only objects.
bob.space=null;bob.place='street';bob.partner=null;
assert.equal(surroundings(pub,'bob').place,'street');
assert.ok(!surroundings(pub,'bob').objects.includes('window'),'tavern windows disappear after leaving');
assert.equal(surroundings(pub,'bob').partner,'');
assert.equal(canHear(pub,'bob','sam'),false,'a resident outside the room cannot hear its table partner');

for(const [owner,space,x,z,yaw] of [['ruby',null,-15.68,7.94],['may',null,-.14,-7.71],['ines','cafe',-3.04,1.46],['kit','insurance',-2.85,1.82]]){
 const offset=town.g.rooms[space]?.root.position??{x:0,z:0};
 const workshop={...town,actors:new Map(),easel:{[owner]:{space,root:{position:{x,y:0,z}}}}};
 const resident=actor(offset.x+x-.4,offset.z+z-.4,Math.atan2(.4,.4),space);workshop.actors.set('visitor',resident);
 assert.ok(surroundings(workshop,'visitor').objects.includes('easel'),owner+' easel is perceived in its actual space');
}
const incomplete={actors:new Map([['x',{root:{visible:true,position:{x:0,z:0}}}],['y',{root:{visible:true,position:{x:1,z:0}}}]])};
assert.equal(canHear(incomplete,'x','y'),false,'undefined spaces are not treated as verified shared space');
console.log('perception ok');
