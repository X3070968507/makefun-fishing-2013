// Drawing fish that look like their species: body shape, pattern, fins and whiskers
// all come from the species table in config.js. One painter serves the ambient shadows,
// the hooked fish fighting on the line, and the big portrait on the catch card.

/**
 * Draw one fish centred at (x, y), `size` pixels nose-to-tail, facing `dir` (-1 left,
 * 1 right). `wag` is a tail-beat phase; `alpha` fades ambient fish into the water.
 */
export function drawFish(ctx, species, x, y, size, dir, wag, alpha = 1) {
  const length = size;
  const height = size * (species.pattern === 'pike' ? 0.24 : species.pattern === 'whiskers' ? 0.34 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const tailSwing = Math.sin(wag) * height * 0.55;

  // Tail fin, forked, beating against the body.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.38, 0);
  ctx.lineTo(-length * 0.56, -height * 0.72 + tailSwing);
  ctx.lineTo(-length * 0.5, tailSwing * 0.4);
  ctx.lineTo(-length * 0.56, height * 0.72 + tailSwing);
  ctx.closePath();
  ctx.fill();

  // Body: a tapered oval, deeper at the gills, pointed at the nose for pike.
  const nose = species.pattern === 'pike' ? length * 0.58 : length * 0.5;
  const bodyPath = new Path2D();
  bodyPath.moveTo(nose, 0);
  bodyPath.bezierCurveTo(length * 0.28, -height * 0.62, -length * 0.18, -height * 0.58, -length * 0.42, -height * 0.16);
  bodyPath.lineTo(-length * 0.42, height * 0.16);
  bodyPath.bezierCurveTo(-length * 0.18, height * 0.58, length * 0.28, height * 0.62, nose, 0);
  bodyPath.closePath();
  const gradient = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
  gradient.addColorStop(0, species.body);
  gradient.addColorStop(0.55, species.body);
  gradient.addColorStop(1, species.belly);
  ctx.fillStyle = gradient;
  ctx.fill(bodyPath);

  // Patterns, clipped to the body so nothing spills into the water.
  ctx.save();
  ctx.clip(bodyPath);
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(90,40,16,0.55)';
    for (let i = 0; i < 5; i += 1) {
      const sx = length * (0.3 - i * 0.15);
      ctx.beginPath();
      ctx.ellipse(sx, 0, length * 0.035, height * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'koi' || species.pattern === 'pike') {
    ctx.fillStyle = species.pattern === 'koi' ? 'rgba(255,250,235,0.85)'
      : species.pattern === 'pike' ? 'rgba(226,236,180,0.5)' : 'rgba(70,34,18,0.6)';
    const spots = [[0.32, -0.16], [0.14, 0.14], [-0.02, -0.2], [-0.16, 0.1], [-0.3, -0.08], [0.22, 0.24], [-0.08, 0.28]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.ellipse(length * fx, height * fy, length * (species.pattern === 'koi' ? 0.09 : 0.04), height * 0.16, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'plain') {
    ctx.strokeStyle = 'rgba(90,130,145,0.65)';
    ctx.lineWidth = Math.max(1.5, height * 0.07);
    ctx.beginPath();
    ctx.moveTo(length * 0.42, 0);
    ctx.lineTo(-length * 0.4, 0);
    ctx.stroke();
  }
  // Gill curve.
  ctx.strokeStyle = 'rgba(20,30,36,0.35)';
  ctx.lineWidth = Math.max(1.5, height * 0.05);
  ctx.beginPath();
  ctx.arc(length * 0.3, 0, height * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(length * 0.12, -height * 0.48);
  ctx.quadraticCurveTo(-length * 0.05, -height * 0.7, -length * 0.24, -height * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(length * 0.18, height * 0.3);
  ctx.quadraticCurveTo(length * 0.02, height * 0.72 + tailSwing * 0.3, -length * 0.08, height * 0.34);
  ctx.closePath();
  ctx.fill();

  // Moon Catfish whiskers, swept back from the mouth.
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.5, height * 0.045);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(nose - length * 0.04, side * height * 0.08);
      ctx.quadraticCurveTo(length * 0.34, side * height * 0.55, length * 0.08, side * height * 0.62);
      ctx.stroke();
    }
  }

  // Eye and mouth.
  ctx.fillStyle = '#10181d';
  ctx.beginPath();
  ctx.arc(length * 0.36, -height * 0.14, Math.max(2, height * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(length * 0.375, -height * 0.18, Math.max(0.8, height * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,36,0.55)';
  ctx.lineWidth = Math.max(1.2, height * 0.04);
  ctx.beginPath();
  ctx.arc(nose - length * 0.015, height * 0.05, height * 0.12, 0.5, 2.2);
  ctx.stroke();
  ctx.restore();
}

/** Rarity as filled stars, for the catch card and log. */
export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}
