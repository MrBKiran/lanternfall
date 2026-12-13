// The lore of Aurelan: elements and their reactions, faiths, species, seasons,
// kingdoms and the factions the player can stand with or against. Everything
// here is original; the codex, dialogue and reputation systems read it.

export const ELEMENTS = {
  ember: { name: 'Ember', color: '#ff7a3a', glyph: '🜂', desc: 'Fire of hearth and forge. Burns, and melts what is frozen.' },
  tide: { name: 'Tide', color: '#3aa8ff', glyph: '🜄', desc: 'Water of rain and sea. Soaks, heals, and conducts the storm.' },
  gale: { name: 'Gale', color: '#5ee0b0', glyph: '🜁', desc: 'Wind of the high places. Carries other elements far and wide.' },
  frost: { name: 'Frost', color: '#a8e4ff', glyph: '❄', desc: 'Cold of the long night. Freezes the wet and makes the struck brittle.' },
  volt: { name: 'Volt', color: '#c77dff', glyph: 'ϟ', desc: 'Lightning of the storm. Shocks the soaked and blasts the burning.' },
  phys: { name: 'Physical', color: '#e8e4dc', glyph: '⚔', desc: 'Steel, bone and stone.' },
  light: { name: 'Radiance', color: '#fff0a8', glyph: '☀', desc: 'Holy light of the Dawn. Burns the undead, fiends and the Hollow; heals the faithful. No other element reacts with it.' },
  shadow: { name: 'Umbra', color: '#8a5ab8', glyph: '☾', desc: 'The magic of necromancers and assassins. What it takes from a foe, it gives back to you.' },
};

// Reactions: what happens when an element meets an aura of another.
export const REACTIONS = {
  steamburst: { name: 'Steamburst', color: '#ffb08a', desc: 'Tide meets Ember (or Ember meets Tide): the hit is amplified.' },
  thaw: { name: 'Thaw', color: '#ffc07a', desc: 'Ember meets Frost: the hit is greatly amplified.' },
  blast: { name: 'Blast', color: '#ff8a5a', desc: 'Ember meets Volt: an explosion knocks enemies back.' },
  shock: { name: 'Shock', color: '#9a8aff', desc: 'Volt meets Tide: lightning crackles through the soaked, again and again.' },
  freeze: { name: 'Freeze', color: '#bdf0ff', desc: 'Frost meets Tide: the target is frozen solid. Heavy blows shatter it.' },
  brittle: { name: 'Brittle', color: '#c0b8ff', desc: 'Frost meets Volt: armour cracks; physical resistance falls.' },
  swirl: { name: 'Swirl', color: '#7af0c8', desc: 'Gale meets any element: it is spread to everything nearby.' },
  shatter: { name: 'Shatter', color: '#e0f4ff', desc: 'A heavy blow breaks a frozen foe for great damage.' },
  purge: { name: 'Purge', color: '#fff0a8', desc: 'Radiance strikes the unholy (undead, fiends, the Hollow) for half again as much.' },
  drain: { name: 'Drain', color: '#b07ad8', desc: 'Umbra steals life: part of the damage heals your party.' },
};

