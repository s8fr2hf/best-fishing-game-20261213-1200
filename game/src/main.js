// Boot and the game loop: wire input verbs to mechanics, paint scene + HUD,
// and route every button the HUD painted back into state changes.

import { makeRng, seedFromQuery } from './rng.js';
import { BAITS, GEAR, baitById, spotById } from './species.js';
import { newGame, say, sellCreel, startNextDay } from './state.js';
import {
  beginCharge, cycleBait, cycleSpot, dismissCatch, reelIn,
  releaseCast, tryHook, updateMechanics,
} from './mechanics.js';
import { drawScene } from './scene.js';
import { drawHud } from './hud.js';
import { hitZone, makeInput } from './input.js';
import { applyShot } from './shots.js';
import { setMuted, sfx } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const state = newGame(makeRng(seedFromQuery(window.location.search)));
const shotName = params.get('shot');
if (shotName) applyShot(state, shotName);

let zones = [];

function pressAction() {
  if (state.overlay === 'dayend') {
    startNextDay(state);
    sfx.quest();
    return;
  }
  if (state.overlay || state.showHelp || state.paused) return;
  if (state.phase === 'ready') beginCharge(state);
  else if (state.phase === 'waiting') tryHook(state);
  else if (state.phase === 'catch') dismissCatch(state);
  // During 'fight', holding is the reel; updateMechanics reads input.held.
}

function releaseAction() {
  if (state.phase === 'charging' && !state.overlay) releaseCast(state);
}

function buyBait(id) {
  const bait = baitById(id);
  if (state.ownedBaits[id] || state.coins < bait.price) return;
  state.coins -= bait.price;
  state.ownedBaits[id] = true;
  state.baitId = id;
  say(state, `${bait.name} joins the bait box. ${bait.blurb}`);
  sfx.coin();
}

function buyGear(id) {
  const gear = GEAR.find((g) => g.id === id);
  const next = gear.levels[state.gear[id] + 1];
  if (!next || state.coins < next.price) return;
  state.coins -= next.price;
  state.gear[id] += 1;
  say(state, `${gear.name} upgraded: ${next.name}. ${next.blurb}`);
  sfx.coin();
}

function handleButton(id) {
  if (!id) return false;
  const [verb, arg] = id.split(':');
  if (verb === 'spot') {
    state.spotId = arg;
    const spot = spotById(arg);
    say(state, `${spot.name}: ${spot.blurb}`);
    sfx.uiClick();
  } else if (verb === 'bait') {
    state.baitId = arg;
    const bait = baitById(arg);
    say(state, `${bait.name}: ${bait.blurb}`);
    sfx.uiClick();
  } else if (verb === 'buyBait') buyBait(arg);
  else if (verb === 'buyGear') buyGear(arg);
  else if (verb === 'sell') {
    const coins = sellCreel(state);
    if (coins > 0) {
      say(state, `Sold the creel for ${coins} coins. The purse feels heavier.`);
      sfx.coin();
    }
  } else if (verb === 'ledger') {
    state.overlay = state.overlay === 'ledger' ? null : 'ledger';
    sfx.uiClick();
  } else if (verb === 'closeLedger') {
    state.overlay = null;
    sfx.uiClick();
  } else if (verb === 'help' || verb === 'closeHelp') {
    state.showHelp = !state.showHelp;
    sfx.uiClick();
  } else if (verb === 'mute') {
    state.muted = !state.muted;
    setMuted(state.muted);
    say(state, state.muted ? 'Sound off. Just the water, then.' : 'Sound on.');
  } else if (verb === 'dismissCatch') dismissCatch(state);
  else if (verb === 'nextDay') {
    startNextDay(state);
    sfx.quest();
  } else return false;
  return true;
}

const input = makeInput(canvas, {
  onPress: pressAction,
  onRelease: releaseAction,
  onPointerDown(x, y) {
    return handleButton(hitZone(zones, x, y));
  },
  onKey(key) {
    if (key === '1' || key === '2' || key === '3') {
      const spots = ['reeds', 'channel', 'cove'];
      if (!state.overlay) handleButton(`spot:${spots[Number(key) - 1]}`);
    } else if (key === 'q') {
      if (!state.overlay) cycleBait(state, -1);
    } else if (key === 'e') {
      if (!state.overlay) cycleBait(state, 1);
    } else if (key === 'a') {
      if (!state.overlay) cycleSpot(state, -1);
    } else if (key === 'd') {
      if (!state.overlay) cycleSpot(state, 1);
    } else if (key === 'r') {
      reelIn(state);
    } else if (key === 'l') {
      if (state.overlay !== 'dayend') handleButton('ledger');
    } else if (key === 'h') {
      handleButton('help');
    } else if (key === 'm') {
      handleButton('mute');
    } else if (key === 'p') {
      state.paused = !state.paused;
    } else if (key === 'escape') {
      state.overlay = state.overlay === 'ledger' ? null : state.overlay;
      state.showHelp = false;
    }
    void BAITS;
  },
});

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!state.paused) {
    state.time += dt;
    // Staged screenshot states hold their pose; the water still shimmers.
    if (!state.staged) updateMechanics(state, dt, input);
    else {
      for (const p of state.particles) p.age = Math.min(p.age + dt * 0.12, p.life * 0.45);
      for (const r of state.ripples) {
        r.age = Math.min(r.age + dt * 0.12, r.life * 0.5);
        r.r = 4 + (r.maxR - 4) * (r.age / r.life);
      }
    }
  }
  drawScene(ctx, state);
  zones = drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
