// Characters and creatures: each one is a single skinned mesh (one draw call)
// built from coloured pieces bound rigidly to bones, animated procedurally.
// Body plans: humanoid (every species, plus giants and monsters), quadruped,
// flyer, serpent and floater. Poses are targets per bone that the bones ease
// toward, so states blend on their own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, cyl, cone, ico, box, sphere } from '../engine/build.js';

// Vertex colours above 1.0 glow (eyes, gems, Hollow marks). Each material has
// its own flash (hit) and fade (death) uniforms; all share one shader program.
export function rigMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 });
  m.userData.uFlash = { value: 0 };
  m.userData.uFade = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFlash = m.userData.uFlash;
    sh.uniforms.uFade = m.userData.uFade;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uFlash;\nuniform float uFade;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= min(vColor.rgb, vec3(1.0));\nif (uFade > 0.0 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) < uFade) discard;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor.rgb - 1.0, vec3(0.0)) * 2.5 + vec3(uFlash * 0.9);');
  };
  m.customProgramCacheKey = () => 'rig-v2';
  return m;
}
export const RIG_MATERIAL = rigMaterial();
const lerp = (a, b, t) => a + (b - a) * t;

// ---- species and looks ----------------------------------------------------------
export const SPECIES = {
  human: { label: 'Human', scale: 1, build: 1, legs: 1, skins: ['#f2cba8', '#e0ad86', '#c68e62', '#9a6440', '#6a4028'] },
  aelfar: { label: 'Aelfar', scale: 1.06, build: 0.86, legs: 1.06, skins: ['#f5dfcb', '#ead0b8', '#d9c0a8', '#cfd8c4'], ears: 'long' },
  dvergr: { label: 'Dvergr', scale: 0.84, build: 1.42, legs: 0.74, skins: ['#e8b896', '#d09a78', '#b07a5a'], beard: 1 },
  vulpkin: { label: 'Vulpkin', scale: 0.96, build: 0.94, legs: 1, skins: ['#d2763a', '#c89a68', '#a05a32', '#e6ddd0'], ears: 'fox', tail: 'fox', muzzle: 1 },
  kestrin: { label: 'Kestrin', scale: 1, build: 0.9, legs: 1.04, skins: ['#8a7a64', '#5a6478', '#b8ad98', '#6a5040'], ears: 'none', crest: 1, beak: 1 },
  merrow: { label: 'Merrow', scale: 1.02, build: 1, legs: 1, skins: ['#6aa2aa', '#5a8ca4', '#7ab4a2', '#8ab0c0'], ears: 'fin' },
  taurkin: { label: 'Taurkin', scale: 1.2, build: 1.55, legs: 1, skins: ['#6a4a32', '#3e2e24', '#a88a6a', '#d8ccb8'], ears: 'cow', tail: 'tuft', horns: 1, muzzle: 2 },
  orc: { label: 'Orc', scale: 1.1, build: 1.38, legs: 1, skins: ['#7a9a5a', '#5a7a4a', '#8a8a6a', '#6a7a7a', '#9aa078'], ears: 'point', tusks: 1 },
  goblin: { label: 'Goblin', scale: 0.7, build: 0.85, legs: 0.82, skins: ['#8aaa4a', '#6a8a3a', '#9a9a5a', '#7a9a6a'], ears: 'long', nose: 1, headScale: 1.3 },
  drakari: { label: 'Drakari', scale: 1.08, build: 1.18, legs: 1.02, skins: ['#8a3a2a', '#2a6a5a', '#c89a3a', '#3a4a7a', '#d8d0c0'], horns: 'back', snout: 1, tail: 'lizard', ridge: 1, eyes: '#f0c040', eyeGlow: 0.4 },
  satyr: { label: 'Satyr', scale: 0.98, build: 0.95, legs: 1, skins: ['#e0b08a', '#c08a62', '#9a6a4a'], horns: 'curl', goat: 1, tail: 'tuft', ears: 'point' },
  wolfkin: { label: 'Wolfkin', scale: 1.06, build: 1.12, legs: 1, skins: ['#8a8a8a', '#5a5048', '#c8c0b0', '#3a3a3a', '#a87a4a'], ears: 'fox', tail: 'fox', muzzle: 1 },
  felari: { label: 'Felari', scale: 0.97, build: 0.88, legs: 1.04, skins: ['#e8c890', '#c87a3a', '#3a3a3a', '#f0ece4', '#a89a8a'], ears: 'cat', tail: 'cat', muzzle: 1, eyes: '#7ad04a', eyeGlow: 0.3 },
  lumen: { label: 'Lumen', scale: 1.08, build: 0.92, legs: 1.06, skins: ['#f8ecd8', '#e8d0a8', '#d8b890', '#b8865a'], wings: '#f4f0e8', halo: 1, eyes: '#ffe8a0', eyeGlow: 0.8 },
  fiend: { label: 'Fiendborn', scale: 1.04, build: 1.05, legs: 1, skins: ['#9a3a3a', '#6a3a7a', '#3a2a3a', '#c86a5a', '#4a5a8a'], horns: 'curl', tail: 'devil', eyes: '#ffb040', eyeGlow: 1.2, ears: 'point' },
  nightborn: { label: 'Nightborn', scale: 1.02, build: 0.92, legs: 1.04, skins: ['#ece4ea', '#d8d0dc', '#c8bcc8', '#b8a8b4'], fangs: 1, eyes: '#d02a3a', eyeGlow: 0.9 },
  kobold: { label: 'Kobold', scale: 0.62, build: 0.9, legs: 0.85, skins: ['#a85a2a', '#6a5a8a', '#4a6a3a', '#8a7a3a'], snout: 1, tail: 'lizard', horns: 1, headScale: 1.3, eyes: '#f0d040', eyeGlow: 0.5 },
  giant: { label: 'Giant', scale: 2.7, build: 1.3, legs: 1, skins: ['#e0ad86', '#c68e62', '#a8b8c8', '#8a9aa8'], beard: 1 },
  fae: { label: 'Fae', scale: 0.42, build: 0.8, legs: 1.05, skins: ['#f4e0f0', '#d8f0e0', '#e0e8ff', '#f8e8c8'], ears: 'long', wings: '#c8f0ff', wingGlow: 1.2, headScale: 1.25 },
};
export const HAIR = ['#2a1d16', '#4a3022', '#7a5232', '#b8894a', '#d8c08a', '#8a3a22', '#e8e4dc', '#3a3a44'];

// Clothing palettes per culture: [shirt, trousers, accent, boots]
export const CULTURE_WEAR = {
  vale: [['#4f7d4a', '#5a4632', '#d8b45a', '#3a2a1e'], ['#8a5a3a', '#4a4036', '#c8a060', '#3a2a1e'], ['#5a6a8a', '#4a3a2e', '#e8d8a0', '#2e241c']],
  aldmark: [['#2a4a7a', '#3a3a40', '#d8b440', '#2a2420'], ['#7a2a2a', '#3a3230', '#d8c890', '#2a2018'], ['#5a5a62', '#3a3a3a', '#a8a8b0', '#2a2420']],
  saltreach: [['#eeeae0', '#3a5a7a', '#2f6f9a', '#6a4a30'], ['#2f6f9a', '#e8e2d4', '#d8b440', '#6a4a30'], ['#c8b890', '#7a6a4a', '#a84a2a', '#5a3a22']],
  skaldheim: [['#6a5a48', '#4a3c30', '#a8402a', '#3a2c22'], ['#4a5a6a', '#3a3028', '#d8d0c0', '#2e241c'], ['#7a3a2a', '#3a3028', '#c8a060', '#2e241c']],
  velesk: [['#e8e2d4', '#3a3a40', '#b8302a', '#2a2420'], ['#b8302a', '#2e2e34', '#e8c860', '#2a2420'], ['#3f6a3a', '#4a3a2e', '#e8e2d4', '#2a2420']],
  kiyoshu: [['#2e3a5a', '#2a2a30', '#d8c8a0', '#2a2420'], ['#b23a2a', '#e8e2d4', '#2a2a30', '#2a2420'], ['#5a6a4a', '#3a3a30', '#d8b440', '#2a2420']],
  qadir: [['#e8dcc0', '#c8b890', '#2f6f7a', '#7a5a3a'], ['#2f6f7a', '#e8dcc0', '#d8a23a', '#7a5a3a'], ['#a84a2a', '#e0d0b0', '#d8b440', '#6a4a30']],
  suvarna: [['#d8602a', '#e8dcc0', '#d8b440', '#6a4a30'], ['#c8304a', '#d8c8a0', '#d8b440', '#6a4a30'], ['#2a7a5a', '#e8dcc0', '#e8c860', '#6a4a30']],
  gloam: [['#3a2a44', '#2a2230', '#8a4ab8', '#1e1824']],
};

// A coloured piece; opt.glow (0..2) pushes its colour above 1 so it glows.
function piece(g, color, opt) {
  const p = part(g, color, opt);
  if (opt.glow) {
    const c = p.attributes.color.array, k = 1 + opt.glow;
    for (let i = 0; i < c.length; i++) c[i] = c[i] * k + 0.02 * k;
  }
  return p;
}

