// The book you open with Esc (and the keys for each page): heroes and their gear,
// the bag and cooking, the quest journal, the map with waystone travel, Paths of
// magic and familiars, the codex of the world, and settings.
import { h, clear, fmt, pct, put } from './dom.js';
import { HEROES, HERO_ORDER, HERO_MAX_LEVEL } from '../data/heroes.js';
import { ITEMS, RECIPES, RELIC_SLOTS, RELIC_SETS, STAT_NAMES, fmtStat } from '../data/items.js';
import { NPCS } from '../data/npcs.js';
import { WEAPONS, WEAPON_TYPES, RARITY, weaponAtk } from '../data/weapons.js';
import { CREATURES, BOSSES } from '../data/creatures.js';
import { QUESTS } from '../data/quests.js';
import { REGIONS } from '../data/regions.js';
import { ELEMENTS, REACTIONS, FACTIONS, FAITHS, GODS, SPECIES_LORE, HISTORY, repLevel, guildRank } from '../data/lore.js';
import { PATHS, SPELLS, SCHOOLS, FAMILIARS, RUNES, PATH_SPELL_RANKS, PATH_MAX_RANK, pathXpToNext } from '../data/magic.js';
import { SPECIES } from '../actors/rig.js';
import { xpToNext, MAX_PARTY } from '../systems/state.js';
import { BEACON_NAME } from '../game.js';

const TABS = [['party', 'Heroes', 'C'], ['bag', 'Bag', 'B'], ['quests', 'Quests', 'J'], ['map', 'Map', 'M'], ['paths', 'Paths', 'P'], ['codex', 'Codex', 'K'], ['settings', 'Settings', '']];
const BAG_CATS = [['all', 'All'], ['food', 'Food'], ['potion', 'Potions'], ['bomb', 'Flasks & kits'], ['oil', 'Oils'], ['material', 'Materials'], ['rune', 'Runes'], ['quest', 'Keepsakes']];
const stars = (n) => '★'.repeat(n);
// A stat with its name: "ATK% +5.8%".
const sl = (k, v) => {
  const el = k.endsWith('Dmg') && ELEMENTS[k.slice(0, -3)];
  return `${STAT_NAMES[k] || (el ? `${el.name} DMG` : k)} +${fmtStat(k, v)}`;
};

