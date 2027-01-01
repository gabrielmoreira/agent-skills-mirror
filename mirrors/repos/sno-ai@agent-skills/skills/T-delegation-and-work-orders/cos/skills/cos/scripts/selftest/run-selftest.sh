#!/usr/bin/env bash
# Check only this packaged skill. It reads no sibling skill and no network.
set -Eeuo pipefail
HERE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
python3 "$HERE/text-check.py"

tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
ln -s -- "$(command -v sed)" "$tmp/sed"
screen="$HERE/../cos-screen.sh"

for flag in -h --help; do
    status=0
    out="$(PATH="$tmp" "$BASH" "$screen" "$flag" 2>"$tmp/stderr")" || status=$?
    if [[ $status != 0 || -s "$tmp/stderr" || $'\n'$out == *$'\n#'* ||
        $out != "cos-screen.sh — print what a PL's window shows RIGHT NOW, so a status answer to the"$'\n'* ||
        $out != *$'\n'"EXIT: 0 at least one screen printed · 2 usage · 3 no window could be read (a line"$'\n'"starting NO WINDOW says why — that is a finding, not a failure to retry)." ||
        $out == *'set -Eeuo pipefail'* || $out == *'REGISTRY='* ]]; then
        printf 'cos-screen %s: unexpected help (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$flag" "$status" "$out" "$(<"$tmp/stderr")" >&2
        exit 1
    fi
done

status=0
out="$(PATH="$tmp" "$BASH" "$screen" example-repo 2>"$tmp/stderr")" || status=$?
if [[ $status != 2 || -n "$out" || $(<"$tmp/stderr") != 'cos-screen: tmux is required but not installed' ]]; then
    printf 'cos-screen with target: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
        "$status" "$out" "$(<"$tmp/stderr")" >&2
    exit 1
fi
printf 'cos-screen: help and missing-tool checks pass\n'

since="$HERE/../cos-since.sh"
unset PL_SKILL_DIR

for flag in -h --help; do
    status=0
    out="$(PATH="$tmp" "$BASH" "$since" "$flag" 2>"$tmp/stderr")" || status=$?
    if [[ $status != 0 || -s "$tmp/stderr" || $'\n'$out == *$'\n#'* ||
        $out != 'cos-since.sh — "has anything moved since <time>?" in one command.'$'\n\n'* ||
        $out != *$'\n''Exit codes:  0 something moved · 1 nothing moved · 2 bad usage/paths.' ]]; then
        printf 'cos-since %s: unexpected help (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$flag" "$status" "$out" "$(<"$tmp/stderr")" >&2
        exit 1
    fi
done

status=0
out="$(PATH="$tmp" "$BASH" "$since" 2>"$tmp/stderr")" || status=$?
if [[ $status != 2 || -n "$out" ||
    $(<"$tmp/stderr") != 'usage: cos-since.sh <utc-stamp YYYYMMDDTHHMMSSZ> [repo-dir]' ]]; then
    printf 'cos-since without arguments: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
        "$status" "$out" "$(<"$tmp/stderr")" >&2
    exit 1
fi

for bad_stamp in yesterday 2026-12-28 2026122 20261228Z 20261228T08Z \
    20261228T930 20261328 28122026 00000101 20260001 20260100 20260431 20260229 19000229 \
    20261228T24 20261228T0960 20261228T093060Z 20261228T236 20261228T23596; do
    status=0
    out="$(PATH="$tmp" "$BASH" "$since" "$bad_stamp" 2>"$tmp/stderr")" || status=$?
    if [[ $status != 2 || -n "$out" ||
        $(<"$tmp/stderr") != 'usage: cos-since.sh <utc-stamp YYYYMMDDTHHMMSSZ> [repo-dir]' ]]; then
        printf 'cos-since with invalid stamp %s: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$bad_stamp" "$status" "$out" "$(<"$tmp/stderr")" >&2
        exit 1
    fi
done

for good_prefix in 20261228 20261228T08 20261228T0930 20261228T093000Z 20261228T235959 \
    20000229 20240229 20261228T 20261228T2 20261228T235 20261228T23595; do
    status=0
    out="$(PATH="$tmp" "$BASH" "$since" "$good_prefix" 2>"$tmp/stderr")" || status=$?
    if [[ $status != 2 || -n "$out" ||
        $(<"$tmp/stderr") != 'cos-since: set PL_SKILL_DIR to the installed pl skill directory' ]]; then
        printf 'cos-since with valid prefix %s: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$good_prefix" "$status" "$out" "$(<"$tmp/stderr")" >&2
        exit 1
    fi
done

status=0
out="$(PATH="$tmp" "$BASH" "$since" 20261201T000000Z 2>"$tmp/stderr")" || status=$?
if [[ $status != 2 || -n "$out" ||
    $(<"$tmp/stderr") != 'cos-since: set PL_SKILL_DIR to the installed pl skill directory' ]]; then
    printf 'cos-since with PL_SKILL_DIR unset: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
        "$status" "$out" "$(<"$tmp/stderr")" >&2
    exit 1
fi

status=0
out="$(PL_SKILL_DIR= PATH="$tmp" "$BASH" "$since" 20261201T000000Z 2>"$tmp/stderr")" || status=$?
if [[ $status != 2 || -n "$out" ||
    $(<"$tmp/stderr") != 'cos-since: set PL_SKILL_DIR to the installed pl skill directory' ]]; then
    printf 'cos-since with PL_SKILL_DIR empty: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
        "$status" "$out" "$(<"$tmp/stderr")" >&2
    exit 1
