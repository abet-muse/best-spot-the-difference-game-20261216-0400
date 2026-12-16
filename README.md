[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400) [![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/abet-muse/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400) [![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/abet-muse/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

# Frostlight: Second Snowfall

An original spot-the-difference hunt in three painterly winter scenes —
a snowy mountain station under a full moon, a Victorian glasshouse
with a cat on the fountain rim, and a bakery lane at golden morning.
Each scene shows two near-identical plates side by side; click a
difference in either picture to ring it in brass on both, and watch
the red badge count down how many are left.

- 5 big, fair, object-shaped differences per scene (a locomotive
  turned crimson, a white cat turned black, an awning re-striped…)
- Misses cost five seconds; the hint lantern glows near an unfound
  difference and costs points, never the find itself
- A clock per scene, a streak-fed score, found-list chips, progress
  pips, scene cards, and a cleared-scene celebration
- Keys: **H** hint · **R** restart scene · **1–3** jump to a scene ·
  **N** next scene after a clear
- Sound is synthesized live with WebAudio — no audio files, no network

## Play locally

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `vendor/makefun-game.ts`
library, byte-deterministic across runs.
