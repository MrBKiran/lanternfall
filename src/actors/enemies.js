// Creatures of the gloom: hopping Gloomlings that roam the wilds (more of them at
// night), and the stone Hollow Wardens that guard each dark lantern.
import * as THREE from 'three';
import { heightAt, slopeAt, VILLAGE, SHRINES } from '../world/heightfield.js';
import { resolveCircle } from '../world/colliders.js';
import { part, merge, vcMat } from '../world/geo.js';

const G = THREE;
const WHITE = new G.Color('#ffffff');
const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
export const inVillage = (x, z, pad = 0) => Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < VILLAGE.r + pad;

const TYPES = {
  slime: { name: 'Gloomling', radius: 0.7, speed: 3.6, aggro: 15, reach: 1.7, windup: 0.42, cooldown: 1.15, leash: 45 },
  warden: { name: 'Hollow Warden', radius: 1.4, speed: 2.6, aggro: 19, reach: 3.1, windup: 0.85, cooldown: 1.5, leash: 24 },
};
const SLIME_HUES = ['#8a6ce0', '#7452cc', '#6040b6', '#4f2f9f', '#3f2388'];

let shared = null;
function sharedGeo() {
  if (shared) return shared;
  shared = {
    slime: new G.IcosahedronGeometry(0.75, 1),
    eye: new G.SphereGeometry(0.11, 8, 6),
    horn: new G.ConeGeometry(0.08, 0.28, 4),
    warden: merge([
      part(new G.DodecahedronGeometry(0.55, 0), '#6f6b78', -0.55, 0.55, 0),
      part(new G.DodecahedronGeometry(0.55, 0), '#6f6b78', 0.55, 0.55, 0),
      part(new G.DodecahedronGeometry(1.15, 0), '#7d7a86', 0, 2.0, 0, 1.15, 1, 0.9),
      part(new G.DodecahedronGeometry(0.62, 0), '#8a8794', 0, 3.35, 0.1),
      part(new G.IcosahedronGeometry(0.7, 0), '#5f8f4a', 0, 2.95, -0.2, 1.5, 0.5, 1.2),
      part(new G.IcosahedronGeometry(0.4, 0), '#6aa052', 0.25, 3.85, 0, 1, 0.5, 1),
      part(new G.OctahedronGeometry(0.32, 0), '#9b7bff', 0.5, 2.3, 0.95, 1, 1.6, 1),
    ]),
    wardenEyes: merge([
      part(new G.BoxGeometry(0.18, 0.09, 0.05), '#fff', -0.21, 3.42, 0.68),
      part(new G.BoxGeometry(0.18, 0.09, 0.05), '#fff', 0.21, 3.42, 0.68),
    ]),
    wardenArm: merge([
      part(new G.DodecahedronGeometry(0.42, 0), '#7d7a86', 0, -0.4, 0),
      part(new G.DodecahedronGeometry(0.58, 0), '#8a8794', 0, -1.05, 0.1),
    ]),
  };
  return shared;
}

function buildSlime(level) {
  const s = sharedGeo();
  const g = new G.Group();
  const mat = new G.MeshStandardMaterial({ color: SLIME_HUES[Math.min(level, 5) - 1], roughness: 0.35, flatShading: true, emissive: new G.Color('#2a0f5c'), emissiveIntensity: 0.4 });
  const body = new G.Mesh(s.slime, mat);
  body.castShadow = true;
  body.scale.set(1, 0.82, 1);
  const eyeMat = new G.MeshBasicMaterial({ color: '#ffe066' });
  const hornMat = new G.MeshStandardMaterial({ color: '#2a1d4a', flatShading: true });
  for (const x of [-0.25, 0.25]) {
    const eye = new G.Mesh(s.eye, eyeMat);
    eye.position.set(x, 0.12, 0.62);
    body.add(eye);
  }
  for (const [x, rz] of [[-0.3, 0.4], [0, 0], [0.3, -0.4]]) {
    const horn = new G.Mesh(s.horn, hornMat);
    horn.position.set(x, 0.75, -0.1);
    horn.rotation.z = rz;
    body.add(horn);
  }
  g.add(body);
  return { group: g, body, mat, base: new G.Color('#2a0f5c') };
}

