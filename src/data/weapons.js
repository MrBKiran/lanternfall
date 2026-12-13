// Weapon types (each with its own moveset) and the named weapons of Aurelan.
// The Wayfarer can wield any type; companions keep to their own.
//
// A move: pose (see actors/moves.js), dur (s), hit (s, or a list for multi-hits),
// mult (x ATK), range (m), arc (radians, 6.3 = all round), lunge (m forward),
// poise (stagger power), proj (fires a projectile instead of a melee hit).

export const WEAPON_TYPES = {
  sword: {
    name: 'Sword', hand: 'r', model: 'sword', speed: 1,
    combo: [
      { pose: 'slashR', dur: 0.4, hit: 0.17, mult: 0.46, range: 2.4, arc: 2.0, lunge: 0.7 },
      { pose: 'slashL', dur: 0.4, hit: 0.17, mult: 0.48, range: 2.4, arc: 2.0, lunge: 0.7 },
      { pose: 'thrust', dur: 0.44, hit: 0.2, mult: 0.58, range: 2.9, arc: 0.7, lunge: 1.3 },
      { pose: 'kick', dur: 0.4, hit: 0.18, mult: 0.4, range: 2.0, arc: 1.4, lunge: 0.5, poise: 2 },
      { pose: 'overhead', dur: 0.6, hit: 0.3, mult: 0.85, range: 2.6, arc: 1.3, lunge: 0.9, poise: 3 },
    ],
    charged: { pose: 'spin', dur: 0.62, hit: [0.2, 0.36], mult: 0.6, range: 2.7, arc: 6.3, stamina: 20 },
    plunge: 1.6,
  },
  greatsword: {
    name: 'Greatsword', hand: 'r', model: 'greatsword', speed: 0.8,
    combo: [
      { pose: 'slashR', dur: 0.62, hit: 0.3, mult: 0.8, range: 3.0, arc: 2.4, lunge: 0.8, poise: 3 },
      { pose: 'slashL', dur: 0.62, hit: 0.3, mult: 0.84, range: 3.0, arc: 2.4, lunge: 0.8, poise: 3 },
      { pose: 'overhead', dur: 0.78, hit: 0.4, mult: 1.25, range: 3.1, arc: 1.4, lunge: 1.0, poise: 5 },
    ],
    charged: { pose: 'whirl', dur: 1.2, hit: [0.25, 0.5, 0.75, 1.0], mult: 0.45, range: 3.2, arc: 6.3, stamina: 32, heavy: 1 },
    plunge: 2.2, heavy: 1,
  },
  katana: {
    name: 'Curved Blade', hand: 'r', model: 'katana', speed: 1.15,
    combo: [
      { pose: 'slashR', dur: 0.34, hit: 0.14, mult: 0.4, range: 2.5, arc: 1.9, lunge: 0.8 },
      { pose: 'slashL', dur: 0.34, hit: 0.14, mult: 0.42, range: 2.5, arc: 1.9, lunge: 0.8 },
      { pose: 'uppercut', dur: 0.4, hit: 0.16, mult: 0.48, range: 2.4, arc: 1.4, lunge: 0.5 },
      { pose: 'thrust', dur: 0.38, hit: 0.16, mult: 0.5, range: 3.1, arc: 0.6, lunge: 1.6 },
      { pose: 'iai', dur: 0.62, hit: 0.32, mult: 0.95, range: 3.4, arc: 1.6, lunge: 2.6, poise: 3 },
    ],
    charged: { pose: 'iai', dur: 0.7, hit: 0.36, mult: 1.3, range: 4.5, arc: 1.0, lunge: 5.5, stamina: 22 },
    plunge: 1.6,
  },
  glaive: {
    name: 'Polearm', hand: 'r', model: 'glaive', speed: 1,
    combo: [
      { pose: 'thrust', dur: 0.4, hit: 0.17, mult: 0.44, range: 3.6, arc: 0.6, lunge: 0.8 },
      { pose: 'thrust', dur: 0.36, hit: 0.15, mult: 0.44, range: 3.6, arc: 0.6, lunge: 0.6 },
      { pose: 'slashR', dur: 0.48, hit: 0.22, mult: 0.62, range: 3.4, arc: 2.6, lunge: 0.5 },
      { pose: 'twirl', dur: 0.6, hit: [0.18, 0.36], mult: 0.4, range: 3.0, arc: 6.3, lunge: 0.2 },
      { pose: 'overhead', dur: 0.6, hit: 0.3, mult: 0.9, range: 3.6, arc: 1.0, lunge: 1.0, poise: 3 },
    ],
    charged: { pose: 'vault', dur: 0.66, hit: 0.4, mult: 1.15, range: 3.4, arc: 2.2, lunge: 3.0, stamina: 25 },
    plunge: 1.7,
  },
  hammer: {
    name: 'Hammer', hand: 'r', model: 'hammer', speed: 0.78,
    combo: [
      { pose: 'slashR', dur: 0.62, hit: 0.32, mult: 0.85, range: 2.7, arc: 2.2, lunge: 0.6, poise: 4 },
      { pose: 'uppercut', dur: 0.6, hit: 0.3, mult: 0.88, range: 2.6, arc: 1.6, lunge: 0.6, poise: 4 },
      { pose: 'slam', dur: 0.82, hit: 0.42, mult: 1.4, range: 3.2, arc: 6.3, lunge: 0.5, poise: 6, quake: 1 },
    ],
    charged: { pose: 'whirl', dur: 1.2, hit: [0.25, 0.5, 0.75, 1.0], mult: 0.5, range: 3.0, arc: 6.3, stamina: 32, heavy: 1 },
    plunge: 2.4, heavy: 1,
  },
  greataxe: {
    name: 'Greataxe', hand: 'r', model: 'greataxe', speed: 0.82,
    combo: [
      { pose: 'slashL', dur: 0.6, hit: 0.3, mult: 0.82, range: 2.9, arc: 2.3, lunge: 0.7, poise: 3 },
      { pose: 'slashR', dur: 0.6, hit: 0.3, mult: 0.86, range: 2.9, arc: 2.3, lunge: 0.7, poise: 3 },
      { pose: 'spin', dur: 0.7, hit: [0.25, 0.45], mult: 0.6, range: 3.0, arc: 6.3, lunge: 0.4, poise: 3 },
      { pose: 'overhead', dur: 0.8, hit: 0.42, mult: 1.35, range: 3.0, arc: 1.3, lunge: 1.0, poise: 5 },
    ],
    charged: { pose: 'whirl', dur: 1.2, hit: [0.25, 0.5, 0.75, 1.0], mult: 0.48, range: 3.1, arc: 6.3, stamina: 32, heavy: 1 },
    plunge: 2.3, heavy: 1,
  },
  staff: {
    name: 'Staff', hand: 'r', model: 'staff', speed: 1.05,
    combo: [
      { pose: 'thrust', dur: 0.36, hit: 0.15, mult: 0.38, range: 2.8, arc: 0.8, lunge: 0.6 },
      { pose: 'slashL', dur: 0.38, hit: 0.16, mult: 0.4, range: 2.8, arc: 2.2, lunge: 0.5 },
      { pose: 'twirl', dur: 0.55, hit: [0.16, 0.32], mult: 0.34, range: 2.8, arc: 6.3, lunge: 0.3 },
      { pose: 'kick', dur: 0.38, hit: 0.17, mult: 0.38, range: 2.0, arc: 1.4, lunge: 0.6, poise: 2 },
      { pose: 'slam', dur: 0.62, hit: 0.32, mult: 0.82, range: 2.9, arc: 6.3, lunge: 0.4, poise: 3 },
    ],
    charged: { pose: 'vault', dur: 0.62, hit: 0.38, mult: 1.05, range: 3.0, arc: 2.4, lunge: 3.2, stamina: 22 },
    plunge: 1.7,
  },
  scythe: {
    name: 'Scythe', hand: 'r', model: 'scythe', speed: 0.92,
    combo: [
      { pose: 'slashR', dur: 0.5, hit: 0.24, mult: 0.6, range: 3.2, arc: 2.6, lunge: 0.6 },
      { pose: 'slashL', dur: 0.5, hit: 0.24, mult: 0.62, range: 3.2, arc: 2.6, lunge: 0.6 },
      { pose: 'whirl', dur: 0.8, hit: [0.2, 0.4, 0.6], mult: 0.38, range: 3.2, arc: 6.3, lunge: 0.6 },
      { pose: 'overhead', dur: 0.66, hit: 0.32, mult: 1.0, range: 3.3, arc: 1.2, lunge: 1.0, poise: 3 },
    ],
    charged: { pose: 'spin', dur: 0.7, hit: [0.22, 0.42], mult: 0.75, range: 3.5, arc: 6.3, stamina: 24 },
    plunge: 1.8,
  },
  daggers: {
    name: 'Twin Daggers', hand: 'both', model: 'daggers', speed: 1.35,
    combo: [
      { pose: 'dualR', dur: 0.26, hit: 0.1, mult: 0.3, range: 2.0, arc: 1.8, lunge: 0.6 },
      { pose: 'dualL', dur: 0.26, hit: 0.1, mult: 0.3, range: 2.0, arc: 1.8, lunge: 0.6 },
      { pose: 'dualX', dur: 0.36, hit: [0.1, 0.2], mult: 0.26, range: 2.1, arc: 1.6, lunge: 0.7 },
      { pose: 'kick', dur: 0.34, hit: 0.15, mult: 0.34, range: 2.0, arc: 1.4, lunge: 0.5, poise: 2 },
      { pose: 'spin', dur: 0.46, hit: [0.14, 0.28], mult: 0.36, range: 2.3, arc: 6.3, lunge: 0.6 },
      { pose: 'dualX', dur: 0.48, hit: [0.14, 0.26], mult: 0.48, range: 2.3, arc: 1.6, lunge: 1.2, poise: 2 },
    ],
    charged: { pose: 'dashcut', dur: 0.5, hit: 0.24, mult: 1.0, range: 2.6, arc: 1.4, lunge: 5.0, stamina: 18 },
    plunge: 1.4,
  },
  sai: {
    name: 'Sai', hand: 'both', model: 'sai', speed: 1.3,
    combo: [
      { pose: 'jabR', dur: 0.26, hit: 0.1, mult: 0.32, range: 2.0, arc: 1.0, lunge: 0.5 },
      { pose: 'jabL', dur: 0.26, hit: 0.1, mult: 0.32, range: 2.0, arc: 1.0, lunge: 0.5 },
      { pose: 'dualX', dur: 0.36, hit: [0.1, 0.2], mult: 0.28, range: 2.1, arc: 1.6, lunge: 0.6 },
      { pose: 'uppercut', dur: 0.4, hit: 0.17, mult: 0.5, range: 2.1, arc: 1.4, lunge: 0.5, poise: 3 },
    ],
    charged: { pose: 'dashcut', dur: 0.5, hit: 0.24, mult: 0.95, range: 2.4, arc: 1.4, lunge: 4.5, stamina: 18 },
    plunge: 1.4,
  },
  claws: {
    name: 'Claws', hand: 'both', model: 'claws', speed: 1.4,
    combo: [
      { pose: 'jabR', dur: 0.24, hit: 0.09, mult: 0.28, range: 1.8, arc: 1.4, lunge: 0.5 },
      { pose: 'jabL', dur: 0.24, hit: 0.09, mult: 0.28, range: 1.8, arc: 1.4, lunge: 0.5 },
      { pose: 'dualX', dur: 0.32, hit: [0.09, 0.18], mult: 0.26, range: 1.9, arc: 1.8, lunge: 0.6 },
      { pose: 'uppercut', dur: 0.36, hit: 0.15, mult: 0.42, range: 1.9, arc: 1.4, lunge: 0.4, poise: 2 },
      { pose: 'kick', dur: 0.36, hit: 0.16, mult: 0.42, range: 2.0, arc: 1.4, lunge: 0.6, poise: 3 },
    ],
    charged: { pose: 'spin', dur: 0.5, hit: [0.15, 0.3], mult: 0.6, range: 2.4, arc: 6.3, stamina: 18 },
    plunge: 1.4,
  },
  chainsickle: {
    name: 'Chain-Sickle', hand: 'r', model: 'chainsickle', speed: 1.05,
    combo: [
      { pose: 'slashR', dur: 0.36, hit: 0.15, mult: 0.38, range: 2.2, arc: 1.8, lunge: 0.6 },
      { pose: 'lash', dur: 0.5, hit: 0.24, mult: 0.5, range: 5.0, arc: 0.6, lunge: 0.0 },
      { pose: 'whirl', dur: 0.7, hit: [0.2, 0.4, 0.6], mult: 0.32, range: 4.2, arc: 6.3, lunge: 0.0 },
      { pose: 'lash', dur: 0.55, hit: 0.26, mult: 0.7, range: 5.5, arc: 0.6, lunge: 0.0, poise: 3, pull: 1 },
    ],
    charged: { pose: 'whirl', dur: 0.9, hit: [0.2, 0.4, 0.6, 0.8], mult: 0.36, range: 4.6, arc: 6.3, stamina: 24 },
    plunge: 1.5,
  },
  flail: {
    name: 'Flail', hand: 'r', model: 'flail', speed: 1.25,
    combo: [
      { pose: 'slashR', dur: 0.3, hit: 0.12, mult: 0.34, range: 2.4, arc: 1.8, lunge: 0.5 },
      { pose: 'slashL', dur: 0.3, hit: 0.12, mult: 0.34, range: 2.4, arc: 1.8, lunge: 0.5 },
      { pose: 'twirl', dur: 0.5, hit: [0.14, 0.28, 0.42], mult: 0.26, range: 2.6, arc: 6.3, lunge: 0.3 },
      { pose: 'overhead', dur: 0.46, hit: 0.22, mult: 0.62, range: 2.6, arc: 1.2, lunge: 0.7, poise: 3 },
    ],
    charged: { pose: 'twirl', dur: 0.8, hit: [0.15, 0.3, 0.45, 0.6], mult: 0.34, range: 2.8, arc: 6.3, stamina: 22 },
    plunge: 1.5,
  },
  bow: {
    name: 'Bow', hand: 'l', model: 'bow', speed: 1, ranged: 1,
    combo: [
      { pose: 'shoot', dur: 0.36, hit: 0.16, mult: 0.42, range: 40, proj: 'arrow' },
      { pose: 'shoot', dur: 0.36, hit: 0.16, mult: 0.44, range: 40, proj: 'arrow' },
      { pose: 'shoot', dur: 0.4, hit: 0.18, mult: 0.5, range: 40, proj: 'arrow', multi: 2 },
      { pose: 'shoot', dur: 0.5, hit: 0.24, mult: 0.62, range: 40, proj: 'arrow' },
    ],
    charged: { pose: 'aim', dur: 0.9, hit: 0.85, mult: 1.6, range: 60, proj: 'arrow', elemental: 1, stamina: 0 },
    plunge: 1.3,
  },
};

