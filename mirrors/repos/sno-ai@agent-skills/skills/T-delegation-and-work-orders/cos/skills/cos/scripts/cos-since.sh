#!/usr/bin/env bash
# cos-since.sh — "has anything moved since <time>?" in one command.
#
# Read mailbox and executor movement from their actual sources so a watcher
# cannot mistake a read-only process or filename order for lane progress.
#
# Usage:
#   cos-since.sh <utc-stamp> [repo-dir]
#     <utc-stamp>  compact UTC (YYYYMMDDTHHMMSSZ); prefixes work from the full day on (20261228, 20261228T08).
#     [repo-dir]   defaults to $PWD.
#
# Exit codes:  0 something moved · 1 nothing moved · 2 bad usage/paths.

set -uo pipefail
# >>> sno-tools: written by scripts/build.sh --sync from scripts/sno-tools.sh
# A Mac ships Bash 3.2 and no flock or GNU tools; Sno 1.10.0 and newer puts them here, off the user's PATH.
sno_tools="${HOME:-}/.local/lib/sno-tools/bin"
case ":$PATH:" in *":$sno_tools:"*) ;; *) if [ -d "$sno_tools" ]; then PATH="$sno_tools:$PATH"; fi ;; esac
if [ $((BASH_VERSINFO[0] * 100 + BASH_VERSINFO[1])) -lt 404 ]; then
  [ -x "$sno_tools/bash" ] || { printf '%s: needs Bash 4.4 or newer: run sno update, it brings one\n' "${0##*/}" >&2; exit 69; }
  exec "$sno_tools/bash" "$0" "$@"
fi
# <<< sno-tools

case "${1:-}" in
	-h|--help)
		sed -n '2,/^$/p' < "$0" | sed '$d;s/^# \{0,1\}//'
		exit ;;
esac

SINCE="${1:-}"
REPO="${2:-$PWD}"

