// The fishing itself: charging a cast, reading nibbles, and the tension duel.
// Layout constants live here so scene.js and hud.js agree on where things are.

import { clamp, lerp } from './rng.js';
import {
  BAITS, LINE_SNAP, ROD_CAST, ROD_TENSION, SPECIES,
  baitById, biteWeight, rollCatch, speciesById, spotById,
} from './species.js';
import { creelCapacity, freshScene, recordCatch, say } from './state.js';
import { sfx } from './audio.js';

export const VIEW = { w: 1280, h: 800 };
export const HORIZON_Y = 418;
export const DOCK = { deckY: 512, deckLeft: 36, deckRight: 356, anglerX: 292 };
export const ROD_TIP = { x: 428, y: 348 };
export const WATER_LEFT = 470;
export const WATER_RIGHT = 1218;

// Where the bobber floats for a given cast fraction and spot.
export function bobberPoint(castFraction, spotId) {
  const spot = spotById(spotId);
  const x = lerp(WATER_LEFT, WATER_RIGHT, castFraction);
  // Further casts sit higher on the water (perspective), deeper spots lower.
  const y = 604 - castFraction * 118 + spot.depth * 34;
  return { x, y };
}

export function spawnParticles(state, x, y, count, color, speed = 130, gravity = 420) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
    const v = state.rng.range(speed * 0.35, speed);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: state.rng.range(0.35, 0.8),
      age: 0,
      size: state.rng.range(1.6, 4.2),
      color,
      gravity,
    });
  }
}

export function spawnRipple(state, x, y, maxR = 46, color = 'rgba(255,255,255,0.55)') {
  state.ripples.push({ x, y, r: 4, maxR, age: 0, life: 1.15, color });
}

function advanceClock(state, amount) {
  state.clock = clamp(state.clock + amount, 0, 1);
}

// ---------------------------------------------------------------- casting

export function beginCharge(state) {
  if (state.phase !== 'ready' || state.overlay) return false;
  if (state.creel.length >= creelCapacity(state)) {
    say(state, 'The creel is full. Open the ledger (L) and sell the catch.');
    return false;
  }
  if (state.clock >= 0.995) {
    state.overlay = 'dayend';
    return false;
  }
  state.phase = 'charging';
  state.scene.power = 0;
  state.scene.powerDir = 1;
  return true;
}

export function releaseCast(state) {
  if (state.phase !== 'charging') return;
  const spot = spotById(state.spotId);
  const rodReach = ROD_CAST[state.gear.rod];
  const raw = state.scene.power * rodReach;
  const castFraction = clamp(raw, 0.06, 1);
  // Sweet band: the middle of the spot's range draws the better fish.
  const sweet = (spot.castMin + spot.castMax) / 2;
  const span = (spot.castMax - spot.castMin) / 2;
  const quality = clamp(1 - Math.abs(castFraction - sweet) / (span * 1.6), 0, 1);
  const target = bobberPoint(castFraction, state.spotId);
  state.scene.castX = castFraction;
  state.scene.castQuality = quality;
  state.scene.lure = {
    t: 0, x: ROD_TIP.x, y: ROD_TIP.y,
    fromX: ROD_TIP.x, fromY: ROD_TIP.y, toX: target.x, toY: target.y,
  };
  state.scene.bobber.visible = false;
  state.phase = 'flying';
  state.castsToday += 1;
  advanceClock(state, 0.012);
  sfx.cast();
  if (castFraction < spot.castMin) say(state, 'Short cast — the shallows at your feet. Still, fish are curious.');
  else if (castFraction > spot.castMax) say(state, 'Long cast, past the good water. Patience, then.');
  else if (quality > 0.8) say(state, 'A cast right into the sweet water. Watch the bobber.');
  else say(state, 'The bobber settles. Watch for the dip, then the plunge.');
}