// Rarity: 1 Common, 2 Fine, 3 Rare, 4 Epic, 5 Legendary.
export const RARITY = [
  null,
  { name: 'Common', color: '#b8b8b0', atk: 23 },
  { name: 'Fine', color: '#7ac87a', atk: 31 },
  { name: 'Rare', color: '#5aa0e8', atk: 38 },
  { name: 'Epic', color: '#b878e8', atk: 42 },
  { name: 'Legendary', color: '#f0b840', atk: 46 },
];
export const WEAPON_MAX_LEVEL = 50;
export const weaponAtk = (rarity, level) => Math.round(RARITY[rarity].atk * (1 + 0.16 * (level - 1)));

// Named weapons. sub: a secondary stat at level 1 (grows 2.5x by level 50).
// bonus: a passive in plain stats. colors: metal, grip, gem, edge.
const W = (id, type, rarity, name, sub, bonus, text, colors = {}, from = null) => ({ id, type, rarity, name, sub, bonus, text, colors, from });
export const WEAPONS = Object.fromEntries([
  // Swords
  W('wayfarer_blade', 'sword', 1, "Wayfarer's Blade", null, {}, 'A plain blade given to every new Lanternkeeper. It has seen many roads.'),
  W('arming_sword', 'sword', 2, 'Mossbrook Arming Sword', { atkPct: 0.05 }, { dmg: 0.06 }, 'Forged by the Mossbrook smith from good Vale iron.', { grip: '#5a3a22' }),
  W('dawnsteel', 'sword', 3, 'Dawnsteel Longsword', { critDmg: 0.1 }, { skillDmg: 0.16 }, 'Carried by knights of the Dawn Order. It glows faintly at sunrise.', { metal: '#e8e0c8', gem: '#ffd27a' }),
  W('tideglass', 'sword', 4, 'Tideglass Sabre', { recharge: 0.1 }, { burstDmg: 0.2, recharge: 0.1 }, 'Saltreach glass-smiths folded sea-glass into its steel. It hums near the shore.', { metal: '#9ad8e8', gem: '#2f8aba' }),
  W('lanternheart', 'sword', 5, 'Lanternheart', { critRate: 0.05 }, { atkPct: 0.2, dmg: 0.1 }, 'Forged from the shards of the Heartflame. It burns with every light you have rekindled.', { metal: '#fff0c8', gem: '#ffb040', edge: '#ffe8a0' }, 'story'),
  // Greatswords
  W('woodcutter', 'greatsword', 2, "Woodcutter's Greatblade", { defPct: 0.06 }, { dmg: 0.06 }, 'More cleaver than sword, but it fells more than trees.', { grip: '#6a4a2a' }),
  W('zweihander', 'greatsword', 3, 'Highcrown Zweihander', { atkPct: 0.07 }, { shield: 0.2 }, 'The two-handed sword of the Highcrown palace guard.'),
  W('emberwake', 'greatsword', 4, 'Emberwake Claymore', { critRate: 0.04 }, { elemDmg: 0.16 }, 'Quenched in the forge-fires of Greywatch; its edge never quite cools.', { metal: '#c8a890', gem: '#ff7a3a', edge: '#ffb08a' }),
  W('dawnbreaker', 'greatsword', 5, 'Dawnbreaker', { atkPct: 0.1 }, { atkPct: 0.16, dmg: 0.12 }, 'The sword of Aldmark\'s first queen, lost at Lanternfall and found again.', { metal: '#f0e8d0', gem: '#ffd27a', edge: '#fff8e0' }, 'story'),
  // Curved blades
  W('ronin_edge', 'katana', 2, "Ronin's Edge", { critRate: 0.02 }, { dmg: 0.06 }, 'A wandering swordsman\'s blade, notched but true.'),
  W('mistcutter', 'katana', 3, 'Mistcutter', { recharge: 0.08 }, { skillDmg: 0.18 }, 'Said to cut the morning mist so cleanly it does not close again.', { metal: '#d8e0e8' }),
  W('shadowcleaver', 'katana', 4, 'Shadowcleaver', { critDmg: 0.12 }, { critRate: 0.08 }, 'Kiyoshu smiths fold its steel a thousand times; you can see the layers like smoke.', { metal: '#4a4a58', edge: '#c8c8e8', gem: '#b23a2a' }),
  W('thousand_petals', 'katana', 5, 'Thousand Petals', { critRate: 0.05 }, { critDmg: 0.2, burstDmg: 0.16 }, 'When it is drawn, the sakura in Kazehana are said to bloom early.', { metal: '#f0d8e0', gem: '#ff8ab0', edge: '#ffffff' }, 'story'),
  // Polearms
  W('harbour_pike', 'glaive', 2, 'Pike of the Harbour Watch', { hpPct: 0.06 }, { dmg: 0.06 }, 'Standard issue for the Saltreach harbour watch.'),
  W('doru', 'glaive', 3, 'Saltreach Doru', { atkPct: 0.07 }, { chargedDmg: 0.2 }, 'A leaf-bladed spear of the Republic\'s citizen-soldiers.', { metal: '#c8a060' }),
  W('stormcaller', 'glaive', 4, 'Stormcaller Glaive', { recharge: 0.1 }, { burstDmg: 0.24 }, 'Lightning seeks its blade in a storm, and the blade welcomes it.', { metal: '#b8b0e8', gem: '#c77dff' }),
  W('tidecrest_trident', 'glaive', 5, 'Tidecrest Trident', { critDmg: 0.12 }, { elemDmg: 0.2, hpPct: 0.1 }, 'A relic of the Tidemother\'s temple on Thessa Isle.', { metal: '#8ad0e8', gem: '#2f8aba' }, 'story'),
  // Hammers
  W('smith_maul', 'hammer', 2, "Smith's Maul", { defPct: 0.08 }, { dmg: 0.06 }, 'It has shaped more horseshoes than skulls. So far.'),
  W('runehammer', 'hammer', 3, 'Rune-Hammer of Ulfstead', { atkPct: 0.07 }, { skillDmg: 0.18 }, 'Dvergr runes along the haft glow when it strikes true.', { metal: '#8a8a96', gem: '#a8e4ff' }),
  W('avalanche', 'hammer', 4, 'Avalanche', { defPct: 0.12 }, { dmg: 0.16, shield: 0.2 }, 'Its head was cut from a glacier that never melts.', { metal: '#d8ecf8', gem: '#a8e4ff' }),
  W('hearthfire_anvil', 'hammer', 5, 'Hearthfire Anvil', { atkPct: 0.1 }, { atkPct: 0.2, defPct: 0.2 }, 'A Dvergr king\'s anvil, put on a haft when the beacons fell.', { metal: '#c88a5a', gem: '#ff7a3a' }, 'story'),
  // Greataxes
  W('bearded_axe', 'greataxe', 2, 'Bearded Axe', { atkPct: 0.05 }, { dmg: 0.06 }, 'A long-hafted Skald axe with a hooked blade.'),
  W('skalds_bite', 'greataxe', 3, "Skald's Bite", { critRate: 0.03 }, { dmg: 0.12 }, 'Every notch in the blade has its own verse.'),
  W('rimecleaver', 'greataxe', 4, 'Rimecleaver', { critDmg: 0.12 }, { elemDmg: 0.16 }, 'Taken from a frost giant\'s hoard. It is always cold to the touch.', { metal: '#c8e8f8', gem: '#a8e4ff' }),
  // Staves
  W('pilgrim_staff', 'staff', 2, "Pilgrim's Staff", { hpPct: 0.06 }, { heal: 0.08 }, 'Worn smooth by a thousand miles of pilgrim roads.'),
  W('quarterstaff', 'staff', 3, "Monk's Quarterstaff", { atkPct: 0.07 }, { chargedDmg: 0.2 }, 'Ironwood bound in brass, used in the temple training yards.', { gem: '#d8b440' }),
  W('monsoon_wheel', 'staff', 4, 'Wheel of Monsoons', { recharge: 0.1 }, { burstDmg: 0.2, heal: 0.1 }, 'Rain falls wherever it is planted.', { gem: '#3aa8ff' }),
  W('lotus_ascendant', 'staff', 5, 'Lotus Ascendant', { critRate: 0.05 }, { dmg: 0.16, recharge: 0.12 }, 'A golden lotus blooms at its tip when its bearer is calm.', { gem: '#f0b840', grip: '#8a3a2a' }, 'story'),
  // Scythes
  W('harvester', 'scythe', 2, 'Harvester', { atkPct: 0.05 }, { dmg: 0.06 }, 'A farm scythe, sharpened for a different harvest.'),
  W('moonreaper', 'scythe', 4, 'Moonreaper', { critDmg: 0.12 }, { chargedDmg: 0.3 }, 'Its blade catches moonlight even on moonless nights.', { metal: '#d8d8f0' }),
  W('mire_widow', 'scythe', 4, 'Widow of the Mire', { atkPct: 0.1 }, { reactDmg: 0.3 }, 'Pulled from the Mirebound Pool, still dripping.', { metal: '#6a7a6a', gem: '#8a4ab8' }),
  // Twin daggers
  W('twin_knives', 'daggers', 2, 'Twin Knives', { critRate: 0.02 }, { dmg: 0.06 }, 'A matched pair, balanced for throwing, better for not.'),
  W('dune_fangs', 'daggers', 3, 'Dune Fangs', { critDmg: 0.08 }, { critRate: 0.06 }, 'Curved like a scorpion\'s sting; Qadiri caravan guards swear by them.', { metal: '#d8c8a0' }),
  W('mirage_pair', 'daggers', 4, 'Mirage Pair', { recharge: 0.1 }, { skillDmg: 0.24 }, 'In the heat they seem to be in two places at once.', { metal: '#e8d8b8', gem: '#ff7a3a' }),
  W('sun_and_shade', 'daggers', 5, 'Sunfire and Shade', { critRate: 0.05 }, { critDmg: 0.24, dmg: 0.1 }, 'One blade gold, one black: the Twin Suns made steel.', { metal: '#f0c860', gem: '#2a2a3a' }, 'story'),
  // Sai, claws, chain-sickles, flails
  W('iron_sai', 'sai', 2, 'Iron Sai', { defPct: 0.06 }, { dmg: 0.06 }, 'Temple guards\' weapons, good for catching blades.'),
  W('guardian_sai', 'sai', 3, 'Temple Guardian Sai', { atkPct: 0.07 }, { shield: 0.25 }, 'Carried by the guardians of the Lotus temples.', { metal: '#d8b440' }),
  W('lightning_tines', 'sai', 4, 'Lightning Tines', { critDmg: 0.12 }, { elemDmg: 0.18 }, 'The prongs crackle when the air is heavy with storm.', { metal: '#b8b0e8', gem: '#c77dff' }),
  W('tiger_claws', 'claws', 2, 'Tiger Claws', { critRate: 0.02 }, { dmg: 0.06 }, 'Steel claws on a leather grip, after the jungle cats of Suvarna.'),
  W('jungle_talons', 'claws', 3, 'Jungle Talons', { atkPct: 0.07 }, { critRate: 0.06 }, 'Light and wicked; favoured by Suvarna\'s temple wardens.'),
  W('cinder_talons', 'claws', 4, 'Cinder Talons', { critDmg: 0.12 }, { elemDmg: 0.18 }, 'Their tips glow like coals after a fight.', { metal: '#c88a5a', gem: '#ff7a3a' }),
  W('reaping_chain', 'chainsickle', 2, 'Reaping Chain', { hpPct: 0.06 }, { heal: 0.06 }, 'A sickle on a chain: a farmer\'s tool turned weapon in the hungry years.'),
  W('marsh_sickle', 'chainsickle', 3, 'Marsh Sickle', { recharge: 0.08 }, { heal: 0.12 }, 'Used to cut reeds in the Vale fens, and other things.', { gem: '#3aa8ff' }),
  W('spirit_binder', 'chainsickle', 4, 'Spirit-Binder Chain', { hpPct: 0.1 }, { heal: 0.15, burstDmg: 0.16 }, 'Its links are engraved with prayers to keep wandering spirits from straying.', { metal: '#d8d8e8', gem: '#5ee0b0' }),
  W('ironwood_flail', 'flail', 2, 'Ironwood Flail', { atkPct: 0.05 }, { dmg: 0.06 }, 'Two ironwood batons on a short chain.'),
  W('twin_thunder', 'flail', 4, 'Twin Thunder', { critRate: 0.04 }, { elemDmg: 0.16 }, 'Each strike rolls like distant thunder.', { gem: '#c77dff' }),
  // Bows
  W('hunter_bow', 'bow', 2, "Hunter's Bow", { atkPct: 0.05 }, { dmg: 0.06 }, 'A simple yew bow for deer and wolves.'),
  W('birch_longbow', 'bow', 3, 'Birchwood Longbow', { critRate: 0.03 }, { chargedDmg: 0.24 }, 'Aelfar-made from white birch; it never warps in the rain.', { grip: '#e8e0d0' }),
  W('windwhisper', 'bow', 4, 'Windwhisper', { recharge: 0.1 }, { chargedDmg: 0.3, elemDmg: 0.1 }, 'Its arrows sing as they fly, so the wind knows where to carry them.', { grip: '#7ac8a0', gem: '#5ee0b0' }),
  // ---- Forged at the anvil (data/magic.js CRAFT.forge) ------------------------------------
  W('dvergr_runehammer', 'hammer', 3, 'Dvergr Runehammer', { defPct: 0.08 }, { skillDmg: 0.18, shield: 0.15 }, 'Hammerdeep runes run down its haft. They glow when it is about to hit something.', { metal: '#a8b8c8', gem: '#7ad8ff' }, 'forge'),
  W('moonvale_longbow', 'bow', 3, 'Moonvale Longbow', { critRate: 0.03 }, { chargedDmg: 0.24, critDmg: 0.1 }, 'An Aelfar bow of moon-silver and silk. It is very quiet.', { grip: '#e8e8f0', gem: '#c8d8ff' }, 'forge'),
  W('ironbrow_cleaver', 'greataxe', 3, 'Ironbrow Cleaver', { atkPct: 0.07 }, { normalDmg: 0.2 }, 'An orc war-axe, hung with tusks. It is heavier than it looks, and it looks heavy.', { metal: '#8a7a6a', grip: '#5a3a22' }, 'forge'),
  W('nightshade_daggers', 'daggers', 3, 'Nightshade Fangs', { critDmg: 0.1 }, { critRate: 0.06, dmg: 0.08 }, 'Silver blades with venom grooves, favoured by the Lampless.', { metal: '#d8d8e8', gem: '#7ad04a' }, 'forge'),
  W('bone_reaper', 'scythe', 3, 'Bone Reaper', { atkPct: 0.07 }, { shadowDmg: 0.2 }, 'A scythe with a blade of polished bone. Necromancers find it comforting. Nobody else does.', { metal: '#e8e0c8', gem: '#7affd8' }, 'forge'),
  W('sunforged_blade', 'sword', 4, 'Sunforged Blade', { critRate: 0.04 }, { lightDmg: 0.24, dmg: 0.08 }, 'Silver forged around a Lumen halo-shard. It shines in the dark and burns the unholy.', { metal: '#fff4d8', gem: '#ffd27a', edge: '#ffffff' }, 'forge'),
  W('aether_lance', 'glaive', 4, 'Aether Lance', { recharge: 0.1 }, { burstDmg: 0.2, chargedDmg: 0.2 }, 'A Concord spear with an aether coil in the haft. It hums, and then it crackles.', { metal: '#b8864a', gem: '#7ad8ff', edge: '#c8f0ff' }, 'forge'),
  W('starsteel_katana', 'katana', 4, 'Starsteel Katana', { critRate: 0.05 }, { critDmg: 0.2, elemDmg: 0.1 }, 'Folded starsteel; the pattern in the blade is a map of the night sky.', { metal: '#c8d0e8', edge: '#ffffff', gem: '#7a8aff' }, 'forge'),
  W('dragonsteel_greatsword', 'greatsword', 5, 'Dragonsteel Greatsword', { atkPct: 0.1 }, { atkPct: 0.18, emberDmg: 0.2 }, 'Forged at Hammerdeep from dragon scale and dragonheart. It is never cold.', { metal: '#8a2a1a', gem: '#ffb040', edge: '#ff7a3a' }, 'forge'),
  // ---- Taken from great foes ---------------------------------------------------------------
  W('clockwork_maul', 'hammer', 4, 'Clockwork Maul', { atkPct: 0.08 }, { skillDmg: 0.2, recharge: 0.1 }, 'Gizzik\'s royal hammer: gears spin up as you swing and release with a bang.', { metal: '#b8864a', gem: '#ffd040' }, 'boss'),
  W('bloodhorn_cleaver', 'greataxe', 4, 'Bloodhorn', { critDmg: 0.12 }, { atkPct: 0.12, normalDmg: 0.2 }, 'Skarza\'s war-axe, red as a sunset. The orcs will be glad to see it in better hands.', { metal: '#7a2a1a', grip: '#2a1a10', gem: '#ff3a2a' }, 'boss'),
  W('abyssal_trident', 'glaive', 4, 'Abyssal Trident', { hpPct: 0.08 }, { tideDmg: 0.24, heal: 0.1 }, 'Pried from the Deepmaw\'s hide. Queen Nerissa says it was stolen from her grandmother.', { metal: '#2a4a6a', gem: '#7ad8ff', edge: '#a8e8ff' }, 'boss'),
  W('crimson_waltz', 'katana', 5, 'Crimson Waltz', { critDmg: 0.14 }, { lifesteal: 0.03, critRate: 0.08 }, 'Count Morvaine\'s sword. It leads, if you let it, like a dance partner.', { metal: '#2a1018', edge: '#ff3a5a', gem: '#a8203a' }, 'boss'),
  W('silent_fang', 'daggers', 5, 'Silent Fang', { critRate: 0.06 }, { critDmg: 0.24, shadowDmg: 0.15 }, 'Whisper\'s blades. They make no sound when drawn, swung, or sheathed.', { metal: '#1a1a22', edge: '#c8c8ff', gem: '#8a5ab8' }, 'boss'),
  W('dawnwing_glaive', 'glaive', 5, 'Dawnwing', { recharge: 0.12 }, { lightDmg: 0.24, burstDmg: 0.2 }, 'Aelith\'s glaive, cleansed of shadow. The Lumen gave it to you; she would have wanted that.', { metal: '#fff4d8', gem: '#ffd27a', edge: '#ffffff' }, 'boss'),
  W('jotun_cleaver', 'greataxe', 5, 'Jotun Cleaver', { defPct: 0.1 }, { frostDmg: 0.24, shield: 0.25 }, 'A frost giant\'s knife, which makes it a very large axe for anybody else.', { metal: '#a8c8e0', gem: '#7ad8ff', edge: '#e8f8ff' }, 'boss'),
  W('gravesong', 'scythe', 5, 'Gravesong', { critRate: 0.05 }, { shadowDmg: 0.28, skillDmg: 0.15 }, 'Veyl\'s scythe. It sings softly, and the dead hum along.', { metal: '#1a141e', gem: '#7affd8', edge: '#a8ffe8' }, 'boss'),
  W('wyrmfire_greatsword', 'greatsword', 5, 'Wyrmfire', { critRate: 0.05 }, { emberDmg: 0.3, burstDmg: 0.15 }, 'Forged in the breath of Pyrrhax. It sets the air on fire when you swing it fast.', { metal: '#5a1a0a', gem: '#ffd040', edge: '#ff7a3a' }, 'boss'),
  W('stormcoil_spear', 'glaive', 5, 'Stormcoil', { critDmg: 0.14 }, { voltDmg: 0.3, normalDmg: 0.15 }, 'Thundermaw\'s horn on a dragon-bone haft. Clouds gather when you raise it.', { metal: '#2a3a6a', gem: '#fff080', edge: '#c8d0ff' }, 'boss'),
  W('rimecrown_bow', 'bow', 5, 'Rimecrown', { critRate: 0.06 }, { frostDmg: 0.28, chargedDmg: 0.25 }, 'Strung with Vinterkrone\'s whisker. The arrows arrive before the cold does.', { grip: '#d8e4f0', gem: '#7ad8ff' }, 'boss'),
  W('riftreaver', 'scythe', 5, 'Riftreaver', { atkPct: 0.1 }, { atkPct: 0.16, elemDmg: 0.16 }, 'Malgoroth\'s scythe, which cuts small holes in the world. Try not to fall in.', { metal: '#1a0a0a', gem: '#ff7a3a', edge: '#ffb040' }, 'boss'),
  W('gleipnir_chain', 'chainsickle', 5, 'Fetterbane', { critRate: 0.06 }, { frostDmg: 0.2, critDmg: 0.2 }, 'Forged from the last unbroken links of the chain that held Fenrir. It remembers what it bound.', { metal: '#c8d0d8', gem: '#7ad8ff', edge: '#ffffff' }, 'boss'),
  W('eclipse_edge', 'sword', 5, 'Eclipse Edge', { critDmg: 0.16 }, { atkPct: 0.2, lightDmg: 0.15, shadowDmg: 0.15 }, 'The Hierophant\'s blade: half gold, half black. It belongs to dawn and dusk both.', { metal: '#1a1018', edge: '#ffd27a', gem: '#d8a23a' }, 'boss'),
  // ---- New heroes' starting arms ------------------------------------------------------------
  W('moonsilver_staff', 'staff', 3, 'Moonsilver Staff', { recharge: 0.08 }, { elemDmg: 0.16 }, 'An Arcanum archmage\'s staff, its crystal grown from Silverbough moonlight.', { grip: '#e8e8f0', gem: '#a8d8ff' }),
  W('chieftain_axe', 'greataxe', 3, 'Ironbrow Chieftain-Axe', { atkPct: 0.07 }, { normalDmg: 0.16 }, 'A great axe passed from chief to chief. It has been re-hafted eleven times.', { metal: '#8a7a6a', grip: '#3a2418', gem: '#d8b440' }),
  W('bell_sai', 'sai', 3, 'Bellmaker Sai', { critRate: 0.04 }, { critDmg: 0.16 }, 'Silent Bell sai, weighted so that they never clink.', { metal: '#2a2a34', gem: '#8a5ab8' }),
  W('scaleguard_flail', 'flail', 3, 'Scaleguard Morningstar', { defPct: 0.08 }, { shield: 0.2, lightDmg: 0.1 }, 'A Drakari paladin\'s flail; the head is a dragon\'s heart wrought in gold.', { metal: '#d8b440', gem: '#fff0a8' }),
  W('aurora_string', 'bow', 5, 'Aurora String', { critDmg: 0.12 }, { atkPct: 0.16, chargedDmg: 0.3 }, 'Strung with light from the northern sky over Skaldheim.', { grip: '#8ad0ff', gem: '#c77dff' }, 'story'),
].map((w) => [w.id, w]));

// Starting weapon per hero type.
export const STARTER = { sword: 'wayfarer_blade', greatsword: 'woodcutter', katana: 'ronin_edge', glaive: 'harbour_pike', hammer: 'smith_maul', greataxe: 'bearded_axe', staff: 'pilgrim_staff', scythe: 'harvester', daggers: 'twin_knives', sai: 'iron_sai', claws: 'tiger_claws', chainsickle: 'reaping_chain', flail: 'ironwood_flail', bow: 'hunter_bow' };
// Ever-lasting starting arms for the heroes who join later.
export const HERO_STARTER = { sylvara: 'moonsilver_staff', grukka: 'chieftain_axe', vesper: 'bell_sai', korrin: 'scaleguard_flail' };
