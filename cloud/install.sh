#!/usr/bin/env bash
# Ubuntu setup. Run as the workspace user so Chromium and npm share its cache.
set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
fail() { printf '%s\n' "$*" >&2; exit 1; }
[[ $(uname -s) == Linux ]] || fail 'This installer targets Ubuntu Linux.'

# No game provider credentials are needed during installation or the build.
unset "${!OPENAI_@}" "${!OLLAMA_@}" "${!KV_REST_API_@}" "${!AI_GATEWAY_@}" "${!DIALOGUE_@}"
export DIALOGUE_ENABLED=0

node_ready() {
  command -v npm >/dev/null && node -e '
    const path = require("node:path");
    const header = path.resolve(path.dirname(process.execPath), "../include/node/node_api.h");
    process.exit(parseInt(process.versions.node) >= 24 && require("node:fs").existsSync(header) ? 0 : 1)
  '
}
if ! node_ready; then
  for file in "${NVM_DIR:-$HOME/.nvm}/nvm.sh" /usr/local/share/nvm/nvm.sh /opt/nvm/nvm.sh; do
    if [[ -r $file ]]; then
      source "$file" --no-use
      nvm use 24 || nvm install 24
      break
    fi
  done
  node_ready || fail 'Install Node 24+ with npm and its matching development headers, or provide NVM_DIR.'
fi
node --version

flags=(--include=dev --include=optional --no-audit --no-fund)
npm ci "${flags[@]}"
for game in sandboxes/gallery-row sandboxes/bob; do
  npm --prefix "$game" ci "${flags[@]}"
done
npm --prefix sandboxes/bob run build
npm --prefix sandboxes/gallery-row run build:hosted
sha256sum sandboxes/gallery-row/dist/index.html

# gates.py passes HOME but strips cache overrides. Use the same location here.
unset PLAYWRIGHT_BROWSERS_PATH XDG_CACHE_HOME
pw=(node node_modules/playwright-core/cli.js)
admin=()
if (( EUID != 0 )) && command -v sudo >/dev/null && sudo -n true 2>/dev/null; then
  admin=(sudo -n)
fi
if (( EUID == 0 || ${#admin[@]} )); then
  # Playwright refreshes the apt index and installs Chromium's system libraries.
  "${pw[@]}" install-deps chromium
  "${admin[@]}" env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    python3 clang g++ webp fontconfig fonts-dejavu-core fonts-liberation libegl1 libgl1-mesa-dri
else
  echo 'No passwordless sudo. Using the system packages already on this image.'
fi
python3 -c 'import sys; sys.exit(sys.version_info < (3,11))' || fail 'Python 3.11+ is required.'
for tool in clang++ g++ cwebp; do
  command -v "$tool" >/dev/null || fail "Missing $tool. Install clang, g++ and webp on the image."
done
node -e 'require("@napi-rs/canvas").createCanvas(1,1)'
"${pw[@]}" install --no-remove chromium
if (( EUID == 0 )); then
  echo 'Sandboxed browser QA needs a non-root user. Install Chromium under that account or supply an accessible CHROMIUM_PATH.' >&2
fi
