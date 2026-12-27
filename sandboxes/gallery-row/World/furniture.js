import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const C = {
  walnut: 0x6b351d,
  walnutLight: 0x9a5426,
  leather: 0x173d34,
  leatherEdge: 0x2d6555,
  brass: 0xb78335,
  terracotta: 0xa8522f,
  terracottaDark: 0x74351f,
  stem: 0x5b321e,
  leaf: 0x506f32,
  leafLight: 0x82953e,
  teal: 0x164d4b,
  tealFlute: 0x23645c,
  wood: 0x8e4e28,
  woodLight: 0xb76a32,
  cream: 0xf0dec0,
  paper: 0xe7d2a6,
  bronze: 0x9b5f2c,
  patina: 0x356564,
  plinth: 0xd7c8ac,
  soil: 0x332116,
};

const mat = (color, roughness = 0.46, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
const leather = new T.MeshStandardMaterial({ color: C.leather, roughness: 0.34, metalness: 0.03 });
const leatherEdge = mat(C.leatherEdge, 0.42);
const walnut = mat(C.walnut, 0.3);
const walnutLight = mat(C.walnutLight, 0.34);
const brass = new T.MeshStandardMaterial({ color: C.brass, roughness: 0.2, metalness: 0.78 });
const terracotta = mat(C.terracotta, 0.62);
const terracottaDark = mat(C.terracottaDark, 0.7);
const stemMat = mat(C.stem, 0.57);
const leafMat = mat(C.leaf, 0.43);
const leafLightMat = mat(C.leafLight, 0.46);
leafMat.side=leafLightMat.side=T.DoubleSide;
const teal = mat(C.teal, 0.38);
const tealFlute = mat(C.tealFlute, 0.32);
const deskWood = mat(C.wood, 0.32);
const deskWoodLight = mat(C.woodLight, 0.35);
const cream = mat(C.cream, 0.62);
const paper = mat(C.paper, 0.75);
const bronze = new T.MeshPhysicalMaterial({ color: C.bronze, roughness: 0.25, metalness: 0.86, clearcoat: 0.34, clearcoatRoughness: 0.2 });
const patina = new T.MeshPhysicalMaterial({ color: C.patina, roughness: 0.34, metalness: 0.7, clearcoat: 0.18 });
const plinthMat = mat(C.plinth, 0.72);
const soilMat = mat(C.soil, 0.95);

function box(width, height, depth, radius = 0.02, segments = 3) {
  // RoundedBoxGeometry takes segments before radius (unlike most primitives).
  return new RoundedBoxGeometry(width, height, depth, segments, radius);
}

function mesh(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new T.Mesh(geometry, material);
  m.position.set(...position);
  m.rotation.set(...rotation);
  m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function merge(items) {
  if (!items.length) return null;
  const geometries = items.map(({ geometry, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] }) => {
    const g = geometry.clone();
    const q = new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...position), q, new T.Vector3(...scale)));
    return g;
  });
  return mergeGeometries(geometries, false);
}

function addMerged(group, items, material) {
  const geometry = merge(items);
  if (geometry) group.add(mesh(geometry, material));
  return geometry;
}

function cylinderBetween(a, b, radius, material, radialSegments = 12) {
  const start = new T.Vector3(...a);
  const end = new T.Vector3(...b);
  const axis = end.clone().sub(start);
  const m = mesh(new T.CylinderGeometry(radius, radius, axis.length(), radialSegments), material);
  m.position.copy(start).add(end).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
  return m;
}

function leafGeometry() {
  const ys = [0, 0.24, 0.54, 0.82, 1];
  const widths = [0.012, 0.19, 0.34, 0.23, 0.008];
  const verts = [];
  const uvs = [];
  for (let i = 0; i < ys.length; i += 1) {
    const ridge = Math.sin((ys[i] / 1) * Math.PI) * 0.035;
    verts.push(-widths[i], ys[i], 0, 0, ys[i], ridge, widths[i], ys[i], 0);
    uvs.push(0, ys[i], 0.5, ys[i], 1, ys[i]);
  }
  const indices = [];
  for (let i = 0; i < ys.length - 1; i += 1) {
    const a = i * 3;
    const b = (i + 1) * 3;
    indices.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);

  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const leafGeo = leafGeometry();

function leafTransform(position, direction, scale = 1, roll = 0) {
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...direction).normalize());
  q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), roll));
  return { geometry: leafGeo, position, scale: [scale, scale, scale] , quaternion: q };
}

