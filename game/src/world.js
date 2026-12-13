// The fishing rules and state, with no drawing in it: casting with a charged throw, the
// wait through nibbles to a bite you must answer, the reeling fight where a surging fish
// must be read rather than mashed, the counted catch, the day log, and the shop that
// turns fish into coins and coins into bait and better gear. step() advances one fixed
// tick from the player's input and returns event flags for sound and announcements.
import { BAITS, DAY_SECONDS, FIELD, SHOP_ITEMS, SPECIES, SPOTS, phaseAt } from './config.js';
import { clamp, range } from './random.js';

export const EVENT_CAST = 1;
export const EVENT_SPLASH = 2;
export const EVENT_NIBBLE = 4;
export const EVENT_BITE = 8;
export const EVENT_HOOK = 16;
export const EVENT_CATCH = 32;
export const EVENT_ESCAPE = 64;
export const EVENT_SNAP = 128;
export const EVENT_COIN = 256;
export const EVENT_DAY_END = 512;

export const MODE_AIM = 'aim'; // choosing spot and bait, ready to cast
export const MODE_CHARGE = 'charge'; // holding: cast power climbs
export const MODE_FLYING = 'flying'; // bobber in the air
export const MODE_WAIT = 'wait'; // bobber fishing: nibbles, then a bite
export const MODE_BITE = 'bite'; // the bite window: press now or lose it
export const MODE_REEL = 'reel'; // fish on: read its surges, mind the tension
export const MODE_CAUGHT = 'caught'; // catch card up, counted in the log
export const MODE_LOST = 'lost'; // escaped or snapped, brief message
export const MODE_DAY_END = 'dayend';

const ROD_TIP = { x: 318, y: 330 };
const BITE_WINDOW = 0.95; // seconds to answer a bite
const SNAP_GRACE = 0.45; // seconds pinned at full tension before the line goes
// Where each spot fishes best, matching the reeds painted in the scene: landing the
// bobber near the mark means bigger fish and a shorter wait, so aim and charge matter.
const SPOT_MARK_X = [520, 800, 1110];
const PERFECT_STRIKE_SECONDS = 0.35; // answer the bite this fast for a perfect strike

