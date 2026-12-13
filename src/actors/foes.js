// Everything that fights: wild creatures, camps, the great bosses at the dark
// beacons and in their lairs, the allies a hero summons, and the familiar that
// follows the party. Foes share combat.enemies so blows, spells and reactions
// find them; each one runs a small brain picked by its `ai` kind.
import * as THREE from 'three';
import { buildHumanoid, buildQuadruped, buildFlyer, buildSerpent, buildFloater, buildWeapon } from './rig.js';
import { action } from './moves.js';
import { CREATURES, BOSSES, ATTACKS, SPAWNS, CAMPS, CAMP_GROUPS } from '../data/creatures.js';
import { MINIONS, FAMILIARS } from '../data/magic.js';
import { REGIONS } from '../data/regions.js';
import { mulberry32, hashStr } from '../core/rng.js';
import { damp, dampAngle, wrapAngle, TAU } from '../core/mathx.js';

const BUILD = { humanoid: buildHumanoid, quadruped: buildQuadruped, flyer: buildFlyer, serpent: buildSerpent, floater: buildFloater };
const DUAL = new Set(['daggers', 'sai', 'claws']);
const BEAST_PLANS = new Set(['quadruped', 'flyer', 'serpent']);
const ELEM_COLOR = { ember: '#ff7a2a', tide: '#3aa8ff', gale: '#5affc8', frost: '#a8e4ff', volt: '#c77dff', light: '#fff0a8', shadow: '#9a6ad8' };
const elemColorOf = (e) => ELEM_COLOR[e] || '#e8dcc0';

export const foeHp = (L, m) => 95 * Math.pow(1.11, L - 1) * m;
export const foeAtk = (L, m) => 75 * Math.pow(1.1, L - 1) * m;

// Attack lists name templates or override them: 'bite' or { use: 'breath', range: 9 }.
export function resolveAttacks(list, elem) {
  const out = [];
  for (const a of list || []) {
    const o = typeof a === 'string' ? { use: a } : a;
    // An attack may be spelled out in full (it has its own kind) instead of naming a template.
    const base = ATTACKS[o.use] || (o.kind ? {} : null);
    if (!base) continue;
    const r = { ...base, ...o, key: o.use };
    r.elemKey = r.elem === 1 || r.elem === true ? elem || 'phys' : typeof r.elem === 'string' ? r.elem : 'phys';
    out.push(r);
  }
  return out;
}

// A body for a creature, boss, minion or familiar.
export function buildBody(def) {
  const plan = def.plan || 'humanoid', look = def.look || {};
  let rig;
  if (plan === 'humanoid') {
    rig = buildHumanoid({ ...look, scale: (look.scale ?? 1) * (def.scale ?? 1), build: look.build ?? def.build ?? 1 });
    if (def.weapon) {
      const m = buildWeapon(def.weapon, def.weaponColors || {});
      if (m) {
        if (def.weapon === 'bow') rig.hold('lHand', m, [Math.PI / 2, 0, 0], [0, -0.04, 0.02]);
        else rig.hold('rHand', m);
      }
      if (DUAL.has(def.weapon)) {
        const m2 = buildWeapon(def.weapon, def.weaponColors || {});
        if (m2) rig.hold('lHand', m2);
      }
    }
    if (def.shield && !DUAL.has(def.weapon) && def.weapon !== 'bow') {
      const s = buildWeapon('shield', {});
      if (s) rig.hold('lHand', s);
    }
  } else {
    rig = (BUILD[plan] || buildQuadruped)(look);
    const sc = def.scale ?? 1;
    if (sc !== 1) {
      rig.obj.scale.setScalar(sc);
      rig.height *= sc;
    }
  }
  const sc = def.scale ?? 1;
  let radius;
  if (plan === 'humanoid') radius = 0.42 * sc * (look.scale ?? 1) * Math.max(1, (def.build ?? 1) * 0.9);
  else if (plan === 'quadruped') radius = Math.max(0.35, (look.len ?? 1.2) * 0.42) * sc;
  else if (plan === 'serpent') radius = Math.max(0.5, (look.r ?? 0.25) * 2.4 + (look.heads > 1 ? 0.6 : 0)) * sc;
  else if (plan === 'flyer') radius = Math.max(0.35, (look.span ?? 1.6) * 0.3) * sc;
  else radius = Math.max(0.3, (look.size ?? 1) * 0.5) * sc;
  return { rig, radius, plan };
}

// ============================================================================================
export class Foe {
  constructor(sys, key, def, level, x, z, o = {}) {
    const g = sys.g;
    this.sys = sys;
    this.g = g;
    this.key = key;
    this.def = def;
    this.name = def.name;
    this.level = level;
    this.boss = !!o.boss;
    this.elite = !!def.elite || this.boss;
    this.faction = def.faction || (this.boss ? 'boss' : 'wild');
    this.unholy = !!def.unholy;
    this.elem = def.elem || 'phys';
    this.res = { ...(def.res || {}) };
    if (def.elem && this.res[def.elem] === undefined) this.res[def.elem] = 0.5;
    this.immune = def.immune || null;
    this.maxHp = Math.round(foeHp(level, (def.hp ?? 1) * (this.boss ? 0.4 : 1) * (o.hpMul ?? 1)));
    this.hp = this.maxHp;
    this.atk = foeAtk(level, def.atk ?? 1);
    this.poiseMax = def.poise ?? 2;
    this.poise = this.poiseMax;
    this.speed = def.speed ?? 4;
    this.status = {};
    this.aura = null;
    this.shieldHp = def.shield ? this.maxHp * 0.3 : 0;
    this.invuln = false;
    this.flash = 0;
    this.lastHit = 99;
    this.aggro = 0;
    this.alive = true;
    this.hidden = false;
    this.ai = def.ai || 'melee';
    this.friendly = !!o.friendly;
    this.passive = this.ai === 'passive' || this.friendly;
    this.home = { x, z };
    this.x = x;
    this.z = z;
    this.y = 0;
    this.yaw = Math.random() * TAU;
    this.vx = 0;
    this.vz = 0;
    this.kx = 0;
    this.kz = 0;
    this.act = null;
    this.leaping = false;
    this.staggerT = 0;
    this.fleeT = 0;
    this.globalCd = 0.8 + Math.random();
    this.cd = new Map();
    this.attacks = resolveAttacks(def.attacks, this.elem);
    this.atkMul = 1;
    this.atkMulT = 0;
    this.phaseSpeed = 1;
    this.camp = o.camp || null;
    this.wild = !!o.wild;
    this.summoner = o.summoner || null;
    this.summons = 0;
    this.stolen = 0;
    this.deadT = 0;
    this.wanderT = Math.random() * 4;
    this.wx = x;
    this.wz = z;
    this.strafe = Math.random() < 0.5 ? 1 : -1;
    this.lodAcc = 0;
    this.dist = 999;
    this.fly = !!def.fly;
    this.swim = !!def.swim;
    this.swimOnly = this.swim && def.plan === 'serpent';
    this.beast = BEAST_PLANS.has(def.plan) && this.faction !== 'construct';
    const body = buildBody(def);
    this.rig = body.rig;
    this.plan = body.plan;
    this.radius = body.radius;
    this.height = this.rig.height;
    this.hoverH = this.fly ? (this.plan === 'floater' ? 0.6 : this.plan === 'humanoid' ? 0.8 : 2.6) : 0;
    g.scene.add(this.rig.obj);
    this.y = this._groundY(x, z);
    this._sync();
  }

