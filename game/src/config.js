// Golden Hour Reel — every tuning number, species, spot, bait and shop price in one place.
// The playfield is a fixed 1280x720 logical lake; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720, waterY: 428, dockY: 468 };
export const STEP = 1 / 60;
export const DAY_SECONDS = 240; // one fishing day, 06:00 to 19:00 on the clock
export const BEST_KEY = 'golden-hour-reel.best-coins';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const PALETTE = {
  ink: '#17242e',
  paper: '#fff7e8',
  muted: '#cfe3e2',
  gold: '#ffc857',
  coral: '#ff7a59',
  teal: '#1d7a78',
  deep: '#0d3b4c',
  panel: 'rgba(13,38,51,0.88)',
  panelEdge: 'rgba(255,247,232,0.35)',
  good: '#7ee08a',
  warn: '#ffd166',
  bad: '#ff5d5d',
};

/** The three places you can cast to. Keys 1/2/3 or click a tab; depth and species differ. */
export const SPOTS = [
  { id: 'shallows', name: 'Sunny Shallows', key: '1', depth: 0.35, blurb: 'warm, quick bites, small fish' },
  { id: 'reeds', name: 'Reed Bed', key: '2', depth: 0.6, blurb: 'pike and perch hide here' },
  { id: 'deep', name: 'Deep Drop', key: '3', depth: 0.92, blurb: 'slow bites, heavy fish' },
];

/** Baits: Q cycles, the shop restocks. Each bait tempts a different crowd. */
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 2, blurb: 'trusty all-rounder' },
  { id: 'shrimp', name: 'River Shrimp', price: 6, blurb: 'perch and trout love it' },
  { id: 'glow', name: 'Glow Lure', price: 14, blurb: 'wakes the deep, rare fish' },
];

/**
 * The lake's fish. weightKg is [lightest, heaviest]; value is coins per kilo, rounded up.
 * spot/bait/time are 0..1 affinities: where, on what, and when each species feeds.
 * fight is how hard it pulls; surge is how often it makes a run you must read.
 */
export const SPECIES = [
  { id: 'dace', name: 'Silver Dace', rarity: 1, weightKg: [0.2, 0.9], coinsPerKg: 9, fight: 0.25, surge: 0.2,
    body: '#c9d6dd', belly: '#f4f8f9', fin: '#8fb3bd', pattern: 'plain', length: 0.8,
    spot: [0.95, 0.55, 0.2], bait: [0.95, 0.6, 0.25], time: [0.8, 0.9, 0.7, 0.8, 0.5] },
  { id: 'perch', name: 'Ember Perch', rarity: 2, weightKg: [0.5, 2.2], coinsPerKg: 16, fight: 0.45, surge: 0.4,
    body: '#f29a3c', belly: '#ffe3ae', fin: '#c75b27', pattern: 'stripes', length: 1.0,
    spot: [0.7, 0.95, 0.35], bait: [0.6, 0.95, 0.4], time: [0.9, 0.8, 0.45, 0.95, 0.6] },
  { id: 'trout', name: 'Copper Trout', rarity: 3, weightKg: [0.8, 3.4], coinsPerKg: 24, fight: 0.65, surge: 0.65,
    body: '#b9704a', belly: '#f6d9b8', fin: '#7c4526', pattern: 'spots', length: 1.2,
    spot: [0.35, 0.6, 0.8], bait: [0.4, 0.95, 0.55], time: [0.95, 0.55, 0.3, 0.9, 0.7] },
  { id: 'pike', name: 'Reed Pike', rarity: 3, weightKg: [1.2, 5.5], coinsPerKg: 22, fight: 0.8, surge: 0.55,
    body: '#5d7d43', belly: '#d9e2b8', fin: '#3d5529', pattern: 'pike', length: 1.55,
    spot: [0.25, 1.0, 0.55], bait: [0.7, 0.5, 0.6], time: [0.7, 0.6, 0.5, 1.0, 0.85] },
  { id: 'catfish', name: 'Moon Catfish', rarity: 4, weightKg: [2.0, 8.5], coinsPerKg: 30, fight: 0.95, surge: 0.35,
    body: '#46536e', belly: '#aeb9cc', fin: '#2e3850', pattern: 'whiskers', length: 1.45,
    spot: [0.15, 0.45, 1.0], bait: [0.55, 0.45, 0.95], time: [0.35, 0.2, 0.15, 0.65, 1.0] },
  { id: 'koi', name: 'Gilded Koi', rarity: 5, weightKg: [1.0, 4.2], coinsPerKg: 85, fight: 0.7, surge: 0.8,
    body: '#f6b73c', belly: '#fff0c2', fin: '#e07b2a', pattern: 'koi', length: 1.25,
    spot: [0.55, 0.5, 0.65], bait: [0.15, 0.35, 1.0], time: [0.5, 0.3, 0.2, 1.0, 0.8] },
];

/** Clock phases of the day; index matches SPECIES.time affinities. */
export const PHASES = [
  { name: 'Dawn', until: 0.18 },
  { name: 'Morning', until: 0.42 },
  { name: 'Midday', until: 0.62 },
  { name: 'Golden hour', until: 0.86 },
  { name: 'Dusk', until: 1.01 },
];

/** Shop rows, in display order. kind: sell | bait | upgrade. */
export const SHOP_ITEMS = [
  { id: 'sell', kind: 'sell', name: 'Sell the whole catch', blurb: 'coins in hand, cooler empty' },
  { id: 'bait-worm', kind: 'bait', bait: 0, name: 'Garden Worms x5', price: 8, blurb: 'trusty all-rounder' },
  { id: 'bait-shrimp', kind: 'bait', bait: 1, name: 'River Shrimp x5', price: 24, blurb: 'perch and trout love it' },
  { id: 'bait-glow', kind: 'bait', bait: 2, name: 'Glow Lures x3', price: 36, blurb: 'wakes the deep, rare fish' },
  { id: 'line', kind: 'upgrade', upgrade: 'line', name: 'Braided Line', prices: [60, 140], blurb: 'tension climbs slower, snaps later' },
  { id: 'reel', kind: 'upgrade', upgrade: 'reel', name: 'Smooth Reel', prices: [55, 130], blurb: 'each crank brings the fish closer' },
  { id: 'cooler', kind: 'upgrade', upgrade: 'cooler', name: 'Iced Cooler', prices: [70, 160], blurb: 'catch sells for +25% per level' },
];

/** Clickable rectangles (logical pixels), shared by the HUD painter and the pointer handler. */
export const UI = {
  spotTabs: SPOTS.map((_, i) => ({ x: 356 + i * 196, y: 668, w: 184, h: 40 })),
  shopButton: { x: 1072, y: 668, w: 184, h: 40 },
  baitButton: { x: 24, y: 668, w: 316, h: 40 },
  shopPanel: { x: 300, y: 92, w: 680, h: 536 },
  shopRows: SHOP_ITEMS.map((_, i) => ({ x: 336, y: 300 + i * 44, w: 608, h: 38 })),
  shopClose: { x: 872, y: 112, w: 72, h: 34 },
};

export function phaseAt(dayFraction) {
  for (let i = 0; i < PHASES.length; i += 1) if (dayFraction < PHASES[i].until) return i;
  return PHASES.length - 1;
}

export function clockLabel(dayFraction) {
  const minutes = 6 * 60 + dayFraction * 13 * 60; // 06:00 -> 19:00
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