function landLure(state) {
  const { toX, toY } = state.scene.lure;
  state.scene.bobber = { x: toX, y: toY, dip: 0, visible: true };
  state.phase = 'waiting';
  state.scene.splashAt = state.time;
  spawnParticles(state, toX, toY, 16, 'rgba(220,242,250,0.9)', 120);
  spawnRipple(state, toX, toY, 58);
  spawnRipple(state, toX, toY, 34);
  sfx.plop();
  scheduleBite(state);
  seedShadows(state);
}

// Decide who is down there and when they will commit.
function scheduleBite(state) {
  const bait = baitById(state.baitId);
  const pairs = [];
  for (const species of SPECIES) {
    const w = biteWeight(species, state.spotId, state.baitId, state.clock, state.scene.castQuality);
    if (w > 0) pairs.push([species, w * (1 + bait.rarityBias * (species.rarity - 1) * 0.35)]);
  }
  const scene = state.scene;
  if (pairs.length === 0) {
    scene.hooked = null;
    scene.biteAt = state.time + state.rng.range(6, 9);
    scene.nibble = 0;
    say(state, 'Nothing is feeding here at this hour. Try another spot or bait.');
    return;
  }
  const species = state.rng.weighted(pairs);
  scene.hooked = rollCatch(state.rng, species);
  const wait = state.rng.range(2.2, 5.2) / bait.appeal;
  scene.biteAt = state.time + wait;
  scene.nibble = 0;
  scene.nextNibbleAt = state.time + wait * state.rng.range(0.35, 0.6);
}

function seedShadows(state) {
  const scene = state.scene;
  scene.shadows = [];
  const count = state.rng.int(2, 4);
  for (let i = 0; i < count; i++) {
    scene.shadows.push({
      angle: state.rng.range(0, Math.PI * 2),
      radius: state.rng.range(70, 190),
      speed: state.rng.range(0.25, 0.6) * (state.rng.chance(0.5) ? 1 : -1),
      size: state.rng.range(46, 96),
      depth: state.rng.range(46, 130),
      shape: state.rng.pick(SPECIES).shape,
      bold: state.rng.range(0.3, 1),
    });
  }
  // The one that will bite circles closer and bolder than the rest.
  if (scene.hooked) {
    const species = speciesById(scene.hooked.speciesId);
    scene.shadows.push({
      angle: state.rng.range(0, Math.PI * 2),
      radius: 120,
      speed: 0.55,
      size: 60 + Math.cbrt(scene.hooked.kg) * 42,
      depth: 62,
      shape: species.shape,
      bold: 1,
      isBiter: true,
    });
  }
}

// ---------------------------------------------------------------- the bite

export function tryHook(state) {
  if (state.phase !== 'waiting') return;
  const scene = state.scene;
  if (scene.nibble >= 4 && scene.hooked) {
    startFight(state);
    return;
  }
  // Striking at a tease (or at nothing) spooks the water.
  sfx.splash(false);
  spawnParticles(state, scene.bobber.x, scene.bobber.y, 10, 'rgba(220,242,250,0.85)', 100);
  spawnRipple(state, scene.bobber.x, scene.bobber.y, 70);
  if (scene.nibble > 0) {
    say(state, 'Too eager — that was only a nibble. Wait for the plunge and the "!".');
    scene.hooked = null;
    scene.biteAt = state.time + state.rng.range(3.5, 6);
    scene.nibble = 0;
    scene.nextNibbleAt = state.time + 2;
    // A fresh fish may still wander in.
    scheduleBite(state);
    scene.biteAt = state.time + state.rng.range(3.5, 6.5);
  } else {
    say(state, 'You struck at empty water. The bobber bobs, unbothered.');
  }
}

