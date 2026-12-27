import * as T from 'three';
import {group, box, mesh, shadow, lettering} from './venue.js';

// Small, hand-built objects for the quieter corners of the gallery.  These are
// deliberately a little irregular: the shop should feel collected, not tiled.
const pine = 0xa16b3d, pineLight = 0xc18a56, pineDark = 0x704326;
const brass = new T.MeshStandardMaterial({color: 0xc9954e, roughness: .24, metalness: .72});
const teal = 0x1f5c5a, tealDark = 0x153e40, cream = 0xf4e1bc;
const paper = 0xf2e2bd, ink = 0x49382b, green = 0x607b4d, greenDark = 0x385238;
const terracotta = 0xa55b40, terracottaDark = 0x713c31;
const rose = 0xc98776, saffron = 0xd4a55a, blue = 0x829ca1;

function cyl(p, material, x, y, z, radius, height, ry = 0, rx = 0, rz = 0, sides = 14) {
  return mesh(p, new T.CylinderGeometry(radius, radius, height, sides), material, x, y, z, ry, rx, rz);
}

function tube(p, material, points, radius = .012, sides = 7) {
  const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
  return mesh(p, new T.TubeGeometry(curve, Math.max(8, points.length * 6), radius, sides, false), material, 0, 0, 0);
}

function leaf(p, x, y, z, scale, angle, material = green) {
  const shape = new T.Shape();
  shape.moveTo(0, 0); shape.quadraticCurveTo(scale * .42, scale * .10, scale * .56, scale * .38);
  shape.quadraticCurveTo(scale * .18, scale * .48, 0, scale * .66);
  shape.quadraticCurveTo(-scale * .12, scale * .31, 0, 0);
  const g = new T.ExtrudeGeometry(shape, {depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 1});
  g.translate(0, -scale * .33, 0);
  return mesh(p, g, material, x, y, z, angle, 0, -.18);
}

function blossom(p, x, y, z, color, size = .055) {
  const g = group(p, x, y, z);
  for (let i = 0; i < 5; i += 1) {
    const a = i * Math.PI * 2 / 5;
    mesh(g, new T.SphereGeometry(size, 9, 6), color, Math.cos(a) * size * .72, Math.sin(a) * size * .72, 0, 0, 0, 0);
  }
  mesh(g, new T.SphereGeometry(size * .34, 8, 6), saffron, 0, 0, size * .05);
  return g;
}

