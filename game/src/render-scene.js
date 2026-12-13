// Painting the lake itself: sky and sun that travel with the day clock, layered hills,
// water with light on it, reeds marking the three spots, the dock, the angler, the rod
// bending under tension, and the line running out to bobber or fish. HUD lives elsewhere.
import { FIELD, phaseAt } from './config.js';
import { MODE_BITE, MODE_CHARGE, MODE_FLYING, MODE_REEL, MODE_WAIT } from './world.js';
import { drawFish } from './render-fish.js';

// Sky palettes per phase: [top, horizon, sun, waterTop, waterDeep, hillFar, hillNear]
const SKIES = [
  ['#7fb2d9', '#ffd9a8', '#fff3c4', '#4d93a8', '#175263', '#5d84a0', '#33586b'], // dawn
  ['#5ea9dd', '#cdeef5', '#fffbe8', '#3f9db4', '#14607a', '#6f9db4', '#3c6a7d'], // morning
  ['#4f9fd8', '#d8f2f2', '#ffffff', '#35a3b5', '#0f5d78', '#77a8bc', '#41707f'], // midday
  ['#7d6fb8', '#ffb36b', '#ffd98a', '#2e7d96', '#123f5c', '#66588f', '#374a63'], // golden hour
  ['#3d3a6e', '#e88ca0', '#ffb3a0', '#275e7d', '#0d2f47', '#4a4478', '#2c3554'], // dusk
];

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY);
  for (let x = 0; x <= FIELD.width; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.waterY);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - h * 0.22, 4, h * 0.22);
  for (let i = 0; i < 3; i += 1) {
    const w = h * (0.42 - i * 0.1);
    const ty = y - h * (0.18 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x + w / 2, ty);
    ctx.lineTo(x, ty - h * 0.34);
    ctx.closePath();
    ctx.fill();
  }
}

