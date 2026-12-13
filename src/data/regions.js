// The nine lands of Aurelan. The index order is fixed: the world shader reads
// these arrays by index, and saves store region indices.
export const REGIONS = [
  {
    key: 'vale', name: 'The Vale', kingdom: 'aldmark', center: [0, 1300], bias: -30, beach: 1,
    grass: 0.95, desert: 0, cold: 0.05, forest: 0.42, moisture: 0.6, tint: '#6fa84a', water: '#2f6f86',
    levels: [1, 7], biome: 'Temperate meadows and orchards', temp: 14,
  },
  {
    key: 'aldmark', name: 'Kingdom of Aldmark', kingdom: 'aldmark', center: [-950, 700], bias: 40, beach: 0.6,
    grass: 0.95, desert: 0, cold: 0.1, forest: 0.32, moisture: 0.5, tint: '#7ba54f', water: '#2c6680',
    levels: [5, 13], biome: 'Farmland, river plains and the western moors', temp: 12,
  },
  {
    key: 'saltreach', name: 'Saltreach Republic', kingdom: 'saltreach', center: [-1500, -100], bias: 40, beach: 0.5,
    grass: 0.7, desert: 0.12, cold: 0, forest: 0.28, moisture: 0.32, tint: '#9c9a5a', water: '#1f7a9a',
    levels: [10, 18], biome: 'Sunlit cliffs, olive terraces and islands', temp: 20,
  },
  {
    key: 'skaldheim', name: 'Skaldheim', kingdom: 'skaldheim', center: [-950, -1250], bias: 40, beach: 0.15,
    grass: 0.6, desert: 0, cold: 0.72, forest: 0.5, moisture: 0.55, tint: '#5f7a4c', water: '#24525e',
    levels: [18, 28], biome: 'Snowbound peaks, pine forests and fjords', temp: -2,
  },
  {
    key: 'velesk', name: 'Grand Duchy of Velesk', kingdom: 'velesk', center: [0, -1550], bias: 0, beach: 0.4,
    grass: 0.85, desert: 0, cold: 0.45, forest: 0.72, moisture: 0.72, tint: '#6e8a50', water: '#2c5a5a',
    levels: [15, 25], biome: 'Birch taiga, marshes and lake country', temp: 4,
  },
  {
    key: 'kiyoshu', name: 'Kiyoshu', kingdom: 'kiyoshu', center: [1000, -1200], bias: 40, beach: 0.3,
    grass: 0.85, desert: 0, cold: 0.2, forest: 0.55, moisture: 0.72, tint: '#5aa25a', water: '#2a7a78',
    levels: [22, 32], biome: 'Stone towers, bamboo valleys and terraced hills', temp: 13,
  },
  {
    key: 'qadir', name: 'The Sunlands of Qadir', kingdom: 'qadir', center: [1500, 0], bias: 40, beach: 1,
    grass: 0.06, desert: 1, cold: 0, forest: 0.04, moisture: 0.05, tint: '#bba26c', water: '#2a8a8a',
    levels: [20, 30], biome: 'Dunes, mesas and river oases', temp: 31,
  },
  {
    key: 'suvarna', name: 'Suvarna', kingdom: 'suvarna', center: [1000, 950], bias: 0, beach: 1,
    grass: 1, desert: 0, cold: 0, forest: 0.85, moisture: 0.95, tint: '#3f8a3a', water: '#3f6a4a',
    levels: [8, 16], biome: 'Monsoon jungle, river deltas and temple ruins', temp: 27,
  },
  {
    key: 'gloam', name: 'The Gloamheart', kingdom: 'hollow', center: [0, -50], bias: 35, beach: 0,
    grass: 0.25, desert: 0, cold: 0.15, forest: 0.12, moisture: 0.3, tint: '#6b5a78', water: '#2a1c3a',
    levels: [32, 40], biome: 'A blighted crater around the broken Heartflame', temp: 9,
  },
];

export const REGION_INDEX = Object.fromEntries(REGIONS.map((r, i) => [r.key, i]));
