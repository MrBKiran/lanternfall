// Lanternfall: raise the world, then hand it to the game and its interface.
import * as THREE from 'three';
import { Renderer, detectQuality } from './engine/render.js';
import { World } from './world/worldgen.js';
import { makeGroundTextures } from './world/groundtex.js';
import { Terrain } from './world/terrain.js';
import { Water } from './world/water.js';
import { Sky } from './world/sky.js';
import { Flora } from './world/flora.js';
import { Grass } from './world/grass.js';
import { Towns } from './world/towns.js';
import { Game } from './game.js';
import { UI } from './ui/ui.js';

const $ = (id) => document.getElementById(id);
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

async function boot() {
  const canvas = $('game');
  const params = new URLSearchParams(location.search);
  const qualityKey = params.get('q') || localStorage.getItem('lanternfall.quality') || detectQuality();
  const R = new Renderer(canvas, qualityKey);
  const q = R.quality;
  const setLoad = (p, m) => {
    $('loadingText').textContent = `${m}… ${Math.round(p * 100)}%`;
  };
  const world = new World();
  await world.generate(R.renderer, { size: 2048, onProgress: setLoad });
  setLoad(0.9, 'Painting the ground');
  await nextFrame();
  const ground = makeGroundTextures(R.renderer, q.groundTex);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, q.far);
  const sky = new Sky(scene, R.renderer, q);
  const terrain = new Terrain(world, ground.texture, q);
  scene.add(terrain.mesh);
  const water = new Water(world, terrain, R.renderer);
  scene.add(water.group);
  setLoad(0.94, 'Growing the forests');
  await nextFrame();
  const flora = new Flora(world, q);
  scene.add(flora.group);
  const grass = new Grass(world, terrain, q);
  scene.add(grass.mesh);
  setLoad(0.97, 'Building the towns');
  await nextFrame();
  const towns = new Towns(world);
  scene.add(towns.group);
  R.setupPost(scene, camera);

  const resize = () => {
    R.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  const game = new Game({ R, world, scene, camera, sky, terrain, water, flora, grass, towns });
  const ui = new UI(game);
  game.ui = ui;
  // Warm the title view so the first frame is not empty.
  game.frame(0.016);
  $('loading').classList.add('hidden');
  ui.showTitle();

  let last = performance.now();
  const loop = (t) => {
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
    last = t;
    try {
      game.frame(dt);
    } catch (e) {
      console.error(e);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  // Handy in the console while testing.
  window.__dbg = { game, ui, world, terrain, water, sky, flora, grass, towns, camera, scene, R };
  addEventListener('beforeunload', () => {
    if (game.mode === 'play') game.save();
  });
}

boot().catch((e) => {
  console.error(e);
  $('loadingText').textContent = `Something went wrong: ${e.message}`;
});
