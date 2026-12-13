// The interface as the game sees it: one object for messages, conversations,
// the menu book, the title screen, fades and the fallen screen.
import { h, $ } from './dom.js';
import { Hud, paintWorldMap } from './hud.js';
import { Talk } from './talk.js';
import { Menu } from './menu.js';
import { Title } from './title.js';

export class UI {
  constructor(g) {
    this.g = g;
    g.ui = this;
    this.hud = new Hud(g, $('hud'));
    this.dialog = new Talk(g, this);
    this.menu = new Menu(g, this);
    this.title = new Title(g, this);
    this.fader = h('div.fader');
    this.deathEl = h('div.death.hidden');
    this.fpsEl = h('div.fps.hidden');
    $('ui').append(this.fader, this.deathEl, this.fpsEl);
    this._grace = 0;
    this._dead = false;
    this._fading = false;
    this._frames = 0;
    this._acc = 0;
    // The world map is painted once, a little after boot.
    setTimeout(() => {
      this.hud.map = paintWorldMap(g.world, 768);
    }, 50);
  }

  // Something is open that takes the keys and mouse.
  get modal() {
    return this.dialog.open || this.menu.open || this._dead || this._fading || this._grace > 0 || this.g.mode !== 'play';
  }
  // The world stands still (the menu book, the title).
  get paused() {
    return this.menu.open || this.g.mode !== 'play';
  }
  get menuOpen() {
    return this.menu.open;
  }
  get talking() {
    return this.dialog.open;
  }
  // A moment after closing a window before keys reach the game again, so the
  // key that closed it does not also act.
  grace() {
    this._grace = 0.2;
  }

  toast(msg, cls) {
    this.hud.toast(msg, cls);
  }
  banner(text, cls) {
    this.hud.banner(text, cls);
  }
  bossBar(f) {
    this.hud.bossBar(f);
  }
  pickup(id, n) {
    this.hud.pickup(id, n);
  }

  talk(person, onClose) {
    this.dialog.start(person, onClose);
  }
  companionTalk(id, step) {
    this.dialog.companion(id, step);
  }
  choice(id, step) {
    this.dialog.choice(id, step);
  }
  openMenu(tab) {
    if (this.dialog.open) return;
    this.menu.openAt(tab);
  }
  closeMenu() {
    this.menu.close();
  }

  showTitle() {
    this.hud.show(false);
    this.title.show();
  }
  startPlay() {
    this.title.hide();
    this.hud.show(true);
  }

  // Fade to black, do something, fade back.
  fade(mid) {
    this._fading = true;
    this.fader.classList.add('on');
    setTimeout(() => {
      try {
        mid();
      } finally {
        setTimeout(() => {
          this.fader.classList.remove('on');
          this._fading = false;
          this.grace();
        }, 250);
      }
    }, 450);
  }
  death(then) {
    this._dead = true;
    this.g.input.setGameplay(false);
    this.deathEl.classList.remove('hidden');
    this.deathEl.replaceChildren(h('div.d-card', h('h2', 'The light fades…'), h('p', 'Your party has fallen. The Lanternkeepers carry you to safety.'), h('button.big.primary', { type: 'button', onclick: () => {
      this.deathEl.classList.add('hidden');
      this._dead = false;
      then();
      this.g.input.setGameplay(true);
    } }, 'Rise again')));
  }

  update(dt) {
    if (this._grace > 0) this._grace -= dt;
    // The lower HUD steps aside while someone is speaking.
    document.body.classList.toggle('talking', this.dialog.open);
    this.hud.update(dt);
    // Frame rate, when asked for.
    const show = this.g.store?.s.settings?.fps;
    this.fpsEl.classList.toggle('hidden', !show);
    if (show) {
      this._frames++;
      this._acc += dt;
      if (this._acc > 0.5) {
        const p = this.g.hero?.pos;
        this.fpsEl.textContent = `${Math.round(this._frames / this._acc)} fps · ${this.g.R.quality.key}${p ? ` · ${p.x.toFixed(0)}, ${p.z.toFixed(0)}` : ''}`;
        this._frames = 0;
        this._acc = 0;
      }
    }
  }
}
