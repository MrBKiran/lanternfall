// Items: materials, ingredients, dishes, potions and quest items, plus relics
// (the five-slot gear with sets and random substats). Prices are in marks.

const I = (id, name, kind, price, desc, extra = {}) => ({ id, name, kind, price, desc, ...extra });

export const ITEMS = Object.fromEntries([
  // Monster materials
  I('gloom_dust', 'Gloom Dust', 'material', 6, 'Grey dust left when a Gloomling falls apart. Smells of cold ashes.'),
  I('hollow_shard', 'Hollow Shard', 'material', 14, 'A sliver of black crystal from a Hollowed. Warm to the touch, which is worse.'),
  I('beast_hide', 'Beast Hide', 'material', 8, 'Tough hide from a wild beast.'),
  I('fang', 'Sharp Fang', 'material', 9, 'A long fang. Useful to smiths and to people who like necklaces.'),
  I('feather', 'Bright Feather', 'material', 7, 'A long flight feather from a winged creature.'),
  I('scale', 'Iridescent Scale', 'material', 16, 'A scale that shifts colour in the light.'),
  I('bone', 'Old Bone', 'material', 5, 'Dry bone from the restless dead.'),
  I('spirit_essence', 'Spirit Essence', 'material', 18, 'A faint glowing mist caught in a stoppered vial.'),
  I('horn', 'Great Horn', 'material', 20, 'A heavy curved horn from a large creature.'),
  I('giant_heart', 'Giant\'s Heart-Stone', 'material', 120, 'The stone heart of a giant. It still beats once a day.'),
  I('bandit_insignia', 'Ashen Insignia', 'material', 10, 'A charred hand badge worn by the Ashen Hand.'),
  // Ores and crystals
  I('iron_ore', 'Iron Ore', 'ore', 8, 'Common ore. Smiths use it to temper weapons.'),
  I('silver_ore', 'Silver Ore', 'ore', 24, 'Bright ore that takes an edge beautifully.'),
  I('starmetal', 'Starmetal', 'ore', 90, 'A shard of fallen star. The first lantern was made from it.'),
  I('ember_core', 'Ember Core', 'core', 40, 'A crystal holding a spark that never goes out.'),
  I('tide_core', 'Tide Core', 'core', 40, 'A pearl that is always slightly damp.'),
  I('gale_core', 'Gale Core', 'core', 40, 'A crystal that hums when the wind blows.'),
  I('frost_core', 'Frost Core', 'core', 40, 'A crystal with frost forever forming on it.'),
  I('volt_core', 'Volt Core', 'core', 40, 'A crystal that makes your hair stand on end.'),
  // Ingredients
  I('apple', 'Apple', 'ingredient', 3, 'A crisp Vale apple.', { region: 'vale' }),
  I('berries', 'Wild Berries', 'ingredient', 2, 'Sweet and tart. Some are even safe.'),
  I('mushroom', 'Forest Mushroom', 'ingredient', 3, 'An earthy mushroom from the forest floor.'),
  I('herbs', 'Sweetgrass Herbs', 'ingredient', 2, 'A bundle of fragrant herbs.'),
  I('raw_meat', 'Raw Meat', 'ingredient', 5, 'Fresh game meat.'),
  I('fish', 'Fresh Fish', 'ingredient', 5, 'A silver fish, still flapping a little.'),
  I('flour', 'Flour', 'ingredient', 3, 'Milled wheat flour.'),
  I('butter', 'Butter', 'ingredient', 4, 'Churned butter from Vale dairies.'),
  I('milk', 'Milk', 'ingredient', 3, 'Fresh milk.'),
  I('egg', 'Egg', 'ingredient', 2, 'A brown egg.'),
  I('salt', 'Sea Salt', 'ingredient', 2, 'Coarse salt from the Saltreach pans.'),
  I('honey', 'Honey', 'ingredient', 5, 'Golden honey from forest hives.'),
  I('olive', 'Olives', 'ingredient', 4, 'Green olives from the Saltreach terraces.', { region: 'saltreach' }),
  I('salmon', 'Fjord Salmon', 'ingredient', 8, 'A fat salmon from the cold fjords.', { region: 'skaldheim' }),
  I('snowberry', 'Snowberries', 'ingredient', 4, 'White berries that only ripen under snow.', { region: 'skaldheim' }),
  I('beet', 'Beetroot', 'ingredient', 3, 'A deep red beet from Velesk gardens.', { region: 'velesk' }),
  I('rice', 'Rice', 'ingredient', 3, 'Short-grain rice from the Kiyoshu terraces.', { region: 'kiyoshu' }),
  I('tea_leaves', 'Tea Leaves', 'ingredient', 6, 'Hand-rolled mountain tea.', { region: 'kiyoshu' }),
  I('dates', 'Dates', 'ingredient', 5, 'Sweet dates from the Wahra palms.', { region: 'qadir' }),
  I('spices', 'Spice Mix', 'ingredient', 7, 'A fiery blend from the Suvarnapur markets.', { region: 'suvarna' }),
  I('lentils', 'Lentils', 'ingredient', 3, 'Red lentils for the pot.', { region: 'suvarna' }),
  I('lotus_seed', 'Lotus Seeds', 'ingredient', 6, 'Seeds from the lotus lakes of Suvarna.', { region: 'suvarna' }),
  // Dishes: food heals the active hero or grants a buff for 5 minutes.
  I('apple_pie', 'Mossbrook Apple Pie', 'food', 40, 'The pride of every Mossbrook kitchen.', { heal: 0.3 }),
  I('skewer', "Hunter's Skewer", 'food', 18, 'Meat and herbs, charred over a campfire.', { heal: 0.18 }),
  I('mushroom_soup', 'Fen Mushroom Soup', 'food', 26, 'Creamy, earthy and warming.', { regen: 0.02, dur: 60 }),
  I('pottage', 'Highcrown Pottage', 'food', 30, 'A thick stew from the castle kitchens.', { buff: { defPct: 0.2 }, dur: 300 }),
  I('olive_bread', 'Olive Flatbread', 'food', 24, 'Warm flatbread with olives and salt.', { buff: { stamina: 0.2 }, dur: 300 }),
  I('sea_bream', 'Grilled Sea Bream', 'food', 34, 'Whole fish grilled with olive oil and salt.', { heal: 0.35 }),
  I('smoked_salmon', 'Hrimgard Smoked Salmon', 'food', 42, 'Smoked over birch for three days.', { buff: { atkPct: 0.18 }, dur: 300 }),
  I('snowberry_porridge', 'Snowberry Porridge', 'food', 22, 'Oats, milk and tart snowberries.', { buff: { stamina: 0.25 }, dur: 300 }),
  I('beet_soup', 'Velesk Beet Soup', 'food', 30, 'Ruby-red soup with a swirl of cream.', { buff: { defPct: 0.25 }, dur: 300 }),
  I('honey_cake', 'Honey Cake', 'food', 36, 'Layers of honey and cream. Grandmothers guard the recipe.', { heal: 0.32 }),
  I('rice_balls', 'Rice Balls', 'food', 22, 'Rice pressed around salted fish.', { heal: 0.22 }),
  I('spirit_tea', 'Spirit Tea', 'food', 30, 'Mountain tea sweetened with honey; it clears the head.', { buff: { recharge: 0.2 }, dur: 300 }),
  I('spiced_flatbread', 'Spiced Flatbread', 'food', 30, 'Fire-baked bread brushed with spice.', { buff: { critRate: 0.12 }, dur: 300 }),
  I('date_sweets', 'Date Sweets', 'food', 24, 'Sticky dates rolled in honey.', { buff: { stamina: 0.2 }, heal: 0.1, dur: 300 }),
  I('lentil_curry', 'Lentil Curry', 'food', 34, 'Lentils simmered with spice over rice.', { buff: { atkPct: 0.2 }, dur: 300 }),
  I('lotus_tea', 'Lotus Tea', 'food', 30, 'Delicate tea of lotus seed.', { regen: 0.03, dur: 60 }),
  I('keeper_stew', "Lanternkeeper's Stew", 'food', 60, 'The order\'s old recipe: everything in the pot, and patience.', { heal: 0.45, revive: 1 }),
  // Potions
  I('potion', 'Healing Draught', 'potion', 30, 'A red tonic that knits wounds. Restores 40% HP.', { heal: 0.4 }),
  I('revive_feather', 'Phoenix Plume', 'potion', 120, 'Brings a fallen hero back with half their strength.', { revive: 0.5 }),
  // Quest items
  I('keeper_sigil', "Keeper's Sigil", 'quest', 0, 'The badge of the Lanternkeepers. It glows near a dark beacon.'),
  I('lantern_wick', 'Starwick', 'quest', 0, 'A wick spun from starmetal thread. Every beacon needs one to be relit.'),
  I('elder_letter', "Elder Maren's Letter", 'quest', 0, 'A sealed letter for the Warden of the Lanternkeepers.'),
  I('royal_writ', 'Royal Writ', 'quest', 0, 'A writ from Queen Isolde granting passage through Aldmark.'),
  I('sea_chart', 'Storm Chart', 'quest', 0, 'Ione\'s chart of the currents around Thessa Isle.'),
  I('jarl_horn', "Jarl's Horn", 'quest', 0, 'A drinking horn that marks a guest of the High Jarl.'),
  I('amber_key', 'Amber Key', 'quest', 0, 'A key of amber that opens the grove-gate of Velesk.'),
  I('spirit_bell', 'Spirit Bell', 'quest', 0, 'A small bronze bell that calls lost spirits home.'),
  I('star_map', 'Sunspire Star Map', 'quest', 0, 'A map of the sky showing where the Twin Suns align.'),
  I('lotus_relic', 'Lotus Relic', 'quest', 0, 'A golden lotus from the Wheel Temple\'s inner shrine.'),
  I('heart_shard', 'Heartflame Shard', 'quest', 0, 'A shard of the first lantern, burning cold and bright.'),
  I('lost_ring', 'Engraved Ring', 'quest', 0, 'A silver ring engraved with two names.'),
  I('medicine', 'Fen Remedy', 'quest', 0, 'A bitter remedy brewed by Wren.'),
  I('cargo', 'Sealed Crate', 'quest', 0, 'A Gilded Scale crate. Do not open it.'),
  // ---- Monster parts and rare materials -------------------------------------------------
  I('tusk', 'Orc-Tusk Trophy', 'material', 14, 'A filed tusk on a leather thong. Orcs trade them as proof of a fair fight.'),
  I('cog', 'Brass Cog', 'material', 8, 'A precise brass gear, still oiled. Every artificer wants more.'),
  I('marks_pouch', 'Heavy Purse', 'treasure', 60, 'Someone else\'s money. Now yours. Sell it for marks.'),
  I('brimstone', 'Brimstone', 'material', 12, 'Yellow stone that smells of rotten eggs and burns very well.'),
  I('kobold_candle', 'Kobold Candle', 'material', 6, 'A tallow candle kobolds wear on their heads. It never quite goes out.'),
  I('dragon_scale', 'Dragon Scale', 'material', 160, 'A scale as big as a shield, and harder.'),
  I('dragon_heart', 'Dragonheart Ember', 'material', 900, 'The ember at the heart of a dragon. It is warm enough to cook on, which you should not do.'),
  I('venom_sac', 'Venom Sac', 'material', 16, 'A bulging sac of venom. Handle with gloves. Thick gloves.'),
  I('eclipse_sigil', 'Eclipse Sigil', 'material', 40, 'A black-and-gold sun badge of the Eclipse Covenant. It feels cold.'),
  I('grave_dust', 'Grave Dust', 'material', 12, 'Dust from an opened tomb. Necromancers pay well for it, and ask no questions.'),
  I('tome_page', 'Forbidden Page', 'material', 30, 'A page torn from a tome of necromancy. The ink moves when you are not looking.'),
  I('ectoplasm', 'Ectoplasm', 'material', 18, 'The glowing residue a ghost leaves behind. Slightly sticky. Very cold.'),
  I('crimson_ash', 'Crimson Ash', 'material', 24, 'What is left of a vampire in the sun. Alchemists use it for unpleasant things.'),
  I('bat_wing', 'Bat Wing', 'material', 6, 'Leathery and thin. A staple of every witch\'s pantry.'),
  I('fiend_horn', 'Fiend Horn', 'material', 45, 'A curled horn from a creature of the Pale Below. It is still warm.'),
  I('arcane_dust', 'Arcane Dust', 'material', 14, 'Glittering dust left by spent magic. The base of every enchantment.'),
  I('aether_shard', 'Aether Shard', 'material', 60, 'A blue crystal humming with sky-magic. It lifts the skyships of the Concord.'),
  I('lockpick', 'Lockpick Set', 'tool', 25, 'Picks and tension wrenches in a soft roll. The Lampless use them; Keepers borrow them.'),
  I('fairy_dust', 'Fairy Dust', 'material', 20, 'A pinch of glittering dust from the Glimmer Court. It makes things lighter, including your mood.'),
  I('unicorn_hair', 'Unicorn Hair', 'material', 150, 'A single silver hair, freely given. It cures poisons and cannot be stolen: it vanishes if you try.'),
  I('pearl', 'Sea Pearl', 'material', 40, 'A lustrous pearl from the reefs of Coralhaven.'),
  I('silk', 'Spider Silk', 'material', 10, 'Strong as wire and light as breath.'),
  I('fenrir_fang', 'Fang of Fenrir', 'material', 1200, 'A fang as long as your arm, from the wolf who hunted the sun.'),
  I('halo_shard', 'Halo Shard', 'material', 220, 'A fragment of a Lumen\'s halo. It glows like a sunrise.'),
  I('phylactery', 'Cracked Phylactery', 'material', 800, 'The soul-jar of a lich, broken open. It is empty now. Probably.'),
  I('infernal_core', 'Infernal Core', 'material', 1000, 'A heart of hellfire, torn from a lord of the Rift.'),
  I('tide_pearl', 'Tide Pearl', 'material', 30, 'A pearl that is always slightly wet.'),
  // Ingots and smithing
  I('iron_ingot', 'Iron Ingot', 'material', 18, 'A bar of smelted iron, ready for the anvil.'),
  I('silver_ingot', 'Silver Ingot', 'material', 40, 'A bar of pure silver. Vampires and werewolves hate it.'),
  I('starsteel_ingot', 'Starsteel Ingot', 'material', 220, 'Iron folded with starmetal. It rings like a bell when struck.'),
  I('dragonsteel_ingot', 'Dragonsteel Ingot', 'material', 900, 'Starsteel quenched in dragon-fire. Only Hammerdeep can work it.'),
  // ---- Alchemy -------------------------------------------------------------------------
  I('hi_potion', 'Greater Healing Draught', 'potion', 90, 'A deep red tonic. Restores 70% HP.', { heal: 0.7 }),
  I('mana_potion', 'Aether Tonic', 'potion', 40, 'A blue fizzing tonic. Restores 50 mana.', { mana: 50 }),
  I('stamina_tonic', 'Stamina Tonic', 'potion', 30, 'Tastes of mushrooms and honey. Stamina costs 30% less for 3 minutes.', { buff: { stamina: 0.3 }, dur: 180 }),
  I('elixir_might', 'Elixir of Might', 'potion', 60, '+25% ATK for 5 minutes.', { buff: { atkPct: 0.25 }, dur: 300 }),
  I('elixir_ward', 'Elixir of Warding', 'potion', 60, '+30% DEF for 5 minutes.', { buff: { defPct: 0.3 }, dur: 300 }),
  I('elixir_ember_ward', 'Fireward Elixir', 'potion', 70, 'Take 40% less Ember damage for 5 minutes.', { buff: { resEmber: 0.4 }, dur: 300 }),
  I('elixir_frost_ward', 'Frostward Elixir', 'potion', 70, 'Take 40% less Frost damage for 5 minutes.', { buff: { resFrost: 0.4 }, dur: 300 }),
  I('shadow_draught', 'Shadow Draught', 'potion', 90, 'Foes notice you 60% later for 3 minutes. The Lampless call it "a quiet night".', { buff: { stealth: 0.6 }, dur: 180 }),
  I('moonhowl_draught', 'Moonhowl Draught', 'potion', 80, '+15% Crit Rate and faster sprinting for 3 minutes. Wolfkin swear by it.', { buff: { critRate: 0.15, speed: 0.15 }, dur: 180 }),
  I('radiant_water', 'Radiant Water', 'potion', 50, 'Holy water from Aurelune. Cleanses curses and wards off the unholy for 3 minutes.', { buff: { resShadow: 0.4 }, cleanse: 1, dur: 180 }),
  I('philosophers_salt', "Philosopher's Salt", 'potion', 2000, 'The great work. Permanently raises the active hero\'s max HP by 5%.', { permanent: { hpPct: 0.05 } }),
  I('fire_bomb', 'Fire Flask', 'bomb', 30, 'Throw it (G). Bursts into flame: 180% ATK Ember damage around it.', { bomb: { elem: 'ember', mult: 1.8, r: 3 } }),
  I('frost_bomb', 'Frost Flask', 'bomb', 30, 'Throw it (G). Bursts into freezing fog: 150% ATK Frost damage, slowing foes.', { bomb: { elem: 'frost', mult: 1.5, r: 3.5, slow: 0.5 } }),
  I('shock_bomb', 'Spark Flask', 'bomb', 30, 'Throw it (G). Bursts in a crackle of lightning: 160% ATK Volt damage.', { bomb: { elem: 'volt', mult: 1.6, r: 3 } }),
  I('oil_ember', 'Cinder Oil', 'oil', 40, 'Coat your blade: normal attacks deal Ember damage for 3 minutes.', { oil: 'ember', dur: 180 }),
  I('oil_frost', 'Rime Oil', 'oil', 40, 'Coat your blade: normal attacks deal Frost damage for 3 minutes.', { oil: 'frost', dur: 180 }),
  I('oil_volt', 'Storm Oil', 'oil', 40, 'Coat your blade: normal attacks deal Volt damage for 3 minutes.', { oil: 'volt', dur: 180 }),
  I('oil_silver', 'Silver Oil', 'oil', 60, 'Coat your blade: +35% damage to the unholy and to beasts for 3 minutes.', { oil: 'silver', dur: 180 }),
  // ---- Artifice (magic engineering) ------------------------------------------------------
  I('spring_boots', 'Aether Spring-Boots', 'gadget', 300, 'Brass boots with aether coils: jump twice as high. Always on once built.', { gadget: { jump: 1.45 } }),
  I('aether_glider', 'Concord Glider Mk II', 'gadget', 500, 'Silk and brass wings with a little aether engine: glide faster and lose height more slowly.', { gadget: { glide: 1.5 } }),
  I('aether_compass', 'Aether Compass', 'gadget', 300, 'Its needle points to the nearest treasure chest. Always on once built.', { gadget: { compass: 1 } }),
  I('prism_lantern', 'Prism Lantern', 'gadget', 600, 'A lantern of Lumen glass. Reveals hidden ghosts and lights dark places brightly.', { gadget: { lantern: 1 } }),
  I('storm_gauntlet', 'Storm Gauntlet', 'gadget', 600, 'Press G to grapple toward where you look, on a lightning tether.', { gadget: { grapple: 1 } }),
  I('turret_kit', 'Turret Kit', 'bomb', 80, 'Throw it (G) to unfold a spark turret for 15 seconds.', { turret: { elem: 'volt', mult: 0.7, dur: 15 } }),
  I('repair_kit', 'Repair Kit', 'tool', 30, 'Mends a broken construct, or a broken bridge, or a broken Brass Concord apprentice\'s pride.'),
  I('skyship_pass', 'Skyship Pass', 'tool', 80, 'One trip on any Brass Concord skyship.'),
  // ---- New peoples' food -----------------------------------------------------------------
  I('grapes', 'Grapes', 'ingredient', 4, 'Purple grapes from the Saltreach vineyards. Satyrs guard them jealously.', { region: 'saltreach' }),
  I('crab_meat', 'Crab Meat', 'ingredient', 8, 'Sweet white meat from a giant crab.'),
  I('moonpetal', 'Moonpetal', 'ingredient', 9, 'A pale flower that only opens at night. The Aelfar eat it in salads.', { region: 'velesk' }),
  I('deep_mushroom', 'Deepcap', 'ingredient', 6, 'A glowing mushroom grown in the halls of Hammerdeep.', { region: 'skaldheim' }),
  I('crab_cakes', 'Coralhaven Crab Cakes', 'food', 40, 'Crab, salt and a secret merfolk seaweed. +20% Tide DMG for 5 minutes.', { buff: { tideDmg: 0.2 }, dur: 300 }),
  I('elven_waybread', 'Moonvale Waybread', 'food', 44, 'One bite fills you for a day. Restores 30% HP and stamina regenerates faster for 5 minutes.', { heal: 0.3, buff: { stamina: 0.15 }, dur: 300 }),
  I('deepcap_stew', 'Hammerdeep Deepcap Stew', 'food', 36, 'Thick, salty and glowing slightly. +25% DEF for 5 minutes.', { buff: { defPct: 0.25 }, dur: 300 }),
  I('ironbrow_roast', 'Ironbrow War-Roast', 'food', 40, 'A whole haunch roasted on a spear. +22% ATK for 5 minutes. Orcs call it a snack.', { buff: { atkPct: 0.22 }, dur: 300 }),
  I('fae_honeydew', 'Glimmer Honeydew', 'food', 38, 'Fairy honey on grapes. Energy Recharge +25% for 5 minutes.', { buff: { recharge: 0.25 }, dur: 300 }),
  I('crimson_wine', 'Morrowgrave Vintage', 'food', 60, 'Red wine from the Crimson Court\'s vineyards. Only wine, they swear. +15% Crit DMG and heals on hit for 5 minutes.', { buff: { critDmg: 0.15, lifesteal: 0.02 }, dur: 300 }),
  I('sunbread', 'Aurelune Sunbread', 'food', 34, 'Baked by the Lumen at dawn. Heals 25% and +20% Radiance DMG for 5 minutes.', { heal: 0.25, buff: { lightDmg: 0.2 }, dur: 300 }),
  // ---- Quest items for the new arcs --------------------------------------------------------
  I('arcanum_seal', 'Arcanum Admission Seal', 'quest', 0, 'A wax seal stamped with a falling star. It admits one student to the Starfall Arcanum.'),
  I('clockwork_crown', 'The Clockwork Crown', 'quest', 0, 'An Arcanum artifact that measures magic. A kobold wore it as a hat.'),
  I('covenant_ledger', 'Covenant Ledger', 'quest', 0, 'A ledger of payments in a cipher the Lampless can read. One name appears on every page.'),
  I('chain_link', 'Broken Chain-Link', 'quest', 0, 'A link of the chain that bound Fenrir. It was cut, not broken.'),
  I('curse_nail', 'Curse-Nail', 'quest', 0, 'A black iron nail carved with Eclipse runes. It was driven into a unicorn\'s horn.'),
  I('bell_clapper', 'Silent Clapper', 'quest', 0, 'The clapper of a Silent Bell. It makes no sound, which is the point.'),
  I('blood_letter', 'Letter Sealed in Red', 'quest', 0, 'A letter from Lady Isavel Morvaine, sealed with crimson wax and a single thorn.'),
  I('war_banner', 'Ironbrow Banner', 'quest', 0, 'The true war-banner of the Ironbrow clans, stolen by Skarza.'),
  I('dragon_egg', 'Whelp Egg', 'quest', 0, 'A warm egg, scaled and rocking gently. Something inside it is impatient.'),
  I('gate_key', 'Nethergate Key', 'quest', 0, 'A key of black glass that locks the Nethergate. Three were made; this is the last.'),
  I('eclipse_writ', 'The Hierophant\'s Writ', 'quest', 0, 'Orders sealed with the Covenant sun, and beneath it, a royal signet.'),
].map((i) => [i.id, i]));

