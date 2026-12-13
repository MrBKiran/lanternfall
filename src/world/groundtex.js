// Tileable ground textures painted on the GPU into one texture array:
// colour in RGB (linear) and a height in A for bump and height-blending.
import * as THREE from 'three';
import { FULLSCREEN_VS } from './worldgen.glsl.js';

export const GROUND_LAYERS = { grass: 0, meadow: 1, dirt: 2, rock: 3, sand: 4, snow: 5, path: 6, litter: 7 };

const FS = /* glsl */ `
precision highp float;
uniform int uLayer;
in vec2 vUv;
layout(location = 0) out vec4 oColor;

vec2 h22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
// Gradient noise that repeats every 'per' cells, so the texture tiles.
float pn(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 g00 = h22(mod(i, per)) * 2.0 - 1.0;
  vec2 g10 = h22(mod(i + vec2(1.0, 0.0), per)) * 2.0 - 1.0;
  vec2 g01 = h22(mod(i + vec2(0.0, 1.0), per)) * 2.0 - 1.0;
  vec2 g11 = h22(mod(i + vec2(1.0, 1.0), per)) * 2.0 - 1.0;
  float a = dot(g00, f), b = dot(g10, f - vec2(1.0, 0.0));
  float c = dot(g01, f - vec2(0.0, 1.0)), d = dot(g11, f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.45;
}
float pf(vec2 uv, float per, int oct) {
  float s = 0.0, a = 0.5, n = 0.0;
  vec2 p = uv * per;
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    s += a * pn(p, per);
    n += a;
    p *= 2.0;
    per *= 2.0;
    a *= 0.5;
  }
  return s / n;
}
// Repeating cells: x = distance to nearest centre, y = distance to edge, z = cell id.
vec3 pv(vec2 uv, float per) {
  vec2 p = uv * per, i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 c = mod(i + o, per);
      vec2 r = o + 0.1 + 0.8 * h22(c) - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; id = h22(c + 7.0).x; }
      else if (d < d2) d2 = d;
    }
  }
  return vec3(sqrt(d1), sqrt(d2) - sqrt(d1), id);
}
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

void main() {
  vec2 uv = vUv;
  vec3 col;
  float h;
  if (uLayer == 0) {
    // Lush grass: near-neutral so the region tint sets the hue.
    float blades = pf(vec2(uv.x * 3.0, uv.y * 0.35), 24.0, 3);
    float clumps = pf(uv, 6.0, 4);
    float fine = pf(uv, 64.0, 2);
    h = clamp(0.5 + blades * 0.35 + clumps * 0.25 + fine * 0.15, 0.0, 1.0);
    col = vec3(0.47, 0.55, 0.36) * (0.72 + 0.5 * h);
    col = mix(col, vec3(0.62, 0.6, 0.38), smoothstep(0.35, 0.7, pf(uv + 0.3, 8.0, 3)) * 0.35);
  } else if (uLayer == 1) {
    // Meadow: drier, golden grass with seed heads.
    float blades = pf(vec2(uv.x * 2.5, uv.y * 0.4), 20.0, 3);
    float clumps = pf(uv, 5.0, 4);
    h = clamp(0.5 + blades * 0.4 + clumps * 0.3, 0.0, 1.0);
    col = mix(vec3(0.62, 0.58, 0.36), vec3(0.5, 0.52, 0.3), clumps * 0.5 + 0.5) * (0.75 + 0.45 * h);
  } else if (uLayer == 2) {
    // Bare earth with pebbles.
    float n = pf(uv, 8.0, 5);
    vec3 v = pv(uv, 18.0);
    float peb = smoothstep(0.32, 0.2, v.x) * step(0.55, v.z);
    h = clamp(0.45 + n * 0.3 + peb * 0.35, 0.0, 1.0);
    col = mix(vec3(0.4, 0.31, 0.22), vec3(0.3, 0.23, 0.17), n * 0.5 + 0.5);
    col = mix(col, vec3(0.52, 0.48, 0.43), peb * 0.8);
  } else if (uLayer == 3) {
    // Rock: strata, cracks and lichen.
    float n = pf(uv, 4.0, 5);
    float strata = sin((uv.y + n * 0.12) * 6.2831 * 7.0) * 0.5 + 0.5;
    vec3 v = pv(uv, 5.0);
    float crack = smoothstep(0.06, 0.0, v.y);
    h = clamp(0.55 + n * 0.35 + strata * 0.12 - crack * 0.45, 0.0, 1.0);
    col = mix(vec3(0.46, 0.45, 0.43), vec3(0.36, 0.35, 0.34), strata * 0.6 + n * 0.3);
    col *= 0.85 + v.z * 0.25;
    col = mix(col, vec3(0.16, 0.15, 0.14), crack * 0.8);
    float lichen = smoothstep(0.25, 0.5, pf(uv + 0.7, 10.0, 3)) * (1.0 - crack);
    col = mix(col, vec3(0.5, 0.52, 0.34), lichen * 0.35);
  } else if (uLayer == 4) {
    // Sand: wind ripples and grains.
    float n = pf(uv, 4.0, 4);
    float ripple = sin((uv.x + n * 0.18) * 6.2831 * 22.0) * 0.5 + 0.5;
    float grain = pf(uv, 128.0, 2);
    h = clamp(0.5 + (ripple - 0.5) * 0.4 + n * 0.2 + grain * 0.1, 0.0, 1.0);
    col = mix(vec3(0.83, 0.74, 0.56), vec3(0.74, 0.64, 0.47), n * 0.5 + 0.5) * (0.92 + ripple * 0.1 + grain * 0.08);
  } else if (uLayer == 5) {
    // Snow: soft drifts.
    float n = pf(uv, 3.0, 5);
    float sparkle = pf(uv, 96.0, 1);
    h = clamp(0.5 + n * 0.4, 0.0, 1.0);
    col = vec3(0.9, 0.93, 0.97) * (0.92 + n * 0.08) + smoothstep(0.55, 0.7, sparkle) * 0.06;
    col = mix(col, vec3(0.78, 0.84, 0.94), smoothstep(0.1, -0.4, n) * 0.4);
  } else if (uLayer == 6) {
    // Laid stones: cobbles with earth between.
    vec3 v = pv(uv, 9.0);
    float n = pf(uv, 16.0, 3);
    float stone = smoothstep(0.02, 0.09, v.y);
    h = clamp(stone * (0.6 + 0.3 * (1.0 - v.x)) + n * 0.1, 0.0, 1.0);
    vec3 sc = mix(vec3(0.5, 0.47, 0.42), vec3(0.62, 0.58, 0.5), v.z) * (0.85 + n * 0.2);
    col = mix(vec3(0.3, 0.25, 0.19), sc, stone);
  } else {
    // Forest floor: needles, leaves and twigs.
    float n = pf(uv, 10.0, 4);
    vec3 v = pv(uv, 26.0);
    float leaf = smoothstep(0.35, 0.15, v.x);
    h = clamp(0.4 + n * 0.3 + leaf * 0.3, 0.0, 1.0);
    col = mix(vec3(0.27, 0.21, 0.14), vec3(0.36, 0.26, 0.15), n * 0.5 + 0.5);
    col = mix(col, mix(vec3(0.45, 0.32, 0.16), vec3(0.32, 0.36, 0.18), v.z), leaf * 0.7);
  }
  oColor = vec4(lin(col), h);
}`;

export function makeGroundTextures(renderer, size = 512) {
  const count = Object.keys(GROUND_LAYERS).length;
  const rt = new THREE.WebGLArrayRenderTarget(size, size, count, { depthBuffer: false });
  const t = rt.texture;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FULLSCREEN_VS,
    fragmentShader: FS,
    uniforms: { uLayer: { value: 0 } },
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const prev = renderer.getRenderTarget();
  for (let i = 0; i < count; i++) {
    mat.uniforms.uLayer.value = i;
    renderer.setRenderTarget(rt, i);
    renderer.render(scene, cam);
  }
  renderer.setRenderTarget(prev);
  mat.dispose();
  mesh.geometry.dispose();
  return { texture: t, rt, count };
}