  // ---- the world under its feet --------------------------------------------------------------
  _groundY(x, z) {
    const w = this.g.world;
    const h = w.heightAt(x, z), d = w.depthAt(x, z);
    if (this.swim && d > 0.8) return w.waterAt(x, z) - (this.plan === 'humanoid' ? 1.2 : 0.35);
    if (this.fly) return Math.max(h, w.waterAt(x, z)) + this.hoverH;
    return h;
  }
  _canStand(x, z) {
    const w = this.g.world;
    if (!w.inBounds(x, z)) return false;
    if (this.fly) return true;
    const d = w.depthAt(x, z);
    if (this.swimOnly) return d > 1.0;
    if (this.swim) return true;
    return d < 0.7;
  }
  _slowMul() {
    const s = this.status;
    return (s.slow > 0 ? 1 - (s.slowK || 0.4) : 1) * (s.frozen > 0 ? 0 : 1);
  }
  // Steers toward a direction at a speed (m/s).
  _steer(dx, dz, speed, dt, turn = 8) {
    const l = Math.hypot(dx, dz);
    const sp = l > 1e-3 ? speed * this._slowMul() : 0;
    const tx = l > 1e-3 ? (dx / l) * sp : 0, tz = l > 1e-3 ? (dz / l) * sp : 0;
    this.vx = damp(this.vx, tx, 8, dt);
    this.vz = damp(this.vz, tz, 8, dt);
    if (sp > 0.2) this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), turn, dt);
  }
  _face(x, z, rate, dt) {
    this.yaw = dampAngle(this.yaw, Math.atan2(x - this.x, z - this.z), rate, dt);
  }
  _climbOk(nx, nz) {
    if (this.fly || this.swimOnly) return true;
    const w = this.g.world;
    return (w.heightAt(nx, nz) - w.heightAt(this.x, this.z)) / Math.max(1e-3, Math.hypot(nx - this.x, nz - this.z)) < 1.4;
  }
  _integrate(dt) {
    const mx = (this.vx + this.kx) * dt, mz = (this.vz + this.kz) * dt;
    this.kx = damp(this.kx, 0, 6, dt);
    this.kz = damp(this.kz, 0, 6, dt);
    if (Math.abs(mx) + Math.abs(mz) > 1e-5) {
      const ok = (nx, nz) => this._canStand(nx, nz) && this._climbOk(nx, nz);
      if (ok(this.x + mx, this.z + mz)) {
        this.x += mx;
        this.z += mz;
      } else if (ok(this.x + mx, this.z)) this.x += mx;
      else if (ok(this.x, this.z + mz)) this.z += mz;
      else {
        this.vx *= 0.3;
        this.vz *= 0.3;
      }
      if (!this.fly && !this.swimOnly) this.g.towns.colliders.resolve(this, this.radius * 0.8, this.y, this.height);
    }
    if (!this.leaping) this.y = damp(this.y, this._groundY(this.x, this.z), this.fly ? 4 : 18, dt);
  }
  _sync() {
    const o = this.rig.obj;
    o.position.set(this.x, this.y + (this.fly && this.plan !== 'humanoid' ? Math.sin(this.rig.time * 2.2) * 0.2 : 0), this.z);
    o.rotation.y = this.yaw;
  }

  // ---- hooks combat calls ------------------------------------------------------------------------
  stagger() {
    if (!this.alive) return;
    if (this.boss) this.g.fx.text(this.x, this.y + this.height + 0.8, this.z, 'Break!', 'react', '#ffd27a');
    this._cancel();
    this.staggerT = this.boss ? 1.8 : this.elite ? 1.0 : 0.75;
    this.rig.a.hit = 1;
    this.aggro = 1;
  }
  knock(dx, dz, k) {
    if (this.boss || this.status.frozen > 0) return;
    const m = this.elite ? 1.2 : 2.4;
    this.kx += dx * k * m;
    this.kz += dz * k * m;
    this.rig.a.hit = 1;
  }
  pull(x, z, amt) {
    if (!this.alive || this.boss) return;
    const dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz);
    if (l < 0.6) return;
    const s = Math.min(l - 0.5, amt * (this.elite ? 0.4 : 1));
    const nx = this.x + (dx / l) * s, nz = this.z + (dz / l) * s;
    if (this._canStand(nx, nz)) {
      this.x = nx;
      this.z = nz;
    }
  }
  die() {
    if (!this.alive) return;
    this.alive = false;
    this.hidden = false;
    this.rig.obj.visible = true;
    this._cancel();
    this.rig.a.dead = 1;
    this.deadT = 0;
    this.sys._died(this);
  }
  _cancel() {
    const A = this.act;
    if (A) {
      A.tg?.cancel();
      if (A.counted) this.sys.attackers = Math.max(0, this.sys.attackers - 1);
      const c = this.g.combat;
      c.zones = c.zones.filter((z) => {
        if (z.src !== this) return true;
        z.tg?.cancel();
        return false;
      });
    }
    this.act = null;
    this.leaping = false;
    this.rig.a.action = null;
  }

  // ---- the brain ------------------------------------------------------------------------------------
  // Returns false once the body has sunk away and can be removed.
  update(dt, P) {
    const rig = this.rig;
    if (!this.alive) {
      this.deadT += dt;
      if (this.deadT < 2.6) rig.update(dt);
      else rig.obj.position.y -= dt * 0.9;
      return this.deadT < 4.2;
    }
    const s = this.status;
    if (s.frozen > 0) s.frozen -= dt;
    if (this.atkMulT > 0 && (this.atkMulT -= dt) <= 0) this.atkMul = 1;
    this.lastHit += dt;
    if (this.def.regen && this.lastHit > 4) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.def.regen * dt);
    const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz);
    this.dist = d;

    // Far away: think rarely and do not animate.
    if (d > 110 && !this.aggro && !this.boss) {
      this.lodAcc += dt;
      if (this.lodAcc < 0.3) return true;
      const ldt = this.lodAcc;
      this.lodAcc = 0;
      rig.obj.visible = d < 240;
      this._idle(ldt);
      this._integrate(ldt);
      this._sync();
      return true;
    }
    rig.obj.visible = !this.hidden;

    if (this.staggerT > 0) {
      this.staggerT -= dt;
      this.vx = damp(this.vx, 0, 10, dt);
      this.vz = damp(this.vz, 0, 10, dt);
    } else if (s.frozen > 0) {
      this.vx = this.vz = 0;
    } else this._think(dt, P, d, dx, dz);
    this._integrate(dt);
    rig.a.speed = Math.hypot(this.vx, this.vz);
    rig.a.stance = this.aggro ? 1 : 0;
    rig.a.swim = this.swim && this.plan === 'humanoid' && this.g.world.depthAt(this.x, this.z) > 0.9 ? 1 : 0;
    rig.a.air = this.leaping ? 'jump' : null;
    rig.a.hit = Math.max(0, rig.a.hit - dt * 3);
    if (!(s.frozen > 0)) rig.update(dt);
    this._sync();
    return true;
  }

  // Calm: wander near home.
  _idle(dt) {
    this.wanderT -= dt;
    if (this.wanderT <= 0) {
      this.wanderT = 3 + Math.random() * 5;
      const a = Math.random() * TAU, r = Math.random() * (this.boss ? 6 : 10);
      this.wx = this.home.x + Math.cos(a) * r;
      this.wz = this.home.z + Math.sin(a) * r;
      if (Math.random() < 0.4) {
        this.wx = this.x;
        this.wz = this.z;
      }
    }
    const dx = this.wx - this.x, dz = this.wz - this.z;
    if (Math.hypot(dx, dz) > 0.8) this._steer(dx, dz, this.speed * 0.32, dt, 3);
    else this._steer(0, 0, 0, dt);
  }

  _think(dt, P, d, dx, dz) {
    const g = this.g;
    // Timid creatures bolt when you come close or strike them.
    if (this.passive) {
      if (!this.friendly && (d < 9 || this.lastHit < 3) && P.alive) this.fleeT = Math.max(this.fleeT, 3);
      if (this.fleeT > 0) {
        this.fleeT -= dt;
        this._steer(-dx, -dz, this.speed, dt, 6);
      } else this._idle(dt);
      return;
    }
    // A thief with your coin runs for it.
    if (this.fleeT > 0) {
      this.fleeT -= dt;
      this._steer(-dx, -dz, this.speed * 1.1, dt, 6);
      if (this.fleeT <= 0 && this.stolen && d > 30) {
        g.ui.toast(`${this.name} got away with ${this.stolen} marks.`);
        this.stolen = 0;
        this.alive = false;
        this.deadT = 99;
      }
      return;
    }
    const homeD = Math.hypot(this.x - this.home.x, this.z - this.home.z);
    const leash = this.boss ? 60 : this.camp ? 45 : 55;
    // Notice the hero.
    if (!this.aggro && P.alive && !P.inTown && this.ai !== 'neutral') {
      let range = this.boss ? 34 : this.elite ? 18 : 14;
      if (P.stealth) range *= 0.3;
      else if (P.sneak) range *= 0.6;
      if (g.clock.night && (this.unholy || this.faction === 'hollow')) range *= 1.3;
      if (d < range) this._alert();
    }
    if (this.aggro && (!P.alive || P.inTown || homeD > leash + 20 || d > 70)) {
      this.aggro = 0;
      this._cancel();
      if (this.boss) this.sys._resetBoss(this);
    }
    if (this.act) return this._runAct(dt, P, d);
    if (!this.aggro) {
      if (homeD > 6) {
        this._steer(this.home.x - this.x, this.home.z - this.z, this.speed * 0.7, dt);
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.2 * dt);
      } else this._idle(dt);
      return;
    }
    // In a fight: pick an attack that reaches, or close in.
    this.globalCd -= dt;
    if (this.globalCd <= 0) {
      const a = this._pick(d);
      if (a) return this._start(a, P, d);
    }
    this._approach(dt, P, d, dx, dz);
  }

  _alert() {
    if (this.aggro) return;
    this.aggro = 1;
    this.globalCd = Math.min(this.globalCd, 0.5 + Math.random() * 0.6);
    this.g.fx.text(this.x, this.y + this.height + 0.6, this.z, '!', 'alert', '#ff6a4a');
    if (this.boss) this.sys._bossEngaged(this);
    // Packs and camps answer together.
    for (const e of this.g.combat.enemies) {
      if (e === this || !e.alive || e.aggro || e.passive || e.ai === 'neutral') continue;
      if ((this.camp && e.camp === this.camp) || (e.key === this.key && Math.hypot(e.x - this.x, e.z - this.z) < 16)) {
        e.aggro = 1;
        e.globalCd = 0.4 + Math.random();
      }
    }
  }

  _pick(d) {
    const now = this.sys.time;
    let total = 0;
    const ok = [];
    for (const a of this.attacks) {
      if ((this.cd.get(a) || 0) > now) continue;
      const reach = (a.range ?? 2) + this.radius * 0.6;
      if (d > reach || d < (a.min || 0)) continue;
      if (a.kind === 'summon' && this.summons >= 5) continue;
      if (a.kind === 'buff' && this.atkMulT > 0) continue;
      if (a.vanish && !this.stolen && Math.random() < 0.6) continue;
      // Crowd control: only a few melee foes swing at once (bosses and elites ignore it).
      if (!this.elite && (a.kind === 'melee' || a.kind === 'leap') && this.sys.attackers >= 3) continue;
      const w = (a.cd || 1) + (a.kind === 'melee' ? 1 : 0);
      ok.push([a, w]);
      total += w;
    }
    if (!ok.length) return null;
    let r = Math.random() * total;
    for (const [a, w] of ok) if ((r -= w) <= 0) return a;
    return ok[ok.length - 1][0];
  }

  // How each kind of creature moves while it waits for an opening.
  _approach(dt, P, d, dx, dz) {
    const ai = this.ai;
    let keep = 1.6 + this.radius, strafe = 0.15, sp = this.speed;
    const ranged = this.attacks.find((a) => a.kind === 'proj' || a.kind === 'rain');
    if (ai === 'ranged' || ai === 'caster') {
      keep = ranged ? Math.max(ranged.min || 4, Math.min(ranged.range * 0.6, 12)) : 6;
      strafe = 0.7;
    } else if (ai === 'skirmisher') {
      keep = this.globalCd > 0.4 ? 5.5 : 1.6 + this.radius;
      strafe = 0.9;
      sp *= 1.05;
    } else if (ai === 'flyer') {
      keep = this.globalCd > 0.3 ? 8 : 2.5;
      strafe = 1;
    } else if (ai === 'pack') {
      keep = this.sys.attackers >= 2 ? 5 : 1.6 + this.radius;
      strafe = 0.8;
    } else if (ai === 'brute') sp *= 0.85;
    else if (ai === 'swarm') strafe = 0.35;
    if (!this.elite && ai !== 'ranged' && ai !== 'caster' && this.sys.attackers >= 3) keep = Math.max(keep, 4.5);
    const l = d || 1, ux = dx / l, uz = dz / l;
    let mx = 0, mz = 0, speed = sp;
    if (d > keep + 1) {
      mx = ux;
      mz = uz;
    } else if (d < keep - 1.5 && keep > 3) {
      mx = -ux;
      mz = -uz;
      speed = sp * 0.6;
    } else speed = sp * 0.45;
    if (Math.random() < dt * 0.25) this.strafe *= -1;
    mx += -uz * this.strafe * strafe;
    mz += ux * this.strafe * strafe;
    this._steer(mx, mz, speed, dt);
    this._face(P.x, P.z, 7, dt);
  }

  // ---- attacks --------------------------------------------------------------------------------------
  _start(a, P, d) {
    const g = this.g, fx = g.fx, c = g.combat;
    const sp = this.phaseSpeed;
    const dur = a.dur / sp;
    const hits = (Array.isArray(a.hit) ? a.hit : a.hit != null ? [a.hit] : [a.dur * 0.6]).map((h) => h / sp);
    const A = { a, t: 0, dur, hits, hi: 0 };
    this.act = A;
    this.cd.set(a, this.sys.time + (a.cd || 1) * (this.boss ? 0.85 : 1));
    this.globalCd = (this.elite ? 0.35 : 0.7) + Math.random() * 0.8;
    this.rig.a.action = action(this.plan, a.pose, dur, hits[0]);
    this.yaw = Math.atan2(P.x - this.x, P.z - this.z);
    A.counted = a.kind === 'melee' || a.kind === 'leap' || a.kind === 'charge';
    if (A.counted) this.sys.attackers++;
    const mult = a.mult * this.atkMul;
    const knock = (a.poise || 1) >= 4 ? 4 : 2;
    const fwx = Math.sin(this.yaw), fwz = Math.cos(this.yaw);
    switch (a.kind) {
      case 'aoe': {
        let x = this.x, z = this.z;
        if (a.at === 'target') {
          x = P.x;
          z = P.z;
        } else if ((a.r || 3) < (a.range || 3)) {
          const k = Math.min(d, a.range) * 0.7;
          x += fwx * k;
          z += fwz * k;
        }
        c.zone({ owner: 'enemy', src: this, x, z, r: a.r || 3, delay: hits[0], mult, elem: a.elemKey, telegraph: a.telegraph || this.boss, knock });
        break;
      }
      case 'leap': {
        const k = Math.min(1, (a.range || 9) / Math.max(1, d));
        A.sx = this.x;
        A.sz = this.z;
        A.sy = this.y;
        A.ex = this.x + (P.x - this.x) * k;
        A.ez = this.z + (P.z - this.z) * k;
        if (!this._canStand(A.ex, A.ez)) {
          A.ex = this.x;
          A.ez = this.z;
        }
        c.zone({ owner: 'enemy', src: this, x: A.ex, z: A.ez, r: a.r || 2.2, delay: hits[0], mult, elem: a.elemKey, telegraph: 1, knock: 4 });
        this.leaping = true;
        break;
      }
      case 'charge':
        A.wind = (a.wind || 0.5) / sp;
        A.len = Math.min(a.range || 14, d + 5);
        A.hit = false;
        if (a.telegraph || this.boss) A.tg = fx.telegraph('line', this.x, this.z, { len: A.len, width: (a.width || 1.6) * 2, yaw: this.yaw, dur: A.wind });
        break;
      case 'breath':
        A.tg = fx.telegraph('cone', this.x, this.z, { r: a.range, arc: (a.arc || 0.7) * 2, yaw: this.yaw, dur: hits[0] });
        break;
      case 'rain':
        for (let i = 0; i < (a.count || 6); i++) {
          const ang = Math.random() * TAU, r = i === 0 ? 0 : Math.sqrt(Math.random()) * (a.area || 6);
          c.zone({ owner: 'enemy', src: this, x: P.x + Math.cos(ang) * r + P.vx * 0.4, z: P.z + Math.sin(ang) * r + P.vz * 0.4, r: a.r || 2.2, delay: hits[0] + i * (a.interval || 0.25), mult, elem: a.elemKey, telegraph: 1, knock: 2 });
        }
        break;
      case 'melee':
        if (a.telegraph) A.tg = fx.telegraph('cone', this.x, this.z, { r: a.range + 0.4, arc: (a.arc || 1.4) * 1.1, yaw: this.yaw, dur: hits[0] });
        break;
    }
  }

  _runAct(dt, P, d) {
    const A = this.act, a = A.a, c = this.g.combat;
    A.t += dt;
    if (this.rig.a.action) this.rig.a.action.t = Math.min(1, A.t / A.dur);
    if (a.kind !== 'charge') {
      this.vx = damp(this.vx, 0, 10, dt);
      this.vz = damp(this.vz, 0, 10, dt);
    }
    // Track the hero during the wind-up; commit once the blow begins.
    if (a.kind === 'breath') this._face(P.x, P.z, 0.9, dt);
    else if (a.kind !== 'charge' && a.kind !== 'leap' && A.t < A.hits[0] * 0.7) this._face(P.x, P.z, this.boss ? 5 : 7, dt);
    if (a.kind === 'charge') {
      if (A.t < A.wind) {
        this._face(P.x, P.z, 2, dt);
        this.vx = damp(this.vx, 0, 10, dt);
        this.vz = damp(this.vz, 0, 10, dt);
      } else {
        const sp = (a.speed || 12) * this._slowMul();
        this.vx = Math.sin(this.yaw) * sp;
        this.vz = Math.cos(this.yaw) * sp;
        if (!A.hit && d < (a.width || 1.6) * 0.5 + this.radius + 0.5 && Math.abs(P.y - this.y) < 2.5) {
          A.hit = true;
          c.hitPlayer(this, a.mult * this.atkMul, a.elemKey, { knock: 5 });
        }
        if (Math.random() < dt * 20) this.g.fx.puff(this.x, this.y + 0.2, this.z, '#b8a888', 2, 0.8);
      }
    }
    if (a.kind === 'leap' && this.leaping) {
      const k = Math.min(1, A.t / A.hits[0]);
      this.x = A.sx + (A.ex - A.sx) * k;
      this.z = A.sz + (A.ez - A.sz) * k;
      this.y = A.sy + (this._groundY(A.ex, A.ez) - A.sy) * k + Math.sin(k * Math.PI) * Math.min(4, 1 + Math.hypot(A.ex - A.sx, A.ez - A.sz) * 0.3);
      if (k >= 1) this.leaping = false;
    }
    while (A.hi < A.hits.length && A.t >= A.hits[A.hi]) {
      this._strike(a, P, d);
      A.hi++;
      if (this.act !== A) return;
    }
    if (A.t >= A.dur) {
      if (A.counted) this.sys.attackers = Math.max(0, this.sys.attackers - 1);
      this.act = null;
      this.leaping = false;
      this.rig.a.action = null;
      if (a.kind === 'charge') {
        this.vx *= 0.3;
        this.vz *= 0.3;
      }
    }
  }

  _strike(a, P, d) {
    const g = this.g, c = g.combat, fx = g.fx;
    const mult = a.mult * this.atkMul;
    const inArc = (arc) => Math.abs(wrapAngle(Math.atan2(P.x - this.x, P.z - this.z) - this.yaw)) <= arc / 2 + 0.25;
    switch (a.kind) {
      case 'blink':
        if (a.vanish) {
          fx.puff(this.x, this.y + 1, this.z, '#4a4a54', 16, 1.6);
          this.hidden = true;
          this.rig.obj.visible = false;
          this.sys._vanish(this, a.vanish);
          return;
        } else {
          // Step through shadow to the hero's back, then strike.
          fx.puff(this.x, this.y + 1, this.z, '#3a2a4a', 10, 1);
          const bx = P.x - Math.sin(P.yaw) * 1.6, bz = P.z - Math.cos(P.yaw) * 1.6;
          if (this._canStand(bx, bz)) {
            this.x = bx;
            this.z = bz;
            this.y = this._groundY(bx, bz);
          }
          this.yaw = Math.atan2(P.x - this.x, P.z - this.z);
          fx.puff(this.x, this.y + 1, this.z, '#3a2a4a', 10, 1);
          d = Math.hypot(P.x - this.x, P.z - this.z);
        }
      // falls through to the blow
      case 'melee': {
        const reach = (a.range || 2) + this.radius * 0.6 + 0.6;
        if (d < reach && Math.abs(P.y - this.y) < this.height + 1.5 && inArc(a.arc || 1.6)) {
          const taken = c.hitPlayer(this, mult, a.elemKey, { knock: (a.poise || 1) >= 4 ? 5 : 1.5, slow: a.slow, stun: a.stun });
          if (taken && a.steal) this._steal();
        }
        break;
      }
      case 'proj': {
        const n = a.count || 1;
        const sy = this.y + this.height * 0.7;
        const speed0 = a.speed || 15;
        const lead = (d / speed0) * 0.6;
        for (let k = 0; k < n; k++) {
          const off = (k - (n - 1) / 2) * (a.spread || 0.2);
          let dx = P.x + P.vx * lead - this.x, dz = P.z + P.vz * lead - this.z, dy = P.y + 1.1 - sy, speed = speed0, gravity = 0;
          const ca = Math.cos(off), sa = Math.sin(off);
          [dx, dz] = [dx * ca + dz * sa, -dx * sa + dz * ca];
          if (a.lob) {
            const hd = Math.max(1, Math.hypot(dx, dz)), t = hd / speed;
            gravity = 14;
            dy = (dy + 0.5 * gravity * t * t) / t;
            dx = (dx / hd) * speed;
            dz = (dz / hd) * speed;
            speed = Math.hypot(dx, dy, dz);
          }
          c.shoot({ owner: 'enemy', src: this, x: this.x + Math.sin(this.yaw) * this.radius, y: sy, z: this.z + Math.cos(this.yaw) * this.radius, dx, dy, dz, speed, kind: a.proj || 'bolt', mult, elem: a.elemKey, aoe: a.aoe || 0, gravity, slow: a.slow, stun: a.stun, drain: a.drain, life: 4 });
        }
        break;
      }
      case 'breath': {
        const r = a.range || 9;
        for (let k = 1; k <= 5; k++) {
          const dd = (k / 5) * r;
          fx.burst(this.x + Math.sin(this.yaw) * dd, this.y + this.height * 0.55, this.z + Math.cos(this.yaw) * dd, { count: 5, color: elemColorOf(a.elemKey), speed: 2 + k, life: 0.4, size: 0.5 + k * 0.08, spread: dd * 0.25 });
        }
        if (d < r + 0.5 && inArc((a.arc || 0.7) * 2) && Math.abs(P.y - this.y) < 4) c.hitPlayer(this, mult, a.elemKey, { knock: 1 });
        break;
      }
      case 'summon':
        this.sys._summon(this, a);
        break;
      case 'buff':
        for (const e of c.enemies) {
          if (!e.alive || e.passive || Math.hypot(e.x - this.x, e.z - this.z) > (a.r || 12)) continue;
          e.atkMul = 1 + (a.buff?.atkPct || 0.3);
          e.atkMulT = 10;
        }
        fx.ring(this.x, this.y, this.z, { r1: a.r || 12, color: '#ff5a3a', life: 0.6 });
        fx.text(this.x, this.y + this.height + 0.6, this.z, 'Enraged', 'react', '#ff6a4a');
        break;
      default:
        // aoe, leap and rain land as zones; a big one shakes the ground.
        if ((a.r || 0) >= 5) g.cam.shake(0.12, 0.2);
    }
  }

  _steal() {
    const g = this.g, s = g.store.s;
    const n = Math.min(s.marks, Math.round(15 + this.level * 4 + Math.random() * 20));
    if (n <= 0) return;
    s.marks -= n;
    this.stolen += n;
    g.store.changed('marks');
    g.ui.toast(`${this.name} lifted ${n} marks from your purse!`);
    this._cancel();
    this.fleeT = 9;
  }
}