// Recipes: dish -> ingredients. Cooked at campfires, inns and the Keepers' camp.
export const RECIPES = {
  skewer: { raw_meat: 1, herbs: 1 },
  apple_pie: { apple: 2, flour: 1, butter: 1 },
  mushroom_soup: { mushroom: 2, milk: 1, herbs: 1 },
  pottage: { raw_meat: 1, flour: 1, mushroom: 1 },
  olive_bread: { olive: 2, flour: 1, salt: 1 },
  sea_bream: { fish: 1, olive: 1, salt: 1 },
  smoked_salmon: { salmon: 1, salt: 1 },
  snowberry_porridge: { snowberry: 2, milk: 1 },
  beet_soup: { beet: 2, raw_meat: 1, herbs: 1 },
  honey_cake: { honey: 1, flour: 1, egg: 1 },
  rice_balls: { rice: 2, fish: 1, salt: 1 },
  spirit_tea: { tea_leaves: 1, honey: 1 },
  spiced_flatbread: { flour: 1, spices: 1 },
  date_sweets: { dates: 2, honey: 1 },
  lentil_curry: { lentils: 2, spices: 1, rice: 1 },
  lotus_tea: { lotus_seed: 1, tea_leaves: 1 },
  keeper_stew: { raw_meat: 1, mushroom: 1, herbs: 2, salt: 1 },
  crab_cakes: { crab_meat: 1, salt: 1, flour: 1 },
  elven_waybread: { flour: 1, moonpetal: 1, honey: 1 },
  deepcap_stew: { deep_mushroom: 2, raw_meat: 1, salt: 1 },
  ironbrow_roast: { raw_meat: 2, spices: 1 },
  fae_honeydew: { grapes: 2, honey: 1, fairy_dust: 1 },
  crimson_wine: { grapes: 3 },
  sunbread: { flour: 1, honey: 1, egg: 1 },
};