function buildWarden() {
  const s = sharedGeo();
  const g = new G.Group();
  const mat = vcMat({ emissive: new G.Color('#000000') });
  const torso = new G.Mesh(s.warden, mat);
  torso.castShadow = true;
  const eyes = new G.Mesh(s.wardenEyes, new G.MeshBasicMaterial({ color: '#c9a8ff' }));
  const armL = new G.Group(), armR = new G.Group();
  for (const [arm, x] of [[armL, -1.4], [armR, 1.4]]) {
    arm.position.set(x, 2.6, 0);
    const m = new G.Mesh(s.wardenArm, mat);
    m.castShadow = true;
    arm.add(m);
  }
  g.add(torso, eyes, armL, armR);
  return { group: g, mat, armL, armR, base: new G.Color('#000000') };
}

class Enemy {
  constructor(game, type, level, x, z, home) {
    this.game = game;
    this.type = type;
    this.cfg = TYPES[type];
    this.level = level;
    const slime = type === 'slime';
    this.maxHp = slime ? 26 + level * 14 : 240;
    this.hp = this.maxHp;
    this.dmg = slime ? 5 + level * 3 : 18;
    this.xp = slime ? 10 + level * 6 : 120;
    this.pos = new G.Vector3(x, heightAt(x, z), z);
    this.home = home || { x, z };
    this.state = 'wander';
    this.t = 0;
    this.wt = 0;
    this.wx = x;
    this.wz = z;
    this.heading = Math.random() * 6.28;
    this.kbx = 0;
    this.kbz = 0;
    this.flash = 0;
    this.dead = false;
    this.deadT = 0;
    this.phase = Math.random() * 6;
    this.model = slime ? buildSlime(level) : buildWarden();
    this.mesh = this.model.group;
    this.baseScale = slime ? 0.9 + level * 0.08 : 1;
    this.mesh.scale.setScalar(this.baseScale);
    game.scene.add(this.mesh);
  }

  get name() {
    return this.cfg.name;
  }

  update(dt, player, g) {
    if (this.dead) {
      this.deadT += dt;
      const k = Math.max(0.001, 1 - this.deadT * 1.8);
      this.mesh.scale.set(this.baseScale * (1 + this.deadT), this.baseScale * k, this.baseScale * (1 + this.deadT));
      return this.deadT < 0.55;
    }
    const p = player.pos, dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz);
    const ok = !player.dead && g.mode === 'play' && !inVillage(p.x, p.z, 2);
    const homeD = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
    let tx = null, tz = null, spd = this.cfg.speed;
    this.t += dt;
    switch (this.state) {
      case 'wander':
        if (this.t > this.wt) {
          const a = Math.random() * 6.28, r = Math.random() * 12;
          this.wx = this.home.x + Math.cos(a) * r;
          this.wz = this.home.z + Math.sin(a) * r;
          this.t = 0;
          this.wt = 3 + Math.random() * 4;
        }
        if (Math.hypot(this.wx - this.pos.x, this.wz - this.pos.z) > 1) {
          tx = this.wx;
          tz = this.wz;
          spd *= 0.35;
        }
        if (ok && d < this.cfg.aggro * (1 + g.night * 0.3)) {
          this.state = 'chase';
          this.t = 0;
          if (this.type === 'warden') g.hud.toast('A Hollow Warden stirs!', 'warn');
        }
        break;
      case 'chase':
        if (!ok || homeD > this.cfg.leash) this.state = 'return';
        else if (d < this.cfg.reach) {
          this.state = 'windup';
          this.t = 0;
        } else {
          tx = p.x;
          tz = p.z;
        }
        break;
      case 'windup':
        this.heading = lerpAngle(this.heading, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        if (this.t >= this.cfg.windup) {
          if (ok && d < this.cfg.reach + 0.9) player.hurt(this.dmg, this.pos);
          if (this.type === 'warden') {
            g.cam.shake(0.5);
            g.audio.slam();
          }
          this.state = 'recover';
          this.t = 0;
        }
        break;
      case 'recover':
        if (this.t >= this.cfg.cooldown) {
          this.state = 'chase';
          this.t = 0;
        }
        break;
      case 'return':
        tx = this.home.x;
        tz = this.home.z;
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.2 * dt);
        if (homeD < 3) {
          this.state = 'wander';
          this.t = 0;
          this.wt = 0;
        }
        break;
    }

