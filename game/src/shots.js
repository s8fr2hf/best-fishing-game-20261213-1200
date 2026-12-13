// Staged states for screenshots: each one is the real game, dealt a real hand
// and frozen at a telling moment. ?shot=reel|dawn|catch|ledger

import { bobberPoint, spawnParticles, spawnRipple } from './mechanics.js';
import { recordCatch, say } from './state.js';

function scatterSplash(state) {
  for (const p of state.particles) {
    const age = state.rng.range(0.08, 0.42);
    p.age = age;
    p.x += p.vx * age;
    p.y += p.vy * age + 0.5 * p.gravity * age * age;
  }
  for (const r of state.ripples) {
    r.age = r.life * 0.45;
    r.r = 4 + (r.maxR - 4) * 0.45;
  }
}

function stockTheDay(state) {
  state.coins = 137;
  state.ownedBaits = { worm: true, bread: true, spinner: true, glowjig: true };
  state.gear = { rod: 1, line: 1, creel: 1 };
  const earlier = [
    { speciesId: 'perch', kg: 0.62, lengthCm: 27, value: 6 },
    { speciesId: 'carp', kg: 3.1, lengthCm: 52, value: 34 },
    { speciesId: 'koi', kg: 1.9, lengthCm: 44, value: 80 },
    { speciesId: 'roach', kg: 0.34, lengthCm: 22, value: 3 },
    { speciesId: 'bream', kg: 1.5, lengthCm: 41, value: 18 },
    { speciesId: 'trout', kg: 1.2, lengthCm: 39, value: 29 },
    { speciesId: 'sunfish', kg: 0.4, lengthCm: 19, value: 6 },
  ];
  for (const fish of earlier) recordCatch(state, fish);
  state.castsToday = 11;
  state.hookedToday = 9;
  state.lostToday = 1;
  state.earnedToday = 64;
  state.quests[0].progress = 3;
  state.quests[0].done = true;
  state.quests[2].progress = 64;
}

function stageReel(state) {
  // Cover: dusk, a pike leaping on a hot line, creel already worth selling.
  stockTheDay(state);
  state.clock = 0.87;
  state.spotId = 'channel';
  state.baitId = 'spinner';
  state.phase = 'fight';
  const bobber = bobberPoint(0.78, 'channel');
  state.scene.bobber = { x: bobber.x, y: bobber.y, dip: 0, visible: true };
  state.scene.hooked = { speciesId: 'pike', kg: 4.6, lengthCm: 78, value: 74 };
  state.scene.fight = {
    speciesId: 'pike',
    distance: 0.42,
    tension: 0.9,
    stamina: 0.46,
    strain: 0.14,
    slack: 0,
    surge: 0.8,
    surgeTimer: 2,
    leap: 0.42,
    leapTimer: 3,
    fishX: 742,
    fishY: 456,
    strength: 0.95,
    reelHeld: false,
    clickTimer: 0,
  };
  spawnParticles(state, 742, 560, 26, 'rgba(225,245,252,0.95)', 180);
  spawnRipple(state, 742, 566, 92);
  spawnRipple(state, 742, 566, 56);
  scatterSplash(state);
  say(state, 'It surges! Ease off — red tension snaps the line.');
}

function stageDawn(state) {
  // First light: mid-charge, cast arc over reed shallows, shadows gathering.
  state.clock = 0.055;
  state.spotId = 'reeds';
  state.baitId = 'worm';
  state.coins = 24;
  state.phase = 'charging';
  state.scene.power = 0.52;
  state.scene.powerDir = 1;
  const bobber = bobberPoint(0.46, 'reeds');
  state.scene.bobber = { x: bobber.x, y: bobber.y, dip: 0, visible: false };
  state.scene.shadows = [
    { angle: 0.4, radius: 80, speed: 0.4, size: 104, depth: 52, shape: 'perch', bold: 1, isBiter: true },
    { angle: 2.4, radius: 150, speed: -0.3, size: 64, depth: 104, shape: 'roach', bold: 0.6 },
    { angle: 4.4, radius: 112, speed: 0.32, size: 132, depth: 66, shape: 'carp', bold: 0.8 },
    { angle: 5.6, radius: 196, speed: -0.24, size: 54, depth: 128, shape: 'sunfish', bold: 0.4 },
  ];
  say(state, 'Dawn on the Reed Shallows. Release in the gold band.');
}

function stageCatch(state) {
  // A painted koi on the card, creel counted, midday cove behind it.
  stockTheDay(state);
  state.clock = 0.52;
  state.spotId = 'cove';
  state.baitId = 'bread';
  const caught = { speciesId: 'koi', kg: 2.34, lengthCm: 49, value: 98 };
  recordCatch(state, caught);
  state.phase = 'catch';
  state.scene.lastCatch = { ...caught, at: state.time - 1 };
  spawnParticles(state, 430, 470, 22, 'rgba(255,236,180,0.95)', 150);
  scatterSplash(state);
  say(state, `Painted Koi, 2.34 kg — into the creel (${state.creel.length}/10).`);
}

function stageLedger(state) {
  // The day weighed: collection grid, shop, quests, earnings.
  stockTheDay(state);
  recordCatch(state, { speciesId: 'pike', kg: 4.6, lengthCm: 78, value: 74 });
  recordCatch(state, { speciesId: 'lantern', kg: 0.58, lengthCm: 24, value: 32 });
  state.clock = 0.9;
  state.spotId = 'channel';
  state.baitId = 'glowjig';
  state.phase = 'ready';
  state.overlay = 'ledger';
  say(state, 'Sell the creel, then spend it before lantern-dark.');
}

export function applyShot(state, name) {
  if (name === 'reel') stageReel(state);
  else if (name === 'dawn') stageDawn(state);
  else if (name === 'catch') stageCatch(state);
  else if (name === 'ledger') stageLedger(state);
  else return false;
  // Freeze the staged moment: mechanics must not wander off before the shutter.
  state.staged = true;
  return true;
}