// ============================================================================================
// A boss: phases switch its attacks as its life falls; it waits in an arena.
export class Boss extends Foe {
  constructor(sys, key, def, x, z) {
    super(sys, key, def, def.level || 10, x, z, { boss: true });
    this.phases = def.phases || [{ at: 1, attacks: def.attacks || [] }];
    this.phase = 0;
    this.attacks = resolveAttacks(this.phases[0].attacks, this.elem);
    this.phaseSpeed = this.phases[0].speed || 1;
    this.engaged = false;
    this.phaseT = 0;
  }
  update(dt, P) {
    const keep = super.update(dt, P);
    if (!this.alive) return keep;
    const next = this.phases[this.phase + 1];
    if (next && this.hp / this.maxHp <= next.at) {
      this.phase++;
      this.attacks = resolveAttacks(next.attacks, this.elem);
      this.cd.clear();
      this.phaseSpeed = next.speed || 1;
      this._cancel();
      this.staggerT = 0;
      this.invuln = true;
      this.phaseT = 1.4;
      this.rig.a.action = action(this.plan, 'roar', 1.4, 0.7);
      const col = elemColorOf(this.elem);
      this.g.fx.ring(this.x, this.y, this.z, { r1: 9, color: col, life: 0.8 });
      this.g.fx.burst(this.x, this.y + this.height * 0.6, this.z, { count: 40, color: col, speed: 9, life: 0.8 });
      this.g.cam.shake(0.2, 0.5);
      if (next.line) this.g.ui.banner(next.line, 'boss');
    }
    if (this.phaseT > 0) {
      this.phaseT -= dt;
      if (this.rig.a.action) this.rig.a.action.t = Math.min(1, 1 - this.phaseT / 1.4);
      if (this.phaseT <= 0) {
        this.invuln = false;
        this.rig.a.action = null;
      }
    }
    return keep;
  }
  _think(dt, P, d, dx, dz) {
    if (this.phaseT > 0) return;
    super._think(dt, P, d, dx, dz);
  }
}

