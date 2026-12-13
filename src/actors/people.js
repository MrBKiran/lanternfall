// The people of Aurelan: every named NPC standing at their place in town, and
// ordinary townsfolk who stroll the plazas by day. Bodies are built only near
// the hero and let go again when far away.
import { buildHumanoid, buildWeapon, CULTURE_WEAR, SPECIES, HAIR } from './rig.js';
import { NPCS, CHATTER } from '../data/npcs.js';
import { HEROES } from '../data/heroes.js';
import { SETTLEMENTS } from '../data/geography.js';
import { mulberry32, hashStr } from '../core/rng.js';
import { damp, dampAngle, wrapAngle, TAU } from '../core/mathx.js';

const BUILDINGS = new Set(['keep', 'temple', 'guild', 'merchant', 'inn', 'smith', 'bank']);
const STYLE = Object.fromEntries(SETTLEMENTS.map((s) => [s.key, s.style || s.region]));
// Who lives where, by settlement style or region: [species, weight].
const FOLK = {
  vale: [['human', 8], ['vulpkin', 1], ['dvergr', 1], ['satyr', 0.5]],
  aldmark: [['human', 9], ['dvergr', 1], ['aelfar', 0.6], ['taurkin', 0.4]],
  saltreach: [['human', 7], ['merrow', 2], ['kestrin', 1]],
  skaldheim: [['human', 7], ['dvergr', 2], ['wolfkin', 1]],
  velesk: [['human', 8], ['wolfkin', 1], ['aelfar', 1]],
  kiyoshu: [['human', 8], ['vulpkin', 2], ['kestrin', 1]],
  qadir: [['human', 6], ['felari', 2], ['drakari', 1], ['taurkin', 1]],
  suvarna: [['human', 7], ['taurkin', 2], ['felari', 1]],
  gloam: [['human', 1]],
  arcane: [['human', 4], ['aelfar', 2], ['dvergr', 1], ['vulpkin', 1], ['kestrin', 1], ['fiend', 0.6], ['drakari', 0.6]],
  dwarven: [['dvergr', 9], ['human', 1]],
  elven: [['aelfar', 9], ['human', 1]],
  orc: [['orc', 6], ['goblin', 3], ['human', 0.5]],
  merfolk: [['merrow', 9], ['human', 1]],
  nocturne: [['nightborn', 5], ['human', 4]],
  celestial: [['lumen', 7], ['human', 2]],
  fae: [['fae', 5], ['satyr', 3]],
};
const REGION_OF = Object.fromEntries(SETTLEMENTS.map((s) => [s.key, s.region]));
const WEAR_STYLE = { arcane: 'aldmark', dwarven: 'skaldheim', elven: 'velesk', orc: 'skaldheim', merfolk: 'saltreach', nocturne: 'velesk', celestial: 'kiyoshu', fae: 'vale' };

function pickW(list, rng) {
  let t = 0;
  for (const [, w] of list) t += w;
  let r = rng() * t;
  for (const [k, w] of list) if ((r -= w) <= 0) return k;
  return list[0][0];
}

// A plausible townsperson's look for a settlement.
function folkLook(town, rng) {
  const style = STYLE[town] || 'vale';
  const species = pickW(FOLK[style] || FOLK[REGION_OF[town]] || FOLK.vale, rng);
  const sp = SPECIES[species];
  const wears = CULTURE_WEAR[WEAR_STYLE[style] || REGION_OF[town]] || CULTURE_WEAR.vale;
  const fem = rng() < 0.5 ? 1 : 0;
  const child = species !== 'fae' && species !== 'giant' && rng() < 0.12 ? 1 : 0;
  const styles = fem ? ['long', 'bun', 'braids', 'pony'] : ['short', 'short', 'spiky', 'bald', 'pony'];
  return {
    species, fem, child,
    skin: sp.skins[Math.floor(rng() * sp.skins.length)],
    hair: HAIR[Math.floor(rng() * HAIR.length)],
    hairStyle: styles[Math.floor(rng() * styles.length)],
    beard: !fem && !child && rng() < 0.3 ? 1 : 0,
    outfit: fem && rng() < 0.6 ? 'dress' : ['tunic', 'tunic', 'coat', 'apron', 'robe'][Math.floor(rng() * 5)],
    wear: wears[Math.floor(rng() * wears.length)],
    hat: rng() < 0.15 ? ['straw', 'hood', 'wrap'][Math.floor(rng() * 3)] : undefined,
  };
}

