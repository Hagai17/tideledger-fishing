// The cast, the wait, the bite and the fight — the heart of Tideledger.
//
// Casting is a held charge: hold to bend the rod, release to throw; power
// and rod reach decide how deep the bobber lands, and deep water meets
// heavier fish. Then the wait: a shadow circles the bobber, nibbles tease,
// and the real bite dips the float with a splash and a "!". Hook inside the
// window or lose it.
//
// The fight is a tension-reading game, not a mashing game. Hold to reel:
// tension climbs. Release: it falls. Keep the needle in the green band and
// the fish tires and comes closer; pin it in the red and the line frays
// toward a snap; let it go slack and the hook shakes free. Fish surge —
// telegraphed by a tail-flash and a rising creak — and a good player eases
// off before the surge peaks. Rod flex softens every climb; line strength
// buys time in the red.

import { biteTable, catchValue } from './species-catalog.js';
import { timeBand } from './spots-and-times.js';
import { equippedBait, equippedLine, equippedRod } from './shop-and-gear.js';
import { clamp, lerp } from './rng.js';

export const SCENE = {
  width: 1280, height: 480,
  surfaceY: 302,          // waterline
  dockEndX: 252,          // where the planks stop
  anglerX: 196, anglerY: 268,
  rodTip: { x: 318, y: 196 },
  castNearX: 430, castFarX: 1190,
  floorY: 462,
};

export const PHASE = {
  IDLE: 'idle', CHARGING: 'charging', CASTING: 'casting', WAITING: 'waiting',
  BITE: 'bite', REELING: 'reeling', CAUGHT: 'caught', LOST: 'lost',
};

/** Tension bands the HUD paints: slack / sweet / strain / danger. */
export const TENSION_BANDS = { slackBelow: 0.14, sweetLo: 0.34, sweetHi: 0.74, dangerAbove: 0.88 };

export function freshCastState() {
  return {
    phase: PHASE.IDLE,
    power: 0, powerDir: 1,
    bobber: { x: SCENE.rodTip.x, y: SCENE.rodTip.y, vx: 0, vy: 0 },
    castDepth: 0,            // 0 near shore … 1 deepest reachable
    waitTimer: 0, nibbleTimer: 0, biteWindow: 0,
    biter: null,             // {species, kg, x, y, dir, phase}
    fight: null,             // tension model, see startFight
    message: '', messageTimer: 0,
    particles: [], ripples: [],
    lastCatch: null,         // {species, kg, coins, trophy, isBest, orderBonus}
    lostReason: '',
  };
}

function say(state, text, seconds = 2.6) {
  state.cast.message = text;
  state.cast.messageTimer = seconds;
}

/** Splash particles + an expanding ripple ring at (x, surface). */
export function splash(state, x, strength = 1) {
  const c = state.cast;
  c.ripples.push({ x, r: 4, alpha: 0.75 * strength });
  const n = Math.round(10 * strength);
  for (let i = 0; i < n; i += 1) {
    c.particles.push({
      x: x + state.rng.range(-6, 6), y: SCENE.surfaceY - 2,
      vx: state.rng.range(-55, 55) * strength, vy: state.rng.range(-150, -50) * strength,
      life: state.rng.range(0.35, 0.7), size: state.rng.range(1.6, 3.4),
    });
  }
}

/** Begin charging a cast (rod bends, power sweeps up and down). */
export function startCharge(state) {
  if (state.cast.phase !== PHASE.IDLE) return false;
  state.cast.phase = PHASE.CHARGING;
  state.cast.power = 0;
  state.cast.powerDir = 1;
  return true;
}

/** Release the charge: the bobber flies on a parabola to its landing spot. */
export function releaseCast(state, sfx) {
  const c = state.cast;
  if (c.phase !== PHASE.CHARGING) return false;
  const rod = equippedRod(state.gear);
  const reach = rod.reach;
  const targetX = lerp(SCENE.castNearX, lerp(SCENE.castNearX, SCENE.castFarX, reach), c.power);
  c.castDepth = clamp((targetX - SCENE.castNearX) / (SCENE.castFarX - SCENE.castNearX), 0, 1);
  c.bobber = { x: SCENE.rodTip.x, y: SCENE.rodTip.y, vx: 0, vy: 0, fromX: SCENE.rodTip.x, fromY: SCENE.rodTip.y, toX: targetX, t: 0, dur: 0.55 + c.power * 0.45 };
  c.phase = PHASE.CASTING;
  state.hour += 0.04; // a cast spends a few minutes
  sfx.cast();
  return true;
}