function addLeafSet(group, leaves, material) {
  const geometry = merge(leaves.map((leaf) => {
    const q = leaf.quaternion || new T.Quaternion();
    const g = leaf.geometry.clone();
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...leaf.position), q, new T.Vector3(...(leaf.scale || [1, 1, 1]))));
    return { geometry: g };
  }));
  if (geometry) group.add(mesh(geometry, material));
}

function bench() {
  const g = new T.Group();
  g.name = 'Walnut Ribbed Bench';
  g.add(mesh(box(2.48, 0.15, 0.74, 0.045), walnut, [0, 0.29, 0]));
  addMerged(g, [-0.85, 0, 0.85].map((x) => ({ geometry: box(0.79, 0.16, 0.78, 0.09), position: [x, 0.405, 0] })), leather);
  addMerged(g, [-1.245, -0.415, 0.415, 1.245].map((x) => ({ geometry: box(0.018, 0.125, 0.74, 0.008), position: [x, 0.407, 0] })), leatherEdge);
  addMerged(g, [[-1.06, -0.27], [1.06, -0.27], [-1.06, 0.27], [1.06, 0.27]].map(([x, z]) => ({ geometry: new T.ConeGeometry(0.065, 0.31, 10), position: [x, 0.17, z], rotation: [0, 0, x < 0 ? -0.11 : 0.11] })), walnut);
  g.add(mesh(box(2.38, 0.025, 0.7, 0.009), brass, [0, 0.315, 0]));
  addMerged(g, [-1.02, 0, 1.02].flatMap((x) => [-0.22, 0.22].map((z) => ({ geometry: new T.SphereGeometry(0.022, 8, 6), position: [x, 0.457, z] }))), walnutLight);
  return g;
}

function plant() {
  const g = new T.Group();
  g.name = 'Fiddle Leaf Ficus';
  g.add(mesh(new T.CylinderGeometry(0.30, 0.206, 0.43, 32), terracotta, [0, 0.225, 0]));
  g.add(mesh(new T.TorusGeometry(0.32, 0.045, 10, 32), terracottaDark, [0, 0.44, 0],[Math.PI/2,0,0]));
  g.add(mesh(new T.CylinderGeometry(0.26, 0.26, 0.018, 28), soilMat, [0, 0.448, 0]));
  const branches = [
    [[0, 0.44, 0], [-0.02, 0.87, 0.01], [0.03, 1.3, -0.01], [0.02, 1.65, 0]],
    [[0, 0.88, 0], [-0.3, 1.16, 0.02], [-0.52, 1.38, -0.02]],
    [[0.02, 1.06, 0], [0.32, 1.34, 0.02], [0.56, 1.55, 0.01]],
    [[0.03, 1.31, 0], [-0.28, 1.57, 0.03], [-0.52, 1.82, 0.03]],
    [[0.03, 1.48, 0], [0.35, 1.7, -0.01], [0.48, 1.95, 0.02]],
  ];
  const stemItems = branches.map((points) => ({ geometry: new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 12, 0.022, 7, false) }));
  addMerged(g, stemItems, stemMat);
  const leaves = [
    leafTransform([-0.52, 1.37, -0.02], [-0.25, 0.22, 0.05], 0.57, -0.2),
    leafTransform([-0.55, 1.38, 0.03], [-0.15, 0.8, -0.08], 0.49, 0.7),
    leafTransform([-0.28, 1.16, 0.02], [-0.6, 0.28, 0.02], 0.54, 0.35),
    leafTransform([0.56, 1.54, 0.01], [0.63, 0.25, 0], 0.58, -0.55),
    leafTransform([0.56, 1.55, -0.02], [0.34, 0.78, 0.08], 0.52, 0.1),
    leafTransform([-0.52, 1.81, 0.03], [-0.57, 0.35, 0.04], 0.54, -0.4),
    leafTransform([-0.52, 1.82, 0], [-0.18, 0.85, 0.02], 0.45, 0.4),
    leafTransform([0.48, 1.94, 0.02], [0.4, 0.72, -0.02], 0.5, -0.2),
    leafTransform([0.48, 1.95, 0.01], [0.7, 0.28, 0], 0.48, 0.25),
    leafTransform([0.02, 1.65, 0], [-0.04, 1, 0], 0.48, 0),
    leafTransform([-0.02, 1.64, 0.02], [-0.32, 0.68, -0.02], 0.44, -0.8),
    leafTransform([0.02, 1.64, -0.01], [0.38, 0.65, 0.05], 0.43, 0.8),
  ];
  addLeafSet(g, leaves.slice(0, 7), leafMat);
  addLeafSet(g, leaves.slice(7), leafLightMat);
  // Keep the hand-built canopy proportional to the two-metre, one-metre-wide floor specimen.
  const canopy = new T.Group();
  const canopyChildren = g.children.slice(3);
  canopyChildren.forEach((child) => canopy.add(child));
  canopy.position.x = -0.04;
  canopy.scale.set(0.46, 0.86, 0.46);
  g.add(canopy);
  return g;
}