// Things you can pick up in the wild, by region (and where: forest, open,
// water's edge, mountains). weight = how common.
export const GATHER = {
  apple: { regions: ['vale', 'aldmark'], where: 'tree', color: '#d83a2a', weight: 3 },
  berries: { regions: ['vale', 'aldmark', 'velesk', 'skaldheim', 'kiyoshu'], where: 'forest', color: '#8a2a5a', weight: 4 },
  mushroom: { regions: ['vale', 'aldmark', 'velesk', 'kiyoshu', 'suvarna', 'skaldheim'], where: 'forest', color: '#c8a070', weight: 4 },
  herbs: { regions: ['vale', 'aldmark', 'saltreach', 'velesk', 'kiyoshu', 'suvarna', 'qadir'], where: 'open', color: '#7ad04a', weight: 5 },
  olive: { regions: ['saltreach'], where: 'open', color: '#6a8a3a', weight: 3 },
  snowberry: { regions: ['skaldheim'], where: 'any', color: '#f0f4f8', weight: 3 },
  beet: { regions: ['velesk'], where: 'open', color: '#8a1a3a', weight: 2 },
  tea_leaves: { regions: ['kiyoshu'], where: 'open', color: '#4a8a3a', weight: 3 },
  dates: { regions: ['qadir'], where: 'water', color: '#8a4a1a', weight: 3 },
  lotus_seed: { regions: ['suvarna'], where: 'water', color: '#f0a0c0', weight: 3 },
  honey: { regions: ['velesk', 'vale', 'suvarna'], where: 'forest', color: '#f0b030', weight: 1 },
  iron_ore: { regions: ['aldmark', 'skaldheim', 'velesk', 'kiyoshu', 'qadir', 'saltreach', 'vale', 'suvarna', 'gloam'], where: 'rock', color: '#8a7a6a', weight: 3 },
  silver_ore: { regions: ['skaldheim', 'kiyoshu', 'qadir', 'gloam'], where: 'rock', color: '#d8dce8', weight: 1 },
  grapes: { regions: ['saltreach'], where: 'open', color: '#6a2a7a', weight: 3 },
  moonpetal: { regions: ['velesk'], where: 'forest', color: '#e8e8ff', weight: 2 },
  deep_mushroom: { regions: ['skaldheim'], where: 'rock', color: '#7ad8c8', weight: 2 },
  pearl: { regions: ['saltreach'], where: 'water', color: '#f0ece0', weight: 1 },
  arcane_dust: { regions: ['aldmark', 'kiyoshu', 'gloam'], where: 'rock', color: '#c88aff', weight: 1 },
  fairy_dust: { regions: ['vale'], where: 'forest', color: '#ffd8f8', weight: 1 },
};

