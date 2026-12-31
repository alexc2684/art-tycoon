# Art Tycoon v2 · Gallery Row

[Play Alder Cove](https://art-tycoon.vercel.app/) · [Controls, scene and cast](World/quarry/README.md)

Use Node 24, run `npm ci` once, then `npm test` and `npm run build`. Serve a configured build over HTTPS or localhost in a WebGL 2 browser. Three original paintings hang in Harborlight and a fourth is in storage. Choose To gallery, then Open gallery to welcome your first visitor. See [the implementation notes](../../IMPLEMENTATION.md) and [quality report](../../harness/README.md).

## Cloud saves

Starting or loading a game requires Supabase. Both actions use the same [Supabase project](https://supabase.com/dashboard) for email sign-in and saving progress. A build without configuration can display the title screen only.

1. Run [gallery-saves.sql](server/gallery-saves.sql) once in the project's SQL Editor. It creates a private row per account and restricts access with row-level security. A project already using `gallery_saves(user_id, save, updated_at)` with JSON saves and server timestamps needs no schema change.
2. In **Authentication**, enable email sign-in and allow new users. Allow the exact game URL including the trailing slash in **URL Configuration**. Email links use PKCE and must open in the browser that requested them. To offer a code as well, include it in both the **Magic Link** and **Confirm signup** templates. For example, use `Your Harborlight sign-in code is {{ .Token }}`. The game accepts a code in the same tab. Supabase's default mailer is limited to project team addresses. [Configure SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting other players.
3. In the build environment, set `SUPABASE_URL` to the project URL (`https://<project-ref>.supabase.co`) and `SUPABASE_PUBLISHABLE_KEY` to its **publishable** key (`sb_publishable_…`). Both are public in the built HTML. Never use a secret or service-role key. Rebuild and deploy with the existing Gallery Row settings.
4. Set two **server-only** sensitive variables. Use the 64-character hexadecimal SHA-256 digest of a high-entropy random password for `BETA_PASSWORD_SHA256`, excluding any trailing newline. Generate a separate 32-byte random `BETA_GRANT_KEY` encoded as 64 hex characters. Keep both out of Git, public builds and logs. To change the password for new players, rotate only the password digest and redeploy. Replacing the signing key invalidates all existing admissions.

For the Mac launcher, keep the four settings in the ignored `.env.local` alongside this README. Use separate local credentials and a separate Supabase project. Only the two public settings belong in the browser bundle.

After verifying your email, enter the beta password once per account. The game server signs the account ID and stores the signature in Supabase Auth user metadata. It verifies that signature before showing the slot picker or serving hosted dialogue. Signing out, switching devices or replacing a save does not remove access. Direct Supabase access to saves still follows the existing per-account row policies.

Choose **New Game** to sign up by email or use a remembered account. Select a slot. A new gallery opens only once the first write succeeds. Replacing an occupied slot requires confirmation. **Load Game** asks for sign-in when needed and lists the three slots for the current account. Earlier single cloud saves appear in Slot 1. Sign out from the main menu on a shared device.

Press **T** or tap the clock. **Save now** writes to the active cloud slot. **Load** lets you switch slots. The game autosaves after actions, on room changes and periodically. If saving fails, leave the game open and retry. A conflicting write from another device requires loading the latest save. The three slots share a 12 MiB limit and contain campaign state including in-game dialogue history. Old local saves remain untouched in their original browser.

From the repository root, run `node sandboxes/gallery-row/QA/cloud.mjs` for offline account and conflict checks. Run `node harness/cloud-save.cjs` with sandboxed Chromium for a desktop-to-phone transfer using intercepted email and storage fixtures. Both checks run without project credentials.

## Optional live dialogue

Use the [Mac launcher](../../Play-Alder-Cove.command) or run `npm start` after building. The loopback server reads the existing game configuration through the launcher, or accepts a server-only `OPENAI_API_KEY` or `OPENAI_KEY_FILE`. The browser starts with written dialogue. Choose **Settings → Live dialogue** on the title screen or calendar to send a line and limited scene context. The default OpenAI model is GPT-6.2 Sol. See [local play, mock-only QA and known limitations](../../harness/README.md).
