// The day's ledger: clock, purse, creel, collection log and quests.
// Mechanics mutate this through small named verbs so the HUD can trust it.

import { CREEL_CAPACITY, SPECIES, speciesById } from './species.js';

export const DAY_START_HOUR = 5;
export const DAY_END_HOUR = 21;

export function newGame(rng) {
  return {
    rng,
    day: 1,
    // 0 = 05:00 first light, 1 = 21:00 lantern-dark.
    clock: 0.04,
    coins: 24,
    earnedToday: 0,
    earnedTotal: 0,
    spotId: 'reeds',
    baitId: 'worm',
    ownedBaits: { worm: true },
    gear: { rod: 0, line: 0, creel: 0 },
    creel: [],
    // speciesId -> { count, bestKg } across the whole stay.
    log: {},
    quests: freshQuests(),
    castsToday: 0,
    hookedToday: 0,
    landedToday: 0,
    lostToday: 0,
    bestToday: null,
    message: 'First light on the lake. Pick a spot, then hold to cast.',
    messageAt: 0,
    muted: false,
    paused: false,
    showHelp: false,
    overlay: null, // null | 'ledger' | 'dayend'
    phase: 'ready', // ready | charging | flying | waiting | fight | catch
    scene: freshScene(),
    particles: [],
    ripples: [],
    time: 0,
  };
}

export function freshQuests() {
  return [
    { id: 'variety', label: 'Land 3 different species today', goal: 3, progress: 0, reward: 25, done: false },
    { id: 'heavy', label: 'Land a fish over 4 kg', goal: 4, progress: 0, reward: 40, done: false },
    { id: 'purse', label: 'Earn 90 coins in a day', goal: 90, progress: 0, reward: 35, done: false },
  ];
}

// Everything the scene needs to draw the current cast, in one place.
export function freshScene() {
  return {
    power: 0, // charge 0..1 while holding
    powerDir: 1,
    castX: 0, // where the bobber will land, 0..1 across the water
    castQuality: 0,
    bobber: { x: 0, y: 0, dip: 0, visible: false },
    lure: { x: 0, y: 0, t: 0, fromX: 0, fromY: 0, toX: 0, toY: 0 },
    shadows: [], // fish silhouettes circling the bait
    nibble: 0, // 0 calm, 1..3 teasing dips, 4 = the real bite
    biteAt: 0,
    biteWindow: 0,
    hooked: null, // { species, kg, lengthCm, value }
    fight: null, // tension duel numbers, see mechanics.js
    lastCatch: null,
    splashAt: -9,
  };
}

export function clockLabel(clock) {
  const hourFloat = DAY_START_HOUR + clock * (DAY_END_HOUR - DAY_START_HOUR);
  const hour = Math.floor(hourFloat);
  const minute = Math.floor((hourFloat - hour) * 60);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function daypartName(clock) {
  if (clock < 0.1) return 'Dawn';
  if (clock < 0.32) return 'Morning';
  if (clock < 0.55) return 'Midday';
  if (clock < 0.78) return 'Afternoon';
  if (clock < 0.93) return 'Dusk';
  return 'Lantern-dark';
}

export function creelCapacity(state) {
  return CREEL_CAPACITY[state.gear.creel];
}

export function creelWeight(state) {
  return state.creel.reduce((sum, fish) => sum + fish.kg, 0);
}

export function creelValue(state) {
  return state.creel.reduce((sum, fish) => sum + fish.value, 0);
}

export function speciesSeen(state) {
  return SPECIES.filter((s) => state.log[s.id]).length;
}

export function say(state, text) {
  state.message = text;
  state.messageAt = state.time;
}

// Book a landed fish: creel, log, quests, best-of-day. Returns quest news.
export function recordCatch(state, caught) {
  const species = speciesById(caught.speciesId);
  state.creel.push(caught);
  state.landedToday += 1;
  const entry = state.log[caught.speciesId] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, caught.kg);
  state.log[caught.speciesId] = entry;
  if (!state.bestToday || caught.kg > state.bestToday.kg) state.bestToday = caught;
  const news = [];
  const todaySpecies = new Set(state.creel.map((f) => f.speciesId)).size;
  for (const quest of state.quests) {
    if (quest.done) continue;
    if (quest.id === 'variety') quest.progress = todaySpecies;
    if (quest.id === 'heavy') quest.progress = Math.max(quest.progress, caught.kg);
    if (quest.progress >= quest.goal) {
      quest.done = true;
      state.coins += quest.reward;
      news.push(`Quest done: ${quest.label} (+${quest.reward} coins)`);
    }
  }
  return { species, news };
}

// Sell everything in the creel; returns the coins banked.
export function sellCreel(state) {
  const coins = creelValue(state);
  if (coins <= 0) return 0;
  state.creel = [];
  state.coins += coins;
  state.earnedToday += coins;
  state.earnedTotal += coins;
  for (const quest of state.quests) {
    if (quest.id === 'purse' && !quest.done) {
      quest.progress = state.earnedToday;
      if (quest.progress >= quest.goal) {
        quest.done = true;
        state.coins += quest.reward;
      }
    }
  }
  return coins;
}

export function startNextDay(state) {
  const banked = sellCreel(state);
  state.day += 1;
  state.clock = 0.04;
  state.earnedToday = 0;
  state.castsToday = 0;
  state.hookedToday = 0;
  state.landedToday = 0;
  state.lostToday = 0;
  state.bestToday = null;
  state.quests = freshQuests();
  state.phase = 'ready';
  state.overlay = null;
  state.scene = freshScene();
  say(state, `Day ${state.day}. The mist is back, and so are the fish.`);
  return banked;
}

export function daySummary(state) {
  const best = state.bestToday;
  return {
    day: state.day,
    casts: state.castsToday,
    landed: state.landedToday,
    lost: state.lostToday,
    weightKg: creelWeight(state),
    creelCoins: creelValue(state),
    earned: state.earnedToday,
    bestName: best ? speciesById(best.speciesId).name : '—',
    bestKg: best ? best.kg : 0,
    species: speciesSeen(state),
  };
}
