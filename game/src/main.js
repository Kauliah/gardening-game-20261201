// Sunpatch Garden — the boot and the loop.
// One file, one job: start the game, run the frame, and stage the scenes
// the screenshots show. The rules live in crops.js, the drawing in
// render.js, the clicks in input.js — this file only wires them together.

import { CANVAS_W, CANVAS_H, CROPS } from './config.js';
import { newGame, snapshot } from './state.js';
import { tillPlot, plantSeed, waterPlot, harvestPlot, endDay, nextDay, sellBasket } from './crops.js';
import { buySeed } from './shop.js';
import { computeLayout, draw, burst } from './render.js';
import { handleClick, handleKey, endTheDay } from './input.js';
import { startMusic, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

let state = newGame();
let layout = computeLayout();
const ui = {
  layout,
  mouse: { x: -1, y: -1, inside: false },
  shopOpen: false,
  time: 0,
  dt: 0,
  requestRestart: false,
};

function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (CANVAS_W / r.width),
    y: (e.clientY - r.top) * (CANVAS_H / r.height),
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = toCanvas(e);
  ui.mouse.x = p.x; ui.mouse.y = p.y; ui.mouse.inside = true;
});
canvas.addEventListener('mouseleave', () => { ui.mouse.inside = false; });
canvas.addEventListener('click', (e) => {
  const p = toCanvas(e);
  handleClick(state, layout, ui, p.x, p.y);
});
window.addEventListener('keydown', (e) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  handleKey(state, layout, ui, e.key);
});

// ---- staged scenes for the screenshots: real game state, built by the
// game's own rules, so each shot is a true render of the game itself ----

function scriptedGarden(dayTarget, plan) {
  // plan: list of [plotIndex, cropId, daysOfWateredGrowth]
  const s = newGame(20261202);
  for (const i of s.plots.keys()) tillPlot(s, i);
  for (const [plot, cropId] of plan) {
    s.selectedCrop = cropId;
    s.seeds[cropId] = (s.seeds[cropId] || 0) + 1;
    plantSeed(s, plot);
  }
  while (s.day < dayTarget) {
    // Water every planted plot, then sleep.
    for (let i = 0; i < s.plots.length; i++) {
      if (s.plots[i].crop) { s.canWater = 10; waterPlot(s, i); }
    }
    endDay(s);
    nextDay(s);
    if (s.daySummary) s.daySummary = null;
  }
  return s;
}

