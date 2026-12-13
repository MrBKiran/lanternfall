// The bestiary: the Hollow, the Ashen Hand, wildlife, the creatures of
// folklore in every land, and the great guardians at the dark beacons.
// hp/atk are multipliers on the level curve in systems/combat.js.

// Attack templates (creatures list them by name, or as { use: name, ...overrides }).
// kind: melee | aoe | leap | charge | proj | breath | rain | summon | buff
export const ATTACKS = {
  claw: { kind: 'melee', pose: 'claw', range: 1.9, arc: 1.6, dur: 0.85, hit: 0.45, mult: 0.8, cd: 0.8 },
  swing: { kind: 'melee', pose: 'swingR', range: 2.4, arc: 1.8, dur: 1.0, hit: 0.5, mult: 1.0, cd: 1.0 },
  heavy: { kind: 'melee', pose: 'overhead', range: 2.7, arc: 1.2, dur: 1.5, hit: 0.95, mult: 1.8, cd: 3, telegraph: 1, poise: 4 },
  thrust: { kind: 'melee', pose: 'thrust', range: 3.3, arc: 0.6, dur: 1.0, hit: 0.5, mult: 1.1, cd: 1.3 },
  slam: { kind: 'aoe', pose: 'slam', range: 3.0, r: 3.6, dur: 1.6, hit: 1.0, mult: 1.8, cd: 4, telegraph: 1, poise: 5 },
  stomp: { kind: 'aoe', pose: 'stomp', range: 4.5, r: 5, dur: 1.4, hit: 0.85, mult: 1.4, cd: 5, telegraph: 1, poise: 4 },
  bite: { kind: 'melee', pose: 'bite', range: 2.1, arc: 1.2, dur: 0.8, hit: 0.4, mult: 1.0, cd: 0.9 },
  pounce: { kind: 'leap', pose: 'pounce', range: 9, min: 4, dur: 1.1, hit: 0.75, mult: 1.3, r: 2.2, cd: 4 },
  charge: { kind: 'charge', pose: 'charge', range: 16, min: 6, dur: 1.7, wind: 0.6, speed: 13, mult: 1.5, width: 1.6, cd: 6, telegraph: 1, poise: 4 },
  arrow: { kind: 'proj', pose: 'shoot', range: 26, min: 6, dur: 1.2, hit: 0.8, mult: 0.8, proj: 'arrow', speed: 32, cd: 1.6 },
  bolt: { kind: 'proj', pose: 'cast', range: 22, min: 4, dur: 1.1, hit: 0.65, mult: 0.9, proj: 'bolt', speed: 15, cd: 2.2, elem: 1 },
  volley: { kind: 'proj', pose: 'cast', range: 22, dur: 1.4, hit: 0.8, mult: 0.6, proj: 'bolt', speed: 15, count: 3, spread: 0.3, cd: 5, elem: 1 },
  breath: { kind: 'breath', pose: 'breath', range: 9, arc: 0.7, dur: 2.4, hit: [0.9, 1.1, 1.3, 1.5, 1.7, 1.9], mult: 0.35, cd: 8, telegraph: 1, elem: 1 },
  swoop: { kind: 'charge', pose: 'swoop', range: 18, min: 5, dur: 1.4, wind: 0.5, speed: 15, mult: 1.2, width: 1.6, cd: 4 },
  rain: { kind: 'rain', pose: 'cast', range: 30, dur: 2.0, count: 6, area: 6, r: 2.2, interval: 0.25, mult: 1.0, cd: 10, telegraph: 1, elem: 1 },
  quake: { kind: 'aoe', pose: 'slam', range: 6, r: 8, dur: 2.0, hit: 1.4, mult: 2.2, cd: 12, telegraph: 1, poise: 6 },
  summon: { kind: 'summon', pose: 'roar', dur: 1.6, what: 'gloomling', count: 3, cd: 18, range: 40 },
  roar: { kind: 'buff', pose: 'roar', dur: 1.4, cd: 22, buff: { atkPct: 0.3 }, r: 12, range: 40 },
  strike: { kind: 'melee', pose: 'strike', range: 3.6, arc: 1.0, dur: 0.9, hit: 0.45, mult: 1.2, cd: 1.4 },
  spit: { kind: 'proj', pose: 'strike', range: 16, min: 3, dur: 1.0, hit: 0.5, mult: 0.8, proj: 'glob', speed: 14, cd: 3, elem: 1 },
  burrow: { kind: 'aoe', pose: 'burrow', range: 22, r: 3.2, dur: 2.2, hit: 1.6, mult: 2.0, at: 'target', cd: 8, telegraph: 1, poise: 5 },
  sting: { kind: 'melee', pose: 'sting', range: 3.2, arc: 1.0, dur: 1.0, hit: 0.55, mult: 1.3, cd: 2, elem: 1 },
  wail: { kind: 'aoe', pose: 'cast', range: 5, r: 5, dur: 1.4, hit: 0.9, mult: 1.0, cd: 7, telegraph: 1, elem: 1 },
  spin: { kind: 'aoe', pose: 'spin', range: 3, r: 3.4, dur: 1.2, hit: 0.6, mult: 1.3, cd: 5, telegraph: 1 },
  throw: { kind: 'proj', pose: 'throw', range: 26, min: 5, dur: 1.5, hit: 0.8, mult: 1.6, proj: 'boulder', speed: 18, lob: 1, cd: 6, telegraph: 1, poise: 4 },
  bomb: { kind: 'proj', pose: 'throw', range: 18, min: 4, dur: 1.1, hit: 0.55, mult: 1.2, proj: 'bomb', speed: 13, lob: 1, aoe: 2.6, cd: 4, elem: 1 },
  drain: { kind: 'proj', pose: 'cast', range: 20, min: 3, dur: 1.2, hit: 0.7, mult: 0.9, proj: 'orb', speed: 13, drain: 0.6, cd: 3, elem: 1 },
  raise: { kind: 'summon', pose: 'cast', dur: 1.8, what: 'skeleton', count: 2, cd: 16, range: 30 },
  blink: { kind: 'blink', pose: 'dashcut', range: 14, min: 4, dur: 0.9, hit: 0.55, mult: 1.4, cd: 5 },
  smoke: { kind: 'blink', pose: 'throw', range: 30, dur: 0.8, hit: 0.4, mult: 0, vanish: 2.5, cd: 12 },
  web: { kind: 'proj', pose: 'spit', range: 16, min: 2, dur: 1.0, hit: 0.5, mult: 0.5, proj: 'glob', speed: 15, slow: 0.5, cd: 6 },
  tail: { kind: 'aoe', pose: 'spin', range: 3.5, r: 4.2, dur: 1.2, hit: 0.6, mult: 1.3, cd: 6, telegraph: 1, poise: 4 },
  dive: { kind: 'leap', pose: 'swoop', range: 16, min: 5, dur: 1.3, hit: 0.9, mult: 1.6, r: 3, cd: 6, telegraph: 1 },
  nova: { kind: 'aoe', pose: 'nova', range: 4, r: 5.5, dur: 1.6, hit: 1.1, mult: 1.6, cd: 9, telegraph: 1, elem: 1 },
  beam: { kind: 'breath', pose: 'cast', range: 16, arc: 0.22, dur: 2.2, hit: [0.8, 1.0, 1.2, 1.4, 1.6, 1.8], mult: 0.4, cd: 10, telegraph: 1, elem: 1 },
  charm: { kind: 'proj', pose: 'cast', range: 18, min: 3, dur: 1.3, hit: 0.8, mult: 0.4, proj: 'orb', speed: 10, stun: 1.2, cd: 9, elem: 1 },
  steal: { kind: 'melee', pose: 'jabR', range: 1.9, arc: 1.6, dur: 0.6, hit: 0.3, mult: 0.5, steal: 1, cd: 6 },
};

const HOLLOW_WEAR = ['#3a2a44', '#2a2230', '#8a4ab8', '#1e1824'];
const ASHEN_WEAR = ['#5a5048', '#3a342e', '#a8402a', '#2a2420'];

