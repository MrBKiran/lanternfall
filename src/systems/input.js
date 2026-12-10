// Keyboard, mouse (pointer lock, or drag-to-look when the frame refuses it)
// and touch (left-thumb stick, right-thumb look, on-screen buttons).
const KEY_ACTIONS = {
  Space: 'jump', KeyE: 'interact', KeyF: 'interact', KeyQ: 'potion', Digit1: 'opt1', Digit2: 'opt2',
  Digit3: 'opt3', Digit4: 'opt4', Digit5: 'opt5', KeyM: 'map', Tab: 'map', Escape: 'pause', KeyP: 'pause',
  KeyJ: 'attack', KeyK: 'attack', Enter: 'confirm',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.lookDX = 0;
    this.lookDY = 0;
    this.zoom = 0;
    this.moveX = 0;
    this.moveY = 0;
    this.sprint = false;
    this.locked = false;
    this.drag = null;
    this.stick = null;
    this.look = null;
    this.touchSprint = false;
    this.onLockChange = null;

    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      this.keys.add(e.code);
      const a = KEY_ACTIONS[e.code];
      if (a && !e.repeat) this.pressed.add(a);
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom += Math.sign(e.deltaY);
    }, { passive: false });
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e));
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (this.onLockChange) this.onLockChange(this.locked);
    });
  }

  requestLock() {
    if (this.locked || !this.canvas.requestPointerLock) return;
    try {
      const r = this.canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => {});
    } catch {
      /* the frame does not allow pointer lock: drag to look instead */
    }
  }

  releaseLock() {
    if (this.locked && document.exitPointerLock) document.exitPointerLock();
  }

  down(e) {
    if (e.pointerType === 'touch') {
      if (e.clientX < window.innerWidth * 0.45 && !this.stick) this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      else if (!this.look) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    if (this.locked) {
      if (e.button === 0) this.pressed.add('attack');
      return;
    }
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, button: e.button };
  }

  move(e) {
    if (this.locked && e.pointerType === 'mouse') {
      this.lookDX += e.movementX || 0;
      this.lookDY += e.movementY || 0;
      return;
    }
    if (this.stick && e.pointerId === this.stick.id) {
      this.stick.dx = e.clientX - this.stick.x;
      this.stick.dy = e.clientY - this.stick.y;
      if (this.onStick) this.onStick(this.stick);
      return;
    }
    const d = this.look && e.pointerId === this.look.id ? this.look : this.drag && e.pointerId === this.drag.id ? this.drag : null;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    const k = e.pointerType === 'touch' ? 1.6 : 1;
    this.lookDX += dx * k;
    this.lookDY += dy * k;
    d.x = e.clientX;
    d.y = e.clientY;
    if (d.moved !== undefined) d.moved += Math.abs(dx) + Math.abs(dy);
  }

  up(e) {
    if (this.stick && e.pointerId === this.stick.id) {
      this.stick = null;
      if (this.onStick) this.onStick(null);
    }
    if (this.look && e.pointerId === this.look.id) this.look = null;
    if (this.drag && e.pointerId === this.drag.id) {
      if (this.drag.moved < 6 && this.drag.button === 0) this.pressed.add('attack');
      this.drag = null;
    }
  }

  frame() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    if (this.stick) {
      const r = 55;
      x = Math.max(-1, Math.min(1, this.stick.dx / r));
      y = Math.max(-1, Math.min(1, -this.stick.dy / r));
    }
    this.moveX = x;
    this.moveY = y;
    this.sprint = k.has('ShiftLeft') || k.has('ShiftRight') || this.touchSprint;
  }

  consume(a) {
    if (this.pressed.has(a)) {
      this.pressed.delete(a);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
    this.lookDX = this.lookDY = this.zoom = 0;
  }
}
