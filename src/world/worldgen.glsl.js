// GLSL for generating the continent on the GPU, in three passes:
//  A. the bare land: region shapes, coast and islands, plus each spot's blended
//     climate (grass, desert, cold, forest, tint, moisture, beach, region);
//  B. rivers, lakes, roads and flattened towns cut into that land, and the
//     final ground materials;
//  C. normals and ambient occlusion from the final heights.
// Loops have fixed counts and nothing indexes a local array at run time, so
// Direct3D-backed browsers compile these quickly and run them fast.
// Simplex noise after Ashima Arts / Stefan Gustavson (MIT).

export const FULLSCREEN_VS = /* glsl */ `
precision highp float;
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const NOISE = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 10.0) * x); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

const mat2 ROT = mat2(1.6, 1.2, -1.2, 1.6);
#define FBM(NAME, OCT, NORM) float NAME(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++) { s += a * snoise(p); p = ROT * p + vec2(17.3, -9.1); a *= 0.5; } return s / NORM; }
FBM(fbm2, 2, 0.75)
FBM(fbm3, 3, 0.875)
FBM(fbm4, 4, 0.9375)
FBM(fbm5, 5, 0.96875)
// Sharp-crested ridges, 0..1.
#define RIDGED(NAME, OCT) float NAME(vec2 p) { float a = 0.5, s = 0.0, n = 0.0, w = 1.0; for (int i = 0; i < OCT; i++) { float r = 1.0 - abs(snoise(p)); r *= r; s += a * r * w; n += a; w = clamp(r * 1.6, 0.0, 1.0); p = ROT * p + vec2(-7.7, 13.1); a *= 0.5; } return s / n; }
RIDGED(ridged3, 3)
RIDGED(ridged4, 4)
RIDGED(ridged5, 5)

uvec2 pcg2d(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v = v ^ (v >> 16u);
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v = v ^ (v >> 16u);
  return v;
}
vec2 hash2(vec2 c) {
  uvec2 u = pcg2d(uvec2(ivec2(c) + ivec2(65536)));
  return vec2(u) * (1.0 / 4294967295.0);
}
// x: distance to the nearest feature point, y: that cell's random value.
vec2 voronoi(vec2 p) {
  vec2 c = floor(p), f = fract(p);
  float best = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 h = hash2(c + o);
      vec2 r = o + 0.15 + 0.7 * h - f;
      float d = dot(r, r);
      if (d < best) { best = d; id = h.y; }
    }
  }
  return vec2(sqrt(best), id);
}

uniform float uHalf;
uniform vec2 uRange;

vec2 enc16(float v) {
  float u = floor(clamp((v - uRange.x) / (uRange.y - uRange.x), 0.0, 1.0) * 65535.0 + 0.5);
  float hi = floor(u / 256.0);
  return vec2(hi, u - hi * 256.0) / 255.0;
}
float dec16(vec2 rg) {
  return uRange.x + (floor(rg.x * 255.0 + 0.5) * 256.0 + floor(rg.y * 255.0 + 0.5)) / 65535.0 * (uRange.y - uRange.x);
}
`;