# Validate before looking up tools or reading the mailbox. A partial time
# must be a prefix of at least one valid UTC clock reading.
valid_since() {
	local stamp=$1 year month day last time
	[[ $stamp =~ ^([0-9]{8}|[0-9]{8}T[0-9]{0,6}|[0-9]{8}T[0-9]{6}Z)$ ]] || return 1
	year=$((10#${stamp:0:4}))
	month=$((10#${stamp:4:2}))
	day=$((10#${stamp:6:2}))
	(( year > 0 )) || return 1
	case $month in
		2)
			last=28
			if (( year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) )); then
				last=29
			fi ;;
		4|6|9|11) last=30 ;;
		1|3|5|7|8|10|12) last=31 ;;
		*) return 1 ;;
	esac
	(( day >= 1 && day <= last )) || return 1

	# Complete omitted digits with zeros, e.g. T2 means 20:00:00.
	time=${stamp:9:6}000000
	(( 10#${time:0:2} < 24 && 10#${time:2:2} < 60 && 10#${time:4:2} < 60 ))
}

if ! valid_since "$SINCE"; then
	echo "usage: cos-since.sh <utc-stamp YYYYMMDDTHHMMSSZ> [repo-dir]" >&2
	exit 2
fi

if [ -z "${PL_SKILL_DIR:-}" ]; then
	echo "cos-since: set PL_SKILL_DIR to the installed pl skill directory" >&2
	exit 2
fi
for tool in sno python3; do
	command -v "$tool" >/dev/null 2>&1 || { echo "cos-since: $tool is required but not installed" >&2; exit 2; }
done

REGISTRY="${SNO_PL_REGISTRY:-$HOME/.local/state/pl-registry.tsv}"
repo_base="$(basename "$REPO")"
# One resolver, never a repository-only first-row lookup: on a multi-lane repository that
# addresses the wrong PL silently. It refuses rather than guesses.
SEAT="$(bash "$PL_SKILL_DIR/scripts/lane-resolve.sh" \
	--repo "$repo_base" --field addr)" || exit 64
if [ ! -d "$REPO" ] || [ ! -f "$REGISTRY" ]; then
	echo "cos-since: repo or registry is unavailable" >&2
	exit 2
fi
# Without `host` in this Reach, or without Sno Station, `sno` prints help here, so only a host name counts.
host="$(sno reach host 2>/dev/null)" || true
[[ "$host" =~ ^[a-z0-9][a-z0-9.-]*$ ]] || host="$(hostname | tr '[:upper:]' '[:lower:]')"
case "$SEAT" in
	pl.*@"$host") ;;
	*) echo "cos-since: registry has no strict PL address for $repo_base" >&2; exit 2 ;;
esac

moved=0
now_local=$(date '+%H:%M:%S %Z')

echo "=== since $SINCE  (now $now_local) ==="

# 1. Mailbox movement. Read the strict repository seat through the public log,
#    then restore the compact timestamp prefix consumed by this script.
if ! log=$(TZ=UTC sno reach log --as "$SEAT" 2>/dev/null |
	python3 -c '
import datetime
import email.utils
import sys


def sender(path, shown):
    # The log shows the display name, which is a callsign for an executor; the card has the address.
    try:
        with open(path, errors="replace") as card:
            for line in card:
                if line.lower().startswith("from:"):
                    return email.utils.parseaddr(line[5:])[1] or shown
    except OSError:
        pass
    return shown


since = sys.argv[1].rstrip("Z")
for line in sys.stdin:
    fields = line.rstrip("\n").split("\t", 4)
    if len(fields) != 5:
        raise SystemExit(2)
    try:
        stamp = datetime.datetime.strptime(
            fields[2], "%Y-%m-%d %H:%M:%S"
        ).strftime("%Y%m%dT%H%M%SZ")
    except ValueError:
        raise SystemExit(2)
    if stamp.rstrip("Z") >= since:
        print(f"{stamp} {sender(fields[0], fields[3].strip())} {fields[4].strip()} ({fields[0]})")
' "$SINCE"); then
	echo "cos-since: Reach log failed for $SEAT" >&2
	exit 2
fi

if [ -n "$log" ]; then
	moved=1
	echo "--- mailbox: $(printf '%s\n' "$log" | wc -l) event(s) ---"
	printf '%s\n' "$log" | cut -c1-170
	echo "--- of those, FROM the lane (not our own cards) ---"
	printf '%s\n' "$log" | grep -Ei '^[0-9]+T[0-9]+Z (pl|executor)' | cut -c1-170 ||
		echo "    (none — every event since then is ours; the lane has not answered)"
else
	echo "--- mailbox: no events ---"
fi

# 2. Product executors. Argument POSITION, never a substring: a substring search
#    matches its own command line, and a dispatch file that quotes the launch
#    command makes a parked executor advertise a runner that does not exist.
#    `--sandbox read-only` is an adversarial review, never a product executor.
#    spawn-exec.sh runs an interactive runtime directly under its `<log>.runner` script.
echo "--- product executors ---"
spawned=$(ps -u "$(id -u)" -o pid=,ppid=,args= 2>/dev/null |
	awk '$3 ~ /(^|\/)bash$/ && /\.runner$/ { runner[$1] = 1 } { parent[$1] = $2 }
		END { for (p in parent) if (parent[p] in runner) printf "%s ", p }')
execs=$(ps -u "$(id -u)" -o pid=,etime=,args= 2>/dev/null |
	awk -v spawned=" $spawned" 'index(spawned, " " $1 " ") || (($3 ~ /codex$/ && $4 == "exec") || ($3 ~ /claude$/ && $0 ~ / (-p|--print)( |$)/)) && $0 !~ /sandbox read-only/')
if [ -n "$execs" ]; then
	moved=1
	printf '%s\n' "$execs" | cut -c1-150
else
	echo "    none running"
fi

# 3. Turn lock. This only indicates work in progress; Reach registration
#    determines whether a card can land.
locks=$(ps -eo args= 2>/dev/null | grep -c "[C]odex is running an active turn")
echo "--- turn lock: $locks (Codex turns only; 0 = no observed Codex turn) ---"

if [ "$moved" -eq 1 ]; then exit 0; fi
echo "NOTHING MOVED since $SINCE."
exit 1
