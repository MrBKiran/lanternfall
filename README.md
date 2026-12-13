# Lanternfall

An original low-poly fantasy open-world RPG that runs in your browser, played in third person. It's built with [Three.js](https://threejs.org/) on WebGL 2 with custom GLSL shaders, and bundled with [Vite](https://vite.dev/).

**[Play Lanternfall](https://mrbkiran.github.io/lanternfall/)** in a desktop or phone browser. There's nothing to install and no account to create.

![The village of Mossbrook by day, with the hero at the well and the game's interface](docs/mossbrook.jpg)

> On the longest night of Frostwane, all nine beacons of Aurelan went dark at once, and the Hollow Citadel rose from the crater at the heart of the land. You are the last Lanternkeeper. Relight the beacons, gather companions, and learn who is helping the Hollow King.

## The world

- **Nine lands on a 4 km continent.** You travel from the green Vale through the knightly Kingdom of Aldmark, the island Saltreach Republic, snowy Skaldheim, the birch forests of Velesk, the shrine valleys of Kiyoshu, the desert Sunlands of Qadir and the jungles of Suvarna, to the Gloamheart crater at the centre. Each land has its own terrain, weather, architecture, clothing, faith and creatures.
- **29 settlements**, from villages to capitals. Among them are a dwarven hold, an elven court, an orc stronghold, a merfolk harbour, a vampire count's castle, a celestial sanctuary, a fairy glen and the Starfall Arcanum, an academy of magic.
- **Kingdoms, guilds and secret societies.** There are 25 factions, each tracking its own reputation with you:
  - the kingdoms and their rulers;
  - the Adventurers' Guild and its bounty board, and the Gilded Scale merchants and their contracts;
  - the Brass Concord's skyships and the Starfall Arcanum;
  - the Lampless thieves and the Silent Bell assassins;
  - a hidden circle plotting to rule the world.
- **Faiths and gods.** Eight faiths and ten gods. Temples give a blessing for a small offering.
- **Peoples.** Humans, Aelfar elves, Dvergr dwarves, Vulpkin and Felari beastfolk, Kestrin, Merrow merfolk, Taurkin, orcs, goblins, kobolds, Drakari dragonborn, satyrs, wolfkin, the angelic Lumen, Fiendborn, Nightborn, giants and fae.
- **Seasons, weather and day and night.** A day lasts 24 minutes and each season three days, from Bloomtide to Frostwane. Rain, storms, snow, mist and sandstorms come and go by region, and grass and trees change with the seasons.

## What you do

- **Story and quests.** 68 quests: a 30-part main story across every land and 38 side quests. They include choices with consequences and faction questlines.
- **A party of heroes.** Recruit up to 12 companions to join the Wayfarer, each with their own weapon, element, skill and burst. Four travel together, and you switch between them in battle.
- **Elements and reactions.** Ember, Tide, Gale, Frost, Volt, Radiance and Umbra combine into ten reactions. Relighting a beacon teaches the Wayfarer that beacon's element.
- **Weapons.** 14 weapon types with their own movesets: sword, greatsword, curved blade, polearm, hammer, greataxe, staff, scythe, twin daggers, sai, claws, chain-sickle, flail and bow. There are 77 named weapons across five rarities. Smiths temper them with ore, and enchanters inscribe them with runes.
- **Relics.** Five relic slots and 14 relic sets with two-piece and four-piece bonuses.
- **Paths of magic.** Trainers teach eight Paths: Spellblade, Sorcerer, Necromancer, Summoner, Assassin, Templar, Artificer and Alchemist. Each Path has four spells, 32 in all, and they cover raising the dead, calling spirit wolves and phoenixes, and building turrets and brass golems.
- **Familiars.** Ten familiars, from a shadow cat to a pocket drake, each with a passive gift.
- **Crafting.** Alchemy benches brew potions and flasks. Forges smelt ore into ingots and weapons. Artificers build gadgets such as gliders, grapples and turret kits, and enchanters carve runes. You can also learn 24 recipes to cook.
- **Monsters and bosses.** 91 kinds of creature from myth and folklore, and 24 bosses, from a Black Hound and a wyvern to Fenrir, the Storm Dragon and the Hollow King.
- **Exploring.** Climb, glide, swim and sprint. Gather herbs and ore, open chests in ruins, clear bandit camps, attune waystones to fast travel, and fly the skyships between cities.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | W A S D | Left thumb stick |
| Look around | Mouse (click the world first) | Drag with your right thumb |
| Attack (hold for a charged attack) | Left click | ⚔ |
| Skill / burst | E / Q | E / Q |
| Cast a spell / next spell | X / V | — |
| Throw a flask or kit | G | — |
| Jump, glide, leap off walls | Space | ⤒ |
| Dash (hold to sprint) | Shift | » |
| Walk quietly | Ctrl | — |
| Talk, gather, open, relight | F | F |
| Lock on | R or right click | — |
| Quick heal | Z | — |
| Switch hero | 1 to 4 | — |
| Heroes, bag, quests, map, Paths, codex | C, B, J, M, P, K | Top buttons |
| Menu | Esc | ☰ |

In conversations, press Space, F or Enter to continue, and 1 to 9 to pick a reply.

## Saving

The game saves itself every 45 seconds, when you rest, travel or finish a quest, and when you close the tab. The save lives in your browser's local storage, so it stays on that device and browser. The settings page has **Save now** and lets you change the graphics quality, mouse sensitivity and volume.

## Run it locally

You need [Node.js](https://nodejs.org/) 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Then open the address Vite prints, normally http://localhost:5173. Add `?q=low`, `?q=medium` or `?q=high` to the address to force a graphics quality.

To make the production build:

```bash
npm run build     # writes the site to dist/
npm run preview   # serves dist/ so you can check it
```

The build uses relative paths, so the `dist/` folder works from any folder on any static host.

## Hosting

The game is hosted for free on GitHub Pages. On every push to `main`, the workflow in [.github/workflows/deploy.yml](.github/workflows/deploy.yml) installs the dependencies, builds the game and deploys `dist/`. The repository's Pages source is set to **GitHub Actions**.

## Project layout

| Path | What it holds |
| --- | --- |
| `index.html` | The page: game canvas and the layers for the HUD and interface |
| `src/main.js` | Boot: builds the world, then starts the game and its interface |
| `src/game.js` | The game loop and the glue between systems: interaction, beacons, travel, saving, bounty boards |
| `src/engine/` | The renderer, quality levels and post-processing |
| `src/world/` | World generation on the GPU, terrain, water, sky and weather, forests, grass, towns and their architecture |
| `src/actors/` | The skinned character rig, the hero, townsfolk, creatures and bosses, movesets |
| `src/systems/` | Input, camera, combat and reactions, party, skills and spells, quests, loot, time and seasons, saved state, effects, sound |
| `src/data/` | The world's content: lands, settlements, lore and factions, heroes, creatures, weapons, items, magic, NPCs and quests |
| `src/ui/` | The HUD, conversations and town services, the menu book, the title screen and character creator |
| `src/style.css` | The storybook look of the interface |

## Credits

- [Three.js](https://threejs.org/) renders the 3D world and [Vite](https://vite.dev/) runs the dev server and build. Both are under the MIT License.
- The fonts [Uncial Antiqua](https://fonts.google.com/specimen/Uncial+Antiqua) and [Alegreya Sans](https://fonts.google.com/specimen/Alegreya+Sans) come from Google Fonts under the SIL Open Font License.
- Everything else, including the terrain, characters, buildings, creatures, story and sound, is original and generated in code. There are no asset files. The monsters draw on public-domain mythology, and the gods and faiths of Aurelan are invented.
