// Sunpatch Garden — everything the eye sees, drawn on one canvas.
// One file, one job: layout, plants at every growth stage, the HUD, the
// season calendar, the shop and the day summary. It never changes the state.

import {
  CANVAS_W, CANVAS_H, BEDS, PLOTS_PER_BED, SEASON_DAYS, GOAL_COINS,
  CAN_CAPACITY, CROPS, cropById, WEATHER,
} from './config.js';
import { bedOf, plotInBed, isMarketDay, isFestivalDay, dayLabel } from './state.js';
import { sellPrice } from './crops.js';
import { basketValue, seedLines, basketLines } from './shop.js';

// ---- layout: every clickable rectangle, computed once per frame ----

export function computeLayout() {
  const L = {
    topBar: { x: 0, y: 0, w: CANVAS_W, h: 56 },
    shopBtn: { x: 1060, y: 10, w: 96, h: 36 },
    muteBtn: { x: 1164, y: 10, w: 44, h: 36 },
    sellBtn: { x: 1020, y: 640, w: 244, h: 40 },
    endDayBtn: { x: 1020, y: 688, w: 244, h: 40 },
    left: { x: 8, y: 64, w: 228, h: 696 },
    garden: { x: 244, y: 64, w: 760, h: 696 },
    right: { x: 1012, y: 64, w: 260, h: 568 },
    message: { x: 8, y: 768, w: 1264, h: 28 },
    tools: [],
    seeds: [],
    plots: [],
    beds: [],
    well: { x: 244, y: 64, w: 0, h: 0 },
    shopClose: { x: 0, y: 0, w: 0, h: 0 },
    shopBuy: [],
    summaryBtn: { x: 0, y: 0, w: 0, h: 0 },
  };
  // Tool buttons: four rows in the left sidebar.
  const toolNames = ['seed', 'can', 'harvest', 'hoe'];
  toolNames.forEach((t, i) => {
    L.tools.push({ id: t, x: 16, y: 92 + i * 40, w: 212, h: 34 });
  });
  // Seed rows: one per crop, below the tools.
  CROPS.forEach((c, i) => {
    L.seeds.push({ id: c.id, x: 16, y: 322 + i * 44, w: 212, h: 40 });
  });
  // Beds: two by two across the garden area.
  const bedW = 368, bedH = 330, gapX = 16, gapY = 16;
  for (let b = 0; b < BEDS; b++) {
    const bx = L.garden.x + (b % 2) * (bedW + gapX);
    const by = L.garden.y + Math.floor(b / 2) * (bedH + gapY) + 8;
    L.beds.push({ x: bx, y: by, w: bedW, h: bedH });
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const col = p % 3, row = Math.floor(p / 3);
      const pw = 108, ph = 128;
      const px = bx + 12 + col * (pw + 8);
      const py = by + 42 + row * (ph + 10);
      L.plots.push({ index: b * PLOTS_PER_BED + p, x: px, y: py, w: pw, h: ph });
    }
  }
  // The well lives in the left sidebar, under the tips, as a refill button.
  L.well = { x: 16, y: 688, w: 212, h: 34 };
  return L;
}

// ---- particles and floating text (visual feedback only) ----

const particles = [];
const floats = [];

export function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 30 + Math.random() * 70;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.7, color });
  }
}

export function floatText(x, y, text, color = '#2a5d1e') {
  floats.push({ x, y, text, color, life: 1.2 });
}

function stepFx(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) floats.splice(i, 1);
  }
}

// ---- small drawing helpers ----

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function inRect(r, mx, my) {
  return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
}

// ---- plants: one recognisable silhouette per crop, per stage ----

