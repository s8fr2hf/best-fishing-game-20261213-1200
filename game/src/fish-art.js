// Hand-drawn fish: every species gets its own silhouette and markings,
// painted with canvas paths so the catch card and the fight read at a glance.
// drawFish(ctx, shape, x, y, length, facing, t, opts)
//   facing: 1 head-right, -1 head-left. t: seconds, drives tail wag.

const PALETTES = {
  perch: { back: '#4d7a3a', belly: '#e8e0b8', fin: '#e07b2a', stripe: '#2e4d26' },
  roach: { back: '#7d94a6', belly: '#eef2f0', fin: '#c65b4a', stripe: '#5d7488' },
  carp: { back: '#8a6b35', belly: '#d9bd7f', fin: '#6e5326', stripe: '#a8843f' },
  pike: { back: '#3f6234', belly: '#cfd8a8', fin: '#7a8a3f', stripe: '#d8e2b0' },
  catfish: { back: '#4a4f5e', belly: '#b9bcc4', fin: '#3a3f4c', stripe: '#666c7c' },
  koi: { back: '#f2ead8', belly: '#faf5e8', fin: '#e8dcc2', stripe: '#d8542e' },
  trout: { back: '#5e7a52', belly: '#e8d9b0', fin: '#c97b3f', stripe: '#b84a2e' },
  eel: { back: '#9fb8a8', belly: '#e4efe4', fin: '#7d9c8a', stripe: '#c8dcc8' },
  bream: { back: '#9a7a2e', belly: '#e5cf8a', fin: '#7a5f22', stripe: '#c2a04a' },
  sturgeon: { back: '#5c6658', belly: '#cfd2c2', fin: '#4a544a', stripe: '#e0e4d2' },
  lantern: { back: '#2e4a6e', belly: '#8fb8d8', fin: '#3f6a94', stripe: '#ffe89a' },
  sunfish: { back: '#c97a2e', belly: '#f2c14e', fin: '#3f7a8a', stripe: '#2e5e6e' },
  ghost: { back: '#dfe6ea', belly: '#f6f9fa', fin: '#c2ced6', stripe: '#aebfcc' },
};

function bodyPath(ctx, len, depth, noseSharp) {
  const half = len / 2;
  const d = depth / 2;
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.bezierCurveTo(half * (noseSharp ? 0.55 : 0.75), -d, -half * 0.35, -d * 0.92, -half * 0.82, -d * 0.28);
  ctx.lineTo(-half * 0.82, d * 0.28);
  ctx.bezierCurveTo(-half * 0.35, d * 0.92, half * (noseSharp ? 0.55 : 0.75), d, half, 0);
  ctx.closePath();
}

function tailFin(ctx, len, depth, wag, color, forked) {
  depth = Math.min(depth, len * 0.36);
  const half = len / 2;
  const sway = wag * depth * 0.22;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-half * 0.8, 0);
  if (forked) {
    ctx.quadraticCurveTo(-half * 1.12, -depth * 0.52 + sway, -half * 1.18, -depth * 0.58 + sway);
    ctx.quadraticCurveTo(-half * 0.98, sway * 0.6, -half * 1.18, depth * 0.58 + sway);
    ctx.quadraticCurveTo(-half * 1.12, depth * 0.52 + sway, -half * 0.8, 0);
  } else {
    ctx.quadraticCurveTo(-half * 1.16, -depth * 0.5 + sway, -half * 1.2, sway);
    ctx.quadraticCurveTo(-half * 1.16, depth * 0.5 + sway, -half * 0.8, 0);
  }
  ctx.closePath();
  ctx.fill();
}

