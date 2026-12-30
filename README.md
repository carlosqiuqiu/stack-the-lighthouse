# Stack the Lighthouse

A one-finger tower-stacking game for the browser. A block slides back and
forth above your tower — tap to drop it. Land it flush and the tower grows;
land it off-center and the overhang is sliced away, so every mistake makes
the next block narrower. How high can you stack before a block misses
entirely?

This repository is the English-language derivative edition of the game,
prepared for the Cloud9 × JetBrains hackathon (Event Mini Game category).
It adds a 90-second **Booth Mode** built for a walk-up event stand, an
attract loop, an offline leaderboard, and a precision rating — on top of
the original 20-stage game. Development of this edition began on
2026-12-29; see [CHANGELOG.md](CHANGELOG.md) for what changed relative to
the original v0.6.0 release, and [AI-WORKFLOW.md](AI-WORKFLOW.md) for how
the game was built.

## How to play

- **Tap / click / Space** — drop the sliding block.
- **Perfect** landings (within a few pixels of flush) widen the block
  slightly and build your combo. Near-perfect landings score well;
  sloppy landings lose the overhanging part.
- **Visitors** occasionally fly in and bump the tower. Early on they only
  nudge the top block; in later stages they can knock it clean off.
  Survive a visit and you collect a bonus.
- The run ends when a dropped block misses the tower completely.

Keyboard: `Enter` start, `P` / `Esc` pause, `M` mute, `B` Booth Mode,
`R` reset to the next player (Booth Mode).

## Booth Mode — the 90-second challenge

Booth Mode is a single fixed arena designed for a queue of strangers at an
event stand: no unlocks, no menus to learn, one tap to start, a result on
the board in under two minutes. Open the game with `?booth=1` (or press
`B`, or use the menu button) to start in this mode.

**Rules**

- One run, **90 seconds** on the clock. The timer pauses while the game
  is paused; if time expires while a block is falling, that block is
  allowed to land before the run ends.
- Missing the tower ends the run early — the score still counts.
- Booth runs never touch normal-mode progress (unlocks, attempts, bests).
- **Arena parameters:** block speed starts at **130 px/s** and rises to a
  cap of **300 px/s**; the perfect-landing tolerance is **6 px**; the
  first visitor appears at **layer 12**.

**Scoring** — deliberately uncapped, so a 90-second run can never saturate
into a tie:

```
score = Σ layer points + Σ rhythm bonus + Σ visitor bonus
```

- **Layer points** reward placement quality: a perfect landing earns
  **50 points**, a great landing **35 points**, and an ordinary landing
  **`floor(25 × overlap ratio)`** points, where the overlap ratio is the
  fraction of the block that overlaps the tower. There is no score cap
  and no layer after which points stop.
- **Rhythm bonus** rewards confident, fast play: up to **+20 points per
  layer**, decaying with the time since the previous block settled
  (`round(20 · e^(−max(0, dt − 0.8) / 1.6))`, where `dt` is in seconds;
  drops with `dt < 0.25` s earn **0**, so accidental double-taps are not
  rewarded).
- **Visitor bonus:** collecting a visitor — its pass resolves with the
  tower still standing — earns **+150 points**.

**Ranking** on the leaderboard is by score, then perfect landings, then
layers stacked, then faster finishing time:

```
score ↓  →  perfects ↓  →  layers ↓  →  time ↑
```

**Precision rating.** Every landing is measured in pixels and converted
to milliseconds of timing error at the block's current speed. In Booth
Mode the perfect-landing tolerance is 6 px and the block speed rises
from 130 px/s to a cap of 300 px/s, so the perfect window's half-width
is about **46 ms** at starting speed (6 px ÷ 130 px/s) and tightens to
**20 ms** at top speed (6 px ÷ 300 px/s) — a full window of roughly
**92 ms** shrinking to **40 ms** — so the rating has real teeth. At the
end of a run you receive a grade from **S** (best) through
**A / B / C / D**, computed out of 100 points as: perfect-landing rate
× 45, plus a timing component worth up to 30, a longest-perfect-combo
component worth up to 15, and a stacking-rhythm component worth up to
10. Grades are **S ≥ 85**, **A ≥ 70**, **B ≥ 55**, **C ≥ 40**, and
**D** below 40.

