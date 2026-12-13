// Magic and craft: the eight Paths of power (classes) and their spells,
// familiars, weapon runes, and the recipes of the alchemist, the forge, the
// artificer's bench and the enchanter's table. Everything here is original.
//
// A Path is learned from a trainer (see data/npcs.js, role 'trainer'). Your
// rank in it (1..10) rises with Path XP earned in battle; spells unlock at
// ranks 1, 3, 6 and 9. Spells cost mana and are cast with X (V cycles them),
// whoever is the active hero: the Lantern carries the Path, not the hand.
// Spell kinds are shared with hero skills (systems/skills.js), plus: minion
// (allies that fight), blink, stealth, buff, mark, drain, trap, chain, zone.

export const SCHOOLS = {
  martial: { name: 'Martial Arts', color: '#d8c8a8', desc: 'Steel, discipline and the will to stand.' },
  elemental: { name: 'Elementalism', color: '#7a8aff', desc: 'The five elements, called and shaped.' },
  necromancy: { name: 'Necromancy', color: '#7affd8', desc: 'The forbidden art of death and what lies past it. Taught only behind the Arcanum\'s locked door, and never openly.' },
  summoning: { name: 'Summoning', color: '#c88aff', desc: 'Calling spirits, beasts and elementals to fight beside you.' },
  shadow: { name: 'Shadowcraft', color: '#8a5ab8', desc: 'The quiet arts of the Lampless and the Silent Bell.' },
  radiance: { name: 'Radiance', color: '#fff0a8', desc: 'The holy light of the Dawn, granted to the faithful.' },
  artifice: { name: 'Artifice', color: '#c8964a', desc: 'Magic engineering: spells bound into brass, steam and aether.' },
  alchemy: { name: 'Alchemy', color: '#7ad04a', desc: 'Transmutation, elixirs and things that go bang.' },
};