// ---- skeleton plumbing --------------------------------------------------------------
function makeBones(defs, s) {
  const bones = {}, list = [];
  for (const [name, parent, p] of defs) {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(p[0] * s, p[1] * s, p[2] * s);
    bones[name] = b;
    list.push(b);
    if (parent) bones[parent].add(b);
  }
  const root = list[0];
  root.updateMatrixWorld(true);
  const world = {};
  for (const b of list) world[b.name] = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
  return { bones, list, root, world };
}

// Puts a piece (built around a bone's origin) on that bone.
function onBone(sk, name, g) {
  const w = sk.world[name];
  g.translate(w.x, w.y, w.z);
  const n = g.attributes.position.count, idx = sk.list.findIndex((b) => b.name === name);
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    si[i * 4] = idx;
    sw[i * 4] = 1;
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

function finish(sk, parts, height, plan, own = false) {
  const geo = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  geo.deleteAttribute('aLeaf');
  geo.computeBoundingSphere();
  const mesh = new THREE.SkinnedMesh(geo, own ? rigMaterial() : RIG_MATERIAL);
  mesh.add(sk.root);
  mesh.bind(new THREE.Skeleton(sk.list));
  // A generous fixed bound, so culling never needs the posed vertices.
  mesh.boundingSphere = geo.boundingSphere.clone();
  mesh.boundingSphere.radius *= 1.7;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const obj = new THREE.Group();
  obj.add(mesh);
  const rig = new Rig(obj, mesh, sk.bones, plan, height);
  rig.world = sk.world;
  return rig;
}

// ---- the humanoid ------------------------------------------------------------------
const HUMANOID_BONES = (legs, b) => [
  ['hips', null, [0, 0.96 * legs + 0.02, 0]],
  ['spine', 'hips', [0, 0.1, 0]],
  ['chest', 'spine', [0, 0.2, 0]],
  ['neck', 'chest', [0, 0.27, 0]],
  ['head', 'neck', [0, 0.08, 0]],
  ['lArm', 'chest', [0.19 * b, 0.21, 0]],
  ['lFore', 'lArm', [0, -0.29, 0]],
  ['lHand', 'lFore', [0, -0.26, 0]],
  ['rArm', 'chest', [-0.19 * b, 0.21, 0]],
  ['rFore', 'rArm', [0, -0.29, 0]],
  ['rHand', 'rFore', [0, -0.26, 0]],
  ['lThigh', 'hips', [0.095 * b, -0.04, 0]],
  ['lShin', 'lThigh', [0, -0.44 * legs, 0]],
  ['lFoot', 'lShin', [0, -0.43 * legs, 0]],
  ['rThigh', 'hips', [-0.095 * b, -0.04, 0]],
  ['rShin', 'rThigh', [0, -0.44 * legs, 0]],
  ['rFoot', 'rShin', [0, -0.43 * legs, 0]],
  ['tail', 'hips', [0, 0.02, -0.12]],
];

// o: species, skin, hair, hairStyle, wear [shirt, trousers, accent, boots], outfit
// (tunic | robe | dress | armor | coat | wrap | apron | rags), hat, cloak, fem,
// child, scale, build, beard, eyes (colour), and monster extras: eye1, horns,
// tusks, bullHead, beakFace, claws, shell, wingsBack, tail.
export function buildHumanoid(o = {}) {
  const sp = SPECIES[o.species || 'human'];
  const sc = (o.scale ?? 1) * sp.scale * (o.child ? 0.62 : 1);
  const b = (o.build ?? 1) * sp.build * (o.fem ? 0.9 : 1);
  const legs = sp.legs * (o.legs ?? 1);
  const sk = makeBones(HUMANOID_BONES(legs, b), sc);
  const skin = o.skin || sp.skins[0];
  const [shirt, trousers, accent, boots] = o.wear || CULTURE_WEAR.vale[0];
  const hair = o.hair || HAIR[1];
  const P = [];
  const add = (bone, g, color, opt = {}) => {
    const pc = piece(g, color, opt);
    pc.scale(sc, sc, sc);
    P.push(onBone(sk, bone, pc));
  };
  const headS = (o.child ? 1.22 : o.headScale ?? sp.headScale ?? 1.1);
  // Pelvis, belly, chest.
  add('hips', box(0.33 * b, 0.2, 0.22 * b), trousers, { y: -0.02 });
  add('spine', cyl(0.15 * b, 0.155 * b * (o.fem ? 1.06 : 1), 0.24, 8), shirt, { y: 0.1, sz: 0.78 });
  add('chest', cyl(0.185 * b * (o.fem ? 0.9 : 1), 0.155 * b, 0.32, 8), shirt, { y: 0.12, sz: 0.74 });
  add('chest', sphere(0.075 * b, 6, 5), shirt, { x: 0.18 * b, y: 0.21 });
  add('chest', sphere(0.075 * b, 6, 5), shirt, { x: -0.18 * b, y: 0.21 });
  add('chest', box(0.34 * b, 0.05, 0.25 * b), accent, { y: -0.08 });
  add('neck', cyl(0.05, 0.06, 0.12, 6), skin, { y: 0.03 });
  // Head and face.
  const hy = 0.11 * headS;
  if (o.bullHead) {
    add('head', box(0.24, 0.26, 0.3), skin, { y: hy, z: 0.04, jitter: 0.02 });
    add('head', box(0.18, 0.14, 0.14), skin, { y: hy - 0.06, z: 0.2 });
    for (const s of [-1, 1]) add('head', cone(0.04, 0.3, 5), '#e8e0c8', { x: s * 0.17, y: hy + 0.14, rz: -s * 1.1 });
  } else {
    add('head', ico(0.115 * headS, 1), skin, { y: hy, sy: 1.1, sz: 1.04 });
  }
  const eyeC = o.eyes || sp.eyes || '#1a1410', eg = o.eyeGlow ?? sp.eyeGlow ?? 0;
  if (o.eye1) add('head', sphere(0.05, 8, 6), o.eyes || '#fff4c0', { y: hy + 0.02, z: 0.1 * headS, glow: eg });
  else if (!o.bullHead) for (const s of [-1, 1]) add('head', box(0.028, 0.03, 0.02), eyeC, { x: s * 0.042 * headS, y: hy + 0.012, z: 0.103 * headS, glow: eg });
  else for (const s of [-1, 1]) add('head', box(0.04, 0.03, 0.02), eyeC, { x: s * 0.07, y: hy + 0.04, z: 0.19, glow: eg });
  if (sp.muzzle === 1 && !o.bullHead) {
    add('head', cone(0.05, 0.12, 6), skin, { y: hy - 0.03, z: 0.13, rx: Math.PI / 2 });
    add('head', sphere(0.018, 5, 4), '#1a1410', { y: hy - 0.03, z: 0.19 });
  }
  if (sp.muzzle === 2) add('head', box(0.13, 0.09, 0.08), '#c8a890', { y: hy - 0.04, z: 0.11 });
  if (sp.beak || o.beakFace) add('head', cone(0.035, 0.1, 4), '#d8a23a', { y: hy - 0.01, z: 0.13, rx: Math.PI / 2 + 0.3 });
  else if (!sp.muzzle && !o.bullHead) add('head', box(0.03, 0.04, 0.03), skin, { y: hy - 0.01, z: 0.115 * headS });
  // Ears, horns, fins, crest.
  if (sp.ears === 'long') for (const s of [-1, 1]) add('head', cone(0.03, 0.16, 4), skin, { x: s * 0.12, y: hy + 0.03, z: -0.02, rz: -s * 1.2, rx: -0.3 });
  if (sp.ears === 'fox') for (const s of [-1, 1]) add('head', cone(0.05, 0.12, 4), skin, { x: s * 0.07, y: hy + 0.13, rz: -s * 0.25 });
  if (sp.ears === 'cow') for (const s of [-1, 1]) add('head', box(0.1, 0.04, 0.05), skin, { x: s * 0.13, y: hy + 0.04 });
  if (sp.ears === 'fin') for (const s of [-1, 1]) add('head', cone(0.06, 0.14, 3), '#3a7a8a', { x: s * 0.11, y: hy + 0.02, z: -0.03, rz: -s * 1.4, sz: 0.25 });
  const hornK = o.horns || sp.horns, hornC = o.hornColor || (sp.horns === 'curl' ? '#4a3a30' : '#e0d8c0');
  if (hornK === 1 || hornK === true) for (const s of [-1, 1]) add('head', cone(0.035, 0.22, 5), hornC, { x: s * 0.1, y: hy + 0.12, rz: -s * 0.7, rx: -0.2 });
  if (hornK === 'curl') for (const s of [-1, 1]) {
    add('head', cone(0.04, 0.2, 5), hornC, { x: s * 0.09, y: hy + 0.12, z: -0.03, rx: -1.0, rz: -s * 0.45 });
    add('head', cone(0.028, 0.14, 5), hornC, { x: s * 0.15, y: hy + 0.06, z: -0.14, rx: -2.5, rz: -s * 0.35 });
  }
  if (hornK === 'back') for (const s of [-1, 1]) add('head', cone(0.035, 0.28, 5), hornC, { x: s * 0.07, y: hy + 0.09, z: -0.1, rx: -1.25, rz: -s * 0.2 });
  if (o.antlers) {
    for (const s of [-1, 1]) {
      add('head', cyl(0.018, 0.026, 0.42, 4), o.antlers, { x: s * 0.08, y: hy + 0.3, rz: -s * 0.45 });
      add('head', cyl(0.014, 0.018, 0.24, 4), o.antlers, { x: s * 0.2, y: hy + 0.42, z: 0.04, rz: -s * 1.1 });
      add('head', cyl(0.014, 0.018, 0.22, 4), o.antlers, { x: s * 0.14, y: hy + 0.52, z: -0.03, rz: -s * 0.1 });
    }
  }
  if (sp.crest) for (let i = 0; i < 4; i++) add('head', cone(0.025, 0.2, 4), accent, { y: hy + 0.1 - i * 0.02, z: -0.04 - i * 0.04, rx: -0.9 - i * 0.2 });
  if (sp.ears === 'point') for (const s of [-1, 1]) add('head', cone(0.035, 0.12, 4), skin, { x: s * 0.12, y: hy + 0.02, rz: -s * 1.35 });
  if (sp.ears === 'cat') for (const s of [-1, 1]) add('head', cone(0.065, 0.14, 3), skin, { x: s * 0.075, y: hy + 0.13, rz: -s * 0.3 });
  if (sp.nose) add('head', cone(0.03, 0.13, 5), skin, { y: hy - 0.01, z: 0.15, rx: Math.PI / 2 - 0.25 });
  if (sp.snout) {
    add('head', box(0.13, 0.08, 0.15), skin, { y: hy - 0.04, z: 0.13 });
    for (const s of [-1, 1]) add('head', sphere(0.012, 4, 3), '#1a1410', { x: s * 0.03, y: hy - 0.02, z: 0.205 });
  }
  if (sp.ridge) for (let i = 0; i < 4; i++) add('head', cone(0.02, 0.08, 3), accent, { y: hy + 0.11 - i * 0.03, z: -0.06 - i * 0.04, rx: -0.6 - i * 0.25 });
  if (sp.fangs || o.fangs) for (const s of [-1, 1]) add('head', cone(0.008, 0.035, 3), '#ffffff', { x: s * 0.02, y: hy - 0.055, z: 0.105, rx: Math.PI });
  if (sp.halo || o.halo) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    add('head', sphere(0.022, 5, 4), '#fff0b0', { x: Math.cos(a) * 0.13, z: Math.sin(a) * 0.13 - 0.02, y: hy + 0.25, glow: 2 });
  }
  if (sp.tusks || o.tusks) for (const s of [-1, 1]) add('head', cone(0.02, 0.09, 4), '#ece4cc', { x: s * 0.05, y: hy - 0.06, z: 0.1, rx: -0.4 });
  // Hair, beard and hats.
  const style = o.hairStyle || 'short';
  const hat = o.hat?.kind || o.hat;
  const hc = o.hat?.color || accent;
  if (style !== 'bald' && !o.bullHead && hat !== 'helmet' && hat !== 'hood') {
    add('head', sphere(0.122 * headS, 10, 6), hair, { y: hy + 0.025, sy: 0.9, sz: 1.06, z: -0.012 });
    if (style === 'long') add('head', box(0.24 * headS, 0.3, 0.08), hair, { y: hy - 0.12, z: -0.08 });
    if (style === 'pony') add('head', cone(0.05, 0.3, 6), hair, { y: hy - 0.06, z: -0.15, rx: 2.7 });
    if (style === 'bun') add('head', sphere(0.06, 6, 5), hair, { y: hy + 0.12, z: -0.08 });
    if (style === 'spiky') for (let i = 0; i < 5; i++) add('head', cone(0.04, 0.12, 4), hair, { x: (i - 2) * 0.04, y: hy + 0.12, z: -0.02 - Math.abs(i - 2) * 0.02, rx: -0.5, rz: (2 - i) * 0.25 });
    if (style === 'braids') for (const s of [-1, 1]) add('head', cyl(0.025, 0.03, 0.32, 5), hair, { x: s * 0.1, y: hy - 0.14, z: 0.02 });
  }
  if ((sp.beard && !o.fem && o.beard !== false) || o.beard) add('head', cone(0.1, 0.2, 6), o.beardColor || hair, { y: hy - 0.12, z: 0.07, rx: Math.PI });
  if (hat === 'hood') add('head', sphere(0.14 * headS, 8, 6), hc, { y: hy + 0.02, sy: 1.08, z: -0.03 });
  if (hat === 'helmet') {
    add('head', sphere(0.13 * headS, 10, 6), '#8a8e96', { y: hy + 0.04, sy: 0.95 });
    add('head', box(0.03, 0.12, 0.05), '#8a8e96', { y: hy, z: 0.12 });
  }
  if (hat === 'wrap') {
    add('head', sphere(0.135 * headS, 10, 6), hc, { y: hy + 0.05, sy: 0.82 });
    add('head', box(0.1, 0.2, 0.05), hc, { y: hy - 0.04, z: -0.12 });
  }
  if (hat === 'straw') add('head', cone(0.3, 0.12, 10), '#d8c080', { y: hy + 0.14 });
  if (hat === 'kasa') add('head', cone(0.26, 0.14, 10), '#c8b080', { y: hy + 0.15 });
  if (hat === 'fur') add('head', cyl(0.13, 0.14, 0.12, 8), '#6a5040', { y: hy + 0.1 });
  if (hat === 'crown') add('head', cyl(0.12, 0.12, 0.06, 8), '#d8b440', { y: hy + 0.12 });
  if (hat === 'circlet') add('head', cyl(0.125, 0.125, 0.025, 10), '#d8b440', { y: hy + 0.06 });
  if (hat === 'wizard') {
    add('head', cyl(0.24, 0.24, 0.02, 12), hc, { y: hy + 0.1 });
    add('head', cone(0.13, 0.42, 10), hc, { y: hy + 0.32, rx: -0.12 });
  }
  if (hat === 'tricorn') {
    add('head', cyl(0.2, 0.2, 0.03, 3), '#2a2018', { y: hy + 0.11 });
    add('head', cyl(0.11, 0.13, 0.09, 8), '#2a2018', { y: hy + 0.15 });
  }
  if (hat === 'witch') {
    add('head', cone(0.15, 0.34, 8), hc, { y: hy + 0.24, rx: -0.15 });
    add('head', cyl(0.24, 0.24, 0.02, 10), hc, { y: hy + 0.08 });
  }
  // Arms.
  const sleeve = o.outfit === 'armor' ? '#8a8e96' : shirt;
  const glove = o.gloves || skin;
  add('lArm', cyl(0.05 * b, 0.055 * b, 0.29, 6), sleeve, { y: -0.145 });
  add('rArm', cyl(0.05 * b, 0.055 * b, 0.29, 6), sleeve, { y: -0.145 });
  add('lFore', cyl(0.04 * b, 0.048 * b, 0.26, 6), o.shortSleeves ? skin : sleeve, { y: -0.13 });
  add('rFore', cyl(0.04 * b, 0.048 * b, 0.26, 6), o.shortSleeves ? skin : sleeve, { y: -0.13 });
  add('lHand', box(0.06 * b, 0.09, 0.05), glove, { y: -0.045 });
  add('rHand', box(0.06 * b, 0.09, 0.05), glove, { y: -0.045 });
  if (o.claws) for (const s of ['lHand', 'rHand']) for (let i = 0; i < 3; i++) add(s, cone(0.012, 0.08, 4), '#e8e0d0', { x: (i - 1) * 0.02, y: -0.12, rx: Math.PI });
  // Legs.
  // Satyrs have furred goat legs and hooves.
  const legC = sp.goat ? hair : trousers, shinC = sp.goat ? hair : boots, footC = sp.goat ? '#2a2018' : boots;
  add('lThigh', cyl(0.06 * b, 0.075 * b, 0.44 * legs, 6), legC, { y: -0.22 * legs });
  add('rThigh', cyl(0.06 * b, 0.075 * b, 0.44 * legs, 6), legC, { y: -0.22 * legs });
  add('lShin', cyl(0.05 * b, 0.06 * b, 0.43 * legs, 6), shinC, { y: -0.215 * legs, top: legC });
  add('rShin', cyl(0.05 * b, 0.06 * b, 0.43 * legs, 6), shinC, { y: -0.215 * legs, top: legC });
  add('lFoot', box(0.09 * b, 0.07, 0.22), footC, { y: -0.035, z: 0.05 });
  add('rFoot', box(0.09 * b, 0.07, 0.22), footC, { y: -0.035, z: 0.05 });
  // Garments.
  const out = o.outfit || 'tunic';
  if (out === 'robe' || out === 'dress' || out === 'coat') {
    const len = out === 'coat' ? 0.55 : 0.82;
    add('hips', cyl(0.17 * b, (out === 'dress' ? 0.34 : 0.28) * b, len, 10), out === 'coat' ? accent : shirt, { y: -len / 2 + 0.02, sz: 0.85 });
  }
  if (out === 'tunic' || out === 'apron') add('hips', cyl(0.17 * b, 0.21 * b, 0.22, 8), shirt, { y: -0.12, sz: 0.85 });
  if (out === 'apron') add('chest', box(0.3 * b, 0.6, 0.03), '#6a4a30', { y: -0.12, z: 0.14 * b });
  if (out === 'wrap') {
    add('hips', cyl(0.17 * b, 0.22 * b, 0.6, 8), accent, { y: -0.3, sz: 0.85 });
    add('chest', box(0.08, 0.5, 0.26 * b), accent, { y: 0.05, rz: 0.6 });
  }
  if (out === 'armor') {
    add('chest', cyl(0.2 * b, 0.17 * b, 0.34, 8), '#9aa0a8', { y: 0.12, sz: 0.78 });
    for (const s of [-1, 1]) add('chest', sphere(0.1 * b, 7, 5), '#8a8e96', { x: s * 0.2 * b, y: 0.24, sy: 0.7 });
    add('hips', cyl(0.18 * b, 0.22 * b, 0.26, 8), '#7a7e86', { y: -0.12, sz: 0.85 });
  }
  if (out === 'rags') add('hips', cyl(0.17 * b, 0.24 * b, 0.4, 7), shirt, { y: -0.2, jitter: 0.03, sz: 0.85 });
  if (o.cloak) add('chest', box(0.4 * b, 0.9, 0.03), o.cloak, { y: -0.2, z: -0.15 * b, rx: 0.12, top: o.cloak });
  if (o.shell) add('chest', sphere(0.26 * b, 10, 6), o.shell, { y: 0.05, z: -0.12, sz: 0.6 });
  // Feathered (Lumen) or gossamer (Fae) wings.
  const wings = o.wings ?? sp.wings, wg = o.wingGlow ?? sp.wingGlow ?? 0;
  if (wings) for (const s of [-1, 1]) {
    add('chest', box(0.62, 0.045, 0.26), wings, { x: s * 0.4, y: 0.34, z: -0.2, rz: s * 0.55, glow: wg });
    add('chest', cone(0.2, 0.95, 3), wings, { x: s * 0.66, y: 0.06, z: -0.22, rz: s * 2.7, sz: 0.2, glow: wg });
    add('chest', cone(0.14, 0.7, 3), wings, { x: s * 0.4, y: -0.02, z: -0.21, rz: s * 2.9, sz: 0.2, glow: wg });
  }
  if (o.wingsBack) for (const s of [-1, 1]) add('chest', cone(0.25, 0.9, 3), o.wingsBack, { x: s * 0.25, y: 0.2, z: -0.16, rz: s * 2.2, sz: 0.15 });
  // Tails.
  const tail = o.tail || sp.tail;
  if (tail === 'fox') add('tail', ico(0.1, 1), skin, { y: -0.12, z: -0.2, sy: 2.4, rx: 0.9, top: '#f0ece4' });
  if (tail === 'lizard') add('tail', cone(0.09, 0.8, 6), skin, { y: -0.3, z: -0.28, rx: -2.3 });
  if (tail === 'devil') {
    add('tail', cyl(0.012, 0.022, 0.7, 4), skin, { y: -0.28, z: -0.18, rx: -2.5 });
    add('tail', cone(0.06, 0.11, 3), skin, { y: -0.56, z: -0.48, rx: -2.5, sz: 0.3 });
  }
  if (tail === 'cat') add('tail', cyl(0.018, 0.03, 0.72, 5), skin, { y: -0.26, z: -0.26, rx: -2.2 });
  if (tail === 'tuft') {
    add('tail', cyl(0.015, 0.02, 0.5, 4), skin, { y: -0.22, z: -0.05, rx: 0.3 });
    add('tail', sphere(0.05, 5, 4), hair, { y: -0.46, z: -0.1 });
  }
  const height = (o.bullHead ? 2.0 : 1.86) * sc * (legs * 0.5 + 0.5);
  const rig = finish(sk, P, height, 'humanoid', o.own);
  rig.scale = sc;
  rig.opts = o;
  return rig;
}

