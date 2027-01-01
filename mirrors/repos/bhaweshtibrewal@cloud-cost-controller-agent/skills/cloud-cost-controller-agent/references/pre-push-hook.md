# Pre-push hook

Stops a push when any meter is at ALERT, could not be read or has no cap. Save as `.git/hooks/pre-push` and make it executable (`chmod +x`).

```sh
#!/bin/sh
# Stop the push if a free-plan allowance is at ALERT or unknown. Skip once with SKIP_LIMITS="reason".
if [ -n "$SKIP_LIMITS" ]; then
  printf '%s skipped limits check: %s\n' "$(date -u +%FT%TZ)" "$SKIP_LIMITS" >> .git/limits-skips.log
  exit 0
fi
python3 path/to/limits_guard.py check limits.json --fail-on alert || {
  echo "Push held: a meter is at ALERT, was not read or has no cap. See references/when-it-alerts.md."
  echo "To push once anyway: SKIP_LIMITS='why' git push"
  exit 1
}
```

Rules:

- A skip always carries a reason. The reason lands in `.git/limits-skips.log`.
- Review the skip log weekly. Two skips for the same meter mean the cap or the plan needs the owner.
- Command meters are NOT READ here and hold the push. When you wrote every command in `limits.json` yourself, add `--run-commands` to the
  line. Not when others can change that file: their command would run on your machine at each push.
- The hook only reads. It never changes the plan or the cap.
