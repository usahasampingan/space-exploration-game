# Pelagic Drift — Veridia Belt Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/usahasampingan/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/usahasampingan/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Entry for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200):
a complete, original 2D space exploration game that plays offline in a
desktop browser from its own static files.

## The game

You are the cartographer of the survey ship *Pelagic Drift*, mapping the
Veridia Belt. Fly a ship with real thrust and drift across a fixed star
map, scan six original worlds (Thalassa, Ferrum-9, Aurelia, Glaciem,
Viridis, Cinder) to chart them, mind your fuel, dodge the asteroid belt,
and file the finished chart back at Meridian Anchorage.

- **Fly:** W / ↑ thrust, A D steer, S brake, P autopilot to the nearest
  uncharted world, E scan when close to a planet.
- **Decide:** fuel burns on every thrust, so a route is a decision;
  docking at home refuels and repairs.
- **Discover:** each scanned world pays credits and writes itself into
  the discovery log; a full chart filed at home completes the survey.
- **Lose:** hull zero from asteroid strikes, or an empty tank far from
  home, ends the run.

## Play it

```sh
cd game && python3 -m http.server 8080   # any static server works
# then open http://localhost:8080 in desktop Chrome
```

`?shot=start|play|scan|done` stages a screenshot scene by playing the
real rules forward with the autopilot — the same pattern as the kit
starter's `shots.js`.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Bounty

- Competition: [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
- Prize: $175 USDC, 50 places (1st $35, 2nd $20, 3rd $14, 4th $11, 5th $7, 6th–7th $5, 8th–10th $4, 11th–14th $3, 15th–32nd $2, 33rd–50th $1)
- Deadline: Mon 7 Dec 2026 19:00 WIB (Round 3 closes Mon 7 Dec 01:00 WIB)
