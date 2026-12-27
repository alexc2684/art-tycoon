# Art Tycoon v2 · Alder Cove

[Play the game](https://art-tycoon.vercel.app/) · [Codex Cloud setup](cloud/README.md) · [Gameplay and controls](sandboxes/gallery-row/World/quarry/README.md) · [Quality checks](harness/README.md)

Run Harborlight Gallery in a coastal New England town. Get to know collectors, find work for the gallery and keep promises to artists. The campaign lives in `sandboxes/gallery-row` and runs in a WebGL 2 browser. The separate [Bob scene](sandboxes/bob/README.md) explores conversations without touching a campaign save.

## Run locally

Use Node 24 with npm. From this directory, run the following commands.

```sh
npm --prefix sandboxes/gallery-row ci
npm --prefix sandboxes/gallery-row run build:hosted
npm run cloud:serve
```

Open http://127.0.0.1:4173/ and press **2** to walk to Harborlight. Choose **Open gallery**, wait for Bob to approach a painting, then talk to him. Press **J** for the journal and **T** to advance time or export a save.

The static preview uses authored dialogue. Never supply player credentials for QA. For tests, CPU renders, and Chromium installation, follow the [cloud guide](cloud/README.md). The [brief](harness/BRIEF.md), [architecture](IMPLEMENTATION.md) and [content guide](sandboxes/gallery-row/World/quarry/CATALOG.md) describe the game. Private design files are kept outside the public repository.
