// Sunpatch Garden — keyboard and mouse.
// One file, one job: turn clicks and keys into game actions. It never draws
// and never changes a rule — it asks crops.js / shop.js to do the work and
// reports the result back as a message, a sound and a little burst.

import { cropById } from './config.js';
import { tillPlot, plantSeed, waterPlot, refillCan, harvestPlot, sellBasket, endDay, nextDay } from './crops.js';
import { buySeed } from './shop.js';
import { burst, floatText } from './render.js';
import { sfx, ensureAudio, startMusic } from './audio.js';

function inRect(r, x, y) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Apply one tool to one plot and report what happened.
function useToolOnPlot(state, layout, plotIndex, ui) {
  const plotRect = layout.plots[plotIndex];
  const cx = plotRect.x + plotRect.w / 2;
  const cy = plotRect.y + plotRect.h / 2;
  let result;
  let sound = 'error';
  if (state.tool === 'hoe') {
    result = tillPlot(state, plotIndex);
    if (result.ok) { burst(cx, cy, '#8a6b42', 10); sound = 'till'; }
  } else if (state.tool === 'seed') {
    result = plantSeed(state, plotIndex);
    if (result.ok) { burst(cx, cy - 10, '#b8f28a', 12); sound = 'plant'; }
  } else if (state.tool === 'can') {
    result = waterPlot(state, plotIndex);
    if (result.ok) { burst(cx, cy - 6, '#6fb3e8', 16); sound = 'water'; }
  } else {
    const cropId = state.plots[plotIndex].crop;
    result = harvestPlot(state, plotIndex);
    if (result.ok) {
      const crop = cropById(cropId);
      burst(cx, cy - 20, '#ffd76a', 16);
      floatText(cx, cy - 30, '+1 harvest', '#8a6a1b');
      sound = 'harvest';
    }
  }
  state.message = result.why;
  sfx(sound, state.muted);
  return result;
}

export function handleClick(state, layout, ui, x, y) {
  ensureAudio();
  if (state.gameOver) return;

  // The day summary eats the click until it is dismissed.
  if (state.daySummary) {
    if (inRect(layout.summaryBtn, x, y)) {
      state.daySummary = null;
      sfx('day', state.muted);
    }
    return;
  }

  // The shop modal eats the click until it is closed.
  if (ui.shopOpen) {
    if (inRect(layout.shopClose, x, y)) {
      ui.shopOpen = false;
      return;
    }
    for (const r of layout.shopBuy || []) {
      if (inRect(r, x, y)) {
        const result = buySeed(state, r.id, r.count);
        state.message = result.why;
        sfx(result.ok ? 'buy' : 'error', state.muted);
        return;
      }
    }
    return;
  }

  if (inRect(layout.shopBtn, x, y)) { ui.shopOpen = true; return; }
  if (inRect(layout.muteBtn, x, y)) {
    state.muted = !state.muted;
    state.message = state.muted ? 'Sound off.' : 'Sound on.';
    if (!state.muted) startMusic(false);
    return;
  }
  if (inRect(layout.well, x, y)) {
    const result = refillCan(state);
    state.message = result.why;
    sfx(result.ok ? 'water' : 'error', state.muted);
    return;
  }
  if (inRect(layout.sellBtn, x, y)) {
    const result = sellBasket(state);
    state.message = result.why;
    if (result.ok) {
      sfx('coin', state.muted);
      floatText(layout.sellBtn.x + layout.sellBtn.w / 2, layout.sellBtn.y - 8, `+${result.total} coins`, '#8a6a1b');
    } else sfx('error', state.muted);
    return;
  }
  if (inRect(layout.endDayBtn, x, y)) {
    endTheDay(state, ui);
    return;
  }
  for (const b of layout.tools) {
    if (inRect(b, x, y)) {
      state.tool = b.id;
      state.message = b.id === 'seed' ? `Planting ${cropById(state.selectedCrop).name} — pick a seed below to change it.`
        : b.id === 'can' ? 'Watering can in hand — click a plot to water it.'
        : b.id === 'harvest' ? 'Harvest hand ready — click a ripe crop.'
        : 'Hoe ready — click untilled grass to till it.';
      sfx('plant', state.muted);
      return;
    }
  }
  for (const row of layout.seeds) {
    if (inRect(row, x, y)) {
      state.selectedCrop = row.id;
      state.tool = 'seed';
      state.message = `${cropById(row.id).name} selected — click a tilled plot to plant.`;
      sfx('plant', state.muted);
      return;
    }
  }
  for (const pr of layout.plots) {
    if (inRect(pr, x, y)) {
      useToolOnPlot(state, layout, pr.index, ui);
      return;
    }
  }
}

export function endTheDay(state, ui) {
  const lines = endDay(state);
  const advance = nextDay(state);
  if (advance.over) {
    state.daySummary = null;
    state.message = 'The Harvest Festival is here!';
    sfx('festival', state.muted);
    return;
  }
  state.daySummary = {
    title: `Night ${state.day - 1} falls…`,
    lines,
    nextWeather: state.weather,
    button: `Wake up — Day ${state.day}`,
  };
  state.message = `Day ${state.day} begins.`;
  sfx('day', state.muted);
}

export function handleKey(state, layout, ui, key) {
  ensureAudio();
  if (state.gameOver) {
    if (key === 'r' || key === 'R') ui.requestRestart = true;
    return;
  }
  if (state.daySummary) {
    if (key === ' ' || key === 'Enter') state.daySummary = null;
    return;
  }
  if (ui.shopOpen) {
    if (key === 'Escape' || key === 'b' || key === 'B') ui.shopOpen = false;
    return;
  }
  const k = key.toLowerCase();
  if (k === '1') { state.tool = 'seed'; state.message = 'Planting seeds.'; }
  else if (k === '2') { state.tool = 'can'; state.message = 'Watering can in hand.'; }
  else if (k === '3') { state.tool = 'harvest'; state.message = 'Harvest hand ready.'; }
  else if (k === '4') { state.tool = 'hoe'; state.message = 'Hoe ready.'; }
  else if (k === 'b') { ui.shopOpen = true; }
  else if (k === 'r') {
    const result = refillCan(state);
    state.message = result.why;
    sfx(result.ok ? 'water' : 'error', state.muted);
  }
  else if (k === 'm') {
    state.muted = !state.muted;
    state.message = state.muted ? 'Sound off.' : 'Sound on.';
  }
  else if (k === ' ') { endTheDay(state, ui); }
  else if (k === 's') {
    const result = sellBasket(state);
    state.message = result.why;
    if (result.ok) sfx('coin', state.muted);
  }
  else if (k === 'escape') { ui.shopOpen = false; }
}