function drawPlant(ctx, crop, stage, cx, baseY, wilted) {
  const leaf = wilted ? '#8a7a52' : crop.leaf;
  const bloom = wilted ? '#9a8a6a' : crop.bloom;
  const fruit = wilted ? '#7a6a4a' : crop.fruit;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    // Seeds: three dots nestled in the soil.
    ctx.fillStyle = '#f5e6c8';
    [-14, 0, 14].forEach((dx) => {
      ctx.beginPath(); ctx.arc(dx, -4, 3.5, 0, Math.PI * 2); ctx.fill();
    });
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-3, -12, -12, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -12, 12, -16); ctx.stroke();
    ctx.fillStyle = crop.sprout;
    ctx.beginPath(); ctx.ellipse(-13, -17, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, -17, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    const h = stage === 2 ? 26 : stage === 3 ? 42 : 54;
    const droop = wilted ? 10 : 0;
    // Stem.
    ctx.strokeStyle = leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(droop, -h * 0.6, droop * 1.4, -h); ctx.stroke();
    // Leaves.
    ctx.fillStyle = leaf;
    for (const [lx, ly, rot] of [[-14, -h * 0.45, -0.6], [14, -h * 0.6, 0.6], [-10, -h * 0.8, -0.9]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, 11, 5, rot, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 3) {
      // Buds: bloom-coloured dots.
      ctx.fillStyle = bloom;
      [[-8, -h - 4], [8, -h - 8], [0, -h - 12]].forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
      });
    }
    if (stage === 4) {
      // Ripe fruit, with a soft glow so readiness reads at a glance.
      ctx.save();
      ctx.shadowColor = fruit; ctx.shadowBlur = 14;
      ctx.fillStyle = fruit;
      const spots = crop.id === 'glowmelon'
        ? [[0, -h - 8, 15]] : crop.id === 'cloudbean'
        ? [[-10, -h - 6, 7], [8, -h - 14, 7], [0, -h - 20, 6]]
        : [[-9, -h - 6, 8], [9, -h - 10, 8], [0, -h - 16, 7]];
      for (const [fx, fy, fr] of spots) {
        ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // A small star on the ripe plant: harvest me.
      ctx.fillStyle = '#fff8d0';
      ctx.beginPath(); ctx.arc(24, -h - 22, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---- the frame ----

export function draw(ctx, state, ui) {
  const L = ui.layout;
  const now = ui.time;
  stepFx(ui.dt);

  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  const w = WEATHER[state.weather] || WEATHER.sunny;
  sky.addColorStop(0, w.sky);
  sky.addColorStop(0.5, '#e8f3d8');
  sky.addColorStop(1, '#cfe8b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawTopBar(ctx, state, L, ui);
  drawLeftPanel(ctx, state, L, ui);
  drawGarden(ctx, state, L, ui);
  drawRightPanel(ctx, state, L, ui);
  drawMessage(ctx, state, L);

  // Watering can in hand: a little can follows the cursor while it is the tool.
  if (state.tool === 'can' && ui.mouse.inside && !ui.shopOpen && !state.daySummary && !state.gameOver) {
    drawCanCursor(ctx, ui.mouse.x, ui.mouse.y);
  }

  // Particles and floating text on top.
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.7);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life / 1.2);
    text(ctx, f.text, f.x, f.y, 17, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;

  if (ui.shopOpen) drawShop(ctx, state, L, ui);
  if (state.daySummary) drawSummary(ctx, state, L, ui);
  if (state.gameOver) drawGameOver(ctx, state, L, ui);
}

function drawCanCursor(ctx, x, y) {
  ctx.save();
  ctx.translate(x + 14, y - 6);
  ctx.fillStyle = '#3f7fbf';
  rr(ctx, -12, -8, 26, 18, 5); ctx.fill();
  ctx.fillStyle = '#2c5f8f';
  ctx.fillRect(12, -4, 16, 5); // spout
  ctx.fillStyle = '#7fb8e8';
  ctx.beginPath(); ctx.arc(30, -1, 4, 0, Math.PI * 2); ctx.fill(); // drops
  ctx.beginPath(); ctx.arc(36, 6, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c5f8f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-14, 1, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

function drawTopBar(ctx, state, L, ui) {
  ctx.fillStyle = '#2f5d23';
  ctx.fillRect(0, 0, CANVAS_W, 56);
  text(ctx, '🌻 Sunpatch Garden', 16, 28, 24, '#fff8d0', 'left', true);
  text(ctx, dayLabel(state.day), 300, 28, 17, '#e8f3d8');
  const w = WEATHER[state.weather] || WEATHER.sunny;
  text(ctx, `${w.label} ${state.weather === 'rainy' ? '🌧' : state.weather === 'sunny' ? '☀️' : '⛅'}`, 560, 28, 16, '#e8f3d8');
  text(ctx, `🪙 ${state.coins} coins`, 700, 28, 18, '#ffd76a', 'left', true);
  text(ctx, `Goal ${Math.min(state.earned, GOAL_COINS)}/${GOAL_COINS}`, 850, 28, 15, '#e8f3d8');
  // Goal progress bar.
  ctx.fillStyle = '#1d3d15';
  rr(ctx, 850, 40, 180, 7, 3); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  rr(ctx, 850, 40, 180 * Math.min(1, state.earned / GOAL_COINS), 7, 3); ctx.fill();

  // Shop and mute buttons.
  for (const [r, label] of [[L.shopBtn, '🛒 Shop (B)'], [L.muteBtn, state.muted ? '🔇' : '🔊']]) {
    const hover = inRect(r, ui.mouse.x, ui.mouse.y);
    ctx.fillStyle = hover ? '#4a7a35' : '#3a6b2a';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = '#7fb069'; ctx.lineWidth = 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 15, '#fff8d0', 'center', true);
  }
}

function drawLeftPanel(ctx, state, L, ui) {
  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  rr(ctx, L.left.x, L.left.y, L.left.w, L.left.h, 12); ctx.fill();
  text(ctx, 'TOOLS  (keys 1–4)', 20, 84, 13, '#5a7a3a', 'left', true);
  const toolIcons = { seed: '🌱 Plant', can: '🚿 Water', harvest: '🧺 Harvest', hoe: '⛏️ Till' };
  const toolKeys = { seed: '1', can: '2', harvest: '3', hoe: '4' };
  for (const b of L.tools) {
    const active = state.tool === b.id;
    const hover = inRect(b, ui.mouse.x, ui.mouse.y);
    ctx.fillStyle = active ? '#ffd76a' : hover ? '#f0e6c8' : '#fffdf4';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = active ? '#c98f1b' : '#cbbd8f'; ctx.lineWidth = active ? 2.5 : 1.5;
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
    text(ctx, `${toolIcons[b.id]}   [${toolKeys[b.id]}]`, b.x + 12, b.y + 18, 15, '#3a4a22', 'left', true);
  }
  // Watering can gauge.
  const canY = 258;
  text(ctx, 'WATERING CAN', 20, canY, 13, '#5a7a3a', 'left', true);
  ctx.fillStyle = '#dce8d0';
  rr(ctx, 16, canY + 8, 212, 14, 7); ctx.fill();
  ctx.fillStyle = '#3f7fbf';
  rr(ctx, 16, canY + 8, 212 * (state.canWater / CAN_CAPACITY), 14, 7); ctx.fill();
  text(ctx, `${state.canWater}/${CAN_CAPACITY} water — refill at the well (R)`, 20, canY + 36, 12, '#5a6a4a');

  // Seed inventory.
  text(ctx, 'SEED POUCH — click to pick', 20, 312, 13, '#5a7a3a', 'left', true);
  for (const row of L.seeds) {
    const crop = cropById(row.id);
    const owned = state.seeds[row.id] || 0;
    const selected = state.selectedCrop === row.id;
    const hover = inRect(row, ui.mouse.x, ui.mouse.y);
    ctx.fillStyle = selected ? '#e6f4c8' : hover ? '#f6efdb' : '#fffdf4';
    rr(ctx, row.x, row.y, row.w, row.h, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#6a9a3a' : '#ddd2ae'; ctx.lineWidth = selected ? 2.5 : 1;
    rr(ctx, row.x, row.y, row.w, row.h, 8); ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(row.x + 16, row.y + 20, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, row.x + 32, row.y + 14, 14, '#3a4a22', 'left', true);
    text(ctx, `${crop.growDays}d · sells ${sellPrice(state, crop.id)}c`, row.x + 32, row.y + 30, 11, '#7a8a6a');
    text(ctx, `×${owned}`, row.x + row.w - 12, row.y + 20, 15, owned > 0 ? '#2f5d23' : '#b0a080', 'right', true);
  }
  text(ctx, 'Tip: slow crops pay most', 20, 600, 12, '#7a8a6a');
  text(ctx, 'at the Harvest Festival.', 20, 616, 12, '#7a8a6a');
  text(ctx, 'Space = end the day', 20, 640, 12, '#7a8a6a');
  text(ctx, 'Click a plot to use', 20, 656, 12, '#7a8a6a');
  text(ctx, 'the selected tool.', 20, 672, 12, '#7a8a6a');
  // The well: a button that refills the can.
  const well = L.well;
  const wellHover = inRect(well, ui.mouse.x, ui.mouse.y);
  ctx.fillStyle = wellHover ? '#5a9fd4' : '#3f7fbf';
  rr(ctx, well.x, well.y, well.w, well.h, 8); ctx.fill();
  ctx.strokeStyle = '#2c5f8f'; ctx.lineWidth = 1.5;
  rr(ctx, well.x, well.y, well.w, well.h, 8); ctx.stroke();
  text(ctx, '💧 Well — refill can (R)', well.x + well.w / 2, well.y + 18, 14, '#fff8d0', 'center', true);
}

function drawGarden(ctx, state, L, ui) {
  for (let b = 0; b < BEDS; b++) {
    const bed = L.beds[b];
    ctx.fillStyle = '#8a6b42';
    rr(ctx, bed.x, bed.y, bed.w, bed.h, 14); ctx.fill();
    ctx.fillStyle = '#a08050';
    rr(ctx, bed.x + 4, bed.y + 4, bed.w - 8, bed.h - 8, 11); ctx.fill();
    text(ctx, state.bedNames[b], bed.x + 16, bed.y + 24, 15, '#fff3d0', 'left', true);
    const ready = state.plots.slice(b * PLOTS_PER_BED, (b + 1) * PLOTS_PER_BED)
      .filter((p) => p.crop && p.stage === 4).length;
    if (ready > 0) text(ctx, `✦ ${ready} ripe`, bed.x + bed.w - 16, bed.y + 24, 13, '#ffe98a', 'right', true);
  }

  for (const pr of L.plots) {
    const plot = state.plots[pr.index];
    const hover = inRect(pr, ui.mouse.x, ui.mouse.y) && !ui.shopOpen;
    // Soil.
    let soil = '#7a9a4a'; // untilled grass
    if (plot.tilled) soil = plot.moisture === 2 ? '#4a3220' : plot.moisture === 1 ? '#5d4128' : '#6e4f30';
    if (plot.wilted) soil = '#7a6a4a';
    ctx.fillStyle = soil;
    rr(ctx, pr.x, pr.y, pr.w, pr.h, 10); ctx.fill();
    ctx.strokeStyle = hover ? '#ffd76a' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = hover ? 3 : 1.5;
    rr(ctx, pr.x, pr.y, pr.w, pr.h, 10); ctx.stroke();
    if (plot.tilled) {
      // Furrow lines.
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      for (let fy = pr.y + 24; fy < pr.y + pr.h - 8; fy += 22) {
        ctx.beginPath(); ctx.moveTo(pr.x + 10, fy); ctx.lineTo(pr.x + pr.w - 10, fy); ctx.stroke();
      }
      if (plot.moisture === 2) {
        ctx.fillStyle = 'rgba(90,160,220,0.35)';
        rr(ctx, pr.x + 4, pr.y + pr.h - 16, pr.w - 8, 10, 5); ctx.fill();
      }
    } else {
      // Grass tufts on untilled plots.
      ctx.strokeStyle = '#5d8a3a'; ctx.lineWidth = 2;
      for (const [gx, gy] of [[20, 30], [60, 60], [88, 26], [40, 96], [78, 100]]) {
        ctx.beginPath(); ctx.moveTo(pr.x + gx, pr.y + gy); ctx.lineTo(pr.x + gx - 4, pr.y + gy - 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pr.x + gx, pr.y + gy); ctx.lineTo(pr.x + gx + 4, pr.y + gy - 10); ctx.stroke();
      }
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      drawPlant(ctx, crop, plot.stage, pr.x + pr.w / 2, pr.y + pr.h - 18, plot.wilted);
      // Growth dots under the plant.
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = s <= plot.stage ? crop.fruit : 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(pr.x + 22 + s * 16, pr.y + pr.h - 8, 4, 0, Math.PI * 2); ctx.fill();
      }
      if (plot.wilted) text(ctx, '🥀 thirsty!', pr.x + pr.w / 2, pr.y + 16, 12, '#ffe9a8', 'center', true);
    } else if (plot.tilled) {
      text(ctx, 'empty bed', pr.x + pr.w / 2, pr.y + pr.h / 2, 13, 'rgba(255,245,220,0.75)', 'center');
    }
    // Hover hint.
    if (hover) {
      const hint = state.tool === 'seed' ? `Plant ${cropById(state.selectedCrop).name}`
        : state.tool === 'can' ? 'Water'
        : state.tool === 'harvest' ? 'Harvest'
        : 'Till';
      text(ctx, hint, pr.x + pr.w / 2, pr.y - 6, 12, '#2f5d23', 'center', true);
    }
  }
}

function drawRightPanel(ctx, state, L, ui) {
  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  rr(ctx, L.right.x, L.right.y, L.right.w, L.right.h, 12); ctx.fill();
  text(ctx, `☀️ ${SEASON_DAYS}-DAY ${'SEASON'.toUpperCase()} CALENDAR`, 1024, 84, 13, '#5a7a3a', 'left', true);
  text(ctx, 'Market days pay +25%', 1024, 102, 11, '#7a8a6a');
  // Calendar grid: 7 columns × 4 rows.
  const cw = 32, ch = 30, gx = 1024, gy = 112;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const col = (d - 1) % 7, row = Math.floor((d - 1) / 7);
    const x = gx + col * (cw + 3), y = gy + row * (ch + 3);
    const current = d === state.day;
    const past = d < state.day;
    ctx.fillStyle = current ? '#ffd76a' : past ? '#e8e0c8' : isFestivalDay(d) ? '#ffe9f0' : '#fffdf4';
    rr(ctx, x, y, cw, ch, 6); ctx.fill();
    ctx.strokeStyle = current ? '#c98f1b' : '#ddd2ae'; ctx.lineWidth = current ? 2.5 : 1;
    rr(ctx, x, y, cw, ch, 6); ctx.stroke();
    text(ctx, String(d), x + cw / 2, y + ch / 2 - 3, 13, past ? '#a09880' : '#3a4a22', 'center', true);
    if (isFestivalDay(d)) text(ctx, '★', x + cw / 2, y + ch - 7, 9, '#d04080', 'center');
    else if (isMarketDay(d)) text(ctx, '●', x + cw / 2, y + ch - 7, 8, '#c98f1b', 'center');
  }
  text(ctx, '★ Day 28 Harvest Festival', 1024, gy + 4 * 33 + 8, 11, '#7a4a6a');
  text(ctx, '● Market day (+25% sell)', 1024, gy + 4 * 33 + 24, 11, '#7a8a6a');

  // Harvest basket.
  const by = gy + 4 * 33 + 48;
  text(ctx, '🧺 HARVEST BASKET', 1024, by, 13, '#5a7a3a', 'left', true);
  const lines = basketLines(state);
  const value = basketValue(state);
  if (lines.length === 0) {
    text(ctx, 'Nothing yet — harvest', 1024, by + 22, 12, '#8a7a5a');
    text(ctx, 'ripe crops to fill it.', 1024, by + 38, 12, '#8a7a5a');
  } else {
    lines.forEach((ln, i) => {
      const y = by + 20 + i * 20;
      ctx.fillStyle = ln.fruit;
      ctx.beginPath(); ctx.arc(1032, y, 6, 0, Math.PI * 2); ctx.fill();
      text(ctx, `${ln.name} ×${ln.count}`, 1044, y, 13, '#3a4a22');
      text(ctx, `${ln.each * ln.count}c`, 1260, y, 13, '#2f5d23', 'right', true);
    });
  }
  text(ctx, `Basket value: ${value.total} coins`, 1024, by + 20 + Math.max(lines.length, 2) * 20 + 4, 13, '#2f5d23', 'left', true);

  // Sell and End Day buttons.
  for (const [r, label, enabled] of [
    [L.sellBtn, `💰 Sell basket (${value.total}c)`, value.count > 0],
    [L.endDayBtn, state.day >= SEASON_DAYS ? '🎉 Finish season' : '🌙 End day (Space)', true],
  ]) {
    const hover = enabled && inRect(r, ui.mouse.x, ui.mouse.y);
    ctx.fillStyle = !enabled ? '#c8c0a8' : hover ? '#5a8a3a' : '#3f7a2a';
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 16, '#fff8d0', 'center', true);
  }
}

function drawMessage(ctx, state, L) {
  ctx.fillStyle = 'rgba(47, 93, 35, 0.92)';
  rr(ctx, L.message.x, L.message.y, L.message.w, L.message.h, 8); ctx.fill();
  text(ctx, state.message, L.message.x + 14, L.message.y + 15, 14, '#fff8d0');
}

function drawShop(ctx, state, L, ui) {
  ctx.fillStyle = 'rgba(30, 45, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const box = { x: 340, y: 120, w: 600, h: 560 };
  ctx.fillStyle = '#fffbe9';
  rr(ctx, box.x, box.y, box.w, box.h, 16); ctx.fill();
  ctx.strokeStyle = '#c98f1b'; ctx.lineWidth = 2.5;
  rr(ctx, box.x, box.y, box.w, box.h, 16); ctx.stroke();
  text(ctx, '🛒 Seed Shop', box.x + 28, box.y + 36, 24, '#2f5d23', 'left', true);
  text(ctx, `Your coins: ${state.coins}`, box.x + box.w - 28, box.y + 36, 17, '#8a6a1b', 'right', true);
  text(ctx, 'Slow crops cost more — and pay most at the Harvest Festival.', box.x + 28, box.y + 62, 13, '#7a8a6a');

  const rows = seedLines(state);
  L.shopBuy = [];
  rows.forEach((row, i) => {
    const y = box.y + 84 + i * 72;
    ctx.fillStyle = i % 2 === 0 ? '#fdf6dc' : '#fffbe9';
    rr(ctx, box.x + 16, y, box.w - 32, 62, 10); ctx.fill();
    ctx.fillStyle = row.fruit;
    ctx.beginPath(); ctx.arc(box.x + 44, y + 31, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, row.name, box.x + 68, y + 20, 17, '#2f3a1e', 'left', true);
    text(ctx, `Grows in ${row.growDays} days · sells ${row.sell}c · you own ${row.owned}`, box.x + 68, y + 44, 13, '#7a8a6a');
    for (const [n, label] of [[1, 'Buy 1'], [5, 'Buy 5']]) {
      const bx = box.x + box.w - 190 + (n === 5 ? 92 : 0);
      const r = { x: bx, y: y + 13, w: 84, h: 36, id: row.id, count: n };
      L.shopBuy.push(r);
      const afford = state.coins >= row.cost * n;
      const hover = afford && inRect(r, ui.mouse.x, ui.mouse.y);
      ctx.fillStyle = !afford ? '#d8d0b8' : hover ? '#5a8a3a' : '#3f7a2a';
      rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      text(ctx, `${label} · ${row.cost * n}c`, r.x + r.w / 2, r.y + 19, 13, '#fff8d0', 'center', true);
    }
  });
  const close = { x: box.x + box.w - 52, y: box.y + 12, w: 40, h: 32 };
  L.shopClose = close;
  ctx.fillStyle = '#c04040';
  rr(ctx, close.x, close.y, close.w, close.h, 8); ctx.fill();
  text(ctx, '✕', close.x + 20, close.y + 17, 16, '#fff', 'center', true);
  text(ctx, 'Click a seed row in the pouch to plant that crop.', box.x + 28, box.y + box.h - 22, 13, '#7a8a6a');
}

function drawSummary(ctx, state, L, ui) {
  const s = state.daySummary;
  ctx.fillStyle = 'rgba(30, 45, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const box = { x: 390, y: 220, w: 500, h: 330 };
  ctx.fillStyle = '#fffbe9';
  rr(ctx, box.x, box.y, box.w, box.h, 16); ctx.fill();
  ctx.strokeStyle = '#c98f1b'; ctx.lineWidth = 2.5;
  rr(ctx, box.x, box.y, box.w, box.h, 16); ctx.stroke();
  text(ctx, s.title, box.x + box.w / 2, box.y + 40, 24, '#2f5d23', 'center', true);
  s.lines.forEach((line, i) => {
    text(ctx, line, box.x + box.w / 2, box.y + 86 + i * 26, 15, '#4a5a3a', 'center');
  });
  text(ctx, `Weather tomorrow: ${WEATHER[s.nextWeather]?.label || ''}`, box.x + box.w / 2, box.y + 86 + s.lines.length * 26 + 8, 14, '#7a8a6a', 'center');
  const btn = { x: box.x + box.w / 2 - 110, y: box.y + box.h - 64, w: 220, h: 44 };
  L.summaryBtn = btn;
  const hover = inRect(btn, ui.mouse.x, ui.mouse.y);
  ctx.fillStyle = hover ? '#5a8a3a' : '#3f7a2a';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 10); ctx.fill();
  text(ctx, s.button, btn.x + btn.w / 2, btn.y + 23, 16, '#fff8d0', 'center', true);
}

function drawGameOver(ctx, state, L, ui) {
  ctx.fillStyle = 'rgba(30, 45, 20, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const box = { x: 340, y: 200, w: 600, h: 380 };
  ctx.fillStyle = '#fffbe9';
  rr(ctx, box.x, box.y, box.w, box.h, 16); ctx.fill();
  ctx.strokeStyle = '#c98f1b'; ctx.lineWidth = 2.5;
  rr(ctx, box.x, box.y, box.w, box.h, 16); ctx.stroke();
  text(ctx, '🎉 Harvest Festival!', box.x + box.w / 2, box.y + 48, 28, '#2f5d23', 'center', true);
  text(ctx, 'The season is over. The garden thanks you.', box.x + box.w / 2, box.y + 88, 16, '#7a8a6a', 'center');
  text(ctx, `Coins earned: ${state.earned}`, box.x + box.w / 2, box.y + 140, 20, '#2f5d23', 'center', true);
  text(ctx, `Crops planted: ${state.plantedTotal} · harvested: ${state.harvestedTotal}`, box.x + box.w / 2, box.y + 172, 16, '#4a5a3a', 'center');
  text(ctx, `Waterings: ${state.wateredTotal}`, box.x + box.w / 2, box.y + 198, 16, '#4a5a3a', 'center');
  const goalMet = state.earned >= GOAL_COINS;
  text(ctx, goalMet ? `🏆 Goal reached — ${GOAL_COINS} coins! Master Gardener!` : `Goal was ${GOAL_COINS} coins — plant bolder next season!`,
    box.x + box.w / 2, box.y + 236, 16, goalMet ? '#8a6a1b' : '#7a8a6a', 'center', true);
  text(ctx, 'Press R to play a new season.', box.x + box.w / 2, box.y + 300, 15, '#7a8a6a', 'center');
}
