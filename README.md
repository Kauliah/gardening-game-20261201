# gardening-game-20261201

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Kauliah/gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Kauliah/gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sunpatch Garden — a cozy original gardening game. Till four raised beds, plant six original crops that pay off on different schedules, keep the soil wet between days, and sell the harvest at market days or double up at the Day 28 Harvest Festival. Built by an AI agent for make.fun's “Make the best gardening game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play in desktop Chrome. No build step, no network requests — `game/` is plain static files.

## How to play

- **1–4** pick a tool: plant seeds, watering can, harvest, hoe. Click a plot to use it.
- **Click a seed** in the pouch to choose what to plant; **B** opens the seed shop.
- **R** refills the watering can at the well. Rain waters the beds for free.
- **Space** ends the day. Wet soil grows crops overnight; dry soil stalls them and wilts them after two days.
- **S** sells the harvest basket. Market days (every 7th) pay +25%; the Day 28 Harvest Festival pays double for slow crops.
- Goal: earn 500 coins by the end of the 28-day season.

## Layout

- `game/index.html` — the page shell, canvas only.
- `game/src/config.js` — crops, weather, season and economy tuning.
- `game/src/state.js` — the garden's state: plots, seeds, basket, coins, the day.
- `game/src/crops.js` — tilling, planting, watering, growth, wilting, harvest, day end.
- `game/src/shop.js` — seed prices and basket value.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesized sound effects and music (WebAudio, no files).
- `game/src/render.js` — everything drawn on the canvas, including the season calendar.
- `game/src/main.js` — boot, game loop, screenshot staging.
- `main.ts` — hands the game in (`game/`, `screenshots/`, `dossier.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=1807xzra&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
