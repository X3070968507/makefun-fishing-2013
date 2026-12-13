// The interface that stays out of the water: a top strip with the day clock, coins and
// counted catch; a small day-log card; spot tabs and bait along the bottom; the tension
// meter while a fish is on; and the two big panels — the catch card and the log + shop.
import { BAITS, FIELD, FONT, PALETTE, PHASES, SHOP_ITEMS, SPOTS, UI, clockLabel, phaseAt } from './config.js';
import { MODE_BITE, MODE_CAUGHT, MODE_CHARGE, MODE_DAY_END, MODE_REEL } from './world.js';
import { drawFish, rarityStars } from './render-fish.js';

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function chip(ctx, x, y, w, label, value) {
  panel(ctx, x, y, w, 44, 12);
  text(ctx, label, x + 14, y + 22, 14, PALETTE.muted);
  text(ctx, value, x + w - 14, y + 22, 20, PALETTE.paper, 'right', 800);
}

function drawTopStrip(ctx, world) {
  const state = world.state;
  const fraction = world.dayFraction();
  panel(ctx, 16, 14, 356, 58, 14);
  text(ctx, 'Golden Hour Reel', 34, 36, 25, PALETTE.gold, 'left', 800);
  text(ctx, `Day ${state.day} · ${clockLabel(fraction)} · ${PHASES[phaseAt(fraction)].name}`, 34, 60, 15, PALETTE.muted);
  // Day progress bar under the title.
  ctx.fillStyle = 'rgba(255,247,232,0.22)';
  ctx.beginPath();
  ctx.roundRect(238, 54, 116, 8, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.roundRect(238, 54, Math.max(8, 116 * fraction), 8, 4);
  ctx.fill();

  chip(ctx, 388, 14, 168, 'COINS', `${state.coins}`);
  chip(ctx, 568, 14, 196, 'CAUGHT', `${state.catchLog.length} fish`);
  chip(ctx, 776, 14, 216, 'DAY WORTH', `${world.dayWorth()} coins`);
  chip(ctx, 1004, 14, 260, 'IN COOLER', `${state.cooler.length} fish · ${world.coolerValue()}c`);
}

/** The always-on mini log: last catches and what the day is worth, top-right of the water. */
function drawDayLogCard(ctx, world) {
  const state = world.state;
  const x = 1004;
  const y = 70;
  const w = 260;
  const rows = state.catchLog.slice(-4).reverse();
  const h = 58 + Math.max(1, rows.length) * 24;
  panel(ctx, x, y, w, h, 14);
  text(ctx, state.streak >= 2 ? `DAY LOG · streak ×${state.streak}` : 'DAY LOG',
    x + 16, y + 20, 15, PALETTE.gold, 'left', 800);
  text(ctx, `${state.catchLog.length} counted`, x + w - 16, y + 20, 14, PALETTE.muted, 'right');
  if (rows.length === 0) {
    text(ctx, 'No catch yet — cast out!', x + 16, y + 48, 15, PALETTE.paper);
  }
  rows.forEach((entry, i) => {
    const ry = y + 48 + i * 24;
    drawFish(ctx, entry.species, x + 34, ry, 40, 1, 1.2, 1);
    text(ctx, entry.species.name, x + 62, ry, 15, PALETTE.paper);
    text(ctx, `${entry.weightKg.toFixed(1)}kg · ${entry.value}c`, x + w - 14, ry, 14, PALETTE.muted, 'right');
  });
  text(ctx, `Day worth ${world.dayWorth()} coins`, x + 16, y + h - 16, 15, PALETTE.good, 'left', 800);
}

function drawBottomBar(ctx, world) {
  const state = world.state;
  const bait = UI.baitButton;
  panel(ctx, bait.x, bait.y, bait.w, bait.h, 12);
  text(ctx, `Q  Bait: ${BAITS[state.bait].name} ×${state.baitStock[state.bait]}`, bait.x + 16, bait.y + 20, 16, PALETTE.paper);
  SPOTS.forEach((spot, i) => {
    const tab = UI.spotTabs[i];
    if (i === state.spot) {
      ctx.fillStyle = 'rgba(255,200,87,0.92)';
      ctx.beginPath();
      ctx.roundRect(tab.x, tab.y, tab.w, tab.h, 12);
      ctx.fill();
      text(ctx, `${spot.key}  ${spot.name}`, tab.x + tab.w / 2, tab.y + 20, 16, PALETTE.ink, 'center', 800);
    } else {
      panel(ctx, tab.x, tab.y, tab.w, tab.h, 12);
      text(ctx, `${spot.key}  ${spot.name}`, tab.x + tab.w / 2, tab.y + 20, 16, PALETTE.paper, 'center');
    }
  });
  const shop = UI.shopButton;
  panel(ctx, shop.x, shop.y, shop.w, shop.h, 12);
  text(ctx, 'Tab  Log & Shop', shop.x + shop.w / 2, shop.y + 20, 16, PALETTE.gold, 'center', 800);
}

function drawMessage(ctx, state) {
  if (!state.message || state.messageTimer <= 0) return;
  ctx.font = `700 21px ${FONT}`;
  const w = Math.min(920, ctx.measureText(state.message).width + 48);
  panel(ctx, (FIELD.width - w) / 2, 84, w, 46, 23);
  text(ctx, state.message, FIELD.width / 2, 107, 21, PALETTE.paper, 'center', 700);
}

function drawChargeMeter(ctx, state) {
  if (state.mode !== MODE_CHARGE) return;
  const x = 470;
  const y = 596;
  const w = 340;
  panel(ctx, x - 16, y - 34, w + 32, 62, 14);
  text(ctx, 'CAST POWER — release to throw', x + w / 2, y - 16, 15, PALETTE.muted, 'center', 800);
  ctx.fillStyle = 'rgba(255,247,232,0.2)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 16, 8);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, PALETTE.good);
  grad.addColorStop(0.65, PALETTE.warn);
  grad.addColorStop(1, PALETTE.coral);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(16, w * state.charge), 16, 8);
  ctx.fill();
}