export const CREATURES = {
  // ---- The Hollow -----------------------------------------------------------------
  gloomling: {
    name: 'Gloomling', faction: 'hollow', plan: 'humanoid', ai: 'swarm', hp: 0.55, atk: 0.6, speed: 4.4, poise: 1,
    look: { child: 1, skin: '#3a3448', wear: HOLLOW_WEAR, outfit: 'rags', hairStyle: 'spiky', hair: '#1a1420', eyes: '#ffd27a', eyeGlow: 1.6, claws: 1 },
    attacks: ['claw'], drops: [['gloom_dust', 0.8, 1, 2]], xp: 8, marks: [2, 5],
    lore: 'Little shadows that gather where a light has gone out. Alone they are a nuisance; in numbers, a danger.',
  },
  hollowed: {
    name: 'Hollowed', faction: 'hollow', plan: 'humanoid', ai: 'melee', hp: 1, atk: 1, speed: 3.4, poise: 3, weapon: 'sword', elem: 'volt',
    look: { skin: '#8a8496', wear: HOLLOW_WEAR, outfit: 'armor', hat: 'helmet', eyes: '#c77dff', eyeGlow: 1.8 },
    attacks: ['swing', 'heavy'], drops: [['hollow_shard', 0.6, 1, 1], ['gloom_dust', 0.5, 1, 2]], xp: 16, marks: [4, 9],
    lore: 'Soldiers, farmers and pilgrims who walked too long in the dark and forgot their own names. Their armour is the last thing they remember.',
  },
  hollow_archer: {
    name: 'Hollowed Archer', faction: 'hollow', plan: 'humanoid', ai: 'ranged', hp: 0.8, atk: 0.9, speed: 3.4, poise: 2, weapon: 'bow',
    look: { skin: '#8a8496', wear: HOLLOW_WEAR, outfit: 'tunic', hat: 'hood', eyes: '#c77dff', eyeGlow: 1.8 },
    attacks: ['arrow'], drops: [['hollow_shard', 0.5, 1, 1]], xp: 15, marks: [4, 8],
    lore: 'They still remember how to draw a bow. They do not remember why.',
  },
  hollow_knight: {
    name: 'Hollow Knight', faction: 'hollow', plan: 'humanoid', ai: 'brute', elite: 1, hp: 4, atk: 1.5, speed: 3.2, poise: 8, weapon: 'greatsword', scale: 1.25, elem: 'volt',
    look: { skin: '#6a6476', wear: HOLLOW_WEAR, outfit: 'armor', hat: 'helmet', cloak: '#2a1e34', eyes: '#c77dff', eyeGlow: 2 },
    attacks: ['swing', 'heavy', 'spin', 'charge'], drops: [['hollow_shard', 1, 2, 4], ['relic', 0.35]], xp: 70, marks: [20, 40],
    lore: 'Knights of the old kingdoms, armoured in black glass. Their oaths now bind them to the Hollow King.',
  },
  wraith: {
    name: 'Wraith', faction: 'hollow', plan: 'floater', ai: 'caster', hp: 0.8, atk: 1, speed: 3.6, poise: 2, elem: 'volt', fly: 1,
    look: { color: '#3a2e4a', hood: '#241a30', eyes: '#d8a8ff', eyeGlow: 2, claws: '#8a4ab8', tail: '#1a1424' },
    attacks: ['bolt', 'wail'], res: { phys: 0.3 }, drops: [['spirit_essence', 0.5, 1, 1], ['volt_core', 0.08, 1, 1]], xp: 20, marks: [5, 10],
    lore: 'What remains when the Hollow has finished with a soul: hunger, cold, and a voice that is not quite a voice.',
  },
  hollow_beast: {
    name: 'Hollow Beast', faction: 'hollow', plan: 'quadruped', ai: 'melee', hp: 1.4, atk: 1.2, speed: 6, poise: 4, elem: 'volt',
    look: { head: 'wolf', color: '#2a2232', belly: '#4a3a5a', len: 1.5, h: 1.0, tail: 'bushy', eyes: '#c77dff', eyeGlow: 2, spikes: '#8a4ab8' },
    attacks: ['bite', 'pounce'], drops: [['hollow_shard', 0.6, 1, 2], ['fang', 0.4, 1, 1]], xp: 24, marks: [5, 10],
    lore: 'Wolves and hounds the Hollow has hollowed. Their howl makes lanterns gutter.',
  },
  // ---- The Ashen Hand ---------------------------------------------------------------
  bandit: {
    name: 'Ashen Cutthroat', faction: 'ashen', plan: 'humanoid', ai: 'skirmisher', hp: 0.9, atk: 1, speed: 4.4, poise: 2, weapon: 'daggers', human: 1,
    look: { wear: ASHEN_WEAR, outfit: 'tunic', hat: 'hood', hairStyle: 'short' },
    attacks: ['swing', { use: 'claw', mult: 0.7 }], drops: [['bandit_insignia', 0.6, 1, 1], ['potion', 0.08, 1, 1]], xp: 14, marks: [8, 16],
    lore: 'The Ashen Hand recruits from the desperate and the greedy. These are the desperate ones.',
  },
  bandit_archer: {
    name: 'Ashen Bowman', faction: 'ashen', plan: 'humanoid', ai: 'ranged', hp: 0.75, atk: 0.9, speed: 4, poise: 2, weapon: 'bow', human: 1,
    look: { wear: ASHEN_WEAR, outfit: 'tunic', hat: 'hood' },
    attacks: ['arrow'], drops: [['bandit_insignia', 0.5, 1, 1]], xp: 13, marks: [8, 14],
  },
  bandit_brute: {
    name: 'Ashen Brute', faction: 'ashen', plan: 'humanoid', ai: 'brute', hp: 2.2, atk: 1.3, speed: 3.4, poise: 6, weapon: 'club', scale: 1.15, build: 1.3, human: 1,
    look: { wear: ASHEN_WEAR, outfit: 'rags', hairStyle: 'bald', beard: 1 },
    attacks: ['swing', 'heavy', 'stomp'], drops: [['bandit_insignia', 1, 1, 2], ['potion', 0.15, 1, 1]], xp: 30, marks: [15, 30],
  },
  cinder_adept: {
    name: 'Cinder Adept', faction: 'ashen', plan: 'humanoid', ai: 'caster', hp: 0.85, atk: 1.1, speed: 3.6, poise: 2, weapon: 'staff', elem: 'ember', human: 1,
    look: { wear: ['#5a2a1a', '#3a2a22', '#ff7a3a', '#2a2018'], outfit: 'robe', hat: 'hood' },
    attacks: ['bolt', 'rain'], drops: [['bandit_insignia', 0.6, 1, 1], ['ember_core', 0.1, 1, 1]], xp: 20, marks: [10, 20],
    lore: 'Ashen Hand fire-casters who learned their art from things that should not teach.',
  },
  // ---- Wildlife -------------------------------------------------------------------------
  boar: {
    name: 'Wild Boar', faction: 'wild', plan: 'quadruped', ai: 'neutral', hp: 0.9, atk: 0.8, speed: 6, poise: 3,
    look: { head: 'boar', color: '#5a4030', belly: '#7a5a42', len: 1.1, h: 0.75, tail: 'short' },
    attacks: ['charge', 'bite'], drops: [['raw_meat', 1, 1, 2], ['beast_hide', 0.5, 1, 1]], xp: 6, marks: [0, 0],
  },
  deer: {
    name: 'Red Deer', faction: 'wild', plan: 'quadruped', ai: 'passive', hp: 0.5, atk: 0, speed: 8, poise: 1,
    look: { head: 'deer', color: '#9a6a3a', belly: '#d8c8a8', len: 1.2, h: 1.1, tail: 'short', hoof: '#2a2018' },
    attacks: [], drops: [['raw_meat', 1, 1, 2], ['beast_hide', 0.6, 1, 1]], xp: 3, marks: [0, 0],
  },
  wolf: {
    name: 'Grey Wolf', faction: 'wild', plan: 'quadruped', ai: 'pack', hp: 0.8, atk: 0.9, speed: 7, poise: 2,
    look: { head: 'wolf', color: '#6a6a70', belly: '#a8a8ae', len: 1.2, h: 0.8, tail: 'bushy', eyes: '#e8c040' },
    attacks: ['bite', 'pounce'], drops: [['fang', 0.6, 1, 1], ['beast_hide', 0.6, 1, 1]], xp: 10, marks: [0, 0],
  },
  bear: {
    name: 'Brown Bear', faction: 'wild', plan: 'quadruped', ai: 'neutral', hp: 2.6, atk: 1.4, speed: 5.5, poise: 7, scale: 1,
    look: { head: 'bear', color: '#4a3424', belly: '#6a4a32', len: 1.6, h: 1.15, girth: 1.4, tail: 'short' },
    attacks: ['bite', 'slam'], drops: [['raw_meat', 1, 2, 3], ['beast_hide', 1, 1, 2], ['honey', 0.4, 1, 1]], xp: 28, marks: [0, 0],
  },
  tiger: {
    name: 'Jungle Tiger', faction: 'wild', plan: 'quadruped', ai: 'melee', hp: 1.6, atk: 1.3, speed: 8, poise: 4,
    look: { head: 'cat', color: '#d8782a', belly: '#f0e8d8', len: 1.6, h: 0.95, tail: 'long', eyes: '#e8d040' },
    attacks: ['bite', 'pounce'], drops: [['fang', 0.8, 1, 2], ['beast_hide', 0.8, 1, 1]], xp: 26, marks: [0, 0],
  },
  frost_wolf: {
    name: 'Rime Wolf', faction: 'wild', plan: 'quadruped', ai: 'pack', hp: 1, atk: 1, speed: 7.5, poise: 3, elem: 'frost',
    look: { head: 'wolf', color: '#d8e4ec', belly: '#f4f8fc', len: 1.3, h: 0.9, tail: 'bushy', eyes: '#8ad0ff', eyeGlow: 1 },
    attacks: ['bite', 'pounce', { use: 'breath', range: 6, mult: 0.25, cd: 10 }], drops: [['fang', 0.6, 1, 1], ['frost_core', 0.08, 1, 1]], xp: 14, marks: [0, 0],
  },
  // ---- The Vale and Aldmark ---------------------------------------------------------
  boggart: {
    name: 'Boggart', faction: 'wild', plan: 'humanoid', ai: 'skirmisher', hp: 0.7, atk: 0.8, speed: 4.6, poise: 1, elem: 'tide',
    look: { child: 1, scale: 1.05, skin: '#6a7a4a', wear: ['#4a5a3a', '#3a3a2a', '#8a6a3a', '#2a2a1a'], outfit: 'rags', hairStyle: 'spiky', hair: '#3a4a2a', eyes: '#f0e060', eyeGlow: 0.6, claws: 1, tusks: 1 },
    attacks: ['claw', { use: 'spit', proj: 'glob' }], drops: [['mushroom', 0.5, 1, 2], ['herbs', 0.4, 1, 1]], xp: 9, marks: [1, 4],
    lore: 'Fen-dwelling tricksters of Vale folklore who curdle milk, tangle nets and, lately, bite.',
  },
  wisp: {
    name: "Will-o'-Wisp", faction: 'wild', plan: 'floater', ai: 'caster', hp: 0.5, atk: 0.9, speed: 4, poise: 1, elem: 'gale', fly: 1,
    look: { form: 'wisp', color: '#a8f0d0', size: 0.8 },
    attacks: [{ use: 'bolt', proj: 'wisp' }], res: { phys: 0.5, gale: 1 }, drops: [['spirit_essence', 0.4, 1, 1], ['gale_core', 0.1, 1, 1]], xp: 12, marks: [2, 6],
    lore: 'Pale lights over the marshes that lead travellers astray. The Fen folk say to walk the other way.',
  },
  barghest: {
    name: 'Barghest', faction: 'hollow', plan: 'quadruped', ai: 'melee', elite: 1, hp: 3.5, atk: 1.4, speed: 7.5, poise: 6, elem: 'ember',
    look: { head: 'wolf', color: '#1e1a1c', belly: '#2e2a2c', len: 1.7, h: 1.25, tail: 'bushy', eyes: '#ff8a3a', eyeGlow: 2.4 },
    attacks: ['bite', 'pounce', { use: 'breath', range: 7, cd: 9 }], drops: [['fang', 1, 2, 3], ['ember_core', 0.3, 1, 1], ['relic', 0.3]], xp: 60, marks: [10, 25],
    lore: 'A great black hound with eyes like coals, said to walk before a death. Since Lanternfall, they walk before many.',
  },
  redcap: {
    name: 'Redcap', faction: 'wild', plan: 'humanoid', ai: 'skirmisher', hp: 0.9, atk: 1.15, speed: 5.2, poise: 2,
    look: { child: 1, scale: 1.1, skin: '#a8a090', wear: ['#5a4a3a', '#3a3028', '#8a2a1a', '#4a4a4a'], outfit: 'rags', hat: { kind: 'hood', color: '#b8201a' }, claws: 1, tusks: 1, eyes: '#ff4a2a', eyeGlow: 1 },
    attacks: ['claw', { use: 'pounce', mult: 1.1 }], drops: [['iron_ore', 0.4, 1, 1], ['fang', 0.3, 1, 1]], xp: 14, marks: [3, 8],
    lore: 'Goblins of the border ruins who dye their caps in what they kill. Their iron boots should make them slow. They do not.',
  },
  gargoyle: {
    name: 'Gargoyle', faction: 'wild', plan: 'humanoid', ai: 'brute', hp: 2.4, atk: 1.3, speed: 3.6, poise: 8, scale: 1.15, build: 1.3,
    look: { skin: '#8a8a86', wear: ['#7a7a76', '#6a6a66', '#5a5a56', '#5a5a56'], outfit: 'rags', hairStyle: 'bald', horns: 1, hornColor: '#6a6a66', claws: 1, wingsBack: '#7a7a76', eyes: '#f0c040', eyeGlow: 1.2 },
    attacks: ['heavy', 'slam', { use: 'swoop', mult: 1.1 }], res: { phys: 0.4 }, drops: [['iron_ore', 0.8, 1, 2], ['silver_ore', 0.2, 1, 1]], xp: 32, marks: [6, 14],
    lore: 'Chapel waterspouts carved as guardians. Something has woken them, and they have forgotten whom they guard.',
  },
  // ---- Suvarna ------------------------------------------------------------------------
  rakshasa: {
    name: 'Rakshasa', faction: 'wild', plan: 'humanoid', ai: 'skirmisher', hp: 1.3, atk: 1.2, speed: 5, poise: 4, weapon: 'claws', elem: 'ember',
    look: { skin: '#5a6a3a', wear: ['#6a2a4a', '#3a2a2a', '#d8b440', '#2a2018'], outfit: 'wrap', hairStyle: 'long', hair: '#1a1a1a', horns: 1, tusks: 1, claws: 1, eyes: '#f0d040', eyeGlow: 1.2 },
    attacks: ['claw', 'pounce', { use: 'bolt', proj: 'fire' }], drops: [['fang', 0.5, 1, 1], ['spices', 0.3, 1, 1], ['ember_core', 0.08, 1, 1]], xp: 22, marks: [6, 12],
    lore: 'Shape-shifting night-stalkers of Suvarna tales, fanged and clever. The jungle ruins are thick with them since the Lotus beacon fell dark.',
  },
  vetala: {
    name: 'Vetala', faction: 'hollow', plan: 'floater', ai: 'caster', hp: 0.9, atk: 1.1, speed: 4, poise: 2, elem: 'volt', fly: 1,
    look: { color: '#4a4a3a', face: '#8a8a6a', hood: '#2a2a1a', eyes: '#f0f080', eyeGlow: 2, claws: '#3a3a2a' },
    attacks: ['bolt', 'wail'], res: { phys: 0.3 }, drops: [['spirit_essence', 0.6, 1, 1], ['bone', 0.5, 1, 2]], xp: 20, marks: [5, 10],
    lore: 'Restless spirits that haunt cremation grounds and old banyan trees, telling riddles to the living. Answer wrong at your peril.',
  },
  cobra: {
    name: 'King Cobra', faction: 'wild', plan: 'serpent', ai: 'melee', hp: 1.1, atk: 1.2, speed: 4, poise: 3, elem: 'tide',
    look: { len: 4.2, r: 0.2, segs: 8, color: '#3a4a2a', belly: '#c8b870', hood: '#4a5a2a' },
    attacks: ['strike', 'spit'], drops: [['scale', 0.5, 1, 1], ['fang', 0.3, 1, 1]], xp: 16, marks: [0, 0],
  },
  // ---- Saltreach ----------------------------------------------------------------------
  harpy: {
    name: 'Harpy', faction: 'wild', plan: 'flyer', ai: 'flyer', hp: 0.9, atk: 1, speed: 6, poise: 2, fly: 1, elem: 'gale',
    look: { head: 'human', face: '#c8a07a', hair: '#2a1a14', color: '#7a5a3a', wing: '#5a4a3a', tip: '#3a2a1a', span: 2.2 },
    attacks: ['swoop', { use: 'claw', range: 2.2 }], drops: [['feather', 0.8, 1, 2]], xp: 15, marks: [3, 8],
    lore: 'Shrieking bird-women of the sea cliffs who snatch fish from nets and hats from heads, and lately worse.',
  },
  cyclops: {
    name: 'Cyclops', faction: 'wild', plan: 'humanoid', ai: 'brute', elite: 1, hp: 6, atk: 1.7, speed: 3.6, poise: 12, scale: 2.2, build: 1.4, weapon: 'club',
    look: { skin: '#c8a07a', wear: ['#8a7a5a', '#6a5a3a', '#5a4a2a', '#4a3a2a'], outfit: 'rags', hairStyle: 'short', hair: '#3a2a1a', eye1: 1, eyes: '#f0f0d0', beard: 1 },
    attacks: ['heavy', 'stomp', { use: 'proj', kind: 'proj', pose: 'throw', range: 30, min: 8, dur: 1.6, hit: 1.0, mult: 1.6, proj: 'boulder', speed: 18, cd: 6, telegraph: 1 }], drops: [['horn', 0.4, 1, 1], ['silver_ore', 0.5, 1, 2], ['relic', 0.5]], xp: 110, marks: [30, 60],
    lore: 'One-eyed giants who herd goats on the high islands and do not like visitors. They throw rocks with frightening accuracy.',
  },
  bone_hoplite: {
    name: 'Bone Hoplite', faction: 'hollow', plan: 'humanoid', ai: 'melee', hp: 1.1, atk: 1, speed: 3.4, poise: 5, weapon: 'spear', shield: 1,
    look: { skin: '#e0d8c0', wear: ['#a88a4a', '#d8d0b8', '#a8402a', '#8a7a5a'], outfit: 'armor', hat: 'helmet', eyes: '#c77dff', eyeGlow: 1.6, build: 0.8 },
    attacks: ['thrust', { use: 'charge', range: 10, mult: 1.2 }], res: { phys: 0.2 }, drops: [['bone', 0.8, 1, 2]], xp: 18, marks: [4, 9],
    lore: 'Soldiers of a war so old no one remembers its cause, raised from their tombs by the Hollow. They still hold the line.',
  },
  sea_serpent: {
    name: 'Sea Serpent', faction: 'wild', plan: 'serpent', ai: 'melee', hp: 2.4, atk: 1.3, speed: 5, poise: 6, elem: 'tide', swim: 1,
    look: { len: 7, r: 0.4, segs: 10, color: '#2a5a6a', belly: '#9ad0c8', fins: '#3a8a9a', eyes: '#f0d040' },
    attacks: ['strike', 'spit'], drops: [['scale', 1, 1, 3], ['tide_core', 0.2, 1, 1]], xp: 40, marks: [0, 0],
  },
  // ---- Velesk -------------------------------------------------------------------------
  rusalka: {
    name: 'Rusalka', faction: 'wild', plan: 'floater', ai: 'caster', hp: 0.9, atk: 1.1, speed: 3.8, poise: 2, elem: 'tide', fly: 1,
    look: { color: '#7aa8a0', face: '#c8e0d8', hood: '#3a5a4a', eyes: '#e0fff8', eyeGlow: 1.6, tail: '#4a7a6a' },
    attacks: [{ use: 'bolt', proj: 'glob' }, 'wail'], drops: [['spirit_essence', 0.5, 1, 1], ['tide_core', 0.1, 1, 1]], xp: 20, marks: [4, 9],
    lore: 'Pale water-maidens of the Velesk lakes, who sing on moonlit nights. Their song is lovely; listening to the end is not advised.',
  },
  kikimora: {
    name: 'Kikimora', faction: 'wild', plan: 'humanoid', ai: 'skirmisher', hp: 0.8, atk: 1, speed: 5, poise: 2,
    look: { child: 1, scale: 1.1, skin: '#7a8a6a', wear: ['#4a4a3a', '#3a3a2a', '#6a5a4a', '#2a2a1a'], outfit: 'rags', hairStyle: 'long', hair: '#2a3a2a', claws: 1, eyes: '#f0f080', eyeGlow: 0.8, beakFace: 1 },
    attacks: ['claw', { use: 'spit', proj: 'glob', elem: 0 }], drops: [['herbs', 0.5, 1, 2], ['berries', 0.4, 1, 2]], xp: 12, marks: [2, 6],
    lore: 'Marsh-hags who spin at night and tangle the threads of anyone who wrongs them. Leave them a bowl of porridge and they may leave you be.',
  },
  leshy_sprout: {
    name: 'Bark Warden', faction: 'wild', plan: 'humanoid', ai: 'brute', hp: 2.2, atk: 1.2, speed: 3.2, poise: 7, scale: 1.3, elem: 'gale',
    look: { skin: '#6a5a3a', wear: ['#4a5a2a', '#5a4a2a', '#3a6a2a', '#4a3a1a'], outfit: 'rags', hairStyle: 'spiky', hair: '#4a7a2a', antlers: '#8a7a5a', claws: 1, eyes: '#a8ff80', eyeGlow: 1.4 },
    attacks: ['heavy', 'stomp', { use: 'volley', proj: 'leaf' }], res: { gale: 0.5 }, drops: [['mushroom', 0.6, 1, 2], ['gale_core', 0.15, 1, 1]], xp: 30, marks: [5, 12],
    lore: 'Lesser servants of the forest guardians, half tree and half shepherd. They are angry, and the forest is angry with them.',
  },
  // ---- Skaldheim ------------------------------------------------------------------------
  draugr: {
    name: 'Draugr', faction: 'hollow', plan: 'humanoid', ai: 'melee', hp: 1.3, atk: 1.15, speed: 3.4, poise: 5, weapon: 'greataxe', elem: 'frost',
    look: { skin: '#8a9aa8', wear: ['#4a5058', '#3a3e44', '#6a7a8a', '#2a2e34'], outfit: 'armor', hat: 'helmet', beard: 1, beardColor: '#c8d0d8', eyes: '#8ad0ff', eyeGlow: 2 },
    attacks: ['swing', 'heavy', { use: 'breath', range: 6, mult: 0.25, cd: 12 }], drops: [['bone', 0.6, 1, 2], ['frost_core', 0.08, 1, 1], ['silver_ore', 0.2, 1, 1]], xp: 24, marks: [6, 14],
    lore: 'The barrow-dead of Skaldheim, who guard their grave-goods jealously. The Hollow has made them restless; the cold has made them strong.',
  },
  troll: {
    name: 'Mountain Troll', faction: 'wild', plan: 'humanoid', ai: 'brute', elite: 1, hp: 5.5, atk: 1.6, speed: 3.8, poise: 12, scale: 2, build: 1.5, weapon: 'club', regen: 0.01,
    look: { skin: '#7a8a7a', wear: ['#5a5a4a', '#4a4a3a', '#6a6a5a', '#3a3a2a'], outfit: 'rags', hairStyle: 'spiky', hair: '#4a5a4a', tusks: 1, eyes: '#f0d080' },
    attacks: ['heavy', 'stomp', 'slam'], res: { ember: -0.3 }, drops: [['horn', 0.4, 1, 1], ['iron_ore', 1, 2, 3], ['relic', 0.5]], xp: 120, marks: [25, 50],
    lore: 'Mossy giants of the passes who heal almost any wound. Almost: fire still frightens them.',
  },
  // ---- Qadir --------------------------------------------------------------------------
  ghoul: {
    name: 'Ghoul', faction: 'hollow', plan: 'humanoid', ai: 'skirmisher', hp: 1, atk: 1.15, speed: 5.2, poise: 3,
    look: { skin: '#9a9080', wear: ['#7a6a5a', '#5a4a3a', '#a89a7a', '#3a2a1a'], outfit: 'rags', hat: 'wrap', claws: 1, eyes: '#f0e0a0', eyeGlow: 1.2, build: 0.8 },
    attacks: ['claw', 'pounce'], drops: [['bone', 0.6, 1, 2], ['dates', 0.2, 1, 1]], xp: 20, marks: [4, 10],
    lore: 'Desert grave-robbers of caravan stories who wear the faces of travellers. The caravans now travel in larger groups.',
  },
  dune_scorpion: {
    name: 'Dune Scorpion', faction: 'wild', plan: 'quadruped', ai: 'melee', hp: 1.3, atk: 1.2, speed: 5, poise: 5, elem: 'ember',
    look: { head: 'bear', color: '#a8783a', belly: '#c89a5a', len: 1.3, h: 0.55, girth: 2.2, tail: 'snake', legColor: '#8a5a2a' },
    attacks: ['bite', 'sting'], drops: [['scale', 0.4, 1, 1], ['ember_core', 0.06, 1, 1]], xp: 18, marks: [0, 0],
  },
  manticore: {
    name: 'Manticore', faction: 'wild', plan: 'quadruped', ai: 'melee', elite: 1, hp: 5, atk: 1.6, speed: 7, poise: 9, elem: 'ember',
    look: { head: 'human', face: '#c89a6a', color: '#c8883a', belly: '#e8c890', mane: '#8a4a1a', len: 2, h: 1.4, tail: 'snake', eyes: '#f0d040', eyeGlow: 1 },
    attacks: ['bite', 'pounce', 'sting', { use: 'volley', proj: 'spike', elem: 0 }], drops: [['horn', 0.5, 1, 1], ['ember_core', 0.4, 1, 1], ['relic', 0.5]], xp: 120, marks: [30, 60],
    lore: 'A lion with a man\'s face and a tail of poisoned spines, from the oldest caravan tales. Some say it can speak. None who heard it did so twice.',
  },
  roc: {
    name: 'Roc', faction: 'wild', plan: 'flyer', ai: 'flyer', elite: 1, hp: 4.5, atk: 1.5, speed: 9, poise: 8, fly: 1, elem: 'gale', scale: 2.2,
    look: { head: 'bird', color: '#8a5a2a', wing: '#6a4a2a', tip: '#e8d8c0', span: 5 },
    attacks: ['swoop', { use: 'rain', proj: 'feather', mult: 0.8 }], drops: [['feather', 1, 3, 5], ['gale_core', 0.4, 1, 1], ['relic', 0.4]], xp: 110, marks: [20, 40],
    lore: 'A bird so vast its shadow is mistaken for a cloud. Rocs nest on the mesas and carry off camels, and occasionally merchants.',
  },
  sand_wyrm: {
    name: 'Sand Wyrm', faction: 'wild', plan: 'serpent', ai: 'melee', hp: 2.4, atk: 1.4, speed: 5, poise: 7, elem: 'ember',
    look: { len: 7, r: 0.5, segs: 10, color: '#c8a060', belly: '#e8d0a0', bands: '#8a6a3a', eyes: '#ff6a2a' },
    attacks: ['strike', 'burrow'], drops: [['scale', 1, 2, 3], ['ember_core', 0.2, 1, 1]], xp: 44, marks: [0, 0],
  },
  // ---- Kiyoshu ------------------------------------------------------------------------
  oni: {
    name: 'Oni', faction: 'wild', plan: 'humanoid', ai: 'brute', hp: 2.4, atk: 1.4, speed: 3.8, poise: 8, scale: 1.4, build: 1.4, weapon: 'club', elem: 'volt',
    look: { skin: '#b83a2a', wear: ['#d8b440', '#3a2a2a', '#2a2a2a', '#2a2a2a'], outfit: 'wrap', hairStyle: 'spiky', hair: '#1a1a1a', horns: 1, hornColor: '#e8e0c8', tusks: 1, eyes: '#f0f040', eyeGlow: 1.2 },
    attacks: ['heavy', 'slam', 'swing'], drops: [['horn', 0.4, 1, 1], ['volt_core', 0.12, 1, 1]], xp: 34, marks: [6, 14],
    lore: 'Horned ogres of the mountain passes who carry iron clubs and love sake and wrestling, in that order. Not all are wicked; these ones are.',
  },
  kappa: {
    name: 'Kappa', faction: 'wild', plan: 'humanoid', ai: 'skirmisher', hp: 0.9, atk: 1, speed: 4.6, poise: 3, elem: 'tide',
    look: { child: 1, scale: 1.15, skin: '#5a8a5a', wear: ['#5a8a5a', '#4a6a4a', '#3a5a3a', '#4a6a4a'], outfit: 'rags', hairStyle: 'bald', shell: '#4a5a3a', beakFace: 1, eyes: '#f0f080' },
    attacks: ['claw', 'spit'], drops: [['fish', 0.5, 1, 1], ['tide_core', 0.08, 1, 1]], xp: 16, marks: [3, 8],
    lore: 'River imps with a water-filled dish on their heads. Bow to one, and its politeness will make it bow back and spill its strength. Bowing has stopped working.',
  },
  yurei: {
    name: 'Yurei', faction: 'hollow', plan: 'floater', ai: 'caster', hp: 0.9, atk: 1.2, speed: 3.8, poise: 2, elem: 'frost', fly: 1,
    look: { color: '#e8ecf0', face: '#f0f4f8', hood: '#1a1a24', eyes: '#1a1a24', eyeGlow: 0, tail: '#c8d0d8' },
    attacks: [{ use: 'bolt', proj: 'ice' }, 'wail'], res: { phys: 0.3 }, drops: [['spirit_essence', 0.6, 1, 1], ['frost_core', 0.08, 1, 1]], xp: 22, marks: [5, 10],
    lore: 'Spirits held back from rest by grief or rage. Since the spirits\' beacon went dark, they cannot find their way home.',
  },
  // ---- Orcs, goblins, ogres and kobolds ----------------------------------------------
  orc_raider: {
    name: 'Bloodhorn Raider', faction: 'bloodhorn', plan: 'humanoid', ai: 'melee', hp: 1.25, atk: 1.15, speed: 4.6, poise: 4, weapon: 'greataxe',
    look: { species: 'orc', wear: ['#5a4030', '#3a2e24', '#a8302a', '#2a2018'], outfit: 'rags', hairStyle: 'pony', hair: '#1a1410', cloak: '#6a2a1a' },
    attacks: ['swing', 'heavy', 'charge'], drops: [['tusk', 0.4, 1, 1], ['beast_hide', 0.4, 1, 2], ['iron_ore', 0.3, 1, 1]], xp: 24, marks: [6, 14],
    lore: 'Orcs of the renegade warlord Skarza Bloodhorn, who paint a red horn on their brows and have thrown out the old laws of hospitality.',
  },
  orc_berserker: {
    name: 'Bloodhorn Berserker', faction: 'bloodhorn', plan: 'humanoid', ai: 'brute', hp: 2.2, atk: 1.5, speed: 5, poise: 8, weapon: 'flail', build: 1.2,
    look: { species: 'orc', wear: ['#7a3a2a', '#3a2e24', '#d8b440', '#2a2018'], outfit: 'wrap', shortSleeves: 1, hairStyle: 'spiky', hair: '#2a1a10' },
    attacks: ['swing', 'spin', 'roar', 'charge'], drops: [['tusk', 0.6, 1, 2], ['relic', 0.08]], xp: 45, marks: [10, 22],
    lore: 'Berserkers drink a brew of storm-mushrooms before battle and feel nothing until it is over. Their own clans call this cheating.',
  },
  orc_shaman: {
    name: 'Bloodhorn Stormcaller', faction: 'bloodhorn', plan: 'humanoid', ai: 'caster', hp: 1, atk: 1.2, speed: 3.8, poise: 3, weapon: 'staff', elem: 'volt',
    look: { species: 'orc', fem: 1, wear: ['#4a5a3a', '#3a2e24', '#c77dff', '#2a2018'], outfit: 'robe', hairStyle: 'braids', hair: '#d8d0c0', hat: { kind: 'fur' } },
    attacks: [{ use: 'bolt', proj: 'spark' }, { use: 'rain', count: 4 }, 'roar'], drops: [['volt_core', 0.12, 1, 1], ['herbs', 0.5, 1, 2], ['tusk', 0.3, 1, 1]], xp: 30, marks: [8, 16],
    lore: 'Shamans who sold their prayers to the Storm-Mother for Eclipse gold. The storms still come when called, but they come angrier.',
  },
  goblin: {
    name: 'Goblin Cutthroat', faction: 'bloodhorn', plan: 'humanoid', ai: 'swarm', hp: 0.6, atk: 0.75, speed: 5.4, poise: 1, weapon: 'daggers',
    look: { species: 'goblin', wear: ['#6a5a3a', '#4a3a2a', '#a8402a', '#2a2018'], outfit: 'rags', hairStyle: 'bald' },
    attacks: ['claw', 'steal'], drops: [['cog', 0.3, 1, 1], ['marks_pouch', 0.15, 1, 1]], xp: 9, marks: [3, 9],
    lore: 'Quick, sneaky and very bad at sharing. If a goblin grabs your purse, it is gone for good unless you catch it first.',
  },
  goblin_archer: {
    name: 'Goblin Slinger', faction: 'bloodhorn', plan: 'humanoid', ai: 'ranged', hp: 0.55, atk: 0.8, speed: 5, poise: 1, weapon: 'bow',
    look: { species: 'goblin', wear: ['#5a6a3a', '#4a3a2a', '#d8b440', '#2a2018'], outfit: 'tunic', hat: 'hood' },
    attacks: ['arrow'], drops: [['feather', 0.4, 1, 2], ['cog', 0.2, 1, 1]], xp: 9, marks: [3, 8],
    lore: 'Goblin archers aim for the knees. They say it is because they are short; their victims suspect spite.',
  },
  goblin_bomber: {
    name: 'Goblin Sapper', faction: 'bloodhorn', plan: 'humanoid', ai: 'ranged', hp: 0.6, atk: 1.1, speed: 4.8, poise: 1, elem: 'ember',
    look: { species: 'goblin', wear: ['#7a5a3a', '#4a3a2a', '#ff7a3a', '#2a2018'], outfit: 'apron', hat: 'helmet' },
    attacks: ['bomb'], drops: [['brimstone', 0.5, 1, 2], ['cog', 0.3, 1, 2]], xp: 12, marks: [4, 10],
    lore: 'Goblin sappers were trained by the Brass Concord, or rather, were trained there until the incident with the chandelier.',
  },
  ogre: {
    name: 'Badlands Ogre', faction: 'bloodhorn', plan: 'humanoid', ai: 'brute', elite: 1, hp: 6, atk: 1.7, speed: 3.6, poise: 14, scale: 1.9, build: 1.7, weapon: 'club',
    look: { skin: '#a8946a', wear: ['#6a5a40', '#4a3e2e', '#8a3a2a', '#3a2e22'], outfit: 'rags', hairStyle: 'bald', tusks: 1, eyes: '#d8a020' },
    attacks: ['heavy', 'slam', 'throw', 'stomp'], res: { phys: 0.15 }, drops: [['beast_hide', 1, 2, 3], ['horn', 0.4, 1, 1], ['relic', 0.45]], xp: 130, marks: [25, 55],
    lore: 'Ogres are not evil, merely enormous, hungry and easily bribed. Skarza pays them in cattle.',
  },
  kobold: {
    name: 'Kobold Tunneler', faction: 'kobold', plan: 'humanoid', ai: 'swarm', hp: 0.55, atk: 0.7, speed: 5, poise: 1, weapon: 'spear',
    look: { species: 'kobold', wear: ['#6a5a4a', '#4a3a2e', '#d8b440', '#2a2018'], outfit: 'rags', hairStyle: 'bald', hat: { kind: 'helmet', color: '#8a7a5a' } },
    attacks: ['thrust', 'claw'], drops: [['iron_ore', 0.4, 1, 1], ['kobold_candle', 0.3, 1, 1]], xp: 8, marks: [2, 7],
    lore: 'Kobolds tunnel for ore and shiny things, and wear candles on their helmets so they can see what they are stealing.',
  },
  kobold_trapper: {
    name: 'Kobold Trapmaker', faction: 'kobold', plan: 'humanoid', ai: 'ranged', hp: 0.6, atk: 0.9, speed: 4.6, poise: 1, elem: 'ember',
    look: { species: 'kobold', wear: ['#5a4a6a', '#4a3a2e', '#ff7a3a', '#2a2018'], outfit: 'apron', hairStyle: 'bald' },
    attacks: ['bomb', 'web'], drops: [['brimstone', 0.4, 1, 1], ['cog', 0.3, 1, 1]], xp: 11, marks: [3, 8],
    lore: 'Trapmakers rig the deep roads with blasting powder and net-snares. They are terribly proud of their work and will explain it to you as you dangle.',
  },
  // ---- Giants ------------------------------------------------------------------------
  hill_giant: {
    name: 'Hill Giant', faction: 'giant', plan: 'humanoid', ai: 'brute', elite: 1, hp: 7, atk: 1.8, speed: 3.6, poise: 16, weapon: 'club',
    look: { species: 'giant', wear: ['#7a6a4a', '#5a4a3a', '#a87a3a', '#3a2e22'], outfit: 'tunic', hairStyle: 'long', hair: '#6a4a2a' },
    attacks: ['heavy', 'stomp', 'throw'], drops: [['giant_heart', 0.1, 1, 1], ['horn', 0.5, 1, 1], ['iron_ore', 1, 2, 4], ['relic', 0.5]], xp: 150, marks: [30, 60],
    lore: 'Hill giants herd mammoths and trade wool with Hammerdeep. They only fight when cornered, or bored, or both.',
  },
  frost_giant: {
    name: 'Frost Giant', faction: 'giant', plan: 'humanoid', ai: 'brute', elite: 1, hp: 8, atk: 2, speed: 3.8, poise: 18, weapon: 'greataxe', elem: 'frost',
    look: { species: 'giant', skin: '#a8b8c8', wear: ['#6a7a8a', '#4a5462', '#d8e8f0', '#2a3040'], outfit: 'armor', hairStyle: 'braids', hair: '#e8f0f8', hat: { kind: 'helmet', color: '#8a9aa8' } },
    attacks: ['heavy', 'quake', { use: 'throw', proj: 'ice', elem: 1 }, { use: 'breath', range: 8 }], res: { frost: 0.6, ember: -0.3 }, drops: [['frost_core', 0.6, 1, 2], ['giant_heart', 0.15, 1, 1], ['relic', 0.6]], xp: 180, marks: [35, 70],
    lore: 'The frost giants of Jotun Cairn serve their king, Jarnhald, who has promised them the whole north once the wolf is free.',
  },
  // ---- Dragonkind ----------------------------------------------------------------------
  drake: {
    name: 'Ember Drake', faction: 'dragon', plan: 'quadruped', ai: 'melee', hp: 2.2, atk: 1.4, speed: 6.5, poise: 8, elem: 'ember',
    look: { head: 'wolf', color: '#8a3a1a', belly: '#d8a060', len: 2.0, h: 1.1, tail: 'long', spikes: '#3a1a0a', eyes: '#ffd040', eyeGlow: 1.5 },
    attacks: ['bite', 'tail', { use: 'breath', range: 7, cd: 9 }], res: { ember: 0.5, frost: -0.2 }, drops: [['dragon_scale', 0.5, 1, 2], ['ember_core', 0.3, 1, 1], ['fang', 0.5, 1, 1]], xp: 55, marks: [12, 26],
    lore: 'Wingless cousins of the great dragons, as long as a cart and twice as bad-tempered. They nest in warm stone.',
  },
  wyvern: {
    name: 'Storm Wyvern', faction: 'dragon', plan: 'quadruped', ai: 'flyer', elite: 1, hp: 4.5, atk: 1.6, speed: 9, poise: 12, elem: 'volt', fly: 1,
    look: { head: 'wolf', color: '#3a4a6a', belly: '#a8b0c8', len: 2.6, h: 1.3, tail: 'snake', wings: '#2a3a5a', wingTip: '#c77dff', eyes: '#e0c8ff', eyeGlow: 2, spikes: '#1a2030' },
    attacks: ['bite', 'dive', 'swoop', { use: 'spit', proj: 'spark' }], res: { volt: 0.5 }, drops: [['dragon_scale', 1, 1, 3], ['venom_sac', 0.6, 1, 1], ['volt_core', 0.5, 1, 1], ['relic', 0.5]], xp: 140, marks: [28, 55],
    lore: 'Wyverns ride the thunderheads over Kiyoshu and dive on anything shiny. Their tails carry a venom that numbs for days.',
  },
  dragon_whelp: {
    name: 'Dragon Whelp', faction: 'dragon', plan: 'quadruped', ai: 'skirmisher', hp: 1.1, atk: 1, speed: 6.8, poise: 3, elem: 'ember', fly: 1,
    look: { head: 'wolf', color: '#b85a2a', belly: '#f0c080', len: 1.0, h: 0.55, tail: 'long', wings: '#8a3a1a', wingTip: '#ffb040', eyes: '#ffd040', eyeGlow: 1.2 },
    attacks: ['bite', { use: 'spit', proj: 'fire' }], drops: [['dragon_scale', 0.3, 1, 1], ['ember_core', 0.1, 1, 1]], xp: 22, marks: [6, 12],
    lore: 'Young dragons, no bigger than a hound. They grow out of being adorable within a year and out of being survivable within two.',
  },
  wyrm_zealot: {
    name: 'Wyrmcult Zealot', faction: 'covenant', plan: 'humanoid', ai: 'melee', hp: 1.4, atk: 1.25, speed: 4.4, poise: 5, weapon: 'glaive', elem: 'ember',
    look: { species: 'drakari', wear: ['#5a1a1a', '#2a1a1a', '#d8a23a', '#1a1010'], outfit: 'armor', cloak: '#3a0a0a' },
    attacks: ['thrust', 'heavy', { use: 'breath', range: 5, cd: 10 }], drops: [['eclipse_sigil', 0.3, 1, 1], ['dragon_scale', 0.2, 1, 1], ['relic', 0.08]], xp: 32, marks: [8, 18],
    lore: 'Drakari who believe the Eclipse will return the world to the dragons. Most Drakari think they are an embarrassment.',
  },
  // ---- The restless dead and the necromancers ----------------------------------------------
  skeleton: {
    name: 'Risen Skeleton', faction: 'undead', unholy: 1, plan: 'humanoid', ai: 'melee', hp: 0.8, atk: 0.9, speed: 3.8, poise: 2, weapon: 'sword', shield: 1,
    look: { skin: '#e8e0c8', wear: ['#c8c0a8', '#a8a088', '#6a6a6a', '#8a8270'], outfit: 'rags', hairStyle: 'bald', eyes: '#7affd8', eyeGlow: 2, build: 0.7 },
    attacks: ['swing', 'thrust'], res: { phys: 0.1, frost: 0.3 }, drops: [['bone', 0.8, 1, 2], ['grave_dust', 0.4, 1, 1]], xp: 12, marks: [2, 6],
    lore: 'Bones bound by a necromancer\'s will. Smash the skull and the spell lets go, most of the time.',
  },
  skeleton_archer: {
    name: 'Skeleton Bowman', faction: 'undead', unholy: 1, plan: 'humanoid', ai: 'ranged', hp: 0.7, atk: 0.9, speed: 3.6, poise: 2, weapon: 'bow',
    look: { skin: '#e8e0c8', wear: ['#c8c0a8', '#a8a088', '#6a6a6a', '#8a8270'], outfit: 'rags', hat: 'hood', hairStyle: 'bald', eyes: '#7affd8', eyeGlow: 2, build: 0.7 },
    attacks: ['arrow'], drops: [['bone', 0.8, 1, 2], ['feather', 0.3, 1, 1]], xp: 12, marks: [2, 6],
    lore: 'Its aim is no worse for lacking eyes. Nobody knows how.',
  },
  necromancer: {
    name: 'Covenant Necromancer', faction: 'covenant', plan: 'humanoid', ai: 'caster', hp: 1.1, atk: 1.25, speed: 3.6, poise: 3, weapon: 'scythe', elem: 'shadow',
    look: { wear: ['#2a1a2a', '#1a141a', '#7affd8', '#14101a'], outfit: 'robe', hat: 'hood', cloak: '#1a101a', eyes: '#7affd8', eyeGlow: 1.2 },
    attacks: ['drain', 'raise', { use: 'volley', proj: 'orb', count: 3 }], drops: [['grave_dust', 0.8, 1, 2], ['eclipse_sigil', 0.4, 1, 1], ['tome_page', 0.15, 1, 1], ['relic', 0.12]], xp: 40, marks: [10, 22],
    lore: 'Expelled from the Arcanum for opening the locked door, now well paid by the Covenant to raise armies that never tire, eat or desert.',
  },
  banshee: {
    name: 'Banshee', faction: 'undead', unholy: 1, plan: 'floater', ai: 'caster', hp: 1, atk: 1.3, speed: 4.2, poise: 2, elem: 'frost', fly: 1,
    look: { color: '#c8d8e8', face: '#e8f0f8', hood: '#3a4a5a', eyes: '#a8e4ff', eyeGlow: 2, tail: '#8a9aa8', size: 1.1 },
    attacks: ['wail', { use: 'bolt', proj: 'ice' }, 'blink'], res: { phys: 0.35 }, drops: [['ectoplasm', 0.7, 1, 2], ['frost_core', 0.1, 1, 1]], xp: 28, marks: [6, 12],
    lore: 'A keening spirit of the moors. Folk say if you hear one at night, someone you know will not see morning. Folk say a lot of things.',
  },
  phantom: {
    name: 'Phantom Knight', faction: 'undead', unholy: 1, plan: 'humanoid', ai: 'melee', hp: 1.6, atk: 1.3, speed: 4.4, poise: 6, weapon: 'greatsword', elem: 'shadow',
    look: { skin: '#8ad0c8', wear: ['#4a8a8a', '#2a5a5a', '#a8fff0', '#1a3a3a'], outfit: 'armor', hat: 'helmet', cloak: '#2a6a6a', eyes: '#d8fff8', eyeGlow: 2.5 },
    attacks: ['swing', 'heavy', 'blink'], res: { phys: 0.4, shadow: 0.5 }, drops: [['ectoplasm', 0.8, 1, 2], ['silver_ore', 0.3, 1, 1], ['relic', 0.15]], xp: 48, marks: [12, 24],
    lore: 'Knights who swore oaths they could not keep in life, keeping them in death instead. Silver hurts them; so do their memories.',
  },
  poltergeist: {
    name: 'Poltergeist', faction: 'undead', unholy: 1, plan: 'floater', ai: 'skirmisher', hp: 0.6, atk: 0.9, speed: 5.5, poise: 1, fly: 1, elem: 'gale',
    look: { form: 'wisp', color: '#c8b8ff', glow: 1.4, size: 0.7 },
    attacks: [{ use: 'bolt', proj: 'orb' }, 'blink'], res: { phys: 0.5 }, drops: [['ectoplasm', 0.5, 1, 1]], xp: 14, marks: [3, 7],
    lore: 'A noisy little ghost that throws things. It is mostly harmless, except for the things it throws.',
  },
  // ---- Vampires --------------------------------------------------------------------------
  vampire_thrall: {
    name: 'Crimson Thrall', faction: 'crimson', plan: 'humanoid', ai: 'skirmisher', hp: 1, atk: 1.1, speed: 5.4, poise: 3,
    look: { skin: '#c8b8c0', wear: ['#5a2a34', '#2a1a20', '#a8203a', '#1a1014'], outfit: 'rags', hairStyle: 'long', hair: '#2a1a20', eyes: '#d02a3a', eyeGlow: 1.5, claws: 1 },
    attacks: ['claw', 'pounce'], drops: [['crimson_ash', 0.5, 1, 1], ['bone', 0.3, 1, 1]], xp: 20, marks: [5, 11],
    lore: 'Villagers the Count has fed upon too often. They are not dead yet; a blessing at a Dawnfaith chapel can still bring them back.',
  },
  vampire: {
    name: 'Nightborn Duelist', faction: 'crimson', unholy: 1, plan: 'humanoid', ai: 'skirmisher', elite: 1, hp: 3.6, atk: 1.6, speed: 6, poise: 9, weapon: 'katana', elem: 'shadow',
    look: { species: 'nightborn', wear: ['#2a1a2a', '#1a1018', '#a8203a', '#0e0a0e'], outfit: 'coat', hairStyle: 'long', hair: '#e8e4e8', cloak: '#5a0a1a' },
    attacks: ['swing', 'blink', 'drain', { use: 'summon', what: 'bat_swarm', count: 2 }], res: { shadow: 0.5, light: -0.4 }, regen: 0.006, drops: [['crimson_ash', 1, 1, 2], ['silver_ore', 0.3, 1, 1], ['relic', 0.55, 'nightblood']], xp: 150, marks: [35, 70],
    lore: 'Oathbreaker Nightborn of the Count\'s inner circle. They duel for sport, feed for pleasure, and recover from wounds that would kill a horse.',
  },
  bat_swarm: {
    name: 'Bat Swarm', faction: 'crimson', plan: 'flyer', ai: 'skirmisher', hp: 0.35, atk: 0.6, speed: 7, poise: 0.5, fly: 1, scale: 0.5,
    look: { head: 'bat', color: '#2a2024', wing: '#3a2a30', span: 0.8, eyes: '#ff3a3a', eyeGlow: 1 },
    attacks: ['bite', 'swoop'], drops: [['bat_wing', 0.6, 1, 2]], xp: 5, marks: [1, 3],
    lore: 'Where the Count goes, the bats go too. They are very bad for picnics.',
  },
  // ---- Fiends of the Rift ----------------------------------------------------------------
  imp: {
    name: 'Rift Imp', faction: 'infernal', unholy: 1, plan: 'flyer', ai: 'caster', hp: 0.6, atk: 0.9, speed: 6, poise: 1, fly: 1, elem: 'ember',
    look: { head: 'bat', color: '#a83a2a', wing: '#5a1a1a', tip: '#ff7a3a', span: 1.0, eyes: '#ffd040', eyeGlow: 2 },
    attacks: [{ use: 'bolt', proj: 'fire' }, 'swoop'], res: { ember: 0.5, light: -0.5 }, drops: [['brimstone', 0.6, 1, 1], ['fiend_horn', 0.15, 1, 1]], xp: 14, marks: [3, 8],
    lore: 'Little winged fiends who giggle while they set things on fire. They are the Rift Host\'s scouts, and its worst-kept secret.',
  },
  hellhound: {
    name: 'Cinder Hound', faction: 'infernal', unholy: 1, plan: 'quadruped', ai: 'pack', hp: 1.3, atk: 1.2, speed: 7.8, poise: 4, elem: 'ember',
    look: { head: 'wolf', color: '#2a1410', belly: '#5a2a1a', len: 1.5, h: 0.9, tail: 'long', eyes: '#ff6a1a', eyeGlow: 2.5, spikes: '#ff6a1a', mane: '#3a1a10' },
    attacks: ['bite', 'pounce', { use: 'breath', range: 5, cd: 8 }], res: { ember: 0.6, light: -0.5 }, drops: [['brimstone', 0.7, 1, 2], ['fang', 0.4, 1, 1], ['ember_core', 0.1, 1, 1]], xp: 26, marks: [6, 12],
    lore: 'Hounds of the Pale Below whose breath leaves footprints of ash. They hunt in threes, and the third one is always behind you.',
  },
  fiend: {
    name: 'Rift Brute', faction: 'infernal', unholy: 1, plan: 'humanoid', ai: 'brute', elite: 1, hp: 5.2, atk: 1.8, speed: 4.2, poise: 14, scale: 1.7, build: 1.6, weapon: 'greataxe', elem: 'ember',
    look: { species: 'fiend', skin: '#7a2a2a', wear: ['#2a1414', '#1a0e0e', '#ff7a3a', '#140a0a'], outfit: 'wrap', shortSleeves: 1, hairStyle: 'bald', claws: 1 },
    attacks: ['heavy', 'slam', 'charge', 'roar'], res: { ember: 0.5, light: -0.4 }, drops: [['fiend_horn', 1, 1, 2], ['brimstone', 1, 2, 3], ['relic', 0.5]], xp: 140, marks: [30, 60],
    lore: 'The foot soldiers of the Rift Host: horned, hulking and hungry. They had never seen the sun before, and they hate it.',
  },
  rift_stalker: {
    name: 'Rift Stalker', faction: 'infernal', unholy: 1, plan: 'humanoid', ai: 'skirmisher', hp: 1.2, atk: 1.4, speed: 6.2, poise: 3, weapon: 'claws', elem: 'shadow',
    look: { species: 'fiend', skin: '#3a2a4a', wear: ['#1a1424', '#0e0a14', '#b45cff', '#0a0810'], outfit: 'rags', hairStyle: 'bald', eyes: '#d8a8ff', eyeGlow: 2 },
    attacks: ['claw', 'blink', 'smoke'], res: { shadow: 0.5, light: -0.5 }, drops: [['fiend_horn', 0.4, 1, 1], ['gloom_dust', 0.6, 1, 2]], xp: 34, marks: [8, 16],
    lore: 'Shadow-fiends that step between the dark places. If your lantern gutters, look behind you.',
  },
  // ---- The Eclipse Covenant and rogue thieves ---------------------------------------
  cultist: {
    name: 'Eclipse Acolyte', faction: 'covenant', plan: 'humanoid', ai: 'caster', hp: 0.9, atk: 1.1, speed: 4, poise: 2, weapon: 'staff', elem: 'shadow',
    look: { wear: ['#3a1a2e', '#2a1422', '#d8a23a', '#1a0e14'], outfit: 'robe', hat: 'hood', cloak: '#2a0e1e' },
    attacks: ['drain', { use: 'bolt', proj: 'orb' }], drops: [['eclipse_sigil', 0.5, 1, 1], ['arcane_dust', 0.4, 1, 1]], xp: 20, marks: [6, 14],
    lore: 'Young nobles and failed scholars, promised power and a seat in the new order. Most of them have never been told what the new order is.',
  },
  covenant_blade: {
    name: 'Eclipse Blade', faction: 'covenant', plan: 'humanoid', ai: 'skirmisher', hp: 1.3, atk: 1.5, speed: 6, poise: 4, weapon: 'daggers', elem: 'shadow',
    look: { wear: ['#1a1a22', '#141418', '#7a2a5a', '#0e0e12'], outfit: 'coat', hat: 'hood', cloak: '#1a0e1a', eyes: '#d8a8ff', eyeGlow: 0.5 },
    attacks: ['swing', 'blink', 'smoke', { use: 'bomb', proj: 'glob' }], drops: [['eclipse_sigil', 0.6, 1, 1], ['relic', 0.15, 'shadowstep']], xp: 40, marks: [10, 22],
    lore: 'Covenant assassins, trained by a defector from the Silent Bell. They strike from smoke and vanish into it again.',
  },
  inquisitor: {
    name: 'Eclipse Inquisitor', faction: 'covenant', plan: 'humanoid', ai: 'melee', elite: 1, hp: 4.2, atk: 1.6, speed: 4.4, poise: 12, weapon: 'hammer', shield: 1, elem: 'shadow',
    look: { wear: ['#2a1a22', '#1a1016', '#d8a23a', '#140a10'], outfit: 'armor', hat: 'helmet', cloak: '#4a0e2a', eyes: '#ffd040', eyeGlow: 1 },
    attacks: ['swing', 'heavy', 'slam', { use: 'roar', buff: { atkPct: 0.25, defPct: 0.25 } }], drops: [['eclipse_sigil', 1, 1, 2], ['silver_ore', 0.4, 1, 2], ['relic', 0.6]], xp: 150, marks: [35, 70],
    lore: 'The Covenant\'s enforcers, who hunt deserters and loose tongues. Their hammers are inscribed with the names of everyone they have silenced.',
  },
  cutpurse: {
    name: 'Rogue Cutpurse', faction: 'ashen', plan: 'humanoid', ai: 'skirmisher', hp: 0.7, atk: 0.8, speed: 6.2, poise: 1, weapon: 'daggers',
    look: { wear: ['#3a3a3a', '#2a2a2a', '#6a5a4a', '#1a1a1a'], outfit: 'coat', hat: 'hood' },
    attacks: ['steal', 'smoke'], drops: [['marks_pouch', 0.5, 1, 1], ['lockpick', 0.3, 1, 2]], xp: 12, marks: [6, 16],
    lore: 'Thieves outside the Lampless code: they steal from anyone and run. The Lampless would very much like a word with them.',
  },
  // ---- Magitech constructs -----------------------------------------------------------------
  clockwork_sentinel: {
    name: 'Clockwork Sentinel', faction: 'construct', plan: 'humanoid', ai: 'melee', hp: 1.5, atk: 1.2, speed: 3.8, poise: 7, weapon: 'glaive', elem: 'volt',
    look: { skin: '#b8864a', wear: ['#a87a3a', '#8a6a3a', '#7ad8ff', '#5a4a2a'], outfit: 'armor', hat: 'helmet', hairStyle: 'bald', eyes: '#7ad8ff', eyeGlow: 2.5 },
    attacks: ['thrust', 'spin', { use: 'beam', range: 12 }], res: { phys: 0.25, volt: 0.4, tide: -0.4 }, drops: [['cog', 1, 1, 3], ['aether_shard', 0.3, 1, 1], ['iron_ore', 0.5, 1, 2]], xp: 34, marks: [8, 18],
    lore: 'Brass guards built by the Concord and stolen by the Covenant, their loyalty runes scratched out and rewritten. Water gets in their gears.',
  },
  spark_drone: {
    name: 'Spark Drone', faction: 'construct', plan: 'floater', ai: 'ranged', hp: 0.5, atk: 0.8, speed: 6, poise: 1, fly: 1, elem: 'volt',
    look: { form: 'wisp', color: '#7ad8ff', glow: 1.6, size: 0.55 },
    attacks: [{ use: 'bolt', proj: 'spark' }], res: { volt: 0.6, tide: -0.4 }, drops: [['cog', 0.6, 1, 1], ['aether_shard', 0.15, 1, 1]], xp: 10, marks: [2, 6],
    lore: 'Flying lanterns of brass and glass. The Concord built them to light mines; the Covenant uses them to hunt.',
  },
  arcane_golem: {
    name: 'Arcane Golem', faction: 'construct', plan: 'humanoid', ai: 'brute', elite: 1, hp: 7, atk: 1.7, speed: 3.2, poise: 20, scale: 2.1, build: 1.8, elem: 'volt',
    look: { skin: '#6a6a8a', wear: ['#5a5a7a', '#4a4a6a', '#7a8aff', '#3a3a5a'], outfit: 'armor', hairStyle: 'bald', eyes: '#a8b8ff', eyeGlow: 3 },
    attacks: ['heavy', 'quake', { use: 'beam', range: 16 }, 'stomp'], res: { phys: 0.35, volt: 0.3, tide: -0.3 }, drops: [['aether_shard', 1, 1, 2], ['arcane_dust', 1, 2, 3], ['cog', 1, 2, 4], ['relic', 0.6, 'arcanist']], xp: 170, marks: [35, 70],
    lore: 'Stone and brass bound by runes, built by the Arcanum to guard its vaults. This one was told to guard the wrong vault.',
  },
  // ---- Fae and creatures of legend ---------------------------------------------------------
  pixie: {
    name: 'Mischief Pixie', faction: 'fae', plan: 'humanoid', ai: 'neutral', hp: 0.4, atk: 0.6, speed: 6.5, poise: 0.5, fly: 1, elem: 'gale',
    look: { species: 'fae', wear: ['#c8f0d8', '#a8d8c8', '#f0c8ff', '#6a8a6a'], outfit: 'dress', hairStyle: 'bun', hair: '#f0d8ff' },
    attacks: ['charm', { use: 'bolt', proj: 'leaf' }], drops: [['fairy_dust', 0.8, 1, 2]], xp: 8, marks: [1, 4],
    lore: 'Pixies are curious, vain and fond of practical jokes. Swat at one and its friends will remember you.',
  },
  satyr_piper: {
    name: 'Satyr Piper', faction: 'fae', plan: 'humanoid', ai: 'neutral', hp: 1, atk: 0.9, speed: 5.4, poise: 3, weapon: 'staff', elem: 'gale',
    look: { species: 'satyr', wear: ['#6a8a3a', '#4a3a2a', '#d8b440', '#2a2018'], outfit: 'wrap', shortSleeves: 1, hairStyle: 'spiky', hair: '#5a3a22' },
    attacks: ['charm', 'swing', { use: 'nova', r: 4, mult: 0.8 }], drops: [['fairy_dust', 0.4, 1, 1], ['grapes', 0.6, 1, 3]], xp: 18, marks: [4, 10],
    lore: 'Satyr pipers play tunes that make your feet dance whether you like it or not. Most of the time, you like it.',
  },
  unicorn: {
    name: 'Unicorn', faction: 'fae', plan: 'quadruped', ai: 'passive', hp: 2, atk: 0, speed: 11, poise: 4, rare: 1, elem: 'light',
    look: { head: 'deer', color: '#f4f0f8', belly: '#ffffff', len: 1.7, h: 1.4, tail: 'bushy', mane: '#e8d8ff', hoof: '#d8c890', antler: '#ffe8a0', eyes: '#8ad0ff', eyeGlow: 0.6 },
    attacks: [], drops: [['unicorn_hair', 1, 1, 1]], xp: 0, marks: [0, 0], gift: 'unicorn_hair', curse: 1,
    lore: 'Shy, wise and unbearably beautiful. A unicorn that lets you near will leave a strand of its mane behind. Hunting one brings a curse no priest will lift.',
  },
  will_o_wisp: {
    name: 'Fen Lure', faction: 'fae', plan: 'floater', ai: 'caster', hp: 0.6, atk: 1, speed: 5, poise: 1, fly: 1, elem: 'tide',
    look: { form: 'wisp', color: '#7affd8', glow: 1.8, size: 0.6 },
    attacks: [{ use: 'bolt', proj: 'orb' }, 'blink'], res: { phys: 0.4 }, drops: [['spirit_essence', 0.5, 1, 1], ['fairy_dust', 0.3, 1, 1]], xp: 12, marks: [2, 6],
    lore: 'A drifting light that leads travellers off the path and into the mire. Pretty, if you like drowning.',
  },
  // ---- Sea folk -----------------------------------------------------------------------------
  siren: {
    name: 'Reef Siren', faction: 'wild', plan: 'serpent', ai: 'caster', hp: 1.3, atk: 1.2, speed: 4.5, poise: 3, swim: 1, elem: 'tide',
    look: { len: 2.4, r: 0.22, segs: 6, color: '#3a8a9a', belly: '#a8e0e0', fins: '#6ac8d8', torso: { skin: '#a8d0c8', wear: '#3a8a9a', hair: '#1a4a5a' } },
    attacks: ['charm', { use: 'bolt', proj: 'orb' }, 'strike'], drops: [['scale', 0.6, 1, 2], ['pearl', 0.2, 1, 1], ['tide_core', 0.1, 1, 1]], xp: 26, marks: [6, 14],
    lore: 'Mermaids who refused the Coral Throne and sing ships onto the rocks. Queen Nerissa has put a price on every one of their heads.',
  },
  merrow_reaver: {
    name: 'Merrow Reaver', faction: 'ashen', plan: 'humanoid', ai: 'melee', hp: 1.3, atk: 1.2, speed: 4.6, poise: 4, weapon: 'glaive', swim: 1, elem: 'tide',
    look: { species: 'merrow', wear: ['#2a4a5a', '#1a3040', '#d8b440', '#1a2a30'], outfit: 'wrap', shortSleeves: 1, hairStyle: 'braids', hair: '#1a3a4a' },
    attacks: ['thrust', 'swing', { use: 'spit', proj: 'glob' }], drops: [['pearl', 0.15, 1, 1], ['scale', 0.4, 1, 1], ['bandit_insignia', 0.4, 1, 1]], xp: 24, marks: [7, 15],
    lore: 'Sea-raiders who sold the Coral Throne\'s patrol routes to the Ashen Hand.',
  },
  giant_crab: {
    name: 'Shellback Crab', faction: 'wild', plan: 'quadruped', ai: 'neutral', hp: 1.6, atk: 1, speed: 4, poise: 6,
    look: { head: 'bear', color: '#c8502a', belly: '#e8a07a', len: 1.0, h: 0.55, girth: 1.8, tail: 'short', eyes: '#1a1410', spikes: '#a83a1a' },
    attacks: ['claw', 'bite'], res: { phys: 0.3, volt: -0.3 }, drops: [['crab_meat', 1, 1, 2], ['scale', 0.2, 1, 1]], xp: 14, marks: [2, 6],
    lore: 'Big, angry and delicious. Approach from the front only if you enjoy losing arguments with claws.',
  },
  // ---- Beasts of field and forest ---------------------------------------------------------------
  rabbit: {
    name: 'Hare', faction: 'wild', plan: 'quadruped', ai: 'passive', hp: 0.15, atk: 0, speed: 9, poise: 0.5,
    look: { head: 'cat', color: '#9a8064', belly: '#e8dcc8', len: 0.35, h: 0.22, tail: 'short' },
    attacks: [], drops: [['raw_meat', 1, 1, 1]], xp: 2, marks: [0, 0],
    lore: 'Quick as gossip, and roughly as hard to catch.',
  },
  fox: {
    name: 'Red Fox', faction: 'wild', plan: 'quadruped', ai: 'passive', hp: 0.3, atk: 0, speed: 8.5, poise: 0.5,
    look: { head: 'wolf', color: '#c8602a', belly: '#f0e8dc', len: 0.6, h: 0.32, tail: 'bushy' },
    attacks: [], drops: [['beast_hide', 0.6, 1, 1]], xp: 3, marks: [0, 0],
    lore: 'Vulpkin consider it rude to hunt foxes. Most travellers are too slow anyway.',
  },
  elk: {
    name: 'Great Elk', faction: 'wild', plan: 'quadruped', ai: 'neutral', hp: 1.8, atk: 1.2, speed: 8, poise: 6,
    look: { head: 'deer', color: '#6a4a32', belly: '#a88a6a', len: 1.9, h: 1.5, tail: 'short', antler: '#c8b898', mane: '#4a3424' },
    attacks: ['charge', 'stomp'], drops: [['raw_meat', 1, 2, 3], ['horn', 0.4, 1, 1], ['beast_hide', 0.8, 1, 2]], xp: 18, marks: [0, 0],
    lore: 'Elk bulls in rut will charge carts, bears and, on one famous occasion, a Skaldheim warship.',
  },
  crocodile: {
    name: 'River Mugger', faction: 'wild', plan: 'quadruped', ai: 'neutral', hp: 2, atk: 1.4, speed: 5, poise: 6, swim: 1,
    look: { head: 'wolf', color: '#4a5a3a', belly: '#a8a878', len: 2.6, h: 0.5, girth: 1.4, tail: 'snake', spikes: '#3a4a2a', eyes: '#d8c040' },
    attacks: ['bite', 'tail'], res: { phys: 0.2 }, drops: [['beast_hide', 1, 1, 2], ['fang', 0.6, 1, 2], ['raw_meat', 0.6, 1, 2]], xp: 26, marks: [0, 0],
    lore: 'The river crocodiles of Suvarna, patient as stone. The ghats have stout railings for good reason.',
  },
  giant_spider: {
    name: 'Gloomweaver Spider', faction: 'wild', plan: 'quadruped', ai: 'skirmisher', hp: 1.4, atk: 1.2, speed: 6, poise: 3, elem: 'tide',
    look: { head: 'bear', color: '#2a2420', belly: '#5a2a1a', len: 1.2, h: 0.6, girth: 2.2, tail: 'short', eyes: '#ff3a2a', eyeGlow: 1.6, spikes: '#4a1a1a' },
    attacks: ['bite', 'web', 'pounce'], drops: [['silk', 1, 1, 3], ['venom_sac', 0.4, 1, 1]], xp: 24, marks: [0, 4],
    lore: 'Spiders the size of ponies, grown fat in the dark since the lanterns fell. Their silk is prized by tailors and dreaded by everyone else.',
  },
  warg: {
    name: 'Bloodhorn Warg', faction: 'bloodhorn', plan: 'quadruped', ai: 'pack', hp: 1.4, atk: 1.25, speed: 8, poise: 4,
    look: { head: 'wolf', color: '#3a3430', belly: '#6a5a4a', len: 1.6, h: 1.0, tail: 'bushy', eyes: '#ffd040', eyeGlow: 0.8, mane: '#2a2420' },
    attacks: ['bite', 'pounce'], drops: [['fang', 0.6, 1, 2], ['beast_hide', 0.6, 1, 1]], xp: 22, marks: [0, 4],
    lore: 'Huge wolves the orc clans raise as mounts. The renegades have taught theirs to enjoy the taste of travellers.',
  },
  fenris_wolf: {
    name: 'Fenris Wolf', faction: 'wild', plan: 'quadruped', ai: 'pack', elite: 1, hp: 3.6, atk: 1.6, speed: 9, poise: 10, elem: 'frost',
    look: { head: 'wolf', color: '#c8d0d8', belly: '#f0f4f8', len: 2.3, h: 1.5, tail: 'bushy', eyes: '#7ad8ff', eyeGlow: 2.2, mane: '#e8f0f8', spikes: '#a8c8e0' },
    attacks: ['bite', 'pounce', { use: 'breath', range: 7, cd: 10 }, 'roar'], res: { frost: 0.5 }, drops: [['fenrir_fang', 0.15, 1, 1], ['fang', 1, 2, 3], ['frost_core', 0.4, 1, 1], ['relic', 0.5, 'wolfsbane']], xp: 130, marks: [0, 20],
    lore: 'The children of the Bound Wolf, born from the frost of his breath. Each one that hunts in the open means the chain has slipped a little further.',
  },
  fallen_lumen: {
    name: 'Fallen Lumen', faction: 'hollow', unholy: 1, plan: 'humanoid', ai: 'caster', elite: 1, hp: 4, atk: 1.7, speed: 4.6, poise: 10, weapon: 'glaive', elem: 'volt', fly: 1,
    look: { species: 'lumen', skin: '#8a8496', wings: '#4a3a5a', wear: ['#3a2a44', '#2a2230', '#8a4ab8', '#1e1824'], outfit: 'robe', hairStyle: 'long', hair: '#2a2030', eyes: '#c77dff', eyeGlow: 2 },
    attacks: ['thrust', 'dive', { use: 'beam' }, { use: 'rain', proj: 'bolt' }], res: { light: 0.5 }, drops: [['halo_shard', 0.5, 1, 1], ['hollow_shard', 1, 1, 3], ['relic', 0.6]], xp: 170, marks: [30, 60],
    lore: 'Lumen who followed Aelith into the Gloam and came back wrong. Their sisters ask that you free them gently; they are not wrong to ask.',
  },
};

