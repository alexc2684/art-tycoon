# Art Tycoon v2 · Gallery Row

[Open the offline build](dist/Gallery-Row-3D.html) · [Controls, scene and cast](World/quarry/README.md)

Use Node 24, run `npm ci` once, then `npm test` and `npm run build`. The output file works on its own in a WebGL 2 browser. Three original paintings hang in Harborlight and a fourth is in storage. Choose To gallery, then Open gallery to welcome your first visitor. See [the implementation notes](../../IMPLEMENTATION.md) and [quality report](../../harness/README.md).

## Optional live dialogue

Use the [Mac launcher](../../Play-Alder-Cove.command) or run `npm start` after building. The loopback server reads the existing game configuration through the launcher, or accepts a server-only `OPENAI_API_KEY` or `OPENAI_KEY_FILE`. The browser starts with written dialogue. Opt in at a conversation to send a line and limited scene context. See [local play, mock-only QA and known limitations](../../harness/README.md).
