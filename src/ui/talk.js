// Talking to people: quest scenes, offers and choices, and the services of the
// town: trade, the forge and other workbenches, the inn, temple blessings,
// guild boards, Path trainers, familiars and the skyships.
import { h, clear, fmt } from './dom.js';
import { NPCS } from '../data/npcs.js';
import { QUESTS } from '../data/quests.js';
import { HEROES } from '../data/heroes.js';
import { ITEMS, RECIPES } from '../data/items.js';
import { WEAPONS, WEAPON_TYPES, RARITY, WEAPON_MAX_LEVEL } from '../data/weapons.js';
import { CREATURES } from '../data/creatures.js';
import { SETTLEMENTS } from '../data/geography.js';
import { REGIONS } from '../data/regions.js';
import { FACTIONS, FAITHS } from '../data/lore.js';
import { PATHS, SPELLS, FAMILIARS, RUNES, CRAFT, SKYSHIP_DOCKS, SKYSHIP_FARE, PATH_SPELL_RANKS } from '../data/magic.js';
import { speakerName } from '../systems/questlog.js';

const ROLE = {
  elder: 'Village Elder', smith: 'Smith', inn: 'Innkeeper', priest: 'Priest', guild: "Adventurers' Guild", merchants: 'Merchant Guild', ruler: 'Ruler',
  keeper: 'Lanternkeeper', merchant: 'Merchant', guard: 'Guard', noble: 'Noble', thief: 'The Lampless', alchemist: 'Alchemist', assassin: 'The Silent Bell',
  trainer: 'Path Trainer', enchanter: 'Enchanter', artificer: 'Artificer', skyship: 'Skyship Captain', villager: '',
};
const ROLE_STATION = { smith: 'forge', alchemist: 'alchemy', enchanter: 'enchant', artificer: 'artifice' };
const STATION_NAME = { forge: 'the forge', alchemy: 'the alchemy bench', enchant: 'the enchanting table', artifice: "the artificer's bench" };
export const WEAPON_PRICE = [0, 120, 350, 900, 2200, 5200];
const TOWN = Object.fromEntries(SETTLEMENTS.map((s) => [s.key, s]));
const BLESS_MINUTES = 10;

export class Talk {
  constructor(g, ui) {
    this.g = g;
    this.ui = ui;
    this.open = false;
    this.nameEl = h('div.t-name');
    this.roleEl = h('span.t-role');
    this.textEl = h('div.t-text');
    this.optsEl = h('div.t-opts');
    this.box = h('div.talk.hidden', h('div.t-head', this.nameEl, this.roleEl), this.textEl, this.optsEl);
    this.panel = h('div.svc.hidden');
    document.getElementById('ui').append(this.box, this.panel);
    this._next = null;
    this._opts = [];
    this._queue = [];
    this._mustChoose = false;
    addEventListener('keydown', (e) => this._key(e));
    this.box.addEventListener('click', (e) => {
      if (e.target === this.box || e.target === this.textEl) this._advance();
    });
  }

  get s() {
    return this.g.store.s;
  }

  // ---- the box ------------------------------------------------------------------------
  _show(name, role, text) {
    this.box.classList.remove('hidden');
    this.nameEl.textContent = name;
    this.roleEl.textContent = role || '';
    this.textEl.textContent = text;
  }
  // Options: [{label, run, cls}]
  _options(list) {
    clear(this.optsEl);
    this._opts = list;
    this._next = null;
    list.forEach((o, i) => {
      this.optsEl.appendChild(h(`button.opt.${o.cls || 'plain'}`, { type: 'button', onclick: () => o.run() }, h('span.n', String(i + 1)), o.label));
    });
  }
  // Play [speaker, line] pairs one by one, then call done.
  lines(list, done) {
    let i = 0;
    const step = () => {
      if (i >= list.length) {
        this._next = null;
        return done();
      }
      const [sp, text] = list[i++];
      const npc = NPCS[sp];
      this._show(speakerName(sp, this.s), sp === 'you' ? '' : npc ? ROLE[npc.role] : HEROES[sp]?.title || '', text);
      this.textEl.classList.toggle('you', sp === 'you');
      clear(this.optsEl);
      this.optsEl.appendChild(h('button.opt.next', { type: 'button', onclick: () => this._advance() }, 'Continue  ▸'));
      this._opts = [];
      this._next = step;
    };
    step();
  }
  _advance() {
    if (this._next) this._next();
  }
  _key(e) {
    if (!this.open) return;
    if (this.panel.classList.contains('hidden') === false && e.code === 'Escape') {
      e.preventDefault();
      this._closePanel();
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') {
      e.preventDefault();
      if (this._next) this._advance();
      else if (this._opts.length === 1) this._opts[0].run();
      return;
    }
    const d = /^Digit([1-9])$/.exec(e.code);
    if (d && !this._next && this.panel.classList.contains('hidden')) {
      const o = this._opts[Number(d[1]) - 1];
      if (o) {
        e.preventDefault();
        o.run();
      }
    }
    if (e.code === 'Escape' && !this._next && !this._mustChoose) this.close();
  }

