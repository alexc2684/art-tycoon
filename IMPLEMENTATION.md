# Alder Cove implementation and validation

## Existing project

The v2 target uses Three.js 0.188.0 and ES modules with esbuild 0.28.2. Node 24 builds a self-contained HTML game. RowGame keeps the rendered street and the interiors of Cove Insurance, Harborlight Gallery and Quarry Coffee in one scene. FloorMap handles movement and collisions. The exterior includes Quarry Steps and a waterfront. There are no separate private houses in this level. The original scene exposes the player, Bob, Ethan, Andy, Julia and three frames. A compatible Stella model, earlier gallery artwork and a larger library of character meshes can be reused. The DOM handles navigation, music and touch. The exploration slice had no persistent economy, NPC dialogue or save format.

## Plan and assumptions

1. Lock the owner brief and baseline. Read Character drafts from the supplied Excel workbook and import the existing paintings. Extend the six named residents with local characters and artists where the brief needs them.
2. Build a serializable state machine and calendar. Verify the ledger and inventory before hooking them to the three frames.
3. Implement hidden collector preferences, autonomous visitors, Bob’s introduction, recommendations, reservations and settlement. Check price ceilings and prevent duplicate settlement.
4. Let artists show their portfolios where players meet them. Add artist relationships, contracts, payments, release dates, exhibition and career history.
5. Connect referrals, conditional conversations, journal entries and commitments to dated events. Keep the gallery open-ended after early requests.
6. Add controls, saving, diagnostics and repeatable simulation, navigation, render and browser tests. Retain failed runs. Treat the requested Steam quality as a release standard. There is no request to publish a depot.

Store campaigns in a dedicated table with row-level security. Keep the workbook’s longer-term character ambitions as background when they concern out-of-scope travel or activities. Test in isolation from existing player saves.

## Short conversations · 26 December 2026

The [dialogue revision](harness/BRIEF.md) supersedes the original live-generation exclusion. The day, visit count and relevant social events determine whether an encounter is new. Choosing a reply or typing a question stages the same campaign decision on an isolated copy of the save. A commit checks the original state and consumes its result once. Closing a pending exchange cancels it. A loaded save relinks the active offer and the matching pitch so comparing works cannot reset a rejected price.

The approved memory, work, recent exchanges and player line are sent only after opt-in. The provider writes dialogue. The simulation owns discoveries, cash, offers, friendships, referrals and artist invitations. The browser and server both check the written response before it reaches a save. Each saved player line is a fixed summary or authored question.

## What a resident can see and hear

The game resolves direct questions such as “What are you showing me?” locally. It uses the same scene for the suggested questions and the optional dialogue request. `World/quarry/awareness.js` binds one transient record to each campaign. Loading a slot, changing the day or leaving a room clears it. Existing save files need no migration. The saved conversation keeps its approved reply and a fixed subject summary. A clarification leaves the turn count unchanged.

- **Artwork.** A selected slide or a work shown to the visitor takes priority. Otherwise use the public easel or the visitor’s current frame. Match the work by ID, including a numbered edition. `art-details.js` holds each visible detail and first-person comment. Review both against the image whenever it changes. The comment remains visible after the conversation ends. Inspection still shows the full catalog entry.
- **Surroundings.** `perception.js` reads actor positions, room boundaries, facing and nearby objects. Keep its object positions aligned with the room builders. The speaker can describe things within the tagged set. Scene text never transfers private motives, scores or budgets.
- **The Copper Harp.** The hosted night build has an additional collector, Eric, and pub choreography. `QA/reconcile.cjs` connects each speaking pair to `overheard.js` before choosing a caption. Each table keeps two lines, with a 90-second simulation time limit. A speaker, partner or nearby listener can recall the line. Moving closer later does not confer access. Approaching a resident briefly retains the relevant exchange while the player walks.
- **Live replies.** The service validates the optional context object and still accepts older clients. The browser and server reject unsupported replies. Only the simulation can change a sale, commitment or discovery. To disable the new scene layer in a browser, set the local storage entry `harborlight.awareness` to `0` and reload. Remove that entry and reload to restore it.

From the repository root, run the campaign suite and then test the reconciled night build with its matching voice file alongside it. Both commands below use offline fixtures.