/** The fight readout: tension you must keep out of the red, distance still to win. */
function drawFightMeter(ctx, state) {
  if (state.mode !== MODE_REEL || !state.hooked) return;
  const fish = state.hooked;
  const x = 372;
  const y = 578;
  const w = 438;
  panel(ctx, x - 18, y - 52, w + 36, 116, 16);
  const surgeLabel = fish.surge === 1
    ? `SURGE ${fish.dir < 0 ? '◀◀' : '▶▶'} — release, lean ${fish.dir < 0 ? '▶' : '◀'}!`
    : fish.surge === -1 ? 'It rests — reel now!' : 'Cruising — steady pressure';
  text(ctx, `${fish.species.name} · ${fish.weightKg.toFixed(1)} kg · ${surgeLabel}`,
    x + w / 2, y - 32, 18, fish.surge === 1 ? PALETTE.bad : PALETTE.paper, 'center', 800);
  text(ctx, 'TENSION', x, y - 8, 13, PALETTE.muted, 'left', 800);
  ctx.fillStyle = 'rgba(255,247,232,0.2)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 18, 9);
  ctx.fill();
  const tColor = state.tension > 0.8 ? PALETTE.bad : state.tension > 0.55 ? PALETTE.warn : PALETTE.good;
  ctx.fillStyle = tColor;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(18, w * state.tension), 18, 9);
  ctx.fill();
  ctx.strokeStyle = PALETTE.bad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.86, y - 3);
  ctx.lineTo(x + w * 0.86, y + 21);
  ctx.stroke();
  text(ctx, 'LINE TO WIN', x, y + 36, 13, PALETTE.muted, 'left', 800);
  ctx.fillStyle = 'rgba(255,247,232,0.2)';
  ctx.beginPath();
  ctx.roundRect(x + 104, y + 28, w - 104, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.roundRect(x + 104, y + 28, Math.max(14, (w - 104) * (1 - Math.min(1, fish.distance))), 14, 7);
  ctx.fill();
}

function drawBiteBanner(ctx, state) {
  if (state.mode !== MODE_BITE) return;
  const pulse = 1 + Math.sin(state.time * 26) * 0.05;
  ctx.save();
  ctx.translate(FIELD.width / 2, 196);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(227,63,54,0.94)';
  ctx.beginPath();
  ctx.roundRect(-190, -40, 380, 80, 20);
  ctx.fill();
  text(ctx, 'BITE!  PRESS NOW!', 0, 0, 38, '#ffffff', 'center', 900);
  ctx.restore();
}

