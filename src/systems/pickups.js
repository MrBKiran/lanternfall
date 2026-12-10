// Coins, gloom gel and tonics that pop out of defeated creatures and fly to the hero.
import * as THREE from 'three';
import { heightAt } from '../world/heightfield.js';

export class Pickups {
  constructor(game) {
    this.game = game;
    this.list = [];
    const coin = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12);
    coin.rotateX(Math.PI / 2);
    this.kinds = {
      coin: { geo: coin, mat: new THREE.MeshStandardMaterial({ color: '#ffd24a', metalness: 0.7, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.6 }) },
      gel: { geo: new THREE.IcosahedronGeometry(0.2, 0), mat: new THREE.MeshStandardMaterial({ color: '#8f6cff', emissive: '#4a22c9', emissiveIntensity: 0.9, flatShading: true }) },
      tonic: { geo: new THREE.SphereGeometry(0.2, 8, 6), mat: new THREE.MeshStandardMaterial({ color: '#e0414f', emissive: '#7a0d18', emissiveIntensity: 0.7, roughness: 0.2 }) },
    };
  }

  drop(kind, pos, amount = 1) {
    const k = this.kinds[kind];
    const mesh = new THREE.Mesh(k.geo, k.mat);
    mesh.castShadow = true;
    const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 2;
    this.game.scene.add(mesh);
    this.list.push({ kind, amount, mesh, x: pos.x, y: pos.y + 1, z: pos.z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 6, t: 0 });
  }

  collect(it) {
    const g = this.game, s = g.state;
    if (it.kind === 'coin') {
      s.coins += it.amount;
      g.audio.coin();
      g.hud.floater(g.player.pos, `+${it.amount}`, 'coin', 2.4);
    } else if (it.kind === 'gel') {
      s.gel += it.amount;
      g.hud.floater(g.player.pos, '+1 gel', 'gel', 2.4);
    } else {
      s.potions += 1;
      g.audio.potion();
      g.hud.toast('Found a healing tonic', 'loot');
    }
  }

  update(dt) {
    const g = this.game, p = g.player.pos;
    this.list = this.list.filter((it) => {
      it.t += dt;
      const dx = p.x - it.x, dz = p.z - it.z, d = Math.hypot(dx, dz);
      if (it.t > 0.5 && d < 5 && !g.player.dead) {
        const k = Math.min(1, dt * 10);
        it.x += dx * k;
        it.z += dz * k;
        it.y += (p.y + 1 - it.y) * k;
        if (d < 0.9) {
          this.collect(it);
          g.scene.remove(it.mesh);
          return false;
        }
      } else {
        const gh = Math.max(heightAt(it.x, it.z), 0) + 0.35;
        it.vy -= 18 * dt;
        it.x += it.vx * dt;
        it.z += it.vz * dt;
        it.y += it.vy * dt;
        if (it.y < gh) {
          it.y = gh;
          it.vy = Math.abs(it.vy) * 0.35;
          it.vx *= 0.6;
          it.vz *= 0.6;
          if (it.vy < 0.8) it.vy = 0;
        }
      }
      it.mesh.position.set(it.x, it.y + Math.sin(it.t * 3) * 0.08, it.z);
      it.mesh.rotation.y += dt * 3;
      if (it.t > 90) {
        g.scene.remove(it.mesh);
        return false;
      }
      return true;
    });
  }
}