// ---- quadrupeds ---------------------------------------------------------------------
// o: len, h (shoulder height), girth, color, belly, head ('wolf' | 'boar' | 'bull'
// | 'deer' | 'cat' | 'bear' | 'human'), mane, wings, tail ('long' | 'bushy' |
// 'short' | 'snake'), eyes (colour), heads (count), spikes.
export function buildQuadruped(o = {}) {
  const L = o.len ?? 1.2, H = o.h ?? 0.8, G = o.girth ?? 1;
  const defs = [
    ['body', null, [0, H, -L * 0.25]],
    ['chest', 'body', [0, 0.05 * H, L * 0.5]],
    ['neck', 'chest', [0, 0.15 * H, L * 0.2]],
    ['head', 'neck', [0, 0.18 * H, L * 0.16]],
    ['tail', 'body', [0, 0.05 * H, -L * 0.22]],
    ['flu', 'chest', [0.17 * G * H, -0.1 * H, 0.02]], ['fll', 'flu', [0, -0.45 * H, 0]],
    ['fru', 'chest', [-0.17 * G * H, -0.1 * H, 0.02]], ['frl', 'fru', [0, -0.45 * H, 0]],
    ['blu', 'body', [0.17 * G * H, -0.05 * H, -0.05]], ['bll', 'blu', [0, -0.45 * H, 0]],
    ['bru', 'body', [-0.17 * G * H, -0.05 * H, -0.05]], ['brl', 'bru', [0, -0.45 * H, 0]],
  ];
  if (o.wings) defs.push(['lWing', 'chest', [0.2 * G * H, 0.2 * H, 0]], ['rWing', 'chest', [-0.2 * G * H, 0.2 * H, 0]]);
  const sk = makeBones(defs, 1);
  const c = o.color || '#6a6a6a', belly = o.belly || c, P = [];
  const add = (bone, g, color, opt = {}) => P.push(onBone(sk, bone, piece(g, color, opt)));
  const r = 0.26 * H * G;
  add('body', ico(r, 1), c, { sz: (L * 0.62) / r, sy: 0.9, top: c });
  add('chest', ico(r * 1.12, 1), c, { sz: 1.3, y: 0.02 * H, z: 0.05 });
  if (o.mane) add('chest', ico(r * 1.35, 1), o.mane, { y: 0.12 * H, z: L * 0.14, sz: 0.9, jitter: 0.05 });
  add('neck', cyl(r * 0.45, r * 0.6, 0.3 * H, 7), c, { y: 0.06 * H, z: 0.04 * L, rx: 0.9 });
  const hd = o.head || 'wolf', hs = H * 0.32;
  const heads = o.heads || 1;
  for (let k = 0; k < heads; k++) {
    const hx = heads > 1 ? (k - (heads - 1) / 2) * hs * 0.9 : 0;
    if (hd === 'human') {
      add('head', ico(hs * 0.55, 1), o.face || '#c8a07a', { x: hx, y: 0.05 * H, sy: 1.15 });
      add('head', box(hs * 1.2, hs * 1.3, hs * 0.5), o.mane || '#3a4a8a', { x: hx, y: 0.02, z: -0.08, top: '#d8b440' });
    } else {
      add('head', ico(hs * 0.6, 1), c, { x: hx, sz: 1.2, y: 0.02 * H });
    }
    if (hd === 'wolf' || hd === 'cat' || hd === 'bear') add('head', cone(hs * (hd === 'cat' ? 0.32 : 0.36), hs * (hd === 'wolf' ? 1.0 : 0.6), 6), c, { x: hx, z: hs * 0.75, y: -0.02, rx: Math.PI / 2, top: belly });
    if (hd === 'boar') {
      add('head', cyl(hs * 0.3, hs * 0.42, hs * 0.8, 7), c, { x: hx, z: hs * 0.7, y: -0.05, rx: Math.PI / 2 });
      for (const s of [-1, 1]) add('head', cone(0.03, hs * 0.5, 4), '#efe6cc', { x: hx + s * hs * 0.25, z: hs * 1.0, y: -0.05, rx: -0.7 });
    }
    if (hd === 'bull' || hd === 'deer') add('head', box(hs * 0.6, hs * 0.55, hs * 0.9), c, { x: hx, z: hs * 0.6, y: -0.04 });
    if (hd === 'bull') for (const s of [-1, 1]) add('head', cone(0.05 * H, hs * 1.0, 5), '#e8e0c8', { x: hx + s * hs * 0.5, y: hs * 0.3, rz: -s * 1.2 });
    if (hd === 'deer') {
      for (const s of [-1, 1]) {
        add('head', cyl(0.02, 0.03, hs * 1.6, 4), o.antler || '#d8ccb0', { x: hx + s * hs * 0.3, y: hs * 0.9, rz: -s * 0.4 });
        add('head', cyl(0.02, 0.02, hs * 0.7, 4), o.antler || '#d8ccb0', { x: hx + s * hs * 0.55, y: hs * 1.2, z: hs * 0.2, rz: -s * 1.0 });
      }
    }
    if (hd === 'wolf' || hd === 'cat' || hd === 'bear' || hd === 'boar') for (const s of [-1, 1]) add('head', cone(hs * (hd === 'bear' ? 0.14 : 0.18), hs * (hd === 'bear' ? 0.18 : 0.38), 4), c, { x: hx + s * hs * 0.32, y: hs * 0.5, z: -hs * 0.1 });
    for (const s of [-1, 1]) add('head', sphere(hs * 0.1, 5, 4), o.eyes || '#1a1410', { x: hx + s * hs * 0.3, y: hs * 0.18, z: hs * 0.45, glow: o.eyeGlow || 0 });
  }
  for (const [u, l] of [['flu', 'fll'], ['fru', 'frl'], ['blu', 'bll'], ['bru', 'brl']]) {
    add(u, cyl(0.06 * H * G, 0.1 * H * G, 0.46 * H, 6), c, { y: -0.22 * H });
    add(l, cyl(0.045 * H * G, 0.06 * H * G, 0.45 * H, 6), o.legColor || c, { y: -0.22 * H });
    add(l, box(0.11 * H * G, 0.06 * H, 0.15 * H), o.hoof || belly, { y: -0.44 * H, z: 0.03 });
  }
  const t = o.tail || 'long';
  if (t === 'long') add('tail', cyl(0.02 * H, 0.06 * H, 0.6 * H, 5), c, { z: -0.28 * H, y: -0.1 * H, rx: -2.0 });
  if (t === 'bushy') add('tail', ico(0.1 * H, 1), c, { z: -0.35 * H, y: -0.05 * H, sz: 3, rx: 0.5, top: belly });
  if (t === 'short') add('tail', cone(0.05 * H, 0.15 * H, 4), c, { z: -0.08 * H, rx: -1.9 });
  if (t === 'snake') {
    add('tail', cyl(0.03 * H, 0.08 * H, 1.0 * H, 6), '#4a6a3a', { z: -0.45 * H, y: 0.1 * H, rx: -1.2 });
    add('tail', cone(0.09 * H, 0.18 * H, 5), '#4a6a3a', { z: -0.9 * H, y: 0.35 * H, rx: -1.2 });
  }
  if (o.wings) for (const [bone, s] of [['lWing', 1], ['rWing', -1]]) add(bone, cone(0.5 * H, 1.6 * H, 3), o.wings, { x: s * 0.75 * H, rz: -s * Math.PI / 2, sz: 0.12, top: o.wingTip || o.wings });
  if (o.spikes) for (let i = 0; i < 5; i++) add('body', cone(0.05 * H, 0.22 * H, 4), o.spikes, { y: r * 0.85, z: L * (0.25 - i * 0.12) });
  const rig = finish(sk, P, H * 1.3, 'quadruped', o.own);
  rig.size = { len: L, h: H };
  rig.opts = o;
  return rig;
}

