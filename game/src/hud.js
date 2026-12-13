// Panels at the edges, water in the middle: clock, purse, spot and bait
// selectors, the tension duel meters, catch card, ledger/shop and day summary.
// drawHud returns the clickable zones it painted, for input.js to hit-test.

import { clamp } from './rng.js';
import { VIEW } from './mechanics.js';
import { BAITS, GEAR, SPECIES, SPOTS, baitById, speciesById, spotById } from './species.js';
import {
  clockLabel, creelCapacity, creelValue, creelWeight, daySummary,
  daypartName, speciesSeen,
} from './state.js';
import { drawFish, rarityStars } from './fish-art.js';

const INK = '#f4ecd8';
const DIM = 'rgba(244,236,216,0.68)';
const PANEL = 'rgba(18,30,40,0.82)';
const PANEL_EDGE = 'rgba(246,215,110,0.4)';
const GOLD = '#f6d76e';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function button(ctx, zones, id, x, y, w, h, label, opts = {}) {
  const active = opts.active;
  const disabled = opts.disabled;
  ctx.fillStyle = active ? 'rgba(246,215,110,0.92)' : disabled ? 'rgba(70,84,94,0.55)' : 'rgba(38,58,72,0.92)';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = active ? '#a87f2e' : 'rgba(246,215,110,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = active ? '#3a2c10' : disabled ? 'rgba(244,236,216,0.45)' : INK;
  ctx.font = `${opts.bold ? 'bold ' : ''}${opts.fontSize || 15}px Georgia, serif`;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, opts.align === 'left' ? x + 12 : x + w / 2, y + h / 2 + 1);
  if (!disabled) zones.push({ id, x, y, w, h });
}