export const BASE_FS = /* glsl */ `${NOISE}
uniform vec4 uReg[9];   // heartland centre.xy, border bias (m), beach
uniform vec4 uRegA[9];  // grass, desert, cold, forest
uniform vec4 uRegT[9];  // tint rgb (sRGB), moisture
uniform vec4 uIsle[4];  // centre.xy, radius, height

in vec2 vUv;
layout(location = 0) out vec4 oBase;   // height16, beach, region id
layout(location = 1) out vec4 oParam;  // grass, desert, cold, forest
layout(location = 2) out vec4 oTint;   // tint (sRGB), moisture

// ---- the lands, one shape per region -------------------------------------
float hVale(vec2 p, float inl) {
  float h = 6.0 + fbm4(p * 0.0035 + 3.1) * 15.0 + fbm3(p * 0.014) * 3.5;
  h += smoothstep(0.15, 0.75, fbm3(p * 0.0021 + 9.0)) * 24.0;
  return mix(1.6, h + 6.0, inl);
}
float hAldmark(vec2 p, float inl) {
  float h = 20.0 + fbm4(p * 0.0018 + 1.7) * 16.0 + fbm3(p * 0.01) * 3.0;
  float moor = smoothstep(-950.0, -1350.0, p.x);
  if (moor > 0.0) {
    float tor = pow(max(0.0, ridged4(p * 0.006) - 0.55) * 2.2, 2.0) * 45.0;
    h += moor * (tor + fbm3(p * 0.004) * 12.0 + 10.0);
  }
  return mix(2.0, h, inl);
}
float hSaltreach(vec2 p, float inl) {
  float h = 30.0 + fbm4(p * 0.0028 + 7.7) * 38.0;
  h = mix(h, floor(h / 7.0) * 7.0 + smoothstep(0.3, 0.7, fract(h / 7.0)) * 7.0, 0.45);
  return mix(-6.0, h, smoothstep(0.0, 0.14, inl));
}
float hSkald(vec2 p, float inl) {
  float r = ridged5(p * 0.0021 + 4.4);
  float h = 55.0 + pow(r, 2.2) * 340.0 + fbm3(p * 0.009) * 18.0;
  return mix(-8.0, h, smoothstep(0.0, 0.3, inl));
}
float hVelesk(vec2 p, float inl) {
  float h = 22.0 + fbm4(p * 0.0026 + 2.2) * 18.0 + fbm3(p * 0.012) * 4.0;
  h += pow(max(0.0, ridged3(p * 0.003 + 5.0) - 0.6), 2.0) * 120.0;
  return mix(1.5, h, inl);
}
float hKiyoshu(vec2 p, float inl) {
  float base = 40.0 + fbm4(p * 0.0019 + 6.6) * 45.0;
  float mtn = pow(ridged5(p * 0.0017 + 1.3), 2.4) * 380.0;
  float mw = smoothstep(0.05, 0.55, fbm3(p * 0.0012 + 8.8) + 0.2);
  vec2 vc = voronoi(p * 0.0045);
  float tower = smoothstep(0.4, 0.2, vc.x) * (60.0 + vc.y * 90.0) * step(0.4, vc.y);
  float h = base + mtn * mw + tower * (1.0 - mw * 0.7);
  h = mix(h, floor(h / 6.0) * 6.0 + smoothstep(0.25, 0.75, fract(h / 6.0)) * 6.0, 0.35 * (1.0 - mw));
  return mix(-5.0, h, smoothstep(0.0, 0.3, inl));
}
float hQadir(vec2 p, float inl) {
  vec2 dir = normalize(vec2(0.8, 0.6));
  float w = dot(p, dir) * 0.018 + fbm3(p * 0.003) * 3.0;
  float dune = pow(1.0 - abs(sin(w)), 2.5) * 13.0 * (0.5 + 0.5 * fbm2(p * 0.002 + 3.0));
  float base = 26.0 + fbm4(p * 0.0016 + 5.5) * 22.0;
  float m = fbm4(p * 0.0022 + 12.3);
  float mesa = smoothstep(0.3, 0.36, m) * 50.0 + smoothstep(0.48, 0.53, m) * 32.0;
  return mix(1.8, base + dune * (1.0 - smoothstep(0.28, 0.34, m)) + mesa, inl);
}
float hSuvarna(vec2 p, float inl) {
  float h = 14.0 + fbm4(p * 0.0032 + 9.4) * 28.0;
  float kn = pow(max(0.0, ridged4(p * 0.004 + 2.0) - 0.5) * 2.0, 1.6) * 75.0;
  return mix(1.4, h + kn, inl);
}
float hGloam(vec2 p, float inl) {
  vec2 c = vec2(0.0, -50.0);
  float d = length(p - c) + fbm3(p * 0.004) * 55.0;
  float rim = exp(-pow((d - 470.0) / 105.0, 2.0)) * 230.0;
  float spikes = 0.0;
  if (d < 430.0) {
    vec2 vc = voronoi(p * 0.012);
    spikes = smoothstep(0.3, 0.05, vc.x) * (14.0 + vc.y * 30.0) * step(0.55, vc.y) * smoothstep(430.0, 260.0, d);
  }
  float inner = 32.0 + fbm3(p * 0.006) * 6.0 + spikes;
  float outer = 55.0 + fbm4(p * 0.003) * 30.0;
  return mix(inner, outer, smoothstep(440.0, 600.0, d)) + rim;
}

float rdist(int i, vec2 q) { return length(q - uReg[i].xy) - uReg[i].z; }

void main() {
  vec2 p = (vUv * 2.0 - 1.0) * uHalf;

  // Soft region weights from distance to each heartland, with wandering borders.
  vec2 q = p + vec2(fbm3(p * 0.0011), fbm3(p * 0.0011 + 31.7)) * 240.0;
  vec4 d0 = vec4(rdist(0, q), rdist(1, q), rdist(2, q), rdist(3, q));
  vec4 d1 = vec4(rdist(4, q), rdist(5, q), rdist(6, q), rdist(7, q));
  float d8 = rdist(8, q);
  float dmin = min(min(min(d0.x, d0.y), min(d0.z, d0.w)), min(min(min(d1.x, d1.y), min(d1.z, d1.w)), d8));
  vec4 w0 = exp(-(d0 - dmin) * 0.026), w1 = exp(-(d1 - dmin) * 0.026);
  float w8 = exp(-(d8 - dmin) * 0.026);
  float wsum = dot(w0, vec4(1.0)) + dot(w1, vec4(1.0)) + w8;
  w0 /= wsum;
  w1 /= wsum;
  w8 /= wsum;

  // Coast: positive inland, negative at sea, roughly in metres.
  float coastD = 1820.0 - (length(p) + fbm4(p * 0.0014 + vec2(5.3, -2.1)) * 240.0 + fbm3(p * 0.0055 + 11.0) * 65.0);
  float landK = smoothstep(-30.0, 12.0, coastD);
  float land = 0.0;
  if (landK > 0.0) {
    float inl = clamp(coastD / 360.0, 0.0, 1.0);
    float used = 0.0;
    if (w0.x > 0.01) { land += w0.x * hVale(p, inl); used += w0.x; }
    if (w0.y > 0.01) { land += w0.y * hAldmark(p, inl); used += w0.y; }
    if (w0.z > 0.01) { land += w0.z * hSaltreach(p, inl); used += w0.z; }
    if (w0.w > 0.01) { land += w0.w * hSkald(p, inl); used += w0.w; }
    if (w1.x > 0.01) { land += w1.x * hVelesk(p, inl); used += w1.x; }
    if (w1.y > 0.01) { land += w1.y * hKiyoshu(p, inl); used += w1.y; }
    if (w1.z > 0.01) { land += w1.z * hQadir(p, inl); used += w1.z; }
    if (w1.w > 0.01) { land += w1.w * hSuvarna(p, inl); used += w1.w; }
    if (w8 > 0.01) { land += w8 * hGloam(p, inl); used += w8; }
    land = land / max(used, 1e-3) + fbm3(p * 0.055) * 0.9;
  }
  float h = land;
  if (landK < 1.0) {
    float sea = mix(-3.0, -95.0, smoothstep(0.0, 420.0, -coastD)) + fbm3(p * 0.004) * 8.0;
    h = mix(sea, land, landK);
  }
  for (int k = 0; k < 4; k++) {
    vec4 I = uIsle[k];
    if (length(p - I.xy) > I.z * 1.5) continue;
    float di = length(p - I.xy) + fbm3(p * 0.01 + float(k) * 7.1) * I.z * 0.25;
    float isle = I.w * smoothstep(I.z, I.z * 0.3, di) + fbm3(p * 0.03) * 2.0 - 6.0;
    h = max(h, mix(h, isle, smoothstep(I.z * 1.15, I.z * 0.8, di)));
  }

  // The climate here, blended from the regions around.
  #define BLEND(U) (w0.x * U[0] + w0.y * U[1] + w0.z * U[2] + w0.w * U[3] + w1.x * U[4] + w1.y * U[5] + w1.z * U[6] + w1.w * U[7] + w8 * U[8])
  vec4 pa = BLEND(uRegA);
  vec4 pt = BLEND(uRegT);
  vec4 pr = BLEND(uReg);
  float best = 0.0, bw = w0.x;
  if (w0.y > bw) { bw = w0.y; best = 1.0; }
  if (w0.z > bw) { bw = w0.z; best = 2.0; }
  if (w0.w > bw) { bw = w0.w; best = 3.0; }
  if (w1.x > bw) { bw = w1.x; best = 4.0; }
  if (w1.y > bw) { bw = w1.y; best = 5.0; }
  if (w1.z > bw) { bw = w1.z; best = 6.0; }
  if (w1.w > bw) { bw = w1.w; best = 7.0; }
  if (w8 > bw) { bw = w8; best = 8.0; }

  oBase = vec4(enc16(h), clamp(pr.w, 0.0, 1.0), best / 255.0);
  oParam = clamp(pa, 0.0, 1.0);
  oTint = clamp(pt, 0.0, 1.0);
}`;

