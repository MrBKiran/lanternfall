// The continent of Aurelan: generated on the GPU from region shapes and the
// planner's features, then read back so the game can ask about any spot on it.
import * as THREE from 'three';
import { FULLSCREEN_VS, BASE_FS, FINAL_FS, NORMAL_FS, SNOW_GLSL } from './worldgen.glsl.js';
import { planWorld, packFeatures } from './planner.js';
import { REGIONS } from '../data/regions.js';
import { ISLANDS } from '../data/geography.js';

export const WORLD_HALF = 2048;
export const H_MIN = -160;
export const H_MAX = 640;

// Waits for a frame so the loading screen can paint; never stalls in a hidden tab.
export function nextFrame() {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    if (document.hidden) {
      const ch = new MessageChannel();
      ch.port1.onmessage = finish;
      ch.port2.postMessage(0);
    } else {
      requestAnimationFrame(finish);
      setTimeout(finish, 120);
    }
  });
}

const MAP_FS = /* glsl */ `
precision highp float;
uniform sampler2D uH;
uniform sampler2D uMat;
uniform sampler2D uTint;
uniform sampler2D uNorm;
uniform vec2 uRange;
in vec2 vUv;
layout(location = 0) out vec4 oColor;
${SNOW_GLSL}
float dec(vec2 rg) {
  return uRange.x + (floor(rg.x * 255.0 + 0.5) * 256.0 + floor(rg.y * 255.0 + 0.5)) / 65535.0 * (uRange.y - uRange.x);
}
void main() {
  vec4 ht = texture(uH, vUv);
  float h = dec(ht.rg), w = dec(ht.ba);
  vec4 m = texture(uMat, vUv), t = texture(uTint, vUv), nm = texture(uNorm, vUv);
  vec3 n = vec3(nm.x * 2.0 - 1.0, 0.0, nm.y * 2.0 - 1.0);
  n.y = sqrt(max(0.0, 1.0 - dot(n.xz, n.xz)));
  float shade = clamp(dot(n, normalize(vec3(-0.55, 0.8, -0.6))) * 1.25, 0.3, 1.25) * mix(0.7, 1.0, nm.z);
  vec3 land = t.rgb;
  land = mix(land, vec3(0.86, 0.79, 0.6), m.g * 0.9);
  float rock = smoothstep(0.62, 0.42, n.y);
  land = mix(land, vec3(0.55, 0.53, 0.5), rock);
  land = mix(land, vec3(0.94, 0.96, 0.99), snowCover(h, m.b, n.y, 0.2, 0.0));
  land = mix(land, vec3(0.8, 0.7, 0.52), m.a * 0.95);
  land *= shade;
  land *= 0.92 + smoothstep(0.0, 300.0, h) * 0.18;
  float f = fract(h / 40.0);
  land *= 1.0 - smoothstep(0.035, 0.0, min(f, 1.0 - f)) * 0.12 * step(6.0, h);
  float depth = max(w, 0.0) - h;
  vec3 water = mix(vec3(0.42, 0.66, 0.74), vec3(0.1, 0.24, 0.4), smoothstep(0.0, 45.0, depth));
  vec3 col = depth > 0.0 ? water : land;
  col = mix(col, vec3(0.93, 0.89, 0.78), smoothstep(0.6, 0.0, abs(depth)) * 0.6);
  oColor = vec4(col, 1.0);
}`;

function makeQuad(fs, uniforms) {
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FULLSCREEN_VS,
    fragmentShader: fs,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  return { scene, mesh, mat };
}

function dataTex(data, w, h) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

function srgbVec(hex) {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b].map((v) => Math.round(v * 255) / 255);
}

function mrt(N, count, filteredIdx = [], linearIdx = []) {
  const rt = new THREE.WebGLRenderTarget(N, N, { count, depthBuffer: false });
  rt.textures.forEach((t, i) => {
    const filtered = filteredIdx.includes(i), linear = linearIdx.includes(i);
    t.minFilter = filtered ? THREE.LinearMipmapLinearFilter : linear ? THREE.LinearFilter : THREE.NearestFilter;
    t.magFilter = filtered || linear ? THREE.LinearFilter : THREE.NearestFilter;
    t.generateMipmaps = filtered;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  });
  return rt;
}

export class World {
  constructor() {
    this.half = WORLD_HALF;
    this.size = 0;
    this.texel = 0;
    this.heights = null;
    this.water = null;
    this.info = null;
    this.plan = null;
    this.textures = null;
    this.mapCanvas = null;
    this.timings = {};
  }

