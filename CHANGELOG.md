# Changelog

All notable changes to the derivative edition of **Stack the Lighthouse**,
relative to the original **v0.6.0** release (the Chinese-language edition
published on Douyin's mini-game platform in December 2026). The original
edition is unchanged by this work; everything below lives only in this
repository. Development of the derivative edition began on **2026-12-29**.

## Unreleased — derivative edition (from 2026-12-29)

### Added

- **Booth Mode**: a 90-second timed challenge in one fixed arena, built
  for walk-up play at an event stand. Entry via `?booth=1`, the `B` key,
  or the menu button. The timer pauses with the game; a block already
  falling when time expires is allowed to land. Booth runs are fully
  isolated from normal-mode progress (no unlocks, attempts, or bests are
  read or written).
- **Uncapped Booth scoring**: layer points by placement quality with no
  score ceiling, a rhythm bonus of up to +20 points per layer for fast,
  confident drops, and a collection bonus for surviving visitor passes.
  (Normal mode keeps its original capped per-stage scoring.)
- **Precision rating**: every landing is recorded as a pixel offset and
  a millisecond timing error; each Booth run ends with an S/A/B/C/D
  grade based on perfect rate, average timing error, longest combo, and
  stacking pace.
- **Attract mode**: after a few idle seconds on the menu, the game plays
  itself — auto-stacking demo tower, "TAP TO PLAY" prompt, Top 5 board,
  rotating scenery. Any input starts a Booth run immediately; an
  untouched result screen resets itself for the next player.
- **Clean one-tap reset** ("NEXT PLAYER" / `R` key): clears timers,
  overlays, voice and visitor audio, and run statistics, returning to a
  state identical to a cold start — no residue between players.
- **Offline leaderboard**: Top 10 Booth results with 3-letter initials,
  stored in `localStorage` under `cloud9-booth-leaderboard-v1`, entered
  through a DOM overlay with length clamping and a profanity filter.
  `?clearboard=1` clears the board without touching normal-mode saves.
  It is an entertainment board for the stand, not an anti-cheat system.
- **English interface**: full English UI — menus, HUD, help, pause,
  results, stage and visitor names — with per-screen text-width checks
  for the canvas layout, an English page title, and `lang="en"`.
- **Booth operations manual** at [docs/booth-ops.md](docs/booth-ops.md):
  portrait fullscreen setup, audio-unlock behavior, offline play,
  leaderboard clearing, long-run guidance, and troubleshooting.
- **Asset provenance record** at [ASSETS.md](ASSETS.md), documenting the
  source and licensing status of every audio and image asset class.

### Changed

- Removed host-platform coupling from the original edition (feed-ready
  hooks, save-poster-to-album integration, platform metadata); the game
  is now a plain static page with no external requests.
- Audio for the Booth arena is preloaded after the first user gesture so
  the first run has no sound delay.

### Pending (honest status, not yet done)

- **JetBrains WebStorm / Junie construction pass**: registration is
  complete; the trial code is issued by email after registration and had
  not arrived when this changelog was written. Planned, not claimed.
- **MIT license**: planned for the code, pending the copyright holder's
  public attribution and final disposition of 31 voice-announcement
  files whose TTS source was not archived (see [ASSETS.md](ASSETS.md)).
  No `LICENSE` file exists in this repository yet.
- **Public demo video**: planned; not yet recorded or published.

## v0.6.0 — original edition (baseline)

The baseline this edition derives from: a single-file Canvas game with
20 world-tower stages, per-stage music and sound effects, visitor
characters that bump the tower, capped per-stage scoring (142,488 points
for a full clear), local saves, and a Chinese-language interface.
