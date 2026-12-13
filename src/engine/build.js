// Low-poly model building: coloured pieces merged into one geometry, so each
// model is a single draw call. Every piece carries position, normal, colour
// and aLeaf (how much wind and the seasons move it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _ca = new THREE.Color(), _cb = new THREE.Color(), _v = new THREE.Vector3();

// Deterministic value in -1..1 from a position, so duplicated vertices of a
// non-indexed mesh move together when jittered.
function h3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

// o: x y z (position), s or sx sy sz (scale), rx ry rz (rotation, radians),
// top (colour at the top: a vertical gradient), leaf (0..1), jitter (vertex
// noise in model units), round (soft normals pointing away from the centre),
// bands [colour, chance] (random darker vertices, e.g. birch bark), emit (adds glow).
export function part(geo, color, o = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  const s = o.s ?? 1;
  g.scale(o.sx ?? s, o.sy ?? s, o.sz ?? s);
  const pos = g.attributes.position, n = pos.count;
  if (o.jitter) {
    const j = o.jitter, f = o.jfreq ?? 1.7, sd = o.seed ?? 0;
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setXYZ(i, x + h3(x * f + sd, y * f, z * f) * j, y + h3(y * f, z * f + sd, x * f) * j, z + h3(z * f, x * f, y * f + sd) * j);
    }
  }
  if (o.rx) g.rotateX(o.rx);
  if (o.ry) g.rotateY(o.ry);
  if (o.rz) g.rotateZ(o.rz);
  g.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  if (o.round) {
    const c = _v.set(o.x ?? 0, (o.y ?? 0) - (o.roundDrop ?? 0), o.z ?? 0);
    const nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let dx = pos.getX(i) - c.x, dy = pos.getY(i) - c.y, dz = pos.getZ(i) - c.z;
      const l = Math.hypot(dx, dy, dz) || 1;
      nor[i * 3] = dx / l;
      nor[i * 3 + 1] = dy / l;
      nor[i * 3 + 2] = dz / l;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  } else {
    g.computeVertexNormals();
  }
  _ca.set(color);
  if (o.top) _cb.set(o.top);
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    y0 = Math.min(y0, pos.getY(i));
    y1 = Math.max(y1, pos.getY(i));
  }
  const col = new Float32Array(n * 3), leaf = new Float32Array(n);
  const band = o.bands ? new THREE.Color(o.bands[0]) : null;
  for (let i = 0; i < n; i++) {
    let r = _ca.r, gg = _ca.g, b = _ca.b;
    if (o.top) {
      const t = (pos.getY(i) - y0) / Math.max(1e-4, y1 - y0);
      r += (_cb.r - r) * t;
      gg += (_cb.g - gg) * t;
      b += (_cb.b - b) * t;
    }
    if (band && h3(pos.getX(i) * 3.1, pos.getY(i) * 7.3, pos.getZ(i) * 3.7) > 1 - 2 * o.bands[1]) {
      r = band.r;
      gg = band.g;
      b = band.b;
    }
    col[i * 3] = r;
    col[i * 3 + 1] = gg;
    col[i * 3 + 2] = b;
    leaf[i] = o.leaf ?? 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aLeaf', new THREE.BufferAttribute(leaf, 1));
  return g;
}

export function merge(parts) {
  const g = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

// Shorthands for common pieces.
export const cyl = (rTop, rBot, h, sides = 6, segs = 1) => new THREE.CylinderGeometry(rTop, rBot, h, sides, segs);
export const cone = (r, h, sides = 7) => new THREE.ConeGeometry(r, h, sides);
export const ico = (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const dode = (r, detail = 0) => new THREE.DodecahedronGeometry(r, detail);
export const sphere = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);

// A limb from a to b (arrays [x, y, z]) as a tapered cylinder.
export function limb(a, b, r0, r1, color, o = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const g = new THREE.CylinderGeometry(r1, r0, len, o.sides ?? 5, 1);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
  g.applyQuaternion(q);
  return part(g, color, { ...o, x: a[0], y: a[1], z: a[2] });
}
