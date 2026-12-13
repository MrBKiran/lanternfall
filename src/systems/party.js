// The party in play: up to four heroes with their own health, energy and
// skill cooldowns; switching, shields, healing, buffs from food, temple
// blessings and skills, and what happens when a hero falls.
import { HEROES } from '../data/heroes.js';

// What each faith's blessing does (see FAITHS in data/lore.js).
export const BLESSING_EFFECT = {
  heal: { defPct: 0.1, regen: 0.003 },
  swim: { swimCost: 0.5 },
  atk: { atkPct: 0.15 },
  stamina: { staminaRegen: 0.5 },
  def: { defPct: 0.25 },
  crit: { critRate: 0.12 },
  energy: { recharge: 0.25 },
};
const STAT_KEYS = new Set(['atkPct', 'defPct', 'hpPct', 'critRate', 'critDmg', 'recharge', 'dmg', 'stamina', 'elemDmg', 'physDmg', 'emberDmg', 'tideDmg', 'galeDmg', 'frostDmg', 'voltDmg', 'lightDmg', 'shadowDmg', 'lifesteal', 'speed', 'stealth', 'resEmber', 'resFrost', 'resShadow', 'resAll', 'skillDmg', 'burstDmg', 'normalDmg', 'chargedDmg', 'spellDmg', 'heal', 'shield']);

export class Party {
  constructor(store) {
    this.store = store;
    this.members = [];
    this.activeIdx = 0;
    this.switchCd = 0;
    this.sinceHurt = 99;
    this.runtimeBuffs = [];
    this.onSwitch = null;
    this.onFall = null;
    this.onWipe = null;
    this.sync();
  }

  get s() {
    return this.store.s;
  }
  get cur() {
    return this.members[this.activeIdx];
  }

  // Rebuilds the member list from the saved party, keeping health and energy.
  sync() {
    const old = new Map(this.members.map((m) => [m.key, m]));
    this.members = this.s.party.filter((k) => this.s.heroes[k]).map((key) => old.get(key) || { key, hpFrac: 1, energy: 0, cd: 0, shield: null, dead: false });
    this.activeIdx = Math.min(this.s.active || 0, this.members.length - 1);
    if (this.cur?.dead) this.activeIdx = Math.max(0, this.members.findIndex((m) => !m.dead));
  }

  // Buffs for a hero: food, blessing and anything a skill granted.
  buffs(key) {
    const b = {};
    const add = (o) => {
      for (const k in o) if (STAT_KEYS.has(k)) b[k] = (b[k] || 0) + o[k];
    };
    const s = this.s;
    if (s.food && s.food.until > s.playTime) add(s.food.stats || {});
    if (s.blessing && s.blessing.until > s.playTime) add(BLESSING_EFFECT[s.blessing.stat] || {});
    for (const r of this.runtimeBuffs) if (!r.who || r.who === key) add(r.stats);
    return Object.keys(b).length ? b : null;
  }
  // A passive effect (regen, swimCost, staminaRegen) from food or blessing.
  effect(name) {
    const s = this.s;
    let v = 0;
    if (s.blessing && s.blessing.until > s.playTime) v += BLESSING_EFFECT[s.blessing.stat]?.[name] || 0;
    if (s.food && s.food.until > s.playTime) v += s.food[name] || 0;
    return v;
  }
  stats(key = this.cur.key) {
    return this.store.stats(key, this.buffs(key));
  }
  maxHp(key) {
    return this.stats(key).hp;
  }
  hp(m = this.cur) {
    return Math.round(m.hpFrac * this.maxHp(m.key));
  }
  hero(m = this.cur) {
    return HEROES[m.key];
  }
  burstCost(m = this.cur) {
    return HEROES[m.key].burstCost;
  }

  addBuff(stats, dur, who = null, tag = null) {
    if (tag) this.runtimeBuffs = this.runtimeBuffs.filter((r) => r.tag !== tag);
    this.runtimeBuffs.push({ stats, t: dur, who, tag });
    this.store._stats.clear();
  }

  switchTo(i) {
    if (i === this.activeIdx || i < 0 || i >= this.members.length) return false;
    if (this.members[i].dead || this.switchCd > 0) return false;
    this.activeIdx = i;
    this.s.active = i;
    this.switchCd = 1;
    if (this.onSwitch) this.onSwitch(this.cur);
    return true;
  }

