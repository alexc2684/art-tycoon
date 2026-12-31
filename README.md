# Art Tycoon v2 · Alder Cove

[Play the game](https://art-tycoon.vercel.app/) · [Codex Cloud setup](cloud/README.md) · [Gameplay and controls](sandboxes/gallery-row/World/quarry/README.md) · [Quality checks](harness/README.md)

Run Harborlight Gallery in a coastal New England town. Get to know collectors, find work for the gallery and keep promises to artists. The campaign lives in `sandboxes/gallery-row` and runs in a WebGL 2 browser. The separate [Bob scene](sandboxes/bob/README.md) explores conversations without touching a campaign save.

## Run locally

Use Node 24 with npm. For play, configure [Supabase and the server-side beta verifier](sandboxes/gallery-row/README.md#cloud-saves) first. An unconfigured build displays the main menu and requires cloud access to continue.

```sh
npm --prefix sandboxes/gallery-row ci
npm --prefix sandboxes/gallery-row run build:hosted
PORT=4173 npm --prefix sandboxes/gallery-row start
```

Open [Alder Cove locally](http://127.0.0.1:4173/). Choose **New Game**, verify your email, enter the beta password once per account and select one of three cloud slots. Press **2** to walk to Harborlight. Choose **Open gallery**, wait for Bob to approach a painting, then talk to him. Press **J** for the journal.

The game autosaves to the current slot. Press **T** or tap the clock for **Save now** and **Load**. Wait for confirmation before switching devices. **Load Game** shows the slots immediately if you’re signed in. On a new device, sign in with the same email to keep beta access.

The static preview uses authored dialogue. Never supply player credentials for QA. For tests, CPU renders, and Chromium installation, follow the [cloud guide](cloud/README.md). The [brief](harness/BRIEF.md), [architecture](IMPLEMENTATION.md) and [content guide](sandboxes/gallery-row/World/quarry/CATALOG.md) describe the game. Private design files are kept outside the public repository.
