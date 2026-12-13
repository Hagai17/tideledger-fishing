# Tideledger — a fishing day, written down

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Hagai17/tideledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Hagai17/tideledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Cast far into deep water, watch the float, strike on the bite — then land the
fish by *reading line tension*, not by mashing. Every catch is written into
the ledger with its species, weight and value, so each day ends with an honest
answer to "what was it worth?"

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit
http://localhost:8080). No network, no build step, keyboard + mouse.

- **Hold SPACE / mouse** — charge the cast; release to throw. Farther casts
  land in deeper water and meet heavier fish.
- **Watch the float.** A shadow circles in, nibbles tease, then the real bite
  dips the float with a splash and a **!** — tap SPACE to strike.
- **The fight:** hold to reel (tension climbs), release to ease (it falls).
  Keep the needle in the green sweet spot and the fish tires and comes to the
  net. Pin it in the red and the line frays toward a snap; let it go slack
  and the hook shakes free. Fish surge — telegraphed by a tail-flash — so
  ease off *before* the surge peaks.
- **1 / 2 / 3** — fishing spots: Old Dock, Reed Beds, Deep Channel.
- **B** — tackle shop. **L** — toggle the ledger. **N** — end the day.
  **H** — help.

## Systems

- **Twelve species**, each with its own silhouette, colours, pattern, weight
  range and price per kilo — from the Glass Minnow to the Tideledger
  Leviathan. Rarity (common / uncommon / rare / legendary) drives the bite
  table and the fight; trophy-weight fish pay a 1.5× bonus.
- **Three spots × four times of day.** Dawn and dusk bite best; lantern koi
  haunt the dock at first light, moonfish glow in the deep channel at night,
  and the golden carp only shows at dawn. The palette, sun/moon and water
  follow the hour.
- **Gear that changes the cast:** four rods (reach + drag softness), three
  lines (snap forgiveness), four baits (who bites). A legendary fish pays
  for the best rod outright.
- **Market orders** pinned to the board each morning — catch 2 ember trout
  before dusk, earn the bonus.
- **The ledger:** today's catches, the day's total weight and worth, personal
  bests, species completion (x/12), and an end-of-day summary that closes
  the books. Progress (coins, gear, lifetime ledger) saves in localStorage.
- **All art and sound are code:** canvas-painted lake, hills, reeds, dock,
  angler and fish; WebAudio synth for casts, plips, bites, creaking tension
  and catch arpeggios. Seeded RNG — `?seed=anything` reproduces a day.

## Layout

- `game/` — the playable game (static files, ES modules under `game/src/`)
  - `species-catalog.js` — the twelve fish and the bite table
  - `spots-and-times.js` — spots, day clock, sky palettes
  - `cast-and-reel.js` — cast/wait/bite/fight state machine, tension model
  - `catch-log.js` — the ledger, personal bests, market orders
  - `shop-and-gear.js` — rods, line, bait
  - `render-scene.js`, `render-fish.js`, `render-angler.js` — the painting
  - `hud-panels.js` — top bar, ledger panel, tension meter, shop, summary
  - `audio-synth.js`, `save-state.js`, `rng.js`, `shots.js`, `main.js`
- `screenshots/` — four real renders (`?shot=cover|shop|dusk|summary`)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server for `game/`

MIT licensed. An original game: its own names, art, sounds and rules.
