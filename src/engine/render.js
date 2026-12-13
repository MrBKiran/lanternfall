// The renderer: quality presets picked from the GPU, exponential height fog
// patched into every material, and on stronger GPUs a post chain of bloom,
// colour grading and anti-aliasing.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

export const QUALITY = {
  low: {
    key: 'low', label: 'Low', pixelRatio: 0.8, shadowMap: 1024, shadowDist: 42, terrainShadows: false, envMap: false,
    post: false, bloom: false, fxaa: false, msaa: 0, grass: 0.35, treeDist: 420, treeDensity: 0.6, terrainRange: 103,
    far: 3600, groundTex: 256, npcDist: 70,
  },
  medium: {
    key: 'medium', label: 'Medium', pixelRatio: 1, shadowMap: 2048, shadowDist: 65, terrainShadows: true, envMap: true,
    post: true, bloom: true, fxaa: true, msaa: 0, grass: 0.65, treeDist: 650, treeDensity: 0.85, terrainRange: 120,
    far: 5000, groundTex: 512, npcDist: 100,
  },
  high: {
    key: 'high', label: 'High', pixelRatio: 1.5, shadowMap: 2048, shadowDist: 95, terrainShadows: true, envMap: true,
    post: true, bloom: true, fxaa: false, msaa: 4, grass: 1, treeDist: 950, treeDensity: 1, terrainRange: 150,
    far: 6000, groundTex: 512, npcDist: 140,
  },
};

export function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  } catch {
    return '';
  }
}

export function detectQuality() {
  const g = gpuName();
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  if (mobile || /SwiftShader|llvmpipe|Mali|PowerVR|Adreno \(TM\) [3-6]|Intel.*(HD|UHD) Graphics/i.test(g)) return 'low';
  if (/Intel|Iris|Apple M1|Adreno/i.test(g)) return 'medium';
  return 'high';
}

// Exponential height fog for every built-in material. Fog density rides in
// fog.near and the height falloff in fog.far (a THREE.Fog is used as a carrier),
// and the fog is applied in linear light just before tone mapping.
let fogPatched = false;
export function patchFog() {
  if (fogPatched) return;
  fogPatched = true;
  const S = THREE.ShaderChunk;
  S.fog_pars_vertex = `#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogWorld;
#endif`;
  S.fog_vertex = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogWorld = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;
#endif`;
  S.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogWorld;
  uniform float fogNear;
  uniform float fogFar;
#endif`;
  S.fog_fragment = '';
  S.tonemapping_fragment = `#ifdef USE_FOG
  {
    float fdist = length(vFogWorld - cameraPosition);
    float fdy = vFogWorld.y - cameraPosition.y;
    float fk = fogFar * fdy;
    float fod = fogNear * fdist * exp(-fogFar * max(cameraPosition.y, 0.0)) * (abs(fk) > 1e-4 ? (1.0 - exp(-fk)) / fk : 1.0);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-max(fod, 0.0)));
  }
#endif
` + S.tonemapping_fragment;
}

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uSat: { value: 1.08 }, uVignette: { value: 0.22 }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uSat; uniform float uVignette; uniform vec3 uTint; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, uSat) * uTint;
      vec2 d = vUv - 0.5;
      c.rgb *= 1.0 - dot(d, d) * uVignette * 2.2;
      gl_FragColor = c;
    }`,
};

export class Renderer {
  constructor(canvas, qualityKey) {
    patchFog();
    this.quality = QUALITY[qualityKey] || QUALITY.medium;
    const q = this.quality;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.2;
    r.shadowMap.enabled = q.shadowMap > 0;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, q.pixelRatio);
    r.setPixelRatio(this.pixelRatio);
    this.composer = null;
  }

  setupPost(scene, camera) {
    const q = this.quality, r = this.renderer;
    if (!q.post) return;
    const size = r.getDrawingBufferSize(new THREE.Vector2());
    const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q.msaa });
    this.composer = new EffectComposer(r, target);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);
    if (q.bloom) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.32, 0.55, 0.9);
      this.composer.addPass(this.bloom);
    }
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    if (q.fxaa) {
      this.fxaa = new ShaderPass(FXAAShader);
      this.composer.addPass(this.fxaa);
    }
  }

  setSize(w, h) {
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.setSize(w, h);
      if (this.fxaa) this.fxaa.material.uniforms.resolution.value.set(1 / (w * this.pixelRatio), 1 / (h * this.pixelRatio));
    }
  }

  render(scene, camera, dt) {
    if (this.composer) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
      this.composer.render(dt);
    } else {
      this.renderer.render(scene, camera);
    }
  }
}