  // Damage to the active hero; a shield takes it first. Returns what was taken.
  damage(n, elem = 'phys') {
    const m = this.cur;
    if (!m || m.dead) return 0;
    this.sinceHurt = 0;
    if (m.shield && m.shield.hp > 0) {
      const stopped = Math.min(m.shield.hp, n * (elem === m.shield.elem ? 2.5 : 1));
      m.shield.hp -= stopped;
      n -= elem === m.shield.elem ? stopped / 2.5 : stopped;
      if (m.shield.hp <= 0) m.shield = null;
    }
    n = Math.max(0, n);
    const max = this.maxHp(m.key);
    m.hpFrac = Math.max(0, m.hpFrac - n / max);
    if (m.hpFrac <= 0) this._fall(m);
    return n;
  }

  _fall(m) {
    m.dead = true;
    m.hpFrac = 0;
    m.shield = null;
    if (this.onFall) this.onFall(m);
    const next = this.members.findIndex((x) => !x.dead);
    if (next < 0) {
      if (this.onWipe) this.onWipe();
      return;
    }
    this.activeIdx = next;
    this.s.active = next;
    this.switchCd = 0.5;
    if (this.onSwitch) this.onSwitch(this.cur);
  }

  // Heals by a fraction of max HP (one hero, or everyone alive).
  heal(frac, all = false, bonus = 0) {
    let total = 0;
    for (const m of all ? this.members : [this.cur]) {
      if (m.dead) continue;
      const before = m.hpFrac;
      m.hpFrac = Math.min(1, m.hpFrac + frac * (1 + bonus));
      total += (m.hpFrac - before) * this.maxHp(m.key);
    }
    return total;
  }
  // Heals the active hero by a flat amount (lifesteal, drains).
  healFlat(n) {
    const m = this.cur;
    if (!m || m.dead || n <= 0) return;
    m.hpFrac = Math.min(1, m.hpFrac + n / Math.max(1, this.maxHp(m.key)));
  }
  revive(key, frac = 0.5) {
    const m = this.members.find((x) => x.key === key && x.dead);
    if (!m) return false;
    m.dead = false;
    m.hpFrac = frac;
    return true;
  }
  reviveAll(frac = 1) {
    for (const m of this.members) {
      m.dead = false;
      m.hpFrac = Math.max(m.hpFrac, frac);
    }
  }
  shield(hp, dur, elem = null) {
    const m = this.cur;
    m.shield = { hp, max: hp, t: dur, elem };
  }

  // Energy: the active hero gets it all, the rest of the party a share.
  gainEnergy(n) {
    for (const m of this.members) {
      if (m.dead) continue;
      const cap = this.burstCost(m);
      m.energy = Math.min(cap, m.energy + (m === this.cur ? n : n * 0.4));
    }
  }

  update(dt, inCombat) {
    this.switchCd = Math.max(0, this.switchCd - dt);
    this.sinceHurt += dt;
    for (const m of this.members) {
      m.cd = Math.max(0, m.cd - dt);
      if (m.shield) {
        m.shield.t -= dt;
        if (m.shield.t <= 0) m.shield = null;
      }
    }
    let changed = false;
    for (let i = this.runtimeBuffs.length - 1; i >= 0; i--) {
      const r = this.runtimeBuffs[i];
      r.t -= dt;
      if (r.t <= 0) {
        this.runtimeBuffs.splice(i, 1);
        changed = true;
      }
    }
    if (changed) this.store._stats.clear();
    // Slow recovery out of combat, and food or blessing regeneration.
    const regen = this.effect('regen') + (!inCombat && this.sinceHurt > 8 ? 0.01 : 0);
    if (regen > 0) for (const m of this.members) if (!m.dead) m.hpFrac = Math.min(1, m.hpFrac + regen * dt);
  }

  // For the save file.
  snapshot() {
    return this.members.map((m) => ({ key: m.key, hpFrac: m.hpFrac, energy: m.energy, dead: m.dead }));
  }
  restore(list) {
    if (!list) return;
    for (const r of list) {
      const m = this.members.find((x) => x.key === r.key);
      if (m) Object.assign(m, { hpFrac: r.hpFrac, energy: r.energy, dead: r.dead });
    }
    if (this.members.every((m) => m.dead)) this.reviveAll(0.5);
  }
}
