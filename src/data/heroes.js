// The heroes who can join the party. Each has an element, a weapon type and a
// skill (E) and burst (Q) built from the kinds in systems/skills.js:
// nova (burst around you), dash, bolt (projectiles), field (lingering area),
// shield, heal, infuse (element on your weapon), barrage (strikes over an
// area), leap, vortex (pulls in) and summon (a totem that attacks).

export const HEROES = {
  wayfarer: {
    name: 'Wayfarer', title: 'Lanternkeeper Initiate', species: 'human', region: 'vale', element: 'gale', weapon: 'sword', anyWeapon: 1,
    base: { hp: 1000, atk: 22, def: 62 }, crit: 0.05, critDmg: 0.5, burstCost: 60, skillCd: 7,
    bio: 'Sworn to the Lanternkeepers on the eve of Lanternfall, the last initiate the order took. The flames answer you as they answer no one else: at every beacon you rekindle, you learn its element.',
    // The Wayfarer's skill and burst follow the element they are attuned to.
    kits: {
      gale: {
        skill: { name: 'Rising Gale', kind: 'vortex', r: 4.5, dur: 0.6, pull: 9, tick: 0.3, mult: 0.7, finish: { r: 4.5, mult: 1.6, knock: 6 }, desc: 'Draws foes into a whirlwind, then flings them away.' },
        burst: { name: 'Tempest Lantern', kind: 'field', at: 'front', dist: 2, r: 3.6, dur: 5, tick: 0.45, mult: 0.62, pull: 5, travel: 4, desc: 'A rolling tornado that drags enemies along and swirls any element it touches.' },
      },
      ember: {
        skill: { name: 'Hearth Flare', kind: 'nova', r: 4.2, mult: 2.2, knock: 5, desc: 'A burst of lantern-fire around you.' },
        burst: { name: 'Falling Stars', kind: 'barrage', count: 10, area: 6, dist: 7, mult: 1.0, interval: 0.16, r: 2.4, desc: 'Burning shards of the first lantern rain down ahead.' },
      },
      tide: {
        skill: { name: 'Wellspring', kind: 'heal', pct: 0.14, nova: { r: 3.8, mult: 1.5 }, desc: 'Heals the party and splashes nearby foes.' },
        burst: { name: 'Riverflood', kind: 'dash', dist: 10, width: 3.5, mult: 2.8, wave: 1, desc: 'A great wave rushes forward, soaking everything.' },
      },
      frost: {
        skill: { name: 'Rime Lance', kind: 'bolt', count: 3, spread: 0.25, speed: 26, mult: 1.0, pierce: 1, desc: 'Three spears of ice that pierce through lines of foes.' },
        burst: { name: 'Long Night', kind: 'field', at: 'self', r: 6, dur: 7, tick: 1, mult: 0.7, slow: 0.4, desc: 'A biting cold settles around you, freezing the soaked and slowing all.' },
      },
      volt: {
        skill: { name: 'Stormlight', kind: 'summon', dur: 10, interval: 1.2, range: 12, mult: 0.9, proj: 'spark', desc: 'Sets a storm-lantern that zaps nearby foes.' },
        burst: { name: 'Thunderhead', kind: 'barrage', count: 14, area: 7, dist: 0, mult: 0.8, interval: 0.14, r: 2.2, desc: 'Lightning strikes all around you.' },
      },
    },
    look: { species: 'human', hairStyle: 'short', wear: ['#3a5a4a', '#4a3a2e', '#ffd27a', '#3a2a1e'], outfit: 'coat', cloak: '#2a3a3a' },
  },
  wren: {
    name: 'Wren Mossfoot', title: 'Herbwife of Mossbrook', species: 'human', region: 'vale', element: 'tide', weapon: 'chainsickle',
    base: { hp: 1060, atk: 18, def: 64 }, crit: 0.05, critDmg: 0.5, burstCost: 60, skillCd: 9, healer: 1,
    bio: 'Mossbrook\'s herbwife, raised in the fens by a grandmother who taught her every plant and every old song. She swings a reed-sickle on a chain and can coax a spring out of dry ground.',
    skill: { name: 'Brookmend', kind: 'heal', pct: 0.16, nova: { r: 3.6, mult: 1.3 }, desc: 'Heals the whole party and splashes foes nearby.' },
    burst: { name: 'Riverbloom', kind: 'field', at: 'self', follow: 1, r: 5, dur: 10, tick: 1, mult: 0.45, heal: 0.06, desc: 'Flowers bloom around the active hero, healing allies and soaking foes.' },
    look: { species: 'human', fem: 1, skin: '#f2cba8', hair: '#b8894a', hairStyle: 'braids', wear: ['#5a8a4a', '#6a5236', '#e8d8a0', '#4a3424'], outfit: 'dress' },
  },
  brannoc: {
    name: 'Brannoc Ashford', title: 'Knight of the Dawn Order', species: 'human', region: 'aldmark', element: 'ember', weapon: 'greatsword',
    base: { hp: 1260, atk: 21, def: 78 }, crit: 0.05, critDmg: 0.5, burstCost: 50, skillCd: 10,
    bio: 'A young knight of Aldmark who swore his oath on the night the Dawnspire went dark. Stubborn, loyal and loud, he believes the beacons can be relit if someone simply refuses to give up.',
    skill: { name: 'Dawnguard Oath', kind: 'shield', hpPct: 0.18, dur: 12, nova: { r: 3.2, mult: 1.6 }, desc: 'A shield of sunlight for the active hero, and a flare that burns nearby foes.' },
    burst: { name: 'Sunrise Cleave', kind: 'infuse', dur: 10, atkPct: 0.25, nova: { r: 5, mult: 3.0, knock: 7 }, desc: 'A blazing cleave; his blade burns for a while after.' },
    look: { species: 'human', skin: '#e0ad86', hair: '#3a2a1e', hairStyle: 'short', wear: ['#2a4a7a', '#3a3a40', '#d8b440', '#2a2420'], outfit: 'armor', cloak: '#2a4a7a' },
  },
  ione: {
    name: 'Ione Tidesong', title: 'Navigator of the Republic', species: 'merrow', region: 'saltreach', element: 'volt', weapon: 'glaive',
    base: { hp: 1000, atk: 24, def: 60 }, crit: 0.05, critDmg: 0.6, burstCost: 70, skillCd: 8,
    bio: 'The best navigator in Saltreach, and the only one who sails toward storms. Merrow say she was born in one; she says she just likes the noise.',
    skill: { name: 'Stormcall Javelin', kind: 'bolt', count: 1, speed: 32, mult: 2.6, pierce: 1, aoe: 2.2, desc: 'Hurls a javelin of lightning that pierces and bursts.' },
    burst: { name: 'Squall Line', kind: 'barrage', count: 12, area: 6, dist: 7, mult: 0.95, interval: 0.15, r: 2.2, desc: 'Calls down a line of lightning strikes ahead.' },
    look: { species: 'merrow', fem: 1, hair: '#e8e4dc', hairStyle: 'long', wear: ['#2f6f9a', '#e8e2d4', '#d8b440', '#6a4a30'], outfit: 'wrap' },
  },
  thyra: {
    name: 'Thyra Anvilsong', title: 'Runesmith of Hrimgard', species: 'dvergr', region: 'skaldheim', element: 'frost', weapon: 'hammer',
    base: { hp: 1180, atk: 23, def: 82 }, crit: 0.05, critDmg: 0.5, burstCost: 60, skillCd: 9,
    bio: 'A Dvergr runesmith who sings to her forge. She has strong opinions about steel, stronger ones about cowards, and a laugh you can hear across a fjord.',
    skill: { name: 'Rime Anvil', kind: 'leap', dist: 6, r: 4, mult: 2.6, desc: 'Leaps forward and brings her hammer down in a burst of frost.' },
    burst: { name: "Winter's Forge", kind: 'summon', dur: 10, interval: 1.0, range: 5, mult: 0.85, pulse: 1, defPct: 0.3, desc: 'Raises a forge of ice that pulses frost and hardens the party.' },
    look: { species: 'dvergr', fem: 1, skin: '#e8b896', hair: '#8a3a22', hairStyle: 'braids', wear: ['#4a5a6a', '#3a3028', '#d8d0c0', '#2e241c'], outfit: 'apron' },
  },
  milena: {
    name: 'Milena Brezka', title: 'Huntress of the Birchwood', species: 'aelfar', region: 'velesk', element: 'gale', weapon: 'bow',
    base: { hp: 940, atk: 24, def: 58 }, crit: 0.05, critDmg: 0.6, burstCost: 60, skillCd: 8,
    bio: 'An Aelfar huntress who has walked the Velesk forests for two hundred years and still finds them surprising. Quiet, exact, and fond of terrible puns.',
    skill: { name: 'Birchwind Volley', kind: 'bolt', count: 5, spread: 0.45, speed: 34, mult: 0.8, desc: 'Looses a fan of wind-arrows.' },
    burst: { name: 'Grove Gale', kind: 'vortex', at: 'front', dist: 8, r: 5, dur: 6, pull: 6, tick: 0.5, mult: 0.5, desc: 'A whirlwind that holds foes in place and swirls their elements.' },
    look: { species: 'aelfar', fem: 1, hair: '#e8e4dc', hairStyle: 'pony', wear: ['#3f6a3a', '#4a3a2e', '#e8e2d4', '#2a2420'], outfit: 'tunic', cloak: '#2e4a2a' },
  },
  rin: {
    name: 'Rin Kagehara', title: 'Swordmaster of Kazehana', species: 'vulpkin', region: 'kiyoshu', element: 'volt', weapon: 'katana',
    base: { hp: 960, atk: 26, def: 58 }, crit: 0.1, critDmg: 0.5, burstCost: 70, skillCd: 6,
    bio: 'A white-furred Vulpkin of the Kagehara school, sworn to a lord who died at Lanternfall. Now she serves the balance itself, which she finds is a much harder master.',
    skill: { name: 'Foxfire Step', kind: 'dash', dist: 8, width: 2.4, mult: 2.0, desc: 'Flashes forward in a streak of lightning, cutting everything in the way.' },
    burst: { name: 'Thousand Cuts', kind: 'barrage', count: 9, area: 3, dist: 2.5, mult: 0.75, interval: 0.09, r: 2.6, finish: { r: 4.2, mult: 2.2 }, desc: 'A storm of cuts too quick to see, ending in a thunderclap.' },
    look: { species: 'vulpkin', fem: 1, skin: '#e6ddd0', hair: '#e8e4dc', hairStyle: 'pony', wear: ['#2e3a5a', '#2a2a30', '#b23a2a', '#2a2420'], outfit: 'coat' },
  },
  samira: {
    name: 'Samira Qasimi', title: 'Dancer of the Twin Suns', species: 'kestrin', region: 'qadir', element: 'ember', weapon: 'daggers',
    base: { hp: 980, atk: 25, def: 56 }, crit: 0.05, critDmg: 0.7, burstCost: 60, skillCd: 7,
    bio: 'A Kestrin blade-dancer from the Sunspire observatory, where dances are prayers and prayers are mathematics. She can recite every star chart in Qadir, and frequently does.',
    skill: { name: 'Sunflare Pirouette', kind: 'nova', r: 3.4, mult: 1.9, infuse: 6, desc: 'Spins in a ring of fire; her blades keep burning for a few seconds.' },
    burst: { name: 'Twin Suns Rising', kind: 'field', at: 'self', follow: 1, r: 3.2, dur: 8, tick: 0.4, mult: 0.45, critBuff: 0.15, desc: 'Two burning suns orbit her, scorching anything that comes close.' },
    look: { species: 'kestrin', fem: 1, skin: '#b8ad98', wear: ['#a84a2a', '#e0d0b0', '#d8b440', '#6a4a30'], outfit: 'wrap' },
  },
  anand: {
    name: 'Anand Kesari', title: 'Monk of the Lotus Wheel', species: 'taurkin', region: 'suvarna', element: 'tide', weapon: 'staff',
    base: { hp: 1120, atk: 20, def: 70 }, crit: 0.05, critDmg: 0.5, burstCost: 80, skillCd: 10, healer: 1,
    bio: 'A gentle Taurkin monk who has taken a vow never to strike first. Fortunately, the Hollow always does. He brews the best tea in Suvarna and will tell you so.',
    skill: { name: 'Monsoon Wheel', kind: 'field', at: 'front', dist: 4, r: 4, dur: 6, tick: 1, mult: 0.6, desc: 'A turning wheel of rain that keeps foes soaked.' },
    burst: { name: 'Lotus Deluge', kind: 'nova', r: 7, mult: 3.4, healAll: 0.2, desc: 'A great wave of river water that crashes down on foes and heals the party.' },
    look: { species: 'taurkin', skin: '#a88a6a', hairStyle: 'bald', wear: ['#e8902a', '#e8dcc0', '#d8b440', '#6a4a30'], outfit: 'robe' },
  },
  sylvara: {
    name: 'Sylvara Moonvale', title: 'Archmage of Silverbough', species: 'aelfar', region: 'velesk', element: 'frost', weapon: 'staff',
    base: { hp: 920, atk: 26, def: 56 }, crit: 0.05, critDmg: 0.5, burstCost: 70, skillCd: 8,
    bio: 'Lady Erethil\'s niece, and the youngest Aelfar ever to earn a starred robe at the Arcanum. She is elegant, precise and very used to being the cleverest person in the room. She is learning, slowly, to enjoy it when she is not.',
    skill: { name: 'Glacial Lattice', kind: 'bolt', count: 6, spread: 0.6, speed: 24, mult: 0.75, home: 3, desc: 'Six seeking shards of ice fan out and hunt nearby foes.' },
    burst: { name: 'Starfall Blizzard', kind: 'barrage', count: 16, area: 7, dist: 6, mult: 0.85, interval: 0.1, r: 2.4, slow: 0.4, desc: 'Ice and starlight crash down across a wide area, slowing all it strikes.' },
    look: { species: 'aelfar', fem: 1, skin: '#f0dcc8', hair: '#e8ecf8', hairStyle: 'long', hat: 'circlet', wear: ['#3a4a8a', '#e8e4f0', '#a8d8ff', '#2a2a40'], outfit: 'robe', cloak: '#2a3a6a' },
  },
  grukka: {
    name: 'Grukka Ironbrow', title: 'War-Daughter of the Clans', species: 'orc', region: 'skaldheim', element: 'ember', weapon: 'greataxe',
    base: { hp: 1240, atk: 25, def: 66 }, crit: 0.05, critDmg: 0.6, burstCost: 60, skillCd: 8,
    bio: 'The Great Chief\'s daughter, who will not be chief, because she would rather fight than sit. Loud, honest, kind to children and terrible to bullies. She thinks songs should be shouted.',
    skill: { name: 'Bloodfire Charge', kind: 'dash', dist: 9, width: 3, mult: 2.4, knock: 6, desc: 'Charges in a blaze of fire, bowling over everything in her way.' },
    burst: { name: 'Ulgra\'s Thunder', kind: 'infuse', dur: 12, atkPct: 0.3, nova: { r: 6, mult: 3.2, knock: 8 }, desc: 'A war-shout to the storm god: a blast of fire, then her axe burns hotter for a while.' },
    look: { species: 'orc', fem: 1, hair: '#1a1410', hairStyle: 'braids', wear: ['#7a3a1a', '#3a2a1e', '#d8b440', '#2a1a10'], outfit: 'armor', cloak: '#5a2a1a' },
  },
  vesper: {
    name: 'Vesper', title: 'The Bell\'s Quiet Daughter', species: 'nightborn', region: 'qadir', element: 'shadow', weapon: 'sai',
    base: { hp: 900, atk: 27, def: 54 }, crit: 0.1, critDmg: 0.6, burstCost: 60, skillCd: 6,
    bio: 'A Nightborn who walked out of the Crimson Court at sixteen and into the Silent Bell at seventeen. She takes no contract on the innocent, drinks no blood that is not freely given, and laughs at her own jokes before she finishes them.',
    skill: { name: 'Dusk Step', kind: 'dash', dist: 7, width: 2.2, mult: 2.2, crit: 0.3, desc: 'Steps through shadow, cutting everything she passes; this strike is far more likely to crit.' },
    burst: { name: 'Quiet Hour', kind: 'field', at: 'self', follow: 1, r: 4.5, dur: 8, tick: 0.5, mult: 0.5, drain: 0.3, desc: 'A pool of shadow around her bleeds foes and feeds the party their stolen life.' },
    look: { species: 'nightborn', fem: 1, hair: '#1a1018', hairStyle: 'pony', wear: ['#1a1a24', '#121218', '#a8203a', '#0a0a0e'], outfit: 'coat', hat: 'hood', cloak: '#14141c' },
  },
  korrin: {
    name: 'Korrin Ashscale', title: 'Paladin of the Dawnwyrm', species: 'drakari', region: 'qadir', element: 'light', weapon: 'flail',
    base: { hp: 1300, atk: 21, def: 84 }, crit: 0.05, critDmg: 0.5, burstCost: 60, skillCd: 10, healer: 1,
    bio: 'A Drakari paladin of the Order of the Scale, who believes dragons can be reasoned with, people can be better, and every fight can be won by standing in front of the right person. He is right more often than he has any business being.',
    skill: { name: 'Scaleward', kind: 'shield', hpPct: 0.2, dur: 12, nova: { r: 3.6, mult: 1.4 }, desc: 'A shield of dawnlight for the active hero and a flash that burns nearby foes.' },
    burst: { name: 'Dawnwyrm\'s Mercy', kind: 'nova', r: 6.5, mult: 3.0, healAll: 0.25, desc: 'He calls the light of the first dawn: it burns foes, purges the unholy and heals the whole party.' },
    look: { species: 'drakari', skin: '#b88a4a', wear: ['#d8b440', '#4a3a2a', '#fff0a8', '#2a2018'], outfit: 'armor', cloak: '#8a2a1a' },
  },
};

export const HERO_ORDER = ['wayfarer', 'wren', 'brannoc', 'ione', 'thyra', 'milena', 'rin', 'samira', 'anand', 'sylvara', 'grukka', 'vesper', 'korrin'];
export const HERO_MAX_LEVEL = 60;
export const xpForLevel = (l) => Math.round(60 * Math.pow(l, 1.65));

// Stats at a level (before weapon and relics).
export function heroBase(hero, level) {
  const g = 1 + 0.11 * (level - 1);
  return { hp: Math.round(hero.base.hp * g), atk: Math.round(hero.base.atk * g), def: Math.round(hero.base.def * g) };
}
