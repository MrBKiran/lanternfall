# Lanternfall

An original low-poly fantasy RPG set on an open island, played in third person in your browser. It's built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/).

**[Play Lanternfall](https://mrbkiran.github.io/lanternfall/)** in a desktop or phone browser. There's nothing to install and no account to create.

![The Lanternfall title screen over the village of Mossbrook at dusk](docs/title-screen.jpg)

> The three great lanterns of the Vale have gone dark, and the gloom creeps closer every night. Take up your sword and your little lantern, and bring back the light.

## Features

- **An island to explore.** The Vale has the village of Mossbrook, the lake Mirrormere, forests, mountains, standing stones and old roads.
- **A quest line.** Elder Ysolde sends you to drive back the gloomlings, then to defeat three Hollow Wardens and rekindle the Ridge, Fen and Shore lanterns.
- **Sword combat.** Gloomlings get stronger the farther you roam from Mossbrook, and more of them come out at night. Each lantern you relight thins them out and becomes your respawn point.
- **Villagers and a shop.** Talk to Elder Ysolde, Old Tam and Pip. Wren the Trader sells healing tonics, blade upgrades and sturdier cloaks, and buys the gloom gel that creatures drop.
- **Growth.** Earn experience, levels and coins. If you fall in battle, you lose a quarter of your coins.
- **Day and night.** A full day lasts eight minutes, with a sun and moon that cross the sky and stars at night.
- **Maps.** The minimap shows your surroundings, and the world map marks the village, the lanterns and your next goal.
- **Autosave.** Progress saves every 15 seconds in your browser's local storage, so it stays on that device and browser.
- **Touch controls** for phones and tablets.
- **No asset files.** The terrain, characters, buildings and sound effects are all generated in code. The only downloads are the game script, its stylesheet and two Google Fonts.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | W A S D or the arrow keys | Left thumb stick |
| Look around | Click the world to steer with the mouse, or drag | Drag with your right thumb |
| Strike | Left click, J or K | Strike |
| Jump | Space | Jump |
| Run | Hold Shift | Run (tap to turn on or off) |
| Talk or use | E or F | Use |
| Drink a healing tonic | Q | Tonic |
| Open the map | M or Tab | Map |
| Pause | Esc or P | Menu |
| Choose a reply | 1 to 5 | Tap the reply |
| Zoom the camera | Mouse wheel | Not available |

## Run it locally

You need [Node.js](https://nodejs.org/) 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Then open the address Vite prints, normally http://localhost:5173.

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
| `index.html` | The page: game canvas, HUD, menus and dialogue box |
| `src/main.js` | Boot, game loop, game modes, saving and loading |
| `src/world/` | The island's shape and terrain, sky and day cycle, Mossbrook, the lantern shrines, forests and props, colliders |
| `src/actors/` | The hero, the villagers, the creatures and the shared character builder |
| `src/systems/` | Input, camera, quests and shop, item drops, sound |
| `src/ui/hud.js` | The HUD: vitals, quest tracker, minimap, world map, toasts and dialogue |
| `src/style.css` | The storybook look of the interface |

## Credits

- [Three.js](https://threejs.org/) renders the 3D world and [Vite](https://vite.dev/) runs the dev server and build. Both are under the MIT License.
- The fonts [Uncial Antiqua](https://fonts.google.com/specimen/Uncial+Antiqua) and [Alegreya Sans](https://fonts.google.com/specimen/Alegreya+Sans) come from Google Fonts under the SIL Open Font License.
