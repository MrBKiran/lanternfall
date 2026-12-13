// The heads-up display: the party and its health, stamina, skills, spells and
// mana; the minimap and quest tracker with an on-screen waypoint; enemy and boss
// health bars; toasts, banners, pickups and the interact prompt. Also paints the
// world map once, for the minimap and the big map.
import * as THREE from 'three';
import { h, clear, fmt } from './dom.js';
import { HEROES } from '../data/heroes.js';
import { ITEMS } from '../data/items.js';
import { REGIONS } from '../data/regions.js';
import { ELEMENTS } from '../data/lore.js';
import { QUESTS } from '../data/quests.js';
import { MANA_MAX } from '../data/magic.js';

const tmp = new THREE.Vector3();
const MINI_R = 170; // metres shown from the centre of the minimap

// Paints the whole continent into a canvas: water by depth, land by region,
// hill shading, forests, snow and roads.
export function paintWorldMap(world, size = 768) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const half = world.half, step = (half * 2) / size;
  const tints = REGIONS.map((r) => new THREE.Color(r.tint));
  const waters = REGIONS.map((r) => new THREE.Color(r.water));
  const deep = new THREE.Color('#0d2a40');
  const forest = new THREE.Color('#2d4f2a'), road = new THREE.Color('#c9b48a'), snow = new THREE.Color('#eef2f6'), sand = new THREE.Color('#d8c89a'), rock = new THREE.Color('#8a8478');
  const c = new THREE.Color();
  const prev = new Float32Array(size);
  for (let j = 0; j < size; j++) {
    const z = -half + (j + 0.5) * step;
    let left = 0;
    for (let i = 0; i < size; i++) {
      const x = -half + (i + 0.5) * step;
      const hgt = world.heightAt(x, z), wat = world.waterAt(x, z), ri = world.regionAt(x, z);
      const R = REGIONS[ri];
      if (wat > hgt + 0.05) {
        const d = Math.min(1, (wat - hgt) / 30);
        c.copy(waters[ri]).lerp(deep, d * 0.7).multiplyScalar(1.15 - d * 0.3);
      } else {
        c.copy(tints[ri]);
        if (R.desert) c.lerp(sand, R.desert * 0.8);
        const f = world.forestAt(x, z);
        if (f > 0.2) c.lerp(forest, Math.min(1, (f - 0.2) * 1.4) * 0.7);
        if (wat > hgt - 1.5 && R.beach) c.lerp(sand, 0.5);
        const sl = world.slopeAt(x, z);
        if (sl > 0.6) c.lerp(rock, Math.min(1, (sl - 0.6) * 1.5));
        const snowLine = 190 - (R.cold || 0) * 150;
        if (hgt > snowLine) c.lerp(snow, Math.min(1, (hgt - snowLine) / 40));
        if (world.roadAt(x, z) > 0.45) c.lerp(road, 0.75);
        // Light from the north-west.
        const up = j ? prev[i] : hgt, lf = i ? left : hgt;
        c.multiplyScalar(1 + Math.max(-0.35, Math.min(0.35, (up - hgt + (lf - hgt)) * 0.035)));
      }
      prev[i] = hgt;
      left = hgt;
      const k = (j * size + i) * 4;
      img.data[k] = Math.min(255, c.r * 255);
      img.data[k + 1] = Math.min(255, c.g * 255);
      img.data[k + 2] = Math.min(255, c.b * 255);
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

export class Hud {
  constructor(g, root) {
    this.g = g;
    this.root = root;
    this.map = null;
    this._miniT = 0;
    this._bars = [];
    this._toasts = [];
    this._bannerT = 0;
    this._pickups = [];
    this._rows = [];
    this._build();
  }

  _build() {
    const r = this.root;
    clear(r);
    // Top left: minimap, where and when.
    this.mini = h('canvas.minimap', { width: 180, height: 180 });
    this.where = h('div.where');
    this.when = h('div.when');
    r.appendChild(h('div.hud-mini', this.mini, this.where, this.when));
    // Top right: the tracked quest.
    this.trTitle = h('div.tr-title');
    this.trText = h('div.tr-text');
    this.trDist = h('div.tr-dist');
    this.tracker = h('div.hud-tracker', this.trTitle, this.trText, this.trDist);
    r.appendChild(this.tracker);
    // Right: the party.
    this.partyEl = h('div.hud-party');
    r.appendChild(this.partyEl);
    // Bottom: the active hero.
    this.vName = h('div.v-name');
    this.vHp = h('i');
    this.vShield = h('b');
    this.vHpText = h('span');
    this.vSta = h('i');
    this.staEl = h('div.bar.sta', this.vSta);
    this.vitals = h('div.hud-vitals', this.vName, h('div.bar.hp', this.vHp, this.vShield, this.vHpText), this.staEl);
    r.appendChild(this.vitals);
    // Bottom right: skill, burst, spell, gadget.
    const slot = (key, cls) => {
      const fill = h('div.fill'), cd = h('div.cd'), lbl = h('div.lbl');
      const el = h(`div.slot.${cls}`, fill, cd, h('span.key', key), lbl);
      return { el, fill, cd, lbl };
    };
    this.sSkill = slot('E', 'skill');
    this.sBurst = slot('Q', 'burst');
    this.sSpell = slot('X', 'spell');
    this.sGadget = slot('G', 'gadget');
    this.manaFill = h('i');
    this.spellName = h('div.spell-name');
    r.appendChild(h('div.hud-skills', h('div.slots', this.sGadget.el, this.sSpell.el, this.sSkill.el, this.sBurst.el), h('div.mana-wrap', this.spellName, h('div.bar.mana', this.manaFill))));
    // Middle: boss bar, banner, prompt, toasts, pickups, waypoint, enemy bars.
    this.bossName = h('div.boss-name');
    this.bossFill = h('i');
    this.bossShield = h('b');
    this.bossEl = h('div.hud-boss.hidden', this.bossName, h('div.bar.boss', this.bossFill, this.bossShield));
    this.bannerEl = h('div.hud-banner');
    this.promptEl = h('div.hud-prompt.hidden');
    this.toastEl = h('div.hud-toasts');
    this.pickEl = h('div.hud-pickups');
    this.wpDist = h('span');
    this.wp = h('div.waypoint.hidden', h('i'), this.wpDist);
    this.barsEl = h('div.hud-ebars');
    this.lockEl = h('div.lockon.hidden');
    r.append(this.barsEl, this.wp, this.lockEl, this.bossEl, this.bannerEl, this.promptEl, this.toastEl, this.pickEl);
    this._partyKeys = '';
  }

  // ---- messages -----------------------------------------------------------------------
  toast(msg, cls = '') {
    const el = h(`div.toast.${cls || 'plain'}`, msg);
    this.toastEl.appendChild(el);
    this._toasts.push({ el, t: 4.5 });
    while (this._toasts.length > 5) this._toasts.shift().el.remove();
  }
  banner(text, cls = '') {
    clear(this.bannerEl).appendChild(h(`div.banner.${cls || 'plain'}`, text));
    this.bannerEl.classList.add('show');
    this._bannerT = 3.2;
  }
  pickup(id, n) {
    const it = ITEMS[id];
    if (!it) return;
    const same = this._pickups.find((p) => p.id === id);
    if (same) {
      same.n += n;
      same.t = 3;
      same.el.textContent = `+${same.n}  ${it.name}`;
      return;
    }
    const el = h('div.pick', `+${n}  ${it.name}`);
    this.pickEl.appendChild(el);
    this._pickups.push({ id, n, el, t: 3 });
    while (this._pickups.length > 6) this._pickups.shift().el.remove();
  }
  prompt(text) {
    if (!text) {
      this.promptEl.classList.add('hidden');
      return;
    }
    this.promptEl.classList.remove('hidden');
    if (this.promptEl._t !== text) {
      clear(this.promptEl).append(h('span.k', 'F'), text);
      this.promptEl._t = text;
    }
  }
  bossBar(f) {
    this.boss = f;
    this.bossEl.classList.toggle('hidden', !f);
    if (f) this.bossName.textContent = `${f.name}  ·  Lv ${f.level}`;
  }
  show(on) {
    this.root.classList.toggle('hidden', !on);
  }

  // ---- per frame ------------------------------------------------------------------------
  update(dt) {
    const g = this.g;
    this._timers(dt);
    if (!g.store || g.mode !== 'play') return;
    const s = g.store.s, party = g.party, m = party.cur, hero = g.hero;
    // Vitals.
    const st = party.stats(m.key), hp = m.hpFrac * st.hp;
    this.vName.textContent = `${HEROES[m.key].name}  ·  Lv ${s.heroes[m.key].level}`;
    this.vHp.style.width = `${m.hpFrac * 100}%`;
    this.vShield.style.width = m.shield ? `${Math.min(1, m.shield.hp / st.hp) * 100}%` : '0';
    this.vHpText.textContent = `${fmt(hp)} / ${fmt(st.hp)}`;
    const sf = hero.stamina / hero.staminaMax;
    this.vSta.style.width = `${sf * 100}%`;
    this.staEl.classList.toggle('faded', sf >= 0.999);
    // Skills.
    const H = HEROES[m.key], kit = g.store.kit(m.key), elem = g.store.element(m.key), col = ELEMENTS[elem]?.color || '#fff';
    this.sSkill.lbl.textContent = kit.skill?.name || '';
    this.sSkill.cd.textContent = m.cd > 0 ? m.cd.toFixed(m.cd < 3 ? 1 : 0) : '';
    this.sSkill.el.classList.toggle('cooling', m.cd > 0);
    this.sSkill.el.style.setProperty('--c', col);
    this.sSkill.fill.style.height = m.cd > 0 ? `${(1 - m.cd / H.skillCd) * 100}%` : '100%';
    const ef = m.energy / party.burstCost(m);
    this.sBurst.lbl.textContent = kit.burst?.name || '';
    this.sBurst.fill.style.height = `${Math.min(1, ef) * 100}%`;
    this.sBurst.el.classList.toggle('ready', ef >= 1);
    this.sBurst.el.style.setProperty('--c', col);
    const sp = g.store.currentSpell();
    if (sp) {
      const cd = hero.spellCd[sp.key] || 0;
      this.sSpell.el.classList.remove('hidden');
      this.sSpell.lbl.textContent = `${sp.mana} mana`;
      this.sSpell.cd.textContent = cd > 0 ? cd.toFixed(cd < 3 ? 1 : 0) : '';
      this.sSpell.el.classList.toggle('cooling', cd > 0 || s.mana < sp.mana);
      this.spellName.textContent = `${sp.name}  ·  V: next spell`;
    } else {
      this.sSpell.el.classList.add('hidden');
      this.spellName.textContent = s.path ? '' : 'No Path learned yet';
    }
    this.manaFill.style.width = `${(s.mana / MANA_MAX) * 100}%`;
    const bombs = ['fire_bomb', 'frost_bomb', 'shock_bomb', 'turret_kit'].reduce((a, k) => a + g.store.count(k), 0);
    const gaunt = g.store.gadget('storm_gauntlet');
    this.sGadget.el.classList.toggle('hidden', !bombs && !gaunt);
    this.sGadget.lbl.textContent = bombs ? `×${bombs}` : 'Grapple';
    this.sGadget.cd.textContent = hero.gadgetCd > 0 ? hero.gadgetCd.toFixed(1) : '';
    this._party();
    this._boss();
    this._enemyBars();
    this._tracker();
    this._miniT -= dt;
    if (this._miniT <= 0) {
      this._miniT = 0.1;
      this._minimap();
    }
    // The prompt for F.
    const it = !g.ui.modal && hero.alive ? g.interactable() : null;
    this.prompt(it ? it.label : null);
  }
  _timers(dt) {
    for (let i = this._toasts.length - 1; i >= 0; i--) {
      const t = this._toasts[i];
      t.t -= dt;
      if (t.t < 0.5) t.el.style.opacity = String(Math.max(0, t.t / 0.5));
      if (t.t <= 0) {
        t.el.remove();
        this._toasts.splice(i, 1);
      }
    }
    for (let i = this._pickups.length - 1; i >= 0; i--) {
      const p = this._pickups[i];
      p.t -= dt;
      if (p.t <= 0) {
        p.el.remove();
        this._pickups.splice(i, 1);
      }
    }
    if (this._bannerT > 0) {
      this._bannerT -= dt;
      if (this._bannerT <= 0) this.bannerEl.classList.remove('show');
    }
  }
  _party() {
    const g = this.g, P = g.party;
    const keys = P.members.map((m) => m.key).join(',');
    if (keys !== this._partyKeys) {
      this._partyKeys = keys;
      clear(this.partyEl);
      this._rows = P.members.map((m, i) => {
        const col = ELEMENTS[g.store.element(m.key)]?.color || '#fff';
        const fill = h('i');
        const row = h('div.pm', h('span.k', String(i + 1)), h('span.dot'), h('span.n', HEROES[m.key].name.split(' ')[0]), h('div.bar.php', fill));
        row.style.setProperty('--c', col);
        this.partyEl.appendChild(row);
        return { row, fill, key: m.key };
      });
    }
    for (const r of this._rows) {
      const m = P.members.find((x) => x.key === r.key);
      if (!m) continue;
      r.fill.style.width = `${m.hpFrac * 100}%`;
      r.row.classList.toggle('active', m === P.cur);
      r.row.classList.toggle('dead', m.dead);
      r.row.classList.toggle('burst', m.energy >= P.burstCost(m));
    }
  }
  _boss() {
    const f = this.boss;
    if (!f) return;
    if (!f.alive) {
      this.bossBar(null);
      return;
    }
    this.bossFill.style.width = `${(f.hp / f.maxHp) * 100}%`;
    this.bossShield.style.width = f.shieldHp > 0 ? `${Math.min(1, f.shieldHp / (f.maxHp * 0.3)) * 100}%` : '0';
  }
  // Health bars over foes that are fighting or hurt.
  _enemyBars() {
    const g = this.g, cam = g.camera, hp = g.hero.pos, W = innerWidth, Hh = innerHeight;
    let n = 0;
    for (const e of g.foes.list) {
      if (n >= 10) break;
      if (!e.alive || e.hidden || e.boss || e.friendly) continue;
      if (!e.aggro && e.hp >= e.maxHp) continue;
      const dx = e.x - hp.x, dz = e.z - hp.z;
      if (dx * dx + dz * dz > 45 * 45) continue;
      tmp.set(e.x, e.y + (e.height || 1.6) + 0.45, e.z).project(cam);
      if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1) continue;
      let b = this._bars[n];
      if (!b) {
        const fill = h('i'), shield = h('b'), lvl = h('span.lv'), aura = h('span.aura');
        const el = h('div.ebar', lvl, aura, h('div.bar', fill, shield));
        this.barsEl.appendChild(el);
        b = this._bars[n] = { el, fill, shield, lvl, aura };
      }
      b.el.style.display = '';
      b.el.style.transform = `translate(${((tmp.x + 1) / 2) * W}px, ${((1 - tmp.y) / 2) * Hh}px) translate(-50%, -100%)`;
      b.fill.style.width = `${(e.hp / e.maxHp) * 100}%`;
      b.shield.style.width = e.shieldHp > 0 ? `${Math.min(1, e.shieldHp / (e.maxHp * 0.3)) * 100}%` : '0';
      const lv = e.elite ? `${e.name} · ${e.level}` : `${e.level}`;
      if (b.lvl.textContent !== lv) b.lvl.textContent = lv;
      b.el.classList.toggle('elite', !!e.elite);
      b.aura.style.background = e.aura ? ELEMENTS[e.aura]?.color || 'transparent' : 'transparent';
      n++;
    }
    for (let i = n; i < this._bars.length; i++) this._bars[i].el.style.display = 'none';
    // The lock-on mark.
    const lt = g.cam.lockTarget;
    if (lt && lt.alive) {
      tmp.set(lt.x, lt.y + (lt.height || 1.6) * 0.6, lt.z).project(cam);
      this.lockEl.classList.toggle('hidden', tmp.z > 1);
      this.lockEl.style.transform = `translate(${((tmp.x + 1) / 2) * W}px, ${((1 - tmp.y) / 2) * Hh}px) translate(-50%, -50%)`;
    } else this.lockEl.classList.add('hidden');
  }
  _tracker() {
    const g = this.g, s = g.store.s, id = s.tracked;
    const q = id && QUESTS[id] && g.quests.isActive(id) ? QUESTS[id] : null;
    this.tracker.classList.toggle('hidden', !q);
    this.tracker.classList.toggle('main', q?.kind === 'main');
    this._target = null;
    if (!q) {
      this.wp.classList.add('hidden');
      return;
    }
    if (this.trTitle.textContent !== q.title) this.trTitle.textContent = q.title;
    const text = g.quests.text(id);
    if (this.trText.textContent !== text) this.trText.textContent = text;
    const t = g.quests.target(id);
    this._target = t;
    const hp = g.hero.pos;
    if (!t) {
      this.trDist.textContent = '';
      this.wp.classList.add('hidden');
      return;
    }
    const d = Math.hypot(t.x - hp.x, t.z - hp.z);
    this.trDist.textContent = `${fmt(d)} m`;
    // The waypoint, pinned to the screen edge when behind or off-screen.
    tmp.set(t.x, g.world.heightAt(t.x, t.z) + 3, t.z).project(g.camera);
    let x = tmp.x, y = tmp.y;
    const behind = tmp.z > 1;
    if (behind) {
      x = -x;
      y = -1;
    }
    const k = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.9, 1);
    x /= k;
    y /= k;
    this.wp.classList.toggle('hidden', d < 6);
    this.wp.classList.toggle('edge', k > 1 || behind);
    this.wp.style.transform = `translate(${((x + 1) / 2) * innerWidth}px, ${((1 - y) / 2) * innerHeight}px) translate(-50%, -50%)`;
    this.wpDist.textContent = `${fmt(d)} m`;
  }

  // The minimap: north is up; the hero is an arrow in the middle.
  _minimap() {
    const g = this.g, ctx = this.mini.getContext('2d'), S = this.mini.width, c = S / 2;
    const hp = g.hero.pos, w = g.world;
    const region = REGIONS[w.regionAt(hp.x, hp.z)];
    if (this.where.textContent !== region.name) this.where.textContent = region.name;
    const cl = g.clock, wt = cl.weather;
    const wx = wt.storm > 0.5 ? 'Storm' : wt.snow > 0.4 ? 'Snow' : wt.rain > 0.4 ? 'Rain' : wt.dust > 0.4 ? 'Dust' : wt.fog > 0.4 ? 'Fog' : wt.overcast > 0.5 ? 'Overcast' : 'Fair';
    this.when.textContent = `${cl.label()} · Day ${cl.day + 1} · ${cl.season.name} · ${wx}`;
    ctx.save();
    ctx.clearRect(0, 0, S, S);
    ctx.beginPath();
    ctx.arc(c, c, c - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#10202a';
    ctx.fillRect(0, 0, S, S);
    const scale = c / MINI_R; // px per metre
    if (this.map) {
      const mpp = (w.half * 2) / this.map.width;
      const sx = (hp.x - MINI_R + w.half) / mpp, sz = (hp.z - MINI_R + w.half) / mpp, sw = (MINI_R * 2) / mpp;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.map, sx, sz, sw, sw, 0, 0, S, S);
    }
    const P = (x, z) => [c + (x - hp.x) * scale, c + (z - hp.z) * scale];
    const inR = (x, z, pad = 0) => Math.hypot(x - hp.x, z - hp.z) < MINI_R + pad;
    ctx.textAlign = 'center';
    for (const st of w.plan.settlements) {
      if (!inR(st.x, st.z, st.r)) continue;
      const [x, y] = P(st.x, st.z), rr = Math.max(4, st.r * scale);
      ctx.fillStyle = 'rgba(255,236,200,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff4dc';
      ctx.font = '600 10px "Alegreya Sans", sans-serif';
      ctx.fillText(st.name, x, y - rr - 2);
    }
    const s = g.store.s, day = g.clock.day;
    for (const p of w.plan.pois) {
      if (!inR(p.x, p.z)) continue;
      const [x, y] = P(p.x, p.z);
      if (p.kind === 'waystone') this._icon(ctx, x, y, s.waystones[p.key] ? '#7ad8ff' : '#5a6a74', 'diamond', 4);
      else if (p.kind === 'beacon') this._icon(ctx, x, y, s.beacons[p.key] ? '#ffb040' : '#7a7a7a', 'flame', 5);
      else if (p.kind === 'shrine') this._icon(ctx, x, y, '#f0e8c8', 'dot', 2.5);
      else if (p.kind === 'camp' && !(s.cleared[p.key] !== undefined && day - s.cleared[p.key] < 3)) this._icon(ctx, x, y, '#d84a3a', 'cross', 3.5);
      else if (p.kind === 'lair') this._icon(ctx, x, y, s.bosses[p.key] ? '#6a6a6a' : '#b03ad8', 'skull', 5);
    }
    for (const ch of g.loot.revealed()) {
      const [x, y] = P(ch.x, ch.z);
      this._icon(ctx, x, y, '#ffd860', 'square', 3);
    }
    // People with something to say: ! a new quest, ? a step that waits on them.
    const talks = new Set();
    for (const id of g.quests.active()) {
      const st = g.quests.step(id);
      if (st && (st.type === 'talk' || st.type === 'deliver')) talks.add(st.npc);
    }
    ctx.font = 'bold 13px sans-serif';
    for (const p of g.people.named) {
      if (!inR(p.x, p.z) || !p.present) continue;
      const mark = talks.has(p.key) ? '?' : g.quests.offers(p.key).length ? '!' : null;
      if (!mark) continue;
      const [x, y] = P(p.x, p.z);
      ctx.fillStyle = mark === '?' ? '#7ad8ff' : '#ffd860';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(mark, x, y + 4);
      ctx.fillText(mark, x, y + 4);
    }
    // Foes in battle.
    for (const e of g.foes.list) {
      if (!e.alive || e.friendly || !e.aggro || !inR(e.x, e.z)) continue;
      const [x, y] = P(e.x, e.z);
      this._icon(ctx, x, y, e.boss ? '#ff3a3a' : '#e85a4a', 'dot', e.boss ? 4 : 2.5);
    }
    // The tracked target, pinned to the rim when far.
    const t = this._target;
    if (t) {
      let [x, y] = P(t.x, t.z);
      const dx = x - c, dy = y - c, l = Math.hypot(dx, dy), max = c - 9;
      if (l > max) {
        x = c + (dx / l) * max;
        y = c + (dy / l) * max;
      }
      this._icon(ctx, x, y, '#ffd860', 'diamond', 6);
    }
    // The view cone (the camera looks along -basis).
    const b = g.cam.basis();
    const va = Math.atan2(b.fz, b.fx);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, 62, va - 0.55, va + 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // The hero.
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(Math.PI - g.hero.yaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
  _icon(ctx, x, y, color, shape, r) {
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (shape === 'diamond') {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
    } else if (shape === 'flame') {
      ctx.moveTo(x, y - r * 1.3);
      ctx.quadraticCurveTo(x + r, y, x, y + r * 0.8);
      ctx.quadraticCurveTo(x - r, y, x, y - r * 1.3);
    } else if (shape === 'square') ctx.rect(x - r, y - r, r * 2, r * 2);
    else if (shape === 'cross') {
      ctx.moveTo(x - r, y - r);
      ctx.lineTo(x + r, y + r);
      ctx.moveTo(x + r, y - r);
      ctx.lineTo(x - r, y + r);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    } else if (shape === 'skull') {
      ctx.arc(x, y - 1, r * 0.8, 0, Math.PI * 2);
      ctx.rect(x - r * 0.45, y, r * 0.9, r * 0.7);
    } else ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
