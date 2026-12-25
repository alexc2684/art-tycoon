#!/bin/zsh
set -euo pipefail

SCRIPT_DIR="${0:A:h}"
PROJECT_DIR="${SCRIPT_DIR:h:h}"
DEFAULT_GAME_DIR="$PROJECT_DIR/Content/Gallery"
GAME_DIR="${1:-$DEFAULT_GAME_DIR}"
if [[ "$GAME_DIR" != /* ]]; then GAME_DIR="$PWD/$GAME_DIR"; fi
GAME_DIR="${GAME_DIR:A}"

if [[ ! -d "$GAME_DIR" || ! -f "$GAME_DIR/index.html" ]]; then
  print -u2 "Expected a game folder containing index.html: $GAME_DIR"
  exit 2
fi

SDK="$(xcrun --sdk macosx --show-sdk-path)"
SWIFTC="$(xcrun --find swiftc)"
LIPO="$(xcrun --find lipo)"
CODESIGN="$(xcrun --find codesign)"
ICONUTIL="$(xcrun --find iconutil)"
BUILD_DIR="$SCRIPT_DIR/build"
APP="$BUILD_DIR/Art Tycoon.app"
CONTENTS="$APP/Contents"
RESOURCES="$CONTENTS/Resources"
MACOS="$CONTENTS/MacOS"
TMP="$BUILD_DIR/.tmp"

rm -rf "$APP" "$TMP"
mkdir -p "$MACOS" "$RESOURCES/Game" "$TMP/icon.iconset" "$TMP/objects"

print "Copying game folder: $GAME_DIR"
ditto "$GAME_DIR/" "$RESOURCES/Game/"
# Copy only the dialogue code and public profile data. No keys or API traces.
VOICE_ROOT="${ART_TYCOON_SOURCE:-$PROJECT_DIR}"
mkdir -p "$RESOURCES/Dialogue/server" "$RESOURCES/Dialogue/benchmark/personas"
cp "$VOICE_ROOT/server/"{dialogue-service,mac-dialogue}.cjs "$RESOURCES/Dialogue/server/"
cp "$VOICE_ROOT/benchmark/"{minds,catalog,supporting-cast}.json "$RESOURCES/Dialogue/benchmark/"
cp "$VOICE_ROOT/benchmark/personas/"{orchard,neighborhood,collectors,clients}.json "$RESOURCES/Dialogue/benchmark/personas/"

print "Generating Art Tycoon icon"
ICON_GENERATOR="$TMP/GenerateIcon"
"$SWIFTC" -O -sdk "$SDK" -framework AppKit "$SCRIPT_DIR/Sources/GenerateIcon.swift" -o "$ICON_GENERATOR"
for size in 16 32 128 256 512; do
  "$ICON_GENERATOR" "$size" "$TMP/icon.iconset/icon_${size}x${size}.png"
  "$ICON_GENERATOR" "$((size * 2))" "$TMP/icon.iconset/icon_${size}x${size}@2x.png"
done
"$ICONUTIL" -c icns "$TMP/icon.iconset" -o "$RESOURCES/AppIcon.icns"

cp "$SCRIPT_DIR/Resources/Info.plist" "$CONTENTS/Info.plist"

print "Compiling universal AppKit/WebKit executable"
for arch in arm64 x86_64; do
  "$SWIFTC" -O -parse-as-library -target "${arch}-apple-macosx13.0" -sdk "$SDK" \
    -framework AppKit -framework WebKit -framework UniformTypeIdentifiers \
    "$SCRIPT_DIR/Sources/ArtTycoonApp.swift" -o "$TMP/objects/ArtTycoon-$arch"
done
"$LIPO" -create "$TMP/objects/ArtTycoon-arm64" "$TMP/objects/ArtTycoon-x86_64" -output "$MACOS/ArtTycoon"
chmod 755 "$MACOS/ArtTycoon"

print "Applying ad hoc signature"
"$CODESIGN" --force --sign - --timestamp=none "$APP"
rm -rf "$TMP"

print "Built: $APP"
print "Architectures:"
lipo -info "$MACOS/ArtTycoon"
print "Signature:"
codesign --display --verbose=2 "$APP" 2>&1 | sed -n '1,8p'
