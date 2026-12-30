# Art Tycoon v2 in Codex Cloud

Use `alexc2684/art-tycoon` on `main`. The game is in `sandboxes/gallery-row`. The standalone Bob scene lives in `sandboxes/bob`. Local checks require no Unreal installation, GPU service, Vercel access, player credentials or model API keys.

## Environment

Use Ubuntu with Node 24 and its headers, Python 3.11 or later and a non-root workspace user. Keep access private. Install from the repository root with `bash cloud/install.sh`. Allow package downloads during setup. Playwright also uses `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` and Chrome for Testing downloads at `storage.googleapis.com`. If the image needs Node, select Node 24 or provide NVM with access to `nodejs.org`.

The installer runs three locked npm installs, builds both games, installs the C++ compiler, WebP tools, fonts and Chromium dependencies, then installs Chromium for the pinned Playwright version. It needs apt privileges or the system packages already present. Use the same unprivileged account for browser installation and testing. If needed, set `CHROMIUM_PATH` to a compatible sandboxed Chromium executable. Never turn off browser sandboxing.

## Start a task

Read [AGENTS.md](../AGENTS.md) and [the current brief](../harness/BRIEF.md). Use mocks and offline fixtures for all tests. Leave generation off. Never run the Mac launchers or the optional model server in a cloud task.

1. Run `npm run cloud:check -- --offline` for the controller tests, Bob sandbox, Gallery Row build, simulation and CPU renders. Review the contact sheets under `.quality/runs/<run>/round-01/visual/` and `cast/`.
2. Run `npm run cloud:check` to include isolated Chromium checks at 1440 × 810 and 390 × 844. Report browser launch failures, missing WebGL 2 or missed frame budgets separately. A CPU pass alone gives no release approval.
3. For interactive work, run `npm --prefix sandboxes/gallery-row run build:hosted` and `npm run cloud:serve`. Open http://127.0.0.1:4173/ in the workspace browser. Only built static files are served. Rebuild after changing game source.
4. Use `npm run status` and [the harness guide](../harness/README.md) for the latest report and reproduction instructions. After verification, follow [Push and deploy](../AGENTS.md#push-and-deploy) to publish completed changes to GitHub and Vercel.

## Production baseline

Inspect the deployment currently serving [art-tycoon.vercel.app](https://art-tycoon.vercel.app/) before publishing. Check whether Vercel already deployed the intended change. Use the existing project for a manual deployment when needed.

The December 29, 2026 production deployment included `public/index.html`, `public/classic.html` and `public/previous.html`. Its game HTML, `World/quarry/voices.json`, `World/quarry/line-check.mjs` and `server/dialogue-service.cjs` differed from the build at GitHub commit `997ee8c`. Compare the active Vercel source files with the starting revision before shipping gameplay changes. Uploading only a fresh `dist/` would lose the other pages and the API.

For historical comparisons, the December 26 build at `0b412fe` produced 6,963,112 bytes with SHA-256 `ca3201dbbf308c63692b3a77868c5e963460f47d82b302389c6eb53193cf89da`. Use `sha256sum sandboxes/gallery-row/dist/index.html` to identify a local build.