export const FINAL_FS = /* glsl */ `${NOISE}
uniform sampler2D uBase;
uniform sampler2D uParam;
uniform sampler2D uTintIn;
uniform sampler2D uFeat;
uniform sampler2D uCells;
uniform sampler2D uIdx;
uniform int uFeatW;
uniform int uIdxW;
uniform float uCell;
uniform int uCellsN;

in vec2 vUv;
layout(location = 0) out vec4 oHeight;  // height16, water16
layout(location = 1) out vec4 oMat;     // grass, sand, cold climate, road
layout(location = 2) out vec4 oTint;    // ground tint (sRGB), moisture
layout(location = 3) out vec4 oRegion;  // region id, road, forest, river distance

vec4 featTexel(int fi, int k) {
  int t = fi * 3 + k;
  return texelFetch(uFeat, ivec2(t % uFeatW, t / uFeatW), 0);
}

void main() {
  ivec2 pc = ivec2(gl_FragCoord.xy);
  vec4 b0 = texelFetch(uBase, pc, 0), pa = texelFetch(uParam, pc, 0), pt = texelFetch(uTintIn, pc, 0);
  vec2 p = (vUv * 2.0 - 1.0) * uHalf;
  float h = dec16(b0.rg);

  // Gather the nearest river and road, and the strongest flat and lake.
  float rD = 1e4, rL = 0.0, rW = 1.0, rDep = 1.0, rV = 1.0;
  float roadD = 1e4, roadH = 0.0, roadW = 1.0;
  float flatW = 0.0, flatH = 0.0;
  float lakeK = 0.0, lakeH = 0.0, lakeLevel = 0.0, lakeWater = 0.0, lakeNear = 1e4;
  ivec2 cc = ivec2(floor((p + uHalf) / uCell));
  if (cc.x >= 0 && cc.y >= 0 && cc.x < uCellsN && cc.y < uCellsN) {
    vec4 cell = texelFetch(uCells, cc, 0);
    int start = int(cell.r + 0.5), count = int(cell.g + 0.5);
    for (int k = 0; k < count; k++) {
      int t = start + k;
      int fi = int(texelFetch(uIdx, ivec2(t % uIdxW, t / uIdxW), 0).r + 0.5);
      vec4 a = featTexel(fi, 0), b = featTexel(fi, 1);
      int type = int(b.x + 0.5);
      if (type == 1 || type == 2) {
        vec2 pa2 = p - a.xy, ba = a.zw - a.xy;
        float tt = clamp(dot(pa2, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
        float d = length(pa2 - ba * tt);
        if (type == 1) {
          if (d < rD) {
            vec4 e = featTexel(fi, 2);
            rD = d; rL = mix(b.y, b.z, tt); rW = mix(b.w, e.z, tt); rDep = e.x; rV = e.y;
          }
        } else if (d < roadD) {
          roadD = d; roadH = mix(b.y, b.z, tt); roadW = b.w;
        }
      } else if (type == 3) {
        vec2 dv = p - a.xy;
        float d = length(dv);
        vec2 dirv = d > 0.01 ? dv / d : vec2(1.0, 0.0);
        float rr = a.z * (1.0 + 0.16 * snoise(dirv * 1.3 + b.w) + 0.06 * snoise(dirv * 4.0 + b.w * 2.0));
        float g = a.w - b.y + (b.y + 0.5) * smoothstep(rr * 0.45, rr, d);
        if (d > rr) g = a.w + 0.5 + (d - rr) * 0.12;
        float s = 1.0 - smoothstep(rr, rr + b.z, d);
        lakeNear = min(lakeNear, d - rr);
        if (s > lakeK) { lakeK = s; lakeH = g; lakeLevel = a.w; lakeWater = d < rr + 4.0 ? 1.0 : 0.0; }
      } else if (type == 4) {
        float d = length(p - a.xy);
        float fw = 1.0 - smoothstep(a.z, a.z + b.y, d);
        if (fw > flatW) { flatW = fw; flatH = a.w; }
      }
    }
  }

  // Apply in order: flats, roads, lakes, rivers (rivers always win their channel).
  if (flatW > 0.0) h = mix(h, flatH, flatW);
  float nearRiver = step(rD, rW + 2.0);
  if (roadD < roadW + 9.0 && nearRiver < 0.5) {
    h = mix(roadH, h, smoothstep(roadW * 0.8, roadW + 9.0, roadD));
  }
  if (lakeK > 0.0) {
    h = mix(h, lakeH, lakeK);
    if (lakeWater < 0.5 && lakeNear < 8.0) h = max(h, lakeLevel + 0.4);
  }
  if (rD < rW + rV) {
    float prof = rL - rDep + (rDep + 0.8) * pow(smoothstep(0.0, rW, rD), 1.5);
    if (rD > rW) prof = rL + 0.8 + (rD - rW) * 0.12;
    h = mix(prof, h, smoothstep(rW, rW + rV, rD));
    if (rD > rW * 0.95 && rD < rW + 7.0) h = max(h, rL + 0.5);
  }

  float water = 0.0;
  if (rD < rW + 6.0) water = rL;
  else if (lakeWater > 0.5) water = lakeLevel;

  // Ground materials.
  float grassR = pa.x, desert = pa.y, cold = pa.z, forest = pa.w, beach = b0.b;
  vec3 tint = pt.rgb;
  float wet = max(smoothstep(140.0, 6.0, rD - rW), smoothstep(90.0, 0.0, lakeNear));
  float shore = smoothstep(1.6, 0.3, h - water) * step(water - 0.5, h);
  float sand = max(beach * smoothstep(3.2, 0.6, h) * smoothstep(-6.0, 0.4, h), desert * (1.0 - wet * 0.85));
  sand = max(sand, smoothstep(0.8, 0.25, h - water) * step(water - 0.5, h) * 0.55 * (1.0 - flatW));
  float road = (1.0 - smoothstep(roadW * 0.55, roadW, roadD + snoise(p * 0.35) * 0.45)) * (1.0 - nearRiver);
  float moist = clamp(pt.a + wet * 0.5 + fbm3(p * 0.006 + 40.0) * 0.2, 0.0, 1.0);
  float grass = clamp(grassR * (0.75 + 0.5 * moist) + wet * desert * 0.9, 0.0, 1.0) * (1.0 - sand * 0.9) * (1.0 - shore * 0.5);
  tint = mix(tint * vec3(1.08, 1.0, 0.78), tint, clamp(moist + 0.25, 0.0, 1.0));
  tint = mix(tint, vec3(0.42, 0.62, 0.3), wet * desert * 0.8);
  tint *= 0.9 + 0.2 * fbm3(p * 0.02 + 3.3);

  float patches = smoothstep(-0.25, 0.35, fbm4(p * 0.0045 + 77.0));
  float fo = forest * patches * (1.0 - road) * (1.0 - flatW * 0.95) * (1.0 - sand) * step(water + 0.5, h);
  fo *= 1.0 - smoothstep(0.0, 6.0, rW + 3.0 - rD);

  oHeight = vec4(enc16(h), enc16(water));
  oMat = vec4(grass, sand, cold, road);
  oTint = vec4(clamp(tint, 0.0, 1.0), moist);
  oRegion = vec4(b0.a, road, clamp(fo, 0.0, 1.0), clamp(rD / 255.0, 0.0, 1.0));
}`;

