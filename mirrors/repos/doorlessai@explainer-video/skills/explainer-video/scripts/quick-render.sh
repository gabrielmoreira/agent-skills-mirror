#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ $# -lt 2 ]; then
  echo "Usage: $0 <style-or-html> <output.mp4> [16:9|9:16]"
  exit 1
fi

TARGET="$1"
OUT_MP4="$2"
ASPECT="${3:-16:9}"

node "$REPO_ROOT/core/build-film.mjs" "$TARGET" --aspect "$ASPECT" --out "$OUT_MP4"
