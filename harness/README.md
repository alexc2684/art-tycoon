# Gallery Row quality checks

Run commands from `art-tycoon-v2`. The game lives in `sandboxes/gallery-row`. Each quality run copies its inputs into a new folder under `.quality/runs/`, builds the standalone game there and keeps every completed round. No command here publishes the game or modifies a player's browser profile.

## Setup

Use macOS or Linux with Node 24 or newer, npm, Python 3.11 or newer, `clang++` with C++17, and the Node development headers under `../include/node` relative to the Node executable's directory. The CPU renderer compiles a temporary native module for each run.

```sh
npm ci
npm --prefix sandboxes/gallery-row ci
npm --prefix sandboxes/bob ci
```

The root lockfile includes the native canvas package for CPU and browser evidence. Keep npm optional dependencies enabled.

The full browser check needs a sandboxed Chromium with WebGL 2 compatible with the installed Playwright Core. Supply a matching local browser in Playwright's cache or set `CHROMIUM_PATH` to its executable. The harness does not install browsers or disable sandboxing. It serves the exact built bytes through an intercepted offline browser origin in a fresh context. A browser fixture intercepts Supabase email and database requests. The bundled client manages its own session across reloads. No account or network access is needed.

## Check a build

```sh
npm test
npm run preview
npm run check -- --task "Verify the first sale, overnight progress and saved journal"
npm run status
```

- `npm test` checks the quality controller, review rules and generated WebGL test scripts.
- `npm run preview` runs the build, game rules, simulation and CPU images. It skips the browser. A passing preview provides no release approval.
- `npm run check` adds the mandatory browser pass. A successful one-shot run reports `checked`. It has no independent creative review.
- `node harness/cloud-save.cjs` builds a test-only page with a mock project URL, exercises the cloud menu on desktop and touch, and checks cross-device progress, replacement, retry and sign-out. Pass an HTML file to test an existing configured build with the same intercepted services.
- `node harness/artist-portfolio.cjs` checks all four introductions, the art, browsing controls and return to conversation on desktop and touch after building Gallery Row. The optional `--on-demand` mode renders the 3D scene for captures on slow machines. Use the full browser check for continuous WebGL rendering and frame pacing.
- `node harness/map-transition.cjs` checks the first map hit targets after walking and resetting, then checks the settled map and the return to walk. It runs three times per layout. Pass a standalone HTML path to test another build. After publishing, pass `--production` followed by the release HTML path to require a byte match with the public game and check all five destinations, including The Copper Harp.
- `python3 harness/mutations.py sandboxes/gallery-row` verifies that five deliberate gameplay defects trigger their intended failures in disposable copies.
- `node harness/endurance.mjs` runs 24 gallery careers for 60 days each with a fresh reload every morning. The automated dealer starts with zero cash and uses hidden scores to choose suitable works.
- `node sandboxes/gallery-row/QA/controls.mjs` replays menu commands through the real journal, career and walking simulation. It uses a memory save and shares the first-sale sequence with the browser. It cannot verify pointer targeting or layout.

The default brief is `harness/BRIEF.md`. Use `--brief PATH` to replace it or `--task TEXT` to append a goal. Add `--baseline DIRECTORY` only with 18 approved reference PNGs named like the frames under `visual/`. Use `--from-run ID` to start from the verified retained game of a prior run. A retry tests the old snapshot. Start a new run to check changes made in the working project.

## Evidence

Open `.quality/runs/ID/index.html` to compare rounds. Each run records its brief and state. Each round contains the candidate in `game/`, the standalone HTML in `game/dist/`, a cumulative `changes.diff`, `checks.json` and per-suite logs.