**Attract mode.** Leave the booth idle for **18 seconds** and the game
starts playing itself: an auto-stacking demo tower, a "TAP TO PLAY —
90-SECOND CHALLENGE" prompt, the current Top 5, and a slow rotation of
scenery. Any tap or key press jumps straight into a Booth run — the first
input is never swallowed. After a result screen sits untouched for
**12 seconds**, the game resets itself cleanly for the next player.

**Offline leaderboard.** The Top 10 Booth results (3-letter initials,
score, layers, perfects, best combo, rating, date) are stored locally in
the browser's `localStorage`. No account, no network. Please note: this
is a **fun board for the stand, not an anti-cheat system** — anyone with
browser dev tools can edit local storage, and we make no attempt to stop
them.

Running a stand? See [docs/booth-ops.md](docs/booth-ops.md).

## Normal mode — 20 world towers

Outside Booth Mode, the original game remains: **20 stages** themed on
famous towers and lighthouses around the world, each with its own
material, block speed, perfect-landing tolerance, music, sound effects,
and visitor. Stages unlock as you stack higher; per-stage bests and a
capped stage score (a full clear of all 20 stages totals 142,488 points)
are kept in local storage.

## Run it locally

The game is static files only — no build step, no dependencies.

```bash
# from the repository root
python3 -m http.server 8000
# then open http://localhost:8000/          (normal mode)
# or       http://localhost:8000/?booth=1  (Booth Mode)
```

Any static file server works (`npx serve`, nginx, …). Opening
`index.html` directly from disk generally works too, but a local server
is recommended so audio loading and `localStorage` behave consistently
across browsers.

**GitHub Pages:** push the repository, then enable Pages for the branch
root (Settings → Pages). A `.nojekyll` file is included so the files are
served as-is. The playable link is then
`https://<user>.github.io/<repo>/?booth=1`.

## Architecture

- **One file.** All game code lives in a single `index.html` (a single
  `<canvas>` element and one self-contained script, roughly 5,800 lines).
  No modules, no bundler, no framework, no build step.
- **No external requests.** The page loads nothing from the network: no
  CDNs, no fonts, no analytics. The only assets are the MP3 files in
  `audio/`, referenced by relative path — which is why the game keeps
  working offline once loaded, and why it can be hosted anywhere static.
- **Canvas-rendered UI.** Menus, HUD, help, results, and the attract loop
  are drawn on the canvas in a 420×740 logical coordinate space that
  scales to the display; the leaderboard name entry is a small DOM
  overlay so players get a real keyboard.
- **Data-driven stages.** The 20 stages, difficulty curve, and visitor
  schedule are tables, not code paths; Booth Mode is one additional fixed
  arena configuration layered on the same engine.
- **Local persistence only.** Progress, preferences, and the Booth
  leaderboard live in `localStorage`, with defensive clamping so a
  corrupted save can never crash the game.

Asset provenance and licensing notes for every sound and image are in
[ASSETS.md](ASSETS.md).

## JetBrains tools

This derivative edition is being built with **JetBrains WebStorm** and
**Junie** as the primary development environment for the Booth Mode
rework. Status at the time of writing: the hackathon registration is
complete and the JetBrains trial code is still in transit (it is issued
by email after registration), so the WebStorm/Junie construction pass —
and the `.idea/` / `.junie/` project evidence that comes with it — is
**planned, not yet done**. This section will be updated with specifics
once that work has actually happened; we would rather leave an honest
placeholder than claim tool usage that has not occurred.

## License

The code in this repository is released under the **MIT license**
(see [LICENSE](LICENSE), © 2026 carlosqiuqiu). Asset provenance is
recorded category by category in [ASSETS.md](ASSETS.md); the voice
announcements were re-recorded with Qwen3-TTS (preset speaker, no
voice cloning) so the whole package is clear for redistribution.
