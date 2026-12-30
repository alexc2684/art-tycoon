# Art Tycoon v2 · Alder Cove

The player inherits Harborlight Gallery in a New England coastal town. The story unfolds through the art people buy, the artists they introduce and the promises the player keeps.

Work from the repository root. The campaign lives in [Gallery Row](sandboxes/gallery-row/). [Bob's sandbox](sandboxes/bob/) is a separate conversation prototype. Read the [current brief](harness/BRIEF.md) and [implementation guide](IMPLEMENTATION.md) before changing the game. Always [push and deploy](#push-and-deploy) completed changes.

## Character and story references

Before writing dialogue, changing a character or redesigning the world, read `design/README.md` when available. It indexes the private design pack and the original Drive documents. The paths below are local to workspaces with that pack. In a fresh clone, use the tracked sources in the next section. Flag any missing source that affects a story decision.

| Look up | Private reference |
| --- | --- |
| Backstory, motivation, voice, relationships, conflict and arc | `design/Art-Tycoon-Characters.xlsm` (search Drive for **Art Tycoon Characters**). **Character drafts** covers the player and six residents. **Original cast** supplies the other six residents. |
| Plot, setting and scope | `harness/SPEC.md` covers the gallery campaign. `design/story.md` and `harness/EXPLORATION.md` are earlier ideas. Follow the current brief and the owner's latest direction for scope. |
| Conversations and memory | `harness/CONVERSATIONS.md` explains the turn rules. `design/resident-dialogue.md` proposes examples for eight collectors and four artists. Check what each person knows before writing a callback. |
| Character art and locations | `assets/characters/` contains concepts and `stella/Stella-3D.html`. In `design/AlderCove/`, use the Quarry Steps street, isometric and map references with `TownPlans.json` and `ArtDirection.json`. `design/gallery-row/` holds earlier 2D studies. |

Keep the design pack, private briefs, Google links, credentials, saves and QA captures out of Git and Vercel. Never force-add ignored files.

## Where to make changes

File names below are relative to [`sandboxes/gallery-row/World/quarry/`](sandboxes/gallery-row/World/quarry/). Start with the [content guide](sandboxes/gallery-row/World/quarry/CATALOG.md) for authoring and the [game guide](sandboxes/gallery-row/World/quarry/README.md) for controls and meeting places.

| Change | Files and behavior |
| --- | --- |
| A resident | `cast.json` mirrors the first worksheet. `content.js` defines the full roster, schedules, tastes, goals and social links. Use the [Python importer](sandboxes/gallery-row/QA/import-cast.py) with `--out` to a temporary file and review the diff before replacing the cast. |
| A conversation | `voices.json` defines voice. `lines.js` holds questions, replies, conditions and journal reveals. `intent.js` interprets typed input. `conversation.js` manages memory and decisions. `conversation-ui.js` and `line-check.mjs` handle delivery and validation. |
| A collector's story | `collection-stories.js` contains the three notes and gift text. `collections.js` unlocks a motivation, a personal memory and a thank-you on the first three paid purchases. `keepsakes.js` draws the rewards. |
| A plot event | Follow [Add an opportunity](IMPLEMENTATION.md#add-an-opportunity). `network.js` connects requests, mail, promises, referrals and consequences. `career.js` advances time and restores saves. `book.js` and `desk.js` expose the journal and actions. |
| Art and business | `works.js` pairs works with images in [Content/Gallery/art](sandboxes/gallery-row/Content/Gallery/art/), which also holds fonts and music. `artists.js` manages portfolios and contracts. `collectors.js` handles offers and settlement. `rules.js` and `foundation.js` define balance, state and ledger. |
| Character models | `walkers.js` animates residents. Check `neighbors.js`, `stella.js`, `../bob-sandbox/bob.js` and `../person.js` for the meshes. |
| World and controls | `main.js` and `play.js` run the scene. `row.js`, `rooms.js` and `town.js` place buildings, interiors and residents. See `conversation-camera.js` for framing and `pointers.js` for input. |

Preserve character, artwork and topic IDs across saves. Reveal facts only after discovery. Allow two player replies by default and a third for an unresolved decision. The simulation owns trust, budgets, offers and payments. Dialogue alone can never settle a sale. Test callbacks, payouts and reloads for missed or duplicate effects.

## Build and check

- Follow [Cloud setup](cloud/README.md) with Node 24. Build with `npm --prefix sandboxes/gallery-row run build:hosted`, then use `npm run cloud:serve` for local play. Edit source and rebuild. Never hand-edit `dist/`.
- Use mocks or offline fixtures for **all** gameplay QA, including debugging, smoke tests and retries. Never call a model, use player keys or quota, run archived live scripts or start a live dialogue server in Cloud. Keep hosted generation off. Only the player may opt in on their Mac.
- Run `npm --prefix sandboxes/gallery-row test` for the campaign. In [QA](sandboxes/gallery-row/QA/), start with `catalog.mjs` for the cast, `conversation.mjs` for dialogue, `collections.mjs` for story progression and `career.mjs` for consequences and saves.
- For game changes, rebuild and retest after each edit. `npm run cloud:check -- --offline` gives CPU evidence only. Run `npm run cloud:check` for sandboxed Chromium on desktop and portrait touch. Inspect the sheets and trace under `.quality/runs/`. Report failed or missing browser checks as unresolved.
- For game implementations and redesigns, follow the [quality loop](harness/README.md). Keep the owner's exact goal with the run. Align the brief, edit scope, playable target and acceptance checks with that goal. Add reproducible checks for new mechanics. Keep failed attempts and use fresh reviewers with access to captures and traces. Never weaken checks to pass. Inside a review or edit ticket, return only the requested response. Never nest runs or publish from a ticket.

## Push and deploy

For every completed change, including documentation, **push to GitHub and deploy to Vercel** unless the owner explicitly requests otherwise. Publish separately from QA.

1. Fetch `origin/main` from [alexc2684/art-tycoon](https://github.com/alexc2684/art-tycoon). Preserve unrelated work, check the diff and commit only intended files. Push to `main` without force and verify the remote SHA.
2. Check the current production deployment of **alexc2684s-projects / art-tycoon** using the [production notes](cloud/README.md#production-baseline). Verify deployment separately from GitHub. For documentation alone, redeploy the current production files unchanged and verify the source paths and hashes.
3. For gameplay releases, reconcile the previous build with production before replacing live files. Preserve public routes and newer production changes. Build the verified commit from `sandboxes/gallery-row/` using [vercel.json](sandboxes/gallery-row/vercel.json). The playable file is `dist/index.html`. Keep the repository root and private resources out of the upload.
4. Verify Vercel reports **READY** for production and [art-tycoon.vercel.app](https://art-tycoon.vercel.app/) points to it. After a gameplay release, run `node harness/map-transition.cjs --production` to compare the live HTML and check controls. Report the GitHub commit, production URL, checks and any blockers. Never describe an offline preview or a failed deployment as a verified release.