    let moved = false;
    if (tx !== null) {
      const mx = tx - this.pos.x, mz = tz - this.pos.z, l = Math.hypot(mx, mz);
      if (l > 0.05) {
        const nx = this.pos.x + (mx / l) * spd * dt, nz = this.pos.z + (mz / l) * spd * dt;
        if (heightAt(nx, nz) > 0.3 && !inVillage(nx, nz, 4)) {
          this.pos.x = nx;
          this.pos.z = nz;
          moved = true;
        } else if (this.state === 'wander') {
          this.t = this.wt;
        }
        this.heading = lerpAngle(this.heading, Math.atan2(mx, mz), 1 - Math.exp(-8 * dt));
      }
    }
    if (this.kbx || this.kbz) {
      const nx = this.pos.x + this.kbx * dt, nz = this.pos.z + this.kbz * dt;
      if (heightAt(nx, nz) > 0.3 && !inVillage(nx, nz, 4)) {
        this.pos.x = nx;
        this.pos.z = nz;
      }
      const f = Math.exp(-9 * dt);
      this.kbx *= f;
      this.kbz *= f;
      if (Math.abs(this.kbx) + Math.abs(this.kbz) < 0.05) this.kbx = this.kbz = 0;
    }
    resolveCircle(this.pos, this.cfg.radius * 0.8);
    this.pos.y = heightAt(this.pos.x, this.pos.z);
    this.animate(dt, moved, g);
    return true;
  }

  animate(dt, moved, g) {
    const m = this.model;
    this.flash = Math.max(0, this.flash - dt * 5);
    if (this.flash > 0.05) {
      m.mat.emissive.copy(WHITE);
      m.mat.emissiveIntensity = this.flash * 1.2;
    } else {
      m.mat.emissive.copy(m.base);
      m.mat.emissiveIntensity = this.type === 'slime' ? 0.4 + g.night * 0.8 : 0;
    }
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.heading;
    if (this.type === 'slime') {
      this.phase += dt * (moved ? 9 : 3);
      const hop = moved ? Math.abs(Math.sin(this.phase)) : 0.1 * Math.abs(Math.sin(this.phase));
      let sy = 0.82 + 0.1 * Math.cos(this.phase * 2), sxz = 1 + (0.82 - sy) * 0.6;
      if (this.state === 'windup') {
        const k = Math.min(1, this.t / this.cfg.windup);
        sy = 0.82 - 0.3 * k;
        sxz = 1 + 0.25 * k;
      } else if (this.state === 'recover' && this.t < 0.2) {
        sy = 1.05;
        sxz = 0.9;
      }
      m.body.scale.set(sxz, sy, sxz);
      m.body.position.y = 0.62 * sy + hop * 0.55 + (this.state === 'recover' && this.t < 0.2 ? (0.2 - this.t) * 3 : 0);
    } else {
      this.phase += dt * (moved ? 5 : 1);
      let a = Math.sin(this.phase) * (moved ? 0.5 : 0.05), b = -a;
      if (this.state === 'windup') a = b = -2.6 * Math.min(1, this.t / this.cfg.windup);
      else if (this.state === 'recover') a = b = -2.6 + Math.min(1, this.t / 0.15) * 2.9;
      m.armL.rotation.x = a;
      m.armR.rotation.x = b;
      this.mesh.position.y = this.pos.y + (moved ? Math.abs(Math.sin(this.phase)) * 0.12 : 0);
    }
  }

  hurt(amount, crit, from, g) {
    if (this.dead) return;
    this.hp -= amount;
    this.flash = 1;
    const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
    const kb = this.type === 'slime' ? 9 : 2.5;
    this.kbx = (dx / d) * kb;
    this.kbz = (dz / d) * kb;
    if (this.state === 'wander' || this.state === 'return') {
      this.state = 'chase';
      this.t = 0;
    }
    if (this.state === 'windup' && this.type === 'slime') {
      this.state = 'recover';
      this.t = 0.2;
    }
    g.hud.floater(this.pos, String(Math.round(amount)) + (crit ? '!' : ''), crit ? 'crit' : 'dmg', this.type === 'warden' ? 4.4 : 1.8);
    g.audio.hit(crit);
    if (this.hp <= 0) {
      this.dead = true;
      this.deadT = 0;
      g.onKill(this);
    }
  }
}

