// Buildings for every culture of Aurelan, built from coloured pieces in local
// space: origin at the middle of the footprint at floor level, front door
// facing +z. Each generator returns { solid, glow, hw, hd, h }: solid and glow
// are geometry lists (glow pieces light up at night), hw/hd are half the
// footprint and h the height, used for collisions.
import * as THREE from 'three';
import { part, cyl, cone, box, sphere } from '../engine/build.js';

const TAU = Math.PI * 2;
const gold = '#d8b440';

export const STYLES = {
  vale: { wall: '#e6dcc2', beam: '#4a3426', roofs: ['#b8995a', '#a88a4e', '#c2a466'], stone: '#8d877c', door: '#5a3a24', trim: '#4a3426', roof: 'gable', frame: 1, chimney: 1, pitch: 0.75 },
  aldmark: { wall: '#ece2cc', beam: '#43302a', roofs: ['#7a3b2a', '#5a4e48', '#8a4a32', '#4e5560'], stone: '#8f8a80', door: '#4a2e1c', trim: '#2a4a7a', roof: 'gable', frame: 1, chimney: 1, pitch: 0.85 },
  saltreach: { wall: '#f2eee6', beam: '#cfc6b4', roofs: ['#b5552e', '#c0663a', '#a84a2a'], stone: '#d8cfbd', door: '#2f6f9a', trim: '#2f6f9a', roof: 'hip', pitch: 0.3 },
  skaldheim: { wall: '#6b5039', beam: '#3a2a1e', roofs: ['#5d6b3a', '#4f5c34', '#4a3a2a'], stone: '#7b7f86', door: '#3a2a1e', trim: '#a8402a', roof: 'turf', chimney: 0, pitch: 1.1 },
  velesk: { wall: '#7d5a3a', beam: '#5a3e28', roofs: ['#4a3a2e', '#3f5a3a', '#5a4a3a'], stone: '#8a897f', door: '#4a2e1c', trim: '#d0a640', roof: 'gable', logs: 1, chimney: 1, pitch: 1.0 },
  kiyoshu: { wall: '#efe7d6', beam: '#5a2e22', roofs: ['#3a4048', '#2e3640', '#45403a'], stone: '#8f8b7c', door: '#5a2e22', trim: '#b23a2a', roof: 'pagoda', frame: 1, platform: 1, pitch: 0.45 },
  qadir: { wall: '#dcbc8c', beam: '#b8956a', roofs: ['#dcbc8c'], domes: ['#3f8aa0', '#d9b45a', '#efe8da'], stone: '#c38d5e', door: '#2f6f7a', trim: '#2f6f7a', roof: 'flat', parapet: 1 },
  suvarna: { wall: '#cfa67c', beam: '#8a5a3a', roofs: ['#8a4a2a', '#9a5a32', '#7a4a3a'], stone: '#a8846a', door: '#7a2a1a', trim: '#d8a23a', roof: 'hip', pitch: 0.55, platform: 1 },
  arcane: { wall: '#e4e0ee', beam: '#3a3a5a', roofs: ['#3a3f6a', '#2e3458', '#4a3a6a'], stone: '#9a98a8', door: '#2a2a4a', trim: '#7a8aff', roof: 'gable', pitch: 1.35, frame: 1 },
  dwarven: { wall: '#7a6a5a', beam: '#3a2e24', roofs: ['#5a5048', '#4a4240'], stone: '#6a6662', door: '#4a3a2a', trim: '#c8964a', roof: 'flat', parapet: 1 },
  elven: { wall: '#e8efe4', beam: '#8aa08a', roofs: ['#4a7a6a', '#5a8a7a', '#3a6a6a'], stone: '#b8c0b4', door: '#3a5a4a', trim: '#d8e0f0', roof: 'pagoda', platform: 1, pitch: 0.6 },
  orc: { wall: '#6a5440', beam: '#3a2a1e', roofs: ['#7a6a4a', '#5a4a34'], stone: '#6a5a4e', door: '#3a2a1e', trim: '#a8302a', roof: 'gable', logs: 1, pitch: 0.7 },
  merfolk: { wall: '#e8f0ec', beam: '#6aa2aa', roofs: ['#4aa0a8', '#e88a7a', '#3a8a9a'], stone: '#c8d8d0', door: '#2a6a7a', trim: '#f0a090', roof: 'hip', pitch: 0.35 },
  nocturne: { wall: '#4a4250', beam: '#2a2230', roofs: ['#2a2430', '#3a2a34'], stone: '#5a5460', door: '#3a1a22', trim: '#a8203a', roof: 'gable', pitch: 1.5, frame: 1 },
  celestial: { wall: '#f6f2e8', beam: '#d8c8a0', roofs: ['#f0e8d0'], domes: ['#f4eedc', '#e8d8a8'], stone: '#e8e0cc', door: '#c8a050', trim: '#ffd27a', roof: 'flat', parapet: 1 },
  fae: { wall: '#d8c8a8', beam: '#6a5a3a', roofs: ['#8a5ab8', '#c84a6a', '#5a8a4a'], stone: '#9a9a8a', door: '#4a3a2a', trim: '#f0c8ff', roof: 'hip', pitch: 0.9 },
  gloam: { wall: '#2e2636', beam: '#1e1824', roofs: ['#241e2c'], stone: '#3a3242', door: '#140f18', trim: '#b45cff', roof: 'gable', pitch: 0.9 },
};

