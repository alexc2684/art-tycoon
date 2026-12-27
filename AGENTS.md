# Art Tycoon v2

In Codex Cloud follow [the setup guide](cloud/README.md). Read [the brief](harness/BRIEF.md) and any locally supplied design/README.md before changing the world, characters or dialogue. Never commit private design references, Google links or credentials. Work from the repository root. The playable game is in `sandboxes/gallery-row`. Use `npm run cloud:check -- --offline` for the CPU preview and `npm run cloud:check` for the full browser check. For a playable preview use `npm run cloud:serve` after building. Never supply provider keys or start a live dialogue server in the cloud.

All gameplay QA must use mocks or offline fixtures, including smoke tests, debugging, deployment checks and retries. Never call a model for testing, run archived live scripts or use player credentials or quota. Only the player may opt in to live dialogue on their Mac. Keep hosted generation off.

When the owner supplies a game redesign or implementation prompt, use the quality loop described in [harness/README.md](harness/README.md). If you are responding to a structured ticket inside a run, only return the requested response. Never start nested runs.

For a new brief, keep the owner's exact goal with the run. Reconcile any scope changes with the brief, acceptance checks, edit scope and playable target first. Treat prior Gallery Row checks as requirements only where they still apply. Add reproducible checks for new mechanics. Use fresh reviewers who can see the actual captures and trace. After each change, rebuild and retest. Keep unsuccessful attempts and never relax a quality check to get a pass. Do not promote an offline preview as a verified browser release.