// ---- relics ------------------------------------------------------------------------
export const RELIC_SLOTS = [
  { key: 'pendant', name: 'Pendant', mains: ['hp'] },
  { key: 'ring', name: 'Ring', mains: ['atk'] },
  { key: 'bracer', name: 'Bracer', mains: ['atkPct', 'hpPct', 'defPct', 'recharge'] },
  { key: 'amulet', name: 'Amulet', mains: ['elemDmg', 'physDmg', 'atkPct', 'hpPct', 'defPct'] },
  { key: 'crest', name: 'Crest', mains: ['critRate', 'critDmg', 'heal', 'atkPct', 'hpPct'] },
];

export const STAT_NAMES = {
  hp: 'HP', atk: 'ATK', def: 'DEF', hpPct: 'HP%', atkPct: 'ATK%', defPct: 'DEF%', critRate: 'Crit Rate', critDmg: 'Crit DMG',
  recharge: 'Energy Recharge', elemDmg: 'Elemental DMG', physDmg: 'Physical DMG', heal: 'Healing Bonus', dmg: 'DMG Bonus',
  skillDmg: 'Skill DMG', burstDmg: 'Burst DMG', chargedDmg: 'Charged Attack DMG', reactDmg: 'Reaction DMG', shield: 'Shield Strength',
  stamina: 'Stamina Saved', swirlDmg: 'Swirl DMG', normalDmg: 'Normal Attack DMG',
};
export const PCT_STATS = new Set(['hpPct', 'atkPct', 'defPct', 'critRate', 'critDmg', 'recharge', 'elemDmg', 'physDmg', 'heal', 'dmg', 'skillDmg', 'burstDmg', 'chargedDmg', 'reactDmg', 'shield', 'stamina', 'swirlDmg', 'normalDmg']);