// ---- shape helpers ----------------------------------------------------------
// Triangular prism roof: width w across x, rise h, length l along z, base at y.
function gable(w, h, l, color, y, o = {}) {
  const g = new THREE.CylinderGeometry(1, 1, l, 3);
  g.rotateX(-Math.PI / 2);
  g.scale(w / 1.732, h / 1.5, 1);
  return part(g, color, { y: y + h / 3, ...o });
}
// Square pyramid roof (hip): w x d footprint, rise h, base at y.
function hip(w, d, h, color, y, o = {}) {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
  g.rotateY(Math.PI / 4);
  return part(g, color, { sx: w, sy: h, sz: d, y: y + h / 2, ...o });
}
function dome(r, color, y, o = {}) {
  return part(new THREE.SphereGeometry(r, 14, 7, 0, TAU, 0, Math.PI / 2), color, { y, ...o });
}
const B = (w, h, d, color, x, y, z, o = {}) => part(box(w, h, d), color, { x, y: y + h / 2, z, ...o });
const C = (r0, r1, h, color, x, y, z, sides = 8, o = {}) => part(cyl(r1, r0, h, sides), color, { x, y: y + h / 2, z, ...o });

function pickRoof(st, rng) {
  return st.roofs[Math.floor(rng() * st.roofs.length)];
}

// Windows on a wall: dark recess in the solid, warm pane in the glow list.
function windows(solid, glow, st, w, y, z, count, face = 1, wW = 0.7, wH = 0.9) {
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + (w / (count + 1)) * (i + 1);
    solid.push(B(wW + 0.24, wH + 0.24, 0.1, st.trim || st.beam, x, y - 0.12, z + face * 0.02));
    glow.push(B(wW, wH, 0.08, '#ffc870', x, y, z + face * 0.06));
  }
}
function sideWindows(solid, glow, st, d, y, x, count, wW = 0.7, wH = 0.9) {
  for (let i = 0; i < count; i++) {
    const z = -d / 2 + (d / (count + 1)) * (i + 1);
    for (const s of [-1, 1]) {
      solid.push(B(0.1, wH + 0.24, wW + 0.24, st.trim || st.beam, s * (x + 0.02), y - 0.12, z));
      glow.push(B(0.08, wH, wW, '#ffc870', s * (x + 0.06), y, z));
    }
  }
}

// ---- the common house ---------------------------------------------------------
export function house(styleKey, rng, size = 1) {
  const st = STYLES[styleKey];
  const solid = [], glow = [];
  const w = (5.5 + rng() * 3) * size, d = (5 + rng() * 2.5) * size;
  const floors = size > 1.3 ? 2 : rng() < 0.3 ? 2 : 1;
  const fh = styleKey === 'skaldheim' ? 2.6 : 3.1;
  const base = st.platform ? 0.8 : 0.5;
  const wallH = floors * fh;
  const roofC = pickRoof(st, rng);
  // Foundation (reaches below ground for slopes), walls.
  solid.push(B(w + 0.4, base + 1.5, d + 0.4, st.stone, 0, -1.5, 0));
  if (st.logs) solid.push(part(box(w, wallH, d), st.wall, { y: base + wallH / 2, bands: ['#5e4128', 0.35] }));
  else solid.push(B(w, wallH, d, st.wall, 0, base, 0));
  // Timber frame: corner posts, floor beams, braces.
  if (st.frame) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(B(0.26, wallH, 0.26, st.beam, sx * (w / 2), base, sz * (d / 2)));
    for (let f = 0; f <= floors; f++) {
      const y = base + f * fh - (f === floors ? 0.2 : 0);
      solid.push(B(w + 0.1, 0.22, 0.2, st.beam, 0, y, d / 2), B(w + 0.1, 0.22, 0.2, st.beam, 0, y, -d / 2));
      solid.push(B(0.2, 0.22, d + 0.1, st.beam, w / 2, y, 0), B(0.2, 0.22, d + 0.1, st.beam, -w / 2, y, 0));
    }
    if (styleKey !== 'kiyoshu') for (const sx of [-1, 1]) solid.push(part(box(0.16, fh * 1.15, 0.16), st.beam, { x: sx * w * 0.25, y: base + fh / 2, z: d / 2 + 0.02, rz: sx * 0.55 }));
  }
  // Door and windows.
  solid.push(B(1.1, 2.0, 0.12, st.door, 0, base, d / 2 + 0.03));
  glow.push(B(0.3, 0.3, 0.12, '#ffb24a', 0.85, base + 2.1, d / 2 + 0.25));
  for (let f = 0; f < floors; f++) {
    const y = base + f * fh + 1.6;
    windows(solid, glow, st, w, y, d / 2, f === 0 ? 2 : 3, 1);
    windows(solid, glow, st, w, y, -d / 2, 2, -1);
    sideWindows(solid, glow, st, d, y, w / 2, 1);
  }
  const top = base + wallH;
  let h = top;
  const ov = 0.5;
  switch (st.roof) {
    case 'gable': {
      const rh = (w / 2) * st.pitch * 1.2;
      solid.push(gable(w + ov * 2, rh, d + ov * 2, roofC, top - 0.05));
      solid.push(gable(w - 0.1, rh - 0.1, d - 0.1, st.wall, top - 0.05));
      h = top + rh;
      break;
    }
    case 'turf': {
      const rh = (w / 2) * st.pitch * 1.3;
      solid.push(gable(w + 1.4, rh, d + 0.6, roofC, top - 0.6));
      for (const s of [-1, 1]) solid.push(part(box(0.18, 2.2, 0.18), st.beam, { y: top + rh - 0.2, z: s * (d / 2 + 0.3), rz: 0.5 }), part(box(0.18, 2.2, 0.18), st.beam, { y: top + rh - 0.2, z: s * (d / 2 + 0.3), rz: -0.5 }));
      h = top + rh;
      break;
    }
    case 'hip': {
      const rh = Math.min(w, d) * st.pitch;
      solid.push(hip(w + ov * 2.4, d + ov * 2.4, rh, roofC, top - 0.05));
      h = top + rh;
      break;
    }
    case 'pagoda': {
      const rh = Math.min(w, d) * st.pitch;
      solid.push(hip(w + 2.2, d + 2.2, rh * 0.5, roofC, top - 0.1));
      solid.push(hip(w * 0.75, d * 0.75, rh * 0.8, roofC, top + rh * 0.25));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(part(cone(0.22, 0.9, 4), roofC, { x: sx * (w / 2 + 1.05), y: top + 0.35, z: sz * (d / 2 + 1.05), rz: -sx * 0.6, rx: sz * 0.6 }));
      h = top + rh;
      break;
    }
    case 'flat': {
      solid.push(B(w + 0.2, 0.3, d + 0.2, st.beam, 0, top, 0));
      if (st.parapet) {
        solid.push(B(w + 0.3, 0.7, 0.3, st.wall, 0, top + 0.3, d / 2), B(w + 0.3, 0.7, 0.3, st.wall, 0, top + 0.3, -d / 2));
        solid.push(B(0.3, 0.7, d, st.wall, w / 2, top + 0.3, 0), B(0.3, 0.7, d, st.wall, -w / 2, top + 0.3, 0));
      }
      if (st.domes && rng() < 0.35) solid.push(dome(Math.min(w, d) * 0.3, st.domes[Math.floor(rng() * st.domes.length)], top + 0.3, { x: w * 0.15 }));
      if (rng() < 0.4) solid.push(B(3, 0.1, 2.4, ['#b8402a', '#2f6f7a', '#d9b45a'][Math.floor(rng() * 3)], -w * 0.15, top + 2.0, -d * 0.1), C(0.05, 0.05, 1.8, st.beam, -w * 0.15 + 1.4, top + 0.3, -d * 0.1 + 1.1, 4));
      h = top + 1;
      break;
    }
  }
  if (st.chimney && rng() < 0.75) solid.push(B(0.7, 2.6, 0.7, st.stone, w * 0.28, top + 0.2, -d * 0.2));
  if (st.platform) {
    solid.push(B(w + 1.6, 0.25, d + 1.6, st.beam, 0, base - 0.25, 0));
    for (let i = 0; i < 3; i++) solid.push(B(1.4, 0.18, 0.4, st.stone, 0, (base * i) / 3 - 0.1, d / 2 + 1.0 + (2 - i) * 0.35));
  }
  return { solid, glow, hw: w / 2 + 0.3, hd: d / 2 + 0.3, h };
}