// ============================================================================================
// An ally a hero raised or called: it fights for a while, then fades.
export class Ally {
  constructor(sys, what, x, z, o) {
    const g = sys.g;
    this.sys = sys;
    this.g = g;
    this.what = what;
    this.def = MINIONS[what];
    this.name = this.def.name;
    this.t = o.dur || 30;
    const body = buildBody(this.def);
    this.rig = body.rig;
    this.plan = body.plan;
    this.radius = body.radius;
    this.height = this.rig.height;
    this.fly = !!this.def.fly;
    this.attacks = resolveAttacks(this.def.attacks, this.def.elem || 'phys');
    this.cd = new Map();
    this.act = null;
    this.x = x;
    this.z = z;
    this.y = g.world.heightAt(x, z) + (this.fly ? 2.5 : 0);
    this.yaw = g.hero.yaw;
    this.vx = 0;
    this.vz = 0;
    this.gcd = 0.4;
    g.scene.add(this.rig.obj);
    g.fx.burst(x, this.y + 0.8, z, { count: 18, color: this.def.glow || '#7affd8', speed: 4, life: 0.6, rise: 1 });
  }
  _o(a, mult) {
    return { mult: mult * (this.def.atk ?? 1) * 0.55, elem: a.elemKey, kind: 'skill', summon: 1, stats: this.g.party.stats(), poise: a.poise || 1, knock: 1.5, from: { x: this.x, z: this.z }, quiet: true };
  }
  update(dt) {
    const g = this.g, h = g.hero, c = g.combat;
    this.t -= dt;
    if (this.t <= 0 || !h.alive) {
      g.fx.puff(this.x, this.y + 0.8, this.z, '#9a9aa8', 12, 1.2);
      return false;
    }
    if (Math.hypot(h.pos.x - this.x, h.pos.z - this.z) > 45) {
      this.x = h.pos.x - Math.sin(h.yaw) * 2;
      this.z = h.pos.z - Math.cos(h.yaw) * 2;
    }
    const foe = c.nearestEnemy(this.x, this.z, 18) || c.nearestEnemy(h.pos.x, h.pos.z, 16);
    let tx = h.pos.x - Math.sin(h.yaw + 0.8) * 2.5, tz = h.pos.z - Math.cos(h.yaw + 0.8) * 2.5, sp = h.sprint ? 9 : 6;
    this.gcd -= dt;
    if (this.act) {
      const A = this.act;
      A.t += dt;
      if (this.rig.a.action) this.rig.a.action.t = Math.min(1, A.t / A.dur);
      while (A.hi < A.hits.length && A.t >= A.hits[A.hi]) {
        A.hi++;
        this._strike(A.a, A.target);
      }
      if (A.t >= A.dur) {
        this.act = null;
        this.rig.a.action = null;
      }
      tx = this.x;
      tz = this.z;
    } else if (foe) {
      const d = Math.hypot(foe.x - this.x, foe.z - this.z);
      const now = this.sys.time;
      const a = this.gcd <= 0 && this.attacks.find((x) => (this.cd.get(x) || 0) <= now && d <= (x.range || 2) + foe.radius + this.radius * 0.5 && d >= (x.min || 0));
      if (a) {
        const hits = Array.isArray(a.hit) ? a.hit : [a.hit ?? a.dur * 0.6];
        this.act = { a, t: 0, dur: a.dur, hits, hi: 0, target: foe };
        this.cd.set(a, now + (a.cd || 1));
        this.gcd = 0.5;
        this.yaw = Math.atan2(foe.x - this.x, foe.z - this.z);
        this.rig.a.action = action(this.plan, a.pose, a.dur, hits[0]);
        if (a.kind === 'aoe' || a.kind === 'rain') {
          const n = a.kind === 'rain' ? a.count || 4 : 1;
          for (let i = 0; i < n; i++) {
            const ang = Math.random() * TAU, r = i === 0 ? 0 : Math.random() * 3;
            const onFoe = a.kind === 'rain' || a.at === 'target';
            const zx = onFoe ? foe.x + Math.cos(ang) * r : this.x + Math.sin(this.yaw) * Math.min(d, 2);
            const zz = onFoe ? foe.z + Math.sin(ang) * r : this.z + Math.cos(this.yaw) * Math.min(d, 2);
            const o = this._o(a, a.mult);
            c.zone({ owner: 'player', x: zx, z: zz, r: a.r || 3, delay: hits[0] + i * 0.2, mult: o.mult, elem: a.elemKey, kind: 'skill', summon: 1, stats: o.stats, knock: 2, poise: 2 });
          }
        }
      } else {
        const ang = Math.atan2(foe.x - this.x, foe.z - this.z), gap = foe.radius + this.radius + 0.6;
        tx = foe.x - Math.sin(ang) * gap;
        tz = foe.z - Math.cos(ang) * gap;
        sp = this.def.speed || 5;
      }
    }
    const dx = tx - this.x, dz = tz - this.z, l = Math.hypot(dx, dz);
    const want = l > 0.8 ? Math.min(sp, l * 2) : 0;
    this.vx = damp(this.vx, l > 0.01 ? (dx / l) * want : 0, 8, dt);
    this.vz = damp(this.vz, l > 0.01 ? (dz / l) * want : 0, 8, dt);
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    if (want > 0.3 && !this.act) this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 8, dt);
    else if (foe && !this.act) this.yaw = dampAngle(this.yaw, Math.atan2(foe.x - this.x, foe.z - this.z), 8, dt);
    const ground = Math.max(g.world.heightAt(this.x, this.z), g.world.waterAt(this.x, this.z) - (this.fly ? 0 : 0.6));
    this.y = damp(this.y, ground + (this.fly ? 2.5 : 0), 12, dt);
    const ra = this.rig.a;
    ra.speed = Math.hypot(this.vx, this.vz);
    ra.stance = foe ? 1 : 0;
    this.rig.update(dt);
    this.rig.obj.position.set(this.x, this.y, this.z);
    this.rig.obj.rotation.y = this.yaw;
    return true;
  }
  _strike(a, foe) {
    const g = this.g, c = g.combat;
    if (!foe || !foe.alive) return;
    const d = Math.hypot(foe.x - this.x, foe.z - this.z);
    switch (a.kind) {
      case 'melee':
      case 'leap':
      case 'charge':
        if (a.kind !== 'melee' && d < 12) {
          this.x = foe.x - Math.sin(this.yaw) * (foe.radius + 0.8);
          this.z = foe.z - Math.cos(this.yaw) * (foe.radius + 0.8);
        }
        for (const e of c.enemiesInArc(this.x, this.z, this.yaw, (a.range || 2) + 0.8, (a.arc || 1.6) + 0.4, [])) c.hit(e, this._o(a, a.mult));
        break;
      case 'proj': {
        const y = this.y + this.height * 0.7, o = this._o(a, a.mult);
        c.shoot({ owner: 'player', x: this.x, y, z: this.z, dx: foe.x - this.x, dy: foe.y + foe.height * 0.5 - y, dz: foe.z - this.z, speed: 22, kind: a.proj || 'bolt', mult: o.mult, elem: a.elemKey, hitKind: 'skill', summon: 1, stats: o.stats, home: 3, target: foe, life: 2 });
        break;
      }
      case 'breath':
        for (const e of c.enemiesInArc(this.x, this.z, this.yaw, a.range || 9, (a.arc || 0.4) * 2, [])) c.hit(e, this._o(a, a.mult));
        g.fx.burst(this.x + Math.sin(this.yaw) * 3, this.y + this.height * 0.6, this.z + Math.cos(this.yaw) * 3, { count: 10, color: elemColorOf(a.elemKey), speed: 6, life: 0.4 });
        break;
    }
  }
  dispose() {
    this.rig.dispose();
  }
}

