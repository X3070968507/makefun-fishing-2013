// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints the lake. Clicks on the spot tabs, bait button and
// shop rows are routed here; everything else is the hold-to-cast/reel verb.
// ?seed=N fixes the lake. ?shot=cover|cast|catch|shop stages that scene for a screenshot.
import { BEST_KEY, STEP, UI } from './config.js';
import { createRandom, clamp } from './random.js';
import { createWorld, MODE_AIM, MODE_CHARGE } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window */ }
}

let best = readBest();

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

/** Route one click: returns true when a button ate it, so it never starts a cast. */
function routeClick(point, input) {
  const state = world.state;
  if (state.shopOpen) {
    if (inside(point, UI.shopClose)) { input.toggleShop = true; return true; }
    for (let i = 0; i < UI.shopRows.length; i += 1) {
      if (inside(point, UI.shopRows[i])) { input.shopIndex = i; return true; }
    }
    return true; // clicks anywhere else just look at the shop
  }
  for (let i = 0; i < UI.spotTabs.length; i += 1) {
    if (inside(point, UI.spotTabs[i])) { input.spot = i; return true; }
  }
  if (inside(point, UI.baitButton)) { input.cycleBait = true; return true; }
  if (inside(point, UI.shopButton)) { input.toggleShop = true; return true; }
  return false;
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, Math.max(best, 412));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let accumulator = 0;
  let last = performance.now();
  let announced = '';

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    const taken = input.take();
    if (taken.pause) world.state.paused = !world.state.paused;
    if (taken.mute) {
      const muted = sound.toggleMute();
      world.state.message = muted ? 'Sound off.' : 'Sound on.';
      world.state.messageTimer = 2;
    }
    const worldInput = {
      hold: taken.hold,
      pressed: taken.pressed,
      confirm: taken.confirm,
      lean: taken.lean,
      aimDelta: taken.aimDelta,
      spot: taken.spot,
      cycleBait: taken.cycleBait,
      toggleShop: taken.toggleShop,
      shopIndex: world.state.shopOpen ? taken.shopKey : -1,
    };
    for (const click of taken.clicks) {
      if (routeClick(click, worldInput)) {
        worldInput.pressed = false;
        worldInput.confirm = false;
        worldInput.hold = false;
      }
    }
    // The mouse aims the cast: the dotted arc follows the pointer.
    if (taken.mouseAim && (world.state.mode === MODE_AIM || world.state.mode === MODE_CHARGE)) {
      const dx = taken.mouseAim.x - world.rodTip.x;
      const dy = taken.mouseAim.y - world.rodTip.y;
      if (dx > 60) world.state.aimAngle = clamp(Math.atan2(dy, dx), -1.15, -0.18);
    }

    let events = 0;
    let firstStep = true;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      events |= world.step(STEP, firstStep ? worldInput : { ...worldInput, pressed: false, confirm: false, spot: -1, cycleBait: false, toggleShop: false, shopIndex: -1 });
      firstStep = false;
    }
    sound.play(events);
    if (world.dayWorth() > best) { best = world.dayWorth(); saveBest(best); }
    if (world.state.message && world.state.message !== announced) {
      announced = world.state.message;
      status.textContent = announced;
    }
    renderer.draw(world, best);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