export class Person {
  constructor(people, o) {
    this.people = people;
    this.g = people.g;
    Object.assign(this, o);
    this.y = this.g.world.heightAt(this.x, this.z);
    if (this.deckY !== undefined) this.y = Math.max(this.y, this.deckY);
    this.home = { x: this.x, z: this.z, yaw: this.yaw };
    this.rig = null;
    this.talking = false;
    this.lookT = 0;
    this.walkT = 0;
    this.tx = this.x;
    this.tz = this.z;
    this.height = 1.8;
    this.radius = 0.4;
    this.speed = 0;
  }
  get present() {
    const d = this.def, f = this.g.store.s.flags;
    if (!d) return this.people.daylight || this.indoorsOk;
    if (d.hidden && !f[d.hidden]) return false;
    if (d.gone && f[d.gone]) return false;
    if (d.hero && this.g.store.unlocked(d.hero)) return false;
    return true;
  }
  _build() {
    const look = this.look;
    this.rig = buildHumanoid({ ...look });
    this.height = this.rig.height;
    this.radius = 0.4 * (this.rig.scale || 1);
    const role = this.def?.role;
    const prop = role === 'smith' ? 'hammer' : role === 'guard' ? 'spear' : role === 'keeper' ? 'lantern' : null;
    if (prop) {
      const m = buildWeapon(prop === 'hammer' ? 'tool' : prop, {});
      if (m) this.rig.hold(prop === 'lantern' ? 'lHand' : 'rHand', m);
    }
    this.g.scene.add(this.rig.obj);
  }
  _drop() {
    if (!this.rig) return;
    this.rig.dispose();
    this.rig = null;
  }
  update(dt, P, far) {
    const d = Math.hypot(P.x - this.x, P.z - this.z);
    this.dist = d;
    const show = d < far && this.present;
    if (!show) {
      if (this.rig && d > far + 20) this._drop();
      if (this.rig) this.rig.obj.visible = false;
      return;
    }
    if (!this.rig) this._build();
    this.rig.obj.visible = true;
    const a = this.rig.a;
    // Townsfolk stroll between points on the plaza.
    if (!this.def && !this.talking) {
      this.walkT -= dt;
      if (this.walkT <= 0) {
        const rng = Math.random;
        const pl = this.plaza;
        if (rng() < 0.45) {
          this.tx = this.x;
          this.tz = this.z;
          this.walkT = 4 + rng() * 6;
        } else {
          const an = rng() * TAU, r = pl.r * (0.3 + rng() * 0.8);
          this.tx = pl.x + Math.cos(an) * r;
          this.tz = pl.z + Math.sin(an) * r;
          this.walkT = 8 + rng() * 8;
        }
      }
      const dx = this.tx - this.x, dz = this.tz - this.z, l = Math.hypot(dx, dz);
      const want = l > 0.4 ? 1.25 : 0;
      this.speed = damp(this.speed, want, 5, dt);
      if (l > 0.4) {
        this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 5, dt);
        const nx = this.x + Math.sin(this.yaw) * this.speed * dt, nz = this.z + Math.cos(this.yaw) * this.speed * dt;
        if (this.g.world.depthAt(nx, nz) < 0.2) {
          this.x = nx;
          this.z = nz;
          this.g.towns.colliders.resolve(this, 0.35, this.y, 1.7);
        } else this.walkT = 0;
      }
      this.y = damp(this.y, this.g.world.heightAt(this.x, this.z), 12, dt);
    } else {
      this.speed = 0;
      // Turn to the hero when spoken to; otherwise drift back to facing out.
      const want = this.talking ? Math.atan2(P.x - this.x, P.z - this.z) : this.home.yaw;
      this.yaw = dampAngle(this.yaw, want, this.talking ? 6 : 2, dt);
    }
    // Glance at the hero passing by.
    let look = 0;
    if (d < 6) look = Math.max(-1, Math.min(1, wrapAngle(Math.atan2(P.x - this.x, P.z - this.z) - this.yaw)));
    a.look = damp(a.look, look, 4, dt);
    a.speed = this.speed;
    a.talk = this.talking ? 1 : 0;
    a.work = this.def?.role === 'smith' && !this.talking ? 1 : 0;
    a.lantern = this.g.clock.night && this.def?.role !== 'smith' && this.def?.role !== 'guard' ? 1 : 0;
    if (d < far * 0.6 || this.talking) this.rig.update(dt);
    this.rig.obj.position.set(this.x, this.y, this.z);
    this.rig.obj.rotation.y = this.yaw;
  }
  // A line of small talk.
  chatter() {
    const lines = this.def?.lines?.length ? this.def.lines : CHATTER[STYLE[this.town]] || CHATTER[REGION_OF[this.town]] || CHATTER.vale;
    return lines[Math.floor(Math.random() * lines.length)];
  }
}

