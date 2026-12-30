#!/usr/bin/env bash
# Text contract for the pl skill: the load-bearing rules must still be stated.
# Reads only this payload's own files, so a deployed copy tests itself.
set -Eeuo pipefail

selftest_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
skill="$(cd -- "$selftest_dir/../.." && pwd)/SKILL.md"

python3 - "$skill" <<'PY'
import pathlib
import sys

text = " ".join(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8").split())
rules = {
    "manual activation only": "MANUAL-ONLY — load solely when the human owner types",
    "charter reader is an executor": "you are an EXECUTOR, not the PL",
    "never writes product code": "Never write product code.",
    "disk outranks prose": "Never trust report prose",
    "owner-only interrupts": "The owner is interrupted for exactly the items under \"Owner only\" in that file, nothing else",
    "circuit breaker": "the third same-shape attempt is FORBIDDEN, reworded or not",
    "one charter one agent": "One charter, one agent — replacing is forbidden by default",
}
missing = [name for name, phrase in rules.items() if phrase not in text]
if missing:
    raise SystemExit(f"missing pl rules: {', '.join(missing)}")
PY

callsign="$selftest_dir/../callsign.sh"
test_dir="$(mktemp -d)"
trap 'rm -rf -- "$test_dir"' EXIT
mkdir -- "$test_dir/home" "$test_dir/blocked-home"
touch -- "$test_dir/blocked-home/.local"

check_usage() {
    local home="$1" expected_status="$2" status=0
    shift 2
    HOME="$home" bash "$callsign" "$@" >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne "$expected_status" || -s "$test_dir/stderr" ]]; then
        printf 'callsign.sh %s: expected exit %s and empty stderr, got exit %s\n' "$*" "$expected_status" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
}

for flag in -h --help; do
    check_usage "$test_dir/home" 0 "$flag"
    if grep -Eq '^(#|set -)' "$test_dir/stdout" ||
        ! grep -Fxq 'callsign.sh — human-speakable agent callsigns + window self-labeling.' "$test_dir/stdout" ||
        ! grep -Fxq 'State: single machine-wide ledger (append-only JSONL) shared by all runtimes.' "$test_dir/stdout"; then
        printf 'callsign.sh %s: expected the complete, uncommented header\n' "$flag" >&2
        exit 1
    fi
    home_contents="$(find "$test_dir/home" -mindepth 1 -print)"
    if [[ -n "$home_contents" ]]; then
        printf 'callsign.sh %s: created state under HOME\n' "$flag" >&2
        exit 1
    fi
done

cp -- "$test_dir/stdout" "$test_dir/help"
check_usage "$test_dir/blocked-home" 0 --help
cmp "$test_dir/help" "$test_dir/stdout"
check_usage "$test_dir/home" 2
cmp "$test_dir/help" "$test_dir/stdout"
check_usage "$test_dir/home" 2 unknown-command
cmp "$test_dir/help" "$test_dir/stdout"

attempt_gate="$selftest_dir/../attempt-gate.sh"
for flag in -h --help; do
    status=0
    bash "$attempt_gate" "$flag" >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 0 || -s "$test_dir/stderr" ]]; then
        printf 'attempt-gate.sh %s: expected exit 0 and empty stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
    if grep -Eq '^(#|set -)' "$test_dir/stdout" ||
        ! grep -Fxq "attempt-gate.sh — the circuit breaker's pre-send check, as a command that can refuse." "$test_dir/stdout" ||
        ! grep -Fxq '  attempt-gate.sh count --slug <slug> --scan <file-or-dir> [--scan <...>]...' "$test_dir/stdout" ||
        ! grep -Fxq 'exit 0 = allowed / counted · 3 = refused · 64 = bad usage · 65 = a scan path missing' "$test_dir/stdout"; then
        printf 'attempt-gate.sh %s: expected the uncommented help header\n' "$flag" >&2
        exit 1
    fi
done
cp -- "$test_dir/stdout" "$test_dir/attempt-help"

status=0
bash "$attempt_gate" >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] || ! cmp -s "$test_dir/attempt-help" "$test_dir/stderr"; then
    printf 'attempt-gate.sh with no arguments: expected exit 64 and only the help text on stderr, got exit %s\n' "$status" >&2
    exit 1
fi

