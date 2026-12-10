// Forests, autumn birches, flowers, glowing mushrooms, crystals, standing stones,
// drifting clouds and night fireflies.
import * as THREE from 'three';
import { WORLD, heightAt, slopeAt, pathDist, forestAt, nDetail, VILLAGE, SHRINES, smooth } from './heightfield.js';
import { mulberry32 } from './noise.js';
import { addCollider } from './colliders.js';
import { part, merge, vcMat } from './geo.js';

const G = THREE;
export const STONE_RINGS = [
  { name: 'Old Ring', x: 120, z: -40 },
  { name: 'Whisper Ring', x: -160, z: -40 },
];

function models() {
  return {
    pine: merge([
      part(new G.CylinderGeometry(0.25, 0.35, 2, 6), '#6b4a2f', 0, 1, 0),
      part(new G.ConeGeometry(2.2, 3.2, 7), '#2e7a4f', 0, 3.4, 0),
      part(new G.ConeGeometry(1.7, 2.8, 7), '#368a57', 0, 4.8, 0),
      part(new G.ConeGeometry(1.1, 2.2, 7), '#40975f', 0, 6.1, 0),
    ]),
    oak: merge([
      part(new G.CylinderGeometry(0.3, 0.42, 2.8, 6), '#6e4b2e', 0, 1.4, 0),
      part(new G.IcosahedronGeometry(2.1, 0), '#6dbb4c', 0, 4.0, 0),
      part(new G.IcosahedronGeometry(1.5, 0), '#7fca5a', 1.0, 4.8, 0.5),
      part(new G.IcosahedronGeometry(1.4, 0), '#5ea843', -0.9, 4.5, -0.6),
    ]),
    birch: merge([
      part(new G.CylinderGeometry(0.2, 0.26, 3.6, 6), '#ece7dc', 0, 1.8, 0),
      part(new G.IcosahedronGeometry(1.6, 0), '#f2c14e', 0, 4.4, 0),
      part(new G.IcosahedronGeometry(1.15, 0), '#e8a33a', 0.7, 5.2, 0.3),
      part(new G.IcosahedronGeometry(1.0, 0), '#f6d36a', -0.6, 5.0, -0.4),
    ]),
    bush: merge([
      part(new G.IcosahedronGeometry(0.9, 0), '#5d9e44', 0, 0.55, 0, 1.3, 0.8, 1.3),
      part(new G.IcosahedronGeometry(0.6, 0), '#72b552', 0.6, 0.8, 0.2),
    ]),
    rock: merge([
      part(new G.DodecahedronGeometry(1, 0), '#8c857a', 0, 0.3, 0, 1.3, 0.8, 1.1),
      part(new G.DodecahedronGeometry(0.55, 0), '#9b9488', 0.8, 0.15, 0.4),
    ]),
    flower: merge([part(new G.OctahedronGeometry(0.17, 0), '#ffffff', 0, 0.3, 0)]),
    shroom: merge([
      part(new G.CylinderGeometry(0.08, 0.11, 0.36, 6), '#efe6d2', 0, 0.18, 0),
      part(new G.ConeGeometry(0.32, 0.24, 7), '#5fe3d2', 0, 0.44, 0),
      part(new G.CylinderGeometry(0.06, 0.08, 0.22, 6), '#efe6d2', 0.28, 0.11, 0.1),
      part(new G.ConeGeometry(0.2, 0.16, 7), '#7aa8ff', 0.28, 0.27, 0.1),
    ]),
    crystal: merge([
      part(new G.OctahedronGeometry(0.5, 0), '#c7b2ff', 0, 1.1, 0, 1, 2.6, 1),
      part(new G.OctahedronGeometry(0.35, 0), '#a68bff', 0.5, 0.6, 0.2, 1, 2.2, 1, 0, 0, -0.4),
      part(new G.OctahedronGeometry(0.3, 0), '#d9ccff', -0.4, 0.5, -0.2, 1, 2, 1, 0.3, 0, 0.35),
    ]),
  };
}