// ---- flyers ------------------------------------------------------------------------
// o: span, color, wing, tip, head ('bird' | 'bat' | 'human' | 'lion'), face, hair, mane, eyes.
export function buildFlyer(o = {}) {
  const S = o.span ?? 1.6, c = o.color || '#6a5a4a', wc = o.wing || c;
  const defs = [
    ['body', null, [0, 1.4, 0]],
    ['head', 'body', [0, 0.18 * S, 0.22 * S]],
    ['lWing', 'body', [0.1 * S, 0.08 * S, 0]], ['lTip', 'lWing', [0.4 * S, 0, 0]],
    ['rWing', 'body', [-0.1 * S, 0.08 * S, 0]], ['rTip', 'rWing', [-0.4 * S, 0, 0]],
    ['legs', 'body', [0, -0.16 * S, 0]],
    ['tail', 'body', [0, 0, -0.2 * S]],
  ];
  const sk = makeBones(defs, 1);
  const P = [];
  const add = (bone, g, color, opt = {}) => P.push(onBone(sk, bone, piece(g, color, opt)));
  add('body', ico(0.14 * S, 1), c, { sz: 1.5, sy: 1.1 });
  const hd = o.head || 'bird';
  if (hd === 'human') {
    add('head', ico(0.09 * S, 1), o.face || '#c8a07a', { sy: 1.1 });
    add('head', sphere(0.1 * S, 8, 5), o.hair || '#2a2020', { y: 0.03 * S, z: -0.02 * S, sy: 0.9 });
  } else {
    add('head', ico(0.09 * S, 1), c, { sz: 1.2 });
  }
  if (hd === 'bird' || hd === 'human') add('head', cone(0.03 * S, 0.12 * S, 4), '#d8a23a', { z: 0.12 * S, rx: Math.PI / 2 + 0.3, y: hd === 'human' ? -0.04 * S : 0 });
  if (hd === 'bat') for (const s of [-1, 1]) add('head', cone(0.04 * S, 0.12 * S, 4), c, { x: s * 0.05 * S, y: 0.1 * S });
  if (hd === 'lion') {
    add('head', ico(0.13 * S, 1), o.mane || '#8a5a2a', { z: -0.03 * S, jitter: 0.02 });
    add('head', cone(0.05 * S, 0.1 * S, 4), '#d8a23a', { z: 0.12 * S, rx: Math.PI / 2 + 0.4 });
  }
  for (const s of [-1, 1]) add('head', sphere(0.018 * S, 5, 4), o.eyes || '#1a1410', { x: s * 0.045 * S, y: 0.02 * S, z: 0.07 * S, glow: o.eyeGlow || 0 });
  add('lWing', box(0.42 * S, 0.02 * S, 0.3 * S), wc, { x: 0.2 * S });
  add('lTip', cone(0.16 * S, 0.5 * S, 3), wc, { x: 0.25 * S, rz: -Math.PI / 2, sz: 0.15, top: o.tip || wc });
  add('rWing', box(0.42 * S, 0.02 * S, 0.3 * S), wc, { x: -0.2 * S });
  add('rTip', cone(0.16 * S, 0.5 * S, 3), wc, { x: -0.25 * S, rz: Math.PI / 2, sz: 0.15, top: o.tip || wc });
  for (const s of [-1, 1]) add('legs', cyl(0.015 * S, 0.025 * S, 0.22 * S, 4), o.legColor || '#c8a060', { x: s * 0.05 * S, y: -0.1 * S });
  add('tail', cone(0.1 * S, 0.3 * S, 4), wc, { z: -0.12 * S, rx: -Math.PI / 2, sx: 1.4, sy: 0.3 });
  const rig = finish(sk, P, 0.6 * S, 'flyer', o.own);
  rig.opts = o;
  return rig;
}

