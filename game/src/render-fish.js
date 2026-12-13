// Painting fish. Every species is drawn from its catalog shape — body depth,
// tail fork, fin size — with its own colours and pattern (bands, spots,
// stripes, glow), a wagging tail, a gill curve and an eye. The same painter
// draws the underwater shadows (silhouette mode), the hooked fish fighting
// on the line, and the trophy held up in the catch banner, so what you see
// circling the bobber is what you land.

/**
 * Draw one fish centred at (x, y), facing dir (1 right, -1 left).
 * length in px; wag is tail phase; opts: {silhouette, alpha, leap} — leap
 * 0..1 arcs the body nose-up out of the water.
 */
export function drawFish(ctx, species, x, y, length, dir, wag, opts = {}) {
  const { depth, tail, fin } = species.shape;
  const h = length * depth;
  const wagA = Math.sin(wag) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.leap) ctx.rotate(-0.5 * opts.leap * dir * dir);
  ctx.globalAlpha = opts.alpha ?? 1;

  const body = opts.silhouette ? 'rgba(8,34,52,0.55)' : species.body;
  const belly = opts.silhouette ? 'rgba(8,34,52,0.55)' : species.belly;
  const finCol = opts.silhouette ? 'rgba(8,34,52,0.5)' : species.fin;

  if (!opts.silhouette && species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, length * 0.85);
    glow.addColorStop(0, 'rgba(190,220,255,0.5)');
    glow.addColorStop(1, 'rgba(190,220,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, length * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // Tail fin (forked, wagging).
  ctx.save();
  ctx.translate(-length * 0.42, 0);
  ctx.rotate(wagA);
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-length * 0.30 * tail - 6, -h * 0.62);
  ctx.quadraticCurveTo(-length * 0.16, 0, -length * 0.30 * tail - 6, h * 0.62);
  ctx.quadraticCurveTo(-length * 0.08, h * 0.18, 0, 0);
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-length * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(length * 0.02, -h * (0.42 + 0.38 * fin), length * 0.22, -h * 0.40);
  ctx.quadraticCurveTo(length * 0.02, -h * 0.30, -length * 0.18, -h * 0.42);
  ctx.fill();

  // Body: a tapered almond, nose at +x.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.quadraticCurveTo(length * 0.28, -h * 0.52, -length * 0.05, -h * 0.46);
  ctx.quadraticCurveTo(-length * 0.38, -h * 0.34, -length * 0.46, 0);
  ctx.quadraticCurveTo(-length * 0.38, h * 0.34, -length * 0.05, h * 0.46);
  ctx.quadraticCurveTo(length * 0.28, h * 0.52, length * 0.5, 0);
  ctx.fill();

  if (!opts.silhouette) {
    ctx.save();
    ctx.clip(); // pattern stays inside the body
    if (species.pattern === 'bands') {
      ctx.fillStyle = finCol;
      ctx.globalAlpha = (opts.alpha ?? 1) * 0.75;
      for (const bx of [-0.28, -0.02, 0.24]) {
        ctx.beginPath();
        ctx.ellipse(length * bx, 0, length * 0.07, h * 0.55, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'stripes') {
      ctx.strokeStyle = finCol;
      ctx.globalAlpha = (opts.alpha ?? 1) * 0.65;
      ctx.lineWidth = Math.max(1.5, length * 0.02);
      for (let i = 0; i < 4; i += 1) {
        const sx = -length * 0.3 + i * length * 0.17;
        ctx.beginPath();
        ctx.moveTo(sx, -h * 0.4);
        ctx.quadraticCurveTo(sx + length * 0.05, 0, sx, h * 0.4);
        ctx.stroke();
      }
    } else if (species.pattern === 'spots') {
      ctx.fillStyle = finCol;
      ctx.globalAlpha = (opts.alpha ?? 1) * 0.8;
      const spots = [[-0.3, -0.12], [-0.14, 0.1], [0.02, -0.16], [0.16, 0.06], [-0.22, 0.2], [0.3, -0.06], [-0.38, 0.05]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(length * sx, h * sy, Math.max(1.6, length * 0.028), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = opts.alpha ?? 1;

    // Pectoral fin, gill curve, eye, mouth.
    ctx.fillStyle = finCol;
    ctx.beginPath();
    ctx.moveTo(length * 0.16, h * 0.12);
    ctx.quadraticCurveTo(length * 0.02, h * (0.12 + 0.34 * fin), -length * 0.06, h * 0.3);
    ctx.quadraticCurveTo(length * 0.08, h * 0.28, length * 0.16, h * 0.12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1.2, length * 0.016);
    ctx.beginPath();
    ctx.arc(length * 0.24, 0, h * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10222e';
    ctx.beginPath();
    ctx.arc(length * 0.36, -h * 0.12, Math.max(1.8, length * 0.032), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(length * 0.37, -h * 0.15, Math.max(0.8, length * 0.013), 0, Math.PI * 2);
    ctx.fill();
    // Whiskers for the catfish, a crown ridge for the leviathan.
    if (species.id === 'catfish' || species.id === 'levi') {
      ctx.strokeStyle = finCol;
      ctx.lineWidth = Math.max(1.2, length * 0.014);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(length * 0.47, h * 0.08 * s);
        ctx.quadraticCurveTo(length * 0.62, h * 0.22 * s, length * 0.7, h * 0.1 * s);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** Pixel length for a fish of this species and weight (heavier = longer). */
export function fishLength(species, kg) {
  const t = (kg - species.kg[0]) / Math.max(0.001, species.kg[1] - species.kg[0]);
  return 44 + t * 74 + Math.min(30, kg * 4);
}
