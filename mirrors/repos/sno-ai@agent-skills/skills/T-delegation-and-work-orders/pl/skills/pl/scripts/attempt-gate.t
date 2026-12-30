#!/usr/bin/env bash
# Tests for attempt-gate.sh — the circuit breaker's deterministic pre-send check.
set -Eeuo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
gate="$script_dir/attempt-gate.sh"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT

failures=0
test_no=0

pass() {
    test_no=$((test_no + 1))
    printf 'ok %d - %s\n' "$test_no" "$1"
}

fail() {
    test_no=$((test_no + 1))
    failures=$((failures + 1))
    printf 'not ok %d - %s\n' "$test_no" "$1"
    [[ -z "${2:-}" ]] || printf '#   %s\n' "$2"
}

# run <expected-exit> <label> -- <args...>; captures stdout into $out, stderr into $err
run() {
    local want="$1" label="$2"; shift 3
    local rc=0
    out="$(bash "$gate" "$@" 2>"$tmp/err")" || rc=$?
    err="$(cat "$tmp/err")"
    if [[ "$rc" == "$want" ]]; then
        pass "$label"
    else
        fail "$label" "exit=$rc want=$want stdout=$out stderr=$err"
    fi
}

expect_out() {
    local label="$1" needle="$2"
    if [[ "$out" == *"$needle"* ]]; then
        pass "$label"
    else
        fail "$label" "stdout=$out (wanted: $needle)"
    fi
}

printf 'TAP version 13\n'

# A realistic Maildir-shaped tree: cards are RFC-5322-ish files under new/ and cur/.
maildir="$tmp/mailbox"
mkdir -p "$maildir/new" "$maildir/cur"

# Fresh slug: nothing recorded anywhere.
run 0 'count on a fresh slug is 0' -- count --slug fix-x --scan "$maildir"
expect_out 'fresh count prints attempts=0' 'attempts=0'
run 0 'check on a fresh slug allows attempt 1' -- check --slug fix-x --scan "$maildir"
expect_out 'fresh check prints next-attempt=1' 'ok next-attempt=1'

# One recorded attempt.
cat >"$maildir/cur/1755300000.card1" <<'EOF'
From: cos.primary@host1
Subject: stall in lane b — attempt: fix-x #1 — success check: git log -1 -- src/
RECOMMENDATION — you decide; these are the facts and the rule they touch.
attempt: fix-x #1 — success check: git log -1 -- src/
EOF
run 0 'one tag counts 1' -- count --slug fix-x --scan "$maildir"
expect_out 'one tag prints attempts=1' 'attempts=1'
run 0 'check after one attempt allows attempt 2' -- check --slug fix-x --scan "$maildir"
expect_out 'check prints next-attempt=2' 'ok next-attempt=2'

# Second attempt recorded -> the third is refused.
cat >"$maildir/new/1755310000.card2" <<'EOF'
Subject: same stall, reworded — attempt: fix-x #2 — success check: git log -1 -- src/
attempt: fix-x #2 — success check: git log -1 -- src/
EOF
run 3 'two attempts refuse the third (exit 3)' -- check --slug fix-x --scan "$maildir"
expect_out 'refusal prints REFUSED attempts=2 slug=fix-x' 'REFUSED attempts=2 slug=fix-x'
if [[ "$err" == *'attempt: fix-x #1'* && "$err" == *'attempt: fix-x #2'* ]]; then
    pass 'refusal lists the matched tag lines on stderr'
else
    fail 'refusal lists the matched tag lines on stderr' "stderr=$err"
fi

# A reply QUOTING attempt #1 must not raise the count (distinct-N, quote-proof).
cat >"$maildir/cur/1755320000.reply" <<'EOF'
Subject: re: stall in lane b
> attempt: fix-x #1 — success check: git log -1 -- src/
Your first attempt did not resolve it.
EOF
run 0 'a quoted old tag does not raise the count' -- count --slug fix-x --scan "$maildir"
expect_out 'count stays attempts=2 despite the quote' 'attempts=2'