export const NORMAL_FS = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uH;
uniform int uN;
uniform float uTexel;
uniform vec2 uRange;
in vec2 vUv;
layout(location = 0) out vec4 oNormal;
float hAt(ivec2 c) {
  c = clamp(c, ivec2(0), ivec2(uN - 1));
  vec4 t = texelFetch(uH, c, 0);
  float u = floor(t.r * 255.0 + 0.5) * 256.0 + floor(t.g * 255.0 + 0.5);
  return uRange.x + u / 65535.0 * (uRange.y - uRange.x);
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float hl = hAt(c + ivec2(-1, 0)), hr = hAt(c + ivec2(1, 0));
  float hd = hAt(c + ivec2(0, -1)), hu = hAt(c + ivec2(0, 1));
  vec3 n = normalize(vec3(hl - hr, 2.0 * uTexel, hd - hu));
  float h0 = hAt(c);
  float occ = 0.0;
  for (int k = 0; k < 8; k++) {
    float a = float(k) * 0.785398;
    vec2 d = vec2(cos(a), sin(a));
    float h1 = hAt(c + ivec2(d * 3.0));
    float h2 = hAt(c + ivec2(d * 8.0));
    occ += max(0.0, (h1 - h0) / (3.0 * uTexel)) * 0.6 + max(0.0, (h2 - h0) / (8.0 * uTexel)) * 0.4;
  }
  float ao = clamp(1.0 - occ / 8.0 * 0.9, 0.0, 1.0);
  oNormal = vec4(n.x * 0.5 + 0.5, n.z * 0.5 + 0.5, ao, 1.0);
}`;

// Snow cover from height, climate and season: shared by the map and the terrain.
// season: 0 in high summer, 1 in deep winter.
export const SNOW_GLSL = /* glsl */ `
float snowCover(float h, float cold, float slopeY, float season, float n) {
  float line = mix(520.0, 90.0, cold) - season * (220.0 + cold * 420.0);
  float s = smoothstep(line - 30.0, line + 30.0, h + n * 25.0);
  return s * smoothstep(0.45, 0.75, slopeY);
}`;
