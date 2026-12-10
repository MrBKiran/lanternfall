// Day and night: a painted sky dome with sun and moon, stars, sunlight with
// shadows that follow the hero, and fog tinted to the horizon.
import * as THREE from 'three';

const STOPS = [
  { t: 0.0, top: '#060a22', hor: '#1d1f52', sun: 0, moon: 0.45, hemi: 0.32, sunCol: '#ffd9a0', night: 1 },
  { t: 0.21, top: '#0a1036', hor: '#2c2c66', sun: 0, moon: 0.4, hemi: 0.34, sunCol: '#ffb070', night: 0.92 },
  { t: 0.27, top: '#5a6cb8', hor: '#ffaa78', sun: 1.3, moon: 0, hemi: 0.7, sunCol: '#ffb27a', night: 0.12 },
  { t: 0.35, top: '#3a88df', hor: '#bfe3f7', sun: 2.7, moon: 0, hemi: 1.0, sunCol: '#fff1d6', night: 0 },
  { t: 0.65, top: '#3a88df', hor: '#c8e7f7', sun: 2.7, moon: 0, hemi: 1.0, sunCol: '#fff1d6', night: 0 },
  { t: 0.73, top: '#6a58a8', hor: '#ff9868', sun: 1.3, moon: 0, hemi: 0.7, sunCol: '#ff9a5a', night: 0.12 },
  { t: 0.79, top: '#15194a', hor: '#40306c', sun: 0, moon: 0.4, hemi: 0.36, sunCol: '#ff8a5a', night: 0.9 },
  { t: 1.0, top: '#060a22', hor: '#1d1f52', sun: 0, moon: 0.45, hemi: 0.32, sunCol: '#ffd9a0', night: 1 },
].map((s) => ({ ...s, top: new THREE.Color(s.top), hor: new THREE.Color(s.hor), sunCol: new THREE.Color(s.sunCol) }));

const VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FS = /* glsl */ `
uniform vec3 top;
uniform vec3 hor;
uniform vec3 sunDir;
uniform vec3 sunCol;
uniform float night;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(hor, top, pow(clamp(h, 0.0, 1.0), 0.55));
  col = mix(col, hor * 0.75, clamp(-h * 3.0, 0.0, 1.0));
  float s = max(dot(d, sunDir), 0.0);
  col += sunCol * (pow(s, 900.0) * 4.0 + pow(s, 10.0) * 0.28) * (1.0 - night);
  float m = max(dot(d, -sunDir), 0.0);
  col += vec3(0.86, 0.9, 1.0) * (smoothstep(0.99935, 0.9996, m) * 1.4 + pow(m, 60.0) * 0.18) * night;
  // A faint ribbon of aurora over the northern peaks on clear nights.
  float band = exp(-pow((d.y - 0.32 - 0.05 * sin(d.x * 9.0)) * 9.0, 2.0)) * smoothstep(0.1, -0.6, d.z);
  col += vec3(0.25, 0.85, 0.65) * band * 0.22 * night;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Sky {
  constructor(scene, quality) {
    this.u = {
      top: { value: new THREE.Color() },
      hor: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      sunCol: { value: new THREE.Color() },
      night: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
    this.dome.renderOrder = -2;
    this.dome.frustumCulled = false;

    const starPos = new Float32Array(1400 * 3);
    for (let i = 0; i < 1400; i++) {
      const a = Math.random() * Math.PI * 2, y = 0.08 + Math.random() * 0.92, r = Math.sqrt(1 - y * y);
      starPos.set([Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
    this.stars = new THREE.Points(sg, this.starMat);
    this.stars.renderOrder = -1;
    this.stars.frustumCulled = false;

    this.sun = new THREE.DirectionalLight('#ffffff', 2.5);
    this.sun.castShadow = true;
    const sz = quality.shadow;
    this.sun.shadow.mapSize.set(sz, sz);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -70;
    cam.right = cam.top = 70;
    cam.near = 1;
    cam.far = 400;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.3;
    this.hemi = new THREE.HemisphereLight('#cfe8ff', '#4d5a36', 1);
    scene.fog = new THREE.Fog('#bfe3f7', 80, 440);
    this.fog = scene.fog;
    scene.add(this.dome, this.stars, this.sun, this.sun.target, this.hemi);

    this.night = 0;
    this.dir = new THREE.Vector3();
    this.moonDir = new THREE.Vector3();
    this.moonCol = new THREE.Color('#9fb2ff');
  }

  update(t, cameraPos, focus) {
    let i = 0;
    while (i < STOPS.length - 2 && t >= STOPS[i + 1].t) i++;
    const a = STOPS[i], b = STOPS[i + 1];
    const f = (t - a.t) / (b.t - a.t);
    const mix = (k) => a[k] + (b[k] - a[k]) * f;
    this.u.top.value.lerpColors(a.top, b.top, f);
    this.u.hor.value.lerpColors(a.hor, b.hor, f);
    this.u.sunCol.value.lerpColors(a.sunCol, b.sunCol, f);
    this.night = mix('night');
    this.u.night.value = this.night;

    const ang = (t - 0.25) * Math.PI * 2;
    this.dir.set(Math.cos(ang), Math.sin(ang), 0.35).normalize();
    this.u.sunDir.value.copy(this.dir);

    const sunI = mix('sun') * THREE.MathUtils.smoothstep(this.dir.y, -0.04, 0.12);
    const moonI = mix('moon') * THREE.MathUtils.smoothstep(-this.dir.y, -0.04, 0.12);
    const useSun = sunI >= moonI;
    const ld = useSun ? this.dir : this.moonDir.copy(this.dir).negate();
    this.sun.intensity = Math.max(sunI, moonI);
    this.sun.color.copy(useSun ? this.u.sunCol.value : this.moonCol);
    this.sun.position.set(focus.x + ld.x * 150, focus.y + Math.max(ld.y, 0.15) * 150, focus.z + ld.z * 150);
    this.sun.target.position.copy(focus);

    this.hemi.intensity = mix('hemi');
    this.hemi.color.copy(this.u.hor.value).lerp(this.u.top.value, 0.5).offsetHSL(0, -0.1, 0.15);
    this.fog.color.copy(this.u.hor.value).lerp(this.u.top.value, 0.15);
    this.starMat.opacity = this.night;
    this.dome.position.copy(cameraPos);
    this.stars.position.copy(cameraPos);
    return this.night;
  }
}
