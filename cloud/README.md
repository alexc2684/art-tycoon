# Art Tycoon v2 in Codex Cloud

Use `alexc2684/art-tycoon` on `main`. The game is in `sandboxes/gallery-row`. The standalone Bob scene lives in `sandboxes/bob`. No Unreal installation, GPU service, Vercel access, player credentials or model API keys are needed.

## Environment

Use Ubuntu with Node 24 and its headers, Python 3.11 or later and a non-root workspace user. Keep access private. Install from the repository root with `bash cloud/install.sh`. Allow package downloads during setup. Playwright also uses `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` and Chrome for Testing downloads at `storage.googleapis.com`. If the image needs Node, select Node 24 or provide NVM with access to `nodejs.org`.

The installer runs three locked npm installs, builds both games, installs the C++ compiler, WebP tools, fonts and Chromium dependencies, then installs Chromium for the pinned Playwright version. It needs apt privileges or the system packages already present. Use the same unprivileged account for browser installation and testing. If needed, set `CHROMIUM_PATH` to a compatible sandboxed Chromium executable. Never turn off browser sandboxing.

## Start a task

Read [AGENTS.md](../AGENTS.md) and [the current brief](../harness/BRIEF.md). Use mocks and offline fixtures for all tests. Leave generation off. Never run the Mac launchers or the optional model server in a cloud task.

1. Run `npm run cloud:check -- --offline` for the controller tests, Bob sandbox, Gallery Row build, simulation and CPU renders. Review the contact sheets under `.quality/runs/<run>/round-01/visual/` and `cast/`.
2. Run `npm run cloud:check` to include isolated Chromium checks at 1440 × 810 and 390 × 844. Report browser launch failures, missing WebGL 2 or missed frame budgets separately. A CPU pass alone gives no release approval.
3. For interactive work, run `npm --prefix sandboxes/gallery-row run build:hosted` and `npm run cloud:serve`. Open http://127.0.0.1:4173/ in the workspace browser. Only built static files are served. Rebuild after changing game source.
4. Use `npm run status` and [the harness guide](../harness/README.md) for the latest report and reproduction instructions. Leave deployment to the owner.

## Production baseline

The December 26, 2026 [Vercel game](https://art-tycoon.vercel.app/) was built from Gallery Row. Its standalone HTML has 6,963,112 bytes and SHA-256 `ca3201dbbf308c63692b3a77868c5e963460f47d82b302389c6eb53193cf89da`. Check that baseline on an untouched checkout with `sha256sum sandboxes/gallery-row/dist/index.html`. Future game edits will change it.
