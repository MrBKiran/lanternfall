// Water: an ocean plane that runs to the horizon, plus river and lake surfaces
// drawn on the terrain's own patches at the generated water level. Ripples
// follow the downhill flow, colour deepens with depth, foam gathers at shores
// and rapids, and the sky and sun reflect by the Fresnel law.
import * as THREE from 'three';
import { HEIGHT_GLSL, CDLOD_GLSL, patchGeometry, MAX_PATCHES } from './terrain.js';
import { FULLSCREEN_VS } from './worldgen.glsl.js';
import { REGIONS } from '../data/regions.js';

const NORMAL_GEN_FS = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 oColor;
vec2 h22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float pn(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(h22(mod(i, per)) * 2.0 - 1.0, f);
  float b = dot(h22(mod(i + vec2(1.0, 0.0), per)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(h22(mod(i + vec2(0.0, 1.0), per)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(h22(mod(i + vec2(1.0, 1.0), per)) * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float waves(vec2 uv) {
  float s = 0.0, a = 0.5, per = 4.0;
  vec2 p = uv * per;
  for (int i = 0; i < 5; i++) {
    s += a * (1.0 - abs(pn(p, per)) * 1.6);
    p *= 2.0;
    per *= 2.0;
    a *= 0.5;
  }
  return s;
}
void main() {
  float e = 1.0 / 256.0;
  float hx = waves(vUv + vec2(e, 0.0)) - waves(vUv - vec2(e, 0.0));
  float hz = waves(vUv + vec2(0.0, e)) - waves(vUv - vec2(0.0, e));
  oColor = vec4(clamp(vec2(-hx, -hz) * 6.0 * 0.5 + 0.5, 0.0, 1.0), 0.0, 1.0);
}`;

function makeNormalTexture(renderer) {
  const rt = new THREE.WebGLRenderTarget(256, 256, {
    depthBuffer: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
  });
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FULLSCREEN_VS, fragmentShader: NORMAL_GEN_FS, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(prev);
  mat.dispose();
  return rt.texture;
}

const VERT = /* glsl */ `
${HEIGHT_GLSL}
#ifndef SEA
${CDLOD_GLSL}
#endif
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
#ifdef SEA
  vec3 transformed = (modelMatrix * vec4(position, 1.0)).xyz;
#else
  vec3 transformed = cdlod(position.xz);
  transformed.y = terrainHW(transformed.xz).y;
#endif
  vW = transformed;
  vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
${HEIGHT_GLSL}
uniform sampler2D tWaterN;
uniform sampler2D tInfoW;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uAmbient;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform float uTime;
uniform float uRain;
uniform vec3 uWaterCol[9];
varying vec3 vW;
#include <fog_pars_fragment>

vec2 wn(vec2 uv) { return texture(tWaterN, uv).xy * 2.0 - 1.0; }

void main() {
  vec2 hw = terrainHW(vW.xz);
  float level = vW.y;
#ifndef SEA
  if (hw.y < 0.3 || hw.y < hw.x - 0.02) discard;
  level = hw.y;
#endif
  float depth = max(level - hw.x, 0.0);

  // Flow: water runs down the slope of its own surface.
  vec2 flow = vec2(0.0);
  float steep = 0.0;
#ifndef SEA
  float e = uTexel;
  vec2 grad = vec2(terrainHW(vW.xz + vec2(e, 0.0)).y - terrainHW(vW.xz - vec2(e, 0.0)).y,
                   terrainHW(vW.xz + vec2(0.0, e)).y - terrainHW(vW.xz - vec2(0.0, e)).y) / (2.0 * e);
  steep = length(grad);
  flow = -grad / max(steep, 1e-4) * clamp(steep * 25.0 + 0.25, 0.0, 2.5) * step(1e-4, steep);
#endif

  vec2 slope;
  if (dot(flow, flow) > 0.001) {
    float t = uTime * 0.35;
    float p0 = fract(t), p1 = fract(t + 0.5);
    float wgt = abs(p0 - 0.5) * 2.0;
    vec2 uv = vW.xz / 5.0;
    slope = mix(wn(uv - flow * p0 * 0.5), wn(uv + 0.37 - flow * p1 * 0.5), wgt) * (1.0 + steep * 4.0);
    slope += wn(vW.xz / 2.1 - flow * uTime * 0.12) * 0.35;
  } else {
    slope = wn(vW.xz / 16.0 + uTime * vec2(0.012, 0.008)) + wn(vW.xz / 6.3 - uTime * vec2(0.01, -0.021)) * 0.55;
#ifdef SEA
    slope += wn(vW.xz / 70.0 + uTime * vec2(0.004, 0.003)) * 0.9;
#endif
  }
  slope += (wn(vW.xz / 0.9 + uTime * vec2(0.3, 0.2)) + wn(vW.xz / 0.7 - uTime * vec2(0.25, 0.31))) * uRain * 0.6;
  float dist = length(cameraPosition - vW);
  slope *= mix(0.55, 0.18, smoothstep(30.0, 600.0, dist));
  vec3 n = normalize(vec3(slope.x, 1.0, slope.y));

  vec3 V = normalize(cameraPosition - vW);
  float NdV = clamp(dot(n, V), 0.0, 1.0);
  float fres = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
  vec3 R = reflect(-V, n);
  R.y = abs(R.y);
  vec3 sky = mix(uSkyHorizon, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.45));
#ifndef SEA
  // Low reflections mostly see the far shore, not the sky.
  sky = mix(uSkyHorizon * vec3(0.32, 0.4, 0.36), sky, smoothstep(0.03, 0.22, R.y));
#endif
  float sd = max(dot(R, uSunDir), 0.0);
  vec3 spec = uSunCol * (pow(sd, 900.0) * 40.0 + pow(sd, 80.0) * 0.5) * step(0.0, uSunDir.y);

  int rid = int(texelFetch(tInfoW, clamp(ivec2((vW.xz + uHalf) / uTexel), ivec2(0), ivec2(uN - 1)), 0).r * 255.0 + 0.5);
  vec3 deep = uWaterCol[min(rid, 8)];
  vec3 shallow = deep * 1.45 + vec3(0.015, 0.035, 0.025);
  vec3 light = uSunCol * max(uSunDir.y, 0.0) * 0.26 + uAmbient * 0.7;
  vec3 body = mix(shallow, deep, 1.0 - exp(-depth * 0.35)) * light;

  float foamN = texture(tWaterN, vW.xz / 3.0 + flow * uTime * 0.1).x;
#ifdef SEA
  float foam = smoothstep(0.9, 0.0, depth) * smoothstep(0.35, 0.65, foamN + 0.25 + sin(uTime * 1.3 + depth * 6.0) * 0.12);
#else
  float foam = smoothstep(0.18, 0.0, depth) * smoothstep(0.6, 0.8, foamN);
#endif
  foam = max(foam, smoothstep(0.06, 0.25, steep) * smoothstep(0.3, 0.6, foamN + steep));
  vec3 col = mix(body, sky, fres) + spec;
  col = mix(col, light * 0.9, clamp(foam, 0.0, 1.0) * 0.8);
  float alpha = mix(0.4, 1.0, 1.0 - exp(-depth * 0.5));
  alpha = clamp(max(max(alpha, fres), foam), 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export class Water {
  constructor(world, terrain, renderer) {
    this.terrain = terrain;
    const waterCols = REGIONS.map((r) => new THREE.Color(r.water));
    this.uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    Object.assign(this.uniforms, terrain.shared, {
      tWaterN: { value: makeNormalTexture(renderer) },
      tInfoW: { value: world.textures.info },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color(1, 1, 1) },
      uAmbient: { value: new THREE.Color(0.3, 0.35, 0.4) },
      uSkyTop: { value: new THREE.Color(0.25, 0.45, 0.8) },
      uSkyHorizon: { value: new THREE.Color(0.7, 0.8, 0.9) },
      uTime: { value: 0 },
      uRain: { value: 0 },
      uWaterCol: { value: waterCols },
    });
    const common = { uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, fog: true, side: THREE.DoubleSide, depthWrite: true };

    // Rivers and lakes.
    const geo = patchGeometry();
    this.attr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PATCHES * 4), 4);
    this.attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aPatch', this.attr);
    geo.instanceCount = 0;
    this.geometry = geo;
    this.inland = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...common }));
    this.inland.frustumCulled = false;
    this.inland.renderOrder = 2;

    // The sea, re-centred under the camera each frame.
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...common, defines: { SEA: 1 } }));
    this.sea.frustumCulled = false;
    this.sea.renderOrder = 1;
    this.group = new THREE.Group();
    this.group.add(this.sea, this.inland);
  }

  update(dt, camera, env) {
    const u = this.uniforms;
    u.uTime.value += dt;
    const n = this.terrain.wetPatches(this.attr.array);
    this.geometry.instanceCount = n;
    this.attr.needsUpdate = true;
    this.attr.clearUpdateRanges();
    this.attr.addUpdateRange(0, n * 4);
    this.sea.position.set(Math.round(camera.position.x / 100) * 100, 0, Math.round(camera.position.z / 100) * 100);
    if (env) {
      u.uSunDir.value.copy(env.lightDir);
      u.uSunCol.value.copy(env.lightColor);
      u.uAmbient.value.copy(env.ambient);
      u.uSkyTop.value.copy(env.skyTop);
      u.uSkyHorizon.value.copy(env.skyHorizon);
      u.uRain.value = env.rain;
    }
  }
}
