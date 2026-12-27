// Small, dependency-free 2D navigation helper for the gallery floor (x/z plane).

const EPSILON = 1e-7;
const CORNER_GAP = 1e-4;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distanceSquared = (a, b) => {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz;
};

function rectangle(obstacle) {
  const width = Math.abs(Number(obstacle?.w) || 0);
  const depth = Math.abs(Number(obstacle?.d) || 0);
  const x = Number(obstacle?.x) || 0;
  const z = Number(obstacle?.z) || 0;
  return { left: x - width / 2, right: x + width / 2, top: z - depth / 2, bottom: z + depth / 2 };
}

// Segment/closed-AABB intersection. The expanded rectangles are conservative
// for a disk, which keeps movement and visibility collision-safe at corners.
function segmentIntersectsBox(a, b, box) {
  let tMin = 0;
  let tMax = 1;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  for (const [origin, delta, min, max] of [[a.x, dx, box.left, box.right], [a.z, dz, box.top, box.bottom]]) {
    if (Math.abs(delta) < EPSILON) {
      if (origin < min || origin > max) return false;
      continue;
    }
    let t1 = (min - origin) / delta;
    let t2 = (max - origin) / delta;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  return tMax >= 0 && tMin <= 1;
}

export class FloorMap {
  constructor(bounds, obstacles = []) {
    this.bounds = {
      minX: Number(bounds?.minX) || 0,
      maxX: Number(bounds?.maxX) || 0,
      minZ: Number(bounds?.minZ) || 0,
      maxZ: Number(bounds?.maxZ) || 0,
    };
    this.obstacles = [];
    this.set(obstacles);
  }

  set(obstacles = []) {
    this.obstacles = Array.isArray(obstacles)
      ? obstacles.filter(Boolean).map((obstacle) => ({
          x: Number(obstacle.x) || 0,
          z: Number(obstacle.z) || 0,
          w: Math.abs(Number(obstacle.w) || 0),
          d: Math.abs(Number(obstacle.d) || 0),
        }))
      : [];
    return this;
  }

  // True when the entire disk is in the room and has no rectangle overlap.
  clear(x, z, r = 0.3) {
    r = Math.max(0, Number(r) || 0);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x - r < this.bounds.minX - EPSILON || x + r > this.bounds.maxX + EPSILON ||
        z - r < this.bounds.minZ - EPSILON || z + r > this.bounds.maxZ + EPSILON) return false;
    for (const obstacle of this.obstacles) {
      const box = rectangle(obstacle);
      const dx = Math.max(box.left - x, 0, x - box.right);
      const dz = Math.max(box.top - z, 0, z - box.bottom);
      if (dx * dx + dz * dz <= r * r + EPSILON) return false;
    }
    return true;
  }

  _segmentClear(a, b, r) {
    if (!this.clear(a.x, a.z, r) || !this.clear(b.x, b.z, r)) return false;
    // A swept disk has rounded corners. Using a larger rectangular box here
    // used to strand valid starts close to the corners and sides of a desk.
    const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;
    if(den<1e-18)return true;
    const minX=Math.min(a.x,b.x)-r,minZ=Math.min(a.z,b.z)-r;
    const maxX=Math.max(a.x,b.x)+r,maxZ=Math.max(a.z,b.z)+r;
    for(const obstacle of this.obstacles){
      const box=rectangle(obstacle);
      if(box.left>maxX||box.right<minX||box.top>maxZ||box.bottom<minZ)continue;
      if(segmentIntersectsBox(a,b,box))return false;
      for(const x of [box.left,box.right])for(const z of [box.top,box.bottom]){
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/den,0,1);
        const cx=a.x+t*dx-x,cz=a.z+t*dz-z;
        if(cx*cx+cz*cz<=r*r+EPSILON)return false;
      }
    }
    return true;
  }

  _safeSegment(start, dx, dz, r) {
    if (Math.abs(dx) < EPSILON && Math.abs(dz) < EPSILON) return { x: start.x, z: start.z };
    const end = { x: start.x + dx, z: start.z + dz };
    if (this._segmentClear(start, end, r)) return end;
    // Segment clearance is prefix-monotonic, so binary search the first hit.
    let low = 0;
    let high = 1;
    for (let i = 0; i < 32; i += 1) {
      const t = (low + high) / 2;
      const point = { x: start.x + dx * t, z: start.z + dz * t };
      if (this._segmentClear(start, point, r)) low = t;
      else high = t;
    }
    const t = Math.max(0, low - 1e-6);
    return { x: start.x + dx * t, z: start.z + dz * t };
  }

  step(pos, dx, dz, r = 0.3) {
    r = Math.max(0, Number(r) || 0);
    const start = { x: Number(pos?.x) || 0, z: Number(pos?.z) || 0 };
    dx = Number(dx) || 0;
    dz = Number(dz) || 0;
    if (!this.clear(start.x, start.z, r)) return start;
    if (this._segmentClear(start, { x: start.x + dx, z: start.z + dz }, r)) {
      return { x: start.x + dx, z: start.z + dz };
    }

    // Try both orders. This gives natural wall sliding and handles corners
    // without making a large diagonal move tunnel through a rectangle.
    const xThenZ = this._safeSegment(start, dx, 0, r);
    const xThenZFinal = this._safeSegment(xThenZ, 0, dz, r);
    const zThenX = this._safeSegment(start, 0, dz, r);
    const zThenXFinal = this._safeSegment(zThenX, dx, 0, r);
    return distanceSquared(xThenZFinal, start) >= distanceSquared(zThenXFinal, start)
      ? xThenZFinal
      : zThenXFinal;
  }

  _targetCandidates(end, r) {
    const p = {
      x: clamp(Number(end?.x) || 0, this.bounds.minX + r + CORNER_GAP, this.bounds.maxX - r - CORNER_GAP),
      z: clamp(Number(end?.z) || 0, this.bounds.minZ + r + CORNER_GAP, this.bounds.maxZ - r - CORNER_GAP),
    };
    if (this.clear(p.x, p.z, r)) return [p];
    const candidates = [];
    const add = (x, z) => {
      const point = { x, z };
      if (this.clear(x, z, r) && !candidates.some((candidate) => distanceSquared(candidate, point) < 1e-8)) {
        candidates.push(point);
      }
    };
    for (const obstacle of this.obstacles) {
      const box = rectangle(obstacle);
      const gap = CORNER_GAP * 2;
      const left = box.left - r - gap;
      const right = box.right + r + gap;
      const top = box.top - r - gap;
      const bottom = box.bottom + r + gap;
      add(left, clamp(p.z, top, bottom));
      add(right, clamp(p.z, top, bottom));
      add(clamp(p.x, left, right), top);
      add(clamp(p.x, left, right), bottom);
      add(left, top); add(left, bottom); add(right, top); add(right, bottom);
    }
    return candidates;
  }

  path(start, end, r = 0.3) {
    r = Math.max(0, Number(r) || 0);
    const source = { x: Number(start?.x) || 0, z: Number(start?.z) || 0 };
    if (!this.clear(source.x, source.z, r)) return [];
    const targets = this._targetCandidates(end, r);
    if (!targets.length) return [];

    const nodes = [source];
    const key = (point) => `${point.x.toFixed(6)},${point.z.toFixed(6)}`;
    const seen = new Set([key(source)]);
    const addNode = (point) => {
      const id = key(point);
      if (!seen.has(id)) { seen.add(id); nodes.push(point); }
    };
    // Visibility corners around each inflated obstacle are enough for an
    // axis-aligned floor and avoid a heavyweight grid in this small room.
    for (const obstacle of this.obstacles) {
      const box = rectangle(obstacle);
      const gap = CORNER_GAP * 2;
      const left = box.left - r - gap;
      const right = box.right + r + gap;
      const top = box.top - r - gap;
      const bottom = box.bottom + r + gap;
      // Obstacles against an edge can still leave a rounded walkable pocket
      // beside the corner. Keep its escape waypoint on the legal perimeter.
      for (const x of [left, right]) for (const z of [top, bottom]) {
        const point = {
          x: clamp(x, this.bounds.minX + r, this.bounds.maxX - r),
          z: clamp(z, this.bounds.minZ + r, this.bounds.maxZ - r),
        };
        if (this.clear(point.x, point.z, r)) addNode(point);
      }
    }
    for (const target of targets) addNode(target);
    const targetKeys = new Set(targets.map(key));
    const dist = Array(nodes.length).fill(Infinity);
    const previous = Array(nodes.length).fill(-1);
    const used = Array(nodes.length).fill(false);
    dist[0] = 0;
    let goal = -1;
    for (let iteration = 0; iteration < nodes.length; iteration += 1) {
      let current = -1;
      for (let i = 0; i < nodes.length; i += 1) {
        if (!used[i] && (current < 0 || dist[i] < dist[current])) current = i;
      }
      if (current < 0 || !Number.isFinite(dist[current])) break;
      used[current] = true;
      if (targetKeys.has(key(nodes[current]))) { goal = current; break; }
      for (let next = 0; next < nodes.length; next += 1) {
        if (used[next] || next === current || !this._segmentClear(nodes[current], nodes[next], r)) continue;
        const cost = Math.sqrt(distanceSquared(nodes[current], nodes[next]));
        if (dist[current] + cost < dist[next]) {
          dist[next] = dist[current] + cost;
          previous[next] = current;
        }
      }
    }
    if (goal < 0) return [];
    const route = [];
    for (let node = goal; node >= 0; node = previous[node]) route.push(nodes[node]);
    route.reverse();
    // A second visibility pass removes redundant corners from the graph path.
    const smooth = [];
    let anchor = route[0];
    for (let i = 1; i < route.length; i += 1) {
      if (i === route.length - 1 || !this._segmentClear(anchor, route[i + 1], r)) {
        smooth.push({ x: route[i].x, z: route[i].z });
        anchor = route[i];
      }
    }
    return smooth;
  }
}
