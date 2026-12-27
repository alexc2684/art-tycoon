# Bob at Harborlight

Open [Bob-Sandbox.html](dist/Bob-Sandbox.html) to play offline. All artwork, fonts, characters and written dialogue are embedded. Sessions start fresh and never touch campaign saves.

Choose a first visit, a return visit or a price negotiation. Type a reply or press 1, 2 or 3 to try a suggestion. Each scene ends within three replies. The log shows how Bob responded. Use Undo reply to test a different choice.

## Edit and rebuild

From this folder, use Node.js 24 and npm. Run `npm ci` to install the pinned build tools, then `npm run build` to regenerate the HTML. Run `npm test` to check the saved build and the dialogue service with a mock provider.

- [Dialogue and choices](World/bob-sandbox/dialogue.js) define the three scenarios, story callbacks, trust and the negotiation.
- [Bob’s model](World/bob-sandbox/bob.js) and [the player model](World/person.js) share the [gallery stage](World/bob-sandbox/stage.js).
- [The gallery](World/gallery-row/art/gallery.webp) and [The Red Sail](Content/Gallery/art/cove-boat.webp) are the two source images.
- [The build script](QA/bob-sandbox.mjs) bundles the scene, fonts, licenses and fallback character poses.

## Optional live dialogue

Set `OPENAI_API_KEY` or `OPENAI_KEY_FILE` in your environment and run `npm start`. The macOS launcher [Bob-Sandbox.command](Bob-Sandbox.command) also opens a local session. Live requests send dialogue to OpenAI and may use API credits. Bob falls back to written lines if the service is unavailable. Stop the server with Control-C.

The checkpoint includes the game’s fictional character data for the shared dialogue service. Credentials and saved games stay outside this folder.
