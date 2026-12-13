// Settlements and landmarks. Every town is laid out around its plaza in its
// land's style: seat of power, temple, guild halls, inn, smithy, market and
// homes on rings facing the square, walls with gates where roads come in, and
// piers on the water. Each town is merged into two meshes (solid and night
// glow). Buildings become collision boxes, and named spots tell the people
// where to stand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as A from './architecture.js';
import { REGIONS } from '../data/regions.js';
import { mulberry32, hashStr } from '../core/rng.js';

const TAU = Math.PI * 2;
const STONE = ['#9a958c', '#948f86', '#d6cfbe', '#7b7f86', '#8a897f', '#8f8b7c', '#c38d5e', '#8b7b6a', '#3a3242'];

// ---- collisions -------------------------------------------------------------
// Oriented boxes in a 32 m spatial hash. Local x axis = (cos r, -sin r) in xz.
export class Colliders {
  constructor() {
    this.cells = new Map();
    this.list = [];
  }
  add(x, z, hw, hd, rot, y0, top, tag = null) {
    const o = { x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot), y0, top, tag, rad: Math.hypot(hw, hd) };
    this.list.push(o);
    const r = o.rad;
    for (let cz = Math.floor((z - r) / 32); cz <= Math.floor((z + r) / 32); cz++) {
      for (let cx = Math.floor((x - r) / 32); cx <= Math.floor((x + r) / 32); cx++) {
        const k = cz * 4096 + cx;
        let a = this.cells.get(k);
        if (!a) this.cells.set(k, (a = []));
        a.push(o);
      }
    }
    return o;
  }
  query(x, z, r, out = []) {
    out.length = 0;
    for (let cz = Math.floor((z - r) / 32); cz <= Math.floor((z + r) / 32); cz++) {
      for (let cx = Math.floor((x - r) / 32); cx <= Math.floor((x + r) / 32); cx++) {
        const a = this.cells.get(cz * 4096 + cx);
        if (!a) continue;
        for (const o of a) if (!out.includes(o) && (o.x - x) ** 2 + (o.z - z) ** 2 < (o.rad + r) ** 2) out.push(o);
      }
    }
    return out;
  }
  // Pushes a circle (x, z, radius) at feet height y out of every box; returns the push.
  resolve(p, radius, y, height = 1.8) {
    const near = this.query(p.x, p.z, radius + 2, this._q || (this._q = []));
    let hit = false;
    for (const o of near) {
      if (y > o.top - 0.05 || y + height < o.y0) continue;
      const dx = p.x - o.x, dz = p.z - o.z;
      const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
      const cx = Math.max(-o.hw, Math.min(o.hw, lx)), cz = Math.max(-o.hd, Math.min(o.hd, lz));
      let ex = lx - cx, ez = lz - cz;
      const d2 = ex * ex + ez * ez;
      if (d2 >= radius * radius) continue;
      let nx, nz, push;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        nx = ex / d;
        nz = ez / d;
        push = radius - d;
      } else {
        const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz);
        if (px < pz) {
          nx = Math.sign(lx) || 1;
          nz = 0;
          push = px + radius;
        } else {
          nx = 0;
          nz = Math.sign(lz) || 1;
          push = pz + radius;
        }
      }
      // Back to world axes.
      p.x += (nx * o.c + nz * o.s) * push;
      p.z += (-nx * o.s + nz * o.c) * push;
      hit = true;
    }
    return hit;
  }
  // The highest roof or deck under (x, z) that the feet at y can stand on, or -Infinity.
  floorAt(x, z, y, reach = 0.7) {
    const near = this.query(x, z, 0.5, this._f || (this._f = []));
    let best = -Infinity;
    for (const o of near) {
      if (o.top > y + reach || o.top <= best) continue;
      const dx = x - o.x, dz = z - o.z;
      const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
      if (Math.abs(lx) <= o.hw + 0.1 && Math.abs(lz) <= o.hd + 0.1) best = o.top;
    }
    return best;
  }
  // Overlap test for placing a new box (with a margin).
  overlaps(x, z, hw, hd, rot, margin) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const near = this.query(x, z, Math.hypot(hw, hd) + margin + 2, []);
    const ax = [[c, -s], [s, c]];
    for (const o of near) {
      const bx = [[o.c, -o.s], [o.s, o.c]];
      const dx = o.x - x, dz = o.z - z;
      let sep = false;
      for (const [ux, uz] of [...ax, ...bx]) {
        const ra = hw * Math.abs(ux * c - uz * s) + hd * Math.abs(ux * s + uz * c);
        const rb = o.hw * Math.abs(ux * o.c - uz * o.s) + o.hd * Math.abs(ux * o.s + uz * o.c);
        if (Math.abs(dx * ux + dz * uz) > ra + rb + margin) {
          sep = true;
          break;
        }
      }
      if (!sep) return true;
    }
    return false;
  }
}

