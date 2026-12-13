// Turns hand-placed geography into concrete features with heights: rivers that
// only flow downhill, lakes that sit in their basins, flattened town sites,
// roads that avoid water and steep climbs, bridges, and points of interest.
// It reads the low-resolution base terrain, before rivers and towns exist.
import { RIVERS, LAKES, SETTLEMENTS, ROADS, BEACONS, LAIRS } from '../data/geography.js';
import { REGIONS, REGION_INDEX } from '../data/regions.js';
import { Rng } from '../core/rng.js';
import { clamp, lerp, segDist, segCross, TAU } from '../core/mathx.js';

export const CRATER = { x: 0, z: -50, r: 560 };

// Nearest heartland, without the shader's wandering borders: good enough for planning.
export function roughRegion(x, z) {
  let best = 0, bd = Infinity;
  REGIONS.forEach((r, i) => {
    const d = Math.hypot(x - r.center[0], z - r.center[1]) - r.bias;
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

function cumulative(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

// Evenly spaced points along a polyline, swung side to side so rivers meander.
function resample(pts, step, amp, rng) {
  const cum = cumulative(pts), L = cum[cum.length - 1];
  const n = Math.max(2, Math.round(L / step)), phase = rng.range(0, 100), out = [];
  let seg = 0;
  for (let k = 0; k <= n; k++) {
    const s = (k / n) * L;
    while (seg < pts.length - 2 && cum[seg + 1] < s) seg++;
    const a = pts[seg], b = pts[seg + 1];
    const sl = Math.max(1e-6, cum[seg + 1] - cum[seg]), t = (s - cum[seg]) / sl;
    const nx = -(b[1] - a[1]) / sl, nz = (b[0] - a[0]) / sl;
    const fade = Math.min(1, s / 150, (L - s) / 150);
    const off = (Math.sin(s * 0.011 + phase) * 0.6 + Math.sin(s * 0.031 + phase * 1.7) * 0.4) * amp * fade;
    out.push([a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + nz * off]);
  }
  return out;
}

function chaikin(pts, iters) {
  for (let it = 0; it < iters; it++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
}

export function planWorld(baseH) {
  const slopeAt = (x, z) => Math.max(Math.abs(baseH(x + 8, z) - baseH(x - 8, z)), Math.abs(baseH(x, z + 8) - baseH(x, z - 8))) / 16;

  // Lakes settle at the lowest point of their rim.
  const lakes = LAKES.map((L, i) => {
    let minH = Infinity;
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * TAU;
      minH = Math.min(minH, baseH(L.x + Math.cos(a) * L.r * 1.05, L.z + Math.sin(a) * L.r * 1.05));
    }
    return { ...L, level: Math.max(1.2, minH - 0.8), seed: i * 3.7 + 1.3, shore: 40, region: roughRegion(L.x, L.z) };
  });

  // Towns sit at the average height of their ground unless a height is given.
  const settlements = SETTLEMENTS.map((s) => {
    let h = s.h;
    if (h === undefined) {
      let sum = baseH(s.x, s.z), n = 1;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        sum += baseH(s.x + Math.cos(a) * s.r * 0.5, s.z + Math.sin(a) * s.r * 0.5);
        n++;
      }
      h = Math.max(3, sum / n);
    }
    return { ...s, h, regionIndex: REGION_INDEX[s.region], blend: clamp(s.r * 0.45, 22, 70), px: s.x, pz: s.z };
  });
  const town = Object.fromEntries(settlements.map((s) => [s.key, s]));

  const beacons = BEACONS.map((b) => {
    if (b.at) {
      const s = town[b.at];
      return { ...b, x: s.x, z: s.z, h: s.h, inTown: true, regionIndex: REGION_INDEX[b.region] };
    }
    let x = b.x, z = b.z, h = baseH(x, z);
    if (b.seek) {
      for (let r = 20; r <= b.seek; r += 20) {
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * TAU, cx = b.x + Math.cos(a) * r, cz = b.z + Math.sin(a) * r, ch = baseH(cx, cz);
          // Keep the beacon (and the fight for it) well clear of any town.
          if (settlements.some((s) => Math.hypot(cx - s.x, cz - s.z) < s.r + 60)) continue;
          if (ch > h) {
            h = ch;
            x = cx;
            z = cz;
          }
        }
      }
    }
    return { ...b, x, z, h: Math.max(h, 4), inTown: false, regionIndex: REGION_INDEX[b.region] };
  });

  // Rivers: meander, then take levels from the land that only ever fall.
  const rivers = RIVERS.map((R) => {
    const rng = new Rng(`river-${R.key}`);
    const amp = R.level === 0 ? 26 : clamp(10 + R.w1 * 1.2, 10, 36);
    const pts = chaikin(resample(R.pts, 50, amp, rng), 1);
    const cum = cumulative(pts), L = cum[cum.length - 1], n = pts.length;
    const widths = pts.map((_, i) => lerp(R.w0, R.w1, cum[i] / L));
    let levels;
    if (R.level === 0) {
      levels = pts.map(() => 0);
    } else {
      levels = pts.map(([x, z]) => baseH(x, z) - 2);
      for (let i = 0; i < n; i++) {
        const [x, z] = pts[i];
        for (const lk of lakes) if (Math.hypot(x - lk.x, z - lk.z) < lk.r) levels[i] = lk.level;
        for (const s of settlements) {
          if (Math.hypot(x - s.x, z - s.z) < s.r + s.blend * 0.6) levels[i] = Math.min(levels[i], s.h - 2.6);
        }
      }
      for (let i = 1; i < n; i++) levels[i] = Math.min(levels[i], levels[i - 1] - 0.05);
      for (let i = 0; i < n; i++) levels[i] = Math.max(levels[i], 0);
      if (R.into || baseH(pts[n - 1][0], pts[n - 1][1]) < 0.5) levels[n - 1] = 0;
    }
    return { key: R.key, name: R.name, fjord: R.level === 0, depth: R.depth, valley: R.valley, pts, widths, levels };
  });

  // Distance from a point to the nearest river's water edge.
  const riverClearance = (x, z) => {
    let best = Infinity, fjord = false;
    for (const r of rivers) {
      for (let i = 0; i < r.pts.length - 1; i++) {
        const a = r.pts[i], b = r.pts[i + 1];
        if (Math.abs(x - a[0]) > 400 && Math.abs(x - b[0]) > 400) continue;
        if (Math.abs(z - a[1]) > 400 && Math.abs(z - b[1]) > 400) continue;
        const s = segDist(x, z, a[0], a[1], b[0], b[1]);
        const d = s.d - lerp(r.widths[i], r.widths[i + 1], s.t);
        if (d < best) {
          best = d;
          fjord = r.fjord;
        }
      }
    }
    return { d: best, fjord };
  };

  // Many towns straddle a river; each gets a dry square near its middle for its plaza and roads.
  for (const s of settlements) {
    if (riverClearance(s.x, s.z).d >= 14) continue;
    let found = false;
    for (let r = 10; r <= s.r * 0.75 && !found; r += 8) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
        if (riverClearance(x, z).d >= 14 && !lakes.some((l) => Math.hypot(x - l.x, z - l.z) < l.r * 1.3)) {
          s.px = x;
          s.pz = z;
          found = true;
          break;
        }
      }
    }
  }

  // Roads pick their way between town squares, avoiding water and steep climbs.
  const roads = ROADS.map(([ak, bk, hw]) => {
    const a = town[ak], b = town[bk];
    const dx = b.px - a.px, dz = b.pz - a.pz, len = Math.hypot(dx, dz);
    const px = -dz / len, pz = dx / len, n = Math.max(2, Math.round(len / 70));
    const pts = [[a.px, a.pz]];
    let prevOff = 0, prevH = a.h;
    const toCrater = ak === 'keepers' || bk === 'keepers';
    for (let i = 1; i < n; i++) {
      const t = i / n, bx = a.px + dx * t, bz = a.pz + dz * t;
      let best = Infinity, bo = 0, bh = prevH;
      for (let o = -150; o <= 150; o += 25) {
        const x = bx + px * o, z = bz + pz * o, h = baseH(x, z);
        let c = Math.abs(h - prevH) * 4 + Math.abs(o) * 0.08 + Math.abs(o - prevOff) * 0.25;
        if (h < 1.5) c += 5000;
        for (const lk of lakes) if (Math.hypot(x - lk.x, z - lk.z) < lk.r * 1.25 + 18) c += 5000;
        if (!toCrater && Math.hypot(x - CRATER.x, z - CRATER.z) < CRATER.r) c += 3000;
        const rv = riverClearance(x, z);
        if (rv.fjord && rv.d < 40) c += 5000;
        else if (rv.d < 12) c += 120;
        if (c < best) {
          best = c;
          bo = o;
          bh = h;
        }
      }
      pts.push([bx + px * bo, bz + pz * bo]);
      prevOff = bo;
      prevH = bh;
    }
    pts.push([b.px, b.pz]);
    const path = chaikin(pts, 2);
    let hs = path.map(([x, z]) => {
      for (const s of settlements) if (Math.hypot(x - s.x, z - s.z) < s.r) return s.h;
      return Math.max(1.5, baseH(x, z));
    });
    for (let it = 0; it < 4; it++) hs = hs.map((h, i) => (i === 0 || i === hs.length - 1 ? h : (hs[i - 1] + h * 2 + hs[i + 1]) / 4));
    return { from: ak, to: bk, hw, pts: path.map((p, i) => [p[0], p[1], hs[i]]) };
  });

  // Bridges where roads cross rivers; the road rises to meet each deck.
  const bridges = [];
  for (const road of roads) {
    const P = road.pts;
    for (let i = 0; i < P.length - 1; i++) {
      for (const r of rivers) {
        if (r.fjord) continue;
        for (let j = 0; j < r.pts.length - 1; j++) {
          const a = r.pts[j], b = r.pts[j + 1];
          if (Math.max(P[i][0], P[i + 1][0]) < Math.min(a[0], b[0]) || Math.min(P[i][0], P[i + 1][0]) > Math.max(a[0], b[0])) continue;
          if (Math.max(P[i][1], P[i + 1][1]) < Math.min(a[1], b[1]) || Math.min(P[i][1], P[i + 1][1]) > Math.max(a[1], b[1])) continue;
          const t = segCross(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], a[0], a[1], b[0], b[1]);
          if (t < 0) continue;
          const x = lerp(P[i][0], P[i + 1][0], t), z = lerp(P[i][1], P[i + 1][1], t);
          if (bridges.some((q) => Math.hypot(q.x - x, q.z - z) < 20)) continue;
          const s = segDist(x, z, a[0], a[1], b[0], b[1]);
          const lvl = lerp(r.levels[j], r.levels[j + 1], s.t), w = lerp(r.widths[j], r.widths[j + 1], s.t);
          const deck = Math.max(lerp(P[i][2], P[i + 1][2], t), lvl + 2.6);
          bridges.push({ x, z, h: deck, angle: Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), len: 2 * (w + 5), w: road.hw * 2 + 1, river: r.key });
          for (const q of P) {
            const d = Math.hypot(q[0] - x, q[1] - z);
            if (d < 40) q[2] = Math.max(q[2], lerp(deck, q[2], d / 40));
          }
        }
      }
    }
  }

  const roadClearance = (x, z) => {
    let best = Infinity;
    for (const road of roads) {
      const P = road.pts;
      for (let i = 0; i < P.length - 1; i++) {
        if (Math.abs(x - P[i][0]) > 300 || Math.abs(z - P[i][1]) > 300) continue;
        best = Math.min(best, segDist(x, z, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]).d - road.hw);
      }
    }
    return best;
  };

  // Points of interest: beacons, waystones, camps, ruins and shrines.
  const rng = new Rng('points-of-interest');
  const pois = [];
  for (const b of beacons) pois.push({ kind: 'beacon', key: b.key, name: b.name, region: b.regionIndex, x: b.x, z: b.z, h: b.h, r: b.inTown ? 0 : 24 });
  // Lairs of the great foes: nudged to the nearest dry, gentle ground clear of towns and
  // rivers. A lair in the sea (the Drowned Reach) stays where it is.
  for (const L of LAIRS) {
    let x = L.x, z = L.z, h = baseH(x, z);
    const sea = L.key === 'deepmaw';
    const ok = (cx, cz) => {
      const ch = baseH(cx, cz);
      if (ch < 5 || slopeAt(cx, cz) > 0.3) return false;
      if (settlements.some((s) => Math.hypot(cx - s.x, cz - s.z) < s.r + s.blend + 50)) return false;
      if (lakes.some((l) => Math.hypot(cx - l.x, cz - l.z) < l.r * 1.2 + 25)) return false;
      if (pois.some((p) => Math.hypot(cx - p.x, cz - p.z) < 90)) return false;
      return riverClearance(cx, cz).d > 34;
    };
    if (!sea && !ok(x, z)) {
      search: for (let r = 16; r <= 320; r += 16) {
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * TAU, cx = L.x + Math.cos(a) * r, cz = L.z + Math.sin(a) * r;
          if (Math.abs(cx) > 1950 || Math.abs(cz) > 1950) continue;
          if (ok(cx, cz)) {
            x = cx;
            z = cz;
            h = baseH(cx, cz);
            break search;
          }
        }
      }
    }
    pois.push({ kind: 'lair', key: L.key, name: L.name, region: REGION_INDEX[L.region], x, z, h: sea ? 0 : Math.max(5, h), r: sea ? 0 : 22 });
  }

  const pickSpot = (ri, o = {}) => {
    const R = REGIONS[ri];
    for (let tries = 0; tries < 700; tries++) {
      const x = R.center[0] + rng.range(-720, 720), z = R.center[1] + rng.range(-720, 720);
      if (Math.abs(x) > 1950 || Math.abs(z) > 1950 || roughRegion(x, z) !== ri) continue;
      const h = baseH(x, z);
      if (h < 4 || slopeAt(x, z) > (o.maxSlope ?? 0.32)) continue;
      if (settlements.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + s.blend + (o.townGap ?? 90))) continue;
      if (lakes.some((l) => Math.hypot(x - l.x, z - l.z) < l.r * 1.3 + 25)) continue;
      if (pois.some((p) => Math.hypot(x - p.x, z - p.z) < (o.gap ?? 150))) continue;
      if (ri !== 8 && Math.hypot(x - CRATER.x, z - CRATER.z) < CRATER.r + 40) continue;
      if (riverClearance(x, z).d < 28) continue;
      const rc = roadClearance(x, z);
      if (rc < (o.roadGap ?? 22) || rc > (o.roadMax ?? Infinity)) continue;
      return { x, z, h };
    }
    return null;
  };

  // A waystone beside each settlement, where its first road leaves town.
  for (const s of settlements) {
    if (s.kind === 'citadel') continue;
    const road = roads.find((r) => r.from === s.key || r.to === s.key);
    let dx = 0, dz = 1;
    if (road) {
      const P = road.from === s.key ? road.pts : [...road.pts].reverse();
      const q = P.find((p) => Math.hypot(p[0] - s.x, p[1] - s.z) > s.r + 16) || P[P.length - 1];
      const l = Math.hypot(q[0] - s.x, q[1] - s.z) || 1;
      dx = (q[0] - s.x) / l;
      dz = (q[1] - s.z) / l;
    }
    const d = s.r + 14, x = s.x + dx * d - dz * 9, z = s.z + dz * d + dx * 9;
    pois.push({ kind: 'waystone', key: `ws-${s.key}`, name: `${s.name} Waystone`, region: s.regionIndex, x, z, h: s.h, r: 5, settlement: s.key });
  }
  for (const b of beacons) {
    if (b.inTown) continue;
    const a = rng.range(0, TAU), x = b.x + Math.cos(a) * 48, z = b.z + Math.sin(a) * 48;
    pois.push({ kind: 'waystone', key: `ws-${b.key}`, name: `${b.name} Waystone`, region: b.regionIndex, x, z, h: baseH(x, z), r: 5 });
  }

  for (let ri = 0; ri < REGIONS.length; ri++) {
    const kinds = [['waystone', 1, { roadMax: 120, gap: 300 }], ['shrine', 1, { gap: 200 }], ['camp', ri === 0 ? 3 : 4, {}], ['ruin', 2, {}]];
    for (const [kind, count, o] of kinds) {
      for (let k = 0; k < count; k++) {
        const s = pickSpot(ri, o);
        if (!s) continue;
        const r = kind === 'camp' ? 14 : kind === 'ruin' ? 18 : kind === 'shrine' ? 7 : 5;
        pois.push({ kind, key: `${kind}-${REGIONS[ri].key}-${k}`, region: ri, x: s.x, z: s.z, h: s.h, r });
      }
    }
  }

  const flats = [
    ...settlements.map((s) => ({ x: s.x, z: s.z, r: s.r, h: s.h, blend: s.blend, town: 1 })),
    ...pois.filter((p) => p.r > 0).map((p) => ({ x: p.x, z: p.z, r: p.r, h: p.h, blend: p.kind === 'beacon' ? 18 : 10, town: 0 })),
  ];
  return { lakes, settlements, beacons, rivers, roads, bridges, pois, flats };
}

