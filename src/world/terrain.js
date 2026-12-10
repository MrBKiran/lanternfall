// Faceted terrain mesh, the sea, and a painted map image for the minimap.
import * as THREE from 'three';
import { WORLD, GRID, heightAt, slopeAt, pathDist, forestAt, nDetail, VILLAGE, smooth, clamp } from './heightfield.js';

const C = (hex) => new THREE.Color(hex);
const PAL = {
  deep: C('#2b5d6e'), seabed: C('#a08d5f'), sand: C('#e8d59a'), path: C('#b8905a'), plaza: C('#cdb58a'),
  grassA: C('#8ccf5c'), grassB: C('#62ad48'), forest: C('#4a8f3f'), olive: C('#98ad5c'),
  rock: C('#918a80'), rockDark: C('#726d66'), snow: C('#f3f6fa'), moss: C('#5f8f4a'),
  mapSea: C('#3d86b0'), mapDeep: C('#24577a'),
};

export function groundColor(x, z, h, s, out) {
  const v = nDetail(x * 0.05, z * 0.05);
  if (h < -0.3) return out.copy(PAL.seabed).lerp(PAL.deep, smooth(-0.3, -9, h));
  if (h < 1.4 + v * 0.4) return out.copy(PAL.sand);
  if (Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 15) return out.copy(PAL.plaza).lerp(PAL.path, 0.3 + v * 0.3);
  if (pathDist(x, z) < 2.8 + v) return out.copy(PAL.path);
  if (h > 47 + v * 5 && s < 0.9) return out.copy(PAL.snow);
  if (s > 0.75 || h > 36 + v * 4) return out.copy(v > 0 ? PAL.rock : PAL.rockDark);
  const f = forestAt(x, z);
  out.copy(PAL.grassA).lerp(PAL.grassB, smooth(-0.4, 0.4, v));
  if (f > 0.05) out.lerp(PAL.forest, smooth(0.05, 0.3, f));
  if (h > 22) out.lerp(PAL.olive, smooth(22, 34, h) * 0.7);
  if (s > 0.5) out.lerp(PAL.moss, 0.5);
  return out;
}

export function buildTerrain() {
  const { seg, step, half } = WORLD;
  const N = seg + 1;
  const pos = new Float32Array(seg * seg * 18);
  const col = new Float32Array(seg * seg * 18);
  const c = new THREE.Color();
  let k = 0;
  const tri = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    pos[k] = ax; pos[k + 1] = ay; pos[k + 2] = az;
    pos[k + 3] = bx; pos[k + 4] = by; pos[k + 5] = bz;
    pos[k + 6] = cx; pos[k + 7] = cy; pos[k + 8] = cz;
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ly = ny / (Math.hypot(nx, ny, nz) || 1);
    const s = Math.sqrt(Math.max(0, 1 - ly * ly)) / Math.max(ly, 0.05);
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
    groundColor(mx, mz, my, s, c);
    const r = Math.sin(mx * 12.9898 + mz * 78.233) * 43758.5453;
    const j = 0.93 + (r - Math.floor(r)) * 0.14;
    for (let t = 0; t < 3; t++) {
      col[k + t * 3] = c.r * j;
      col[k + t * 3 + 1] = c.g * j;
      col[k + t * 3 + 2] = c.b * j;
    }
    k += 9;
  };
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const x0 = -half + i * step, z0 = -half + j * step, x1 = x0 + step, z1 = z0 + step;
      const h00 = GRID[j * N + i], h10 = GRID[j * N + i + 1];
      const h01 = GRID[(j + 1) * N + i], h11 = GRID[(j + 1) * N + i + 1];
      tri(x0, h00, z0, x0, h01, z1, x1, h10, z0);
      tri(x1, h10, z0, x0, h01, z1, x1, h11, z1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  mesh.receiveShadow = true;
  return mesh;
}

export function buildWater() {
  const geo = new THREE.PlaneGeometry(3200, 3200, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: '#3a9cc6', transparent: true, opacity: 0.8, roughness: 0.15, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

// A small painted map of the whole island, with simple hill shading.
export function buildMapImage(size = 256) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const c = new THREE.Color();
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = -WORLD.half + ((px + 0.5) / size) * WORLD.size;
      const z = -WORLD.half + ((py + 0.5) / size) * WORLD.size;
      const h = heightAt(x, z);
      if (h < -0.3) c.copy(PAL.mapSea).lerp(PAL.mapDeep, smooth(-1, -14, h));
      else groundColor(x, z, h, slopeAt(x, z), c);
      const shade = h < -0.3 ? 1 : clamp(1 + (heightAt(x - 3, z - 3) - h) * 0.08, 0.72, 1.22);
      const hex = c.getHex();
      const o = (py * size + px) * 4;
      img.data[o] = Math.min(255, ((hex >> 16) & 255) * shade);
      img.data[o + 1] = Math.min(255, ((hex >> 8) & 255) * shade);
      img.data[o + 2] = Math.min(255, (hex & 255) * shade);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