| Evidence | What to inspect |
| --- | --- |
| Build logs | Repeatable bytes, 7 MiB budget, embedded art, fonts, audio and UI |
| Game logs | Routes, room and cast alignment, music, catalog, town, economy and menu actions |
| `gameplay/trace.json` | Collision probes, controls, transitions and camera behavior |
| `visual/sheet.jpg` | 18 CPU views covering both aspect ratios |
| `cast/sheet.jpg` | 12 cast portraits and 16 gameplay views covering the town, gallery visits, sale, rehang and both studios, including phone conversations with Inés and Kit |
| `browser/sheet.jpg` | 12 actual page captures across 1440 × 810 desktop and 390 × 844 touch emulation |
| `browser/*-reaction.png` | Visitor remark and play controls at 800 × 450 and 390 × 844 |
| `browser/career.jpg` | 12 page captures spanning conversation, inspection, offer, journal, morning and reload |
| `browser/result.json` | Browser availability, control fit, runtime errors, audio and 90 frame intervals per viewport |

The browser suite also simulates a failed cloud write on the first sale in an isolated context, checks for a persistent warning, retries and reloads the saved game. The frame-time limits are 34 ms median, 51 ms at the 95th percentile and 150 ms maximum. CPU captures test camera geometry and visibility. Only the browser exercises WebGL, real playback, rendered controls and storage across a reload. Touch emulation and a short performance sample still need follow-up on target hardware. Run human playtests against the design brief before distributing a build.

## Review and revision

```sh
python3 harness/loop.py start --brief harness/BRIEF.md --task "Review the opening day"
python3 harness/loop.py status ID
python3 harness/loop.py resume ID --response /path/to/answer.json
```

At each `waiting` step, give a fresh reviewer the printed prompt, its neighboring schema and image list, and access to the candidate and evidence. Return one JSON answer containing the current ticket. An edit proposal specifies exact, unique replacements in existing game files under `World/`. Build scripts, QA, dependencies and unrelated viewers are protected. The controller applies accepted edits to a new snapshot, checks evidence hashes and retains the better candidate after regressions. Review the final diff before bringing any candidate back into source control.

The launcher and npm commands wait for manual review. The separate CLI reviewer option requires explicit authorization and never exercises a dialogue provider. Run only one controller at a time.

The full loop reports `ready` only after every required gate and two fresh reviews pass on the same build. Each reviewer must score brief, art, camera, play and polish at least 9 out of 10 and find no blockers or regressions. A loop started with `--offline` can only reach `preview_passed`.

| Exit | Meaning and recovery |
| --- | --- |
| 0 | Read the status to distinguish `checked`, `preview_passed` and `ready` |
| 1 | Checks failed. Inspect the failed round |
| 2 | A tool was unavailable or a request failed. Fix the cause, then use `resume ID --retry` for a blocked run |
| 3 | The default eight rounds ended or three attempts failed to improve. Inspect the best round before `resume ID --extend 2` |
| 4 | Supply the next review or edit response |

## When the browser cannot launch

Check `browser/launch.log` and `browser/result.json`. On the development Mac, a restricted process launch produced `sandbox_parameters_mac.mm`, an I/O error and `SIGTRAP` before a page opened. Keep that result blocked and retry on a host that permits sandboxed Chromium with WebGL 2.

For additional diagnostics on a computer with an interactive browser, build the optional companion.

```sh
npm --prefix sandboxes/gallery-row run build
node harness/web-check.cjs
```

An optional first argument selects another already-built HTML file. Open the printed local HTML, press **Start WebGL checks** inside the game and keep the tab visible. It uses a sandboxed iframe, a temporary in-memory save and simulated actions. Captured WebGL frames omit the HTML controls, whose positions are checked separately. The companion neither writes a controller result nor grants release approval.

## Short conversations

All dialogue tests are mock-only. Run `npm --prefix sandboxes/gallery-row run test:mock` from the project root. Game tests remove inherited provider configuration, isolate quota files in a disposable directory and fail on unmocked transport attempts, even when the game catches the error. The browser checks use offline contexts and intercept scripted replies. The optional production map check first downloads only the public game document and verifies it against the local build.

The browser adds twelve conversation captures to `browser/dialogue.jpg` and exercises interruption, editing, double submissions, waiting, fallback and post-cap offers. The [earlier QA report](../DIALOGUE-QA.md) preserves historical provider results. Recheck existing outcomes with `node harness/replay-dialogue.mjs .quality/batch1*.json .quality/delivery-smoke.json`. Do not execute old live scripts from archived snapshots. Real generation is for the player's opt-in Mac game only.