function dorsalFin(ctx, len, depth, color, spiky) {
  depth = Math.min(depth, len * 0.34);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (spiky) {
    const spikes = 7;
    ctx.moveTo(len * 0.18, -depth * 0.42);
    for (let i = 0; i < spikes; i++) {
      const x = len * 0.18 - (i / spikes) * len * 0.42;
      ctx.lineTo(x - len * 0.02, -depth * (0.72 - i * 0.03));
      ctx.lineTo(x - len * 0.055, -depth * 0.44);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(len * 0.16, -depth * 0.44);
    ctx.quadraticCurveTo(-len * 0.05, -depth * 0.78, -len * 0.3, -depth * 0.4);
    ctx.quadraticCurveTo(-len * 0.05, -depth * 0.34, len * 0.16, -depth * 0.44);
    ctx.closePath();
  }
  ctx.fill();
}

function pectoralFin(ctx, len, depth, color, t) {
  const flap = Math.sin(t * 6) * 0.25;
  ctx.save();
  ctx.translate(len * 0.16, depth * 0.18);
  ctx.rotate(0.7 + flap);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-len * 0.09, 0, len * 0.11, depth * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function eyeAndGill(ctx, len, depth, pale) {
  ctx.fillStyle = pale ? '#5e7a8a' : '#1c2226';
  ctx.beginPath();
  ctx.arc(len * 0.33, -depth * 0.14, Math.max(2, len * 0.028), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(len * 0.34, -depth * 0.17, Math.max(0.8, len * 0.01), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,34,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.2, 0, depth * 0.42, -1.1, 1.1);
  ctx.stroke();
}

function scaleRows(ctx, len, depth, color, rows) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, len * 0.008);
  for (let r = 0; r < rows; r++) {
    const y = -depth * 0.3 + (r / Math.max(1, rows - 1)) * depth * 0.6;
    for (let i = 0; i < 7; i++) {
      const x = len * 0.12 - i * len * 0.1 + (r % 2) * len * 0.05;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.045, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }
}

function paintBody(ctx, len, depth, pal, noseSharp) {
  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, pal.back);
  grad.addColorStop(0.55, pal.belly);
  grad.addColorStop(1, pal.belly);
  bodyPath(ctx, len, depth, noseSharp);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,28,30,0.45)';
  ctx.lineWidth = Math.max(1, len * 0.01);
  ctx.stroke();
}