// ============================================================================================
// The familiar: rides on the shoulder or trots at heel, and may help in a fight.
export class Familiar {
  constructor(sys, key) {
    const g = sys.g;
    this.sys = sys;
    this.g = g;
    this.key = key;
    this.def = FAMILIARS[key];
    const body = buildBody(this.def);
    this.rig = body.rig;
    this.plan = body.plan;
    this.air = this.plan === 'floater' || this.plan === 'flyer';
    this.x = g.hero.pos.x;
    this.z = g.hero.pos.z;
    this.y = g.hero.pos.y + 1.6;
    this.yaw = 0;
    this.t = 0;
    this.lastX = this.x;
    this.lastZ = this.z;
    this.cd = this.def.attack?.interval || 2;
    g.scene.add(this.rig.obj);
    this.light = this.def.look?.form === 'wisp' ? new THREE.PointLight(this.def.look.color, 0, 9, 1.8) : null;
    if (this.light) this.rig.obj.add(this.light);
  }
  update(dt) {
    const g = this.g, h = g.hero, at = this.def.attack;
    this.t += dt;
    const side = this.air ? 0.9 : 0.8, back = this.air ? 0.5 : 1.6;
    const tx = h.pos.x + Math.cos(h.yaw) * side - Math.sin(h.yaw) * back, tz = h.pos.z - Math.sin(h.yaw) * side - Math.cos(h.yaw) * back;
    if (Math.hypot(tx - this.x, tz - this.z) > 30) {
      this.x = tx;
      this.z = tz;
    }
    const k = this.air ? 6 : 5;
    this.x = damp(this.x, tx, k, dt);
    this.z = damp(this.z, tz, k, dt);
    const ground = Math.max(g.world.heightAt(this.x, this.z), g.world.waterAt(this.x, this.z));
    const ty = this.air ? Math.max(h.pos.y, ground) + 1.7 + Math.sin(this.t * 2.4) * 0.15 : ground;
    this.y = damp(this.y, ty, 8, dt);
    const sp = Math.hypot(this.x - this.lastX, this.z - this.lastZ) / Math.max(dt, 1e-4);
    const mvx = this.x - this.lastX, mvz = this.z - this.lastZ;
    this.lastX = this.x;
    this.lastZ = this.z;
    if (sp > 0.4) this.yaw = dampAngle(this.yaw, Math.atan2(mvx, mvz), 6, dt);
    else this.yaw = dampAngle(this.yaw, h.yaw, 3, dt);
    // Helping in a fight.
    if (at && h.inCombatT > 0) {
      this.cd -= dt;
      const foe = this.cd <= 0 && g.combat.nearestEnemy(this.x, this.z, at.range || 8);
      if (foe) {
        this.cd = at.interval;
        const st = g.party.stats();
        const o = { mult: at.mult, elem: at.elem, kind: 'skill', summon: 1, stats: st, poise: 0, quiet: true };
        this.yaw = Math.atan2(foe.x - this.x, foe.z - this.z);
        if (at.proj) g.combat.shoot({ owner: 'player', x: this.x, y: this.y + 0.3, z: this.z, dx: foe.x - this.x, dy: foe.y + foe.height * 0.5 - this.y, dz: foe.z - this.z, speed: 20, kind: at.proj, mult: at.mult, elem: at.elem, hitKind: 'skill', summon: 1, stats: st, home: 4, target: foe, life: 1.5 });
        else if (at.breath) {
          for (const e of g.combat.enemiesInArc(this.x, this.z, this.yaw, at.range, 1.2, [])) g.combat.hit(e, o);
          g.fx.burst(this.x + Math.sin(this.yaw) * 1.5, this.y + 0.3, this.z + Math.cos(this.yaw) * 1.5, { count: 10, color: elemColorOf(at.elem), speed: 5, life: 0.35 });
        } else {
          g.combat.hit(foe, o);
          g.fx.burst(foe.x, foe.y + foe.height * 0.4, foe.z, { count: 8, color: elemColorOf(at.elem), speed: 4, life: 0.3 });
        }
      }
    }
    this.rig.a.speed = this.air ? Math.min(3, sp) : sp;
    this.rig.update(dt);
    this.rig.obj.position.set(this.x, this.y, this.z);
    this.rig.obj.rotation.y = this.yaw;
    if (this.light) this.light.intensity = g.clock.night && g.R.quality.key !== 'low' ? 1.2 : 0;
  }
  dispose() {
    this.rig.dispose();
  }
}