// ---- serpents ----------------------------------------------------------------------
// o: len, r (thickness), segs, color, belly, bands, heads, hood, fins, horns, eyes,
// torso (a humanoid upper body instead of a head: { skin, wear, hair }).
export function buildSerpent(o = {}) {
  const N = o.segs ?? 8, L = o.len ?? 4, R = o.r ?? 0.25, seg = L / N;
  const defs = [['root', null, [0, R, 0]]];
  for (let i = 0; i < N; i++) defs.push([`s${i}`, i === 0 ? 'root' : `s${i - 1}`, [0, 0, i === 0 ? 0 : -seg]]);
  const heads = o.heads || 1;
  for (let k = 0; k < heads; k++) defs.push([`n${k}`, 'root', [(k - (heads - 1) / 2) * R * 1.6, R * 0.6, R * 0.5]], [`h${k}`, `n${k}`, [0, o.torso ? 0.55 : L * 0.12, L * 0.03]]);
  const sk = makeBones(defs, 1);
  const c = o.color || '#4a6a3a', P = [];
  const add = (bone, g, color, opt = {}) => P.push(onBone(sk, bone, piece(g, color, opt)));
  for (let i = 0; i < N; i++) {
    const t = i / N, r = R * (1 - t * 0.7);
    add(`s${i}`, cyl(r * 0.9, r, seg * 1.15, 8), c, { rx: Math.PI / 2, z: -seg / 2, top: o.belly || c, bands: o.bands ? [o.bands, 0.15] : null });
    if (o.fins && i % 2 === 0) add(`s${i}`, cone(r * 0.6, r * 1.4, 3), o.fins, { y: r, z: -seg / 2, sz: 0.2 });
  }
  for (let k = 0; k < heads; k++) {
    if (o.torso) {
      const t = o.torso;
      add(`n${k}`, cyl(0.17, 0.2, 0.55, 8), t.wear || '#3a6a5a', { y: 0.27, sz: 0.75 });
      add(`h${k}`, ico(0.12, 1), t.skin || '#7aa08a', { y: 0.12, sy: 1.1 });
      add(`h${k}`, sphere(0.13, 8, 5), t.hair || '#1a2a2a', { y: 0.15, z: -0.02, sy: 0.9 });
      for (const s of [-1, 1]) add(`h${k}`, box(0.03, 0.03, 0.02), o.eyes || '#1a1410', { x: s * 0.045, y: 0.13, z: 0.11 });
      for (const s of [-1, 1]) add(`n${k}`, cyl(0.045, 0.055, 0.55, 6), t.skin || '#7aa08a', { x: s * 0.22, y: 0.2, rz: s * 0.5 });
      if (o.hood) add(`h${k}`, cone(0.36, 0.5, 6), c, { y: 0.1, z: -0.1, sz: 0.3, top: o.hood });
    } else {
      add(`n${k}`, cyl(R * 0.55, R * 0.75, L * 0.12, 7), c, { y: L * 0.06 });
      add(`h${k}`, ico(R * 0.85, 1), c, { sz: 1.5, top: o.belly || c });
      add(`h${k}`, cone(R * 0.5, R * 1.2, 6), c, { z: R * 1.1, rx: Math.PI / 2 });
      for (const s of [-1, 1]) add(`h${k}`, sphere(R * 0.14, 5, 4), o.eyes || '#f0d040', { x: s * R * 0.45, y: R * 0.35, z: R * 0.6, glow: o.eyeGlow ?? 0.6 });
      if (o.horns) for (const s of [-1, 1]) add(`h${k}`, cone(R * 0.12, R * 0.9, 4), o.horns, { x: s * R * 0.4, y: R * 0.6, z: -R * 0.4, rx: -0.9 });
      if (o.hood) add(`h${k}`, cone(R * 1.6, R * 1.8, 6), o.hood, { z: -R * 0.6, sz: 0.25, rx: 0.2 });
    }
  }
  const rig = finish(sk, P, o.torso ? 1.4 : R * 2 + L * 0.15, 'serpent', o.own);
  rig.segs = N;
  rig.heads = heads;
  rig.opts = o;
  return rig;
}