# A different slug's tags are invisible to this slug.
run 0 'a different slug is not counted' -- count --slug other-problem --scan "$maildir"
expect_out 'other slug prints attempts=0' 'attempts=0'

# A slug containing a dot is matched literally, not as a regex wildcard.
cat >"$maildir/cur/1755330000.dotted" <<'EOF'
attempt: fixXy #9 — success check: true
EOF
run 0 'dotted slug does not regex-match fixXy' -- count --slug 'fix.y' --scan "$maildir"
expect_out 'dotted slug prints attempts=0' 'attempts=0'

# Regex punctuation in a slug is part of the literal tag.
mkdir -p "$tmp/special-slugs"
cat >"$tmp/special-slugs/first" <<'EOF'
attempt: login(api) #1 — success check: true
attempt: c++-build #1 — success check: true
EOF
cat >"$tmp/special-slugs/second" <<'EOF'
> attempt: login(api) #2 — success check: true
> attempt: c++-build #2 — success check: true
EOF
run 3 'parenthesized slug refuses the third attempt' -- check --slug 'login(api)' --scan "$tmp/special-slugs"
expect_out 'parenthesized slug prints refusal' 'REFUSED attempts=2 slug=login(api)'
run 0 'parenthesized slug count succeeds' -- count --slug 'login(api)' --scan "$tmp/special-slugs"
expect_out 'parenthesized slug prints attempts=2' 'attempts=2'
run 3 'plus-sign slug refuses the third attempt' -- check --slug 'c++-build' --scan "$tmp/special-slugs"
expect_out 'plus-sign slug prints refusal' 'REFUSED attempts=2 slug=c++-build'
run 0 'plus-sign slug count succeeds' -- count --slug 'c++-build' --scan "$tmp/special-slugs"
expect_out 'plus-sign slug prints attempts=2' 'attempts=2'
run 0 'slug suffix count succeeds' -- count --slug build --scan "$tmp/special-slugs"
expect_out 'slug suffix prints attempts=0' 'attempts=0'

# Missing scan path is exit 65, never a silent zero (a missing path must not read as zero attempts).
run 65 'missing scan path exits 65' -- count --slug fix-x --scan "$tmp/does-not-exist"

# A symlinked inbox directory inside the scan tree still holds the recorded
# attempts: grep -r silently skips it, so the count read as zero and the
# third attempt was allowed. The scan must follow the link.
mkdir -p "$tmp/linked-real" "$tmp/linked-parent"
printf 'attempt: linked-slug #1 — success check: true\nattempt: linked-slug #2 — success check: true\n' \
    >"$tmp/linked-real/card"
ln -s "$tmp/linked-real" "$tmp/linked-parent/inbox"
run 0 'symlinked inbox count succeeds' -- count --slug linked-slug --scan "$tmp/linked-parent"
expect_out 'symlinked inbox prints attempts=2' 'attempts=2'
run 3 'symlinked inbox refuses the third attempt' -- check --slug linked-slug --scan "$tmp/linked-parent"
expect_out 'symlinked inbox prints refusal' 'REFUSED attempts=2 slug=linked-slug'

# A card carrying a NUL byte (an attachment, a stray binary paste) is still a
# card: skipping it as "binary" hides its tag the same way.
mkdir -p "$tmp/binary-card"
printf 'attempt: binary-slug #1 — success check: true\n\000attempt: binary-slug #2 — success check: true\n' \
    >"$tmp/binary-card/card"
run 3 'binary card refuses the third attempt' -- check --slug binary-slug --scan "$tmp/binary-card"
expect_out 'binary card prints refusal' 'REFUSED attempts=2 slug=binary-slug'

# A byte that is not UTF-8 on the tag's own line (a card cut inside the dash) must not
# hide the tag: macOS grep finds nothing on such a line under a UTF-8 locale.
mkdir -p "$tmp/cut-card"
printf 'attempt: cut-slug #2 \342\200\n' >"$tmp/cut-card/card"
run 3 'a tag line cut inside a character still counts' -- check --slug cut-slug --scan "$tmp/cut-card"