// Packs features into float textures, bucketed into 128 m cells so each pixel
// of the world shader only looks at the features that can reach it.
export function packFeatures(plan, half = 2048) {
  const feats = [];
  const box = (x0, z0, x1, z1, pad) => [Math.min(x0, x1) - pad, Math.min(z0, z1) - pad, Math.max(x0, x1) + pad, Math.max(z0, z1) + pad];
  for (const r of plan.rivers) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1];
      const pad = Math.max(r.widths[i], r.widths[i + 1]) + r.valley + 8;
      feats.push({ t: [x0, z0, x1, z1, 1, r.levels[i], r.levels[i + 1], r.widths[i], r.depth, r.valley, r.widths[i + 1], 0], box: box(x0, z0, x1, z1, pad) });
    }
  }
  for (const road of plan.roads) {
    for (let i = 0; i < road.pts.length - 1; i++) {
      const [x0, z0, h0] = road.pts[i], [x1, z1, h1] = road.pts[i + 1];
      feats.push({ t: [x0, z0, x1, z1, 2, h0, h1, road.hw, 0, 0, 0, 0], box: box(x0, z0, x1, z1, road.hw + 12) });
    }
  }
  for (const l of plan.lakes) {
    feats.push({ t: [l.x, l.z, l.r, l.level, 3, l.depth, l.shore, l.seed, 0, 0, 0, 0], box: box(l.x, l.z, l.x, l.z, l.r * 1.3 + l.shore + 10) });
  }
  for (const f of plan.flats) {
    feats.push({ t: [f.x, f.z, f.r, f.h, 4, f.blend, f.town, 0, 0, 0, 0, 0], box: box(f.x, f.z, f.x, f.z, f.r + f.blend + 2) });
  }

  const featW = 512, featH = Math.max(1, Math.ceil((feats.length * 3) / featW));
  const featData = new Float32Array(featW * featH * 4);
  feats.forEach((f, i) => featData.set(f.t, i * 12));

  const cell = 128, cellsN = Math.round((half * 2) / cell);
  const lists = Array.from({ length: cellsN * cellsN }, () => []);
  feats.forEach((f, i) => {
    const c0x = clamp(Math.floor((f.box[0] + half) / cell), 0, cellsN - 1), c1x = clamp(Math.floor((f.box[2] + half) / cell), 0, cellsN - 1);
    const c0z = clamp(Math.floor((f.box[1] + half) / cell), 0, cellsN - 1), c1z = clamp(Math.floor((f.box[3] + half) / cell), 0, cellsN - 1);
    for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) lists[cz * cellsN + cx].push(i);
  });
  const idx = [], cellData = new Float32Array(cellsN * cellsN * 4);
  let maxPerCell = 0;
  lists.forEach((l, c) => {
    cellData[c * 4] = idx.length;
    cellData[c * 4 + 1] = l.length;
    maxPerCell = Math.max(maxPerCell, l.length);
    for (const v of l) idx.push(v);
  });
  const idxW = 512, idxH = Math.max(1, Math.ceil(idx.length / idxW));
  const idxData = new Float32Array(idxW * idxH * 4);
  idx.forEach((v, k) => {
    idxData[k * 4] = v;
  });
  return { featData, featW, featH, cellData, cellsN, cell, idxData, idxW, idxH, count: feats.length, maxPerCell };
}