// ---- civic buildings ------------------------------------------------------------
// A tall building with a hanging sign: inns, guild halls, shops.
export function hall(styleKey, rng, kind) {
  const st = STYLES[styleKey];
  const r = house(styleKey, () => 0.95, kind === 'guild' ? 1.55 : 1.4);
  const signCol = { inn: '#c8902a', guild: '#2a5a9a', merchant: '#c8a43a', smith: '#5a5a5a', shop: '#7a4a2a', bank: '#d8b440' }[kind] || '#7a4a2a';
  const y = 3.4, z = r.hd + 0.6;
  r.solid.push(B(0.14, 0.14, 1.6, st.beam, 1.6, y + 0.8, z - 0.5));
  r.solid.push(B(1.2, 0.9, 0.12, signCol, 1.6, y - 0.2, z + 0.2));
  if (kind === 'guild') {
    // Banner poles either side of the door.
    for (const s of [-1, 1]) {
      r.solid.push(C(0.08, 0.08, 7, '#3a2a1e', s * 2.2, 0, z, 5));
      r.solid.push(B(1.1, 2.6, 0.06, '#2a5a9a', s * 2.2 + 0.6, 4, z, { top: '#3a7ac0' }));
      r.solid.push(B(0.5, 0.5, 0.08, '#e8d8a0', s * 2.2 + 0.6, 5.2, z + 0.02));
    }
  }
  if (kind === 'merchant') {
    for (const s of [-1, 1]) {
      r.solid.push(C(0.08, 0.08, 7, '#3a2a1e', s * 2.2, 0, z, 5));
      r.solid.push(B(1.1, 2.6, 0.06, '#c8a43a', s * 2.2 + 0.6, 4, z, { top: '#e8c85a' }));
      r.solid.push(part(cyl(0.3, 0.3, 0.08, 10), '#7a5a1a', { x: s * 2.2 + 0.6, y: 5.2, z: z + 0.06, rx: Math.PI / 2 }));
    }
  }
  return r;
}

