#!/bin/zsh
# Finder launcher. Command-line callers can supply the same flags as loop.py start.
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ "${1:-}" == resume ]]; then
  shift
  exec python3 harness/loop.py resume "$@"
fi
if [[ "$#" == 0 && -t 0 ]]; then
  printf 'Art Tycoon v2 · Gallery Row\nWhat should the agents build or improve?\n'
  IFS= read -r task
  [[ -n "$task" ]] || exit 0
  set -- --task "$task"
fi
exec python3 harness/loop.py start "$@"