// ---- floaters (spirits, wisps, wraiths) ----------------------------------------------
// o: size, color, face, hood, horns, eyes, claws, tail, form ('wisp' | 'shade').
export function buildFloater(o = {}) {
  const S = o.size ?? 1, c = o.color || '#8ad0ff';
  const defs = [['core', null, [0, 1.2 * S, 0]], ['head', 'core', [0, 0.4 * S, 0]], ['lArm', 'core', [0.25 * S, 0.25 * S, 0]], ['rArm', 'core', [-0.25 * S, 0.25 * S, 0]], ['tail', 'core', [0, -0.2 * S, 0]]];
  const sk = makeBones(defs, 1);
  const P = [];
  const add = (bone, g, color, opt = {}) => P.push(onBone(sk, bone, piece(g, color, opt)));
  if (o.form === 'wisp') {
    add('core', ico(0.25 * S, 1), c, { top: '#ffffff', glow: o.glow ?? 1.2 });
    add('tail', cone(0.18 * S, 0.6 * S, 6), c, { y: -0.25 * S, rx: Math.PI });
  } else {
    add('core', cyl(0.24 * S, 0.16 * S, 0.5 * S, 8), c, { y: 0.05 * S, sz: 0.8 });
    add('head', ico(0.15 * S, 1), o.face || c, { y: 0.1 * S, sy: 1.1 });
    if (o.hood) add('head', cone(0.24 * S, 0.45 * S, 7), o.hood, { y: 0.2 * S, z: -0.03 * S });
    if (o.horns) for (const s of [-1, 1]) add('head', cone(0.04 * S, 0.2 * S, 4), o.horns, { x: s * 0.1 * S, y: 0.24 * S, rz: -s * 0.5 });
    for (const s of [-1, 1]) add('head', sphere(0.03 * S, 5, 4), o.eyes || '#ffffff', { x: s * 0.05 * S, y: 0.12 * S, z: 0.12 * S, glow: o.eyeGlow ?? 1 });
    for (const [bone, s] of [['lArm', 1], ['rArm', -1]]) {
      add(bone, cyl(0.05 * S, 0.06 * S, 0.5 * S, 6), c, { y: -0.25 * S, rz: s * 0.1 });
      add(bone, cone(0.07 * S, 0.14 * S, 5), o.claws || c, { y: -0.55 * S, rx: Math.PI });
    }
    add('tail', cone(0.2 * S, 0.9 * S, 7), o.tail || c, { y: -0.4 * S, rx: Math.PI, top: c });
  }
  const rig = finish(sk, P, 1.6 * S, 'floater', o.own);
  rig.opts = o;
  return rig;
}

// ---- weapons -----------------------------------------------------------------------
// Built in hand space: the grip at the origin, the business end along +y.
// Rig.hold() turns +y to point forward out of the fist.
export function buildWeapon(type, c = {}) {
  const metal = c.metal || '#c8ccd4', grip = c.grip || '#4a3020', gem = c.gem || '#d8b440', edge = c.edge || '#eef0f4', P = [], gl = c.glow || 0;
  const add = (g, color, opt = {}) => P.push(piece(g, color, opt));
  switch (type) {
    case 'sword':
      add(box(0.05, 0.9, 0.012), metal, { y: 0.55, top: edge });
      add(cone(0.025, 0.1, 4), metal, { y: 1.05, sz: 0.3 });
      add(box(0.26, 0.04, 0.05), gem, { y: 0.1 });
      add(cyl(0.02, 0.02, 0.18, 6), grip, { y: 0 });
      add(sphere(0.03, 6, 4), gem, { y: -0.1 });
      break;
    case 'greatsword':
      add(box(0.09, 1.35, 0.016), metal, { y: 0.82, top: edge });
      add(cone(0.045, 0.16, 4), metal, { y: 1.57, sz: 0.3 });
      add(box(0.38, 0.05, 0.06), gem, { y: 0.12 });
      add(cyl(0.022, 0.022, 0.32, 6), grip, { y: -0.04 });
      break;
    case 'katana':
      for (let i = 0; i < 5; i++) add(box(0.035, 0.22, 0.01), metal, { y: 0.15 + i * 0.2, z: i * i * 0.006, rx: -i * 0.03, top: edge });
      add(cyl(0.04, 0.04, 0.02, 8), gem, { y: 0.06 });
      add(cyl(0.018, 0.018, 0.3, 6), grip, { y: -0.08 });
      break;
    case 'greataxe':
      add(cyl(0.025, 0.03, 1.5, 6), grip, { y: 0.3 });
      add(box(0.04, 0.42, 0.34), metal, { y: 0.88, z: 0.15, top: edge });
      add(box(0.04, 0.22, 0.14), metal, { y: 0.88, z: -0.08 });
      break;
    case 'hammer':
      add(cyl(0.025, 0.03, 1.3, 6), grip, { y: 0.25 });
      add(box(0.22, 0.22, 0.42), metal, { y: 0.88, jitter: 0.01 });
      add(cone(0.06, 0.12, 4), metal, { y: 1.04 });
      break;
    case 'spear':
      add(cyl(0.02, 0.025, 2.0, 6), grip, { y: 0.55 });
      add(cone(0.045, 0.32, 4), metal, { y: 1.7, top: edge });
      add(cyl(0.03, 0.03, 0.06, 6), gem, { y: 1.52 });
      break;
    case 'glaive':
      add(cyl(0.02, 0.025, 1.8, 6), grip, { y: 0.45 });
      add(cone(0.06, 0.6, 3), metal, { y: 1.62, z: 0.03, sx: 0.3, top: edge });
      add(cyl(0.035, 0.035, 0.05, 6), gem, { y: 1.33 });
      break;
    case 'staff':
      add(cyl(0.025, 0.025, 1.9, 6), grip, { y: 0.35, bands: [gem, 0.08] });
      add(sphere(0.05, 6, 4), gem, { y: 1.3 });
      add(sphere(0.05, 6, 4), gem, { y: -0.6 });
      break;
    case 'scythe':
      add(cyl(0.022, 0.026, 1.8, 6), grip, { y: 0.45 });
      add(cone(0.06, 0.9, 3), metal, { y: 1.3, z: 0.42, rx: Math.PI / 2, sx: 0.3, top: edge });
      break;
    case 'daggers':
      add(box(0.035, 0.32, 0.01), metal, { y: 0.24, top: edge });
      add(box(0.12, 0.03, 0.03), gem, { y: 0.07 });
      add(cyl(0.016, 0.016, 0.12, 5), grip, { y: 0 });
      break;
    case 'sai':
      add(cyl(0.012, 0.016, 0.5, 5), metal, { y: 0.3 });
      add(cyl(0.01, 0.01, 0.14, 4), metal, { x: 0.05, y: 0.12, rz: -0.6 });
      add(cyl(0.01, 0.01, 0.14, 4), metal, { x: -0.05, y: 0.12, rz: 0.6 });
      add(cyl(0.018, 0.018, 0.13, 5), grip, { y: -0.02 });
      break;
    case 'claws':
      add(box(0.1, 0.1, 0.07), metal, { y: 0.02 });
      for (let i = 0; i < 3; i++) add(cone(0.012, 0.28, 4), metal, { x: (i - 1) * 0.03, y: 0.2, top: edge });
      break;
    case 'chainsickle':
      add(cyl(0.02, 0.02, 0.4, 6), grip, { y: 0.1 });
      add(cone(0.04, 0.38, 3), metal, { y: 0.32, z: 0.16, rx: Math.PI / 2, sx: 0.3, top: edge });
      for (let i = 0; i < 6; i++) add(cyl(0.012, 0.012, 0.08, 4), '#7a7e86', { y: -0.12 - i * 0.07, x: Math.sin(i) * 0.02 });
      break;
    case 'flail':
      add(cyl(0.02, 0.02, 0.32, 6), grip, { y: 0.12 });
      add(cyl(0.02, 0.02, 0.32, 6), grip, { y: 0.4, x: 0.05, rz: -0.3 });
      break;
    case 'bow':
      add(cyl(0.015, 0.02, 1.2, 5), grip, {});
      add(cyl(0.004, 0.004, 1.15, 3), '#e8e8e0', { z: -0.12 });
      break;
    case 'shield':
      add(cyl(0.3, 0.3, 0.05, 10), c.shield || '#6a4a30', { rx: Math.PI / 2, y: 0.05, z: 0.04 });
      add(sphere(0.06, 6, 4), metal, { y: 0.05, z: 0.08 });
      break;
    case 'club':
      add(cyl(0.12, 0.05, 1.1, 6), '#6a4a30', { y: 0.4, jitter: 0.02 });
      break;
    case 'lantern':
      add(box(0.12, 0.16, 0.12), '#2a2420', { y: -0.18 });
      add(box(0.09, 0.12, 0.09), '#ffd27a', { y: -0.18 });
      add(cyl(0.008, 0.008, 0.1, 3), '#2a2420', { y: -0.05 });
      break;
    case 'tool':
      add(cyl(0.02, 0.025, 0.7, 6), grip, { y: 0.2 });
      add(box(0.06, 0.12, 0.2), metal, { y: 0.55 });
      break;
    default:
      return null;
  }
  if (gl) {
    // Legendary and epic gems shine.
    const gc = new THREE.Color(gem);
    for (const p of P) {
      const c2 = p.attributes.color.array;
      if (Math.abs(c2[0] - gc.r) + Math.abs(c2[1] - gc.g) + Math.abs(c2[2] - gc.b) < 0.02) for (let i = 0; i < c2.length; i++) c2[i] = c2[i] * (1 + gl) + 0.05;
    }
  }
  const g = mergeGeometries(P, false);
  for (const p of P) p.dispose();
  g.deleteAttribute('aLeaf');
  const m = new THREE.Mesh(g, RIG_MATERIAL);
  m.castShadow = true;
  return m;
}