export function smithy(styleKey, rng) {
  const st = STYLES[styleKey];
  const solid = [], glow = [];
  solid.push(B(8, 0.4, 7, st.stone, 0, -0.2, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(B(0.3, 3.4, 0.3, st.beam, sx * 3.6, 0.2, sz * 3.1));
  solid.push(hip(9, 8, 1.8, pickRoof(st, rng) || '#5a4a3a', 3.5));
  solid.push(B(2.2, 1.6, 1.8, st.stone, -2.2, 0.2, -1.8));
  glow.push(B(1.2, 0.6, 0.2, '#ff7a2a', -2.2, 0.8, -0.85));
  solid.push(B(0.6, 4.5, 0.6, st.stone, -2.8, 1.8, -2.4));
  solid.push(B(0.9, 0.7, 0.45, '#3a3a3e', 1, 0.2, 0.5), B(1.3, 0.25, 0.5, '#46464c', 1, 0.9, 0.5));
  solid.push(B(1.8, 0.9, 0.9, '#6a4a2a', 2.2, 0.2, -2.2));
  for (let i = 0; i < 4; i++) solid.push(part(box(0.08, 1.3, 0.2), '#9aa0a8', { x: 2.6 - i * 0.35, y: 1.6, z: -2.75, rz: 0.15 }));
  return { solid, glow, hw: 4, hd: 3.5, h: 5.5 };
}

export function stall(styleKey, rng) {
  const st = STYLES[styleKey];
  const solid = [];
  const cloth = ['#b8402a', '#2a6a9a', '#d8a23a', '#4a8a3a', '#8a3a7a', '#e8e0d0'][Math.floor(rng() * 6)];
  solid.push(B(3, 0.9, 1.4, st.beam, 0, 0, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(B(0.12, 2.6, 0.12, st.beam, sx * 1.45, 0, sz * 0.75));
  solid.push(part(box(3.4, 0.08, 2.2), cloth, { y: 2.7, rx: 0.18, bands: ['#f0e8d8', 0.25] }));
  const goods = ['#c8402a', '#e0b030', '#6a9a3a', '#9a5a2a', '#d8d0c0', '#5a3a8a'];
  for (let i = 0; i < 5; i++) solid.push(B(0.42, 0.3, 0.42, goods[Math.floor(rng() * goods.length)], -1.1 + i * 0.55, 0.9, 0.2 * (i % 2)));
  return { solid, glow: [], hw: 1.6, hd: 0.9, h: 2.8 };
}

export function well(styleKey) {
  const st = STYLES[styleKey];
  const solid = [C(1.3, 1.3, 0.9, st.stone, 0, 0, 0, 10), C(1.0, 1.0, 0.1, '#2a4a5a', 0, 0.7, 0, 10)];
  for (const s of [-1, 1]) solid.push(B(0.18, 2.2, 0.18, st.beam, s * 1.1, 0.5, 0));
  solid.push(gable(2.8, 0.9, 1.4, pickRoof(st, () => 0.2), 2.6));
  return { solid, glow: [], hw: 1.4, hd: 1.4, h: 3.5 };
}

export function fountain(styleKey) {
  const st = STYLES[styleKey];
  return { solid: [C(3.2, 3.2, 0.7, st.stone, 0, 0, 0, 14), C(2.9, 2.9, 0.1, '#3a6a7a', 0, 0.55, 0, 14), C(0.5, 0.4, 2.4, st.stone, 0, 0.5, 0, 8), C(1.2, 0.3, 0.4, st.stone, 0, 2.7, 0, 10)], glow: [], hw: 3.2, hd: 3.2, h: 3.2 };
}

export function lamp(styleKey) {
  const st = STYLES[styleKey];
  return { solid: [C(0.09, 0.12, 3.2, st.beam === '#cfc6b4' ? '#4a4a4a' : st.beam, 0, 0, 0, 6), B(0.5, 0.12, 0.5, '#2a2a2a', 0, 3.2, 0)], glow: [B(0.36, 0.5, 0.36, '#ffcf7a', 0, 3.3, 0)], hw: 0.25, hd: 0.25, h: 3.8 };
}

// ---- temples of the faiths ----------------------------------------------------
export function temple(styleKey, rng) {
  const st = STYLES[styleKey];
  const solid = [], glow = [];
  switch (styleKey) {
    case 'vale':
    case 'aldmark': { // The Dawnfaith: a stone chapel with a spire crowned by the rising sun.
      const w = 10, d = 18;
      solid.push(B(w + 0.6, 2, d + 0.6, st.stone, 0, -1.6, 0), B(w, 7, d, '#bdb6a8', 0, 0.4, 0));
      solid.push(gable(w + 1, 5, d + 1, '#4e5560', 7.3));
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) glow.push(B(0.08, 3, 1.1, '#ffd27a', s * (w / 2 + 0.06), 2.4, -6 + i * 4));
      solid.push(B(5, 15, 5, '#bdb6a8', 0, 0.4, d / 2 - 1), hip(5.6, 5.6, 6, '#4e5560', 15.4, { z: d / 2 - 1 }));
      solid.push(part(cyl(1.4, 1.4, 0.2, 16), gold, { y: 22.6, z: d / 2 - 1, rx: Math.PI / 2 }));
      glow.push(part(cyl(0.9, 0.9, 0.25, 16), '#ffe08a', { y: 22.6, z: d / 2 - 1 + 0.05, rx: Math.PI / 2 }));
      solid.push(B(2.2, 3.6, 0.2, '#4a2e1c', 0, 0.4, d / 2 + 1.55));
      glow.push(part(cyl(1.2, 1.2, 0.12, 12), '#ffcf6a', { y: 11, z: d / 2 + 1.55, rx: Math.PI / 2 }));
      return { solid, glow, hw: w / 2 + 0.5, hd: d / 2 + 1.6, h: 23 };
    }
    case 'saltreach': { // The Tidemother: a columned temple above the sea.
      const w = 12, d = 20;
      for (let i = 0; i < 3; i++) solid.push(B(w + 3 - i, 0.5, d + 3 - i, st.stone, 0, -0.5 + i * 0.5, 0));
      solid.push(B(w - 3, 6, d - 4, '#e8e2d4', 0, 1, 0));
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) solid.push(C(0.42, 0.42, 6, '#f2eee6', s * (w / 2 - 0.4), 1, -d / 2 + 1 + i * ((d - 2) / 5), 10));
      for (let i = 1; i < 4; i++) for (const s of [-1, 1]) solid.push(C(0.42, 0.42, 6, '#f2eee6', -w / 2 + 0.4 + i * ((w - 0.8) / 4), 1, s * (d / 2 - 0.4), 10));
      solid.push(B(w + 0.4, 0.8, d + 0.4, '#e8e2d4', 0, 7, 0), gable(w + 0.6, 2.2, d + 0.6, '#c0663a', 7.8));
      glow.push(B(2.4, 3.2, 0.1, '#7ad0ff', 0, 1.3, d / 2 - 2));
      return { solid, glow, hw: w / 2 + 1.5, hd: d / 2 + 1.5, h: 10 };
    }
    case 'skaldheim': { // The Old Hall: a feast hall of the gods, posts carved with serpents.
      const r = house('skaldheim', () => 0.6, 2.2);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) r.solid.push(C(0.3, 0.25, 5, '#5a3e28', s * (r.hw + 0.6), 0, -r.hd + 2 + i * r.hd * 0.8, 6, { bands: ['#a8402a', 0.2] }));
      r.glow.push(B(1.6, 1.2, 0.5, '#ff8a3a', 0, 0.2, r.hd + 1.6));
      return r;
    }
    case 'velesk': { // The Old Grove: a ring of carved pillars around an undying fire.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        solid.push(C(0.42, 0.34, 5.5, '#6a4a30', Math.cos(a) * 6, 0, Math.sin(a) * 6, 6, { bands: ['#d0a640', 0.2] }));
        solid.push(part(sphere(0.5, 6, 4), '#8a6a3a', { x: Math.cos(a) * 6, y: 5.7, z: Math.sin(a) * 6 }));
      }
      solid.push(C(1.6, 1.8, 0.6, st.stone, 0, 0, 0, 10));
      glow.push(part(cone(0.9, 1.8, 7), '#ff9a3a', { y: 1.4 }));
      solid.push(B(3, 3, 2.5, '#7d5a3a', 0, 0, -9), gable(3.6, 2.2, 3.2, '#4a3a2e', 3, { z: -9 }));
      return { solid, glow, hw: 6.5, hd: 10.5, h: 6.5 };
    }
    case 'kiyoshu': { // The Ten Thousand Spirits: a gate of welcome and a three-tier tower.
      solid.push(B(9, 1.2, 9, st.stone, 0, -0.4, 0));
      let y = 0.8, s = 6.4;
      for (let t = 0; t < 3; t++) {
        solid.push(B(s, 2.8, s, st.wall, 0, y, 0));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(B(0.3, 2.8, 0.3, st.beam, sx * s / 2, y, sz * s / 2));
        glow.push(B(1.2, 1.4, 0.1, '#ffcf8a', 0, y + 0.8, s / 2 + 0.05));
        solid.push(hip(s + 3, s + 3, 1.6, '#2e3640', y + 2.7));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(part(cone(0.2, 0.9, 4), '#2e3640', { x: sx * (s / 2 + 1.4), y: y + 3.0, z: sz * (s / 2 + 1.4), rz: -sx * 0.6, rx: sz * 0.6 }));
        y += 3.6;
        s *= 0.72;
      }
      solid.push(C(0.12, 0.05, 3, gold, 0, y, 0, 6));
      const gz = 9;
      for (const sx of [-1, 1]) solid.push(C(0.3, 0.34, 5, '#b23a2a', sx * 2.4, 0, gz, 10));
      solid.push(B(6.8, 0.4, 0.5, '#b23a2a', 0, 4.6, gz), B(7.6, 0.35, 0.6, '#1e1e22', 0, 5.0, gz), B(5.4, 0.3, 0.3, '#b23a2a', 0, 3.7, gz));
      return { solid, glow, hw: 4.6, hd: 4.6, h: y + 3 };
    }
    case 'qadir': { // The Twin Suns: a domed hall between two sun towers.
      const w = 14, d = 14;
      solid.push(B(w, 7, d, st.wall, 0, 0, 0), B(w + 0.4, 0.4, d + 0.4, st.beam, 0, 7, 0));
      solid.push(C(5.2, 5.2, 1.5, st.wall, 0, 7.3, 0, 16), dome(5.2, '#3f8aa0', 8.8));
      for (const s of [-1, 1]) {
        solid.push(C(1.3, 1.5, 18, st.wall, s * (w / 2 + 1.5), 0, d / 2 - 1, 10), C(1.7, 1.7, 0.6, st.beam, s * (w / 2 + 1.5), 14, d / 2 - 1, 10));
        solid.push(part(cyl(1.3, 1.3, 0.2, 14), gold, { x: s * (w / 2 + 1.5), y: 19.6, z: d / 2 - 1, rx: Math.PI / 2 }));
        glow.push(B(0.6, 1.2, 0.1, '#ffd27a', s * (w / 2 + 1.5), 15.5, d / 2 + 0.55));
      }
      solid.push(part(cyl(1.8, 1.8, 3.6, 12, 1), '#3a2a1e', { y: 1.8, z: d / 2 + 0.02, sx: 0.8, sz: 0.06 }));
      glow.push(B(2.4, 1.2, 0.1, '#ffd27a', 0, 4.6, d / 2 + 0.05));
      return { solid, glow, hw: w / 2 + 3, hd: d / 2 + 0.5, h: 21 };
    }
    case 'suvarna': { // The Lotus Wheel: a stepped tower rising like an opening bud.
      for (let i = 0; i < 4; i++) solid.push(B(16 - i * 1.4, 0.6, 16 - i * 1.4, st.stone, 0, -0.6 + i * 0.6, 0));
      solid.push(B(8, 6, 8, '#c49a6e', 0, 1.8, 0));
      let y = 7.8, s = 7.4;
      for (let t = 0; t < 6; t++) {
        solid.push(B(s, 1.5, s, t % 2 ? '#b8865a' : '#c49a6e', 0, y, 0));
        y += 1.5;
        s *= 0.82;
      }
      solid.push(part(sphere(1.5, 10, 6), gold, { y: y + 0.8, sy: 0.7 }), C(0.12, 0.04, 2.4, gold, 0, y + 1.3, 0, 6));
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) solid.push(C(0.35, 0.35, 4, '#d8b88a', sx * 2.6, 1.8, 4.5 + i * 1.6, 8));
      solid.push(B(6.4, 0.6, 7, '#a8846a', 0, 5.8, 7));
      glow.push(B(1.6, 2.6, 0.1, '#ffcf7a', 0, 1.9, 4.05));
      return { solid, glow, hw: 8, hd: 11, h: y + 3 };
    }
    default: { // The Hollow Court: a broken black spire.
      for (let i = 0; i < 5; i++) solid.push(part(cone(1.4 - i * 0.15, 8 + i * 2, 5), st.wall, { x: Math.cos(i * 1.3) * 3, y: 4 + i, z: Math.sin(i * 1.3) * 3, rz: (i - 2) * 0.08 }));
      glow.push(B(0.3, 6, 0.3, '#b45cff', 0, 0, 0));
      return { solid, glow, hw: 5, hd: 5, h: 16 };
    }
  }
}

