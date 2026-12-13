// The lake's catalogue: who lives where, what they eat, and what they are worth.
// Times are day fractions: 0 is first light (05:00), 1 is lantern-dark (21:00).

export const SPOTS = [
  {
    id: 'reeds',
    name: 'Reed Shallows',
    blurb: 'Warm, weedy, forgiving. Perch and carp cruise the stems.',
    depth: 0.35,
    castMin: 0.25,
    castMax: 0.62,
    tint: '#3f7d6b',
  },
  {
    id: 'channel',
    name: 'Deep Channel',
    blurb: 'Cold dark water over the old riverbed. Pike and catfish wait.',
    depth: 0.9,
    castMin: 0.55,
    castMax: 1.0,
    tint: '#274b73',
  },
  {
    id: 'cove',
    name: 'Lily Cove',
    blurb: 'Still pads, shy koi, and things that glow after dusk.',
    depth: 0.55,
    castMin: 0.35,
    castMax: 0.8,
    tint: '#3c6e5a',
  },
];

export const BAITS = [
  {
    id: 'worm',
    name: 'Garden Worm',
    blurb: 'Honest bait. Everything nibbles, nothing hurries.',
    price: 0,
    appeal: 1.0,
    rarityBias: 0,
    color: '#c96f5a',
  },
  {
    id: 'bread',
    name: 'Bread Crust',
    blurb: 'Carp and koi cannot resist a floating crust.',
    price: 14,
    appeal: 1.15,
    rarityBias: 0.4,
    color: '#e8d9a8',
  },
  {
    id: 'spinner',
    name: 'Brass Spinner',
    blurb: 'Flash and thump. Predators strike it hard.',
    price: 32,
    appeal: 1.3,
    rarityBias: 0.8,
    color: '#e0a83c',
  },
  {
    id: 'glowjig',
    name: 'Glow Jig',
    blurb: 'Charges in daylight, burns green at dusk. Strange fish love it.',
    price: 58,
    appeal: 1.2,
    rarityBias: 1.6,
    color: '#7fe8a8',
  },
];

// shape: which silhouette fish-art.js draws.
// spots: home water. window: [from, to] day fractions when it feeds.
// kg: [typical, spread]. fight: 0..1 stubbornness. price: coins per kg.
export const SPECIES = [
  {
    id: 'perch', name: 'Striped Perch', shape: 'perch', rarity: 1,
    spots: ['reeds', 'cove'], window: [0.02, 0.92], kg: [0.45, 0.35],
    fight: 0.25, price: 9, baits: ['worm', 'spinner'],
    note: 'Orange fins, jailbird stripes, first fish of many a childhood.',
  },
  {
    id: 'roach', name: 'Silver Roach', shape: 'roach', rarity: 1,
    spots: ['reeds', 'cove', 'channel'], window: [0.0, 1.0], kg: [0.3, 0.22],
    fight: 0.18, price: 7, baits: ['worm', 'bread'],
    note: 'A bright coin of a fish. The lake is full of them.',
  },
  {
    id: 'carp', name: 'Mirror Carp', shape: 'carp', rarity: 2,
    spots: ['reeds', 'cove'], window: [0.15, 0.85], kg: [2.6, 1.9],
    fight: 0.55, price: 11, baits: ['bread', 'worm'],
    note: 'Armoured in a few huge scales. Runs like a slow train.',
  },
  {
    id: 'pike', name: 'Northern Pike', shape: 'pike', rarity: 3,
    spots: ['channel', 'reeds'], window: [0.0, 0.45], kg: [3.4, 2.6],
    fight: 0.8, price: 16, baits: ['spinner', 'worm'],
    note: 'A green torpedo with a duckbill full of needles. Dawn hunter.',
  },
  {
    id: 'catfish', name: 'Mud Catfish', shape: 'catfish', rarity: 3,
    spots: ['channel'], window: [0.55, 1.0], kg: [4.8, 3.4],
    fight: 0.85, price: 14, baits: ['worm', 'glowjig'],
    note: 'Whiskers tasting the dark. It does not leap; it simply leaves.',
  },
  {
    id: 'koi', name: 'Painted Koi', shape: 'koi', rarity: 4,
    spots: ['cove'], window: [0.2, 0.8], kg: [1.8, 1.1],
    fight: 0.45, price: 42, baits: ['bread'],
    note: 'Somebody’s garden escapee, thriving. Worth more alive to collectors.',
  },
  {
    id: 'trout', name: 'Ember Trout', shape: 'trout', rarity: 3,
    spots: ['channel', 'cove'], window: [0.0, 0.3], kg: [1.1, 0.8],
    fight: 0.65, price: 24, baits: ['spinner', 'glowjig'],
    note: 'Spotted like sparks. Feeds only while the mist is on the water.',
  },
  {
    id: 'eel', name: 'Glass Eel', shape: 'eel', rarity: 2,
    spots: ['channel', 'reeds'], window: [0.7, 1.0], kg: [0.7, 0.5],
    fight: 0.5, price: 18, baits: ['worm', 'glowjig'],
    note: 'Nearly transparent, entirely unwilling to be held.',
  },
  {
    id: 'bream', name: 'Golden Bream', shape: 'bream', rarity: 2,
    spots: ['reeds', 'channel'], window: [0.3, 0.75], kg: [1.4, 0.9],
    fight: 0.35, price: 12, baits: ['bread', 'worm'],
    note: 'Deep-bodied and bronze. Turns sideways and sails against you.',
  },
  {
    id: 'sturgeon', name: 'Old Sturgeon', shape: 'sturgeon', rarity: 5,
    spots: ['channel'], window: [0.6, 1.0], kg: [9.5, 5.5],
    fight: 1.0, price: 38, baits: ['glowjig', 'worm'],
    note: 'Older than the dock, older than the village. A living fossil.',
  },
  {
    id: 'lantern', name: 'Lanternfish', shape: 'lantern', rarity: 4,
    spots: ['cove', 'channel'], window: [0.82, 1.0], kg: [0.55, 0.3],
    fight: 0.4, price: 55, baits: ['glowjig'],
    note: 'Carries its own light into the black water. Only at last light.',
  },
  {
    id: 'sunfish', name: 'Sunfish', shape: 'sunfish', rarity: 2,
    spots: ['cove', 'reeds'], window: [0.35, 0.7], kg: [0.35, 0.2],
    fight: 0.3, price: 15, baits: ['bread', 'spinner'],
    note: 'A hand-sized sunset with fins. Fights above its weight.',
  },
  {
    id: 'ghost', name: 'The Pale One', shape: 'ghost', rarity: 5,
    spots: ['cove'], window: [0.88, 1.0], kg: [2.2, 1.0],
    fight: 0.9, price: 120, baits: ['glowjig'],
    note: 'Every lake has one story. This lake’s story has fins.',
  },
];

