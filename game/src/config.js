// Sunpatch Garden — game tuning: crops, weather, the season and the economy.
// One file, one job: every number the rest of the game balances on lives here,
// so a balance change never means hunting through the render or input code.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The garden: four raised beds, six plots each.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

// One season lasts 28 days. Day 28 is the Harvest Festival: slow crops pay double.
export const SEASON_DAYS = 28;
export const SEASON_NAME = 'Sunseason';
export const FESTIVAL_DAY = 28;
// Market days run every seventh day: everything in the basket sells for +25%.
export const MARKET_EVERY = 7;

export const START_COINS = 40;
export const GOAL_COINS = 500;
export const CAN_CAPACITY = 10;
export const WILT_DRY_DAYS = 2;

// A crop: what it costs, how long it takes, what it sells for, and how it looks.
// The choice that matters: fast crops pay now, slow crops pay at the festival.
export const CROPS = [
  {
    id: 'moonpetal', name: 'Moonpetal', seedCost: 4, growDays: 2, sellPrice: 9,
    blurb: 'Blooms overnight. Quick coins, small ones.',
    sprout: '#b8f28a', leaf: '#57a34a', bloom: '#e9e4ff', fruit: '#c9b8ff',
  },
  {
    id: 'sunberry', name: 'Sunberry', seedCost: 8, growDays: 3, sellPrice: 20,
    blurb: 'Sweet and steady, a garden staple.',
    sprout: '#a5e07e', leaf: '#3f8f3a', bloom: '#fff3a0', fruit: '#ff5a4e',
  },
  {
    id: 'starcarrot', name: 'Starcarrot', seedCost: 12, growDays: 4, sellPrice: 32,
    blurb: 'Grows underground, glows when ready.',
    sprout: '#8fd07a', leaf: '#2f7d33', bloom: '#ffe9b0', fruit: '#ff8c2e',
  },
  {
    id: 'cloudbean', name: 'Cloudbean', seedCost: 18, growDays: 5, sellPrice: 50,
    blurb: 'Climbs high and pods in soft white.',
    sprout: '#9ad67f', leaf: '#3c8a44', bloom: '#fdfdfd', fruit: '#f2ead8',
  },
  {
    id: 'emberpepper', name: 'Emberpepper', seedCost: 25, growDays: 6, sellPrice: 80,
    blurb: 'Hot and proud. Festival crowds love it.',
    sprout: '#a8d97e', leaf: '#2e7a2e', bloom: '#ffd76a', fruit: '#e33d1e',
  },
  {
    id: 'glowmelon', name: 'Glowmelon', seedCost: 30, growDays: 7, sellPrice: 95,
    blurb: 'A week of patience, a lantern of a fruit.',
    sprout: '#93cc74', leaf: '#2a6e2a', bloom: '#fff0a8', fruit: '#7ec850',
  },
];

// Festival bonus per crop: slow crops are the festival's stars.
export const FESTIVAL_BONUS = { glowmelon: 2.0, emberpepper: 1.75, cloudbean: 1.5 };
export const MARKET_BONUS = 1.25;

export const WEATHER = {
  sunny: { label: 'Sunny', growth: 1, rain: false, sky: '#bfe8ff' },
  cloudy: { label: 'Cloudy', growth: 1, rain: false, sky: '#d7e4ea' },
  rainy: { label: 'Rainy', growth: 1, rain: true, sky: '#a9c3d4' },
  windy: { label: 'Windy', growth: 1, rain: false, sky: '#cfe6ef' },
};

// Roughly: most days sunny, rain about one day in five, watering the garden for free.
export const WEATHER_TABLE = [
  ['sunny', 0.52], ['cloudy', 0.18], ['rainy', 0.2], ['windy', 0.1],
];

export const TOOL = {
  SEED: 'seed',
  CAN: 'can',
  HARVEST: 'harvest',
  HOE: 'hoe',
};

export const TOOL_LABEL = {
  seed: 'Plant seeds',
  can: 'Watering can',
  harvest: 'Harvest',
  hoe: 'Till soil',
};

// A tiny deterministic RNG so screenshots and playtests stage the same garden.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(rng, table) {
  let roll = rng();
  for (const [value, weight] of table) {
    if (roll < weight) return value;
    roll -= weight;
  }
  return table[table.length - 1][0];
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}
