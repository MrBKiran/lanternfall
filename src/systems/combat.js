// Damage, elements and reactions; projectiles and delayed area strikes for
// both sides; hit-stop, knockback and stagger.
//
// Elements leave an aura on what they hit. A second element reacts with it:
//   Tide + Ember = Steamburst (x2 / x1.5)    Ember + Frost = Thaw (x2 / x1.5)
//   Ember + Volt = Blast (area burst)        Volt + Tide  = Shock (lightning over time)
//   Frost + Tide = Freeze (heavy blows Shatter)   Frost + Volt = Brittle (armour cracks)
//   Gale + any   = Swirl (spreads that element around)
import * as THREE from 'three';
import { elemColor } from './fx.js';

export const levelBase = (L) => 18 * Math.pow(1.1, L - 1);
export const defMult = (La, Ld) => (La + 100) / (La + 100 + (Ld + 100));
const AURA_TIME = 8;
const AMP = { steamburst: [2, 1.5], thaw: [2, 1.5] };

const v3 = new THREE.Vector3();

export class Combat {
  constructor({ fx, sfx, world, cam }) {
    this.fx = fx;
    this.sfx = sfx;
    this.world = world;
    this.cam = cam;
    this.enemies = [];
    this.player = null;
    this.party = null;
    this.projectiles = [];
    this.zones = [];
    this.hitstop = 0;
    this.onKill = null;
    this.onPlayerHit = null;
    this.onReaction = null;
    this._energyT = 0;
  }

