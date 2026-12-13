// Everything the player reads: the top bar (day, clock, coins, catch count,
// spot tabs), the ledger panel on the right (today's catches, what the day
// is worth, market orders), the tension meter during a fight, the cast
// power arc, catch banners, the tackle shop and the end-of-day summary.
// Panels stay out of the middle of the water and text is sized to survive
// being shrunk into a contact-sheet cell.

import { PHASE, SCENE, TENSION_BANDS } from './cast-and-reel.js';
import { BAND_LABEL, SPOTS, clockLabel, spotById, timeBand } from './spots-and-times.js';
import { GEAR_SHELVES, equippedBait, equippedLine, equippedRod } from './shop-and-gear.js';
import { heaviestCatch, orderLabel, speciesCompletion } from './catch-log.js';
import { rarityOf, speciesById } from './species-catalog.js';
import { drawFish, fishLength } from './render-fish.js';
import { clamp } from './rng.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
const PANEL = 'rgba(10,32,48,0.88)';
const PANEL_EDGE = 'rgba(159,216,201,0.55)';
const INK = '#eaf6f2';
const DIM = '#a8c8c0';
const GOLD = '#ffd166';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(8,26,40,0.92)';
  ctx.fillRect(0, 0, SCENE.width, 48);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 48, SCENE.width, 2.5);
  text(ctx, 'TIDELEDGER', 16, 32, 24, GOLD, 'left', 900);
  text(ctx, `Day ${state.day}`, 196, 32, 19);
  const band = timeBand(state.hour);
  text(ctx, `${clockLabel(state.hour)} · ${BAND_LABEL[band]}`, 268, 32, 19, band === 'night' ? '#bcd2ff' : INK);
  // Day progress sun-arc.
  const t = clamp((state.hour - 5.5) / 16, 0, 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(452, 34, 20, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = band === 'night' ? '#e8eeff' : GOLD;
  ctx.beginPath();
  ctx.arc(452 - Math.cos(Math.PI * t) * 20, 34 - Math.sin(Math.PI * t) * 20, 5, 0, Math.PI * 2);
  ctx.fill();
  // Spot tabs.
  SPOTS.forEach((spot, i) => {
    const x = 500 + i * 148;
    const active = state.spotId === spot.id;
    ctx.beginPath();
    ctx.roundRect(x, 8, 140, 32, 8);
    ctx.fillStyle = active ? '#1b7f79' : 'rgba(255,255,255,0.10)';
    ctx.fill();
    if (active) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.stroke(); }
    text(ctx, `${spot.key} ${spot.name}`, x + 70, 30, 16.5, active ? '#ffffff' : DIM, 'center');
  });
  // Coins and counted catch.
  text(ctx, `🪙 ${state.coins}`, 1246, 32, 21, GOLD, 'right', 900);
  text(ctx, `🐟 ${state.dayEntries.length} today`, 1108, 32, 18, INK, 'right');
}

/** The ledger: today's entries, the day's worth, orders, gear line. */
export function drawLedgerPanel(ctx, state) {
  if (!state.showLedger) return;
  const x = 1002, y = 58, w = 266, h = 388;
  panel(ctx, x, y, w, h);
  text(ctx, '📖 CATCH LEDGER', x + 14, y + 28, 18, GOLD, 'left', 900);
  const dayCoins = state.dayEntries.reduce((s, e) => s + e.coins, 0);
  const dayKg = state.dayEntries.reduce((s, e) => s + e.kg, 0);
  text(ctx, `Today: ${state.dayEntries.length} fish · ${dayKg.toFixed(1)} kg · ${dayCoins}c`, x + 14, y + 52, 15.5);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath(); ctx.moveTo(x + 12, y + 62); ctx.lineTo(x + w - 12, y + 62); ctx.stroke();

  const rows = state.dayEntries.slice(-6).reverse();
  if (rows.length === 0) {
    text(ctx, 'No catches yet today.', x + 14, y + 88, 15, DIM);
    text(ctx, 'Hold SPACE to cast!', x + 14, y + 110, 15, DIM);
  }
  rows.forEach((e, i) => {
    const s = speciesById(e.speciesId);
    const ry = y + 86 + i * 25;
    ctx.fillStyle = rarityOf(s).colour;
    ctx.beginPath(); ctx.arc(x + 20, ry - 5, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, s.name, x + 32, ry, 14.5);
    text(ctx, `${e.kg.toFixed(2)}kg`, x + 196, ry, 14, DIM, 'right');
    text(ctx, `${e.coins}c${e.trophy ? ' ★' : ''}`, x + w - 14, ry, 15.5, GOLD, 'right');
  });

  const oy = y + 86 + Math.max(rows.length, 2) * 25 + 10;
  text(ctx, 'MARKET ORDERS', x + 14, oy, 14.5, GOLD, 'left', 900);
  state.orders.forEach((order, i) => {
    const have = state.dayEntries.filter((e) => e.speciesId === order.speciesId).length;
    const label = `${order.done ? '✓' : '○'} ${orderLabel(order)}  (${Math.min(have, order.count)}/${order.count})`;
    text(ctx, label, x + 14, oy + 22 + i * 21, 14, order.done ? '#8fe3b0' : DIM);
  });

  const gy = y + h - 52;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath(); ctx.moveTo(x + 12, gy - 12); ctx.lineTo(x + w - 12, gy - 12); ctx.stroke();
  text(ctx, `🎣 ${equippedRod(state.gear).name}`, x + 14, gy + 6, 14.5);
  text(ctx, `🪱 ${equippedBait(state.gear).name} · ${equippedLine(state.gear).name}`, x + 14, gy + 27, 14.5, DIM);
  const comp = speciesCompletion(state.ledger);
  text(ctx, `Species ${comp.caught}/${comp.total}`, x + w - 14, gy + 6, 14.5, DIM, 'right');
}