export function writingDesk(parent, x, z, rotation = 0) {
  const g = group(parent, x, 0, z, rotation);
  shadow(g, 0, .04, 1.48, 1.36, .42);

  // Thrifted pine top, a darker apron, and two drawer fronts.
  box(g, pineLight, 0, .91, -.10, 1.38, .105, .70, 0, 0, -.012);
  box(g, pineDark, 0, .79, -.10, 1.29, .18, .62);
  box(g, pine, -.43, .76, .225, .43, .25, .035, 0, 0, .01);
  box(g, pine, .43, .76, .225, .43, .25, .035, 0, 0, -.01);
  for (const sx of [-.43, .43]) {
    mesh(g, new T.SphereGeometry(.028, 12, 8), brass, sx, .775, .253);
    cyl(g, brass, sx, .775, .268, .013, .025, Math.PI / 2, 0, 0, 10);
  }
  // Four little turned legs, with slightly different feet for a convincing repair.
  for (const sx of [-.58, .58]) for (const sz of [-.34, .14]) {
    cyl(g, pineDark, sx, .48, sz, .052, .59, 0, 0, 0, 12);
    cyl(g, pine, sx, .68, sz, .073, .055, 0, 0, 0, 12);
    cyl(g, pineDark, sx, .24, sz, .068, .07, 0, 0, 0, 12);
  }
  box(g, brass, 0, .70, .235, 1.05, .022, .022);

  // Open ledger, a few uneven page edges, and a charcoal pencil.
  box(g, paper, -.13, .985, -.12, .48, .018, .30, -.035, .018, .01);
  box(g, 0x9d6843, -.13, .997, -.12, .025, .022, .30, -.035, .018, .01);
  for (let i = 0; i < 4; i += 1) box(g, 0xd6bd8d, -.02 + i * .075, 1.001, -.12, .008, .004, .24, -.035, .018, .01);
  cyl(g, ink, .23, 1.008, -.16, .011, .31, .04, 0, Math.PI / 2, 8);

  // Sea-glass lamp: a weighted bottle, brass neck, and a pleated cream shade.
  const lamp = group(g, .43, 0, -.18);
  mesh(lamp, new T.SphereGeometry(.105, 16, 10), new T.MeshStandardMaterial({color: 0x76b6b0, roughness: .22, metalness: .08, transparent: true, opacity: .88}), 0, .995, 0);
  cyl(lamp, brass, 0, 1.13, 0, .022, .19, 0, 0, 0, 12);
  mesh(lamp, new T.ConeGeometry(.19, .18, 20, 1, false), cream, 0, 1.26, 0, 0, 0, 0);
  cyl(lamp, brass, 0, 1.16, 0, .035, .018, 0, 0, 0, 12);
  for (let i = 0; i < 10; i += 1) {
    const a = i * Math.PI * 2 / 10;
    mesh(lamp, new T.TorusGeometry(.172, .006, 5, 10, Math.PI * .34), brass, Math.cos(a) * .002, 1.26, Math.sin(a) * .002, a, Math.PI / 2, 0);
  }

  // Spindle-back teal chair, tucked at the front edge of the desk.
  const chair = group(g, 0, 0, .56);
  box(chair, teal, 0, .46, 0, .57, .075, .52, 0, 0, -.015);
  box(chair, tealDark, 0, .78, -.18, .57, .08, .065);
  for (const sx of [-.25, .25]) {
    cyl(chair, tealDark, sx, .34, -.19, .032, .64, 0, 0, 0, 10);
    cyl(chair, tealDark, sx, .27, .18, .032, .53, 0, 0, 0, 10);
  }
  for (const sx of [-.19, -.065, .065, .19]) cyl(chair, teal, sx, .61, -.195, .018, .28, 0, 0, 0, 9);
  box(chair, teal, 0, .60, -.22, .50, .035, .035);
  return g;
}

export function mailbox(parent, x, z, rotation = 0) {
  const g = group(parent, x, 0, z, rotation);
  // Small wall-hung box with a softly domed roof and a hand-painted label.
  box(g, 0x607451, 0, 1.20, 0, .46, .31, .20);
  cyl(g, 0x71865e, 0, 1.35, 0, .23, .46, 0, 0, Math.PI / 2, 18);
  box(g, 0x526544, 0, 1.12, .115, .405, .13, .025);
  box(g, brass, 0, 1.08, .137, .31, .018, .018);
  cyl(g, brass, .145, 1.14, .15, .015, .032, Math.PI / 2, 0, 0, 10);
  // Envelope is deliberately caught halfway through the slot.
  box(g, cream, .01, 1.445, .025, .28, .17, .012, -.07, 0, -.02);
  box(g, 0xcba56d, .01, 1.445, .034, .012, .135, .004, -.07, 0, -.02);
  box(g, 0xcba56d, -.03, 1.445, .035, .18, .006, .004, -.07, 0, -.02);
  box(g, 0x748b68, 0, 1.02, -.11, .19, .20, .026);
  lettering(g, 0, 1.025, -.13, .16, .07, 'POST', {back: '#dbe2c1', color: '#40533a', size: .8});
  for (const sx of [-.18, .18]) mesh(g, new T.SphereGeometry(.012, 8, 6), brass, sx, 1.02, .14);
  return g;
}

