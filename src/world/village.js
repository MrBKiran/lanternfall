// Mossbrook: timber houses with glowing windows, a well, a campfire, a market
// stall, lamp posts and banners around the plaza.
import * as THREE from 'three';
import { VILLAGE, PATHS } from './heightfield.js';
import { part, merge, vcMat } from './geo.js';
import { addCollider } from './colliders.js';

const G = THREE;
const WALLS = ['#efe4cf', '#e6d3b0', '#f2eadb', '#dccbb0'];
const ROOFS = ['#b84a3a', '#3f6fa0', '#5f8f4a', '#8b5a9e', '#c7782f'];

function house(wall, roof, windowMat, w = 6, d = 5, h = 3.4) {
  const g = new G.Group();
  const shape = new G.Shape([new G.Vector2(-w / 2 - 0.5, 0), new G.Vector2(w / 2 + 0.5, 0), new G.Vector2(0, 2.7)]);
  const roofGeo = new G.ExtrudeGeometry(shape, { depth: d + 0.9, bevelEnabled: false });
  roofGeo.translate(0, h, -(d + 0.9) / 2);
  const beams = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) beams.push(part(new G.BoxGeometry(0.2, h, 0.2), '#6b4a2f', (sx * w) / 2, h / 2, (sz * d) / 2));
  const body = new G.Mesh(merge([
    part(new G.BoxGeometry(w + 0.4, 0.5, d + 0.4), '#8a8580', 0, 0.25, 0),
    part(new G.BoxGeometry(w, h, d), wall, 0, h / 2, 0),
    part(roofGeo, roof),
    part(new G.BoxGeometry(0.7, 2, 0.7), '#8a7f74', w * 0.25, h + 2, -d * 0.2),
    part(new G.BoxGeometry(1.2, 2.1, 0.15), '#5a3a22', 0, 1.05, d / 2 + 0.05),
    part(new G.BoxGeometry(w, 0.2, 0.2), '#6b4a2f', 0, h - 0.1, d / 2 + 0.02),
    ...beams,
  ]), vcMat());
  body.castShadow = body.receiveShadow = true;
  const windows = new G.Mesh(merge([
    part(new G.BoxGeometry(0.9, 0.8, 0.1), '#fff', -w * 0.3, 1.9, d / 2 + 0.06),
    part(new G.BoxGeometry(0.9, 0.8, 0.1), '#fff', w * 0.3, 1.9, d / 2 + 0.06),
    part(new G.BoxGeometry(0.1, 0.8, 0.9), '#fff', -w / 2 - 0.06, 1.9, 0),
    part(new G.BoxGeometry(0.1, 0.8, 0.9), '#fff', w / 2 + 0.06, 1.9, 0),
  ]), windowMat);
  g.add(body, windows);
  return g;
}