export const FAITHS = {
  dawn: {
    name: 'The Dawnfaith', lands: ['vale', 'aldmark'], symbol: 'a rising sun over a lantern',
    desc: 'Worship of the Dawn, the first light that drove back the long dark. Its chapels keep a flame burning through every night, and its priests bless travellers on the road. The Lanternkeepers were born from its oldest vow: that no light shall be left untended.',
    blessing: { name: 'Blessing of First Light', stat: 'heal', text: 'Your party is healed and protected from the Hollow for a while.' },
  },
  tide: {
    name: 'The Tidemother', lands: ['saltreach'], symbol: 'a spiral shell',
    desc: 'Sailors of the Republic pray to the Tidemother, the sea that gives and takes. Her temples stand open to the wind, and her oracles on Thessa Isle read the swell to foretell storms and fortunes alike.',
    blessing: { name: 'Calm Waters', stat: 'swim', text: 'Swimming costs far less stamina.' },
  },
  hall: {
    name: 'The Old Hall', lands: ['skaldheim'], symbol: 'a longhouse beneath three stars',
    desc: 'The Skalds honour their ancestors, who feast in a great hall beyond the northern lights. A brave death is a seat at that table; a cowardly life is a cold one. Every saga sung is a prayer.',
    blessing: { name: "Ancestors' Fire", stat: 'atk', text: 'Your attacks strike harder for a while.' },
  },
  grove: {
    name: 'The Old Grove', lands: ['velesk'], symbol: 'antlers crowned with leaves',
    desc: 'In Velesk the forest is older than any duke. Folk leave bread at the roots of the great birches and ask the grove-spirits for passage. To fell a sacred tree is the worst of crimes.',
    blessing: { name: 'Green Passage', stat: 'stamina', text: 'Stamina recovers faster for a while.' },
  },
  spirits: {
    name: 'The Ten Thousand Spirits', lands: ['kiyoshu'], symbol: 'a red gate before a mountain',
    desc: 'Every stone, river and old tree in Kiyoshu has its spirit. Offerings of rice and incense keep the balance; red gates mark where the spirit world runs close. Festivals of paper lanterns guide wandering spirits home.',
    blessing: { name: 'Spirit Ward', stat: 'def', text: 'Damage taken is reduced for a while.' },
  },
  suns: {
    name: 'The Twin Suns', lands: ['qadir'], symbol: 'two interlocking suns',
    desc: 'Qadiri astronomers tell of two suns, one in the sky and one in the heart, that must be kept in step. Their observatories track the stars to set the calendar, and their sun towers sound the hours across the dunes.',
    blessing: { name: 'Inner Sun', stat: 'crit', text: 'Critical strikes come more often for a while.' },
  },
  lotus: {
    name: 'The Lotus Wheel', lands: ['suvarna'], symbol: 'an eight-petalled lotus wheel',
    desc: 'The Lotus Wheel teaches that all things turn: seasons, lives and kingdoms. Its stepped temples rise like mountains, and pilgrims bathe at the river stairs to wash away the dust of the road.',
    blessing: { name: 'Turning Wheel', stat: 'energy', text: 'Bursts charge faster for a while.' },
  },
  hollow: {
    name: 'The Hollow Court', lands: ['gloam'], symbol: 'a broken crown in a black circle',
    desc: 'Not a faith but a hunger. Those the Hollow touches forget their names and serve the King Below, who wants every light in Aurelan put out.',
    blessing: null,
  },
};

export const SPECIES_LORE = {
  human: 'The most numerous folk of Aurelan, found in every land, as varied as the lands themselves.',
  aelfar: 'Tall, long-lived and long-eared, the Aelfar keep to the birch forests of Velesk and remember the world before the kingdoms.',
  dvergr: 'Stout mountain folk of Skaldheim, master smiths and rune-carvers, who say every vein of ore sings if you listen.',
  vulpkin: 'Fox-folk of Kiyoshu, quick of wit and foot. Many serve as couriers, scouts and storytellers; a few as swordmasters.',
  kestrin: 'Bird-folk of the Qadiri cliffs and dunes, with keen eyes and feathered crests. Great navigators of sand and star.',
  merrow: 'Sea-folk of Saltreach with blue-green skin and finned ears, as at home in the waves as on the quay.',
  taurkin: 'Gentle, horned giants of Suvarna, patient as oxen and strong as ten. Many follow the Lotus Wheel as monks.',
  orc: 'Broad, tusked folk of the borderland badlands, organised in clans under the Great Chief at Ironbrow. Fierce in war, generous in peace, and very hard to out-drink.',
  goblin: 'Small, quick, long-eared cousins of the orcs. Goblins are tinkerers, traders and incorrigible gamblers; a few of the cleverest work for the Brass Concord.',
  drakari: 'Scaled and horned, the dragonborn Drakari say they hatched from the eggs of the Dragon Mother. They wander as mercenaries and scholars; a dangerous few have joined the dragon cults.',
  satyr: 'Goat-legged revellers of the Saltreach hills and the Glimmer Court, musicians and vintners. They are rarely sober and never boring.',
  wolfkin: 'Wolf-folk of the northern forests who live in packs and hunt by moonlight. Loyal to death to those they call kin.',
  felari: 'Cat-folk of the Qadiri oases, graceful, curious and fond of high places. They make superb thieves and cartographers, often both.',
  lumen: 'Winged, radiant servants of the Dawn who dwell at Aurelune. Common folk call them angels. They are fewer than they were.',
  fiend: 'Fiendborn: descendants of fiends who crossed from the Pale Below long ago and chose to stay. Horned and red-skinned, they are judged harshly, and many work twice as hard to prove the world wrong.',
  nightborn: 'Pale nobility of Velesk who carry an ancient blood-curse: vampires, though few say the word to their faces. Most keep the Bloodless Oath and drink only what is freely given.',
  kobold: 'Small, scaly, dog-snouted miners of the deep places, obsessed with shiny things and clever traps. Most kobolds serve whoever owns the biggest hoard.',
  giant: 'Giants of the frozen north, tall as houses and old as hills. The hill giants trade with Hammerdeep; the frost giants of Jotun Cairn trade with no one.',
  fae: 'Fairies of the Glimmer Court, no taller than a child\'s arm, with wings like frost on glass. They grant favours, demand payment, and never lie, which is worse.',
};

