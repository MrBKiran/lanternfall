// The third-person camera: orbits the hero, keeps clear of the ground and of
// buildings, swings behind a locked-on foe, frames both faces in a
// conversation, and shakes on heavy blows.
import * as THREE from 'three';
import { clamp, damp, dampAngle } from '../core/mathx.js';

const tmp = new THREE.Vector3(), q = [];

export class CameraRig {
  constructor(camera, world, colliders) {
    this.camera = camera;
    this.world = world;
    this.colliders = colliders;
    this.yaw = 0;
    this.pitch = -0.18;
    this.dist = 6;
    this.distT = 6;
    this.cur = 6;
    this.focus = new THREE.Vector3();
    this.shakeT = 0;
    this.shakeA = 0;
    this.lockTarget = null;
    this.talk = null;
    this.fov = 60;
    this.mode = 'orbit';
  }

  shake(a, t = 0.3) {
    this.shakeA = Math.max(this.shakeA, a);
    this.shakeT = Math.max(this.shakeT, t);
  }

  input(input, dt) {
    const s = 0.0024 * input.sens;
    this.yaw -= input.look.x * s;
    this.pitch -= input.look.y * s * (input.invertY ? -1 : 1);
    this.pitch = clamp(this.pitch, -1.25, 0.95);
    if (input.wheel) this.distT = clamp(this.distT + input.wheel * 0.8, 2.4, 14);
  }

  // Frames a conversation: both faces in view, the speaker nearer the middle.
  frameTalk(a, b) {
    this.talk = { a, b };
  }

  update(dt, target, { swim = 0, glide = 0, sprint = 0, aim = 0, hero = null } = {}) {
    const cam = this.camera, w = this.world;
    if (this.talk) return this._updateTalk(dt);
    // Swing behind the hero when locked on to a foe.
    if (this.lockTarget && this.lockTarget.alive !== false) {
      const t = this.lockTarget;
      const want = Math.atan2(target.x - t.x, target.z - t.z);
      this.yaw = dampAngle(this.yaw, want, 5, dt);
      const d = Math.hypot(t.x - target.x, t.z - target.z);
      const wantPitch = clamp(-0.12 - Math.atan2((t.y || target.y) - target.y, Math.max(2, d)) * 0.5, -0.6, 0.2);
      this.pitch = damp(this.pitch, wantPitch, 3, dt);
    }
    const heightOff = swim ? 0.9 : 1.55;
    this.focus.set(target.x, target.y + heightOff, target.z);
    const want = this.distT * (glide ? 1.35 : 1) * (aim ? 0.45 : 1);
    this.dist = damp(this.dist, want, 6, dt);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dir = tmp.set(Math.sin(this.yaw) * cp, -sp, Math.cos(this.yaw) * cp);
    // Keep the camera from going through the ground or buildings.
    let d = this.dist;
    for (let i = 1; i <= 10; i++) {
      const k = (i / 10) * d;
      const x = this.focus.x + dir.x * k, y = this.focus.y + dir.y * k, z = this.focus.z + dir.z * k;
      const g = Math.max(w.heightAt(x, z), w.waterAt(x, z) - 0.2) + 0.35;
      if (y < g) {
        d = Math.max(1.2, k - 0.3);
        break;
      }
      if (this.colliders && this._inBox(x, y, z)) {
        d = Math.max(1.0, k - 0.6);
        break;
      }
    }
    this.cur = d < this.cur ? d : damp(this.cur, d, 4, dt);
    cam.position.set(this.focus.x + dir.x * this.cur, this.focus.y + dir.y * this.cur, this.focus.z + dir.z * this.cur);
    const gy = w.heightAt(cam.position.x, cam.position.z) + 0.3;
    if (cam.position.y < gy) cam.position.y = gy;
    if (aim) {
      // Over the shoulder.
      cam.position.x += Math.cos(this.yaw) * 0.7;
      cam.position.z -= Math.sin(this.yaw) * 0.7;
    }
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeA * Math.min(1, this.shakeT * 4);
      cam.position.x += (Math.random() - 0.5) * a;
      cam.position.y += (Math.random() - 0.5) * a;
      if (this.shakeT <= 0) this.shakeA = 0;
    }
    cam.lookAt(this.focus.x, this.focus.y + (aim ? 0.1 : 0), this.focus.z);
    const fov = 60 + sprint * 6 + glide * 8 - aim * 12;
    if (Math.abs(fov - this.fov) > 0.05) {
      this.fov = damp(this.fov, fov, 4, dt);
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
  }

  _updateTalk(dt) {
    const { a, b } = this.talk, cam = this.camera;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    // Stand off to one side of the line between them, a little behind the hero.
    const nx = -dz / l, nz = dx / l;
    const side = this._talkSide ?? (this._talkSide = (nx * (cam.position.x - mx) + nz * (cam.position.z - mz)) >= 0 ? 1 : -1);
    const px = mx + nx * side * 3.4 - (dx / l) * 1.2, pz = mz + nz * side * 3.4 - (dz / l) * 1.2;
    const py = Math.max(this.world.heightAt(px, pz) + 1.2, Math.max(a.y, b.y) + 1.75);
    const k = 1 - Math.exp(-dt * 4);
    cam.position.x += (px - cam.position.x) * k;
    cam.position.y += (py - cam.position.y) * k;
    cam.position.z += (pz - cam.position.z) * k;
    this.focus.set(mx + (b.x - mx) * 0.2, Math.max(a.y, b.y) + 1.5, mz + (b.z - mz) * 0.2);
    cam.lookAt(this.focus);
  }

  endTalk() {
    this.talk = null;
    this._talkSide = null;
    const cam = this.camera;
    // Carry on from where the conversation left the camera.
    this.yaw = Math.atan2(cam.position.x - this.focus.x, cam.position.z - this.focus.z);
  }

  _inBox(x, y, z) {
    const near = this.colliders.query(x, z, 0.5, q);
    for (const o of near) {
      if (y > o.top || y < o.y0) continue;
      const dx = x - o.x, dz = z - o.z;
      const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
      if (Math.abs(lx) < o.hw + 0.2 && Math.abs(lz) < o.hd + 0.2) return true;
    }
    return false;
  }

  // Forward and right on the ground plane, for camera-relative movement.
  basis() {
    return { fx: -Math.sin(this.yaw), fz: -Math.cos(this.yaw), rx: Math.cos(this.yaw), rz: -Math.sin(this.yaw) };
  }
}
