// The three great lanterns. Unlit, a violet pillar of gloom rises from each;
// relit, a golden beam shows the way home from anywhere on the island.
import * as THREE from 'three';
import { SHRINES } from './heightfield.js';
import { part, merge, vcMat } from './geo.js';
import { addCollider } from './colliders.js';

const G = THREE;
const GLOOM = new G.Color('#7a4dff');
const GOLD = new G.Color('#ffcf4d');

const BEAM_VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const BEAM_FS = /* glsl */ `
uniform vec3 color;
uniform float opacity;
uniform float time;
varying vec2 vUv;
void main() {
  float fade = pow(1.0 - vUv.y, 2.2);
  float stripes = 0.7 + 0.3 * sin(vUv.y * 90.0 - time * 3.0);
  gl_FragColor = vec4(color, fade * opacity * stripes);
  #include <colorspace_fragment>
}`;

export function buildShrines(scene) {
  return SHRINES.map((def) => {
    const g = new G.Group();
    g.position.set(def.x, def.y, def.z);
    const runes = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      runes.push(part(new G.BoxGeometry(0.5, 0.06, 0.18), '#fff', Math.cos(a) * 3.6, 0.31, Math.sin(a) * 3.6, 1, 1, 1, 0, -a, 0));
    }
    const stone = new G.Mesh(merge([
      part(new G.CylinderGeometry(5.2, 5.5, 0.25, 8), '#7f7b86', 0, 0.12, 0),
      part(new G.CylinderGeometry(4.2, 4.4, 0.3, 8), '#8f8a95', 0, 0.3, 0),
      part(new G.BoxGeometry(0.9, 4.6, 0.9), '#a39eaa', 0, 2.6, 0),
      part(new G.BoxGeometry(1.3, 0.5, 1.3), '#8f8a95', 0, 0.6, 0),
      part(new G.BoxGeometry(1.2, 0.16, 1.2), '#c9a14a', 0, 4.95, 0),
      part(new G.BoxGeometry(0.1, 1.2, 0.1), '#c9a14a', 0.48, 5.6, 0.48),
      part(new G.BoxGeometry(0.1, 1.2, 0.1), '#c9a14a', -0.48, 5.6, 0.48),
      part(new G.BoxGeometry(0.1, 1.2, 0.1), '#c9a14a', 0.48, 5.6, -0.48),
      part(new G.BoxGeometry(0.1, 1.2, 0.1), '#c9a14a', -0.48, 5.6, -0.48),
      part(new G.ConeGeometry(0.95, 0.85, 4), '#d8b04f', 0, 6.62, 0, 1, 1, 1, 0, Math.PI / 4, 0),
    ]), vcMat({ metalness: 0.15 }));
    stone.castShadow = stone.receiveShadow = true;
    const coreMat = new G.MeshStandardMaterial({ color: '#2a1f40', emissive: GLOOM.clone(), emissiveIntensity: 0.6 });
    const core = new G.Mesh(new G.IcosahedronGeometry(0.38, 0), coreMat);
    core.position.y = 5.6;
    const runeMat = new G.MeshStandardMaterial({ color: '#1d1630', emissive: GLOOM.clone(), emissiveIntensity: 0.8 });
    const runeMesh = new G.Mesh(merge(runes), runeMat);
    const beamMat = new G.ShaderMaterial({
      uniforms: { color: { value: GLOOM.clone() }, opacity: { value: 0.35 }, time: { value: 0 } },
      vertexShader: BEAM_VS, fragmentShader: BEAM_FS,
      transparent: true, depthWrite: false, blending: G.AdditiveBlending, side: G.DoubleSide,
    });
    const beamGeo = new G.CylinderGeometry(1.3, 1.3, 260, 16, 1, true);
    beamGeo.translate(0, 130 + 5.6, 0);
    const beam = new G.Mesh(beamGeo, beamMat);
    beam.frustumCulled = false;
    const light = new G.PointLight('#ffcf4d', 0, 45, 2);
    light.position.y = 5.6;
    g.add(stone, core, runeMesh, beam, light);
    scene.add(g);
    addCollider(def.x, def.z, 1.1);

    const shrine = {
      def, group: g, lit: false,
      x: def.x, y: def.y, z: def.z,
      setLit(on) {
        shrine.lit = on;
        const c = on ? GOLD : GLOOM;
        coreMat.emissive.copy(c);
        runeMat.emissive.copy(c);
        beamMat.uniforms.color.value.copy(c);
        coreMat.color.set(on ? '#fff1c4' : '#2a1f40');
      },
      update(t, night) {
        core.rotation.y = t * (shrine.lit ? 1.4 : 0.4);
        core.position.y = 5.6 + Math.sin(t * 2) * 0.08;
        coreMat.emissiveIntensity = shrine.lit ? 2.6 + Math.sin(t * 3) * 0.3 : 0.5 + Math.sin(t * 1.7) * 0.2;
        runeMat.emissiveIntensity = shrine.lit ? 1.6 + night : 0.6;
        beamMat.uniforms.time.value = t;
        beamMat.uniforms.opacity.value = shrine.lit ? 0.3 + night * 0.25 : 0.22 + night * 0.18;
        light.intensity = shrine.lit ? 60 + night * 60 : 0;
      },
    };
    return shrine;
  });
}
