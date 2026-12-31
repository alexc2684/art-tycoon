#!/bin/zsh
# Finder launcher. The campaign always runs with writing stored in the game.
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])<24?1:0)' ; then
  echo "Install Node 24 or newer to play the local server edition."
  exit 1
fi
pointer=../art-tycoon/Desktop/Mac/build/.alder-key-location
if [[ -z "${OPENAI_API_KEY:-}" && -z "${OPENAI_KEY_FILE:-}" && -r "$pointer" ]]; then
  locationFile="$(<"$pointer")"
  if [[ -f "$locationFile" && -r "$locationFile" ]]; then
    export OPENAI_KEY_FILE="${locationFile:A}"
  fi
fi
cd sandboxes/gallery-row
if [[ ! -s dist/Gallery-Row-3D.html ]]; then
  node --env-file-if-exists=.env.local QA/quarry.cjs
fi
echo 'Alder Cove · Turn on Live dialogue in Settings to opt in. Control-C stops the server.'
if [[ "${1:-}" == '--no-open' ]]; then
  exec node --env-file-if-exists=.env.local server/local.cjs
fi
exec node --env-file-if-exists=.env.local server/local.cjs --open
