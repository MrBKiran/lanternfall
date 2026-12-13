// The clock of Aurelan: days of 24 real minutes, four seasons of three days
// each, and weather that changes by region (rain in the Vale, snow on the
// Skaldheim peaks, sandstorms in Qadir, mist in Kiyoshu, gloom over the Gloam).
import * as THREE from 'three';
import { SEASONS } from '../data/lore.js';
import { clamp, lerp } from '../core/mathx.js';

export const DAY_SECONDS = 1440;
export const SEASON_DAYS = 3;

// Weather states and what they do to the sky.
export const WEATHER = {
  clear: { name: 'Clear', cloud: 0.18, overcast: 0, fog: 0, rain: 0, storm: 0, dust: 0, snow: 0 },
  fair: { name: 'Fair', cloud: 0.42, overcast: 0, fog: 0, rain: 0, storm: 0, dust: 0, snow: 0 },
  cloudy: { name: 'Cloudy', cloud: 0.7, overcast: 0.35, fog: 0.05, rain: 0, storm: 0, dust: 0, snow: 0 },
  rain: { name: 'Rain', cloud: 0.85, overcast: 0.75, fog: 0.12, rain: 0.8, storm: 0, dust: 0, snow: 0 },
  storm: { name: 'Thunderstorm', cloud: 1, overcast: 1, fog: 0.15, rain: 1, storm: 1, dust: 0, snow: 0 },
  mist: { name: 'Mist', cloud: 0.5, overcast: 0.3, fog: 0.55, rain: 0, storm: 0, dust: 0, snow: 0 },
  snow: { name: 'Snow', cloud: 0.9, overcast: 0.7, fog: 0.2, rain: 0, storm: 0, dust: 0, snow: 0.8 },
  blizzard: { name: 'Blizzard', cloud: 1, overcast: 0.95, fog: 0.6, rain: 0, storm: 0, dust: 0, snow: 1 },
  sandstorm: { name: 'Sandstorm', cloud: 0.3, overcast: 0.2, fog: 0.1, rain: 0, storm: 0, dust: 0.85, snow: 0 },
  gloom: { name: 'Gloom', cloud: 0.95, overcast: 0.85, fog: 0.35, rain: 0.15, storm: 0, dust: 0, snow: 0 },
};

// Weights per region for each season [bloomtide, highsun, emberfall, frostwane].
const CLIMATE = {
  vale: [{ clear: 3, fair: 4, cloudy: 2, rain: 3, mist: 1 }, { clear: 6, fair: 4, cloudy: 1, rain: 1, storm: 1 }, { fair: 3, cloudy: 3, rain: 3, mist: 2 }, { cloudy: 3, rain: 2, mist: 2, snow: 2, clear: 2 }],
  aldmark: [{ clear: 3, fair: 3, cloudy: 3, rain: 3 }, { clear: 5, fair: 4, storm: 1, cloudy: 1 }, { fair: 2, cloudy: 3, rain: 4, mist: 2 }, { cloudy: 3, snow: 3, clear: 2, mist: 1 }],
  saltreach: [{ clear: 5, fair: 4, cloudy: 1, rain: 1 }, { clear: 8, fair: 3 }, { fair: 3, cloudy: 2, rain: 2, storm: 2 }, { cloudy: 3, rain: 3, storm: 2, clear: 2 }],
  skaldheim: [{ cloudy: 3, snow: 3, clear: 2, fair: 1 }, { clear: 3, fair: 3, cloudy: 2, rain: 1, snow: 1 }, { cloudy: 3, snow: 3, mist: 1 }, { snow: 4, blizzard: 3, clear: 2, cloudy: 1 }],
  velesk: [{ fair: 3, cloudy: 3, rain: 3, mist: 2 }, { clear: 4, fair: 4, storm: 1, rain: 1 }, { cloudy: 3, rain: 3, mist: 3 }, { snow: 4, cloudy: 2, clear: 2, mist: 1 }],
  kiyoshu: [{ fair: 3, mist: 3, rain: 3, clear: 2 }, { clear: 3, fair: 3, rain: 2, storm: 2 }, { clear: 3, fair: 3, mist: 2, cloudy: 2 }, { snow: 3, clear: 3, mist: 2, cloudy: 1 }],
  qadir: [{ clear: 7, fair: 2, sandstorm: 2 }, { clear: 8, sandstorm: 3 }, { clear: 6, fair: 2, sandstorm: 2 }, { clear: 5, fair: 3, cloudy: 1, rain: 1 }],
  suvarna: [{ fair: 4, clear: 3, rain: 2, mist: 1 }, { rain: 4, storm: 3, cloudy: 2, fair: 1 }, { fair: 4, clear: 3, rain: 1, mist: 2 }, { clear: 5, fair: 4, mist: 1 }],
  gloam: [{ gloom: 1 }, { gloom: 1 }, { gloom: 1 }, { gloom: 1 }],
};

