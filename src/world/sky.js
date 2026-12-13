// Sky and light: an atmospheric dome with sun, moon and phases, stars, moving
// clouds and a northern aurora; the sun (or moon) light with a shadow box that
// follows the hero; hemisphere ambient; fog; and an environment map so metal
// and water reflect the sky they sit under.
import * as THREE from 'three';
import { clamp, lerp, smooth, TAU } from '../core/mathx.js';

const SKY_VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_Position.z = gl_Position.w * 0.99999;
}`;

const SKY_FS = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunGlow;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform float uCloudCover;
uniform float uTime;
uniform float uStars;
uniform float uMoonPhase;
uniform float uMoonVis;
uniform float uSunVis;
uniform float uAurora;
uniform float uFlash;
varying vec3 vDir;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float cfbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return s;
}

void main() {
  vec3 d = normalize(vDir);
  float up = d.y;
  float hz = pow(1.0 - clamp(up, 0.0, 1.0), 5.0);
  vec3 col = mix(uZenith, uHorizon, hz);
  if (up < 0.0) col = mix(uHorizon, uGround, smoothstep(0.0, -0.25, up));

  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunGlow * (pow(sd, 6.0) * 0.28 + pow(sd, 48.0) * 0.55 + pow(sd, 2.0) * hz * 0.25) * uSunVis;
  col += vec3(1.0, 0.93, 0.8) * smoothstep(0.99935, 0.99965, sd) * 26.0 * uSunVis * step(-0.02, up);

  if (uStars > 0.01 && up > -0.02) {
    vec3 sp = d * 300.0;
    vec3 cell = floor(sp);
    float h = hash3(cell);
    float star = step(0.9965, h) * smoothstep(0.42, 0.0, length(fract(sp) - 0.5));
    float tw = 0.65 + 0.35 * sin(uTime * (2.0 + h * 9.0) + h * 40.0);
    col += vec3(0.85, 0.9, 1.0) * star * tw * uStars * 2.2 * smoothstep(-0.02, 0.15, up);
    float band = exp(-pow(dot(d, normalize(vec3(0.3, 0.2, -1.0))) * 3.2, 2.0));
    col += vec3(0.08, 0.09, 0.14) * band * cfbm(d.xz * 6.0 + d.y * 3.0) * uStars;
  }

  float md = dot(d, uMoonDir);
  if (uMoonVis > 0.01 && md > 0.995) {
    vec3 mr = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)));
    vec3 mu = cross(mr, uMoonDir);
    vec2 q = vec2(dot(d, mr), dot(d, mu)) / 0.03;
    float r = length(q);
    if (r < 1.0) {
      float z = sqrt(1.0 - r * r);
      float lit = smoothstep(-0.1, 0.1, dot(vec3(q, z), normalize(vec3(sin(uMoonPhase * 6.2831853), 0.0, -cos(uMoonPhase * 6.2831853)))));
      float mare = 0.82 + 0.18 * vnoise(q * 3.0 + 4.0);
      col = mix(col, vec3(0.95, 0.95, 0.88) * mare * (0.06 + lit * 1.4), smoothstep(1.0, 0.94, r) * uMoonVis);
    }
  }
  col += vec3(0.5, 0.55, 0.7) * pow(max(md, 0.0), 60.0) * 0.12 * uMoonVis;

  if (uAurora > 0.01 && up > 0.04) {
    vec2 ap = d.xz / (up + 0.25);
    float wave = sin(ap.x * 2.2 + uTime * 0.15 + sin(ap.x * 0.7 + uTime * 0.07) * 2.0);
    float ribbon = smoothstep(0.35, 0.0, abs(ap.y + 1.4 + wave * 0.35)) * smoothstep(-0.2, 0.6, -d.z);
    float rays = 0.6 + 0.4 * vnoise(vec2(ap.x * 14.0, uTime * 0.4));
    vec3 ac = mix(vec3(0.1, 1.0, 0.55), vec3(0.55, 0.25, 1.0), smoothstep(0.0, 0.6, up));
    col += ac * ribbon * rays * uAurora * 0.9;
  }

  if (up > 0.0) {
    vec2 cuv = d.xz / (up + 0.1) * 1.3 + uTime * vec2(0.0035, 0.0018);
    float n = cfbm(cuv * 1.4);
    float c = smoothstep(1.02 - uCloudCover * 0.85, 1.2 - uCloudCover * 0.55, n + 0.25);
    c *= smoothstep(0.0, 0.15, up);
    float thick = smoothstep(0.4, 0.9, n);
    float toward = pow(max(dot(d, uSunDir), 0.0), 3.0);
    vec3 cc = mix(uCloudLit, uCloudShade, thick * 0.7) + uSunGlow * toward * 0.25 * uSunVis;
    col = mix(col, cc, c * 0.96);
  }
  col += vec3(0.7, 0.75, 1.0) * uFlash;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const C = (hex) => new THREE.Color(hex);
const DAY_ZENITH = C('#2f6cc4'), DAY_HORIZON = C('#a9c6e2');
const SET_ZENITH = C('#3b4a8c'), SET_HORIZON = C('#f29a5c');
const NIGHT_ZENITH = C('#060c1d'), NIGHT_HORIZON = C('#16223a');
// Moonlit fill so the world stays readable at night, even under rain.
const NIGHT_FILL = C('#7d90c0');
const DAY_SUN = C('#fff2df'), SET_SUN = C('#ffab66'), MOON = C('#8fa6d6');
const GREY = C('#8a9098');
const tmp = new THREE.Color();
const NIGHT_FILL_DIR = new THREE.Vector3(0.3, 0.9, 0.2).normalize();
const GROUND_BOUNCE = C('#6b6046');
const X_AXIS = new THREE.Vector3(1, 0, 0), Y_AXIS = new THREE.Vector3(0, 1, 0);
const right = new THREE.Vector3(), upv = new THREE.Vector3();

function mixC(out, a, b, t) {
  return out.copy(a).lerp(b, clamp(t, 0, 1));
}

export class Sky {
  constructor(scene, renderer, quality) {
    this.scene = scene;
    this.quality = quality;
    this.uniforms = {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
      uZenith: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uGround: { value: new THREE.Color() },
      uSunGlow: { value: new THREE.Color() },
      uCloudLit: { value: new THREE.Color() },
      uCloudShade: { value: new THREE.Color() },
      uCloudCover: { value: 0.35 },
      uTime: { value: 0 },
      uStars: { value: 0 },
      uMoonPhase: { value: 0.5 },
      uMoonVis: { value: 0 },
      uSunVis: { value: 1 },
      uAurora: { value: 0 },
      uFlash: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
    this.dome.scale.setScalar(3000);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    scene.add(this.dome);

    this.light = new THREE.DirectionalLight(0xffffff, 3);
    this.light.castShadow = quality.shadowMap > 0;
    if (this.light.castShadow) {
      const s = this.light.shadow;
      s.mapSize.set(quality.shadowMap, quality.shadowMap);
      this.shadowSize = quality.shadowDist;
      Object.assign(s.camera, { left: -this.shadowSize, right: this.shadowSize, top: this.shadowSize, bottom: -this.shadowSize, near: 1, far: 900 });
      s.camera.updateProjectionMatrix();
      s.bias = -0.0004;
      s.normalBias = 0.6;
    }
    scene.add(this.light, this.light.target);
    this.hemi = new THREE.HemisphereLight(0xbcd2ee, 0x5a4b38, 0.9);
    scene.add(this.hemi);
    scene.fog = new THREE.Fog(0xa9c6e2, 0.00025, 0.004);

    // Everything else reads the light from here.
    this.env = {
      sunDir: new THREE.Vector3(),
      lightDir: new THREE.Vector3(),
      lightColor: new THREE.Color(),
      ambient: new THREE.Color(),
      skyTop: new THREE.Color(),
      skyHorizon: new THREE.Color(),
      fogColor: new THREE.Color(),
      daylight: 1,
      night: 0,
      rain: 0,
      wetness: 0,
    };

    if (quality.envMap) {
      this.pmrem = new THREE.PMREMGenerator(renderer);
      this.envScene = new THREE.Scene();
      const d2 = new THREE.Mesh(this.dome.geometry, mat);
      d2.scale.setScalar(50);
      d2.frustumCulled = false;
      this.envScene.add(d2);
      this.envTimer = 0;
      this.envRT = null;
    }
    this._snap = new THREE.Vector3();
  }

  // time: 0..1 through the day (0.5 is noon); season: 0 spring .. 0.75 winter;
  // weather: { cloud, overcast, fog, rain, storm, dust, flash }.
  update(dt, { time, dayCount = 0, season = 0, weather = {}, focus, camera, region = null, aurora = 0 }) {
    const u = this.uniforms;
    u.uTime.value += dt;
    const summer = Math.cos((season - 0.25) * TAU);
    const ang = (time - 0.25) * TAU;
    const tilt = 0.82 + summer * 0.12;
    const sun = this.env.sunDir.set(Math.cos(ang), Math.sin(ang) * tilt - 0.06 + summer * 0.06, 0.42).normalize();
    const moonAng = ang + Math.PI + 0.35;
    const moon = u.uMoonDir.value.set(Math.cos(moonAng), Math.sin(moonAng) * 0.85, -0.3).normalize();
    u.uSunDir.value.copy(sun);
    u.uMoonPhase.value = ((dayCount + time) / 8) % 1;
    const moonBright = 0.55 + 0.45 * (1 - Math.abs(u.uMoonPhase.value - 0.5) * 2);

    const e = sun.y;
    const day = smooth(-0.12, 0.28, e);
    const sunset = clamp(1 - Math.abs(e - 0.03) / 0.2, 0, 1);
    const oc = clamp(weather.overcast || 0, 0, 1);

    mixC(u.uZenith.value, NIGHT_ZENITH, DAY_ZENITH, day).lerp(SET_ZENITH, sunset * 0.45);
    mixC(u.uHorizon.value, NIGHT_HORIZON, DAY_HORIZON, day).lerp(SET_HORIZON, sunset * 0.85);
    if (weather.dust) {
      u.uZenith.value.lerp(C('#c8a06a'), weather.dust * 0.6);
      u.uHorizon.value.lerp(C('#d9a866'), weather.dust * 0.85);
    }
    tmp.copy(GREY).multiplyScalar(0.25 + day * 0.85);
    u.uZenith.value.lerp(tmp, oc * 0.8);
    u.uHorizon.value.lerp(tmp, oc * 0.75);
    u.uGround.value.copy(u.uHorizon.value).multiplyScalar(0.35);
    mixC(u.uSunGlow.value, SET_SUN, DAY_SUN, smooth(0.0, 0.3, e)).multiplyScalar(1 - oc * 0.85);
    u.uSunVis.value = smooth(-0.1, 0.02, e) * (1 - oc * 0.9);
    u.uStars.value = (1 - smooth(-0.22, 0.02, e)) * (1 - oc);
    u.uMoonVis.value = smooth(-0.05, 0.08, moon.y) * (1 - oc * 0.85) * (1 - day * 0.7);
    u.uCloudCover.value = clamp((weather.cloud ?? 0.35) + oc * 0.6, 0, 1);
    mixC(u.uCloudLit.value, C('#1a2133'), C('#ffffff'), day).lerp(SET_SUN, sunset * 0.6).lerp(tmp, oc * 0.7);
    u.uCloudShade.value.copy(u.uCloudLit.value).multiplyScalar(0.55).lerp(u.uHorizon.value, 0.3);
    u.uAurora.value = aurora * (1 - smooth(-0.25, 0.0, e)) * (1 - oc);
    u.uFlash.value = weather.flash || 0;

    // The light: the sun by day, the moon by night.
    const env = this.env;
    const sunUp = smooth(-0.04, 0.06, e);
    if (sunUp > 0.001) {
      env.lightDir.copy(sun);
      mixC(env.lightColor, SET_SUN, DAY_SUN, smooth(0.02, 0.35, e)).multiplyScalar(3.2 * sunUp * (1 - oc * 0.78));
    } else {
      env.lightDir.copy(moon.y > 0.05 ? moon : NIGHT_FILL_DIR);
      env.lightColor.copy(MOON).multiplyScalar(0.8 * moonBright * smooth(0.0, 0.2, Math.max(moon.y, 0.15)) * (1 - oc * 0.5));
    }
    env.lightColor.r += u.uFlash.value * 3;
    env.lightColor.g += u.uFlash.value * 3;
    env.lightColor.b += u.uFlash.value * 3.5;
    env.daylight = day;
    env.night = 1 - day;
    env.skyTop.copy(u.uZenith.value);
    env.skyHorizon.copy(u.uHorizon.value);
    const nightFill = (1 - day) * (1 - oc * 0.35) * 0.45;
    env.ambient.copy(u.uZenith.value).lerp(u.uHorizon.value, 0.5).multiplyScalar(0.55 + 0.25 * day).addScalar(0.015);
    env.ambient.r += NIGHT_FILL.r * nightFill * 0.6;
    env.ambient.g += NIGHT_FILL.g * nightFill * 0.6;
    env.ambient.b += NIGHT_FILL.b * nightFill * 0.6;
    env.rain = weather.rain || 0;

    this.light.color.copy(env.lightColor);
    this.light.intensity = 1;
    this.hemi.color.copy(u.uZenith.value).lerp(u.uHorizon.value, 0.35).multiplyScalar(1.15).addScalar(0.02);
    this.hemi.color.r += NIGHT_FILL.r * nightFill;
    this.hemi.color.g += NIGHT_FILL.g * nightFill;
    this.hemi.color.b += NIGHT_FILL.b * nightFill;
    this.hemi.groundColor.copy(GROUND_BOUNCE).multiplyScalar(0.45 + 0.55 * day);
    this.hemi.intensity = (this.quality.envMap ? 1.0 : 1.7) + u.uFlash.value * 2;

    // Fog: horizon-coloured haze, thicker in rain, mist, dust and at dawn.
    const fog = this.scene.fog;
    env.fogColor.copy(u.uHorizon.value).lerp(u.uZenith.value, 0.12);
    if (weather.dust) env.fogColor.lerp(C('#c69a5e').multiplyScalar(0.4 + day * 0.6), weather.dust);
    fog.color.copy(env.fogColor);
    const dawnMist = clamp(1 - Math.abs(time - 0.27) / 0.06, 0, 1) * 0.6;
    fog.near = 0.00022 + (weather.fog || 0) * 0.0045 + oc * 0.0005 + (weather.rain || 0) * 0.0012 + (weather.dust || 0) * 0.006 + dawnMist * 0.0009;
    fog.far = 0.0045;

    // Sun shadows in a box that follows the hero, snapped to shadow texels.
    if (focus) {
      this.light.target.position.copy(focus);
      if (this.light.castShadow) {
        const texel = (2 * this.shadowSize) / this.quality.shadowMap;
        const L = env.lightDir;
        right.crossVectors(L, Math.abs(L.y) > 0.99 ? X_AXIS : Y_AXIS).normalize();
        upv.crossVectors(right, L).normalize();
        const a = Math.round(focus.dot(right) / texel) * texel, b = Math.round(focus.dot(upv) / texel) * texel, c = focus.dot(L);
        this._snap.copy(right).multiplyScalar(a).addScaledVector(upv, b).addScaledVector(L, c);
        this.light.target.position.copy(this._snap);
      }
      this.light.position.copy(this.light.target.position).addScaledVector(env.lightDir, 400);
      this.light.target.updateMatrixWorld();
    }
    if (camera) this.dome.position.copy(camera.position);

    if (this.pmrem) {
      this.envTimer -= dt;
      if (this.envTimer <= 0) {
        this.envTimer = 6;
        const old = this.envRT;
        this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 100);
        this.scene.environment = this.envRT.texture;
        this.scene.environmentIntensity = 0.55 + 0.45 * day;
        if (old) old.dispose();
      }
    }
  }
}
