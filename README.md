# Art Tycoon | Alder Cove

[Play on the web](https://art-tycoon.vercel.app/) · [Orchard Street campaign](https://art-tycoon.vercel.app/classic.html)

Come home to your grandmother’s gallery in a coastal New England town. You have $1,250 and three originals. Open the doors, notice where people linger and make a sale. The seasons change every 28 days. Stay by the harbor, move to Boston or Chicago, then open in New York. Keep a manager at any gallery you want to revisit.

## First day

- Choose **Come home**, customize your look and open the envelope. Go to the gallery and open the door. Nia likes a quiet minute before you discuss the art. You can use the reply buttons throughout.
- Choose **Offer** to discuss a price. A typed dollar offer opens a review screen. Only **Sell** settles your own deal. Use **Hang art** to move a work. Select one frame and then another to swap them or choose a replacement. You keep the full price of your three inherited works. Check the gallery share on consigned work.
- Use WASD or tap a destination to walk. Drag to turn, press E to interact and R to recover. **Map** travels instantly. Try a coffee at Half Moon, shop for pears, visit a neighbor or meet four artists at the weekly fair. **Here** shows people nearby. **Journal** records what you learn.
- A full day lasts about 17 minutes in active play. Conversations and building pause time. Tap the date or sleep at home to advance. Every seventh night brings bills. A framing shift on the map pays $620 if you need a cushion.
- **Manage** covers advertising, insurance, assistants, renovations, artist support and city travel. Choose **Interior** in the gallery to move furniture. Keep a branch to pay a manager, or confirm selling the lease to recover cash. **Goals** tracks career milestones.
- Three autosave slots are specific to each host or app. The earlier campaign and its saves stay separate under **Saved galleries** in the web and Mac editions.

## Run and verify

Use Node 24 and npm. Build from the repository root.

```sh
npm ci
npm run build
npm start
```

Open the printed private address. The loopback server uses port 52919 by default so saves survive restarts. Set BAY_PORT to choose another. On macOS, **Play Alder Cove.command** starts the same server. Run **npm run offline** to create a standalone HTML edition with written dialogue. Run **zsh Desktop/Mac/build.sh** after building to package the universal Mac app.

The simulation controls actions, inventory, trust, timing and sale amounts. The dialogue service uses GPT-6 Luna for casual lines and GPT-6.2 Sol for consequential turns. On a connected game, OpenAI receives the latest message, recent conversation, fictional profile and scene. You can choose offline dialogue in the menu. Timeouts, missing credentials or an invalid reply fall back to local text.

Set OPENAI_API_KEY or OPENAI_KEY_FILE only for the server process. The Mac app also supports a private file named .alder-key-location beside the app containing the path to a key file in your home folder. The app looks for Node in the standard Homebrew paths. Keep credentials outside the project and app. A static host uses written dialogue. The hosted function defaults to disabled in production. Only enable DIALOGUE_PRODUCTION=1 on an access-controlled deployment with a server-side key and usage controls.

```sh
npm run test:harbor
node QA/cove.cjs "$GAME_URL"
node QA/harbor-local.cjs "$GAME_URL"
node QA/harbor-ui.cjs "$GAME_URL"
node QA/harbor-dialogue.cjs "$GAME_URL"
node QA/harbor-career.cjs "$GAME_URL"
```

Set GAME_URL to the printed address. The interface tests use Playwright WebKit and isolated saves. Set WEBKIT_PATH if needed. Add --live to the dialogue test to make real, billable model calls. Browser tests otherwise exercise written replies. The development [benchmark](benchmark/README.md) is independent of the game’s release checks.

## Design and code

The daily rhythm and friendship callbacks draw on [Stardew Valley’s friendship system](https://stardewvalleywiki.com/Friendship). Remembered preferences and the character journal draw on [The Sims 4 character profiles](https://help.ea.com/en/articles/the-sims/the-sims-4/gender-romance-attraction-guide/). A second look after a studio visit can change a particular buyer’s interest in one original. A missed promise can leave a grudge. Neither event guarantees a sale.

- Content/Gallery/life-mind.js and life-social.js handle the five layers of buyer behavior. The conversation lab imports the same transitions.
- life-business.js owns the ledger, branches, artist agreements and events. life-play.js, life-gallery.js, life-conversations.js and life-town.js connect the controls to the simulation.
- QA/world.cjs builds the local 3D scene and bundles only curated public profile data. The source files are under World/ and benchmark/. Dialogue credentials and captures stay out of the game.
- World/coast.js and World/cottages.js build the street and residences. The four cities reuse a navigable block and three styles of home with different residents, skyline and scenery.

## Orchard Street | earlier campaign

The following controls, monthly goals and dialogue review apply to **classic.html**.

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

## Shared and Orchard Street source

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

Install Google Chrome for the Playwright tests. The mobile suite emulates touch, checks layout from 320-pixel phones to tablets, and exercises zoom, simultaneous movement and camera controls, sales, relationships and the fair. To check with an installed Playwright WebKit engine, run `node QA/phone.cjs Content/Gallery/classic.html webkit wk` with WEBKIT_PATH set when needed. Run `node QA/outings.cjs` to test the earlier neighborhood. The automated year tests run the illustrated interface, accelerate the in-game clock and use known preferences. Separate 3D tests verify real-time movement, placement, visitors, sales, fair navigation, recovery and reloading. They exercise branching and accounting. The separate player runs used visible controls. The optional Unreal development flag `-ATSmoke` runs through opening, gallery view, tour and return, then exits. Use it on a test profile.

## Orchard Street dialogue and sales checks

Four independent reviewer agents assessed 1,072 dialogue entries and templates for logic, conversational English and agreement with the surrounding choices. Each entry needed 7/10. The reviewers flagged 166 entries below that mark and reviewed the rewrites. These scores reflect editorial judgment. `QA/dialogue-ratings.json` records initial and final scores, text and review comments. `node QA/review.cjs` checks those scores against the shipped text.

`node QA/originals.cjs` checks exclusivity, old saves, holds, competing transactions and two simulated Standard sales strategies across the same 40 seeds. Both sign the same artists, take incoming offers, and replace works in catalog order. One always asks the first question and pitches the first available piece with the first approach. The other uses the buyer’s known preferences and budget to select a piece and an approach. This comparison measures the impact of informed choices in the simulation. It does not estimate human win rates. `node QA/opening.cjs` exercises the first sale and replacement using the visible UI.

## Scope

The game is a single-player 3D management campaign with a continuing simulation after the first year. Local accolades and save slots are independent of Steam. Alder Cove supports live dialogue and an offline script. Orchard Street uses written dialogue. There is no online account, cloud synchronization or Steam achievement service. Player-facing visuals, text and the original music were created with AI assistance. Bundled font licenses are in the art folder. Review the release kit before distributing.
