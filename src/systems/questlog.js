// The quest log: offers quests from their givers, walks each quest through its
// steps (see data/quests.js for the step types), counts kills, finds places,
// hands out rewards, and tells the HUD where to go next.
import { QUESTS } from '../data/quests.js';
import { NPCS } from '../data/npcs.js';
import { HEROES } from '../data/heroes.js';
import { ITEMS, rollRelic } from '../data/items.js';
import { WEAPONS } from '../data/weapons.js';
import { BOSSES, CREATURES } from '../data/creatures.js';
import { REGIONS, REGION_INDEX } from '../data/regions.js';
import { FACTIONS } from '../data/lore.js';
import { FAMILIARS, PATHS } from '../data/magic.js';
import { mulberry32 } from '../core/rng.js';

// Steps that happen the moment they are reached.
const INSTANT = new Set(['give', 'recruit', 'flag', 'familiar']);
// Bosses that belong to the story only show up once their main quest has begun.
const STORY_BOSS = {};
for (const [id, q] of Object.entries(QUESTS)) {
  if (q.kind !== 'main') continue;
  for (const st of q.steps) if (st.type === 'boss' && !STORY_BOSS[st.boss]) STORY_BOSS[st.boss] = id;
}

export const speakerName = (key, s) => (key === 'you' ? s.name : NPCS[key]?.name || HEROES[key]?.name || key);

export class QuestLog {
  constructor(g) {
    this.g = g;
    this.onChoice = null; // (qid, step) => the UI asks the player
    this.onTalk = null; // (qid, step) => a companion speaks up without a person to visit
    this.pending = []; // quests completed this frame (for banners)
    this._t = 0;
    this._wantedBy = new Map();
    g.foes.bossGate = (key) => this.bossGate(key);
  }
  get s() {
    return this.g.store.s;
  }
  st(id) {
    return this.s.quests[id];
  }
  isDone(id) {
    return !!this.s.quests[id]?.done;
  }
  isActive(id) {
    const q = this.s.quests[id];
    return !!q && !q.done;
  }
  active() {
    return Object.keys(this.s.quests).filter((id) => QUESTS[id] && !this.s.quests[id].done);
  }
  done() {
    return Object.keys(this.s.quests).filter((id) => QUESTS[id] && this.s.quests[id].done);
  }
  step(id) {
    const q = this.s.quests[id];
    return q && !q.done ? QUESTS[id].steps[q.step] : null;
  }
  canOffer(id) {
    const q = QUESTS[id];
    if (!q || this.s.quests[id]) return false;
    return (q.requires || []).every((r) => this.isDone(r));
  }
  // Quests a person could offer right now.
  offers(npcKey) {
    return Object.keys(QUESTS).filter((id) => QUESTS[id].giver === npcKey && !QUESTS[id].auto && this.canOffer(id));
  }
  // Story bosses wait for their quest; everything else roams free.
  bossGate(key) {
    const qid = STORY_BOSS[key];
    return !qid || !!this.s.quests[qid];
  }

