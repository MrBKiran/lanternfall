// Lanternfall: boots the world, wires every system together and runs the game loop.
import * as THREE from 'three';
import { VILLAGE } from './world/heightfield.js';
import { buildTerrain, buildWater, buildMapImage } from './world/terrain.js';
import { Sky } from './world/sky.js';
import { buildProps } from './world/props.js';
import { buildVillage } from './world/village.js';
import { buildShrines } from './world/shrines.js';
import { Player } from './actors/player.js';
import { EnemySystem } from './actors/enemies.js';
import { NPCs } from './actors/npcs.js';
import { Input } from './systems/input.js';
import { CameraRig } from './systems/camera.js';
import { createQuests } from './systems/quests.js';
import { Pickups } from './systems/pickups.js';
import { Sfx } from './systems/audio.js';
import { Hud } from './ui/hud.js';

const SAVE_KEY = 'lanternfall.save.v1';
const DAY_LENGTH = 480; // seconds of play for a full day and night
const coarse = window.matchMedia('(pointer: coarse)').matches;
const $ = (id) => document.getElementById(id);
// Yield so the loading text can paint; the timer keeps loading going in a background tab.
const nextFrame = () => new Promise((r) => {
  requestAnimationFrame(() => r());
  setTimeout(r, 60);
});
const NO_INPUT = { lookDX: 0, lookDY: 0, zoom: 0 };

function freshState() {
  return {
    v: 1, hp: 100, stamina: 100, level: 1, xp: 0, coins: 0, potions: 1, gel: 0, blade: 0, cloak: 0,
    quest: { stage: 0, kills: 0 }, lit: [], wardens: [], respawn: 'village', dayT: 0.3, day: 1,
    pos: null, heading: Math.PI,
  };
}

