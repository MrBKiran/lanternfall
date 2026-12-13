// Hand-placed geography: settlements, rivers, fjords, lakes, islands and roads.
// Heights come later, from the generated base terrain (see world/planner.js).

// kind: capital | town | village | hamlet | fort | outpost | temple | citadel | camp
export const SETTLEMENTS = [
  { key: 'mossbrook', name: 'Mossbrook', region: 'vale', kind: 'village', x: 0, z: 1300, r: 62 },
  { key: 'lanternwatch', name: 'Lanternwatch', region: 'vale', kind: 'hamlet', x: 420, z: 1680, r: 30, h: 12 },
  { key: 'highcrown', name: 'Highcrown', region: 'aldmark', kind: 'capital', x: -980, z: 720, r: 150 },
  { key: 'brennford', name: 'Brennford', region: 'aldmark', kind: 'town', x: -560, z: 1060, r: 72 },
  { key: 'greywatch', name: 'Greywatch', region: 'aldmark', kind: 'fort', x: -1330, z: 420, r: 46 },
  { key: 'saltreach', name: 'Saltreach', region: 'saltreach', kind: 'capital', x: -1620, z: -60, r: 150, h: 7 },
  { key: 'olivecrest', name: 'Olivecrest', region: 'saltreach', kind: 'village', x: -1220, z: -430, r: 56 },
  { key: 'thessa', name: 'Thessa Isle', region: 'saltreach', kind: 'temple', x: -1930, z: 300, r: 40, h: 16 },
  { key: 'hrimgard', name: 'Hrimgard', region: 'skaldheim', kind: 'capital', x: -1080, z: -1385, r: 130, h: 9 },
  { key: 'ulfstead', name: 'Ulfstead', region: 'skaldheim', kind: 'village', x: -700, z: -1020, r: 52 },
  { key: 'velgrad', name: 'Velgrad', region: 'velesk', kind: 'capital', x: 60, z: -1480, r: 140 },
  { key: 'birchwick', name: 'Birchwick', region: 'velesk', kind: 'village', x: -380, z: -1180, r: 52 },
  { key: 'kazehana', name: 'Kazehana', region: 'kiyoshu', kind: 'capital', x: 1060, z: -1260, r: 140 },
  { key: 'kumoyama', name: 'Kumoyama', region: 'kiyoshu', kind: 'village', x: 680, z: -860, r: 52 },
  { key: 'sunspire', name: 'Sunspire', region: 'qadir', kind: 'capital', x: 1460, z: 90, r: 150 },
  { key: 'wahra', name: 'Wahra Oasis', region: 'qadir', kind: 'village', x: 1340, z: 450, r: 46 },
  { key: 'caravanserai', name: 'The Dune Caravanserai', region: 'qadir', kind: 'outpost', x: 1720, z: -380, r: 36 },
  { key: 'suvarnapur', name: 'Suvarnapur', region: 'suvarna', kind: 'capital', x: 1060, z: 1080, r: 140 },
  { key: 'kamala', name: 'Kamala Ghat', region: 'suvarna', kind: 'village', x: 700, z: 780, r: 52 },
  { key: 'citadel', name: 'The Hollow Citadel', region: 'gloam', kind: 'citadel', x: 0, z: -130, r: 95 },
  { key: 'keepers', name: "Lanternkeepers' Camp", region: 'gloam', kind: 'camp', x: -250, z: 400, r: 30 },
  // The wider world: academies, holds, courts and stranger places.
  { key: 'arcanum', name: 'The Starfall Arcanum', region: 'aldmark', kind: 'academy', style: 'arcane', x: -1050, z: 220, r: 80 },
  { key: 'hammerdeep', name: 'Hammerdeep Hold', region: 'skaldheim', kind: 'hold', style: 'dwarven', x: -1380, z: -1180, r: 85 },
  { key: 'silverbough', name: 'Silverbough', region: 'velesk', kind: 'town', style: 'elven', x: -600, z: -1300, r: 75 },
  { key: 'ironbrow', name: 'Ironbrow Hold', region: 'skaldheim', kind: 'stronghold', style: 'orc', x: -520, z: -620, r: 64 },
  { key: 'coralhaven', name: 'Coralhaven', region: 'saltreach', kind: 'village', style: 'merfolk', x: -1985, z: -380, r: 44, h: 5 },
  { key: 'morrowgrave', name: 'Castle Morrowgrave', region: 'velesk', kind: 'castle', style: 'nocturne', x: 380, z: -1540, r: 60 },
  { key: 'aurelune', name: 'Aurelune Sanctuary', region: 'kiyoshu', kind: 'sanctuary', style: 'celestial', x: 1200, z: -650, r: 50 },
  { key: 'glimmerglen', name: 'Glimmerglen', region: 'vale', kind: 'glade', style: 'fae', x: -280, z: 1640, r: 40 },
];

