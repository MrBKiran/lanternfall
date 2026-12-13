// Trees, bushes, reeds and rocks for every land, scattered by the forest map,
// slope, water, roads and towns. Each species is two instanced meshes (near and
// far detail), refilled from 64 m cells around the camera. Leaves sway in the
// wind, turn with the seasons and carry the same snow as the ground.
import * as THREE from 'three';
import { part, merge, cyl, cone, ico, dode, limb } from '../engine/build.js';
import { SNOW_GLSL } from './worldgen.glsl.js';
import { REGIONS } from '../data/regions.js';
import { mulberry32, hash2 } from '../core/rng.js';

const CELL = 64;
const STEP = 5.5;
const TAU = Math.PI * 2;

// ---- models ---------------------------------------------------------------
const BARK = '#5a4330', LEAF = '#4d7430', LEAF_TOP = '#6f9442';

function blob(r, c, top, x, y, z, detail = 1, o = {}) {
  return part(ico(r, detail), c, { x, y, z, top, round: true, leaf: 1, jitter: r * 0.2, roundDrop: r * 0.3, ...o });
}

const MODELS = {
  oak: {
    near: () => merge([
      part(cyl(0.3, 0.46, 3.4, 7, 2), BARK, { y: 1.7, jitter: 0.06 }),
      limb([0, 2.6, 0], [1.4, 4.0, 0.4], 0.2, 0.1, BARK),
      limb([0, 2.8, 0], [-1.2, 4.2, -0.6], 0.2, 0.1, BARK),
      blob(2.4, LEAF, LEAF_TOP, 0, 5.0, 0),
      blob(1.8, LEAF, LEAF_TOP, 1.5, 4.5, 0.6),
      blob(1.9, LEAF, LEAF_TOP, -1.4, 4.7, -0.6),
      blob(1.5, LEAF, LEAF_TOP, 0.3, 6.1, -0.9, 0),
    ]),
    far: () => merge([part(cyl(0.3, 0.45, 3.4, 4), BARK, { y: 1.7 }), blob(2.9, LEAF, LEAF_TOP, 0, 5.0, 0, 0, { sx: 1.15 }), blob(1.7, LEAF, LEAF_TOP, 1.1, 6.0, -0.4, 0)]),
    trunk: 0.45, height: 7, deciduous: 1,
  },
  birch: {
    near: () => merge([
      part(cyl(0.13, 0.2, 6.2, 6, 5), '#d8d3c6', { y: 3.1, bands: ['#2e2a27', 0.18] }),
      limb([0, 3.6, 0], [0.7, 4.8, 0.2], 0.08, 0.04, '#d8d3c6'),
      blob(1.3, '#5f8a36', '#86ad55', 0, 5.6, 0, 1, { sy: 1.6 }),
      blob(1.0, '#5f8a36', '#86ad55', 0.6, 6.6, 0.2, 0, { sy: 1.4 }),
      blob(1.05, '#5f8a36', '#86ad55', -0.5, 4.6, -0.3, 0, { sy: 1.3 }),
    ]),
    far: () => merge([part(cyl(0.13, 0.2, 6.2, 4), '#d8d3c6', { y: 3.1 }), blob(1.5, '#5f8a36', '#86ad55', 0, 5.7, 0, 0, { sy: 1.8 })]),
    trunk: 0.22, height: 7.5, deciduous: 1,
  },
  pine: {
    near: () => merge([
      part(cyl(0.22, 0.36, 8.4, 6, 3), '#7a4b33', { y: 4.2, jitter: 0.05 }),
      limb([0, 6.4, 0], [1.2, 7.4, 0.3], 0.12, 0.06, '#7a4b33'),
      blob(1.9, '#2f5530', '#46703f', 0, 8.6, 0, 1, { sy: 0.6 }),
      blob(1.4, '#2f5530', '#46703f', 1.3, 7.7, 0.3, 0, { sy: 0.6 }),
      blob(1.3, '#2f5530', '#46703f', -1.0, 8.0, -0.6, 0, { sy: 0.6 }),
    ]),
    far: () => merge([part(cyl(0.22, 0.36, 8.4, 4), '#7a4b33', { y: 4.2 }), blob(2.2, '#2f5530', '#46703f', 0, 8.4, 0, 0, { sy: 0.65 })]),
    trunk: 0.36, height: 9.5, deciduous: 0,
  },
  spruce: {
    near: () => {
      const p = [part(cyl(0.18, 0.3, 2.4, 6), '#4a3628', { y: 1.2 })];
      const tiers = [[2.6, 2.6, 1.6], [2.2, 2.4, 3.0], [1.75, 2.2, 4.3], [1.3, 2.0, 5.5], [0.85, 1.8, 6.6], [0.45, 1.4, 7.6]];
      tiers.forEach(([r, h, y], i) => p.push(part(cone(r, h, 8), '#1f3d27', { y: y + h / 2 - 0.3, top: '#2e5233', leaf: 0.7, jitter: 0.12, seed: i, ry: i * 0.7 })));
      return merge(p);
    },
    far: () => merge([part(cyl(0.18, 0.3, 2, 4), '#4a3628', { y: 1 }), part(cone(2.5, 5.2, 6), '#1f3d27', { y: 4.0, leaf: 0.7, top: '#2e5233' }), part(cone(1.4, 3.4, 6), '#1f3d27', { y: 6.6, leaf: 0.7, top: '#2e5233' })]),
    trunk: 0.3, height: 8.5, deciduous: 0,
  },
  olive: {
    near: () => merge([
      limb([0, 0, 0], [0.4, 1.6, 0.2], 0.32, 0.24, '#6a5e4c', { jitter: 0.08 }),
      limb([0.4, 1.5, 0.2], [-0.3, 2.6, -0.1], 0.24, 0.16, '#6a5e4c', { jitter: 0.06 }),
      limb([0.3, 1.8, 0.2], [1.2, 2.5, 0.6], 0.14, 0.08, '#6a5e4c'),
      blob(1.6, '#6c7f52', '#94a578', -0.2, 3.0, 0, 1, { sy: 0.7 }),
      blob(1.2, '#6c7f52', '#94a578', 1.1, 2.7, 0.6, 0, { sy: 0.7 }),
      blob(1.1, '#6c7f52', '#94a578', -1.0, 2.6, -0.5, 0, { sy: 0.7 }),
    ]),
    far: () => merge([part(cyl(0.2, 0.3, 2.2, 4), '#6a5e4c', { y: 1.1 }), blob(2.0, '#6c7f52', '#94a578', 0, 2.9, 0, 0, { sy: 0.7 })]),
    trunk: 0.32, height: 4, deciduous: 0,
  },
  cypress: {
    near: () => merge([part(cyl(0.16, 0.24, 1.4, 6), '#4d3a2a', { y: 0.7 }), blob(1.0, '#26442a', '#355e37', 0, 4.4, 0, 1, { sy: 3.6, sx: 1.05 }), blob(0.6, '#26442a', '#355e37', 0, 7.6, 0, 0, { sy: 2.2 })]),
    far: () => merge([part(cyl(0.16, 0.24, 1.4, 4), '#4d3a2a', { y: 0.7 }), blob(1.0, '#26442a', '#355e37', 0, 4.6, 0, 0, { sy: 4.0 })]),
    trunk: 0.24, height: 9, deciduous: 0,
  },
  palm: {
    near: () => {
      const p = [];
      let x = 0, y = 0;
      for (let i = 0; i < 6; i++) {
        const nx = x + 0.16 + i * 0.05, ny = y + 1.5;
        p.push(limb([x, y, 0], [nx, ny, 0], 0.26 - i * 0.02, 0.24 - i * 0.02, i % 2 ? '#8a6f4e' : '#7a6044', { sides: 6 }));
        x = nx;
        y = ny;
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3, droop = i % 2 ? -0.75 : -0.45;
        const g = cone(0.55, 3.6, 3);
        p.push(part(g, '#476f2e', { sz: 0.18, rz: -Math.PI / 2 + droop, ry: a, x: x + Math.cos(a) * 1.5, y: y + 0.1 + (i % 2 ? -0.5 : -0.2), z: -Math.sin(a) * 1.5, leaf: 1, top: '#5f8a3c' }));
      }
      p.push(part(ico(0.28, 0), '#7a5a2a', { x: x + 0.2, y: y - 0.3, z: 0.1 }), part(ico(0.26, 0), '#7a5a2a', { x: x - 0.15, y: y - 0.35, z: -0.2 }));
      return merge(p);
    },
    far: () => merge([limb([0, 0, 0], [1.2, 9, 0], 0.26, 0.2, '#7a6044', { sides: 4 }), part(ico(2.2, 0), '#476f2e', { x: 1.2, y: 8.8, sy: 0.35, leaf: 1 })]),
    trunk: 0.28, height: 9.5, deciduous: 0,
  },
  bamboo: {
    near: () => {
      const p = [];
      const r = mulberry32(7);
      for (let i = 0; i < 7; i++) {
        const a = r() * TAU, d = r() * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 6 + r() * 4;
        p.push(part(cyl(0.06, 0.08, h, 5, 6), '#6f9a3a', { x, y: h / 2, z, leaf: 0.6, bands: ['#a7b86a', 0.12] }));
        for (let k = 0; k < 3; k++) p.push(blob(0.55 + r() * 0.3, '#5e8a34', '#7fae4d', x + (r() - 0.5) * 0.8, h * (0.6 + k * 0.17), z + (r() - 0.5) * 0.8, 0, { sy: 0.45 }));
      }
      return merge(p);
    },
    far: () => merge([part(cyl(0.5, 0.6, 8, 5), '#6f9a3a', { y: 4, leaf: 0.6 }), blob(1.3, '#5e8a34', '#7fae4d', 0, 7, 0, 0, { sy: 1.6 })]),
    trunk: 0.7, height: 9, deciduous: 0,
  },
  sakura: {
    near: () => merge([
      part(cyl(0.24, 0.38, 2.6, 7, 2), '#4a3530', { y: 1.3, jitter: 0.05 }),
      limb([0, 2.2, 0], [1.6, 3.4, 0.4], 0.18, 0.08, '#4a3530'),
      limb([0, 2.3, 0], [-1.5, 3.3, -0.5], 0.18, 0.08, '#4a3530'),
      blob(2.0, '#5a8a3a', '#7aa652', 0, 4.0, 0, 1, { sy: 0.7, sx: 1.2 }),
      blob(1.5, '#5a8a3a', '#7aa652', 1.6, 3.7, 0.5, 0, { sy: 0.7 }),
      blob(1.5, '#5a8a3a', '#7aa652', -1.5, 3.6, -0.5, 0, { sy: 0.7 }),
    ]),
    far: () => merge([part(cyl(0.24, 0.38, 2.6, 4), '#4a3530', { y: 1.3 }), blob(2.6, '#5a8a3a', '#7aa652', 0, 3.9, 0, 0, { sy: 0.65, sx: 1.2 })]),
    trunk: 0.38, height: 5.5, deciduous: 1, spring: '#f2b6cc',
  },
  maple: {
    near: () => merge([
      part(cyl(0.2, 0.3, 2.4, 6, 2), '#4c3a2e', { y: 1.2 }),
      limb([0, 2.0, 0], [1.0, 3.1, 0.3], 0.14, 0.07, '#4c3a2e'),
      blob(1.7, '#8a7a34', '#a99a4a', 0, 3.7, 0, 1, { sy: 0.75 }),
      blob(1.2, '#8a7a34', '#a99a4a', 1.1, 3.4, 0.4, 0, { sy: 0.8 }),
      blob(1.2, '#8a7a34', '#a99a4a', -1.0, 3.5, -0.4, 0, { sy: 0.8 }),
    ]),
    far: () => merge([part(cyl(0.2, 0.3, 2.4, 4), '#4c3a2e', { y: 1.2 }), blob(2.1, '#8a7a34', '#a99a4a', 0, 3.6, 0, 0, { sy: 0.75 })]),
    trunk: 0.3, height: 5, deciduous: 1, autumn: '#c0331a',
  },
  jungle: {
    near: () => {
      const p = [part(cyl(0.42, 0.7, 12, 8, 3), '#6a5a44', { y: 6, jitter: 0.08 })];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        p.push(part(cone(0.9, 2.6, 3), '#6a5a44', { sz: 0.2, ry: a, x: Math.cos(a) * 0.5, y: 1.1, z: -Math.sin(a) * 0.5 }));
      }
      p.push(blob(4.2, '#2c5527', '#3f6e33', 0, 12.6, 0, 1, { sy: 0.42 }));
      p.push(blob(3.0, '#2c5527', '#3f6e33', 2.2, 10.8, 1.0, 0, { sy: 0.45 }));
      p.push(blob(2.6, '#2c5527', '#3f6e33', -2.0, 9.8, -1.2, 0, { sy: 0.5 }));
      for (let i = 0; i < 5; i++) {
        const a = i * 1.7, d = 1.5 + (i % 3);
        p.push(part(cyl(0.04, 0.04, 4 + i % 3, 3), '#35522a', { x: Math.cos(a) * d, y: 10.5 - (2 + (i % 3)) , z: Math.sin(a) * d, leaf: 1 }));
      }
      return merge(p);
    },
    far: () => merge([part(cyl(0.45, 0.7, 12, 4), '#6a5a44', { y: 6 }), blob(4.4, '#2c5527', '#3f6e33', 0, 12.3, 0, 0, { sy: 0.45 })]),
    trunk: 0.7, height: 14, deciduous: 0,
  },
  acacia: {
    near: () => merge([
      limb([0, 0, 0], [0.2, 2.2, 0], 0.22, 0.17, '#6b5640'),
      limb([0.2, 2.1, 0], [1.4, 3.6, 0.4], 0.14, 0.09, '#6b5640'),
      limb([0.2, 2.1, 0], [-1.1, 3.7, -0.5], 0.14, 0.09, '#6b5640'),
      blob(2.6, '#6f7a3a', '#8a9450', 0.2, 4.1, 0, 1, { sy: 0.28, sx: 1.2 }),
    ]),
    far: () => merge([part(cyl(0.15, 0.22, 3, 4), '#6b5640', { y: 1.5 }), blob(2.8, '#6f7a3a', '#8a9450', 0, 4.0, 0, 0, { sy: 0.3, sx: 1.2 })]),
    trunk: 0.22, height: 4.5, deciduous: 0,
  },
  dead: {
    near: () => merge([
      part(cyl(0.18, 0.36, 4.6, 6, 2), '#5d544a', { y: 2.3, jitter: 0.06 }),
      limb([0, 3.0, 0], [1.4, 4.4, 0.3], 0.12, 0.04, '#5d544a'),
      limb([0, 3.6, 0], [-1.1, 5.2, -0.4], 0.1, 0.03, '#5d544a'),
      limb([0, 2.2, 0], [0.4, 3.0, -1.2], 0.1, 0.03, '#5d544a'),
    ]),
    far: () => merge([part(cyl(0.18, 0.36, 4.6, 4), '#5d544a', { y: 2.3 }), limb([0, 3.0, 0], [1.2, 4.2, 0], 0.12, 0.05, '#5d544a', { sides: 3 })]),
    trunk: 0.36, height: 5, deciduous: 0,
  },
  blight: {
    near: () => merge([
      limb([0, 0, 0], [0.5, 2.6, 0.2], 0.4, 0.26, '#2a2230', { jitter: 0.08 }),
      limb([0.5, 2.5, 0.2], [-0.2, 4.6, -0.2], 0.26, 0.12, '#2a2230', { jitter: 0.05 }),
      limb([0.4, 2.8, 0.2], [1.9, 3.9, 0.8], 0.12, 0.03, '#2a2230'),
      limb([-0.1, 4.0, -0.1], [-1.6, 5.0, -0.9], 0.1, 0.03, '#2a2230'),
      part(ico(0.28, 0), '#b45cff', { x: 1.6, y: 3.6, z: 0.7 }),
      part(ico(0.22, 0), '#b45cff', { x: -1.4, y: 4.7, z: -0.8 }),
    ]),
    far: () => merge([limb([0, 0, 0], [0.3, 4.5, 0], 0.4, 0.14, '#2a2230', { sides: 4 }), limb([0.2, 3, 0], [1.6, 4, 0.6], 0.12, 0.04, '#2a2230', { sides: 3 })]),
    trunk: 0.4, height: 5, deciduous: 0,
  },
  bush: {
    near: () => merge([blob(0.9, '#46682c', '#62883e', 0, 0.55, 0, 1, { sy: 0.75 }), blob(0.65, '#46682c', '#62883e', 0.7, 0.45, 0.3, 0), blob(0.6, '#46682c', '#62883e', -0.6, 0.4, -0.2, 0)]),
    far: () => merge([blob(1.1, '#46682c', '#62883e', 0, 0.5, 0, 0, { sy: 0.7 })]),
    trunk: 0, height: 1.3, deciduous: 1,
  },
  reed: {
    near: () => {
      const p = [];
      const r = mulberry32(11);
      for (let i = 0; i < 9; i++) {
        const x = (r() - 0.5) * 1.2, z = (r() - 0.5) * 1.2, h = 1.2 + r() * 0.9;
        p.push(part(cone(0.05, h, 3), '#7d8c4a', { x, y: h / 2, z, leaf: 1, top: '#a5ad6a', rx: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.3 }));
        if (i % 3 === 0) p.push(part(cyl(0.05, 0.05, 0.3, 4), '#5a3a22', { x, y: h * 0.9, z, leaf: 1 }));
      }
      return merge(p);
    },
    far: () => merge([part(cone(0.6, 1.8, 4), '#7d8c4a', { y: 0.9, leaf: 1 })]),
    trunk: 0, height: 2, deciduous: 0,
  },
  rock: {
    near: () => merge([part(dode(1, 1), '#8b877f', { sx: 1.4, sy: 0.75, sz: 1.1, jitter: 0.22, jfreq: 1.3, top: '#9d9a92' })]),
    far: () => merge([part(dode(1, 0), '#8b877f', { sx: 1.4, sy: 0.75, sz: 1.1, jitter: 0.15 })]),
    trunk: 1.1, height: 1, deciduous: 0, rock: 1,
  },
  boulder: {
    near: () => merge([part(ico(1, 1), '#87837b', { sx: 2.3, sy: 1.6, sz: 2.0, jitter: 0.32, jfreq: 0.9, top: '#9a968e' }), part(dode(0.8, 0), '#87837b', { x: 1.6, y: -0.3, z: 0.9, jitter: 0.15 })]),
    far: () => merge([part(ico(1, 0), '#87837b', { sx: 2.3, sy: 1.6, sz: 2.0, jitter: 0.25 })]),
    trunk: 2.0, height: 2.5, deciduous: 0, rock: 1,
  },
};
export const SPECIES = Object.keys(MODELS);
const SP = Object.fromEntries(SPECIES.map((k, i) => [k, i]));