export const SEASONS = [
  { key: 'bloomtide', name: 'Bloomtide', desc: 'Spring. Blossom on the sakura and orchards; rain showers.' },
  { key: 'highsun', name: 'Highsun', desc: 'Summer. Long days, deep greens and dry dunes.' },
  { key: 'emberfall', name: 'Emberfall', desc: 'Autumn. Red maples, golden birches and harvest feasts.' },
  { key: 'frostwane', name: 'Frostwane', desc: 'Winter. Snow in the north and the high places; lantern festivals.' },
];

// Kingdoms and factions. Reputation levels are listed in REP_LEVELS below.
export const FACTIONS = {
  lanternkeepers: {
    name: 'The Lanternkeepers', kind: 'order', color: '#ffd27a', seat: 'keepers', leader: 'Warden Aldis Brightwater',
    desc: 'An old order sworn to all nine lands, keepers of the great beacons that hold back the Hollow. Their numbers had dwindled to a handful when the lanterns fell dark.',
  },
  aldmark: {
    name: 'Kingdom of Aldmark', kind: 'kingdom', color: '#3a5a9a', seat: 'highcrown', leader: 'Queen Isolde the Second', faith: 'dawn', regions: ['vale', 'aldmark'],
    desc: 'The oldest of the kingdoms, a land of farms, rivers and castles ruled from Highcrown. Its knights of the Dawn Order still ride, though the court is split between those who would rebuild the beacons and those who would wall the realm in.',
  },
  saltreach: {
    name: 'Saltreach Republic', kind: 'kingdom', color: '#2f8aba', seat: 'saltreach', leader: 'First Archon Demetra Kallis', faith: 'tide', regions: ['saltreach'],
    desc: 'A sea-trading republic of white cities and olive terraces, ruled by an elected council of archons. Its harbour is the richest in Aurelan, and the Merchant Guild keeps its great counting-house there.',
  },
  skaldheim: {
    name: 'Skaldheim', kind: 'kingdom', color: '#a8402a', seat: 'hrimgard', leader: 'High Jarl Ragna Ulfsdottir', faith: 'hall', regions: ['skaldheim'],
    desc: 'A union of jarldoms among the fjords and snowy peaks. Skalds are proud and plain-spoken; they respect deeds over words, and a promise made at the hearth is unbreakable.',
  },
  velesk: {
    name: 'Grand Duchy of Velesk', kind: 'kingdom', color: '#b8302a', seat: 'velgrad', leader: 'Grand Duchess Yelena Morozova', faith: 'grove', regions: ['velesk'],
    desc: 'Birch forests, marshes and lake country under a canny Grand Duchess. Velesk trades furs, amber and timber, and its people keep the old pacts with the forest.',
  },
  kiyoshu: {
    name: 'Kiyoshu', kind: 'kingdom', color: '#b23a2a', seat: 'kazehana', leader: 'Lord Protector Hayato Kurobane', faith: 'spirits', regions: ['kiyoshu'],
    desc: 'Mountain valleys of terraced fields and pagodas, ruled from Kazehana by a Lord Protector and a council of great houses. Honour, craft and the balance of spirits matter above all.',
  },
  qadir: {
    name: 'Qadir', kind: 'kingdom', color: '#d8a23a', seat: 'sunspire', leader: 'Sun Regent Nasrin al-Haddad', faith: 'suns', regions: ['qadir'],
    desc: 'A desert realm of oases, caravans and observatories. Sunspire, its capital, is famed for scholars and glassworks; its caravans cross dunes no outsider would dare.',
  },
  suvarna: {
    name: 'Suvarna', kind: 'kingdom', color: '#d8602a', seat: 'suvarnapur', leader: 'Raja Vikram of the Lotus Throne', faith: 'lotus', regions: ['suvarna'],
    desc: 'A golden land of jungle, rice terraces and river stairs. Suvarnapur is a city of temples, spice markets and elephants, ruled from the Lotus Throne.',
  },
  adventurers: {
    name: "The Adventurers' Guild", kind: 'guild', color: '#c87a3a', seat: 'highcrown', leader: 'Guildmaster Torvin Hale',
    desc: 'Monster hunters, escorts and sellswords for hire, with a hall in every capital. Bounties are posted on the board; ranks are earned in blood and sweat.',
    ranks: ['Tin', 'Copper', 'Iron', 'Silver', 'Gold', 'Starmetal'],
  },
  merchants: {
    name: 'The Gilded Scale', kind: 'guild', color: '#d8b440', seat: 'saltreach', leader: 'Mistress of Coin Aurelia Vance',
    desc: 'The Merchant Guild of Aurelan. Its contracts move goods between all nine lands; its members get better prices in every market. Its ledgers are said to be thicker than any holy book.',
    ranks: ['Peddler', 'Trader', 'Factor', 'Merchant', 'Magnate', 'Grand Magnate'],
  },
  ashen: {
    name: 'The Ashen Hand', kind: 'outlaw', color: '#6a6a6a', seat: null, leader: 'the one called Cinder',
    desc: 'A brotherhood of bandits and smugglers who prosper in the chaos since the lanterns fell. Some of them have begun to trade with the Hollow itself.',
  },
  hollow: {
    name: 'The Hollow Court', kind: 'enemy', color: '#8a4ab8', seat: 'citadel', leader: 'The Hollow King',
    desc: 'The court of the King Below, risen from the Gloam crater where the first lantern was lit. Its servants are the Hollowed: those who have forgotten their names.',
  },
  // ---- Academies, guilds and courts of the wider world ------------------------------
  arcanum: {
    name: 'The Starfall Arcanum', kind: 'academy', color: '#7a8aff', seat: 'arcanum', leader: 'Archchancellor Oswin Quill',
    desc: 'The great academy of magic, raised where a star fell in the first age. Its halls teach elementalism, sorcery, summoning, artifice, alchemy and the healing light; behind a door that is always locked, they once taught necromancy. Its graduates serve every crown. Its failures sometimes serve worse masters.',
    ranks: ['Novice', 'Apprentice', 'Adept', 'Magister', 'Archmagister', 'Starborn'],
  },
  artificers: {
    name: 'The Brass Concord', kind: 'guild', color: '#c8964a', seat: 'hammerdeep', leader: 'Forgemaster Brunhild Coghammer',
    desc: 'Dvergr runesmiths and human engineers who bind spells into brass and steam: skyships, lightning lanterns, clockwork servants. Their motto is stamped on every gear they make: "Magic, measured."',
    ranks: ['Tinker', 'Journeyman', 'Engineer', 'Artificer', 'Master Artificer', 'Grand Engineer'],
  },
  lampless: {
    name: 'The Lampless', kind: 'secret', color: '#6a7a8a', seat: 'saltreach', leader: 'the Gentle Hand',
    desc: "The thieves' guild of Aurelan, who work where the lanterns do not reach. They keep a strict code: no killing, nothing from the poor, never from a fellow member. They steal from the rich, the cruel and the careless, and they run the best market in secrets on the continent.",
    ranks: ['Footpad', 'Cutpurse', 'Lockbreaker', 'Shadow', 'Nightmaster', 'Gentle Hand'],
  },
  silent_bell: {
    name: 'The Silent Bell', kind: 'secret', color: '#4a4a5a', seat: 'sunspire', leader: 'the Bellwarden',
    desc: 'An order of assassins as old as the kingdoms. A contract is struck by ringing a bell that makes no sound. They claim to take only the guilty; no one has ever proven otherwise, or lived long enough to try.',
    ranks: ['Listener', 'Shade', 'Blade', 'Knell', 'Toller', 'Bellwarden'],
  },
  ironbrow: {
    name: 'The Ironbrow Clans', kind: 'clan', color: '#6a8a4a', seat: 'ironbrow', leader: 'Great Chief Urza Ironbrow',
    desc: 'Orc and goblin clans of the borderland badlands. The kingdoms call them barbarians; they keep the oldest laws of hospitality in Aurelan. A clan war is brewing: the warlord Skarza Bloodhorn has taken Eclipse gold and wants the Great Chief\'s seat.',
  },
  hammerdeep: {
    name: 'The Hold of Hammerdeep', kind: 'clan', color: '#a87a3a', seat: 'hammerdeep', leader: 'Thane Dorrik Stonevein',
    desc: 'The great dvergr hold beneath the Skaldheim peaks, all forges, deep roads and rune-carved halls. Its smiths made the first lantern\'s cage; its thane has not forgotten, nor let anyone else forget.',
  },
  silverbough: {
    name: 'The Silverbough Court', kind: 'clan', color: '#9ad0c0', seat: 'silverbough', leader: 'Lady Erethil Moonvale',
    desc: 'The Aelfar court of the deep birchwood, older than Velesk itself. Its lords are patient, proud and courteous to a fault, and they remember every slight for three hundred years.',
  },
  coral: {
    name: 'The Coral Throne', kind: 'clan', color: '#4aa0a8', seat: 'coralhaven', leader: 'Queen Nerissa of the Shallows',
    desc: 'The merfolk of the western reefs: merrow who walk the quays and mermaids who never leave the sea. Their queen trades pearls and charts with Saltreach and keeps the sea-roads clear of things that should stay deep.',
  },
  fae: {
    name: 'The Glimmer Court', kind: 'clan', color: '#c88aff', seat: 'glimmerglen', leader: 'the Thistle Queen',
    desc: 'Fairies, satyrs, unicorns and stranger folk who dance in rings under the Vale moon. They keep their bargains to the letter and expect the same. Thank them for nothing; it means more to them than you know.',
  },
  lumen: {
    name: 'The Lumen Host', kind: 'clan', color: '#ffe8a0', seat: 'aurelune', leader: 'High Warden Solenne',
    desc: 'Winged, radiant beings who serve the Dawn, called angels by common folk. They came down from the high places when the beacons failed, but they will not fight the Hollow alone. One of their wardens has already fallen to it.',
  },
  crimson_court: {
    name: 'The Crimson Court', kind: 'secret', color: '#a8203a', seat: 'morrowgrave', leader: 'Count Aurel Morvaine',
    desc: 'The Nightborn nobility of Velesk: old families who need blood, not by choice but by an ancient curse. Most keep the Bloodless Oath and feed only from willing donors. Their Count has broken it, and has made a pact with the Eclipse.',
  },
  eclipse: {
    name: 'The Eclipse Covenant', kind: 'enemy', color: '#7a2a5a', seat: null, leader: 'the Hierophant',
    desc: 'A secret society of nobles, sorcerers and fanatics who believe the world belongs to those strong enough to put out its lights. They helped wake the Hollow King, they court demons and dragons, and they are cutting the chain that binds Fenrir. When every lantern is dark, they mean to hold the only flame.',
  },
  infernal: {
    name: 'The Rift Host', kind: 'enemy', color: '#d84a1a', seat: null, leader: 'Malgoroth, Lord of the Rift',
    desc: 'Fiends of the Pale Below, the cold underworld beneath the Gloam. The Covenant has opened a gate for them; they pour through it like smoke, and they want very much to stay.',
  },
};