// Lairs of the great foes that do not guard a beacon. The game nudges each to
// the nearest dry, open ground.
export const LAIRS = [
  { key: 'fenrir', name: 'The Chainhold Glacier', region: 'skaldheim', x: -1250, z: -880 },
  { key: 'vinterkrone', name: 'Wyrmcrown Peak', region: 'skaldheim', x: -1700, z: -1250 },
  { key: 'pyrrhax', name: 'The Burning Mesa', region: 'qadir', x: 1820, z: 560 },
  { key: 'thundermaw', name: 'Stormcradle Heights', region: 'kiyoshu', x: 1600, z: -1100 },
  { key: 'morvaine', name: 'The Crimson Crypt', region: 'velesk', x: 470, z: -1470 },
  { key: 'veyl', name: 'The Black Library', region: 'aldmark', x: -1350, z: 1150 },
  { key: 'malgoroth', name: 'The Nethergate', region: 'gloam', x: 300, z: -380 },
  { key: 'skarza', name: 'Bloodhorn Warcamp', region: 'velesk', x: -300, z: -760 },
  { key: 'jarnhald', name: 'Jotun Cairn', region: 'skaldheim', x: -1600, z: -1600 },
  { key: 'gizzik', name: "Gizzik's Delve", region: 'aldmark', x: -750, z: 420 },
  { key: 'nightmare', name: 'The Thornwood Hollow', region: 'vale', x: -160, z: 1760 },
  { key: 'whisper', name: 'The Belltower Ruins', region: 'qadir', x: 1250, z: -260 },
  { key: 'aelith', name: 'The Shattered Halo', region: 'kiyoshu', x: 1350, z: -560 },
  { key: 'hierophant', name: 'The Eclipse Sanctum', region: 'gloam', x: -330, z: -420 },
  { key: 'deepmaw', name: 'The Drowned Reach', region: 'saltreach', x: -1880, z: 80 },
];

// Rivers run from the first point to the last. w0/w1: half-widths at source and mouth.
// level: 'auto' follows the land downhill; 0 keeps the channel at sea level (fjords).
export const RIVERS = [
  { key: 'silverrun', name: 'The Silverrun', w0: 5, w1: 16, depth: 2.6, valley: 55,
    pts: [[-60, 560], [-170, 760], [-330, 900], [-470, 1020], [-560, 1070], [-640, 1260], [-700, 1500], [-760, 1760], [-830, 2000]] },
  { key: 'mossbrook', name: 'The Moss Brook', w0: 2.6, w1: 6, depth: 1.4, valley: 28,
    pts: [[260, 860], [180, 1020], [110, 1180], [88, 1300], [62, 1450], [-20, 1620], [-60, 1800], [-95, 2000]] },
  { key: 'coilwater', name: 'The Coilwater', w0: 5, w1: 24, depth: 3, valley: 60,
    pts: [[560, 420], [700, 640], [860, 860], [980, 1010], [1060, 1100], [1140, 1260], [1240, 1460], [1330, 1650], [1420, 1850], [1500, 2030]] },
  { key: 'rimeflow', name: 'The Rimeflow', w0: 4, w1: 12, depth: 2.4, valley: 45,
    pts: [[-560, -860], [-700, -1010], [-840, -1160], [-955, -1290], [-1010, -1400], [-1045, -1475]], into: 'hrimfjord' },
  { key: 'hrimfjord', name: 'Hrimgard Fjord', w0: 40, w1: 95, depth: 30, valley: 70, level: 0,
    pts: [[-1050, -1480], [-1150, -1570], [-1270, -1690], [-1390, -1850], [-1460, -2040]] },
  { key: 'wolffjord', name: 'Wolfsound', w0: 30, w1: 70, depth: 24, valley: 60, level: 0,
    pts: [[-600, -1520], [-690, -1700], [-760, -1880], [-800, -2040]] },
  { key: 'jade', name: 'The Jade River', w0: 4, w1: 18, depth: 2.6, valley: 50,
    pts: [[560, -700], [690, -850], [840, -1000], [960, -1150], [1060, -1260], [1180, -1380], [1340, -1520], [1500, -1660], [1660, -1820], [1780, -1960]] },
  { key: 'sunvein', name: 'The Sunvein', w0: 5, w1: 16, depth: 2.4, valley: 50,
    pts: [[520, -220], [760, -120], [1000, -40], [1240, 40], [1460, 90], [1660, 120], [1860, 160], [2040, 200]] },
  { key: 'gullrun', name: 'The Gullrun', w0: 4, w1: 30, depth: 2.6, valley: 50,
    pts: [[-760, -280], [-960, -220], [-1160, -160], [-1380, -110], [-1620, -60], [-1800, -40], [-2040, -20]] },
  { key: 'velka', name: 'The Velka', w0: 5, w1: 18, depth: 2.6, valley: 55,
    pts: [[-120, -640], [-80, -860], [-20, -1080], [30, -1300], [60, -1480], [70, -1680], [40, -1880], [0, -2040]] },
];

