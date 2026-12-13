// Terrain: one instanced draw of grid patches whose size follows distance
// (CDLOD, with vertex morphing so neighbouring sizes never crack), heights read
// straight from the world's GPU maps, ground textures blended per pixel by
// height, and seasons, snow and rain applied in the shader.
import * as THREE from 'three';
import { SNOW_GLSL } from './worldgen.glsl.js';
import { GROUND_LAYERS as GL } from './groundtex.js';

// Neighbouring patches may differ by one level only, which holds while every
// level's range is at least 2*sqrt(2) times its node size: r0 >= 3.2 * LEAF.
const GRID = 16; // quads per patch side
const LEAF = 32; // metres per finest patch (2 m between vertices)
const LEVELS = 8; // 32 m .. 4096 m
const MAX_PATCHES = 3000;

// Height and water lookups shared by every shader that sits on the ground.
export const HEIGHT_GLSL = /* glsl */ `
uniform highp sampler2D tHeight;
uniform float uHalf;
uniform float uTexel;
uniform int uN;
uniform vec2 uRange;
uniform vec3 uCamPos;
float tDec(vec2 rg) {
  return uRange.x + (floor(rg.x * 255.0 + 0.5) * 256.0 + floor(rg.y * 255.0 + 0.5)) / 65535.0 * (uRange.y - uRange.x);
}
vec4 tFetch(ivec2 c) { return texelFetch(tHeight, clamp(c, ivec2(0), ivec2(uN - 1)), 0); }
vec2 terrainHW(vec2 xz) {
  vec2 f = (xz + uHalf) / uTexel - 0.5;
  vec2 i = floor(f), t = f - i;
  ivec2 c = ivec2(i);
  vec4 a = tFetch(c), b = tFetch(c + ivec2(1, 0)), d = tFetch(c + ivec2(0, 1)), e = tFetch(c + ivec2(1, 1));
  vec2 ha = vec2(tDec(a.rg), tDec(a.ba)), hb = vec2(tDec(b.rg), tDec(b.ba));
  vec2 hd = vec2(tDec(d.rg), tDec(d.ba)), he = vec2(tDec(e.rg), tDec(e.ba));
  return mix(mix(ha, hb, t.x), mix(hd, he, t.x), t.y);
}
float terrainH(vec2 xz) { return terrainHW(xz).x; }
`;

const CDLOD_GLSL = /* glsl */ `
attribute vec4 aPatch; // origin x, origin z, size, level
uniform vec2 uMorph[${LEVELS}];
vec3 cdlod(vec2 gp) {
  vec2 xz = aPatch.xy + gp * aPatch.z;
  float hh = terrainH(xz);
  vec2 mr = uMorph[int(aPatch.w + 0.5)];
  float k = clamp((distance(uCamPos, vec3(xz.x, hh, xz.y)) - mr.x) / (mr.y - mr.x), 0.0, 1.0);
  xz -= fract(gp * ${GRID / 2}.0) * ${(2 / GRID).toFixed(6)} * aPatch.z * k;
  return vec3(xz.x, terrainH(xz), xz.y);
}
`;

const FRAG_DEFS = /* glsl */ `
uniform sampler2D tMat;
uniform sampler2D tTint;
uniform sampler2D tNormalMap;
uniform sampler2D tInfo;
uniform highp sampler2DArray tGround;
uniform float uHalf;
uniform vec3 uGrassSeason;
uniform float uSnow;
uniform float uWet;
uniform vec3 uCamPos;
varying vec3 vTerrainWorld;
${SNOW_GLSL}
vec4 gs(float layer, vec2 uv) { return texture(tGround, vec3(uv, layer)); }
float hblend(float w, float hl, float hb) {
  return w <= 0.001 ? 0.0 : clamp((w - 0.5) * 3.0 + (hl - hb) * 1.6 + 0.5, 0.0, 1.0);
}
vec3 perturbN(vec3 surfPos, vec3 surfN, vec2 dH) {
  vec3 sx = dFdx(surfPos), sy = dFdy(surfPos);
  vec3 r1 = cross(sy, surfN), r2 = cross(surfN, sx);
  float det = dot(sx, r1);
  vec3 grad = sign(det) * (dH.x * r1 + dH.y * r2);
  return normalize(abs(det) * surfN - grad);
}
`;

