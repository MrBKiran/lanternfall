// The wandering lantern-bearer: movement relative to the camera, sprinting,
// jumping, sword swings with soft auto-aim, wading, and taking hits.
import * as THREE from 'three';
import { buildHumanoid, animateHumanoid } from './humanoid.js';
import { heightAt, WORLD, clamp } from '../world/heightfield.js';
import { resolveCircle } from '../world/colliders.js';

const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export class Player {
  constructor(game) {
    this.game = game;
    this.h = buildHumanoid({ sword: true, lantern: true });
    this.mesh = this.h.root;
    this.light = new THREE.PointLight('#ffc86b', 0, 18, 2);
    this.light.position.set(-0.5, 1.5, 0.5);
    this.mesh.add(this.light);
    game.scene.add(this.mesh);
    this.pos = new THREE.Vector3();
    this.vy = 0;
    this.heading = 0;
    this.target = 0;
    this.onGround = true;
    this.attackT = -1;
    this.attackCd = 0;
    this.hitDone = false;
    this.invuln = 0;
    this.stDelay = 0;
    this.lastHurt = -99;
    this.dead = false;
    this.moving = false;
  }

  place(x, z, heading = 0) {
    this.pos.set(x, heightAt(x, z), z);
    this.heading = this.target = heading;
    this.vy = 0;
    this.onGround = true;
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = heading;
  }

  update(dt) {
    const g = this.game, s = g.state, inp = g.input;
    const act = g.mode === 'play' && !this.dead;
    this.invuln = Math.max(0, this.invuln - dt);
    this.attackCd -= dt;

    let mx = 0, mz = 0;
    if (act) {
      const yaw = g.cam.yaw, ax = inp.moveX, ay = inp.moveY;
      mx = -Math.sin(yaw) * ay + Math.cos(yaw) * ax;
      mz = -Math.cos(yaw) * ay - Math.sin(yaw) * ax;
      const l = Math.hypot(mx, mz);
      if (l > 1) { mx /= l; mz /= l; }
    }
    const mag = Math.hypot(mx, mz);
    this.moving = mag > 0.08;
    const h0 = heightAt(this.pos.x, this.pos.z);
    const sprint = this.moving && inp.sprint && s.stamina > 1 && this.attackT < 0;
    let speed = (sprint ? 9.2 : 5.6) * Math.min(1, mag * 1.2);
    if (h0 < 0.3) speed *= 0.6;
    if (this.attackT >= 0) speed *= 0.35;
    if (sprint) {
      s.stamina = Math.max(0, s.stamina - 20 * dt);
      this.stDelay = 0.8;
    } else if ((this.stDelay -= dt) <= 0) {
      s.stamina = Math.min(100, s.stamina + 24 * dt);
    }

    if (this.moving) {
      const nx = this.pos.x + mx * speed * dt, nz = this.pos.z + mz * speed * dt;
      const hn = heightAt(nx, nz), run = Math.hypot(nx - this.pos.x, nz - this.pos.z) || 1e-4;
      const steep = this.onGround && (hn - h0) / run > 1.7;
      if (!steep && hn > -1.6) {
        this.pos.x = nx;
        this.pos.z = nz;
      }
      this.target = Math.atan2(mx, mz);
    }
    resolveCircle(this.pos, 0.45);
    for (const e of g.enemies.list) {
      if (e.dead) continue;
      const dx = this.pos.x - e.pos.x, dz = this.pos.z - e.pos.z, min = 0.45 + e.cfg.radius, d = Math.hypot(dx, dz);
      if (d < min && d > 1e-4) {
        this.pos.x += (dx / d) * (min - d);
        this.pos.z += (dz / d) * (min - d);
      }
    }
    const lim = WORLD.half - 8;
    this.pos.x = clamp(this.pos.x, -lim, lim);
    this.pos.z = clamp(this.pos.z, -lim, lim);

    if (act && inp.consume('attack') && this.attackCd <= 0) {
      this.attackT = 0;
      this.attackCd = 0.48;
      this.hitDone = false;
      const near = g.enemies.nearest(this.pos, 4.5);
      if (near) this.target = Math.atan2(near.pos.x - this.pos.x, near.pos.z - this.pos.z);
      g.audio.swing();
    }
    if (this.attackT >= 0) {
      this.attackT += dt / 0.42;
      if (!this.hitDone && this.attackT >= 0.5) {
        this.hitDone = true;
        g.enemies.hitFrom(this);
      }
      if (this.attackT >= 1) this.attackT = -1;
    }
    this.heading = lerpAngle(this.heading, this.target, 1 - Math.exp(-(this.attackT >= 0 ? 30 : 13) * dt));

    const gh = heightAt(this.pos.x, this.pos.z);
    if (act && this.onGround && inp.consume('jump')) {
      this.vy = 8.2;
      this.onGround = false;
      g.audio.jump();
    }
    if (!this.onGround) {
      this.vy -= 24 * dt;
      this.pos.y += this.vy * dt;
      if (this.pos.y <= gh) {
        this.pos.y = gh;
        this.vy = 0;
        this.onGround = true;
      }
    } else {
      this.pos.y = gh;
    }
    if (act && inp.consume('potion')) g.usePotion();

    const maxHp = g.stats().maxHp;
    if (!this.dead && g.clock - this.lastHurt > 6 && s.hp < maxHp) s.hp = Math.min(maxHp, s.hp + 2 * dt);

    animateHumanoid(this.h, dt, {
      moving: this.moving && this.onGround, speed: sprint ? 1.35 : 0.9,
      attack: this.attackT, air: !this.onGround, t: g.clock,
    });
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.heading;
    this.h.body.visible = !(this.invuln > 0 && Math.floor(this.invuln * 18) % 2 === 1);
    this.light.intensity = g.night * 14;
    this.h.lanternGlow.emissiveIntensity = 0.6 + g.night * 2.2;
    this.h.blade.emissiveIntensity = (s.blade || 0) * 0.25 + (this.attackT >= 0 ? 0.6 : 0);
  }

  hurt(amount, from) {
    const g = this.game, s = g.state;
    if (this.invuln > 0 || this.dead || g.mode !== 'play') return;
    s.hp -= amount;
    this.invuln = 0.7;
    this.lastHurt = g.clock;
    const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
    const nx = this.pos.x + (dx / d) * 0.9, nz = this.pos.z + (dz / d) * 0.9;
    if (heightAt(nx, nz) > -1.6) {
      this.pos.x = nx;
      this.pos.z = nz;
    }
    g.hud.hurt();
    g.audio.hurt();
    g.hud.floater(this.pos, '-' + Math.round(amount), 'hurt');
    if (s.hp <= 0) {
      s.hp = 0;
      this.dead = true;
      g.playerDied();
    }
  }
}