export const LAKES = [
  { key: 'mirrormere', name: 'Mirrormere', x: -300, z: 1150, r: 85, depth: 7 },
  { key: 'castlemere', name: 'Castlemere', x: -1150, z: 980, r: 60, depth: 6 },
  { key: 'greymere', name: 'Lake Svetlo', x: -330, z: -1380, r: 100, depth: 9 },
  { key: 'reedmere', name: 'Reedmere', x: 300, z: -1300, r: 75, depth: 6 },
  { key: 'stillwater', name: 'Stillwater', x: 250, z: -1700, r: 65, depth: 6 },
  { key: 'cloudlake', name: 'Cloudmirror Lake', x: 1300, z: -950, r: 90, depth: 10 },
  { key: 'oasis', name: 'Wahra Spring', x: 1250, z: 370, r: 46, depth: 5 },
  { key: 'mirage', name: 'Mirage Pool', x: 1700, z: -200, r: 34, depth: 4 },
  { key: 'mirepool', name: 'The Mirebound Pool', x: -180, z: -250, r: 100, depth: 8 },
  { key: 'glacier', name: 'Frostglass Tarn', x: -1100, z: -1000, r: 75, depth: 9 },
  { key: 'lotus', name: 'Lotus Lake', x: 720, z: 1160, r: 70, depth: 5 },
];

export const ISLANDS = [
  { name: 'Thessa Isle', x: -1930, z: 300, r: 115, h: 30 },
  { name: 'Cinder Key', x: -1990, z: -380, r: 80, h: 20 },
  { name: 'Gull Isle', x: -950, z: 1935, r: 90, h: 22 },
  { name: "Fenja's Rock", x: 420, z: -1990, r: 70, h: 34 },
];

// The Great Beacons that hold back the gloom, one or more per land. `at` puts a
// beacon inside a settlement; `seek` moves it to the highest ground within that radius.
export const BEACONS = [
  { key: 'ridge', name: 'Ridge Lantern', region: 'vale', x: 170, z: 960, seek: 140 },
  { key: 'fen', name: 'Fen Lantern', region: 'vale', x: -450, z: 1265 },
  { key: 'shore', name: 'Shore Lantern', region: 'vale', at: 'lanternwatch' },
  { key: 'dawnspire', name: 'The Dawnspire Beacon', region: 'aldmark', x: -1250, z: 600, seek: 220 },
  { key: 'tidemother', name: 'Beacon of the Tidemother', region: 'saltreach', at: 'thessa' },
  { key: 'skyfire', name: 'Skyfire Beacon', region: 'skaldheim', x: -820, z: -1260, seek: 280 },
  { key: 'grove', name: 'Beacon of the Antlered Grove', region: 'velesk', x: -260, z: -1660 },
  { key: 'spirits', name: 'Beacon of Ten Thousand Spirits', region: 'kiyoshu', x: 1300, z: -1450, seek: 280 },
  { key: 'twinsun', name: 'Beacon of the Twin Suns', region: 'qadir', x: 1760, z: 300, seek: 240 },
  { key: 'lotus', name: 'Beacon of the Lotus Wheel', region: 'suvarna', x: 880, z: 1360 },
  { key: 'heartflame', name: 'The Heartflame', region: 'gloam', at: 'citadel' },
];

// Roads between settlements, in [from, to, halfWidth].
export const ROADS = [
  ['mossbrook', 'brennford', 3], ['brennford', 'highcrown', 3.4], ['highcrown', 'greywatch', 2.8],
  ['greywatch', 'saltreach', 3], ['saltreach', 'olivecrest', 3], ['olivecrest', 'ulfstead', 2.8],
  ['ulfstead', 'hrimgard', 3], ['ulfstead', 'birchwick', 2.8], ['birchwick', 'velgrad', 3],
  ['velgrad', 'kumoyama', 2.8], ['kumoyama', 'kazehana', 3], ['kazehana', 'caravanserai', 2.8],
  ['caravanserai', 'sunspire', 3], ['sunspire', 'wahra', 3], ['wahra', 'suvarnapur', 3],
  ['suvarnapur', 'kamala', 3], ['kamala', 'mossbrook', 2.8], ['mossbrook', 'lanternwatch', 2.4],
  ['mossbrook', 'keepers', 2.4],
  ['arcanum', 'greywatch', 2.8], ['arcanum', 'olivecrest', 2.6], ['hammerdeep', 'hrimgard', 3], ['silverbough', 'birchwick', 2.6],
  ['ironbrow', 'ulfstead', 2.6], ['morrowgrave', 'velgrad', 2.8], ['aurelune', 'kumoyama', 2.4], ['glimmerglen', 'mossbrook', 2],
];