// Main stat values at tier 5 (tiers 1..5 scale them down).
export const MAIN_MAX = { hp: 4780, atk: 311, atkPct: 0.466, hpPct: 0.466, defPct: 0.583, recharge: 0.518, elemDmg: 0.466, physDmg: 0.583, critRate: 0.311, critDmg: 0.622, heal: 0.359 };
// One roll of a substat at tier 5.
export const SUB_ROLL = { hp: 299, atk: 19, def: 23, hpPct: 0.058, atkPct: 0.058, defPct: 0.073, critRate: 0.039, critDmg: 0.078, recharge: 0.065 };

export const RELIC_SETS = {
  vigil: { name: "Lanternkeeper's Vigil", region: 'vale', two: { atkPct: 0.18 }, four: { burstDmg: 0.2 }, text4: 'Burst DMG +20%.' },
  dawnguard: { name: "Dawnguard's Oath", region: 'aldmark', two: { hpPct: 0.2 }, four: { shield: 0.35, defPct: 0.15 }, text4: 'Shield Strength +35% and DEF +15%.' },
  mariner: { name: 'Tideborn Mariner', region: 'saltreach', two: { tideDmg: 0.15 }, four: { heal: 0.3 }, text4: 'Healing Bonus +30%.' },
  skald: { name: 'Rimebound Skald', region: 'skaldheim', two: { frostDmg: 0.15 }, four: { critRate: 0.2 }, text4: 'Crit Rate +20%.' },
  warden: { name: 'Grove Warden', region: 'velesk', two: { galeDmg: 0.15 }, four: { swirlDmg: 0.6 }, text4: 'Swirl DMG +60%.' },
  spirits: { name: 'Thousand Spirits', region: 'kiyoshu', two: { voltDmg: 0.15 }, four: { recharge: 0.2, skillDmg: 0.2 }, text4: 'Energy Recharge +20% and Skill DMG +20%.' },
  sunwalker: { name: 'Sunwalker', region: 'qadir', two: { emberDmg: 0.15 }, four: { reactDmg: 0.4 }, text4: 'Reaction DMG +40%.' },
  ascetic: { name: 'Lotus Ascetic', region: 'suvarna', two: { recharge: 0.2 }, four: { burstDmg: 0.25 }, text4: 'Burst DMG +25%.' },
  duelist: { name: 'Ashen Duelist', region: 'any', two: { atkPct: 0.18 }, four: { normalDmg: 0.35 }, text4: 'Normal Attack DMG +35%.' },
  nightblood: { name: 'Nightblood Regalia', region: 'velesk', two: { shadowDmg: 0.15 }, four: { lifesteal: 0.04, critDmg: 0.2 }, text4: 'Heal 4% of damage dealt; Crit DMG +20%.' },
  shadowstep: { name: 'Shadowstep Leathers', region: 'any', two: { critRate: 0.1 }, four: { skillDmg: 0.25, critDmg: 0.2 }, text4: 'Skill DMG +25% and Crit DMG +20%.' },
  arcanist: { name: 'Starfall Arcanist', region: 'aldmark', two: { elemDmg: 0.12 }, four: { spellDmg: 0.35, mana: 0.3 }, text4: 'Spell DMG +35%; mana regenerates 30% faster.' },
  wolfsbane: { name: 'Wolfsbane Hunter', region: 'skaldheim', two: { atkPct: 0.18 }, four: { beastDmg: 0.35, critRate: 0.1 }, text4: '+35% DMG to beasts; Crit Rate +10%.' },
  dragonslayer: { name: 'Dragonslayer\'s Pledge', region: 'qadir', two: { hpPct: 0.2 }, four: { bossDmg: 0.3, resAll: 0.15 }, text4: '+30% DMG to great foes; take 15% less elemental DMG.' },
};
STAT_NAMES.tideDmg = 'Tide DMG';
STAT_NAMES.frostDmg = 'Frost DMG';
STAT_NAMES.galeDmg = 'Gale DMG';
STAT_NAMES.voltDmg = 'Volt DMG';
STAT_NAMES.emberDmg = 'Ember DMG';
Object.assign(STAT_NAMES, { lightDmg: 'Radiance DMG', shadowDmg: 'Umbra DMG', lifesteal: 'Lifesteal', spellDmg: 'Spell DMG', mana: 'Mana Regen', beastDmg: 'DMG vs Beasts', bossDmg: 'DMG vs Great Foes', resAll: 'Elemental RES', summonDmg: 'Summon DMG' });
for (const k of ['tideDmg', 'frostDmg', 'galeDmg', 'voltDmg', 'emberDmg', 'lightDmg', 'shadowDmg', 'lifesteal', 'spellDmg', 'mana', 'beastDmg', 'bossDmg', 'resAll', 'summonDmg']) PCT_STATS.add(k);