```sh
node sandboxes/gallery-row/QA/awareness.mjs .quality/release/reconciled.html
node sandboxes/gallery-row/QA/awareness-browser.cjs .quality/release/reconciled.html --on-demand
```

The browser check exercises the actual controls on desktop and portrait touch. `--on-demand` limits 3D drawing to captures. Omit it for continuous rendering. Use `--scene=insurance`, `--scene=gallery` or `--scene=tavern` to replay one case. Keep the full browser gate for performance checks.

## Play

[Open the game](https://art-tycoon.vercel.app/) in a WebGL 2 browser. **New Game** uses Supabase email sign-up and prompts for a cloud slot. **Load Game** uses the existing session or prompts for email sign-in. Choose an occupied slot to resume. The calendar has **Save now** and **Load** controls. See [account setup](sandboxes/gallery-row/README.md#cloud-saves) for hosted and local builds.

Walk with WASD or the thumbstick. Tap a shop or press 1 for insurance, 2 for the gallery, 3 for Quarry Steps and 4 for coffee. Click a person, easel or frame to approach it. E interacts nearby. **Here** or N lists people and objects in your part of town. M opens the map. The gold ring marks your position. Select a numbered marker or a destination button to start walking. R resets your position and view in the current area. Press Escape to dismiss a page or leave an interior. H displays the controls. The speaker button toggles the existing music.

| Goal | How to play |
| --- | --- |
| Meet your first collector | Open Harborlight with the button or O. The doors open at 9 am. Watch Bob, talk to him, and choose a work from the wall or storage. Read his response before committing. |
| Meet an artist | Find Ruby at the Waterfront, May on Quarry Steps, Inés at Quarry Coffee or Kit at Cove Insurance. Select **Here**, choose the artist and ask about their art. Try asking Ruby about the white lines in her prints, then about her plans. |
| Browse a portfolio | On the second or third turn, choose **Yes, show me** or **Maybe later**. Swipe, scroll over the artwork, use the left and right arrow keys or choose **Previous** and **Next**. Each artist starts with three works. Select a piece to inspect it and choose whether to consign or buy it. |
| Manage a collection | Open Artwork with I. A frame can hold a single work. Empty hooks accept replacements. The fourth inherited work starts in storage. Buying outright transfers ownership. Consignment pays the artist when a collector buys. |
| Keep in touch | J opens the journal. Read letters and requests, check a resident’s schedule and invite a collector. There is one invitation per day. The journal only records discoveries. |
| Support an artist | Talk to the artist again and reopen their portfolio. Build trust, choose how to promote the work, and consider the proposed split. Keep the commitments you accept. A painting can take a turn in the window once. Only days with actual viewings earn exposure. |
| Run the clock | Click the date or press T. An active day lasts about 12 minutes at normal speed, before pauses. Space pauses the clock. Wait an hour or end the day to see new work, visits and messages. Day length and the requested 60–120 minute experience are design targets, not measured human session lengths. |

## Simulation architecture

### Three-work collections

Open **Journal → Collectors** and choose a buyer to see three frames. Select a filled frame to read the buyer’s note and inspect the work. The first sale reveals why they collect. The second shares a personal memory. The third completes their story and gives you an illustrated keepsake. Open **Journal → Keepsakes** to pin one to the journal button, swap it or unpin it. A completed collector can still talk, make introductions and shop for gifts.

The first three settled purchases in each buyer’s history are permanent, including signed prints and walk-in sales. Existing saves use that same history, even after older mail expires. A hold only counts once paid. The third settlement emits `CollectionCompleted` once. Restoring a save rebuilds the display without replaying sales. The optional `pinnedGift` save field stores the ID of a collector whose story is complete.

The story text lives in `collection-stories.js` and the illustrations in `keepsakes.js`, both keyed by collector ID. Run `node sandboxes/gallery-row/QA/collections.mjs` from the repository root for all eight stories, buyer budgets, reservations, prints, later gifts and legacy saves.

### Modules

All game modules below are under [World/quarry](sandboxes/gallery-row/World/quarry). [The content guide](sandboxes/gallery-row/World/quarry/CATALOG.md) describes source provenance, character import, dialogue authoring and artwork fields.

| Module | Responsibilities |
| --- | --- |
| rules.js | The next new game's prices, rent, time, presentation choices, decision weights, thresholds and limits. Existing saves keep their balance settings. |
| foundation.js | Stable IDs, serializable runtime state, seeded random generator, append-only cash ledger, inventory and bounded memories. |
| collectors.js | Taste, observation, offers, holds, counteroffers and unique sale settlement. A hard budget ceiling is independent of the weighted evaluation. A counteroffer must be resolved before a work can be held at full price. |
| artists.js | Production, direct acquisition, consignment, promotion, agreements, satisfaction and separate commercial and critical recognition. |
| conversation.js | Visit boundaries, suggestions, memory, short exchanges, transaction preview and commit. |
| intent.js, voices.json | Typed intent rules and twelve voice profiles. Each uses the corresponding character's authored goals and eligible dialogue. |
| conversation-ui.js, line-check.mjs | Consent, composer, cancellation, hard timeout, plain text and shared response checks. |
| network.js | Social links, dialogue conditions, delayed mail, opportunities, promises, referrals and consequences. |
| cloud.js | Account session, cloud slot selection, queued writes, conflict handling and single-save compatibility. |
| career.js | Calendar, schedules, visitors, end-of-day processing, scene projection, save validation and restore. |
| book.js and desk.js | Player-facing pages and command routing, HUD, shortcuts, menu pause and local storage. |
| main.js, pointers.js and play.js | Three.js scene, camera, game loop, path following, thresholds and controls. |
| town.js, walkers.js, studios.js and conversation-camera.js | Moving residents, collision updates, easels, frame selection, proximity, picking, approach and speaker camera. |

The simulation emits dated events with monotonically increasing IDs. One successful sale changes the work’s status, removes it from the wall and pays the artist before dispatching ArtworkSold. Career and social handlers then record the placement, resolve matching requests and queue future invitations. Reloading restores records without replaying these handlers. Critical events, artwork history and per-person memory are capped separately. Financial records and completed placements remain available. New releases follow each artist’s authored sequence. An artist with depleted stock can issue clearly labeled numbered prints of sold originals.

The initial decision weights are 35% aesthetics, 20% motivation, 20% price, 10% trust, 5% reputation, 5% presentation and 5% circumstances. The buyer adjusts the relative weights. Repeated conversations cannot raise trust indefinitely. Recommendations use the last response for a given collector, day, work and current price. Commissions are stored at acquisition, so a new agreement leaves existing consignments unchanged. The gallery starts with $1,250 and three frames. Weekly rent is $265. Debt still permits consignment. The default commission is 50% and the initial roster limit is two.

## Add an opportunity

1. Add a kind with a label, action and duration in the opportunity definitions in network.js. Zero days means an open-ended request.
2. In an appropriate event handler call create with the kind and the existing IDs for the requester, buyer, artist and work as needed. Write a specific action in the body. Mark an accepted commitment with promise. A stable key prevents duplicate rewards.
3. Handle the action in fulfill, afterSale or a dedicated handler. Call resolve only when the promised work, person and event match. The daily update handles expiry. For a new player action, connect a button in book.js and verify the resulting state.
4. Exercise success, deadline, failure, save/load and replay in the career suite, and test the relevant panel in the controls suite. If the action changes the scene, also test the town adapter and both browser layouts.

## Developer diagnostics

Run from the Gallery Row folder. The diagnostic command works on a fresh game or an isolated campaign JSON fixture. It cannot alter the player’s browser profile. It prints the hidden profile, score factors, relationships, active schedules, network, portfolio access, request definitions, queue, ledger and events. Only the command-line entry point exposes this combined view.

```sh
node QA/diagnose.mjs --reset --seed 1708 --open --minutes 15 --person bob --work boat --pitch personal
node QA/diagnose.mjs --save Harborlight-day-2.json --days 3 --person andy --work headland --pitch space
node QA/diagnose.mjs --save Harborlight-day-2.json --minutes 60 --snapshot
```

Each account has one private row containing up to three campaigns. Older single-campaign JSON is read as Slot 1. Cloud writes check the server timestamp and, when present, the previous revision. Only one write runs at a time. Failed saves warn the player until a manual retry succeeds or the player reloads. Autosaving runs after actions, on room changes, periodically and when the tab hides. Wait for **Save now** to finish before closing the browser. The player returns to the saved room at a safe starting position. The exact walking path and camera angle are transient.
