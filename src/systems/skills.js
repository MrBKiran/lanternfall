// Skills, bursts and spells: one engine for every kind of ability a hero or a
// Path can use. Kinds: nova, dash, bolt, field, shield, heal, infuse, barrage,
// leap, vortex, summon (a totem or turret), chain, zone, buff, blink, stealth,
// mark, drain, trap and minion (allies that fight for you).
import * as THREE from 'three';
import { elemColor } from './fx.js';
import { segDist } from '../core/mathx.js';

const MAT = {};
function mat(color, glow = 0) {
  const k = color + glow;
  if (!MAT[k]) MAT[k] = glow ? new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(glow) }) : new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.3, flatShading: true });
  return MAT[k];
}

// A totem (crystal on a plinth) or an artificer's turret.
function totemMesh(model, color) {
  const g = new THREE.Group();
  if (model === 'turret') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.5, 6), mat('#8a6a3a'));
    base.position.y = 0.25;
    const head = new THREE.Group();
    head.position.y = 0.7;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5), mat('#b8864a'));
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 6), mat('#5a4a3a'));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.35);
    head.add(box, barrel);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 12), mat(color, 2));
    coil.position.y = 0.95;
    coil.rotation.x = Math.PI / 2;
    g.add(base, head, coil);
    g.userData.spin = head;
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 0.4, 6), mat('#6a6058'));
    base.position.y = 0.2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), mat(color, 2.2));
    gem.position.y = 1.0;
    g.add(base, gem);
    g.userData.spin = gem;
  }
  return g;
}

export class Skills {
  constructor(g) {
    this.g = g;
    this.effects = [];
  }

  get hero() {
    return this.g.hero;
  }

  // Strikes every foe within r of (x, z); returns how many were hit.
  area(x, z, r, o) {
    const c = this.g.combat;
    let n = 0;
    for (const e of c.enemiesIn(x, z, r, [])) {
      c.hit(e, { from: { x, z }, poise: 2, ...o });
      n++;
    }
    return n;
  }

  // Where an ability aims: a given point, the target, or ahead of the hero.
  _aim(def, o, dist = 8) {
    const h = this.hero;
    if (def.at && typeof def.at === 'object') return { x: def.at.x, z: def.at.z };
    const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
    if (def.at === 'self') return { x: h.pos.x, z: h.pos.z };
    if (def.at === 'target' && o.target) return { x: o.target.x, z: o.target.z };
    if (def.at === 'front' || def.dist) return { x: h.pos.x + fx * (def.dist ?? dist), z: h.pos.z + fz * (def.dist ?? dist) };
    if (o.target) return { x: o.target.x, z: o.target.z };
    return { x: h.pos.x + fx * dist, z: h.pos.z + fz * dist };
  }

