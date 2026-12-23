import * as T from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Exterior set dressing for the Lower East Side block.  The gallery owns the
// space at z=7..11.6; this file deliberately stops at the curb and leaves that
// lot empty except for the requested street furniture and trees.

const C = {
  sidewalk: 0xb9a995,
  sidewalkLine: 0x8f8172,
  curb: 0x766c64,
  road: 0x33383b,
  asphaltMark: 0xd9cdb4,
  yellowMark: 0xd4aa36,
  brickA: 0x8b4d3e,
  brickB: 0xa65f49,
  brickC: 0x6f3d36,
  brickTrim: 0xd5a16d,
  darkTrim: 0x343338,
  window: 0x87a7a1,
  windowLit: 0xe2ae63,
  awning: 0x355f61,
  awningAlt: 0xb85a45,
  iron: 0x292a2c,
  wood: 0x644333,
  treeTrunk: 0x5d3b2b,
  leavesGold: 0xd78b35,
  leavesRust: 0xb95932,
  leavesGreen: 0x667c4b,
  skyline: 0x45434b,
  taxi: 0xd6a72f,
  taxiDark: 0x916c20,
  carBlue: 0x436c7a,
  carRed: 0xa44f45,
  tire: 0x202224,
};

const mat = (color, roughness = 0.86, metalness = 0.03) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });

function street() {
  const root = new T.Group();
  root.name = 'LES exterior street';

  const materials = new Map();
  const getMat = (color, roughness, metalness) => {
    const key = `${color}|${roughness ?? 0.86}|${metalness ?? 0.03}`;
    if (!materials.has(key)) materials.set(key, mat(color, roughness, metalness));
    return materials.get(key);
  };
  const batches = new Map();
  const add = (geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const transform = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(1, 1, 1),
    );
    const g = geometry.clone().applyMatrix4(transform);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  };
  const box = (material, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) =>
    add(new T.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz);
  const cyl = (material, radius, height, x, y, z, radial = 8, rx = 0, ry = 0, rz = 0) =>
    add(new T.CylinderGeometry(radius, radius * 0.94, height, radial), material, x, y, z, rx, ry, rz);
  const sphere = (material, radius, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const geometry = new T.IcosahedronGeometry(radius, 1);
    const transform = new T.Matrix4().compose(
      new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(sx, sy, sz),
    );
    const g = geometry.applyMatrix4(transform);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  };

  const sidewalk = getMat(C.sidewalk);
  const sidewalkLine = getMat(C.sidewalkLine);
  const curb = getMat(C.curb);
  const road = getMat(C.road, 0.97);
  const mark = getMat(C.asphaltMark, 0.7);
  const yellow = getMat(C.yellowMark, 0.72);
  const brick = [getMat(C.brickA), getMat(C.brickB), getMat(C.brickC)];
  const trim = getMat(C.brickTrim);
  const dark = getMat(C.darkTrim, 0.72);
  const glass = getMat(C.window, 0.24, 0.1);
  const warmGlass = getMat(C.windowLit, 0.3, 0.05);
  const awning = [getMat(C.awning), getMat(C.awningAlt)];
  const iron = getMat(C.iron, 0.68, 0.15);
  const wood = getMat(C.wood);
  const trunk = getMat(C.treeTrunk);
  const foliage = [getMat(C.leavesGold), getMat(C.leavesRust), getMat(C.leavesGreen)];
  const skyline = getMat(C.skyline);

  // Ground plane, sidewalk seams, curbs, and restrained road markings.
  box(sidewalk, 94, 0.18, 4.6, 0, -0.09, 9.3);
  box(road, 94, 0.14, 8.8, 0, -0.16, 16.0);
  box(sidewalk, 94, 0.18, 3.6, 0, -0.09, 22.2);
  box(curb, 94, 0.24, 0.28, 0, -0.03, 11.58);
  box(curb, 94, 0.24, 0.28, 0, -0.03, 20.42);
  for (let x = -44; x <= 44; x += 4) box(sidewalkLine, 0.016, 0.18, 4.55, x, 0.001, 9.3);
  for (let x = -44; x <= 44; x += 4) box(sidewalkLine, 0.016, 0.18, 3.55, x, 0.001, 22.2);
  // Crosswalk near x=-10, perpendicular to the street direction.
  for (let x = -12.5; x <= -7.5; x += 0.92) box(mark, 0.56, 0.025, 8.05, x, -0.055, 16.0);
  box(yellow, 94, 0.028, 0.08, 0, -0.045, 15.88);
  box(yellow, 94, 0.028, 0.08, 0, -0.045, 16.12);
  for (let z = 12.7; z < 20.1; z += 2.2) box(mark, 0.065, 0.025, 0.9, -23.5, -0.045, z);
  for (let z = 12.7; z < 20.1; z += 2.2) box(mark, 0.065, 0.025, 0.9, 23.5, -0.045, z);

  const window = (x, y, z, w = 0.72, h = 1.15, lit = false, rotY = 0) => {
    const pane = lit ? warmGlass : glass;
    box(pane, w, h, 0.055, x, y, z, 0, rotY);
    box(dark, w + 0.13, 0.08, 0.08, x, y + h / 2 + 0.07, z, 0, rotY);
    box(dark, w + 0.13, 0.08, 0.08, x, y - h / 2 - 0.07, z, 0, rotY);
    box(dark, 0.065, h + 0.18, 0.08, x - w / 2 - 0.07, y, z, 0, rotY);
    box(dark, 0.065, h + 0.18, 0.08, x + w / 2 + 0.07, y, z, 0, rotY);
    box(dark, 0.045, h, 0.09, x, y, z + (rotY ? 0 : 0.025), 0, rotY);
  };
  const awningUnit = (x, y, z, width, color, rotY = 0) => {
    box(color, width, 0.08, 0.78, x, y, z, 0.1, rotY);
    box(dark, width, 0.045, 0.045, x, y - 0.38, z + (rotY ? -0.38 : 0.38), 0, rotY);
  };

  // Far tenements: varied widths and warm masonry, each with a readable base,
  // cornice, windows, a fire escape, and one small ground-floor business.
  const fronts = [
    [-43, 8.4, 11.5, 0], [-34.2, 8.8, 15.2, 1], [-24.6, 8.8, 12.2, 2],
    [-14.8, 10.2, 17.1, 0], [-3.7, 9.0, 13.1, 1], [6.4, 10.3, 16.4, 2],
    [17.5, 9.2, 12.6, 1], [27.4, 8.8, 18.0, 0], [37.1, 9.4, 14.4, 2], [45.2, 5.5, 11.2, 1],
  ];
  fronts.forEach(([x, w, h, style], i) => {
    const body = brick[i % brick.length];
    box(body, w, h, 5.7, x, h / 2, 26.85);
    box(trim, w + 0.16, 0.25, 5.9, x, h + 0.12, 26.78);
    box(dark, w + 0.22, 0.28, 5.95, x, 0.34, 26.75);
    const rows = Math.max(2, Math.floor((h - 1.2) / 2.2));
    const cols = Math.max(2, Math.floor(w / 1.8));
    for (let row = 0; row < rows; row += 1) {
      const yy = 1.45 + row * 2.05;
      for (let col = 0; col < cols; col += 1) {
        const xx = x - (cols - 1) * 0.83 + col * 1.66;
        window(xx, yy, 23.95, 0.65, 1.12, (row + col + style) % 5 === 0);
      }
    }
    // A colorful storefront lintel and shallow striped awning create the
    // restaurant / corner-shop rhythm without text that can read as gibberish.
    box(wood, Math.min(w - 0.35, 4.5), 1.2, 0.14, x, 0.85, 23.88);
    box(awning[style % 2], Math.min(w - 0.35, 4.5), 0.07, 0.72, x, 1.67, 23.68, 0.12);
    for (let stripe = -1.5; stripe <= 1.5; stripe += 0.6) box(trim, 0.13, 0.1, 0.77, x + stripe, 1.67, 23.67, 0.12);
    // Fire escape: platforms, rails, ladders, and brackets.
    const fx = x + (style === 2 ? -w * 0.25 : w * 0.23);
    for (let level = 0; level < Math.min(3, rows - 1); level += 1) {
      const fy = 3.35 + level * 3.65;
      box(iron, 2.35, 0.11, 0.82, fx, fy, 23.42);
      box(iron, 0.08, 0.82, 0.08, fx - 1.05, fy + 0.4, 23.42);
      box(iron, 0.08, 0.82, 0.08, fx + 1.05, fy + 0.4, 23.42);
      box(iron, 2.35, 0.08, 0.08, fx, fy + 0.82, 23.42);
      box(iron, 0.07, 0.07, 0.85, fx - 0.78, fy + 0.38, 23.42);
      box(iron, 0.07, 0.07, 0.85, fx, fy + 0.38, 23.42);
      box(iron, 0.07, 0.07, 0.85, fx + 0.78, fy + 0.38, 23.42);
      if (level < 2) box(iron, 0.11, 3.6, 0.11, fx + 0.78, fy + 1.8, 23.42, 0, 0, -0.16);
    }
  });

  // Rooftop silhouettes and water towers keep the view legible beyond the
  // near façades while avoiding a continuous opaque wall.
  [[-39, 8, 20], [-26, 6, 22], [-9, 7, 19], [11, 6, 21], [31, 8, 23], [44, 5, 18]].forEach(([x, w, h]) => {
    box(skyline, w, h, 3.6, x, h / 2 + 14, 31.2);
    box(trim, w + 0.2, 0.22, 3.8, x, h + 14.1, 31.2);
  });
  [[-34, 15.5], [-4, 14.1], [28, 16.9]].forEach(([x, y]) => {
    cyl(wood, 0.82, 1.65, x, y, 26.75, 10);
    cyl(iron, 0.9, 0.09, x, y + 0.83, 26.75, 10);
    for (let a = 0; a < 4; a += 1) {
      const ang = a * Math.PI / 2;
      box(iron, 0.07, 1.6, 0.07, x + Math.cos(ang) * 0.57, y - 0.08, 26.75 + Math.sin(ang) * 0.57);
    }
  });

  // Side-street blocks facing the gallery windows at x=+/-19, receding north.
  const sideBuilding = (side, z, width, h, style) => {
    const x = side * 21.5;
    box(brick[style % 3], 5.2, h, width, x, h / 2, z);
    box(trim, 5.35, 0.22, width + 0.2, x, h + 0.1, z);
    box(dark, 5.4, 0.3, width + 0.2, x, 0.35, z);
    const count = Math.max(2, Math.floor(width / 2.2));
    for (let row = 0; row < Math.max(2, Math.floor(h / 2.35)); row += 1) {
      for (let col = 0; col < count; col += 1) {
        const zz = z - (count - 1) * 0.82 + col * 1.64;
        window(x - side * 2.64, 1.6 + row * 2.12, zz, 0.66, 1.05, (row + col + style) % 4 === 0, Math.PI / 2);
      }
    }
    // Side fire escape is visible in profile through the gallery side glass.
    const ez = z + (style % 2 ? width * 0.22 : -width * 0.18);
    for (let level = 0; level < Math.min(3, Math.floor(h / 3.4)); level += 1) {
      const ey = 2.8 + level * 3.2;
      box(iron, 0.82, 0.11, 2.1, x - side * 2.85, ey, ez);
      box(iron, 0.08, 0.8, 0.08, x - side * 2.85, ey + 0.4, ez - 0.92);
      box(iron, 0.08, 0.8, 0.08, x - side * 2.85, ey + 0.4, ez + 0.92);
      box(iron, 0.82, 0.08, 0.08, x - side * 2.85, ey + 0.82, ez);
      if (level < 2) box(iron, 0.1, 3.2, 0.1, x - side * 2.85, ey + 1.58, ez + 0.8, 0, 0, side * 0.13);
    }
    box(wood, 2.8, 1.2, 0.13, x - side * 2.66, 0.82, z, 0, Math.PI / 2);
    awningUnit(x - side * 2.76, 1.62, z, 3.2, awning[style % 2], Math.PI / 2);
  };
  [[-1, -20, 8, 10.5, 0], [-1, -11, 8, 14, 1], [-1, -1.5, 9, 11.5, 2], [-1, 4.5, 6, 9.5, 0],
    [1, -20, 8, 12.5, 2], [1, -11, 8, 10, 0], [1, -1.5, 9, 15, 1], [1, 4.5, 6, 9.5, 2]].forEach((args) => sideBuilding(...args));

  const tree = (x, z, kind, scale = 1) => {
    cyl(trunk, 0.19 * scale, 2.05 * scale, x, 1.02 * scale, z, 7);
    box(trunk, 0.1 * scale, 1.4 * scale, 0.1 * scale, x, 1.85 * scale, z, 0.14, 0, 0.14);
    sphere(foliage[kind % foliage.length], 0.92 * scale, x - 0.34 * scale, 2.62 * scale, z, 1.08, 0.84, 0.88);
    sphere(foliage[(kind + 1) % foliage.length], 0.78 * scale, x + 0.38 * scale, 2.72 * scale, z + 0.05, 1.02, 0.86, 0.88);
    sphere(foliage[(kind + 2) % foliage.length], 0.64 * scale, x, 3.2 * scale, z - 0.06, 1.2, 0.94, 1.0);
  };
  // The only obstacles in the playable strip are the two requested trees.
  tree(-8, 10.55, 1, 0.92);
  tree(8, 10.55, 0, 1.0);
  tree(-18.3, 9.55, 2, 1.06);
  tree(18.2, 9.9, 1, 0.95);
  tree(-39.5, 21.55, 0, 1.15);
  tree(35.8, 21.75, 2, 1.12);

  const lamp = (x, z, tall = 3.3) => {
    cyl(iron, 0.075, tall, x, tall / 2, z, 8);
    box(iron, 0.55, 0.07, 0.07, x + 0.23, tall - 0.15, z);
    box(warmGlass, 0.3, 0.23, 0.24, x + 0.51, tall - 0.3, z);
    box(iron, 0.38, 0.06, 0.3, x + 0.51, tall - 0.16, z);
  };
  lamp(3.9, 11, 3.45);
  lamp(-16.1, 10.1, 3.25);
  lamp(16.2, 10.2, 3.25);

  // Three small moving cars; their bodies remain separate so update(time) can
  // animate them, while all architectural/static geometry above is batched.
  const cars = [];
  const makeCar = (name, x, z, color, speed, phase, taxi = false) => {
    const car = new T.Group();
    car.name = name;
    const bodyMat = getMat(color, 0.42, 0.05);
    const body = new T.Mesh(new T.BoxGeometry(1.48, 0.48, 2.7), bodyMat);
    body.position.y = 0.43;
    car.add(body);
    const hood = new T.Mesh(new T.BoxGeometry(1.28, 0.25, 0.82), bodyMat);
    hood.position.set(0, 0.74, -0.58);
    car.add(hood);
    const cabin = new T.Mesh(new T.BoxGeometry(1.12, 0.43, 1.18), glass);
    cabin.position.set(0, 0.79, 0.3);
    car.add(cabin);
    for (const wx of [-0.78, 0.78]) for (const wz of [-0.78, 0.78]) {
      const wheel = new T.Mesh(new T.CylinderGeometry(0.25, 0.25, 0.13, 10), getMat(C.tire, 0.95));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.25, wz);
      car.add(wheel);
    }
    if (taxi) {
      const sign = new T.Mesh(new T.BoxGeometry(0.42, 0.13, 0.23), yellow);
      sign.position.set(0, 1.08, 0.18);
      car.add(sign);
      const stripe = new T.Mesh(new T.BoxGeometry(1.5, 0.07, 0.3), dark);
      stripe.position.set(0, 0.52, -0.05);
      car.add(stripe);
    }
    car.position.set(x, 0, z);car.scale.set(1.05,1.19,1.32);
    root.add(car);
    cars.push({ car, x, z, speed, phase, min: -45, span: 90 });
  };
  makeCar('moving yellow taxi east lane', -7.5, 13.2, C.taxi, 2.05, 0.2, true);
  makeCar('moving blue sedan west lane', 8.2, 18.7, C.carBlue, -1.72, 2.9, false);
  makeCar('moving red hatchback curb lane', -17.1, 14.8, C.carRed, 1.28, 4.2, false);

  // Finish the static batches after all transforms have been baked.  Dynamic
  // cars intentionally stay as ordinary meshes so update() can move them.
  for (const [material, geometries] of batches) {
    const geometry = BufferGeometryUtils.mergeGeometries(geometries, false);
    if (!geometry) continue;
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = 'batched exterior';
    root.add(mesh);
  }

  const update = (time) => {
    const t = Number.isFinite(time) ? time : 0;
    for (const { car, x, z, speed, phase, min, span } of cars) {
      const distance = ((phase + x + 45 + t * speed * 2.5) % span + span) % span;
      car.position.set(min + distance, -.045, z);
      car.rotation.y = speed < 0 ? Math.PI/2 : -Math.PI/2;
    }
  };
  return { root, update };
}

export { street };
