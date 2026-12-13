// Spoils: experience, marks and drops from the fallen, the things that grow and
// glitter in the wild, and chests in ruins and cleared camps.
import * as THREE from 'three';
import { ITEMS, GATHER, rollRelic } from '../data/items.js';
import { WEAPONS } from '../data/weapons.js';
import { REGIONS } from '../data/regions.js';
import { FAMILIARS } from '../data/magic.js';
import { hash2 } from '../core/rng.js';
import { TAU } from '../core/mathx.js';

const CELL = 36;
const KIND_COLOR = { material: '#c8b8a0', food: '#e8a040', potion: '#e04050', quest: '#ffd860', bomb: '#ff7a3a', oil: '#a07aff', gadget: '#7ad8ff', rune: '#c88aff' };

export class Loot {
  constructor(g) {
    this.g = g;
    this.drops = [];
    this.nodes = new Map(); // cell key -> node | null
    this.chests = [];
    this._near = [];
    this._t = 0;
    this.geo = {
      coin: (new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10).rotateX(Math.PI / 2)),
      item: (new THREE.OctahedronGeometry(0.17, 0)),
      relic: (new THREE.IcosahedronGeometry(0.2, 0)),
      weapon: (new THREE.BoxGeometry(0.08, 0.7, 0.08)),
      berry: (new THREE.IcosahedronGeometry(0.09, 0)),
      bush: (new THREE.IcosahedronGeometry(0.42, 0)),
      rock: (new THREE.DodecahedronGeometry(0.45, 0)),
      crystal: (new THREE.OctahedronGeometry(0.16, 0).scale(0.7, 1.6, 0.7)),
      stem: (new THREE.CylinderGeometry(0.05, 0.07, 0.25, 6)),
      cap: (new THREE.SphereGeometry(0.17, 8, 5, 0, TAU, 0, Math.PI / 2)),
      chest: (new THREE.BoxGeometry(0.9, 0.55, 0.6)),
      lid: (new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)),
    };
    this.mats = new Map();
    this._buildChests();
  }
  mat(color, glow = 0.6, metal = 0.1) {
    const k = `${color}|${glow}|${metal}`;
    let m = this.mats.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: metal, emissive: color, emissiveIntensity: glow, flatShading: true });
      this.mats.set(k, m);
    }
    return m;
  }
  get s() {
    return this.g.store.s;
  }
  // Familiar perks.
  perk(name) {
    const f = this.s.familiar && FAMILIARS[this.s.familiar];
    return f?.passive?.[name] || 0;
  }

  // ---- the fallen ------------------------------------------------------------------
  kill(f) {
    const g = this.g, s = this.s, def = f.def;
    if (f.friendly || f.ally) return;
    s.kills[f.key] = (s.kills[f.key] || 0) + 1;
    const minor = !!f.summoner; // summoned by another foe: little reward
    const lv = f.level || 1;
    const mul = f.boss ? 1 : f.elite ? 2.2 : 1;
    const xp = Math.round((def.xp || 6) * (1 + 0.1 * (lv - 1)) * mul * (minor ? 0.25 : 1));
    if (xp > 0) g.levelUps?.(g.store.giveXp(xp));
    const rank = g.store.pathXp(Math.max(1, Math.round(xp * 0.6)));
    if (rank) g.ui.banner(`Path rank ${rank}`, 'hero');
    if (minor) return;
    const luck = 1 + this.perk('luck');
    const rng = Math.random;
    if (def.marks) {
      const [a, b] = def.marks;
      const m = Math.round((a + rng() * (b - a)) * (1 + 0.06 * (lv - 1)) * mul);
      const coins = Math.min(6, Math.ceil(m / 8));
      for (let i = 0; i < coins; i++) this.drop(f, { marks: Math.ceil(m / coins) });
    }
    for (const d of def.drops || []) {
      if (d[0] === 'relic') {
        if (rng() < d[1] * luck) {
          const tier = Math.max(1, Math.min(5, Math.ceil(lv / 10) + (f.boss ? 1 : 0)));
          this.drop(f, { relic: rollRelic(rng, tier, d[2] || null) });
        }
      } else if (d[0] === 'weapon') {
        const id = d[2];
        if (WEAPONS[id] && rng() < d[1] && !s.weapons.some((w) => w.id === id)) this.drop(f, { weapon: id, level: Math.max(1, Math.floor(lv / 2)) });
      } else if (ITEMS[d[0]] && rng() < Math.min(1, d[1] * luck)) {
        const n = d[2] + Math.floor(rng() * (d[3] - d[2] + 1));
        if (n > 0) this.drop(f, { item: d[0], n });
      }
    }
  }
  // Something pops out of a fallen foe or an opened chest and flies to the hero.
  drop(at, o) {
    let mesh;
    if (o.marks) mesh = new THREE.Mesh(this.geo.coin, this.mat('#ffd24a', 0.5, 0.7));
    else if (o.relic) mesh = new THREE.Mesh(this.geo.relic, this.mat(['', '#9aa', '#7ad07a', '#5aa8ff', '#c07aff', '#ffb040'][o.relic.rarity] || '#fff', 0.9, 0.4));
    else if (o.weapon) mesh = new THREE.Mesh(this.geo.weapon, this.mat('#ffd860', 1, 0.6));
    else {
      const it = ITEMS[o.item];
      mesh = new THREE.Mesh(this.geo.item, this.mat(GATHER[o.item]?.color || KIND_COLOR[it.kind] || '#ddd', 0.7));
    }
    const a = Math.random() * TAU, sp = 1.2 + Math.random() * 2.2;
    const y = (at.y ?? this.g.world.heightAt(at.x, at.z)) + 1;
    mesh.position.set(at.x, y, at.z);
    this.g.scene.add(mesh);
    this.drops.push({ ...o, mesh, x: at.x, y, z: at.z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 5 + Math.random() * 2, t: 0 });
  }
  _collect(d) {
    const g = this.g, st = g.store;
    if (d.marks) {
      st.earn(d.marks);
      g.sfx.coin();
      g.fx.text(d.x, d.y + 0.4, d.z, `+${d.marks}`, 'coin', '#ffd24a');
    } else if (d.relic) {
      st.addRelic(d.relic);
      g.ui.toast(`Relic found (${'★'.repeat(d.relic.rarity)})`, 'reward');
      g.sfx.coin();
    } else if (d.weapon) {
      st.addWeapon(d.weapon, d.level);
      g.ui.banner(`Weapon: ${WEAPONS[d.weapon].name}`, 'reward');
      g.sfx.fanfare();
    } else {
      st.give(d.item, d.n);
      g.ui.pickup?.(d.item, d.n);
    }
  }
  _updateDrops(dt) {
    const g = this.g, h = g.hero.pos, w = g.world;
    const magnet = 4.5 + this.perk('magnet');
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.t += dt;
      const dx = h.x - d.x, dy = h.y + 1 - d.y, dz = h.z - d.z, dist = Math.hypot(dx, dy, dz);
      if (d.t > 0.6 && (dist < magnet || d.t > 25 || dist > 80)) {
        // Fly to the hero.
        const k = Math.min(1, dt * (8 + d.t * 4));
        d.x += dx * k;
        d.y += dy * k;
        d.z += dz * k;
        if (dist < 0.8 || d.t > 27 || dist > 80) {
          this._collect(d);
          g.scene.remove(d.mesh);
          this.drops.splice(i, 1);
          continue;
        }
      } else {
        d.vy -= 18 * dt;
        d.x += d.vx * dt;
        d.z += d.vz * dt;
        d.y += d.vy * dt;
        const gy = w.surfaceAt(d.x, d.z) + 0.25;
        if (d.y < gy) {
          d.y = gy;
          d.vy = Math.abs(d.vy) > 2 ? -d.vy * 0.35 : 0;
          d.vx *= 0.6;
          d.vz *= 0.6;
        }
      }
      d.mesh.position.set(d.x, d.y + Math.sin(d.t * 4) * 0.05, d.z);
      d.mesh.rotation.y += dt * 3;
    }
  }

  // ---- things that grow ------------------------------------------------------------
  // What, if anything, grows in a cell. Deterministic, so it is always the same place.
  _cell(cx, cz) {
    const key = `${cx},${cz}`;
    if (this.nodes.has(key)) return this.nodes.get(key);
    const w = this.g.world;
    let node = null;
    const r = hash2(cx, cz, 913);
    if (r < 0.42) {
      const x = (cx + 0.15 + hash2(cx, cz, 17) * 0.7) * CELL, z = (cz + 0.15 + hash2(cx, cz, 29) * 0.7) * CELL;
      node = this._pick(x, z, hash2(cx, cz, 53));
      if (node) node.key = `g${key}`;
    }
    this.nodes.set(key, node);
    return node;
  }
  _pick(x, z, roll) {
    const w = this.g.world;
    if (!w.inBounds(x, z) || w.depthAt(x, z) > 0.05) return null;
    if (w.nearestSettlement(x, z).dist < 12 || w.roadAt(x, z) > 0.3) return null;
    const region = REGIONS[w.regionAt(x, z)].key;
    const slope = w.slopeAt(x, z), forest = w.forestAt(x, z), h = w.heightAt(x, z);
    let wet = false;
    for (let k = 0; k < 6 && !wet; k++) {
      const a = (k / 6) * TAU;
      if (w.depthAt(x + Math.cos(a) * 7, z + Math.sin(a) * 7) > 0.3) wet = true;
    }
    const rocky = slope > 0.42 || h > 150;
    const fits = (where) => {
      if (where === 'any') return slope < 0.7;
      if (where === 'water') return wet;
      if (where === 'rock') return rocky && slope < 1.1;
      if (where === 'forest') return forest > 0.4 && slope < 0.6;
      if (where === 'tree') return forest > 0.15 && forest < 0.65 && slope < 0.4;
      if (where === 'open') return forest < 0.3 && slope < 0.35 && !wet;
      return false;
    };
    const opts = [];
    let total = 0;
    for (const [id, gdef] of Object.entries(GATHER)) {
      if (!gdef.regions.includes(region) || !fits(gdef.where)) continue;
      opts.push([id, gdef.weight]);
      total += gdef.weight;
    }
    if (!opts.length) return null;
    let t = roll * total;
    let id = opts[0][0];
    for (const [k, wt] of opts) if ((t -= wt) <= 0) {
      id = k;
      break;
    }
    return { item: id, x, z, y: h, mesh: null };
  }
  _nodeMesh(n) {
    const gdef = GATHER[n.item], grp = new THREE.Group();
    const c = gdef.color;
    if (gdef.where === 'rock' || n.item.endsWith('_ore') || n.item.endsWith('dust')) {
      const rock = new THREE.Mesh(this.geo.rock, this.mat('#6a645c', 0, 0));
      rock.scale.set(1.2, 0.7, 1);
      grp.add(rock);
      for (let i = 0; i < 3; i++) {
        const cr = new THREE.Mesh(this.geo.crystal, this.mat(c, 0.5, 0.5));
        cr.position.set(Math.cos(i * 2.1) * 0.25, 0.3, Math.sin(i * 2.1) * 0.25);
        cr.rotation.set(Math.cos(i) * 0.4, i, Math.sin(i) * 0.4);
        grp.add(cr);
      }
    } else if (n.item.includes('mushroom')) {
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(this.geo.stem, this.mat('#e8dcc8', 0, 0));
        const cap = new THREE.Mesh(this.geo.cap, this.mat(c, 0.3, 0));
        const px = Math.cos(i * 2.3) * 0.2, pz = Math.sin(i * 2.3) * 0.2, s = 0.8 + i * 0.2;
        st.position.set(px, 0.12 * s, pz);
        cap.position.set(px, 0.24 * s, pz);
        st.scale.setScalar(s);
        cap.scale.setScalar(s);
        grp.add(st, cap);
      }
    } else {
      const bush = new THREE.Mesh(this.geo.bush, this.mat(n.item === 'snowberry' ? '#d8e4e8' : '#3f6a32', 0, 0));
      bush.scale.set(1, 0.7, 1);
      bush.position.y = 0.25;
      grp.add(bush);
      for (let i = 0; i < 6; i++) {
        const b = new THREE.Mesh(this.geo.berry, this.mat(c, 0.45, 0));
        const a = i * 1.7;
        b.position.set(Math.cos(a) * 0.36, 0.22 + (i % 3) * 0.12, Math.sin(a) * 0.36);
        grp.add(b);
      }
    }
    grp.position.set(n.x, n.y, n.z);
    grp.rotation.y = hash2(n.x, n.z, 3) * TAU;
    return grp;
  }
  _grown(n) {
    const day = this.s.gathered[n.key];
    return day === undefined || this.g.clock.day - day >= 2;
  }
  _updateNodes() {
    const g = this.g, h = g.hero.pos;
    const R = 80, cx0 = Math.floor((h.x - R) / CELL), cx1 = Math.floor((h.x + R) / CELL);
    const cz0 = Math.floor((h.z - R) / CELL), cz1 = Math.floor((h.z + R) / CELL);
    const live = new Set();
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      const n = this._cell(cx, cz);
      if (!n) continue;
      const d = Math.hypot(n.x - h.x, n.z - h.z);
      if (d > R || !this._grown(n)) continue;
      live.add(n);
      if (!n.mesh) {
        n.mesh = this._nodeMesh(n);
        g.scene.add(n.mesh);
      }
    }
    for (const n of this._near) if (!live.has(n) && n.mesh) {
      g.scene.remove(n.mesh);
      n.mesh = null;
    }
    this._near = [...live];
  }

  // ---- chests ------------------------------------------------------------------------
  _buildChests() {
    for (const p of this.g.world.plan.pois) {
      if (p.kind !== 'ruin' && p.kind !== 'camp') continue;
      const a = hash2(p.x, p.z, 5) * TAU;
      const x = p.x + Math.cos(a) * 4, z = p.z + Math.sin(a) * 4;
      this.chests.push({ key: `c-${p.key}`, poi: p, kind: p.kind, x, z, y: 0, rot: a, mesh: null, level: 1 });
    }
  }
  // Ruin chests refill each week; camp chests appear when the camp is cleared.
  _ready(c) {
    const s = this.s, day = this.g.clock.day, opened = s.opened[c.key];
    if (c.kind === 'camp') {
      const cl = s.cleared[c.poi.key];
      return cl !== undefined && day - cl < 3 && (opened === undefined || opened < cl);
    }
    return opened === undefined || day - opened >= 7;
  }
  _chestMesh(c) {
    const grp = new THREE.Group();
    const wood = this.mat(c.kind === 'ruin' ? '#5a4a3a' : '#7a5232', 0, 0), metal = this.mat('#d8b440', 0.25, 0.8);
    const box = new THREE.Mesh(this.geo.chest, wood);
    box.position.y = 0.28;
    const lid = new THREE.Mesh(this.geo.lid, wood);
    lid.position.y = 0.55;
    lid.scale.set(1, 1, 0.66);
    const band = new THREE.Mesh(this.geo.chest, metal);
    band.scale.set(0.12, 1.05, 1.05);
    band.position.y = 0.28;
    grp.add(box, lid, band);
    c.y = this.g.world.heightAt(c.x, c.z);
    grp.position.set(c.x, c.y, c.z);
    grp.rotation.y = c.rot;
    return grp;
  }
  open(c) {
    const g = this.g, s = this.s, lv = REGIONS[c.poi.region]?.levels || [1, 7];
    const level = Math.round((lv[0] + lv[1]) / 2);
    s.opened[c.key] = g.clock.day;
    const rng = Math.random, luck = 1 + this.perk('luck');
    const at = { x: c.x, y: c.y + 0.6, z: c.z };
    const marks = Math.round((20 + level * 6) * (c.kind === 'ruin' ? 1.5 : 1) * (0.8 + rng() * 0.4));
    for (let i = 0; i < 4; i++) this.drop(at, { marks: Math.ceil(marks / 4) });
    // Region materials and a chance of something better.
    const region = REGIONS[c.poi.region].key;
    const pool = Object.keys(GATHER).filter((k) => GATHER[k].regions.includes(region));
    for (let i = 0; i < 2; i++) if (pool.length) this.drop(at, { item: pool[Math.floor(rng() * pool.length)], n: 1 + Math.floor(rng() * 3) });
    if (rng() < 0.5) this.drop(at, { item: level > 20 ? 'hi_potion' : 'potion', n: 1 });
    if (rng() < (c.kind === 'ruin' ? 0.45 : 0.25) * luck) this.drop(at, { relic: rollRelic(rng, Math.max(1, Math.min(5, Math.ceil(level / 10))), null) });
    if (c.mesh) {
      g.scene.remove(c.mesh);
      c.mesh = null;
    }
    g.fx.burst(c.x, c.y + 0.6, c.z, { count: 24, color: '#ffd860', speed: 3, life: 0.8, glow: 1 });
    g.sfx.coin();
    g.ui.toast(c.kind === 'ruin' ? 'Old treasure' : 'Camp spoils');
  }
  _updateChests() {
    const h = this.g.hero.pos;
    for (const c of this.chests) {
      const d = Math.hypot(c.x - h.x, c.z - h.z);
      const show = d < 90 && this._ready(c);
      if (show && !c.mesh) {
        c.mesh = this._chestMesh(c);
        this.g.scene.add(c.mesh);
      } else if (!show && c.mesh) {
        this.g.scene.remove(c.mesh);
        c.mesh = null;
      }
    }
  }
  // Chests the hearth owl points out on the map.
  revealed() {
    const r = this.perk('reveal'), h = this.g.hero.pos;
    if (!r) return [];
    return this.chests.filter((c) => this._ready(c) && Math.hypot(c.x - h.x, c.z - h.z) < r);
  }

  // ---- interaction -----------------------------------------------------------------
  // The nearest thing to pick or open, for the interact prompt.
  nearest(x, z, r = 2.4) {
    let best = null, bd = r;
    for (const n of this._near) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bd && this._grown(n)) {
        bd = d;
        best = { kind: 'gather', node: n, label: `Gather ${ITEMS[n.item].name}` };
      }
    }
    for (const c of this.chests) {
      if (!c.mesh) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < bd) {
        bd = d;
        best = { kind: 'chest', chest: c, label: 'Open chest' };
      }
    }
    return best;
  }
  use(t) {
    const g = this.g;
    if (t.kind === 'chest') return this.open(t.chest);
    const n = t.node;
    this.s.gathered[n.key] = g.clock.day;
    const extra = Math.random() < 0.3 + this.perk('luck') ? 1 : 0;
    g.store.give(n.item, 1 + extra);
    g.ui.pickup?.(n.item, 1 + extra);
    g.fx.puff(n.x, n.y + 0.4, n.z, GATHER[n.item].color, 8, 0.25);
    g.sfx.ui();
    if (n.mesh) {
      g.scene.remove(n.mesh);
      n.mesh = null;
    }
  }

  update(dt) {
    this._updateDrops(dt);
    this._t -= dt;
    if (this._t > 0) return;
    this._t = 0.4;
    this._updateNodes();
    this._updateChests();
  }
  clear() {
    for (const d of this.drops) this.g.scene.remove(d.mesh);
    this.drops.length = 0;
  }
}