// ============================================================================================
export class Foes {
  constructor(g) {
    this.g = g;
    this.list = g.combat.enemies;
    this.allies = [];
    this.familiar = null;
    this.time = 0;
    this.attackers = 0;
    this.spawnT = 0;
    this.boss = null;
    this.bosses = {};
    this.campState = {};
    this.vanished = [];
    this.wanted = new Map();
    this.ensured = new Map();
    this.bossGate = () => true;
    this.onDeath = null;
    this.onCampCleared = null;
    this.onBossDown = null;
    const pois = g.world.plan.pois;
    this.camps = pois.filter((p) => p.kind === 'camp');
    this.lairs = pois.filter((p) => p.kind === 'lair');
    this.noSpawn = pois.filter((p) => p.kind !== 'waystone');
    this.bossAt = [];
    for (const [key, def] of Object.entries(BOSSES)) {
      if (def.beacon) {
        const b = g.towns.beacons[def.beacon];
        if (b) this.bossAt.push({ key, def, x: b.x, z: b.z, beacon: def.beacon });
      } else if (def.lair) {
        const p = this.lairs.find((l) => l.key === def.lair);
        if (p) this.bossAt.push({ key, def, x: p.x, z: p.z, lair: def.lair });
      }
    }
  }

  get quality() {
    return this.g.R.quality.key;
  }