  // ---- opening and closing ------------------------------------------------------------
  start(person, onClose) {
    this.open = true;
    this.person = person;
    this.onClose = onClose;
    this._queue.length = 0;
    this.g.input.setGameplay(false);
    if (!person.def) {
      this._show(person.name, '', person.chatter());
      this._options([{ label: 'Farewell', run: () => this.close() }]);
      return;
    }
    this._continue();
  }
  // After a scene: anything queued (a choice, a companion speaking), then more
  // of the story, then the menu.
  _continue() {
    if (!this.open) return;
    const q = this._queue.shift();
    if (q) return q();
    if (!this.person) return this.close();
    this._story() || this.menu();
  }
  // Opens the box with no one to face (a companion, a choice on the road).
  _solo(run) {
    if (this.open) {
      this._queue.push(run);
      return;
    }
    this.open = true;
    this.person = null;
    this.onClose = () => this.g.input.setGameplay(true);
    this.g.input.setGameplay(false);
    run();
  }
  close() {
    if (this._queue.length || this._mustChoose) return this._continue();
    this.box.classList.add('hidden');
    this._closePanel();
    this.open = false;
    this._next = null;
    const cb = this.onClose;
    this.onClose = null;
    this.person = null;
    this.ui.grace();
    cb?.();
  }
  // A quest scene waiting on this person plays first.
  _story() {
    const p = this.person, steps = this.g.quests.talkSteps(p.key);
    if (!steps.length) return false;
    const { id, step } = steps[0];
    const say = step.say?.length ? step.say : [[p.key, step.type === 'deliver' ? `Ah, the ${ITEMS[step.item]?.name}. Thank you.` : '...']];
    this.lines(say, () => {
      this.g.quests.talked(id);
      this._continue();
    });
    return true;
  }
  // A companion in the party speaks up (a talk step for a hero who has joined).
  companion(id, step) {
    this._solo(() => this.lines(step.say || [], () => {
      this.g.quests.talked(id);
      this._continue();
    }));
  }
  // A choice in a quest: it must be made before the box can close.
  choice(id, step) {
    this._solo(() => {
      this._mustChoose = true;
      this._show(QUESTS[id].title, 'A choice', step.text || 'What will you do?');
      this.textEl.classList.remove('you');
      this._options(step.options.map((o, i) => ({
        label: o.label,
        cls: 'choice',
        run: () => {
          this._mustChoose = false;
          const pick = this.g.quests.choose(id, i);
          if (pick?.say?.length) this.lines(pick.say, () => this._continue());
          else this._continue();
        },
      })));
    });
  }