export const PATHS = {
  warden: {
    name: 'Spellblade', school: 'martial', trainer: 'garrick', color: '#d8c8a8',
    desc: 'Warriors who bind a little magic into every swing. Tough, simple and very hard to knock down.',
    passive: { per: { defPct: 0.02, atkPct: 0.01 }, text: '+2% DEF and +1% ATK per rank.' },
    spells: ['iron_will', 'cleaving_arc', 'warcry', 'earthsplitter'],
  },
  sorcerer: {
    name: 'Sorcerer', school: 'elemental', trainer: 'quill', color: '#7a8aff',
    desc: 'Masters of raw elemental force. Sorcery takes the element of whichever hero casts it.',
    passive: { per: { elemDmg: 0.025 }, mana: 0.04, text: '+2.5% Elemental DMG and +4% mana regeneration per rank.' },
    spells: ['arcane_bolt', 'chain_lightning', 'frost_nova', 'meteor'],
  },
  necromancer: {
    name: 'Necromancer', school: 'necromancy', trainer: 'morwen', color: '#7affd8', secret: 1,
    desc: 'Raise the dead to fight for you and drink the life of your foes. The Arcanum forbids it; the Covenant welcomes it. You will have to decide what you are.',
    passive: { per: { shadowDmg: 0.03 }, minions: 1, text: '+3% Umbra DMG per rank; one more minion at rank 5 and 10.' },
    spells: ['bone_spear', 'raise_dead', 'life_siphon', 'grave_bloom'],
  },
  summoner: {
    name: 'Summoner', school: 'summoning', trainer: 'ysabeau', color: '#c88aff',
    desc: 'Call spirit-beasts, elementals and guardians to fight at your side. Your familiar grows stronger with you.',
    passive: { per: { summonDmg: 0.04 }, text: '+4% damage dealt by summons and familiars per rank.' },
    spells: ['spirit_wolf', 'elemental_sprite', 'guardian_golem', 'phoenix'],
  },
  assassin: {
    name: 'Assassin', school: 'shadow', trainer: 'bellwarden', color: '#8a5ab8', secret: 1,
    desc: 'Strike from the dark and vanish. Taught by the Silent Bell to those who prove they take only the guilty.',
    passive: { per: { critRate: 0.012, critDmg: 0.03 }, text: '+1.2% Crit Rate and +3% Crit DMG per rank.' },
    spells: ['shadowstep', 'smoke_veil', 'venom_blades', 'death_mark'],
  },
  templar: {
    name: 'Templar', school: 'radiance', trainer: 'solenne', color: '#fff0a8',
    desc: 'Holy warriors of the Dawn, sworn to shield the weak and burn the unholy. Their light heals as surely as it smites.',
    passive: { per: { heal: 0.02, lightDmg: 0.03 }, text: '+2% Healing and +3% Radiance DMG per rank.' },
    spells: ['smite', 'radiant_aegis', 'consecrate', 'judgment'],
  },
  artificer: {
    name: 'Artificer', school: 'artifice', trainer: 'brunhild', color: '#c8964a',
    desc: 'Magic, measured. Turrets, mines, rockets and a brass colossus, courtesy of the Brass Concord.',
    passive: { per: { summonDmg: 0.03, recharge: 0.015 }, text: '+3% turret and construct DMG and +1.5% Energy Recharge per rank.' },
    spells: ['spark_turret', 'shock_mine', 'rocket_volley', 'brass_colossus'],
  },
  alchemist: {
    name: 'Alchemist', school: 'alchemy', trainer: 'pellam', color: '#7ad04a',
    desc: 'Flasks of fire, frost and healing mist, and a mutagen that turns you into something with claws for a while.',
    passive: { per: { reactDmg: 0.04 }, potions: 0.05, text: '+4% Reaction DMG per rank; potions heal 5% more per rank.' },
    spells: ['fire_flask', 'healing_mist', 'frost_flask', 'mutagen'],
  },
};
export const PATH_MAX_RANK = 10;
export const PATH_SPELL_RANKS = [1, 3, 6, 9];
export const pathXpToNext = (rank) => Math.round(120 * Math.pow(rank, 1.5));
export const MANA_MAX = 100;
export const MANA_REGEN = 3.5; // per second, more out of combat