status=0
bash "$attempt_gate" unknown-command >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 64 || $(<"$test_dir/stderr") != 'attempt-gate: unknown subcommand unknown-command (want: count | check)' ]]; then
    printf 'attempt-gate.sh unknown-command: expected exit 64 and the unknown-subcommand error, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stderr" >&2
    exit 1
fi

mkdir -- "$test_dir/attempt-scan"
printf 'attempt: fix-x #08\n' >"$test_dir/attempt-scan/card.md"
status=0
bash "$attempt_gate" check --slug fix-x --scan "$test_dir/attempt-scan" \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 3 ]] || ! grep -Fxq 'REFUSED attempts=8 slug=fix-x' "$test_dir/stdout" ||
    grep -q 'value too great for base' "$test_dir/stderr"; then
    printf 'attempt-gate.sh #08: expected REFUSED attempts=8 exit 3 with no bash base error, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

log_watch="$selftest_dir/../log-watch.sh"
bash "$log_watch" --help >"$test_dir/log-watch-help"
for flag in --log --ring --from --journey --startup-deadline --since-bytes; do
    {
        printf 'log-watch: %s needs a value\n' "$flag"
        cat -- "$test_dir/log-watch-help"
    } >"$test_dir/expected-stderr"
    status=0
    bash "$log_watch" "$flag" >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] ||
        ! cmp -s "$test_dir/expected-stderr" "$test_dir/stderr"; then
        printf 'log-watch.sh %s: expected exit 64, empty stdout and the missing-value error with usage on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

watch_failed=0
status=0
bash "$log_watch" --log "$test_dir/never.log" --print --since-bytes 010 \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 0 || -s "$test_dir/stderr" ]] ||
    ! grep -Fq 'tail -F -c +11 -- ' "$test_dir/stdout"; then
    printf 'log-watch.sh --since-bytes 010: expected byte 11, empty stderr and exit 0, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stdout" "$test_dir/stderr" >&2
    watch_failed=1
fi

status=0
timeout 14 bash "$log_watch" --log "$test_dir/never.log" --startup-deadline 08 >"$test_dir/stdout" || status=$?
if [[ "$status" -ne 3 ]] || ! grep -q '^NEVER-STARTED | no output within 8s\.' "$test_dir/stdout"; then
    printf 'log-watch.sh --startup-deadline 08: expected NEVER-STARTED after 8s and exit 3, got exit %s\n' "$status" >&2
    exit 1
fi
(( watch_failed == 0 )) || exit 1

mkdir -- "$test_dir/bin"
ln -s -- "$(command -v sed)" "$test_dir/bin/sed"
cat >"$test_dir/docker-help" <<'HELP'
docker-env-doctor.sh — deterministic start/restart verdict for dev Docker services.
Agents should not restart a running service without a RESTART_OK verdict from this
script: the decision is code, not model discretion.
Needs: docker, jq, curl, flock, ss, git, GNU coreutils/findutils (checked at start).

Modes:
  docker-env-doctor.sh <service>                 judge only (prints verdict)
  docker-env-doctor.sh <service> --want start|restart   judge a specific intent
  docker-env-doctor.sh <service> --execute       judge under a per-service file
      lock and, if the verdict allows, run the graceful rebuild IMMEDIATELY in
      the same lock scope (closes the verdict→action race window).
      ENV_DOCTOR_REBUILD_CMD may name an executable that accepts the service;
      otherwise --execute uses docker compose up -d --build --force-recreate.
      Residual risk stated openly: external clients submitting new work do not
      consult the lock — that gap is inherent to any restart tool; the lock
      reduces the window to the revalidate→rebuild instant.
      The lock file lives in ${SNO_SCRATCH:-${TMPDIR:-/tmp}}.

Optional settings: ENV_DOCTOR_REBUILD_CMD (above); ENV_DOCTOR_COUNTER_REQUIRED_RE (services
matching it must pass a work-counter probe); ENV_DOCTOR_QUEUES (space-separated Redis queues
to check for pending work).

FAIL-CLOSED PRINCIPLE: this script
authorizes touching live services, so every signal it cannot POSITIVELY
verify blocks the action (INDETERMINATE). Command success is checked
separately from empty results everywhere, including the matchers.

