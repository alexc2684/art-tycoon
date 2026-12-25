# Art Tycoon

[Play Art Tycoon](https://art-tycoon.vercel.app/) · Manage a New York gallery, curate five works, negotiate with visitors and keep your lease.

## Run from source

With Node 24 and npm, run these commands in the repository root.

```sh
npm ci
npm run build
```

Open `Content/Gallery/index.html` in Chrome after building. Serve `dist/` over HTTP for web hosting. The build generates the Three.js bundle and local print textures. Run the build before using the desktop wrappers or Unreal. `npm run offline` also creates a self-contained HTML file.

The offline game, the macOS and Windows apps and the Unreal project share the same campaign in `Content/Gallery`. The default game uses a real-time Three.js world in WebGL 2. An illustrated view is available in the game menu and loads automatically if WebGL 2 is unavailable. Unreal also has a native guided exhibition. The project runs without a backend.

## Play

**On a phone**, tap the floor or use the thumbstick to walk. Drag to look around and pinch to zoom. In Build, drag with two fingers to pan. Tap a portrait to approach a visitor. Tap the speed to cycle among 1×, 2× and 4×. Tap the date to review the month. The fair offers direct access through Booths and a Reset position button.

Start the Mac app, open the standalone HTML in Chrome, or extract the whole Windows folder and run **Art Tycoon.exe**. Keep the packaged files together. Local autosaves use three slots. Each host keeps its own saves. Moving or renaming the standalone HTML may change which saves the browser sees.

**First show.** Stay solvent through at least 12 months, sell 24 originals, represent six artists and reach 80 reputation. The optional guide follows your own decisions from the first five works to the first sale, replacement and artist report. Choose **Skip guide** to start independently. The gallery menu can bring the guide back. The monthly fair and full set of controls stay available.

**Originals.** Each of the 96 works can sell only once. Walk-ins, personal viewings, holds, staff and mail all draw from the same stock. A sale clears the frame and cancels competing offers. Select the empty frame or choose **Collection → Fill wall** to hang another original on consignment. There is no upfront fee for work by an artist you represent. Two sales by one artist unlock their next pair. Existing saves retain past receipts, payments and progress. Previously sold titles move off the walls.

**Artist results.** Open **Collection → Artists** or the Ledger to compare time on view, interest, passes, sales and receipts after the artist’s share. Exposure and interest start with this version.

Choose five works or use **Auto-pick five**. Open the doors and watch where visitors stop. Ask a question before you pitch. Your first guided visitor has time for two questions. Other browsers allow one per visit unless you have coffee. Learn two different details across visits, help someone or get to know them in town to build a relationship. Buyers may need two days to consider a higher price. Return to **People** to invite them back. Recommendations that sell can earn referrals. Guests can also bid, request a two-day hold, ask to compare neighboring pieces, look for a work from storage or ask a favor. Taking a reserved title off view cancels that sale. Look for replies in **Mail**. A pushy pitch can end a relationship for good. Under **People**, switch to **Assistants** to hire. **Collection** includes the guest show and the **Sold** archive. This version can import an earlier gallery from the same host and keeps the old save intact. **Goals** shows your progress, monthly brief and story journal.

**Walk** with WASD, drag to turn, scroll to zoom, hold Shift to run or tap a destination. Press E near a person or object. Selecting a name or portrait walks over to them. C centers the camera. R resets your position to the gallery entrance or the fair aisle. The gallery menu lets you change your character under Your look.

**Build** with B. Time pauses. Select a numbered work to set it on a freestanding wall. Use Furnish to buy an item, then drag or tap the floor. R rotates the selection, Enter confirms and Esc cancels. Select a portable wall and use Rehang to return the print to its original location. The game checks access to the entrance and viewing positions before accepting the layout.

**In Mail**, sign, counter or decline. Artists will negotiate freight and their share of future sales for up to two rounds. An agreement still needs your signature. Buyers allow one counter and may walk away. Watch the proceeds preview before sending.

**Around Orchard Street**, choose **Nearby** (**Town** on a phone), press N, or walk out of the gallery and turn left for Half Moon Coffee or right for Lucky Pear Grocery. Shop visits pause the clock. The crowd changes each day. A $4 coffee gives you an extra question that day. Every fifth cup is free. A $3 bag of pears fills the gallery fruit bowl and gives your next walk-in two more days to browse. Biscuit the shop cat picks a favorite work every day.

**Meet the neighbors.** Get to know 12 regulars, including four new buyers. Follow up on their story. You can pick it up again on a later visit. Ask what they’d hang and show them one postcard per person per day from your wall. When someone likes the work and can afford it, walk back together for a private viewing. The buyer can collect it at full price, with the usual artist split. Each neighbor gets one private viewing per month. Check Mail the next day and People for past purchases and where to find them.

**At the fair**, the first trip costs $450 and two days. Walk up to people or use Booths to meet artists and visitors. Ask each artist about a show to earn a stamp, then give your favorite a blue ribbon for one reputation point. You can pitch one artist per month. After pitching, keep exploring or leave and return free through day 30. Traveling to the fair closes your gallery and sends visitors home. Reset position returns you to the aisle.

Use Space to pause, 1, 2 or 4 for speed, O for the door, M for mail, F for the fair, L for the ledger, G for goals and Esc to step back. Music starts muted. The speaker switches it on. Windowed desktop play works best at 1280 × 720 or larger.

Cleo adds one observation every two open days with a guest. At $1,400, $2,400 or $3,400 per month, she can add one, two or three clues per visit, up to three per person. Omar costs $2,100 a month and can close two sales for visitors you questioned, once they have had time to browse. Existing contracts keep the old rate until the next bill unless you promote Cleo.

## Unreal Engine 5.9

On a Mac with Unreal Engine installed, open **Play Mac.command** for game mode. For editing, open **ArtTycoon.uproject** in Unreal 5.9 and press Play. The editor map starts empty. The controller creates the desk on play and builds the native room on demand. Choose **Unreal exhibition** in the gallery menu for the separate native presentation. This presentation displays the five works in a fixed room. The interactive walk and build views run in WebGL. Use Previous and Next to visit the hanging works and Back to gallery desk to resume.

The project includes the source of the Mac editor module. Use **Build Mac.command** after a C++ change or for another compatible Mac. Set UE_ROOT if the engine is outside /Users/Shared/Epic Games/UE_5.9. Unreal plus Xcode and the Metal toolchain are required for the Mac editor build. Other targets need their own local Unreal build. No editor binaries are in either Steam depot.

## Edit

- `World/` contains the 3D environment, character rigs, movement, interactions, furniture and collision tests. Run `npm run world` to regenerate the browser bundle and offline textures after edits. The Three.js license is in `Content/Gallery/THREE-LICENSE.txt`.

- `Content/Gallery/cast.js` defines the founders, original visitors, chapter choices and endings.
- `ensemble.js` adds the other studios, clients and works. The IDs join catalog records to images. Preserve existing IDs when updating a saved game.
- `neighbors.js` contains the neighborhood cast and branching stories. `block.js` manages recurring encounters, treats and private viewings. `outing-ui.js` handles the local map and conversations. `World/shops.js` builds the walkable shops.
- `guide.js` contains the skippable opening steps and the artist comparison.
- `voices.js`, `backstories.js` and `cameos.js` contain the written dialogue. `conversation.js` handles staff responses to the current gallery situation.
- `encounters.js` selects visits, resolves holds and remembers outcomes. `negotiation.js` handles offers and commissions. `deals-ui.js` renders them.
- `sim.js` handles days, visitors, sales, mail, artist agreements and the ledger.
- `campaign.js` includes monthly exhibitions, personal invitations and room atmosphere.
- `ui.js`, `game.css` and `sound.js` drive the interface, decisions, autosaves and audio.
- `Source/ArtTycoon/TycoonGameMode.cpp` provides the Unreal runtime bridge and 3D room. The title IDs passed in are checked against the 96 local textures.

## Rebuild from this folder

Use Node 24 or a compatible current version and install the pinned development dependencies with `npm ci`. The game itself does not need npm. The first Windows build downloads the matching Electron runtime and checks its archive hash.

```sh
npm test
npm run test:mobile
npm run offline
zsh Desktop/Mac/build.sh
bash Desktop/Windows/build-win-x64.sh Content/Gallery
```

Install Google Chrome for the Playwright tests. The mobile suite emulates touch, checks layout from 320-pixel phones to tablets, and exercises zoom, simultaneous movement and camera controls, sales, relationships and the fair. To check with an installed Playwright WebKit engine, run `node QA/phone.cjs Content/Gallery/index.html webkit wk` with WEBKIT_PATH set when needed. Run `node QA/outings.cjs "Art Tycoon.html"` after bundling to play through the neighborhood in the offline build. The automated year tests run the illustrated interface, accelerate the in-game clock and use known preferences. Separate 3D tests verify real-time movement, placement, visitors, sales, fair navigation, recovery and reloading. They exercise branching and accounting. The separate player runs used visible controls. The optional Unreal development flag `-ATSmoke` runs through opening, gallery view, tour and return, then exits. Use it on a test profile.

## Dialogue and sales checks

Four independent reviewer agents assessed 1,072 dialogue entries and templates for logic, conversational English and agreement with the surrounding choices. Each entry needed 7/10. The reviewers flagged 166 entries below that mark and reviewed the rewrites. These scores reflect editorial judgment. `QA/dialogue-ratings.json` records initial and final scores, text and review comments. `node QA/review.cjs` checks those scores against the shipped text.

`node QA/originals.cjs` checks exclusivity, old saves, holds, competing transactions and two simulated Standard sales strategies across the same 40 seeds. Both sign the same artists, take incoming offers, and replace works in catalog order. One always asks the first question and pitches the first available piece with the first approach. The other uses the buyer’s known preferences and budget to select a piece and an approach. This comparison measures the impact of informed choices in the simulation. It does not estimate human win rates. `node QA/opening.cjs` exercises the first sale and replacement using the visible UI.

## Scope

The game is a single-player 3D management campaign with a continuing simulation after the first year. Local accolades and save slots are independent of Steam. Dialogue is written into the game and works offline. There is no online account, cloud synchronization or Steam achievement service. Player-facing visuals, text and the original music were created with AI assistance. Bundled font licenses are in the art folder. Review the release kit before distributing.