function startFight(state) {
  const scene = state.scene;
  const species = speciesById(scene.hooked.speciesId);
  const weightFactor = clamp(Math.cbrt(scene.hooked.kg) / 1.6, 0.45, 1.9);
  scene.fight = {
    speciesId: species.id,
    distance: 1, // 1 = at the bobber, 0 = at the dock
    tension: 0.32,
    stamina: 1,
    strain: 0, // accumulated abuse; snaps the line at the line's limit
    slack: 0, // accumulated slack; the hook falls out
    surge: 0, // >0 while the fish runs
    surgeTimer: state.rng.range(1.2, 2.4),
    leap: 0, // 0..1 leap arc progress, -1 grounded
    leapTimer: state.rng.range(1.6, 3.2),
    fishX: scene.bobber.x,
    fishY: scene.bobber.y + 30,
    strength: species.fight * weightFactor,
    reelHeld: false,
    clickTimer: 0,
  };
  state.phase = 'fight';
  state.hookedToday += 1;
  sfx.hook();
  sfx.splash(true);
  spawnParticles(state, scene.bobber.x, scene.bobber.y, 30, 'rgba(225,245,252,0.95)', 190);
  spawnRipple(state, scene.bobber.x, scene.bobber.y, 90);
  say(state, `Hooked! Something ${species.fight > 0.7 ? 'heavy' : 'lively'} — hold to reel, ease off when it surges.`);
}

function endFightLost(state, reason) {
  const scene = state.scene;
  state.lostToday += 1;
  if (reason === 'snap') {
    sfx.snap();
    say(state, 'The line sang, then snapped. A stronger line would have held.');
  } else {
    sfx.escape();
    say(state, 'Too much slack — the hook slipped free. Keep gentle pressure on.');
  }
  spawnParticles(state, scene.fight.fishX, scene.fight.fishY, 18, 'rgba(220,242,250,0.9)', 130);
  state.scene = freshScene();
  state.phase = 'ready';
  advanceClock(state, 0.01);
  checkDayEnd(state);
}

function landFish(state) {
  const scene = state.scene;
  const caught = scene.hooked;
  const { species, news } = recordCatch(state, caught);
  scene.lastCatch = { ...caught, at: state.time };
  state.phase = 'catch';
  sfx.catchChime(species.rarity);
  sfx.splash(true);
  spawnParticles(state, DOCK.anglerX + 90, DOCK.deckY - 40, 34, 'rgba(255,236,180,0.95)', 170);
  say(state, `${species.name}, ${caught.kg.toFixed(2)} kg — into the creel (${state.creel.length}/${creelCapacity(state)}).`);
  for (const line of news) {
    say(state, line);
    sfx.quest();
  }
  advanceClock(state, 0.014);
}

export function dismissCatch(state) {
  if (state.phase !== 'catch') return;
  state.scene = freshScene();
  state.phase = 'ready';
  checkDayEnd(state);
  if (state.phase === 'ready' && !state.overlay) {
    say(state, 'Cast again, or open the ledger (L) to sell and shop.');
  }
}

export function checkDayEnd(state) {
  if (state.clock >= 0.995 && state.phase === 'ready') {
    state.overlay = 'dayend';
    say(state, 'Lantern-dark. Time to weigh the day.');
  }
}

// ---------------------------------------------------------------- per-frame

export function updateMechanics(state, dt, input) {
  const scene = state.scene;
  // Particles and ripples always drift, whatever the phase.
  for (const p of state.particles) {
    p.age += dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) {
    r.age += dt;
    r.r = 4 + (r.maxR - 4) * (r.age / r.life);
  }
  state.ripples = state.ripples.filter((r) => r.age < r.life);

  if (state.overlay || state.paused || state.showHelp) return;

  if (state.phase === 'charging') {
    scene.power += scene.powerDir * dt * 0.85;
    if (scene.power >= 1) { scene.power = 1; scene.powerDir = -1; }
    if (scene.power <= 0) { scene.power = 0; scene.powerDir = 1; }
  } else if (state.phase === 'flying') {
    const lure = scene.lure;
    lure.t += dt / 0.85;
    const t = clamp(lure.t, 0, 1);
    lure.x = lerp(lure.fromX, lure.toX, t);
    const arc = Math.sin(t * Math.PI) * 190;
    lure.y = lerp(lure.fromY, lure.toY, t) - arc;
    if (lure.t >= 1) landLure(state);
  } else if (state.phase === 'waiting') {
    updateWaiting(state, dt);
  } else if (state.phase === 'fight') {
    updateFight(state, dt, input);
  }
}

