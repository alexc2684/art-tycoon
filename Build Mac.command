#!/bin/zsh
set -eu
cd "${0:A:h}"
ENGINE="${UE_ROOT:-/Users/Shared/Epic Games/UE_5.9}"
"$ENGINE/Engine/Build/BatchFiles/Mac/Build.sh" ArtTycoonEditor Mac Development -Project="$PWD/ArtTycoon.uproject" -WaitMutex -NoHotReloadFromIDE
