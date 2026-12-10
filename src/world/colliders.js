// Circle colliders in a spatial hash: trees, rocks, houses and stones block movement.
const CELL = 12;
const cells = new Map();
const key = (cx, cz) => cx * 4096 + cz;

export function addCollider(x, z, r) {
  const k = key(Math.floor(x / CELL), Math.floor(z / CELL));
  let list = cells.get(k);
  if (!list) cells.set(k, (list = []));
  const c = { x, z, r };
  list.push(c);
  return c;
}

// Pushes a moving circle (pos.x, pos.z, radius) out of every collider it overlaps.
export function resolveCircle(pos, radius) {
  const cx = Math.floor(pos.x / CELL), cz = Math.floor(pos.z / CELL);
  let hit = false;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const list = cells.get(key(cx + i, cz + j));
      if (!list) continue;
      for (const c of list) {
        const dx = pos.x - c.x, dz = pos.z - c.z, min = c.r + radius, d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-8) {
          const d = Math.sqrt(d2), push = (min - d) / d;
          pos.x += dx * push;
          pos.z += dz * push;
          hit = true;
        }
      }
    }
  }
  return hit;
}