  spawn(key, x, z, level, o = {}) {
    const def = o.def || CREATURES[key];
    if (!def) return null;
    const f = new Foe(this, key, def, Math.max(1, Math.round(level)), x, z, o);
    this.list.push(f);
    return f;
  }

  spawnAlly(what, x, z, o = {}) {
    if (!MINIONS[what]) return null;
    // A cap on raised allies keeps the field readable: the oldest of a kind fades first.
    const same = this.allies.filter((a) => a.what === what);
    if (same.length >= 4) same[0].t = 0;
    const a = new Ally(this, what, x, z, o);
    this.allies.push(a);
    return a;
  }

  setFamiliar(key) {
    if ((this.familiar?.key || null) === (key || null)) return;
    if (this.familiar) this.familiar.dispose();
    this.familiar = key && FAMILIARS[key] ? new Familiar(this, key) : null;
  }

  remove(f) {
    const i = this.list.indexOf(f);
    if (i >= 0) this.list.splice(i, 1);
    if (f.act?.counted) this.attackers = Math.max(0, this.attackers - 1);
    f.act?.tg?.cancel();
    f.rig.dispose();
    if (this.boss === f) {
      this.boss = null;
      this.g.ui.bossBar?.(null);
    }
    for (const k in this.bosses) if (this.bosses[k] === f) delete this.bosses[k];
  }

  clear() {
    for (const f of [...this.list]) this.remove(f);
    for (const a of this.allies) a.dispose();
    this.allies.length = 0;
    this.campState = {};
    this.attackers = 0;
    this.vanished.length = 0;
    this.g.combat.clear();
  }

  // ---- events from foes ----------------------------------------------------------------------
  _died(f) {
    const g = this.g, s = g.store.s;
    if (f.stolen) {
      s.marks += f.stolen;
      g.store.changed('marks');
      g.ui.toast(`Recovered ${f.stolen} marks.`);
      f.stolen = 0;
    }
    if (f.summoner) f.summoner.summons = Math.max(0, f.summoner.summons - 1);
    if (f.boss) {
      s.bosses[f.key] = g.clock.day + 1;
      if (this.boss === f) {
        this.boss = null;
        g.ui.bossBar?.(null);
      }
      const p = f.def.purify;
      if (p && CREATURES[p]) {
        const u = this.spawn(p, f.x + 2, f.z + 2, f.level, { friendly: true });
        if (u) u.home = { x: f.x, z: f.z };
        g.ui.banner(`${f.name} is freed of its curse.`, 'boss');
      } else if (p) {
        s.flags[p] = 1;
        g.ui.banner(`${f.name} is freed.`, 'boss');
      } else g.ui.banner(`${f.name} has fallen.`, 'boss');
      g.sfx.fanfare();
      this.onBossDown?.(f);
    }
    if (f.camp) {
      const cs = this.campState[f.camp];
      if (cs && !cs.cleared && cs.foes.every((e) => !e.alive)) {
        s.cleared[f.camp] = g.clock.day;
        cs.cleared = true;
        g.ui.toast('Camp cleared.');
        this.onCampCleared?.(cs.poi);
      }
    }
    this.onDeath?.(f);
  }

  _summon(src, a) {
    const n = a.count || 2, what = a.what || 'gloomling';
    for (let i = 0; i < n; i++) {
      const ang = src.yaw + (i - (n - 1) / 2) * 0.9 + Math.PI * 0.5;
      const x = src.x + Math.sin(ang) * (src.radius + 2), z = src.z + Math.cos(ang) * (src.radius + 2);
      const f = this.spawn(what, x, z, Math.max(1, src.level - 2), { summoner: src });
      if (!f) continue;
      src.summons++;
      f.aggro = 1;
      f.globalCd = 0.8;
      f.home = { x: src.home.x, z: src.home.z };
      this.g.fx.burst(x, f.y + 0.6, z, { count: 14, color: '#8a4ab8', speed: 4, life: 0.6, rise: 1 });
    }
  }

  _vanish(f, t) {
    this.vanished.push({ f, t });
  }

  _bossEngaged(f) {
    this.boss = f;
    if (!f.engaged) {
      f.engaged = true;
      this.g.ui.banner(f.name, 'boss-intro');
    }
    this.g.ui.bossBar?.(f);
  }

  _resetBoss(f) {
    f.hp = f.maxHp;
    f.poise = f.poiseMax;
    f.shieldHp = f.def.shield ? f.maxHp * 0.3 : 0;
    if (f.phases) {
      f.phase = 0;
      f.attacks = resolveAttacks(f.phases[0].attacks, f.elem);
      f.phaseSpeed = f.phases[0].speed || 1;
    }
    f.status = {};
    f.aura = null;
    f.engaged = false;
    f.x = f.home.x;
    f.z = f.home.z;
    if (this.boss === f) {
      this.boss = null;
      this.g.ui.bossBar?.(null);
    }
  }

  // ---- placing foes in the world ---------------------------------------------------------------
  _clearOf(x, z, pad) {
    const w = this.g.world;
    if (!w.inBounds(x, z)) return false;
    const ns = w.nearestSettlement(x, z);
    if (ns.dist < (ns.settlement?.blend ?? 40) + pad) return false;
    for (const p of this.noSpawn) if (Math.hypot(p.x - x, p.z - z) < (p.r || 10) + 45) return false;
    return true;
  }

  _regionLevel(ri, rng = Math.random, bias = 0) {
    const [lo, hi] = REGIONS[ri]?.levels || [1, 5];
    return Math.min(hi + 1, lo + Math.floor(rng() * (hi - lo + 1)) + bias);
  }

  _weightFor(key, def, ri) {
    const night = this.g.clock.night;
    let w = 1;
    const nocturnal = def.unholy || def.faction === 'hollow' || def.faction === 'undead' || def.faction === 'crimson';
    if (night && nocturnal) w *= 1.7;
    else if (!night && def.faction === 'crimson') w *= 0.3;
    if (night && def.ai === 'passive') w *= 0.5;
    const want = this.wanted.get(key);
    if (want !== undefined && (want === null || want === REGIONS[ri].key)) w *= 5;
    return w;
  }

