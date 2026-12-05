# STARFALL CARTOGRAPHER — chart 24 worlds, 96 sites, 48 relics in 72 days

[![competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/muhammadaldy198/starfall-cartographer-1546/rank.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/muhammadaldy198/starfall-cartographer-1546/reward.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)

You are the cartographer of the SV Starfall, chartered for 72 days to fill a
blank atlas. Twenty-four named worlds wait in six regions — Aurelian Reach,
Verdant Drift, Crimson Shoals, Violet Deep, Cyan Expanse and Ember Fringe —
each with four surface sites and two buried relics: 96 sites and 48 relics in
all. Every jump burns fuel and days, three named storms drift across the
chart and bite hull on the route, and ports sell fuel, repairs and five
refit systems. Contracts pay automatically as the atlas fills. Chart all 24
worlds before day 72 to become Grand Cartographer.

## How to play

- **Click a world** to select it; the dashed route shows its fuel and day cost.
- **T / Travel** burns to the selected world. **S / Scan** marks its 4 sites.
- **L / Land** sends rover SF-1 down; drive with **WASD or arrow keys** to each
  beacon to collect credits, science and relics. Recharge at the lander, **O**
  returns to orbit.
- **A** opens the atlas/codex, **R** the refit yard at a port, **M** the star
  map, **P** pauses, **N** mutes the WebAudio chimes. Tab cycles worlds.

The game is static files under `game/` with no build step and no network
requests: serve that folder with any static HTTP server and open `index.html`
in desktop Chrome. `main.ts` (Node 22+) copies `game/` and `screenshots/` to
`/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
`buildDossier` from `vendor/makefun-game.ts`.

## Source layout

- `game/src/world-data.js` — the 24 worlds, 6 regions, sites, relics, contracts, refits
- `game/src/state.js` — rules: travel, scanning, landing, contracts, refits, scoring
- `game/src/render-map.js` — star chart, planets, storms, route line, ship
- `game/src/render-surface.js` — rover surface mode, terrain, site beacons, lander
- `game/src/render-panels.js` — resource HUD, discovery log, atlas, refit yard, contracts
- `game/src/input.js` — keyboard and mouse, rover driving
- `game/src/audio.js` — lazy WebAudio chimes, no audio files
- `game/src/draw-kit.js` — shared canvas drawing helpers
- `game/src/main.js` — boot, frame loop, deterministic `?shot=1..4` scenes

MIT licensed; see `LICENSE`.