// elem 'self' = the element of the hero who casts it.
export const SPELLS = {
  // Spellblade
  iron_will: { name: 'Iron Will', path: 'warden', mana: 20, cd: 14, kind: 'buff', dur: 8, stats: { defPct: 0.35 }, poiseImmune: 1, desc: 'Steel your body: +35% DEF and you cannot be staggered for 8 seconds.' },
  cleaving_arc: { name: 'Cleaving Arc', path: 'warden', mana: 25, cd: 6, kind: 'bolt', elem: 'phys', count: 1, speed: 22, mult: 2.4, pierce: 9, proj: 'slash', desc: 'Send a wave of force from your blade that cuts through every foe in a line.' },
  warcry: { name: 'Warcry', path: 'warden', mana: 30, cd: 20, kind: 'buff', dur: 10, stats: { atkPct: 0.3 }, taunt: 8, nova: { r: 6, mult: 0.8, knock: 3 }, desc: 'A roar that staggers foes, draws their attention and gives the party +30% ATK.' },
  earthsplitter: { name: 'Earthsplitter', path: 'warden', mana: 45, cd: 18, kind: 'barrage', elem: 'phys', count: 7, area: 1.2, dist: 2, line: 2.4, mult: 1.6, interval: 0.07, r: 2.4, knock: 5, desc: 'Drive your weapon into the ground and split the earth in a long line.' },
  // Sorcerer
  arcane_bolt: { name: 'Arcane Bolt', path: 'sorcerer', mana: 12, cd: 1.2, kind: 'bolt', elem: 'self', count: 1, speed: 30, mult: 1.5, home: 4, desc: 'A seeking bolt of your element.' },
  chain_lightning: { name: 'Chain Lightning', path: 'sorcerer', mana: 30, cd: 8, kind: 'chain', elem: 'volt', jumps: 5, range: 9, mult: 1.3, desc: 'Lightning leaps from foe to foe, up to six of them.' },
  frost_nova: { name: 'Frost Nova', path: 'sorcerer', mana: 30, cd: 12, kind: 'nova', elem: 'frost', r: 6, mult: 1.8, slow: 0.5, slowDur: 4, desc: 'A ring of frost bursts from you, slowing everything it touches.' },
  meteor: { name: 'Meteor', path: 'sorcerer', mana: 60, cd: 24, kind: 'zone', elem: 'ember', at: 'target', r: 6, delay: 1.4, mult: 6.5, knock: 8, telegraph: 1, desc: 'Call down a falling star on the area you aim at.' },
  // Necromancer
  bone_spear: { name: 'Bone Spear', path: 'necromancer', mana: 15, cd: 2.5, kind: 'bolt', elem: 'shadow', count: 1, speed: 34, mult: 2.0, pierce: 4, proj: 'spike', desc: 'A lance of bone that pierces through lines of foes.' },
  raise_dead: { name: 'Raise Dead', path: 'necromancer', mana: 40, cd: 20, kind: 'minion', what: 'skeleton', count: 2, dur: 40, desc: 'Raise two skeletal warriors to fight for you. More as your rank grows.' },
  life_siphon: { name: 'Life Siphon', path: 'necromancer', mana: 30, cd: 10, kind: 'drain', elem: 'shadow', range: 12, dur: 2.5, tick: 0.25, mult: 0.45, heal: 0.4, desc: 'Drain the life from a foe and pour it into your party.' },
  grave_bloom: { name: 'Grave Bloom', path: 'necromancer', mana: 55, cd: 22, kind: 'barrage', elem: 'shadow', count: 10, area: 6, dist: 6, mult: 1.3, interval: 0.12, r: 2.4, desc: 'Black flowers of bone erupt across the battlefield.' },
  // Summoner
  spirit_wolf: { name: 'Spirit Wolf', path: 'summoner', mana: 30, cd: 16, kind: 'minion', what: 'spirit_wolf', count: 1, dur: 30, desc: 'Call a spirit wolf to hunt beside you.' },
  elemental_sprite: { name: 'Elemental Sprite', path: 'summoner', mana: 25, cd: 14, kind: 'summon', elem: 'self', dur: 14, interval: 0.9, range: 14, mult: 0.8, proj: 'orb', desc: 'A sprite of your element that pelts nearby foes.' },
  guardian_golem: { name: 'Guardian Golem', path: 'summoner', mana: 50, cd: 30, kind: 'minion', what: 'stone_guardian', count: 1, dur: 40, taunt: 1, desc: 'A great stone guardian that draws enemies to itself.' },
  phoenix: { name: 'Phoenix', path: 'summoner', mana: 70, cd: 40, kind: 'minion', what: 'phoenix', count: 1, dur: 20, revive: 1, desc: 'A phoenix rains fire on your foes; if a hero falls while it flies, it brings them back.' },
  // Assassin
  shadowstep: { name: 'Shadowstep', path: 'assassin', mana: 18, cd: 5, kind: 'blink', elem: 'shadow', range: 16, behind: 1, mult: 2.2, crit: 1, desc: 'Step through the shadows behind a foe and strike; this blow always crits.' },
  smoke_veil: { name: 'Smoke Veil', path: 'assassin', mana: 25, cd: 18, kind: 'stealth', dur: 5, nextMult: 2.5, desc: 'Vanish in smoke. Foes lose you, and your next blow deals 250% damage.' },
  venom_blades: { name: 'Venom Blades', path: 'assassin', mana: 25, cd: 16, kind: 'infuse', elem: 'tide', dur: 10, poison: 0.25, desc: 'Coat your weapon in venom: every hit poisons for 25% ATK over 4 seconds.' },
  death_mark: { name: 'Death Mark', path: 'assassin', mana: 50, cd: 24, kind: 'mark', elem: 'shadow', dur: 8, amp: 0.35, burst: 3.0, desc: 'Mark a foe: it takes 35% more damage, and when the mark fades it bursts for what it suffered.' },
  // Templar
  smite: { name: 'Smite', path: 'templar', mana: 15, cd: 3, kind: 'zone', elem: 'light', at: 'target', r: 2.6, delay: 0.25, mult: 2.4, desc: 'A pillar of light strikes the foe you face. Unholy foes burn twice over.' },
  radiant_aegis: { name: 'Radiant Aegis', path: 'templar', mana: 30, cd: 15, kind: 'shield', elem: 'light', hpPct: 0.25, dur: 12, desc: 'A shield of dawnlight that absorbs 25% of max HP.' },
  consecrate: { name: 'Consecrate', path: 'templar', mana: 40, cd: 20, kind: 'field', elem: 'light', at: 'self', r: 5.5, dur: 8, tick: 1, mult: 0.6, heal: 0.03, desc: 'Hallow the ground: foes inside burn, allies inside heal.' },
  judgment: { name: 'Judgment', path: 'templar', mana: 70, cd: 30, kind: 'barrage', elem: 'light', count: 12, area: 7, dist: 0, mult: 1.6, interval: 0.1, r: 2.6, desc: 'The Dawn passes judgment: pillars of light fall all around you.' },
  // Artificer
  spark_turret: { name: 'Spark Turret', path: 'artificer', mana: 25, cd: 14, kind: 'summon', elem: 'volt', dur: 15, interval: 0.7, range: 15, mult: 0.7, proj: 'spark', model: 'turret', desc: 'Deploy a brass turret that zaps foes.' },
  shock_mine: { name: 'Shock Mine', path: 'artificer', mana: 20, cd: 8, kind: 'trap', elem: 'volt', count: 3, r: 3, mult: 2.2, arm: 0.8, dur: 30, desc: 'Drop three mines that explode when foes step near.' },
  rocket_volley: { name: 'Rocket Volley', path: 'artificer', mana: 40, cd: 16, kind: 'barrage', elem: 'ember', count: 10, area: 5, dist: 9, mult: 1.2, interval: 0.09, r: 2.2, desc: 'A rack of aether rockets screams down on the area ahead.' },
  brass_colossus: { name: 'Brass Colossus', path: 'artificer', mana: 70, cd: 40, kind: 'minion', what: 'brass_colossus', count: 1, dur: 30, taunt: 1, desc: 'Build a brass colossus that stomps and beams your enemies.' },
  // Alchemist
  fire_flask: { name: 'Fire Flask', path: 'alchemist', mana: 15, cd: 4, kind: 'bolt', elem: 'ember', count: 1, speed: 16, lob: 1, aoe: 3, mult: 1.8, proj: 'bomb', desc: 'Lob a flask of alchemical fire.' },
  healing_mist: { name: 'Healing Mist', path: 'alchemist', mana: 30, cd: 16, kind: 'field', elem: 'tide', at: 'self', follow: 1, r: 5, dur: 8, tick: 1, mult: 0.2, heal: 0.04, desc: 'A cloud of restorative mist that follows you.' },
  frost_flask: { name: 'Frost Flask', path: 'alchemist', mana: 20, cd: 8, kind: 'bolt', elem: 'frost', count: 1, speed: 16, lob: 1, aoe: 4, mult: 1.6, proj: 'bomb', slow: 0.5, slowDur: 4, desc: 'Lob a flask that shatters into freezing fog.' },
  mutagen: { name: 'Mutagen', path: 'alchemist', mana: 60, cd: 40, kind: 'buff', dur: 15, stats: { atkPct: 0.4, critRate: 0.15 }, speed: 1.25, beast: 1, desc: 'Drink a mutagen and become a clawed beast for 15 seconds: +40% ATK, +15% Crit, faster.' },
};

