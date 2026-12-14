# The Gilded Creel

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Niuyyuy/gilded-creel-fishing-2026/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Niuyyuy/gilded-creel-fishing-2026/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A dawn-to-dusk fishing day on a mountain lake, built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
(bounty page: https://make.fun/bounty/best-fishing-game-20261213-1200).

From a wooden dock you aim your cast into the shallows, the reed bed or the deep
water, watch fish shadows circle the bobber, strike when the red **!** pops, then
win the reeling fight: hold to reel, keep the line tension in the green zone, and
ease off when the fish telegraphs a surge. Every catch is counted in the creel,
logged by species, and paid in coins you can spend between casts on better rods,
lures and line. The day runs 06:00–19:00 — misty dawn, clear morning,
afternoon breeze, golden dusk — and ends with a counted summary, the quest
bonus, and a star rating.

## How to play

- **Aim** — mouse or ← → chooses where the bobber lands. Cast-zone markers
  (Shallows / Reed bed / Deep water) sit on the lake; the aimed zone lights gold.
- **Cast** — hold click / Space to charge power, release to throw.
- **Wait** — a fish shadow approaches; nibbles tease, then the red **!** pops.
- **Hook** — click / Space within about a second, or it spits the hook. Strike
  in the gold ⚡ perfect window for a streak and a coin bonus on landing;
  a miss or a lost fish breaks the streak.
- **Reel** — hold click / Space to reel. Tension rises while reeling and falls
  when you let go. Keep the needle in the green; in the red the line snaps.
- **Surge** — a warning flash means the fish is about to run: let go or lose it.
- **Quest of the day** — the chip under the clock sets one goal per day
  (land 12 fish, a 15 kg creel, 5 species, or a Rare-or-better fish);
  finish it and the bonus coins pay out at dusk.
- **Log & shop** — `L` opens the catch log, `B` the tackle shop (keys `1`–`3` buy).
- **Keys** — `H` help · `P` pause · `M` mute · `Esc` close panels.
- Ten original species from Amber Sunperch to the Legendary Gilded Koi, plus the
  occasional old boot or sunken coin purse. Rare fish favour the right zone,
  better lures, and the right hour.

## Run it

Static files, no network, no build step: open `game/index.html` in a desktop
browser, or serve it locally:

```sh
node serve.ts 8123        # then visit http://localhost:8123/
node main.ts              # copies game/ + screenshots/ to $MAKEFUN_OUTPUT_DIR (or /output) and writes dossier.json
```

Screenshot scenes are deterministic: `?shot=cover&seed=7`, `?shot=play&seed=7`,
`?shot=log&seed=7`, `?shot=dusk&seed=7` (see `shots.json`).

## Layout

- `main.ts` — entry program (Node 22 stdlib): copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html`, `game/style.css` — page shell, 1280×720 canvas.
- `game/src/world.js` — species, tackle shop, weather, seeded chance.
- `game/src/render.js` — all canvas art: sky, mountains, water, dock, angler, fish.
- `game/src/game.js` — state machine, input, HUD, log/shop/help/day-end panels.
- `game/src/audio.js` — generated WebAudio sounds, no audio files.
- `game/src/shots.js` — staged deterministic screenshot scenes.
- `serve.ts` — tiny static server for local play-testing.
- `screenshots/` — renders of the game's own code.

Play it in the browser: https://niuyyuy.github.io/gilded-creel-fishing-2026/

## License

MIT — see [LICENSE](LICENSE).