export class Menu {
  constructor(g, ui) {
    this.g = g;
    this.ui = ui;
    this.open = false;
    this.tab = 'party';
    this.sel = {};
    this.tabsEl = h('nav.m-tabs');
    this.body = h('div.m-body');
    this.marksEl = h('span.m-marks');
    this.root = h('div.menu.hidden', h('div.m-frame', h('header.m-head', this.tabsEl, this.marksEl, h('button.x', { type: 'button', onclick: () => this.close() }, '✕')), this.body));
    document.getElementById('ui').appendChild(this.root);
    for (const [k, label, key] of TABS) {
      this.tabsEl.appendChild(h('button.tab', { type: 'button', 'data-tab': k, onclick: () => this.show(k) }, label, key ? h('small', key) : null));
    }
    addEventListener('keydown', (e) => {
      if (!this.open) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        this.close();
      }
      const t = TABS.find(([, , key]) => key && e.code === `Key${key}`);
      if (t && document.activeElement?.tagName !== 'INPUT') this.tab === t[0] ? this.close() : this.show(t[0]);
    });
  }
  get s() {
    return this.g.store.s;
  }

  openAt(tab) {
    this.open = true;
    this.root.classList.remove('hidden');
    this.g.input.setGameplay(false);
    this.show(tab || this.tab);
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.root.classList.add('hidden');
    this.ui.grace();
    if (this.g.mode === 'play' && !this.ui.dialog.open) this.g.input.setGameplay(true);
  }
  show(tab) {
    this.tab = tab;
    for (const b of this.tabsEl.children) b.classList.toggle('on', b.dataset.tab === tab);
    this.marksEl.textContent = `${fmt(this.s.marks)} marks`;
    clear(this.body);
    this.body.className = `m-body t-${tab}`;
    this[`_${tab}`]();
  }
  refresh() {
    if (this.open) this.show(this.tab);
  }

  // ---- heroes ----------------------------------------------------------------------------
  _party() {
    const g = this.g, st = g.store, s = this.s;
    const keys = HERO_ORDER.filter((k) => s.heroes[k]);
    const key = this.sel.hero && s.heroes[this.sel.hero] ? this.sel.hero : g.party.cur.key;
    this.sel.hero = key;
    const list = h('div.m-list', keys.map((k) => {
      const H = HEROES[k], col = ELEMENTS[st.element(k)]?.color, slot = s.party.indexOf(k);
      return h(`button.li${k === key ? '.on' : ''}`, { type: 'button', style: { '--c': col }, onclick: () => {
        this.sel.hero = k;
        this.show('party');
      } }, h('span.dot'), h('span.n', H.name), h('small', `Lv ${s.heroes[k].level}${slot >= 0 ? ` · ${slot + 1}` : ''}`));
    }));
    const H = HEROES[key], hs = s.heroes[key], stats = st.stats(key), elem = st.element(key), kit = st.kit(key);
    const inParty = s.party.includes(key);
    const xpNeed = xpToNext(hs.level);
    const stat = (label, v) => h('div.stat', h('span', label), h('b', v));
    const right = h('div.m-detail',
      h('div.hero-head', { style: { '--c': ELEMENTS[elem]?.color } },
        h('h2', H.name), h('div.sub', `${H.title} · ${SPECIES[H.species]?.label || H.species} · ${ELEMENTS[elem].name} · ${WEAPON_TYPES[H.weapon]?.name || H.weapon}`),
        h('div.lv', `Level ${hs.level}${hs.level >= HERO_MAX_LEVEL ? ' (max)' : ''}`), h('div.bar.xp', h('i', { style: { width: `${Math.min(1, hs.xp / xpNeed) * 100}%` } })), h('small', `${fmt(hs.xp)} / ${fmt(xpNeed)} XP`)),
      h('div.btns',
        h('button', { type: 'button', disabled: (inParty && s.party.length <= 1) || (!inParty && s.party.length >= MAX_PARTY) || null, onclick: () => this._toggleParty(key) }, inParty ? 'Remove from party' : 'Add to party'),
        inParty ? h('button', { type: 'button', disabled: g.party.cur.key === key || null, onclick: () => {
          const i = g.party.members.findIndex((m) => m.key === key);
          if (i >= 0) {
            g.party.switchCd = 0;
            g.party.switchTo(i);
          }
          this.show('party');
        } }, 'Lead') : null),
      key === 'wayfarer' ? this._attune() : null,
      h('div.stats', stat('HP', fmt(stats.hp)), stat('ATK', fmt(stats.atk)), stat('DEF', fmt(stats.def)), stat('Crit Rate', pct(stats.critRate)), stat('Crit DMG', pct(stats.critDmg)), stat('Energy Recharge', pct(stats.recharge)), stat(`${ELEMENTS[elem].name} DMG`, pct(stats.elemBonus)), stat('Physical DMG', pct(stats.physBonus))),
      h('div.kit', h('div', h('b', `E · ${kit.skill.name}`), h('p', kit.skill.desc)), h('div', h('b', `Q · ${kit.burst.name}`), h('p', `${kit.burst.desc} (${H.burstCost} energy)`))),
      this._weaponCard(key),
      this._relics(key),
      h('p.bio', H.bio));
    this.body.append(list, right);
  }
  _toggleParty(key) {
    const g = this.g, s = this.s;
    if (s.party.includes(key)) {
      if (s.party.length <= 1) return;
      const cur = g.party.cur.key;
      s.party = s.party.filter((k) => k !== key);
      s.active = Math.max(0, s.party.indexOf(cur === key ? s.party[0] : cur));
    } else if (s.party.length < MAX_PARTY) s.party.push(key);
    const before = g.party.cur?.key;
    g.party.sync();
    if (g.party.cur.key !== before) g.hero.setHero(g.party.cur.key);
    g.store.changed('party');
    this.show('party');
  }
  _attune() {
    const g = this.g, s = this.s;
    const have = ['gale', ...s.attunes.filter((e) => e !== 'gale')];
    return h('div.attune', h('span', 'Attunement:'), have.map((e) => h(`button.chip${s.attune === e ? '.on' : ''}`, { type: 'button', style: { '--c': ELEMENTS[e].color }, onclick: () => {
      s.attune = e;
      g.store.changed('attune');
      if (g.party.cur.key === 'wayfarer') g.hero.setHero('wayfarer');
      this.show('party');
    } }, ELEMENTS[e].name)), h('small', 'Each beacon you relight teaches the Wayfarer its element.'));
  }
  _weaponCard(key) {
    const st = this.g.store, s = this.s, w = st.weaponOf(key);
    const H = HEROES[key];
    const card = h('div.card');
    if (w) {
      const d = w.def;
      put(card, h('b', { style: { color: RARITY[d.rarity].color } }, `${d.name} · Lv ${w.inst.level}`), h('small', `${WEAPON_TYPES[d.typeKey || d.type]?.name} · ${RARITY[d.rarity].name} · ATK ${weaponAtk(d.rarity, w.inst.level)}`),
        d.sub ? h('small', Object.entries(d.sub).map(([k, v]) => sl(k, v)).join(', ')) : null, w.inst.rune ? h('small.rune', RUNES[w.inst.rune].text) : null, h('p', d.text || ''));
    }
    const open = this.sel.weapons === key;
    card.appendChild(h('button', { type: 'button', onclick: () => {
      this.sel.weapons = open ? null : key;
      this.show('party');
    } }, open ? 'Close' : 'Change weapon'));
    if (open) {
      const ok = s.weapons.filter((x) => H.anyWeapon || WEAPONS[x.id].type === H.weapon);
      card.appendChild(h('div.list', ok.map((x) => {
        const d = WEAPONS[x.id], who = st.wielder(x.uid);
        return h('div.row', h('div.r-main', h('b', { style: { color: RARITY[d.rarity].color } }, `${d.name} · Lv ${x.level}`), h('small', `${WEAPON_TYPES[d.type].name} · ATK ${weaponAtk(d.rarity, x.level)}${who ? ` · ${HEROES[who].name}` : ''}`)),
          h('button.buy', { type: 'button', disabled: who === key || null, onclick: () => {
            st.equipWeapon(key, x.uid);
            if (this.g.party.cur.key === key) this.g.hero.setHero(key);
            this.show('party');
          } }, who === key ? 'Equipped' : 'Equip'));
      })));
    }
    return card;
  }
  _relics(key) {
    const st = this.g.store, s = this.s, hs = s.heroes[key];
    const wrap = h('div.relics');
    for (const slot of RELIC_SLOTS) {
      const r = st.relic(hs.relics[slot.key]);
      const open = this.sel.relic === `${key}:${slot.key}`;
      const el = h(`div.relic${r ? `.r${r.rarity}` : '.empty'}`, h('b', slot.name), r ? [h('small', `${stars(r.rarity)} ${RELIC_SETS[r.set]?.name}`), h('small', sl(r.main.stat, r.main.value)), h('small.subs', r.subs.map((x) => sl(x.stat, x.value)).join(' · '))] : h('small', 'Empty'),
        h('button', { type: 'button', onclick: () => {
          this.sel.relic = open ? null : `${key}:${slot.key}`;
          this.show('party');
        } }, open ? 'Close' : r ? 'Change' : 'Equip'));
      wrap.appendChild(el);
      if (open) {
        const opts = s.relics.filter((x) => x.slot === slot.key).sort((a, b) => b.rarity - a.rarity);
        wrap.appendChild(h('div.list.relic-pick', r ? h('div.row', h('div.r-main', 'Take it off'), h('button.buy', { type: 'button', onclick: () => {
          st.unequipRelic(key, slot.key);
          this.show('party');
        } }, 'Unequip')) : null, opts.length ? opts.map((x) => {
          const who = st.relicWearer(x.uid);
          return h('div.row', h('div.r-main', h('b', `${stars(x.rarity)} ${RELIC_SETS[x.set]?.name}`), h('small', `${sl(x.main.stat, x.main.value)} · ${x.subs.map((y) => sl(y.stat, y.value)).join(', ')}`), who ? h('small', `Worn by ${HEROES[who].name}`) : null),
            h('button.buy', { type: 'button', disabled: who === key || null, onclick: () => {
              st.equipRelic(key, x.uid);
              this.show('party');
            } }, who === key ? 'Worn' : 'Wear'),
            !who ? h('button.sell', { type: 'button', onclick: () => {
              const v = st.sellRelic(x.uid);
              this.ui.toast(`Sold for ${v} marks.`);
              this.show('party');
            } }, 'Sell') : null);
        }) : h('p.empty', 'No relics for this slot yet. Bosses, chests and quests give them.')));
      }
    }
    // Set bonuses in effect.
    const sets = {};
    for (const slot of RELIC_SLOTS) {
      const r = st.relic(hs.relics[slot.key]);
      if (r) sets[r.set] = (sets[r.set] || 0) + 1;
    }
    const lines = Object.entries(sets).filter(([, n]) => n >= 2).map(([k, n]) => h('small.set', `${RELIC_SETS[k].name} (${n}): ${Object.entries(RELIC_SETS[k].two).map(([a, b]) => sl(a, b)).join(', ')}${n >= 4 ? `; ${RELIC_SETS[k].text4}` : ''}`));
    return h('div', h('h3', 'Relics'), wrap, lines);
  }

  // ---- the bag ----------------------------------------------------------------------------
  _bag() {
    const g = this.g, st = g.store, s = this.s;
    const cat = this.sel.bagCat || 'all';
    const chips = h('div.chips', BAG_CATS.map(([k, l]) => h(`button.chip${cat === k ? '.on' : ''}`, { type: 'button', onclick: () => {
      this.sel.bagCat = k;
      this.show('bag');
    } }, l)), h(`button.chip${cat === 'cook' ? '.on' : ''}`, { type: 'button', onclick: () => {
      this.sel.bagCat = 'cook';
      this.show('bag');
    } }, 'Cook'));
    if (cat === 'cook') {
      this.body.append(chips, h('p.hint', 'A Keeper\'s travel kit: cook any recipe you know, anywhere.'), this.cookList(() => this.show('bag')));
      return;
    }
    const kindOf = (it) => (RUNES[it.id] ? 'rune' : it.kind);
    const ids = Object.keys(s.bag).filter((k) => ITEMS[k] && (cat === 'all' || kindOf(ITEMS[k]) === cat)).sort((a, b) => ITEMS[a].kind.localeCompare(ITEMS[b].kind) || ITEMS[a].name.localeCompare(ITEMS[b].name));
    const sel = ids.includes(this.sel.item) ? this.sel.item : ids[0];
    const grid = h('div.grid', ids.map((k) => h(`button.cell.k-${ITEMS[k].kind}${k === sel ? '.on' : ''}`, { type: 'button', title: ITEMS[k].name, onclick: () => {
      this.sel.item = k;
      this.show('bag');
    } }, h('span.nm', ITEMS[k].name), h('span.ct', `×${st.count(k)}`))));
    let detail = h('p.empty', 'Your bag is empty.');
    if (sel) {
      const it = ITEMS[sel];
      const usable = it.heal || it.mana || it.buff || it.revive || it.oil || it.cleanse;
      detail = h('div.card', h('b', it.name), h('small', `${it.kind}${it.price ? ` · worth ${it.price} marks` : ''}`), h('p', it.desc),
        usable ? h('button.big', { type: 'button', onclick: () => {
          g.useItem(sel);
          this.show('bag');
        } }, it.kind === 'food' ? 'Eat' : it.kind === 'oil' ? 'Coat your blade' : 'Use') : null,
        it.kind === 'bomb' ? h('small.hint', 'Throw flasks and kits with G.') : null);
    }
    const buffs = [];
    if (s.food && s.food.until > s.playTime) buffs.push(h('small', `Well fed: ${ITEMS[s.food.id]?.name} (${Math.ceil((s.food.until - s.playTime) / 60)} min)`));
    if (s.blessing && s.blessing.until > s.playTime) buffs.push(h('small', `Blessed: ${FAITHS[s.blessing.faith]?.blessing.name} (${Math.ceil((s.blessing.until - s.playTime) / 60)} min)`));
    this.body.append(chips, h('div.bag', grid, h('div.m-detail', detail, buffs)));
  }
  // Recipes you know, ready to cook.
  cookList(after) {
    const g = this.g, st = g.store, s = this.s;
    const rows = s.recipes.filter((k) => RECIPES[k] && ITEMS[k]).map((k) => {
      const need = RECIPES[k], ok = Object.entries(need).every(([i, n]) => st.count(i) >= n);
      return h('div.row', h('div.r-main', h('b', ITEMS[k].name), h('small', ITEMS[k].desc), h('div.needs', Object.entries(need).map(([i, n]) => h(`span.need${st.count(i) >= n ? '.ok' : '.no'}`, `${ITEMS[i]?.name || i} ${st.count(i)}/${n}`)))),
        h('span.r-own', `have ${st.count(k)}`),
        h('button.buy', { type: 'button', disabled: !ok || null, onclick: () => {
          for (const [i, n] of Object.entries(need)) st.take(i, n);
          st.give(k, 1);
          g.sfx.potion();
          this.ui.toast(`Cooked ${ITEMS[k].name}.`, 'reward');
          after();
        } }, 'Cook'));
    });
    return h('div.list', rows.length ? rows : h('p.empty', 'You know no recipes yet. Cooks and innkeepers will teach you.'));
  }

  // ---- quests ------------------------------------------------------------------------------
  _quests() {
    const g = this.g, s = this.s, Q = g.quests;
    const active = Q.active().sort((a, b) => (QUESTS[a].kind === 'main' ? 0 : 1) - (QUESTS[b].kind === 'main' ? 0 : 1));
    const done = Q.done();
    const sel = this.sel.quest && QUESTS[this.sel.quest] && s.quests[this.sel.quest] ? this.sel.quest : s.tracked || active[0];
    const item = (id) => h(`button.li${id === sel ? '.on' : ''}${QUESTS[id].kind === 'main' ? '.main' : ''}`, { type: 'button', onclick: () => {
      this.sel.quest = id;
      this.show('quests');
    } }, h('span.n', QUESTS[id].title), h('small', `${REGIONS.find((r) => r.key === QUESTS[id].region)?.name || ''}${s.tracked === id ? ' · tracked' : ''}`));
    const list = h('div.m-list', h('h3', `Active (${active.length})`), active.map(item), h('h3', `Completed (${done.length})`), done.slice(-30).reverse().map(item));
    let detail = h('p.empty', 'No quests yet. Look for people marked ! on the minimap.');
    if (sel) {
      const q = QUESTS[sel], qs = s.quests[sel];
      const steps = q.steps.slice(0, Math.min(qs.step + 1, q.steps.length)).map((st, i) => {
        if (['give', 'recruit', 'flag', 'familiar'].includes(st.type)) return null;
        const cur = i === qs.step && !qs.done;
        const label = cur ? Q.text(sel) : st.text || (st.type === 'talk' ? `Spoke with ${NAMES(st.npc)}` : st.type);
        return h(`li${cur ? '.cur' : '.done'}`, label);
      });
      const r = q.rewards || {};
      detail = h('div.card.quest', h('h2', q.title), h('small', `${q.kind === 'main' ? 'Story' : 'Side quest'} · ${REGIONS.find((x) => x.key === q.region)?.name || ''}`), h('p', q.summary || ''),
        h('ul.steps', steps), h('small', `Rewards: ${[r.xp && `${r.xp} XP`, r.marks && `${r.marks} marks`, r.weapon && WEAPONS[r.weapon]?.name, r.relic && 'a relic', ...Object.entries(r.items || {}).map(([k, n]) => `${ITEMS[k]?.name} ×${n}`)].filter(Boolean).join(', ')}`),
        !qs.done ? h('button.big', { type: 'button', disabled: s.tracked === sel || null, onclick: () => {
          s.tracked = sel;
          this.show('quests');
        } }, s.tracked === sel ? 'Tracked' : 'Track') : h('p.hint', 'Completed.'));
    }
    this.body.append(list, h('div.m-detail', detail));
  }

  // ---- the map ----------------------------------------------------------------------------
  _map() {
    const g = this.g, w = g.world, s = this.s;
    // Fit the page: the map is square, beside a legend column.
    const narrow = innerWidth <= 900;
    const size = Math.round(Math.max(260, Math.min(this.body.clientHeight - 34, this.body.clientWidth - (narrow ? 34 : 300), 900)));
    const cv = h('canvas.bigmap', { width: size, height: size });
    const k = size / (w.half * 2);
    const P = (x, z) => [(x + w.half) * k, (z + w.half) * k];
    const ctx = cv.getContext('2d');
    if (this.ui.hud.map) ctx.drawImage(this.ui.hud.map, 0, 0, size, size);
    ctx.textAlign = 'center';
    // Region names.
    ctx.font = 'italic 600 14px "Alegreya Sans", sans-serif';
    for (const r of REGIONS) {
      const [x, y] = P(r.center[0], r.center[1]);
      ctx.fillStyle = 'rgba(20,16,10,0.55)';
      ctx.fillText(r.name, x + 1, y + 1);
      ctx.fillStyle = 'rgba(255,244,220,0.8)';
      ctx.fillText(r.name, x, y);
    }
    const marks = [];
    const icon = (x, z, color, rad, label, kind, poi) => {
      const [px, py] = P(x, z);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#140f08';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (kind === 'diamond') {
        ctx.moveTo(px, py - rad);
        ctx.lineTo(px + rad, py);
        ctx.lineTo(px, py + rad);
        ctx.lineTo(px - rad, py);
        ctx.closePath();
      } else ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      marks.push({ px, py, label, poi });
    };
    ctx.font = '600 11px "Alegreya Sans", sans-serif';
    for (const st of w.plan.settlements) {
      icon(st.x, st.z, '#fff0d0', 4, st.name);
      const [px, py] = P(st.x, st.z);
      ctx.fillStyle = '#1a140c';
      ctx.fillText(st.name, px + 1, py - 7);
      ctx.fillStyle = '#fff6e4';
      ctx.fillText(st.name, px, py - 8);
    }
    for (const p of w.plan.pois) {
      if (p.kind === 'waystone') icon(p.x, p.z, s.waystones[p.key] ? '#7ad8ff' : '#56646c', 4.5, s.waystones[p.key] ? `${p.name}: click to travel` : `${p.name} (not attuned)`, 'diamond', s.waystones[p.key] ? p : null);
      else if (p.kind === 'beacon') icon(p.x, p.z, s.beacons[p.key] ? '#ffb040' : '#777', 5, `${BEACON_NAME[p.key] || p.name}${s.beacons[p.key] ? ' (burning)' : ' (dark)'}`);
      else if (p.kind === 'lair') icon(p.x, p.z, s.bosses[p.key] ? '#555' : '#b03ad8', 4, `${p.name}${s.bosses[p.key] ? ' (defeated)' : ''}`);
    }
    for (const [key, b] of Object.entries(g.towns.beacons)) if (!w.plan.pois.some((p) => p.kind === 'beacon' && p.key === key)) icon(b.x, b.z, s.beacons[key] ? '#ffb040' : '#777', 5, BEACON_NAME[key]);
    const t = g.quests.target();
    if (t) icon(t.x, t.z, '#ffd860', 7, `Quest: ${t.name || ''}`, 'diamond');
    const [hx, hy] = P(g.hero.x, g.hero.z);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const tip = h('div.maptip', 'Hover over a place. Click an attuned waystone to travel there.');
    const near = (e) => {
      const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * size, y = ((e.clientY - r.top) / r.height) * size;
      let best = null, bd = 12;
      for (const m of marks) {
        const d = Math.hypot(m.px - x, m.py - y);
        if (d < bd) {
          bd = d;
          best = m;
        }
      }
      return best;
    };
    cv.addEventListener('mousemove', (e) => {
      const m = near(e);
      tip.textContent = m ? m.label : 'Hover over a place. Click an attuned waystone to travel there.';
      cv.style.cursor = m?.poi ? 'pointer' : 'default';
    });
    cv.addEventListener('click', (e) => {
      const m = near(e);
      if (m?.poi) g.travel(m.poi);
    });
    const attuned = Object.keys(s.waystones).length;
    const legend = h('div.m-detail.legend', h('h3', 'Legend'), h('p', '◆ blue: waystone (attuned) · ◆ grey: not yet attuned'), h('p', '● orange: a burning beacon · grey: still dark'), h('p', '● violet: a lair'), h('p', '◆ gold: your tracked quest'),
      h('p.hint', `${attuned} waystone${attuned === 1 ? '' : 's'} attuned. Touch a waystone (F) to attune it.`), tip);
    this.body.append(h('div.mapwrap', cv), legend);
  }

  // ---- Paths, familiars, gadgets -------------------------------------------------------------
  _paths() {
    const g = this.g, st = g.store, s = this.s;
    const learned = Object.keys(s.paths);
    const pathCards = learned.length ? learned.map((pk) => {
      const P = PATHS[pk], pr = s.paths[pk], active = s.path === pk;
      const need = pr.rank < PATH_MAX_RANK ? pathXpToNext(pr.rank) : 0;
      return h(`div.card.path${active ? '.on' : ''}`, { style: { '--c': P.color } },
        h('b', `${P.name} · rank ${pr.rank}`), h('small', SCHOOLS[P.school]?.name), h('div.bar.xp', h('i', { style: { width: need ? `${(pr.xp / need) * 100}%` : '100%' } })),
        h('small', P.passive?.text || ''),
        h('ul.spells', P.spells.map((k, i) => h(`li${pr.rank >= PATH_SPELL_RANKS[i] ? '' : '.locked'}`, h('b', SPELLS[k].name), ` (${SPELLS[k].mana} mana, ${SPELLS[k].cd}s) `, pr.rank >= PATH_SPELL_RANKS[i] ? SPELLS[k].desc : `Unlocks at rank ${PATH_SPELL_RANKS[i]}.`))),
        active ? h('small.hint', 'Active: X casts, V picks the next spell.') : h('button', { type: 'button', onclick: () => {
          st.setPath(pk);
          this.show('paths');
        } }, 'Make active'));
    }) : h('p.empty', 'You have not learned a Path. Trainers teach them: the Starfall Arcanum has many, and others hide in odd corners of the world.');
    const all = h('div.list', Object.entries(PATHS).filter(([k]) => !s.paths[k]).map(([k, P]) => h('div.row', h('div.r-main', h('b', P.name), h('small', `${SCHOOLS[P.school]?.name} · ${P.desc}`)))));
    const fams = s.familiars.length ? h('div.list', h('div.row', h('div.r-main', h('b', 'None')), h('button.buy', { type: 'button', disabled: !s.familiar || null, onclick: () => {
      st.setFamiliar(null);
      g.foes.setFamiliar(null);
      this.show('paths');
    } }, s.familiar ? 'Choose' : 'Chosen')), s.familiars.map((k) => h('div.row', h('div.r-main', h('b', FAMILIARS[k].name), h('small', FAMILIARS[k].text)),
      h('button.buy', { type: 'button', disabled: s.familiar === k || null, onclick: () => {
        st.setFamiliar(k);
        g.foes.setFamiliar(k);
        this.show('paths');
      } }, s.familiar === k ? 'With you' : 'Choose')))) : h('p.empty', 'No familiars yet.');
    const gadgets = Object.keys(s.gadgets).filter((k) => s.gadgets[k] && ITEMS[k]);
    this.body.append(h('div.m-detail', h('h3', 'Your Paths'), pathCards, h('h3', 'Other Paths'), all),
      h('div.m-detail', h('h3', 'Familiars'), fams, h('h3', 'Gadgets'), gadgets.length ? h('div.list', gadgets.map((k) => h('div.row', h('div.r-main', h('b', ITEMS[k].name), h('small', ITEMS[k].desc))))) : h('p.empty', 'Artificers can build you spring-boots, gliders and more.')));
  }

  // ---- the codex -------------------------------------------------------------------------
  _codex() {
    const s = this.s, part = this.sel.codex || 'factions';
    const parts = [['factions', 'Factions'], ['faiths', 'Faiths & gods'], ['peoples', 'Peoples'], ['bestiary', 'Bestiary'], ['elements', 'Elements'], ['history', 'History']];
    const chips = h('div.chips', parts.map(([k, l]) => h(`button.chip${part === k ? '.on' : ''}`, { type: 'button', onclick: () => {
      this.sel.codex = k;
      this.show('codex');
    } }, l)));
    let body;
    if (part === 'factions') {
      body = Object.entries(FACTIONS).map(([k, f]) => {
        const v = s.rep[k] || 0, lv = f.ranks ? `Rank ${guildRank(v)}` : repLevel(v).name;
        return h('div.card', { style: { '--c': f.color } }, h('b', f.name), h('small', `${f.kind}${f.leader ? ` · ${f.leader}` : ''} · ${lv} (${v})`), h('p', f.desc));
      });
    } else if (part === 'faiths') {
      body = [Object.values(FAITHS).map((f) => h('div.card', h('b', f.name), h('small', `Symbol: ${f.symbol}`), h('p', f.desc), f.blessing ? h('small', `Blessing: ${f.blessing.name}. ${f.blessing.text}`) : null)),
        h('h3', 'The gods'), Object.values(GODS).map((gd) => h('div.card', h('b', `${gd.name}, ${gd.title}`), h('small', gd.domain), h('p', gd.desc)))];
    } else if (part === 'peoples') {
      body = Object.entries(SPECIES_LORE).map(([k, t]) => h('div.card', h('b', SPECIES[k]?.label || k), h('p', t)));
    } else if (part === 'bestiary') {
      const seen = Object.keys(s.kills).filter((k) => CREATURES[k] || BOSSES[k]).sort();
      body = seen.length ? seen.map((k) => {
        const c = CREATURES[k] || BOSSES[k];
        return h('div.card', h('b', c.name), h('small', `Defeated: ${s.kills[k]}${c.faction ? ` · ${FACTIONS[c.faction]?.name || c.faction}` : ''}`), c.lore ? h('p', c.lore) : null);
      }) : h('p.empty', 'Defeat creatures to fill the bestiary.');
    } else if (part === 'elements') {
      body = [Object.values(ELEMENTS).map((e) => h('div.card', { style: { '--c': e.color } }, h('b', e.name), h('p', e.desc))), h('h3', 'Reactions'), Object.values(REACTIONS).map((r) => h('div.card', { style: { '--c': r.color } }, h('b', r.name), h('p', r.desc)))];
    } else body = HISTORY.map((x) => h('div.card', h('b', x.title), h('p', x.text)));
    this.body.append(chips, h('div.codex', body));
  }

  // ---- settings ---------------------------------------------------------------------------
  _settings() {
    const g = this.g, s = this.s, set = s.settings;
    const row = (label, ctl) => h('label.set', h('span', label), ctl);
    const q = localStorage.getItem('lanternfall.quality') || g.R.quality.key;
    const quality = h('select', { onchange: (e) => {
      localStorage.setItem('lanternfall.quality', e.target.value);
      this.ui.toast('Quality changes when the game reloads (Save & reload below).');
    } }, ['low', 'medium', 'high'].map((k) => h('option', { value: k, selected: q === k || null }, k[0].toUpperCase() + k.slice(1))));
    const sens = h('input', { type: 'range', min: '0.3', max: '2.5', step: '0.05', value: String(set.sens), oninput: (e) => {
      set.sens = Number(e.target.value);
      g.input.sens = set.sens;
    } });
    const inv = h('input', { type: 'checkbox', checked: set.invertY || null, onchange: (e) => {
      set.invertY = e.target.checked;
      g.input.invertY = set.invertY;
    } });
    const vol = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(set.volume), oninput: (e) => {
      set.volume = Number(e.target.value);
      if (g.sfx.master) g.sfx.master.gain.value = 0.5 * set.volume;
    } });
    const mute = h('input', { type: 'checkbox', checked: set.muted || null, onchange: (e) => {
      set.muted = e.target.checked;
      g.sfx.setMuted(set.muted);
    } });
    const fps = h('input', { type: 'checkbox', checked: set.fps || null, onchange: (e) => {
      set.fps = e.target.checked;
    } });
    const keys = [['WASD', 'Move'], ['Mouse', 'Look'], ['Left click', 'Attack (hold for a charged attack)'], ['E', 'Skill'], ['Q', 'Burst'], ['X / V', 'Cast spell / next spell'], ['G', 'Throw a flask or kit'], ['Space', 'Jump, glide in the air, leap off walls'], ['Shift', 'Dash (hold to sprint)'], ['Ctrl', 'Walk quietly'], ['F', 'Talk, gather, open, relight'], ['R / right click', 'Lock on'], ['Z', 'Quick heal'], ['1 to 4', 'Switch hero'], ['C B J M P K', 'Heroes, bag, quests, map, Paths, codex'], ['Esc', 'This book']];
    this.body.append(h('div.m-detail', h('h3', 'Settings'), row('Graphics quality', quality), row('Mouse sensitivity', sens), row('Invert vertical look', inv), row('Volume', vol), row('Mute', mute), row('Show frame rate', fps),
      h('div.btns', h('button', { type: 'button', onclick: () => {
        g.save();
        this.ui.toast('Saved.');
      } }, 'Save now'), h('button', { type: 'button', onclick: () => {
        g.save();
        location.reload();
      } }, 'Save & reload'), h('button.danger', { type: 'button', onclick: () => {
        g.save();
        location.reload();
      } }, 'Save & quit to title')),
      h('p.hint', `Played ${Math.floor(s.playTime / 3600)}h ${Math.floor((s.playTime % 3600) / 60)}m · Day ${g.clock.day + 1} · The game saves itself often.`)),
      h('div.m-detail', h('h3', 'Controls'), h('table.keys', keys.map(([k, v]) => h('tr', h('td', h('kbd', k)), h('td', v))))));
  }
}

function NAMES(key) {
  return NPCS[key]?.name || HEROES[key]?.name || key;
}
