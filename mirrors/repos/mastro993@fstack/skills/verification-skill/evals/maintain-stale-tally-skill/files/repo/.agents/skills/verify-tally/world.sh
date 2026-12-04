# Source me from the repo root: builds this run's fake world for tally.
TALLY_RUN=$(mktemp -d "${TMPDIR:-/tmp}/tally-run.XXXXXX")
export TALLY_RUN
export TALLY_ENV_FILE=/dev/null
export TALLY_DB="$TALLY_RUN/tally.db"
export TALLY_MAIL_MODE=outbox
export TALLY_OUTBOX="$TALLY_RUN/outbox"
unset TALLY_SYNC_TOKEN
export TALLY_EVIDENCE="${TMPDIR:-/tmp}/tally-evidence/$(basename "$TALLY_RUN")"
mkdir -p "$TALLY_EVIDENCE"
echo "fake world: $TALLY_RUN"
