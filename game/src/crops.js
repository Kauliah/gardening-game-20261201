// Sunpatch Garden — the gardening itself: tilling, planting, watering,
// growth, wilting and harvesting. One file, one job: every rule that makes
// a seed become a sellable crop lives here, and nowhere else.

import {
  CAN_CAPACITY, WILT_DRY_DAYS, FESTIVAL_BONUS, MARKET_BONUS,
  SEASON_DAYS, cropById,
} from './config.js';
import { isMarketDay, isFestivalDay, rollWeather } from './state.js';

export function stageFor(crop, growth) {
  // Five visible stages: seed, sprout, young, growing, mature.
  if (growth >= crop.growDays) return 4;
  if (growth <= 0) return 0;
  return Math.min(3, 1 + Math.floor((growth / crop.growDays) * 3));
}

export function tillPlot(state, index) {
  const plot = state.plots[index];
  if (plot.tilled) return { ok: false, why: 'Already tilled.' };
  if (plot.crop) return { ok: false, why: 'Something grows there.' };
  plot.tilled = true;
  plot.moisture = 0;
  return { ok: true, why: 'Tilled — ready for seed.' };
}

export function plantSeed(state, index) {
  const plot = state.plots[index];
  const crop = cropById(state.selectedCrop);
  if (!crop) return { ok: false, why: 'Pick a seed first.' };
  if (!plot.tilled) return { ok: false, why: 'Till the soil first (hoe).' };
  if (plot.crop) return { ok: false, why: 'Already planted.' };
  if ((state.seeds[crop.id] || 0) <= 0) return { ok: false, why: `No ${crop.name} seeds — buy some in the shop.` };
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.stage = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  state.plantedTotal += 1;
  return { ok: true, why: `${crop.name} planted.` };
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (state.canWater <= 0) return { ok: false, why: 'The can is empty — refill at the well (R).' };
  if (!plot.tilled) return { ok: false, why: 'Till the soil first (hoe).' };
  if (plot.moisture >= 2) return { ok: false, why: 'Already soaked.' };
  state.canWater -= 1;
  plot.moisture = 2;
  state.wateredTotal += 1;
  return { ok: true, why: 'Watered.' };
}

export function refillCan(state) {
  if (state.canWater >= CAN_CAPACITY) return { ok: false, why: 'The can is already full.' };
  state.canWater = CAN_CAPACITY;
  return { ok: true, why: 'Can refilled at the well.' };
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return { ok: false, why: 'Nothing planted here.' };
  const crop = cropById(plot.crop);
  if (plot.stage < 4) return { ok: false, why: `${crop.name} is not ripe yet.` };
  state.basket[crop.id] = (state.basket[crop.id] || 0) + 1;
  state.harvestedTotal += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.stage = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  // The bed stays tilled, so the next seed goes straight in.
  return { ok: true, why: `${crop.name} harvested — into the basket.` };
}

// What one crop sells for today, with the market and festival bonuses applied.
export function sellPrice(state, cropId) {
  const crop = cropById(cropId);
  let price = crop.sellPrice;
  if (isFestivalDay(state.day) && FESTIVAL_BONUS[cropId]) price *= FESTIVAL_BONUS[cropId];
  else if (isMarketDay(state.day)) price *= MARKET_BONUS;
  return Math.round(price);
}

export function sellBasket(state) {
  let count = 0;
  let total = 0;
  for (const cropId of Object.keys(state.basket)) {
    const n = state.basket[cropId] || 0;
    if (n <= 0) continue;
    const price = sellPrice(state, cropId);
    total += price * n;
    count += n;
    state.basket[cropId] = 0;
  }
  if (count === 0) return { ok: false, why: 'The basket is empty.' };
  state.coins += total;
  state.earned += total;
  return { ok: true, why: `Sold ${count} harvest for ${total} coins.`, total, count };
}

// One night passes: rain waters, wet soil grows crops, dry soil stalls them,
// moisture fades by morning. Returns the lines the day summary shows.
export function endDay(state) {
  const lines = [];
  let grew = 0;
  let wilted = 0;
  let rained = state.weather === 'rainy';
  for (const plot of state.plots) {
    if (rained) plot.moisture = 2;
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - 1);
      continue;
    }
    const crop = cropById(plot.crop);
    if (plot.moisture > 0) {
      plot.growth += 1;
      plot.stage = stageFor(crop, plot.growth);
      plot.dryDays = 0;
      grew += 1;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= WILT_DRY_DAYS) {
        plot.wilted = true;
        wilted += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
  }
  if (rained) lines.push('Rain fell overnight — every bed is soaked.');
  if (grew > 0) lines.push(`${grew} crop${grew === 1 ? '' : 's'} grew a little taller.`);
  if (wilted > 0) lines.push(`${wilted} crop${wilted === 1 ? '' : 's'} wilted from thirst — water them!`);
  if (grew === 0 && wilted === 0) lines.push('A quiet night in the garden.');
  return lines;
}

// Advance to the next morning. On day 28's end the season is over.
export function nextDay(state) {
  if (state.day >= SEASON_DAYS) {
    state.gameOver = true;
    return { over: true };
  }
  state.day += 1;
  state.canWater = CAN_CAPACITY;
  // Festival morning is always sunny, so the last day shines.
  state.weather = (state.day === SEASON_DAYS) ? 'sunny' : rollWeather(state);
  state.weatherLog.push(state.weather);
  return { over: false };
}