// Bosses: the guardians of the dark beacons. phases switch attack sets as HP falls.
export const BOSSES = {
  barghest_alpha: {
    name: 'The Black Hound of Fen Hollow', beacon: 'fen', plan: 'quadruped', elem: 'ember', hp: 22, atk: 1.5, speed: 8, poise: 30, level: 6,
    look: { head: 'wolf', color: '#141012', belly: '#241e20', len: 2.6, h: 1.9, tail: 'bushy', eyes: '#ff7a2a', eyeGlow: 3, spikes: '#3a2a2a' },
    phases: [
      { at: 1, attacks: ['bite', 'pounce', { use: 'breath', range: 8 }] },
      { at: 0.5, attacks: ['bite', 'pounce', { use: 'breath', range: 9, cd: 6 }, { use: 'summon', what: 'gloomling', count: 3 }], speed: 1.2, line: 'The hound howls, and the dark answers.' },
    ],
    drops: [['fang', 1, 3, 4], ['ember_core', 1, 1, 2], ['relic', 1, 'vigil']], xp: 400, marks: [100, 150],
    lore: 'The largest barghest anyone has seen, black as a moonless fen. It made its den by the Fen Lantern the night it went dark.',
  },
  cinderwing: {
    name: 'Cinderwing the Wyvern', beacon: 'dawnspire', plan: 'quadruped', elem: 'ember', hp: 26, atk: 1.6, speed: 7, poise: 36, level: 13,
    look: { head: 'wolf', color: '#6a2a1a', belly: '#c88a4a', len: 3.2, h: 1.8, tail: 'long', wings: '#8a3a1a', wingTip: '#ff8a3a', eyes: '#ffd040', eyeGlow: 2.5, spikes: '#2a1a1a' },
    phases: [
      { at: 1, attacks: ['bite', 'charge', { use: 'breath', range: 11 }] },
      { at: 0.55, attacks: ['bite', { use: 'breath', range: 12, cd: 6 }, { use: 'rain', proj: 'fire', count: 8 }, 'charge'], speed: 1.15, line: 'Cinderwing takes to the air, raining fire!' },
    ],
    drops: [['scale', 1, 3, 5], ['ember_core', 1, 2, 3], ['weapon', 1, 'emberwake'], ['relic', 1, 'dawnguard']], xp: 900, marks: [200, 300],
    lore: 'A fire-wyvern that once nested above the Dawnspire. With the beacon dark, it has claimed the tower as its own.',
  },
  gilded_yali: {
    name: 'The Gilded Yali', beacon: 'lotus', plan: 'quadruped', elem: 'volt', hp: 26, atk: 1.6, speed: 7.5, poise: 36, level: 16,
    look: { head: 'cat', color: '#d8a83a', belly: '#f0d890', mane: '#b8782a', len: 2.8, h: 2.0, tail: 'long', eyes: '#c77dff', eyeGlow: 2.5, spikes: '#f0d060' },
    phases: [
      { at: 1, attacks: ['bite', 'pounce', 'stomp'] },
      { at: 0.5, attacks: ['pounce', { use: 'rain', proj: 'spark', count: 10 }, 'stomp', 'charge'], speed: 1.2, line: 'Lightning crackles through the golden mane.' },
    ],
    drops: [['horn', 1, 1, 2], ['volt_core', 1, 2, 3], ['relic', 1, 'ascetic']], xp: 1000, marks: [220, 320],
    lore: 'The leonine guardian carved at every temple gate in Suvarna. This one was never carved; it was born from the temple\'s own stone when the Hollow touched it.',
  },
  brinecoil_hydra: {
    name: 'The Brinecoil Hydra', beacon: 'tidemother', plan: 'serpent', elem: 'tide', hp: 30, atk: 1.6, speed: 4, poise: 40, level: 18, swim: 1,
    look: { len: 9, r: 0.8, segs: 10, heads: 3, color: '#1e4a5a', belly: '#8ac8c0', fins: '#2a7a8a', eyes: '#f0e040', horns: '#c8e8e0' },
    phases: [
      { at: 1, attacks: ['strike', { use: 'spit', count: 3, spread: 0.4 }] },
      { at: 0.5, attacks: ['strike', { use: 'spit', count: 5, spread: 0.6, cd: 2 }, { use: 'rain', proj: 'glob', count: 10 }], speed: 1.2, line: 'The hydra rears all three heads and the sea boils.' },
    ],
    drops: [['scale', 1, 4, 6], ['tide_core', 1, 2, 3], ['weapon', 1, 'tidecrest_trident'], ['relic', 1, 'mariner']], xp: 1100, marks: [240, 340],
    lore: 'A three-headed serpent of the deep that coils around Thessa Isle. The Tidemother\'s oracles say it was her guardian, once.',
  },
  antlered_warden: {
    name: 'The Antlered Warden', beacon: 'grove', plan: 'humanoid', elem: 'gale', hp: 32, atk: 1.6, speed: 4, poise: 40, level: 24, scale: 3, build: 1.3, weapon: 'staff',
    look: { skin: '#5a4a32', wear: ['#3a5a2a', '#4a3a22', '#6a8a3a', '#3a2a1a'], outfit: 'robe', hairStyle: 'long', hair: '#5a8a3a', antlers: '#c8b890', eyes: '#a8ff80', eyeGlow: 2.5, claws: 1 },
    phases: [
      { at: 1, attacks: ['heavy', 'stomp', { use: 'volley', proj: 'leaf', count: 5 }] },
      { at: 0.5, attacks: ['quake', { use: 'volley', proj: 'leaf', count: 7, cd: 3 }, { use: 'summon', what: 'leshy_sprout', count: 2 }, 'heavy'], speed: 1.15, line: 'The forest itself rises to defend its warden.' },
    ],
    drops: [['gale_core', 1, 2, 3], ['mushroom', 1, 3, 5], ['weapon', 1, 'aurora_string'], ['relic', 1, 'warden']], xp: 1500, marks: [300, 400],
    lore: 'The great guardian of the Velesk forests, older than the Grand Duchy. The Hollow has filled it with rage, and it no longer knows friend from felling-axe.',
  },
  kolvaldr: {
    name: 'Kolvaldr the Rime-Jarl', beacon: 'skyfire', plan: 'humanoid', elem: 'frost', hp: 36, atk: 1.7, speed: 4, poise: 46, level: 28, scale: 3.4, build: 1.5, weapon: 'greataxe',
    look: { skin: '#9ab0c0', wear: ['#4a5a6a', '#3a4a5a', '#a8e4ff', '#2a3a4a'], outfit: 'armor', hat: 'crown', hairStyle: 'long', hair: '#e8f0f8', beard: 1, beardColor: '#e8f0f8', eyes: '#a8e4ff', eyeGlow: 2.5 },
    phases: [
      { at: 1, attacks: ['swing', 'heavy', 'stomp', { use: 'breath', range: 10 }] },
      { at: 0.5, attacks: ['heavy', 'quake', { use: 'rain', proj: 'ice', count: 10 }, { use: 'breath', range: 12 }, 'spin'], speed: 1.15, line: 'The Rime-Jarl roars, and the mountain answers with a blizzard.' },
    ],
    drops: [['giant_heart', 1, 1, 1], ['frost_core', 1, 2, 3], ['weapon', 1, 'hearthfire_anvil'], ['relic', 1, 'skald']], xp: 1900, marks: [360, 480],
    lore: 'A frost giant who claims the peaks above Hrimgard as his jarldom. He put out the Skyfire himself, and laughed as it died.',
  },
  glassdune_manticore: {
    name: 'The Glass-Dune Manticore', beacon: 'twinsun', plan: 'quadruped', elem: 'ember', hp: 34, atk: 1.7, speed: 8, poise: 44, level: 30,
    look: { head: 'human', face: '#a87a4a', color: '#d89a4a', belly: '#f0d8a0', mane: '#6a2a1a', len: 3, h: 2.1, tail: 'snake', wings: '#a85a2a', wingTip: '#f0c060', eyes: '#ff8a2a', eyeGlow: 2.5 },
    phases: [
      { at: 1, attacks: ['bite', 'pounce', 'sting', { use: 'volley', proj: 'spike', count: 5 }] },
      { at: 0.5, attacks: ['pounce', 'sting', { use: 'rain', proj: 'fire', count: 10 }, 'charge'], speed: 1.2, line: 'The manticore spreads its wings and the sand turns to glass.' },
    ],
    drops: [['horn', 1, 2, 3], ['ember_core', 1, 2, 3], ['weapon', 1, 'sun_and_shade'], ['relic', 1, 'sunwalker']], xp: 2100, marks: [380, 500],
    lore: 'The oldest manticore of the deep desert, whose lair is a field of sand fused into glass by its breath.',
  },
  akagane: {
    name: 'Akagane, the Thunder Oni', beacon: 'spirits', plan: 'humanoid', elem: 'volt', hp: 38, atk: 1.8, speed: 4.5, poise: 46, level: 32, scale: 3, build: 1.5, weapon: 'hammer',
    look: { skin: '#3a5ab8', wear: ['#f0c040', '#2a2a3a', '#c77dff', '#1a1a2a'], outfit: 'wrap', hairStyle: 'spiky', hair: '#f0f0f0', horns: 1, hornColor: '#f0d060', tusks: 1, eyes: '#f0f040', eyeGlow: 2.5 },
    phases: [
      { at: 1, attacks: ['heavy', 'slam', 'swing', 'charge'] },
      { at: 0.5, attacks: ['quake', { use: 'rain', proj: 'spark', count: 12 }, 'heavy', 'charge', 'spin'], speed: 1.2, line: 'Akagane beats his drum, and thunder rolls across the valley.' },
    ],
    drops: [['horn', 1, 2, 3], ['volt_core', 1, 2, 3], ['weapon', 1, 'thousand_petals'], ['relic', 1, 'spirits']], xp: 2400, marks: [400, 550],
    lore: 'An oni warlord who beats a drum of storm-clouds. He has always hated the beacon; the spirits it guided home were never his friends.',
  },
  hollow_king: {
    name: 'The Hollow King', beacon: 'heartflame', plan: 'humanoid', elem: 'volt', hp: 60, atk: 2, speed: 4.6, poise: 60, level: 40, scale: 2.6, build: 1.2, weapon: 'greatsword', finale: 1,
    look: { skin: '#4a4058', wear: ['#1e1824', '#14101a', '#8a4ab8', '#0e0a12'], outfit: 'armor', hat: 'crown', cloak: '#1a1224', eyes: '#d8a8ff', eyeGlow: 3 },
    phases: [
      { at: 1, elem: 'volt', attacks: ['swing', 'heavy', 'charge', { use: 'volley', proj: 'bolt', count: 5 }] },
      { at: 0.66, elem: 'frost', attacks: ['heavy', 'spin', { use: 'rain', proj: 'ice', count: 12 }, { use: 'summon', what: 'hollow_knight', count: 1 }], speed: 1.1, line: '"You think light can be relit? Everything you love will forget your name."' },
      { at: 0.33, elem: 'ember', attacks: ['heavy', 'quake', { use: 'rain', proj: 'fire', count: 14 }, { use: 'breath', range: 12 }, 'charge'], speed: 1.25, line: 'The Hollow King burns with the last of the stolen light!' },
    ],
    drops: [['heart_shard', 1, 1, 1], ['starmetal', 1, 3, 5], ['weapon', 1, 'lanternheart']], xp: 6000, marks: [1000, 1500],
    lore: 'The first Lanternkeeper, who kept watch over the crater so long that the dark learned his name and wore it. He remembers being a man. He would rather not.',
  },
  // ---- Great foes in lairs across the world -------------------------------------------
  gizzik: {
    name: 'King Gizzik and the Clockwork Crown', lair: 'gizzik', plan: 'humanoid', elem: 'ember', hp: 18, atk: 1.4, speed: 4.4, poise: 24, level: 10, scale: 1.4, weapon: 'hammer',
    look: { species: 'kobold', wear: ['#a87a3a', '#6a5a4a', '#ffd040', '#3a2a1a'], outfit: 'armor', hat: 'crown', cloak: '#8a2a2a' },
    phases: [
      { at: 1, attacks: ['swing', 'bomb', { use: 'summon', what: 'kobold', count: 3 }] },
      { at: 0.5, attacks: ['heavy', { use: 'bomb', count: 3, spread: 0.4 }, { use: 'summon', what: 'kobold_trapper', count: 2 }, 'charge'], speed: 1.2, line: '"My crown! Nobody touches the CROWN!" The clockwork crown starts spinning.' },
    ],
    drops: [['cog', 1, 4, 6], ['aether_shard', 1, 1, 2], ['weapon', 1, 'clockwork_maul'], ['relic', 1, 'arcanist']], xp: 600, marks: [150, 220],
    lore: 'A kobold who found an Arcanum crown in a collapsed vault and now believes it makes him king of all the deep roads. It does make him explode less often than other kobolds.',
  },
  nightmare: {
    name: 'The Nightmare of Thornwood', lair: 'nightmare', plan: 'quadruped', elem: 'shadow', hp: 20, atk: 1.4, speed: 9, poise: 26, level: 12, purify: 'unicorn',
    look: { head: 'deer', color: '#2a2030', belly: '#3a2a44', len: 2.0, h: 1.6, tail: 'bushy', mane: '#8a4ab8', hoof: '#1a1420', antler: '#b45cff', eyes: '#d8a8ff', eyeGlow: 3 },
    phases: [
      { at: 1, attacks: ['charge', 'stomp', { use: 'bolt', proj: 'orb', elem: 1 }] },
      { at: 0.45, attacks: ['charge', 'quake', { use: 'volley', proj: 'orb', count: 5 }, 'blink'], speed: 1.2, line: 'The Nightmare screams, and the thorns of the wood writhe toward you.' },
    ],
    drops: [['unicorn_hair', 1, 2, 3], ['fairy_dust', 1, 3, 5], ['relic', 1, 'vigil']], xp: 700, marks: [100, 160],
    lore: 'A unicorn of the Glimmer Court, maddened by a Covenant curse-nail driven into its horn. Defeat it, and the Thistle Queen says the nail will fall out on its own.',
  },
  skarza: {
    name: 'Skarza Bloodhorn, the Usurper', lair: 'skarza', plan: 'humanoid', elem: 'ember', hp: 26, atk: 1.6, speed: 5, poise: 34, level: 22, scale: 1.35, weapon: 'greataxe',
    look: { species: 'orc', wear: ['#5a1a1a', '#2a1a14', '#d8b440', '#1a1010'], outfit: 'armor', cloak: '#7a1a1a', hairStyle: 'pony', hair: '#1a1410', horns: 1, hornColor: '#a8302a' },
    phases: [
      { at: 1, attacks: ['swing', 'heavy', 'charge', { use: 'summon', what: 'goblin', count: 3 }] },
      { at: 0.6, attacks: ['heavy', 'spin', 'quake', 'roar', { use: 'summon', what: 'warg', count: 2 }], speed: 1.15, line: '"The old chief is weak! The Eclipse gave me strength!"' },
      { at: 0.25, attacks: ['heavy', 'charge', { use: 'breath', range: 7 }, 'quake'], speed: 1.3, line: 'Skarza drinks a black potion. His eyes burn like coals.' },
    ],
    drops: [['tusk', 1, 3, 4], ['eclipse_sigil', 1, 2, 3], ['weapon', 1, 'bloodhorn_cleaver'], ['relic', 1, 'duelist']], xp: 1400, marks: [260, 360],
    lore: 'A war-chief of the Ironbrow clans who took Eclipse gold to seize the Great Chief\'s seat. Orcs do not forgive a broken guest-oath, and he has broken several.',
  },
  deepmaw: {
    name: 'The Deepmaw', lair: 'deepmaw', plan: 'serpent', elem: 'tide', hp: 34, atk: 1.7, speed: 5, poise: 48, level: 24, swim: 1,
    look: { len: 10, r: 0.9, segs: 10, color: '#2a3a5a', belly: '#8aa8c8', bands: '#1a2a40', heads: 4, fins: '#4a6a9a', eyes: '#ffd040', horns: '#c8d8e8' },
    phases: [
      { at: 1, attacks: ['strike', 'spit', 'burrow'] },
      { at: 0.5, attacks: ['strike', { use: 'rain', proj: 'glob', count: 10 }, { use: 'summon', what: 'siren', count: 2 }, 'burrow'], speed: 1.2, line: 'The Deepmaw drags the sea itself after you!' },
    ],
    drops: [['pearl', 1, 3, 5], ['tide_core', 1, 3, 4], ['scale', 1, 4, 6], ['weapon', 1, 'abyssal_trident'], ['relic', 1, 'mariner']], xp: 1500, marks: [280, 380],
    lore: 'A many-armed horror from the trench beyond the reef. Sirens sing it up from the deep to feed it ships. The Coral Throne has lost three patrols to it this year.',
  },
  morvaine: {
    name: 'Count Aurel Morvaine', lair: 'morvaine', plan: 'humanoid', elem: 'shadow', hp: 30, atk: 1.7, speed: 6, poise: 36, level: 26, weapon: 'katana', unholy: 1,
    look: { species: 'nightborn', wear: ['#1a0e14', '#0e0a0e', '#a8203a', '#0a0608'], outfit: 'coat', cloak: '#6a0a1a', hairStyle: 'long', hair: '#e8e4e8', hat: 'circlet' },
    phases: [
      { at: 1, attacks: ['swing', 'blink', 'drain', { use: 'summon', what: 'bat_swarm', count: 3 }] },
      { at: 0.6, attacks: ['swing', 'blink', { use: 'drain', count: 3, spread: 0.3 }, { use: 'summon', what: 'vampire_thrall', count: 2 }], speed: 1.15, line: '"How rude, to bleed on my carpets. Allow me to return the favour."' },
      { at: 0.3, attacks: [{ use: 'beam', range: 18 }, 'blink', 'spin', { use: 'rain', proj: 'orb', count: 10 }], speed: 1.3, line: 'The Count becomes a storm of bats, and laughs from every direction.' },
    ],
    res: { shadow: 0.6, light: -0.4 }, regen: 0.003,
    drops: [['crimson_ash', 1, 4, 6], ['weapon', 1, 'crimson_waltz'], ['relic', 1, 'nightblood']], xp: 1800, marks: [320, 440],
    lore: 'Head of the Crimson Court for three hundred years, and bored for two hundred and ninety of them. The Eclipse promised him a world of endless night, and a world of endless night is very interesting to a vampire.',
  },
  whisper: {
    name: 'Whisper, the Bell That Does Not Ring', lair: 'whisper', plan: 'humanoid', elem: 'shadow', hp: 24, atk: 1.9, speed: 6.6, poise: 26, level: 26, weapon: 'daggers',
    look: { species: 'felari', wear: ['#1a1a22', '#121216', '#8a8aa8', '#0a0a0e'], outfit: 'coat', hat: 'hood', cloak: '#14141c', eyes: '#c8c8ff', eyeGlow: 1.5 },
    phases: [
      { at: 1, attacks: ['swing', 'blink', 'smoke', { use: 'volley', proj: 'arrow', count: 5 }] },
      { at: 0.5, attacks: ['blink', 'smoke', { use: 'summon', what: 'covenant_blade', count: 2 }, { use: 'bomb', count: 3 }], speed: 1.25, line: '"You hear nothing. That is how you know it is me."' },
    ],
    drops: [['eclipse_sigil', 1, 2, 3], ['weapon', 1, 'silent_fang'], ['relic', 1, 'shadowstep']], xp: 1700, marks: [300, 420],
    lore: 'A master of the Silent Bell who sold the order\'s secrets to the Covenant and now trains its blades. The Bellwarden has rung no bell for Whisper. The Bellwarden would like you to.',
  },
  aelith: {
    name: 'Aelith, the Swallowed Light', lair: 'aelith', plan: 'humanoid', elem: 'light', hp: 34, atk: 1.8, speed: 5.4, poise: 40, level: 30, weapon: 'glaive', fly: 1, purify: 'aelith_freed',
    look: { species: 'lumen', skin: '#a8a0b8', wings: '#3a2a4a', wear: ['#3a2a44', '#2a2230', '#ffd27a', '#1e1824'], outfit: 'armor', hairStyle: 'long', hair: '#d8c8a0', eyes: '#c77dff', eyeGlow: 3 },
    phases: [
      { at: 1, elem: 'light', attacks: ['thrust', 'dive', { use: 'beam', range: 18 }, { use: 'rain', proj: 'bolt', count: 8 }] },
      { at: 0.5, elem: 'shadow', attacks: ['dive', { use: 'beam', range: 20 }, { use: 'summon', what: 'fallen_lumen', count: 1 }, 'nova'], speed: 1.2, line: '"Sisters... is that you? It is so dark here..."' },
    ],
    drops: [['halo_shard', 1, 2, 3], ['weapon', 1, 'dawnwing_glaive'], ['relic', 1, 'dawnguard']], xp: 2100, marks: [360, 480],
    lore: 'The Lumen warden who flew alone into the Gloam to rekindle the beacons. The Hollow swallowed her light, but not all of her. Defeat her, and her sisters can bring her home.',
  },
  jarnhald: {
    name: 'Jarnhald, King of the Frost Giants', lair: 'jarnhald', plan: 'humanoid', elem: 'frost', hp: 36, atk: 2, speed: 4.2, poise: 50, level: 30, weapon: 'greataxe', scale: 1.15,
    look: { species: 'giant', skin: '#a8b8c8', wear: ['#5a6a7a', '#3a4452', '#d8e8f0', '#2a3040'], outfit: 'armor', hairStyle: 'braids', hair: '#e8f0f8', hat: 'crown', cloak: '#c8d8e8' },
    phases: [
      { at: 1, attacks: ['heavy', 'stomp', { use: 'throw', proj: 'ice' }, { use: 'breath', range: 10 }] },
      { at: 0.5, attacks: ['heavy', 'quake', { use: 'rain', proj: 'ice', count: 12 }, { use: 'summon', what: 'frost_giant', count: 1 }], speed: 1.15, line: '"When the wolf is free, the north is ours! Kneel, little one!"' },
    ],
    res: { frost: 0.6, ember: -0.3 },
    drops: [['giant_heart', 1, 1, 2], ['frost_core', 1, 3, 4], ['weapon', 1, 'jotun_cleaver'], ['relic', 1, 'skald']], xp: 2100, marks: [360, 480],
    lore: 'The frost giants\' king, who has made a pact with the Covenant: he will guard the Chainhold Glacier while they cut the chain, and the north will be his.',
  },
  veyl: {
    name: 'Archmagister Veyl, the Undying', lair: 'veyl', plan: 'humanoid', elem: 'shadow', hp: 32, atk: 1.9, speed: 4.4, poise: 40, level: 34, weapon: 'scythe', unholy: 1,
    look: { skin: '#c8c0b0', wear: ['#1a141e', '#0e0a12', '#7affd8', '#0a080c'], outfit: 'robe', hat: 'crown', cloak: '#141018', eyes: '#7affd8', eyeGlow: 3, build: 0.8 },
    phases: [
      { at: 1, attacks: ['drain', 'raise', { use: 'volley', proj: 'orb', count: 5 }, 'blink'] },
      { at: 0.6, attacks: [{ use: 'raise', what: 'phantom', count: 2 }, { use: 'beam', range: 20 }, 'nova', 'blink'], speed: 1.1, line: '"Death is a door, and I hold every key. The Arcanum was afraid to open it. I was not."' },
      { at: 0.25, elem: 'frost', attacks: [{ use: 'rain', proj: 'ice', count: 16 }, 'nova', { use: 'raise', what: 'skeleton', count: 4 }, 'drain'], speed: 1.25, line: 'Veyl tears open his phylactery. The air turns to grave-frost.' },
    ],
    res: { shadow: 0.6, light: -0.3 },
    drops: [['tome_page', 1, 3, 5], ['grave_dust', 1, 4, 6], ['phylactery', 1, 1, 1], ['weapon', 1, 'gravesong'], ['relic', 1, 'arcanist']], xp: 2600, marks: [420, 560],
    lore: 'The Arcanum\'s greatest scholar, expelled for opening the door to necromancy, and now its greatest shame. He does not need to breathe, eat or sleep, which leaves a great deal of time for revenge.',
  },
  pyrrhax: {
    name: 'Pyrrhax, the Elder Flame', lair: 'pyrrhax', plan: 'quadruped', elem: 'ember', hp: 44, atk: 2.1, speed: 7, poise: 60, level: 36, fly: 1,
    look: { head: 'wolf', color: '#9a2a12', belly: '#f0a050', len: 5.6, h: 2.8, tail: 'long', wings: '#6a1a0a', wingTip: '#ffb040', eyes: '#fff080', eyeGlow: 3, spikes: '#2a0a04', mane: '#5a1a0a' },
    phases: [
      { at: 1, attacks: ['bite', 'tail', { use: 'breath', range: 14 }, 'charge'] },
      { at: 0.65, attacks: ['bite', { use: 'breath', range: 16, cd: 6 }, { use: 'rain', proj: 'fire', count: 14 }, 'dive'], speed: 1.15, line: 'Pyrrhax takes wing, and the mesa begins to melt.' },
      { at: 0.3, attacks: [{ use: 'breath', range: 18, cd: 5 }, 'quake', { use: 'rain', proj: 'fire', count: 20, area: 10 }, { use: 'summon', what: 'dragon_whelp', count: 3 }], speed: 1.3, line: '"I burned when your kingdoms were mud huts, little lantern. I will burn when they are ash."' },
    ],
    res: { ember: 0.7, frost: -0.2 },
    drops: [['dragon_heart', 1, 1, 1], ['dragon_scale', 1, 6, 9], ['ember_core', 1, 4, 6], ['weapon', 1, 'wyrmfire_greatsword'], ['relic', 1, 'dragonslayer']], xp: 3200, marks: [520, 700],
    lore: 'The eldest of the fire dragons, who has slept on the Burning Mesa since before the first lantern. The Wyrmcult woke him with Eclipse sorcery and a very large gift of gold.',
  },
  thundermaw: {
    name: 'Thundermaw, the Storm Dragon', lair: 'thundermaw', plan: 'serpent', elem: 'volt', hp: 42, atk: 2, speed: 7, poise: 56, level: 36,
    look: { len: 12, r: 0.75, segs: 12, color: '#2a3a6a', belly: '#c8d0f0', bands: '#d8b440', fins: '#7a8aff', eyes: '#fff080', horns: '#f0e8c8', hood: '#3a4a8a' },
    phases: [
      { at: 1, attacks: ['strike', { use: 'spit', proj: 'spark' }, { use: 'rain', count: 10 }] },
      { at: 0.5, attacks: ['strike', { use: 'beam', range: 20 }, { use: 'rain', count: 16, area: 10 }, 'burrow'], speed: 1.2, line: 'Thundermaw coils into the storm clouds, and the sky answers.' },
    ],
    res: { volt: 0.7 },
    drops: [['dragon_heart', 1, 1, 1], ['dragon_scale', 1, 6, 9], ['volt_core', 1, 4, 6], ['weapon', 1, 'stormcoil_spear'], ['relic', 1, 'dragonslayer']], xp: 3200, marks: [520, 700],
    lore: 'A long storm-dragon of the Kiyoshu peaks, once honoured with offerings at every mountain shrine. The offerings stopped when the beacons died, and Thundermaw has come down to collect them.',
  },
  vinterkrone: {
    name: 'Vinterkrone, the White Wyrm', lair: 'vinterkrone', plan: 'quadruped', elem: 'frost', hp: 44, atk: 2.1, speed: 6.5, poise: 60, level: 38, fly: 1,
    look: { head: 'wolf', color: '#d8e4f0', belly: '#ffffff', len: 5.4, h: 2.7, tail: 'long', wings: '#a8c8e0', wingTip: '#ffffff', eyes: '#7ad8ff', eyeGlow: 3, spikes: '#7a9ab8' },
    phases: [
      { at: 1, attacks: ['bite', 'tail', { use: 'breath', range: 14 }, 'stomp'] },
      { at: 0.5, attacks: [{ use: 'breath', range: 16, cd: 6 }, { use: 'rain', proj: 'ice', count: 18, area: 10 }, 'dive', 'quake'], speed: 1.2, line: 'Vinterkrone rises into the blizzard. The air itself freezes.' },
    ],
    res: { frost: 0.7, ember: -0.25 },
    drops: [['dragon_heart', 1, 1, 1], ['dragon_scale', 1, 6, 9], ['frost_core', 1, 4, 6], ['weapon', 1, 'rimecrown_bow'], ['relic', 1, 'dragonslayer']], xp: 3400, marks: [540, 720],
    lore: 'The white dragon of Wyrmcrown Peak, whose wingbeats make the winters. The Skalds sing that she is the last friend Fenrir has.',
  },
  malgoroth: {
    name: 'Malgoroth, Lord of the Rift', lair: 'malgoroth', plan: 'humanoid', elem: 'ember', hp: 48, atk: 2.2, speed: 4.8, poise: 64, level: 40, weapon: 'scythe', scale: 2.4, build: 1.4, unholy: 1,
    look: { species: 'fiend', skin: '#5a1a1a', wear: ['#1a0a0a', '#0e0606', '#ff7a3a', '#0a0404'], outfit: 'armor', hairStyle: 'bald', wings: '#2a0a0a', eyes: '#ffd040', eyeGlow: 3, claws: 1 },
    phases: [
      { at: 1, attacks: ['swing', 'heavy', { use: 'breath', range: 12 }, { use: 'summon', what: 'imp', count: 4 }] },
      { at: 0.6, attacks: ['heavy', 'quake', { use: 'rain', proj: 'fire', count: 16 }, { use: 'summon', what: 'hellhound', count: 3 }], speed: 1.15, line: '"Your sun is a candle. I have come to pinch it out."' },
      { at: 0.3, elem: 'shadow', attacks: ['heavy', { use: 'beam', range: 22 }, 'nova', { use: 'summon', what: 'fiend', count: 1 }, 'charge'], speed: 1.3, line: 'The Nethergate yawns wider behind Malgoroth. Something vast looks through it.' },
    ],
    res: { ember: 0.6, light: -0.4 },
    drops: [['fiend_horn', 1, 4, 6], ['brimstone', 1, 6, 8], ['infernal_core', 1, 1, 1], ['weapon', 1, 'riftreaver'], ['relic', 1, 'dragonslayer']], xp: 4000, marks: [600, 800],
    lore: 'A lord of the Pale Below, summoned through the Nethergate by the Covenant. He has agreed to help them rule the world. He has not mentioned what happens afterwards.',
  },
  fenrir: {
    name: 'Fenrir, the Bound Wolf', lair: 'fenrir', plan: 'quadruped', elem: 'frost', hp: 56, atk: 2.3, speed: 10, poise: 70, level: 42,
    look: { head: 'wolf', color: '#5a6470', belly: '#c8d0d8', len: 7, h: 4.2, tail: 'bushy', mane: '#e8f0f8', eyes: '#7ad8ff', eyeGlow: 3.5, spikes: '#8a9aaa' },
    phases: [
      { at: 1, attacks: ['bite', 'pounce', 'stomp', { use: 'breath', range: 14 }] },
      { at: 0.66, attacks: ['bite', 'charge', { use: 'summon', what: 'fenris_wolf', count: 2 }, 'roar', { use: 'rain', proj: 'ice', count: 14 }], speed: 1.15, line: 'The last link of the chain snaps. Fenrir howls, and the glacier cracks from end to end.' },
      { at: 0.33, elem: 'gale', attacks: ['pounce', 'quake', { use: 'breath', range: 18, cd: 5 }, 'charge'], speed: 1.35, line: '"I hunted the sun before your lanterns were dreamt of. I will hunt it again."' },
    ],
    res: { frost: 0.6 },
    drops: [['fenrir_fang', 1, 2, 3], ['frost_core', 1, 5, 7], ['starmetal', 1, 2, 3], ['weapon', 1, 'gleipnir_chain'], ['relic', 1, 'wolfsbane']], xp: 4600, marks: [700, 900],
    lore: 'The great wolf who hunted the sun in the first age, bound beneath the Chainhold Glacier by a chain forged at Hammerdeep. The Covenant has cut it. If he reaches the Heartflame, he will swallow it.',
  },
  hierophant: {
    name: 'Lord Castellan Varro Dusk, the Hierophant', lair: 'hierophant', plan: 'humanoid', elem: 'shadow', hp: 64, atk: 2.4, speed: 5.4, poise: 72, level: 45, weapon: 'greatsword', finale: 1,
    look: { wear: ['#1a0e16', '#0e080c', '#d8a23a', '#0a0608'], outfit: 'armor', cloak: '#2a0a1e', hat: 'crown', hairStyle: 'short', hair: '#8a8a8a', beard: true, eyes: '#ffd040', eyeGlow: 2 },
    phases: [
      { at: 1, elem: 'shadow', attacks: ['swing', 'heavy', 'blink', 'drain', { use: 'summon', what: 'inquisitor', count: 1 }] },
      { at: 0.7, elem: 'ember', attacks: ['heavy', 'charge', { use: 'breath', range: 14 }, { use: 'summon', what: 'wyrm_zealot', count: 2 }], speed: 1.1, line: '"I gave the King Below his crown. I gave the wolf his freedom. What have you given this world, little lantern? Hope? Hope is a candle in a gale."' },
      { at: 0.4, elem: 'frost', attacks: [{ use: 'rain', proj: 'ice', count: 16 }, 'quake', { use: 'raise', what: 'phantom', count: 2 }, 'blink'], speed: 1.2, line: 'Varro drinks the stolen light of every dark beacon at once.' },
      { at: 0.15, elem: 'shadow', attacks: [{ use: 'beam', range: 24 }, 'nova', 'heavy', 'charge', { use: 'rain', proj: 'orb', count: 20, area: 12 }], speed: 1.4, line: '"Then let there be no light at all!"' },
    ],
    res: { shadow: 0.5 },
    drops: [['eclipse_sigil', 1, 5, 8], ['starmetal', 1, 4, 6], ['weapon', 1, 'eclipse_edge'], ['relic', 1, 'shadowstep']], xp: 8000, marks: [1200, 1600],
    lore: 'Lord Castellan of Highcrown, cousin to the Queen, beloved of the court, and the Hierophant of the Eclipse Covenant. He has planned the end of the world for forty years, and he is very nearly on schedule.',
  },
};