// ---- seats of power --------------------------------------------------------------
export function keep(styleKey, rng) {
  const st = STYLES[styleKey];
  const solid = [], glow = [];
  const banner = { aldmark: '#2a4a8a', vale: '#2a4a8a', saltreach: '#2f6f9a', skaldheim: '#a8402a', velesk: '#3f6a3a', kiyoshu: '#b23a2a', qadir: '#d8a23a', suvarna: '#c8602a', gloam: '#6a2a8a' }[styleKey];
  switch (styleKey) {
    case 'aldmark':
    case 'vale': {
      solid.push(B(20, 2, 20, st.stone, 0, -1.6, 0), B(16, 16, 16, '#a39d90', 0, 0.4, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        solid.push(C(3, 3.2, 21, '#9a9488', sx * 8, 0, sz * 8, 12), part(cone(3.6, 6, 12), '#3e4a5e', { x: sx * 8, y: 24, z: sz * 8 }));
        solid.push(B(0.08, 3.2, 1.6, banner, sx * 8 + sx * 3.05, 14, sz * 8, { ry: Math.PI / 2 }));
        glow.push(B(0.8, 1.2, 0.1, '#ffc870', sx * 8, 17, sz * 8 + sz * 3.05));
      }
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) solid.push(B(1.2, 1.2, 1, '#a39d90', -7.2 + i * 2.4, 16.4, s * 7.6));
      solid.push(B(4, 6, 0.4, '#3a2a1e', 0, 0.4, 8.1));
      for (let i = 0; i < 3; i++) glow.push(B(1, 1.6, 0.1, '#ffc870', -4 + i * 4, 10, 8.06));
      solid.push(B(2.4, 4, 0.1, banner, 0, 9, 8.1));
      return { solid, glow, hw: 11, hd: 11, h: 30 };
    }
    case 'saltreach': { // The Hall of the Many Voices, seat of the Republic's council.
      const r = temple('saltreach', rng);
      r.solid.push(C(6, 6, 2, '#e8e2d4', 0, 10, 0, 16), dome(6, '#c8c0b0', 12));
      r.h = 18;
      return r;
    }
    case 'skaldheim': {
      const r = house('skaldheim', () => 0.8, 3.2);
      r.solid.push(B(r.hw * 2 + 6, 1.6, r.hd * 2 + 6, '#6a6a4a', 0, -1.4, 0));
      for (const s of [-1, 1]) r.solid.push(B(0.5, 7, 0.5, '#3a2a1e', s * 3, 0, r.hd + 1), B(1.4, 3, 0.08, banner, s * 3, 3, r.hd + 1.3));
      return r;
    }
    case 'velesk': { // The Duke's wooden kremnik: log walls and tent-roofed towers.
      solid.push(part(box(18, 9, 18), '#7d5a3a', { y: 4.5, bands: ['#5e4128', 0.35] }), gable(19, 6, 19, '#3f5a3a', 9));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        solid.push(part(box(4, 15, 4), '#7d5a3a', { x: sx * 9, y: 7.5, z: sz * 9, bands: ['#5e4128', 0.35] }), hip(5, 5, 7, '#3f5a3a', 15, { x: sx * 9, z: sz * 9 }));
        glow.push(B(0.7, 1, 0.1, '#ffc870', sx * 9, 11, sz * 9 + sz * 2.06));
      }
      solid.push(B(3.4, 5, 0.3, '#4a2e1c', 0, 0, 9.05), B(2.2, 3.4, 0.08, banner, 0, 5.5, 9.1));
      return { solid, glow, hw: 11, hd: 11, h: 22 };
    }
    case 'kiyoshu': { // A castle tower on a sloped stone base.
      solid.push(part(box(22, 6, 22), st.stone, { y: 1.5, sx: 1, top: '#9f9b8c' }), part(cone(16.5, 4, 4), st.stone, { y: 2, ry: Math.PI / 4, sy: 1 }));
      let y = 7.5, s = 14;
      for (let t = 0; t < 4; t++) {
        solid.push(B(s, 4, s * 0.85, st.wall, 0, y, 0));
        for (let k = 0; k < 3; k++) glow.push(B(0.9, 1.2, 0.1, '#ffcf8a', -s / 3 + (k * s) / 3, y + 1.8, (s * 0.85) / 2 + 0.06));
        solid.push(hip(s + 3, s * 0.85 + 3, 2, '#2e3640', y + 3.8));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(part(cone(0.3, 1.2, 4), '#2e3640', { x: sx * (s / 2 + 1.4), y: y + 4.2, z: sz * (s * 0.425 + 1.4), rz: -sx * 0.6, rx: sz * 0.6 }));
        y += 4.6;
        s *= 0.74;
      }
      solid.push(part(cone(0.6, 2, 4), gold, { y: y + 1, sx: 1, sz: 0.4 }));
      return { solid, glow, hw: 12, hd: 12, h: y + 2 };
    }
    case 'qadir': { // The palace beneath the Sunspire.
      solid.push(B(24, 9, 18, st.wall, 0, 0, 0), B(24.6, 0.5, 18.6, st.beam, 0, 9, 0));
      solid.push(C(5, 5, 2, st.wall, -5, 9.4, 0, 16), dome(5, '#d9b45a', 11.4, { x: -5 }));
      solid.push(C(3.4, 3.4, 1.5, st.wall, 6, 9.4, 3, 16), dome(3.4, '#3f8aa0', 10.9, { x: 6, z: 3 }));
      solid.push(C(2.2, 2.6, 36, st.wall, 8, 0, -5, 12), C(3, 3, 1, st.beam, 8, 30, -5, 12), dome(2.2, '#d9b45a', 36, { x: 8, z: -5 }));
      solid.push(part(cyl(2, 2, 0.25, 16), '#d8b440', { x: 8, y: 40, z: -5, rx: Math.PI / 2 }));
      glow.push(part(cyl(1.4, 1.4, 0.3, 16), '#ffe08a', { x: 8, y: 40, z: -4.95, rx: Math.PI / 2 }));
      for (let i = 0; i < 5; i++) {
        solid.push(part(cyl(1.2, 1.2, 3.2, 10, 1), '#3a2a1e', { x: -8 + i * 4, y: 1.6, z: 9.02, sz: 0.05 }));
        glow.push(B(0.9, 1.4, 0.1, '#ffd27a', -8 + i * 4, 5.2, 9.05));
      }
      return { solid, glow, hw: 12.5, hd: 9.5, h: 41 };
    }
    case 'suvarna': {
      const r = temple('suvarna', rng);
      for (const s of [-1, 1]) {
        r.solid.push(B(9, 7, 12, '#c49a6e', s * 13, 0, 0), hip(11, 14, 4, '#8a4a2a', 7, { x: s * 13 }));
        r.glow.push(B(0.1, 1.4, 1, '#ffcf7a', s * 17.55, 3, 0));
      }
      r.hw = 18;
      return r;
    }
    default: { // The Hollow Citadel.
      solid.push(B(30, 14, 30, '#2a2230', 0, 0, 0));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU, h = 18 + (i % 3) * 8;
        solid.push(C(3.2, 4, h, '#2e2636', Math.cos(a) * 17, 0, Math.sin(a) * 17, 7), part(cone(3.6, 6 + (i % 2) * 5, 7), '#1e1824', { x: Math.cos(a) * 17, y: h + 3, z: Math.sin(a) * 17, rz: (i % 2 ? 0.2 : -0.15) }));
        glow.push(B(0.4, 3, 0.4, '#b45cff', Math.cos(a) * 20.3, h * 0.6, Math.sin(a) * 20.3));
      }
      solid.push(part(cone(8, 34, 6), '#241e2c', { y: 31, jitter: 0.8 }));
      glow.push(part(cone(3, 6, 6), '#ff8a4a', { y: 17, jitter: 0.3 }));
      return { solid, glow, hw: 21, hd: 21, h: 48 };
    }
  }
}

