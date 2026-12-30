# Asset Provenance and Licensing

This document records, category by category, where every non-code asset
in this repository came from and what its licensing status is.
The game's code is released under the MIT license (see
[LICENSE](LICENSE), © 2026 carlosqiuqiu); **nothing in this document
should be read as granting rights beyond what each category states**.

The `audio/` folder contains 277 MP3 files in total.

## Background music — 20 tracks (`audio/bgm-lv01.mp3` … `bgm-lv20.mp3`)

- **Source:** procedurally synthesized by the project team with a Python
  script (`gen_bgm20_upbeat.py`, NumPy-based synthesis). One track per
  stage. No samples, no third-party recordings, no generative-music
  service output.
- **Status:** original work of the project; no third-party rights
  involved. Cleared for distribution with the game.

## Sound effects — per-stage, visitor, and interface sounds

- **Source:** procedurally synthesized by the project team (generation
  script `gen_material_sfx_game.py` and related synthesis code). This
  category covers the per-stage drop/placement effects (160 files), the
  visitor character sounds (19 files), musical scale tones, and small
  interface/easter-egg variants that make up the remainder of the audio
  folder.
- **Honesty note:** an early batch of these effects was generated before
  the team adopted the habit of archiving every generation script, so
  that batch's script was not separately retained. The files themselves
  are consistent with the same synthesis pipeline (and inconsistent with
  sampled or licensed libraries), but we record the gap rather than
  paper over it.
- **Status:** original work of the project; no third-party rights known
  or expected. Cleared for distribution with the game.

## Voice announcements — 32 files — cleared

- **Source:** re-recorded 2026-12-30 with **Qwen3-TTS**
  (`Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice`, official weights
  Apache-2.0) using its built-in preset speaker **vivian** — no
  third-party voice was cloned. English lines, generated from the
  project's own announcement texts (Perfect!, Great!, visitor
  "… bonus!", etc.).
- The previous 31 clips were Fish Audio TTS outputs whose plan/voice
  rights could not be archived or cleared for redistribution; they
  were removed from this package and replaced in full (31 replaced,
  plus one newly added `voice-bonus-panda.mp3`). No Fish Audio audio
  remains in `audio/` — verified 2026-12-30: zero `PRIV` metadata
  frames and zero `fish` markers across all 277 MP3s.
- **Status: cleared for distribution with the game.**

## Pixel panda artwork (embedded in `index.html`)

- **Source:** a pixel-art panda (headphones, watermelon, game controller)
  used as the game's mascot/avatar and an in-game easter egg, embedded
  in the page as a base64-encoded PNG. A code-drawn version of the
  artwork exists in the project archive (`gen_cover_panda.py`, drawn
  with PIL; the font it uses, Noto, is under the SIL Open Font License).
  The generation method of the final large artwork was not separately
  archived and may have involved an image-generation tool.
- **Status:** treated as project artwork, with the generation-method gap
  recorded here rather than concealed. If the relevant tool terms cannot
  be confirmed, the code-drawn version (whose provenance is fully
  documented) will be substituted before public release.

## Screenshots and cover images

- **Source:** captures of the game's own rendering, produced by the
  project team.
- **Status:** original; cleared for distribution. (Image files were
  checked and contain no EXIF/XMP metadata.)

## Stage names — world towers and lighthouses

- **Source:** the 20 stages are named for real-world towers and
  lighthouses (place and landmark names).
- **Status:** nominative use of factual place names to identify the
  subject of each stage's artwork. No affiliation with, or endorsement
  by, any landmark, operator, or rights holder is claimed or implied,
  and no third-party logos, photographs, or architectural drawings are
  used — all stage visuals are drawn in code.

## Summary

| Category | Count | Source | Status |
|---|---|---|---|
| Background music | 20 MP3 | Team synthesis script (NumPy) | Cleared |
| Sound effects | ~225 MP3 | Team synthesis scripts (one early script unarchived) | Cleared, gap noted |
| Voice announcements | 32 MP3 | Qwen3-TTS preset speaker vivian (Apache-2.0 weights, no voice cloning), re-recorded 2026-12-30 | Cleared |
| Pixel panda artwork | 1 embedded PNG | Project artwork; code-drawn version archived, final method unarchived | Cleared with noted gap; substitution planned if terms unconfirmable |
| Screenshots / cover | a few images | Own gameplay captures | Cleared |
| Stage names | 20 | Real place/landmark names | Nominative use only |
