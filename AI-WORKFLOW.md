# How Stack the Lighthouse Was Built: A Human-Directed AI Team

*Draft case story for the Best AI-Powered Workflow Story award. Everything
below describes our actual working process. Steps that have not happened
yet are explicitly marked **planned**.*

## The setup

Stack the Lighthouse began as a one-finger stacking game with 20
world-tower stages, built and iterated in December 2026 and published on
a mini-game platform. For this hackathon we are producing a derivative
edition — English interface, a 90-second Booth Mode for event stands, an
attract loop, an offline leaderboard, a precision rating — without
touching the original release.

The work is done by a small, standing AI team under one human owner:

- **The owner** (human) sets direction and makes every judgment call that
  requires taste or accountability: game feel, difficulty, art direction,
  sound selection, licensing attribution, and anything irreversible such
  as publishing. He playtests on a real phone; his verdict overrides any
  test result.
- **Muse, the general manager** (AI) turns the owner's direction into
  work orders, dispatches them to the team in parallel, integrates the
  results, and reports back with evidence — results, trade-offs, and the
  one decision that needs the owner. It does not grade its own homework:
  work it integrates is reviewed by someone who did not build it.
- **Five AI employees**, each with a fixed remit:
  - **Technical lead** — engine, gameplay systems, performance.
  - **Visual lead** — art direction, UI, animation quality.
  - **Copy lead** — interface text, documentation, this story.
  - **Quality gatekeeper** — independent acceptance testing; owns the
    "not good enough to show the owner" veto.
  - **Compliance lead** — licensing, asset provenance, platform rules,
    submission requirements.

The roles are not decorative. They exist because each one has, at some
point, caught a real failure the others missed — and because separating
the builder from the reviewer is the single most effective quality
mechanism we have found.

## The workflow, as actually practiced

### 1. Audit before construction

Before any code for this edition was written, the technical and
compliance leads independently audited the existing game and produced a
single kickoff brief (dated 2026-12-29) that the whole team works from.
It maps the codebase system by system (where scoring lives, where the
state machine transitions, which timers could leak between runs),
estimates the work, and — critically — lists the risks up front:

- The original project folder contains over 200 MB of platform upload
  artifacts. The brief mandates a **whitelist copy** (only `index.html`
  and `audio/` move to the new repository) instead of trusting a
  `.gitignore` to catch mistakes.
- A sensitive-content scan of the source (tokens, keys, emails, local
  paths) returned zero true hits — recorded in the brief, so nobody has
  to take cleanliness on faith.
- 31 voice-announcement audio files have no archived source. The
  compliance lead flagged them as **not sublicensable** until their
  text-to-speech terms are verified or the lines are re-recorded. That
  single finding is why this repository's MIT license is honestly marked
  *pending* in the README instead of being asserted on day one.

Writing the brief first is a rule the owner imposed after earlier
projects where consent gates and licensing questions surfaced only after
the building was done. Now the gates are listed before approval, so
"fully automatic" work never stalls halfway.

### 2. Parallel dispatch from one shared brief

The general manager splits the edition into independent lines of work —
Booth Mode logic, leaderboard, English interface, documentation — and
dispatches them to different employees simultaneously, all reading the
same kickoff brief and the same project memory. Nobody re-asks the owner
for preferences he has already stated; the brief and the shared memory
carry them.

Dispatch is visible, not implicit. The team maintains a live status
surface (an internal "company building" page) showing who is working on
what, with task cards that carry an executor, an independent reviewer,
acceptance criteria, and dependencies. When work is dispatched, finished,
or rejected, the surface is updated in the same round — the owner treats
a status page that disagrees with reality as a management failure, and
he has caught us at it before. That discipline is why the surface exists.

### 3. Construction and acceptance are separated

Whoever builds a feature never signs it off. The quality gatekeeper
reviews against written criteria: for this edition, that includes
regression checks that all 20 original stages still behave identically,
Booth-specific cases (timer expiring mid-fall, pausing without losing
time, ties broken by perfects then layers then time), three consecutive
back-to-back runs producing a state identical to a cold start, a
corrupted-leaderboard fallback test, and per-screen checks that English
text fits the canvas layout it was never designed for.

Two further gates come from hard experience:

- **Acceptance happens on the surface where success will be judged.**
  Desktop screenshots do not prove a phone game works; animation is
  verified across consecutive frames, not a still; a demo of our own
  state must show the real interface, never a redrawn mock. The owner
  found several bugs this way before we did, and the rule now exists so
  he doesn't have to.
- **No completion claim without evidence.** "Done" means test output,
  screenshots, or a playable build the owner can tap — not an agent's
  summary of its own work. Unverified items are reported as unverified.

### 4. The owner judges; the team iterates in batches

Findings are batched into one version at a time rather than dribbled out
for the owner to catch one by one — another rule bought with experience
("don't make me find the problems one at a time"). Difficulty tables,
sound samples, and visual direction go to the owner *before* they are
built in, because those are his calls. Everything else proceeds without
asking; only genuinely human gates (identity verification, payment,
publishing) stop the line.

Corrections become standing rules, taught once. The kickoff-brief
practice, the whitelist-copy rule, the builder/reviewer split, and the
status-surface discipline all entered the team's permanent instructions
this way, each traceable to a specific failure it now prevents.

## What this produced for this edition

Concretely, for Stack the Lighthouse's derivative edition: a same-day
technical and compliance audit of a ~5,200-line single-file game; a
scoped plan that adds Booth Mode as a layer on the existing engine
instead of a rewrite; a scoring redesign (uncapped, with a rhythm bonus
revived from dead code the audit found) reasoned from the constraint
that a 90-second leaderboard must not saturate into ties; and an honest
licensing posture that withholds the MIT grant until one asset class is
cleared. The documentation in this repository — README, changelog, booth
operations manual, asset record — was written by the copy lead from the
same brief, in parallel with the code work, not as an afterthought.

## Planned, not yet done

In the interest of the same honesty we apply to the license:

- **JetBrains WebStorm / Junie construction pass — planned.** Hackathon
  registration is complete; the JetBrains trial code is issued by email
  after registration and had not arrived when this draft was written.
  The Booth Mode rework will be carried out in WebStorm with Junie, and
  the resulting project files committed as evidence. We will update this
  story with what that actually looked like; we will not backdate it.
- **Public demo video — planned.** A short gameplay and workflow video
  will be recorded and published for the submission. It does not exist
  yet.
- **Final submission — planned.** Repository, playable link, and video
  will be cross-checked link by link before submitting.

## The short version

One human who decides what "good" means. One AI general manager who
dispatches and integrates. Five AI specialists who build, review, and
police each other's work from a shared brief, with acceptance separated
from construction and every claim backed by evidence the owner can
check. The AI provides the parallelism and the stamina; the human
provides the taste, the judgment, and the signature. Neither half works
without the other, and the seams between them — briefs, status surfaces,
acceptance gates — are where the quality actually comes from.