// Allies summoned by spells (they fight for you).
export const MINIONS = {
  skeleton: { name: 'Bone Thrall', plan: 'humanoid', hp: 0.6, atk: 0.6, speed: 4.4, weapon: 'sword', look: { skin: '#e8e0c8', wear: ['#c8c0a8', '#a8a088', '#7affd8', '#8a8270'], outfit: 'rags', hairStyle: 'bald', eyes: '#7affd8', eyeGlow: 2, build: 0.7 }, attacks: ['swing'] },
  spirit_wolf: { name: 'Spirit Wolf', plan: 'quadruped', hp: 0.8, atk: 0.9, speed: 9, look: { head: 'wolf', color: '#a8c8ff', belly: '#e8f0ff', len: 1.5, h: 0.95, tail: 'bushy', eyes: '#ffffff', eyeGlow: 2 }, attacks: ['bite', 'pounce'], glow: '#a8c8ff' },
  stone_guardian: { name: 'Stone Guardian', plan: 'humanoid', hp: 2.5, atk: 0.8, speed: 3.6, scale: 1.8, build: 1.7, look: { skin: '#8a8a7a', wear: ['#7a7a6a', '#6a6a5a', '#c88aff', '#5a5a4a'], outfit: 'armor', hairStyle: 'bald', eyes: '#c88aff', eyeGlow: 2 }, attacks: ['heavy', 'stomp'] },
  phoenix: { name: 'Phoenix', plan: 'flyer', hp: 1, atk: 1.2, speed: 8, fly: 1, look: { head: 'bird', color: '#ff7a3a', wing: '#ffb040', tip: '#fff080', span: 2.2, eyes: '#fff080', eyeGlow: 2 }, attacks: [{ use: 'rain', proj: 'fire', count: 4, cd: 3 }, 'swoop'], glow: '#ff9a3a' },
  brass_colossus: { name: 'Brass Colossus', plan: 'humanoid', hp: 3, atk: 1.2, speed: 3.4, scale: 2.2, build: 1.9, look: { skin: '#b8864a', wear: ['#a87a3a', '#8a6a3a', '#7ad8ff', '#5a4a2a'], outfit: 'armor', hairStyle: 'bald', eyes: '#7ad8ff', eyeGlow: 3 }, attacks: ['heavy', 'stomp', { use: 'beam', range: 14 }] },
};

