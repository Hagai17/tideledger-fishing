// Tideledger — a fishing day, written down.
//
// Cast far into deep water, watch the float, strike on the bite, and land
// the fish by reading line tension: hold to reel, ease off when it surges.
// Three spots and four bands of the day decide what bites; the tackle shop
// turns coins into reach, strength and richer bait; market orders pin a
// bonus to the board each morning; and the ledger writes every catch down
// so the day ends with an honest answer to "what was it worth?"
//
// This module owns the state, the input and the loop. The rules live in
// cast-and-reel.js, the fish in species-catalog.js, the painting in the
// render-* modules and the reading in hud-panels.js.

import { PHASE, SCENE, freshCastState, releaseCast, resetToIdle, startCharge, stepCast, strikeHook } from './cast-and-reel.js';
import { freshLedger, recordCatch, rollOrders, settleOrders } from './catch-log.js';
import { GEAR_SHELVES, freshGear } from './shop-and-gear.js';
import { DAY_END, DAY_START, SPOTS } from './spots-and-times.js';
import { SPECIES } from './species-catalog.js';
import { drawScene } from './render-scene.js';
import { drawHud } from './hud-panels.js';
import { ensureAudio, sfx } from './audio-synth.js';
import { loadSave, storeSave } from './save-state.js';
import { stageShot } from './shots.js';
import { clamp, makeRng } from './rng.js';

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') ?? 'tideledger';
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function freshState() {
  const rng = makeRng(seed);
  const state = {
    rng,
    time: 0,
    day: 1,
    hour: DAY_START + 0.4,
    coins: 40,
    spotId: 'dock',
    gear: freshGear(),
    ledger: freshLedger(),
    dayEntries: [],
    dayEscaped: 0,
    daySnapped: 0,
    orders: [],
    cast: freshCastState(),
    ambient: [],
    showLedger: true,
    shopOpen: false,
    shopCursor: { shelf: 0, item: 0 },
    shopMessage: '',
    summaryOpen: false,
    titleOpen: true,
    frozen: false,
    noSave: params.has('fresh') || Boolean(shotName),
    holding: false,
  };
  state.orders = rollOrders(rng, state.day);
  spawnAmbient(state);
  return state;
}

/** Background fish drifting through the depths, restocked per spot. */
function spawnAmbient(state) {
  state.ambient = [];
  for (let i = 0; i < 9; i += 1) {
    const species = state.rng.pick(SPECIES);
    state.ambient.push({
      species,
      x: state.rng.range(330, SCENE.width - 60),
      y: SCENE.surfaceY + state.rng.range(34, 128),
      dir: state.rng.chance(0.5) ? 1 : -1,
      speed: state.rng.range(9, 26),
      length: state.rng.range(38, 92),
      phase: state.rng.range(0, 6.28),
      alpha: state.rng.range(0.35, 0.7),
    });
  }
}

function stepAmbient(state, dt) {
  for (const f of state.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(state.time * 0.9 + f.phase) * 6 * dt;
    if (f.x > SCENE.width + 70) { f.x = 300; }
    if (f.x < 290) { f.x = SCENE.width + 60; }
  }
}

const state = freshState();

// Restore a saved game (never for screenshot scenes or ?fresh=1).
if (!state.noSave) {
  const save = loadSave();
  if (save) {
    state.coins = save.coins ?? state.coins;
    state.day = save.day ?? state.day;
    if (save.gear) state.gear = save.gear;
    if (save.ledger) state.ledger = save.ledger;
    state.orders = rollOrders(state.rng, state.day);
  }
}
if (shotName) stageShot(shotName, state);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

/** The one-button verb: charge / strike / reel / dismiss, by phase. */
function pressDown() {
  ensureAudio();
  if (state.titleOpen) { state.titleOpen = false; return; }
  if (state.shopOpen || state.summaryOpen) return;
  const phase = state.cast.phase;
  if (phase === PHASE.IDLE) startCharge(state);
  else if (phase === PHASE.BITE) {
    if (strikeHook(state, sfx)) announce('Hooked! Keep tension in the green.');
  } else if (phase === PHASE.CAUGHT || phase === PHASE.LOST) {
    resetToIdle(state);
    startCharge(state);
  }
  state.holding = true;
}

function pressUp() {
  state.holding = false;
  if (state.cast.phase === PHASE.CHARGING) {
    releaseCast(state, sfx);
    announce('Cast away. Watch the float.');
  }
}

function switchSpot(spotId) {
  if (state.spotId === spotId) return;
  if (![PHASE.IDLE, PHASE.CAUGHT, PHASE.LOST].includes(state.cast.phase)) return;
  state.spotId = spotId;
  state.hour += 0.25; // walking to another spot takes a quarter hour
  resetToIdle(state);
  spawnAmbient(state);
  const spot = SPOTS.find((s) => s.id === spotId);
  state.cast.message = `${spot.name} — ${spot.note}`;
  state.cast.messageTimer = 3;
  checkDayEnd();
}

function checkDayEnd() {
  if (state.hour >= DAY_END && !state.summaryOpen) {
    state.hour = DAY_END;
    state.dayEscaped = state.ledger.escaped - (state.dayStartEscaped ?? 0);
    state.daySnapped = state.ledger.snapped - (state.dayStartSnapped ?? 0);
    state.summaryOpen = true;
    sfx.dayEnd();
    announce(`Day ${state.day} over. ${state.dayEntries.length} fish caught.`);
  }
}

