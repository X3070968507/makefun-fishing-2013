# Golden Hour Reel

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/X3070968507/makefun-fishing-2013/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/X3070968507/makefun-fishing-2013/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A complete, original fishing game for the [make.fun best fishing game competition](https://make.fun/c/best-fishing-game-20261213-1200). It plays offline in a desktop browser from its own static files — no build step, no network requests, keyboard and mouse.

![A Reed Pike surging on the line at golden hour](screenshots/1-cover.jpg)

## The fishing day

You have from 06:00 to 19:00 on a mountain lake. The sun crosses the sky, and what bites changes with the hour.

- **Three spots** — Sunny Shallows, Reed Bed, Deep Drop (keys `1`/`2`/`3` or click): depth trades quick small bites against slow heavy ones.
- **Three baits** — Garden Worm, River Shrimp, Glow Lure (`Q` to cycle): each tempts a different crowd, from Silver Dace to the rare Gilded Koi.
- **Cast** — aim with the mouse or `↑`/`↓`, hold `SPACE` or the mouse to charge power along the dotted arc, release to throw. Each spot has a mark in the water: land the bobber dead on it for bigger fish and a shorter wait.
- **The bite** — fish shadow the bobber, nibbles tease you (strike early and you spook it), then the real **BITE!** gives you under a second to press. Answer within a blink for a **perfect strike**: the fish starts closer and calmer, and a clean hookset makes it worth 15% more.
- **Hot streak** — catches in a row build a streak (shown in the day log); from the third, each pays a growing bonus up to +50%. Any escape, snap, spook or missed bite cools it off.
- **The fight** — hold to reel, but read the fish: when it **surges** (arrow shown), release and lean the rod against its run with `←`/`→`. Pin the tension in the red and the line snaps; leave it slack and it shakes the hook.
- **Counted catch** — every landed fish gets a card (species, weight, length, rarity, value) and a line in the day log.
- **Log & shop** (`Tab`) — see what the day is worth, sell the cooler, restock bait, and upgrade braided line, smooth reel and iced cooler. Score is coins; at dusk the day's worth is tallied and a new day begins.

Six species — Silver Dace, Ember Perch, Copper Trout, Reed Pike, Moon Catfish, Gilded Koi — each drawn with its own shape and pattern, each with its own weight range, value, fight and feeding hours. Synthesized sound (cast, splash, bite alarm, coins), `M` mutes, `P` pauses.

## Play / hand in

```sh
node serve.ts            # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

`game/` is the playable game (plain ES modules, split one job per file under `game/src/`); `main.ts` hands it in with `vendor/makefun-game.ts`; `screenshots/` holds four real renders staged via `?shot=cover|cast|catch|shop&seed=7` (see `shots.json`).

MIT licensed — see [LICENSE](LICENSE).