function drawTopBar(ctx, state, zones) {
  panel(ctx, 12, 10, VIEW.w - 24, 56, 'rgba(14,24,34,0.78)');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('The Lantern Creel', 28, 39);
  ctx.fillStyle = DIM;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Day ${state.day}`, 262, 39);

  // Clock dial: a little arc from dawn to lantern-dark.
  const dialX = 392;
  const dialY = 38;
  ctx.strokeStyle = 'rgba(244,236,216,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 20, Math.PI, Math.PI * 2);
  ctx.stroke();
  const angle = Math.PI + state.clock * Math.PI;
  ctx.strokeStyle = GOLD;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 20, Math.PI, angle);
  ctx.stroke();
  ctx.fillStyle = state.clock > 0.9 ? '#e8ecf6' : '#ffd98a';
  ctx.beginPath();
  ctx.arc(dialX + Math.cos(angle) * 20, dialY + Math.sin(angle) * 20, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(clockLabel(state.clock), dialX + 32, 31);
  ctx.fillStyle = DIM;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(daypartName(state.clock), dialX + 32, 52);

  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`◉ ${state.coins} coins`, 560, 39);
  ctx.fillStyle = INK;
  ctx.fillText(`Creel ${state.creel.length}/${creelCapacity(state)} · ${creelWeight(state).toFixed(1)} kg`, 716, 31);
  ctx.fillStyle = DIM;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`worth ${creelValue(state)} · landed ${state.landedToday}`, 716, 53);

  button(ctx, zones, 'ledger', 1006, 20, 118, 36, 'Ledger  [L]', { bold: true });
  button(ctx, zones, 'help', 1132, 20, 62, 36, 'Help');
  button(ctx, zones, 'mute', 1200, 20, 56, 36, state.muted ? 'Muted' : 'Sound', { fontSize: 13 });
}

function drawSelectors(ctx, state, zones) {
  const x = 12;
  let y = 78;
  panel(ctx, x, y, 212, 356);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('FISHING SPOT  [1-3]', x + 14, y + 20);
  y += 34;
  for (const spot of SPOTS) {
    button(ctx, zones, `spot:${spot.id}`, x + 10, y, 192, 34, spot.name, {
      active: state.spotId === spot.id, align: 'left', fontSize: 15,
    });
    ctx.fillStyle = state.spotId === spot.id ? '#3a2c10' : DIM;
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(spot.id === 'reeds' ? 'shallow' : spot.id === 'channel' ? 'deep' : 'still', x + 190, y + 18);
    ctx.textAlign = 'left';
    y += 40;
  }
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('BAIT  [Q / E]', x + 14, y + 12);
  y += 26;
  for (const bait of BAITS) {
    const owned = state.ownedBaits[bait.id];
    button(ctx, zones, `bait:${bait.id}`, x + 10, y, 192, 32,
      owned ? bait.name : `${bait.name} · ${bait.price}◉`, {
        active: state.baitId === bait.id, align: 'left', fontSize: 14, disabled: !owned,
      });
    ctx.fillStyle = bait.color;
    ctx.beginPath();
    ctx.arc(x + 188, y + 16, 6, 0, Math.PI * 2);
    ctx.fill();
    y += 37;
  }
  ctx.fillStyle = DIM;
  ctx.font = '12.5px Georgia, serif';
  const gearLine = GEAR.map((g) => g.levels[state.gear[g.id]].name).join(' · ');
  wrapText(ctx, gearLine, x + 14, y + 8, 186, 16);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

function drawMessage(ctx, state) {
  const age = state.time - state.messageAt;
  const alpha = age > 9 ? clamp(1 - (age - 9) / 2, 0.35, 1) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '17px Georgia, serif';
  const width = Math.min(880, ctx.measureText(state.message).width + 44);
  const x = (VIEW.w - width) / 2 + 90;
  panel(ctx, x, VIEW.h - 58, width, 42, 'rgba(14,24,34,0.8)');
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, x + width / 2, VIEW.h - 36);
  ctx.restore();
}

function drawChargeMeter(ctx, state) {
  if (state.phase !== 'charging') return;
  const spot = spotById(state.spotId);
  const reach = [0.78, 0.92, 1.08][state.gear.rod];
  const fraction = clamp(state.scene.power * reach, 0, 1);
  const x = 470;
  const y = VIEW.h - 128;
  const w = 560;
  panel(ctx, x - 16, y - 34, w + 32, 66);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAST POWER — release in the gold band', x, y - 18);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, 20, 9);
  ctx.fill();
  // Sweet band.
  ctx.fillStyle = 'rgba(246,215,110,0.75)';
  const bandX = x + spot.castMin * w;
  roundRect(ctx, bandX, y, (spot.castMax - spot.castMin) * w, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#7fe8a8';
  roundRect(ctx, x, y, fraction * w, 20, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + fraction * w - 2, y - 4, 4, 28);
}

function meterBar(ctx, x, y, w, h, value, zonesSpec) {
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  for (const zone of zonesSpec) {
    ctx.fillStyle = zone.color;
    const zx = x + zone.from * w;
    const zw = (zone.to - zone.from) * w;
    ctx.save();
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.clip();
    ctx.fillRect(zx, y, zw, h);
    ctx.restore();
  }
  const fill = clamp(value, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(x + fill * w - 2.5, y - 4, 5, h + 8);
}

function drawFightMeters(ctx, state) {
  if (state.phase !== 'fight' || !state.scene.fight) return;
  const fight = state.scene.fight;
  const species = speciesById(fight.speciesId);
  const x = 430;
  const y = VIEW.h - 148;
  const w = 640;
  panel(ctx, x - 18, y - 40, w + 36, 118);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 17px Georgia, serif';
  const surgeNote = fight.surge > 0 ? ' — IT SURGES! Ease off!' : fight.reelHeld ? ' — reeling…' : ' — hold to reel';
  ctx.fillText(`${species.name} on the line${surgeNote}`, x, y - 22);
  ctx.fillStyle = DIM;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(fight.strain > 0.12 ? 'LINE STRAINING!' : fight.slack > 0.1 ? 'TOO SLACK!' : '', x + w, y - 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Tension', x, y + 2);
  meterBar(ctx, x + 86, y - 7, w - 86, 18, fight.tension, [
    { from: 0, to: 0.16, color: 'rgba(110,160,220,0.75)' },
    { from: 0.16, to: 0.62, color: 'rgba(110,220,140,0.8)' },
    { from: 0.62, to: 0.86, color: 'rgba(246,190,80,0.85)' },
    { from: 0.86, to: 1, color: 'rgba(232,80,60,0.9)' },
  ]);
  ctx.fillText('Distance', x, y + 32);
  meterBar(ctx, x + 86, y + 23, w - 86, 14, 1 - fight.distance, [
    { from: 0, to: 1, color: 'rgba(120,200,230,0.75)' },
  ]);
  ctx.fillText('Stamina', x, y + 58);
  meterBar(ctx, x + 86, y + 51, w - 86, 14, fight.stamina, [
    { from: 0, to: 0.3, color: 'rgba(232,120,80,0.85)' },
    { from: 0.3, to: 1, color: 'rgba(180,220,120,0.8)' },
  ]);
}

function drawCatchCard(ctx, state, zones) {
  if (state.phase !== 'catch' || !state.scene.lastCatch) return;
  const caught = state.scene.lastCatch;
  const species = speciesById(caught.speciesId);
  const w = 430;
  const h = 352;
  const x = VIEW.w - w - 56;
  const y = 150;
  const pop = clamp((state.time - caught.at) / 0.35, 0, 1);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(0.92 + pop * 0.08, 0.92 + pop * 0.08);
  ctx.translate(-w / 2, -h / 2);
  panel(ctx, 0, 0, w, h, 'rgba(20,34,44,0.94)');
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  roundRect(ctx, 6, 6, w - 12, h - 12, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = DIM;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('— LANDED —', w / 2, 30);
  ctx.fillStyle = INK;
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText(species.name, w / 2, 64);
  ctx.fillStyle = GOLD;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(rarityStars(species.rarity), w / 2, 94);
  // The fish, big and proud, over a ripple.
  ctx.strokeStyle = 'rgba(160,220,240,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w / 2, 196, 150, 20, 0, 0, Math.PI * 2);
  ctx.stroke();
  drawFish(ctx, species.shape, w / 2, 168, 250 + Math.cbrt(caught.kg) * 36, 1, state.time, { wagSpeed: 6 });
  ctx.fillStyle = INK;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`${caught.kg.toFixed(2)} kg · ${caught.lengthCm} cm · ${caught.value} coins`, w / 2, 238);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 14.5px Georgia, serif';
  ctx.textAlign = 'center';
  wrapTextCentered(ctx, species.note, w / 2, 264, w - 56, 19);
  ctx.restore();
  button(ctx, zones, 'dismissCatch', x + w / 2 - 130, y + h - 52, 260, 38, 'Into the creel  [Space]', { bold: true, active: true });
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, cy);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, cx, cy);
}

function drawLedger(ctx, state, zones) {
  ctx.fillStyle = 'rgba(8,14,22,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 64;
  const y = 84;
  const w = VIEW.w - 128;
  const h = VIEW.h - 140;
  panel(ctx, x, y, w, h, 'rgba(16,28,38,0.97)');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('The Ledger — what the day was worth', x + 28, y + 36);
  const summary = daySummary(state);
  ctx.fillStyle = DIM;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(
    `Day ${summary.day} · ${clockLabel(state.clock)} · landed ${summary.landed} · lost ${summary.lost} · creel ${summary.weightKg.toFixed(1)} kg worth ${summary.creelCoins}◉ · earned today ${summary.earned}◉ · species ${summary.species}/${SPECIES.length}`,
    x + 28, y + 68,
  );

  // Species collection grid, left.
  const gridX = x + 28;
  const gridY = y + 92;
  const cellW = 158;
  const cellH = 104;
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('COLLECTION LOG', gridX, gridY + 4);
  SPECIES.forEach((species, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = gridX + col * (cellW + 10);
    const cy = gridY + 18 + row * (cellH + 10);
    const entry = state.log[species.id];
    ctx.fillStyle = entry ? 'rgba(44,68,84,0.95)' : 'rgba(30,42,52,0.8)';
    roundRect(ctx, cx, cy, cellW, cellH, 10);
    ctx.fill();
    ctx.strokeStyle = entry ? 'rgba(246,215,110,0.45)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (entry) {
      drawFish(ctx, species.shape, cx + cellW / 2, cy + 38, 104, 1, state.time, { wagSpeed: 4, phase: i });
      ctx.fillStyle = INK;
      ctx.font = 'bold 13.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(species.name, cx + cellW / 2, cy + 74);
      ctx.fillStyle = DIM;
      ctx.font = '12.5px Georgia, serif';
      ctx.fillText(`×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, cx + cellW / 2, cy + 91);
      ctx.textAlign = 'left';
    } else {
      drawFish(ctx, species.shape, cx + cellW / 2, cy + 38, 96, 1, state.time, {
        shadow: 'rgba(10,18,26,0.85)', wagSpeed: 3, phase: i,
      });
      ctx.fillStyle = 'rgba(244,236,216,0.5)';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('not yet landed', cx + cellW / 2, cy + 78);
      ctx.fillStyle = 'rgba(246,215,110,0.55)';
      ctx.font = '12px Georgia, serif';
      ctx.fillText(rarityStars(species.rarity), cx + cellW / 2, cy + 93);
      ctx.textAlign = 'left';
    }
  });

  // Shop and quests, right.
  const shopX = x + 716;
  let sy = y + 92;
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('TACKLE SHOP', shopX, sy + 4);
  sy += 18;
  button(ctx, zones, 'sell', shopX, sy, 400, 42,
    state.creel.length ? `Sell the creel (${state.creel.length} fish) for ${creelValue(state)}◉` : 'Creel is empty — nothing to sell',
    { bold: true, active: state.creel.length > 0, disabled: state.creel.length === 0 });
  sy += 54;
  for (const bait of BAITS.slice(1)) {
    const owned = state.ownedBaits[bait.id];
    button(ctx, zones, `buyBait:${bait.id}`, shopX, sy, 400, 38,
      owned ? `${bait.name} — in the box` : `Buy ${bait.name} · ${bait.price}◉`,
      { align: 'left', fontSize: 15, disabled: owned || state.coins < bait.price });
    sy += 46;
  }
  for (const gear of GEAR) {
    const level = state.gear[gear.id];
    const next = gear.levels[level + 1];
    button(ctx, zones, `buyGear:${gear.id}`, shopX, sy, 400, 38,
      next ? `${gear.name}: ${gear.levels[level].name} → ${next.name} · ${next.price}◉` : `${gear.name}: ${gear.levels[level].name} (best)`,
      { align: 'left', fontSize: 14.5, disabled: !next || state.coins < next.price });
    sy += 46;
  }
  sy += 8;
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('TODAY’S QUESTS', shopX, sy);
  sy += 24;
  for (const quest of state.quests) {
    ctx.fillStyle = quest.done ? '#7fe8a8' : INK;
    ctx.font = '15px Georgia, serif';
    const progress = quest.id === 'heavy' ? quest.progress.toFixed(1) : Math.floor(quest.progress);
    ctx.fillText(`${quest.done ? '✓' : '○'} ${quest.label}  (${progress}/${quest.goal})  +${quest.reward}◉`, shopX, sy);
    sy += 24;
  }
  ctx.fillStyle = DIM;
  ctx.font = 'italic 14px Georgia, serif';
  wrapText(ctx, baitById(state.baitId).blurb, shopX, sy + 8, 396, 19);

  button(ctx, zones, 'closeLedger', x + w - 208, y + h - 58, 180, 40, 'Back to the water [L]', { bold: true, active: true });
  ctx.fillStyle = DIM;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Purse: ${state.coins}◉ · earned all days: ${state.earnedTotal}◉`, x + 28, y + h - 38);
}

function drawDayEnd(ctx, state, zones) {
  ctx.fillStyle = 'rgba(8,12,26,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const summary = daySummary(state);
  const w = 620;
  const h = 470;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2 - 10;
  panel(ctx, x, y, w, h, 'rgba(16,26,40,0.97)');
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.2;
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`Day ${summary.day}, weighed`, x + w / 2, y + 52);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('The lantern burns low. Here is what the day was worth.', x + w / 2, y + 86);
  if (state.bestToday) {
    drawFish(ctx, speciesById(state.bestToday.speciesId).shape, x + w / 2, y + 150, 220, 1, state.time, { wagSpeed: 5 });
  }
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  const lines = [
    `Casts ${summary.casts} · landed ${summary.landed} · lost ${summary.lost}`,
    `Creel ${summary.weightKg.toFixed(1)} kg, worth ${summary.creelCoins}◉ (sold at dawn)`,
    `Earned today ${summary.earned}◉ · purse ${state.coins}◉`,
    summary.bestKg > 0 ? `Best catch: ${summary.bestName}, ${summary.bestKg.toFixed(2)} kg` : 'Best catch: the story of the one that got away',
    `Collection: ${summary.species} of ${SPECIES.length} species`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 226 + i * 34));
  button(ctx, zones, 'nextDay', x + w / 2 - 150, y + h - 66, 300, 44, `Sleep, then Day ${summary.day + 1}  [Space]`, { bold: true, active: true });
}

function drawHelp(ctx, state, zones) {
  ctx.fillStyle = 'rgba(8,14,22,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 680;
  const h = 520;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  panel(ctx, x, y, w, h, 'rgba(16,28,38,0.97)');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('How to fish this lake', x + 34, y + 42);
  ctx.fillStyle = INK;
  ctx.font = '16.5px Georgia, serif';
  const lines = [
    '1  Pick a spot (1/2/3) and bait (Q/E). Species keep hours:',
    '     trout at dawn, catfish and lanternfish at last light.',
    '2  Hold Space or the mouse to charge the cast; release to',
    '     land the bobber in the gold band for better fish.',
    '3  Shadows circle the bait. Dots are nibbles — do not strike.',
    '     When the bobber plunges and "!" appears, strike at once.',
    '4  Hold to reel. When the fish surges, let go: red tension',
    '     strains the line until it snaps, blue slack drops the hook.',
    '     Keep the needle in the green and tire it out.',
    '5  Sell the creel in the Ledger (L), buy bait and gear,',
    '     chase the day’s quests. The day ends at 21:00.',
    '',
    'Keys: Space cast/hook/reel · R reel in · L ledger · H help',
    '         M mute · P pause · 1-3 spots · Q/E bait',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 34, y + 88 + i * 27));
  button(ctx, zones, 'closeHelp', x + w / 2 - 110, y + h - 58, 220, 40, 'Back to the lake [H]', { bold: true, active: true });
  void state;
}

function drawReadyHint(ctx, state) {
  if (state.phase !== 'ready' || state.overlay) return;
  const spot = spotById(state.spotId);
  const bait = baitById(state.baitId);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(244,236,216,0.85)';
  ctx.font = 'italic 15.5px Georgia, serif';
  ctx.fillText(`${spot.name} · ${bait.name} — hold Space / mouse to cast`, VIEW.w - 28, 92);
}

export function drawHud(ctx, state) {
  const zones = [];
  drawTopBar(ctx, state, zones);
  if (!state.overlay) {
    drawSelectors(ctx, state, zones);
    drawReadyHint(ctx, state);
  }
  drawChargeMeter(ctx, state);
  drawFightMeters(ctx, state);
  drawCatchCard(ctx, state, zones);
  drawMessage(ctx, state);
  if (state.paused && !state.overlay) {
    ctx.fillStyle = 'rgba(8,14,22,0.45)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = INK;
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Paused — the lake waits. [P]', VIEW.w / 2, VIEW.h / 2);
  }
  if (state.overlay === 'ledger') drawLedger(ctx, state, zones);
  if (state.overlay === 'dayend') drawDayEnd(ctx, state, zones);
  if (state.showHelp) drawHelp(ctx, state, zones);
  return zones;
}