  cast(def, o) {
    const g = this.g, h = this.hero, fx = g.fx, party = g.party;
    const elem = o.elem || 'phys', col = elem === 'phys' ? '#f0e6d0' : elemColor(elem);
    const st = o.stats;
    const base = { elem, kind: o.kind === 'spell' ? 'spell' : o.kind, stats: st };
    const hx = h.pos.x, hz = h.pos.z, hy = h.pos.y, yaw = h.yaw;
    const fwx = Math.sin(yaw), fwz = Math.cos(yaw);
    const nova = (n) => {
      if (!n) return;
      this.area(hx, hz, n.r, { ...base, mult: n.mult, knock: n.knock || 2, poise: 3 });
      fx.ring(hx, hy, hz, { r1: n.r, color: col });
      fx.burst(hx, hy + 1, hz, { count: 22, color: col, speed: 7, life: 0.5 });
    };
    switch (def.kind) {
      case 'nova':
        nova({ r: def.r || 4, mult: def.mult, knock: def.knock });
        if (def.infuse) h.infuse = { elem, t: def.infuse };
        if (def.healAll) party.heal(def.healAll, true, st.heal);
        if (def.critBuff) party.addBuff({ critRate: def.critBuff }, 8, null, 'critBuff');
        if (def.slow) for (const e of g.combat.enemiesIn(hx, hz, def.r || 4, [])) Object.assign(e.status, { slow: def.slowDur || 4, slowK: def.slow });
        if (o.burst) fx.pillar(hx, hy, hz, { color: col, h: 12, r: (def.r || 4) * 0.3, life: 1 });
        break;
      case 'dash': {
        const dist = def.dist || 8;
        this.effects.push({ type: 'dash', t: 0, dur: 0.22, sx: hx, sz: hz, ex: hx + fwx * dist, ez: hz + fwz * dist, width: def.width || 2.4, hit: new Set(), o: { ...base, mult: def.mult, knock: def.knock || 3, poise: 3, critBonus: def.crit || 0 }, col, wave: def.wave });
        h.iframes = Math.max(h.iframes, 0.4);
        break;
      }
      case 'bolt': {
        const n = def.count || 1;
        const sy = hy + 1.3;
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * (def.spread || 0.15);
          let dx = Math.sin(yaw + a), dz = Math.cos(yaw + a), dy = 0;
          const tgt = o.target;
          let speed = def.speed || 24, gravity = 0;
          if (def.lob) {
            const p = this._aim(def, o, 10);
            const d = Math.max(2, Math.hypot(p.x - hx, p.z - hz));
            const t = d / speed;
            gravity = 14;
            const ty = g.world.heightAt(p.x, p.z);
            dx = ((p.x - hx) / d) * speed;
            dz = ((p.z - hz) / d) * speed;
            dy = 0.5 * gravity * t + (ty - sy) / t;
            speed = Math.hypot(dx, dy, dz);
          } else if (tgt && n === 1) {
            dx = tgt.x - hx;
            dz = tgt.z - hz;
            dy = tgt.y + tgt.height * 0.5 - sy;
          }
          g.combat.shoot({ owner: 'player', x: hx + fwx * 0.6, y: sy, z: hz + fwz * 0.6, dx, dy, dz, speed, kind: def.proj || (elem === 'frost' ? 'ice' : 'bolt'), mult: def.mult, elem, pierce: def.pierce || 0, aoe: def.aoe || 0, home: def.home || (tgt ? 1.5 : 0), target: tgt, gravity, hitKind: base.kind, stats: st, slow: def.slow, slowDur: def.slowDur, color: col, life: 2.4 });
        }
        break;
      }
      case 'field': {
        const c = def.follow ? { x: hx, z: hz } : this._aim(def, o, def.dist || 4);
        const anchor = def.follow ? h.pos : { x: c.x, y: g.world.heightAt(c.x, c.z), z: c.z };
        const handle = fx.field(anchor, { r: def.r || 4, color: col, life: def.dur || 8, follow: !!def.follow });
        const dur = def.dur || 8;
        this.effects.push({ type: 'field', def, o: base, t: dur, acc: 0, x: c.x, z: c.z, handle, travel: def.travel ? { x: fwx * (def.travel / dur), z: fwz * (def.travel / dur) } : null, col });
        if (def.critBuff) party.addBuff({ critRate: def.critBuff }, dur, null, 'fieldCrit');
        if (def.atkPct) party.addBuff({ atkPct: def.atkPct }, dur, null, 'fieldAtk');
        break;
      }
      case 'shield': {
        const hp = st.hp * (def.hpPct || 0.2) * (1 + (st.shield || 0));
        party.shield(hp, def.dur || 12, elem);
        fx.dome(h.pos, { r: 1.3, color: col, life: def.dur || 12, opacity: 0.18 });
        nova(def.nova);
        break;
      }
      case 'heal':
        party.heal(def.pct || 0.15, true, st.heal);
        fx.burst(hx, hy + 1, hz, { count: 26, color: '#9affc8', speed: 3, life: 0.9, rise: 2, gravity: -1 });
        nova(def.nova);
        break;
      case 'infuse':
        h.infuse = { elem, t: def.dur || 10, poison: def.poison || 0 };
        if (def.atkPct) party.addBuff({ atkPct: def.atkPct }, def.dur || 10, party.cur.key, 'infuse');
        fx.burst(hx, hy + 1.2, hz, { count: 18, color: col, speed: 4, life: 0.6 });
        nova(def.nova);
        break;
      case 'barrage': {
        const n = def.count || 8;
        const dist = def.dist ?? 6;
        const cx = o.target && !def.line ? o.target.x : hx + fwx * dist, cz = o.target && !def.line ? o.target.z : hz + fwz * dist;
        for (let i = 0; i < n; i++) {
          let x, z;
          if (def.line) {
            x = hx + fwx * (dist + i * def.line);
            z = hz + fwz * (dist + i * def.line);
          } else {
            const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (def.area || 5);
            x = cx + Math.cos(a) * r;
            z = cz + Math.sin(a) * r;
          }
          g.combat.zone({ owner: 'player', x, z, r: def.r || 2.2, delay: 0.2 + i * (def.interval || 0.12), mult: def.mult, elem, kind: base.kind, knock: def.knock || 1, poise: 2, stats: st, slow: def.slow });
        }
        if (def.finish) g.combat.zone({ owner: 'player', x: cx, z: cz, r: def.finish.r, delay: 0.35 + n * (def.interval || 0.12), mult: def.finish.mult, elem, kind: base.kind, knock: 5, poise: 4, stats: st });
        break;
      }
      case 'leap': {
        const p = o.target ? { x: o.target.x, z: o.target.z } : this._aim({ dist: def.dist || 6 }, o, def.dist || 6);
        const d = Math.hypot(p.x - hx, p.z - hz), max = def.dist || 8;
        if (d > max) {
          p.x = hx + ((p.x - hx) / d) * max;
          p.z = hz + ((p.z - hz) / d) * max;
        }
        this.effects.push({ type: 'leap', t: 0, dur: 0.45, sx: hx, sz: hz, sy: hy, ex: p.x, ez: p.z, def, o: base, col });
        h.iframes = Math.max(h.iframes, 0.5);
        break;
      }
      case 'vortex': {
        const c = def.at || def.dist ? this._aim(def, o, def.dist || 6) : { x: hx, z: hz };
        const dur = def.dur || 3;
        const handle = fx.field({ x: c.x, y: g.world.heightAt(c.x, c.z), z: c.z }, { r: def.r || 5, color: col, life: dur + 0.2 });
        this.effects.push({ type: 'vortex', def, o: base, t: dur, acc: 0, x: c.x, z: c.z, handle, col });
        break;
      }
      case 'summon': {
        const c = def.at ? this._aim(def, o, 3) : { x: hx + fwx * 1.5, z: hz + fwz * 1.5 };
        const mesh = totemMesh(def.model, col);
        mesh.position.set(c.x, g.world.heightAt(c.x, c.z), c.z);
        g.scene.add(mesh);
        this.effects.push({ type: 'totem', def, o: { ...base, summon: 1 }, t: def.dur || 12, acc: 0, x: c.x, z: c.z, mesh, col });
        if (def.defPct) party.addBuff({ defPct: def.defPct }, def.dur || 12, null, 'totemDef');
        fx.puff(c.x, mesh.position.y + 0.3, c.z, '#c8b8a0', 8, 0.9);
        break;
      }
      case 'chain': {
        let cur = o.target || g.combat.nearestEnemy(hx, hz, 14, yaw);
        if (!cur) {
          fx.burst(hx + fwx * 2, hy + 1.2, hz + fwz * 2, { count: 10, color: col, speed: 5, life: 0.3 });
          break;
        }
        const done = new Set();
        let px = hx, py = hy + 1.3, pz = hz;
        for (let j = 0; j <= (def.jumps || 4) && cur; j++) {
          done.add(cur);
          this._bolt(px, py, pz, cur.x, cur.y + cur.height * 0.5, cur.z, col);
          g.combat.hit(cur, { ...base, mult: def.mult * Math.pow(0.9, j), poise: 1, from: { x: px, z: pz } });
          px = cur.x;
          py = cur.y + cur.height * 0.5;
          pz = cur.z;
          let next = null, bd = def.range || 9;
          for (const e of g.combat.enemiesIn(px, pz, def.range || 9, [])) {
            if (done.has(e)) continue;
            const d = Math.hypot(e.x - px, e.z - pz);
            if (d < bd) {
              bd = d;
              next = e;
            }
          }
          cur = next;
        }
        break;
      }
      case 'zone': {
        const p = this._aim({ ...def, at: def.at || 'target' }, o, 9);
        if (def.lob) {
          // A thrown flask: a short arc of sparks before the burst.
          for (let i = 0; i < 6; i++) {
            const k = i / 6;
            setTimeout(() => fx.trail(hx + (p.x - hx) * k, hy + 1.4 + Math.sin(k * Math.PI) * 2.5, hz + (p.z - hz) * k, col, 0.3), i * 80);
          }
        }
        const delay = def.delay ?? 0.6;
        g.combat.zone({ owner: 'player', x: p.x, z: p.z, r: def.r || 3, delay, mult: def.mult, elem, kind: base.kind, knock: def.knock || 2, poise: 3, stats: st, telegraph: def.telegraph, slow: def.slow, heavy: 1 });
        if (delay > 0.8) fx.pillar(p.x, g.world.heightAt(p.x, p.z), p.z, { color: col, h: 40, r: 0.6, life: delay + 0.3 });
        break;
      }
      case 'buff':
        party.addBuff(def.stats || {}, def.dur || 10, null, def.name || 'buff');
        if (def.poiseImmune) h.poiseImmune = def.dur || 10;
        if (def.beast) h.beastT = def.dur || 10;
        if (def.taunt) for (const e of g.combat.enemiesIn(hx, hz, def.taunt + 6, [])) e.aggro = 1;
        fx.burst(hx, hy + 1, hz, { count: 22, color: col, speed: 4, life: 0.8, rise: 2 });
        fx.ring(hx, hy, hz, { r1: 3, color: col });
        nova(def.nova);
        break;
      case 'blink': {
        const t = o.target || g.combat.nearestEnemy(hx, hz, def.range || 14, yaw);
        fx.puff(hx, hy + 1, hz, '#3a2a4a', 10, 1);
        if (t) {
          const dx = t.x - hx, dz = t.z - hz, l = Math.hypot(dx, dz) || 1;
          const bx = t.x + (dx / l) * (t.radius + 0.9), bz = t.z + (dz / l) * (t.radius + 0.9);
          h.place(bx, bz);
          h.yaw = Math.atan2(t.x - bx, t.z - bz);
          if (def.mult) g.combat.hit(t, { ...base, mult: def.mult, crit: !!def.crit, poise: 3, from: { x: bx, z: bz } });
        } else if (!g.world.isWater(hx + fwx * 6, hz + fwz * 6)) h.place(hx + fwx * 6, hz + fwz * 6);
        h.iframes = Math.max(h.iframes, 0.4);
        fx.puff(h.pos.x, h.pos.y + 1, h.pos.z, '#3a2a4a', 10, 1);
        break;
      }
      case 'stealth':
        h.stealthT = def.dur || 5;
        h.nextMult = def.nextMult || 2;
        fx.puff(hx, hy + 1, hz, '#5a5a6a', 18, 1.6);
        for (const e of g.combat.enemies) if (!e.boss && Math.hypot(e.x - hx, e.z - hz) < 30) e.aggro = 0;
        break;
      case 'mark': {
        const t = o.target || g.combat.nearestEnemy(hx, hz, 18, yaw);
        if (!t) {
          g.ui.toast('No foe to mark.');
          break;
        }
        Object.assign(t.status, { mark: def.dur || 8, markAmp: def.amp || 0.3, markBurst: def.burst || 0.3, markStore: 0 });
        fx.burst(t.x, t.y + t.height + 0.3, t.z, { count: 16, color: col, speed: 3, life: 0.8 });
        break;
      }
      case 'drain': {
        const t = o.target || g.combat.nearestEnemy(hx, hz, def.range || 12, yaw);
        if (!t) {
          g.ui.toast('No foe in reach.');
          break;
        }
        this.effects.push({ type: 'drain', def, o: base, t: def.dur || 2.5, acc: 0, target: t, col });
        break;
      }
      case 'trap':
        for (let i = 0; i < (def.count || 3); i++) {
          const a = yaw + (i - ((def.count || 3) - 1) / 2) * 0.7;
          const x = hx + Math.sin(a) * 3, z = hz + Math.cos(a) * 3;
          const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.12, 8), mat(col, 1.6));
          mesh.position.set(x, g.world.heightAt(x, z) + 0.06, z);
          g.scene.add(mesh);
          this.effects.push({ type: 'trap', def, o: base, t: def.dur || 30, arm: def.arm || 0.8, x, z, mesh, col });
        }
        break;
      case 'minion': {
        const s = g.store.s;
        const rank = s.paths?.[s.path]?.rank || 1;
        const extra = s.path === 'necromancer' && def.what === 'skeleton' ? (rank >= 10 ? 2 : rank >= 5 ? 1 : 0) : 0;
        for (let i = 0; i < (def.count || 1) + extra; i++) {
          const a = yaw + Math.PI + (i - 0.5) * 1.2;
          g.foes.spawnAlly(def.what, hx + Math.sin(a) * 2, hz + Math.cos(a) * 2, { dur: def.dur || 30, stats: st });
        }
        fx.burst(hx, hy + 0.5, hz, { count: 26, color: col, speed: 4, life: 0.8, rise: 1 });
        break;
      }
      default:
        nova({ r: def.r || 3, mult: def.mult || 1 });
    }
    g.sfx.tone(o.burst ? 220 : 440, o.burst ? 0.6 : 0.25, 'triangle', 0.16, o.burst ? 660 : 880);
  }

  // A crackling line of light between two points.
  _bolt(ax, ay, az, bx, by, bz, col) {
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const t = i / n, j = i > 0 && i < n ? 0.35 : 0;
      this.g.fx.trail(ax + (bx - ax) * t + (Math.random() - 0.5) * j, ay + (by - ay) * t + (Math.random() - 0.5) * j, az + (bz - az) * t + (Math.random() - 0.5) * j, col, 0.32);
    }
  }

  update(dt) {
    const g = this.g, h = this.hero, c = g.combat;
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const f = this.effects[i];
      let done = false;
      switch (f.type) {
        case 'dash': {
          f.t += dt;
          const k = Math.min(1, f.t / f.dur);
          const x = f.sx + (f.ex - f.sx) * k, z = f.sz + (f.ez - f.sz) * k;
          if (!g.world.isWater(x, z) || h.mode === 'swim') {
            h.pos.x = x;
            h.pos.z = z;
            h.pos.y = Math.max(h.pos.y - 0.5, g.world.heightAt(x, z));
          }
          g.fx.trail(h.pos.x, h.pos.y + 1, h.pos.z, f.col, 0.5);
          for (const e of c.enemiesIn(h.pos.x, h.pos.z, f.width + 2, [])) {
            if (f.hit.has(e)) continue;
            if (segDist(e.x, e.z, f.sx, f.sz, h.pos.x, h.pos.z).d < f.width / 2 + e.radius) {
              f.hit.add(e);
              c.hit(e, { ...f.o, from: { x: f.sx, z: f.sz } });
            }
          }
          if (k >= 1) {
            done = true;
            if (f.wave) {
              this.area(h.pos.x, h.pos.z, 3.5, { ...f.o, mult: f.o.mult * 0.6, knock: 3 });
              g.fx.ring(h.pos.x, h.pos.y, h.pos.z, { r1: 3.5, color: f.col });
            }
          }
          break;
        }
        case 'leap': {
          f.t += dt;
          const k = Math.min(1, f.t / f.dur);
          h.pos.x = f.sx + (f.ex - f.sx) * k;
          h.pos.z = f.sz + (f.ez - f.sz) * k;
          h.pos.y = Math.max(g.world.heightAt(h.pos.x, h.pos.z), f.sy + (g.world.heightAt(f.ex, f.ez) - f.sy) * k + Math.sin(k * Math.PI) * 3);
          h.mode = 'ground';
          if (k >= 1) {
            this.area(f.ex, f.ez, f.def.r || 4, { ...f.o, mult: f.def.mult, knock: 5, poise: 4, heavy: 1 });
            g.fx.ring(f.ex, h.pos.y, f.ez, { r1: f.def.r || 4, color: f.col });
            g.fx.burst(f.ex, h.pos.y + 0.6, f.ez, { count: 26, color: f.col, speed: 8, life: 0.6 });
            g.cam.shake(0.16, 0.25);
            g.sfx.slam();
            done = true;
          }
          break;
        }
        case 'field': {
          f.t -= dt;
          f.acc += dt;
          if (f.def.follow) {
            f.x = h.pos.x;
            f.z = h.pos.z;
          } else if (f.travel) {
            f.x += f.travel.x * dt;
            f.z += f.travel.z * dt;
            f.handle.moved = 1;
            f.handle.x = f.x;
            f.handle.z = f.z;
          }
          if (f.def.pull) for (const e of c.enemiesIn(f.x, f.z, (f.def.r || 4) + 2, [])) if (!e.boss) e.pull?.(f.x, f.z, f.def.pull * dt);
          const tick = f.def.tick || 1;
          if (f.acc >= tick) {
            f.acc -= tick;
            const n = f.def.mult ? this.area(f.x, f.z, f.def.r || 4, { ...f.o, mult: f.def.mult, poise: 1, lifesteal: f.def.drain || 0, slow: f.def.slow, slowDur: 2 }) : 0;
            if (f.def.heal) {
              const hd = Math.hypot(h.pos.x - f.x, h.pos.z - f.z);
              if (f.def.follow || hd < (f.def.r || 4) + 0.5) g.party.heal(f.def.heal, true, f.o.stats.heal);
            }
            if (n) g.fx.burst(f.x, g.world.heightAt(f.x, f.z) + 0.6, f.z, { count: 8, color: f.col, speed: 3, life: 0.5 });
          }
          done = f.t <= 0;
          if (done) f.handle.done = true;
          break;
        }
        case 'vortex': {
          f.t -= dt;
          f.acc += dt;
          const r = f.def.r || 5;
          for (const e of c.enemiesIn(f.x, f.z, r + 1.5, [])) if (!e.boss) e.pull?.(f.x, f.z, (f.def.pull || 6) * dt);
          if (Math.random() < dt * 30) {
            const a = Math.random() * 6.28, rr = r * Math.random();
            g.fx.trail(f.x + Math.cos(a) * rr, g.world.heightAt(f.x, f.z) + 0.5 + Math.random() * 2, f.z + Math.sin(a) * rr, f.col, 0.35);
          }
          const tick = f.def.tick || 0.4;
          if (f.acc >= tick) {
            f.acc -= tick;
            this.area(f.x, f.z, r, { ...f.o, mult: f.def.mult, poise: 1 });
          }
          if (f.t <= 0) {
            done = true;
            f.handle.done = true;
            if (f.def.finish) {
              this.area(f.x, f.z, f.def.finish.r, { ...f.o, mult: f.def.finish.mult, knock: f.def.finish.knock || 4, poise: 4 });
              g.fx.ring(f.x, g.world.heightAt(f.x, f.z), f.z, { r1: f.def.finish.r, color: f.col });
            }
          }
          break;
        }
        case 'totem': {
          f.t -= dt;
          f.acc += dt;
          const sp = f.mesh.userData.spin;
          if (sp && f.def.model !== 'turret') sp.rotation.y += dt * 3;
          const interval = f.def.interval || 1;
          if (f.acc >= interval) {
            f.acc -= interval;
            const y = f.mesh.position.y + 1;
            if (f.def.pulse) {
              if (this.area(f.x, f.z, f.def.range || 5, { ...f.o, mult: f.def.mult, poise: 1 })) g.fx.ring(f.x, f.mesh.position.y, f.z, { r1: f.def.range || 5, color: f.col, life: 0.35 });
              if (f.def.heal) g.party.heal(f.def.heal, true, f.o.stats.heal);
            } else {
              const e = c.nearestEnemy(f.x, f.z, f.def.range || 12);
              if (e) {
                if (sp && f.def.model === 'turret') sp.rotation.y = Math.atan2(e.x - f.x, e.z - f.z);
                c.shoot({ owner: 'player', x: f.x, y, z: f.z, dx: e.x - f.x, dy: e.y + e.height * 0.5 - y, dz: e.z - f.z, speed: 26, kind: f.def.proj || 'bolt', mult: f.def.mult, elem: f.o.elem, hitKind: f.o.kind, stats: f.o.stats, home: 3, target: e, summon: 1, color: f.col, life: 1.5 });
              }
            }
          }
          if (f.t <= 0) {
            done = true;
            g.scene.remove(f.mesh);
            f.mesh.traverse((m) => m.geometry?.dispose());
            g.fx.puff(f.x, f.mesh.position.y + 0.5, f.z, '#c8b8a0', 8, 0.8);
          }
          break;
        }
        case 'drain': {
          f.t -= dt;
          f.acc += dt;
          const e = f.target;
          if (!e.alive || Math.hypot(e.x - h.pos.x, e.z - h.pos.z) > (f.def.range || 12) * 1.4) {
            done = true;
            break;
          }
          if (Math.random() < dt * 25) this._bolt(e.x, e.y + e.height * 0.5, e.z, h.pos.x, h.pos.y + 1.2, h.pos.z, f.col);
          const tick = f.def.tick || 0.25;
          if (f.acc >= tick) {
            f.acc -= tick;
            c.hit(e, { ...f.o, mult: f.def.mult, poise: 0, lifesteal: f.def.heal || 0.3 });
          }
          done = f.t <= 0;
          break;
        }
        case 'trap': {
          f.t -= dt;
          f.arm -= dt;
          f.mesh.rotation.y += dt;
          if (f.arm <= 0 && c.enemiesIn(f.x, f.z, 1.6, []).length) {
            c.zone({ owner: 'player', x: f.x, z: f.z, r: f.def.r || 3, delay: 0, mult: f.def.mult, elem: f.o.elem, kind: f.o.kind, knock: 4, poise: 3, stats: f.o.stats, slow: f.def.slow });
            f.t = 0;
          }
          if (f.t <= 0) {
            done = true;
            g.scene.remove(f.mesh);
            f.mesh.geometry.dispose();
          }
          break;
        }
      }
      if (done) this.effects.splice(i, 1);
    }
  }

  clear() {
    for (const f of this.effects) {
      if (f.mesh) this.g.scene.remove(f.mesh);
      if (f.handle) f.handle.done = true;
    }
    this.effects.length = 0;
  }
}