  // ---- starting, advancing and finishing -----------------------------------------
  start(id, quiet = false) {
    if (!QUESTS[id] || this.s.quests[id]) return false;
    this.s.quests[id] = { step: 0, n: 0, done: false, day: this.g.clock.day };
    if (!this.s.tracked || this.isDone(this.s.tracked) || QUESTS[id].kind === 'main') this.s.tracked = id;
    if (!quiet) {
      this.g.ui.banner(`${QUESTS[id].kind === 'main' ? 'Story' : 'Quest'}: ${QUESTS[id].title}`, 'quest');
      this.g.sfx.ui();
    }
    this._enter(id);
    this.g.store.changed('quests');
    return true;
  }
  // Start quests that begin by themselves (the prologue).
  autoStart() {
    for (const [id, q] of Object.entries(QUESTS)) if (q.auto && this.canOffer(id)) this.start(id, true);
  }
  advance(id) {
    const q = this.s.quests[id];
    if (!q || q.done) return;
    this._leave(id);
    q.step++;
    q.n = 0;
    if (q.step >= QUESTS[id].steps.length) {
      this.complete(id);
      return;
    }
    this._enter(id);
    this.g.store.changed('quests');
  }
  complete(id) {
    const q = this.s.quests[id], def = QUESTS[id];
    if (!q || q.done) return;
    q.done = true;
    q.step = def.steps.length;
    const g = this.g, st = g.store, r = def.rewards || {};
    const got = [];
    if (r.marks) {
      st.earn(r.marks);
      got.push(`${r.marks} marks`);
    }
    if (r.items) for (const [k, n] of Object.entries(r.items)) if (st.give(k, n)) got.push(`${ITEMS[k].name}${n > 1 ? ` ×${n}` : ''}`);
    if (r.weapon && WEAPONS[r.weapon]) {
      st.addWeapon(r.weapon, Math.max(1, Math.floor(this._level() / 2)));
      got.push(WEAPONS[r.weapon].name);
    }
    if (r.relic) {
      const tier = Math.max(1, Math.min(5, Math.ceil(this._level() / 10)));
      st.addRelic(rollRelic(mulberry32((Date.now() ^ id.length * 7919) >>> 0), tier, r.relic));
      got.push('a relic');
    }
    if (r.recipe) for (const k of [].concat(r.recipe)) if (!this.s.recipes.includes(k)) {
      this.s.recipes.push(k);
      got.push(`recipe: ${ITEMS[k]?.name || k}`);
    }
    if (r.unlock) this.s.flags[r.unlock] = 1;
    if (r.rep) for (const [f, n] of Object.entries(r.rep)) {
      const up = st.addRep(f, n);
      if (up && FACTIONS[f]) g.ui.toast(`${FACTIONS[f].name}: now ${typeof up === 'number' ? `rank ${up}` : up}`, 'rep');
    }
    if (r.xp) {
      const ups = st.giveXp(r.xp);
      got.unshift(`${r.xp} XP`);
      g.levelUps?.(ups);
    }
    g.ui.banner(`Quest complete: ${def.title}`, 'quest');
    if (got.length) g.ui.toast(`Rewards: ${got.join(', ')}`, 'reward');
    g.sfx.fanfare();
    if (this.s.tracked === id) this.s.tracked = this._nextTracked();
    this.pending.push(id);
    // A follow-on quest that needs no one to offer it starts at once.
    this.autoStart();
    st.changed('quests');
    g.save?.();
  }
  _nextTracked() {
    const a = this.active();
    return a.find((id) => QUESTS[id].kind === 'main') || a[0] || null;
  }
  _level() {
    return this.s.heroes.wayfarer?.level || 1;
  }
  // A step has just become current.
  _enter(id) {
    const step = this.step(id), g = this.g, st = g.store;
    if (!step) return;
    switch (step.type) {
      case 'give':
        if (step.weapon && WEAPONS[step.weapon]) {
          st.addWeapon(step.weapon, Math.max(1, Math.floor(this._level() / 2)));
          g.ui.toast(`Received: ${WEAPONS[step.weapon].name}`, 'reward');
        } else if (step.item && ITEMS[step.item]) {
          st.give(step.item, step.n || 1);
          g.ui.toast(`Received: ${ITEMS[step.item].name}${(step.n || 1) > 1 ? ` ×${step.n}` : ''}`, 'reward');
        }
        break;
      case 'recruit':
        if (st.unlockHero(step.hero)) {
          g.ui.banner(`${HEROES[step.hero].name} joins you`, 'hero');
          g.party?.sync?.();
        }
        break;
      case 'flag':
        this.s.flags[step.set] = 1;
        break;
      case 'familiar':
        if (st.addFamiliar(step.key)) {
          g.ui.banner(`A familiar joins you: ${FAMILIARS[step.key].name}`, 'hero');
          if (this.s.familiar === step.key) g.foes.setFamiliar(step.key);
        }
        break;
      case 'kill': {
        const where = this._place(step.near);
        if (where) {
          const lv = this._levelAt(where.x, where.z);
          const want = Math.min(4, step.n);
          g.foes.ensure(`q:${id}`, step.what === 'any' ? 'gloomling' : step.what, where.x, where.z, want, lv, Math.min(step.r || 40, 60));
        } else if (step.what !== 'any') {
          const regionKey = step.region || null;
          for (const w of [].concat(step.what)) {
            g.foes.wanted.set(w, regionKey);
            this._wantedBy.set(w, id);
          }
        }
        break;
      }
      case 'collect':
        if (step.auto && !st.count(step.item)) {
          st.give(step.item, step.n || 1);
          g.ui.toast(`Found: ${ITEMS[step.item]?.name || step.item}`, 'reward');
        }
        break;
      case 'choice':
        this.onChoice?.(id, step);
        break;
      case 'talk': {
        // A companion who has joined the party speaks wherever you are.
        const def = NPCS[step.npc];
        if (def?.hero && st.unlocked(def.hero)) this.onTalk?.(id, step);
        break;
      }
      default:
    }
    if (INSTANT.has(step.type)) this.advance(id);
    else this._check(id);
  }
  _leave(id) {
    const step = this.step(id);
    if (!step) return;
    if (step.type === 'kill') {
      this.g.foes.unensure(`q:${id}`);
      for (const w of [].concat(step.what)) if (this._wantedBy.get(w) === id) {
        this.g.foes.wanted.delete(w);
        this._wantedBy.delete(w);
      }
    }
    if (step.type === 'collect' && step.take) this.g.store.take(step.item, step.n || 1);
  }
  // Re-apply spawn hints after loading a save.
  resume() {
    for (const id of this.active()) {
      const step = this.step(id);
      if (step && (step.type === 'kill' || step.type === 'choice')) this._enter(id);
    }
  }

