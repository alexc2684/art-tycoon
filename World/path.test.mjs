import assert from 'node:assert/strict';
import { FloorMap } from './path.js';

const bounds = { minX: 0, maxX: 18, minZ: 0, maxZ: 15 };
const inside = (map, points, r = 0.3) => points.every((point) => map.clear(point.x, point.z, r));

// Detour around a substantial wall, then smooth to the target.
{
  const map = new FloorMap(bounds, [{ x: 9, z: 7.5, w: 1, d: 11 }]);
  const route = map.path({ x: 3, z: 7.5 }, { x: 15, z: 7.5 });
  assert.ok(route.length >= 2, 'wall should require a detour');
  assert.ok(Math.max(...route.map((point) => point.z)) > 13 || Math.min(...route.map((point) => point.z)) < 2);
  assert.ok(inside(map, route));
}

// A wall touching both room ends makes the target unreachable.
{
  const map = new FloorMap(bounds, [{ x: 9, z: 7.5, w: 1, d: 15 }]);
  assert.deepEqual(map.path({ x: 3, z: 7.5 }, { x: 15, z: 7.5 }), []);
}

// A diagonal move into a wall slides along it and never tunnels through.
{
  const map = new FloorMap(bounds, [{ x: 9, z: 7.5, w: 1, d: 8 }]);
  const moved = map.step({ x: 7, z: 5 }, 4, 3);
  assert.ok(moved.x < 8.2, 'movement should stop before the wall');
  assert.ok(moved.z > 5, 'movement should slide along the wall');
  assert.ok(map.clear(moved.x, moved.z));
}

// A target inside a rectangle resolves to its nearest reachable edge.
{
  const map = new FloorMap(bounds, [{ x: 9, z: 7.5, w: 3, d: 3 }]);
  const route = map.path({ x: 3, z: 7.5 }, { x: 9, z: 7.5 });
  assert.ok(route.length > 0);
  assert.ok(inside(map, route));
  assert.ok(route.at(-1).x < 7.4 || route.at(-1).x > 10.6 || route.at(-1).z < 5.9 || route.at(-1).z > 9.1);
}

console.log('FloorMap tests passed');

// At a desk's corner an inflated square used to trap a valid circular player.
{
 const room=new FloorMap({minX:-13.6,maxX:13.6,minZ:-6.62,maxZ:11.41},[{x:4.6,z:1.4,w:2.63,d:1.2}]);
 for (const p of [{x:2.96498,z:1.8},{x:3.037,z:2.24},{x:3.285,z:2.320001}]){
  assert(room.clear(p.x,p.z,.32));
  const out=room.step(p,-.6,.5,.32);
  assert(out.x<p.x-.59 && out.z>p.z+.49);
  assert(room.path(p,{x:1.27,z:-2.45},.32).length>0)
 }
 console.log('Fair desk edge and corner regressions passed')
}
