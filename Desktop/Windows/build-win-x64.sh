#!/usr/bin/env bash
set -euo pipefail

# Build a portable, unpacked Electron app for Windows x64. This script is
# intentionally platform-neutral: it never executes or emulates the Windows
# binary, so packaging can be done safely on macOS or Linux.

readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly VERSION="${ELECTRON_VERSION:-45.8.2}"
readonly ARCHIVE_NAME="electron-v${VERSION}-win32-x64.zip"
readonly RELEASE_ROOT="https://github.com/electron/electron/releases/download/v${VERSION}"
readonly CACHE_DIR="${SCRIPT_DIR}/.cache"
readonly CACHE_ZIP="${CACHE_DIR}/${ARCHIVE_NAME}"
readonly CACHE_SHA="${CACHE_DIR}/SHASUMS256-v${VERSION}.txt"

usage() {
  cat >&2 <<'EOF'
Usage: ./build-win-x64.sh GAME_OR_GALLERY [OUTPUT_DIRECTORY]

GAME_OR_GALLERY may be a directory containing index.html, or an Art Tycoon
project directory containing Content/Gallery/index.html.
EOF
}

die() { printf 'build-win-x64: %s\n' "$*" >&2; exit 1; }

[[ $# -ge 1 && $# -le 2 ]] || { usage; exit 2; }
input_dir="$(cd -- "$1" 2>/dev/null && pwd -P)" || die "game directory does not exist: $1"
if [[ -f "${input_dir}/index.html" ]]; then
  game_dir="$input_dir"
elif [[ -f "${input_dir}/Content/Gallery/index.html" ]]; then
  game_dir="${input_dir}/Content/Gallery"
else
  die "expected index.html or Content/Gallery/index.html under: ${input_dir}"
fi

if [[ $# -eq 2 ]]; then
  output_dir="$(mkdir -p -- "$2" && cd -- "$2" && pwd -P)"
else
  output_dir="${SCRIPT_DIR}/dist"
  mkdir -p -- "$output_dir"
fi
case "$output_dir" in
  /|"" ) die "refusing unsafe output directory: ${output_dir}" ;;
esac
package_dir="${output_dir}/Art Tycoon-win32-x64"
case "$output_dir/" in
  "$game_dir/"*) die "output directory must not be inside the game directory: ${output_dir}" ;;
esac
case "$package_dir" in
  /|""|"${game_dir}"|"${SCRIPT_DIR}") die "refusing unsafe output directory: ${package_dir}" ;;
esac

mkdir -p -- "$CACHE_DIR"
archive_url="${RELEASE_ROOT}/${ARCHIVE_NAME}"
sha_url="${RELEASE_ROOT}/SHASUMS256.txt"

download() {
  local url="$1" destination="$2"
  printf 'Downloading %s\n' "$url"
  curl --fail --location --retry 3 --silent --show-error "$url" -o "$destination"
}

if [[ ! -s "$CACHE_SHA" ]]; then
  download "$sha_url" "$CACHE_SHA"
fi
expected_sha="$(awk -v name="*$ARCHIVE_NAME" '$2 == name { print $1; exit }' "$CACHE_SHA")"
[[ "$expected_sha" =~ ^[[:xdigit:]]{64}$ ]] || die "Electron SHA-256 entry not found for ${ARCHIVE_NAME}"

if [[ ! -s "$CACHE_ZIP" ]]; then
  download "$archive_url" "$CACHE_ZIP"
fi
actual_sha="$(shasum -a 256 "$CACHE_ZIP" | awk '{print $1}')"
[[ "$actual_sha" == "$expected_sha" ]] || {
  rm -f -- "$CACHE_ZIP"
  die "SHA-256 mismatch for cached Electron runtime (expected ${expected_sha}, got ${actual_sha})"
}

runtime_tmp="$(mktemp -d "${TMPDIR:-/tmp}/art-tycoon-electron.XXXXXX")"
cleanup() { rm -rf -- "$runtime_tmp"; }
trap cleanup EXIT
unzip -q -t "$CACHE_ZIP"
unzip -q "$CACHE_ZIP" -d "$runtime_tmp"
runtime_root="${runtime_tmp}"
[[ -f "${runtime_root}/electron.exe" ]] || die "Electron ZIP has unexpected structure"

rm -rf -- "$package_dir"
mkdir -p -- "$package_dir/resources/app" "$package_dir/LICENSES"
cp -R -- "$runtime_root/." "$package_dir/"
node "$SCRIPT_DIR/brand.cjs" "$runtime_root/electron.exe" "$SCRIPT_DIR/assets/art-tycoon.ico" "$package_dir/Art Tycoon.exe"
mv -- "$package_dir/electron.exe" "$runtime_tmp/unbranded.exe"
cp -R -- "$SCRIPT_DIR/src/." "$package_dir/resources/app/"
mkdir -p -- "$package_dir/resources/app/game"
cp -R -- "$game_dir/." "$package_dir/resources/app/game/"
cp -- "$SCRIPT_DIR/assets/art-tycoon.ico" "$package_dir/art-tycoon.ico"
cp -- "$SCRIPT_DIR/assets/art-tycoon.svg" "$package_dir/art-tycoon.svg"

cp -- "$SCRIPT_DIR/NOTICE.md" "$package_dir/NOTICE.md"

[[ -f "$runtime_root/LICENSE" ]] && cp -- "$runtime_root/LICENSE" "$package_dir/LICENSES/ELECTRON-LICENSE.txt"
[[ -f "$runtime_root/LICENSE.electron.txt" ]] && cp -- "$runtime_root/LICENSE.electron.txt" "$package_dir/LICENSES/ELECTRON-LICENSE.txt"
[[ -f "$runtime_root/LICENSES.chromium.html" ]] && cp -- "$runtime_root/LICENSES.chromium.html" "$package_dir/LICENSES/LICENSES.chromium.html"
cat > "$package_dir/runtime-manifest.txt" <<EOF
Art Tycoon portable Windows x64 package
Electron version: ${VERSION}
Electron archive: ${ARCHIVE_NAME}
Electron archive URL: ${archive_url}
Electron archive SHA-256: ${actual_sha}
Built at (UTC): $(date -u '+%Y-%m-%dT%H:%M:%SZ')
Game source: Art Tycoon / Gallery
EOF

# Checks are deliberately static: this Mac cannot execute a Windows binary.
node --check "$package_dir/resources/app/main.js"
node --check "$package_dir/resources/app/preload.js"
[[ "$(od -An -tx1 -N2 "$package_dir/Art Tycoon.exe" | tr -d ' [:space:]')" == "4d5a" ]] || die "output is not an MZ Windows executable"
[[ -f "$package_dir/resources/app/package.json" && -f "$package_dir/resources/app/game/index.html" ]] || die "app archive structure is incomplete"
find "$package_dir/resources/app" -type f -print >/dev/null

printf '\nPortable package ready:\n%s\n' "$package_dir"
printf 'Runtime: Electron %s (Windows x64), SHA-256 %s\n' "$VERSION" "$actual_sha"
printf 'Static checks: ZIP test, app structure, Node syntax, MZ executable header passed.\n'