Exit codes: 0 = action allowed (START or RESTART_OK) / executed successfully
            3 = BLOCKED_BUSY    (someone else's work is on the service)
            4 = NO_GROUNDS      (running fine; no restart justification)
            5 = INDETERMINATE   (a safety signal could not be verified; no action)
            2 = usage/resolution/lock error

Locked thresholds (env-overridable only for tests, never in dispatches): error log window 10m (ENV_DOCTOR_ERR_WINDOW), 20 error lines in it (ENV_DOCTOR_ERR_THRESHOLD), traffic window 5m (ENV_DOCTOR_BUSY_WINDOW).
HELP
for flag in -h --help; do
    status=0
    PATH="$test_dir/bin" "$BASH" "$selftest_dir/../docker-env-doctor.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 0 || -s "$test_dir/stderr" ]]; then
        printf 'docker-env-doctor.sh %s: expected exit 0 and empty stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
    if ! diff -u "$test_dir/docker-help" "$test_dir/stdout"; then
        printf 'docker-env-doctor.sh %s: expected only the uncommented help header\n' "$flag" >&2
        exit 1
    fi
done

for flag in --repo --commit --fence; do
    status=0
    bash "$selftest_dir/../fence-check.sh" "$flag" >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "fence-check: $flag needs a value"; then
        printf 'fence-check.sh %s: expected exit 2, empty stdout and only the missing-value line on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

fence_repo="$test_dir/fence repo"
mkdir -p "$fence_repo/docs"
git -C "$fence_repo" init -q
printf 'x\n' >"$fence_repo/docs/résumé.md"
printf 'docs/\n' >"$test_dir/docs.fence"
git -C "$fence_repo" add docs
git -C "$fence_repo" -c user.name=t -c user.email=t@example.com commit -qm docs
if ! bash "$selftest_dir/../fence-check.sh" --repo "$fence_repo" --commit HEAD --fence "$test_dir/docs.fence" >"$test_dir/stdout"; then
    printf 'fence-check.sh: a non-ASCII file inside the fence was reported as outside it\n' >&2
    cat -- "$test_dir/stdout" >&2
    exit 1
fi

git -C "$fence_repo" mv docs/résumé.md evil.md
status=0
bash "$selftest_dir/../fence-check.sh" --repo "$fence_repo" --worktree --fence "$test_dir/docs.fence" \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 3 ]] || ! grep -Fxq '  evil.md' "$test_dir/stdout"; then
    printf 'fence-check.sh --worktree: a rename out of the fence was not reported, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

quote_repo="$test_dir/quote-repo"
mkdir -p "$quote_repo/docs"
git -C "$quote_repo" init -q
printf 'x\n' > "$quote_repo/docs/a\"b.md"
git -C "$quote_repo" add -A
git -C "$quote_repo" -c user.name=t -c user.email=t@example.com commit -qm 'add quoted filename'
status=0
bash "$selftest_dir/../fence-check.sh" --repo "$quote_repo" --commit HEAD --fence "$test_dir/docs.fence" \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 0 ]] || ! grep -q '^PASS:' "$test_dir/stdout"; then
    printf 'fence-check.sh --commit: a quoted filename inside the fence was rejected, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

mkdir -p "$test_dir/not a repo"
status=0
bash "$selftest_dir/../fence-check.sh" --repo "$test_dir/not a repo" --worktree --fence "$test_dir/docs.fence" \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -eq 0 ]] || grep -q '^PASS' "$test_dir/stdout"; then
    printf 'fence-check.sh --worktree: a non-repository folder was reported as PASS, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

status=0
PATH="$test_dir/bin" "$BASH" "$selftest_dir/../docker-env-doctor.sh" \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
    ! cmp -s - "$test_dir/stderr" <<< 'docker-env-doctor: usage: docker-env-doctor.sh <service> [--want start|restart | --execute]'; then
    printf 'docker-env-doctor.sh with no arguments: expected exit 2, empty stdout and only the usage line on stderr, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stderr" >&2
    exit 1
fi

for flag in --bogus --execute; do
    status=0
    PATH="$test_dir/bin" "$BASH" "$selftest_dir/../docker-env-doctor.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "docker-env-doctor: unknown option $flag; usage: docker-env-doctor.sh <service> [--want start|restart | --execute]"; then
        printf 'docker-env-doctor.sh %s: expected exit 2, empty stdout and only the unknown-option line on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

for flag in --journey --grace-mins --stall-mins --max-hours --gpus --tick-secs; do
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../gpu-watch.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "gpu-watch: $flag needs a value"; then
        printf 'gpu-watch.sh %s: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../gpu-watch.sh" "$flag" "" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "gpu-watch: $flag needs a value"; then
        printf 'gpu-watch.sh %s "": expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