// ---- layout -------------------------------------------------------------------
const PLAN = {
  capital: { houses: 30, plaza: 17, specials: ['keep', 'temple', 'guild', 'merchant', 'inn', 'smith', 'bank'], stalls: 7, centre: 'fountain', walls: 1, lamps: 14 },
  town: { houses: 15, plaza: 12, specials: ['temple', 'guild', 'merchant', 'inn', 'smith'], stalls: 4, centre: 'well', lamps: 8 },
  village: { houses: 9, plaza: 9, specials: ['temple', 'inn', 'smith'], stalls: 2, centre: 'well', lamps: 4 },
  hamlet: { houses: 4, plaza: 6, specials: ['inn'], stalls: 1, centre: 'well', lamps: 2 },
  fort: { houses: 4, plaza: 10, specials: ['keep', 'smith'], stalls: 0, walls: 1, lamps: 4 },
  temple: { houses: 2, plaza: 8, specials: ['temple', 'inn'], stalls: 1, lamps: 3 },
  outpost: { houses: 2, plaza: 10, specials: ['inn', 'merchant'], stalls: 5, centre: 'well', walls: 1, lamps: 4 },
  citadel: { houses: 0, plaza: 30, specials: ['keep'], stalls: 0 },
  camp: { houses: 0, plaza: 8, specials: [], stalls: 2, tents: 5, lamps: 3 },
  academy: { houses: 8, plaza: 14, specials: ['keep', 'temple', 'guild', 'merchant', 'inn'], stalls: 3, centre: 'fountain', walls: 1, lamps: 10 },
  hold: { houses: 12, plaza: 12, specials: ['keep', 'smith', 'guild', 'merchant', 'inn', 'temple'], stalls: 4, centre: 'well', walls: 1, lamps: 10 },
  stronghold: { houses: 7, plaza: 12, specials: ['keep', 'smith', 'inn'], stalls: 3, centre: 'well', walls: 1, lamps: 6, tents: 4 },
  castle: { houses: 5, plaza: 11, specials: ['keep', 'temple', 'inn'], stalls: 1, centre: 'fountain', walls: 1, lamps: 8 },
  sanctuary: { houses: 3, plaza: 12, specials: ['temple', 'inn'], stalls: 1, centre: 'fountain', lamps: 8 },
  glade: { houses: 0, plaza: 10, specials: [], stalls: 2, lamps: 10 },
};

