# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/s8fr2hf/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/s8fr2hf/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# The Lantern Creel

A dawn-to-dusk fishing day on a quiet lake. You have one dock, one lantern,
a basket that fills, and sixteen hours of light that will not wait. Thirteen
species keep their own hours across three spots — ember trout in the dawn
mist, painted koi among the lily pads, a lanternfish that only rises when
the light is nearly gone, and something pale that the village only whispers
about. Sell the creel, buy better tackle, chase the day's quests, and weigh
what the day was worth when the lantern takes over from the sun.

## How to play

1. **Pick your water.** Three spots (Reed Shallows, Deep Channel, Lily Cove)
   and four baits (worm, bread crust, brass spinner, glow jig). Species
   feed at certain hours and favour certain baits, so the clock matters as
   much as the cast.
2. **Cast.** Hold Space or the mouse to charge; release to land the bobber
   in the gold band. A cast into the sweet water draws the better fish.
3. **Read the bite.** Fish shadows circle the bait. Dots above the bobber
   are nibbles — striking then spooks the water. When the bobber plunges
   and the "!" appears, strike at once.
4. **Fight with feel, not mashing.** Hold to reel and tire the fish out.
   When it surges, let go: red tension strains the line until it snaps,
   blue slack lets the hook fall out. Keep the needle in the green.
5. **Weigh the day.** Landed fish fill the creel and the collection log.
   Open the Ledger to sell, buy bait, and upgrade rod, line and creel.
   At 21:00 the day is weighed and tomorrow's mist rolls in.

## Controls

| Input | Action |
| --- | --- |
| Space / mouse hold | Charge cast · strike at the bite · reel |
| 1 / 2 / 3 | Choose fishing spot |
| Q / E | Cycle bait |
| R | Reel in a waiting bobber |
| L | Ledger (collection log, shop, quests) |
| H | Help |
| M | Mute |
| P | Pause |

Everything is also clickable: spot and bait selectors, ledger, shop.

## Run it

Requires Node 22 or newer. No dependencies, no build step.

```sh
node serve.ts
```

Then open the printed address (by default http://localhost:8080) in a
desktop browser. The game itself is the static site in `game/` and runs
fully offline; sound is synthesized with WebAudio, all art is canvas paths.

Add `?seed=7` to the address to fish the same lake every time, or
`?shot=reel`, `?shot=dawn`, `?shot=catch`, `?shot=ledger` to see the staged
moments used for the screenshots.

## Layout

- `game/src/species.js` — spots, baits, gear, and the thirteen species
- `game/src/mechanics.js` — casting, nibbles, and the tension duel
- `game/src/scene.js` — sky, water, dock, angler, line
- `game/src/fish-art.js` — every species drawn by hand in canvas paths
- `game/src/hud.js` — clock, selectors, meters, catch card, ledger
- `game/src/state.js` — the day's ledger: clock, purse, creel, quests
- `main.ts` — copies `game/` and `screenshots/` to the output directory
  and writes `dossier.json` with the vendored make.fun library

MIT licensed; see `LICENSE`.
