#!/usr/bin/env bash
# A preview can run without a desktop. The default check also requires sandboxed Chromium.
set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
case "${1:-}" in
  "") gate=check ;;
  --offline) gate=preview ;;
  *) echo "Usage: npm run cloud:check [-- --offline]" >&2; exit 2 ;;
esac
unset "${!OPENAI_@}" "${!OLLAMA_@}" "${!KV_REST_API_@}" "${!AI_GATEWAY_@}" "${!DIALOGUE_@}" "${!SUPABASE_@}"
export DIALOGUE_ENABLED=0
npm test
npm --prefix sandboxes/bob run build
npm --prefix sandboxes/bob test
npm --prefix sandboxes/gallery-row run build:hosted
node -e 'const fs=require("node:fs"), base="sandboxes/gallery-row/dist/";
  const html=fs.readFileSync(base+"index.html");
  require("node:assert/strict")(html.equals(fs.readFileSync(base+"Gallery-Row-3D.html")));
  console.log("Gallery Row SHA-256",require("node:crypto").createHash("sha256").update(html).digest("hex"))'
npm run "$gate" -- --task "${GALLERY_QA_TASK:-}"
