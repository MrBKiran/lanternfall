// The hero you play: movement relative to the camera (walk, run, sprint, dash,
// jump, glide, climb, swim), weapon combos, charged and plunging attacks,
// skills, bursts, spells and gadgets. One rig is built for whichever party
// member is active; switching rebuilds it with that hero's look and weapon.
import * as THREE from 'three';
import { buildHumanoid, buildWeapon } from './rig.js';
import { action } from './moves.js';
import { HEROES } from '../data/heroes.js';
import { ITEMS } from '../data/items.js';
import { RUNES } from '../data/magic.js';
import { clamp, damp, dampAngle } from '../core/mathx.js';
import { elemColor } from '../systems/fx.js';

const GRAV = 24;
const STAMINA_MAX = 100;
const WALK = 2.1, RUN = 5.4, SPRINT = 8.4, SWIM = 3, SWIM_FAST = 5.8, CLIMB = 2.3, GLIDE = 7.4;
const DUAL = new Set(['daggers', 'sai', 'claws']);

export class Hero {
  constructor(g) {
    this.g = g;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.mode = 'ground';
    this.alive = true;
    this.iframes = 0;
    this.talking = false;
    this.stamina = STAMINA_MAX;
    this.staminaMax = STAMINA_MAX;
    this.staminaIdle = 0;
    this.combo = 0;
    this.comboT = 0;
    this.act = null;
    this.queued = false;
    this.holdT = 0;
    this.chargeQueued = false;
    this.dashT = 0;
    this.dashDir = { x: 0, z: 1 };
    this.sprint = false;
    this.plunging = false;
    this.airStartY = 0;
    this.infuse = null;
    this.oil = null;
    this.stunT = 0;
    this.slowT = 0;
    this.blockT = 0;
    this.stealthT = 0;
    this.nextMult = 0;
    this.poiseImmune = 0;
    this.speedMul = 1;
    this.beastT = 0;
    this.spellCd = {};
    this.gadgetCd = 0;
    this.lastLand = new THREE.Vector3();
    this.inCombatT = 0;
    this.key = null;
    this.rig = null;
    this.root = new THREE.Group();
    g.scene.add(this.root);
    this.light = new THREE.PointLight('#ffc87a', 0, 18, 1.4);
    this.light.position.set(0, 1.4, 0.3);
    this.root.add(this.light);
  }

  get x() {
    return this.pos.x;
  }
  get z() {
    return this.pos.z;
  }
  get y() {
    return this.pos.y;
  }
  get height() {
    return this.rig ? this.rig.height : 1.8;
  }

  // Builds the rig for a party member, with their weapon in hand.
  setHero(key) {
    const s = this.g.store;
    if (this.rig) this.rig.dispose();
    this.key = key;
    this.rig = buildHumanoid({ ...s.look(key) });
    this.root.add(this.rig.obj);
    const w = s.weaponOf(key);
    this.wtype = w ? w.type : null;
    this.wkey = w ? w.typeKey : 'sword';
    this.weaponDef = w ? w.def : null;
    this.rune = w ? RUNES[w.inst.rune] || null : null;
    if (w) {
      const glow = w.def.rarity >= 4 ? 0.6 : 0;
      const m = buildWeapon(w.type.model || w.typeKey, { ...w.def.colors, glow });
      if (m) {
        if (w.type.hand === 'l') this.rig.hold('lHand', m, [Math.PI / 2, 0, 0], [0, -0.04, 0.02]);
        else this.rig.hold('rHand', m);
        if (DUAL.has(w.typeKey)) {
          const m2 = buildWeapon(w.type.model || w.typeKey, { ...w.def.colors, glow });
          if (m2) this.rig.hold('lHand', m2);
        }
      }
    }
    this.act = null;
    this.combo = 0;
    this.rig.update(0.016);
  }

  place(x, z, y = null) {
    const w = this.g.world;
    this.pos.set(x, y ?? w.heightAt(x, z), z);
    this.vel.set(0, 0, 0);
    this.mode = 'ground';
    this.plunging = false;
    this.lastLand.copy(this.pos);
    this.root.position.copy(this.pos);
  }