const FRAG_MAP = /* glsl */ `
vec2 tUv = (vTerrainWorld.xz + uHalf) / (2.0 * uHalf);
vec4 tM = texture(tMat, tUv);
vec4 tT = texture(tTint, tUv);
vec4 tN = texture(tNormalMap, tUv);
float tForest = texture(tInfo, tUv).b;
vec3 macroN = vec3(tN.x * 2.0 - 1.0, 0.0, tN.y * 2.0 - 1.0);
macroN.y = sqrt(max(0.0, 1.0 - dot(macroN.xz, macroN.xz)));
vec2 wuv = vTerrainWorld.xz / 3.5;
vec3 tint = pow(tT.rgb, vec3(2.2));
float macroVar = gs(${GL.dirt}.0, wuv * 0.031).a;
float hueVar = gs(${GL.grass}.0, wuv * 0.0123 + 0.5).a;

// Grass: a natural green albedo pulled toward the region's tint, lush or dry
// by moisture and season, with broad sunlit and shaded patches so meadows
// never read as one flat colour. The texture only adds light and shade.
vec3 lushA = mix(vec3(0.13, 0.2, 0.06), tint * 0.6, 0.45) * 1.25;
vec3 dryA = lushA * vec3(1.32, 1.06, 0.72);
vec4 sG = gs(${GL.grass}.0, wuv);
vec4 sM = gs(${GL.meadow}.0, wuv * 0.85 + 0.37);
float lushK = smoothstep(0.2, 0.8, tT.a + (sG.a - 0.5) * 0.3 + (hueVar - 0.5) * 0.5);
vec4 g = mix(sM, sG, lushK);
float gLum = dot(g.rgb, vec3(0.2126, 0.7152, 0.0722)) * 1.9;
vec3 col = mix(dryA, lushA, lushK) * gLum * uGrassSeason;
col *= mix(vec3(0.9, 0.97, 1.05), vec3(1.12, 1.05, 0.84), smoothstep(0.3, 0.7, hueVar));
float hb = g.a;
float rough = 0.92;

vec4 sD = gs(${GL.dirt}.0, wuv * 0.9 + 0.11);
float wD = hblend(clamp(1.0 - tM.r * 1.15, 0.0, 1.0), sD.a, hb);
col = mix(col, sD.rgb * mix(vec3(1.0), tint * 3.0, 0.3), wD);
hb = mix(hb, sD.a, wD);

if (tForest > 0.03) {
  vec4 s = gs(${GL.litter}.0, wuv * 1.1);
  float w = hblend(tForest * 1.2, s.a, hb);
  col = mix(col, s.rgb * mix(vec3(1.0), tint * 2.5, 0.25), w);
  hb = mix(hb, s.a, w);
}
if (tM.g > 0.01) {
  vec4 s = gs(${GL.sand}.0, wuv * 0.6);
  float w = hblend(tM.g, s.a, hb);
  col = mix(col, s.rgb, w);
  hb = mix(hb, s.a, w);
  rough = mix(rough, 0.95, w);
}
float wRockBase = smoothstep(0.8, 0.6, macroN.y);
if (wRockBase > 0.01) {
  vec3 an = abs(macroN);
  an /= an.x + an.y + an.z;
  vec4 r = gs(${GL.rock}.0, vTerrainWorld.zy / 7.0) * an.x + gs(${GL.rock}.0, wuv * 0.5) * an.y + gs(${GL.rock}.0, vTerrainWorld.xy / 7.0) * an.z;
  float w = hblend(wRockBase, r.a, hb);
  col = mix(col, r.rgb * mix(vec3(1.0), tint * 2.0, 0.12), w);
  hb = mix(hb, r.a, w);
  rough = mix(rough, 0.8, w);
}
if (tM.a > 0.01) {
  vec4 s = gs(${GL.path}.0, wuv * 1.4);
  float w = hblend(tM.a, s.a, hb);
  col = mix(col, s.rgb, w);
  hb = mix(hb, s.a, w);
  rough = mix(rough, 0.85, w);
}
float wSnow = snowCover(vTerrainWorld.y, tM.b, macroN.y, uSnow, (macroVar - 0.5) * 2.0 + (hb - 0.5));
if (wSnow > 0.01) {
  vec4 s = gs(${GL.snow}.0, wuv * 0.6);
  float w = hblend(wSnow, s.a, hb);
  col = mix(col, s.rgb, w);
  hb = mix(hb, s.a, w);
  rough = mix(rough, 0.6, w);
}
col *= 0.82 + macroVar * 0.36;
float wetK = uWet * (1.0 - wSnow);
col *= mix(1.0, 0.6, wetK);
rough = mix(rough, 0.3, wetK);
diffuseColor.rgb = col;
`;

const FRAG_NORMAL = /* glsl */ `
float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
vec3 normal = normalize((viewMatrix * vec4(macroN, 0.0)).xyz);
float camDist = length(vTerrainWorld - uCamPos);
vec2 dH = vec2(dFdx(hb), dFdy(hb)) * 0.06 * (1.0 - smoothstep(25.0, 130.0, camDist));
normal = perturbN(-vViewPosition, normal, dH);
vec3 nonPerturbedNormal = normal;
`;

