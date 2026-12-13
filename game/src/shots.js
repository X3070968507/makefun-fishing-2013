// Screenshot scenes behind ?shot=cover|cast|catch|shop (with &seed=N). Each stages a
// real moment of the game through the world's own state — a hooked fish mid-fight at
// golden hour, a bobber fishing the reed bed, a counted catch card, and the day log +
// shop — so the screenshots are honest renders of the game's own code.
import { DAY_SECONDS, FIELD, SPECIES } from './config.js';
import { MODE_CAUGHT, MODE_REEL, MODE_WAIT } from './world.js';

function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

/** A believable morning's work already in the log and cooler. */
function seedCatchLog(state) {
  const entries = [
    { species: speciesById('perch'), weightKg: 1.84, value: 29 },
    { species: speciesById('dace'), weightKg: 0.62, value: 6 },
    { species: speciesById('trout'), weightKg: 2.41, value: 58 },
    { species: speciesById('pike'), weightKg: 3.96, value: 87 },
    { species: speciesById('perch'), weightKg: 1.27, value: 20 },
    { species: speciesById('koi'), weightKg: 2.18, value: 185 },
    { species: speciesById('dace'), weightKg: 0.48, value: 4 },
  ];
  state.catchLog = entries;
  state.cooler = entries.slice(3);
  state.soldToday = 93;
  state.coins = 148;
  state.baitStock = [7, 5, 2];
  state.upgrades = { line: 1, reel: 1, cooler: 0 };
}

export function stageShot(name, world) {
  const state = world.state;
  state.time = 42.5;
  state.message = '';
  state.messageTimer = 0;
  seedCatchLog(state);

  if (name === 'cast') {
    state.dayTime = DAY_SECONDS * 0.3; // morning
    state.spot = 1;
    state.bait = 1;
    state.mode = MODE_WAIT;
    state.bobber.x = 812;
    state.bobber.y = FIELD.waterY + 6;
    state.bobber.landed = true;
    state.message = 'Nibble… wait for the real bite.';
    state.messageTimer = 5;
    state.ripples = [
      { x: 812, y: FIELD.waterY + 10, r: 30, alpha: 0.65, big: true },
      { x: 812, y: FIELD.waterY + 10, r: 16, alpha: 0.8, big: false },
    ];
  } else if (name === 'catch') {
    state.dayTime = DAY_SECONDS * 0.74; // golden hour
    state.spot = 2;
    state.bait = 2;
    state.mode = MODE_CAUGHT;
    state.lastCatch = state.catchLog[5]; // the Gilded Koi
    state.message = '';
  } else if (name === 'shop') {
    state.dayTime = DAY_SECONDS * 0.8;
    state.spot = 1;
    state.bait = 1;
    state.shopOpen = true;
    state.message = '';
    state.messageTimer = 0;
  } else {
    // cover: golden hour, a Reed Pike surging on the line, tension in the yellow.
    state.dayTime = DAY_SECONDS * 0.76;
    state.spot = 1;
    state.bait = 1;
    state.mode = MODE_REEL;
    state.tension = 0.66;
    state.lean = 1;
    state.hooked = {
      species: speciesById('pike'),
      weightKg: 4.62,
      value: 102,
      x: 928,
      y: FIELD.waterY + 84,
      dir: -1,
      distance: 0.62,
      surge: 1,
      surgeTimer: 0.8,
      flash: 0,
    };
    state.splashes = Array.from({ length: 26 }, (_, i) => ({
      x: 928 + ((i * 53) % 130) - 65,
      y: FIELD.waterY - ((i * 29) % 46),
      vx: 0, vy: 0, life: 0.5,
    }));
    state.ripples = [
      { x: 928, y: FIELD.waterY + 10, r: 54, alpha: 0.6, big: true },
      { x: 928, y: FIELD.waterY + 10, r: 30, alpha: 0.8, big: true },
    ];
    state.message = 'Hooked! A Reed Pike — hold to reel, ease off its surges!';
    state.messageTimer = 5;
  }
}
