// Third-person camera that orbits the hero, stays above the ground, zooms,
// shakes on heavy blows, and slowly circles the village on the title screen.
import * as THREE from 'three';
import { heightAt, clamp } from '../world/heightfield.js';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = 0.4;
    this.dist = 9;
    this.targetDist = 9;
    this.shakeT = 0;
    this.focus = new THREE.Vector3();
    this.want = new THREE.Vector3();
    this.pos = new THREE.Vector3();
    this.desired = new THREE.Vector3();
    this.snap = true;
  }

  shake(a) {
    this.shakeT = Math.max(this.shakeT, a);
  }

  place(dt, focusX, focusY, focusZ, dist, pitch, smooth) {
    this.want.set(focusX, focusY, focusZ);
    const cp = Math.cos(pitch);
    this.desired.set(
      focusX + Math.sin(this.yaw) * cp * dist,
      focusY + Math.sin(pitch) * dist,
      focusZ + Math.cos(this.yaw) * cp * dist,
    );
    this.desired.y = Math.max(this.desired.y, heightAt(this.desired.x, this.desired.z) + 0.9, 0.8);
    if (this.snap || !smooth) {
      this.pos.copy(this.desired);
      this.focus.copy(this.want);
      this.snap = false;
    } else {
      this.pos.lerp(this.desired, 1 - Math.exp(-16 * dt));
      this.focus.lerp(this.want, 1 - Math.exp(-20 * dt));
    }
    this.camera.position.copy(this.pos);
    if (this.shakeT > 0) {
      const s = this.shakeT * 0.35;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
      this.shakeT = Math.max(0, this.shakeT - dt * 2.5);
    }
    this.camera.lookAt(this.focus);
  }

  update(dt, target, input) {
    this.yaw -= input.lookDX * 0.0028;
    this.pitch = clamp(this.pitch + input.lookDY * 0.0022, -0.12, 1.25);
    this.targetDist = clamp(this.targetDist + input.zoom * 1.2, 4.5, 20);
    this.dist += (this.targetDist - this.dist) * (1 - Math.exp(-10 * dt));
    this.place(dt, target.x, target.y + 1.7, target.z, this.dist, this.pitch, true);
  }

  // Swing round to frame a conversation from the side, a little closer in,
  // so the hero never stands between the camera and the person speaking.
  talk(dt, fx, fy, fz, yaw) {
    const k = 1 - Math.exp(-3.5 * dt);
    this.yaw += Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * k;
    this.dist += (6.5 - this.dist) * k;
    this.place(dt, fx, fy, fz, this.dist, this.pitch, true);
  }

  orbit(dt, cx, cy, cz) {
    this.yaw += dt * 0.05;
    this.place(dt, cx, cy, cz, 34, 0.3, false);
  }
}