  // ---- places -------------------------------------------------------------------
  // 'beacon:key' | 'town:key' | 'lair:key' | 'camp:key' | {x, z} -> {x, z, name}
  _place(to) {
    if (!to) return null;
    if (typeof to === 'object') return { x: to.x, z: to.z, name: to.name || '' };
    const [kind, key] = to.split(':');
    const g = this.g, plan = g.world.plan;
    if (kind === 'beacon') {
      const b = g.towns.beacons[key];
      if (b) return { x: b.x, z: b.z, name: b.name };
      const p = plan.pois.find((q) => q.kind === 'beacon' && q.key === key);
      return p ? { x: p.x, z: p.z, name: p.name } : null;
    }
    if (kind === 'town') {
      const sp = g.towns.spots[key];
      return sp ? { x: sp.plaza.x, z: sp.plaza.z, name: sp.name } : null;
    }
    const p = plan.pois.find((q) => q.kind === kind && q.key === key);
    return p ? { x: p.x, z: p.z, name: p.name || '' } : null;
  }
  _levelAt(x, z) {
    const r = REGIONS[this.g.world.regionAt(x, z)];
    const [a, b] = r.levels;
    return Math.max(a, Math.min(b, Math.round(a + (b - a) * 0.4)));
  }
  // The nearest camp a 'camp' step points at.
  _camp(step) {
    const g = this.g, ri = REGION_INDEX[step.region];
    const near = this._place(step.near) || { x: g.hero.pos.x, z: g.hero.pos.z };
    let best = null, bd = Infinity;
    for (const p of g.world.plan.pois) {
      if (p.kind !== 'camp' || (ri !== undefined && p.region !== ri)) continue;
      const d = Math.hypot(p.x - near.x, p.z - near.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  }

  // Where the tracked step points: {x, z, name} or null.
  target(id = this.s.tracked) {
    const step = this.step(id);
    if (!step) return null;
    const g = this.g;
    switch (step.type) {
      case 'talk':
      case 'deliver': {
        const def = NPCS[step.npc];
        if (def?.hero && g.store.unlocked(def.hero)) return null;
        const p = g.people.get(step.npc);
        return p ? { x: p.x, z: p.z, name: p.name } : null;
      }
      case 'goto':
        return this._place(step.to);
      case 'kill':
        return this._place(step.near) || null;
      case 'boss': {
        const b = g.foes.bossAt?.find((x) => x.key === step.boss);
        return b ? { x: b.x, z: b.z, name: BOSSES[step.boss]?.name } : null;
      }
      case 'beacon':
        return this._place(`beacon:${step.beacon}`);
      case 'beacons': {
        const P = g.hero.pos;
        let best = null, bd = Infinity;
        for (const k of step.list) {
          if (this.s.beacons[k]) continue;
          const p = this._place(`beacon:${k}`);
          const d = p ? Math.hypot(p.x - P.x, p.z - P.z) : Infinity;
          if (d < bd) {
            bd = d;
            best = p;
          }
        }
        return best;
      }
      case 'camp': {
        const p = this._camp(step);
        return p ? { x: p.x, z: p.z, name: 'Camp' } : null;
      }
      case 'interact':
        return { x: step.at.x, z: step.at.z, name: step.verb };
      case 'collect':
        if (g.store.count(step.item) >= (step.n || 1)) {
          const giver = g.people.get(QUESTS[id].giver);
          return giver ? { x: giver.x, z: giver.z, name: giver.name } : null;
        }
        return null;
      default:
        return null;
    }
  }

  // The line shown in the tracker.
  text(id = this.s.tracked) {
    const step = this.step(id);
    if (!step) return '';
    const g = this.g, q = this.s.quests[id];
    if (step.text && !['kill', 'collect', 'beacons'].includes(step.type)) return step.text;
    switch (step.type) {
      case 'talk': {
        const def = NPCS[step.npc];
        return def ? `Speak with ${def.name}` : 'Talk';
      }
      case 'deliver':
        return `Bring ${ITEMS[step.item]?.name} to ${NPCS[step.npc]?.name}`;
      case 'goto':
        return `Travel to ${this._place(step.to)?.name || 'the marked place'}`;
      case 'kill': {
        const base = step.text || `Defeat ${[].concat(step.what).map((w) => CREATURES[w]?.name || w).join(' or ')}`;
        return `${base} (${q.n}/${step.n})`;
      }
      case 'collect': {
        const base = step.text || `Collect ${ITEMS[step.item]?.name}`;
        return `${base} (${Math.min(g.store.count(step.item), step.n || 1)}/${step.n || 1})`;
      }
      case 'boss':
        return `Defeat ${BOSSES[step.boss]?.name}`;
      case 'beacon':
        return `Relight ${this._place(`beacon:${step.beacon}`)?.name || 'the beacon'}`;
      case 'beacons': {
        const lit = step.list.filter((k) => this.s.beacons[k]).length;
        return `${step.text || 'Relight the beacons'} (${lit}/${step.list.length})`;
      }
      case 'learn':
        return step.path === 'any' ? 'Learn a Path from a trainer' : `Learn the ${PATHS[step.path]?.name} Path`;
      case 'craft':
        return `Make ${ITEMS[step.item]?.name}`;
      case 'choice':
        return 'Make your choice';
      default:
        return '';
    }
  }

  // ---- events from the world -----------------------------------------------------
  _each(type, f) {
    for (const id of this.active()) {
      const step = this.step(id);
      if (step && step.type === type) f(id, step);
    }
  }
  kill(foe) {
    const g = this.g;
    this._each('kill', (id, step) => {
      const list = [].concat(step.what);
      if (step.what !== 'any' && !list.includes(foe.key)) return;
      if (foe.friendly) return;
      if (step.region && REGIONS[g.world.regionAt(foe.x, foe.z)].key !== step.region) return;
      const near = this._place(step.near);
      if (near && Math.hypot(foe.x - near.x, foe.z - near.z) > (step.r || 60) * 1.5) return;
      const q = this.s.quests[id];
      q.n++;
      g.store.changed('quests');
      if (q.n >= step.n) this.advance(id);
    });
  }
  boss(key) {
    this._each('boss', (id, step) => step.boss === key && this.advance(id));
  }
  beacon(key) {
    this._each('beacon', (id, step) => step.beacon === key && this.advance(id));
    this._each('beacons', (id, step) => step.list.every((k) => this.s.beacons[k]) && this.advance(id));
  }
  camp(poi) {
    const g = this.g;
    this._each('camp', (id, step) => {
      if (step.region && poi.region !== REGION_INDEX[step.region]) return;
      if (step.loot && ITEMS[step.loot]) {
        g.store.give(step.loot, 1);
        g.ui.toast(`Found: ${ITEMS[step.loot].name}`, 'reward');
      }
      this.advance(id);
    });
  }
  crafted(item) {
    this._each('craft', (id, step) => step.item === item && this.advance(id));
  }
  learned(path) {
    this._each('learn', (id, step) => (step.path === 'any' || step.path === path) && this.advance(id));
  }
  // The player picked option i of a choice step.
  choose(id, i) {
    const step = this.step(id);
    if (!step || step.type !== 'choice') return null;
    const o = step.options[i];
    if (!o) return null;
    this.s.choices[id] = i;
    if (o.flag) this.s.flags[o.flag] = 1;
    if (o.rep) for (const [f, n] of Object.entries(o.rep)) this.g.store.addRep(f, n);
    if (o.items) for (const [k, n] of Object.entries(o.items)) this.g.store.give(k, n);
    if (o.marks) this.g.store.earn(o.marks);
    this.advance(id);
    return o;
  }
  // Talking to a person: steps that are waiting on them.
  talkSteps(npcKey) {
    const out = [];
    this._each('talk', (id, step) => step.npc === npcKey && out.push({ id, step }));
    this._each('deliver', (id, step) => {
      if (step.npc === npcKey && this.g.store.count(step.item) >= (step.n || 1)) out.push({ id, step });
    });
    return out;
  }
  // A talk (or delivery) has been heard through: move on.
  talked(id) {
    const step = this.step(id);
    if (!step) return;
    if (step.type === 'deliver') this.g.store.take(step.item, step.n || 1);
    this.advance(id);
  }
  // An 'interact' step within reach of the hero.
  interactAt(x, z, r = 3) {
    let hit = null;
    this._each('interact', (id, step) => {
      if (!hit && Math.hypot(step.at.x - x, step.at.z - z) < r) hit = { id, step };
    });
    return hit;
  }

  // Steps that finish by themselves: arriving, holding enough items, things done already.
  _check(id) {
    const step = this.step(id), g = this.g, s = this.s;
    if (!step) return;
    switch (step.type) {
      case 'goto': {
        const p = this._place(step.to);
        if (p && Math.hypot(p.x - g.hero.pos.x, p.z - g.hero.pos.z) < (step.r || 30)) this.advance(id);
        break;
      }
      case 'collect':
        if (g.store.count(step.item) >= (step.n || 1)) this.advance(id);
        break;
      case 'boss':
        if (s.bosses[step.boss]) this.advance(id);
        break;
      case 'beacon':
        if (s.beacons[step.beacon]) this.advance(id);
        break;
      case 'beacons':
        if (step.list.every((k) => s.beacons[k])) this.advance(id);
        break;
      case 'learn':
        if (step.path === 'any' ? Object.keys(s.paths).length : s.paths[step.path]) this.advance(id);
        break;
      case 'craft':
        if (g.store.count(step.item) || g.store.gadget(step.item)) this.advance(id);
        break;
      default:
    }
  }
  update(dt) {
    this._t -= dt;
    if (this._t > 0) return;
    this._t = 0.5;
    for (const id of this.active()) this._check(id);
  }
}