// Wall segment along +x from 0 to len, with crenellations; tower: round, with roof.
export function wallSegment(styleKey, len, h = 7) {
  const st = STYLES[styleKey];
  const stone = styleKey === 'velesk' || styleKey === 'skaldheim' ? '#6a4a30' : styleKey === 'qadir' ? st.wall : st.stone;
  const solid = [part(box(len, h + 2, 2.2), stone, { x: len / 2, y: h / 2 - 1, bands: styleKey === 'velesk' || styleKey === 'skaldheim' ? ['#4e3622', 0.3] : null })];
  for (let x = 0.8; x < len - 0.4; x += 2) solid.push(B(1, 1, 2.2, stone, x, h, 0));
  return solid;
}
export function tower(styleKey, h = 11) {
  const st = STYLES[styleKey];
  const roofC = { aldmark: '#3e4a5e', vale: '#3e4a5e', velesk: '#3f5a3a', kiyoshu: '#2e3640', skaldheim: '#4a3a2a' }[styleKey];
  const stone = styleKey === 'velesk' || styleKey === 'skaldheim' ? '#6a4a30' : styleKey === 'qadir' ? st.wall : st.stone;
  const solid = [C(3, 3.2, h + 2, stone, 0, -2, 0, 10)];
  if (roofC) solid.push(part(cone(3.6, 4.5, 10), roofC, { y: h + 2.2 }));
  else for (let i = 0; i < 8; i++) solid.push(B(0.9, 1, 0.9, stone, Math.cos((i / 8) * TAU) * 2.6, h, Math.sin((i / 8) * TAU) * 2.6));
  return solid;
}