const SEASON_TINT = [new THREE.Vector3(0.98, 1.06, 0.94), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1.18, 0.96, 0.7), new THREE.Vector3(0.86, 0.86, 0.84)];
const GRASS_H = [0.92, 1, 0.85, 0.6];
const FLOWERS = [0.35, 0.12, 0.03, 0];

function hashDay(day, salt) {
  let h = (day * 374761393 + salt * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class Clock {
  constructor(time = 0.3, day = 0) {
    this.time = time;
    this.day = day;
    this.scale = 1;
    this.weather = { cloud: 0.4, overcast: 0, fog: 0, rain: 0, storm: 0, dust: 0, snow: 0, flash: 0 };
    this.state = 'fair';
    this.region = 'vale';
    this._flash = 0;
    this._thunder = 0;
    this.onThunder = null;
    this.seasonW = new THREE.Vector4(1, 0, 0, 0);
    this.tint = new THREE.Vector3(1, 1, 1);
  }

  get seasonIndex() {
    return Math.floor(this.day / SEASON_DAYS) % 4;
  }
  get season() {
    return SEASONS[this.seasonIndex];
  }
  // 0 spring .. 0.25 high summer .. 0.5 autumn .. 0.75 deep winter (as the sky expects).
  get seasonT() {
    return (((this.day + this.time) / (SEASON_DAYS * 4) - 0.125) % 1 + 1) % 1;
  }
  get hours() {
    return this.time * 24;
  }
  get night() {
    return this.time < 0.23 || this.time > 0.8;
  }

  // Which weather a region has at this time block (deterministic, so it is the
  // same on every visit within the same few hours).
  stateFor(regionKey) {
    const block = Math.floor((this.day * 24 + this.time * 24) / 3);
    const table = CLIMATE[regionKey] || CLIMATE.vale;
    const w = table[this.seasonIndex];
    const r = hashDay(block, regionKey.length * 31 + regionKey.charCodeAt(0));
    let sum = 0;
    for (const k in w) sum += w[k];
    let acc = 0;
    for (const k in w) {
      acc += w[k] / sum;
      if (r <= acc) return k;
    }
    return 'fair';
  }

  update(dt, regionKey) {
    this.time += (dt * this.scale) / DAY_SECONDS;
    while (this.time >= 1) {
      this.time -= 1;
      this.day++;
    }
    this.region = regionKey;
    this.state = this.stateFor(regionKey);
    const target = WEATHER[this.state];
    const k = 1 - Math.exp(-dt / 12);
    const w = this.weather;
    for (const key of ['cloud', 'overcast', 'fog', 'rain', 'storm', 'dust', 'snow']) w[key] = lerp(w[key], target[key], k);
    // Lightning.
    if (w.storm > 0.5) {
      this._thunder -= dt;
      if (this._thunder <= 0) {
        this._thunder = 6 + Math.random() * 14;
        this._flash = 1;
        if (this.onThunder) this.onThunder();
      }
    }
    this._flash = Math.max(0, this._flash - dt * 3.5);
    w.flash = this._flash > 0.5 ? this._flash : this._flash * (Math.random() < 0.3 ? 1 : 0.2);
    // Season blend weights (spring, summer, autumn, winter).
    const s = this.seasonT;
    const ws = [0, 0.25, 0.5, 0.75].map((c) => {
      let d = Math.abs(s - c);
      d = Math.min(d, 1 - d);
      return Math.max(0, 1 - d / 0.25);
    });
    this.seasonW.set(ws[0], ws[1], ws[2], ws[3]);
    this.tint.set(0, 0, 0);
    for (let i = 0; i < 4; i++) this.tint.addScaledVector(SEASON_TINT[i], ws[i]);
  }

  // Values for the terrain, trees and grass.
  seasonLook() {
    const w = this.seasonW;
    const snow = 0.12 + w.w * 0.75 + this.weather.snow * 0.15;
    return {
      tint: this.tint,
      weights: w,
      snow: clamp(snow, 0, 1),
      grassH: GRASS_H[0] * w.x + GRASS_H[1] * w.y + GRASS_H[2] * w.z + GRASS_H[3] * w.w,
      flowers: FLOWERS[0] * w.x + FLOWERS[1] * w.y + FLOWERS[2] * w.z + FLOWERS[3] * w.w,
    };
  }

  label() {
    const h = Math.floor(this.hours), m = Math.floor((this.hours - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
}
