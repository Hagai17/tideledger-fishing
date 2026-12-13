// The angler on the dock: a small figure in a yellow rain hat and teal coat
// whose rod bends with cast charge and fight tension. The rod tip position
// is shared with the cast simulation, so the line always leaves the real
// tip. A creel basket beside her fills with fish tails as the day's catch
// grows — the counted catch, visible in the scene itself.

import { SCENE } from './cast-and-reel.js';
import { clamp } from './rng.js';

/**
 * Rod tip for the current bend (0 relaxed … 1 fully loaded). The simulation
 * uses SCENE.rodTip as the rest position; bending pulls it back and down.
 */
export function bentRodTip(bend) {
  return {
    x: SCENE.rodTip.x - bend * 34,
    y: SCENE.rodTip.y + bend * 30,
  };
}

export function drawAngler(ctx, state) {
  const { anglerX: x, anglerY: y } = SCENE; // y = dock surface under her boots
  const c = state.cast;
  let bend = 0.12;
  if (c.phase === 'charging') bend = 0.15 + c.power * 0.85;
  else if (c.phase === 'reeling' && c.fight) bend = 0.25 + c.fight.tension * 0.75;
  else if (c.phase === 'waiting' || c.phase === 'bite') bend = 0.3;
  else if (c.phase === 'casting') bend = 0.55;
  const tip = bentRodTip(bend);
  const handX = x + 34, handY = y - 52;
  const sway = Math.sin(state.time * 1.3) * 1.6;

  ctx.save();
  // Boots and legs.
  ctx.fillStyle = '#37474f';
  ctx.fillRect(x - 13, y - 34, 10, 34);
  ctx.fillRect(x + 3, y - 34, 10, 34);
  ctx.fillStyle = '#263238';
  ctx.fillRect(x - 15, y - 7, 15, 7);
  ctx.fillRect(x + 2, y - 7, 15, 7);
  // Coat (teal, belted, swaying hem).
  const coat = ctx.createLinearGradient(x, y - 96, x, y - 26);
  coat.addColorStop(0, '#1b7f79');
  coat.addColorStop(1, '#125e5a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 17, y - 26 + sway * 0.4);
  ctx.lineTo(x - 14, y - 88);
  ctx.quadraticCurveTo(x, y - 98, x + 15, y - 88);
  ctx.lineTo(x + 18, y - 26 - sway * 0.4);
  ctx.quadraticCurveTo(x, y - 19, x - 17, y - 26 + sway * 0.4);
  ctx.fill();
  ctx.fillStyle = '#0d4744';
  ctx.fillRect(x - 15, y - 52, 31, 6); // belt
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 3, y - 52, 7, 6);   // buckle
  // Scarf.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.ellipse(x + 1, y - 90, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 12, y - 90, 7, 20 + sway);
  // Head and rain hat.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(x + 2, y - 104, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b3a29'; // hair bun
  ctx.beginPath(); ctx.arc(x - 9, y - 108, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7c948'; // sou'wester hat
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 112, 19, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2, y - 112, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#de911d';
  ctx.fillRect(x - 9, y - 114, 22, 3.5);
  // Eye, looking at the water.
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(x + 9, y - 103, 1.8, 0, Math.PI * 2); ctx.fill();

  // Arms to the rod handle.
  ctx.strokeStyle = '#16655f';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 82);
  ctx.quadraticCurveTo(x + 26, y - 66, handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#125e5a';
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 78);
  ctx.quadraticCurveTo(x + 20, y - 58, handX - 12, handY + 8);
  ctx.stroke();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(handX, handY, 5, 0, Math.PI * 2); ctx.fill();

  // Rod: a quadratic curve from handle through a control point to the bent tip.
  const buttX = handX - 26, buttY = handY + 16;
  const ctrlX = (handX + tip.x) / 2 + 6;
  const ctrlY = (handY + tip.y) / 2 - 26 + bend * 30;
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY - 1.5);
  ctx.quadraticCurveTo(ctrlX, ctrlY - 1.5, tip.x, tip.y - 1);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#37474f';
  ctx.beginPath(); ctx.arc(handX - 4, handY + 9, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(handX - 4, handY + 9, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  drawCreel(ctx, state);
  return tip;
}

/** The creel basket: one fish tail pokes out per catch today (up to six). */
function drawCreel(ctx, state) {
  const x = SCENE.anglerX - 58, y = SCENE.anglerY;
  const caught = clamp(state.dayEntries.length, 0, 6);
  ctx.save();
  // Tails first, behind the basket rim.
  for (let i = 0; i < caught; i += 1) {
    const tx = x + 8 + i * 8;
    const wag = Math.sin(state.time * 3 + i * 1.7) * 3;
    ctx.fillStyle = ['#7ec8f7', '#f2b04e', '#8fc97e', '#e07a4a', '#c39bf7', '#f7c948'][i];
    ctx.beginPath();
    ctx.moveTo(tx, y - 20);
    ctx.lineTo(tx - 7 + wag, y - 38);
    ctx.lineTo(tx + 7 + wag, y - 38);
    ctx.closePath();
    ctx.fill();
  }
  // Woven basket.
  const grad = ctx.createLinearGradient(x, y - 26, x, y);
  grad.addColorStop(0, '#b07d4f');
  grad.addColorStop(1, '#7d5636');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y - 24);
  ctx.lineTo(x + 56, y - 24);
  ctx.lineTo(x + 48, y);
  ctx.lineTo(x + 8, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,38,18,0.55)';
  ctx.lineWidth = 2;
  for (const yy of [-18, -11, -4]) {
    ctx.beginPath(); ctx.moveTo(x + 3, y + yy); ctx.lineTo(x + 53, y + yy); ctx.stroke();
  }
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(x - 2, y - 27, 60, 6); // rim
  ctx.restore();
}
