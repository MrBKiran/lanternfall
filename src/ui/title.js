// The title screen and the character creator, with a turning 3D likeness of
// the Wayfarer you are making.
import * as THREE from 'three';
import { h, clear, put } from './dom.js';
import { buildHumanoid, buildWeapon, SPECIES, HAIR, CULTURE_WEAR } from '../actors/rig.js';
import { SPECIES_LORE } from '../data/lore.js';
import { WEAPON_TYPES, STARTER, WEAPONS } from '../data/weapons.js';
import { hasSave, loadState, newState, clearSave } from '../systems/state.js';
import { HEROES } from '../data/heroes.js';

const PLAYABLE = Object.keys(SPECIES).filter((k) => k !== 'giant' && k !== 'fae');
const STYLES = ['short', 'long', 'braids', 'bun', 'pony', 'spiky', 'bald'];
const OUTFITS = ['tunic', 'coat', 'robe', 'dress', 'armor', 'wrap'];
const HATS = [null, 'hood', 'circlet', 'wizard', 'witch', 'kasa', 'straw', 'tricorn', 'fur', 'helmet'];
const CLOAKS = [null, '#2a3a3a', '#5a2a2a', '#2a2a4a', '#3a4a2a', '#6a5a3a', '#1a1a1a', '#e8e2d4'];
const WEARS = Object.values(CULTURE_WEAR).flat();
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export class Title {
  constructor(g, ui) {
    this.g = g;
    this.ui = ui;
    this.root = h('div.title.hidden');
    document.getElementById('ui').appendChild(this.root);
  }

  show() {
    const save = hasSave() ? loadState() : null;
    clear(this.root);
    this.root.classList.remove('hidden');
    const btns = h('div.t-btns');
    if (save) {
      const hrs = Math.floor((save.playTime || 0) / 3600), mins = Math.floor(((save.playTime || 0) % 3600) / 60);
      btns.appendChild(h('button.big.primary', { type: 'button', onclick: () => this._go(save) }, 'Continue', h('small', `${save.name} · Level ${save.heroes?.wayfarer?.level || 1} · Day ${(save.day || 0) + 1} · ${hrs}h ${mins}m`)));
    }
    btns.appendChild(h(`button.big${save ? '' : '.primary'}`, { type: 'button', onclick: () => {
      if (save && !confirm('Start a new journey? Your current save will be replaced once you begin.')) return;
      this.creator();
    } }, 'New journey'));
    const q = localStorage.getItem('lanternfall.quality') || this.g.R.quality.key;
    btns.appendChild(h('label.t-q', 'Graphics ', h('select', { onchange: (e) => {
      localStorage.setItem('lanternfall.quality', e.target.value);
      location.reload();
    } }, ['low', 'medium', 'high'].map((k) => h('option', { value: k, selected: q === k || null }, cap(k))))));
    this.root.append(h('div.t-card', h('h1', 'Lanternfall'), h('p.tag', 'The nine beacons of Aurelan have gone dark. You are the last Lanternkeeper.'), btns,
      h('p.t-foot', 'Mouse and keyboard, or touch. The game saves in your browser.')));
  }
  hide() {
    this.root.classList.add('hidden');
    clear(this.root);
    this._stopPreview();
  }
  _go(state) {
    this.g.sfx.unlock();
    this.hide();
    this.g.start(state);
  }

  // ---- the character creator ----------------------------------------------------------------
  creator() {
    const L = (this.look = {
      species: 'human', fem: 0, skin: SPECIES.human.skins[1], hair: HAIR[2], hairStyle: 'short', outfit: 'coat', wear: HEROES.wayfarer.look.wear, cloak: '#2a3a3a', hat: null, beard: 0,
    });
    this.weaponType = 'sword';
    clear(this.root);
    this.preview = h('canvas.c-preview', { width: 360, height: 480 });
    this.form = h('div.c-form');
    const name = h('input.c-name', { type: 'text', maxlength: '20', value: 'Wayfarer', spellcheck: 'false', 'aria-label': 'Name' });
    this.nameEl = name;
    const begin = h('button.big.primary', { type: 'button', onclick: () => {
      const nm = name.value.trim().slice(0, 20) || 'Wayfarer';
      clearSave();
      const look = { ...this.look };
      if (!look.hat) delete look.hat;
      if (!look.cloak) delete look.cloak;
      this._go(newState({ name: nm, look, weaponType: this.weaponType }));
    } }, 'Begin your journey');
    const back = h('button', { type: 'button', onclick: () => {
      this._stopPreview();
      this.show();
    } }, 'Back');
    this.root.append(h('div.creator', h('div.c-left', this.preview, h('small.hint', 'Drag to turn')), h('div.c-right', h('h2', 'The last Lanternkeeper'), h('label.c-row', h('span', 'Name'), name), this.form, h('div.btns', back, begin))));
    this._form();
    this._startPreview();
  }
  _form() {
    const L = this.look, f = clear(this.form);
    const chips = (label, opts, cur, set, fmt = cap, extra = '') => h('div.c-row', h('span', label), h(`div.chips${extra}`, opts.map((o) => h(`button.chip${o === cur ? '.on' : ''}`, { type: 'button', onclick: () => {
      set(o);
      this._form();
      this._rebuild();
    } }, fmt(o)))));
    const swatches = (label, colors, cur, set) => h('div.c-row', h('span', label), h('div.swatches', colors.map((c) => h(`button.sw${c === cur ? '.on' : ''}${c ? '' : '.none'}`, { type: 'button', style: { background: c || 'transparent' }, title: c || 'None', onclick: () => {
      set(c);
      this._form();
      this._rebuild();
    } }))));
    const sp = SPECIES[L.species];
    put(
      f,
      chips('People', PLAYABLE, L.species, (k) => {
        L.species = k;
        L.skin = SPECIES[k].skins[0];
        if (SPECIES[k].beard) L.beard = L.fem ? 0 : 1;
      }, (k) => SPECIES[k].label, '.wrap'),
      h('p.c-lore', SPECIES_LORE[L.species] || ''),
      chips('Form', [0, 1], L.fem, (v) => {
        L.fem = v;
        if (v) L.beard = 0;
      }, (v) => (v ? 'Feminine' : 'Masculine')),
      swatches('Skin', sp.skins, L.skin, (c) => (L.skin = c)),
      swatches('Hair', HAIR, L.hair, (c) => (L.hair = c)),
      chips('Hair style', STYLES, L.hairStyle, (v) => (L.hairStyle = v), cap, '.wrap'),
      L.fem ? null : chips('Beard', [0, 1], L.beard, (v) => (L.beard = v), (v) => (v ? 'Yes' : 'No')),
      chips('Clothes', OUTFITS, L.outfit, (v) => (L.outfit = v), (v) => (v === 'armor' ? 'Armour' : cap(v)), '.wrap'),
      h('div.c-row', h('span', 'Colours'), h('div.swatches', WEARS.map((w) => h(`button.sw.pal${w === L.wear ? '.on' : ''}`, { type: 'button', style: { background: `linear-gradient(90deg, ${w[0]} 0 50%, ${w[1]} 50% 80%, ${w[2]} 80%)` }, onclick: () => {
        L.wear = w;
        this._form();
        this._rebuild();
      } })))),
      swatches('Cloak', CLOAKS, L.cloak, (c) => (L.cloak = c)),
      chips('Hat', HATS, L.hat, (v) => (L.hat = v), (v) => (v ? cap(v) : 'None'), '.wrap'),
      chips('Weapon', Object.keys(STARTER), this.weaponType, (v) => (this.weaponType = v), (k) => WEAPON_TYPES[k]?.name || k, '.wrap'),
      h('p.c-lore', `${WEAPONS[STARTER[this.weaponType]]?.name || ''}. The Wayfarer can wield any weapon you find later.`),
    );
  }

  // ---- the turning likeness --------------------------------------------------------------
  _startPreview() {
    const cv = this.preview;
    const r = (this.pr = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }));
    r.setPixelRatio(Math.min(2, devicePixelRatio));
    r.setSize(cv.width, cv.height, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    const scene = (this.ps = new THREE.Scene());
    const cam = (this.pc = new THREE.PerspectiveCamera(30, cv.width / cv.height, 0.1, 50));
    cam.position.set(0, 1.25, 5.2);
    cam.lookAt(0, 0.95, 0);
    scene.add(new THREE.HemisphereLight('#fff4e0', '#3a3020', 1.6));
    const sun = new THREE.DirectionalLight('#ffe8c0', 2.2);
    sun.position.set(2, 4, 3);
    scene.add(sun);
    const rim = new THREE.DirectionalLight('#8ab0ff', 1.2);
    rim.position.set(-3, 2, -3);
    scene.add(rim);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), new THREE.MeshStandardMaterial({ color: '#3a3226', roughness: 1 }));
    disc.rotation.x = -Math.PI / 2;
    scene.add(disc);
    this.spin = 0.5;
    let drag = null;
    cv.addEventListener('pointerdown', (e) => (drag = e.clientX));
    addEventListener('pointerup', () => (drag = null));
    cv.addEventListener('pointermove', (e) => {
      if (drag === null) return;
      this.spin += (e.clientX - drag) * 0.012;
      drag = e.clientX;
    });
    this._rebuild();
    let last = performance.now();
    const loop = (t) => {
      if (!this.pr) return;
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (drag === null) this.spin += dt * 0.35;
      if (this.rig) {
        this.rig.obj.rotation.y = this.spin;
        this.rig.update(dt);
      }
      r.render(scene, cam);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  _rebuild() {
    if (!this.ps) return;
    if (this.rig) {
      this.ps.remove(this.rig.obj);
      this.rig.dispose();
    }
    const look = { ...this.look };
    if (!look.hat) delete look.hat;
    if (!look.cloak) delete look.cloak;
    this.rig = buildHumanoid(look);
    const t = WEAPON_TYPES[this.weaponType];
    const w = buildWeapon(t.model || this.weaponType, WEAPONS[STARTER[this.weaponType]]?.colors || {});
    if (w) this.rig.hold(t.hand === 'l' ? 'lHand' : 'rHand', w);
    // Fit the camera to the height of the people chosen.
    const hgt = this.rig.height || 1.8;
    this.pc.position.set(0, hgt * 0.62, 2.3 + hgt * 1.6);
    this.pc.lookAt(0, hgt * 0.52, 0);
    this.ps.add(this.rig.obj);
  }
  _stopPreview() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.rig) this.rig.dispose();
    this.rig = null;
    if (this.pr) {
      this.pr.dispose();
      this.pr.forceContextLoss?.();
    }
    this.pr = null;
    this.ps = null;
  }
}
