// The gilded storybook interface: vitals, satchel, quest scroll, minimap and
// world map, dialogue, toasts, banners, floating numbers and enemy health bars.
import * as THREE from 'three';
import { WORLD, VILLAGE, LAKE } from '../world/heightfield.js';
import { STONE_RINGS } from '../world/props.js';

const $ = (id) => document.getElementById(id);
const pct = (v) => `${Math.max(0, Math.min(100, v * 100)).toFixed(1)}%`;
const PARTS = [[0.2, 'Night'], [0.3, 'Dawn'], [0.45, 'Morning'], [0.55, 'Midday'], [0.7, 'Afternoon'], [0.8, 'Dusk'], [1.01, 'Night']];

export class Hud {
  constructor(game, mapImage) {
    this.g = game;
    this.mapImage = mapImage;
    const ids = ['hud', 'lvl', 'hpFill', 'hpText', 'stFill', 'xpFill', 'coins', 'potions', 'gel', 'clock', 'qTitle', 'qText',
      'prompt', 'promptText', 'toasts', 'banner', 'bannerTitle', 'bannerSub', 'floaters', 'bars', 'vignette', 'dialog',
      'dName', 'dText', 'dOpts', 'minimap', 'bigmap', 'lookHint', 'pause', 'death', 'deathText', 'mapScreen', 'title', 'useBtn'];
    this.el = Object.fromEntries(ids.map((k) => [k, $(k)]));
    this.mctx = this.el.minimap.getContext('2d');
    this.floaters = [];
    this.barPool = [];
    this.options = [];
    this.v = new THREE.Vector3();
    this.hurtT = 0;
    this.bannerT = 0;
    this.clockT = 0;
    this.target = null;
    this.sizeMini();
    window.addEventListener('resize', () => this.sizeMini());
  }

  sizeMini() {
    const c = this.el.minimap, r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(64, Math.round((r.width || 176) * dpr));
    c.height = c.width;
  }

  set(el, v) {
    if (el._v !== v) {
      el._v = v;
      el.textContent = v;
    }
  }

  width(el, v) {
    if (el._w !== v) {
      el._w = v;
      el.style.width = v;
    }
  }

  show(on) {
    this.el.hud.classList.toggle('hidden', !on);
  }

