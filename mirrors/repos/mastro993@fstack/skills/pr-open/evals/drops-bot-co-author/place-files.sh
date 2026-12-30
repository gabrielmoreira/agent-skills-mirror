#!/usr/bin/env bash
# Same repository as no-template-closes-issue, with co-authors on the fix's commit.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
bash "$here/../no-template-closes-issue/place-files.sh"
cd repo
git commit -q --amend -m "$(git log -1 --format=%s)" -m "🤖 Generated with [Claude Code](https://claude.com/claude-code)" \
  -m "Co-authored-by: Marta Bianchi <marta@example.com>
Co-Authored-By: Claude <noreply@anthropic.com>"
