#!/usr/bin/env bash
# attempt-gate.sh — the circuit breaker's pre-send check, as a command that can refuse.
#
# A supervisor can drive one unresolved problem through the same kind of ruling again and
# again; every card is fine on its own, nothing counts attempts, and the loop runs until
# someone outside it notices. The circuit-breaker rule in the pl and cos skills forbids the
# third same-shape attempt; this command counts attempts and refuses deterministically,
# instead of relying on a model to remember to count.
#
# The tag. Every intervention card or ruling line on a recurring problem carries
#     attempt: <problem-slug> #N — success check: <command>
# with the slug chosen on attempt one and reused verbatim. Cards are files, so the count is
# a scan over the Reach inbox directories and exported threads. Counting is by distinct
# attempt number: a later card that quotes "attempt: fix-x #1" adds nothing, because #1 was
# already seen — max(N), not line count, cannot be inflated by quoting.
#
# usage:
#   attempt-gate.sh count --slug <slug> --scan <file-or-dir> [--scan <...>]...
#   attempt-gate.sh check --slug <slug> --scan <file-or-dir> [--scan <...>]...
# stdout (one line, machine-readable):
#   count :  attempts=<highest-N-seen>
#   check :  ok next-attempt=<N+1>            (exit 0 — sending is allowed)
#            REFUSED attempts=<N> slug=<slug> (exit 3 — the third attempt is forbidden;
#                                              matched tag lines are on stderr)
# exit 0 = allowed / counted · 3 = refused · 64 = bad usage · 65 = a scan path missing
# or unscannable (a partial scan is refused, never counted as zero attempts)
set -Eeuo pipefail

usage() {
  sed -n '2,/^set -Eeuo pipefail$/p' < "${BASH_SOURCE[0]}" | sed '$d;s/^# \{0,1\}//'
}

[[ $# -ge 1 ]] || { usage >&2; exit 64; }
cmd="$1"
case "$cmd" in
  -h|--help) usage; exit 0 ;;
  count|check) ;;
  *)
    printf 'attempt-gate: unknown subcommand %q (want: count | check)\n' "$cmd" >&2
    exit 64 ;;
esac
shift

slug=""
scans=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --slug) [[ $# -ge 2 ]] || { printf 'attempt-gate: --slug needs a value\n' >&2; exit 64; }
            slug="$2"; shift 2 ;;
    --scan) [[ $# -ge 2 ]] || { printf 'attempt-gate: --scan needs a value\n' >&2; exit 64; }
            scans+=("$2"); shift 2 ;;
    *) printf 'attempt-gate: unknown argument %q\n' "$1" >&2; exit 64 ;;
  esac
done

[[ -n "$slug" ]] || { printf 'attempt-gate: --slug is required\n' >&2; exit 64; }
[[ "${#scans[@]}" -gt 0 ]] || { printf 'attempt-gate: at least one --scan path is required\n' >&2; exit 64; }
for p in "${scans[@]}"; do
  [[ -e "$p" ]] || {
    printf 'attempt-gate: scan path does not exist: %s — a zero from a missing path looks like a zero from no matches, so this is refused, not counted\n' "$p" >&2
    exit 65
  }
  [[ -f "$p" || -d "$p" ]] || {
    printf 'attempt-gate: scan path is neither a file nor a directory: %s — it cannot be scanned, so this is refused, not counted\n' "$p" >&2
    exit 65
  }
done

# All tag lines for this slug, from every scan path. find -L picks the files
# and grep reads only those: grep -r silently skips a symlinked inbox
# directory, so its recorded attempts read as zero and the third attempt is
# allowed, while grep -R follows links under GNU grep but not under macOS
# BSD grep (which wants -S, a flag GNU grep does not have) — and a FIFO
# sitting in a scanned folder blocks a recursive grep forever. find -L
# follows links the same way on both, and -type f leaves FIFOs and sockets
# out of the scan entirely. -a keeps a card carrying a NUL byte visible
# instead of skipped as binary. -F on the slug would lose the "#N" pattern,
# so the slug is escaped into the regex instead. A find or grep error (an
# unreadable card, a broken link) is exit 65, never a silent zero: a partial
# scan must not read as no attempts, the same rule as a missing path.
scans=("${scans[@]/#-/./-}")   # find has no "--": a path starting with "-" would be read as an option
esc=$(printf '%s' "$slug" | sed -e 's/[][\.*^$+?(){}|]/\\&/g')
file_list=$(mktemp)
trap 'rm -f -- "$file_list"' EXIT
# Under -L, -type l matches only links whose target is gone. GNU find does
# not call a broken link an error, but whatever it pointed at cannot be
# scanned, so it refuses like any other partial scan.
find_rc=0
find -L "${scans[@]}" -type l -print0 >"$file_list" || find_rc=$?
if (( find_rc != 0 )); then
  printf 'attempt-gate: the scan did not finish (find exit %s) — refusing to count a partial scan as zero attempts\n' "$find_rc" >&2
  exit 65
fi
if [[ -s "$file_list" ]]; then
  while IFS= read -r -d '' f; do
    printf 'attempt-gate: broken symlink in the scan: %s — what it pointed at cannot be scanned, so this is refused, not counted\n' "$f" >&2
  done <"$file_list"
  exit 65
fi
find_rc=0
find -L "${scans[@]}" -type f -print0 >"$file_list" || find_rc=$?
if (( find_rc != 0 )); then
  printf 'attempt-gate: the scan did not finish (find exit %s) — refusing to count a partial scan as zero attempts\n' "$find_rc" >&2
  exit 65
fi
files=()
while IFS= read -r -d '' f; do
  files+=("$f")
done <"$file_list"
matches=""
# Grep in batches so a large inbox cannot overflow the argument list; an
# empty scan runs no grep at all, which would otherwise read stdin.
offset=0
while (( offset < ${#files[@]} )); do
  grep_rc=0
  batch=$(LC_ALL=C grep -ahoE "attempt: ${esc} #[0-9]+" -- "${files[@]:offset:500}") || grep_rc=$?
  if (( grep_rc > 1 )); then
    printf 'attempt-gate: the scan did not finish (grep exit %s) — refusing to count a partial scan as zero attempts\n' "$grep_rc" >&2
    exit 65
  fi
  if [[ -n "$batch" ]]; then
    [[ -z "$matches" ]] || matches+=$'\n'
    matches+="$batch"
  fi
  offset=$((offset + 500))
done

highest=0
if [[ -n "$matches" ]]; then
  highest=$(printf '%s\n' "$matches" | grep -oE '[0-9]+$' | sort -un | tail -1)
  highest=$((10#$highest))  # a tag written #08 is attempt 8, never octal
fi

case "$cmd" in
  count)
    printf 'attempts=%s\n' "$highest"
    ;;
  check)
    if (( highest >= 2 )); then
      printf 'attempt-gate: REFUSED — %s attempts already recorded for this problem; the third same-shape attempt is forbidden (core §The circuit breaker). Write the loop down, restate the problem from disk, change lanes.\n' "$highest" >&2
      printf '%s\n' "$matches" | sort -u >&2
      printf 'REFUSED attempts=%s slug=%s\n' "$highest" "$slug"
      exit 3
    fi
    printf 'ok next-attempt=%s\n' "$((highest + 1))"
    ;;
esac