function updateWaiting(state, dt) {
  const scene = state.scene;
  const bobber = scene.bobber;
  // Shadows circle; the biter closes in as its moment nears.
  const timeToBite = scene.biteAt - state.time;
  for (const shadow of scene.shadows) {
    shadow.angle += shadow.speed * dt;
    if (shadow.isBiter) {
      const target = scene.nibble >= 4 ? 16 : clamp(30 + timeToBite * 26, 34, 150);
      shadow.radius = lerp(shadow.radius, target, dt * 1.6);
    }
  }
  // Nibble teases before the commitment.
  if (scene.hooked && scene.nibble < 4 && state.time >= scene.nextNibbleAt && timeToBite > 0.55) {
    scene.nibble = Math.min(3, scene.nibble + 1);
    scene.nextNibbleAt = state.time + state.rng.range(0.5, 1.1);
    bobber.dip = 1;
    sfx.nibble();
    spawnRipple(state, bobber.x, bobber.y, 30 + scene.nibble * 8);
  }
  if (scene.hooked && scene.nibble < 4 && timeToBite <= 0) {
    scene.nibble = 4;
    scene.biteWindow = state.time + clamp(1.15 - speciesById(scene.hooked.speciesId).rarity * 0.09, 0.62, 1.1);
    bobber.dip = 2.2;
    sfx.bite();
    spawnParticles(state, bobber.x, bobber.y, 12, 'rgba(225,245,252,0.9)', 110);
    spawnRipple(state, bobber.x, bobber.y, 64);
  }
  if (scene.nibble >= 4 && state.time > scene.biteWindow) {
    // Missed the window: it mouths the bait and drifts off.
    say(state, 'It spat the bait. The "!" is your moment — strike then.');
    sfx.escape();
    state.scene = freshScene();
    state.phase = 'ready';
    advanceClock(state, 0.01);
    checkDayEnd(state);
    return;
  }
  bobber.dip = Math.max(0, bobber.dip - dt * 2.4);
  // A long, fishless wait can be reeled in with the action button handled by input.
  if (!scene.hooked && state.time > scene.biteAt) {
    say(state, 'Nothing doing. Reel in and try different water.');
    state.scene = freshScene();
    state.phase = 'ready';
    checkDayEnd(state);
  }
}

