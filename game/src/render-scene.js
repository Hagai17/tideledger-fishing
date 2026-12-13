// Painting the lake: gradient sky with sun or moon, layered hills, a wooden
// dock with a lantern, reeds, and a cross-section of water so the fish below
// the surface are part of the scene — shadows drifting in the depths, light
// rays, weed beds, and the bobber's ripples on top. Palette follows the spot
// and the hour, so dawn at the dock and midnight in the deep channel are
// visibly different places.

import { SCENE, PHASE } from './cast-and-reel.js';
import { SKY, orbPosition, spotById, timeBand } from './spots-and-times.js';
import { drawFish, fishLength } from './render-fish.js';
import { drawAngler } from './render-angler.js';
import { clamp, lerp } from './rng.js';

const { width: W, height: H, surfaceY } = SCENE;

/** Deterministic pseudo-random from an integer (scenery never flickers). */
function hash01(n) {
  let x = Math.imul(n ^ (n >>> 16), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function drawSky(ctx, state) {
  const band = timeBand(state.hour);
  const sky = SKY[band];
  const grad = ctx.createLinearGradient(0, 0, 0, surfaceY);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, surfaceY);

  if (sky.stars > 0) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i += 1) {
      const sx = hash01(i * 7 + 1) * W;
      const sy = hash01(i * 13 + 2) * (surfaceY - 90);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.5 + i));
      ctx.globalAlpha = sky.stars * tw * 0.9;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon with a halo, plus its reflection path on the water later.
  const orb = orbPosition(state.hour, W, surfaceY);
  const halo = ctx.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, 90);
  halo.addColorStop(0, band === 'night' ? 'rgba(220,230,255,0.5)' : 'rgba(255,214,140,0.65)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sky.orb;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, band === 'night' ? 17 : 24, 0, Math.PI * 2); ctx.fill();
  if (band === 'night') { // crescent shadow + craters
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(orb.x + 9, orb.y - 5, 14, 0, Math.PI * 2); ctx.fill();
  }

  // Drifting clouds (soft ellipses), tinted by the hour.
  ctx.fillStyle = band === 'night' ? 'rgba(30,42,78,0.8)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((hash01(i * 31 + 5) * (W + 300) + state.time * (4 + i)) % (W + 300)) - 150;
    const cy = 34 + hash01(i * 17 + 3) * 92;
    const s = 0.7 + hash01(i * 7) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * s, cy + 5 * s, 34 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 36 * s, cy + 4 * s, 38 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return { band, sky, orb };
}

function hillPath(ctx, baseY, amp, seed, phase) {
  ctx.beginPath();
  ctx.moveTo(0, surfaceY);
  for (let x = 0; x <= W; x += 16) {
    const y = baseY
      - Math.sin(x * 0.004 + phase) * amp
      - Math.sin(x * 0.011 + phase * 2.7) * amp * 0.45
      - hash01(seed + Math.floor(x / 16)) * 6;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, surfaceY);
  ctx.closePath();
}

function drawHills(ctx, state, band) {
  const spot = spotById(state.spotId);
  const dim = band === 'night' ? 0.45 : band === 'dusk' ? 0.75 : 1;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = shade(spot.hillFar, dim);
  hillPath(ctx, surfaceY - 66, 44, 11, state.spotId.length * 1.3);
  ctx.fill();
  ctx.fillStyle = shade(spot.hillNear, dim);
  hillPath(ctx, surfaceY - 26, 30, 47, state.spotId.length * 2.9 + 2);
  ctx.fill();
  // Pine silhouettes on the near hill.
  ctx.fillStyle = shade('#2d5a3d', dim);
  for (let i = 0; i < 26; i += 1) {
    const x = 300 + hash01(i * 19 + state.spotId.length) * (W - 330);
    const y = surfaceY - 30 - Math.sin(x * 0.004 + state.spotId.length * 2.9 + 2) * 30
      - Math.sin(x * 0.011 + (state.spotId.length * 2.9 + 2) * 2.7) * 13.5;
    const s = 0.7 + hash01(i * 23) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y - 30 * s);
    ctx.lineTo(x - 9 * s, y);
    ctx.lineTo(x + 9 * s, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 1.5 * s, y, 3 * s, 6 * s);
  }
  ctx.restore();
}