// Familiars follow the active hero, help a little in a fight and a lot outside one.
export const FAMILIARS = {
  lantern_wisp: { name: 'Lantern Wisp', plan: 'floater', look: { form: 'wisp', color: '#ffd27a', glow: 1.6, size: 0.35 }, passive: { staminaRegen: 0.15 }, text: 'Lights your way; stamina recovers 15% faster.', source: 'Given by Warden Aldis when you join the Lanternkeepers.' },
  hearth_owl: { name: 'Hearth Owl', plan: 'flyer', look: { head: 'bird', color: '#8a6a4a', wing: '#a88a6a', span: 0.7, eyes: '#ffd040', eyeGlow: 0.6 }, passive: { reveal: 60 }, text: 'Spots chests and gathering spots within 60 m on the minimap.', source: 'Bought from the familiar keeper at the Starfall Arcanum.', price: 600 },
  shadow_cat: { name: 'Shadow Cat', plan: 'quadruped', look: { head: 'cat', color: '#1a1820', belly: '#2a2830', len: 0.55, h: 0.3, tail: 'long', eyes: '#7ad04a', eyeGlow: 1.4 }, passive: { critRate: 0.04 }, text: '+4% Crit Rate. It also hates the Covenant, which is a good sign.', source: 'Found in the Lampless hideout, if you are kind to it.' },
  ember_sprite: { name: 'Ember Sprite', plan: 'floater', look: { form: 'wisp', color: '#ff8a3a', glow: 1.8, size: 0.32 }, attack: { elem: 'ember', mult: 0.25, interval: 2.2, range: 10, proj: 'fire' }, text: 'Flicks little bolts of fire at your foes.', source: 'Bought from the familiar keeper at the Starfall Arcanum.', price: 900 },
  foxfire: { name: 'Foxfire Spirit', plan: 'quadruped', look: { head: 'wolf', color: '#7ad8ff', belly: '#e8f8ff', len: 0.6, h: 0.32, tail: 'bushy', eyes: '#ffffff', eyeGlow: 2 }, passive: { luck: 0.15 }, text: 'Brings luck: 15% more drops from monsters and chests.', source: 'A gift from the spirits of Kiyoshu.' },
  pocket_drake: { name: 'Pocket Drake', plan: 'quadruped', look: { head: 'wolf', color: '#b85a2a', belly: '#f0c080', len: 0.55, h: 0.3, tail: 'long', wings: '#8a3a1a', wingTip: '#ffb040', eyes: '#ffd040', eyeGlow: 1 }, attack: { elem: 'ember', mult: 0.35, interval: 3, range: 7, breath: 1 }, text: 'A tiny dragon that breathes tiny (painful) fire.', source: 'Hatched from a whelp egg on the Burning Mesa.' },
  storm_raven: { name: 'Storm Raven', plan: 'flyer', look: { head: 'bird', color: '#1a1a24', wing: '#2a2a3a', tip: '#c77dff', span: 0.7, eyes: '#c77dff', eyeGlow: 1.2 }, passive: { markDmg: 0.06 }, text: 'Circles the foe you strike; it takes 6% more damage.', source: 'Bought from the familiar keeper at the Starfall Arcanum.', price: 750 },
  clockwork_beetle: { name: 'Clockwork Beetle', plan: 'quadruped', look: { head: 'bear', color: '#b8864a', belly: '#7ad8ff', len: 0.4, h: 0.2, girth: 1.8, tail: 'short', eyes: '#7ad8ff', eyeGlow: 2 }, passive: { magnet: 8 }, text: 'Fetches loot and gathering items from 8 m away.', source: 'Built at an artificer\'s bench.' },
  glimmer_pixie: { name: 'Glimmer Pixie', plan: 'humanoid', look: { species: 'fae', scale: 0.6, wear: ['#f0c8ff', '#c8a8e8', '#ffffff', '#8a6aa8'], outfit: 'dress', hairStyle: 'long', hair: '#ffe8f8' }, passive: { regen: 0.004 }, text: 'Sprinkles fairy dust: the active hero slowly heals.', source: 'Sent by the Thistle Queen to those who help the Glimmer Court.' },
  frost_pup: { name: 'Fenris Pup', plan: 'quadruped', look: { head: 'wolf', color: '#e8f0f8', belly: '#ffffff', len: 0.6, h: 0.35, tail: 'bushy', eyes: '#7ad8ff', eyeGlow: 1.6 }, attack: { elem: 'frost', mult: 0.4, interval: 2.6, range: 4, bite: 1 }, text: 'A cub of the Bound Wolf\'s line who chose you instead. It bites with frost.', source: 'Found on the Chainhold Glacier after Fenrir falls.' },
};