// What spawns in the wild in each region: [creature, weight, min, max].
export const SPAWNS = {
  vale: [['gloomling', 4, 2, 4], ['boggart', 3, 2, 3], ['wisp', 2, 1, 2], ['boar', 3, 1, 2], ['deer', 3, 1, 3], ['wolf', 1, 2, 3], ['rabbit', 3, 1, 3], ['fox', 2, 1, 1], ['pixie', 1, 2, 3], ['unicorn', 0.15, 1, 1]],
  aldmark: [['hollowed', 3, 1, 3], ['redcap', 3, 2, 3], ['gargoyle', 1, 1, 1], ['wolf', 3, 2, 4], ['boar', 2, 1, 2], ['deer', 2, 1, 3], ['gloomling', 2, 2, 4], ['kobold', 2, 2, 4], ['banshee', 1, 1, 1], ['skeleton', 1, 2, 3], ['rabbit', 2, 1, 2], ['hill_giant', 0.3, 1, 1]],
  saltreach: [['harpy', 3, 2, 3], ['bone_hoplite', 3, 2, 3], ['cyclops', 1, 1, 1], ['boar', 1, 1, 2], ['hollowed', 2, 1, 2], ['satyr_piper', 1, 1, 2], ['giant_crab', 2, 1, 2], ['merrow_reaver', 1, 2, 3], ['siren', 0.6, 1, 1], ['cutpurse', 1, 1, 2]],
  skaldheim: [['draugr', 3, 1, 3], ['frost_wolf', 3, 2, 4], ['troll', 1, 1, 1], ['bear', 2, 1, 1], ['hollowed', 2, 1, 2], ['elk', 2, 1, 2], ['frost_giant', 0.5, 1, 1], ['fenris_wolf', 0.4, 1, 2], ['orc_raider', 1, 2, 3], ['warg', 1, 1, 2]],
  velesk: [['rusalka', 2, 1, 2], ['kikimora', 3, 2, 3], ['leshy_sprout', 2, 1, 2], ['bear', 2, 1, 1], ['wolf', 2, 2, 4], ['deer', 2, 1, 3], ['vampire_thrall', 2, 1, 3], ['bat_swarm', 2, 2, 3], ['giant_spider', 2, 1, 2], ['will_o_wisp', 1, 1, 2], ['elk', 1, 1, 1], ['orc_raider', 1, 2, 3], ['goblin', 1, 2, 4]],
  kiyoshu: [['oni', 2, 1, 2], ['kappa', 3, 2, 3], ['yurei', 2, 1, 2], ['boar', 1, 1, 2], ['hollowed', 2, 1, 2], ['wyvern', 0.5, 1, 1], ['poltergeist', 1, 1, 2], ['fox', 1, 1, 1], ['fallen_lumen', 0.3, 1, 1]],
  qadir: [['ghoul', 3, 2, 3], ['dune_scorpion', 3, 1, 3], ['sand_wyrm', 1, 1, 1], ['manticore', 1, 1, 1], ['roc', 1, 1, 1], ['drake', 1, 1, 2], ['dragon_whelp', 1, 2, 3], ['wyrm_zealot', 1, 1, 2], ['cutpurse', 1, 1, 2]],
  suvarna: [['rakshasa', 3, 1, 3], ['vetala', 2, 1, 2], ['cobra', 2, 1, 2], ['tiger', 2, 1, 1], ['deer', 2, 1, 3], ['gloomling', 2, 2, 3], ['crocodile', 2, 1, 1], ['giant_spider', 1, 1, 2]],
  gloam: [['hollowed', 4, 2, 3], ['hollow_archer', 3, 1, 2], ['wraith', 3, 1, 2], ['hollow_beast', 3, 1, 3], ['hollow_knight', 1, 1, 1], ['gloomling', 3, 3, 5], ['imp', 2, 2, 3], ['hellhound', 2, 2, 3], ['rift_stalker', 1, 1, 2], ['fiend', 0.6, 1, 1], ['cultist', 1, 2, 3]],
};