function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function boot(hotData) {
  const loadingText = $('loadingText');
  const status = async (t) => {
    loadingText.textContent = t;
    await nextFrame();
    await nextFrame();
  };

  const canvas = $('game');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance' });
  } catch {
    loadingText.textContent = 'This browser could not start WebGL, which the game needs to draw the world.';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1500);

  await status('Raising the Vale…');
  scene.add(buildTerrain());
  const water = buildWater();
  scene.add(water);
  const sky = new Sky(scene, { shadow: coarse ? 1024 : 2048 });
  await status('Planting the forests…');
  const props = buildProps(scene);
  const mapImage = buildMapImage(256);
  await status('Building Mossbrook…');
  const village = buildVillage(scene);
  const shrines = buildShrines(scene);
  await status('Waking the gloom…');

  const game = { scene, camera, renderer, mode: 'title', clock: 0, night: 0, talking: null, expectUnlock: false, shrines, state: freshState() };
  game.input = new Input(canvas);
  game.cam = new CameraRig(camera);
  game.audio = new Sfx();
  game.player = new Player(game);
  game.enemies = new EnemySystem(game);
  game.npcs = new NPCs(game, village.spots);
  game.pickups = new Pickups(game);
  game.quests = createQuests(game);
  game.hud = new Hud(game, mapImage);
  const { input, cam, audio, player, enemies, npcs, pickups, quests, hud } = game;
  if (import.meta.env.DEV) window.__lanternfall = game; // inspection handle, left out of builds
  const spawn = village.spots.spawn;
  player.place(spawn.x, spawn.z, Math.PI);
  let hintT = 0, pausedAt = 0;

  game.stats = () => {
    const s = game.state;
    return { maxHp: 100 + (s.level - 1) * 12 + s.cloak * 20, dmg: 12 + (s.level - 1) * 3 + s.blade * 5 };
  };
  game.xpNext = () => Math.round(60 * game.state.level ** 1.45);
  game.serialize = () => ({ ...game.state, pos: { x: player.pos.x, z: player.pos.z }, heading: player.heading });
  game.save = () => {
    if (game.mode === 'title') return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game.serialize()));
    } catch {
      /* storage unavailable: progress lasts for this visit only */
    }
  };
  window.claude?.hot?.snapshot?.(() => ({ state: game.mode === 'title' ? null : game.serialize() }));

  const release = () => {
    if (input.locked) {
      game.expectUnlock = true;
      input.releaseLock();
    }
  };
  // Pointer lock can be refused (a sandboxed frame, or asking too soon after Esc).
  // Stop asking after a few refusals in a row; dragging still turns the camera.
  let lockFails = 0;
  const lock = () => {
    if (!coarse && lockFails < 3) input.requestLock();
  };
  document.addEventListener('pointerlockerror', () => {
    lockFails++;
  });
  input.onLockChange = (locked) => {
    if (locked) {
      lockFails = 0;
      return;
    }
    if (!game.expectUnlock && game.mode === 'play') openPause();
    game.expectUnlock = false;
  };
  canvas.addEventListener('click', () => {
    if (game.mode === 'play') lock();
  });

  function applyState(saved) {
    const s = Object.assign(freshState(), saved || {});
    s.quest = Object.assign({ stage: 0, kills: 0 }, s.quest);
    s.lit = Array.isArray(s.lit) ? s.lit : [];
    s.wardens = Array.isArray(s.wardens) ? s.wardens : [];
    game.state = s;
    for (const sh of shrines) sh.setLit(s.lit.includes(sh.def.id));
    for (const e of enemies.list) scene.remove(e.mesh);
    enemies.list = [];
    for (const it of pickups.list) scene.remove(it.mesh);
    pickups.list = [];
    enemies.spawnWardens(shrines);
    const p = s.pos && Number.isFinite(s.pos.x) && Number.isFinite(s.pos.z) ? s.pos : spawn;
    player.dead = false;
    s.hp = Math.min(Math.max(s.hp, 1), game.stats().maxHp);
    player.place(p.x, p.z, Number.isFinite(s.heading) ? s.heading : Math.PI);
    cam.yaw = player.heading + Math.PI;
    cam.pitch = 0.38;
    cam.snap = true;
    enemies.seedAround(VILLAGE.x, VILLAGE.z, 6);
    hud.refreshQuest();
  }

  function startGame(saved) {
    audio.unlock();
    applyState(saved);
    hud.screen('title', false);
    hud.show(true);
    game.mode = 'play';
    lock();
    if (saved) hud.toast('Welcome back, wanderer.', 'quest');
    else hud.banner('Lanternfall', 'Speak with Elder Ysolde by the well.');
    hintT = 0;
    game.save();
  }

  const saved = hotData && hotData.state ? hotData.state : readSave();
  const btnContinue = $('btnContinue'), btnNew = $('btnNew');
  btnContinue.classList.toggle('hidden', !saved);
  btnContinue.addEventListener('click', () => startGame(readSave() || saved));
  let confirmNew = false;
  btnNew.addEventListener('click', () => {
    if (saved && !confirmNew) {
      confirmNew = true;
      btnNew.textContent = 'Erase your saved journey and begin anew?';
      return;
    }
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* nothing to erase */
    }
    startGame(null);
  });

  function openPause() {
    game.mode = 'menu';
    pausedAt = game.clock;
    release();
    hud.prompt(null);
    $('btnSound').textContent = audio.muted ? 'Sound: off' : 'Sound: on';
    hud.screen('pause', true);
  }
  function resume() {
    hud.screen('pause', false);
    game.mode = 'play';
    lock();
  }
  let confirmRestart = false;
  $('btnResume').addEventListener('click', resume);
  $('btnSound').addEventListener('click', () => {
    audio.unlock();
    audio.setMuted(!audio.muted);
    $('btnSound').textContent = audio.muted ? 'Sound: off' : 'Sound: on';
  });
  $('btnRestart').addEventListener('click', () => {
    if (!confirmRestart) {
      confirmRestart = true;
      $('btnRestart').textContent = 'Click again to erase your progress';
      return;
    }
    confirmRestart = false;
    $('btnRestart').textContent = 'Start a new journey';
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* nothing to erase */
    }
    applyState(null);
    resume();
    hud.banner('A new journey', 'Speak with Elder Ysolde by the well.');
    game.save();
  });

  function openMap() {
    game.mode = 'map';
    release();
    hud.prompt(null);
    hud.screen('mapScreen', true);
    hud.drawBigMap();
  }
  function closeMap() {
    hud.screen('mapScreen', false);
    game.mode = 'play';
    lock();
  }
  $('btnMapClose').addEventListener('click', closeMap);
  $('mapRing').addEventListener('click', () => {
    if (game.mode === 'play') openMap();
  });

  game.onDialogOpen = () => {
    if (game.mode === 'play') {
      game.mode = 'dialog';
      release();
      hud.prompt(null);
    }
  };
  game.closeDialog = () => {
    hud.hideDialog();
    game.talking = null;
    if (game.mode === 'dialog') {
      game.mode = 'play';
      lock();
    }
  };

  game.usePotion = () => {
    const s = game.state, max = game.stats().maxHp;
    if (s.potions <= 0) return hud.toast('No tonics left. Wren sells them in Mossbrook.', 'warn');
    if (s.hp >= max) return hud.toast('You are already at full health.', 'info');
    s.potions--;
    s.hp = Math.min(max, s.hp + 45 + s.level * 5);
    audio.potion();
    hud.floater(player.pos, '+health', 'heal', 2.4);
  };

  game.onKill = (e) => {
    const s = game.state;
    s.xp += e.xp;
    hud.floater(e.pos, `+${e.xp} xp`, 'xp', e.type === 'warden' ? 5 : 2.6);
    while (s.xp >= game.xpNext()) {
      s.xp -= game.xpNext();
      s.level++;
      s.hp = game.stats().maxHp;
      audio.levelUp();
      hud.banner(`Level ${s.level}`, 'Your lantern burns brighter. Health and strength rise.');
    }
    const coins = e.type === 'warden' ? 45 : 2 + Math.floor(Math.random() * (2 + e.level * 2));
    const drops = Math.min(5, Math.ceil(coins / 4));
    for (let i = 0; i < drops; i++) pickups.drop('coin', e.pos, Math.floor(coins / drops) + (i === 0 ? coins % drops : 0));
    if (e.type === 'slime' && Math.random() < 0.45) pickups.drop('gel', e.pos);
    if (e.type === 'warden' || Math.random() < 0.06) pickups.drop('tonic', e.pos);
    quests.onKill(e);
  };

  game.playerDied = () => {
    game.mode = 'dead';
    release();
    hud.prompt(null);
    const lost = Math.floor(game.state.coins * 0.25);
    game.state.coins -= lost;
    $('deathText').textContent = lost
      ? `You wake beside a friendly light. ${lost} coins slipped from your purse.`
      : 'You wake beside a friendly light, bruised but whole.';
    setTimeout(() => hud.screen('death', true), 900);
  };
  $('btnRise').addEventListener('click', () => {
    const s = game.state;
    const sh = shrines.find((x) => x.def.id === s.respawn && x.lit);
    const p = sh ? { x: sh.x + 8, z: sh.z } : spawn;
    enemies.clearSlimes();
    player.dead = false;
    s.hp = game.stats().maxHp;
    player.place(p.x, p.z, Math.PI);
    cam.yaw = Math.PI * 2;
    cam.snap = true;
    hud.screen('death', false);
    game.mode = 'play';
    lock();
    game.save();
  });

  // Turn the hero toward the speaker and pick the side-on camera angle nearest
  // to the current view, so both faces show during the conversation.
  function startTalk(n) {
    const p = player.pos, dx = n.pos.x - p.x, dz = n.pos.z - p.z;
    player.target = Math.atan2(dx, dz);
    const behind = Math.atan2(-dx, -dz);
    const off = (y) => Math.abs(Math.atan2(Math.sin(y - cam.yaw), Math.cos(y - cam.yaw)));
    game.talkYaw = off(behind + 1.05) < off(behind - 1.05) ? behind + 1.05 : behind - 1.05;
    quests.talk(n);
  }

  function findInteract() {
    const p = player.pos;
    let best = null, bd = Infinity;
    for (const n of npcs.list) {
      const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z);
      if (d < 3.2 && d < bd) {
        bd = d;
        best = { label: `Talk to ${n.name}`, run: () => startTalk(n) };
      }
    }
    for (const sh of shrines) {
      const d = Math.hypot(sh.x - p.x, sh.z - p.z);
      if (d < 6.5 && d < bd) {
        bd = d;
        best = { label: quests.shrineLabel(sh), run: () => quests.shrineAction(sh) };
      }
    }
    return best;
  }

  function actions() {
    const m = game.mode;
    if (m === 'play') {
      if (input.consume('map')) return openMap();
      if (input.consume('pause')) return openPause();
      const it = findInteract();
      hud.prompt(it ? it.label : null);
      if (it && input.consume('interact')) it.run();
    } else if (m === 'dialog') {
      for (let i = 1; i <= 5; i++) if (input.consume(`opt${i}`)) return hud.choose(i - 1);
      if (input.consume('pause')) hud.chooseLast();
    } else if (m === 'map') {
      if (input.consume('map') || input.consume('pause')) closeMap();
    } else if (m === 'menu') {
      // The Esc that freed the cursor can land just after the pause opened: ignore it.
      if (input.consume('pause') && game.clock - pausedAt > 0.3) resume();
    } else if (m === 'title') {
      if (input.consume('confirm')) (btnContinue.classList.contains('hidden') ? btnNew : btnContinue).click();
    }
  }

  if (coarse) {
    document.body.classList.add('touch-device');
    $('touchUi').classList.remove('hidden');
    for (const b of document.querySelectorAll('#touchUi [data-act]')) {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        audio.unlock();
        input.pressed.add(b.dataset.act);
      });
    }
    const sprintBtn = $('sprintBtn');
    sprintBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      input.touchSprint = !input.touchSprint;
      sprintBtn.setAttribute('aria-pressed', String(input.touchSprint));
    });
    const base = $('stickBase'), knob = $('stickKnob');
    input.onStick = (st) => {
      if (!st) {
        base.classList.remove('on');
        base.style.left = base.style.top = '';
        knob.style.transform = '';
        return;
      }
      base.classList.add('on');
      base.style.left = `${st.x}px`;
      base.style.top = `${st.y}px`;
      const l = Math.hypot(st.dx, st.dy), k = l > 55 ? 55 / l : 1;
      knob.style.transform = `translate(${st.dx * k}px, ${st.dy * k}px)`;
    };
  }

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'play') openPause();
    if (document.hidden) game.save();
  });

  $('loading').classList.add('hidden');
  hud.screen('title', true);
  if (hotData && hotData.state) startGame(hotData.state);

  let titleT = 0.71, last = performance.now(), saveT = 15;
  const villageFocus = new THREE.Vector3(VILLAGE.x, VILLAGE.h, VILLAGE.z);
  function step(dt) {
    game.clock += dt;
    input.frame();
    actions();
    const m = game.mode, s = game.state;
    if (m === 'title') {
      titleT = (titleT + dt * 0.002) % 1;
      cam.orbit(dt, VILLAGE.x, VILLAGE.h + 3, VILLAGE.z);
      game.night = sky.update(titleT, camera.position, villageFocus);
      npcs.update(dt, game);
    } else {
      if (m === 'play' || m === 'dialog' || m === 'dead') {
        s.dayT += dt / DAY_LENGTH;
        if (s.dayT >= 1) {
          s.dayT -= 1;
          s.day++;
        }
        player.update(dt);
        enemies.update(dt);
        npcs.update(dt, game);
        pickups.update(dt);
        if (m === 'play' && (saveT -= dt) <= 0) {
          saveT = 15;
          game.save();
        }
      }
      const n = m === 'dialog' ? game.talking : null;
      if (n) cam.talk(dt, (player.pos.x + n.pos.x) / 2, (player.pos.y + n.pos.y) / 2 + 1.5, (player.pos.z + n.pos.z) / 2, game.talkYaw);
      else cam.update(dt, player.pos, m === 'play' ? input : NO_INPUT);
      game.night = sky.update(s.dayT, camera.position, player.pos);
      hud.update(dt);
      if (m === 'play') hintT += dt;
      hud.el.lookHint.classList.toggle('hidden', coarse || input.locked || m !== 'play' || hintT > 45);
    }
    props.update(dt, game.clock, game.night, camera.position, m === 'title' ? villageFocus : player.pos);
    village.update(game.clock, game.night);
    for (const sh of shrines) sh.update(game.clock, game.night);
    water.position.y = Math.sin(game.clock * 0.6) * 0.06;
    renderer.render(scene, camera);
    input.endFrame();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    step(dt);
  }
  // Lets dev checks advance time even when the page gets no animation frames.
  if (import.meta.env.DEV) game.step = step;
  requestAnimationFrame(frame);
}

function start(data) {
  boot(data || {}).catch((err) => {
    console.error(err);
    const t = document.getElementById('loadingText');
    if (t) t.textContent = 'Something went wrong while building the world. Reload the page to try again.';
  });
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