function reeds(ctx, x, count, time, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const rx = x + i * 13 - count * 6;
    const h = 64 + ((i * 37) % 44);
    const sway = Math.sin(time * 1.3 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(rx, FIELD.waterY + 34);
    ctx.quadraticCurveTo(rx + sway * 0.4, FIELD.waterY + 34 - h * 0.6, rx + sway, FIELD.waterY + 34 - h);
    ctx.stroke();
    if (i % 3 === 0) { // cattail head
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(rx + sway, FIELD.waterY + 26 - h, 4, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSkyAndWater(ctx, state, fraction) {
  const sky = SKIES[phaseAt(fraction)];
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.waterY);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(1, sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);

  // The sun crosses the lake as the day clock runs; low and huge at golden hour.
  const sunX = 180 + fraction * 920;
  const sunY = FIELD.waterY - 60 - Math.sin(fraction * Math.PI) * 250;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,240,200,0.85)');
  glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = sky[2];
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 331 + state.time * (4 + i)) % 1450) - 90;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48, cy + 7, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ridge(ctx, FIELD.waterY - 96, 120, 1.7, sky[5]);
  ridge(ctx, FIELD.waterY - 34, 74, 4.2, sky[6]);
  for (let i = 0; i < 26; i += 1) {
    const x = 356 + i * 37 + ((i * 53) % 17);
    pine(ctx, x, FIELD.waterY - 4 - ((i * 29) % 22), 44 + ((i * 41) % 40), sky[6]);
  }
  // A little cabin on the far shore, smoke curling.
  ctx.fillStyle = '#4a3628';
  ctx.fillRect(1128, FIELD.waterY - 52, 64, 48);
  ctx.fillStyle = '#33241a';
  ctx.beginPath();
  ctx.moveTo(1118, FIELD.waterY - 52);
  ctx.lineTo(1160, FIELD.waterY - 84);
  ctx.lineTo(1202, FIELD.waterY - 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(1148, FIELD.waterY - 38, 16, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(1184 + Math.sin(state.time + i) * 5 + i * 7, FIELD.waterY - 92 - i * 18, 7 + i * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Water: deep gradient, sun glitter path, drifting wave strokes.
  const water = ctx.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
  water.addColorStop(0, sky[3]);
  water.addColorStop(1, sky[4]);
  ctx.fillStyle = water;
  ctx.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);
  ctx.fillStyle = 'rgba(255,230,170,0.11)';
  ctx.beginPath();
  ctx.moveTo(sunX - 26, FIELD.waterY);
  ctx.lineTo(sunX + 26, FIELD.waterY);
  ctx.lineTo(sunX + 92, FIELD.height);
  ctx.lineTo(sunX - 92, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i += 1) {
    const y = FIELD.waterY + 14 + ((i * 47) % 258);
    const x = ((i * 173 + state.time * (10 + (i % 5) * 4)) % 1340) - 40;
    const len = 18 + ((i * 31) % 42);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  // Lily pads in the shallows.
  ctx.fillStyle = 'rgba(46,120,80,0.85)';
  for (const [lx, ly, r] of [[452, 486, 22], [508, 516, 16], [430, 540, 14], [1188, 500, 18]]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly + Math.sin(state.time * 1.4 + lx) * 2, r, r * 0.42, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(lx, ly);
    ctx.closePath();
    ctx.fill();
  }
}

function drawDockAndAngler(ctx, state) {
  // Dock planks and posts.
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(0, FIELD.dockY, 344, 16);
  ctx.fillStyle = '#8f6a42';
  for (let x = 4; x < 344; x += 42) ctx.fillRect(x, FIELD.dockY + 2, 36, 5);
  ctx.fillStyle = '#5d4028';
  for (const px of [36, 150, 262, 326]) ctx.fillRect(px, FIELD.dockY + 12, 14, 120);
  // Cooler and tackle box on the dock: the day's catch lives here.
  ctx.fillStyle = '#d9534f';
  ctx.fillRect(58, FIELD.dockY - 34, 62, 34);
  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(54, FIELD.dockY - 42, 70, 10);
  ctx.fillStyle = '#2e6f6a';
  ctx.fillRect(132, FIELD.dockY - 26, 48, 26);
  ctx.strokeStyle = '#1d4a47';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(156, FIELD.dockY - 26, 13, Math.PI, 0);
  ctx.stroke();
  if (state.cooler.length > 0) {
    const top = state.cooler[state.cooler.length - 1];
    drawFish(ctx, top.species, 89, FIELD.dockY - 48, 58, 1, state.time * 2, 1);
  }

  // The angler: boots, waders, jacket, hat, arm to the rod handle.
  const ax = 226;
  const feet = FIELD.dockY;
  const bob = Math.sin(state.time * 1.8) * 1.5;
  ctx.fillStyle = '#33424f'; // legs
  ctx.fillRect(ax - 14, feet - 58 + bob, 12, 58);
  ctx.fillRect(ax + 4, feet - 58 + bob, 12, 58);
  ctx.fillStyle = '#22282e'; // boots
  ctx.fillRect(ax - 17, feet - 8, 19, 8);
  ctx.fillRect(ax + 3, feet - 8, 19, 8);
  ctx.fillStyle = '#1d7a78'; // jacket
  ctx.beginPath();
  ctx.roundRect(ax - 21, feet - 122 + bob, 44, 68, 12);
  ctx.fill();
  ctx.fillStyle = '#ffc857'; // scarf stripe
  ctx.fillRect(ax - 21, feet - 122 + bob, 44, 9);
  ctx.fillStyle = '#e8b08a'; // head
  ctx.beginPath();
  ctx.arc(ax + 2, feet - 140 + bob, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c75b27'; // hat
  ctx.beginPath();
  ctx.ellipse(ax + 2, feet - 150 + bob, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(ax - 13, feet - 168 + bob, 30, 20, 8);
  ctx.fill();
  // Arm reaching to the rod handle, second hand lower.
  ctx.strokeStyle = '#17635f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 14, feet - 108 + bob);
  ctx.lineTo(262, feet - 86 + bob);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax + 10, feet - 92 + bob);
  ctx.lineTo(248, feet - 66 + bob);
  ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(262, feet - 86 + bob, 7, 0, Math.PI * 2);
  ctx.arc(248, feet - 66 + bob, 7, 0, Math.PI * 2);
  ctx.fill();
}

/** Where the rod tip sits right now: leaning and tension bend it. */
export function rodTipNow(state, baseTip) {
  const bend = state.mode === MODE_REEL ? state.tension * 46 : state.mode === MODE_CHARGE ? state.charge * 26 : 6;
  return { x: baseTip.x + state.lean * 34 + bend * 0.35, y: baseTip.y + bend };
}

function drawRodAndLine(ctx, state, baseTip) {
  const tip = rodTipNow(state, baseTip);
  const handle = { x: 250, y: FIELD.dockY - 74 };
  ctx.strokeStyle = '#4a3628';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handle.x, handle.y);
  ctx.quadraticCurveTo((handle.x + tip.x) / 2 + 8, (handle.y + tip.y) / 2 - 14, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c9a227'; // reel
  ctx.beginPath();
  ctx.arc(handle.x + 16, handle.y + 12, 9, 0, Math.PI * 2);
  ctx.fill();

  let end = null;
  if (state.mode === MODE_FLYING || state.mode === MODE_WAIT || state.mode === MODE_BITE) end = state.bobber;
  else if (state.mode === MODE_REEL && state.hooked) end = { x: state.hooked.x + state.hooked.dir * 30, y: state.hooked.y - 6 };
  else if (state.mode === MODE_CHARGE || state.mode === 'aim') end = { x: tip.x + 4, y: tip.y + 34 + Math.sin(state.time * 2) * 3 };
  if (!end) return;
  const taut = state.mode === MODE_REEL ? state.tension : 0;
  ctx.strokeStyle = taut > 0.78 ? 'rgba(255,93,93,0.95)' : 'rgba(255,250,235,0.85)';
  ctx.lineWidth = taut > 0.5 ? 2.4 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = (1 - taut) * 42;
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();

  if (state.mode === MODE_WAIT || state.mode === MODE_BITE || state.mode === MODE_FLYING) {
    const dip = state.mode === MODE_BITE ? 9 : Math.sin(state.time * 3.2) * 2.5;
    const bx = state.bobber.x;
    const by = state.bobber.y + dip;
    ctx.fillStyle = '#e33f36';
    ctx.beginPath();
    ctx.arc(bx, by, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#17242e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by - 9);
    ctx.lineTo(bx, by - 20);
    ctx.stroke();
    ctx.fillStyle = '#ffc857';
    ctx.beginPath();
    ctx.arc(bx, by - 22, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAimGuide(ctx, state, baseTip) {
  if (state.mode !== MODE_CHARGE && state.mode !== 'aim') return;
  const power = state.mode === MODE_CHARGE ? 380 + state.charge * 620 : 640;
  let x = baseTip.x;
  let y = baseTip.y;
  let vx = Math.cos(state.aimAngle) * power;
  let vy = Math.sin(state.aimAngle) * power;
  ctx.fillStyle = 'rgba(255,247,232,0.75)';
  for (let i = 0; i < 34; i += 1) {
    vy += 780 / 30;
    x += vx / 30;
    y += vy / 30;
    if (y > FIELD.waterY) break;
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawScene(ctx, world) {
  const state = world.state;
  drawSkyAndWater(ctx, state, world.dayFraction());

  // Ambient fish under the surface, faded by depth.
  for (const fish of state.ambientFish) {
    drawFish(ctx, fish.species, fish.x, fish.y, fish.size, fish.dir, fish.phase, 0.5);
  }
  // The hooked fish, full colour and fighting.
  if (state.mode === MODE_REEL && state.hooked) {
    const fish = state.hooked;
    const size = 92 * fish.species.length * (0.75 + fish.weightKg / fish.species.weightKg[1] * 0.55);
    drawFish(ctx, fish.species, fish.x, fish.y, size, fish.dir, state.time * (fish.surge === 1 ? 16 : 9), 1);
  }

  // Reeds mark the spots: shallows left, reed bed centre, deep drop right (open water).
  reeds(ctx, 470, 7, state.time, 'rgba(52,110,74,0.9)');
  reeds(ctx, 790, 13, state.time, 'rgba(40,96,64,0.95)');
  reeds(ctx, 1236, 6, state.time, 'rgba(52,110,74,0.85)');

  // Ripples and splash drops.
  for (const ripple of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${ripple.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r, ripple.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,248,255,0.9)';
  for (const drop of state.splashes) {
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDockAndAngler(ctx, state);
  drawAimGuide(ctx, state, world.rodTip);
  drawRodAndLine(ctx, state, world.rodTip);
}