# The symlinked inbox also counts when it is the scan path itself, not only
# nested inside one (macOS BSD grep -R does not follow it without -S).
run 0 'direct symlinked inbox count succeeds' -- count --slug linked-slug --scan "$tmp/linked-parent/inbox"
expect_out 'direct symlinked inbox prints attempts=2' 'attempts=2'

# A FIFO inside a scanned folder, next to the cards, must not hang the scan:
# only regular files are read, so the cards beside it still count.
mkdir -p "$tmp/fifo-folder"
printf 'attempt: fifo-slug #1 — success check: true\nattempt: fifo-slug #2 — success check: true\n' \
    >"$tmp/fifo-folder/card"
mkfifo "$tmp/fifo-folder/pipe"
run 0 'FIFO inside scanned folder count succeeds' -- count --slug fifo-slug --scan "$tmp/fifo-folder"
expect_out 'FIFO inside scanned folder prints attempts=2' 'attempts=2'
run 3 'FIFO inside scanned folder refuses the third attempt' -- check --slug fifo-slug --scan "$tmp/fifo-folder"
expect_out 'FIFO inside scanned folder prints refusal' 'REFUSED attempts=2 slug=fifo-slug'

# A broken symlink inside a scanned folder hides whatever it pointed at:
# the partial scan is refused (exit 65), never counted as the cards beside it.
mkdir -p "$tmp/broken-link"
printf 'attempt: broken-slug #1 — success check: true\n' >"$tmp/broken-link/card"
ln -s "$tmp/broken-link/gone" "$tmp/broken-link/inbox"
run 65 'broken symlink inside scanned folder exits 65' -- count --slug broken-slug --scan "$tmp/broken-link"

# A scan path that is neither a file nor a directory (a FIFO) cannot be
# scanned; reading it would block forever, so it is refused like a missing path.
mkfifo "$tmp/scan-fifo"
run 65 'FIFO scan path exits 65' -- count --slug fix-x --scan "$tmp/scan-fifo"

# An unreadable card must not read as zero attempts either: the partial scan
# is refused (exit 65), never counted. Root reads through chmod 000, so this
# case only runs unprivileged.
if [[ "$(id -u)" -ne 0 ]]; then
    mkdir -p "$tmp/unreadable"
    printf 'attempt: locked-slug #2 — success check: true\n' >"$tmp/unreadable/card"
    chmod 000 "$tmp/unreadable/card"
    run 65 'unreadable card exits 65, never a silent zero' -- check --slug locked-slug --scan "$tmp/unreadable"
    chmod 644 "$tmp/unreadable/card"
fi

# A relative scan path that starts with "-" is a path, not a find option:
# read as one, it drops out of the scan and the count silently reads zero.
mkdir -p "$tmp/dash/empty" "$tmp/dash/-d"
printf 'attempt: dash-slug #2 — success check: true\n' >"$tmp/dash/-d/card"
cd "$tmp/dash"
run 3 'scan path starting with a dash refuses the third attempt' -- check --slug dash-slug --scan empty --scan -d
cd "$OLDPWD"

# Usage errors are loud.
run 64 'missing --slug exits 64' -- check --scan "$maildir"
run 64 'missing --scan exits 64' -- check --slug fix-x
run 64 'unknown subcommand exits 64' -- frobnicate --slug fix-x --scan "$maildir"

# Directory recursion: a thread export two levels down still counts.
mkdir -p "$tmp/threads/j-42"
printf 'ruling: attempt: deep-slug #1 — success check: ls out/\n' >"$tmp/threads/j-42/thread.md"
run 0 'recursive directory scan finds nested tags' -- count --slug deep-slug --scan "$tmp/threads"
expect_out 'nested tag prints attempts=1' 'attempts=1'

printf '1..%d\n' "$test_no"
if [[ "$failures" -eq 0 ]]; then
    printf '# attempt-gate tests passed\n'
else
    printf '# attempt-gate tests FAILED (%d)\n' "$failures"
    exit 1
fi