// Runes: inscribed on a weapon at the enchanter's table. One rune per weapon.
export const RUNES = {
  rune_ember: { name: 'Rune of Cinders', infuse: 'ember', chance: 0.25, mult: 0.35, text: 'Hits have a 25% chance to burst for 35% ATK as Ember damage.' },
  rune_tide: { name: 'Rune of the Deep', infuse: 'tide', chance: 0.25, mult: 0.35, text: 'Hits have a 25% chance to splash for 35% ATK as Tide damage.' },
  rune_gale: { name: 'Rune of Wind', infuse: 'gale', chance: 0.25, mult: 0.35, text: 'Hits have a 25% chance to gust for 35% ATK as Gale damage.' },
  rune_frost: { name: 'Rune of Rime', infuse: 'frost', chance: 0.25, mult: 0.35, text: 'Hits have a 25% chance to chill for 35% ATK as Frost damage.' },
  rune_volt: { name: 'Rune of Thunder', infuse: 'volt', chance: 0.25, mult: 0.35, text: 'Hits have a 25% chance to spark for 35% ATK as Volt damage.' },
  rune_light: { name: 'Rune of Dawn', infuse: 'light', chance: 0.25, mult: 0.4, text: 'Hits have a 25% chance to flare for 40% ATK as Radiance damage.' },
  rune_shadow: { name: 'Rune of Umbra', infuse: 'shadow', chance: 0.25, mult: 0.35, lifesteal: 0.3, text: 'Hits have a 25% chance to drain 35% ATK as Umbra damage.' },
  rune_keen: { name: 'Rune of Keenness', stats: { critRate: 0.08, critDmg: 0.16 }, text: '+8% Crit Rate and +16% Crit DMG.' },
  rune_blood: { name: 'Rune of Thirst', lifesteal: 0.04, text: 'Heal for 4% of the damage your blows deal.' },
  rune_swift: { name: 'Rune of Haste', speed: 0.12, text: 'Attack 12% faster.' },
};