  // ---- taking hits ------------------------------------------------------------------------
  hurt(knock, frac) {
    if (!this.rig) return;
    this.rig.a.hit = 1;
    this.inCombatT = 6;
    if (knock && this.poiseImmune <= 0) {
      const dx = this.pos.x - knock.x, dz = this.pos.z - knock.z, l = Math.hypot(dx, dz) || 1;
      this.vel.x += (dx / l) * knock.k * 1.4;
      this.vel.z += (dz / l) * knock.k * 1.4;
      if (knock.k >= 4 && this.mode === 'ground') {
        this.vel.y = 3.5;
        this.mode = 'air';
        this.airStartY = this.pos.y;
      }
    }
    if (frac > 0.12 && this.poiseImmune <= 0 && this.act && !this.act.burst) {
      this.act = null;
      this.rig.a.action = null;
      this.stunT = Math.max(this.stunT, 0.3);
    }
  }

  // ---- per frame ----------------------------------------------------------------------------
  update(dt) {
    const g = this.g, inp = g.input, rig = this.rig, party = g.party;
    if (!rig) return;
    for (const k of ['iframes', 'stunT', 'slowT', 'blockT', 'stealthT', 'poiseImmune', 'gadgetCd', 'beastT']) if (this[k] > 0) this[k] -= dt;
    this.inCombatT = Math.max(0, this.inCombatT - dt);
    for (const k in this.spellCd) if (this.spellCd[k] > 0) this.spellCd[k] -= dt;
    if (this.infuse && (this.infuse.t -= dt) <= 0) this.infuse = null;
    if (this.oil && (this.oil.t -= dt) <= 0) this.oil = null;
    const st = party.stats();
    this.speedMul = (1 + (st.speed || 0) + (this.beastT > 0 ? 0.25 : 0)) * (this.slowT > 0 ? 0.6 : 1);
    if (!this.alive) {
      rig.a.dead = 1;
      rig.a.action = null;
      rig.update(dt);
      return;
    }
    rig.a.dead = 0;

    // Movement intent, relative to the camera.
    const b = g.cam.basis();
    const locked = this.talking || this.stunT > 0 || !!g.ui.modal;
    let mx = 0, mz = 0;
    if (!locked) {
      mx = b.fx * inp.move.y + b.rx * inp.move.x;
      mz = b.fz * inp.move.y + b.rz * inp.move.x;
    }
    const mlen = Math.hypot(mx, mz);
    if (mlen > 1) {
      mx /= mlen;
      mz /= mlen;
    }

    if (!locked) this._actions(dt, inp, st);
    this._advanceAct(dt, st);

    switch (this.mode) {
      case 'swim':
        this._swim(dt, inp, mx, mz, mlen, locked);
        break;
      case 'climb':
        this._climb(dt, locked);
        break;
      case 'glide':
      case 'air':
        this._air(dt, inp, mx, mz, mlen, locked);
        break;
      default:
        this._ground(dt, inp, mx, mz, mlen, locked, st);
    }

    // Stamina recovers when not spending it.
    const spending = this.sprint || this.mode === 'climb' || this.mode === 'glide' || this.mode === 'swim';
    this.staminaIdle = spending ? 0 : this.staminaIdle + dt;
    if (this.staminaIdle > 0.6) {
      const regen = 28 * (1 + party.effect('staminaRegen') + (st.staminaRegen || 0));
      this.stamina = Math.min(this.staminaMax, this.stamina + regen * dt);
    }

    // Buildings: push out of walls.
    if (this.mode !== 'swim') g.towns.colliders.resolve(this.pos, 0.38, this.pos.y, 1.7);
    this.pos.x = clamp(this.pos.x, -2000, 2000);
    this.pos.z = clamp(this.pos.z, -2000, 2000);

    // Pose the rig.
    const a = rig.a;
    const hs = Math.hypot(this.vel.x, this.vel.z);
    a.speed = this.mode === 'climb' ? (Math.abs(inp.move.x) + Math.abs(inp.move.y) > 0.1 ? 1 : 0) : hs;
    a.swim = this.mode === 'swim' ? 1 : 0;
    a.climb = this.mode === 'climb' ? 1 : 0;
    a.glide = this.mode === 'glide' ? 1 : 0;
    a.air = this.mode === 'air' ? (this.vel.y > 0 ? 'jump' : 'fall') : null;
    a.stance = this.inCombatT > 0 ? 1 : 0;
    a.hit = Math.max(0, a.hit - dt * 4);
    a.lantern = g.clock.night && !this.act && this.mode === 'ground' && !DUAL.has(this.wkey) && this.wtype?.hand !== 'l' ? 1 : 0;
    rig.update(dt);
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    rig.obj.visible = !(this.stealthT > 0 && Math.sin(g.time * 30) > 0.3);
    // The Keeper's lantern glows at night on every quality setting.
    this.light.intensity = g.clock.night ? 4 : 0;
  }

