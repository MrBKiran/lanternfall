// Keyboard, mouse and touch, mapped to game actions. The mouse steers the
// camera through pointer lock; if the browser refuses the lock, dragging
// steers instead and a quick click still attacks. On touch screens a stick,
// look pad and buttons are drawn over the game.

export const BINDINGS = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  jump: ['Space'], dash: ['ShiftLeft', 'ShiftRight'], walk: ['ControlLeft', 'ControlRight'],
  attack: ['Mouse0'], skill: ['KeyE'], burst: ['KeyQ'], interact: ['KeyF'], lock: ['Mouse1', 'KeyR'], quick: ['KeyZ'],
  party1: ['Digit1'], party2: ['Digit2'], party3: ['Digit3'], party4: ['Digit4'],
  spell: ['KeyX'], spellNext: ['KeyV'], gadget: ['KeyG'], paths: ['KeyP'],
  map: ['KeyM'], bag: ['KeyB', 'KeyI'], quests: ['KeyJ'], party: ['KeyC'], codex: ['KeyK'], pause: ['Escape'], lantern: ['KeyL'],
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.move = { x: 0, y: 0 };
    this.look = { x: 0, y: 0 };
    this.wheel = 0;
    this.sens = 1;
    this.invertY = false;
    this.locked = false;
    this.lockWanted = false;
    this.lockFailed = 0;
    this.enabled = true;
    this.onUnlock = null;
    this._selfUnlock = false;
    this._drag = null;
    this.touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.touchMove = { x: 0, y: 0 };
    this.lastEscape = 0;

    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (e.code === 'Escape') this.lastEscape = performance.now();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => {
      this.held.delete(e.code);
      this.released.add(e.code);
    });
    addEventListener('blur', () => this.held.clear());

    canvas.addEventListener('mousedown', (e) => {
      const code = `Mouse${e.button}`;
      if (e.button === 1) e.preventDefault();
      if (this.lockWanted && !this.locked && e.button === 0) {
        this.requestLock();
        this._drag = { x: e.clientX, y: e.clientY, moved: 0, code };
        return;
      }
      if (!this.locked && e.button === 0) {
        this._drag = { x: e.clientX, y: e.clientY, moved: 0, code };
        return;
      }
      this.pressed.add(code);
      this.held.add(code);
    });
    addEventListener('mouseup', (e) => {
      const code = `Mouse${e.button}`;
      if (this._drag && this._drag.code === code) {
        // A short click without dragging is still an attack.
        if (this._drag.moved < 6 && !this.locked) this._click = 1;
        this._drag = null;
      }
      if (this.held.has(code)) this.released.add(code);
      this.held.delete(code);
    });
    addEventListener('mousemove', (e) => {
      if (this.locked) {
        this.look.x += e.movementX;
        this.look.y += e.movementY;
      } else if (this._drag) {
        const dx = e.clientX - this._drag.x, dy = e.clientY - this._drag.y;
        this._drag.moved += Math.abs(dx) + Math.abs(dy);
        this._drag.x = e.clientX;
        this._drag.y = e.clientY;
        if (this._drag.moved > 6) {
          this.look.x += dx * 1.4;
          this.look.y += dy * 1.4;
        }
      }
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.wheel += Math.sign(e.deltaY);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (was && !this.locked) {
        this.held.clear();
        if (!this._selfUnlock && this.onUnlock) this.onUnlock();
        this._selfUnlock = false;
      }
    });
    document.addEventListener('pointerlockerror', () => {
      this.lockFailed++;
    });
    if (this.touch) this._buildTouch();
  }

  requestLock() {
    if (this.touch || this.locked) return;
    try {
      const p = this.canvas.requestPointerLock({ unadjustedMovement: false });
      if (p && p.catch) p.catch(() => this.lockFailed++);
    } catch {
      this.lockFailed++;
    }
  }

  // Frees the cursor for a menu (without treating it as the player pressing Esc).
  releaseLock() {
    if (!this.locked) return;
    this._selfUnlock = true;
    document.exitPointerLock();
  }

  setGameplay(on) {
    this.lockWanted = on && !this.touch;
    if (!on) this.releaseLock();
    if (this.touchRoot) this.touchRoot.classList.toggle('hidden', !on);
  }

  _codes(action) {
    return BINDINGS[action] || [action];
  }
  down(action) {
    for (const c of this._codes(action)) if (this.pressed.has(c)) return true;
    if (action === 'attack' && this._click) return true;
    return false;
  }
  isHeld(action) {
    for (const c of this._codes(action)) if (this.held.has(c)) return true;
    return false;
  }
  up(action) {
    for (const c of this._codes(action)) if (this.released.has(c)) return true;
    if (action === 'attack' && this._click) return true;
    return false;
  }
  consume(action) {
    for (const c of this._codes(action)) this.pressed.delete(c);
    if (action === 'attack') this._click = 0;
  }

  // Call once per frame before reading move/look.
  frame() {
    let x = 0, y = 0;
    if (this.isHeld('forward')) y += 1;
    if (this.isHeld('back')) y -= 1;
    if (this.isHeld('right')) x += 1;
    if (this.isHeld('left')) x -= 1;
    x += this.touchMove.x;
    y += this.touchMove.y;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    this.move.x = x;
    this.move.y = y;
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
    this.look.x = this.look.y = 0;
    this.wheel = 0;
    this._click = 0;
  }

  // ---- touch controls -----------------------------------------------------------------
  _buildTouch() {
    const root = document.createElement('div');
    root.id = 'touch';
    root.className = 'touch hidden';
    root.innerHTML = `
      <div class="t-stick" id="tStick"><i></i></div>
      <div class="t-look" id="tLook"></div>
      <div class="t-btns">
        <button type="button" data-a="attack" class="t-big">⚔</button>
        <button type="button" data-a="jump">⤒</button>
        <button type="button" data-a="dash">»</button>
        <button type="button" data-a="skill">E</button>
        <button type="button" data-a="burst">Q</button>
        <button type="button" data-a="interact">F</button>
      </div>
      <div class="t-top">
        <button type="button" data-a="map">Map</button>
        <button type="button" data-a="bag">Bag</button>
        <button type="button" data-a="party">Party</button>
        <button type="button" data-a="pause">☰</button>
      </div>`;
    document.body.appendChild(root);
    this.touchRoot = root;
    const stick = root.querySelector('#tStick'), knob = stick.querySelector('i');
    let sid = null, sx = 0, sy = 0;
    stick.addEventListener('pointerdown', (e) => {
      sid = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      stick.setPointerCapture(sid);
    });
    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== sid) return;
      let dx = e.clientX - sx, dy = e.clientY - sy;
      const l = Math.hypot(dx, dy), m = 46;
      if (l > m) {
        dx = (dx / l) * m;
        dy = (dy / l) * m;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.touchMove.x = dx / m;
      this.touchMove.y = -dy / m;
      // Pushing the stick to the rim runs; a gentle push walks.
      if (l > m * 1.6) this.held.add('TouchSprint');
      else this.held.delete('TouchSprint');
    });
    const endStick = (e) => {
      if (e.pointerId !== sid) return;
      sid = null;
      knob.style.transform = '';
      this.touchMove.x = this.touchMove.y = 0;
      this.held.delete('TouchSprint');
    };
    stick.addEventListener('pointerup', endStick);
    stick.addEventListener('pointercancel', endStick);
    const look = root.querySelector('#tLook');
    let lid = null, lx = 0, ly = 0;
    look.addEventListener('pointerdown', (e) => {
      lid = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      look.setPointerCapture(lid);
    });
    look.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lid) return;
      this.look.x += (e.clientX - lx) * 2.2;
      this.look.y += (e.clientY - ly) * 2.2;
      lx = e.clientX;
      ly = e.clientY;
    });
    look.addEventListener('pointerup', () => (lid = null));
    for (const b of root.querySelectorAll('button[data-a]')) {
      const code = `Touch_${b.dataset.a}`;
      BINDINGS[b.dataset.a] = [...new Set([...(BINDINGS[b.dataset.a] || []), code])];
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.pressed.add(code);
        this.held.add(code);
      });
      const up = () => {
        if (this.held.has(code)) this.released.add(code);
        this.held.delete(code);
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
    }
  }
}
