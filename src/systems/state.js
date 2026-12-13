// The saved game and everything derived from it: the bag, weapons, relics,
// heroes and their stats, reputation, quests and discoveries.
import { HEROES, HERO_ORDER, HERO_MAX_LEVEL, xpForLevel, heroBase } from '../data/heroes.js';
import { WEAPONS, WEAPON_TYPES, WEAPON_MAX_LEVEL, weaponAtk, STARTER, HERO_STARTER } from '../data/weapons.js';
import { PATHS, SPELLS, RUNES, FAMILIARS, PATH_MAX_RANK, PATH_SPELL_RANKS, pathXpToNext, MANA_MAX } from '../data/magic.js';
import { ITEMS, RELIC_SETS, RELIC_SLOTS } from '../data/items.js';
import { FACTIONS, repLevel, guildRank } from '../data/lore.js';

export const SAVE_KEY = 'lanternfall.save.v2';
export const MAX_PARTY = 4;

// XP needed to go from level l to l + 1 (gentler than the table in heroes.js,
// so the whole journey takes a few dozen hours rather than hundreds).
export const xpToNext = (l) => Math.round(xpForLevel(l) / 3);

let uidN = 0;
const uid = () => (Date.now().toString(36) + (uidN++).toString(36) + Math.floor(Math.random() * 1e4).toString(36)).slice(-10);

export function newState({ name = 'Wayfarer', look = {}, weaponType = 'sword' } = {}) {
  const s = {
    v: 2,
    name,
    look,
    created: Date.now(),
    pos: null,
    time: 0.3,
    day: 0,
    party: ['wayfarer'],
    active: 0,
    heroes: {},
    attune: 'gale',
    attunes: [],
    weapons: [],
    relics: [],
    bag: { potion: 3, apple: 2, skewer: 2 },
    marks: 120,
    rep: Object.fromEntries(Object.keys(FACTIONS).map((k) => [k, k === 'ashen' ? -50 : k === 'hollow' ? -100 : 0])),
    quests: {},
    tracked: null,
    beacons: {},
    bosses: {},
    waystones: {},
    recipes: ['skewer'],
    flags: {},
    opened: {},
    gathered: {},
    cleared: {},
    bounties: null,
    contracts: null,
    kills: {},
    seen: {},
    blessing: null,
    food: null,
    // Magic: learned Paths { key: { rank, xp } }, the active one, the selected spell,
    // mana, familiars, built gadgets and permanent boons.
    paths: {},
    path: null,
    spell: 0,
    mana: MANA_MAX,
    familiar: null,
    familiars: [],
    gadgets: {},
    perm: {},
    choices: {},
    playTime: 0,
    settings: { quality: null, sens: 1, invertY: false, volume: 0.7, muted: false, fps: false, music: 0.5 },
  };
  const wuid = addWeapon(s, STARTER[weaponType] || 'wayfarer_blade');
  s.heroes.wayfarer = { level: 1, xp: 0, weapon: wuid, relics: {} };
  return s;
}

export function addWeapon(s, id, level = 1) {
  const w = { uid: uid(), id, level };
  s.weapons.push(w);
  return w.uid;
}
export function addRelic(s, r) {
  if (!r.uid) r.uid = uid();
  s.relics.push(r);
  return r.uid;
}

export function hasSave() {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
}
export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== 2) return null;
    // Fill anything an older save lacks.
    const fresh = newState({ name: s.name, look: s.look });
    for (const k in fresh) if (s[k] === undefined) s[k] = fresh[k];
    for (const k in fresh.settings) if (s.settings[k] === undefined) s.settings[k] = fresh.settings[k];
    return s;
  } catch {
    return null;
  }
}
export function saveState(s) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* storage unavailable */
  }
}

// ---- the store: helpers over the state ----------------------------------------------------
export class Store {
  constructor(s) {
    this.s = s;
    this.version = 0;
    this.listeners = [];
    this._stats = new Map();
  }
  changed(what = 'all') {
    this.version++;
    this._stats.clear();
    for (const f of this.listeners) f(what);
  }
  on(f) {
    this.listeners.push(f);
  }

  // Bag.
  count(id) {
    return this.s.bag[id] || 0;
  }
  give(id, n = 1) {
    if (!ITEMS[id] || n <= 0) return 0;
    this.s.bag[id] = (this.s.bag[id] || 0) + n;
    this.changed('bag');
    return n;
  }
  take(id, n = 1) {
    if (this.count(id) < n) return false;
    this.s.bag[id] -= n;
    if (this.s.bag[id] <= 0) delete this.s.bag[id];
    this.changed('bag');
    return true;
  }
  get marks() {
    return this.s.marks;
  }
  earn(n) {
    this.s.marks += Math.round(n);
    this.changed('marks');
  }
  spend(n) {
    n = Math.round(n);
    if (this.s.marks < n) return false;
    this.s.marks -= n;
    this.changed('marks');
    return true;
  }

