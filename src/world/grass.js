// Grass around the camera, drawn on the GPU. A fixed grid of blade clumps
// follows the camera; each clump finds its own world cell, so blades stay put
// as you move. The world maps decide where grass grows and its colour, the
// wind bends it, and it parts around the player's feet. Blades turn into
// flowers here and there, more in spring.
import * as THREE from 'three';
import { HEIGHT_GLSL } from './terrain.js';
import { SNOW_GLSL } from './worldgen.glsl.js';

const GRIDS = { low: [76, 0.62], medium: [110, 0.56], high: [150, 0.5] };

function clumpGeometry() {
  const pos = [], nor = [], col = [], idx = [];
  let v = 0;
  const B = 7;
  for (let b = 0; b < B; b++) {
    const a = b * 2.39996 + 0.3, rr = 0.07 + 0.3 * Math.sqrt((b + 0.5) / B);
    const ox = Math.cos(a) * rr, oz = Math.sin(a) * rr;
    const f = a * 1.7 + 1.1, dx = Math.cos(f), dz = Math.sin(f);
    const lean = 0.12 + ((b * 37) % 10) / 40, lx = Math.cos(a) * lean, lz = Math.sin(a) * lean;
    const ht = 0.72 + ((b * 53) % 10) / 20;
    const w0 = 0.032, w1 = 0.02;
    pos.push(
      ox - dx * w0, 0, oz - dz * w0,
      ox + dx * w0, 0, oz + dz * w0,
      ox - dx * w1 + lx * 0.3, ht * 0.5, oz - dz * w1 + lz * 0.3,
      ox + dx * w1 + lx * 0.3, ht * 0.5, oz + dz * w1 + lz * 0.3,
      ox + lx, ht, oz + lz,
    );
    for (let i = 0; i < 5; i++) {
      nor.push(0, 1, 0);
      col.push(1, 1, 1);
    }
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4);
    v += 5;
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

export class Grass {
  constructor(world, terrain, quality) {
    const [G, spacing] = GRIDS[quality.key] || GRIDS.medium;
    this.radius = (G / 2) * spacing;
    const geo = clumpGeometry();
    const cells = new Float32Array(G * G * 2);
    let k = 0;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      cells[k++] = i - G / 2;
      cells[k++] = j - G / 2;
    }
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2));
    geo.instanceCount = G * G;
    const T = world.textures;
    this.uniforms = {
      uGrassOrigin: { value: new THREE.Vector3() },
      uGrassFwd: { value: new THREE.Vector2(0, -1) },
      uSpacing: { value: spacing },
      uRadius: { value: this.radius },
      uTime: { value: 0 },
      uWind: { value: 1 },
      uDensity: { value: 0.55 + quality.grass * 0.45 },
      uPush: { value: new THREE.Vector4(0, 0, 0.9, 0) },
      uSeasonCol: { value: new THREE.Vector3(1, 1, 1) },
      uSeasonHeight: { value: 1 },
      uSnowSeason: { value: 0.1 },
      uFlowers: { value: 0.05 },
      tMatG: { value: T.mat },
      tTintG: { value: T.tint },
      tNormG: { value: T.normal },
    };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, terrain.shared, this.uniforms);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