const FLOWER_COLORS = ['#ff6fa0', '#ffd447', '#ffffff', '#8fb8ff', '#ff8c4a', '#c99bff'].map((c) => new G.Color(c));

export function buildProps(scene) {
  const rand = mulberry32(99);
  const geos = models();
  const std = vcMat();
  const mats = {
    pine: std, oak: std, birch: std, bush: std, rock: std,
    flower: vcMat({ roughness: 0.6 }),
    shroom: vcMat({ emissive: new G.Color('#2bbfb0'), emissiveIntensity: 0 }),
    crystal: vcMat({ roughness: 0.3, emissive: new G.Color('#7d5cff'), emissiveIntensity: 0.25 }),
  };
  const kinds = Object.fromEntries(Object.keys(geos).map((k) => [k, []]));

  const avoid = (x, z, pad) =>
    Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < VILLAGE.r + pad ||
    SHRINES.some((s) => Math.hypot(x - s.x, z - s.z) < 15 + pad) ||
    STONE_RINGS.some((s) => Math.hypot(x - s.x, z - s.z) < 11 + pad);
  const scatter = (step, fn) => {
    for (let gz = -WORLD.half; gz < WORLD.half; gz += step) {
      for (let gx = -WORLD.half; gx < WORLD.half; gx += step) fn(gx + rand() * step, gz + rand() * step);
    }
  };

  scatter(6.5, (x, z) => {
    const h = heightAt(x, z);
    if (h < 2 || h > 40 || slopeAt(x, z) > 0.8 || avoid(x, z, 4)) return;
    const f = forestAt(x, z);
    const p = f > 0.02 ? 0.25 + 0.6 * Math.min(1, (f - 0.02) / 0.25) : 0.025;
    if (rand() > p || pathDist(x, z) < 4.5) return;
    const sc = 0.75 + rand() * 0.7;
    const type = h > 20 ? 'pine' : nDetail(x * 0.02, z * 0.02) > 0.35 ? 'birch' : rand() < 0.35 ? 'pine' : 'oak';
    kinds[type].push([x, h - 0.2, z, sc, rand() * 6.28]);
    addCollider(x, z, 0.55 * sc);
  });
  scatter(18, (x, z) => {
    const h = heightAt(x, z), s = slopeAt(x, z);
    if (h < 1 || avoid(x, z, 2)) return;
    if (rand() > 0.12 + (s > 0.5 ? 0.3 : 0) + (h > 30 ? 0.2 : 0) || pathDist(x, z) < 3) return;
    const sc = 0.6 + rand() * 1.2;
    kinds.rock.push([x, h - 0.15, z, sc, rand() * 6.28]);
    addCollider(x, z, 1.0 * sc);
  });
  scatter(11, (x, z) => {
    const h = heightAt(x, z);
    if (h < 2 || h > 30 || slopeAt(x, z) > 0.6 || avoid(x, z, 2) || rand() > 0.18 || pathDist(x, z) < 3) return;
    kinds.bush.push([x, h - 0.1, z, 0.7 + rand() * 0.6, rand() * 6.28]);
  });
  scatter(4.5, (x, z) => {
    const h = heightAt(x, z);
    if (h < 2 || h > 22 || forestAt(x, z) > 0 || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 16) return;
    if (rand() > 0.32 * smooth(0.1, 0.5, nDetail(x * 0.03 + 9, z * 0.03)) || slopeAt(x, z) > 0.4) return;
    const c = FLOWER_COLORS[Math.floor(nDetail(x * 0.01, z * 0.01 + 40) * 3 + 3 + rand() * 1.5) % FLOWER_COLORS.length];
    kinds.flower.push([x, h, z, 0.8 + rand() * 0.6, rand() * 6.28, c]);
  });
  scatter(9, (x, z) => {
    const h = heightAt(x, z);
    if (h < 2 || h > 32 || forestAt(x, z) < 0.15 || avoid(x, z, 0) || rand() > 0.3) return;
    kinds.shroom.push([x, h - 0.05, z, 0.8 + rand() * 0.9, rand() * 6.28]);
  });
  const addCrystal = (x, z, sc) => {
    kinds.crystal.push([x, heightAt(x, z) - 0.2, z, sc, rand() * 6.28]);
    addCollider(x, z, 0.7 * sc);
  };
  scatter(26, (x, z) => {
    const h = heightAt(x, z);
    if (h > 26 && !avoid(x, z, 0) && rand() < 0.3) addCrystal(x, z, 0.8 + rand() * 1.2);
  });
  for (const s of SHRINES) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4, r = 12.5 + rand() * 2;
      addCrystal(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, 0.9 + rand() * 0.8);
    }
  }

  // Instances are grouped into tiles so the renderer can skip distant ones.
  const TILE = 125, tiles = new Map(), dummy = new G.Object3D(), tint = new G.Color();
  for (const [kind, list] of Object.entries(kinds)) {
    const byTile = new Map();
    for (const it of list) {
      const k = Math.floor((it[0] + WORLD.half) / TILE) * 100 + Math.floor((it[2] + WORLD.half) / TILE);
      if (!byTile.has(k)) byTile.set(k, []);
      byTile.get(k).push(it);
    }
    for (const [k, items] of byTile) {
      if (!tiles.has(k)) {
        const group = new G.Group();
        const cx = Math.floor(k / 100) * TILE - WORLD.half + TILE / 2, cz = (k % 100) * TILE - WORLD.half + TILE / 2;
        tiles.set(k, { group, cx, cz });
        scene.add(group);
      }
      const mesh = new G.InstancedMesh(geos[kind], mats[kind], items.length);
      items.forEach((it, i) => {
        dummy.position.set(it[0], it[1], it[2]);
        dummy.rotation.set(kind === 'rock' ? (rand() - 0.5) * 0.5 : 0, it[4], 0);
        dummy.scale.setScalar(it[3]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, it[5] || tint.setScalar(0.88 + rand() * 0.22));
      });
      mesh.castShadow = kind !== 'flower' && kind !== 'shroom';
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      tiles.get(k).group.add(mesh);
    }
  }

  // Standing stones with glowing runes.
  const runeMat = new G.MeshStandardMaterial({ color: '#ffe7a3', emissive: new G.Color('#ffc94a'), emissiveIntensity: 0.6 });
  for (const ring of STONE_RINGS) {
    const parts = [];
    const runes = [];
    const by = heightAt(ring.x, ring.z);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, x = Math.cos(a) * 7, z = Math.sin(a) * 7;
      const y = heightAt(ring.x + x, ring.z + z) - by;
      parts.push(part(new G.BoxGeometry(1.3, 3.6 + (i % 3) * 0.5, 0.8), i % 2 ? '#8f8a95' : '#7f7b86', x, y + 1.6, z, 1, 1, 1, 0, -a + Math.PI / 2, (rand() - 0.5) * 0.12));
      runes.push(part(new G.BoxGeometry(0.45, 0.8, 0.06), '#ffffff', x * 0.93, y + 2.1, z * 0.93, 1, 1, 1, 0, -a + Math.PI / 2, 0));
      addCollider(ring.x + x, ring.z + z, 0.9);
    }
    parts.push(part(new G.CylinderGeometry(1.6, 1.9, 0.7, 8), '#9a95a0', 0, 0.2, 0));
    addCollider(ring.x, ring.z, 1.8);
    const stones = new G.Mesh(merge(parts), vcMat());
    stones.castShadow = stones.receiveShadow = true;
    const glyphs = new G.Mesh(merge(runes), runeMat);
    stones.position.set(ring.x, by, ring.z);
    glyphs.position.copy(stones.position);
    scene.add(stones, glyphs);
  }

  // Clouds drift high above the island.
  const cloudGeo = merge([
    part(new G.IcosahedronGeometry(6, 0), '#ffffff', 0, 0, 0, 1.4, 0.7, 1),
    part(new G.IcosahedronGeometry(4.5, 0), '#ffffff', 6, 1, 1, 1.3, 0.7, 1),
    part(new G.IcosahedronGeometry(4, 0), '#ffffff', -6, 0.5, -1, 1.2, 0.6, 1),
  ]);
  const cloudMat = vcMat({ fog: false, emissive: new G.Color('#ffffff'), emissiveIntensity: 0.2 });
  const clouds = new G.InstancedMesh(cloudGeo, cloudMat, 36);
  const cloudData = [];
  for (let i = 0; i < 36; i++) {
    cloudData.push({ x: (rand() - 0.5) * 1400, y: 120 + rand() * 50, z: (rand() - 0.5) * 1400, s: 0.8 + rand() * 1.4, r: rand() * 6.28 });
  }
  clouds.frustumCulled = false;
  scene.add(clouds);

  // Fireflies gather around the hero at night.
  const FF = 160, ffPos = new Float32Array(FF * 3), ffSeed = [];
  for (let i = 0; i < FF; i++) ffSeed.push([rand() * 70, rand() * 70, rand() * 6.28, 0.4 + rand() * 2.4]);
  const ffGeo = new G.BufferGeometry();
  ffGeo.setAttribute('position', new G.BufferAttribute(ffPos, 3));
  // A soft round glow, so each firefly reads as a speck of light, not a square.
  const glow = document.createElement('canvas');
  glow.width = glow.height = 32;
  const gctx = glow.getContext('2d'), grad = gctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 32, 32);
  const ffMat = new G.PointsMaterial({ color: '#e4ff8a', size: 0.7, map: new G.CanvasTexture(glow), transparent: true, opacity: 0, depthWrite: false, blending: G.AdditiveBlending });
  const fireflies = new G.Points(ffGeo, ffMat);
  fireflies.frustumCulled = false;
  scene.add(fireflies);

  const wrap = (v) => ((v % 70) + 70) % 70 - 35;
  return {
    update(dt, t, night, camPos, focus) {
      for (const tile of tiles.values()) {
        tile.group.visible = Math.hypot(tile.cx - camPos.x, tile.cz - camPos.z) < 560;
      }
      mats.shroom.emissiveIntensity = 0.15 + night * 1.1;
      mats.crystal.emissiveIntensity = 0.25 + night * 0.9;
      runeMat.emissiveIntensity = 0.5 + night * 1.5 + Math.sin(t * 2) * 0.15;
      cloudMat.color.setScalar(1 - night * 0.72);
      cloudMat.emissiveIntensity = 0.2 * (1 - night);
      for (let i = 0; i < cloudData.length; i++) {
        const c = cloudData[i];
        c.x += dt * 2.2;
        if (c.x > 700) c.x = -700;
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, c.r, 0);
        dummy.scale.setScalar(c.s);
        dummy.updateMatrix();
        clouds.setMatrixAt(i, dummy.matrix);
      }
      clouds.instanceMatrix.needsUpdate = true;
      ffMat.opacity = night * 0.95;
      if (night > 0.02) {
        for (let i = 0; i < FF; i++) {
          const s = ffSeed[i];
          const x = focus.x + wrap(s[0] + Math.sin(t * 0.3 + s[2]) * 3 - focus.x);
          const z = focus.z + wrap(s[1] + Math.cos(t * 0.27 + s[2]) * 3 - focus.z);
          ffPos[i * 3] = x;
          ffPos[i * 3 + 1] = Math.max(heightAt(x, z), 0) + s[3] + Math.sin(t * 1.3 + s[2]) * 0.4;
          ffPos[i * 3 + 2] = z;
        }
        ffGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}