// What grows where: forest mix, open-country mix and densities per land.
const FLORA = {
  vale: { forest: { oak: 4, birch: 2, pine: 1.2 }, open: { oak: 1, bush: 3, birch: 0.3 }, openD: 0.035, rock: 0.04 },
  aldmark: { forest: { oak: 3, pine: 2, birch: 1, spruce: 0.8 }, open: { oak: 1, bush: 3 }, openD: 0.03, rock: 0.05 },
  saltreach: { forest: { olive: 3, cypress: 2.5, pine: 1 }, open: { olive: 2, cypress: 1, bush: 2 }, openD: 0.04, rock: 0.09 },
  skaldheim: { forest: { spruce: 5, pine: 2.5, birch: 0.8 }, open: { spruce: 1, bush: 1 }, openD: 0.025, rock: 0.12 },
  velesk: { forest: { birch: 5, spruce: 3, pine: 1 }, open: { birch: 2, bush: 2 }, openD: 0.035, rock: 0.05 },
  kiyoshu: { forest: { bamboo: 2.5, maple: 2, pine: 2, sakura: 1.2 }, open: { sakura: 1, maple: 1, bush: 2 }, openD: 0.03, rock: 0.07 },
  qadir: { forest: { palm: 4, acacia: 1 }, open: { acacia: 0.4, dead: 0.3, bush: 0.6 }, openD: 0.006, rock: 0.1, oasis: 1 },
  suvarna: { forest: { jungle: 5, palm: 1.5, bamboo: 1 }, open: { palm: 1, bush: 3, jungle: 0.6 }, openD: 0.05, rock: 0.04 },
  gloam: { forest: { blight: 4, dead: 2 }, open: { blight: 1, dead: 1 }, openD: 0.02, rock: 0.12 },
};
const ROCK_TINT = ['#9a958c', '#948f86', '#d6cfbe', '#7b7f86', '#8a897f', '#8f8b7c', '#c38d5e', '#8b7b6a', '#4c4157'].map((c) => new THREE.Color(c));
const FLORA_BY_REGION = REGIONS.map((r) => {
  const f = FLORA[r.key];
  const table = (o) => {
    const list = Object.entries(o).map(([k, w]) => [SP[k], w]);
    const tot = list.reduce((s, [, w]) => s + w, 0);
    return { list, tot };
  };
  return { ...f, forestT: table(f.forest), openT: table(f.open) };
});
function pick(t, u) {
  let a = u * t.tot;
  for (const [s, w] of t.list) {
    a -= w;
    if (a <= 0) return s;
  }
  return t.list[t.list.length - 1][0];
}