  // ---- the main menu for a person -------------------------------------------------------
  menu() {
    const g = this.g, p = this.person, d = p.def, s = this.s;
    const opts = [];
    for (const id of g.quests.offers(p.key)) {
      const q = QUESTS[id];
      opts.push({ label: `${q.kind === 'main' ? '★' : '!'} ${q.title}`, cls: q.kind === 'main' ? 'main' : 'quest', run: () => this._offer(id) });
    }
    // Services.
    if (d.shop) opts.push({ label: 'Trade', run: () => this.shop() });
    const station = d.station || ROLE_STATION[d.role];
    if (d.role === 'smith') opts.push({ label: 'Upgrade weapons', run: () => this.upgrade() });
    if (station) opts.push({ label: `Work at ${STATION_NAME[station]}`, run: () => this.craft(station) });
    if (d.role === 'enchanter' || station === 'enchant') opts.push({ label: 'Inscribe a rune', run: () => this.inscribe() });
    if (d.recipes) opts.push({ label: 'Learn recipes', run: () => this.recipes(d.recipes) });
    if (d.role === 'inn') {
      opts.push({ label: 'Rest until morning (20 marks)', run: () => this.rest() });
      opts.push({ label: 'Use the kitchen', run: () => this.cook() });
    }
    if (d.faith && FAITHS[d.faith]) opts.push({ label: `Ask for the ${FAITHS[d.faith].blessing.name}`, run: () => this.bless() });
    if (d.role === 'guild') opts.push({ label: 'Bounty board', run: () => this.bounties() });
    if (d.role === 'merchants') opts.push({ label: 'Guild contracts', run: () => this.contracts() });
    if (d.train && PATHS[d.train]) opts.push({ label: s.paths[d.train] ? `${PATHS[d.train].name} Path` : `Learn the ${PATHS[d.train].name} Path`, cls: 'path', run: () => this.train(d.train) });
    if (d.familiars) opts.push({ label: 'Familiars', run: () => this.familiars(d.familiars) });
    if (d.skyship) opts.push({ label: 'Board a skyship', run: () => this.skyship() });
    if (d.faction && FACTIONS[d.faction]) opts.push({ label: `About ${FACTIONS[d.faction].name}`, run: () => this._about(d.faction) });
    opts.push({ label: 'Chat', run: () => this._chat() });
    opts.push({ label: 'Farewell', cls: 'bye', run: () => this.close() });
    const greet = d.lines?.[0] || p.chatter();
    this._show(p.name, ROLE[d.role] || '', this._greeting(d) || greet);
    this.textEl.classList.remove('you');
    this._options(opts);
  }
  _greeting(d) {
    const s = this.s, f = d.faction && FACTIONS[d.faction];
    if (f && s.rep[d.faction] <= -20) return 'I have nothing to say to you.';
    return d.lines?.[0] || null;
  }
  _chat() {
    const p = this.person, d = p.def;
    const pool = d.lines?.length > 1 ? d.lines.slice(1) : [p.chatter()];
    this._show(p.name, ROLE[d.role] || '', pool[Math.floor(Math.random() * pool.length)]);
    this._options([{ label: 'Back', run: () => this.menu() }, { label: 'Farewell', cls: 'bye', run: () => this.close() }]);
  }
  _about(fk) {
    const f = FACTIONS[fk], rep = this.s.rep[fk] || 0;
    this._show(this.person.name, f.name, `${f.desc}${f.leader ? ` Led by ${f.leader}.` : ''} (Your standing: ${rep})`);
    this._options([{ label: 'Back', run: () => this.menu() }]);
  }
  _offer(id) {
    const q = QUESTS[id], p = this.person;
    const say = q.offer?.length ? q.offer : [[p.key, q.summary || q.title]];
    this.lines(say, () => {
      this._show(q.title, q.kind === 'main' ? 'Story quest' : 'Quest', q.summary || '');
      this._options([
        { label: 'Accept', cls: 'main', run: () => {
          this.g.quests.start(id);
          this._continue();
        } },
        { label: 'Not now', run: () => this.menu() },
      ]);
    });
  }

  // ---- service panels -------------------------------------------------------------------
  _panel(title, body, wide = false) {
    clear(this.panel);
    this.panel.classList.remove('hidden');
    this.panel.classList.toggle('wide', wide);
    this.panel.append(h('div.svc-head', h('h2', title), h('span.purse', `${fmt(this.s.marks)} marks`), h('button.x', { type: 'button', onclick: () => this._closePanel() }, '✕')), h('div.svc-body', body));
    this.box.classList.add('dim');
  }
  _closePanel() {
    this.panel.classList.add('hidden');
    this.box.classList.remove('dim');
  }
  _refresh(fn) {
    this._closePanel();
    fn();
  }
  _kingdom() {
    const t = TOWN[this.person?.town];
    return t ? REGIONS.find((r) => r.key === t.region)?.kingdom : 'aldmark';
  }
  _price(id) {
    const f = this.g.store.priceFactor(this._kingdom());
    const base = WEAPONS[id] ? WEAPON_PRICE[WEAPONS[id].rarity] : ITEMS[id]?.price || 10;
    return Math.max(1, Math.round(base * f));
  }
  _needs(needs) {
    const st = this.g.store;
    return h('div.needs', Object.entries(needs).map(([k, n]) => h(`span.need${st.count(k) >= n ? '.ok' : '.no'}`, `${ITEMS[k]?.name || k} ${st.count(k)}/${n}`)));
  }
  _has(needs, marks = 0) {
    const st = this.g.store;
    return Object.entries(needs).every(([k, n]) => st.count(k) >= n) && st.marks >= marks;
  }