// Camps (at camp points of interest): who holds them, by region.
export const CAMPS = {
  vale: ['bandit', 'gloomling', 'goblin'],
  aldmark: ['bandit', 'hollowed', 'kobold', 'undead'],
  saltreach: ['bandit', 'bone_hoplite', 'reavers'],
  skaldheim: ['draugr', 'hollowed', 'bloodhorn'],
  velesk: ['bandit', 'kikimora', 'crimson', 'bloodhorn'],
  kiyoshu: ['oni', 'hollowed', 'constructs'],
  qadir: ['bandit', 'ghoul', 'wyrmcult'],
  suvarna: ['bandit', 'rakshasa', 'covenant'],
  gloam: ['hollowed', 'hollow_knight', 'rift', 'covenant'],
};
export const CAMP_GROUPS = {
  bandit: [['bandit', 2, 3], ['bandit_archer', 1, 2], ['bandit_brute', 0, 1], ['cinder_adept', 0, 1]],
  gloomling: [['gloomling', 4, 6], ['hollowed', 0, 1]],
  hollowed: [['hollowed', 2, 3], ['hollow_archer', 1, 2], ['hollow_knight', 0, 1]],
  hollow_knight: [['hollow_knight', 1, 1], ['hollowed', 2, 3], ['wraith', 1, 2]],
  bone_hoplite: [['bone_hoplite', 3, 4], ['hollow_archer', 0, 2]],
  draugr: [['draugr', 2, 4], ['hollow_archer', 0, 1]],
  kikimora: [['kikimora', 3, 4], ['rusalka', 0, 1]],
  oni: [['oni', 1, 2], ['kappa', 2, 3]],
  ghoul: [['ghoul', 3, 4], ['dune_scorpion', 0, 2]],
  rakshasa: [['rakshasa', 2, 3], ['vetala', 1, 1]],
  goblin: [['goblin', 3, 5], ['goblin_archer', 1, 2], ['goblin_bomber', 0, 1]],
  kobold: [['kobold', 3, 5], ['kobold_trapper', 1, 2]],
  undead: [['skeleton', 2, 4], ['skeleton_archer', 1, 2], ['necromancer', 1, 1], ['phantom', 0, 1]],
  reavers: [['merrow_reaver', 2, 3], ['bandit_archer', 1, 2], ['siren', 0, 1]],
  bloodhorn: [['orc_raider', 2, 3], ['goblin', 1, 3], ['orc_shaman', 0, 1], ['orc_berserker', 0, 1], ['warg', 0, 2], ['ogre', 0, 1]],
  crimson: [['vampire_thrall', 2, 4], ['bat_swarm', 1, 2], ['vampire', 0, 1]],
  constructs: [['clockwork_sentinel', 2, 3], ['spark_drone', 2, 3], ['arcane_golem', 0, 1]],
  wyrmcult: [['wyrm_zealot', 2, 3], ['drake', 1, 1], ['dragon_whelp', 1, 2]],
  covenant: [['cultist', 2, 3], ['covenant_blade', 1, 2], ['necromancer', 0, 1], ['inquisitor', 0, 1]],
  rift: [['imp', 2, 3], ['hellhound', 1, 2], ['rift_stalker', 1, 1], ['fiend', 0, 1]],
};