// The gods of Aurelan's faiths (all original). Priests speak of them; shrines
// and temples grant their blessings; their stories fill the codex.
export const GODS = {
  ilyra: { name: 'Ilyra', title: 'the First Dawn', faith: 'dawn', domain: 'light, travellers, hope', desc: 'The Dawn in the shape of a woman with a lantern. Her priests say she lit the first flame with her own hands and gave it to a mortal smith, because gods should not keep fire to themselves.' },
  maelis: { name: 'Maelis', title: 'the Tidemother', faith: 'tide', domain: 'sea, fortune, storms', desc: 'The sea that gives and takes, pictured as a woman of foam with a spiral shell. Sailors pour out the first cup of every voyage for her.' },
  haldrun: { name: 'Haldrun', title: 'the Hearth-King', faith: 'hall', domain: 'ancestors, courage, oaths', desc: 'First of the ancestors, who built the Hall beyond the northern lights and keeps a seat for every brave soul. He is always shown laughing, with a horn of mead.' },
  lesavna: { name: 'Lesavna', title: 'the Green Mother', faith: 'grove', domain: 'forests, beasts, the turning year', desc: 'The antlered spirit of the old forest. She is never seen; her footprints are, after rain, larger than any deer.' },
  hoshiyo: { name: 'Hoshiyo', title: 'the Lantern Spirit', faith: 'spirits', domain: 'balance, festivals, the dead', desc: 'Greatest of the Ten Thousand Spirits, who guides lost souls home by lantern light. Every red gate is a door Hoshiyo keeps open.' },
  azhar_nurai: { name: 'Azhar and Nurai', title: 'the Twin Suns', faith: 'suns', domain: 'stars, knowledge, harmony', desc: 'The sun in the sky and the sun in the heart, brother and sister. When they fall out of step, Qadiri astronomers say, the year goes wrong.' },
  savaran: { name: 'Savaran', title: 'the Wheel-Turner', faith: 'lotus', domain: 'cycles, rebirth, patience', desc: 'The patient one who turns the eight-petalled wheel. Every ending is a beginning to Savaran; even the Hollow, the monks say, will turn in time.' },
  durn: { name: 'Durn', title: 'the First Smith', faith: 'hall', domain: 'forge, craft, runes', desc: 'Dvergr say Durn hammered the mountains into shape and cut the first runes into their roots. He is the patron of every smith and artificer.' },
  ulgra: { name: 'Ulgra', title: 'the Storm-Mother', faith: 'storm', domain: 'storms, strength, hospitality', desc: 'The orc clans honour the thunder that brings rain to the badlands. Ulgra punishes the host who turns away a guest and the guest who harms a host.' },
  vyrmira: { name: 'Vyrmira', title: 'the Dragon Mother', faith: 'wyrm', domain: 'dragons, fire, rebirth', desc: 'The Drakari believe the first dragon laid the egg that hatched their people. They honour her with fire festivals; the Eclipse has twisted her worship into a cult of conquest.' },
};