  shop() {
    const g = this.g, st = g.store, d = this.person.def;
    const buy = h('div.list', d.shop.map((id) => {
      const w = WEAPONS[id], it = ITEMS[id];
      if (!w && !it) return null;
      const price = this._price(id);
      const owned = w ? st.s.weapons.some((x) => x.id === id) : st.count(id);
      return h('div.row', h('div.r-main', h('b', w ? w.name : it.name), h('small', w ? `${WEAPON_TYPES[w.type].name} · ${RARITY[w.rarity].name}` : it.desc)),
        h('span.r-own', w ? (owned ? 'owned' : '') : `have ${owned}`),
        h('button.buy', { type: 'button', disabled: st.marks < price || null, onclick: () => {
          if (!st.spend(price)) return;
          if (w) st.addWeapon(id, 1);
          else st.give(id, 1);
          g.sfx.coin();
          this._refresh(() => this.shop());
        } }, `${fmt(price)} ◈`));
    }));
    const sellable = Object.keys(st.s.bag).filter((k) => ITEMS[k] && ITEMS[k].kind !== 'quest' && ITEMS[k].price > 0);
    const sell = h('div.list', sellable.length ? sellable.map((id) => {
      const it = ITEMS[id], price = Math.max(1, Math.round(it.price * 0.4));
      return h('div.row', h('div.r-main', h('b', it.name), h('small', it.kind)), h('span.r-own', `×${st.count(id)}`),
        h('button.sell', { type: 'button', onclick: () => {
          if (!st.take(id, 1)) return;
          st.earn(price);
          g.sfx.coin();
          this._refresh(() => this.shop());
        } }, `Sell ${price} ◈`));
    }) : h('p.empty', 'Nothing to sell.'));
    this._panel(`${this.person.name}: trade`, [h('h3', 'For sale'), buy, h('h3', 'Your goods'), sell], true);
  }

  upgrade() {
    const g = this.g, st = g.store;
    const rows = st.s.weapons.map((w) => {
      const def = WEAPONS[w.id], c = st.upgradeCost(w), max = w.level >= WEAPON_MAX_LEVEL;
      const who = st.wielder(w.uid);
      return h('div.row', h('div.r-main', h('b', { style: { color: RARITY[def.rarity].color } }, `${def.name}  Lv ${w.level}`), h('small', `${WEAPON_TYPES[def.type].name}${who ? ` · ${HEROES[who].name}` : ''}${w.rune ? ` · ${RUNES[w.rune].name}` : ''}`)),
        max ? h('span.r-own', 'Mastered') : h('span.r-own', `${fmt(c.marks)} ◈ + ${ITEMS[c.ore].name} ×${c.n} (have ${st.count(c.ore)})`),
        max ? null : h('button.buy', { type: 'button', disabled: st.marks < c.marks || st.count(c.ore) < c.n || null, onclick: () => {
          if (st.upgradeWeapon(w.uid)) {
            g.sfx.slam();
            this._refresh(() => this.upgrade());
          }
        } }, 'Temper'));
    });
    this._panel('Upgrade weapons', h('div.list', rows), true);
  }