// ---- the rig and its animation ----------------------------------------------------------
export class Rig {
  constructor(obj, mesh, bones, plan, height) {
    this.obj = obj;
    this.mesh = mesh;
    this.bones = bones;
    this.plan = plan;
    this.height = height;
    this.T = {};
    for (const k in bones) this.T[k] = [0, 0, 0];
    this.hipsY = bones.hips ? bones.hips.position.y : 0;
    this.bodyY = bones.body ? bones.body.position.y : bones.core ? bones.core.position.y : 0;
    this.phase = 0;
    this.time = Math.random() * 10;
    this.held = {};
    // Animation inputs, set by whoever drives this rig. action: { pose(r, t, action), t }.
    this.a = { speed: 0, air: null, swim: 0, climb: 0, glide: 0, action: null, hit: 0, dead: 0, look: 0, sit: 0, work: 0, talk: 0, stance: 0, lantern: 0 };
  }

  // Puts a mesh in a hand ('rHand' | 'lHand') or on another bone; null empties it.
  hold(bone, mesh, rot = [Math.PI / 2, 0, 0], pos = [0, -0.06, 0.02]) {
    const old = this.held[bone];
    if (old) old.parent?.remove(old);
    this.held[bone] = mesh;
    if (!mesh) return;
    const s = this.scale || 1;
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.position.set(pos[0] * s, pos[1] * s, pos[2] * s);
    mesh.scale.setScalar(s);
    this.bones[bone].add(mesh);
  }

  set(name, x, y, z) {
    const t = this.T[name];
    if (!t) return;
    t[0] += x;
    t[1] += y;
    t[2] += z;
  }

  update(dt) {
    this.time += dt;
    for (const k in this.T) {
      const t = this.T[k];
      t[0] = t[1] = t[2] = 0;
    }
    POSES[this.plan](this, this.a, dt);
    const k = 1 - Math.exp(-dt * (this.a.dead ? 6 : this.a.action ? 28 : 16));
    for (const name in this.T) {
      const b = this.bones[name], t = this.T[name];
      b.rotation.x += (t[0] - b.rotation.x) * k;
      b.rotation.y += (t[1] - b.rotation.y) * k;
      b.rotation.z += (t[2] - b.rotation.z) * k;
    }
  }

  dispose() {
    this.obj.parent?.remove(this.obj);
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
    if (this.mesh.material !== RIG_MATERIAL) this.mesh.material.dispose();
    for (const k in this.held) this.held[k]?.geometry?.dispose();
  }
}

// Humanoid poses. Facing +z; the character's right is -x. A positive x rotation
// swings a limb's end backwards and bows the spine forward.
function poseHumanoid(r, a, dt) {
  const B = r.bones, t = r.time, sc = r.scale || 1;
  let hipsDY = 0;
  if (a.dead) {
    r.set('hips', -1.45, 0, 0.1);
    r.set('lArm', -0.3, 0, 0.9);
    r.set('rArm', -0.3, 0, -0.9);
    r.set('lThigh', -0.2, 0, 0.1);
    r.set('rShin', 0.5, 0, 0);
    B.hips.position.y += (r.hipsY * 0.18 - B.hips.position.y) * Math.min(1, dt * 6);
    return;
  }
  if (a.swim) {
    r.phase += dt * (2 + a.speed * 1.2);
    const p = r.phase, moving = Math.min(1, a.speed * 0.5);
    r.set('hips', lerp(0.35, 1.3, moving), 0, 0);
    r.set('neck', lerp(-0.2, -0.95, moving), 0, 0);
    r.set('lArm', lerp(-0.4 + Math.sin(t * 2) * 0.5, -2.6 + Math.sin(p) * 1.4, moving), 0, 0.3);
    r.set('rArm', lerp(-0.4 - Math.sin(t * 2) * 0.5, -2.6 - Math.sin(p) * 1.4, moving), 0, -0.3);
    r.set('lThigh', Math.sin(p * 2) * 0.4, 0, 0);
    r.set('rThigh', -Math.sin(p * 2) * 0.4, 0, 0);
    hipsDY = -0.55;
  } else if (a.climb) {
    r.phase += dt * a.speed * 3;
    const p = r.phase;
    r.set('lArm', -2.7 + Math.sin(p) * 0.5, 0, 0.2);
    r.set('rArm', -2.7 - Math.sin(p) * 0.5, 0, -0.2);
    r.set('lFore', -0.6, 0, 0);
    r.set('rFore', -0.6, 0, 0);
    r.set('lThigh', -0.9 + Math.sin(p) * 0.5, 0, 0);
    r.set('rThigh', -0.9 - Math.sin(p) * 0.5, 0, 0);
    r.set('lShin', 1.2, 0, 0);
    r.set('rShin', 1.2, 0, 0);
  } else if (a.glide) {
    r.set('hips', 0.7, 0, Math.sin(t * 1.3) * 0.05);
    r.set('neck', -0.5, 0, 0);
    r.set('lArm', 2.44, 0, 0.35);
    r.set('rArm', 2.44, 0, -0.35);
    r.set('lThigh', 0.25, 0, 0.05);
    r.set('rThigh', 0.4, 0, -0.05);
    r.set('lShin', 0.3, 0, 0);
    r.set('rShin', 0.5, 0, 0);
  } else if (a.air) {
    const up = a.air === 'jump';
    r.set('lThigh', up ? -0.9 : -0.3, 0, 0);
    r.set('lShin', up ? 1.2 : 0.4, 0, 0);
    r.set('rThigh', up ? 0.2 : -0.1, 0, 0);
    r.set('rShin', up ? 0.6 : 0.5, 0, 0);
    r.set('lArm', up ? -0.6 : -0.4, 0, 0.5);
    r.set('rArm', up ? 0.4 : -0.4, 0, -0.5);
  } else if (a.sit) {
    r.set('lThigh', -1.5, 0, 0.1);
    r.set('rThigh', -1.5, 0, -0.1);
    r.set('lShin', 1.5, 0, 0);
    r.set('rShin', 1.5, 0, 0);
    r.set('lArm', -0.3, 0, 0.1);
    r.set('rArm', -0.3, 0, -0.1);
    hipsDY = -0.48;
  } else {
    // Walk, run and sprint by speed (m/s).
    const sp = a.speed;
    if (sp > 0.05) {
      r.phase += ((dt * (sp < 2.6 ? 4.4 + sp * 1.4 : 6 + sp * 0.75)) / sc) * 0.95;
      const p = r.phase, run = Math.min(1, Math.max(0, (sp - 2.2) / 3)), A = lerp(0.45, 0.85, run);
      r.set('lThigh', Math.sin(p) * A - run * 0.25, 0, 0);
      r.set('rThigh', -Math.sin(p) * A - run * 0.25, 0, 0);
      r.set('lShin', Math.max(0, -Math.sin(p - 1.2)) * lerp(0.7, 1.5, run) + 0.1, 0, 0);
      r.set('rShin', Math.max(0, Math.sin(p - 1.2)) * lerp(0.7, 1.5, run) + 0.1, 0, 0);
      r.set('lFoot', -Math.sin(p) * 0.2, 0, 0);
      r.set('rFoot', Math.sin(p) * 0.2, 0, 0);
      r.set('lArm', -Math.sin(p) * A * 0.8, 0, 0.08);
      r.set('rArm', Math.sin(p) * A * 0.8, 0, -0.08);
      r.set('lFore', -0.3 - run * 0.9, 0, 0);
      r.set('rFore', -0.3 - run * 0.9, 0, 0);
      r.set('spine', run * 0.22, Math.sin(p) * 0.12, 0);
      r.set('hips', 0, -Math.sin(p) * 0.08, 0);
      hipsDY = Math.abs(Math.cos(p)) * lerp(0.025, 0.06, run) - run * 0.03;
    } else {
      const br = Math.sin(t * 1.8) * 0.025;
      r.set('spine', br, 0, 0);
      r.set('lArm', 0.05, 0, 0.08 + br);
      r.set('rArm', 0.05, 0, -0.08 - br);
      r.set('lFore', -0.12, 0, 0);
      r.set('rFore', -0.12, 0, 0);
      r.set('head', 0, Math.sin(t * 0.37) * 0.15, 0);
      if (a.stance) {
        // Combat stance: weapon ready, feet apart.
        r.set('lThigh', -0.15, 0, 0.12);
        r.set('rThigh', 0.15, 0, -0.12);
        r.set('lShin', 0.25, 0, 0);
        r.set('rShin', 0.25, 0, 0);
        r.set('rArm', -0.5, 0, -0.25);
        r.set('rFore', -0.7, 0, 0);
        hipsDY = -0.04;
      }
      if (a.talk) {
        const g = Math.sin(t * 3.1);
        r.set('rArm', -0.5 - g * 0.2, 0, -0.2);
        r.set('rFore', -0.8, 0, 0);
        r.set('head', Math.sin(t * 4) * 0.05, 0, 0);
      }
      if (a.work) {
        const g = Math.max(0, Math.sin(t * 5));
        r.set('rArm', -1.6 + g * 1.2, 0, -0.2);
        r.set('rFore', -0.6, 0, 0);
        r.set('spine', 0.25, 0, 0);
      }
    }
  }
  if (a.lantern) {
    r.set('lArm', -0.35, 0, 0.12);
    r.set('lFore', -0.9, 0, 0);
  }
  // Actions (attacks, skills, casts) add on top.
  if (a.action && a.action.pose) a.action.pose(r, a.action.t, a.action);
  if (a.hit > 0) {
    r.set('spine', -0.35 * a.hit, 0, 0);
    r.set('head', -0.3 * a.hit, 0, 0);
  }
  if (a.look) r.set('head', 0, a.look, 0);
  B.hips.position.y += (r.hipsY + hipsDY * sc - B.hips.position.y) * Math.min(1, dt * 14);
}