export function seaVase(parent, x, z, rotation = 0) {
  const g = group(parent, x, 0, z, rotation);
  shadow(g, 0, 0, .75, .74, .35);
  // A salt-glazed crock with a hand-applied turquoise rim and tiny kiln marks.
  mesh(g, new T.CylinderGeometry(.17, .25, .50, 24), terracotta, 0, .25, 0);
  mesh(g, new T.CylinderGeometry(.235, .19, .035, 24), terracottaDark, 0, .505, 0);
  mesh(g, new T.TorusGeometry(.205, .026, 8, 24), 0x5f8e88, 0, .525, 0, Math.PI / 2);
  mesh(g, new T.CylinderGeometry(.17, .17, .018, 20), 0x4a3228, 0, .514, 0);
  for (const [sx, sy, c] of [[-.13, .31, blue], [.11, .21, 0xc17e68], [.15, .39, saffron], [-.08, .16, 0x6a8c7b]]) {
    mesh(g, new T.SphereGeometry(.018, 8, 6), c, sx, sy, .205);
  }
  const branches = [
    [[0, .52, 0], [-.05, .81, .01], [-.22, 1.10, .01], [-.30, 1.30, .01]],
    [[0, .58, 0], [.10, .84, -.01], [.27, 1.06, 0], [.34, 1.24, .01]],
    [[.02, .63, 0], [.01, .94, .02], [.03, 1.23, .01], [.08, 1.38, .01]],
  ];
  for (const b of branches) tube(g, greenDark, b, .014, 7);
  leaf(g, -.23, 1.07, .01, .18, -.72, green);
  leaf(g, -.28, 1.25, .01, .16, .42, 0x769261);
  leaf(g, .25, 1.02, -.01, .19, .78, green);
  leaf(g, .32, 1.18, .01, .15, -.45, 0x718c61);
  leaf(g, -.02, 1.19, .02, .18, -1.15, 0x597c59);
  leaf(g, .07, 1.34, .01, .15, .32, 0x8ca070);
  blossom(g, -.30, 1.31, .015, rose, .052);
  blossom(g, .35, 1.25, .015, blue, .048);
  blossom(g, .08, 1.39, .015, saffron, .043);
  return g;
}

function wrappedFrame(parent, x, y, z, width, height, angle, wrapColor, stripe = .24) {
  const f = group(parent, x, y, z);
  f.rotation.x = angle;
  box(f, wrapColor, 0, 0, 0, width, height, .075);
  box(f, 0x6f4b33, 0, 0, .043, width * .88, height * .86, .012);
  box(f, 0xb99a70, 0, 0, .052, width * .79, height * .76, .008);
  // Folded paper seams and two crossing lengths of twine.
  box(f, 0x806044, 0, 0, .06, .012, height * .92, .012);
  box(f, 0x806044, 0, .02, .062, width * 1.02, .012, .012, 0, 0, .03);
  box(f, 0x936f4c, 0, 0, .066, .010, height * .82, .009, 0, 0, .08);
  mesh(f, new T.SphereGeometry(.028, 9, 6), 0x715038, width * .32, -.03, .075);
  mesh(f, new T.SphereGeometry(.028, 9, 6), 0x715038, -width * .32, .03, .075);
  return f;
}

export function wrappedCanvas(parent, x, z, rotation = 0) {
  const g = group(parent, x, 0, z, rotation);
  shadow(g, 0, .02, 1.05, .68, .38);
  wrappedFrame(g, -.13, .37, -.01, .70, .58, -.105, 0xd3b98e);
  wrappedFrame(g, .19, .34, .10, .58, .48, -.17, 0xc6a77d, .31);
  // A small, slightly crooked warning tag is the only printed detail.
  const tag = lettering(g, .19, .40, .185, .27, .095, 'FRAGILE', {back: '#f2e1ba', color: '#7b3f2c', size: .72});
  tag.rotation.z = -.06;
  box(g, 0x815e3e, .19, .40, .178, .012, .13, .012, 0, 0, -.06);
  return g;
}