(
    cd -- "$test_dir"
    printf '%s\n' '#!/usr/bin/env bash' 'printf "0, 9, 1024\n"' >nvidia-smi
    chmod +x nvidia-smi
    export GPU_WATCH_SMI="$PWD/nvidia-smi" SNO_SCRATCH="$PWD/state" GPU_WATCH_ACTIVE_PCT=010
    unset GPU_WATCH_GRACE_SECS GPU_WATCH_STALL_SECS
    for sample in 1 2; do
        status=0
        bash "$selftest_dir/../gpu-watch.sh" --grace-mins 010 --stall-mins 08 --max-hours 09 --tick-secs 0480 \
            >stdout 2>stderr || status=$?
        if [[ "$status" -ne 0 || -s stderr ]] ||
            { [[ "$sample" -eq 2 ]] && ! grep -Fq 'elapsed=8min samples=2 active-streak=0' stdout; }; then
            printf 'gpu-watch.sh: expected decimal inputs, exit 0 and empty stderr on sample %s, got exit %s\n' "$sample" "$status" >&2
            cat -- stdout stderr >&2
            exit 1
        fi
    done
)

for flag in --callsign --pid --checkout --runtime --session-file --stale-seconds; do
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../exec-state.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "exec-state: $flag needs a value"; then
        printf 'exec-state.sh %s: expected exit 64, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

# A leading zero is decimal: --stale-seconds 090 means 90, so a session file
# touched just now is reasoning, with nothing on stderr.
printf '%s\n' '{"type":"event_msg","payload":{"type":"user_message"}}' >"$test_dir/session.jsonl"
sleep 30 &
sleeper=$!
touch -- "$test_dir/session.jsonl"
status=0
HOME="$test_dir/home" bash "$selftest_dir/../exec-state.sh" --pid "$sleeper" \
    --runtime codex --session-file "$test_dir/session.jsonl" --stale-seconds 090 \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
kill "$sleeper" 2>/dev/null || true
if [[ "$status" -ne 0 || -s "$test_dir/stderr" ]] ||
    ! grep -Fxq 'state=reasoning' "$test_dir/stdout"; then
    printf 'exec-state.sh --stale-seconds 090: expected exit 0, state=reasoning and empty stderr, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

for mode in '' --check; do
    for flag in --repo --config-dir; do
        status=0
        HOME="$test_dir/home" bash "$selftest_dir/../exec-trust.sh" ${mode:+"$mode"} "$flag" \
            >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
        if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] ||
            ! cmp -s - "$test_dir/stderr" <<< "exec-trust: $flag needs a value"; then
            printf 'exec-trust.sh %s%s: expected exit 64, empty stdout and only the missing-value error on stderr, got exit %s\n' \
                "${mode:+$mode }" "$flag" "$status" >&2
            cat -- "$test_dir/stderr" >&2
            exit 1
        fi
    done
done

for flag in --repo --lane --field; do
    status=0
    bash "$selftest_dir/../lane-resolve.sh" "$flag" >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "lane-resolve: $flag needs a value"; then
        printf 'lane-resolve.sh %s: expected exit 64, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

for flag in --journey --remaining --note --class --cycle; do
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../convergence-watch.sh" verdict "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "convergence-watch: $flag needs a value"; then
        printf 'convergence-watch.sh verdict %s: expected exit 64, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

# A count past signed 64-bit wraps in Bash arithmetic: 2^64 recorded as
# remaining 0 and the verdict read CLOSED. Both numeric options refuse it
# and record nothing.
for flag_args in '--remaining 18446744073709551616' '--remaining 5 --cycle 18446744073709551617'; do
    flag=${flag_args%% *}
    [[ $flag_args == *--cycle* ]] && flag=--cycle
    status=0
    # shellcheck disable=SC2086  # the two fixed cases above, split on purpose
    HOME="$test_dir/home" bash "$selftest_dir/../convergence-watch.sh" record --journey too-large $flag_args \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "convergence-watch: $flag is too large" ||
        [[ -e "$test_dir/home/.local/state/convergence/too-large.jsonl" ]]; then
        printf 'convergence-watch.sh record %s: expected exit 64, empty stdout, only the too-large error on stderr and no recorded sample, got exit %s\n' "$flag_args" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

