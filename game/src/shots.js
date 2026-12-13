// The four screenshot scenes behind ?shot=cover|shop|dusk|summary. Each one
// stages a real moment of the game with a fixed seed and a frozen clock —
// same seed, same frame, every run:
//
//   cover   — dawn at the dock, an ember trout hooked and leaping, line taut,
//             tension needle in the green, ledger showing the morning so far
//   shop    — the tackle shop open over a midday lake, ledger beside it
//   dusk    — deep channel at dusk, bobber out, moonfish shadow circling in
//   summary — the day ledger closing: totals, best fish, orders settled
//
// Staging writes the same state the live game uses; nothing here is a mock
// image, it is the game's own renderer at a chosen instant.

import { PHASE, SCENE, splash } from './cast-and-reel.js';
import { recordCatch } from './catch-log.js';
import { speciesById } from './species-catalog.js';

function seedLedger(state, catches) {
  for (const [speciesId, kg, coins, trophy, hour] of catches) {
    const entry = { speciesId, kg, coins, trophy, hour, spotId: state.spotId };
    recordCatch(state.ledger, entry);
    state.dayEntries.push(entry);
  }
}

function stageCover(state) {
  state.spotId = 'dock';
  state.hour = 6.7; // dawn
  state.day = 3;
  state.coins = 486;
  state.gear.owned.rod[1] = true; state.gear.equipped.rod = 1;
  state.gear.owned.bait[1] = true; state.gear.equipped.bait = 1;
  seedLedger(state, [
    ['perch', 0.62, 14, false, 5.9],
    ['minnow', 0.21, 3, false, 6.1],
    ['koi', 1.84, 221, false, 6.3],
    ['perch', 0.78, 17, false, 6.5],
  ]);
  state.orders = [
    { speciesId: 'perch', count: 2, bonus: 24, done: true, day: 3 },
    { speciesId: 'koi', count: 1, bonus: 162, done: true, day: 3 },
    { speciesId: 'trout', count: 2, bonus: 112, done: false, day: 3 },
  ];
  const c = state.cast;
  const trout = speciesById('trout');
  c.phase = PHASE.REELING;
  c.bobber = { x: 742, y: SCENE.surfaceY, vx: 0, vy: 0 };
  c.biter = { species: trout, kg: 1.92, x: 668, y: SCENE.surfaceY + 18, dir: -1, phase: 1.2, circling: 0 };
  c.fight = {
    tension: 0.58, stamina: 0.38, distance: 0.52,
    surgeTimer: 2.4, surging: 0, surgeWarn: 0,
    fray: 0.08, slack: 0, pull: 0.95, rodFlex: 0.85, lineStrength: 1,
    fishX: 668, fishY: SCENE.surfaceY + 18, leap: 0.62, creakTimer: 9,
  };
  c.message = 'Hooked! Keep tension in the green!';
  c.messageTimer = 3;
  splash(state, 668, 1.7);
  splash(state, 742, 0.7);
}

function stageShop(state) {
  state.spotId = 'reeds';
  state.hour = 11.4; // late morning
  state.day = 4;
  state.coins = 612;
  state.gear.owned.rod[1] = true; state.gear.equipped.rod = 1;
  state.gear.owned.line[1] = true; state.gear.equipped.line = 1;
  state.gear.owned.bait[1] = true; state.gear.equipped.bait = 1;
  seedLedger(state, [
    ['dace', 0.44, 8, false, 7.2],
    ['pike', 2.61, 104, false, 8.0],
    ['trout', 1.47, 68, false, 9.3],
    ['perch', 0.81, 18, false, 10.1],
    ['pike', 3.12, 125, true, 10.8],
  ]);
  state.orders = [
    { speciesId: 'pike', count: 2, bonus: 151, done: true, day: 4 },
    { speciesId: 'dace', count: 3, bonus: 21, done: false, day: 4 },
    { speciesId: 'koi', count: 1, bonus: 162, done: false, day: 4 },
  ];
  state.shopOpen = true;
  state.shopCursor = { shelf: 0, item: 2 }; // Cedar Pro highlighted
  state.shopMessage = 'A trophy pike pays for better tackle.';
}

function stageDusk(state) {
  state.spotId = 'deep';
  state.hour = 19.1; // dusk sliding into night
  state.day = 5;
  state.coins = 940;
  state.gear.owned.rod[2] = true; state.gear.equipped.rod = 2;
  state.gear.owned.bait[2] = true; state.gear.equipped.bait = 2;
  seedLedger(state, [
    ['catfish', 3.84, 131, false, 17.6],
    ['bream', 1.22, 20, false, 18.2],
    ['sturgeon', 6.47, 550, false, 18.7],
  ]);
  state.orders = [
    { speciesId: 'catfish', count: 2, bonus: 190, done: false, day: 5 },
    { speciesId: 'sturgeon', count: 1, bonus: 380, done: true, day: 5 },
    { speciesId: 'moonfish', count: 1, bonus: 210, done: false, day: 5 },
  ];
  const c = state.cast;
  const moon = speciesById('moonfish');
  c.phase = PHASE.BITE;
  c.biteWindow = 0.8;
  c.bobber = { x: 836, y: SCENE.surfaceY, vx: 0, vy: 0 };
  c.biter = { species: moon, kg: 1.36, x: 806, y: SCENE.surfaceY + 46, dir: 1, phase: 2.4, circling: 0 };
  c.message = 'BITE! Strike now!';
  c.messageTimer = 2;
  splash(state, 836, 1.25);
  c.ripples.push({ x: 836, r: 34, alpha: 0.55 }, { x: 836, r: 58, alpha: 0.35 });
}

function stageSummary(state) {
  state.spotId = 'dock';
  state.hour = 20.6; // night, lantern lit
  state.day = 6;
  state.coins = 1738;
  state.gear.owned.rod[2] = true; state.gear.equipped.rod = 2;
  state.gear.owned.bait[2] = true; state.gear.equipped.bait = 2;
  seedLedger(state, [
    ['perch', 0.71, 16, false, 6.2],
    ['koi', 2.05, 246, false, 6.8],
    ['trout', 1.83, 84, false, 8.4],
    ['pike', 2.94, 118, false, 10.2],
    ['catfish', 4.41, 150, false, 18.1],
    ['golden', 2.87, 918, false, 6.4],
    ['moonfish', 1.12, 157, false, 19.8],
  ]);
  state.orders = [
    { speciesId: 'koi', count: 1, bonus: 162, done: true, day: 6 },
    { speciesId: 'trout', count: 2, bonus: 112, done: false, day: 6 },
    { speciesId: 'moonfish', count: 1, bonus: 210, done: true, day: 6 },
  ];
  state.dayEscaped = 2;
  state.daySnapped = 1;
  state.summaryOpen = true;
}

const STAGERS = { cover: stageCover, shop: stageShop, dusk: stageDusk, summary: stageSummary };

/** Stage a named screenshot scene onto a fresh state. Returns true if known. */
export function stageShot(name, state) {
  const stage = STAGERS[name];
  if (!stage) return false;
  state.titleOpen = false;
  state.showLedger = true;
  state.noSave = true;
  state.frozen = true;      // main renders one frame at state.time and stops
  state.time = 12.34;       // a fixed animation instant for every scene
  stage(state);
  return true;
}
