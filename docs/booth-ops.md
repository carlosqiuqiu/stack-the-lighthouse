# Booth Operations Manual — Stack the Lighthouse

How to run the 90-second Booth Mode on an event stand: setup, daily
operation, and what to do when something looks wrong. No technical
background required beyond opening a URL.

## Quick start

1. Open the game URL with the booth parameter:
   `https://<host>/?booth=1`
2. Put the display in **portrait, fullscreen** (see below).
3. Tap once anywhere. This first tap unlocks audio (see "Why is it
   silent?") and starts the first run.
4. Walk away. After 18 seconds with nobody playing, the attract loop
   runs by itself; any tap or key press starts a 90-second run for the
   next player.

## Display setup

- **Orientation:** portrait. The game is designed in a 420×740 logical
  space and scales to fit; portrait fullscreen gives the largest tower.
  Landscape also works (the play field centers with margins), but wastes
  screen.
- **Fullscreen:** use the browser's fullscreen mode (`F11` on desktop,
  or "Add to Home Screen" / kiosk mode on tablets) so browser chrome
  doesn't invite stray taps.
- **Input:** touch, mouse, and keyboard all work. One finger is all a
  player needs. Keyboard shortcuts for staff: `B` enter Booth Mode,
  `R` reset for the next player, `P` / `Esc` pause, `M` mute.
- **Power and sleep:** plug the device in and disable screen sleep /
  auto-lock for the event. The game itself will happily run all day;
  the operating system is the usual thing that puts it to bed.

## How a booth session flows

1. **Attract mode** (after **18 seconds** idle): the game auto-stacks a
   demo tower, shows "TAP TO PLAY — 90-SECOND CHALLENGE" and the current
   Top 5, and rotates scenery. It is silent by design (see below).
2. **Run**: any tap starts a 90-second run immediately — the first tap
   is the start, not a menu confirmation. The countdown is shown on
   screen; the final 10 seconds pulse as a warning.
3. **Result**: score, precision rating (S/A/B/C/D), perfects, layers,
   and best combo. If the score makes the Top 10, the player enters
   3-letter initials on an on-screen keyboard.
4. **Reset**: tap "NEXT PLAYER" (or press `R`) for a clean slate. If
   nobody touches the result screen for **12 seconds**, the game resets
   itself and returns to attract mode.

## Why is it silent?

Browsers refuse to play audio before the user has interacted with the
page — this is a browser autoplay policy, not a bug, and no website can
override it. Consequences for the stand:

- The attract loop is **silent until the first tap or key press** after
  the page loads. This is expected.
- After that first gesture, audio is unlocked for the rest of the
  session: music, effects, and voice announcements all play.
- If you reload the page, you must tap once again to re-unlock audio.
  Make "tap once after loading" part of the morning setup ritual.
- Check the obvious too: device volume, mute switch, and the game's own
  mute key (`M`).

## Leaderboard

- The Top 10 Booth results are stored **on the device**, in the
  browser's `localStorage` under the key
  `cloud9-booth-leaderboard-v1`. There is no server and no account.
- **Clearing the board** (start of a new event day, or after staff
  testing): open the game with `?clearboard=1`, e.g.
  `https://<host>/?booth=1&clearboard=1`. This clears only the Booth
  leaderboard; normal-mode progress and settings on the device are not
  touched.
- The board survives page reloads and browser restarts, but not
  clearing the browser's site data. If you need the day's results for a
  prize draw, photograph the board before wiping the device.
- It is an entertainment board, not an anti-cheat system: scores live in
  local storage and a determined person with dev tools could edit them.
  For a walk-up stand this is a feature (zero infrastructure), but don't
  attach large prizes to it without supervision.

## Offline operation

The game makes **no network requests** during play: no CDNs, no fonts,
no analytics. Once the page and its audio files have loaded, it keeps
working if the venue Wi-Fi drops. For a fully offline stand, serve the
repository folder from a laptop on the local network (any static file
server, e.g. `python3 -m http.server 8000`) or copy it onto the display
device itself. Note that a fresh page load does need to fetch the files
from somewhere — "offline" means no internet dependency, not magic.

## Long-run guidance

- The game is built for long sessions: frame timing is clamped, and if
  the frame rate drops it automatically reduces rendering resolution to
  stay smooth rather than stuttering.
- A quick health check each morning: reload the page, tap once (audio
  unlock), play or watch one run, confirm the leaderboard shows the
  expected entries (or clear it with `?clearboard=1`).
- Keep the device ventilated and plugged in; thermal throttling on a
  sunlit stand is the most common cause of "it got slow by afternoon".
- If the browser offers a kiosk / guided-access mode, use it: it stops
  players from wandering into other apps between runs.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| No sound at all | Audio not yet unlocked (autoplay policy), or muted | Tap once; check device volume and press `M` to unmute |
| Attract loop silent, game sounds fine after tap | Normal browser behavior | Nothing to fix; see "Why is it silent?" |
| Game not in Booth Mode | Missing URL parameter | Open `?booth=1`, or press `B` |
| Old scores still on the board | Board persists in `localStorage` by design | Reload with `?clearboard=1` |
| Scores vanished | Browser site data was cleared, or a different browser/profile | Expected; the board is per-browser. Photograph it before wiping |
| Screen went dark / locked | OS sleep or auto-lock | Disable sleep; plug in power |
| Play field small with big margins | Landscape orientation | Rotate to portrait and go fullscreen |
| Sluggish after hours | Device heat / thermal throttling | Shade and ventilate the device; a reload also helps |
| A run seems stuck on the result screen | Nobody touched it | It resets itself after 12 seconds untouched; or tap "NEXT PLAYER" / press `R` |
| Name entry keyboard covers the tower | Normal — it's a DOM overlay for initials entry | It only appears after a Top-10 run and dismisses on submit |

## Staff cheat sheet

- Start of day: load `?booth=1&clearboard=1` → portrait fullscreen →
  tap once → done.
- Between players: nothing required; attract mode and auto-reset handle
  it. `R` forces an immediate reset.
- End of day: photograph the leaderboard, then leave it or clear it for
  tomorrow.