/** The bobber has landed: roll who is down there and start the wait. */
function landBobber(state, sfx) {
  const c = state.cast;
  c.bobber.y = SCENE.surfaceY;
  splash(state, c.bobber.x, 0.8);
  sfx.plip();
  const table = biteTable({
    spotId: state.spotId, timeBand: timeBand(state.hour),
    baitTier: equippedBait(state.gear).tier, castDepth: c.castDepth,
  });
  const species = state.rng.weighted(table);
  // Weight skews small; a long cast and rich bait skew it back up.
  const skew = Math.pow(state.rng.next(), 1.5 - c.castDepth * 0.5);
  const kg = lerp(species.kg[0], species.kg[1], skew);
  c.biter = {
    species, kg,
    x: c.bobber.x + state.rng.range(140, 260) * (state.rng.chance(0.5) ? 1 : -1),
    y: SCENE.surfaceY + 46 + state.rng.range(0, 60),
    dir: 1, phase: state.rng.range(0, 6.28), circling: 0,
  };
  c.biter.dir = c.biter.x < c.bobber.x ? 1 : -1;
  c.waitTimer = state.rng.range(2.2, 5.5) / (1 + equippedBait(state.gear).tier * 0.25);
  c.nibbleTimer = state.rng.range(0.9, 1.8);
  c.phase = PHASE.WAITING;
  say(state, 'The float settles… watch the water.', 2.2);
}

/** The bite: float dips, splash, "!". Hook inside the window. */
function triggerBite(state, sfx) {
  const c = state.cast;
  c.phase = PHASE.BITE;
  c.biteWindow = 0.85;
  splash(state, c.bobber.x, 1.1);
  sfx.bite();
  say(state, 'BITE! Strike now!', 1.2);
}

/** Player strikes during the bite window: the fight begins. */
export function strikeHook(state, sfx) {
  const c = state.cast;
  if (c.phase !== PHASE.BITE) return false;
  const rod = equippedRod(state.gear);
  const line = equippedLine(state.gear);
  const weightRatio = c.biter.kg / c.biter.species.kg[1];
  c.fight = {
    tension: 0.45,
    stamina: 1,
    distance: 1,                       // 1 = at the bobber, 0 = in the net
    surgeTimer: state.rng.range(1.6, 2.8),
    surging: 0,                        // seconds of surge left
    surgeWarn: 0,                      // telegraph before a surge
    fray: 0,                           // 0..1, line about to snap
    slack: 0,                          // 0..1, hook about to shake free
    pull: c.biter.species.fight * (0.7 + weightRatio * 0.6),
    rodFlex: rod.flex, lineStrength: line.strength,
    fishX: c.bobber.x, fishY: c.biter.y, leap: 0,
    creakTimer: 0,
  };
  c.phase = PHASE.REELING;
  splash(state, c.bobber.x, 1.6);
  sfx.hook(); sfx.splash(true);
  say(state, `Hooked! Something ${c.biter.kg > 2 ? 'heavy' : 'lively'} — keep tension in the green!`, 2.8);
  return true;
}

function loseFish(state, reason, sfx) {
  const c = state.cast;
  c.phase = PHASE.LOST;
  c.lostReason = reason;
  c.fight = null;
  if (reason === 'snap') { state.ledger.snapped += 1; sfx.snap(); say(state, 'SNAP! The line gave way…', 3); }
  else { state.ledger.escaped += 1; sfx.escape(); say(state, 'It shook the hook and slipped away…', 3); }
  splash(state, c.bobber.x, 1.2);
  state.hour += 0.05;
}

