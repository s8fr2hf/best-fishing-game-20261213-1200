// Painting the lake: sky that turns with the clock, layered water, the dock,
// the angler, and the line that tells the story of every cast.

import { clamp, lerp, smoothstep } from './rng.js';
import { DOCK, HORIZON_Y, ROD_TIP, VIEW, bobberPoint } from './mechanics.js';
import { baitById, speciesById, spotById } from './species.js';
import { drawFish } from './fish-art.js';

// Sky stops across the day: [clock, zenith, horizon, waterTop, waterDeep, hill]
const SKY_STOPS = [
  [0.0, '#3a4a7a', '#f2a65e', '#7a6a8a', '#2e3a5e', '#2c3a4e'],
  [0.14, '#5e8fc4', '#f6cf96', '#6a9ab8', '#33506e', '#3a5468'],
  [0.38, '#4a90d9', '#cfe8f4', '#4f97c4', '#24557e', '#46687e'],
  [0.62, '#4f8fd0', '#d8ecf2', '#5495bd', '#27567c', '#46687e'],
  [0.82, '#5e6ab0', '#f29a5e', '#7a6a96', '#323a66', '#333e5c'],
  [0.94, '#2c2c5e', '#c65e7a', '#4a4478', '#1e2248', '#22264a'],
  [1.0, '#141a38', '#3a3a66', '#232a4e', '#10142e', '#161a34'],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixHex(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const r = Math.round(lerp(ca[0], cb[0], t));
  const g = Math.round(lerp(ca[1], cb[1], t));
  const bl = Math.round(lerp(ca[2], cb[2], t));
  return `rgb(${r},${g},${bl})`;
}

export function paletteAt(clock) {
  let i = 0;
  while (i < SKY_STOPS.length - 2 && clock > SKY_STOPS[i + 1][0]) i++;
  const a = SKY_STOPS[i];
  const b = SKY_STOPS[i + 1];
  const t = clamp((clock - a[0]) / (b[0] - a[0]), 0, 1);
  return {
    zenith: mixHex(a[1], b[1], t),
    horizon: mixHex(a[2], b[2], t),
    waterTop: mixHex(a[3], b[3], t),
    waterDeep: mixHex(a[4], b[4], t),
    hill: mixHex(a[5], b[5], t),
    darkness: smoothstep(0.86, 1.0, clock),
    duskGlow: Math.exp(-Math.pow((clock - 0.9) / 0.09, 2)) + Math.exp(-Math.pow(clock / 0.07, 2)),
  };
}

// Fixed sparkle field so the water shimmers without flickering randomly.
const SPARKLES = [];
{
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 220; i++) {
    SPARKLES.push({ x: rand(), y: Math.pow(rand(), 1.6), phase: rand() * Math.PI * 2, size: 0.6 + rand() * 1.8 });
  }
}
const STARS = SPARKLES.slice(0, 90).map((s) => ({ x: s.x, y: s.y * 0.55, phase: s.phase }));

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 30);
  grad.addColorStop(0, pal.zenith);
  grad.addColorStop(1, pal.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, HORIZON_Y + 2);

  if (pal.darkness > 0.03) {
    for (const star of STARS) {
      const tw = 0.5 + 0.5 * Math.sin(state.time * 1.7 + star.phase);
      ctx.fillStyle = `rgba(240,244,255,${(pal.darkness * tw * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * VIEW.w, star.y * HORIZON_Y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun arcs east to west; the moon takes the last shift.
  const sunT = clamp(state.clock / 0.94, 0, 1);
  const sunX = lerp(150, 1130, sunT);
  const sunY = HORIZON_Y - Math.sin(sunT * Math.PI) * 300 - 26;
  if (state.clock < 0.96) {
    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 150);
    glow.addColorStop(0, `rgba(255,214,140,${0.5 + pal.duskGlow * 0.3})`);
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.duskGlow > 0.45 ? '#ffb35e' : '#fff3c8';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.clock > 0.84) {
    const moonT = (state.clock - 0.84) / 0.16;
    const moonX = lerp(1080, 880, moonT);
    const moonY = 120 - moonT * 40;
    ctx.fillStyle = `rgba(238,242,250,${0.35 + moonT * 0.65})`;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 21, 0, Math.PI * 2);
    ctx.arc(moonX + 10, moonY - 6, 17, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }

  // Drifting cloud banks, lit from below at the day's edges.
  ctx.fillStyle = `rgba(255,250,244,${0.2 - pal.darkness * 0.13})`;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + state.time * (4 + i)) % (VIEW.w + 320)) - 160;
    const cy = 62 + (i % 3) * 52;
    const w = 130 + (i % 4) * 36;
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.4, 0.08, 0.24], [0.42, 0.06, 0.26], [0.1, -0.14, 0.22]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * w, cy + oy * w, w * r, w * r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHills(ctx, state, pal) {
  // Far ridge.
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= VIEW.w; x += 32) {
    const y = HORIZON_Y - 64 - Math.sin(x * 0.004 + 1.2) * 42 - Math.sin(x * 0.011) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, HORIZON_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Near treeline with pine silhouettes.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 2);
  for (let x = 0; x <= VIEW.w; x += 24) {
    const y = HORIZON_Y - 16 - Math.sin(x * 0.006 + 4) * 20 - Math.abs(Math.sin(x * 0.09)) * 14;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, HORIZON_Y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.hill;
  ctx.lineWidth = 3;
  for (let i = 0; i < 42; i++) {
    const x = 18 + i * 31 + Math.sin(i * 7.3) * 8;
    const base = HORIZON_Y - 8 - Math.sin(x * 0.006 + 4) * 18;
    const hgt = 22 + ((i * 37) % 20);
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, base - hgt);
    ctx.stroke();
    ctx.fillStyle = pal.hill;
    ctx.beginPath();
    ctx.moveTo(x - 8, base - hgt * 0.35);
    ctx.lineTo(x, base - hgt - 8);
    ctx.lineTo(x + 8, base - hgt * 0.35);
    ctx.closePath();
    ctx.fill();
  }
  void state;
}

function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW.h);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.45, pal.waterDeep);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON_Y, VIEW.w, VIEW.h - HORIZON_Y);

  // Sun glitter path.
  const sunT = clamp(state.clock / 0.94, 0, 1);
  const sunX = lerp(150, 1130, sunT);
  if (state.clock < 0.97) {
    const glitter = ctx.createLinearGradient(sunX - 130, 0, sunX + 130, 0);
    glitter.addColorStop(0, 'rgba(255,205,130,0)');
    glitter.addColorStop(0.5, `rgba(255,205,130,${0.1 + pal.duskGlow * 0.16})`);
    glitter.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = glitter;
    ctx.fillRect(sunX - 130, HORIZON_Y, 260, VIEW.h - HORIZON_Y);
  }

  // Moving light flecks.
  for (const s of SPARKLES) {
    const y = HORIZON_Y + 8 + s.y * (VIEW.h - HORIZON_Y - 30);
    const x = ((s.x * VIEW.w + state.time * (6 + s.y * 22)) % (VIEW.w + 40)) - 20;
    const tw = 0.5 + 0.5 * Math.sin(state.time * 2.2 + s.phase + s.y * 9);
    const alpha = (0.05 + tw * 0.22) * (1 - pal.darkness * 0.55);
    ctx.fillStyle = `rgba(235,248,255,${alpha.toFixed(3)})`;
    const w = (5 + s.y * 26) * s.size;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 1.1 + s.y * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slow swell bands.
  ctx.strokeStyle = `rgba(255,255,255,${0.05 + pal.duskGlow * 0.03})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = HORIZON_Y + 34 + i * 48 + Math.sin(state.time * 0.7 + i * 1.7) * 4;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 40) {
      const yy = y + Math.sin(x * 0.012 + state.time * 1.1 + i * 2.2) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawSpotDecor(ctx, state, pal) {
  const spot = state.spotId;
  if (spot === 'reeds') {
    // Reed beds left and right of the sweet water.
    for (const baseX of [452, 1150]) {
      for (let i = 0; i < 26; i++) {
        const x = baseX + Math.sin(i * 12.9) * 46 + i * 2.2;
        const hgt = 74 + ((i * 41) % 58);
        const sway = Math.sin(state.time * 1.3 + i * 0.7) * 5;
        ctx.strokeStyle = i % 3 === 0 ? '#4a7a4e' : '#5d8f57';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(x, 640);
        ctx.quadraticCurveTo(x + sway * 0.4, 640 - hgt * 0.6, x + sway, 640 - hgt);
        ctx.stroke();
        if (i % 4 === 0) {
          ctx.fillStyle = '#7a5230';
          ctx.beginPath();
          ctx.ellipse(x + sway, 640 - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (spot === 'cove') {
    // Lily pads with two shy flowers.
    const pads = [[560, 612, 44], [660, 664, 56], [790, 622, 40], [920, 678, 62], [1040, 628, 46], [1140, 688, 54], [700, 716, 48], [980, 726, 58]];
    for (let i = 0; i < pads.length; i++) {
      const [x, y, r] = pads[i];
      const bob = Math.sin(state.time * 0.9 + i * 1.9) * 2.4;
      ctx.fillStyle = i % 2 ? '#3f7a4e' : '#4c8a58';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, r, r * 0.3, 0, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(x, y + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(24,52,34,0.5)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (i === 1 || i === 5) {
        ctx.fillStyle = '#f2b8c8';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + state.time * 0.05;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 8, y + bob - 5 + Math.sin(a) * 3, 8, 4.6, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f6d76e';
        ctx.beginPath();
        ctx.arc(x, y + bob - 5, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Deep channel: dark current streaks and a half-sunk snag.
    ctx.strokeStyle = 'rgba(16,34,58,0.35)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const y = 520 + i * 42;
      const x = 560 + ((i * 173 + state.time * 26) % 560);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 120, y + 5);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a3a2c';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(1188, 612);
    ctx.quadraticCurveTo(1206, 572, 1236, 566);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1210, 580);
    ctx.quadraticCurveTo(1222, 556, 1246, 550);
    ctx.stroke();
  }
  void pal;
}

function drawShadows(ctx, state) {
  const scene = state.scene;
  if (state.phase !== 'waiting' && state.phase !== 'charging') return;
  if (!scene.shadows.length) return;
  const { x: bx, y: by } = scene.bobber;
  for (const shadow of scene.shadows) {
    const x = bx + Math.cos(shadow.angle) * shadow.radius;
    const y = by + shadow.depth + Math.sin(shadow.angle) * shadow.radius * 0.16;
    const facing = Math.cos(shadow.angle + (shadow.speed > 0 ? Math.PI / 2 : -Math.PI / 2)) >= 0 ? 1 : -1;
    const alpha = shadow.isBiter ? 0.48 : 0.3;
    drawFish(ctx, shadow.shape, x, y, shadow.size, facing, state.time, {
      shadow: `rgba(14,32,44,${alpha})`,
      wagSpeed: 4.5,
      phase: shadow.angle,
    });
  }
}

function drawDockAndAngler(ctx, state, pal) {
  const { deckY, deckLeft, deckRight, anglerX } = DOCK;
  // Pilings into the water.
  ctx.fillStyle = '#4e3b28';
  for (const x of [deckLeft + 18, 150, 252, deckRight - 22]) {
    ctx.fillRect(x, deckY, 15, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(x + 7, deckY + 96 + Math.sin(state.time * 1.4 + x) * 2, 24, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e3b28';
  }
  // Deck planks.
  for (let i = 0; i < 9; i++) {
    const x = deckLeft + i * 36;
    ctx.fillStyle = i % 2 ? '#7d5c3a' : '#8a683f';
    ctx.fillRect(x, deckY - 12, 34, 14);
    ctx.fillStyle = 'rgba(40,26,14,0.5)';
    ctx.fillRect(x, deckY - 12, 34, 2.4);
  }
  ctx.fillStyle = '#5e452a';
  ctx.fillRect(deckLeft - 4, deckY + 2, deckRight - deckLeft + 10, 9);

  // The creel basket beside the angler, fuller as the day pays.
  const basketX = anglerX - 92;
  ctx.fillStyle = '#a87f45';
  ctx.beginPath();
  ctx.moveTo(basketX, deckY - 34);
  ctx.lineTo(basketX + 52, deckY - 34);
  ctx.lineTo(basketX + 44, deckY - 12);
  ctx.lineTo(basketX + 8, deckY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,20,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(basketX + 3, deckY - 28 + i * 6);
    ctx.lineTo(basketX + 49, deckY - 28 + i * 6);
    ctx.stroke();
  }
  if (state.creel.length > 0) {
    const top = state.creel[state.creel.length - 1];
    drawFish(ctx, speciesById(top.speciesId).shape, basketX + 26, deckY - 38, 54, 1, state.time, { tilt: -0.24, wagSpeed: 9 });
  }
  // Lantern on a post: the day's namesake, lit as light fails.
  const lanternX = deckLeft + 30;
  ctx.strokeStyle = '#4e3b28';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(lanternX, deckY - 12);
  ctx.lineTo(lanternX, deckY - 104);
  ctx.lineTo(lanternX + 30, deckY - 104);
  ctx.stroke();
  const lit = 0.25 + pal.darkness * 0.75 + pal.duskGlow * 0.3;
  if (lit > 0.3) {
    const glow = ctx.createRadialGradient(lanternX + 30, deckY - 84, 0, lanternX + 30, deckY - 84, 130);
    glow.addColorStop(0, `rgba(255,205,110,${0.42 * lit})`);
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lanternX + 30, deckY - 84, 130, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(lanternX + 19, deckY - 100, 22, 30);
  ctx.fillStyle = `rgba(255,214,130,${0.35 + lit * 0.65})`;
  ctx.fillRect(lanternX + 23, deckY - 95, 14, 20);

  // Angler: seated on a crate, hat, coat, boots. Rod bend follows the fight.
  const seatY = deckY - 12;
  ctx.fillStyle = '#6e5232';
  ctx.fillRect(anglerX - 26, seatY - 30, 52, 30);
  ctx.strokeStyle = 'rgba(40,26,14,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(anglerX - 26, seatY - 30, 52, 30);
  const fight = state.scene.fight;
  const lean = state.phase === 'fight' && fight ? fight.tension * 9 : state.phase === 'charging' ? -state.scene.power * 8 : 0;
  const hipX = anglerX + lean * 0.4;
  const hipY = seatY - 32;
  const shoulderX = anglerX + 6 + lean;
  const shoulderY = seatY - 86;
  // Legs and boots.
  ctx.strokeStyle = '#3f4a56';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(anglerX + 34, seatY - 26);
  ctx.lineTo(anglerX + 38, seatY - 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hipX - 8, hipY);
  ctx.lineTo(anglerX + 16, seatY - 22);
  ctx.lineTo(anglerX + 14, seatY - 2);
  ctx.stroke();
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(anglerX + 30, seatY - 8, 22, 8);
  ctx.fillRect(anglerX + 6, seatY - 8, 22, 8);
  // Coat.
  ctx.fillStyle = '#b8542e';
  ctx.beginPath();
  ctx.moveTo(hipX - 19, hipY + 4);
  ctx.quadraticCurveTo(shoulderX - 20, shoulderY + 16, shoulderX - 8, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX + 16, shoulderY - 8, shoulderX + 18, shoulderY + 18);
  ctx.quadraticCurveTo(hipX + 20, hipY + 2, hipX + 10, hipY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(120,48,20,0.55)';
  ctx.fillRect(shoulderX - 3, shoulderY, 5, 52);
  // Head and hat.
  const headX = shoulderX + 4;
  const headY = shoulderY - 24;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5e6e3a';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 9, 25, 6.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX - 1, headY - 15, 14, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#42522a';
  ctx.fillRect(headX - 15, headY - 13, 28, 4.5);
  // Arms to the rod grip.
  const gripX = anglerX + 44 + lean;
  const gripY = seatY - 62;
  ctx.strokeStyle = '#a34a28';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 26, gripX, gripY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 12);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 40, gripX - 14, gripY + 9);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Rod: a tapered curve whose bend is the fight, or the charge.
  let bend = 0;
  if (state.phase === 'fight' && fight) bend = fight.tension * 46;
  else if (state.phase === 'charging') bend = -state.scene.power * 30;
  else if (state.phase === 'waiting') bend = 6 + state.scene.bobber.dip * 9;
  const tipX = ROD_TIP.x + bend * 0.55;
  const tipY = ROD_TIP.y + Math.abs(bend) * 0.72;
  ctx.strokeStyle = '#3a2e22';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 20, gripY + 12);
  ctx.quadraticCurveTo(lerp(gripX, tipX, 0.55), lerp(gripY, tipY, 0.55) - 16 + bend * 0.4, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,70,48,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lerp(gripX, tipX, 0.5), lerp(gripY, tipY, 0.5) - 8 + bend * 0.3);
  ctx.quadraticCurveTo(lerp(gripX, tipX, 0.8), lerp(gripY, tipY, 0.8) - 4 + bend * 0.55, tipX, tipY);
  ctx.stroke();
  return { tipX, tipY, gripX, gripY };
}

function drawLineAndBobber(ctx, state, tip) {
  const scene = state.scene;
  const bait = baitById(state.baitId);
  ctx.strokeStyle = 'rgba(245,248,250,0.85)';
  ctx.lineWidth = 1.7;
  if (state.phase === 'ready' || state.phase === 'charging') {
    // Lure dangles from the tip, swinging with the charge.
    const swing = Math.sin(state.time * 2.2) * 7 + (state.phase === 'charging' ? -scene.power * 26 : 0);
    const lureX = tip.tipX + swing;
    const lureY = tip.tipY + 56;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo(tip.tipX + swing * 0.4, tip.tipY + 30, lureX, lureY);
    ctx.stroke();
    drawLure(ctx, lureX, lureY, bait.color, state.time);
    if (state.phase === 'charging') drawCastPreview(ctx, state, tip);
    return;
  }
  if (state.phase === 'flying') {
    const { x, y } = scene.lure;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + x) / 2, Math.min(tip.tipY, y) - 44, x, y);
    ctx.stroke();
    drawLure(ctx, x, y, bait.color, state.time);
    return;
  }
  if (state.phase === 'waiting') {
    const bob = scene.bobber;
    const bobY = bob.y + Math.sin(state.time * 2.6) * 2.4 + bob.dip * 7;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + bob.x) / 2, Math.max(tip.tipY, bobY) + 46, bob.x, bobY - 8);
    ctx.stroke();
    // Bobber: red top, white belly, stem.
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath();
    ctx.arc(bob.x, bobY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d83a2e';
    ctx.beginPath();
    ctx.arc(bob.x, bobY, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a2a22';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bob.x, bobY - 9);
    ctx.lineTo(bob.x, bobY - 19);
    ctx.stroke();
    ctx.fillStyle = '#f6d76e';
    ctx.beginPath();
    ctx.arc(bob.x, bobY - 20, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // The read: teasing dots, then the plunge mark.
    if (scene.nibble > 0 && scene.nibble < 4) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('·'.repeat(scene.nibble), bob.x, bobY - 34);
    } else if (scene.nibble >= 4) {
      const pulse = 1 + Math.sin(state.time * 16) * 0.14;
      ctx.save();
      ctx.translate(bob.x, bobY - 52);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd23e';
      ctx.strokeStyle = '#7a4a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5e3408';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
    return;
  }
  if (state.phase === 'fight' && scene.fight) {
    const fight = scene.fight;
    const species = speciesById(fight.speciesId);
    const mouthX = fight.fishX + (fight.fishX > DOCK.deckRight ? -34 : 34);
    const mouthY = fight.fishY - 6;
    // Taut line: straighter and brighter as tension climbs, trembling at the top.
    const tremble = fight.tension > 0.8 ? Math.sin(state.time * 60) * 2.2 : 0;
    const sag = (1 - clamp(fight.tension, 0, 1)) * 64;
    ctx.strokeStyle = fight.tension > 0.86 ? 'rgba(255,120,90,0.95)' : 'rgba(250,252,255,0.92)';
    ctx.lineWidth = 1.6 + fight.tension * 1.3;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + mouthX) / 2 + tremble, (tip.tipY + mouthY) / 2 + sag, mouthX, mouthY);
    ctx.stroke();
    // The fish itself: leaping clear or thrashing at the surface.
    const size = 86 + Math.cbrt(scene.hooked.kg) * 58;
    const leaping = fight.leap >= 0;
    const tilt = leaping ? lerp(-0.85, 0.75, fight.leap) : Math.sin(state.time * 7) * 0.16;
    if (!leaping) {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(fight.fishX, fight.fishY + 16, size * 0.52, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFish(ctx, species.shape, fight.fishX, fight.fishY, size, -1, state.time, {
      tilt,
      wagSpeed: leaping ? 13 : 10,
      wagAmp: 1.5,
    });
    drawLure(ctx, mouthX, mouthY, bait.color, state.time);
    return;
  }
  if (state.phase === 'catch' && scene.lastCatch) {
    const caught = scene.lastCatch;
    const species = speciesById(caught.speciesId);
    const lift = clamp((state.time - caught.at) / 0.7, 0, 1);
    const fishX = DOCK.deckRight + 66;
    const fishY = lerp(560, 420, lift) + Math.sin(state.time * 5) * 3;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + fishX) / 2, (tip.tipY + fishY) / 2 + 26, fishX - 30, fishY - 8);
    ctx.stroke();
    drawFish(ctx, species.shape, fishX, fishY, 66 + Math.cbrt(caught.kg) * 44, -1, state.time, {
      tilt: 0.5 + Math.sin(state.time * 6) * 0.12,
      wagSpeed: 11,
    });
  }
}

function drawLure(ctx, x, y, color, t) {
  const glow = color === '#7fe8a8';
  if (glow) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 26);
    halo.addColorStop(0, 'rgba(127,232,168,0.75)');
    halo.addColorStop(1, 'rgba(127,232,168,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 6, 9, Math.sin(t * 4) * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,44,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y + 11, 4.6, 0.2, Math.PI * 1.35);
  ctx.stroke();
}

function drawCastPreview(ctx, state, tip) {
  // Dotted arc to the landing ring, green inside the spot's sweet band.
  const spot = spotById(state.spotId);
  const reach = [0.78, 0.92, 1.08][state.gear.rod];
  const fraction = clamp(state.scene.power * reach, 0.06, 1);
  const target = bobberPoint(fraction, state.spotId);
  const inBand = fraction >= spot.castMin && fraction <= spot.castMax;
  ctx.fillStyle = inBand ? 'rgba(150,255,170,0.9)' : 'rgba(255,255,255,0.65)';
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const x = lerp(tip.tipX, target.x, t);
    const y = lerp(tip.tipY, target.y, t) - Math.sin(t * Math.PI) * 190;
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = inBand ? 'rgba(150,255,170,0.95)' : 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y, 30 + Math.sin(state.time * 6) * 4, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Sweet band hint on the water.
  const a = bobberPoint(spot.castMin, state.spotId);
  const b = bobberPoint(spot.castMax, state.spotId);
  ctx.strokeStyle = 'rgba(255,226,140,0.4)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 9]);
  ctx.beginPath();
  ctx.moveTo(a.x, (a.y + b.y) / 2 + 18);
  ctx.lineTo(b.x, (a.y + b.y) / 2 + 18);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawScene(ctx, state) {
  const pal = paletteAt(state.clock);
  drawSky(ctx, state, pal);
  drawHills(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawSpotDecor(ctx, state, pal);
  drawShadows(ctx, state);
  // Ripples under everything that floats.
  for (const r of state.ripples) {
    const alpha = (1 - r.age / r.life) * 0.75;
    ctx.strokeStyle = r.color.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tip = drawDockAndAngler(ctx, state, pal);
  drawLineAndBobber(ctx, state, tip);
  // Splash droplets on top.
  for (const p of state.particles) {
    const alpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = p.color.replace(/[\d.]+\)$/, `${(alpha * 0.95).toFixed(3)})`);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Night vignette so the lantern pool feels earned.
  if (pal.darkness > 0.02) {
    const vignette = ctx.createRadialGradient(340, 470, 180, 640, 420, 900);
    vignette.addColorStop(0, 'rgba(8,10,28,0)');
    vignette.addColorStop(1, `rgba(8,10,28,${(pal.darkness * 0.42).toFixed(3)})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}