/** Multiply a #rrggbb colour's brightness. */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}

function drawWater(ctx, state, band, orb) {
  const spot = spotById(state.spotId);
  const dim = band === 'night' ? 0.55 : band === 'dusk' ? 0.82 : 1;
  const grad = ctx.createLinearGradient(0, surfaceY, 0, H);
  grad.addColorStop(0, shade(spot.water[0], dim));
  grad.addColorStop(0.45, shade(spot.water[1], dim));
  grad.addColorStop(1, shade(spot.water[2], dim));
  ctx.fillStyle = grad;
  ctx.fillRect(0, surfaceY, W, H - surfaceY);

  // Light rays slanting down from the surface.
  if (band !== 'night') {
    ctx.save();
    ctx.globalAlpha = band === 'day' ? 0.10 : 0.14;
    ctx.fillStyle = '#fff6d8';
    for (let i = 0; i < 5; i += 1) {
      const x = 360 + i * 190 + Math.sin(state.time * 0.24 + i * 2) * 22;
      ctx.beginPath();
      ctx.moveTo(x, surfaceY);
      ctx.lineTo(x + 46, surfaceY);
      ctx.lineTo(x + 130, H);
      ctx.lineTo(x + 40, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun/moon glitter path.
  ctx.save();
  ctx.fillStyle = band === 'night' ? 'rgba(220,230,255,0.5)' : 'rgba(255,230,160,0.55)';
  for (let i = 0; i < 42; i += 1) {
    const yy = surfaceY + 4 + hash01(i * 29) * 66;
    const spread = 14 + (yy - surfaceY) * 0.55;
    const xx = orb.x + (hash01(i * 37 + Math.floor(state.time * 2)) - 0.5) * 2 * spread;
    ctx.globalAlpha = 0.25 + hash01(i * 41) * 0.5;
    ctx.fillRect(xx, yy, 9 + hash01(i * 43) * 16, 2);
  }
  ctx.restore();

  // Sandy floor, rocks and weed beds.
  ctx.fillStyle = shade('#8a7a52', dim);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 32) ctx.lineTo(x, H - 14 - hash01(x / 32 + 3) * 10);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade('#5d6b73', dim);
  for (let i = 0; i < 9; i += 1) {
    const x = 330 + hash01(i * 53 + state.spotId.length * 7) * (W - 380);
    const s = 12 + hash01(i * 59) * 26;
    ctx.beginPath();
    ctx.ellipse(x, H - 12, s, s * 0.45, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = shade('#2e7d5b', dim);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i += 1) {
    const x = 300 + hash01(i * 61 + state.spotId.length * 3) * (W - 340);
    const hgt = 26 + hash01(i * 67) * 52;
    const sway = Math.sin(state.time * 1.1 + i * 1.3) * 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 12);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 12 - hgt * 0.6, x + sway, H - 12 - hgt);
    ctx.stroke();
  }
}

function drawSurface(ctx, state) {
  // Wavy bright waterline + sparkle dashes.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = surfaceY + Math.sin(x * 0.045 + state.time * 2.2) * 1.7;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const x = (hash01(i * 71) * W + state.time * (9 + i % 5)) % W;
    const y = surfaceY + 8 + hash01(i * 73) * 30;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16 + hash01(i * 79) * 22, y); ctx.stroke();
  }
  // Ripples from the bobber and splashes.
  for (const r of state.cast.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${clamp(r.alpha, 0, 1)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, surfaceY + 2, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawReeds(ctx, state, band) {
  const spot = spotById(state.spotId);
  const dim = band === 'night' ? 0.5 : band === 'dusk' ? 0.8 : 1;
  const count = Math.round(spot.reedDensity * 46);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const zone = i % 3;
    const x = zone === 0 ? 286 + hash01(i * 83) * 90
      : zone === 1 ? 1010 + hash01(i * 83) * 240
        : 620 + hash01(i * 83) * 150;
    const hgt = 52 + hash01(i * 89) * 66;
    const sway = Math.sin(state.time * 1.2 + i * 0.9) * 5;
    ctx.strokeStyle = shade(i % 4 === 0 ? '#3f7d44' : '#55883f', dim);
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, surfaceY + 16);
    ctx.quadraticCurveTo(x + sway * 0.3, surfaceY - hgt * 0.55, x + sway, surfaceY - hgt);
    ctx.stroke();
    if (i % 5 === 0) { // cattail head
      ctx.fillStyle = shade('#7d4a2d', dim);
      ctx.beginPath();
      ctx.ellipse(x + sway, surfaceY - hgt + 8, 3.6, 11, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Lily pads near the reeds.
  ctx.fillStyle = shade('#3e8e5a', dim);
  for (let i = 0; i < 7; i += 1) {
    const x = 330 + hash01(i * 97 + state.spotId.length) * 760;
    const y = surfaceY + 3 + Math.sin(state.time * 1.6 + i * 2) * 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y, 17 + hash01(i * 101) * 10, 4.6, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y);
    ctx.fill();
    if (i % 3 === 0) {
      ctx.fillStyle = '#ffb7c9';
      ctx.beginPath(); ctx.arc(x + 6, y - 4, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade('#3e8e5a', dim);
    }
  }
}

function drawDock(ctx, state, band) {
  const dim = band === 'night' ? 0.6 : band === 'dusk' ? 0.85 : 1;
  const y = SCENE.anglerY;
  // Posts down into the water.
  ctx.fillStyle = shade('#5d4630', dim);
  for (const px of [36, 128, 222]) ctx.fillRect(px, y, 13, H - y - 8);
  // Planks.
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = shade(i % 2 ? '#9a7350' : '#8a6544', dim);
    ctx.fillRect(8 + i * 28, y - 3, 26, 13);
  }
  ctx.fillStyle = shade('#6d4c2f', dim);
  ctx.fillRect(4, y + 10, SCENE.dockEndX, 7);
  // Lantern post at the dock end — lit at dawn, dusk and night.
  const lx = SCENE.dockEndX - 12;
  ctx.fillStyle = shade('#4a3826', dim);
  ctx.fillRect(lx, y - 108, 7, 108);
  ctx.fillRect(lx - 4, y - 116, 15, 8);
  const lit = band !== 'day';
  if (lit) {
    const glow = ctx.createRadialGradient(lx + 3, y - 96, 2, lx + 3, y - 96, 74);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx + 3, y - 96, 74, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffd166' : '#cfd8dc';
  ctx.fillRect(lx - 2, y - 108, 11, 16);
  ctx.strokeStyle = shade('#4a3826', dim);
  ctx.lineWidth = 2;
  ctx.strokeRect(lx - 2, y - 108, 11, 16);
  // A bucket and a coiled rope.
  ctx.fillStyle = shade('#607d8b', dim);
  ctx.beginPath();
  ctx.moveTo(52, y - 22); ctx.lineTo(84, y - 22); ctx.lineTo(80, y - 2); ctx.lineTo(56, y - 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade('#b09a72', dim);
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(112, y - 4, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(112, y - 7, 12, 4, 0, 0, Math.PI * 2); ctx.stroke();
}

/** Ambient fish drifting in the depths (state.ambient, updated in main). */
function drawAmbientFish(ctx, state) {
  for (const f of state.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.length, f.dir,
      state.time * 6 + f.phase, { silhouette: true, alpha: f.alpha });
  }
}

/** The line from rod tip to bobber/fish, sagging slack or pulled taut. */
function drawLineAndBobber(ctx, state, tip) {
  const c = state.cast;
  if (c.phase === PHASE.IDLE || c.phase === PHASE.CHARGING) {
    // Short line dangling from the tip with the bobber.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 8, tip.y + 30, tip.x + 4, tip.y + 52);
    ctx.stroke();
    drawBobber(ctx, tip.x + 4, tip.y + 56, state.time);
    return;
  }
  const fighting = c.phase === PHASE.REELING && c.fight;
  const leapLift = fighting ? Math.sin(clamp(c.fight.leap, 0, 1) * Math.PI) * 64 : 0;
  const endX = fighting ? c.fight.fishX - 34 : c.bobber.x;
  const endY = fighting ? Math.min(c.fight.fishY - leapLift, surfaceY + 6) : c.bobber.y;
  const tension = fighting ? c.fight.tension : 0.25;
  const sag = lerp(46, 3, tension);
  const midX = (tip.x + endX) / 2;
  const midY = Math.max(tip.y, endY) + sag - Math.abs(endX - tip.x) * 0.05;
  ctx.strokeStyle = fighting && tension > 0.88 ? '#ff6b5e'
    : fighting && tension >= 0.34 && tension <= 0.74 ? 'rgba(190,255,210,0.95)'
      : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = fighting ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();

  if (!fighting && c.phase !== PHASE.CAUGHT) {
    const dip = c.phase === PHASE.BITE ? 9 : Math.sin(state.time * 2.6) * 2.2;
    drawBobber(ctx, c.bobber.x, c.bobber.y + dip, state.time);
    if (c.phase === PHASE.BITE) {
      // The bite reads in a still frame: big "!", splash rings, dipping float.
      ctx.save();
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#7a1f12';
      ctx.strokeText('!', c.bobber.x, surfaceY - 44);
      ctx.fillStyle = '#ffd166';
      ctx.fillText('!', c.bobber.x, surfaceY - 44);
      ctx.restore();
    }
  }
}

function drawBobber(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 2.6) * 0.12);
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.fillRect(-1.2, -15, 2.4, 8);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -16, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** The fish on the line (or circling the bobber), fully coloured. */
function drawBiter(ctx, state) {
  const c = state.cast;
  if (!c.biter) return;
  if (c.phase === PHASE.CAUGHT || c.phase === PHASE.LOST) return;
  const f = c.fight;
  const leap = f ? Math.sin(clamp(f.leap, 0, 1) * Math.PI) : 0;
  const y = c.biter.y - leap * 64;
  const wagSpeed = c.phase === PHASE.REELING ? 15 : 7;
  drawFish(ctx, c.biter.species, c.biter.x, y,
    fishLength(c.biter.species, c.biter.kg), c.biter.dir,
    state.time * wagSpeed + c.biter.phase, { leap });
  if (f && f.surgeWarn > 0) {
    // Surge telegraph: a flashing warning over the fish.
    ctx.save();
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#7a1f12';
    const label = 'SURGE!';
    ctx.strokeText(label, c.biter.x, Math.min(y, surfaceY) - 34);
    ctx.fillStyle = '#ffb35c';
    ctx.fillText(label, c.biter.x, Math.min(y, surfaceY) - 34);
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  ctx.fillStyle = 'rgba(230,248,255,0.92)';
  for (const p of state.cast.particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rising bubbles from the depths.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 16; i += 1) {
    const x = 340 + hash01(i * 103) * (W - 400);
    const rise = (state.time * (14 + hash01(i * 107) * 18) + hash01(i * 109) * 160) % 150;
    const y = H - 24 - rise;
    if (y < surfaceY + 8) continue;
    ctx.beginPath();
    ctx.arc(x + Math.sin(state.time * 2 + i) * 3, y, 1.8 + hash01(i * 113) * 2.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Paint the whole scene (HUD panels are drawn separately, on top). */
export function drawScene(ctx, state) {
  const { band, sky, orb } = drawSky(ctx, state);
  drawHills(ctx, state, band);
  drawWater(ctx, state, band, orb);
  drawAmbientFish(ctx, state);
  drawBiter(ctx, state);
  drawReeds(ctx, state, band);
  drawSurface(ctx, state);
  drawDock(ctx, state, band);
  const tip = drawAngler(ctx, state);
  drawLineAndBobber(ctx, state, tip);
  drawParticles(ctx, state);
  if (sky.tint !== 'rgba(255,255,255,0)') {
    ctx.fillStyle = sky.tint;
    ctx.fillRect(0, 0, W, H);
  }
}
