# Lanterndeep — a maze by lantern light

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/1579394nian/lanterndeep/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/1579394nian/lanterndeep/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

An original maze game that plays offline in a desktop browser. You carry a
lantern into a dark, procedurally grown maze. The gate out is sealed until
you gather every ember shard hidden in its dead ends — and the map only
knows where your light has been, so every wrong turn is paid for in time
and steps.

Built for the make.fun bounty
[Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200)
($100, 50 paid places).

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network request, no library: plain static files under
`game/` (HTML, ES modules, canvas, WebAudio).

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Walk (hold Shift to hurry) |
| Click a lit cell | Walk there along known corridors |
| Hold C | Compass needle toward the nearest shard or the open gate (burns lantern oil) |
| X | Drop or pick up a chalk mark |
| P | Pause |
| M | Mute |
| R | New maze at this depth |
| 1 / 2 / 3, Enter | Pick difficulty, begin (title screen) |

## How a run works

- Three difficulties — Sprout 15×11, Wanderer 21×15, Deepdark 27×19 —
  and each maze you escape makes the next one a little larger.
- Fog of war: your lantern lights a few cells clearly; explored corridors
  stay dimly remembered, and the side-panel map fills in as you go.
- Ember shards sit in distant dead ends. The teal gate opens only when
  every shard is found, so the shortest route is rarely the whole run.
- Braziers refill lantern oil; the compass needle burns it. Chalk marks
  (12 per maze) keep backtracking honest.
- The run is timed and step-counted against a par time and the shortest
  route; finishing earns 1–3 stars and records your best time.

## Why it plays the way it does

A maze you can see whole is a puzzle; a maze you can only see by lantern
light is a journey. Lanterndeep keeps the walls you have found as a dim
memory and fills the side map as you explore, so the game is about
building a mental map under pressure. The shards force detours into dead
ends the shortest route would skip, braiding means some wrong turns loop
back instead of punishing you, and the compass is a bargain you strike
with your oil: certainty now, darkness later. Chalk is for the junctions
you know you will meet again.

## What is in the box

```
game/
  index.html          the page: one canvas, nothing else
  src/
    config.js         layout, difficulties, lantern and oil numbers
    random.js         the seeded random source (same seed, same maze)
    maze.js           growing the maze, distances, paths, placement
    world.js          the run: fog, clock, steps, oil, chalk, gate
    render.js         board, lantern light, filling map, screens
    input.js          keyboard and mouse, sampled per frame
    audio.js          synthesized steps, chimes, fanfare (WebAudio)
    shots.js          the four deterministic screenshot scenes
    main.js           boot and the one game loop
screenshots/          real renders of the game's own code in Chromium
main.ts               hands the entry in: copies game/ + screenshots/ to /output
serve.ts              a tiny static server for local play
vendor/makefun-game.ts  the kit's dossier library, copied unchanged
```

## Screenshots

Taken from the game's own code in a real browser (Chromium), each a
deterministic scene behind a URL, walked cell by cell so the fog, map and
counters are what play would have produced:

- `1-explore.jpg` — `?shot=explore&seed=7`, mid-run: one shard found, compass lit
- `2-start.jpg` — `?shot=start&seed=7`, the title and difficulty choice
- `3-gate.jpg` — `?shot=gate&seed=7`, every shard found, the gate open
- `4-win.jpg` — `?shot=win&seed=7`, out, with time, steps and stars

The first by name is the cover. None of them is edited or borrowed.

## Originality

Lanterndeep is an original game: its own name, art, sounds and rules. It
copies no commercial game. The only file not written for this entry is
`vendor/makefun-game.ts`, the kit's dossier library, copied unchanged.

## Checking the entry locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
mkdir -p out2 && MAKEFUN_OUTPUT_DIR=out2 node main.ts
diff -r out out2
MAKEFUN_OFFLINE=1 node best-maze-game-20261212-1200-kit/cli/makefun.mjs check --worktree
```