export class People {
  constructor(g) {
    this.g = g;
    this.named = [];
    this.folk = [];
    this.byKey = {};
    this.daylight = true;
    const used = {};
    const T = g.towns.spots;
    for (const def of Object.values(NPCS)) {
      const sp = T[def.town];
      if (!sp) continue;
      const k = `${def.town}:${def.spot}`;
      const idx = (used[k] = (used[k] ?? -1) + 1);
      const rng = mulberry32(hashStr(def.key));
      const pos = this._spot(sp, def.spot, idx, rng);
      const look = def.look || (def.hero && HEROES[def.hero]?.look) || folkLook(def.town, rng);
      const p = new Person(this, { key: def.key, def, name: def.name, town: def.town, look, ...pos });
      this.named.push(p);
      this.byKey[def.key] = p;
    }
    // Townsfolk: a few per settlement, more in the great cities.
    const q = g.R.quality.key;
    const per = { capital: 7, town: 5, village: 4, hamlet: 2, academy: 6, hold: 5, stronghold: 5, castle: 3, sanctuary: 4, glade: 3, temple: 2, outpost: 3, fort: 2 };
    for (const s of g.world.plan.settlements) {
      const sp = T[s.key];
      if (!sp || s.kind === 'citadel' || s.kind === 'camp') continue;
      const n = Math.round((per[s.kind] ?? 3) * (q === 'low' ? 0.6 : q === 'high' ? 1.3 : 1));
      const rng = mulberry32(hashStr(`folk-${s.key}`));
      for (let i = 0; i < n; i++) {
        const an = rng() * TAU, r = sp.plaza.r * (0.3 + rng() * 0.7);
        const x = sp.plaza.x + Math.cos(an) * r, z = sp.plaza.z + Math.sin(an) * r;
        const look = folkLook(s.key, rng);
        const p = new Person(this, { key: `folk-${s.key}-${i}`, def: null, name: look.child ? 'Child' : 'Townsperson', town: s.key, look, x, z, yaw: rng() * TAU, plaza: sp.plaza, indoorsOk: i === 0 });
        p.walkT = rng() * 5;
        this.folk.push(p);
      }
    }
  }

  // Where someone stands for a spot name in a town.
  _spot(sp, name, idx, rng) {
    const out = (x, z, yaw, extra = {}) => ({ x, z, yaw, ...extra });
    const plaza = () => {
      const an = rng() * TAU, r = sp.plaza.r * (0.35 + rng() * 0.4);
      const x = sp.plaza.x + Math.cos(an) * r, z = sp.plaza.z + Math.sin(an) * r;
      return out(x, z, Math.atan2(sp.plaza.x - x, sp.plaza.z - z));
    };
    if (BUILDINGS.has(name) && sp[name]?.door) {
      const d = sp[name].door, side = (idx % 2 ? 1 : -1) * Math.ceil(idx / 2) * 1.3;
      return out(d.x + Math.cos(d.rot) * side, d.z - Math.sin(d.rot) * side, d.rot);
    }
    if (name === 'stall' && sp.stalls.length) {
      const t = sp.stalls[idx % sp.stalls.length].trader;
      if (t) return out(t.x, t.z, t.rot);
    }
    if (name === 'home' && sp.homes.length) {
      const d = sp.homes[idx % sp.homes.length].door;
      return out(d.x, d.z, d.rot);
    }
    if (name === 'gate' && sp.gates.length) {
      const gt = sp.gates[idx % sp.gates.length];
      const side = idx >= sp.gates.length ? -2.6 : 2.6;
      return out(gt.x + Math.cos(gt.rot) * side, gt.z - Math.sin(gt.rot) * side, gt.rot + Math.PI);
    }
    if (name === 'pier' && sp.piers.length) {
      const p = sp.piers[idx % sp.piers.length];
      const k = 0.5 + 0.1 * Math.floor(idx / sp.piers.length);
      const x = p.tip ? p.x + (p.tip.x - p.x) * k : p.x, z = p.tip ? p.z + (p.tip.z - p.z) * k : p.z;
      return out(x, z, p.rot, { deckY: p.y });
    }
    if (name === 'centre' || name === 'keep' || BUILDINGS.has(name)) {
      const c = sp.centre || sp.fire || sp.keep;
      if (c) {
        const an = idx * 1.4 + 0.5;
        const x = c.x + Math.cos(an) * 2.6, z = c.z + Math.sin(an) * 2.6;
        return out(x, z, Math.atan2(c.x - x, c.z - z));
      }
    }
    return plaza();
  }

  get(key) {
    return this.byKey[key];
  }

  // The nearest person the hero could talk to.
  nearest(x, z, r = 3) {
    let best = null, bd = r;
    for (const list of [this.named, this.folk]) {
      for (const p of list) {
        if (!p.rig || !p.rig.obj.visible) continue;
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
    }
    return best;
  }

  update(dt) {
    const g = this.g, h = g.hero.pos;
    const hr = g.clock.hours;
    this.daylight = hr > 6 && hr < 21;
    const far = g.R.quality.npcDist;
    const P = { x: h.x, z: h.z };
    for (const p of this.named) p.update(dt, P, far);
    for (const p of this.folk) p.update(dt, P, far * 0.8);
  }
}