export function createWorld(random) {
  const state = {
    mode: MODE_AIM,
    time: 0,
    day: 1,
    dayTime: 0, // seconds into the day
    coins: 30,
    spot: 1,
    bait: 0,
    baitStock: [12, 3, 0],
    upgrades: { line: 0, reel: 0, cooler: 0 },
    aimAngle: -0.62, // radians above horizontal
    charge: 0,
    chargeDir: 1,
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, landed: false },
    waitTimer: 0,
    castAccuracy: 0.5, // 0 = far off the spot's mark, 1 = dead on it
    nibblesLeft: 0,
    nibbleTimer: 0,
    biteTimer: 0,
    pendingFish: null, // the fish that will bite: chosen by spot, bait and hour
    hooked: null, // { species, weightKg, value, x, y, dir, distance, surge, surgeTimer, restTimer }
    tension: 0,
    snapTimer: 0,
    slackTimer: 0,
    lean: 0,
    catchLog: [], // every counted catch: { species, weightKg, value }
    cooler: [], // unsold fish, same shape
    lastCatch: null,
    message: '',
    messageTimer: 0,
    shopOpen: false,
    paused: false,
    ripples: [],
    splashes: [],
    ambientFish: [],
    soldToday: 0,
    dayWorthAtEnd: 0,
    streak: 0, // catches in a row; from the third, each pays a growing bonus
  };

  function spawnAmbient() {
    state.ambientFish.length = 0;
    for (let i = 0; i < 9; i += 1) {
      const species = SPECIES[Math.floor(random() * SPECIES.length)];
      state.ambientFish.push({
        species,
        x: range(random, 380, 1220),
        y: range(random, FIELD.waterY + 55, FIELD.height - 70),
        dir: random() < 0.5 ? -1 : 1,
        speed: range(random, 14, 38),
        phase: random() * Math.PI * 2,
        size: range(random, 34, 62) * species.length,
      });
    }
  }

  function resetDay() {
    state.dayTime = 0;
    state.mode = MODE_AIM;
    state.catchLog = [];
    state.cooler = [];
    state.soldToday = 0;
    state.streak = 0;
    state.lastCatch = null;
    state.hooked = null;
    state.pendingFish = null;
    state.tension = 0;
    state.shopOpen = false;
    state.message = `Day ${state.day} — the lake is waking up.`;
    state.messageTimer = 3;
    spawnAmbient();
  }

  function dayFraction() {
    return clamp(state.dayTime / DAY_SECONDS, 0, 1);
  }

  function coolerValue() {
    return state.cooler.reduce((sum, fish) => sum + fish.value, 0);
  }

  /** What the day is worth so far: coins already banked from sales plus the cooler. */
  function dayWorth() {
    return state.soldToday + coolerValue();
  }

  function sellMultiplier() {
    return 1 + 0.25 * state.upgrades.cooler;
  }

  /** Pick who bites: spot, bait and hour affinities weight every species. */
  function chooseFish() {
    const phase = phaseAt(dayFraction());
    let total = 0;
    const weights = SPECIES.map((species) => {
      const w = species.spot[state.spot] * species.bait[state.bait] * species.time[phase]
        * (species.rarity >= 4 ? 0.16 : species.rarity === 3 ? 0.55 : 1);
      total += w;
      return w;
    });
    let roll = random() * total;
    let species = SPECIES[0];
    for (let i = 0; i < SPECIES.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) { species = SPECIES[i]; break; }
    }
    // Weight skews small; deep water and a cast dead on the mark skew it back up.
    const skew = Math.pow(random(),
      1.6 - SPOTS[state.spot].depth * 0.7 - state.castAccuracy * 0.35);
    const weightKg = species.weightKg[0] + skew * (species.weightKg[1] - species.weightKg[0]);
    const value = Math.max(2, Math.round(weightKg * species.coinsPerKg * sellMultiplier()));
    return { species, weightKg, value };
  }

  function addRipple(x, y, big) {
    state.ripples.push({ x, y, r: big ? 8 : 4, alpha: 0.75, big: !!big });
    if (state.ripples.length > 40) state.ripples.shift();
  }

  function addSplash(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      state.splashes.push({
        x, y, vx: range(random, -90, 90), vy: range(random, -190, -60), life: range(random, 0.3, 0.6),
      });
    }
    if (state.splashes.length > 160) state.splashes.splice(0, state.splashes.length - 160);
  }

  function startCast() {
    if (state.baitStock[state.bait] <= 0) {
      state.message = `Out of ${BAITS[state.bait].name} — open the shop (Tab) or press Q.`;
      state.messageTimer = 3;
      state.mode = MODE_AIM;
      return 0;
    }
    state.baitStock[state.bait] -= 1;
    const power = 380 + state.charge * 620;
    state.bobber.x = ROD_TIP.x;
    state.bobber.y = ROD_TIP.y;
    state.bobber.vx = Math.cos(state.aimAngle) * power;
    state.bobber.vy = Math.sin(state.aimAngle) * power;
    state.bobber.landed = false;
    state.mode = MODE_FLYING;
    state.charge = 0;
    return EVENT_CAST;
  }

  function landBobber() {
    state.bobber.landed = true;
    state.bobber.y = FIELD.waterY + 6;
    state.mode = MODE_WAIT;
    state.castAccuracy = clamp(1 - Math.abs(state.bobber.x - SPOT_MARK_X[state.spot]) / 340, 0, 1);
    state.pendingFish = chooseFish();
    // Better bait, the right hour and an accurate cast shorten the wait; deep water
    // takes its time, and a cast far off the mark fishes poorly until it settles.
    const phase = phaseAt(dayFraction());
    const appetite = state.pendingFish.species.time[phase] * state.pendingFish.species.bait[state.bait];
    state.waitTimer = range(random, 2.2, 5.5) * (1.35 - appetite * 0.55)
      * (0.8 + SPOTS[state.spot].depth * 0.5) * (1.18 - state.castAccuracy * 0.36);
    state.nibblesLeft = 1 + Math.floor(random() * 3);
    state.nibbleTimer = state.waitTimer * range(random, 0.35, 0.6);
    addRipple(state.bobber.x, FIELD.waterY + 8, true);
    addSplash(state.bobber.x, FIELD.waterY + 4, 14);
    const castWord = state.castAccuracy >= 0.8 ? 'Dead on the mark!'
      : state.castAccuracy >= 0.45 ? 'A fair cast.' : 'Off the mark — thinner water here.';
    state.message = `${castWord} Fishing the ${SPOTS[state.spot].name} with a ${BAITS[state.bait].name}…`;
    state.messageTimer = 2.5;
    return EVENT_SPLASH;
  }

  function hookFish() {
    const fish = state.pendingFish;
    state.pendingFish = null;
    // A strike inside the first slice of the bite window catches the fish off guard:
    // it starts closer, calmer, and a clean hookset makes it worth 15% more.
    const perfect = state.biteTimer >= BITE_WINDOW - PERFECT_STRIKE_SECONDS;
    state.hooked = {
      ...fish,
      value: perfect ? Math.round(fish.value * 1.15) : fish.value,
      perfect,
      x: state.bobber.x,
      y: FIELD.waterY + 60 + SPOTS[state.spot].depth * 130,
      dir: random() < 0.5 ? -1 : 1,
      distance: perfect ? 0.85 : 1, // 1 = far out, 0 = at the dock
      surge: 0, // -1 resting, 0 cruising, 1 surging
      surgeTimer: range(random, 0.8, 1.6) + (perfect ? 0.6 : 0),
      flash: 0,
    };
    state.tension = perfect ? 0.15 : 0.25;
    state.snapTimer = 0;
    state.slackTimer = 0;
    state.mode = MODE_REEL;
    state.message = perfect
      ? `Perfect strike! A ${fish.species.name}, caught off guard (+15% value) — reel it in!`
      : `Hooked! A ${fish.species.name} — hold to reel, ease off its surges!`;
    state.messageTimer = 3;
    addSplash(state.hooked.x, FIELD.waterY + 4, 22);
    return EVENT_HOOK;
  }

  function landCatch() {
    const fish = state.hooked;
    state.streak += 1;
    // A hot hand pays: the third catch in a row earns +10%, growing 10 points a
    // catch to a +50% cap. Any escape, snap, spook or missed bite cools it off.
    const streakBonus = state.streak >= 3
      ? Math.round(fish.value * Math.min(0.5, 0.1 * (state.streak - 2))) : 0;
    const entry = {
      species: fish.species, weightKg: fish.weightKg,
      value: fish.value + streakBonus, perfect: !!fish.perfect, streakBonus,
    };
    state.catchLog.push(entry);
    state.cooler.push(entry);
    state.lastCatch = entry;
    state.hooked = null;
    state.tension = 0;
    state.mode = MODE_CAUGHT;
    addSplash(360, FIELD.waterY + 2, 30);
    state.message = `Catch #${state.catchLog.length} counted: ${fish.species.name}, ${fish.weightKg.toFixed(1)} kg, worth ${entry.value} coins.`
      + (streakBonus > 0 ? ` Streak ×${state.streak} bonus +${streakBonus}!` : '');
    state.messageTimer = 5;
    return EVENT_CATCH;
  }

  function loseFish(reason, event) {
    state.hooked = null;
    state.pendingFish = null;
    state.streak = 0;
    state.tension = 0;
    state.mode = MODE_LOST;
    state.message = reason;
    state.messageTimer = 3.2;
    return event;
  }

  /** Buy or sell one shop row by index. Returns event flags; refusal explains itself. */
  function shopAction(index) {
    const item = SHOP_ITEMS[index];
    if (!item) return 0;
    if (item.kind === 'sell') {
      const total = coolerValue();
      if (total <= 0) { state.message = 'The cooler is empty — catch something first.'; state.messageTimer = 3; return 0; }
      state.coins += total;
      state.soldToday += total;
      state.cooler = [];
      state.message = `Sold the catch for ${total} coins.`;
      state.messageTimer = 3;
      return EVENT_COIN;
    }
    if (item.kind === 'bait') {
      if (state.coins < item.price) { state.message = `Not enough coins for ${item.name}.`; state.messageTimer = 3; return 0; }
      state.coins -= item.price;
      state.baitStock[item.bait] += item.bait === 2 ? 3 : 5;
      state.message = `Bought ${item.name}. Stock: ${state.baitStock[item.bait]}.`;
      state.messageTimer = 3;
      return EVENT_COIN;
    }
    const level = state.upgrades[item.upgrade];
    if (level >= item.prices.length) { state.message = `${item.name} is already top grade.`; state.messageTimer = 3; return 0; }
    const price = item.prices[level];
    if (state.coins < price) { state.message = `Not enough coins for ${item.name} (${price}).`; state.messageTimer = 3; return 0; }
    state.coins -= price;
    state.upgrades[item.upgrade] += 1;
    state.message = `${item.name} upgraded to level ${level + 1}.`;
    state.messageTimer = 3;
    return EVENT_COIN;
  }

  function updateAmbient(dt) {
    for (const fish of state.ambientFish) {
      fish.phase += dt * 6;
      // Curious fish drift toward a landed bobber; the rest patrol the lake.
      const curious = state.mode === MODE_WAIT && Math.abs(fish.x - state.bobber.x) < 260;
      const targetX = curious ? state.bobber.x + Math.sin(fish.phase * 0.4) * 46 : fish.x + fish.dir * fish.speed * dt;
      fish.x += clamp(targetX - fish.x, -46 * dt, 46 * dt);
      if (fish.x < 370) fish.dir = 1;
      if (fish.x > 1230) fish.dir = -1;
      fish.y += Math.sin(fish.phase * 0.7) * 7 * dt;
      fish.y = clamp(fish.y, FIELD.waterY + 42, FIELD.height - 56);
    }
    for (const ripple of state.ripples) { ripple.r += dt * (ripple.big ? 46 : 28); ripple.alpha -= dt * 0.55; }
    state.ripples = state.ripples.filter((r) => r.alpha > 0);
    for (const drop of state.splashes) {
      drop.life -= dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vy += 620 * dt;
    }
    state.splashes = state.splashes.filter((d) => d.life > 0);
  }

  function updateReel(dt, input) {
    const fish = state.hooked;
    const strength = fish.species.fight * (0.55 + fish.weightKg / fish.species.weightKg[1] * 0.7);
    // The fish cycles rest -> cruise -> surge. A surge is telegraphed by its run
    // direction: lean the rod against it (arrow keys) and let go of the reel.
    fish.surgeTimer -= dt;
    if (fish.surgeTimer <= 0) {
      const roll = random();
      if (fish.surge === 1) { fish.surge = -1; fish.surgeTimer = range(random, 0.9, 1.7); }
      else if (roll < fish.species.surge * 0.62) {
        fish.surge = 1;
        fish.dir = random() < 0.5 ? -1 : 1;
        fish.surgeTimer = range(random, 0.7, 1.25);
      } else { fish.surge = 0; fish.surgeTimer = range(random, 0.7, 1.4); }
    }
    const pull = fish.surge === 1 ? 1 : fish.surge === 0 ? 0.42 : 0.12;
    const leanHelp = input.lean === -fish.dir ? 0.35 : input.lean === fish.dir ? -0.2 : 0;
    const lineFactor = 1 - state.upgrades.line * 0.18;
    if (input.hold) {
      // Reeling gains line, fastest while the fish rests; tension climbs with its pull.
      const gain = (0.16 + state.upgrades.reel * 0.045) * (fish.surge === -1 ? 1.5 : fish.surge === 1 ? 0.35 : 1);
      fish.distance -= gain * dt;
      state.tension += (0.34 + pull * strength * 0.85 - leanHelp) * lineFactor * dt;
      state.slackTimer = 0;
    } else {
      state.tension -= (0.85 - pull * 0.3) * dt;
      fish.distance += (fish.surge === 1 ? 0.055 * strength : 0.012) * dt; // a surge takes line back
      state.slackTimer += dt;
      if (state.slackTimer > 4.5 && fish.distance > 0.35) {
        return loseFish(`Too much slack — the ${fish.species.name} shook the hook and is gone.`, EVENT_ESCAPE);
      }
    }
    state.tension = clamp(state.tension, 0, 1);
    fish.distance = clamp(fish.distance, 0, 1.08);
    if (state.tension >= 1) {
      state.snapTimer += dt;
      if (state.snapTimer > SNAP_GRACE + state.upgrades.line * 0.12) {
        return loseFish(`Snap! The line parted under the ${fish.species.name}. Ease off during surges.`, EVENT_SNAP);
      }
    } else state.snapTimer = Math.max(0, state.snapTimer - dt * 2);
    if (fish.distance >= 1.08) {
      return loseFish(`The ${fish.species.name} ran to the far reeds and tore free.`, EVENT_ESCAPE);
    }
    // Where the fish shows in the water: far and deep at first, near and shallow at the end.
    const farX = 1080;
    fish.x = 395 + fish.distance * (farX - 395) + Math.sin(state.time * 2.1) * 16 * pull;
    fish.y = FIELD.waterY + 46 + fish.distance * (60 + SPOTS[state.spot].depth * 120)
      + Math.sin(state.time * 3.3) * 9;
    if (fish.surge === 1 && random() < dt * 7) addSplash(fish.x, FIELD.waterY + 4, 5);
    if (fish.distance <= 0.02) return landCatch();
    return 0;
  }

  /**
   * One fixed tick. input: { hold, pressed, lean (-1/0/1), aimDelta, spot (-1 = none),
   * cycleBait, toggleShop, shopIndex (-1 = none), confirm }.
   */
  function step(dt, input) {
    let events = 0;
    if (state.paused) return 0;
    state.time += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    updateAmbient(dt);

    if (input.toggleShop && state.mode !== MODE_REEL && state.mode !== MODE_DAY_END) {
      state.shopOpen = !state.shopOpen;
    }
    if (state.shopOpen) {
      if (input.shopIndex >= 0) events |= shopAction(input.shopIndex);
      return events; // the day clock waits while you haggle
    }

    if (state.mode !== MODE_DAY_END) {
      state.dayTime += dt;
      if (state.dayTime >= DAY_SECONDS && state.mode !== MODE_REEL && state.mode !== MODE_CAUGHT) {
        state.mode = MODE_DAY_END;
        state.dayWorthAtEnd = dayWorth();
        events |= EVENT_DAY_END;
        return events;
      }
    }

    if (input.spot >= 0 && (state.mode === MODE_AIM || state.mode === MODE_WAIT)) {
      state.spot = input.spot;
      state.message = `${SPOTS[state.spot].name}: ${SPOTS[state.spot].blurb}.`;
      state.messageTimer = 2.5;
      if (state.mode === MODE_WAIT) { state.mode = MODE_AIM; state.pendingFish = null; }
    }
    if (input.cycleBait && state.mode === MODE_AIM) {
      state.bait = (state.bait + 1) % BAITS.length;
      state.message = `Bait: ${BAITS[state.bait].name} (stock ${state.baitStock[state.bait]}) — ${BAITS[state.bait].blurb}.`;
      state.messageTimer = 2.5;
    }
    state.lean = input.lean;

    switch (state.mode) {
      case MODE_AIM:
        state.aimAngle = clamp(state.aimAngle + input.aimDelta, -1.15, -0.18);
        if (input.pressed) { state.mode = MODE_CHARGE; state.charge = 0; state.chargeDir = 1; }
        break;
      case MODE_CHARGE:
        state.aimAngle = clamp(state.aimAngle + input.aimDelta, -1.15, -0.18);
        state.charge += state.chargeDir * dt * 0.85;
        if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
        if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
        if (!input.hold) events |= startCast();
        break;
      case MODE_FLYING: {
        const bobber = state.bobber;
        bobber.vy += 780 * dt;
        bobber.x += bobber.vx * dt;
        bobber.y += bobber.vy * dt;
        if (bobber.y >= FIELD.waterY + 4 && bobber.vy > 0) {
          bobber.x = clamp(bobber.x, 400, 1215);
          events |= landBobber();
        }
        break;
      }
      case MODE_WAIT:
        state.waitTimer -= dt;
        state.nibbleTimer -= dt;
        if (state.nibbleTimer <= 0 && state.nibblesLeft > 0) {
          state.nibblesLeft -= 1;
          state.nibbleTimer = range(random, 0.7, 1.4);
          addRipple(state.bobber.x, FIELD.waterY + 8, false);
          state.message = 'Nibble… wait for the real bite.';
          state.messageTimer = 1.4;
          events |= EVENT_NIBBLE;
        }
        if (input.pressed) {
          // Striking at a nibble spooks the fish and costs the bait.
          state.mode = MODE_LOST;
          state.message = 'Too soon! You struck at a nibble and spooked it.';
          state.messageTimer = 2.6;
          state.pendingFish = null;
          state.streak = 0;
          events |= EVENT_ESCAPE;
        } else if (state.waitTimer <= 0) {
          state.mode = MODE_BITE;
          state.biteTimer = BITE_WINDOW;
          addRipple(state.bobber.x, FIELD.waterY + 8, true);
          addSplash(state.bobber.x, FIELD.waterY + 4, 10);
          state.message = 'BITE! Press SPACE or click NOW!';
          state.messageTimer = BITE_WINDOW;
          events |= EVENT_BITE;
        }
        break;
      case MODE_BITE:
        state.biteTimer -= dt;
        if (input.pressed) events |= hookFish();
        else if (state.biteTimer <= 0) {
          state.mode = MODE_LOST;
          state.message = 'Too late — it took the bait and left.';
          state.messageTimer = 2.6;
          state.pendingFish = null;
          state.streak = 0;
          events |= EVENT_ESCAPE;
        }
        break;
      case MODE_REEL:
        events |= updateReel(dt, input);
        break;
      case MODE_CAUGHT:
      case MODE_LOST:
        if (input.confirm || state.messageTimer <= -1.2) {
          state.mode = MODE_AIM;
          state.message = '';
        }
        break;
      case MODE_DAY_END:
        if (input.confirm) {
          // Unsold fish still sell at dusk, at the day's price.
          state.coins += coolerValue();
          state.soldToday += coolerValue();
          state.cooler = [];
          state.day += 1;
          resetDay();
        }
        break;
      default:
        break;
    }
    return events;
  }

  resetDay();
  state.message = 'Hold SPACE or the mouse to charge a cast, release to throw.';
  state.messageTimer = 6;

  return {
    state,
    step,
    shopAction,
    dayFraction,
    coolerValue,
    dayWorth,
    rodTip: ROD_TIP,
  };
}
