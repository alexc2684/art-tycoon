# Bob at Harborlight

In the project root, run `node QA/bob-sandbox.mjs` to build `dist/Bob-Sandbox.html`. The standalone HTML uses authored branches and can be opened directly. The sandbox never reads or writes campaign saves. Three speaking turns is the limit, even for offers.

To try the game's live dialogue on macOS, open `Bob-Sandbox.command` in the project root. It starts a private server on an available local port and opens the sandbox. It uses the same key configuration as Play Alder Cove. Live messages are sent to the game’s OpenAI provider and can use API credits. The local session falls back to written dialogue on timeout or service failure. The log identifies each line's source. Stop the local server with Control-C.

Pick a scene, type a line or click a suggestion. Number keys 1 through 3 select suggestions outside the text field. Undo branches from your last reply. The return visit follows the story you heard, or starts with the red mitten story when selected from the menu. The red mitten, offers and proposed lines are sandbox examples. Bob's character, the gallery owner and the fishing unlock come from the character drafts. The Red Sail has the same $2,800 asking price as the inherited linocut.

Run `node QA/bob-sandbox-test.mjs` after rebuilding. `node QA/bob-service.cjs` checks the model contract against a simulated provider.