function drawCatchCard(ctx, world) {
  const state = world.state;
  if (state.mode !== MODE_CAUGHT || !state.lastCatch) return;
  const entry = state.lastCatch;
  const x = 400;
  const y = 150;
  const w = 560;
  const h = 330;
  panel(ctx, x, y, w, h, 20);
  text(ctx, `CATCH #${state.catchLog.length} — COUNTED IN THE LOG`, x + w / 2, y + 36, 17, PALETTE.gold, 'center', 800);
  drawFish(ctx, entry.species, x + w / 2, y + 138, 252 * entry.species.length, 1, 0.9, 1);
  text(ctx, entry.species.name, x + w / 2, y + 228, 36, PALETTE.paper, 'center', 900);
  text(ctx, rarityStars(entry.species.rarity), x + w / 2, y + 258, 20, PALETTE.gold, 'center');
  const lengthCm = Math.round(18 + entry.weightKg * 11);
  text(ctx, `${entry.weightKg.toFixed(2)} kg · ${lengthCm} cm · worth ${entry.value} coins`,
    x + w / 2, y + 290, 21, PALETTE.good, 'center', 800);
  if (entry.perfect) {
    text(ctx, 'Perfect strike — clean hookset, +15% value', x + w / 2, y + 60, 15, PALETTE.gold, 'center', 700);
  }
  text(ctx, `Day: ${state.catchLog.length} fish · worth ${world.dayWorth()} coins — SPACE to cast again`,
    x + w / 2, y + h - 18, 15, PALETTE.muted, 'center');
}

function shopRowPrice(state, item) {
  if (item.kind === 'sell') return null;
  if (item.kind === 'bait') return item.price;
  const level = state.upgrades[item.upgrade];
  return level >= item.prices.length ? null : item.prices[level];
}

function drawShop(ctx, world) {
  const state = world.state;
  if (!state.shopOpen) return;
  ctx.fillStyle = 'rgba(8,24,33,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const p = UI.shopPanel;
  panel(ctx, p.x, p.y, p.w, p.h, 20);
  text(ctx, 'Day Log & Tackle Shop', p.x + 36, p.y + 38, 30, PALETTE.gold, 'left', 900);
  const close = UI.shopClose;
  panel(ctx, close.x, close.y, close.w, close.h, 10);
  text(ctx, 'Close', close.x + close.w / 2, close.y + 17, 15, PALETTE.paper, 'center', 800);

  // The log half: every species counted today, and what the day is worth.
  const bySpecies = new Map();
  for (const entry of state.catchLog) {
    const row = bySpecies.get(entry.species.id) || { species: entry.species, count: 0, kg: 0, value: 0 };
    row.count += 1;
    row.kg += entry.weightKg;
    row.value += entry.value;
    bySpecies.set(entry.species.id, row);
  }
  const rows = [...bySpecies.values()].sort((a, b) => b.value - a.value);
  text(ctx, `Caught ${state.catchLog.length} fish · cooler ${state.cooler.length} (${world.coolerValue()}c) · sold ${state.soldToday}c`,
    p.x + 36, p.y + 78, 17, PALETTE.paper);
  text(ctx, `DAY WORTH ${world.dayWorth()} COINS · you hold ${state.coins} coins`,
    p.x + 36, p.y + 104, 19, PALETTE.good, 'left', 900);
  if (rows.length === 0) text(ctx, 'Log is empty — the lake owes you a fish.', p.x + 36, p.y + 134, 16, PALETTE.muted);
  rows.slice(0, 3).forEach((row, i) => {
    const ry = p.y + 134 + i * 28;
    drawFish(ctx, row.species, p.x + 66, ry, 52, 1, 1.2, 1);
    text(ctx, `${row.species.name} ×${row.count}`, p.x + 104, ry, 16, PALETTE.paper);
    text(ctx, `${row.kg.toFixed(1)} kg · ${row.value} coins`, p.x + p.w - 36, ry, 16, PALETTE.muted, 'right');
  });

  // The shop half: click a row (or press its number) to buy or sell.
  SHOP_ITEMS.forEach((item, i) => {
    const row = UI.shopRows[i];
    const price = shopRowPrice(state, item);
    const afford = item.kind === 'sell' ? world.coolerValue() > 0 : price !== null && state.coins >= price;
    ctx.fillStyle = afford ? 'rgba(255,247,232,0.10)' : 'rgba(255,247,232,0.04)';
    ctx.beginPath();
    ctx.roundRect(row.x, row.y, row.w, row.h, 10);
    ctx.fill();
    const levelNote = item.kind === 'upgrade' ? `  Lv${state.upgrades[item.upgrade]}` : '';
    text(ctx, `${i + 1}. ${item.name}${levelNote}`, row.x + 16, row.y + 19, 17,
      afford ? PALETTE.paper : PALETTE.muted, 'left', 800);
    text(ctx, item.blurb, row.x + 300, row.y + 19, 14, PALETTE.muted);
    const right = item.kind === 'sell' ? `+${world.coolerValue()}c`
      : price === null ? 'MAX' : `${price}c`;
    text(ctx, right, row.x + row.w - 16, row.y + 19, 18,
      item.kind === 'sell' ? PALETTE.good : afford ? PALETTE.gold : PALETTE.bad, 'right', 900);
  });
  text(ctx, 'Click a row or press 1–7 · Tab closes · bait stock: '
    + BAITS.map((b, i) => `${b.name} ×${state.baitStock[i]}`).join(' · '),
  p.x + p.w / 2, p.y + p.h - 18, 14, PALETTE.muted, 'center');
}