  update(dt) {
    const g = this.g, s = g.state, st = g.stats();
    this.width(this.el.hpFill, pct(s.hp / st.maxHp));
    this.set(this.el.hpText, `${Math.ceil(s.hp)} / ${st.maxHp}`);
    this.width(this.el.stFill, pct(s.stamina / 100));
    this.width(this.el.xpFill, pct(s.xp / g.xpNext()));
    this.set(this.el.lvl, String(s.level));
    this.set(this.el.coins, String(s.coins));
    this.set(this.el.potions, String(s.potions));
    this.set(this.el.gel, String(s.gel));
    if ((this.clockT -= dt) <= 0) {
      this.clockT = 0.5;
      const t = s.dayT, h = Math.floor(t * 24), m = Math.floor((t * 24 - h) * 60);
      const part = PARTS.find((p) => t < p[0])[1];
      this.set(this.el.clock, `Day ${s.day} · ${part} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      this.target = g.quests.tracker().target;
    }
    this.hurtT = Math.max(0, this.hurtT - dt * 2.2);
    const low = s.hp / st.maxHp < 0.3 ? 0.35 + Math.sin(g.clock * 4) * 0.1 : 0;
    this.el.vignette.style.opacity = String(Math.max(this.hurtT * 0.85, low));
    if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) this.el.banner.classList.add('hidden');
    this.drawMini();
    this.updateFloaters(dt);
    this.updateBars();
  }

  refreshQuest() {
    const tr = this.g.quests.tracker();
    this.set(this.el.qTitle, tr.title);
    this.set(this.el.qText, tr.text);
    this.target = tr.target;
  }

  prompt(label) {
    if (this.lastPrompt === label) return;
    this.lastPrompt = label;
    this.el.prompt.classList.toggle('hidden', !label);
    this.el.useBtn.classList.toggle('ready', !!label);
    if (label) this.el.promptText.textContent = label;
  }

  toast(text, kind = 'info') {
    const d = document.createElement('div');
    d.className = `toast t-${kind}`;
    d.textContent = text;
    this.el.toasts.prepend(d);
    while (this.el.toasts.children.length > 4) this.el.toasts.lastChild.remove();
    setTimeout(() => d.classList.add('out'), 3400);
    setTimeout(() => d.remove(), 4000);
  }

  banner(title, sub) {
    this.el.bannerTitle.textContent = title;
    this.el.bannerSub.textContent = sub || '';
    this.el.banner.classList.remove('hidden');
    this.el.banner.style.animation = 'none';
    void this.el.banner.offsetWidth;
    this.el.banner.style.animation = '';
    this.bannerT = 4.2;
  }

  hurt() {
    this.hurtT = 1;
  }

  project(x, y, z) {
    const v = this.v.set(x, y, z).project(this.g.camera);
    if (v.z > 1 || v.z < -1) return null;
    return [(v.x + 1) * 0.5 * window.innerWidth, (1 - v.y) * 0.5 * window.innerHeight];
  }

  floater(pos, text, kind, height = 2.2) {
    let f = this.floaters.find((x) => x.t >= x.life);
    if (!f) {
      const el = document.createElement('span');
      this.el.floaters.append(el);
      f = { el };
      this.floaters.push(f);
    }
    Object.assign(f, { x: pos.x + (Math.random() - 0.5) * 0.6, y: pos.y + height, z: pos.z, t: 0, life: 1.0 });
    f.el.className = `floater f-${kind}`;
    f.el.textContent = text;
  }

  updateFloaters(dt) {
    for (const f of this.floaters) {
      if (f.t >= f.life) {
        f.el.style.display = 'none';
        continue;
      }
      f.t += dt;
      const p = this.project(f.x, f.y + f.t * 1.3, f.z);
      if (!p) {
        f.el.style.display = 'none';
        continue;
      }
      f.el.style.display = '';
      f.el.style.transform = `translate(${p[0]}px, ${p[1]}px) translate(-50%, -50%) scale(${1 + Math.max(0, 0.25 - f.t) * 2})`;
      f.el.style.opacity = String(Math.min(1, (f.life - f.t) * 3));
    }
  }

  updateBars() {
    const g = this.g, p = g.player.pos;
    let n = 0;
    for (const e of g.enemies.list) {
      if (e.dead) continue;
      const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
      const engaged = e.hp < e.maxHp || e.state === 'chase' || e.state === 'windup' || e.state === 'recover';
      if (d > (e.type === 'warden' ? 40 : 34) || (!engaged && e.type !== 'warden')) continue;
      const sp = this.project(e.pos.x, e.pos.y + (e.type === 'warden' ? 4.6 : 2.0) * e.baseScale, e.pos.z);
      if (!sp) continue;
      let b = this.barPool[n];
      if (!b) {
        b = document.createElement('div');
        b.className = 'ebar';
        b.append(document.createElement('b'), document.createElement('span'));
        b.lastChild.append(document.createElement('i'));
        this.el.bars.append(b);
        this.barPool.push(b);
      }
      b.style.display = '';
      b.style.transform = `translate(${sp[0]}px, ${sp[1]}px) translate(-50%, -100%)`;
      b.classList.toggle('boss', e.type === 'warden');
      this.set(b.firstChild, e.type === 'warden' ? e.name : `${e.name} · Lv ${e.level}`);
      this.width(b.lastChild.firstChild, pct(e.hp / e.maxHp));
      n++;
    }
    for (let i = n; i < this.barPool.length; i++) this.barPool[i].style.display = 'none';
  }

  diamond(ctx, pt, r, fill) {
    ctx.beginPath();
    ctx.moveTo(pt[0], pt[1] - r);
    ctx.lineTo(pt[0] + r, pt[1]);
    ctx.lineTo(pt[0], pt[1] + r);
    ctx.lineTo(pt[0] - r, pt[1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = r * 0.3;
    ctx.strokeStyle = '#1d1630';
    ctx.stroke();
  }

  arrow(ctx, x, y, angle, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -8 * s);
    ctx.lineTo(5.5 * s, 6 * s);
    ctx.lineTo(0, 3 * s);
    ctx.lineTo(-5.5 * s, 6 * s);
    ctx.closePath();
    ctx.fillStyle = '#fff6dc';
    ctx.strokeStyle = '#7a3b12';
    ctx.lineWidth = 1.6 * s;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawMini() {
    const c = this.el.minimap, ctx = this.mctx, W = c.width, R = W / 2, g = this.g, p = g.player.pos, yaw = g.cam.yaw;
    const scale = R / 110, cs = Math.cos(yaw), sn = Math.sin(yaw), u = W / 176;
    const to = (x, z, clampEdge) => {
      const dx = (x - p.x) * scale, dz = (z - p.z) * scale;
      let sx = dx * cs - dz * sn, sy = dx * sn + dz * cs;
      const l = Math.hypot(sx, sy), max = R - 12 * u;
      if (l > max) {
        if (!clampEdge) return null;
        sx *= max / l;
        sy *= max / l;
      }
      return [R + sx, R + sy];
    };
    const dot = (pt, r, fill, stroke) => {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], r * u, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.lineWidth = 1.5 * u;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    };
    ctx.save();
    ctx.clearRect(0, 0, W, W);
    ctx.beginPath();
    ctx.arc(R, R, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#24577a';
    ctx.fillRect(0, 0, W, W);
    ctx.save();
    ctx.translate(R, R);
    ctx.rotate(yaw);
    ctx.scale(scale, scale);
    ctx.translate(-p.x, -p.z);
    ctx.drawImage(this.mapImage, -WORLD.half, -WORLD.half, WORLD.size, WORLD.size);
    ctx.restore();
    for (const e of g.enemies.list) {
      if (e.dead) continue;
      const pt = to(e.pos.x, e.pos.z, false);
      if (pt) dot(pt, e.type === 'warden' ? 4.5 : 2.6, e.type === 'warden' ? '#b48cff' : '#ff5a5a', '#2a0f2f');
    }
    dot(to(VILLAGE.x, VILLAGE.z, true), 5, '#f6efd9', '#5a3a22');
    for (const sh of g.shrines) this.diamond(ctx, to(sh.x, sh.z, true), 5.5 * u, sh.lit ? '#ffcf4d' : '#9b7bff');
    if (this.target) {
      const pt = to(this.target.x, this.target.z, true);
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], (8 + Math.sin(g.clock * 5) * 2) * u, 0, Math.PI * 2);
      ctx.lineWidth = 2.5 * u;
      ctx.strokeStyle = '#ffcf4d';
      ctx.stroke();
    }
    const n = to(p.x, p.z - 1e5, true);
    dot(n, 7.5, '#1d2a22', '#f2c45a');
    ctx.font = `700 ${12 * u}px "Alegreya Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2c45a';
    ctx.fillText('N', n[0], n[1] + 0.5 * u);
    const hd = g.player.heading, fx = Math.sin(hd), fz = Math.cos(hd);
    this.arrow(ctx, R, R, Math.atan2(fx * sn + fz * cs, fx * cs - fz * sn), u);
    ctx.restore();
  }

  drawBigMap() {
    const c = this.el.bigmap, g = this.g;
    const size = Math.round(c.getBoundingClientRect().width * Math.min(window.devicePixelRatio || 1, 2)) || 600;
    c.width = c.height = size;
    const ctx = c.getContext('2d'), k = size / WORLD.size, u = size / 600;
    const to = (x, z) => [(x + WORLD.half) * k, (z + WORLD.half) * k];
    ctx.drawImage(this.mapImage, 0, 0, size, size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = (pt, text, dy, color = '#2b1d0e', px = 14) => {
      ctx.font = `700 ${px * u}px "Alegreya Sans", sans-serif`;
      ctx.lineWidth = 4 * u;
      ctx.strokeStyle = 'rgba(255, 246, 220, 0.85)';
      ctx.strokeText(text, pt[0], pt[1] + dy * u);
      ctx.fillStyle = color;
      ctx.fillText(text, pt[0], pt[1] + dy * u);
    };
    const vp = to(VILLAGE.x, VILLAGE.z);
    ctx.beginPath();
    ctx.arc(vp[0], vp[1], 7 * u, 0, Math.PI * 2);
    ctx.fillStyle = '#f6efd9';
    ctx.fill();
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 2.5 * u;
    ctx.stroke();
    label(vp, 'Mossbrook', -16, '#2b1d0e', 16);
    for (const sh of g.shrines) {
      const pt = to(sh.x, sh.z);
      this.diamond(ctx, pt, 9 * u, sh.lit ? '#ffcf4d' : '#9b7bff');
      label(pt, sh.def.name + (sh.lit ? ' (burning)' : ''), -18);
    }
    for (const r of STONE_RINGS) label(to(r.x, r.z), r.name, 0, '#4a3a5a', 12);
    label(to(LAKE.x, LAKE.z), LAKE.name, 0, '#123a52', 13);
    label(to(-40, -405), 'Thornspine Peaks', 0, '#3a3a3a', 15);
    if (this.target) {
      const pt = to(this.target.x, this.target.z);
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 15 * u, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffcf4d';
      ctx.lineWidth = 3 * u;
      ctx.stroke();
    }
    const pp = to(g.player.pos.x, g.player.pos.z), hd = g.player.heading;
    this.arrow(ctx, pp[0], pp[1], Math.atan2(Math.cos(hd), Math.sin(hd)), 1.4 * u);
  }

  dialog(name, text, options) {
    this.options = options;
    this.el.dName.textContent = name;
    this.el.dText.textContent = text;
    this.el.dOpts.replaceChildren(...options.map((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      const k = document.createElement('kbd');
      k.textContent = String(i + 1);
      const l = document.createElement('span');
      l.textContent = o.label;
      b.append(k, l);
      if (o.cost != null) {
        const c = document.createElement('span');
        c.className = 'cost';
        c.textContent = `${o.cost} coins`;
        b.append(c);
      }
      b.addEventListener('click', () => this.choose(i));
      return b;
    }));
    this.el.dialog.classList.remove('hidden');
    this.g.onDialogOpen();
  }

  choose(i) {
    const o = this.options[i];
    if (!o) return;
    this.g.audio.ui();
    o.run();
  }

  chooseLast() {
    this.choose(this.options.length - 1);
  }

  hideDialog() {
    this.el.dialog.classList.add('hidden');
  }

  screen(id, on) {
    this.el[id].classList.toggle('hidden', !on);
  }
}
