#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ -z "${OPENAI_KEY_FILE:-}" && -f Desktop/Mac/build/.alder-key-location ]]; then
  export OPENAI_KEY_FILE="$(<Desktop/Mac/build/.alder-key-location)"
fi
if [[ ! -f dist/index.html ]]; then npm run build; fi
print "Open the private address below in Safari. Leave this window open while you play."
exec node server/local-dialogue.cjs