function drawDayEnd(ctx, world, best) {
  const state = world.state;
  if (state.mode !== MODE_DAY_END) return;
  ctx.fillStyle = 'rgba(8,24,33,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 340;
  const y = 150;
  const w = 600;
  const h = 380;
  panel(ctx, x, y, w, h, 22);
  text(ctx, `Dusk on Day ${state.day}`, x + w / 2, y + 48, 38, PALETTE.gold, 'center', 900);
  const totalKg = state.catchLog.reduce((s, e) => s + e.weightKg, 0);
  const bestFish = state.catchLog.reduce((a, e) => (!a || e.value > a.value ? e : a), null);
  if (bestFish) drawFish(ctx, bestFish.species, x + w / 2, y + 138, 228 * bestFish.species.length, 1, 0.9, 1);
  text(ctx, `${state.catchLog.length} fish counted · ${totalKg.toFixed(1)} kg in the log`, x + w / 2, y + 224, 21, PALETTE.paper, 'center', 800);
  if (bestFish) {
    text(ctx, `Best: ${bestFish.species.name}, ${bestFish.weightKg.toFixed(1)} kg, ${bestFish.value} coins`,
      x + w / 2, y + 256, 18, PALETTE.muted, 'center');
  }
  text(ctx, `THE DAY WAS WORTH ${state.dayWorthAtEnd} COINS`, x + w / 2, y + 300, 26, PALETTE.good, 'center', 900);
  text(ctx, `Coins held ${state.coins} · best day ${best} · SPACE starts Day ${state.day + 1}`,
    x + w / 2, y + 338, 16, PALETTE.muted, 'center');
}

export function drawHud(ctx, world, best) {
  const state = world.state;
  drawTopStrip(ctx, world);
  drawDayLogCard(ctx, world);
  drawMessage(ctx, state);
  drawChargeMeter(ctx, state);
  drawFightMeter(ctx, state);
  drawBiteBanner(ctx, state);
  drawCatchCard(ctx, world);
  drawBottomBar(ctx, world);
  drawShop(ctx, world);
  drawDayEnd(ctx, world, best);
  if (state.paused) {
    panel(ctx, 490, 300, 300, 90, 18);
    text(ctx, 'PAUSED — P to resume', 640, 345, 24, PALETTE.paper, 'center', 900);
  }
  text(ctx, 'Hold SPACE/mouse: cast & reel · ←→ lean · ↑↓ aim · 1/2/3 spot · Q bait · Tab shop · P pause · M mute',
    640, 656, 13.5, 'rgba(255,247,232,0.75)', 'center');
}