  // Turns toward a direction at a given rate.
  _face(dx, dz, rate, dt) {
    if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
    this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), rate, dt);
  }

  _ground(dt, inp, mx, mz, mlen, locked, st) {
    const w = this.g.world;
    const attacking = this.act && this.act.t < this.act.dur * 0.85;
    // Dash: a quick burst with a moment of invulnerability.
    if (!locked && inp.down('dash') && this.dashT <= 0 && this.stamina >= 18 && (!this.act || this.act.t > this.act.hitAt)) {
      this.stamina -= 18 * (1 - (st.stamina || 0));
      this.staminaIdle = 0;
      this.dashT = 0.24;
      this.iframes = Math.max(this.iframes, 0.3);
      const dx = mlen > 0.1 ? mx : Math.sin(this.yaw), dz = mlen > 0.1 ? mz : Math.cos(this.yaw);
      this.dashDir = { x: dx, z: dz };
      this.yaw = Math.atan2(dx, dz);
      this.act = null;
      this.rig.a.action = null;
      this.sprint = true;
      this.g.fx.puff(this.pos.x, this.pos.y + 0.3, this.pos.z, '#d8d0c0', 5, 0.7);
      this.g.sfx.swing();
    }
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.vel.x = this.dashDir.x * 15;
      this.vel.z = this.dashDir.z * 15;
    } else {
      this.sprint = this.sprint && inp.isHeld('dash') && mlen > 0.1 && this.stamina > 0;
      if (this.sprint) {
        this.stamina = Math.max(0, this.stamina - 15 * (1 - (st.stamina || 0)) * dt);
        this.staminaIdle = 0;
      }
      let speed = mlen < 0.1 ? 0 : inp.isHeld('walk') ? WALK : this.sprint ? SPRINT : RUN;
      speed *= this.speedMul;
      if (attacking) speed = 0;
      const k = 1 - Math.exp(-dt * (speed > 0 ? 12 : 16));
      this.vel.x += (mx * speed - this.vel.x) * k;
      this.vel.z += (mz * speed - this.vel.z) * k;
      if (mlen > 0.1 && !attacking) this._face(mx, mz, 14, dt);
    }
    const h0 = w.heightAt(this.pos.x, this.pos.z);
    // Climbing begins when you walk into a steep face.
    if (mlen > 0.1 && !attacking && this.dashT <= 0) {
      const ax = this.pos.x + mx * 0.7, az = this.pos.z + mz * 0.7;
      const rise = (w.heightAt(ax, az) - h0) / 0.7;
      if (rise > 1.25 && this.stamina > 5 && !w.isWater(ax, az)) {
        this.mode = 'climb';
        this.vel.set(0, 0, 0);
        this.yaw = Math.atan2(mx, mz);
        this.sprint = false;
        return;
      }
    }
    // Too steep to walk up without climbing: stop.
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const step = Math.hypot(nx - this.pos.x, nz - this.pos.z);
    if (step > 1e-4 && (w.heightAt(nx, nz) - h0) / step > 1.3) {
      this.vel.x *= 0.2;
      this.vel.z *= 0.2;
    }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    // Feet on the ground, a roof or a deck.
    const gy = this._floor();
    if (this.pos.y > gy + 0.45) {
      this.mode = 'air';
      this.vel.y = 0;
      this.airStartY = this.pos.y;
    } else {
      this.pos.y = this.pos.y < gy ? gy : damp(this.pos.y, gy, 30, dt);
      this.lastLand.copy(this.pos);
    }
    // Deep water: start swimming.
    if (w.depthAt(this.pos.x, this.pos.z) > 1.25) this._enterSwim();
    // Jump.
    if (!locked && inp.down('jump') && !attacking && this.mode === 'ground') {
      this.vel.y = 7.6 * (this.g.store.gadget('spring_boots') ? 1.2 : 1);
      this.mode = 'air';
      this.airStartY = this.pos.y;
      this.g.sfx.jump();
    }
  }

  _floor() {
    const ground = this.g.world.heightAt(this.pos.x, this.pos.z);
    const deck = this.g.towns.colliders.floorAt(this.pos.x, this.pos.z, this.pos.y);
    return Math.max(ground, deck);
  }

  _air(dt, inp, mx, mz, mlen, locked) {
    const w = this.g.world, gl = this.mode === 'glide';
    const glider = this.g.store.gadget('aether_glider');
    if (gl) {
      const sp = GLIDE * (glider ? 1.3 : 1);
      if (mlen > 0.1) this._face(mx, mz, 3, dt);
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      this.vel.x = damp(this.vel.x, fx * sp, 3, dt);
      this.vel.z = damp(this.vel.z, fz * sp, 3, dt);
      this.vel.y = damp(this.vel.y, glider ? -1.5 : -2.3, 4, dt);
      this.stamina = Math.max(0, this.stamina - 5.5 * dt);
      this.staminaIdle = 0;
      if (this.stamina <= 0 || (!locked && inp.down('jump'))) this.mode = 'air';
    } else {
      this.vel.y -= GRAV * dt;
      const sp = RUN * this.speedMul;
      const k = 1 - Math.exp(-dt * 3);
      if (mlen > 0.1 && !this.plunging) {
        this.vel.x += (mx * sp - this.vel.x) * k;
        this.vel.z += (mz * sp - this.vel.z) * k;
        if (!this.act) this._face(mx, mz, 8, dt);
      }
      // Open the glider once you are falling high enough above the ground.
      const above = this.pos.y - w.heightAt(this.pos.x, this.pos.z);
      if (!locked && inp.down('jump') && this.vel.y < 3 && above > 2.2 && this.stamina > 8 && !this.plunging) {
        this.mode = 'glide';
        this.vel.y = Math.max(this.vel.y, -2);
      }
    }
    this.pos.addScaledVector(this.vel, dt);
    const floor = this._floor();
    if (this.pos.y <= floor) {
      this.pos.y = floor;
      const impact = -this.vel.y;
      this.vel.y = 0;
      this.mode = 'ground';
      if (this.plunging) this._plungeLand();
      else if (impact > 19 && !gl) {
        const frac = Math.min(0.6, (impact - 19) * 0.04);
        this.g.party.damage(Math.round(this.g.party.maxHp(this.g.party.cur.key) * frac));
        this.g.fx.puff(this.pos.x, this.pos.y + 0.2, this.pos.z, '#b8a888', 8, 1);
        this.g.sfx.hurt();
      } else if (impact > 6) this.g.fx.puff(this.pos.x, this.pos.y + 0.1, this.pos.z, '#c8b8a0', 5, 0.7);
      return;
    }
    // Landing in deep water.
    if (w.depthAt(this.pos.x, this.pos.z) > 1.25 && this.pos.y < w.waterAt(this.pos.x, this.pos.z) - 0.6) {
      this._enterSwim();
      return;
    }
    // Grab a cliff face while falling into it.
    if (!gl && !this.plunging && mlen > 0.1 && this.vel.y < 1 && this.stamina > 10) {
      const ax = this.pos.x + mx * 0.6, az = this.pos.z + mz * 0.6;
      const ha = w.heightAt(ax, az);
      if (ha > this.pos.y + 0.6 && (ha - w.heightAt(this.pos.x, this.pos.z)) / 0.6 > 1.25) {
        this.mode = 'climb';
        this.yaw = Math.atan2(mx, mz);
        this.vel.set(0, 0, 0);
      }
    }
  }

  _climb(dt, locked) {
    const w = this.g.world, inp = this.g.input;
    this.sprint = false;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    // Up the face is "forward" on the stick; sideways shuffles along it.
    const up = locked ? 0 : inp.move.y, side = locked ? 0 : inp.move.x;
    const rx = -fz, rz = fx;
    if (Math.abs(up) + Math.abs(side) > 0.1) {
      this.stamina = Math.max(0, this.stamina - 9 * dt);
      const sp = CLIMB * this.speedMul;
      this.pos.x += (fx * up * 0.55 - rx * side * 0.8) * sp * dt;
      this.pos.z += (fz * up * 0.55 - rz * side * 0.8) * sp * dt;
    } else this.stamina = Math.max(0, this.stamina - 1.5 * dt);
    this.staminaIdle = 0;
    const h = w.heightAt(this.pos.x, this.pos.z);
    this.pos.y = damp(this.pos.y, h + 0.1, 12, dt);
    this.vel.set(0, 0, 0);
    // Leap up the face.
    if (!locked && inp.down('jump') && this.stamina > 18) {
      this.stamina -= 18;
      this.pos.x += fx * 0.9;
      this.pos.z += fz * 0.9;
      this.pos.y = w.heightAt(this.pos.x, this.pos.z) + 0.2;
      this.g.sfx.jump();
    }
    // The top: the face levels out ahead.
    const ax = this.pos.x + fx * 0.7, az = this.pos.z + fz * 0.7;
    const rise = (w.heightAt(ax, az) - w.heightAt(this.pos.x, this.pos.z)) / 0.7;
    if (rise < 0.75) {
      this.mode = 'ground';
      this.pos.x = ax;
      this.pos.z = az;
      this.pos.y = w.heightAt(ax, az);
      return;
    }
    if (this.stamina <= 0 || (!locked && inp.down('dash'))) {
      this.mode = 'air';
      this.vel.set(-fx * 2, 0, -fz * 2);
      this.airStartY = this.pos.y;
    }
    if (w.depthAt(this.pos.x, this.pos.z) > 1.25) this._enterSwim();
  }

  _enterSwim() {
    this.mode = 'swim';
    this.plunging = false;
    this.sprint = false;
    this.act = null;
    this.rig.a.action = null;
    this.vel.y = 0;
    const w = this.g.world;
    this.g.fx.burst(this.pos.x, w.waterAt(this.pos.x, this.pos.z), this.pos.z, { count: 14, color: '#cfefff', speed: 4, life: 0.5, up: 1.6, soft: 1 });
  }

  _swim(dt, inp, mx, mz, mlen, locked) {
    const w = this.g.world, party = this.g.party;
    const fast = !locked && inp.isHeld('dash') && mlen > 0.1 && this.stamina > 0;
    const sp = (fast ? SWIM_FAST : SWIM) * this.speedMul * (mlen > 0.1 ? 1 : 0);
    const k = 1 - Math.exp(-dt * 6);
    this.vel.x += (mx * sp - this.vel.x) * k;
    this.vel.z += (mz * sp - this.vel.z) * k;
    if (mlen > 0.1) this._face(mx, mz, 6, dt);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const surf = w.waterAt(this.pos.x, this.pos.z);
    this.pos.y = damp(this.pos.y, surf - 1.15, 8, dt);
    const merfolk = this.g.store.look(party.cur.key).species === 'merrow';
    const cost = (fast ? 16 : mlen > 0.1 ? 4.5 : 2) * (1 - (party.effect('swimCost') || 0)) * (merfolk ? 0.3 : 1);
    this.stamina = Math.max(0, this.stamina - cost * dt);
    this.staminaIdle = 0;
    // Out of breath: you are dragged back to the last shore you stood on.
    if (this.stamina <= 0) {
      party.damage(Math.round(party.maxHp(party.cur.key) * 0.15));
      this.place(this.lastLand.x, this.lastLand.z);
      this.stamina = this.staminaMax * 0.5;
      this.g.ui.toast('You were dragged back to the shore.');
      return;
    }
    if (w.depthAt(this.pos.x, this.pos.z) < 1.05) {
      this.mode = 'ground';
      this.pos.y = this._floor();
    }
    if (Math.random() < dt * (mlen > 0.1 ? 6 : 1.5)) this.g.fx.burst(this.pos.x, surf + 0.05, this.pos.z, { count: 3, color: '#dff4ff', speed: 1.5, life: 0.5, soft: 1, size: 0.4 });
  }

  // ---- attacks, skills, spells and gadgets --------------------------------------------------------
  _actions(dt, inp, st) {
    const g = this.g, party = g.party, m = party.cur;
    if (!m || this.mode === 'swim' || this.mode === 'climb' || !this.wtype) return;
    // Normal attacks: a tap continues the combo; a held press becomes a charged attack.
    if (inp.down('attack')) {
      this.holdT = 0;
      this.chargeQueued = false;
      if ((this.mode === 'air' || this.mode === 'glide') && this.pos.y - g.world.heightAt(this.pos.x, this.pos.z) > 2.4) this._plunge();
      else if (this.mode === 'ground') {
        if (!this.act) this._startCombo(st);
        else this.queued = true;
      }
    }
    if (inp.isHeld('attack') && this.mode === 'ground') {
      this.holdT += dt;
      if (this.holdT > 0.38 && !this.chargeQueued) {
        this.chargeQueued = true;
        this.queued = false;
        if (!this.act || this.act.t > this.act.hitAt) this._startCharged(st);
      }
    }
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    // Skill and burst.
    const kit = g.store.kit(m.key), hero = HEROES[m.key];
    const free = !this.act || this.act.t > this.act.hitAt;
    if (inp.down('skill')) {
      if (m.cd > 0) g.ui.toast(`${kit.skill.name}: ${m.cd.toFixed(1)}s`);
      else if (free) {
        m.cd = hero.skillCd;
        this._cast(kit.skill, 'skill', g.store.element(m.key), st);
        party.gainEnergy(4 * st.recharge);
      }
    }
    if (inp.down('burst')) {
      if (m.energy < party.burstCost(m)) g.ui.toast(`${kit.burst.name} needs a full charge.`);
      else {
        m.energy = 0;
        this.iframes = Math.max(this.iframes, 1.1);
        this._cast(kit.burst, 'burst', g.store.element(m.key), st, true);
        g.cam.shake(0.12, 0.3);
      }
    }
    // Spells of the active Path.
    if (inp.down('spellNext')) {
      const n = g.store.spells().length;
      if (n) {
        g.store.s.spell = (g.store.s.spell + 1) % n;
        g.ui.toast(`Spell: ${g.store.currentSpell().name}`);
        g.store.changed('spell');
      } else g.ui.toast('Learn a Path from a trainer to cast spells.');
    }
    if (inp.down('spell')) {
      const sp = g.store.currentSpell();
      if (!sp) g.ui.toast('Learn a Path from a trainer to cast spells.');
      else if ((this.spellCd[sp.key] || 0) > 0) g.ui.toast(`${sp.name}: ${this.spellCd[sp.key].toFixed(1)}s`);
      else if (g.store.s.mana < sp.mana) g.ui.toast('Not enough mana.');
      else if (free) {
        g.store.s.mana -= sp.mana;
        this.spellCd[sp.key] = sp.cd;
        const elem = sp.elem === 'self' ? g.store.element(m.key) : sp.elem || 'phys';
        this._cast(sp, 'spell', elem, st);
      }
    }
    if (inp.down('gadget') && this.gadgetCd <= 0) this._gadget(st);
  }

  _cast(def, kind, elem, st, burst = false) {
    const g = this.g;
    if (!def) return;
    const k = def.kind;
    const pose = burst ? 'nova' : ['bolt', 'chain', 'zone', 'summon', 'minion', 'drain', 'mark', 'trap'].includes(k) ? 'cast' : k === 'dash' || k === 'blink' ? 'dashcut' : k === 'leap' ? 'plunge' : ['heal', 'shield', 'buff', 'stealth'].includes(k) ? 'pray' : 'nova';
    const dur = burst ? 0.9 : 0.55;
    this.act = { def: { dur }, t: 0, dur, hits: [], hi: 0, hitAt: 0.2, kind, burst };
    this.rig.a.action = action('humanoid', pose, dur, 0.25);
    const tgt = this.target(def.range || 16);
    if (tgt) this.yaw = Math.atan2(tgt.x - this.pos.x, tgt.z - this.pos.z);
    g.skills.cast(def, { kind, elem, stats: st, burst, target: tgt });
    this.inCombatT = 6;
  }

  // The foe to aim at: the locked one, or the nearest in front.
  target(range = 8) {
    const g = this.g;
    const lt = g.cam.lockTarget;
    if (lt && lt.alive && Math.hypot(lt.x - this.pos.x, lt.z - this.pos.z) < range * 1.6) return lt;
    return g.combat.nearestEnemy(this.pos.x, this.pos.z, range, this.yaw);
  }

  _startCombo(st) {
    const t = this.wtype, def = t.combo[this.combo % t.combo.length];
    this.combo = (this.combo + 1) % t.combo.length;
    this.comboT = 1.0;
    this._startAct(def, 'normal', st);
  }
  _startCharged(st) {
    const def = this.wtype.charged;
    if (!def) return;
    const cost = (def.stamina ?? 20) * (1 - (st.stamina || 0));
    if (this.stamina < cost) return;
    this.stamina -= cost;
    this.staminaIdle = 0;
    this.combo = 0;
    this._startAct(def, 'charged', st);
  }
  _startAct(def, kind) {
    const speed = (this.wtype.speed || 1) * (1 + (this.rune?.speed || 0)) * (this.beastT > 0 ? 1.2 : 1);
    const dur = def.dur / speed;
    const hits = (Array.isArray(def.hit) ? def.hit : [def.hit]).map((h) => h / speed);
    this.act = { def, t: 0, dur, hits, hi: 0, hitAt: hits[hits.length - 1], kind, speed };
    this.rig.a.action = action('humanoid', def.pose, dur, hits[0], { twoHand: !!(this.wtype.heavy || this.wkey === 'glaive' || this.wkey === 'staff' || this.wkey === 'scythe') });
    const tgt = this.target(def.proj ? 32 : 6);
    if (tgt) this.yaw = Math.atan2(tgt.x - this.pos.x, tgt.z - this.pos.z);
    else if (def.proj) {
      // Ranged with nothing in sight: shoot where the camera looks.
      const b = this.g.cam.basis();
      this.yaw = Math.atan2(b.fx, b.fz);
    }
    this.act.target = tgt;
    this.g.sfx.swing();
    this.inCombatT = 6;
  }

  _advanceAct(dt, st) {
    const A = this.act;
    if (!A) return;
    A.t += dt;
    if (this.rig.a.action) this.rig.a.action.t = Math.min(1, A.t / A.dur);
    const def = A.def;
    // Lunge forward during the wind-up, unless the foe is already in reach.
    if (def.lunge && A.t < A.hitAt && this.mode === 'ground') {
      const tg = A.target;
      const far = !tg || Math.hypot(tg.x - this.pos.x, tg.z - this.pos.z) > (def.range || 2) * 0.7;
      if (far) {
        const v = (def.lunge / Math.max(0.05, A.hitAt)) * 1.1;
        this.pos.x += Math.sin(this.yaw) * v * dt;
        this.pos.z += Math.cos(this.yaw) * v * dt;
      }
    }
    while (A.hi < A.hits.length && A.t >= A.hits[A.hi]) {
      A.hi++;
      if (A.kind === 'normal' || A.kind === 'charged') this._strike(def, A.kind, st);
    }
    if (A.t >= A.dur) {
      this.act = null;
      this.rig.a.action = null;
      if (this.chargeQueued && this.g.input.isHeld('attack') && A.kind === 'normal' && this.holdT < 0.6) this._startCharged(st);
      else if (this.queued) {
        this.queued = false;
        this._startCombo(st);
      }
    } else if (this.queued && A.kind === 'normal' && A.t > A.dur * 0.82) {
      this.queued = false;
      this._startCombo(st);
    }
  }

  // The element a blow carries: an infusion or a blade oil.
  _blowElem() {
    if (this.infuse) return this.infuse.elem;
    if (this.oil && this.oil.elem !== 'silver') return this.oil.elem;
    return 'phys';
  }

  _strike(def, kind, st) {
    const g = this.g, c = g.combat;
    let elem = this._blowElem();
    if (def.elemental) elem = g.store.element(g.party.cur.key);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const o = { mult: def.mult, elem, kind, poise: def.poise ?? 1, heavy: def.heavy || this.wtype.heavy, from: { x: this.pos.x, z: this.pos.z }, stats: st, silver: this.oil?.elem === 'silver', nextMult: this.nextMult || 0, knock: def.heavy || this.wtype.heavy ? 3 : 0.8, poison: this.infuse?.poison };
    this.nextMult = 0;
    if (this.stealthT > 0) this.stealthT = 0;
    if (def.proj) {
      const tg = this.act?.target;
      const sy = this.pos.y + 1.35;
      let dx = fx, dy = 0, dz = fz;
      if (tg) {
        dx = tg.x - this.pos.x;
        dy = tg.y + tg.height * 0.55 - sy;
        dz = tg.z - this.pos.z;
      } else dy = Math.sin(g.cam.pitch + 0.15) * 1.2;
      const n = def.multi || 1;
      for (let i = 0; i < n; i++) {
        const a = (i - (n - 1) / 2) * 0.06, ca = Math.cos(a), sa = Math.sin(a);
        c.shoot({ owner: 'player', x: this.pos.x + fx * 0.6, y: sy, z: this.pos.z + fz * 0.6, dx: dx * ca + dz * sa, dy, dz: -dx * sa + dz * ca, speed: def.proj === 'arrow' ? 46 : 26, kind: def.proj, mult: def.mult, elem, hitKind: kind, stats: st, color: elem !== 'phys' ? elemColor(elem) : null, home: tg ? 2 : 0, target: tg, life: 1.6 });
      }
      return;
    }
    // Melee: everything in the arc.
    let any = false;
    for (const e of c.enemiesInArc(this.pos.x, this.pos.z, this.yaw, def.range || 2.4, def.arc || 1.8, [])) {
      if (Math.abs(e.y - this.pos.y) > 3 + e.height) continue;
      c.hit(e, o);
      any = true;
      // Runes may add a burst of their element.
      if (this.rune?.infuse && Math.random() < this.rune.chance) c.hit(e, { mult: this.rune.mult, elem: this.rune.infuse, kind: 'normal', poise: 0, stats: st, lifesteal: this.rune.lifesteal || 0 });
    }
    if (any) this.inCombatT = 6;
    const col = elem !== 'phys' ? elemColor(elem) : this.weaponDef?.rarity >= 4 ? elemColor(g.store.element(g.party.cur.key)) : '#ffffff';
    g.fx.slash(this.pos.x + fx * 0.4, this.pos.y + 1.1, this.pos.z + fz * 0.4, this.yaw, { r: (def.range || 2.4) * 0.9, arc: Math.min(6.2, def.arc || 1.8), color: col, tilt: (Math.random() - 0.5) * 0.6, glow: elem !== 'phys' ? 2.2 : 1.2 });
  }

  _plunge() {
    this.plunging = true;
    this.mode = 'air';
    this.vel.set(0, -28, 0);
    this.act = { def: { dur: 0.6 }, t: 0, dur: 0.6, hits: [], hi: 0, hitAt: 0.2, kind: 'plunge' };
    this.rig.a.action = action('humanoid', 'plunge', 0.6, 0.3);
  }
  _plungeLand() {
    const g = this.g, st = g.party.stats();
    this.plunging = false;
    const drop = Math.max(0, this.airStartY - this.pos.y);
    const mult = (this.wtype.plunge || 1.6) * (1 + Math.min(1, drop / 25));
    const elem = this._blowElem();
    for (const e of g.combat.enemiesIn(this.pos.x, this.pos.z, 3.4, [])) g.combat.hit(e, { mult, elem, kind: 'plunge', poise: 4, heavy: 1, knock: 5, from: { x: this.pos.x, z: this.pos.z }, stats: st });
    g.fx.ring(this.pos.x, this.pos.y, this.pos.z, { r1: 3.4, color: elem !== 'phys' ? elemColor(elem) : '#f0e0c0' });
    g.fx.puff(this.pos.x, this.pos.y + 0.3, this.pos.z, '#c8b8a0', 12, 1.3);
    g.cam.shake(0.18, 0.25);
    g.sfx.slam();
    this.act = null;
    this.rig.a.action = null;
  }

  // G: throw a flask or a turret kit, or (holding Ctrl, or with nothing to throw) fire the grapple.
  _gadget(st) {
    const g = this.g, s = g.store;
    const pick = ['fire_bomb', 'frost_bomb', 'shock_bomb', 'turret_kit'].find((id) => s.count(id) > 0);
    if (s.gadget('storm_gauntlet') && (!pick || g.input.isHeld('walk'))) {
      const b = g.cam.basis();
      const tx = this.pos.x + b.fx * 26, tz = this.pos.z + b.fz * 26;
      const ty = g.world.heightAt(tx, tz);
      const dx = tx - this.pos.x, dz = tz - this.pos.z, l = Math.hypot(dx, dz);
      this.mode = 'air';
      this.vel.set((dx / l) * 22, clamp((ty - this.pos.y) * 0.9 + 7, 6, 18), (dz / l) * 22);
      this.airStartY = this.pos.y;
      this.gadgetCd = 2.5;
      g.fx.burst(this.pos.x, this.pos.y + 1.2, this.pos.z, { count: 16, color: '#c77dff', speed: 6, life: 0.4 });
      g.sfx.tone(880, 0.15, 'sawtooth', 0.12, 1600);
      return;
    }
    if (!pick) {
      g.ui.toast('Nothing to throw. Alchemists brew flasks; artificers build turret kits.');
      return;
    }
    s.take(pick, 1);
    this.gadgetCd = 0.8;
    const it = ITEMS[pick];
    const tgt = this.target(18);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const at = { x: tgt ? tgt.x : this.pos.x + fx * 10, z: tgt ? tgt.z : this.pos.z + fz * 10 };
    this.rig.a.action = action('humanoid', 'throw', 0.5, 0.25);
    this.act = { def: { dur: 0.5 }, t: 0, dur: 0.5, hits: [], hi: 0, hitAt: 0.25, kind: 'gadget' };
    if (it.turret) g.skills.cast({ kind: 'summon', dur: it.turret.dur, interval: 0.7, range: 15, mult: it.turret.mult, proj: 'spark', model: 'turret', at }, { kind: 'skill', elem: it.turret.elem, stats: st });
    else g.skills.cast({ kind: 'zone', at, r: it.bomb.r, delay: 0.55, mult: it.bomb.mult, slow: it.bomb.slow, lob: 1 }, { kind: 'skill', elem: it.bomb.elem, stats: st });
  }
}