// Random relic for a region tier (1..5) and an optional set.
export function rollRelic(rng, tier, set = null, slotKey = null) {
  const sets = Object.keys(RELIC_SETS);
  const s = set || sets[Math.floor(rng() * sets.length)];
  const slot = slotKey ? RELIC_SLOTS.find((x) => x.key === slotKey) : RELIC_SLOTS[Math.floor(rng() * RELIC_SLOTS.length)];
  const mainStat = slot.mains[Math.floor(rng() * slot.mains.length)];
  const k = 0.25 + 0.75 * (tier / 5);
  const rarity = Math.min(5, 2 + Math.floor(tier / 2) + (rng() < 0.25 ? 1 : 0));
  const main = { stat: mainStat, value: MAIN_MAX[mainStat] * k * (0.8 + rarity * 0.04) };
  const pool = Object.keys(SUB_ROLL).filter((x) => x !== mainStat);
  const subs = [];
  const nSubs = Math.min(4, rarity - 1);
  for (let i = 0; i < nSubs; i++) {
    const st = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const rolls = 1 + Math.floor(rng() * Math.min(3, tier));
    subs.push({ stat: st, value: SUB_ROLL[st] * rolls * (0.7 + rng() * 0.3) * k });
  }
  return { uid: Math.floor(rng() * 2 ** 31).toString(36) + Date.now().toString(36).slice(-4), set: s, slot: slot.key, rarity, main, subs };
}

export function fmtStat(stat, v) {
  return PCT_STATS.has(stat) ? `${(v * 100).toFixed(1)}%` : `${Math.round(v)}`;
}