  // Weapons and relics.
  weapon(uidKey) {
    return this.s.weapons.find((w) => w.uid === uidKey) || null;
  }
  relic(uidKey) {
    return this.s.relics.find((r) => r.uid === uidKey) || null;
  }
  addWeapon(id, level = 1) {
    const u = addWeapon(this.s, id, level);
    this.changed('weapons');
    return u;
  }
  addRelic(r) {
    const u = addRelic(this.s, r);
    this.changed('relics');
    return u;
  }
  wielder(uidKey) {
    for (const k in this.s.heroes) if (this.s.heroes[k].weapon === uidKey) return k;
    return null;
  }
  relicWearer(uidKey) {
    for (const k in this.s.heroes) for (const slot in this.s.heroes[k].relics) if (this.s.heroes[k].relics[slot] === uidKey) return k;
    return null;
  }
  equipWeapon(heroKey, uidKey) {
    const w = this.weapon(uidKey), h = this.s.heroes[heroKey];
    if (!w || !h) return false;
    const type = WEAPONS[w.id].type;
    if (!HEROES[heroKey].anyWeapon && HEROES[heroKey].weapon !== type) return false;
    const other = this.wielder(uidKey);
    if (other && other !== heroKey) this.s.heroes[other].weapon = h.weapon;
    h.weapon = uidKey;
    this.changed('equip');
    return true;
  }
  equipRelic(heroKey, uidKey) {
    const r = this.relic(uidKey), h = this.s.heroes[heroKey];
    if (!r || !h) return false;
    const other = this.relicWearer(uidKey);
    if (other) delete this.s.heroes[other].relics[r.slot];
    h.relics[r.slot] = uidKey;
    this.changed('equip');
    return true;
  }
  unequipRelic(heroKey, slot) {
    delete this.s.heroes[heroKey].relics[slot];
    this.changed('equip');
  }
  sellRelic(uidKey) {
    const r = this.relic(uidKey);
    if (!r || this.relicWearer(uidKey)) return 0;
    this.s.relics = this.s.relics.filter((x) => x !== r);
    const v = 20 * r.rarity * r.rarity;
    this.earn(v);
    return v;
  }
  // Smithing: one level costs marks and ore.
  upgradeCost(w) {
    const def = WEAPONS[w.id];
    const marks = Math.round(15 * w.level * def.rarity);
    const ore = w.level < 20 ? 'iron_ore' : w.level < 40 ? 'silver_ore' : 'starmetal';
    const n = w.level < 20 ? 1 + Math.floor(w.level / 6) : w.level < 40 ? 1 + Math.floor((w.level - 20) / 8) : 1;
    return { marks, ore, n };
  }
  upgradeWeapon(uidKey) {
    const w = this.weapon(uidKey);
    if (!w || w.level >= WEAPON_MAX_LEVEL) return false;
    const c = this.upgradeCost(w);
    if (this.s.marks < c.marks || this.count(c.ore) < c.n) return false;
    this.spend(c.marks);
    this.take(c.ore, c.n);
    w.level++;
    this.changed('equip');
    return true;
  }

