#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ -z "${OPENAI_KEY_FILE:-}" && -f Desktop/Mac/build/.alder-key-location ]]; then
  export OPENAI_KEY_FILE="$(<Desktop/Mac/build/.alder-key-location)"
fi
if [[ ! -s dist/Bob-Sandbox.html ]]; then node QA/bob-sandbox.mjs; fi
export BAY_PORT=0
print "Bob at Harborlight — local test session. Leave this window open to play. Press Control-C to stop."
exec node server/local-dialogue.cjs --bob-sandbox
