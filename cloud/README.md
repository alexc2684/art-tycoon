# Art Tycoon v2 in Codex Cloud

Use `alexc2684/art-tycoon` on `main`. The game is in `sandboxes/gallery-row`. The standalone Bob scene lives in `sandboxes/bob`. Local checks require no Unreal installation, GPU service, Vercel access, player credentials or model API keys.

## Environment

Use Ubuntu with Node 24 and its headers, Python 3.11 or later and a non-root workspace user. Keep access private. Install from the repository root with `bash cloud/install.sh`. Allow package downloads during setup. Playwright also uses `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` and Chrome for Testing downloads at `storage.googleapis.com`. If the image needs Node, select Node 24 or provide NVM with access to `nodejs.org`.

The installer runs three locked npm installs, builds both games, installs the C++ compiler, WebP tools, fonts and Chromium dependencies, then installs Chromium for the pinned Playwright version. It needs apt privileges or the system packages already present. Use the same unprivileged account for browser installation and testing. If needed, set `CHROMIUM_PATH` to a compatible sandboxed Chromium executable. Never turn off browser sandboxing.

## Start a task

Read [AGENTS.md](../AGENTS.md) and [the current brief](../harness/BRIEF.md). Use mocks and offline fixtures for all tests. Leave generation off. Never run the Mac launchers or the optional model server in a cloud task.

1. Run `npm run cloud:check -- --offline` for the controller tests, Bob sandbox, Gallery Row build, simulation and CPU renders. Review the contact sheets under `.quality/runs/<run>/round-01/visual/` and `cast/`.
2. Run `npm run cloud:check` to include isolated Chromium checks at 1440 × 810 and 390 × 844. Report browser launch failures, missing WebGL 2 or missed frame budgets separately. A CPU pass alone gives no release approval.
3. For interactive work, run `npm --prefix sandboxes/gallery-row run build:hosted` and `npm run cloud:serve`. Open http://127.0.0.1:4173/ in the workspace browser. Without Supabase configuration the static build shows the menu only. Use `node harness/cloud-save.cjs` for isolated gameplay with intercepted sign-in and cloud storage. Rebuild after changing game source.
4. Use `npm run status` and [the harness guide](../harness/README.md) for the latest report and reproduction instructions. After verification, follow [Push and deploy](../AGENTS.md#push-and-deploy) to publish completed changes to GitHub and Vercel.

## Production baseline

Inspect the deployment currently serving [art-tycoon.vercel.app](https://art-tycoon.vercel.app/) before publishing. Check whether Vercel already deployed the intended change. Use the existing project for a manual deployment when needed.

The December 29, 2026 production deployment included `public/index.html`, `public/classic.html` and `public/previous.html`. Its game HTML, `World/quarry/voices.json`, `World/quarry/line-check.mjs` and `server/dialogue-service.cjs` differed from the build at GitHub commit `997ee8c`. Compare the active Vercel source files with the starting revision before shipping gameplay changes. Uploading only a fresh `dist/` would lose the other pages and the API.

For historical comparisons, the December 26 build at `0b412fe` produced 6,963,112 bytes with SHA-256 `ca3201dbbf308c63692b3a77868c5e963460f47d82b302389c6eb53193cf89da`. Use `sha256sum sandboxes/gallery-row/dist/index.html` to identify a local build.

### Cloud menu release

The night edition that first shipped email saves contains a tavern, evening gameplay and save migrations absent from the repository build. Its source deployment is `dpl_HxpCoSxxguf3dsZ3QBBeMrevSrcR`. Keep a private copy of its original `public/index.html` under `.quality/release/baseline.html`. The [reconciliation builder](../sandboxes/gallery-row/QA/reconcile.cjs) verifies that exact input, compiles the current menu and game controller into the night edition and preserves its embedded art and music. Its output uses the existing production configuration. Recheck the active deployment for newer changes before every release.

```sh
node sandboxes/gallery-row/QA/reconcile.cjs .quality/release/baseline.html .quality/release/reconciled.html
node harness/cloud-save.cjs .quality/release/reconciled.html
node harness/map-transition.cjs .quality/release/reconciled.html
```

For this release, replace only `public/index.html` in the verified source manifest. Preserve the other pages, API, headers and assets by their existing hashes. Compare every deployed path and hash after publishing. Keep the baseline, release HTML and all test data out of Git.

### Signed-in character dialogue

Production uses the original verified night HTML as `night.html` outside the public directory. [The hosted build](../sandboxes/gallery-row/hosted/build.cjs) runs the reconciliation above and writes `public/index.html`. Keep the other public files, night voice profiles and security headers from the active deployment. Include both API handlers (`api/beta.js` and `api/dialogue.js`), `server/access.cjs`, the other server modules, locked npm dependencies (including esbuild), reconciliation sources and controller. The API and the browser share `World/quarry/line-check.mjs`. The hosted build also reads `World/quarry/lines.js` for Ethan’s reply. Check the release with `node sandboxes/gallery-row/QA/hosted-browser.cjs .quality/release/reconciled.html` and repeat with `--touch`. These checks intercept all requests and skip WebGL drawing unless given `--render`.

Configure the [private beta verifier](../sandboxes/gallery-row/README.md#cloud-saves) on the server before deploying. The static preview has no beta endpoint. Set `DIALOGUE_ENABLED=1` only in production. The endpoint checks the Supabase session and confirmed email before requesting GPT-6.2 Sol. Production uses the OpenAI Responses API directly when the server has an `OPENAI_API_KEY`. Without a key, the service uses Vercel AI Gateway with the deployment identity. Keep previews and Cloud QA on fixtures. A GET to `/api/dialogue?status=1` checks configuration without invoking a model. Players can change **Live dialogue** in **Settings** on the title screen or calendar. The choice persists in that browser. Failed or rejected replies use the written line without a diagnostic label.

For limited access, production uses `DIALOGUE_QUOTA=regional` in a single region. The default targets are 250 requests per UTC day across the game, 90 per account per day and 20 per account per minute. Cache eviction and concurrent instances can undercount requests. Use the atomic Redis path with both KV REST variables for enforceable shared counters before wider access.

#### Troubleshooting live dialogue

The public configuration check never generates a reply. It can report `configured: true` even when a provider rejects requests. Inspect Vercel's production logs for `Dialogue fallback` and the reason code. Provider details stay out of the conversation and saves. No player text or credentials are included in these log messages.

- `unsafe_reply` means the game rejected generated text. The next field identifies the failed check, such as `sentence_count`, `missing_clue` or `transaction`. The label alone does not indicate provider moderation.
- `provider_verification_required` means the Vercel team needs to complete AI Gateway customer verification. Signing back into the game cannot clear that requirement.
- `provider_credits_exhausted` means the AI provider has no usable credits. Check its billing dashboard. Both account blocks pause new provider calls for 30 seconds on that server instance. Once resolved, the next eligible turn can use live dialogue without a new build.
- `timeout` means the reply missed its deadline. Production allows 10 seconds for quota and generation and 14 seconds for the full browser request.
- After rotating the production-only `OPENAI_API_KEY` in Vercel, deploy again to use the new key. Keep keys out of source, logs and browser assets.