function poseQuadruped(r, a, dt) {
  const t = r.time, B = r.bones;
  let dy = 0;
  if (a.dead) {
    r.set('body', 0, 0, 1.4);
    r.set('neck', 0.5, 0, 0);
    B.body.position.y += (r.bodyY * 0.45 - B.body.position.y) * Math.min(1, dt * 5);
    return;
  }
  const sp = a.speed;
  if (sp > 0.05) {
    r.phase += (dt * (3 + sp * 0.9)) / Math.max(0.6, r.size.h);
    const p = r.phase, A = Math.min(0.9, 0.35 + sp * 0.07);
    r.set('flu', Math.sin(p) * A, 0, 0);
    r.set('fll', Math.max(0, Math.sin(p + 1)) * 0.8, 0, 0);
    r.set('bru', Math.sin(p) * A, 0, 0);
    r.set('brl', Math.max(0, Math.sin(p + 1)) * -0.6, 0, 0);
    r.set('fru', -Math.sin(p) * A, 0, 0);
    r.set('frl', Math.max(0, -Math.sin(p + 1)) * 0.8, 0, 0);
    r.set('blu', -Math.sin(p) * A, 0, 0);
    r.set('bll', Math.max(0, -Math.sin(p + 1)) * -0.6, 0, 0);
    r.set('body', Math.sin(p * 2) * 0.04, 0, 0);
    r.set('neck', -Math.sin(p * 2) * 0.06, 0, 0);
    dy = Math.abs(Math.sin(p)) * 0.05 * r.size.h;
  } else {
    r.set('body', Math.sin(t * 1.6) * 0.015, 0, 0);
    r.set('neck', Math.sin(t * 0.5) * 0.08, Math.sin(t * 0.31) * 0.3, 0);
  }
  r.set('tail', Math.sin(t * 2.2) * 0.12, Math.sin(t * 3.1) * 0.35, 0);
  if (B.lWing) {
    const f = a.air || sp > 3 ? Math.sin(t * 9) * 0.6 : Math.sin(t * 1.5) * 0.08;
    r.set('lWing', 0, 0, 0.3 + f);
    r.set('rWing', 0, 0, -0.3 - f);
  }
  if (a.action && a.action.pose) a.action.pose(r, a.action.t, a.action);
  if (a.hit > 0) r.set('body', -0.2 * a.hit, 0, 0.1 * a.hit);
  B.body.position.y += (r.bodyY + dy - B.body.position.y) * Math.min(1, dt * 12);
}

function poseFlyer(r, a, dt) {
  const t = r.time;
  if (a.dead) {
    r.set('body', 0.4, 0, 1.6);
    r.set('lWing', 0, 0, -0.6);
    r.set('rWing', 0, 0, 0.6);
    r.bones.body.position.y += (0.25 - r.bones.body.position.y) * Math.min(1, dt * 4);
    return;
  }
  const rate = a.speed > 4 ? 9 : 6.5, f = Math.sin(t * rate);
  r.set('lWing', 0, 0, f * 0.75);
  r.set('rWing', 0, 0, -f * 0.75);
  r.set('lTip', 0, 0, f * 0.45);
  r.set('rTip', 0, 0, -f * 0.45);
  r.set('body', Math.min(0.6, a.speed * 0.06), 0, 0);
  r.set('legs', 0.6, 0, 0);
  r.set('tail', Math.sin(t * 2) * 0.1, 0, 0);
  if (a.action && a.action.pose) a.action.pose(r, a.action.t, a.action);
  if (a.hit > 0) r.set('body', -0.4 * a.hit, 0, 0);
  r.bones.body.position.y += (1.4 + Math.sin(t * rate) * 0.08 - r.bones.body.position.y) * Math.min(1, dt * 8);
}

function poseSerpent(r, a) {
  const t = r.time;
  r.phase += 0.016 * (1.2 + a.speed * 1.6);
  const amp = a.dead ? 0 : 0.22 + Math.min(0.2, a.speed * 0.04);
  for (let i = 0; i < r.segs; i++) r.set(`s${i}`, 0, Math.sin(r.phase - i * 0.9) * amp, a.dead ? 0.2 : 0);
  for (let k = 0; k < r.heads; k++) {
    const off = k * 1.3, spread = r.heads > 1 ? (k - (r.heads - 1) / 2) * 0.35 : 0;
    if (a.dead) {
      r.set(`n${k}`, 1.2, 0, 0);
      continue;
    }
    if (r.opts.torso) {
      r.set(`n${k}`, Math.sin(t * 1.1) * 0.05, Math.sin(t * 0.7) * 0.15, 0);
    } else {
      r.set(`n${k}`, 0.35 + Math.sin(t * 1.3 + off) * 0.12, Math.sin(t * 0.9 + off) * 0.25 + spread, 0);
      r.set(`h${k}`, -0.35, 0, 0);
    }
  }
  if (a.action && a.action.pose) a.action.pose(r, a.action.t, a.action);
  if (a.hit > 0) r.set('s0', -0.3 * a.hit, 0, 0);
}

function poseFloater(r, a, dt) {
  const t = r.time;
  if (a.dead) {
    r.set('core', 1.2, 0, 0);
    r.bones.core.position.y += (0.3 - r.bones.core.position.y) * Math.min(1, dt * 3);
    return;
  }
  r.set('core', Math.min(0.4, a.speed * 0.05), 0, Math.sin(t * 1.1) * 0.06);
  r.set('lArm', -0.3 + Math.sin(t * 2) * 0.2, 0, 0.4);
  r.set('rArm', -0.3 - Math.sin(t * 2) * 0.2, 0, -0.4);
  r.set('tail', Math.sin(t * 2.4) * 0.25, 0, Math.sin(t * 1.7) * 0.2);
  if (a.action && a.action.pose) a.action.pose(r, a.action.t, a.action);
  if (a.hit > 0) r.set('core', -0.3 * a.hit, 0, 0);
  r.bones.core.position.y += (r.bodyY + Math.sin(t * 2.2) * 0.12 - r.bones.core.position.y) * Math.min(1, dt * 6);
}

const POSES = { humanoid: poseHumanoid, quadruped: poseQuadruped, flyer: poseFlyer, serpent: poseSerpent, floater: poseFloater };