fi
printf 'cos-since: help and no-argument checks pass\n'

tree="$HERE/../exec-tree-check.sh"

tree_failed=0
for input in missing empty spaces; do
    status=0
    if [[ $input == empty ]]; then
        PATH="$tmp" "$BASH" "$tree" '' >"$tmp/stdout" 2>"$tmp/stderr" || status=$?
    elif [[ $input == spaces ]]; then
        PATH="$tmp" "$BASH" "$tree" '  ' >"$tmp/stdout" 2>"$tmp/stderr" || status=$?
    else
        PATH="$tmp" "$BASH" "$tree" >"$tmp/stdout" 2>"$tmp/stderr" || status=$?
    fi
    if [[ $status != 64 || -s "$tmp/stdout" ]] ||
        ! cmp -s - "$tmp/stderr" <<< 'usage: exec-tree-check.sh <work-or-executor-pattern>'; then
        printf 'exec-tree-check with %s argument: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$input" "$status" "$(<"$tmp/stdout")" "$(<"$tmp/stderr")" >&2
        tree_failed=1
    fi
done
((tree_failed == 0)) || exit 1

for flag in -h --help; do
    status=0
    out="$(PATH="$tmp" "$BASH" "$tree" "$flag" 2>"$tmp/stderr")" || status=$?
    if [[ $status != 0 || -s "$tmp/stderr" || $'\n'$out == *$'\n#'* ||
        $out != 'exec-tree-check.sh — is an executor REAL WORK, or a wrapper holding a keepalive sleep?'$'\n'* ||
        $out != *$'\n''exit 0 = real work · 2 = only keepalive shells · 3 = no process at all · 64 = no pattern · 69 = needs Linux with pgrep and pstree' ]]; then
        printf 'exec-tree-check %s: unexpected help (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$flag" "$status" "$out" "$(<"$tmp/stderr")" >&2
        exit 1
    fi
done
printf 'exec-tree-check: help and missing-pattern checks pass\n'

claim="$HERE/../cos-claim.sh"
claim_failed=0
for flag in -h --help; do
    status=0
    env -u HOME -u SNO_PL_REGISTRY -u SNO_REACH_ROOT PATH="$tmp" \
        "$BASH" "$claim" "$flag" >"$tmp/stdout" 2>"$tmp/stderr" || status=$?
    out="$(<"$tmp/stdout")"
    if [[ $status != 0 || -s "$tmp/stderr" || $'\n'$out == *$'\n#'* ||
        $out != 'The only sanctioned writer for the owning_cos column.'$'\n'* ||
        $(tail -n 1 "$tmp/stdout") != 'Refusals are fail-closed and name the exact next command.' ]]; then
        printf 'cos-claim %s: unexpected help (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$flag" "$status" "$out" "$(<"$tmp/stderr")" >&2
        claim_failed=1
    fi
done

for tool in flock jq sno awk hostname; do
    printf '#!/bin/sh\nexit 0\n' >"$tmp/$tool"
    chmod +x "$tmp/$tool"
done
status=0
PATH="$tmp" "$BASH" "$claim" unknown-verb >"$tmp/stdout" 2>"$tmp/stderr" || status=$?
if [[ $status != 64 || -s "$tmp/stdout" ||
    $(<"$tmp/stderr") != 'cos-claim: usage: cos-claim.sh <whoami|show|reap <repo>|open <repo>|claim <repo>|release <repo> [seat]|register [seat]|resolve <repo> [--lane <lane>]>' ]]; then
    printf 'cos-claim with unknown verb: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
        "$status" "$(<"$tmp/stdout")" "$(<"$tmp/stderr")" >&2
    claim_failed=1
fi
((claim_failed == 0)) || exit 1
printf 'cos-claim: help and unknown-verb checks pass\n'

sentinel="$HERE/../exec-sentinel.sh"
sentinel_failed=0
for flag in --log --repo --pl --cos --work --stall-min --tick-secs --from; do
    status=0
    PATH="$tmp" "$BASH" "$sentinel" "$flag" >"$tmp/stdout" 2>"$tmp/stderr" || status=$?
    if [[ $status != 64 || -s "$tmp/stdout" ]] ||
        ! cmp -s - "$tmp/stderr" <<< "exec-sentinel: $flag needs a value"; then
        printf 'exec-sentinel %s: unexpected result (exit %s)\nstdout: %s\nstderr: %s\n' \
            "$flag" "$status" "$(<"$tmp/stdout")" "$(<"$tmp/stderr")" >&2
        sentinel_failed=1
    fi
done

status=0
PATH="$tmp:$PATH" SNO_SCRATCH="$tmp/scratch" "$BASH" "$sentinel" \
    --log "$tmp/never.log" --repo "$tmp" --pl a --cos b --stall-min 010 --tick-secs 08 \
    >"$tmp/stdout" 2>"$tmp/stderr" || status=$?
if [[ $status != 0 || -s "$tmp/stderr" ]] || ! grep -q 'stall=0/75$' "$tmp/stdout"; then
    printf 'exec-sentinel: expected decimal intervals (stall=0/75), got exit %s\n' "$status" >&2
    cat -- "$tmp/stdout" "$tmp/stderr" >&2
    exit 1
fi
((sentinel_failed == 0)) || exit 1
printf 'exec-sentinel: missing-value checks pass\n'