function updateFight(state, dt, input) {
  const scene = state.scene;
  const fight = scene.fight;
  const rodKindness = ROD_TENSION[state.gear.rod];
  const snapLimit = LINE_SNAP[state.gear.line];
  fight.reelHeld = input.held;

  // Surge rhythm: the fish rests, gathers, then runs. Reading it is the game.
  fight.surgeTimer -= dt * (0.7 + fight.strength * 0.6);
  if (fight.surge <= 0 && fight.surgeTimer <= 0 && fight.stamina > 0.08) {
    fight.surge = state.rng.range(0.7, 1.3);
    fight.surgeTimer = state.rng.range(1.4, 2.8) * (1.5 - fight.stamina * 0.6);
    sfx.surge();
    spawnParticles(state, fight.fishX, fight.fishY, 14, 'rgba(225,245,252,0.9)', 150);
    spawnRipple(state, fight.fishX, Math.min(fight.fishY + 26, 700), 72);
  }
  if (fight.surge > 0) fight.surge -= dt;

  // Leaps near the surface when it still has spirit.
  fight.leapTimer -= dt;
  if (fight.leap < 0 && fight.leapTimer <= 0 && fight.distance < 0.75) {
    fight.leap = 0;
    fight.leapTimer = state.rng.range(2.0, 3.6);
    sfx.splash(false);
  }
  if (fight.leap >= 0) {
    fight.leap += dt / 0.72;
    if (fight.leap >= 1) {
      fight.leap = -1;
      sfx.splash(true);
      spawnParticles(state, fight.fishX, fight.fishY + 30, 22, 'rgba(225,245,252,0.95)', 170);
      spawnRipple(state, fight.fishX, fight.fishY + 34, 80);
    }
  }

  const surging = fight.surge > 0;
  const pull = fight.strength * (surging ? 1.55 : 0.62) * (0.35 + fight.stamina * 0.85);
  let tensionTarget;
  if (fight.reelHeld) {
    tensionTarget = 0.34 + pull * 0.52;
    fight.distance -= dt * (surging ? 0.012 : 0.085) * (1.25 - fight.strength * 0.45);
    fight.stamina -= dt * (surging ? 0.028 : 0.075);
    fight.clickTimer -= dt;
    if (fight.clickTimer <= 0) {
      fight.clickTimer = 0.09;
      sfx.reelClick();
    }
  } else {
    tensionTarget = 0.1 + pull * 0.3;
    fight.distance += dt * (surging ? 0.055 * fight.strength : 0.006);
    fight.stamina -= dt * 0.012;
  }
  fight.tension = lerp(fight.tension, clamp(tensionTarget / rodKindness, 0, 1.25), dt * 5.5);
  fight.distance = clamp(fight.distance, 0, 1);
  fight.stamina = clamp(fight.stamina, 0, 1);

  // Strain and slack: the two ways to lose, both telegraphed by the meter.
  if (fight.tension > 0.86) fight.strain += dt * (fight.tension - 0.86) * 4.4;
  else fight.strain = Math.max(0, fight.strain - dt * 0.55);
  if (fight.tension < 0.16) fight.slack += dt * (0.16 - fight.tension) * 2.6;
  else fight.slack = Math.max(0, fight.slack - dt * 0.8);

  if (fight.strain >= snapLimit * 0.34) { endFightLost(state, 'snap'); return; }
  if (fight.slack >= 0.3) { endFightLost(state, 'slack'); return; }

  // Fish position: from the bobber water toward the dock as distance closes.
  const startX = scene.bobber.x;
  const endX = DOCK.deckRight + 74;
  fight.fishX = lerp(endX, startX, fight.distance) + Math.sin(state.time * 2.1) * 16 * fight.stamina;
  const surfaceY = lerp(560, scene.bobber.y, fight.distance);
  if (fight.leap >= 0) {
    fight.fishY = surfaceY - Math.sin(fight.leap * Math.PI) * 128;
  } else {
    fight.fishY = surfaceY + 34 + Math.sin(state.time * 3.2) * 9;
  }
  if (state.rng.chance(dt * (surging ? 9 : 2.5))) {
    spawnParticles(state, fight.fishX, surfaceY, 3, 'rgba(225,245,252,0.9)', 110);
  }

  if (fight.distance <= 0.02 || (fight.stamina <= 0.02 && fight.distance < 0.3)) {
    landFish(state);
  }
}

// Reel in a waiting bobber without a fish (or give up on a slow spot).
export function reelIn(state) {
  if (state.phase !== 'waiting') return;
  say(state, 'Reeled in. The lake keeps its secrets a little longer.');
  state.scene = freshScene();
  state.phase = 'ready';
  advanceClock(state, 0.008);
  checkDayEnd(state);
}

export function cycleSpot(state, dir) {
  const ids = ['reeds', 'channel', 'cove'];
  const at = ids.indexOf(state.spotId);
  state.spotId = ids[(at + dir + ids.length) % ids.length];
  const spot = spotById(state.spotId);
  say(state, `${spot.name}: ${spot.blurb}`);
  sfx.uiClick();
}

export function cycleBait(state, dir) {
  const owned = BAITS.filter((b) => state.ownedBaits[b.id]);
  const at = owned.findIndex((b) => b.id === state.baitId);
  const next = owned[(at + dir + owned.length) % owned.length];
  state.baitId = next.id;
  say(state, `${next.name}: ${next.blurb}`);
  sfx.uiClick();
}