// Recipes at each station: { makes | weapon | rune, n, needs: { item: count }, marks, rank, path }.
// Stations: alchemy (alchemists, the Arcanum), forge (smiths), artifice
// (Brass Concord benches), enchant (the Arcanum enchanter). Cooking stays in items.js.
export const CRAFT = {
  alchemy: [
    { makes: 'potion', n: 2, needs: { herbs: 2, berries: 1 } },
    { makes: 'hi_potion', needs: { herbs: 2, spirit_essence: 1, honey: 1 } },
    { makes: 'mana_potion', n: 2, needs: { arcane_dust: 1, berries: 2 } },
    { makes: 'stamina_tonic', n: 2, needs: { mushroom: 1, honey: 1 } },
    { makes: 'elixir_might', needs: { fang: 2, spices: 1 } },
    { makes: 'elixir_ward', needs: { scale: 2, herbs: 1 } },
    { makes: 'elixir_ember_ward', needs: { ember_core: 1, snowberry: 2 } },
    { makes: 'elixir_frost_ward', needs: { frost_core: 1, spices: 1 } },
    { makes: 'shadow_draught', needs: { ectoplasm: 1, fairy_dust: 1 } },
    { makes: 'moonhowl_draught', needs: { fang: 2, venom_sac: 1, berries: 1 } },
    { makes: 'radiant_water', n: 2, needs: { pearl: 1, herbs: 1 } },
    { makes: 'revive_feather', needs: { feather: 3, ember_core: 1, honey: 1 } },
    { makes: 'fire_bomb', n: 2, needs: { brimstone: 2, cog: 1 } },
    { makes: 'frost_bomb', n: 2, needs: { frost_core: 1, cog: 1 } },
    { makes: 'shock_bomb', n: 2, needs: { volt_core: 1, cog: 1 } },
    { makes: 'oil_ember', needs: { ember_core: 1, silk: 1 } },
    { makes: 'oil_frost', needs: { frost_core: 1, silk: 1 } },
    { makes: 'oil_volt', needs: { volt_core: 1, silk: 1 } },
    { makes: 'oil_silver', needs: { silver_ingot: 1, herbs: 2 } },
    { makes: 'philosophers_salt', needs: { arcane_dust: 3, starmetal: 1, unicorn_hair: 1 }, rank: 5, path: 'alchemist' },
  ],
  forge: [
    { makes: 'iron_ingot', needs: { iron_ore: 2 } },
    { makes: 'silver_ingot', needs: { silver_ore: 2 } },
    { makes: 'starsteel_ingot', needs: { starmetal: 1, iron_ingot: 2 } },
    { makes: 'dragonsteel_ingot', needs: { dragon_scale: 3, starsteel_ingot: 1, ember_core: 1 } },
    { weapon: 'dvergr_runehammer', needs: { iron_ingot: 4, frost_core: 1, horn: 1 }, marks: 400 },
    { weapon: 'moonvale_longbow', needs: { silver_ingot: 2, silk: 2, feather: 3 }, marks: 450 },
    { weapon: 'ironbrow_cleaver', needs: { iron_ingot: 4, tusk: 2, beast_hide: 2 }, marks: 400 },
    { weapon: 'nightshade_daggers', needs: { silver_ingot: 2, venom_sac: 2, bat_wing: 2 }, marks: 500 },
    { weapon: 'sunforged_blade', needs: { silver_ingot: 3, halo_shard: 1, ember_core: 1 }, marks: 900 },
    { weapon: 'aether_lance', needs: { starsteel_ingot: 1, aether_shard: 2, cog: 4 }, marks: 900 },
    { weapon: 'bone_reaper', needs: { iron_ingot: 2, bone: 8, grave_dust: 4 }, marks: 600 },
    { weapon: 'dragonsteel_greatsword', needs: { dragonsteel_ingot: 2, dragon_heart: 1 }, marks: 3000 },
    { weapon: 'starsteel_katana', needs: { starsteel_ingot: 3, volt_core: 2 }, marks: 1600 },
  ],
  artifice: [
    { makes: 'spring_boots', needs: { cog: 6, beast_hide: 2, aether_shard: 1 }, marks: 300 },
    { makes: 'aether_glider', needs: { silk: 4, cog: 4, aether_shard: 2 }, marks: 500 },
    { makes: 'aether_compass', needs: { cog: 3, arcane_dust: 2, silver_ingot: 1 }, marks: 300 },
    { makes: 'prism_lantern', needs: { silver_ingot: 2, aether_shard: 1, halo_shard: 1 }, marks: 600 },
    { makes: 'storm_gauntlet', needs: { iron_ingot: 3, volt_core: 2, cog: 4 }, marks: 600 },
    { makes: 'turret_kit', n: 2, needs: { cog: 4, volt_core: 1 } },
    { makes: 'repair_kit', n: 2, needs: { cog: 2, iron_ingot: 1 } },
    { familiar: 'clockwork_beetle', needs: { cog: 10, aether_shard: 2, silver_ingot: 1 }, marks: 800 },
    { makes: 'skyship_pass', n: 3, needs: { aether_shard: 1 }, marks: 120 },
  ],
  enchant: [
    { rune: 'rune_ember', needs: { ember_core: 2, arcane_dust: 2 }, marks: 200 },
    { rune: 'rune_tide', needs: { tide_core: 2, arcane_dust: 2 }, marks: 200 },
    { rune: 'rune_gale', needs: { gale_core: 2, arcane_dust: 2 }, marks: 200 },
    { rune: 'rune_frost', needs: { frost_core: 2, arcane_dust: 2 }, marks: 200 },
    { rune: 'rune_volt', needs: { volt_core: 2, arcane_dust: 2 }, marks: 200 },
    { rune: 'rune_light', needs: { halo_shard: 1, arcane_dust: 3 }, marks: 400 },
    { rune: 'rune_shadow', needs: { ectoplasm: 2, crimson_ash: 2, arcane_dust: 2 }, marks: 400 },
    { rune: 'rune_keen', needs: { fang: 4, silver_ingot: 1, arcane_dust: 2 }, marks: 300 },
    { rune: 'rune_blood', needs: { crimson_ash: 3, bat_wing: 3 }, marks: 300 },
    { rune: 'rune_swift', needs: { feather: 4, gale_core: 1, arcane_dust: 2 }, marks: 300 },
  ],
};

// Skyships of the Brass Concord fly between these docks (a pass, or marks, per trip).
export const SKYSHIP_DOCKS = ['highcrown', 'saltreach', 'hrimgard', 'hammerdeep', 'velgrad', 'kazehana', 'sunspire', 'suvarnapur', 'arcanum'];
export const SKYSHIP_FARE = 80;