// ---- material -------------------------------------------------------------
function floraMaterial(shared, sp) {
  const m = MODELS[SPECIES[sp]];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  const own = {
    uDeciduous: { value: m.deciduous },
    uSpringCol: { value: new THREE.Color(m.spring || '#000000') },
    uSpringMix: { value: m.spring ? 1 : 0 },
    uAutumnCol: { value: new THREE.Color(m.autumn || '#d0601c') },
  };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aLeaf;
uniform float uTime, uWind, uDeciduous, uSpringMix, uSnowSeason, uHalf;
uniform vec4 uSeasonW;
uniform vec3 uSpringCol, uAutumnCol;
uniform sampler2D tMat;
${SNOW_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 ip = vec3(instanceMatrix[3]);
float hsh = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);
float sway = (0.35 + aLeaf * 0.65) * max(position.y, 0.0) * 0.016 * uWind;
float wt = uTime * 1.25 + hsh * 6.2832;
transformed.x += sin(wt) * sway;
transformed.z += sin(wt * 0.83 + 1.7) * sway * 0.7;
transformed += objectNormal * sin(uTime * 4.3 + position.x * 3.1 + position.z * 2.3 + hsh * 9.0) * 0.035 * aLeaf * uWind;
if (aLeaf > 0.5) {
  vec3 lc = vColor.rgb;
  lc = mix(lc, uSpringCol, uSeasonW.x * uSpringMix);
  vec3 autumn = mix(vec3(0.62, 0.22, 0.04), vec3(0.75, 0.5, 0.08), hsh);
  autumn = mix(autumn, uAutumnCol * 0.85, step(0.66, hsh));
  lc = mix(lc, autumn * (0.6 + dot(vColor.rgb, vec3(0.6))), uSeasonW.z * uDeciduous);
  lc = mix(lc, lc * vec3(0.72, 0.62, 0.5), uSeasonW.w * uDeciduous);
  vColor.rgb = lc;
}
vec4 tm = texture2D(tMat, (ip.xz + uHalf) / (2.0 * uHalf));
float sn = snowCover(ip.y + position.y * 0.6, tm.b, 1.0, uSnowSeason, hsh - 0.5);
vColor.rgb = mix(vColor.rgb, vec3(0.86, 0.9, 0.96), sn * smoothstep(0.25, 0.85, objectNormal.y) * (0.45 + 0.55 * aLeaf));`);
  };
  mat.customProgramCacheKey = () => 'flora-v1';
  return mat;
}

// ---- the system -----------------------------------------------------------
export class Flora {
  constructor(world, quality) {
    this.world = world;
    this.q = quality;
    this.group = new THREE.Group();
    this.cells = new Map();
    this.treeDist = quality.treeDist;
    this.nearDist = quality.key === 'low' ? 70 : quality.key === 'medium' ? 100 : 140;
    this.density = quality.treeDensity;
    this.shared = {
      uTime: { value: 0 },
      uWind: { value: 1 },
      uSeasonW: { value: new THREE.Vector4(0, 1, 0, 0) },
      uSnowSeason: { value: 0.1 },
      tMat: { value: world.textures.mat },
      uHalf: { value: world.half },
    };
    this.meshes = SPECIES.map((key, sp) => {
      const m = MODELS[key];
      const mat = floraMaterial(this.shared, sp);
      const capN = m.rock ? 1200 : 2000, capF = m.rock ? 2500 : 7000;
      const near = new THREE.InstancedMesh(m.near(), mat, capN);
      const far = new THREE.InstancedMesh(m.far(), mat, capF);
      for (const im of [near, far]) {
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(im.count * 3), 3);
        im.instanceColor.setUsage(THREE.DynamicDrawUsage);
        im.frustumCulled = false;
        im.count = 0;
        im.matrixAutoUpdate = false;
        this.group.add(im);
      }
      near.castShadow = true;
      near.receiveShadow = true;
      far.receiveShadow = false;
      return { near, far, capN, capF, trunk: m.trunk, rock: !!m.rock };
    });
    this._frustum = new THREE.Frustum();
    this._pm = new THREE.Matrix4();
    this._box = new THREE.Box3();
    this._last = new THREE.Vector3(1e9, 0, 0);
    this._lastDir = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._frame = 0;
    this._blockers = [...world.plan.settlements.map((s) => ({ x: s.x, z: s.z, r: s.r + 5 })), ...world.plan.pois.map((p) => ({ x: p.x, z: p.z, r: (p.r || 4) + 4 }))];
    this._lakes = world.plan.lakes;
    this.removed = new Set();
  }

  // Generates the cells within the draw distance of a point, all at once (for loading).
  warm(x, z) {
    const R = this.treeDist + CELL, n = this.world.half * 2 / CELL;
    const c0x = Math.max(0, Math.floor((x - R + this.world.half) / CELL)), c1x = Math.min(n - 1, Math.floor((x + R + this.world.half) / CELL));
    const c0z = Math.max(0, Math.floor((z - R + this.world.half) / CELL)), c1z = Math.min(n - 1, Math.floor((z + R + this.world.half) / CELL));
    for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) this._cell(cx, cz);
  }

  _cell(cx, cz) {
    const key = cz * 1000 + cx;
    let c = this.cells.get(key);
    if (!c) {
      c = this._gen(cx, cz);
      this.cells.set(key, c);
    }
    return c;
  }

  _gen(cx, cz) {
    const w = this.world, H = w.half;
    const x0 = cx * CELL - H, z0 = cz * CELL - H;
    const rng = mulberry32(hash2(cx * 7 + 3, cz * 13 + 5));
    const blockers = this._blockers.filter((b) => b.x + b.r > x0 - 2 && b.x - b.r < x0 + CELL + 2 && b.z + b.r > z0 - 2 && b.z - b.r < z0 + CELL + 2);
    const out = [];
    let minY = Infinity, maxY = -Infinity;
    const blocked = (x, z) => {
      for (const b of blockers) if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r) return true;
      return false;
    };
    const add = (x, y, z, sp, s) => {
      out.push(x, y, z, rng() * TAU, s, sp, rng());
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y + MODELS[SPECIES[sp]].height * s);
    };
    // Trees and bushes.
    for (let gz = 0; gz < CELL; gz += STEP) {
      for (let gx = 0; gx < CELL; gx += STEP) {
        const x = x0 + gx + rng() * STEP, z = z0 + gz + rng() * STEP;
        const u = rng(), u2 = rng(), u3 = rng();
        if (!w.inBounds(x, z)) continue;
        const h = w.heightAt(x, z), wl = w.waterAt(x, z);
        const ri = w.regionAt(x, z), F = FLORA_BY_REGION[ri], R = REGIONS[ri];
        // Reeds at the water's edge.
        if (wl > 0.3 && h < wl + 0.35 && h > wl - 0.5) {
          if (u < 0.55 && !F.oasis && ri !== 8) add(x, Math.max(h, wl - 0.4), z, SP.reed, 0.7 + u2 * 0.6);
          continue;
        }
        if (wl > h - 0.8 || h < 0.8) continue;
        if (w.roadAt(x, z) > 0.02 || blocked(x, z)) continue;
        const slope = w.slopeAt(x, z);
        if (slope > 0.9) continue;
        const treeline = 520 - (520 - 90) * R.cold - 40;
        if (h > treeline) continue;
        let f = w.forestAt(x, z);
        let pOpen = F.openD;
        if (F.oasis) {
          let wet = w.riverDistAt(x, z) < 45 ? 1 : 0;
          for (const l of this._lakes) if (Math.hypot(x - l.x, z - l.z) < l.r + 55) wet = 1;
          f = wet * 0.55;
          pOpen = wet ? 0.03 : F.openD;
        }
        f *= this.density;
        let sp = -1;
        if (u < f * 0.9) sp = pick(F.forestT, u2);
        else if (u < f * 0.9 + pOpen) sp = pick(F.openT, u2);
        else if (u < f * 0.9 + pOpen + 0.012 * (1 - f) && !F.oasis) sp = SP.bush;
        if (sp < 0) continue;
        if (h > treeline - 70 && sp !== SP.spruce && sp !== SP.pine && sp !== SP.bush) sp = ri === 8 ? SP.dead : SP.spruce;
        const s = sp === SP.bush ? 0.7 + u3 * 0.7 : 0.75 + u3 * 0.55;
        add(x, h - 0.15 - slope * 0.5, z, sp, s);
      }
    }
    // Rocks and boulders, more on steep and high ground.
    for (let gz = 0; gz < CELL; gz += 13) {
      for (let gx = 0; gx < CELL; gx += 13) {
        const x = x0 + gx + rng() * 13, z = z0 + gz + rng() * 13;
        const u = rng(), u2 = rng(), u3 = rng();
        if (!w.inBounds(x, z)) continue;
        const h = w.heightAt(x, z);
        if (w.waterAt(x, z) > h - 0.3 || h < 0.3 || w.roadAt(x, z) > 0.02 || blocked(x, z)) continue;
        const slope = w.slopeAt(x, z), ri = w.regionAt(x, z);
        const p = FLORA_BY_REGION[ri].rock + Math.min(slope, 1.4) * 0.22 + (h > 200 ? 0.08 : 0);
        if (u > p) continue;
        const big = u2 < 0.14;
        add(x, h - (big ? 0.6 : 0.25) - slope * 0.4, z, big ? SP.boulder : SP.rock, big ? 0.8 + u3 * 0.9 : 0.35 + u3 * 1.1);
      }
    }
    return { data: new Float32Array(out), n: out.length / 7, x0, z0, minY: minY === Infinity ? 0 : minY, maxY: maxY === -Infinity ? 0 : maxY, key: cz * 1000 + cx };
  }

  // Removes one instance for good (a felled tree, a mined rock): key "cell:index".
  remove(cellKey, i) {
    this.removed.add(`${cellKey}:${i}`);
    this._last.set(1e9, 0, 0);
  }

  update(camera, dt, env = {}) {
    const sh = this.shared;
    sh.uTime.value += dt;
    if (env.wind !== undefined) sh.uWind.value = env.wind;
    const cam = camera.position;
    camera.getWorldDirection(this._dir);
    this._frame++;
    const moved = cam.distanceToSquared(this._last) > 4 || this._dir.dot(this._lastDir) < 0.995 || this._frame % 20 === 0;
    if (!moved) return;
    this._last.copy(cam);
    this._lastDir.copy(this._dir);
    this._pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this._frustum.setFromProjectionMatrix(this._pm);

    const H = this.world.half, R = this.treeDist, n = (H * 2) / CELL;
    const c0x = Math.max(0, Math.floor((cam.x - R + H) / CELL)), c1x = Math.min(n - 1, Math.floor((cam.x + R + H) / CELL));
    const c0z = Math.max(0, Math.floor((cam.z - R + H) / CELL)), c1z = Math.min(n - 1, Math.floor((cam.z + R + H) / CELL));
    const counts = this.meshes.map(() => [0, 0]);
    let budget = 6;
    const R2 = R * R, N2 = this.nearDist * this.nearDist, rockR2 = (R * 0.6) ** 2, bushR2 = (R * 0.45) ** 2;
    for (let cz = c0z; cz <= c1z; cz++) {
      for (let cx = c0x; cx <= c1x; cx++) {
        const x0 = cx * CELL - H, z0 = cz * CELL - H;
        const dx = Math.max(x0 - cam.x, 0, cam.x - x0 - CELL), dz = Math.max(z0 - cam.z, 0, cam.z - z0 - CELL);
        if (dx * dx + dz * dz > R2) continue;
        const key = cz * 1000 + cx;
        let c = this.cells.get(key);
        if (!c) {
          if (budget-- <= 0) {
            this._last.set(1e9, 0, 0);
            continue;
          }
          c = this._cell(cx, cz);
        }
        if (!c.n) continue;
        this._box.min.set(x0 - 4, c.minY - 1, z0 - 4);
        this._box.max.set(x0 + CELL + 4, c.maxY + 1, z0 + CELL + 4);
        if (!this._frustum.intersectsBox(this._box)) continue;
        const d = c.data;
        for (let i = 0; i < c.n; i++) {
          const o = i * 7, x = d[o], z = d[o + 2];
          const d2 = (x - cam.x) ** 2 + (z - cam.z) ** 2;
          if (d2 > R2) continue;
          const sp = d[o + 5], M = this.meshes[sp];
          if (M.rock && d2 > rockR2) continue;
          if (sp === SP.bush && d2 > bushR2) continue;
          if (sp === SP.reed && d2 > bushR2 * 0.5) continue;
          if (this.removed.size && this.removed.has(`${key}:${i}`)) continue;
          const near = d2 < N2 ? 0 : 1, im = near === 0 ? M.near : M.far;
          const k = counts[sp][near];
          if (k >= (near === 0 ? M.capN : M.capF)) continue;
          counts[sp][near] = k + 1;
          const rot = d[o + 3], s = d[o + 4], c1 = Math.cos(rot) * s, s1 = Math.sin(rot) * s;
          const e = im.instanceMatrix.array, b = k * 16;
          e[b] = c1; e[b + 1] = 0; e[b + 2] = -s1; e[b + 3] = 0;
          e[b + 4] = 0; e[b + 5] = s; e[b + 6] = 0; e[b + 7] = 0;
          e[b + 8] = s1; e[b + 9] = 0; e[b + 10] = c1; e[b + 11] = 0;
          e[b + 12] = x; e[b + 13] = d[o + 1]; e[b + 14] = z; e[b + 15] = 1;
          const v = 0.82 + d[o + 6] * 0.32, ca = im.instanceColor.array;
          if (M.rock) {
            const t = ROCK_TINT[this.world.regionAt(x, z)];
            ca[k * 3] = t.r * v * 1.05;
            ca[k * 3 + 1] = t.g * v * 1.05;
            ca[k * 3 + 2] = t.b * v * 1.05;
          } else {
            ca[k * 3] = v * (0.96 + d[o + 6] * 0.08);
            ca[k * 3 + 1] = v;
            ca[k * 3 + 2] = v * (1.04 - d[o + 6] * 0.1);
          }
        }
      }
    }
    this.meshes.forEach((M, sp) => {
      for (const [im, cnt] of [[M.near, counts[sp][0]], [M.far, counts[sp][1]]]) {
        im.count = cnt;
        if (!cnt) continue;
        im.instanceMatrix.clearUpdateRanges();
        im.instanceMatrix.addUpdateRange(0, cnt * 16);
        im.instanceMatrix.needsUpdate = true;
        im.instanceColor.clearUpdateRanges();
        im.instanceColor.addUpdateRange(0, cnt * 3);
        im.instanceColor.needsUpdate = true;
      }
    });
    this.drawn = counts.reduce((s, [a, b]) => s + a + b, 0);
  }

  // Season: weights for bloom, summer, autumn, winter (sum 1) and the snow shift.
  setSeason(weights, snowSeason) {
    this.shared.uSeasonW.value.copy(weights);
    this.shared.uSnowSeason.value = snowSeason;
  }

  // Solid trunks and rocks near a point, for collisions: [{x, z, r}].
  obstaclesNear(x, z, radius, out = []) {
    out.length = 0;
    const H = this.world.half;
    const c0x = Math.floor((x - radius - 3 + H) / CELL), c1x = Math.floor((x + radius + 3 + H) / CELL);
    const c0z = Math.floor((z - radius - 3 + H) / CELL), c1z = Math.floor((z + radius + 3 + H) / CELL);
    for (let cz = c0z; cz <= c1z; cz++) {
      for (let cx = c0x; cx <= c1x; cx++) {
        const c = this.cells.get(cz * 1000 + cx);
        if (!c) continue;
        const d = c.data;
        for (let i = 0; i < c.n; i++) {
          const o = i * 7, sp = d[o + 5], t = MODELS[SPECIES[sp]].trunk;
          if (!t) continue;
          const r = t * d[o + 4], dx = d[o] - x, dz = d[o + 2] - z;
          if (dx * dx + dz * dz < (radius + r) ** 2) {
            if (this.removed.size && this.removed.has(`${c.key}:${i}`)) continue;
            out.push({ x: d[o], z: d[o + 2], r, y: d[o + 1], top: d[o + 1] + MODELS[SPECIES[sp]].height * d[o + 4] * (MODELS[SPECIES[sp]].rock ? 0.75 : 1), rock: !!MODELS[SPECIES[sp]].rock, key: c.key, i, sp: SPECIES[sp] });
          }
        }
      }
    }
    return out;
  }
}