  craft(station) {
    const g = this.g, st = g.store, s = st.s;
    const rows = CRAFT[station].map((r) => {
      const name = r.makes ? ITEMS[r.makes]?.name : r.weapon ? WEAPONS[r.weapon]?.name : r.rune ? RUNES[r.rune]?.name : r.familiar ? FAMILIARS[r.familiar]?.name : '?';
      const desc = r.makes ? ITEMS[r.makes]?.desc : r.weapon ? WEAPONS[r.weapon]?.desc : r.rune ? RUNES[r.rune]?.text : FAMILIARS[r.familiar]?.text;
      const locked = r.path && (s.paths[r.path]?.rank || 0) < (r.rank || 1);
      const done = (r.weapon && s.weapons.some((w) => w.id === r.weapon)) || (r.familiar && s.familiars.includes(r.familiar)) || (r.makes && ITEMS[r.makes]?.gadget && s.gadgets[r.makes]) || (r.rune && s.bag[r.rune]);
      const ok = !locked && !done && this._has(r.needs, r.marks || 0);
      return h('div.row', h('div.r-main', h('b', `${name}${r.n > 1 ? ` ×${r.n}` : ''}`), h('small', desc || ''), this._needs(r.needs),
        locked ? h('small.warn', `Needs ${PATHS[r.path].name} rank ${r.rank}`) : null),
        h('span.r-own', r.marks ? `${fmt(r.marks)} ◈` : ''),
        h('button.buy', { type: 'button', disabled: !ok || null, onclick: () => this._make(station, r) }, done ? 'Made' : 'Make'));
    });
    this._panel(`Crafting at ${STATION_NAME[station]}`, h('div.list', rows), true);
  }
  _make(station, r) {
    const g = this.g, st = g.store, s = st.s;
    if (!this._has(r.needs, r.marks || 0)) return;
    for (const [k, n] of Object.entries(r.needs)) st.take(k, n);
    if (r.marks) st.spend(r.marks);
    let name = '';
    if (r.makes) {
      const it = ITEMS[r.makes];
      name = it.name;
      if (it.gadget) {
        s.gadgets[r.makes] = 1;
        st.changed('gadgets');
      } else st.give(r.makes, r.n || 1);
      g.quests.crafted(r.makes);
    } else if (r.weapon) {
      st.addWeapon(r.weapon, 1);
      name = WEAPONS[r.weapon].name;
    } else if (r.rune) {
      st.give(r.rune, 1);
      name = RUNES[r.rune].name;
    } else if (r.familiar) {
      st.addFamiliar(r.familiar);
      if (s.familiar === r.familiar) g.foes.setFamiliar(r.familiar);
      name = FAMILIARS[r.familiar].name;
    }
    if (station === 'alchemy' && s.paths.alchemist) st.pathXp(15);
    if (station === 'artifice' && s.paths.artificer) st.pathXp(15);
    g.sfx[station === 'forge' ? 'slam' : 'potion']();
    this.ui.toast(`Made: ${name}`, 'reward');
    this._refresh(() => this.craft(station));
  }
  // Runes from the bag go onto a weapon.
  inscribe() {
    const g = this.g, st = g.store;
    const runes = Object.keys(RUNES).filter((k) => st.count(k));
    if (!runes.length) {
      this._panel('Inscribe a rune', h('p.empty', 'You carry no runes. Craft them at the enchanting table.'));
      return;
    }
    const rows = [];
    for (const rk of runes) for (const w of st.s.weapons) {
      const def = WEAPONS[w.id];
      rows.push(h('div.row', h('div.r-main', h('b', `${RUNES[rk].name} → ${def.name}`), h('small', RUNES[rk].text), w.rune ? h('small.warn', `Replaces ${RUNES[w.rune].name}`) : null),
        h('button.buy', { type: 'button', onclick: () => {
          if (!st.take(rk, 1)) return;
          st.inscribe(w.uid, rk);
          g.sfx.lantern();
          this.ui.toast(`${def.name} now bears the ${RUNES[rk].name}.`, 'reward');
          this._refresh(() => this.inscribe());
        } }, 'Inscribe')));
    }
    this._panel('Inscribe a rune', h('div.list', rows), true);
  }
  recipes(list) {
    const g = this.g, st = g.store, s = st.s;
    const rows = list.map((id) => {
      const it = ITEMS[id], known = s.recipes.includes(id), price = Math.round((it?.price || 20) * 4);
      return h('div.row', h('div.r-main', h('b', it?.name || id), h('small', it?.desc || ''), RECIPES[id] ? this._needs(RECIPES[id]) : null),
        h('button.buy', { type: 'button', disabled: known || st.marks < price || null, onclick: () => {
          if (!st.spend(price)) return;
          s.recipes.push(id);
          st.changed('recipes');
          this.ui.toast(`Learned to cook ${it.name}.`, 'reward');
          this._refresh(() => this.recipes(list));
        } }, known ? 'Known' : `${price} ◈`));
    });
    this._panel('Recipes', h('div.list', rows));
  }
  cook() {
    this._panel('The kitchen', this.ui.menu.cookList(() => this._refresh(() => this.cook())), true);
  }
  rest() {
    const g = this.g, st = g.store;
    if (!st.spend(20)) return this.ui.toast('Not enough marks.');
    this.ui.fade(() => {
      const c = g.clock;
      if (c.time > 0.27) c.day++;
      c.time = 0.27;
      g.party.reviveAll(1);
      g.party.heal(1, true);
      st.s.mana = 100;
      g.save();
    });
    this.ui.toast('You sleep soundly. Morning comes.', 'reward');
    this.close();
  }
  bless() {
    const g = this.g, st = g.store, s = st.s, d = this.person.def, faith = FAITHS[d.faith];
    if (s.blessing && s.blessing.until > s.playTime && s.blessing.faith === d.faith) {
      this._show(this.person.name, ROLE[d.role], `The ${faith.blessing.name} is still upon you.`);
      this._options([{ label: 'Back', run: () => this.menu() }]);
      return;
    }
    const cost = 25;
    this._show(this.person.name, ROLE[d.role], `${faith.blessing.text} A small offering for the temple is customary (${cost} marks).`);
    this._options([
      { label: `Make an offering (${cost} marks)`, cls: 'main', run: () => {
        if (!st.spend(cost)) return this.ui.toast('Not enough marks.');
        s.blessing = { stat: faith.blessing.stat, faith: d.faith, until: s.playTime + BLESS_MINUTES * 60 };
        st._stats.clear();
        g.party.heal(0.25, true);
        g.fx.pillar(g.hero.x, g.hero.y, g.hero.z, { color: '#fff0c0', h: 6, r: 0.8, life: 1.2, glow: 1 });
        g.sfx.lantern();
        this.ui.toast(`${faith.blessing.name} (${BLESS_MINUTES} minutes).`, 'reward');
        this.menu();
      } },
      { label: 'Back', run: () => this.menu() },
    ]);
  }
  bounties() {
    const g = this.g, st = g.store, s = st.s;
    if (!s.flags.bounties) {
      this._show(this.person.name, ROLE.guild, 'Register with the guild first. Finish your trial and the board is yours.');
      this._options([{ label: 'Back', run: () => this.menu() }]);
      return;
    }
    const { bounties } = g.boards(this.person.town);
    const rows = bounties.map((b) => {
      const c = CREATURES[b.what];
      const ready = b.taken && !b.done && b.got >= b.n;
      return h('div.row', h('div.r-main', h('b', `Defeat ${b.n} ${c?.name || b.what}`), h('small', `${REGIONS.find((r) => r.key === b.region)?.name} · ${b.taken ? `${b.got}/${b.n}` : 'not taken'}`)),
        h('span.r-own', `${fmt(b.marks)} ◈ · ${b.xp} XP`),
        b.done ? h('span.done', 'Paid') : h('button.buy', { type: 'button', onclick: () => {
          if (ready) {
            b.done = true;
            st.earn(b.marks);
            g.levelUps(st.giveXp(b.xp));
            const up = st.addRep('adventurers', 4);
            if (up) this.ui.toast(`Adventurers' Guild rank: ${up}`, 'rep');
            g.sfx.coin();
          } else if (!b.taken) b.taken = true;
          st.changed('bounties');
          this._refresh(() => this.bounties());
        } }, ready ? 'Claim' : b.taken ? 'Hunting…' : 'Take'));
    });
    this._panel('Bounty board', [h('p.hint', 'New bounties are posted every morning. Defeat the creatures anywhere in their region.'), h('div.list', rows)], true);
  }
  contracts() {
    const g = this.g, st = g.store, s = st.s;
    if (!s.flags.contracts) {
      this._show(this.person.name, ROLE.merchants, 'Contracts are for members of the Gilded Scale. Do us a favour first.');
      this._options([{ label: 'Back', run: () => this.menu() }]);
      return;
    }
    const { contracts } = g.boards(this.person.town);
    const rows = contracts.map((c) => h('div.row', h('div.r-main', h('b', `Supply ${c.n} ${ITEMS[c.item].name}`), h('small', `You have ${st.count(c.item)}`)), h('span.r-own', `${fmt(c.marks)} ◈`),
      c.done ? h('span.done', 'Delivered') : h('button.buy', { type: 'button', disabled: st.count(c.item) < c.n || null, onclick: () => {
        if (!st.take(c.item, c.n)) return;
        c.done = true;
        st.earn(c.marks);
        const up = st.addRep('merchants', 3);
        if (up) this.ui.toast(`Merchant Guild rank: ${up}`, 'rep');
        g.sfx.coin();
        this._refresh(() => this.contracts());
      } }, 'Deliver')));
    this._panel('Guild contracts', [h('p.hint', 'The Gilded Scale buys local goods in bulk, at a good price. New contracts every morning.'), h('div.list', rows)], true);
  }
  train(pk) {
    const g = this.g, st = g.store, s = st.s, P = PATHS[pk];
    const learned = !!s.paths[pk];
    const cost = Object.keys(s.paths).length ? 600 * Object.keys(s.paths).length : 0;
    const blocked = pk === 'necromancer' && !s.flags.necro_ok ? 'I teach no one who has not knocked properly.' : null;
    const spells = P.spells.map((k, i) => h('div.row', h('div.r-main', h('b', SPELLS[k].name), h('small', SPELLS[k].desc)), h('span.r-own', `Rank ${PATH_SPELL_RANKS[i]} · ${SPELLS[k].mana} mana`)));
    const body = [h('p', P.desc), h('p.hint', `Passive: ${P.passive?.text || ''}`), h('h3', 'Spells'), h('div.list', spells)];
    if (learned) {
      body.push(h('p.hint', `Rank ${s.paths[pk].rank}. ${s.path === pk ? 'This is your active Path.' : ''}`));
      if (s.path !== pk) body.push(h('button.big', { type: 'button', onclick: () => {
        st.setPath(pk);
        this.ui.toast(`Active Path: ${P.name}`, 'reward');
        this._refresh(() => this.train(pk));
      } }, 'Make it my active Path'));
    } else if (blocked) body.push(h('p.warn', blocked));
    else body.push(h('button.big', { type: 'button', disabled: st.marks < cost || null, onclick: () => {
      if (cost && !st.spend(cost)) return;
      st.learnPath(pk);
      g.quests.learned(pk);
      g.sfx.levelUp();
      this.ui.banner(`You walk the ${P.name} Path`, 'hero');
      this._refresh(() => this.train(pk));
    } }, cost ? `Learn (${fmt(cost)} marks)` : 'Learn (your first Path is free)'));
    this._panel(`${P.name} Path`, body);
  }
  familiars(list) {
    const g = this.g, st = g.store, s = st.s;
    const rows = list.map((k) => {
      const f = FAMILIARS[k], have = s.familiars.includes(k), price = f.price || 600;
      return h('div.row', h('div.r-main', h('b', f.name), h('small', f.text)),
        h('button.buy', { type: 'button', disabled: have || st.marks < price || null, onclick: () => {
          if (!st.spend(price)) return;
          st.addFamiliar(k);
          if (s.familiar === k) g.foes.setFamiliar(k);
          g.sfx.fanfare();
          this.ui.banner(`${f.name} joins you`, 'hero');
          this._refresh(() => this.familiars(list));
        } }, have ? 'With you' : `${fmt(price)} ◈`));
    });
    this._panel('Familiars', [h('p.hint', 'Choose which familiar walks with you in the Paths menu (P).'), h('div.list', rows)]);
  }
  skyship() {
    const g = this.g, st = g.store, s = st.s, here = this.person.town;
    if (!s.flags.skyships) {
      this._show(this.person.name, ROLE.skyship, 'Concord ships carry Concord friends. Talk to Brunhild at Hammerdeep.');
      this._options([{ label: 'Back', run: () => this.menu() }]);
      return;
    }
    const rows = SKYSHIP_DOCKS.filter((k) => k !== here && TOWN[k]).map((k) => h('div.row', h('div.r-main', h('b', TOWN[k].name), h('small', REGIONS.find((r) => r.key === TOWN[k].region)?.name)),
      h('button.buy', { type: 'button', disabled: (!st.count('skyship_pass') && st.marks < SKYSHIP_FARE) || null, onclick: () => {
        if (!st.take('skyship_pass', 1) && !st.spend(SKYSHIP_FARE)) return;
        const sp = g.towns.spots[k];
        this.close();
        g.teleport(sp.plaza.x + 4, sp.plaza.z + 4);
        this.ui.toast(`The skyship sets you down in ${TOWN[k].name}.`);
      } }, st.count('skyship_pass') ? 'Fly (pass)' : `Fly (${SKYSHIP_FARE} ◈)`)));
    this._panel('Skyship routes', h('div.list', rows));
  }
}