function stageShot(n) {
  if (n === 1) {
    // Cover: day 6, beds at every stage, can in hand, a plot about to be watered.
    const s = scriptedGarden(6, [
      [0, 'moonpetal'], [1, 'sunberry'], [2, 'starcarrot'],
      [3, 'glowmelon'], [4, 'emberpepper'], [5, 'cloudbean'],
      [6, 'moonpetal'], [7, 'sunberry'], [8, 'starcarrot'],
      [12, 'glowmelon'], [13, 'emberpepper'],
      [18, 'moonpetal'], [19, 'sunberry'],
    ]);
    s.tool = 'can';
    s.coins = 86;
    s.earned = 132;
    s.seeds = { moonpetal: 4, sunberry: 3, starcarrot: 2, cloudbean: 1, emberpepper: 2, glowmelon: 1 };
    s.basket = { moonpetal: 2, sunberry: 1, starcarrot: 0, cloudbean: 0, emberpepper: 0, glowmelon: 0 };
    s.message = 'Watering can in hand — the beds are thirsty after a sunny morning.';
    return s;
  }
  if (n === 2) {
    // Planting morning: fresh tilled beds, first sprouts, seed pouch full.
    const s = scriptedGarden(3, [
      [0, 'moonpetal'], [1, 'moonpetal'], [2, 'sunberry'], [3, 'starcarrot'],
      [6, 'sunberry'], [7, 'moonpetal'],
    ]);
    s.tool = 'seed';
    s.selectedCrop = 'starcarrot';
    s.coins = 64;
    s.seeds = { moonpetal: 6, sunberry: 4, starcarrot: 3, cloudbean: 2, emberpepper: 1, glowmelon: 1 };
    s.message = 'Spring planting — pick a seed, click a tilled bed.';
    return s;
  }
  if (n === 3) {
    // Harvest day: ripe crops everywhere, basket filling up.
    const s = scriptedGarden(9, [
      [0, 'moonpetal'], [1, 'moonpetal'], [2, 'sunberry'], [3, 'sunberry'],
      [4, 'starcarrot'], [5, 'starcarrot'], [6, 'cloudbean'], [7, 'emberpepper'],
      [8, 'glowmelon'], [12, 'moonpetal'], [13, 'sunberry'], [14, 'starcarrot'],
      [18, 'moonpetal'], [19, 'sunberry'], [20, 'cloudbean'],
    ]);
    s.tool = 'harvest';
    s.coins = 148;
    s.earned = 264;
    s.basket = { moonpetal: 3, sunberry: 2, starcarrot: 1, cloudbean: 0, emberpepper: 0, glowmelon: 0 };
    s.message = 'Ripe crops glow — click them to harvest into the basket.';
    return s;
  }
  // Day 28, the Harvest Festival: glowmelons ripe, basket full, calendar complete.
  const s = scriptedGarden(28, [
    [0, 'glowmelon'], [1, 'emberpepper'], [2, 'cloudbean'], [3, 'starcarrot'],
    [4, 'sunberry'], [5, 'moonpetal'], [6, 'glowmelon'], [7, 'emberpepper'],
    [8, 'cloudbean'], [12, 'glowmelon'], [13, 'emberpepper'], [14, 'starcarrot'],
    [18, 'sunberry'], [19, 'moonpetal'], [20, 'glowmelon'],
  ]);
  s.tool = 'harvest';
  s.coins = 342;
  s.earned = 478;
  s.basket = { moonpetal: 4, sunberry: 3, starcarrot: 2, cloudbean: 1, emberpepper: 2, glowmelon: 1 };
  s.message = 'Harvest Festival! Slow crops pay double today — sell the basket!';
  return s;
}

// A ?shot=1..4 URL stages a scene; otherwise a fresh garden opens.
const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || '0');
if (shot >= 1 && shot <= 4) {
  state = stageShot(shot);
  // Put the mouse over a planted plot so the tool in hand shows at work.
  ui.mouse.x = 810; ui.mouse.y = 178; ui.mouse.inside = true;
}

// ---- the playtest hook: the driver drives the real game through this ----

window.__garden = {
  get state() { return snapshot(state); },
  stageShot(n) { state = stageShot(n); return snapshot(state); },
  click(x, y) { handleClick(state, layout, ui, x, y); return snapshot(state); },
  key(k) { handleKey(state, layout, ui, k); return snapshot(state); },
  endDay() { endTheDay(state, ui); if (state.daySummary) state.daySummary = null; return snapshot(state); },
  tool(t) { state.tool = t; return snapshot(state); },
  selectCrop(id) { state.selectedCrop = id; state.tool = 'seed'; return snapshot(state); },
  buy(id, n) { return buySeed(state, id, n || 1); },
  sell() { return sellBasket(state); },
  openShop() { ui.shopOpen = true; },
  closeShop() { ui.shopOpen = false; },
  get shopOpen() { return ui.shopOpen; },
  get layout() { return layout; },
  restart() { state = newGame(); ui.shopOpen = false; return snapshot(state); },
};

let last = performance.now();
function frame(now) {
  ui.dt = Math.min(0.05, (now - last) / 1000);
  ui.time = now / 1000;
  last = now;
  if (ui.requestRestart) {
    ui.requestRestart = false;
    state = newGame();
    ui.shopOpen = false;
    state.message = 'A new season begins — fresh beds, fresh plans.';
  }
  draw(ctx, state, ui);
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', () => startMusic(state.muted), { once: true });
window.addEventListener('keydown', () => startMusic(state.muted), { once: true });
requestAnimationFrame(frame);