// ---- landmarks -------------------------------------------------------------------
// Waystones: travel points marked by a carved stone and a floating rune.
export function waystone(stoneHex) {
  const solid = [C(2.4, 2.6, 0.5, stoneHex, 0, -0.2, 0, 8), part(box(1.1, 4.2, 0.8), stoneHex, { y: 2.3, jitter: 0.06, top: '#c8c4bc' }), part(cone(0.6, 1, 4), stoneHex, { y: 4.9, ry: Math.PI / 4, sx: 1.3 })];
  const glow = [B(0.5, 0.9, 0.1, '#6ae0ff', 0, 2.4, 0.42), B(0.5, 0.9, 0.1, '#6ae0ff', 0, 2.4, -0.42)];
  return { solid, glow, hw: 1.2, hd: 1.2, h: 5.4 };
}

// The Great Beacons: stone towers with a lantern cage that burns once relit.
export function beaconTower(stoneHex) {
  const solid = [C(5, 5.6, 1.2, stoneHex, 0, -0.6, 0, 10), C(2.4, 3, 13, stoneHex, 0, 0, 0, 8), C(3.2, 3.2, 0.6, '#4a3a2a', 0, 13, 0, 10)];
  for (let i = 0; i < 6; i++) solid.push(B(0.25, 3.4, 0.25, '#2a2420', Math.cos((i / 6) * TAU) * 2.4, 13.6, Math.sin((i / 6) * TAU) * 2.4));
  solid.push(part(cone(3.2, 2.4, 6), '#2a2420', { y: 18.2 }));
  for (let i = 0; i < 3; i++) solid.push(B(1.2, 0.3, 0.6, stoneHex, 3.2, i * 1.1, 2.8 - i * 0.5, { ry: 0.4 }));
  const flame = [part(sphere(1.4, 10, 8), '#ffd27a', { y: 15.4, sy: 1.4 })];
  return { solid, glow: [], flame, hw: 3, hd: 3, h: 19.4 };
}

