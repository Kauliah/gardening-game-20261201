// Sunpatch Garden — the seed shop and the market stall.
// One file, one job: what seeds cost, what a harvest sells for, and the
// buy/sell rules. The render code draws this; it never prices it.

import { CROPS, cropById } from './config.js';
import { sellPrice } from './crops.js';

export function shopList(state) {
  return CROPS.map((crop) => ({
    ...crop,
    owned: state.seeds[crop.id] || 0,
    canAfford: state.coins >= crop.seedCost,
    todaySell: sellPrice(state, crop.id),
  }));
}

export function buySeed(state, cropId, count = 1) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, why: 'No such seed.' };
  const cost = crop.seedCost * count;
  if (state.coins < cost) return { ok: false, why: `Not enough coins — ${crop.name} costs ${cost}.` };
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + count;
  return { ok: true, why: `Bought ${count} × ${crop.name} seed${count === 1 ? '' : 's'} for ${cost} coins.` };
}

export function basketValue(state) {
  let total = 0;
  let count = 0;
  for (const cropId of Object.keys(state.basket)) {
    const n = state.basket[cropId] || 0;
    if (n <= 0) continue;
    total += sellPrice(state, cropId) * n;
    count += n;
  }
  return { total, count };
}

export function basketLines(state) {
  return CROPS
    .filter((c) => (state.basket[c.id] || 0) > 0)
    .map((c) => ({
      id: c.id, name: c.name, count: state.basket[c.id],
      each: sellPrice(state, c.id), fruit: c.fruit,
    }));
}

export function seedLines(state) {
  return CROPS.map((c) => ({
    id: c.id, name: c.name, owned: state.seeds[c.id] || 0,
    cost: c.seedCost, growDays: c.growDays, sell: sellPrice(state, c.id),
    fruit: c.fruit, sprout: c.sprout,
  }));
}
