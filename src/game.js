// The game: holds every system, runs the frame, and handles what happens between
// them: talking, lighting beacons, waystones and shrines, falling and getting up,
// the guild boards, saving.
import { Input } from './systems/input.js';
import { CameraRig } from './systems/camera.js';
import { Clock } from './systems/time.js';
import { Sfx } from './systems/audio.js';
import { Fx } from './systems/fx.js';
import { Combat } from './systems/combat.js';
import { Store, newState, saveState } from './systems/state.js';
import { Party } from './systems/party.js';
import { Skills } from './systems/skills.js';
import { QuestLog } from './systems/questlog.js';
import { Loot } from './systems/loot.js';
import { Hero } from './actors/hero.js';
import { Foes } from './actors/foes.js';
import { People } from './actors/people.js';
import { BEACONS, SETTLEMENTS } from './data/geography.js';
import { BOSSES, CREATURES, SPAWNS } from './data/creatures.js';
import { HEROES } from './data/heroes.js';
import { ITEMS, GATHER } from './data/items.js';
import { REGIONS } from './data/regions.js';
import { MANA_MAX, MANA_REGEN } from './data/magic.js';
import { ELEMENTS } from './data/lore.js';
import { mulberry32 } from './core/rng.js';

// The element each beacon teaches the Wayfarer.
export const BEACON_ELEMENT = { ridge: 'gale', fen: 'tide', shore: 'volt', dawnspire: 'ember', tidemother: 'tide', skyfire: 'frost', grove: 'gale', spirits: 'volt', twinsun: 'ember', lotus: 'tide', heartflame: 'ember' };
export const BEACON_NAME = Object.fromEntries(BEACONS.map((b) => [b.key, b.name]));
const AUTOSAVE = 45;

export class Game {
  constructor(o) {
    Object.assign(this, o); // R, world, scene, camera, sky, terrain, water, flora, grass, towns
    this.input = new Input(this.R.renderer.domElement);
    this.cam = new CameraRig(this.camera, this.world, this.towns.colliders);
    this.sfx = new Sfx();
    this.fx = new Fx(this.scene, this.world, this.R.quality, document.getElementById('fx'));
    this.clock = new Clock(0.36, 0);
    this.mode = 'title';
    this.time = 0;
    this.store = null;
    this._obs = [];
    this._saveT = AUTOSAVE;
    this._seasonT = 0;
    this._titleA = 0;
    this.ui = null; // set by main once the UI exists
    // Esc frees the mouse; when the player pressed it, open the menu.
    this.input.onUnlock = () => {
      if (this.mode === 'play' && !this.ui.modal && performance.now() - this.input.lastEscape < 400) this.ui.openMenu();
    };
    this.clock.onThunder = () => this.sfx.noise(1.4, 0.25, 160, 60);
  }