// Shrines: a small statue of the land's faith with offerings.
export function shrine(styleKey) {
  const st = STYLES[styleKey];
  const solid = [B(3.4, 0.5, 3.4, st.stone, 0, -0.2, 0), B(1.4, 1.4, 1.4, st.stone, 0, 0.3, 0)];
  solid.push(part(cone(0.7, 2.4, 8), '#c8c0b0', { y: 2.9 }), part(sphere(0.38, 8, 6), '#c8c0b0', { y: 4.2 }));
  solid.push(part(cyl(0.6, 0.6, 0.08, 12), '#d8b440', { y: 4.4, z: -0.3, rx: Math.PI / 2 }));
  for (const s of [-1, 1]) solid.push(C(0.25, 0.3, 0.3, '#8a5a3a', s * 1.1, 0.3, 1.1, 6));
  const glow = [part(sphere(0.12, 6, 4), '#ffcf6a', { x: -1.1, y: 0.7, z: 1.1 }), part(sphere(0.12, 6, 4), '#ffcf6a', { x: 1.1, y: 0.7, z: 1.1 })];
  return { solid, glow, hw: 1.7, hd: 1.7, h: 4.8 };
}

// A broken ruin of the old empire, in the land's stone.
export function ruin(stoneHex, rng) {
  const solid = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rng() * 0.3, d = 6 + rng() * 5, h = 1 + rng() * 5;
    if (rng() < 0.55) solid.push(C(0.5, 0.55, h, stoneHex, Math.cos(a) * d, -0.3, Math.sin(a) * d, 8, { jitter: 0.04 }));
    else solid.push(part(box(3 + rng() * 3, h, 0.9), stoneHex, { x: Math.cos(a) * d, y: h / 2 - 0.3, z: Math.sin(a) * d, ry: a + Math.PI / 2, jitter: 0.12 }));
  }
  solid.push(B(9, 0.3, 9, stoneHex, 0, -0.2, 0, { jitter: 0.1 }));
  solid.push(part(box(1.6, 0.9, 1.2), stoneHex, { x: 2, y: 0.3, z: -1.5, ry: 0.5, jitter: 0.1 }));
  return { solid, glow: [], hw: 0, hd: 0, h: 6 };
}

// A monster camp: hide tents, a palisade and a campfire.
export function camp(rng, dark = false) {
  const solid = [], glow = [];
  const hide = dark ? '#3a3040' : '#7a6248';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + rng(), d = 6;
    solid.push(part(cone(2.2, 3, 6), hide, { x: Math.cos(a) * d, y: 1.5, z: Math.sin(a) * d, jitter: 0.1 }));
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    if (i % 5 === 0) continue;
    solid.push(part(cone(0.22, 2.6, 5), '#5a4030', { x: Math.cos(a) * 11, y: 1.1, z: Math.sin(a) * 11, rz: Math.cos(a) * 0.15, rx: -Math.sin(a) * 0.15 }));
  }
  solid.push(C(1.1, 1.2, 0.3, '#5a5a5a', 0, 0, 0, 8));
  for (let i = 0; i < 4; i++) solid.push(part(cyl(0.12, 0.12, 1.6, 5), '#4a3020', { y: 0.35, ry: (i / 4) * Math.PI, rz: Math.PI / 2 }));
  glow.push(part(cone(0.6, 1.3, 6), '#ff8a3a', { y: 0.9 }));
  solid.push(B(1, 0.9, 1, '#7a5a3a', 3, 0, -2), B(0.9, 0.8, 0.9, '#6a4a2a', 3.4, 0, -0.9, { ry: 0.4 }));
  return { solid, glow, hw: 0, hd: 0, h: 3 };
}

// A fairy ring: glowing mushrooms around a circle of old standing stones.
export function fairyRing(rng, r = 7) {
  const solid = [], glow = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + rng() * 0.15, rr = r + (rng() - 0.5) * 0.8, s = 0.6 + rng() * 0.7;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    solid.push(C(0.07 * s, 0.09 * s, 0.5 * s, '#efe6d0', x, 0, z, 6));
    glow.push(part(new THREE.SphereGeometry(0.28 * s, 8, 4, 0, TAU, 0, Math.PI / 2), i % 3 ? '#b08aff' : '#7affd8', { x, y: 0.48 * s, z }));
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3, x = Math.cos(a) * (r + 3.5), z = Math.sin(a) * (r + 3.5);
    solid.push(B(0.9, 2.6 + rng() * 1.4, 0.6, '#8a8a7a', x, -0.3, z, { ry: a, jitter: 0.06 }));
    glow.push(B(0.3, 0.3, 0.05, '#c8f0ff', x + Math.cos(a) * -0.32, 1.4, z + Math.sin(a) * -0.32, { ry: a + Math.PI / 2 }));
  }
  return { solid, glow, hw: 0, hd: 0, h: 3 };
}
export function campfire() {
  const solid = [C(1.1, 1.2, 0.3, '#5a5a5a', 0, 0, 0, 8)];
  for (let i = 0; i < 4; i++) solid.push(part(cyl(0.12, 0.12, 1.6, 5), '#4a3020', { y: 0.35, ry: (i / 4) * Math.PI, rz: Math.PI / 2 }));
  return { solid, glow: [part(cone(0.6, 1.3, 6), '#ff8a3a', { y: 0.9 })], hw: 0, hd: 0, h: 1 };
}

// Tents for travellers and the Lanternkeepers.
export function tent(rng, color = '#c8b48a') {
  const solid = [gable(3.4, 2.4, 4, color, 0), B(0.1, 2.6, 0.1, '#4a3020', 0, 0, 2.05), B(0.1, 2.6, 0.1, '#4a3020', 0, 0, -2.05)];
  return { solid, glow: [], hw: 1.8, hd: 2.1, h: 2.6 };
}

// Piers for harbours: a deck on posts reaching into the water.
export function pier(len, styleKey) {
  const st = STYLES[styleKey];
  const solid = [B(3, 0.3, len, '#7a5a3a', 0, 1.0, len / 2)];
  for (let z = 1; z < len; z += 3) for (const s of [-1, 1]) solid.push(C(0.18, 0.18, 6, st.beam === '#cfc6b4' ? '#6a4a30' : st.beam, s * 1.4, -4.6, z, 6));
  return solid;
}
