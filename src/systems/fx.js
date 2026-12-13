// Visual effects: particles, shock rings, sword arcs, ground telegraphs for
// enemy attacks, projectiles, rain, snow and dust around the camera, and the
// floating damage numbers.
import * as THREE from 'three';
import { ELEMENTS, REACTIONS } from '../data/lore.js';

const MAXP = 1600;

const PARTICLE_VS = /* glsl */ `
attribute float aAlpha;
attribute float aSize;
attribute vec3 aColor;
varying vec3 vC;
varying float vA;
uniform float uScale;
void main() {
  vC = aColor;
  vA = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / max(0.5, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const PARTICLE_FS = /* glsl */ `
varying vec3 vC;
varying float vA;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = dot(d, d) * 4.0;
  if (r > 1.0) discard;
  gl_FragColor = vec4(vC, vA * (1.0 - r) * (1.0 - r));
}`;

class ParticlePool {
  constructor(scene, additive) {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAXP * 3);
    this.col = new Float32Array(MAXP * 3);
    this.alpha = new Float32Array(MAXP);
    this.size = new Float32Array(MAXP);
    this.vel = new Float32Array(MAXP * 3);
    this.life = new Float32Array(MAXP);
    this.max = new Float32Array(MAXP);
    this.grav = new Float32Array(MAXP);
    this.drag = new Float32Array(MAXP);
    this.size0 = new Float32Array(MAXP);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VS, fragmentShader: PARTICLE_FS, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: { value: 300 } },
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
    this.g = g;
    this.n = 0;
  }
  add(x, y, z, vx, vy, vz, r, gC, b, size, life, grav, drag) {
    if (this.n >= MAXP) return;
    const i = this.n++, i3 = i * 3;
    this.pos[i3] = x;
    this.pos[i3 + 1] = y;
    this.pos[i3 + 2] = z;
    this.vel[i3] = vx;
    this.vel[i3 + 1] = vy;
    this.vel[i3 + 2] = vz;
    this.col[i3] = r;
    this.col[i3 + 1] = gC;
    this.col[i3 + 2] = b;
    this.size[i] = this.size0[i] = size;
    this.life[i] = this.max[i] = life;
    this.grav[i] = grav;
    this.drag[i] = drag;
    this.alpha[i] = 1;
  }
  update(dt) {
    let n = this.n;
    for (let i = 0; i < n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        // Swap with the last live particle.
        n--;
        const j = n, i3 = i * 3, j3 = j * 3;
        for (const a of [this.pos, this.vel, this.col]) {
          a[i3] = a[j3];
          a[i3 + 1] = a[j3 + 1];
          a[i3 + 2] = a[j3 + 2];
        }
        for (const a of [this.life, this.max, this.grav, this.drag, this.size0, this.size, this.alpha]) a[i] = a[j];
        i--;
        continue;
      }
      const i3 = i * 3, k = Math.exp(-this.drag[i] * dt);
      this.vel[i3] *= k;
      this.vel[i3 + 1] = this.vel[i3 + 1] * k - this.grav[i] * dt;
      this.vel[i3 + 2] *= k;
      this.pos[i3] += this.vel[i3] * dt;
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const t = this.life[i] / this.max[i];
      this.alpha[i] = Math.min(1, t * 2.2);
      this.size[i] = this.size0[i] * (0.4 + 0.6 * t);
    }
    this.n = n;
    this.g.setDrawRange(0, n);
    for (const k of ['position', 'aColor', 'aAlpha', 'aSize']) this.g.attributes[k].needsUpdate = true;
  }
}

// A swept ribbon for weapon arcs; aT runs along the arc.
function arcGeometry(r0, r1, arc, n = 20) {
  const pos = [], t = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = -arc / 2 + (arc * i) / n;
    pos.push(Math.sin(a) * r0, 0, Math.cos(a) * r0, Math.sin(a) * r1, 0, Math.cos(a) * r1);
    t.push(i / n, i / n);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  g.setIndex(idx);
  return g;
}
const ARC_VS = `attribute float aT; varying float vT; varying float vR; void main(){ vT = aT; vR = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const ARC_FS = `uniform vec3 uColor; uniform float uSweep; uniform float uFade; uniform float uR0; uniform float uR1; varying float vT; varying float vR;
void main(){ float head = smoothstep(uSweep, uSweep - 0.08, vT); float tail = smoothstep(uSweep - 0.75, uSweep - 0.1, vT);
 float edge = smoothstep(uR0, uR1, vR); float a = head * tail * edge * uFade; if (a < 0.01) discard; gl_FragColor = vec4(uColor * (1.0 + edge), a * 0.85); }`;

const RAIN_VS = /* glsl */ `
attribute float aEnd;
uniform vec3 uCam;
uniform float uTime;
uniform vec3 uBox;
uniform vec3 uVel;
uniform float uLen;
varying float vA;
void main() {
  vec3 p = position * uBox + uVel * uTime;
  p = mod(p - uCam, uBox) + uCam - uBox * 0.5;
  p -= uVel * aEnd * uLen;
  vA = 1.0 - aEnd * 0.8;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const RAIN_FS = `uniform vec3 uColor; uniform float uOpacity; varying float vA; void main(){ gl_FragColor = vec4(uColor, uOpacity * vA); }`;
const FLAKE_VS = /* glsl */ `
uniform vec3 uCam;
uniform float uTime;
uniform vec3 uBox;
uniform vec3 uVel;
uniform float uSize;
attribute float aSeed;
void main() {
  vec3 p = position * uBox + uVel * uTime;
  p.x += sin(uTime * 1.3 + aSeed * 40.0) * 0.6;
  p.z += cos(uTime * 1.1 + aSeed * 30.0) * 0.6;
  p = mod(p - uCam, uBox) + uCam - uBox * 0.5;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * (0.6 + aSeed) / max(0.5, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FLAKE_FS = `uniform vec3 uColor; uniform float uOpacity; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d,d)*4.0; if (r > 1.0) discard; gl_FragColor = vec4(uColor, uOpacity * (1.0 - r)); }`;

const tmpV = new THREE.Vector3();
const COL = new THREE.Color();

export function elemColor(elem) {
  if (elem === 'light') return '#fff0a8';
  if (elem === 'shadow') return '#9a6ad8';
  return ELEMENTS[elem]?.color || '#ffffff';
}

export class Fx {
  constructor(scene, world, quality, overlay) {
    this.scene = scene;
    this.world = world;
    this.q = quality;
    this.add = new ParticlePool(scene, true);
    this.soft = new ParticlePool(scene, false);
    this.items = [];
    this.overlay = overlay;
    this.texts = [];
    this.time = 0;
    this._buildWeather();
    this.mats = {};
  }

  // ---- particles ---------------------------------------------------------------------
  burst(x, y, z, o = {}) {
    const n = Math.round((o.count ?? 12) * (this.q.key === 'low' ? 0.6 : 1));
    COL.set(o.color || '#ffffff');
    const k = o.glow ?? 1.4, sp = o.speed ?? 4, pool = o.soft ? this.soft : this.add;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, s = sp * (0.4 + Math.random() * 0.6);
      const h = Math.sqrt(1 - u * u);
      const up = o.up ?? 0.5;
      pool.add(
        x + (Math.random() - 0.5) * (o.spread ?? 0.3), y + (Math.random() - 0.5) * (o.spread ?? 0.3), z + (Math.random() - 0.5) * (o.spread ?? 0.3),
        Math.cos(a) * h * s, Math.abs(u) * s * up + (o.rise ?? 0), Math.sin(a) * h * s,
        COL.r * k, COL.g * k, COL.b * k, (o.size ?? 0.35) * (0.6 + Math.random() * 0.8), (o.life ?? 0.6) * (0.6 + Math.random() * 0.6), o.gravity ?? 4, o.drag ?? 2,
      );
    }
  }
  puff(x, y, z, color = '#c8b8a0', n = 8, size = 0.9) {
    this.burst(x, y, z, { count: n, color, speed: 1.6, life: 0.9, size, gravity: -0.6, drag: 3, soft: 1, glow: 1, up: 0.3 });
  }
  trail(x, y, z, color, size = 0.25) {
    COL.set(color);
    this.add.add(x, y, z, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, COL.r * 1.5, COL.g * 1.5, COL.b * 1.5, size, 0.35, 0, 1);
  }

  // ---- meshes that live for a moment ---------------------------------------------------
  _push(obj, life, update) {
    this.scene.add(obj);
    this.items.push({ obj, life, max: life, update });
  }

  ring(x, y, z, { r0 = 0.3, r1 = 4, color = '#ffffff', life = 0.45, width = 0.15, glow = 1.6 } = {}) {
    const g = new THREE.RingGeometry(1 - width, 1, 40, 1);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(glow), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y + 0.15, z);
    this._push(mesh, life, (it, t) => {
      const s = r0 + (r1 - r0) * (1 - (1 - t) ** 3);
      mesh.scale.set(s, 1, s);
      m.opacity = (1 - t) * 0.9;
    });
  }

  slash(x, y, z, yaw, { r = 2.2, arc = 2.2, color = '#ffffff', tilt = 0, roll = 0, life = 0.22, glow = 1.8 } = {}) {
    const g = arcGeometry(r * 0.35, r, arc);
    const m = new THREE.ShaderMaterial({
      vertexShader: ARC_VS, fragmentShader: ARC_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(color).multiplyScalar(glow) }, uSweep: { value: 0 }, uFade: { value: 1 }, uR0: { value: r * 0.35 }, uR1: { value: r } },
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.set(tilt, yaw, roll);
    this._push(mesh, life, (it, t) => {
      m.uniforms.uSweep.value = Math.min(1.3, t * 3.2);
      m.uniforms.uFade.value = 1 - Math.max(0, (t - 0.45) / 0.55);
    });
  }

  pillar(x, y, z, { color = '#ffd27a', h = 30, r = 1.2, life = 2.5, glow = 2 } = {}) {
    const g = new THREE.CylinderGeometry(r, r * 1.4, h, 16, 1, true);
    g.translate(0, h / 2, 0);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(glow), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    this._push(mesh, life, (it, t) => {
      m.opacity = Math.sin(t * Math.PI) * 0.7;
      mesh.scale.set(1 + t * 0.6, 1, 1 + t * 0.6);
    });
  }

  // A dome (for shields and fields), following an anchor if given.
  dome(anchor, { r = 1.4, color = '#ffd27a', life = 1, opacity = 0.25, follow = 1 } = {}) {
    const g = new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(anchor.x, anchor.y, anchor.z);
    const handle = { mesh, done: false };
    this._push(mesh, life, (it, t) => {
      if (follow) mesh.position.set(anchor.x, anchor.y, anchor.z);
      m.opacity = opacity * Math.min(1, (1 - t) * 4) * (0.8 + Math.sin(this.time * 6) * 0.2);
      if (handle.done) it.life = 0;
    });
    return handle;
  }

  // A disc of light on the ground for fields (follows an anchor; ends when life runs out).
  field(anchor, { r = 4, color = '#3aa8ff', life = 5, follow = 0 } = {}) {
    const mesh = this._drapedDisc(r, 28, 4, color, 0.3);
    const handle = { mesh, done: false, x: anchor.x, z: anchor.z };
    this._drape(mesh, anchor.x, anchor.z, r, 28, 4);
    this._push(mesh, life, (it, t) => {
      if (follow || handle.moved) {
        this._drape(mesh, handle.moved ? handle.x : anchor.x, handle.moved ? handle.z : anchor.z, r, 28, 4);
      }
      mesh.material.opacity = 0.32 * Math.min(1, t * 8) * Math.min(1, (1 - t) * 6) * (0.85 + Math.sin(this.time * 4) * 0.15);
      if (handle.done) it.life = 0;
    });
    return handle;
  }

  // ---- ground telegraphs ---------------------------------------------------------------
  // shape: circle (r), cone (r, arc, yaw), line (len, width, yaw). Fills over dur.
  telegraph(shape, x, z, { r = 3, arc = 1.2, yaw = 0, len = 10, width = 1.6, dur = 1, color = '#ff4a2a' } = {}) {
    const mk = (opacity) => {
      const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
      const g = new THREE.BufferGeometry();
      return new THREE.Mesh(g, m);
    };
    const outer = mk(0.22), inner = mk(0.38);
    const w = this.world;
    const build = (mesh, k) => {
      const pos = [], idx = [];
      if (shape === 'line') {
        const n = 12, c = Math.cos(yaw), s = Math.sin(yaw), L = len * k;
        for (let i = 0; i <= n; i++) {
          const d = (L * i) / n;
          for (const side of [-1, 1]) {
            const px = x + s * d + c * side * width * 0.5, pz = z + c * d - s * side * width * 0.5;
            pos.push(px, w.surfaceAt(px, pz) + 0.12, pz);
          }
          if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        }
      } else {
        const seg = 28, rings = 4, a0 = shape === 'cone' ? yaw - arc / 2 : 0, a1 = shape === 'cone' ? yaw + arc / 2 : Math.PI * 2, R = r * k;
        pos.push(x, w.surfaceAt(x, z) + 0.12, z);
        for (let j = 1; j <= rings; j++) {
          for (let i = 0; i <= seg; i++) {
            const a = a0 + ((a1 - a0) * i) / seg, rr = (R * j) / rings;
            const px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr;
            pos.push(px, w.surfaceAt(px, pz) + 0.12, pz);
          }
        }
        for (let i = 0; i < seg; i++) idx.push(0, 1 + i, 2 + i);
        for (let j = 1; j < rings; j++) {
          const b0 = 1 + (j - 1) * (seg + 1), b1 = 1 + j * (seg + 1);
          for (let i = 0; i < seg; i++) idx.push(b0 + i, b1 + i, b0 + i + 1, b0 + i + 1, b1 + i, b1 + i + 1);
        }
      }
      mesh.geometry.dispose();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      mesh.geometry = g;
    };
    build(outer, 1);
    build(inner, 0.05);
    const grp = new THREE.Group();
    grp.add(outer, inner);
    grp.renderOrder = 3;
    const handle = { cancel: () => (handle.dead = true), dead: false };
    let lastK = 0;
    this._push(grp, dur + 0.15, (it, t) => {
      const k = Math.min(1, (t * (dur + 0.15)) / dur);
      if (k - lastK > 0.04 || k === 1) {
        build(inner, Math.max(0.05, k));
        lastK = k;
      }
      outer.material.opacity = 0.22 + (k >= 1 ? 0.3 : 0);
      if (handle.dead) it.life = 0;
    });
    return handle;
  }

  _drapedDisc(r, seg, rings, color, opacity) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.3), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 });
    const g = new THREE.BufferGeometry();
    const n = 1 + rings * (seg + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const idx = [];
    for (let i = 0; i < seg; i++) idx.push(0, 1 + i, 2 + i);
    for (let j = 1; j < rings; j++) {
      const b0 = 1 + (j - 1) * (seg + 1), b1 = 1 + j * (seg + 1);
      for (let i = 0; i < seg; i++) idx.push(b0 + i, b1 + i, b0 + i + 1, b0 + i + 1, b1 + i, b1 + i + 1);
    }
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    return mesh;
  }
  _drape(mesh, x, z, r, seg, rings) {
    const p = mesh.geometry.attributes.position.array, w = this.world;
    p[0] = x;
    p[1] = w.surfaceAt(x, z) + 0.1;
    p[2] = z;
    let o = 3;
    for (let j = 1; j <= rings; j++) {
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2, rr = (r * j) / rings;
        const px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr;
        p[o++] = px;
        p[o++] = w.surfaceAt(px, pz) + 0.1;
        p[o++] = pz;
      }
    }
    mesh.geometry.attributes.position.needsUpdate = true;
  }

  // ---- projectiles ---------------------------------------------------------------------
  projMesh(kind, color) {
    const c = new THREE.Color(color || '#ffffff');
    const glow = (k = 2.2) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k) });
    let mesh;
    if (kind === 'arrow') {
      const g = new THREE.CylinderGeometry(0.015, 0.015, 0.8, 4);
      g.rotateX(Math.PI / 2);
      mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: color ? c.clone().multiplyScalar(1.5) : '#8a6a4a' }));
    } else if (kind === 'boulder') {
      mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6), new THREE.MeshStandardMaterial({ color: '#7a7064', roughness: 1, flatShading: true }));
      mesh.castShadow = true;
    } else if (kind === 'spike' || kind === 'feather' || kind === 'ice') {
      const g = new THREE.ConeGeometry(0.08, 0.6, 4);
      g.rotateX(Math.PI / 2);
      mesh = new THREE.Mesh(g, glow(kind === 'feather' ? 1 : 1.6));
    } else if (kind === 'leaf') {
      const g = new THREE.PlaneGeometry(0.3, 0.18);
      mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.3), side: THREE.DoubleSide }));
    } else {
      mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(kind === 'glob' ? 0.22 : 0.18, 1), glow(kind === 'glob' ? 1.2 : 2.4));
    }
    this.scene.add(mesh);
    return mesh;
  }
  freeMesh(mesh) {
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }

  // ---- floating text (damage numbers, reaction names) -------------------------------------
  text(x, y, z, str, cls = '', color = null) {
    if (!this.overlay) return;
    let el = this.texts.find((t) => t.life <= 0);
    if (!el) {
      if (this.texts.length > 40) return;
      const div = document.createElement('div');
      div.className = 'ftext';
      this.overlay.appendChild(div);
      el = { div, life: 0 };
      this.texts.push(el);
    }
    el.div.textContent = str;
    el.div.className = `ftext ${cls}`;
    el.div.style.color = color || '';
    el.x = x + (Math.random() - 0.5) * 0.6;
    el.y = y;
    el.z = z + (Math.random() - 0.5) * 0.6;
    el.life = el.max = cls.includes('react') ? 1.3 : 0.95;
    el.div.style.display = '';
  }
  damage(x, y, z, amount, { crit = false, elem = 'phys', heal = false, player = false } = {}) {
    const str = heal ? `+${Math.round(amount)}` : `${Math.round(amount)}`;
    const color = heal ? '#7aff9a' : player ? '#ff6a5a' : elem === 'phys' ? null : elemColor(elem);
    this.text(x, y, z, str, `${crit ? 'crit' : ''} ${heal ? 'heal' : ''} ${player ? 'hurt' : ''}`, color);
  }
  reaction(x, y, z, key) {
    const r = REACTIONS[key];
    if (r) this.text(x, y + 0.5, z, r.name, 'react', r.color);
  }

  // ---- weather ------------------------------------------------------------------------
  _buildWeather() {
    const n = this.q.key === 'low' ? 900 : 1800;
    const base = new Float32Array(n * 2 * 3), end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = Math.random(), y = Math.random(), z = Math.random();
      for (let k = 0; k < 2; k++) {
        base.set([x, y, z], (i * 2 + k) * 3);
        end[i * 2 + k] = k;
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(base, 3));
    rg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.rainU = {
      uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uBox: { value: new THREE.Vector3(36, 22, 36) },
      uVel: { value: new THREE.Vector3(1.5, -16, 0.8) }, uLen: { value: 0.045 }, uColor: { value: new THREE.Color('#aab8c8') }, uOpacity: { value: 0 },
    };
    this.rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ vertexShader: RAIN_VS, fragmentShader: RAIN_FS, uniforms: this.rainU, transparent: true, depthWrite: false }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.scene.add(this.rain);
    const fn = this.q.key === 'low' ? 1000 : 2000;
    const fp = new Float32Array(fn * 3), seed = new Float32Array(fn);
    for (let i = 0; i < fn; i++) {
      fp.set([Math.random(), Math.random(), Math.random()], i * 3);
      seed[i] = Math.random();
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    fg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.flakeU = {
      uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uBox: { value: new THREE.Vector3(40, 24, 40) },
      uVel: { value: new THREE.Vector3(0.6, -1.6, 0.3) }, uSize: { value: 22 }, uColor: { value: new THREE.Color('#ffffff') }, uOpacity: { value: 0 },
    };
    this.flakes = new THREE.Points(fg, new THREE.ShaderMaterial({ vertexShader: FLAKE_VS, fragmentShader: FLAKE_FS, uniforms: this.flakeU, transparent: true, depthWrite: false }));
    this.flakes.frustumCulled = false;
    this.flakes.visible = false;
    this.scene.add(this.flakes);
  }

  weatherUpdate(dt, camera, w, night) {
    this.rainU.uTime.value += dt;
    this.flakeU.uTime.value += dt;
    this.rainU.uCam.value.copy(camera.position);
    this.flakeU.uCam.value.copy(camera.position);
    const rain = w.rain || 0;
    this.rain.visible = rain > 0.03;
    this.rainU.uOpacity.value = rain * (night ? 0.25 : 0.4);
    const snow = w.snow || 0, dust = w.dust || 0;
    this.flakes.visible = snow > 0.03 || dust > 0.03;
    if (dust > snow) {
      this.flakeU.uColor.value.set('#c8a06a');
      this.flakeU.uVel.value.set(9, -0.4, 3);
      this.flakeU.uSize.value = 14;
      this.flakeU.uOpacity.value = dust * 0.55;
    } else {
      this.flakeU.uColor.value.set(night ? '#9aa8c0' : '#ffffff');
      this.flakeU.uVel.value.set(0.8 + snow * 3, -1.6 - snow, 0.4 + snow);
      this.flakeU.uSize.value = 24;
      this.flakeU.uOpacity.value = snow * 0.85;
    }
  }

  // ---- per frame -----------------------------------------------------------------------
  update(dt, camera, width, height) {
    this.time += dt;
    this.add.update(dt);
    this.soft.update(dt);
    const scale = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    this.add.mat.uniforms.uScale.value = scale;
    this.soft.mat.uniforms.uScale.value = scale;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      if (it.life <= 0) {
        this.scene.remove(it.obj);
        it.obj.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        this.items.splice(i, 1);
        continue;
      }
      it.update(it, 1 - it.life / it.max);
    }
    for (const t of this.texts) {
      if (t.life <= 0) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.div.style.display = 'none';
        continue;
      }
      const k = 1 - t.life / t.max;
      tmpV.set(t.x, t.y + k * 1.2, t.z).project(camera);
      if (tmpV.z > 1) {
        t.div.style.display = 'none';
        continue;
      }
      t.div.style.display = '';
      t.div.style.transform = `translate(${((tmpV.x + 1) / 2) * width}px, ${((1 - tmpV.y) / 2) * height}px) translate(-50%, -50%) scale(${k < 0.15 ? 0.6 + k * 4 : 1})`;
      t.div.style.opacity = String(Math.min(1, (t.life / t.max) * 3));
    }
  }
}