/** Cast power: a sweeping bar with the deep-water zone marked. */
export function drawPowerMeter(ctx, state) {
  const c = state.cast;
  if (c.phase !== PHASE.CHARGING) return;
  const x = 340, y = 428, w = 460, h = 22;
  panel(ctx, x - 12, y - 34, w + 24, 66, 10);
  text(ctx, 'CAST POWER — release to throw (far = deeper water, heavier fish)', x, y - 12, 15, INK);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ec8f7');
  grad.addColorStop(0.6, '#8fe3b0');
  grad.addColorStop(0.85, GOLD);
  grad.addColorStop(1, '#ff6b5e');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w * c.power, h, 6); ctx.fill();
  text(ctx, `${Math.round(c.power * 100)}%`, x + w + 8, y + 17, 16, GOLD, 'left', 900);
}

/** The fight readout: tension bands, needle, fray/slack warnings, stamina. */
export function drawTensionMeter(ctx, state) {
  const c = state.cast;
  if (c.phase !== PHASE.REELING || !c.fight) return;
  const f = c.fight;
  const x = 330, y = 388, w = 500, h = 26;
  panel(ctx, x - 14, y - 40, w + 28, 104, 12);
  text(ctx, 'LINE TENSION — hold to reel, ease off in the red!', x, y - 16, 16.5, INK, 'left', 900);
  // Bands: slack (blue) / sweet (green) / strain (amber) / danger (red).
  const bands = [
    [0, TENSION_BANDS.slackBelow, '#4a7fb5'],
    [TENSION_BANDS.slackBelow, TENSION_BANDS.sweetLo, '#c9a44a'],
    [TENSION_BANDS.sweetLo, TENSION_BANDS.sweetHi, '#3fae6a'],
    [TENSION_BANDS.sweetHi, TENSION_BANDS.dangerAbove, '#e08a3c'],
    [TENSION_BANDS.dangerAbove, 1, '#d64541'],
  ];
  for (const [lo, hi, colour] of bands) {
    ctx.fillStyle = colour;
    ctx.fillRect(x + lo * w, y, (hi - lo) * w, h);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.strokeRect(x, y, w, h);
  text(ctx, 'SLACK', x + 6, y + 18, 12.5, '#ffffff');
  text(ctx, 'SWEET SPOT', x + w * 0.54, y + 18, 13, '#ffffff', 'center', 900);
  text(ctx, 'SNAP!', x + w - 6, y + 18, 12.5, '#ffffff', 'right', 900);
  // Needle.
  const nx = x + f.tension * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 7); ctx.lineTo(nx - 7, y - 18); ctx.lineTo(nx + 7, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, y - 4, 4, h + 8);
  // Fish stamina + distance-to-net bars.
  const by = y + h + 12;
  text(ctx, 'Fish stamina', x, by + 13, 13.5, DIM);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 104, by, 150, 13);
  ctx.fillStyle = '#ff9e6d';
  ctx.fillRect(x + 104, by, 150 * f.stamina, 13);
  text(ctx, 'To the net', x + 272, by + 13, 13.5, DIM);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 352, by, 148, 13);
  ctx.fillStyle = '#7ec8f7';
  ctx.fillRect(x + 352, by, 148 * (1 - f.distance), 13);
  if (f.fray > 0.25) text(ctx, '⚠ LINE FRAYING!', x + w, y - 16, 16, '#ff6b5e', 'right', 900);
  else if (f.slack > 0.25) text(ctx, '⚠ TOO SLACK — REEL!', x + w, y - 16, 16, '#7ec8f7', 'right', 900);
}