  // ---- starting ------------------------------------------------------------------------
  // A new game from the character creator, or a loaded save.
  start(state) {
    this.store = new Store(state || newState());
    const s = this.store.s;
    s.settings = { ...newState().settings, ...(s.settings || {}) };
    this.clock.time = s.time ?? 0.36;
    this.clock.day = s.day ?? 0;
    this.party = new Party(this.store);
    this.combat = new Combat({ fx: this.fx, sfx: this.sfx, world: this.world, cam: this.cam });
    this.combat.party = this.party;
    this.hero = new Hero(this);
    this.combat.player = this.hero;
    this.skills = new Skills(this);
    this.foes = new Foes(this);
    this.people = new People(this);
    this.quests = new QuestLog(this);
    this.loot = new Loot(this);

    // Who and where.
    this.hero.setHero(this.party.cur.key);
    const p = s.pos || this._startPos();
    this.hero.place(p.x, p.z);
    this.hero.yaw = p.yaw ?? Math.PI;
    this.cam.yaw = this.hero.yaw + Math.PI;
    this.cam.pitch = -0.2;
    for (const k in s.beacons) if (s.beacons[k]) this.towns.setBeaconLit(k, true);
    if (s.familiar) this.foes.setFamiliar(s.familiar);
    this.input.sens = s.settings.sens;
    this.input.invertY = s.settings.invertY;
    this.sfx.setMuted(!!s.settings.muted);

    // Wiring between systems.
    this.party.onSwitch = (m) => {
      this.hero.setHero(m.key);
      this.fx.puff(this.hero.x, this.hero.y + 1, this.hero.z, ELEMENTS[this.store.element(m.key)]?.color || '#fff', 14, 0.5);
      this.sfx.ui();
    };
    this.party.onFall = (m) => this.ui.toast(`${HEROES[m.key].name} has fallen.`, 'bad');
    this.party.onWipe = () => this._wipe();
    this.combat.onKill = (e) => {
      this.loot.kill(e);
      this.quests.kill(e);
      this._boardKill(e);
    };
    this.foes.onBossDown = (f) => this.quests.boss(f.key);
    this.foes.onCampCleared = (poi) => this.quests.camp(poi);
    this.quests.onChoice = (id, step) => this.ui.choice(id, step);
    this.quests.onTalk = (id, step) => this.ui.companionTalk(id, step);

    this.mode = 'play';
    this.quests.autoStart();
    this.quests.resume();
    this.ui.startPlay();
    this.input.setGameplay(true);
    this.save();
  }
  _startPos() {
    const m = this.towns.spots.mossbrook;
    const c = m.centre || m.plaza;
    return { x: c.x + 3, z: c.z + 6, yaw: Math.PI };
  }

  // ---- saving ---------------------------------------------------------------------------
  save() {
    if (!this.store || this.mode !== 'play') return;
    const s = this.store.s, h = this.hero;
    if (h.alive && h.mode !== 'swim' && h.mode !== 'air') s.pos = { x: h.x, z: h.z, yaw: h.yaw };
    s.time = this.clock.time;
    s.day = this.clock.day;
    saveState(s);
  }