function nextDay() {
  state.day += 1;
  state.hour = DAY_START + 0.4;
  state.dayEntries = [];
  state.dayStartEscaped = state.ledger.escaped;
  state.dayStartSnapped = state.ledger.snapped;
  state.orders = rollOrders(state.rng, state.day);
  state.summaryOpen = false;
  resetToIdle(state);
  spawnAmbient(state);
  state.cast.message = `Day ${state.day} — new orders on the board. Tight lines!`;
  state.cast.messageTimer = 3.4;
  storeSave(state);
}

function shopMove(dshelf, ditem) {
  const cursor = state.shopCursor;
  cursor.shelf = clamp(cursor.shelf + dshelf, 0, GEAR_SHELVES.length - 1);
  const items = GEAR_SHELVES[cursor.shelf].items;
  cursor.item = clamp(cursor.item + ditem, 0, items.length - 1);
  sfx.nibble();
}

function shopConfirm() {
  const shelf = GEAR_SHELVES[state.shopCursor.shelf];
  const item = shelf.items[state.shopCursor.item];
  const owned = state.gear.owned[shelf.id][state.shopCursor.item];
  if (!owned) {
    if (state.coins < item.price) {
      state.shopMessage = `Not enough coins for ${item.name} (${item.price}c). Catch more fish!`;
      sfx.denied();
      return;
    }
    state.coins -= item.price;
    state.gear.owned[shelf.id][state.shopCursor.item] = true;
    state.shopMessage = `Bought the ${item.name}!`;
    sfx.buy();
  } else {
    state.shopMessage = `${item.name} equipped.`;
    sfx.coin();
  }
  state.gear.equipped[shelf.id] = state.shopCursor.item;
  storeSave(state);
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const code = event.code;
  if (code === 'Space') { event.preventDefault(); pressDown(); return; }
  ensureAudio();
  if (state.titleOpen && (code === 'Enter' || code === 'KeyH')) { state.titleOpen = false; return; }
  if (state.summaryOpen) {
    if (code === 'Enter' || code === 'Space') nextDay();
    return;
  }
  if (state.shopOpen) {
    if (code === 'ArrowUp' || code === 'KeyW') shopMove(-1, 0);
    else if (code === 'ArrowDown' || code === 'KeyS') shopMove(1, 0);
    else if (code === 'ArrowLeft' || code === 'KeyA') shopMove(0, -1);
    else if (code === 'ArrowRight' || code === 'KeyD') shopMove(0, 1);
    else if (code === 'Enter') shopConfirm();
    else if (code === 'KeyB' || code === 'Escape') { state.shopOpen = false; storeSave(state); }
    return;
  }
  if (code === 'Digit1') switchSpot('dock');
  else if (code === 'Digit2') switchSpot('reeds');
  else if (code === 'Digit3') switchSpot('deep');
  else if (code === 'KeyB') { state.shopOpen = true; state.shopMessage = ''; }
  else if (code === 'KeyL') state.showLedger = !state.showLedger;
  else if (code === 'KeyH') state.titleOpen = true;
  else if (code === 'KeyN') { state.hour = DAY_END; checkDayEnd(); }
  else if (code === 'Enter' && state.cast.phase === PHASE.CAUGHT) resetToIdle(state);
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') pressUp();
});
canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  if (state.summaryOpen) { nextDay(); return; }
  pressDown();
});
window.addEventListener('pointerup', () => pressUp());

/** Fit the 1280×480 scene into the window, letterboxed, crisp. */
function resize() {
  const scale = Math.min(window.innerWidth / SCENE.width, window.innerHeight / SCENE.height);
  canvas.width = Math.round(SCENE.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(SCENE.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(SCENE.width * scale)}px`;
  canvas.style.height = `${Math.round(SCENE.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function render() {
  const sx = canvas.width / SCENE.width;
  const sy = canvas.height / SCENE.height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  drawScene(ctx, state);
  drawHud(ctx, state);
}

let last = performance.now();
let announcedCatch = null;
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!state.frozen && !state.titleOpen && !state.shopOpen && !state.summaryOpen) {
    state.time += dt;
    stepAmbient(state, dt);
    const before = state.cast.phase;
    stepCast(state, dt, { holding: state.holding }, { sfx, recordCatch, settleOrders });
    if (before !== PHASE.CAUGHT && state.cast.phase === PHASE.CAUGHT && state.cast.lastCatch !== announcedCatch) {
      announcedCatch = state.cast.lastCatch;
      const c = state.cast.lastCatch;
      announce(`Caught a ${c.species.name}, ${c.kg.toFixed(2)} kilograms, worth ${c.coins} coins.`);
      storeSave(state);
    }
    if (state.cast.phase === PHASE.IDLE || state.cast.phase === PHASE.CAUGHT || state.cast.phase === PHASE.LOST) {
      checkDayEnd();
    }
  } else if (!state.frozen) {
    state.time += dt; // scenery keeps breathing behind panels
    stepAmbient(state, dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for play-testing and curious consoles.
window.tideledger = { state, pressDown, pressUp, switchSpot, nextDay, PHASE };
announce('Tideledger. Hold space to charge a cast, release to throw.');