/** Centre message line (nibbles, bites, surges, results). */
export function drawMessage(ctx, state) {
  const c = state.cast;
  if (!c.message || c.messageTimer <= 0) return;
  ctx.font = `900 25px ${FONT}`;
  const w = ctx.measureText(c.message).width + 44;
  const x = (SCENE.width - w) / 2 - 90;
  panel(ctx, x, 58, w, 42, 21);
  text(ctx, c.message, x + w / 2, 87, 25, INK, 'center', 900);
}

/** The caught banner: the fish held up, its weight, value and records. */
export function drawCatchBanner(ctx, state) {
  const c = state.cast;
  if (c.phase !== PHASE.CAUGHT || !c.lastCatch) return;
  const { species, kg, coins, trophy, isBest, orderBonus } = c.lastCatch;
  const w = 520, h = 196, x = (SCENE.width - w) / 2 - 90, y = 104;
  panel(ctx, x, y, w, h, 16);
  ctx.strokeStyle = rarityOf(species).colour;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
  const rarity = rarityOf(species);
  text(ctx, `${rarity.label.toUpperCase()} CATCH!${trophy ? '  ★ TROPHY' : ''}`, x + w / 2, y + 34, 21, rarity.colour, 'center', 900);
  drawFish(ctx, species, x + w / 2, y + 88, Math.min(230, fishLength(species, kg) * 1.7), 1,
    state.time * 9, {});
  text(ctx, `${species.name} — ${kg.toFixed(2)} kg`, x + w / 2, y + 142, 26, INK, 'center', 900);
  const extras = [
    `+${coins} coins`,
    isBest ? 'NEW PERSONAL BEST!' : '',
    orderBonus > 0 ? `order bonus +${orderBonus}c` : '',
  ].filter(Boolean).join('   ·   ');
  text(ctx, extras, x + w / 2, y + 170, 18, GOLD, 'center', 900);
  text(ctx, 'SPACE / click to cast again', x + w / 2, y + h + 24, 15, DIM, 'center');
}

/** The tackle shop overlay: three shelves, prices, owned/equipped state. */
export function drawShop(ctx, state) {
  if (!state.shopOpen) return;
  ctx.fillStyle = 'rgba(4,18,30,0.72)';
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  const w = 860, h = 404, x = (SCENE.width - w) / 2 - 64, y = 52;
  panel(ctx, x, y, w, h, 16);
  text(ctx, '🎣 TACKLE SHOP', x + 24, y + 38, 27, GOLD, 'left', 900);
  text(ctx, `🪙 ${state.coins} coins`, x + w - 24, y + 38, 21, GOLD, 'right', 900);
  text(ctx, '↑↓ shelf · ←→ item · ENTER buy/equip · B or ESC close', x + 24, y + 62, 14.5, DIM);

  GEAR_SHELVES.forEach((shelf, si) => {
    const sy = y + 84 + si * 104;
    text(ctx, shelf.title, x + 24, sy, 15, '#9fd8c9', 'left', 900);
    shelf.items.forEach((item, ii) => {
      const ix = x + 24 + ii * 206;
      const owned = state.gear.owned[shelf.id][ii];
      const equipped = state.gear.equipped[shelf.id] === ii;
      const selected = state.shopCursor.shelf === si && state.shopCursor.item === ii;
      ctx.beginPath();
      ctx.roundRect(ix, sy + 10, 196, 78, 10);
      ctx.fillStyle = equipped ? 'rgba(27,127,121,0.85)' : 'rgba(255,255,255,0.07)';
      ctx.fill();
      ctx.strokeStyle = selected ? GOLD : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = selected ? 3 : 1.4;
      ctx.stroke();
      text(ctx, item.name, ix + 10, sy + 34, 15.5, INK, 'left', 900);
      const priceLabel = equipped ? 'IN USE ✓' : owned ? 'equip' : `${item.price}c`;
      text(ctx, priceLabel, ix + 186, sy + 80, 14.5, equipped ? '#8fe3b0' : GOLD, 'right', 900);
      wrapText(ctx, item.note, ix + 10, sy + 54, 178, 13, DIM);
    });
  });
  if (state.shopMessage) {
    text(ctx, state.shopMessage, x + w / 2, y + h - 14, 16, GOLD, 'center', 900);
  }
}