  // Heroes.
  unlocked(key) {
    return !!this.s.heroes[key];
  }
  unlockHero(key) {
    if (this.s.heroes[key]) return false;
    const hero = HEROES[key];
    const lv = Math.max(1, Math.min(HERO_MAX_LEVEL, this.s.heroes.wayfarer.level - 1));
    const wid = HERO_STARTER?.[key] || STARTER[hero.weapon];
    const wuid = this.addWeapon(wid, Math.max(1, Math.min(WEAPON_MAX_LEVEL, lv - 2)));
    this.s.heroes[key] = { level: lv, xp: 0, weapon: wuid, relics: {} };
    if (this.s.party.length < MAX_PARTY) this.s.party.push(key);
    this.changed('heroes');
    return true;
  }
  // XP: the party gets it all, the rest of the company half. Returns level-ups.
  giveXp(n) {
    const ups = [];
    for (const key of HERO_ORDER) {
      const h = this.s.heroes[key];
      if (!h || h.level >= HERO_MAX_LEVEL) continue;
      h.xp += this.s.party.includes(key) ? n : n * 0.5;
      while (h.level < HERO_MAX_LEVEL && h.xp >= xpToNext(h.level)) {
        h.xp -= xpToNext(h.level);
        h.level++;
        ups.push({ key, level: h.level });
      }
    }
    this.changed('xp');
    return ups;
  }
  element(key) {
    return key === 'wayfarer' ? this.s.attune : HEROES[key].element;
  }
  kit(key) {
    const hero = HEROES[key];
    if (key === 'wayfarer') return hero.kits[this.s.attune] || hero.kits.gale;
    return { skill: hero.skill, burst: hero.burst };
  }
  look(key) {
    if (key === 'wayfarer') return { ...HEROES.wayfarer.look, ...this.s.look };
    return HEROES[key].look;
  }
  weaponOf(key) {
    const w = this.weapon(this.s.heroes[key]?.weapon);
    return w ? { inst: w, def: WEAPONS[w.id], type: WEAPON_TYPES[WEAPONS[w.id].type], typeKey: WEAPONS[w.id].type } : null;
  }

  // Final stats of a hero, with relic sets, weapon and buffs (cached until anything changes).
  stats(key, buffs = null) {
    const ck = key + (buffs ? JSON.stringify(buffs) : '');
    const hit = this._stats.get(ck);
    if (hit) return hit;
    const hero = HEROES[key], h = this.s.heroes[key];
    const base = heroBase(hero, h.level);
    const add = { hp: 0, atk: 0, def: 0, hpPct: 0, atkPct: 0, defPct: 0, critRate: 0, critDmg: 0, recharge: 0, elemDmg: 0, physDmg: 0, heal: 0, dmg: 0, skillDmg: 0, burstDmg: 0, normalDmg: 0, chargedDmg: 0, reactDmg: 0, swirlDmg: 0, shield: 0, stamina: 0, emberDmg: 0, tideDmg: 0, galeDmg: 0, frostDmg: 0, voltDmg: 0, lightDmg: 0, shadowDmg: 0, lifesteal: 0, spellDmg: 0, mana: 0, beastDmg: 0, bossDmg: 0, resAll: 0, summonDmg: 0, resEmber: 0, resFrost: 0, resShadow: 0, speed: 0, stealth: 0, staminaRegen: 0, luck: 0, regen: 0, markDmg: 0 };
    const put = (o, k = 1) => {
      for (const s in o) if (add[s] !== undefined) add[s] += o[s] * k;
    };
    let watk = 0;
    const w = this.weaponOf(key);
    if (w) {
      watk = weaponAtk(w.def.rarity, w.inst.level);
      put(w.def.sub, 1 + (1.5 * (w.inst.level - 1)) / (WEAPON_MAX_LEVEL - 1));
      put(w.def.bonus);
      const rune = RUNES[w.inst.rune];
      if (rune?.stats) put(rune.stats);
      if (rune?.lifesteal && !rune.infuse) add.lifesteal += rune.lifesteal;
    }
    // The active Path's passive grows with its rank; familiars and permanent boons always apply.
    const pk = this.s.path, pr = pk && this.s.paths?.[pk];
    if (pr) put(PATHS[pk].passive.per, pr.rank);
    if (pk === 'sorcerer' && pr) add.mana += PATHS.sorcerer.passive.mana * pr.rank;
    const fam = FAMILIARS[this.s.familiar];
    if (fam?.passive) put(fam.passive);
    if (this.s.perm) put(this.s.perm);
    const sets = {};
    for (const slot of RELIC_SLOTS) {
      const r = this.relic(h.relics[slot.key]);
      if (!r) continue;
      add[r.main.stat] = (add[r.main.stat] || 0) + r.main.value;
      for (const sub of r.subs) add[sub.stat] = (add[sub.stat] || 0) + sub.value;
      sets[r.set] = (sets[r.set] || 0) + 1;
    }
    for (const sk in sets) {
      const set = RELIC_SETS[sk];
      if (!set) continue;
      if (sets[sk] >= 2) put(set.two);
      if (sets[sk] >= 4) put(set.four);
    }
    if (buffs) put(buffs);
    const elem = this.element(key);
    const st = {
      key, level: h.level, element: elem,
      hp: Math.round(base.hp * (1 + add.hpPct) + add.hp),
      atk: Math.round((base.atk + watk) * (1 + add.atkPct) + add.atk),
      def: Math.round(base.def * (1 + add.defPct) + add.def),
      critRate: Math.min(1, hero.crit + add.critRate),
      critDmg: hero.critDmg + add.critDmg,
      recharge: 1 + add.recharge,
      elemBonus: add.elemDmg + add.dmg + (add[`${elem}Dmg`] || 0),
      elemAll: add.elemDmg + add.dmg,
      byElem: { ember: add.emberDmg, tide: add.tideDmg, gale: add.galeDmg, frost: add.frostDmg, volt: add.voltDmg, light: add.lightDmg, shadow: add.shadowDmg },
      lifesteal: add.lifesteal, spellDmg: add.spellDmg, manaRegen: 1 + add.mana, beastDmg: add.beastDmg, bossDmg: add.bossDmg, summonDmg: add.summonDmg,
      res: { all: add.resAll, ember: add.resEmber, frost: add.resFrost, shadow: add.resShadow }, speed: add.speed, stealth: add.stealth,
      staminaRegen: add.staminaRegen, luck: add.luck, regen: add.regen, markDmg: add.markDmg,
      physBonus: add.physDmg + add.dmg,
      skillDmg: add.skillDmg, burstDmg: add.burstDmg, normalDmg: add.normalDmg, chargedDmg: add.chargedDmg,
      reactDmg: add.reactDmg, swirlDmg: add.swirlDmg, heal: add.heal, shield: add.shield, stamina: add.stamina,
      sets, weaponAtk: watk, baseAtk: base.atk,
    };
    this._stats.set(ck, st);
    return st;
  }