state_dir=$test_dir/home/.local/state/convergence
mkdir -p "$state_dir"
cat >"$state_dir/mixed.jsonl" <<'JSON'
[1]
{"remaining":3,"class":"closure"}
null
{"remaining":2,"class":"closure"}
[1]
JSON
status=0
HOME="$test_dir/home" bash "$selftest_dir/../convergence-watch.sh" verdict --journey mixed \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 0 || -s "$test_dir/stderr" ]] ||
    ! cmp -s - "$test_dir/stdout" <<< "CONVERGING (3 -> 2)"; then
    printf 'Expected convergence despite non-object JSON lines, got exit %s\n' "$status" >&2
    cat "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

# A note with bytes that are not valid UTF-8 must not brick the journey:
# record drops the bad bytes (valid UTF-8 survives) and verdict still reads.
HOME="$test_dir/home" bash "$selftest_dir/../convergence-watch.sh" record \
    --journey badnote --remaining 5 --note "$(printf 'caf\xe9 caf\xc3\xa9')" >/dev/null
HOME="$test_dir/home" bash "$selftest_dir/../convergence-watch.sh" record \
    --journey badnote --remaining 3 >/dev/null
status=0
HOME="$test_dir/home" bash "$selftest_dir/../convergence-watch.sh" verdict --journey badnote \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 0 || -s "$test_dir/stderr" ]] ||
    ! cmp -s - "$test_dir/stdout" <<< "CONVERGING (5 -> 3)" ||
    ! python3 -c 'import json,sys; rows=[json.loads(l) for l in open(sys.argv[1])]; assert rows[0]["note"]=="caf caf\u00e9", rows' \
        "$state_dir/badnote.jsonl"; then
    printf 'Expected verdict after invalid-UTF-8 note, got exit %s\n' "$status" >&2
    cat "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi
# A state file already carrying a raw invalid byte (written before the fix)
# must still yield a verdict instead of a decode traceback.
printf '{"remaining":4,"class":"closure","note":"caf\xe9"}\n{"remaining":2,"class":"closure"}\n' \
    >"$state_dir/legacy.jsonl"
status=0
HOME="$test_dir/home" bash "$selftest_dir/../convergence-watch.sh" verdict --journey legacy \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 0 || -s "$test_dir/stderr" ]] ||
    ! cmp -s - "$test_dir/stdout" <<< "CONVERGING (4 -> 2)"; then
    printf 'Expected verdict despite legacy invalid byte, got exit %s\n' "$status" >&2
    cat "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi
# Same class in callsign.sh: an invalid-UTF-8 label must leave a decodable ledger.
HOME="$test_dir/home" bash "$selftest_dir/../callsign.sh" claim --journey j-bad \
    --repo "$test_dir" --kind executor --label "$(printf 'caf\xe9')" >/dev/null
if ! python3 -c 'import json,sys; [json.loads(l) for l in open(sys.argv[1])]' \
    "$test_dir/home/.local/state/agent-callsigns.jsonl"; then
    printf 'Expected decodable callsign ledger after invalid-UTF-8 label\n' >&2
    exit 1
fi
# spawn-exec.sh needs systemd, and macOS refuses such a folder name: Linux only.
if [[ "$(uname -s)" == Linux ]]; then
# spawn-exec.sh: a repo/log path carrying invalid UTF-8 must reach cd, tmux -c
# and the log files byte for byte; only the ledger record drops the bad bytes.
bad_dir="$test_dir/$(printf 'caf\xe9')"
mkdir -p -- "$bad_dir/repo" "$test_dir/stub-bin"
printf 'do the thing\n' >"$test_dir/dispatch.md"
printf 'repo\tlane\taddr\tx\tx\tcos\tstate\nrepo\tmain\tpl.test@host\tx\tx\t-\tACTIVE\n' \
    >"$test_dir/registry.tsv"
for stub in codex sno systemd-run cos-claim; do
    printf '#!/usr/bin/env bash\nexit 0\n' >"$test_dir/stub-bin/$stub"