const FRAG_AO = /* glsl */ `
float ambientOcclusion = mix(1.0, tN.z, 0.55) * mix(0.8, 1.0, hb);
reflectedLight.indirectDiffuse *= ambientOcclusion;
#if defined( USE_ENVMAP ) && defined( STANDARD )
  float dotNVao = saturate(dot(geometryNormal, geometryViewDir));
  reflectedLight.indirectSpecular *= computeSpecularOcclusion(dotNVao, ambientOcclusion, material.roughness);
#endif
`;

function patchGeometry() {
  const n = GRID + 1;
  const pos = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 3;
      pos[o] = i / GRID;
      pos[o + 1] = 0;
      pos[o + 2] = j / GRID;
    }
  }
  const idx = [];
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const a = j * n + i, b = (j + 1) * n + i, c = a + 1, d = b + 1;
      idx.push(a, b, c, c, b, d);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

export class Terrain {
  constructor(world, groundTex, quality) {
    this.world = world;
    const T = world.textures;
    this.ranges = [];
    const r0 = Math.max(quality.terrainRange || 0, LEAF * 3.2);
    for (let l = 0; l < LEVELS; l++) this.ranges.push(r0 * 2 ** l);
    const morph = this.ranges.map((r, l) => {
      const prev = l === 0 ? 0 : this.ranges[l - 1];
      return new THREE.Vector2(prev + (r - prev) * 0.62, r);
    });

    // Uniforms shared by the terrain, its shadow pass and the water.
    this.shared = {
      tHeight: { value: T.heightWater },
      uHalf: { value: world.half },
      uTexel: { value: world.texel },
      uN: { value: world.size },
      uRange: { value: T.range },
      uCamPos: { value: new THREE.Vector3() },
      uMorph: { value: morph },
    };
    this.uniforms = {
      ...this.shared,
      tMat: { value: T.mat },
      tTint: { value: T.tint },
      tNormalMap: { value: T.normal },
      tInfo: { value: T.info },
      tGround: { value: groundTex },
      uGrassSeason: { value: new THREE.Vector3(1, 1, 1) },
      uSnow: { value: 0 },
      uWet: { value: 0 },
    };
    this.geometry = patchGeometry();
    this.patchAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PATCHES * 4), 4);
    this.patchAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aPatch', this.patchAttr);
    this.geometry.instanceCount = 0;

    this.material = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = HEIGHT_GLSL + CDLOD_GLSL + 'varying vec3 vTerrainWorld;\n' + shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `vec3 cdlodPos = cdlod(position.xz);
           vec4 nmv = textureLod(tNormalMapV, (cdlodPos.xz + uHalf) / (2.0 * uHalf), 0.0);
           vec3 objectNormal = vec3(nmv.x * 2.0 - 1.0, 0.0, nmv.y * 2.0 - 1.0);
           objectNormal.y = sqrt(max(0.0, 1.0 - dot(objectNormal.xz, objectNormal.xz)));`,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = cdlodPos;\nvTerrainWorld = cdlodPos;');
      shader.vertexShader = 'uniform sampler2D tNormalMapV;\n' + shader.vertexShader;
      shader.uniforms.tNormalMapV = { value: T.normal };
      shader.fragmentShader = FRAG_DEFS + shader.fragmentShader
        .replace('#include <map_fragment>', FRAG_MAP)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
        .replace('#include <normal_fragment_begin>', FRAG_NORMAL)
        .replace('#include <aomap_fragment>', FRAG_AO);
    };
    this.material.customProgramCacheKey = () => 'terrain-v1';

    this.depthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    this.depthMaterial.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.shared);
      shader.vertexShader = HEIGHT_GLSL + CDLOD_GLSL + shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = cdlod(position.xz);');
    };
    this.depthMaterial.customProgramCacheKey = () => 'terrain-depth-v1';

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = !!quality.terrainShadows;
    this.mesh.customDepthMaterial = this.depthMaterial;
    this.mesh.matrixAutoUpdate = false;

    this._buildBounds();
    this._frustum = new THREE.Frustum();
    this._m = new THREE.Matrix4();
    this._box = new THREE.Box3();
    this._cam = new THREE.Vector3();
    this.selected = [];
  }

  // Min/max heights (and inland water) per node of the quadtree, finest first.
  _buildBounds() {
    const w = this.world, N = w.size, per = LEAF / w.texel;
    const leaves = (2 * w.half) / LEAF;
    this.mins = [];
    this.maxs = [];
    this.wet = [];
    const mn = new Float32Array(leaves * leaves), mx = new Float32Array(leaves * leaves), wt = new Uint8Array(leaves * leaves);
    for (let lz = 0; lz < leaves; lz++) {
      for (let lx = 0; lx < leaves; lx++) {
        let a = Infinity, b = -Infinity, wet = 0;
        const i0 = lx * per, j0 = lz * per;
        for (let j = j0; j <= Math.min(N - 1, j0 + per); j++) {
          for (let i = i0; i <= Math.min(N - 1, i0 + per); i++) {
            const k = j * N + i, h = w.heights[k], wl = w.water[k];
            if (h < a) a = h;
            if (h > b) b = h;
            if (wl > 0.3 && wl > h) {
              wet = 1;
              if (wl > b) b = wl;
            }
          }
        }
        mn[lz * leaves + lx] = a;
        mx[lz * leaves + lx] = Math.max(b, 0);
        wt[lz * leaves + lx] = wet;
      }
    }
    this.mins.push(mn);
    this.maxs.push(mx);
    this.wet.push(wt);
    for (let l = 1; l < LEVELS; l++) {
      const n = leaves >> l, pn = n * 2;
      const pmn = this.mins[l - 1], pmx = this.maxs[l - 1], pwt = this.wet[l - 1];
      const a = new Float32Array(n * n), b = new Float32Array(n * n), c = new Uint8Array(n * n);
      for (let z = 0; z < n; z++) {
        for (let x = 0; x < n; x++) {
          const k0 = z * 2 * pn + x * 2, k1 = k0 + 1, k2 = k0 + pn, k3 = k2 + 1;
          a[z * n + x] = Math.min(pmn[k0], pmn[k1], pmn[k2], pmn[k3]);
          b[z * n + x] = Math.max(pmx[k0], pmx[k1], pmx[k2], pmx[k3]);
          c[z * n + x] = pwt[k0] | pwt[k1] | pwt[k2] | pwt[k3];
        }
      }
      this.mins.push(a);
      this.maxs.push(b);
      this.wet.push(c);
    }
    this.leaves = leaves;
  }

  update(camera) {
    camera.updateMatrixWorld();
    this._m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this._frustum.setFromProjectionMatrix(this._m);
    this._cam.copy(camera.position);
    this.shared.uCamPos.value.copy(camera.position);
    this.count = 0;
    this.selected.length = 0;
    this._select(LEVELS - 1, 0, 0);
    this.geometry.instanceCount = this.count;
    this.patchAttr.needsUpdate = true;
    this.patchAttr.clearUpdateRanges();
    this.patchAttr.addUpdateRange(0, this.count * 4);
  }

  _nodeBox(lod, nx, nz) {
    const size = LEAF << lod, n = this.leaves >> lod, k = nz * n + nx;
    const x0 = -this.world.half + nx * size, z0 = -this.world.half + nz * size;
    this._box.min.set(x0, this.mins[lod][k] - 1, z0);
    this._box.max.set(x0 + size, this.maxs[lod][k] + 1, z0 + size);
    return this._box;
  }

  _select(lod, nx, nz) {
    const box = this._nodeBox(lod, nx, nz);
    if (!this._frustum.intersectsBox(box)) return;
    const d = box.distanceToPoint(this._cam);
    if (lod === 0 || d > this.ranges[lod - 1]) {
      if (this.count >= MAX_PATCHES) return;
      const size = LEAF << lod, a = this.patchAttr.array, o = this.count * 4;
      a[o] = box.min.x;
      a[o + 1] = box.min.z;
      a[o + 2] = size;
      a[o + 3] = lod;
      this.selected.push(lod, nx, nz);
      this.count++;
      return;
    }
    for (let c = 0; c < 4; c++) this._select(lod - 1, nx * 2 + (c & 1), nz * 2 + (c >> 1));
  }

  // Patches that hold rivers or lakes, for the water surface.
  wetPatches(out) {
    let n = 0;
    const s = this.selected, a = this.patchAttr.array;
    for (let i = 0; i < this.count; i++) {
      const lod = s[i * 3], nx = s[i * 3 + 1], nz = s[i * 3 + 2];
      if (!this.wet[lod][nz * (this.leaves >> lod) + nx]) continue;
      out[n * 4] = a[i * 4];
      out[n * 4 + 1] = a[i * 4 + 1];
      out[n * 4 + 2] = a[i * 4 + 2];
      out[n * 4 + 3] = a[i * 4 + 3];
      n++;
    }
    return n;
  }

  setSeason({ grass, snow }) {
    this.uniforms.uGrassSeason.value.copy(grass);
    this.uniforms.uSnow.value = snow;
  }
}

export { patchGeometry, CDLOD_GLSL, GRID, MAX_PATCHES };
