// Sunpatch Garden — the garden's state: plots, seeds, basket, coins, the day.
// One file, one job: this is the save-shaped truth the logic reads and the
// renderer draws. Nothing here touches the canvas or the network.

import {
  BEDS, PLOTS_PER_BED, PLOT_COUNT, SEASON_DAYS, START_COINS,
  CAN_CAPACITY, CROPS, WEATHER_TABLE, pickWeighted, mulberry32,
} from './config.js';

export function emptyPlot() {
  return {
    tilled: false,
    crop: null,      // crop id, or null
    stage: 0,        // 0 seed .. 4 mature (growth progress in days is kept in growth)
    growth: 0,       // whole days of watered growth so far
    moisture: 0,     // 0 dry, 1 damp, 2 wet — water carries between days
    dryDays: 0,      // consecutive days the plot ended dry with a crop in it
    wilted: false,
  };
}

export function newGame(seed = 20261201) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    day: 1,
    coins: START_COINS,
    earned: 0,
    canWater: CAN_CAPACITY,
    weather: 'sunny',
    weatherLog: [],
    selectedCrop: CROPS[0].id,
    tool: 'seed',
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: { moonpetal: 3, sunberry: 2, starcarrot: 0, cloudbean: 0, emberpepper: 0, glowmelon: 0 },
    basket: { moonpetal: 0, sunberry: 0, starcarrot: 0, cloudbean: 0, emberpepper: 0, glowmelon: 0 },
    harvestedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    message: 'Welcome to Sunpatch Garden! Till a plot, plant a seed, water it.',
    messageUntil: 0,
    daySummary: null,
    gameOver: false,
    muted: false,
    rngState: seed,
    // Bed labels, so the garden reads as four beds and not one flat field.
    bedNames: ['Dawn Bed', 'Meadow Bed', 'Ember Bed', 'Moon Bed'],
  };
  state.weather = rollWeather(state);
  return state;
}

export function bedOf(plotIndex) {
  return Math.floor(plotIndex / PLOTS_PER_BED);
}

export function plotInBed(plotIndex) {
  return plotIndex % PLOTS_PER_BED;
}

export function rollWeather(state) {
  const rng = mulberry32(state.rngState + state.day * 7919 + 13);
  state.rngState = (state.rngState + state.day * 7919 + 13) >>> 0;
  return pickWeighted(rng, WEATHER_TABLE);
}

export function isMarketDay(day) {
  return day % 7 === 0;
}

export function isFestivalDay(day) {
  return day === SEASON_DAYS;
}

export function dayLabel(day) {
  if (day === SEASON_DAYS) return `Day ${day} — Harvest Festival`;
  if (isMarketDay(day)) return `Day ${day} — Market Day`;
  return `Day ${day} of ${SEASON_DAYS}`;
}

// A shallow snapshot the playtest driver reads through window.__garden.
export function snapshot(state) {
  return {
    day: state.day,
    coins: state.coins,
    earned: state.earned,
    canWater: state.canWater,
    weather: state.weather,
    tool: state.tool,
    selectedCrop: state.selectedCrop,
    seeds: { ...state.seeds },
    basket: { ...state.basket },
    gameOver: state.gameOver,
    plots: state.plots.map((p) => ({
      tilled: p.tilled, crop: p.crop, stage: p.stage,
      growth: p.growth, moisture: p.moisture, wilted: p.wilted,
    })),
  };
}