export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    levels: [
      { name: 'Hazel Switch', price: 0, blurb: 'Bent from the hedge. Casts short, bends deep.' },
      { name: 'Split-Cane Rod', price: 45, blurb: 'Longer casts, kinder tension curve.' },
      { name: 'Carbon Lantern Rod', price: 120, blurb: 'Feather light, casts to the far shore.' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    levels: [
      { name: 'Twine', price: 0, blurb: 'Snaps if you bully it.' },
      { name: 'Braided Silk', price: 38, blurb: 'Forgives a surge or two.' },
      { name: 'Moonwire', price: 105, blurb: 'Nearly unbreakable. Nearly.' },
    ],
  },
  {
    id: 'creel', name: 'Creel', icon: 'creel',
    levels: [
      { name: 'Small Basket', price: 0, blurb: 'Holds 6 fish.' },
      { name: 'Wicker Creel', price: 30, blurb: 'Holds 10 fish.' },
      { name: 'Lantern Creel', price: 80, blurb: 'Holds 16 fish, keeps them calm.' },
    ],
  },
];

export const CREEL_CAPACITY = [6, 10, 16];
export const ROD_CAST = [0.78, 0.92, 1.08];
export const ROD_TENSION = [1.0, 1.18, 1.38];
export const LINE_SNAP = [1.0, 1.35, 1.8];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

export function baitById(id) {
  return BAITS.find((b) => b.id === id) || BAITS[0];
}

// How strongly a species wants to bite right now, 0 when it is not feeding.
export function biteWeight(species, spotId, baitId, dayFraction, castQuality) {
  if (!species.spots.includes(spotId)) return 0;
  const [from, to] = species.window;
  if (dayFraction < from || dayFraction > to) return 0;
  let weight = Math.pow(0.42, species.rarity - 1) * 10;
  if (species.baits.includes(baitId)) weight *= 2.6;
  else weight *= 0.35;
  // A cast that lands in the spot's sweet band draws the better fish.
  weight *= 0.55 + castQuality * (0.5 + species.rarity * 0.22);
  // Edges of the feeding window are the hungriest minutes.
  const edge = Math.min(dayFraction - from, to - dayFraction);
  if (edge < 0.06) weight *= 1.7;
  return weight;
}

export function rollCatch(rng, species) {
  const kg = Math.max(0.05, species.kg[0] + rng.bell() * species.kg[1]);
  const lengthCm = Math.round(14 + Math.cbrt(kg) * 26 + rng.range(-2, 2));
  const value = Math.max(1, Math.round(kg * species.price * rng.range(0.9, 1.15)));
  return { speciesId: species.id, kg, lengthCm, value };
}