  _spawnWild(P) {
    const w = this.g.world;
    let near = 0;
    for (const f of this.list) if (f.wild && f.alive && Math.hypot(f.x - P.x, f.z - P.z) < 150) near++;
    const target = this.quality === 'low' ? 9 : this.quality === 'medium' ? 13 : 16;
    if (near >= target) return;
    for (let tries = 0; tries < 6; tries++) {
      const a = Math.random() * TAU, r = 75 + Math.random() * 65;
      const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (!this._clearOf(x, z, 60)) continue;
      const ri = w.regionAt(x, z), table = SPAWNS[REGIONS[ri]?.key];
      if (!table) continue;
      const depth = w.depthAt(x, z), deep = depth > 1.5;
      if (!deep && depth > 0.3) continue;
      if (!deep && w.slopeAt(x, z) > 0.9) continue;
      const opts = [];
      let total = 0;
      for (const [key, weight, mn, mx] of table) {
        const def = CREATURES[key];
        if (!def) continue;
        const swims = !!def.swim, swimOnly = swims && def.plan === 'serpent';
        if (deep ? !swims && !def.fly : swimOnly) continue;
        const wt = weight * this._weightFor(key, def, ri);
        opts.push([key, def, wt, mn, mx]);
        total += wt;
      }
      if (!opts.length) continue;
      let pick = opts[opts.length - 1], rr = Math.random() * total;
      for (const o of opts) {
        if ((rr -= o[2]) <= 0) {
          pick = o;
          break;
        }
      }
      const [key, def, , mn, mx] = pick;
      const n = mn + Math.floor(Math.random() * (mx - mn + 1));
      const L = this._regionLevel(ri, Math.random, def.elite ? 1 : 0);
      for (let i = 0; i < n; i++) this.spawn(key, x + (Math.random() - 0.5) * 8, z + (Math.random() - 0.5) * 8, L, { wild: true });
      return;
    }
  }

  _updateCamps(P) {
    const g = this.g, s = g.store.s;
    for (const p of this.camps) {
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      let cs = this.campState[p.key];
      if (d < 130 && !cs) {
        const clearedOn = s.cleared[p.key];
        const cleared = clearedOn !== undefined && g.clock.day - clearedOn < 3;
        const rng = mulberry32(hashStr(p.key) ^ (clearedOn ?? 0));
        const groups = CAMPS[REGIONS[p.region]?.key] || ['bandit'];
        const gk = groups[Math.floor(rng() * groups.length)];
        cs = this.campState[p.key] = { poi: p, foes: [], cleared, group: gk };
        if (cleared) continue;
        const L = this._regionLevel(p.region, rng, 1);
        for (const [key, mn, mx] of CAMP_GROUPS[gk] || []) {
          const n = mn + Math.floor(rng() * (mx - mn + 1));
          for (let i = 0; i < n; i++) {
            const a = rng() * TAU, r = 3 + rng() * 7;
            const f = this.spawn(key, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, L + (CREATURES[key]?.elite ? 1 : 0), { camp: p.key });
            if (f) cs.foes.push(f);
          }
        }
      } else if (cs && d > 190) {
        for (const f of cs.foes) if (this.list.includes(f)) this.remove(f);
        delete this.campState[p.key];
      }
    }
  }

  _updateBosses(P) {
    const g = this.g, s = g.store.s, w = g.world;
    for (const b of this.bossAt) {
      const d = Math.hypot(b.x - P.x, b.z - P.z);
      const live = this.bosses[b.key];
      if (live) {
        if (live.alive && d > 220 && !live.aggro) this.remove(live);
        continue;
      }
      if (d > 150 || s.bosses[b.key] || !this.bossGate(b.key, b.def)) continue;
      // The arena: open dry ground near the beacon or lair, or deep water for a sea beast.
      const sea = b.def.swim && b.def.plan === 'serpent';
      const good = (cx, cz) => (sea ? w.depthAt(cx, cz) > 3 : w.depthAt(cx, cz) < 0.3 && w.slopeAt(cx, cz) < 0.7);
      let x = b.x, z = b.z;
      search: for (let r = b.beacon ? 14 : 0; r <= 140; r += 8) {
        const n = r ? 16 : 1;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU, cx = b.x + Math.cos(a) * r, cz = b.z + Math.sin(a) * r;
          if (good(cx, cz)) {
            x = cx;
            z = cz;
            break search;
          }
        }
      }
      const f = new Boss(this, b.key, b.def, x, z);
      this.list.push(f);
      this.bosses[b.key] = f;
    }
  }

  // Quests ask for foes near a place: keep that many alive while the hero is close.
  ensure(id, what, x, z, n, level, r = 30) {
    if (!this.ensured.has(id)) this.ensured.set(id, { what, x, z, n, level, r, foes: [], cool: 0 });
  }
  unensure(id) {
    const e = this.ensured.get(id);
    if (e) for (const f of e.foes) if (f.alive && !f.aggro && this.list.includes(f)) this.remove(f);
    this.ensured.delete(id);
  }
  _updateEnsured(P) {
    for (const e of this.ensured.values()) {
      if (e.cool > 0) e.cool -= 0.5;
      if (Math.hypot(e.x - P.x, e.z - P.z) > 140 || e.cool > 0) continue;
      e.foes = e.foes.filter((f) => this.list.includes(f) && f.alive);
      if (e.foes.length >= e.n) continue;
      const list = Array.isArray(e.what) ? e.what : [e.what];
      for (let i = e.foes.length; i < e.n; i++) {
        const key = list[i % list.length], a = Math.random() * TAU, r = Math.random() * e.r;
        const x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r;
        if (this.g.world.depthAt(x, z) > 0.5 && !CREATURES[key]?.swim) continue;
        const f = this.spawn(key, x, z, e.level);
        if (f) e.foes.push(f);
      }
      e.cool = 6;
    }
  }

  // ---- per frame ---------------------------------------------------------------------------------
  update(dt) {
    const g = this.g, h = g.hero, w = g.world;
    this.time += dt;
    const ns = w.nearestSettlement(h.pos.x, h.pos.z);
    const P = {
      x: h.pos.x, y: h.pos.y, z: h.pos.z, vx: h.vel.x, vz: h.vel.z, yaw: h.yaw,
      alive: h.alive && !h.talking,
      stealth: h.stealthT > 0,
      sneak: g.input.isHeld('walk'),
      inTown: ns.dist < -8,
    };
    // Foes that vanished in smoke reappear behind the hero (or far off, with your coin).
    for (let i = this.vanished.length - 1; i >= 0; i--) {
      const v = this.vanished[i];
      v.t -= dt;
      if (v.t > 0 && v.f.alive) continue;
      this.vanished.splice(i, 1);
      const f = v.f;
      if (!f.alive) continue;
      const away = f.stolen ? 18 : -2;
      const bx = P.x - Math.sin(P.yaw) * away, bz = P.z - Math.cos(P.yaw) * away;
      if (f._canStand(bx, bz)) {
        f.x = bx;
        f.z = bz;
        f.y = f._groundY(bx, bz);
      }
      f.hidden = false;
      g.fx.puff(f.x, f.y + 1, f.z, '#4a4a54', 12, 1.2);
      if (f.stolen) f.fleeT = 8;
    }
    this.attackers = 0;
    for (const f of this.list) if (f.alive && f.act?.counted) this.attackers++;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i];
      if (!f.update(dt, P)) {
        this.remove(f);
        continue;
      }
      // Wild foes left far behind are let go.
      if (f.alive && f.wild && !f.aggro && f.dist > 210) this.remove(f);
    }
    for (let i = this.allies.length - 1; i >= 0; i--) {
      if (!this.allies[i].update(dt)) {
        this.allies[i].dispose();
        this.allies.splice(i, 1);
      }
    }
    if (this.familiar) this.familiar.update(dt);
    if (this.boss && (!this.boss.alive || !this.boss.aggro)) {
      this.boss = null;
      g.ui.bossBar?.(null);
    }
    // Spawning runs twice a second.
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 0.5;
      if (!P.inTown) this._spawnWild(P);
      this._updateCamps(P);
      this._updateBosses(P);
      this._updateEnsured(P);
    }
  }
}
