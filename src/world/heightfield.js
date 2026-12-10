// The shape of the Vale: one deterministic height function, landmarks, roads,
// and a fast height lookup that matches the terrain mesh triangle for triangle.
import { createNoise2D } from './noise.js';

export const WORLD = { size: 1000, seg: 200 };
WORLD.step = WORLD.size / WORLD.seg;
WORLD.half = WORLD.size / 2;

const nBase = createNoise2D(1337);
const nHill = createNoise2D(4242);
const nPatch = createNoise2D(9001);
const nRidge = createNoise2D(777);
export const nDetail = createNoise2D(2024);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
export function fbm(noise, x, z, oct = 4) {
  let a = 1, f = 1, s = 0, t = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise(x * f, z * f);
    t += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / t;
}

export const VILLAGE = { name: 'Mossbrook', x: 0, z: 130, r: 34, h: 6 };
export const LAKE = { name: 'Mirrormere', x: -235, z: 150, r: 60 };
export const SHRINES = [
  { id: 'ridge', name: 'Ridge Lantern', x: -95, z: -285 },
  { id: 'fen', name: 'Fen Lantern', x: -315, z: 70 },
  { id: 'shore', name: 'Shore Lantern', x: 300, z: 215 },
];

function rawHeight(x, z) {
  const base = fbm(nBase, x * 0.0042, z * 0.0042, 5);
  let h = 7 + base * 16 + fbm(nHill, x * 0.016, z * 0.016, 3) * 3.5;
  // The Thornspine mountains rise toward the north.
  const north = smooth(-40, -330, z);
  const patch = smooth(-0.25, 0.35, fbm(nPatch, x * 0.0028, z * 0.0028, 3));
  const ridge = 1 - Math.abs(fbm(nRidge, x * 0.0065, z * 0.0065, 4));
  h += Math.pow(ridge, 2.4) * 62 * north * (0.35 + 0.65 * patch) + north * 6;
  // Mirrormere, the lake in the west.
  const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
  h -= (1 - smooth(LAKE.r * 0.35, LAKE.r, ld)) * 16;
  // The island falls away into the sea at its edges.
  const d = Math.hypot(x, z) / WORLD.half;
  const mask = 1 - smooth(0.66, 0.95, d + base * 0.12);
  return lerp(-18, h, mask);
}

// Flattened ground under the village and each shrine.
const FLATS = [{ x: VILLAGE.x, z: VILLAGE.z, r: VILLAGE.r, blend: 26, h: VILLAGE.h }];
for (const s of SHRINES) {
  s.y = Math.max(3, rawHeight(s.x, s.z));
  FLATS.push({ x: s.x, z: s.z, r: 11, blend: 16, h: s.y });
}

function fieldHeight(x, z) {
  let h = rawHeight(x, z);
  for (const f of FLATS) {
    const d = Math.hypot(x - f.x, z - f.z);
    if (d < f.r + f.blend) h = lerp(f.h, h, smooth(f.r, f.r + f.blend, d));
  }
  return h;
}

// Old roads wind from the village out to each lantern.
function makePath(a, b, seed) {
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
  const px = -dz / len, pz = dx / len, n = Math.ceil(len / 10), pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = Math.sin(t * Math.PI) * nDetail(seed, t * 2.5) * 45;
    pts.push({ x: a.x + dx * t + px * w, z: a.z + dz * t + pz * w });
  }
  return pts;
}
export const PATHS = SHRINES.map((s, i) => makePath(VILLAGE, s, i * 7.3 + 1.1));

export function pathDist(x, z) {
  let best = Infinity;
  for (const p of PATHS) {
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      const abx = b.x - a.x, abz = b.z - a.z, apx = x - a.x, apz = z - a.z;
      const t = clamp((apx * abx + apz * abz) / (abx * abx + abz * abz), 0, 1);
      const d = Math.hypot(apx - abx * t, apz - abz * t);
      if (d < best) best = d;
    }
  }
  return best;
}

export const forestAt = (x, z) => fbm(nPatch, x * 0.011 + 50, z * 0.011 - 80, 3);

// Height samples on the mesh grid. heightAt() interpolates across the same two
// triangles per cell that terrain.js builds, so feet always meet the ground.
const N = WORLD.seg + 1;
export const GRID = new Float32Array(N * N);
for (let j = 0; j < N; j++) {
  for (let i = 0; i < N; i++) {
    GRID[j * N + i] = fieldHeight(-WORLD.half + i * WORLD.step, -WORLD.half + j * WORLD.step);
  }
}

export function heightAt(x, z) {
  const gx = (x + WORLD.half) / WORLD.step, gz = (z + WORLD.half) / WORLD.step;
  if (gx < 0 || gz < 0 || gx >= WORLD.seg || gz >= WORLD.seg) return -18;
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const h00 = GRID[j * N + i], h10 = GRID[j * N + i + 1];
  const h01 = GRID[(j + 1) * N + i], h11 = GRID[(j + 1) * N + i + 1];
  return fx + fz <= 1
    ? h00 + (h10 - h00) * fx + (h01 - h00) * fz
    : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
}

// Rise over run: 1 means a 45 degree slope.
export function slopeAt(x, z) {
  const e = 1.5;
  const dx = heightAt(x + e, z) - heightAt(x - e, z);
  const dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}