attribute vec2 aCell;
uniform vec3 uGrassOrigin;
uniform vec2 uGrassFwd;
uniform float uSpacing, uRadius, uTime, uWind, uDensity, uSeasonHeight, uSnowSeason, uFlowers;
uniform vec4 uPush;
uniform vec3 uSeasonCol;
uniform sampler2D tMatG, tTintG, tNormG;
${HEIGHT_GLSL}
${SNOW_GLSL}
float gh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
        .replace('#include <beginnormal_vertex>', `
vec2 gCell = floor(uGrassOrigin.xz / uSpacing) + aCell;
float r1 = gh(gCell), r2 = gh(gCell + 17.3), r3 = gh(gCell * 1.7 + 3.1), r4 = gh(gCell + 91.7), r5 = gh(gCell * 0.37 + 55.1);
vec2 wp = (gCell + 0.5 + (vec2(r1, r2) - 0.5) * 0.9) * uSpacing;
vec2 toC = wp - uGrassOrigin.xz;
float dist = length(toC);
float keep = 0.0;
vec3 gPos = vec3(0.0);
vec3 objectNormal = vec3(0.0, 1.0, 0.0);
vec3 gCol = vec3(0.0);
if (dist < uRadius && dot(toC, uGrassFwd) > -3.0) {
  vec2 uv = (wp + uHalf) / (2.0 * uHalf);
  vec4 tm = texture2D(tMatG, uv);
  vec4 tt = texture2D(tTintG, uv);
  vec4 tn = texture2D(tNormG, uv);
  vec2 hw = terrainHW(wp);
  vec2 nxz = tn.xy * 2.0 - 1.0;
  float slopeY = sqrt(max(0.0, 1.0 - dot(nxz, nxz)));
  float dens = tm.r * (1.0 - tm.a * 3.0) * (1.0 - tm.g * 1.6) * step(hw.y + 0.05, hw.x) * smoothstep(0.7, 0.84, slopeY);
  dens *= 1.0 - snowCover(hw.x, tm.b, slopeY, uSnowSeason, r3 - 0.5);
  float fade = 1.0 - smoothstep(uRadius * 0.6, uRadius, dist);
  keep = step(r4, dens * uDensity) * fade;
  float hgt = (0.26 + 0.5 * tm.r * (0.55 + tt.a * 0.6)) * (0.65 + r3 * 0.7) * uSeasonHeight * keep;
  vec3 p = position * keep;
  float ang = r1 * 6.2832, ca = cos(ang), sa = sin(ang);
  p.xz = mat2(ca, -sa, sa, ca) * p.xz;
  p.y *= hgt;
  float wy = position.y * position.y;
  float gust = sin(uTime * 1.5 + wp.x * 0.13 + wp.y * 0.09) * 0.5 + 0.5;
  p.xz += vec2(0.8, 0.6) * (gust * 0.28 + 0.06 * sin(uTime * 4.7 + r2 * 20.0)) * wy * hgt * uWind;
  vec2 pd = wp + p.xz - uPush.xy;
  float pl = length(pd), push = (1.0 - smoothstep(0.0, uPush.z, pl)) * uPush.w;
  p.xz += pd / max(pl, 1e-3) * push * wy * hgt * 1.1;
  p.y *= 1.0 - push * 0.55 * position.y;
  gPos = vec3(wp.x + p.x, hw.x + p.y - 0.03, wp.y + p.z);
  vec3 mN = vec3(nxz.x, slopeY, nxz.y);
  objectNormal = normalize(mix(mN, vec3(0.0, 1.0, 0.0), 0.35));
  vec3 tint = pow(tt.rgb, vec3(2.2));
  vec3 lushA = mix(vec3(0.13, 0.2, 0.06), tint * 0.6, 0.45) * 1.25;
  vec3 dryA = lushA * vec3(1.32, 1.06, 0.72);
  gCol = mix(dryA, lushA, smoothstep(0.2, 0.8, tt.a + (r2 - 0.5) * 0.4)) * uSeasonCol * (0.82 + r3 * 0.32);
  gCol *= mix(0.45, 1.25, min(position.y, 1.0));
  if (r5 < uFlowers * tm.r * keep && position.y > 0.7) {
    vec3 fc = r1 < 0.3 ? vec3(0.95, 0.92, 0.85) : r1 < 0.55 ? vec3(0.95, 0.75, 0.15) : r1 < 0.8 ? vec3(0.55, 0.35, 0.85) : vec3(0.9, 0.25, 0.2);
    gCol = fc;
  }
}
vColor.rgb = gCol;`)
        .replace('#include <begin_vertex>', 'vec3 transformed = gPos;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    };
    mat.customProgramCacheKey = () => 'grass-v1';
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
  }

  update(camera, dt, { wind = 1, push = null } = {}) {
    const u = this.uniforms;
    u.uTime.value += dt;
    u.uWind.value = wind;
    u.uGrassOrigin.value.copy(camera.position);
    const f = camera.getWorldDirection(new THREE.Vector3());
    u.uGrassFwd.value.set(f.x, f.z).normalize();
    if (push) u.uPush.value.set(push.x, push.z, 0.9, 1);
    else u.uPush.value.w = 0;
  }

  // colour: season tint (vector), height: 0..1.2, flowers: chance per clump.
  setSeason(colour, height, flowers, snowSeason) {
    this.uniforms.uSeasonCol.value.copy(colour);
    this.uniforms.uSeasonHeight.value = height;
    this.uniforms.uFlowers.value = flowers;
    this.uniforms.uSnowSeason.value = snowSeason;
  }
}
