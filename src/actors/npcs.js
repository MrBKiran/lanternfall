// The folk of Mossbrook. They turn to greet the hero; Pip can't keep still.
import * as THREE from 'three';
import { buildHumanoid, animateHumanoid } from './humanoid.js';
import { heightAt } from '../world/heightfield.js';
import { addCollider, resolveCircle } from '../world/colliders.js';

const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

const DEFS = {
  elder: { name: 'Elder Ysolde', look: { tunic: '#5b4a8f', robe: true, hatStyle: 'circlet', hair: '#e8e4dc', scarf: '#c9a14a', staff: true, skin: '#e9c2a0' } },
  merchant: { name: 'Wren the Trader', look: { tunic: '#b8562f', hatStyle: 'cap', hat: '#2f5d8f', hair: '#3b2416', scarf: null, skin: '#c98e62' } },
  tam: { name: 'Old Tam', look: { tunic: '#6d6a3a', hatStyle: 'hood', hat: '#4f5d3a', beard: '#d9d4cc', scarf: null, skin: '#e3b48f' } },
  pip: { name: 'Pip', look: { tunic: '#e0b23a', hatStyle: 'none', hair: '#a0522d', scarf: '#d24d57', scale: 0.72, skin: '#f3cfae' } },
};

export class NPCs {
  constructor(game, spots) {
    this.list = Object.entries(DEFS).map(([id, d]) => {
      const sp = spots[id];
      const h = buildHumanoid(d.look);
      const npc = {
        id, name: d.name, h,
        pos: new THREE.Vector3(sp.x, heightAt(sp.x, sp.z), sp.z),
        home: { x: sp.x, z: sp.z }, face: sp.face, heading: sp.face,
        tx: sp.x, tz: sp.z, wt: 0, line: 0,
      };
      h.root.position.copy(npc.pos);
      h.root.rotation.y = sp.face;
      game.scene.add(h.root);
      if (id !== 'pip') addCollider(sp.x, sp.z, 0.55);
      return npc;
    });
  }

  get(id) {
    return this.list.find((n) => n.id === id);
  }

  update(dt, game) {
    for (const n of this.list) {
      const p = game.player.pos;
      const d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z);
      const talking = game.talking === n;
      let moving = false, want = n.face;
      if (n.id === 'pip' && !talking && d > 2.2) {
        n.wt -= dt;
        if (n.wt <= 0) {
          const a = Math.random() * 6.28, r = 3 + Math.random() * 6;
          n.tx = n.home.x + Math.cos(a) * r;
          n.tz = n.home.z + Math.sin(a) * r;
          n.wt = 3 + Math.random() * 4;
        }
        const mx = n.tx - n.pos.x, mz = n.tz - n.pos.z, l = Math.hypot(mx, mz);
        if (l > 0.4) {
          n.pos.x += (mx / l) * 2.2 * dt;
          n.pos.z += (mz / l) * 2.2 * dt;
          resolveCircle(n.pos, 0.35);
          n.pos.y = heightAt(n.pos.x, n.pos.z);
          moving = true;
          want = Math.atan2(mx, mz);
        }
      }
      if (d < 6 && !moving) want = Math.atan2(p.x - n.pos.x, p.z - n.pos.z);
      n.heading = lerpAngle(n.heading, want, 1 - Math.exp(-5 * dt));
      animateHumanoid(n.h, dt, { moving, speed: 0.6, attack: -1, air: false, t: game.clock + n.home.x, talk: talking });
      n.h.root.position.copy(n.pos);
      n.h.root.rotation.y = n.heading;
    }
  }
}