  // ---- what the hero can do with F ------------------------------------------------------
  // The nearest thing to interact with: {label, run}.
  interactable() {
    const h = this.hero, x = h.x, z = h.z, s = this.store.s;
    // A quest's spot on the ground.
    const qi = this.quests.interactAt(x, z);
    if (qi) return { label: qi.step.verb || 'Search', run: () => this.quests.advance(qi.id) };
    // People.
    const p = this.people.nearest(x, z, 3.2);
    if (p) return { label: `Talk to ${p.name}`, run: () => this.talkTo(p) };
    // Beacons.
    for (const [key, b] of Object.entries(this.towns.beacons)) {
      if (Math.hypot(b.x - x, b.z - z) > 6) continue;
      if (s.beacons[key]) return { label: `Rest by ${BEACON_NAME[key]}`, run: () => this._rest() };
      return { label: `Relight ${BEACON_NAME[key]}`, run: () => this.lightBeacon(key) };
    }
    // Waystones and shrines.
    for (const poi of this._poisNear(x, z, 4)) {
      if (poi.kind === 'waystone') return { label: s.waystones[poi.key] ? 'Waystone: travel' : 'Attune to the waystone', run: () => this.waystone(poi) };
      if (poi.kind === 'shrine') return { label: 'Pray at the shrine', run: () => this.shrine(poi) };
    }
    // Plants, ore and chests.
    const t = this.loot.nearest(x, z);
    if (t) return { label: t.label, run: () => this.loot.use(t) };
    return null;
  }
  _poisNear(x, z, r) {
    const out = [];
    for (const p of this.world.plan.pois) if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.hypot(p.x - x, p.z - z) < r) out.push(p);
    return out;
  }

  talkTo(p) {
    const h = this.hero;
    h.talking = true;
    h.vel.set(0, 0, 0);
    p.talking = true;
    h.yaw = Math.atan2(p.x - h.x, p.z - h.z);
    this.cam.frameTalk({ x: h.x, y: h.y, z: h.z }, { x: p.x, y: p.y, z: p.z });
    this.input.setGameplay(false);
    this.ui.talk(p, () => {
      p.talking = false;
      h.talking = false;
      this.cam.endTalk();
      this.input.setGameplay(true);
    });
  }

  // Can this beacon be lit now? Returns null if so, or the reason why not.
  beaconBlock(key) {
    const s = this.store.s;
    const guard = Object.entries(BOSSES).find(([, b]) => b.beacon === key);
    if (guard && !s.bosses[guard[0]] && this.foes.bosses[guard[0]]?.alive) return `${guard[1].name} guards this flame.`;
    const asked = this.quests.active().some((id) => {
      const st = this.quests.step(id);
      return (st?.type === 'beacon' && st.beacon === key) || (st?.type === 'beacons' && st.list.includes(key));
    });
    if (!asked) return 'The beacon is cold. Its time will come.';
    if (!this.store.count('keeper_sigil')) return 'Only a Keeper\'s sigil can wake this flame.';
    return null;
  }
  lightBeacon(key) {
    const why = this.beaconBlock(key);
    if (why) return this.ui.toast(why);
    const s = this.store.s, b = this.towns.beacons[key];
    s.beacons[key] = 1;
    this.towns.setBeaconLit(key, true);
    const elem = BEACON_ELEMENT[key];
    this.fx.pillar(b.x, b.y, b.z, { color: ELEMENTS[elem]?.color || '#ffc870', h: 40, r: 2.5, life: 2.5, glow: 1.5 });
    this.fx.ring(b.x, b.y + 0.5, b.z, { r0: 1, r1: 18, color: '#ffd890', life: 1.2, glow: 1 });
    this.cam.shake(0.3, 0.6);
    this.sfx.lantern();
    this.ui.banner(`${BEACON_NAME[key]} burns again`, 'beacon');
    // The Wayfarer learns the beacon's element.
    if (elem && !s.attunes.includes(elem)) {
      s.attunes.push(elem);
      this.ui.toast(`The Wayfarer can now attune to ${ELEMENTS[elem].name} (Party menu, C).`, 'reward');
    }
    this.party.heal(1, true);
    this.store.changed('beacons');
    this.quests.beacon(key);
    this.save();
  }
  _rest() {
    this.party.reviveAll(0.5);
    this.party.heal(1, true);
    this.store.s.mana = MANA_MAX;
    this.ui.toast('The beacon\'s warmth restores you.');
  }

  waystone(poi) {
    const s = this.store.s;
    if (!s.waystones[poi.key]) {
      s.waystones[poi.key] = 1;
      this.fx.pillar(poi.x, this.world.heightAt(poi.x, poi.z), poi.z, { color: '#7ad8ff', h: 18, r: 1, life: 1.4, glow: 1.2 });
      this.sfx.lantern();
      this.ui.banner('Waystone attuned', 'beacon');
      this.store.changed('waystones');
      this.save();
      return;
    }
    this.ui.openMenu('map');
  }
  // Fast travel to an attuned waystone.
  travel(poi) {
    if (this.hero.inCombatT > 0) return this.ui.toast('You cannot travel while in battle.');
    this.ui.closeMenu();
    this.teleport(poi.x + 3, poi.z + 2);
  }
  teleport(x, z) {
    this.ui.fade(() => {
      this.foes.clear();
      this.combat.clear();
      this.loot.clear();
      this.hero.place(x, z);
      this.hero.vel.set(0, 0, 0);
      this.cam.lockTarget = null;
      this.cam.yaw = this.hero.yaw + Math.PI;
      this.save();
    });
  }
  shrine(poi) {
    const s = this.store.s, day = this.clock.day;
    this.party.heal(1, true);
    if (s.flags[`shrine-${poi.key}`] === day) return this.ui.toast('The shrine is quiet. You feel rested.');
    s.flags[`shrine-${poi.key}`] = day;
    this.store.give('radiant_water', 1);
    s.mana = MANA_MAX;
    this.fx.pillar(poi.x, this.world.heightAt(poi.x, poi.z), poi.z, { color: '#fff0c0', h: 10, r: 0.8, life: 1, glow: 1 });
    this.ui.toast('A quiet prayer. Your party is healed, and you find Radiant Water at the altar.', 'reward');
  }

  // ---- falling and getting up -------------------------------------------------------------
  _wipe() {
    const h = this.hero;
    h.alive = false;
    if (h.rig) h.rig.a.dead = 1;
    this.cam.lockTarget = null;
    this.ui.death(() => this.respawn());
  }
  respawn() {
    const s = this.store.s, h = this.hero;
    // The nearest attuned waystone, or the nearest town.
    let best = null, bd = Infinity;
    for (const p of this.world.plan.pois) {
      if (p.kind !== 'waystone' || !s.waystones[p.key]) continue;
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (!best) {
      const ns = this.world.nearestSettlement(h.x, h.z).settlement;
      const sp = this.towns.spots[ns?.key] || this.towns.spots.mossbrook;
      best = { x: sp.plaza.x, z: sp.plaza.z + 4 };
    }
    this.party.reviveAll(0.6);
    this.party.sync();
    h.alive = true;
    h.iframes = 3;
    h.setHero(this.party.cur.key);
    this.teleport(best.x + 2, best.z + 2);
  }

  levelUps(ups) {
    if (!ups || !ups.length) return;
    const top = {};
    for (const u of ups) top[u.key] = u.level;
    for (const [k, lv] of Object.entries(top)) {
      if (k === this.party.cur.key) {
        this.ui.banner(`${HEROES[k].name} reached level ${lv}`, 'level');
        this.fx.ring(this.hero.x, this.hero.y + 0.2, this.hero.z, { r0: 0.5, r1: 4, color: '#ffe08a', life: 0.8, glow: 1 });
      } else this.ui.toast(`${HEROES[k].name} reached level ${lv}`, 'level');
    }
    this.sfx.levelUp();
    this.party.heal(0.3, true);
  }

  // ---- the guild boards ---------------------------------------------------------------------
  // Bounties (Adventurers' Guild) and contracts (Merchant Guild), fresh every day.
  boards(townKey) {
    const s = this.store.s, day = this.clock.day;
    const st = SETTLEMENTS.find((x) => x.key === townKey) || SETTLEMENTS[0];
    const region = st.region;
    let seed = day * 131;
    for (const ch of townKey) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rng = mulberry32(seed);
    const lv = REGIONS.find((r) => r.key === region).levels;
    if (!s.bounties || s.bounties.day !== day) s.bounties = { day, list: (s.bounties?.list || []).filter((b) => b.taken && !b.done) };
    if (!s.contracts || s.contracts.day !== day) s.contracts = { day, list: [] };
    if (!s.bounties.list.some((b) => b.town === townKey && b.day === day)) {
      const pool = (SPAWNS[region] || []).map((e) => e[0]).filter((k) => CREATURES[k] && !['passive', 'neutral'].includes(CREATURES[k].ai));
      for (let i = 0; i < 3 && pool.length; i++) {
        const what = pool[Math.floor(rng() * pool.length)];
        const n = 4 + Math.floor(rng() * 5);
        const marks = Math.round(((60 + lv[1] * 12) * n) / 5);
        s.bounties.list.push({ id: `${townKey}-${day}-${i}`, day, town: townKey, region, what, n, got: 0, marks, xp: 40 + lv[1] * 8, taken: false, done: false });
      }
    }
    if (!s.contracts.list.some((b) => b.town === townKey)) {
      const pool = Object.keys(GATHER).filter((k) => GATHER[k].regions.includes(region));
      for (let i = 0; i < 2 && pool.length; i++) {
        const item = pool[Math.floor(rng() * pool.length)];
        const n = 3 + Math.floor(rng() * 5);
        s.contracts.list.push({ id: `${townKey}-c${i}`, town: townKey, item, n, marks: Math.round((ITEMS[item].price || 8) * n * 2.2), done: false });
      }
    }
    return { bounties: s.bounties.list.filter((b) => b.town === townKey), contracts: s.contracts.list.filter((c) => c.town === townKey) };
  }
  _boardKill(e) {
    const s = this.store.s;
    if (!s.bounties) return;
    for (const b of s.bounties.list) {
      if (!b.taken || b.done || b.what !== e.key || b.got >= b.n) continue;
      b.got++;
      if (b.got >= b.n) this.ui.toast(`Bounty complete: return to the guild for ${b.marks} marks.`, 'reward');
      this.store.changed('bounties');
    }
  }

  // ---- items ----------------------------------------------------------------------------
  // Z: the best healing item in the bag, on the active hero.
  quickHeal() {
    const st = this.store, m = this.party.cur;
    if (m.hpFrac >= 0.999) return this.ui.toast('Already at full health.');
    const opts = Object.keys(st.s.bag).filter((k) => ITEMS[k]?.heal).sort((a, b) => ITEMS[a].heal - ITEMS[b].heal);
    const need = 1 - m.hpFrac;
    const pick = opts.find((k) => ITEMS[k].heal >= need) || opts[opts.length - 1];
    if (!pick) return this.ui.toast('Nothing to heal with.');
    this.useItem(pick);
  }
  // Eating, drinking and coating a blade. Flasks and kits are thrown with G.
  useItem(id) {
    const it = ITEMS[id], st = this.store, s = st.s, h = this.hero;
    if (!it || !st.count(id)) return false;
    if (it.kind === 'bomb') return this.ui.toast('Throw it with G.'), false;
    if (!(it.heal || it.mana || it.buff || it.revive || it.oil || it.cleanse)) return false;
    if (it.revive) {
      const m = this.party.members.find((x) => x.dead);
      if (!m) return this.ui.toast('Nobody needs reviving.'), false;
      this.party.revive(m.key, it.revive);
    }
    if (it.oil) h.oil = { elem: it.oil, t: it.dur || 180 };
    if (it.heal) this.party.heal(it.heal);
    if (it.mana) s.mana = Math.min(MANA_MAX, s.mana + it.mana);
    if (it.buff) {
      if (it.kind === 'food') s.food = { id, stats: it.buff, until: s.playTime + (it.dur || 300) };
      else this.party.addBuff(it.buff, it.dur || 180, null, id);
    }
    st.take(id, 1);
    this.sfx.potion();
    this.fx.puff(h.x, h.y + 1.2, h.z, it.kind === 'potion' ? '#ff8aa0' : '#ffd890', 8, 0.3);
    this.ui.toast(`Used ${it.name}`);
    return true;
  }

  // ---- the frame --------------------------------------------------------------------------
  frame(dt) {
    this.time += dt;
    if (this.mode === 'title') return this._titleFrame(dt);
    const inp = this.input, ui = this.ui, s = this.store.s;
    inp.frame();
    if (!ui.modal) this._keys();
    const paused = ui.paused;
    let sim = paused ? 0 : dt;
    if (this.combat.hitstop > 0) {
      this.combat.hitstop -= dt;
      sim *= 0.08;
    }
    const h = this.hero;
    if (!paused) {
      s.playTime += dt;
      const regionKey = REGIONS[this.world.regionAt(h.x, h.z)].key;
      this.clock.update(sim, regionKey);
      if (!ui.modal) this.cam.input(inp, dt);
      h.update(sim);
      this._treeCollide();
      this.party.update(sim, h.inCombatT > 0);
      this.skills.update(sim);
      this.combat.update(sim);
      this.foes.update(sim);
      this.people.update(dt);
      this.loot.update(sim);
      this.quests.update(dt);
      // Mana returns, faster out of battle.
      s.mana = Math.min(MANA_MAX, s.mana + MANA_REGEN * sim * (h.inCombatT > 0 ? 1 : 2.2));
      this._saveT -= dt;
      if (this._saveT <= 0) {
        this._saveT = AUTOSAVE;
        this.save();
      }
    }
    this.cam.update(dt, h.pos, { swim: h.mode === 'swim' ? 1 : 0, glide: h.mode === 'glide' ? 1 : 0, sprint: h.sprint ? 1 : 0, hero: h });
    this._world(dt, h.pos);
    ui.update(dt);
    inp.endFrame();
  }
  _keys() {
    const inp = this.input, ui = this.ui, h = this.hero;
    for (let i = 0; i < 4; i++) if (inp.down(`party${i + 1}`) && h.alive && !h.act) this.party.switchTo(i);
    if (inp.down('interact') && h.alive) {
      const it = this.interactable();
      if (it) it.run();
    }
    if (inp.down('lock')) {
      if (this.cam.lockTarget) this.cam.lockTarget = null;
      else this.cam.lockTarget = this.combat.nearestEnemy(h.x, h.z, 24) || null;
    }
    const lt = this.cam.lockTarget;
    if (lt && (!lt.alive || Math.hypot(lt.x - h.x, lt.z - h.z) > 30)) this.cam.lockTarget = null;
    if (inp.down('quick')) this.quickHeal();
    if (inp.down('map')) ui.openMenu('map');
    else if (inp.down('bag')) ui.openMenu('bag');
    else if (inp.down('quests')) ui.openMenu('quests');
    else if (inp.down('party')) ui.openMenu('party');
    else if (inp.down('codex')) ui.openMenu('codex');
    else if (inp.down('paths')) ui.openMenu('paths');
    else if (inp.down('pause')) ui.openMenu();
  }

  // Trees are solid.
  _treeCollide() {
    const h = this.hero;
    if (h.mode === 'climb' || h.mode === 'glide') return;
    const near = this.flora.obstaclesNear(h.x, h.z, 0.45, this._obs);
    for (const o of near) {
      const dx = h.pos.x - o.x, dz = h.pos.z - o.z, d = Math.hypot(dx, dz), min = o.r + 0.4;
      if (d < min && d > 1e-4) {
        h.pos.x = o.x + (dx / d) * min;
        h.pos.z = o.z + (dz / d) * min;
      }
    }
  }

  // Sky, ground, water, plants and the lights of town.
  _world(dt, focus) {
    const c = this.camera, clock = this.clock;
    this.sky.update(dt, { time: clock.time, dayCount: clock.day, season: clock.seasonT, weather: clock.weather, focus, camera: c, region: REGIONS[this.world.regionAt(focus.x, focus.z)].key });
    this._seasonT -= dt;
    if (this._seasonT <= 0) {
      this._seasonT = 2;
      const L = clock.seasonLook();
      this.terrain.setSeason({ grass: L.tint, snow: L.snow });
      this.flora.setSeason(L.weights, L.snow);
      this.grass.setSeason(L.tint, L.grassH, L.flowers, L.snow);
    }
    this.terrain.update(c);
    this.water.update(dt, c, this.sky.env);
    const wind = 1 + clock.weather.storm * 1.5;
    this.flora.update(c, dt, { wind });
    this.grass.update(c, dt, { wind, push: this.mode === 'play' ? this.hero.pos : null });
    this.towns.update(c, this.sky.env.night);
    this.fx.weatherUpdate(dt, c, clock.weather, clock.night);
    this.fx.update(dt, c, innerWidth, innerHeight);
    this.R.render(this.scene, c, dt);
  }

  // The title screen: the camera drifts around Mossbrook in the morning light.
  _titleFrame(dt) {
    const m = this.towns.spots.mossbrook, c = this.camera;
    this._titleA += dt * 0.025;
    const r = 95, x = m.plaza.x + Math.cos(this._titleA) * r, z = m.plaza.z + Math.sin(this._titleA) * r;
    c.position.set(x, Math.max(this.world.surfaceAt(x, z), m.plaza.y) + 26, z);
    c.lookAt(m.plaza.x, m.plaza.y + 4, m.plaza.z);
    this.clock.time = 0.3;
    this._world(dt, c.position);
    this.ui?.update(dt);
  }
}
