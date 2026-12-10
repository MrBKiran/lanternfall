// Tiny synthesised sound effects, so the game ships with no audio files.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem('lanternfall.muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  // Browsers only allow audio after a click or key press.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = m;
    try {
      localStorage.setItem('lanternfall.muted', m ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  }

  tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, vol, f0, f1, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = this.noiseBuf;
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  swing() { this.noise(0.16, 0.35, 900, 2600); }
  hit(crit) { this.tone(crit ? 240 : 170, 0.12, 'square', 0.22, 60); this.noise(0.08, 0.3, 1800, 600); }
  hurt() { this.tone(150, 0.25, 'sawtooth', 0.22, 70); }
  jump() { this.tone(330, 0.12, 'sine', 0.12, 520); }
  coin() { this.tone(988, 0.08, 'square', 0.1); this.tone(1319, 0.14, 'square', 0.1, null, 0.07); }
  potion() { this.tone(500, 0.3, 'sine', 0.2, 900); }
  slam() { this.tone(70, 0.4, 'sine', 0.6, 35); this.noise(0.3, 0.4, 400, 120); }
  ui() { this.tone(660, 0.05, 'triangle', 0.08); }
  levelUp() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.22, null, i * 0.09)); }
  lantern() { [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, 1.4, 'sine', 0.16, null, i * 0.13)); }
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.2, null, i * 0.16)); }
}