function landFish(state, sfx, recordCatchFn, settleOrdersFn) {
  const c = state.cast;
  const { species, kg } = c.biter;
  const { coins, trophy } = catchValue(species, kg);
  const entry = { speciesId: species.id, kg, coins, trophy, hour: state.hour, spotId: state.spotId };
  const isBest = recordCatchFn(state.ledger, entry);
  state.dayEntries.push(entry);
  const orderBonus = settleOrdersFn(state.orders, state.dayEntries);
  state.coins += coins + orderBonus;
  c.lastCatch = { species, kg, coins, trophy, isBest, orderBonus };
  c.phase = PHASE.CAUGHT;
  c.fight = null;
  state.hour += 0.08;
  splash(state, SCENE.dockEndX + 40, 1.8);
  sfx.catchFish(species.rarity === 'rare' || species.rarity === 'legendary');
  if (orderBonus > 0) sfx.coin();
  say(state, `${species.name} — ${kg.toFixed(2)} kg, worth ${coins} coins!`, 3.4);
}

/**
 * Advance the cast/fight one tick. input: {holding} — space or mouse held.
 * hooks: {sfx, recordCatch, settleOrders} injected to keep modules acyclic.
 */
export function stepCast(state, dt, input, hooks) {
  const c = state.cast;
  const { sfx } = hooks;
  if (c.messageTimer > 0) c.messageTimer -= dt;

  // Particles and ripples always settle.
  for (const p of c.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  c.particles = c.particles.filter((p) => p.life > 0 && p.y < SCENE.surfaceY + 6);
  for (const r of c.ripples) { r.r += 46 * dt; r.alpha -= dt * 0.55; }
  c.ripples = c.ripples.filter((r) => r.alpha > 0);

  switch (c.phase) {
    case PHASE.CHARGING: {
      c.power += c.powerDir * dt * 0.85;
      if (c.power >= 1) { c.power = 1; c.powerDir = -1; }
      if (c.power <= 0) { c.power = 0; c.powerDir = 1; }
      break;
    }
    case PHASE.CASTING: {
      const b = c.bobber;
      b.t += dt / b.dur;
      const t = Math.min(1, b.t);
      b.x = lerp(b.fromX, b.toX, t);
      b.y = lerp(b.fromY, SCENE.surfaceY, t) - Math.sin(Math.PI * t) * (90 + c.power * 70);
      if (t >= 1) landBobber(state, sfx);
      break;
    }
    case PHASE.WAITING: {
      const b = c.biter;
      // The shadow circles in toward the bobber, closer as the bite nears.
      b.circling += dt;
      const urgency = 1 - clamp(c.waitTimer / 5, 0, 1);
      const orbit = lerp(120, 26, urgency);
      const targetX = c.bobber.x + Math.sin(b.circling * 0.9) * orbit;
      const targetY = SCENE.surfaceY + lerp(64, 30, urgency) + Math.sin(b.circling * 1.7) * 8;
      b.dir = targetX >= b.x ? 1 : -1;
      b.x = lerp(b.x, targetX, dt * 1.6);
      b.y = lerp(b.y, targetY, dt * 1.6);
      c.nibbleTimer -= dt;
      if (c.nibbleTimer <= 0 && c.waitTimer > 0.7) {
        c.nibbleTimer = state.rng.range(0.8, 1.9);
        c.ripples.push({ x: c.bobber.x + state.rng.range(-14, 14), r: 3, alpha: 0.5 });
        sfx.nibble();
        say(state, 'A nibble… not yet.', 1.1);
      }
      c.waitTimer -= dt;
      if (c.waitTimer <= 0) triggerBite(state, sfx);
      break;
    }
    case PHASE.BITE: {
      c.biteWindow -= dt;
      c.biter.x = lerp(c.biter.x, c.bobber.x, dt * 6);
      c.biter.y = lerp(c.biter.y, SCENE.surfaceY + 22, dt * 6);
      if (c.biteWindow <= 0) {
        c.phase = PHASE.LOST;
        c.lostReason = 'missed';
        state.ledger.escaped += 1;
        say(state, 'Too slow — the float pops back up, empty.', 2.6);
        sfx.escape();
      }
      break;
    }
    case PHASE.REELING: {
      const f = c.fight;
      // Surge cycle: warn (tail-flash), surge, rest.
      f.surgeTimer -= dt;
      if (f.surging > 0) f.surging -= dt;
      else if (f.surgeWarn > 0) {
        f.surgeWarn -= dt;
        if (f.surgeWarn <= 0) { f.surging = state.rng.range(0.7, 1.2); splash(state, f.fishX, 0.9); }
      } else if (f.surgeTimer <= 0) {
        f.surgeWarn = 0.55;
        f.surgeTimer = state.rng.range(2.0, 3.4) / (0.6 + f.pull * 0.5);
        say(state, 'It is gathering for a surge — ease off!', 1.4);
      }
      // Tension: reeling climbs, releasing falls, surges yank.
      const climb = (input.holding ? 0.62 : -0.55) * f.rodFlex;
      const yank = f.surging > 0 ? 0.5 * f.pull : 0;
      const drift = 0.05 * f.pull; // a strong fish always pulls a little
      f.tension = clamp(f.tension + (climb + yank + drift) * dt, 0, 1);

      const inSweet = f.tension >= TENSION_BANDS.sweetLo && f.tension <= TENSION_BANDS.sweetHi;
      if (inSweet) {
        f.stamina = clamp(f.stamina - dt * (0.16 + (input.holding ? 0.1 : 0)), 0, 1);
        f.distance = clamp(f.distance - dt * (0.10 + (1 - f.stamina) * 0.14) * (input.holding ? 1.25 : 0.6), 0, 1);
        f.fray = clamp(f.fray - dt * 0.5, 0, 1);
        f.slack = clamp(f.slack - dt * 0.8, 0, 1);
      } else if (f.tension > TENSION_BANDS.dangerAbove) {
        f.fray += dt * (0.55 / f.lineStrength) * (0.7 + f.pull * 0.5);
        f.slack = clamp(f.slack - dt, 0, 1);
        if (f.fray >= 1) { loseFish(state, 'snap', sfx); break; }
      } else if (f.tension < TENSION_BANDS.slackBelow) {
        f.slack += dt * 0.5;
        f.fray = clamp(f.fray - dt * 0.5, 0, 1);
        if (f.slack >= 1) { loseFish(state, 'escape', sfx); break; }
      } else {
        f.fray = clamp(f.fray - dt * 0.35, 0, 1);
        f.slack = clamp(f.slack - dt * 0.6, 0, 1);
        if (input.holding) f.distance = clamp(f.distance - dt * 0.045, 0, 1);
      }
      // Fish position: from bobber toward the dock, fighting side to side.
      const homeX = SCENE.dockEndX + 56;
      f.fishX = lerp(homeX, c.bobber.x, f.distance) + Math.sin(state.time * 2.3) * 16 * f.distance;
      const depth = lerp(26, 78, f.distance) + Math.sin(state.time * 1.4) * 12;
      f.fishY = SCENE.surfaceY + depth * (0.45 + f.stamina * 0.55);
      if (f.stamina < 0.35 && state.rng.chance(dt * 0.5)) f.leap = 1;
      if (f.leap > 0) f.leap = Math.max(0, f.leap - dt * 1.6);
      c.biter.x = f.fishX; c.biter.y = f.fishY;
      c.biter.dir = -1;
      f.creakTimer -= dt;
      if (f.creakTimer <= 0) { f.creakTimer = 0.24; sfx.creak(f.tension); }
      if (f.distance <= 0.01 || (f.stamina <= 0 && f.distance < 0.25)) {
        landFish(state, sfx, hooks.recordCatch, hooks.settleOrders);
      }
      break;
    }
    default:
      break;
  }
}

/** Back to idle after a catch/loss banner (also resets the bobber to the rod). */
export function resetToIdle(state) {
  const c = state.cast;
  c.phase = PHASE.IDLE;
  c.biter = null;
  c.fight = null;
  c.power = 0;
  c.bobber = { x: SCENE.rodTip.x, y: SCENE.rodTip.y, vx: 0, vy: 0 };
}