  // ---- queries -------------------------------------------------------------------------
  enemiesIn(x, z, r, out = []) {
    out.length = 0;
    for (const e of this.enemies) if (e.alive && !e.hidden && (e.x - x) ** 2 + (e.z - z) ** 2 < (r + e.radius) ** 2) out.push(e);
    return out;
  }
  // In front of (x, z) facing yaw, within range and a total arc.
  enemiesInArc(x, z, yaw, range, arc, out = []) {
    out.length = 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const e of this.enemies) {
      if (!e.alive || e.hidden) continue;
      const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz);
      if (d > range + e.radius) continue;
      if (arc < 6.2 && d > e.radius + 0.3) {
        const cos = (dx * fx + dz * fz) / d;
        if (Math.acos(Math.max(-1, Math.min(1, cos))) > arc / 2 + Math.atan2(e.radius, d)) continue;
      }
      out.push(e);
    }
    return out;
  }
  nearestEnemy(x, z, r, fyaw = null) {
    let best = null, bd = 1e9;
    for (const e of this.enemies) {
      if (!e.alive || e.hidden || e.passive) continue;
      let d = Math.hypot(e.x - x, e.z - z);
      if (d > r) continue;
      if (fyaw !== null) {
        const a = Math.atan2(e.x - x, e.z - z), da = Math.abs(Math.atan2(Math.sin(a - fyaw), Math.cos(a - fyaw)));
        d += da * 3;
      }
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  // ---- the player's side hits an enemy --------------------------------------------------------
  // o: { mult, elem, kind ('normal' | 'charged' | 'plunge' | 'skill' | 'burst'), poise, knock, from: {x, z}, heavy, flat, stats, quiet }
  hit(e, o) {
    if (!e.alive || e.invuln) return 0;
    const party = this.party, st = o.stats || party.stats();
    let elem = o.elem || 'phys';
    if (elem !== 'phys' && e.immune && e.immune === elem) elem = 'phys';
    let bonus = elem === 'phys' ? st.physBonus : st.elemAll !== undefined ? st.elemAll + (st.byElem[elem] || 0) : st.elemBonus;
    if (o.kind === 'spell') bonus += st.spellDmg || 0;
    if (o.summon) bonus += st.summonDmg || 0;
    if (e.boss) bonus += st.bossDmg || 0;
    if (e.beast) bonus += st.beastDmg || 0;
    if (o.silver && (e.unholy || e.beast || e.faction === 'hollow')) bonus += 0.35;
    if (o.kind === 'skill') bonus += st.skillDmg;
    else if (o.kind === 'burst') bonus += st.burstDmg;
    else if (o.kind === 'normal') bonus += st.normalDmg;
    else if (o.kind === 'charged') bonus += st.chargedDmg;
    const crit = o.crit || Math.random() < st.critRate + (o.critBonus || 0);
    let dmg = (st.atk * (o.mult ?? 1) + (o.flat || 0)) * (1 + bonus) * (crit ? 1 + st.critDmg : 1);
    dmg *= defMult(st.level, e.level);
    dmg *= this._resMult(e, elem);
    if (e.status.mark > 0) dmg *= 1 + e.status.markAmp;
    if (e.status.raven > 0) dmg *= 1 + (st.markDmg || 0);
    if (o.nextMult) dmg *= o.nextMult;
    // Radiance purges the unholy; Umbra drains life back to the party. Neither leaves an aura.
    let react = null;
    if (elem === 'light') {
      if (e.unholy || e.faction === 'hollow') {
        dmg *= 1.5 * (1 + st.reactDmg);
        if (!(e._purgeT > 0)) {
          this.fx.reaction(e.x, e.y + e.height, e.z, 'purge');
          e._purgeT = 1;
        }
      }
    } else if (elem === 'shadow') {
      if (!(e._drainT > 0)) {
        e._drainT = 0.5;
        this.fx.reaction(e.x, e.y + e.height, e.z, 'drain');
      }
      this._drainHeal = 0.06;
    } else if (elem !== 'phys' && !o.noReact) react = this._react(e, elem, o, st);
    if (react && AMP[react]) dmg *= AMP[react][this._ampSide] * (1 + st.reactDmg);
    if (e.status.frozen > 0 && (o.heavy || o.kind === 'plunge') && react !== 'freeze') {
      e.status.frozen = 0;
      e.aura = null;
      const sh = levelBase(st.level) * 3 * (1 + st.reactDmg);
      this._deal(e, sh, 'phys', false, { x: e.x, z: e.z }, 0);
      this.fx.reaction(e.x, e.y + e.height, e.z, 'shatter');
      this.fx.burst(e.x, e.y + e.height * 0.5, e.z, { count: 26, color: '#dff4ff', speed: 7, life: 0.7, size: 0.4 });
      this.sfx?.shatter?.();
      if (this.onReaction) this.onReaction('shatter', e);
    }
    dmg = Math.max(1, dmg);
    if (e.status.mark > 0) e.status.markStore = (e.status.markStore || 0) + dmg;
    this._deal(e, dmg, elem, crit, o.from, o.knock || 0, o.poise ?? 1, o.quiet);
    // Life back to the party: Umbra damage, lifesteal stats and draining spells.
    const steal = (this._drainHeal || 0) + (st.lifesteal || 0) + (o.lifesteal || 0);
    this._drainHeal = 0;
    if (steal > 0 && party.cur && !party.cur.dead) party.healFlat?.(dmg * steal);
    if (o.slow) {
      e.status.slow = Math.max(e.status.slow || 0, o.slowDur || 3);
      e.status.slowK = o.slow;
    }
    if (o.poison) e.status.poison = { t: 4, dps: (st.atk * o.poison) / 4 };
    // Feedback.
    if (!o.quiet) {
      const stop = o.kind === 'normal' || o.kind === 'charged' || o.kind === 'plunge' ? (crit || o.heavy ? 0.075 : 0.045) : 0.02;
      this.hitstop = Math.max(this.hitstop, stop);
      this.sfx?.hit?.(crit);
      this.fx.burst(e.x, e.y + e.height * 0.55, e.z, { count: crit ? 14 : 8, color: elem === 'phys' ? '#fff2d8' : elemColor(elem), speed: crit ? 7 : 5, life: 0.35, size: 0.3 });
      if (o.heavy || crit) this.cam?.shake(crit ? 0.12 : 0.08, 0.15);
    }
    // Energy from blows (rate-limited).
    if ((o.kind === 'normal' || o.kind === 'charged' || o.kind === 'plunge') && this._energyT <= 0) {
      party.gainEnergy(1.4 * st.recharge);
      this._energyT = 0.22;
    }
    return dmg;
  }

  _resMult(e, elem) {
    let r = e.res?.[elem] || 0;
    if (elem === 'phys' && e.status.brittle > 0) r -= 0.4;
    return r < 0 ? 1 - r / 2 : 1 - r;
  }

  _react(e, elem, o, st) {
    const a = e.aura?.elem;
    const apply = () => {
      if (elem === 'gale') return;
      e.aura = { elem, t: AURA_TIME };
    };
    if (!a) {
      apply();
      return null;
    }
    if (a === elem) {
      e.aura.t = AURA_TIME;
      return null;
    }
    const pair = (x, y) => (a === x && elem === y) || (a === y && elem === x);
    let key = null;
    if (elem === 'gale') key = 'swirl';
    else if (pair('tide', 'ember')) {
      key = 'steamburst';
      this._ampSide = elem === 'tide' ? 0 : 1;
    } else if (pair('ember', 'frost')) {
      key = 'thaw';
      this._ampSide = elem === 'ember' ? 0 : 1;
    } else if (pair('ember', 'volt')) key = 'blast';
    else if (pair('volt', 'tide')) key = 'shock';
    else if (pair('frost', 'tide')) key = 'freeze';
    else if (pair('frost', 'volt')) key = 'brittle';
    if (!key) {
      apply();
      return null;
    }
    const lb = levelBase(st.level) * (1 + st.reactDmg);
    const fx = this.fx;
    fx.reaction(e.x, e.y + e.height, e.z, key);
    if (this.onReaction) this.onReaction(key, e);
    switch (key) {
      case 'swirl': {
        const spread = a;
        e.aura = null;
        const near = this.enemiesIn(e.x, e.z, 5.5, []);
        fx.ring(e.x, e.y + 0.5, e.z, { r1: 5.5, color: elemColor(spread), life: 0.5 });
        fx.burst(e.x, e.y + 1, e.z, { count: 20, color: elemColor(spread), speed: 8, life: 0.6 });
        for (const n of near) {
          this._deal(n, lb * 1.2 * (1 + st.swirlDmg), spread, false, { x: e.x, z: e.z }, 1.5, 1);
          // The swirled element lands on its neighbours (and may react there).
          if (n !== e && n.alive) this._react(n, spread, {}, st);
        }
        break;
      }
      case 'blast': {
        e.aura = null;
        const near = this.enemiesIn(e.x, e.z, 3.5, []);
        fx.burst(e.x, e.y + 1, e.z, { count: 30, color: '#ff8a5a', speed: 9, life: 0.6, size: 0.5 });
        fx.ring(e.x, e.y + 0.4, e.z, { r1: 3.5, color: '#ff8a5a' });
        this.cam?.shake(0.15, 0.2);
        this.sfx?.blast?.();
        for (const n of near) this._deal(n, lb * 2.2, 'ember', false, { x: e.x, z: e.z }, 4, 3);
        break;
      }
      case 'shock':
        e.aura = null;
        e.status.shock = 3.2;
        e.status.shockLb = lb;
        break;
      case 'freeze':
        e.aura = { elem: 'frozen', t: 3.5 };
        e.status.frozen = e.boss ? 1.2 : 3.5;
        fx.burst(e.x, e.y + 1, e.z, { count: 16, color: '#bdf0ff', speed: 3, life: 0.5 });
        break;
      case 'brittle':
        e.aura = null;
        e.status.brittle = 10;
        this._deal(e, lb, 'volt', false, null, 0, 1, true);
        break;
      default:
        e.aura = null;
    }
    return key;
  }

  // Applies damage, poise and knockback to an enemy (no further reactions).
  _deal(e, dmg, elem, crit, from, knock = 0, poise = 1, quiet = false) {
    if (!e.alive) return;
    if (e.shieldHp > 0) {
      const absorbed = Math.min(e.shieldHp, dmg);
      e.shieldHp -= absorbed;
      dmg -= absorbed * 0.85;
    }
    e.hp -= dmg;
    e.lastHit = 0;
    e.aggro = 1;
    if (dmg >= 1) this.fx.damage(e.x, e.y + e.height + 0.3, e.z, dmg, { crit, elem });
    e.flash = 1;
    if (poise) {
      e.poise -= poise;
      if (e.poise <= 0) {
        e.poise = e.poiseMax;
        e.stagger(from);
      }
    }
    if (knock && from && !e.boss) {
      const dx = e.x - from.x, dz = e.z - from.z, l = Math.hypot(dx, dz) || 1;
      e.knock(dx / l, dz / l, knock * (e.elite ? 0.4 : 1));
    }
    if (e.hp <= 0) {
      e.hp = 0;
      e.die();
      if (this.onKill) this.onKill(e);
    }
  }

  // ---- an enemy hits the player ------------------------------------------------------------
  hitPlayer(src, mult, elem = 'phys', o = {}) {
    const p = this.player;
    if (!p || !p.alive || p.iframes > 0 || p.talking) return 0;
    const st = this.party.stats();
    let dmg = src.atk * mult * defMult(src.level, st.level);
    const dr = st.def / (st.def + 5 * src.level + 500);
    dmg *= 1 - dr;
    if (elem !== 'phys') dmg *= 1 - (this.party.resist?.[elem] || 0) - (st.res?.all || 0) - (st.res?.[elem] || 0);
    if (p.blockT > 0) dmg *= 0.3;
    dmg = Math.max(1, dmg);
    dmg = Math.max(1, Math.round(dmg));
    const taken = this.party.damage(dmg, elem);
    this.fx.damage(p.pos.x, p.pos.y + 2.1, p.pos.z, taken, { player: true });
    p.hurt(o.knock ? { x: src.x, z: src.z, k: o.knock } : null, taken / Math.max(1, st.hp));
    if (o.slow) p.slowT = Math.max(p.slowT || 0, 3);
    if (o.stun) p.stunT = Math.max(p.stunT || 0, o.stun);
    this.cam?.shake(Math.min(0.25, 0.05 + taken / st.hp), 0.2);
    this.sfx?.hurt?.();
    if (elem !== 'phys') this.fx.burst(p.pos.x, p.pos.y + 1, p.pos.z, { count: 8, color: elemColor(elem), speed: 3, life: 0.4 });
    if (this.onPlayerHit) this.onPlayerHit(src, taken);
    return taken;
  }

  // ---- projectiles ---------------------------------------------------------------------------
  // o: { owner: 'player' | 'enemy', src, x, y, z, dx, dy, dz, speed, kind, color, mult, elem, life, pierce, aoe, gravity, home, hitKind, stats, size }
  shoot(o) {
    const l = Math.hypot(o.dx, o.dy, o.dz) || 1;
    const p = {
      ...o, vx: (o.dx / l) * o.speed, vy: (o.dy / l) * o.speed, vz: (o.dz / l) * o.speed,
      life: o.life ?? 3, hit: new Set(), mesh: this.fx.projMesh(o.kind || 'bolt', o.color || elemColor(o.elem)), pierce: o.pierce || 0,
    };
    p.mesh.position.set(o.x, o.y, o.z);
    this.projectiles.push(p);
    return p;
  }

  // A strike that lands after a delay, with an optional ground telegraph.
  // o: { owner, src, x, z, r, delay, mult, elem, kind, telegraph, color, knock, poise, stats, onFire, arc, yaw }
  zone(o) {
    const z = { ...o, t: o.delay ?? 0.8 };
    if (o.telegraph) z.tg = this.fx.telegraph(o.arc ? 'cone' : 'circle', o.x, o.z, { r: o.r, arc: o.arc, yaw: o.yaw, dur: z.t, color: o.owner === 'player' ? elemColor(o.elem) : '#ff3a1a' });
    this.zones.push(z);
    return z;
  }

  _fireZone(z) {
    const y = this.world.surfaceAt(z.x, z.z);
    if (z.owner === 'player') {
      for (const e of this.enemiesIn(z.x, z.z, z.r, [])) this.hit(e, { mult: z.mult, elem: z.elem, kind: z.kind || 'skill', knock: z.knock, poise: z.poise ?? 2, from: { x: z.x, z: z.z }, stats: z.stats, heavy: z.heavy, slow: z.slow, slowDur: z.slowDur || 3, summon: z.summon });
    } else {
      const p = this.player;
      if (p && p.alive && Math.hypot(p.pos.x - z.x, p.pos.z - z.z) < z.r + 0.4 && p.pos.y < y + z.r + 2) {
        if (!z.arc || Math.abs(Math.atan2(Math.sin(Math.atan2(p.pos.x - z.x, p.pos.z - z.z) - z.yaw), Math.cos(Math.atan2(p.pos.x - z.x, p.pos.z - z.z) - z.yaw))) < z.arc / 2) {
          this.hitPlayer(z.src, z.mult, z.elem || 'phys', { knock: z.knock || 3 });
        }
      }
    }
    const col = z.color || (z.elem && z.elem !== 'phys' ? elemColor(z.elem) : '#d8c8a8');
    if (z.vfx !== 'none') {
      this.fx.ring(z.x, y, z.z, { r1: z.r, color: col, life: 0.4 });
      this.fx.burst(z.x, y + 0.5, z.z, { count: 16, color: col, speed: 6, life: 0.5, size: 0.4 });
      if (!z.elem || z.elem === 'phys') this.fx.puff(z.x, y + 0.3, z.z, '#b8a888', 6, 1.2);
    }
    if (z.onFire) z.onFire(z);
    if (z.r > 3) this.cam?.shake(0.1, 0.15);
  }

  update(dt) {
    this._energyT -= dt;
    // Zones.
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t -= dt;
      if (z.t <= 0) {
        this.zones.splice(i, 1);
        if (z.src && z.owner === 'enemy' && !z.src.alive && !z.keep) {
          z.tg?.cancel();
          continue;
        }
        this._fireZone(z);
      }
    }
    // Projectiles.
    const w = this.world;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.home && p.target && p.target.alive) {
        const dx = p.target.x - p.mesh.position.x, dy = p.target.y + p.target.height * 0.5 - p.mesh.position.y, dz = p.target.z - p.mesh.position.z;
        const l = Math.hypot(dx, dy, dz) || 1, sp = Math.hypot(p.vx, p.vy, p.vz);
        const k = Math.min(1, dt * p.home);
        p.vx += ((dx / l) * sp - p.vx) * k;
        p.vy += ((dy / l) * sp - p.vy) * k;
        p.vz += ((dz / l) * sp - p.vz) * k;
      }
      p.vy -= (p.gravity || 0) * dt;
      const m = p.mesh.position;
      m.x += p.vx * dt;
      m.y += p.vy * dt;
      m.z += p.vz * dt;
      p.mesh.lookAt(v3.set(m.x + p.vx, m.y + p.vy, m.z + p.vz));
      if (p.kind !== 'arrow' && p.kind !== 'boulder' && Math.random() < 0.7) this.fx.trail(m.x, m.y, m.z, p.color || elemColor(p.elem), p.kind === 'glob' ? 0.4 : 0.28);
      if (p.kind === 'boulder') p.mesh.rotation.x += dt * 6;
      let done = p.life <= 0;
      const ground = w.surfaceAt(m.x, m.z);
      if (m.y < ground + 0.1) done = true;
      if (!done && p.owner === 'player') {
        for (const e of this.enemies) {
          if (!e.alive || e.hidden || p.hit.has(e)) continue;
          const dy = m.y - (e.y + e.height * 0.5);
          if ((e.x - m.x) ** 2 + (e.z - m.z) ** 2 < (e.radius + 0.35) ** 2 && Math.abs(dy) < e.height * 0.6 + 0.4) {
            p.hit.add(e);
            if (p.aoe) {
              done = true;
              break;
            }
            this.hit(e, { mult: p.mult, elem: p.elem, kind: p.hitKind || 'normal', poise: p.poise ?? 1, from: { x: m.x - p.vx, z: m.z - p.vz }, stats: p.stats, summon: p.summon, slow: p.slow, slowDur: p.slowDur });
            if (p.pierce-- <= 0) {
              done = true;
              break;
            }
          }
        }
      } else if (!done && p.owner === 'enemy') {
        const pl = this.player;
        if (pl && pl.alive) {
          const dy = m.y - (pl.pos.y + 0.9);
          if ((pl.pos.x - m.x) ** 2 + (pl.pos.z - m.z) ** 2 < 0.55 ** 2 + (p.kind === 'boulder' ? 0.6 : 0) && Math.abs(dy) < 1.1) {
            const taken = this.hitPlayer(p.src, p.mult, p.elem || 'phys', { knock: p.kind === 'boulder' ? 5 : 1, slow: p.slow, stun: p.stun });
            if (taken && p.drain && p.src?.alive) p.src.hp = Math.min(p.src.maxHp, p.src.hp + taken * p.drain);
            done = true;
          }
        }
      }
      if (done) {
        if (p.aoe) {
          this._fireZone({ owner: p.owner, src: p.src, x: m.x, z: m.z, r: p.aoe, mult: p.mult, elem: p.elem, kind: p.hitKind || 'skill', stats: p.stats, poise: 2 });
        } else if (m.y < ground + 0.3) {
          this.fx.burst(m.x, ground + 0.2, m.z, { count: 6, color: p.color || elemColor(p.elem), speed: 3, life: 0.3 });
        }
        if (p.kind === 'boulder') this.fx.puff(m.x, ground + 0.3, m.z, '#9a8a78', 10, 1.4);
        this.fx.freeMesh(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
    // Statuses that tick (shock).
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const s = e.status;
      if (s.shock > 0) {
        const before = Math.ceil(s.shock);
        s.shock -= dt;
        if (Math.ceil(s.shock) !== before && s.shock > -0.01) {
          this._deal(e, s.shockLb * 0.9, 'volt', false, null, 0, 1, false);
          this.fx.burst(e.x, e.y + e.height * 0.6, e.z, { count: 8, color: '#c77dff', speed: 5, life: 0.25 });
          for (const n of this.enemiesIn(e.x, e.z, 3, [])) if (n !== e && n.aura?.elem === 'tide') this._deal(n, s.shockLb * 0.6, 'volt', false, null, 0, 1);
        }
      }
      if (e.aura) {
        e.aura.t -= dt;
        if (e.aura.t <= 0) e.aura = null;
      }
      if (s.brittle > 0) s.brittle -= dt;
      if (e._purgeT > 0) e._purgeT -= dt;
      if (e._drainT > 0) e._drainT -= dt;
      if (s.slow > 0) s.slow -= dt;
      if (s.raven > 0) s.raven -= dt;
      if (s.poison) {
        s.poison.t -= dt;
        s.poison.acc = (s.poison.acc || 0) + dt;
        if (s.poison.acc >= 1) {
          s.poison.acc -= 1;
          this._deal(e, s.poison.dps, 'tide', false, null, 0, 0);
          this.fx.burst(e.x, e.y + e.height * 0.6, e.z, { count: 5, color: '#7ad04a', speed: 2, life: 0.4 });
        }
        if (s.poison.t <= 0) s.poison = null;
      }
      // A death mark bursts for part of what the foe suffered while marked.
      if (s.mark > 0) {
        s.mark -= dt;
        if (s.mark <= 0 && e.alive) {
          const burst = (s.markStore || 0) * (s.markBurst || 0.3);
          s.markStore = 0;
          this.fx.burst(e.x, e.y + e.height * 0.5, e.z, { count: 24, color: '#8a5ab8', speed: 7, life: 0.6, size: 0.45 });
          if (burst > 0) this._deal(e, burst, 'shadow', true, null, 0, 3);
        }
      }
    }
  }

  clear() {
    for (const p of this.projectiles) this.fx.freeMesh(p.mesh);
    this.projectiles.length = 0;
    for (const z of this.zones) z.tg?.cancel();
    this.zones.length = 0;
  }
}