  // ---- Paths of power ----------------------------------------------------------------------
  learnPath(key) {
    const s = this.s;
    if (!PATHS[key] || s.paths[key]) return false;
    s.paths[key] = { rank: 1, xp: 0 };
    s.path = key;
    s.spell = 0;
    this.changed('paths');
    return true;
  }
  setPath(key) {
    if (!this.s.paths[key]) return;
    this.s.path = key;
    this.s.spell = 0;
    this.changed('paths');
  }
  // Spells of the active Path that its rank has unlocked.
  spells() {
    const pk = this.s.path, p = this.s.paths[pk];
    if (!p) return [];
    return PATHS[pk].spells.filter((_, i) => p.rank >= PATH_SPELL_RANKS[i]).map((k) => ({ key: k, ...SPELLS[k] }));
  }
  currentSpell() {
    const list = this.spells();
    return list.length ? list[this.s.spell % list.length] : null;
  }
  // Path XP from battle; returns the new rank when it rises.
  pathXp(n) {
    const pk = this.s.path, p = this.s.paths[pk];
    if (!p || p.rank >= PATH_MAX_RANK) return null;
    p.xp += n;
    let up = null;
    while (p.rank < PATH_MAX_RANK && p.xp >= pathXpToNext(p.rank)) {
      p.xp -= pathXpToNext(p.rank);
      p.rank++;
      up = p.rank;
    }
    if (up) this.changed('paths');
    return up;
  }
  addFamiliar(key) {
    if (!FAMILIARS[key] || this.s.familiars.includes(key)) return false;
    this.s.familiars.push(key);
    if (!this.s.familiar) this.s.familiar = key;
    this.changed('familiars');
    return true;
  }
  setFamiliar(key) {
    this.s.familiar = this.s.familiars.includes(key) ? key : null;
    this.changed('familiars');
  }
  inscribe(uidKey, rune) {
    const w = this.weapon(uidKey);
    if (!w || !RUNES[rune]) return false;
    w.rune = rune;
    this.changed('weapons');
    return true;
  }
  gadget(key) {
    return !!this.s.gadgets[key];
  }

  // Reputation.
  rep(f) {
    return this.s.rep[f] || 0;
  }
  addRep(f, n) {
    if (!FACTIONS[f]) return null;
    const before = FACTIONS[f].ranks ? guildRank(this.rep(f)) : repLevel(this.rep(f)).name;
    this.s.rep[f] = (this.s.rep[f] || 0) + n;
    const after = FACTIONS[f].ranks ? guildRank(this.rep(f)) : repLevel(this.rep(f)).name;
    this.changed('rep');
    return before !== after ? after : null;
  }
  // Shop price factor for a faction (kingdom standing and Gilded Scale rank).
  priceFactor(kingdom) {
    const lv = repLevel(this.rep(kingdom || 'aldmark')).name;
    const k = { Hostile: 1.5, Wary: 1.2, Neutral: 1, Friendly: 0.93, Honoured: 0.86, Exalted: 0.8 }[lv] ?? 1;
    return k * (1 - guildRank(this.rep('merchants')) * 0.03);
  }
}