export function buildVillage(scene) {
  const V = VILLAGE;
  const root = new G.Group();
  root.position.set(V.x, V.h, V.z);
  scene.add(root);
  const windowMat = new G.MeshStandardMaterial({ color: '#3a2a18', emissive: new G.Color('#ffb347'), emissiveIntensity: 0 });
  const glowMat = new G.MeshStandardMaterial({ color: '#ffe2a0', emissive: new G.Color('#ffc14d'), emissiveIntensity: 0.3 });
  const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
  const heads = PATHS.map((p) => Math.atan2(p[2].x - p[0].x, p[2].z - p[0].z));
  const clear = (a, w) => !heads.some((h) => Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))) < w);
  const place = (obj, x, z, rotY, r) => {
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    root.add(obj);
    if (r) addCollider(V.x + x, V.z + z, r);
  };

  let n = 0;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    if (!clear(a, 0.45)) continue;
    const [x, z] = at(a, 25);
    place(house(WALLS[n % 4], ROOFS[n % 5], windowMat, 5.5 + (n % 2), 5), x, z, a + Math.PI, 3.4);
    n++;
  }

  // The well at the heart of the plaza.
  const well = new G.Mesh(merge([
    part(new G.CylinderGeometry(1.3, 1.4, 1, 10), '#9a958c', 0, 0.5, 0),
    part(new G.CylinderGeometry(1.05, 1.05, 0.05, 10), '#2a5a7a', 0, 0.96, 0),
    part(new G.BoxGeometry(0.16, 2.4, 0.16), '#6b4a2f', -1.1, 1.2, 0),
    part(new G.BoxGeometry(0.16, 2.4, 0.16), '#6b4a2f', 1.1, 1.2, 0),
    part(new G.BoxGeometry(2.4, 0.14, 0.14), '#6b4a2f', 0, 2.2, 0),
    part(new G.ConeGeometry(1.9, 1.1, 4), '#8b5a3c', 0, 2.85, 0, 1, 1, 1, 0, Math.PI / 4, 0),
  ]), vcMat());
  well.castShadow = well.receiveShadow = true;
  place(well, 0, 0, 0, 1.6);

  // Campfire with log benches.
  const fireAngle = 2.3;
  const [fx, fz] = at(fireAngle, 11);
  const fire = new G.Group();
  const stones = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    stones.push(part(new G.DodecahedronGeometry(0.28, 0), '#7d7770', Math.cos(a) * 0.9, 0.12, Math.sin(a) * 0.9));
  }
  const logs = new G.Mesh(merge([
    ...stones,
    part(new G.CylinderGeometry(0.14, 0.14, 1.5, 6), '#5a3a22', 0, 0.2, 0, 1, 1, 1, Math.PI / 2, 0.5, 0),
    part(new G.CylinderGeometry(0.14, 0.14, 1.5, 6), '#6b4a2f', 0, 0.25, 0, 1, 1, 1, Math.PI / 2, -0.7, 0),
    part(new G.BoxGeometry(2.6, 0.5, 0.6), '#7a5534', 0, 0.25, 2.6),
    part(new G.BoxGeometry(2.6, 0.5, 0.6), '#7a5534', 2.6, 0.25, 0, 1, 1, 1, 0, Math.PI / 2, 0),
  ]), vcMat());
  logs.castShadow = logs.receiveShadow = true;
  const flameMat = new G.MeshBasicMaterial({ color: '#ff8a2a' });
  const flame = new G.Mesh(new G.ConeGeometry(0.5, 1.3, 6), flameMat);
  flame.position.y = 0.8;
  const flame2 = new G.Mesh(new G.ConeGeometry(0.28, 0.9, 6), new G.MeshBasicMaterial({ color: '#ffe07a' }));
  flame2.position.y = 0.65;
  const fireLight = new G.PointLight('#ff9a40', 30, 30, 2);
  fireLight.position.y = 1.6;
  fire.add(logs, flame, flame2, fireLight);
  place(fire, fx, fz, -fireAngle, 1.2);

  // Market stall.
  const stallAngle = 0.4;
  const [sx, sz] = at(stallAngle, 13);
  const stripes = [];
  for (let i = 0; i < 6; i++) stripes.push(part(new G.BoxGeometry(0.6, 0.12, 2.2), i % 2 ? '#f3e6c8' : '#c0392b', -1.5 + i * 0.6, 2.7, 0, 1, 1, 1, 0.12, 0, 0));
  const stall = new G.Mesh(merge([
    part(new G.BoxGeometry(3.2, 0.9, 1.3), '#8a5a34', 0, 0.45, 0.3),
    part(new G.BoxGeometry(0.15, 2.7, 0.15), '#6b4a2f', -1.5, 1.35, -0.7),
    part(new G.BoxGeometry(0.15, 2.7, 0.15), '#6b4a2f', 1.5, 1.35, -0.7),
    part(new G.BoxGeometry(0.15, 2.7, 0.15), '#6b4a2f', -1.5, 1.35, 1.0),
    part(new G.BoxGeometry(0.15, 2.7, 0.15), '#6b4a2f', 1.5, 1.35, 1.0),
    part(new G.SphereGeometry(0.16, 6, 4), '#e0414f', -0.9, 1.05, 0.4),
    part(new G.SphereGeometry(0.16, 6, 4), '#e0414f', -0.5, 1.05, 0.5),
    part(new G.SphereGeometry(0.16, 6, 4), '#4f7be0', 0.1, 1.05, 0.4),
    part(new G.BoxGeometry(0.5, 0.3, 0.4), '#c9a14a', 0.9, 1.05, 0.3),
    ...stripes,
  ]), vcMat());
  stall.castShadow = stall.receiveShadow = true;
  place(stall, sx, sz, stallAngle + Math.PI, 1.8);

  // Lamp posts and banners.
  const lamps = [];
  const lampMeshParts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    if (!clear(a, 0.25)) continue;
    const [x, z] = at(a, 17);
    lampMeshParts.push(part(new G.CylinderGeometry(0.11, 0.15, 3.2, 6), '#3b3530', x, 1.6, z));
    lamps.push(part(new G.BoxGeometry(0.45, 0.55, 0.45), '#fff', x, 3.35, z));
    addCollider(V.x + x, V.z + z, 0.3);
  }
  for (const h of heads) {
    for (const side of [-1, 1]) {
      const [x, z] = at(h + side * 0.32, 30);
      lampMeshParts.push(part(new G.CylinderGeometry(0.1, 0.12, 5, 6), '#5a3a22', x, 2.5, z));
      lampMeshParts.push(part(new G.BoxGeometry(1.1, 2, 0.06), '#2f7d6d', x + Math.cos(h) * 0.6 * side, 3.7, z - Math.sin(h) * 0.6 * side, 1, 1, 1, 0, h + Math.PI / 2, 0));
      lamps.push(part(new G.OctahedronGeometry(0.22, 0), '#fff', x, 5.15, z));
      addCollider(V.x + x, V.z + z, 0.3);
    }
  }
  const posts = new G.Mesh(merge(lampMeshParts), vcMat());
  posts.castShadow = true;
  root.add(posts, new G.Mesh(merge(lamps), glowMat));

  const w = (x, z) => ({ x: V.x + x, y: V.h, z: V.z + z });
  const spots = {
    spawn: w(0, 7),
    elder: { ...w(-3.4, 3.2), face: 0.4 },
    merchant: { ...w(sx * 1.1, sz * 1.1), face: stallAngle + Math.PI },
    tam: { ...w(fx + 0.4 * Math.sin(-fireAngle), fz + 2.4), face: Math.PI },
    pip: { ...w(6, -2), face: 0 },
  };

  return {
    spots,
    fire: { x: V.x + fx, z: V.z + fz },
    update(t, night) {
      windowMat.emissiveIntensity = 0.1 + night * 1.6;
      glowMat.emissiveIntensity = 0.3 + night * 2.2;
      const f = 0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.07;
      flame.scale.set(1, f, 1);
      flame2.scale.set(1, 2 - f, 1);
      fireLight.intensity = (18 + night * 50) * f;
    },
  };
}