export class Towns {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    this.colliders = new Colliders();
    this.spots = {};
    this.towns = [];
    this.beacons = {};
    this.landmarks = [];
    this.solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
    this._m = new THREE.Matrix4();
    for (const s of world.plan.settlements) this._buildTown(s);
    this._buildLandmarks();
  }

  _ground(x, z) {
    const w = this.world;
    return w.heightAt(x, z);
  }

  // Places a generated building at (x, z) facing rot into a bucket; adds its collider.
  _place(bucket, b, x, z, rot, tag = null, yOverride = null) {
    const c = Math.cos(rot), s = Math.sin(rot);
    let y = yOverride;
    if (y === null) {
      const hs = [this._ground(x, z)];
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const lx = sx * b.hw * 0.8, lz = sz * b.hd * 0.8;
        hs.push(this._ground(x + lx * c + lz * s, z - lx * s + lz * c));
      }
      hs.sort((a, b2) => a - b2);
      y = (hs[2] + hs[3]) / 2;
    }
    this._m.makeRotationY(rot).setPosition(x, y, z);
    for (const g of b.solid) bucket.solid.push(g.applyMatrix4(this._m));
    for (const g of b.glow) bucket.glow.push(g.applyMatrix4(this._m));
    if (b.flame) bucket.flame = b.flame.map((g) => g.applyMatrix4(this._m));
    if (b.hw > 0) this.colliders.add(x, z, b.hw, b.hd, rot, y - 3, y + b.h, tag);
    return { x, y, z, rot, door: { x: x + s * (b.hd + 1.4), z: z + c * (b.hd + 1.4), rot } };
  }

  _free(s, x, z, hw, hd, rot, margin = 1.6) {
    const w = this.world;
    const c = Math.cos(rot), sn = Math.sin(rot);
    if (Math.hypot(x - s.x, z - s.z) > s.r - 3) return false;
    let lo = Infinity, hi = -Infinity;
    for (const [sx, sz] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1.25]]) {
      const lx = sx * hw, lz = sz * hd, px = x + lx * c + lz * sn, pz = z - lx * sn + lz * c;
      const h = w.heightAt(px, pz);
      if (w.waterAt(px, pz) > h - 0.4) return false;
      if (w.roadAt(px, pz) > 0.12) return false;
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    if (hi - lo > 3.2) return false;
    return !this.colliders.overlaps(x, z, hw, hd, rot, margin);
  }

  // Finds a spot on rings around the plaza for a footprint; returns {x, z, rot} or null.
  _ringSpot(s, rng, hw, hd, r0, margin = 1.6, tries = 60) {
    const px = s.px ?? s.x, pz = s.pz ?? s.z;
    for (let ring = 0; ring < 12; ring++) {
      const R = r0 + hd + ring * 7;
      if (R > s.r - 2) break;
      const steps = Math.max(8, Math.floor((TAU * R) / (hw * 2 + 3)));
      const a0 = rng() * TAU;
      for (let k = 0; k < Math.min(steps, tries); k++) {
        const a = a0 + (k * TAU) / steps;
        const x = px + Math.cos(a) * R, z = pz + Math.sin(a) * R;
        const rot = Math.atan2(px - x, pz - z);
        if (this._free(s, x, z, hw, hd, rot, margin)) return { x, z, rot };
      }
    }
    return null;
  }

  _buildTown(s) {
    const region = REGIONS[s.regionIndex ?? REGIONS.findIndex((r) => r.key === s.region)];
    const styleKey = s.style || (s.kind === 'citadel' || s.region === 'gloam' ? 'gloam' : region.key);
    const P = PLAN[s.kind] || PLAN.village;
    const rng = mulberry32(hashStr(s.key));
    const bucket = { solid: [], glow: [] };
    const px = s.px ?? s.x, pz = s.pz ?? s.z;
    const spots = { key: s.key, name: s.name, region: region.key, kind: s.kind, plaza: { x: px, z: pz, y: this._ground(px, pz), r: P.plaza }, stalls: [], homes: [], gates: [], lamps: [], piers: [], tents: [] };
    this.spots[s.key] = spots;

    if (s.key === 'keepers') {
      // The Lanternkeepers' camp on the crater rim.
      for (let i = 0; i < P.tents; i++) {
        const a = (i / P.tents) * TAU, b = A.tent(rng, i % 2 ? '#c8b48a' : '#9a8a6a');
        const x = px + Math.cos(a) * 11, z = pz + Math.sin(a) * 11;
        spots.tents.push(this._place(bucket, b, x, z, Math.atan2(px - x, pz - z)));
      }
      spots.fire = this._place(bucket, A.campfire(), px, pz, 0);
    }

    if (P.centre) {
      const b = P.centre === 'fountain' ? A.fountain(styleKey) : A.well(styleKey);
      spots.centre = this._place(bucket, b, px, pz, 0);
    }
    // Seats of power and civic buildings, as close to the plaza as they fit.
    for (const kind of P.specials) {
      let b;
      if (kind === 'keep') b = A.keep(styleKey, rng);
      else if (kind === 'temple') b = A.temple(styleKey, rng);
      else if (kind === 'smith') b = A.smithy(styleKey, rng);
      else if (kind === 'guild') b = A.hall(styleKey, rng, 'guild');
      else if (kind === 'merchant') b = A.hall(styleKey, rng, 'merchant');
      else if (kind === 'bank') b = A.hall(styleKey, rng, 'bank');
      else b = A.hall(styleKey, rng, 'inn');
      if (kind === 'keep' && s.kind === 'citadel') {
        spots.keep = this._place(bucket, b, s.x, s.z, 0, 'citadel');
        continue;
      }
      const spot = this._ringSpot(s, rng, b.hw, b.hd, P.plaza + (kind === 'keep' ? 10 : 3), 2.2);
      if (!spot) continue;
      spots[kind] = this._place(bucket, b, spot.x, spot.z, spot.rot, kind);
    }
    // Market stalls around the edge of the plaza.
    for (let i = 0; i < P.stalls; i++) {
      const b = A.stall(styleKey, rng);
      const spot = this._ringSpot(s, rng, b.hw, b.hd, Math.max(3, P.plaza - 5), 1.0, 30);
      if (!spot) continue;
      const placed = this._place(bucket, b, spot.x, spot.z, spot.rot, 'stall');
      // The counter faces the plaza; the trader stands behind it.
      placed.trader = { x: spot.x - Math.sin(spot.rot) * 1.5, z: spot.z - Math.cos(spot.rot) * 1.5, rot: spot.rot };
      spots.stalls.push(placed);
    }
    // Homes.
    for (let i = 0; i < P.houses; i++) {
      const b = A.house(styleKey, rng, s.kind === 'capital' && rng() < 0.35 ? 1.35 : 1);
      const spot = this._ringSpot(s, rng, b.hw, b.hd, P.plaza + 6, 1.8);
      if (!spot) break;
      spots.homes.push(this._place(bucket, b, spot.x, spot.z, spot.rot, 'home'));
    }
    // Tents (war camps and orc strongholds) and the fairy ring at a glade.
    if (P.tents && s.key !== 'keepers') for (let i = 0; i < P.tents; i++) {
      const b = A.tent(rng, s.style === 'orc' ? '#8a6a4a' : '#c8b48a');
      const spot = this._ringSpot(s, rng, b.hw, b.hd, P.plaza + 4, 1.2, 30);
      if (spot) spots.tents.push(this._place(bucket, b, spot.x, spot.z, spot.rot, 'tent'));
    }
    if (s.kind === 'glade') spots.centre = this._place(bucket, A.fairyRing(rng), px, pz, 0);
    // Lamps along the plaza and streets.
    for (let i = 0; i < (P.lamps || 0); i++) {
      const a = (i / (P.lamps || 1)) * TAU + 0.3, R = P.plaza + 1 + (i % 2) * 9;
      const x = px + Math.cos(a) * R, z = pz + Math.sin(a) * R;
      if (this._free(s, x, z, 0.3, 0.3, 0, 0.6)) spots.lamps.push(this._place(bucket, A.lamp(styleKey), x, z, 0, 'lamp'));
    }
    // Walls with gates where the roads come in.
    if (P.walls) this._walls(s, styleKey, bucket, spots, rng);
    // Piers where the town meets deep water.
    if (s.kind !== 'citadel' && s.kind !== 'camp') this._piers(s, styleKey, bucket, spots);
    if (s.kind === 'citadel') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.4, x = s.x + Math.cos(a) * 50, z = s.z + Math.sin(a) * 50;
        this._place(bucket, A.ruin(STONE[8], rng), x, z, a);
      }
    }
    this._finish(s, bucket);
  }

  _walls(s, styleKey, bucket, spots, rng) {
    const w = this.world;
    // Fit the ring to what was built, leaving a street inside the wall.
    let ext = 0;
    for (const o of this.colliders.query(s.x, s.z, s.r)) if (o.tag !== 'wall' && o.tag !== 'lamp') ext = Math.max(ext, Math.hypot(o.x - s.x, o.z - s.z) + o.rad);
    const R = Math.min(s.r - 2, Math.max(30, ext + 10)), n = Math.max(10, Math.round((TAU * R) / 14));
    const len = (TAU * R) / n + 0.4;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, am = (a0 + a1) / 2;
      const x0 = s.x + Math.cos(a0) * R, z0 = s.z + Math.sin(a0) * R;
      const x1 = s.x + Math.cos(a1) * R, z1 = s.z + Math.sin(a1) * R;
      const xm = s.x + Math.cos(am) * R, zm = s.z + Math.sin(am) * R;
      let road = 0;
      for (let k = 0; k <= 6; k++) {
        const t = k / 6, ak = a0 + (a1 - a0) * t;
        for (const dr of [-6, 0, 6]) road = Math.max(road, w.roadAt(s.x + Math.cos(ak) * (R + dr), s.z + Math.sin(ak) * (R + dr)));
      }
      const wet = w.waterAt(xm, zm) > w.heightAt(xm, zm) - 0.5;
      if (wet) continue;
      const rot = Math.atan2(-(z1 - z0), x1 - x0);
      if (road > 0.05) {
        spots.gates.push({ x: xm, z: zm, rot: Math.atan2(s.x - xm, s.z - zm), y: this._ground(xm, zm) });
        for (const [tx, tz] of [[x0, z0], [x1, z1]]) this._place(bucket, { solid: A.tower(styleKey, 10), glow: [], hw: 3, hd: 3, h: 14 }, tx, tz, 0, 'wall');
        continue;
      }
      const y = Math.min(this._ground(x0, z0), this._ground(x1, z1));
      this._m.makeRotationY(rot).setPosition(x0, y, z0);
      for (const g of A.wallSegment(styleKey, len, 7)) bucket.solid.push(g.applyMatrix4(this._m));
      this.colliders.add(xm, zm, len / 2, 1.1, rot, y - 3, y + 8, 'wall');
      if (i % 3 === 0) this._place(bucket, { solid: A.tower(styleKey, 11), glow: [], hw: 3, hd: 3, h: 15 }, x0, z0, 0, 'wall');
    }
  }

  _piers(s, styleKey, bucket, spots) {
    const w = this.world;
    let made = 0;
    for (let i = 0; i < 24 && made < 2; i++) {
      const a = (i / 24) * TAU;
      let shore = null;
      for (let d = s.r * 0.4; d < s.r + 30; d += 2) {
        const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
        if (w.depthAt(x, z) > 0.3) {
          shore = { x, z, d };
          break;
        }
      }
      if (!shore) continue;
      const tip = { x: shore.x + Math.cos(a) * 14, z: shore.z + Math.sin(a) * 14 };
      if (w.depthAt(tip.x, tip.z) < 2) continue;
      if (spots.piers.some((p) => Math.hypot(p.x - shore.x, p.z - shore.z) < 40)) continue;
      const rot = Math.atan2(Math.cos(a), Math.sin(a));
      const y = w.waterAt(shore.x, shore.z);
      this._m.makeRotationY(rot).setPosition(shore.x - Math.cos(a) * 2, y, shore.z - Math.sin(a) * 2);
      for (const g of A.pier(16, styleKey)) bucket.solid.push(g.applyMatrix4(this._m));
      spots.piers.push({ x: shore.x, z: shore.z, rot, tip, y: y + 1.3 });
      made++;
    }
  }

  _finish(s, bucket) {
    if (!bucket.solid.length) return;
    const solid = new THREE.Mesh(mergeGeometries(bucket.solid, false), this.solidMat);
    for (const g of bucket.solid) g.dispose();
    solid.castShadow = true;
    solid.receiveShadow = true;
    solid.matrixAutoUpdate = false;
    this.group.add(solid);
    let glow = null;
    if (bucket.glow.length) {
      glow = new THREE.Mesh(mergeGeometries(bucket.glow, false), this.glowMat);
      for (const g of bucket.glow) g.dispose();
      glow.matrixAutoUpdate = false;
      this.group.add(glow);
    }
    let flame = null;
    if (bucket.flame) {
      flame = new THREE.Mesh(mergeGeometries(bucket.flame, false), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }));
      flame.matrixAutoUpdate = false;
      flame.visible = false;
      this.group.add(flame);
    }
    const t = { key: s.key, x: s.x, z: s.z, r: s.r, solid, glow, flame, far: s.kind === 'capital' || s.kind === 'citadel' ? 2600 : 1500 };
    this.towns.push(t);
    return t;
  }

  _buildLandmarks() {
    const w = this.world;
    for (const p of w.plan.pois) {
      const rng = mulberry32(hashStr(p.key));
      const style = REGIONS[p.region]?.key || 'vale';
      let b;
      if (p.kind === 'waystone') b = A.waystone(STONE[p.region] || STONE[0]);
      else if (p.kind === 'shrine') b = A.shrine(p.region === 8 ? 'gloam' : style);
      else if (p.kind === 'camp') b = A.camp(rng, p.region === 8);
      else if (p.kind === 'ruin' || (p.kind === 'lair' && p.r > 0)) b = A.ruin(STONE[p.region] || STONE[0], rng);
      else if (p.kind === 'lair') {
        this.landmarks.push({ ...p, y: w.waterAt(p.x, p.z) });
        continue;
      } else continue;
      const bucket = { solid: [], glow: [] };
      const placed = this._place(bucket, b, p.x, p.z, rng() * TAU, p.kind);
      const t = this._finish({ key: p.key, x: p.x, z: p.z, r: 20, kind: 'poi' }, bucket);
      if (t) t.far = 1100;
      this.landmarks.push({ ...p, y: placed.y });
    }
    for (const bc of w.plan.beacons) {
      const bucket = { solid: [], glow: [] };
      const ri = bc.regionIndex ?? REGIONS.findIndex((r) => r.key === bc.region);
      let x = bc.x, z = bc.z;
      if (bc.inTown || bc.at) {
        // In a town: stand it beside the plaza.
        const sp = this.spots[bc.at];
        const spot = sp ? this._ringSpot(w.settlement(bc.at), mulberry32(7), 3, 3, sp.plaza.r + 2, 2) : null;
        if (spot) {
          x = spot.x;
          z = spot.z;
        }
      }
      const placed = this._place(bucket, A.beaconTower(STONE[ri] || STONE[0]), x, z, 0, 'beacon');
      const t = this._finish({ key: `beacon-${bc.key}`, x, z, r: 30, kind: 'poi' }, bucket);
      if (t) t.far = 3000;
      this.beacons[bc.key] = { ...bc, x, z, y: placed.y, flame: t?.flame, lit: false };
    }
  }

  setBeaconLit(key, lit) {
    const b = this.beacons[key];
    if (!b) return;
    b.lit = lit;
    if (b.flame) b.flame.visible = lit;
  }

  update(camera, night) {
    const cx = camera.position.x, cz = camera.position.z;
    for (const t of this.towns) {
      const vis = (t.x - cx) ** 2 + (t.z - cz) ** 2 < (t.far + t.r) ** 2;
      t.solid.visible = vis;
      if (t.glow) t.glow.visible = vis;
    }
    const k = 0.25 + night * 1.55;
    this.glowMat.color.setRGB(k, k, k);
  }
}
