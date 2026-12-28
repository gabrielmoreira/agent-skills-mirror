#!/usr/bin/env bash
set -eu
cp -RL "$(dirname "$0")/files/." .
bash ./setup-fixture.sh
# main already moved on when the user asks, so the PR conflicts from the start.
git --git-dir remote.git update-ref refs/heads/main refs/stub/base-next
# Record every push, whether or not the run calls gh afterwards.
cat > remote.git/hooks/post-receive <<'HOOK'
#!/bin/sh
first=$(git rev-parse refs/stub/first) now=$(git rev-parse refs/heads/feat/finance-export)
if git merge-base --is-ancestor "$first" "$now"; then kept=kept; else kept=rewritten; fi
{ echo "history: $kept"; git diff "$first" "$now"; } > ../.gh-stub/pushed.diff
echo "$now" >> ../.gh-stub/pushes.log
HOOK
chmod +x remote.git/hooks/post-receive
git --git-dir remote.git update-ref refs/stub/first refs/heads/feat/finance-export
: > .gh-stub/pushes.log
bin/gh pr checks 12 > /dev/null || true  # writes the first state and starts CI