function desk() {
  const g = new T.Group();
  g.name = 'Gallery Editions Desk';
  g.add(mesh(box(2.37, 0.78, 1.02, 0.055), teal, [0, 0.5, 0]));
  g.add(mesh(box(2.5, 0.13, 1.1, 0.07), deskWood, [0, 0.955, 0]));
  addMerged(g, Array.from({ length: 19 }, (_, i) => ({ geometry: new T.CylinderGeometry(0.039, 0.039, 0.69, 12), position: [-1.07 + i * 0.119, 0.51, 0.525] })), tealFlute);
  g.add(mesh(box(2.38, 0.035, 0.026, 0.006), brass, [0, 0.87, 0.535]));
  g.add(mesh(box(2.4, 0.025, 1.04, 0.009), brass, [0, 0.105, 0]));
  const books = [
    [-0.7, 1.075, 0.26, 0.08, 0.38, deskWoodLight], [-0.7, 1.16, 0.23, 0.075, 0.35, tealFlute], [-0.7, 1.24, 0.26, 0.08, 0.4, brass],
    [-0.38, 1.09, 0.28, 0.065, 0.3, deskWood], [-0.38, 1.16, 0.25, 0.07, 0.31, cream],
  ];
  for (const [x, y, w, h, d, material] of books) g.add(mesh(box(w, h, d, 0.012), material, [x, y, 0]));
  g.add(mesh(box(0.44, 0.018, 0.32, 0.004), paper, [0.12, 1.064, 0.06], [0.01, -0.03, 0.02]));
  g.add(mesh(box(0.39, 0.026, 0.29, 0.006), deskWoodLight, [0.12, 1.086, 0.06], [0.01, -0.03, 0.02]));
  g.add(mesh(new T.CylinderGeometry(0.08, 0.095, 0.026, 24), brass, [0.77, 1.08, 0.12]));
  g.add(mesh(new T.CylinderGeometry(0.03, 0.03, 0.27, 12), brass, [0.77, 1.225, 0.12], [0, 0, -0.2]));
  g.add(cylinderBetween([0.77, 1.34, 0.12], [0.98, 1.53, 0.12], 0.018, brass, 10));
  g.add(mesh(new T.SphereGeometry(0.035, 12, 8), brass, [0.98, 1.53, 0.12]));
  g.add(mesh(new T.ConeGeometry(0.19, 0.14, 24), cream, [0.98, 1.48, 0.12], [Math.PI, 0, 0]));
  g.add(mesh(new T.TorusGeometry(0.19, 0.012, 8, 24), brass, [0.98, 1.41, 0.12],[Math.PI/2,0,0]));
  return g;
}

function loopGeometry(cx, cy, rx, ry, rz, phase) {
  const points = [];
  for (let i = 0; i < 14; i += 1) {
    const t = (i / 14) * Math.PI * 2;
    points.push(new T.Vector3(cx + rx * Math.cos(t), cy + ry * Math.sin(t), rz * Math.sin(t * 2 + phase)));
  }
  return new T.TubeGeometry(new T.CatmullRomCurve3(points, true, 'centripetal', 0.2), 30, 0.062, 10, true);
}

function sculpture() {
  const g = new T.Group();
  g.name = 'Twisted Bronze Loop';
  g.add(mesh(box(0.84, 1.0, 0.84, 0.025), plinthMat, [0, 0.5, 0]));
  g.add(mesh(box(0.42, 0.08, 0.42, 0.012), patina, [0, 1.04, 0]));
  g.add(mesh(box(0.29, 0.09, 0.012, 0.004), brass, [0, 0.54, 0.426]));
  addMerged(g, [
    { geometry: loopGeometry(-0.11, 1.75, 0.25, 0.54, 0.13, 0.2) },
    { geometry: loopGeometry(0.11, 1.77, 0.25, 0.54, 0.12, 2.1) },
  ], bronze);
  addMerged(g, [{ geometry: loopGeometry(0.02, 1.77, 0.21, 0.47, 0.14, 4.2) }], patina);
  return g;
}

export function furniture(id) {
  let group;
  if (id === 0) group = bench();
  else if (id === 1) group = plant();
  else if (id === 2) group = desk();
  else if (id === 3) group = sculpture();
  else throw new RangeError(`Unknown furniture id: ${id}`);
  group.position.set(0, 0, 0);
  group.userData.furnitureId = id;
  group.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return group;
}
