// The standalone dialogue sandbox can run without a GPU. Bake the very same
// actors it uses on WebGL into transparent, orthographic fallback frames.
import { crc32, deflateSync } from 'node:zlib';
import { Color, Matrix3, Vector3 } from 'three';
import { person } from '../World/person.js';
import { fisherman } from '../World/bob-sandbox/bob.js';

const width = 640, height = 800, samples = 3;
const w = width * samples, h = height * samples;
const pixelsPerUnit = h / 2.25;
const key = new Vector3(-6, 8, 6).normalize();
const fill = new Vector3(4, 4, 7).normalize();
const rim = new Vector3(6, 5, -5).normalize();

function shade(mesh) {
  const {position, normal, color} = mesh.geometry.attributes;
  const p = new Vector3(), n = new Vector3(), c = new Color();
  const transform = new Matrix3().getNormalMatrix(mesh.matrixWorld);
  const vertices = [];
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(normal, i).applyNormalMatrix(transform);
    const sun = Math.max(0, n.dot(key));
    const sky = Math.max(0, n.dot(fill));
    const edge = Math.max(0, n.dot(rim)) ** 2;
    c.copy(mesh.material.color);
    if (color && mesh.material.vertexColors) {
      c.r *= color.getX(i);
      c.g *= color.getY(i);
      c.b *= color.getZ(i);
    }
    c.r = c.r * (.46 + .82 * sun + .28 * sky + .78 * edge) + .085 * edge;
    c.g = c.g * (.41 + .74 * sun + .31 * sky + .52 * edge) + .045 * edge;
    c.b = c.b * (.39 + .63 * sun + .35 * sky + .32 * edge) + .018 * edge;
    c.convertLinearToSRGB();
    // Pixel centers lie at half-integers. Keep world Y=0 at the bottom.
    vertices.push([w / 2 + p.x * pixelsPerUnit - .5, h - p.y * pixelsPerUnit - .5,
      p.z, c.r * 255, c.g * 255, c.b * 255]);
  }
  return vertices;
}

function triangle(a, b, c, depth, rgb) {
  const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - a[0], vy = c[1] - a[1];
  const det = ux * vy - uy * vx;
  if (Math.abs(det) < 1e-9) return;
  const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0])));
  const x1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0])));
  const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1])));
  const y1 = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1])));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const u = (vy * (x - a[0]) - vx * (y - a[1])) / det;
      const v = (ux * (y - a[1]) - uy * (x - a[0])) / det;
      const t = 1 - u - v;
      if (Math.min(u, v, t) < -1e-8) continue;
      const z = t * a[2] + u * b[2] + v * c[2], k = y * w + x;
      if (z <= depth[k]) continue;
      depth[k] = z;
      for (let ch = 0; ch < 3; ch++) {
        rgb[3*k + ch] = t * a[3+ch] + u * b[3+ch] + v * c[3+ch];
      }
    }
  }
}

function chunk(type, bytes) {
  const block = Buffer.alloc(12 + bytes.length);
  block.writeUInt32BE(bytes.length);
  block.write(type, 4);
  bytes.copy(block, 8);
  block.writeUInt32BE(crc32(block.subarray(4, -4)), block.length - 4);
  return block;
}

function encode(depth, rgb) {
  const raw = Buffer.alloc(height * (4 * width + 1));
  let offset = 0;
  for (let y = 0; y < h; y += samples) {
    // Average only covered samples for straight-alpha PNGs, preventing
    // dark contours when a character is shown against a sunlit window.
    raw[offset++] = 1; // PNG Sub filter
    const prev = [0, 0, 0, 0];
    for (let x = 0; x < w; x += samples) {
      let r = 0, g = 0, b = 0, count = 0;
      for (let dy = 0; dy < samples; dy++) {
        for (let dx = 0; dx < samples; dx++) {
          const k = (y + dy) * w + x + dx;
          if (depth[k] === -Infinity) continue;
          r += rgb[3*k]; g += rgb[3*k+1]; b += rgb[3*k+2]; count++;
        }
      }
      const divisor = count || 1;
      const rgba = [r / divisor, g / divisor, b / divisor, count * 255 / (samples * samples)];
      for (let ch = 0; ch < 4; ch++) {
        const value = Math.round(rgba[ch]);
        raw[offset++] = value - prev[ch];
        prev[ch] = value;
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 6;
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  return 'data:image/png;base64,' + png.toString('base64');
}

export function snapshots() {
  const depth = new Float32Array(w * h), rgb = new Uint8ClampedArray(w * h * 3);
  function render(root) {
    depth.fill(-Infinity);
    root.updateMatrixWorld(true);
    root.traverseVisible(mesh => {
      if (!mesh.isMesh || !mesh.material.visible) return;
      const points = shade(mesh), indices = mesh.geometry.index?.array;
      const count = indices ? indices.length : points.length;
      for (let i = 0; i < count; i += 3) {
        const a = indices ? indices[i] : i;
        const b = indices ? indices[i+1] : i+1;
        const c = indices ? indices[i+2] : i+2;
        triangle(points[a], points[b], points[c], depth, rgb);
      }
    });
    return encode(depth, rgb);
  }
  const host = person('host', 0, true);
  host.animate(0, .01, 0);
  host.root.rotation.y = .83;
  host.root.getObjectByName('head').rotation.y = .06;
  const result = {host: render(host.root)};
  const bob = fisherman();
  for (const mood of ['guarded', 'curious', 'warm', 'wistful', 'annoyed', 'rod']) {
    const gifting = mood === 'rod';
    bob.pose(gifting ? 'warm' : mood, .5, false, gifting ? 'rod' : 'none');
    bob.root.rotation.y = -.55;
    result[mood] = render(bob.root);
  }
  return result;
}
