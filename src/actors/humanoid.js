// Builds the chunky storybook characters (hero and villagers) from primitives,
// and animates them procedurally: walk cycle, idle breathing, jumps and sword swings.
import * as THREE from 'three';

const G = THREE;
const mat = (hex, extra = {}) => new G.MeshStandardMaterial({ color: hex, roughness: 0.8, flatShading: true, ...extra });
function boxAt(w, h, d, x, y, z) {
  const g = new G.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

export function buildHumanoid(o = {}) {
  const c = {
    skin: '#f1c7a0', tunic: '#2f7d6d', trousers: '#4a3b2f', boots: '#3a2a1e', trim: '#ffc94a',
    hat: '#d9572b', hatStyle: 'wizard', hair: '#5a3a22', scarf: '#ffc94a', robe: false, beard: null,
    sword: false, lantern: false, staff: false, scale: 1, ...o,
  };
  const root = new G.Group();
  const body = new G.Group();
  root.add(body);
  const M = {
    skin: mat(c.skin), tunic: mat(c.tunic), trousers: mat(c.trousers), boots: mat(c.boots),
    dark: mat('#1b1410'), trim: mat(c.trim, { metalness: 0.35, roughness: 0.45 }), leather: mat('#5b3a1e'),
  };
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => {
    const me = new G.Mesh(geo, m);
    me.position.set(x, y, z);
    me.castShadow = true;
    parent.add(me);
    return me;
  };

  const legL = new G.Group(), legR = new G.Group();
  for (const [g, x] of [[legL, -0.16], [legR, 0.16]]) {
    g.position.set(x, 0.78, 0);
    add(g, boxAt(0.24, 0.62, 0.26, 0, -0.31, 0), M.trousers);
    add(g, boxAt(0.28, 0.2, 0.38, 0, -0.68, 0.05), M.boots);
    body.add(g);
  }

  add(body, new G.CylinderGeometry(0.34, 0.42, 0.78, 8), M.tunic, 0, 1.17, 0);
  if (c.robe) add(body, new G.CylinderGeometry(0.42, 0.62, 0.86, 8), M.tunic, 0, 0.5, 0);
  else add(body, new G.CylinderGeometry(0.43, 0.48, 0.24, 8), M.tunic, 0, 0.86, 0);
  add(body, new G.CylinderGeometry(0.435, 0.435, 0.1, 8), M.leather, 0, 0.98, 0);
  add(body, new G.BoxGeometry(0.14, 0.12, 0.06), M.trim, 0, 0.98, 0.44);

  const head = new G.Group();
  head.position.set(0, 1.86, 0);
  body.add(head);
  add(head, new G.IcosahedronGeometry(0.34, 1), M.skin);
  add(head, new G.SphereGeometry(0.055, 6, 4), M.dark, -0.12, 0.03, 0.3);
  add(head, new G.SphereGeometry(0.055, 6, 4), M.dark, 0.12, 0.03, 0.3);
  add(head, new G.SphereGeometry(0.06, 6, 4), M.skin, 0, -0.06, 0.34);
  const blush = mat('#f29b8f');
  add(head, new G.SphereGeometry(0.05, 6, 4), blush, -0.2, -0.09, 0.26);
  add(head, new G.SphereGeometry(0.05, 6, 4), blush, 0.2, -0.09, 0.26);
  if (c.beard) {
    const b = add(head, new G.ConeGeometry(0.27, 0.55, 7), mat(c.beard), 0, -0.36, 0.16);
    b.rotation.x = Math.PI;
  }
  if (c.hatStyle === 'wizard') {
    const hat = mat(c.hat);
    add(head, new G.CylinderGeometry(0.6, 0.6, 0.06, 12), hat, 0, 0.24, 0);
    add(head, new G.CylinderGeometry(0.39, 0.41, 0.12, 12), M.trim, 0, 0.32, 0);
    const cone = add(head, new G.ConeGeometry(0.39, 1.0, 9), hat, 0, 0.76, -0.06);
    cone.rotation.x = -0.2;
  } else if (c.hatStyle === 'hood') {
    const hood = add(head, new G.SphereGeometry(0.42, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(c.hat), 0, 0.04, -0.05);
    hood.rotation.x = -0.15;
  } else {
    add(head, new G.SphereGeometry(0.37, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(c.hair), 0, 0.03, -0.03);
    if (c.hatStyle === 'cap') {
      add(head, new G.CylinderGeometry(0.37, 0.39, 0.18, 10), mat(c.hat), 0, 0.27, 0);
      const f = add(head, new G.BoxGeometry(0.05, 0.45, 0.1), M.trim, 0.3, 0.45, -0.1);
      f.rotation.z = -0.5;
    } else if (c.hatStyle === 'circlet') {
      const ring = add(head, new G.TorusGeometry(0.35, 0.04, 6, 16), M.trim, 0, 0.15, 0);
      ring.rotation.x = Math.PI / 2;
      add(head, new G.OctahedronGeometry(0.07, 0), mat('#7ee0ff', { emissive: '#3fbfff', emissiveIntensity: 1 }), 0, 0.17, 0.35);
    }
  }
  if (c.scarf) {
    const ring = add(body, new G.TorusGeometry(0.3, 0.1, 6, 12), mat(c.scarf), 0, 1.58, 0);
    ring.rotation.x = Math.PI / 2;
    const tail = add(body, new G.BoxGeometry(0.16, 0.55, 0.06), mat(c.scarf), 0.14, 1.34, -0.34);
    tail.rotation.x = 0.25;
  }

  const armL = new G.Group(), armR = new G.Group();
  for (const [g, x] of [[armL, -0.47], [armR, 0.47]]) {
    g.position.set(x, 1.48, 0);
    add(g, boxAt(0.2, 0.62, 0.22, 0, -0.31, 0), M.tunic);
    add(g, new G.IcosahedronGeometry(0.12, 0), M.skin, 0, -0.68, 0);
    body.add(g);
  }

  let blade = null, lanternGlow = null;
  if (c.sword) {
    const s = new G.Group();
    s.position.set(0, -0.68, 0.02);
    s.rotation.x = Math.PI / 2;
    armR.add(s);
    add(s, boxAt(0.07, 0.26, 0.07, 0, -0.05, 0), M.leather);
    add(s, boxAt(0.38, 0.06, 0.1, 0, 0.1, 0), M.trim);
    blade = mat('#e3ecf5', { metalness: 0.6, roughness: 0.25, emissive: '#7fd8ff', emissiveIntensity: 0 });
    add(s, boxAt(0.1, 0.95, 0.03, 0, 0.6, 0), blade);
    add(s, new G.ConeGeometry(0.07, 0.16, 4), blade, 0, 1.15, 0);
  }
  if (c.staff) {
    const s = new G.Group();
    s.position.set(0, -0.68, 0.05);
    armR.add(s);
    add(s, new G.CylinderGeometry(0.05, 0.06, 2.3, 6), M.leather, 0, 0.35, 0);
    add(s, new G.IcosahedronGeometry(0.15, 0), mat('#9ff3ff', { emissive: '#3fd0ff', emissiveIntensity: 1.4 }), 0, 1.58, 0);
  }
  if (c.lantern) {
    const l = new G.Group();
    l.position.set(-0.44, 0.9, 0.14);
    body.add(l);
    add(l, new G.BoxGeometry(0.2, 0.04, 0.2), M.trim, 0, 0.14, 0);
    add(l, new G.BoxGeometry(0.2, 0.04, 0.2), M.trim, 0, -0.14, 0);
    lanternGlow = mat('#ffe7a6', { emissive: '#ffbf3f', emissiveIntensity: 1 });
    add(l, new G.BoxGeometry(0.15, 0.24, 0.15), lanternGlow);
  }
  root.scale.setScalar(c.scale);
  return { root, body, head, legL, legR, armL, armR, blade, lanternGlow, phase: 0 };
}

const ease = (t) => 1 - (1 - t) * (1 - t);

// st: { moving, speed, attack (-1 when idle, else 0..1), air, t, talk }
export function animateHumanoid(h, dt, st) {
  if (st.moving) h.phase += dt * (5 + st.speed * 6);
  const amp = st.moving ? Math.min(1, st.speed) * 0.75 : 0;
  const sw = Math.sin(h.phase) * amp;
  h.legL.rotation.x = st.air ? -0.6 : sw;
  h.legR.rotation.x = st.air ? 0.35 : -sw;
  h.armL.rotation.x = st.air ? -0.9 : -sw * 0.8;
  h.armL.rotation.z = st.air ? -0.3 : 0;
  h.body.rotation.y = 0;
  if (st.attack >= 0) {
    const a = st.attack;
    h.armR.rotation.x = a < 0.35 ? -2.7 * ease(a / 0.35) : -2.7 + 2.2 * ease((a - 0.35) / 0.65);
    h.body.rotation.y = a < 0.35 ? 0.35 * (a / 0.35) : 0.35 - 0.7 * ease((a - 0.35) / 0.65);
  } else {
    h.armR.rotation.x = st.air ? -0.9 : sw * 0.8;
  }
  h.armR.rotation.z = st.air ? 0.3 : 0;
  h.body.position.y = st.moving ? Math.abs(Math.cos(h.phase)) * 0.09 * amp : Math.sin(st.t * 2) * 0.015;
  h.head.rotation.z = st.moving ? 0 : Math.sin(st.t * 0.9) * 0.04;
  h.head.rotation.x = st.talk ? Math.sin(st.t * 9) * 0.05 : 0;
}