done
cat >"$test_dir/stub-bin/systemctl" <<'STUB'
#!/usr/bin/env bash
case "$*" in *ControlGroup*) printf '/user.slice/spawn-test.scope\n' ;; esac
exit 0
STUB
cat >"$test_dir/stub-bin/tmux" <<'STUB'
#!/usr/bin/env bash
case "$1" in
    has-session) [[ -f "$SPAWN_TEST_TMUX_CWD.session" ]] ;;
    new-session)
        printf '%s' "$6" >"$SPAWN_TEST_TMUX_CWD"
        touch "$SPAWN_TEST_TMUX_CWD.session"
        spawn_id="$(sed -n 's/^startup_spawn_id=//p' "$SPAWN_TEST_LOG.runner")"
        jq -nc --arg sid "$spawn_id" \
            '{spawn_id:$sid,state:"registered",reason:""}' >"$SPAWN_TEST_LOG.startup"
        mkdir -p -- "$SNO_REACH_ROOT/$SPAWN_TEST_ADDR"
        jq -nc --arg a "$SPAWN_TEST_ADDR" \
            '{address:$a,channel:"tmux",identity:{kind:"tmux-pane",value:"%1"}}' \
            >"$SNO_REACH_ROOT/$SPAWN_TEST_ADDR/reachable.json"
        ;;
    list-panes)
        case "$*" in *pane_pid*) printf '4242\n' ;; *) printf '%%1\n' ;; esac ;;
    *) exit 0 ;;
