#!/bin/zsh
set -eu
cd "${0:A:h}"
ENGINE="${UE_ROOT:-/Users/Shared/Epic Games/UE_5.9}"
if [[ ! -f Binaries/Mac/libUnrealEditor-ArtTycoon.dylib ]]; then "./Build Mac.command"; fi
exec "$ENGINE/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor" "$PWD/ArtTycoon.uproject" -game -windowed -ResX=1440 -ResY=900 -NoSplash