export const REP_LEVELS = [
  { min: -1e9, name: 'Hostile' },
  { min: -20, name: 'Wary' },
  { min: 0, name: 'Neutral' },
  { min: 20, name: 'Friendly' },
  { min: 60, name: 'Honoured' },
  { min: 120, name: 'Exalted' },
];

export function repLevel(v) {
  let out = REP_LEVELS[0];
  for (const l of REP_LEVELS) if (v >= l.min) out = l;
  return out;
}

// Guild rank (0..5) from reputation.
export const GUILD_RANK_REP = [0, 15, 40, 80, 140, 220];
export function guildRank(v) {
  let r = 0;
  for (let i = 0; i < GUILD_RANK_REP.length; i++) if (v >= GUILD_RANK_REP[i]) r = i;
  return r;
}

export const HISTORY = [
  { title: 'The First Lantern', text: "When Aurelan was young, a darkness welled up from the crater at the heart of the land: the Hollow, which eats names and memories. A smith whose name is lost forged the first lantern from a fallen star and lit it at the crater's rim. The dark drew back." },
  { title: 'The Nine Beacons', text: 'From that first flame, nine beacons were lit, one in each land, and the Lanternkeepers swore to tend them. For a thousand years the kingdoms rose and quarrelled and traded beneath their light.' },
  { title: 'The Long Peace', text: 'Peace made the kingdoms careless. They stopped sending squires to the Lanternkeepers, and the order shrank to a handful of old wardens tending flames no one thought about.' },
  { title: 'Lanternfall', text: 'On the longest night of last Frostwane, every beacon went dark at once. In the crater, the Hollow Citadel rose from the ash, and a voice called itself the Hollow King. Now the Hollowed walk the roads, and the kingdoms argue over whose fault it was.' },
  { title: 'The Eclipse Covenant', text: 'Lanternfall was no accident. For a hundred years a secret society of nobles and sorcerers, the Eclipse Covenant, studied how to put out the beacons. They woke the Hollow King to break the kingdoms, and they mean to rule what is left.' },
  { title: 'The Bound Wolf', text: 'In the first age the great wolf Fenrir hunted the sun across the sky, until the dvergr of Hammerdeep forged a chain from the roots of mountains and bound him beneath the Chainhold Glacier. The Covenant has found the chain, and it is fraying.' },
  { title: 'The Nethergate', text: 'Below the Gloam lies the Pale Below, a cold underworld of fiends. The Covenant has opened a gate to it, the Nethergate, and promised the Rift Host a world without light.' },
  { title: 'The Fall of Aelith', text: 'When the beacons died, the Lumen warden Aelith flew alone into the Gloam to rekindle them. She came back with her light swallowed by the Hollow. Her sisters still keep a place for her at Aurelune.' },
];