export class EnemySystem {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.spawnT = 0;
  }

  add(type, level, x, z, home) {
    const e = new Enemy(this.game, type, level, x, z, home);
    this.list.push(e);
    return e;
  }

  spawnWardens(shrines) {
    for (const s of shrines) {
      if (this.game.state.wardens.includes(s.def.id) || this.wardenFor(s.def.id)) continue;
      const e = this.add('warden', 3, s.x + 6, s.z + 4, { x: s.x, z: s.z });
      e.shrineId = s.def.id;
    }
  }

  wardenFor(id) {
    return this.list.find((e) => e.shrineId === id && !e.dead);
  }

  nearest(pos, maxD) {
    let best = null, bd = maxD;
    for (const e of this.list) {
      if (e.dead) continue;
      const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  hitFrom(player) {
    const g = this.game, st = g.stats();
    const fx = Math.sin(player.heading), fz = Math.cos(player.heading);
    let hits = 0;
    for (const e of this.list) {
      if (e.dead) continue;
      const dx = e.pos.x - player.pos.x, dz = e.pos.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d > 2.4 + e.cfg.radius) continue;
      if (d > 1.2 && (dx * fx + dz * fz) / d < 0.2) continue;
      const crit = Math.random() < 0.12;
      e.hurt(st.dmg * (0.85 + Math.random() * 0.3) * (crit ? 1.8 : 1), crit, player.pos, g);
      hits++;
    }
    if (hits) g.cam.shake(0.15);
  }

  trySpawn(center, rMin, rMax) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 6.28, r = rMin + Math.random() * (rMax - rMin);
      const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
      const h = heightAt(x, z);
      if (h < 1.2 || h > 42 || slopeAt(x, z) > 0.9 || inVillage(x, z, 16)) continue;
      if (SHRINES.some((s) => Math.hypot(x - s.x, z - s.z) < 24)) continue;
      const lvl = Math.min(5, 1 + Math.floor(Math.hypot(x - VILLAGE.x, z - VILLAGE.z) / 110));
      this.add('slime', lvl, x, z);
      return true;
    }
    return false;
  }

  seedAround(x, z, n) {
    for (let i = 0; i < n; i++) this.trySpawn({ x, z }, 50, 85);
  }

  clearSlimes() {
    for (const e of this.list) if (e.type === 'slime') this.game.scene.remove(e.mesh);
    this.list = this.list.filter((e) => e.type !== 'slime');
  }

  update(dt) {
    const g = this.game, p = g.player;
    this.spawnT -= dt;
    if (this.spawnT <= 0 && g.mode !== 'title') {
      this.spawnT = 1.2;
      const slimes = this.list.reduce((n, e) => n + (e.type === 'slime' && !e.dead ? 1 : 0), 0);
      const cap = Math.round((g.night > 0.5 ? 20 : 13) * (1 - g.state.lit.length * 0.12));
      if (slimes < cap) this.trySpawn(p.pos, 45, 100);
    }
    this.list = this.list.filter((e) => {
      const far = e.type === 'slime' && e.state !== 'chase' && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > 160;
      const keep = !far && e.update(dt, p, g);
      if (!keep) g.scene.remove(e.mesh);
      return keep;
    });
    for (let i = 0; i < this.list.length; i++) {
      const a = this.list[i];
      if (a.dead) continue;
      for (let j = i + 1; j < this.list.length; j++) {
        const b = this.list[j];
        if (b.dead) continue;
        const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, min = (a.cfg.radius + b.cfg.radius) * 0.9, d = Math.hypot(dx, dz);
        if (d < min && d > 1e-4) {
          const push = (min - d) / d / 2;
          a.pos.x += dx * push; a.pos.z += dz * push;
          b.pos.x -= dx * push; b.pos.z -= dz * push;
        }
      }
    }
  }
}