function markings(ctx, shape, len, depth, pal, t) {
  ctx.save();
  bodyPath(ctx, len, depth, shape === 'pike' || shape === 'sturgeon');
  ctx.clip();
  if (shape === 'perch') {
    ctx.fillStyle = pal.stripe;
    for (let i = 0; i < 5; i++) {
      const x = len * 0.22 - i * len * 0.15;
      ctx.beginPath();
      ctx.moveTo(x, -depth * 0.55);
      ctx.lineTo(x - len * 0.05, depth * 0.3);
      ctx.lineTo(x - len * 0.1, depth * 0.3);
      ctx.lineTo(x - len * 0.06, -depth * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  } else if (shape === 'pike') {
    ctx.fillStyle = pal.stripe;
    for (let i = 0; i < 26; i++) {
      const x = len * 0.3 - (i % 9) * len * 0.09;
      const y = -depth * 0.32 + Math.floor(i / 9) * depth * 0.3 + ((i * 37) % 10) - 5;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.028, depth * 0.09, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'koi') {
    ctx.fillStyle = pal.stripe;
    const patches = [[0.24, -0.18, 0.16], [-0.02, 0.12, 0.2], [-0.3, -0.14, 0.14], [0.05, -0.3, 0.1]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * px, depth * py, len * pr, depth * pr * 1.15, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2e2a26';
    ctx.beginPath();
    ctx.ellipse(-len * 0.16, depth * 0.24, len * 0.07, depth * 0.16, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'trout') {
    for (let i = 0; i < 30; i++) {
      const x = len * 0.34 - ((i * 53) % 80) / 100 * len;
      const y = -depth * 0.4 + ((i * 29) % 70) / 100 * depth;
      ctx.fillStyle = i % 3 === 0 ? pal.stripe : '#33402e';
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.2, len * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(216,110,70,0.5)';
    ctx.fillRect(-len * 0.45, -depth * 0.09, len * 0.9, depth * 0.18);
  } else if (shape === 'sunfish') {
    const bands = ['#2e7a8a', '#f2c14e', '#d86a2e', '#2e7a8a', '#f2c14e'];
    bands.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(len * 0.28 - i * len * 0.13, -depth * 0.55, len * 0.07, depth * 1.1);
    });
    ctx.fillStyle = '#1c2a30';
    ctx.beginPath();
    ctx.ellipse(len * 0.24, -depth * 0.05, len * 0.045, depth * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'carp') {
    scaleRows(ctx, len, depth, 'rgba(90,64,24,0.55)', 4);
    ctx.fillStyle = 'rgba(120,88,36,0.8)';
    for (const [px, py] of [[0.1, -0.25], [-0.18, 0.05], [-0.38, -0.2]]) {
      ctx.beginPath();
      ctx.ellipse(len * px, depth * py, len * 0.09, depth * 0.24, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'sturgeon') {
    ctx.fillStyle = pal.stripe;
    for (let i = 0; i < 7; i++) {
      const x = len * 0.22 - i * len * 0.1;
      ctx.beginPath();
      ctx.moveTo(x, -depth * 0.3);
      ctx.lineTo(x - len * 0.04, 0);
      ctx.lineTo(x, depth * 0.3);
      ctx.lineTo(x + len * 0.03, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else if (shape === 'lantern') {
    ctx.fillStyle = pal.stripe;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(len * 0.2 - i * len * 0.11, depth * 0.16, Math.max(1.6, len * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'ghost') {
    ctx.fillStyle = 'rgba(140,170,190,0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(len * 0.15 - i * len * 0.16, -depth * 0.1 + (i % 2) * depth * 0.2, len * 0.07, depth * 0.3, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'roach' || shape === 'bream') {
    scaleRows(ctx, len, depth, 'rgba(70,84,90,0.4)', 5);
  }
  ctx.restore();
  void t;
}

function specialParts(ctx, shape, len, depth, pal, t) {
  const half = len / 2;
  if (shape === 'pike') {
    // The duckbill jaw, slightly agape.
    ctx.fillStyle = pal.back;
    ctx.beginPath();
    ctx.moveTo(half * 0.72, -depth * 0.1);
    ctx.lineTo(half * 1.06, -depth * 0.02);
    ctx.lineTo(half * 0.72, depth * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8ecd2';
    ctx.beginPath();
    ctx.moveTo(half * 0.7, depth * 0.1);
    ctx.lineTo(half * 1.02, depth * 0.16);
    ctx.lineTo(half * 0.7, depth * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f6e8';
    for (let i = 0; i < 6; i++) {
      const x = half * (0.78 + i * 0.045);
      ctx.beginPath();
      ctx.moveTo(x, depth * 0.05);
      ctx.lineTo(x + len * 0.012, depth * 0.14);
      ctx.lineTo(x + len * 0.024, depth * 0.05);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (shape === 'catfish') {
    ctx.strokeStyle = pal.stripe;
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(half * 0.88, side * depth * (0.05 + i * 0.1));
        ctx.quadraticCurveTo(
          half * 1.25, side * depth * (0.3 + i * 0.25),
          half * (1.42 - i * 0.12), side * depth * (0.55 + i * 0.3) + Math.sin(t * 3 + i) * 3,
        );
        ctx.stroke();
      }
    }
    // Broad flat head shading.
    ctx.fillStyle = 'rgba(30,34,44,0.35)';
    ctx.beginPath();
    ctx.ellipse(half * 0.72, 0, len * 0.16, depth * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (shape === 'carp' || shape === 'koi') {
    // Barbels at the mouth corners.
    ctx.strokeStyle = pal.fin;
    ctx.lineWidth = Math.max(1.2, len * 0.011);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(half * 0.94, side * depth * 0.08);
      ctx.quadraticCurveTo(half * 1.08, side * depth * 0.3, half * 1.02, side * depth * 0.48);
      ctx.stroke();
    }
  }
  if (shape === 'lantern') {
    // The lure: a stalk from the forehead ending in a burning bead.
    const beadX = half * 1.18;
    const beadY = -depth * 0.85 + Math.sin(t * 2.4) * depth * 0.06;
    ctx.strokeStyle = pal.fin;
    ctx.lineWidth = Math.max(1.4, len * 0.014);
    ctx.beginPath();
    ctx.moveTo(half * 0.55, -depth * 0.4);
    ctx.quadraticCurveTo(half * 1.05, -depth * 1.0, beadX, beadY);
    ctx.stroke();
    const glow = ctx.createRadialGradient(beadX, beadY, 0, beadX, beadY, len * 0.22);
    glow.addColorStop(0, 'rgba(255,240,170,0.95)');
    glow.addColorStop(0.35, 'rgba(255,214,110,0.45)');
    glow.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(beadX, beadY, len * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c0';
    ctx.beginPath();
    ctx.arc(beadX, beadY, Math.max(2.5, len * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  if (shape === 'sturgeon') {
    // Pointed snout and the row of back scutes.
    ctx.fillStyle = pal.back;
    ctx.beginPath();
    ctx.moveTo(half * 0.7, -depth * 0.16);
    ctx.lineTo(half * 1.14, 0);
    ctx.lineTo(half * 0.7, depth * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.stripe;
    for (let i = 0; i < 6; i++) {
      const x = len * 0.18 - i * len * 0.11;
      ctx.beginPath();
      ctx.moveTo(x, -depth * 0.52);
      ctx.lineTo(x - len * 0.035, -depth * 0.34);
      ctx.lineTo(x + len * 0.035, -depth * 0.34);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (shape === 'ghost') {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, len * 0.75);
    glow.addColorStop(0, 'rgba(190,225,245,0.35)');
    glow.addColorStop(1, 'rgba(190,225,245,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
}

const BODY_DEPTH = {
  perch: 0.34, roach: 0.3, carp: 0.36, pike: 0.2, catfish: 0.3, koi: 0.34,
  trout: 0.28, eel: 0.13, bream: 0.48, sturgeon: 0.24, lantern: 0.42,
  sunfish: 0.52, ghost: 0.3,
};

export function drawFish(ctx, shape, x, y, length, facing, t, opts = {}) {
  const pal = PALETTES[shape] || PALETTES.roach;
  const depth = length * (BODY_DEPTH[shape] || 0.3);
  const wag = Math.sin(t * (opts.wagSpeed || 7) + (opts.phase || 0)) * (opts.wagAmp ?? 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(opts.tilt || 0);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.shadow) {
    ctx.fillStyle = opts.shadow;
    tailFin(ctx, length, depth, wag, opts.shadow, shape === 'trout');
    bodyPath(ctx, length, depth, shape === 'pike');
    ctx.fill();
    ctx.restore();
    return;
  }
  if (shape === 'eel') {
    // A ribbon of segments, each lagging the one before.
    ctx.strokeStyle = pal.back;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const px = length * 0.45 - i * length * 0.11;
      const py = Math.sin(t * 5 - i * 0.8) * depth * (0.25 + i * 0.14);
      ctx.lineWidth = depth * (1 - i * 0.08);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - length * 0.11, Math.sin(t * 5 - (i + 1) * 0.8) * depth * (0.25 + (i + 1) * 0.14));
      ctx.stroke();
    }
    eyeAndGill(ctx, length, depth * 1.6, false);
    ctx.restore();
    return;
  }
  tailFin(ctx, length, depth, wag, pal.fin, shape === 'trout' || shape === 'pike' || shape === 'sturgeon');
  dorsalFin(ctx, length, depth, pal.fin, shape === 'perch' || shape === 'sunfish');
  paintBody(ctx, length, depth, pal, shape === 'pike' || shape === 'sturgeon');
  markings(ctx, shape, length, depth, pal, t);
  specialParts(ctx, shape, length, depth, pal, t);
  pectoralFin(ctx, length, depth, pal.fin, t);
  eyeAndGill(ctx, length, depth, shape === 'ghost');
  // Mouth line.
  ctx.strokeStyle = 'rgba(20,28,30,0.55)';
  ctx.lineWidth = Math.max(1, length * 0.01);
  ctx.beginPath();
  ctx.moveTo(length * 0.5, depth * 0.04);
  ctx.quadraticCurveTo(length * 0.44, depth * 0.1, length * 0.4, depth * 0.05);
  ctx.stroke();
  ctx.restore();
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(Math.max(0, 5 - rarity));
}