esac
STUB
chmod +x "$test_dir/stub-bin"/*
status=0
HOME="$test_dir/home" PATH="$test_dir/stub-bin:$PATH" \
    PL_REGISTRY="$test_dir/registry.tsv" PL_COS_CLAIM="$test_dir/stub-bin/cos-claim" \
    SNO_REACH_ROOT="$test_dir/reach" SPAWN_TEST_LOG="$bad_dir/exec.log" \
    SPAWN_TEST_ADDR="executor.test@host" SPAWN_TEST_TMUX_CWD="$test_dir/tmux-cwd" \
    bash "$selftest_dir/../spawn-exec.sh" --journey j-badpath --repo "$bad_dir/repo" \
    --budget-h 0.1 --dispatch "$test_dir/dispatch.md" \
    --class "$(printf 'clo\xe9sure')" --callsign testexec \
    --addr executor.test@host --log "$bad_dir/exec.log" \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
expected_repo="$(cd -- "$bad_dir/repo" && pwd -P)"
if [[ "$status" -ne 0 ]] ||
    ! printf '%s' "$expected_repo" | cmp -s - "$test_dir/tmux-cwd" ||
    [[ ! -f "$bad_dir/exec.log.dispatch" ||
       ! -f "$bad_dir/repo/ai-doc/ACTIVE/PL/missions.jsonl" ]] ||
    ! python3 -c 'import json,sys
rows=[json.loads(l) for l in open(sys.argv[1],encoding="utf-8")]
row=rows[-1]
assert row["repo"].endswith("/caf/repo"), row
assert row["log"].endswith("/caf/exec.log"), row
assert row["state_file"].endswith("/caf/exec.log.state"), row
assert row["class"]=="closure", row' \
        "$test_dir/home/.local/state/agent-spawns.jsonl"; then
    printf 'Expected raw invalid-UTF-8 repo/log paths and a decodable spawn ledger, got exit %s\n' \
        "$status" >&2
    cat "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

# A quote in the log path is dropped before the file is made, so the ledger names the real file.
rm -f -- "$test_dir/tmux-cwd.session"
status=0
HOME="$test_dir/home" PATH="$test_dir/stub-bin:$PATH" \
    PL_REGISTRY="$test_dir/registry.tsv" PL_COS_CLAIM="$test_dir/stub-bin/cos-claim" \
    SNO_REACH_ROOT="$test_dir/reach" SPAWN_TEST_LOG="$test_dir/quote.log" \
    SPAWN_TEST_ADDR="executor.quote@host" SPAWN_TEST_TMUX_CWD="$test_dir/tmux-cwd" \
    bash "$selftest_dir/../spawn-exec.sh" --journey j-quote --repo "$bad_dir/repo" \
    --budget-h 0.1 --dispatch "$test_dir/dispatch.md" --class closure --callsign testquote \
    --addr executor.quote@host --log "$test_dir/quo\"te.log" \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
recorded="$(tail -n 1 "$test_dir/home/.local/state/agent-spawns.jsonl" | jq -r .log)"
if [[ "$status" -ne 0 || "$recorded" != "$test_dir/quote.log" || ! -f "$recorded.dispatch" ]]; then
    printf 'Expected the spawn ledger to name the real log file, got exit %s and %s\n' "$status" "$recorded" >&2
    cat "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi
fi

for flag in --log --repo --pl --cos --journey --stall-min --tick-secs --from; do
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../exec-sentinel.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 64 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "exec-sentinel: $flag needs a value"; then
        printf 'exec-sentinel.sh %s: expected exit 64, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

status=0
SNO_SCRATCH="$test_dir/scratch" bash "$selftest_dir/../exec-sentinel.sh" \
    --log "$test_dir/never.log" --repo "$test_dir" --pl a --cos b --stall-min 010 --tick-secs 08 \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ $status != 0 || -s "$test_dir/stderr" ]] || ! grep -q 'stall=0/75$' "$test_dir/stdout"; then
    printf 'exec-sentinel: expected decimal intervals (stall=0/75), got exit %s\n' "$status" >&2
    cat -- "$test_dir/stdout" "$test_dir/stderr" >&2
    exit 1
fi

for flag in --journey --repo --kind --session --label; do
    status=0
    HOME="$test_dir/home" bash "$callsign" claim "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "callsign: $flag needs a value"; then
        printf 'callsign.sh claim %s: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

for flag in --journey --repo --lane --budget-h --dispatch --class --fence --callsign \
    --kind --resume --log --runtime --addr; do
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../spawn-exec.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "spawn-exec: $flag needs a value"; then
        printf 'spawn-exec.sh %s: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

for flag in --spawn-id --term-after --kill-after --events; do
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../executor-wall.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "executor-wall: $flag needs a value"; then
        printf 'executor-wall.sh %s: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

# Leading zeros are decimal: 010 is ten and 09 is nine, so this order is
# refused with the plain message and no bash base error on stderr. The wall
# checks Linux before the wall times and refuses with exit 69 elsewhere, so
# this case only runs on Linux, as in executor-wall.t.
if [[ "$(uname -s)" == Linux ]]; then
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../executor-wall.sh" --spawn-id decimal-check \
        --term-after 010 --kill-after 09 --events "$test_dir/events.log" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< 'executor-wall: require 0 < --term-after < --kill-after'; then
        printf 'executor-wall.sh decimal wall times: expected exit 2 and only the order error, got exit %s\n' "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
fi

# A directory or FIFO as --events must be refused at arm time, not at expiry.
if [[ "$(uname -s)" == Linux ]]; then
    mkdir -p -- "$test_dir/events-dir"
    mkfifo -- "$test_dir/events.fifo"
    for bad_events in "$test_dir/events-dir" "$test_dir/events.fifo"; do
        status=0
        HOME="$test_dir/home" timeout 5 bash "$selftest_dir/../executor-wall.sh" --spawn-id events-check \
            --term-after 1 --kill-after 2 --events "$bad_events" \
            >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
        if [[ "$status" -ne 2 ]] ||
            ! cmp -s - "$test_dir/stderr" <<< 'executor-wall: --events must be a writable regular file'; then
            printf 'executor-wall.sh --events %s: expected exit 2 regular-file error, got exit %s\n' "$bad_events" "$status" >&2
            cat -- "$test_dir/stderr" >&2
            exit 1
        fi
    done
fi

for flag in --repo; do
    status=0
    HOME="$test_dir/home" bash "$selftest_dir/../roster.sh" "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< 'roster: --repo needs a value'; then
        printf 'roster.sh --repo: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

{
    status=0
    HOME="$test_dir/home" bash "$callsign" release Foo --journey \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< 'callsign: --journey needs a value'; then
        printf 'callsign.sh release Foo --journey: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
}

for flag in --from --to; do
    status=0
    HOME="$test_dir/home" bash "$callsign" transfer Foo "$flag" \
        >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
    if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
        ! cmp -s - "$test_dir/stderr" <<< "callsign: $flag needs a value"; then
        printf 'callsign.sh transfer Foo %s: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$flag" "$status" >&2
        cat -- "$test_dir/stderr" >&2
        exit 1
    fi
done

status=0
HOME="$test_dir/home" bash "$callsign" title working Foo --journey \
    >"$test_dir/stdout" 2>"$test_dir/stderr" || status=$?
if [[ "$status" -ne 2 || -s "$test_dir/stdout" ]] ||
    ! cmp -s - "$test_dir/stderr" <<< 'callsign: --journey needs a value'; then
    printf 'callsign.sh title working Foo --journey: expected exit 2, empty stdout and only the missing-value error on stderr, got exit %s\n' "$status" >&2
    cat -- "$test_dir/stderr" >&2
    exit 1
fi

printf 'pl rule contract passed\n'