function wrapText(ctx, str, x, y, maxW, size, colour) {
  ctx.font = `600 ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = 'left';
  const words = str.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, ly);
      ly += size + 3;
      line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, ly);
}

/** End-of-day summary: what the day was worth, best fish, orders, totals. */
export function drawDaySummary(ctx, state) {
  if (!state.summaryOpen) return;
  ctx.fillStyle = 'rgba(4,14,28,0.78)';
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  const w = 640, h = 392, x = (SCENE.width - w) / 2 - 84, y = 54;
  panel(ctx, x, y, w, h, 16);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
  text(ctx, `🌅 DAY ${state.day} — THE LEDGER CLOSES`, x + w / 2, y + 42, 25, GOLD, 'center', 900);

  const dayCoins = state.dayEntries.reduce((s, e) => s + e.coins, 0);
  const dayKg = state.dayEntries.reduce((s, e) => s + e.kg, 0);
  const orderCoins = state.orders.filter((o) => o.done).reduce((s, o) => s + o.bonus, 0);
  const lines = [
    ['Fish caught', `${state.dayEntries.length}`],
    ['Total weight', `${dayKg.toFixed(2)} kg`],
    ['Catch value', `${dayCoins} coins`],
    ['Order bonuses', `${orderCoins} coins`],
    ['Escaped / snapped', `${state.dayEscaped} / ${state.daySnapped}`],
    ['Purse now', `${state.coins} coins`],
  ];
  lines.forEach(([label, value], i) => {
    const ly = y + 84 + i * 30;
    text(ctx, label, x + 56, ly, 18, DIM);
    text(ctx, value, x + w - 56, ly, 18, INK, 'right', 900);
  });

  const best = heaviestCatch({ entries: state.dayEntries });
  if (best) {
    const s = speciesById(best.speciesId);
    text(ctx, 'Best of the day', x + 56, y + 282, 16, GOLD, 'left', 900);
    drawFish(ctx, s, x + 190, y + 310, 140, 1, state.time * 8, {});
    text(ctx, `${s.name} · ${best.kg.toFixed(2)} kg · ${best.coins}c`, x + 292, y + 318, 19, INK, 'left', 900);
  }
  const comp = speciesCompletion(state.ledger);
  text(ctx, `Species discovered ${comp.caught}/${comp.total} · lifetime ${state.ledger.entries.length} fish · ${state.ledger.totalCoins}c earned`,
    x + w / 2, y + h - 40, 15, DIM, 'center');
  text(ctx, 'ENTER — sleep, and fish Day ' + (state.day + 1), x + w / 2, y + h - 14, 17, GOLD, 'center', 900);
}

/** Title overlay over the live lake (first visit / H key). */
export function drawTitle(ctx, state) {
  if (!state.titleOpen) return;
  ctx.fillStyle = 'rgba(4,18,30,0.55)';
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  const w = 700, h = 330, x = (SCENE.width - w) / 2, y = 76;
  panel(ctx, x, y, w, h, 18);
  text(ctx, 'TIDELEDGER', x + w / 2, y + 58, 46, GOLD, 'center', 900);
  text(ctx, 'A fishing day, written down. Cast far, read the tension,', x + w / 2, y + 92, 18, INK, 'center');
  text(ctx, 'land the fish, and see what the day was worth.', x + w / 2, y + 116, 18, INK, 'center');
  const how = [
    'HOLD SPACE / mouse — charge the cast, release to throw',
    'Watch the float… on BITE, tap SPACE to strike',
    'HOLD to reel, RELEASE to ease — keep tension in the GREEN',
    '1/2/3 fishing spots · B tackle shop · L ledger · N end day',
    'Dawn and dusk bite best. Legends swim deep, after dark.',
  ];
  how.forEach((line, i) => text(ctx, line, x + w / 2, y + 154 + i * 27, 17.5, i === 2 ? '#8fe3b0' : DIM, 'center'));
  text(ctx, 'ENTER or click — start fishing', x + w / 2, y + h - 22, 19, GOLD, 'center', 900);
}

/** Bottom help strip. */
export function drawHelpStrip(ctx, state) {
  if (state.shopOpen || state.summaryOpen || state.titleOpen) return;
  const spot = spotById(state.spotId);
  ctx.fillStyle = 'rgba(8,26,40,0.82)';
  ctx.fillRect(0, SCENE.height - 26, SCENE.width, 26);
  text(ctx, `${spot.name}: ${spot.note}`, 14, SCENE.height - 8, 14, '#cfe8df');
  text(ctx, 'SPACE cast/strike/reel · 1/2/3 spots · B shop · L ledger · N end day · H help',
    SCENE.width - 14, SCENE.height - 8, 14, DIM, 'right');
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawLedgerPanel(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionMeter(ctx, state);
  drawMessage(ctx, state);
  drawCatchBanner(ctx, state);
  drawHelpStrip(ctx, state);
  drawShop(ctx, state);
  drawDaySummary(ctx, state);
  drawTitle(ctx, state);
}
