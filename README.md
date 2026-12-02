[![MakeFun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/xnightgarap-95jp/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/xnightgarap-95jp/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Sprout Hollow — a four-season garden

A complete, original gardening game for the [best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on make.fun. It runs offline in a desktop browser from static files, with no network requests, and is played with keyboard and mouse.

## How to play

Plant seeds in four beds of six plots, keep the soil watered, and harvest each crop when it is ready. Every crop has its own schedule and its own favourite season:

| Crop | Days to grow | Favourite season | Sells for |
| --- | --- | --- | --- |
| Moon Pea | 2 | Spring | 6 coins |
| Ember Carrot | 3 | Summer | 9 coins |
| Star Berry | 4 | Autumn | 12 coins |
| Cloud Pumpkin | 5 | Winter | 16 coins |

- A crop grows overnight only on soil wet enough (moisture 40 or more). Watering sets a plot to full, and moisture falls by half each night, so water carries between days but never forever.
- A crop in its favourite season grows twice as fast and sells for half as much again. Choosing what to plant now against what the season rewards is the whole game.
- Seeds cost 2 coins each; buy more with the `+` button in the seed pouch. Harvested crops sell at once and land in the harvest basket.
- A season lasts 7 days. The calendar on the right shows all four seasons and marks today; the banner announces each new season.

Controls: `1-4` choose a seed, `R` seed pouch, `Q` watering can, `E` hand, `N` end the day, `P` pause, `M` mute. Clicking works for everything too: seed rows, the `+` buy buttons, tool boxes, plots, and the End Day button.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Node 22 or later, standard library only. Sounds are synthesized with WebAudio; no audio file is loaded and nothing is fetched over the network.

## Files

- `game/index.html` — the page, canvas only
- `game/src/config.js` — tuning numbers, crops, seasons, palette, layout
- `game/src/random.js` — seeded random stream
- `game/src/world.js` — rules and state: plots, seeds, harvests, coins, days, seasons
- `game/src/input.js` — keyboard and pointer input
- `game/src/render.js` — canvas drawing: beds, plants at every stage, panels, calendar, gardener
- `game/src/audio.js` — synthesized sounds
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands `game/` and `screenshots/` in and writes `dossier.json`
- `screenshots/` — real renders of the game's own code, staged by `?shot=...&seed=1`

## Screenshots

1. `1-start.jpg` — the title screen over a garden four days in.
2. `2-play.jpg` — watering a carrot bed with the can in hand, crops at several stages.
3. `3-harvest.jpg` — ready crops and a basket with three harvests in it.
4. `4-season.jpg` — the first day of Summer, the season banner up, the calendar turned.
