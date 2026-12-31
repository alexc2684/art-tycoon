'use strict';
// Load before game code in QA processes only. Production and the Mac launcher
// never import this module. Tests pass their own in-memory transports.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {Socket} = require('node:net');

if (process.argv.slice(2).some(arg => /^--(live|diagnostic)(=|$)/.test(arg))) {
  throw new Error('Dialogue testing is mock-only. Run npm run test:mock.');
}
for (const name of Object.keys(process.env)) {
  if (/^(OPENAI_|OLLAMA_|DIALOGUE_|KV_REST_API_|VERCEL_|BETA_|SUPABASE_|AI_GATEWAY_)/.test(name)) delete process.env[name];
}
process.env.DIALOGUE_ENABLED = '0';
// A test that forgets to inject a quota fixture must never spend a player slot.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'alder-qa-'));
process.env.TMPDIR = process.env.TEMP = process.env.TMP = tmp;
let blocked = false;
function rejectNetwork() {
  // Gameplay converts transport exceptions into written replies. Make the
  // test fail even when that recovery path catches this exception.
  if (!blocked) console.error('Mock-only QA blocked network access. Inject a test transport.');
  blocked = true;
  throw new Error('Mock-only QA forbids network access');
}
globalThis.fetch = rejectNetwork;
Socket.prototype.connect = rejectNetwork;
process.on('exit', () => {
  if (blocked) process.exitCode = 1;
  fs.rmSync(tmp, {recursive:true, force:true});
});