  async generate(renderer, { size = 2048, onProgress = () => {} } = {}) {
    const H = this.half, N = size;
    this.size = N;
    this.texel = (2 * H) / N;
    const range = new THREE.Vector2(H_MIN, H_MAX);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const prevTarget = renderer.getRenderTarget();
    const gl = renderer.getContext();
    const T = this.timings;
    let t0 = performance.now();
    const lap = (k) => {
      const t = performance.now();
      T[k] = Math.round(t - t0);
      t0 = t;
    };
    const tiles = N >= 2048 ? 8 : 4, ts = N / tiles;
    const drawTiled = async (rt, scene, p0, p1, label) => {
      for (let ty = 0; ty < tiles; ty++) {
        for (let tx = 0; tx < tiles; tx++) {
          rt.scissor.set(tx * ts, ty * ts, ts, ts);
          rt.scissorTest = true;
          renderer.setRenderTarget(rt);
          renderer.render(scene, camera);
        }
        gl.flush();
        onProgress(p0 + (p1 - p0) * ((ty + 1) / tiles), label);
        await nextFrame();
      }
      rt.scissorTest = false;
    };

    // Pass A: the bare land and its climate.
    onProgress(0.03, 'Raising the land');
    await nextFrame();
    const uReg = REGIONS.map((r) => new THREE.Vector4(r.center[0], r.center[1], r.bias, r.beach));
    const uRegA = REGIONS.map((r) => new THREE.Vector4(r.grass, r.desert, r.cold, r.forest));
    const uRegT = REGIONS.map((r) => new THREE.Vector4(...srgbVec(r.tint), r.moisture));
    const uIsle = ISLANDS.map((i) => new THREE.Vector4(i.x, i.z, i.r, i.h));
    const base = makeQuad(BASE_FS, {
      uHalf: { value: H },
      uRange: { value: range },
      uReg: { value: uReg },
      uRegA: { value: uRegA },
      uRegT: { value: uRegT },
      uIsle: { value: uIsle },
    });
    const rtA = mrt(N, 3);
    renderer.setRenderTarget(rtA);
    await renderer.compileAsync(base.scene, camera);
    lap('compileA');
    await drawTiled(rtA, base.scene, 0.05, 0.3, 'Raising the land');
    const baseBuf = new Uint8Array(N * N * 4);
    await renderer.readRenderTargetPixelsAsync(rtA, 0, 0, N, N, baseBuf, undefined, 0);
    lap('drawA');
    const baseHeights = new Float32Array(N * N);
    const k = (H_MAX - H_MIN) / 65535;
    for (let i = 0; i < N * N; i++) baseHeights[i] = H_MIN + (baseBuf[i * 4] * 256 + baseBuf[i * 4 + 1]) * k;
    const baseH = (x, z) => bilinear(baseHeights, N, this.texel, H, x, z);
    base.mat.dispose();

    // Rivers, lakes, towns and roads, planned on the bare land.
    onProgress(0.32, 'Charting rivers and roads');
    await nextFrame();
    this.plan = planWorld(baseH);
    const pack = packFeatures(this.plan, H);
    lap('plan');

    // Pass B: carve the features and settle the ground materials.
    const featTex = dataTex(pack.featData, pack.featW, pack.featH);
    const cellTex = dataTex(pack.cellData, pack.cellsN, pack.cellsN);
    const idxTex = dataTex(pack.idxData, pack.idxW, pack.idxH);
    const fin = makeQuad(FINAL_FS, {
      uHalf: { value: H },
      uRange: { value: range },
      uBase: { value: rtA.textures[0] },
      uParam: { value: rtA.textures[1] },
      uTintIn: { value: rtA.textures[2] },
      uFeat: { value: featTex },
      uCells: { value: cellTex },
      uIdx: { value: idxTex },
      uFeatW: { value: pack.featW },
      uIdxW: { value: pack.idxW },
      uCell: { value: pack.cell },
      uCellsN: { value: pack.cellsN },
    });
    const rt = mrt(N, 4, [1, 2], [3]);
    renderer.setRenderTarget(rt);
    await renderer.compileAsync(fin.scene, camera);
    lap('compileB');
    await drawTiled(rt, fin.scene, 0.34, 0.66, 'Carving rivers, lakes and roads');
    await renderer.readRenderTargetPixelsAsync(rt, 0, 0, 1, 1, new Uint8Array(4), undefined, 0);
    lap('drawB');
    fin.mat.dispose();
    featTex.dispose();
    cellTex.dispose();
    idxTex.dispose();
    rtA.dispose();

    // Pass C: normals and ambient occlusion for shading.
    onProgress(0.7, 'Casting shadows on the hills');
    await nextFrame();
    const rtN = new THREE.WebGLRenderTarget(N, N, {
      depthBuffer: false,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
    });
    const nq = makeQuad(NORMAL_FS, { uH: { value: rt.textures[0] }, uN: { value: N }, uTexel: { value: this.texel }, uRange: { value: range } });
    renderer.setRenderTarget(rtN);
    renderer.render(nq.scene, camera);
    nq.mat.dispose();

    // The world map, painted from the same maps.
    onProgress(0.76, 'Drawing the map');
    await nextFrame();
    const MN = 1024;
    const rtMap = new THREE.WebGLRenderTarget(MN, MN, { depthBuffer: false });
    const mq = makeQuad(MAP_FS, {
      uH: { value: rt.textures[0] },
      uMat: { value: rt.textures[1] },
      uTint: { value: rt.textures[2] },
      uNorm: { value: rtN.texture },
      uRange: { value: range },
    });
    renderer.setRenderTarget(rtMap);
    renderer.render(mq.scene, camera);
    const mapBuf = new Uint8Array(MN * MN * 4);
    await renderer.readRenderTargetPixelsAsync(rtMap, 0, 0, MN, MN, mapBuf);
    mq.mat.dispose();
    rtMap.dispose();
    this.mapCanvas = document.createElement('canvas');
    this.mapCanvas.width = this.mapCanvas.height = MN;
    this.mapCanvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(mapBuf.buffer), MN, MN), 0, 0);
    lap('normalsAndMap');

    // Read heights, water and region info back for physics and placement.
    onProgress(0.82, 'Surveying the land');
    await nextFrame();
    const buf = baseBuf;
    await renderer.readRenderTargetPixelsAsync(rt, 0, 0, N, N, buf, undefined, 0);
    this.heights = baseHeights;
    this.water = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const o = i * 4;
      this.heights[i] = H_MIN + (buf[o] * 256 + buf[o + 1]) * k;
      this.water[i] = Math.max(0, H_MIN + (buf[o + 2] * 256 + buf[o + 3]) * k);
    }
    this.info = new Uint8Array(N * N * 4);
    await renderer.readRenderTargetPixelsAsync(rt, 0, 0, N, N, this.info, undefined, 3);
    lap('readback');

    renderer.setRenderTarget(prevTarget);
    this.textures = { heightWater: rt.textures[0], mat: rt.textures[1], tint: rt.textures[2], info: rt.textures[3], normal: rtN.texture, range };
    this._rt = rt;
    this._rtN = rtN;
    onProgress(0.88, 'The land is ready');
  }

  // ---- queries -------------------------------------------------------------
  heightAt(x, z) {
    return bilinear(this.heights, this.size, this.texel, this.half, x, z);
  }
  waterAt(x, z) {
    return bilinear(this.water, this.size, this.texel, this.half, x, z);
  }
  // Ground or water surface, whichever is higher.
  surfaceAt(x, z) {
    return Math.max(this.heightAt(x, z), this.waterAt(x, z));
  }
  isWater(x, z) {
    return this.waterAt(x, z) > this.heightAt(x, z) + 0.05;
  }
  depthAt(x, z) {
    return this.waterAt(x, z) - this.heightAt(x, z);
  }
  normalAt(x, z, out = new THREE.Vector3()) {
    const e = this.texel;
    const hl = this.heightAt(x - e, z), hr = this.heightAt(x + e, z);
    const hd = this.heightAt(x, z - e), hu = this.heightAt(x, z + e);
    return out.set(hl - hr, 2 * e, hd - hu).normalize();
  }
  slopeAt(x, z) {
    const e = this.texel;
    const gx = (this.heightAt(x + e, z) - this.heightAt(x - e, z)) / (2 * e);
    const gz = (this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e);
    return Math.hypot(gx, gz);
  }
  _texel(x, z) {
    const N = this.size;
    const i = Math.min(N - 1, Math.max(0, Math.floor((x + this.half) / this.texel)));
    const j = Math.min(N - 1, Math.max(0, Math.floor((z + this.half) / this.texel)));
    return (j * N + i) * 4;
  }
  regionAt(x, z) {
    return Math.min(REGIONS.length - 1, this.info[this._texel(x, z)]);
  }
  region(x, z) {
    return REGIONS[this.regionAt(x, z)];
  }
  roadAt(x, z) {
    return this.info[this._texel(x, z) + 1] / 255;
  }
  forestAt(x, z) {
    return this.info[this._texel(x, z) + 2] / 255;
  }
  riverDistAt(x, z) {
    return this.info[this._texel(x, z) + 3];
  }
  inBounds(x, z) {
    return Math.abs(x) < this.half - 40 && Math.abs(z) < this.half - 40;
  }
  nearestSettlement(x, z) {
    let best = null, bd = Infinity;
    for (const s of this.plan.settlements) {
      const d = Math.hypot(x - s.x, z - s.z) - s.r;
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return { settlement: best, dist: bd };
  }
  settlement(key) {
    return this.plan.settlements.find((s) => s.key === key);
  }
}

// Bilinear lookup in a square grid whose texel centres sit at -half + (i + 0.5) * texel.
export function bilinear(arr, N, texel, half, x, z) {
  let fx = (x + half) / texel - 0.5, fz = (z + half) / texel - 0.5;
  if (fx < 0) fx = 0;
  else if (fx > N - 1.001) fx = N - 1.001;
  if (fz < 0) fz = 0;
  else if (fz > N - 1.001) fz = N - 1.001;
  const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j, o = j * N + i;
  const a = arr[o], b = arr[o + 1], c = arr[o + N], d = arr[o + N + 1];
  return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
}
