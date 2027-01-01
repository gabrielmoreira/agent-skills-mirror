# Worked example: pre-publish check at Company A

Invented company, invented findings. Company A wants to make its internal reporting tool public. One branch also
pulled a customer export for a demo.

## 1. Scan

`python3 scripts/secret_gate.py scan .` exits 1:

```text
src/settings.py:12 | database-url-password | Tr9x****
scripts/notify.py:4 | sendgrid-api-key | SG.a****
tests/fixtures.py:30 | generic-assignment | test****
3 hit(s)
```

## 2. Config check

```text
.env.local: real env file is in the repo; remove it and rotate its keys
warning: exports/leads-march.csv: tracked file in a data folder; raw data belongs in a git-ignored folder
1 problem(s), 1 warning(s)
```

## 3. Branch history check

`git log --name-only --format= main..demo-branch | sort -u` lists `exports/leads-march.csv`. It was added in one
commit and deleted in the next, so it is still in the history.

## 4. Decisions

| Finding | Decision | Owner |
|---|---|---|
| Database password in settings | Leaked (it was pushed). Revoke, issue a new one, read it from the environment. | owner, then Operations Manager Agent updates the accounts map |
| Email provider key | Leaked. Revoke at the provider, check its sending log for the exposed window. | owner |
| Test fixture value | Fake. Build it from pieces at run time. | engineer |
| Tracked `.env.local` | Remove, add `.env*` to `.gitignore`, rotate its 2 keys. | owner |
| Customer export in history | Personal data exposure. Do not publish this history. Start the public repo from a clean single commit. | Compliance Manager Agent |

## 5. Make it stick

Pre-commit hook added. CI step added. A second scan exits 0 and config-check prints `0 problem(s), 0 warning(s)`.

## 6. Hand-back

"3 hits fixed, 4 keys to rotate (named, not shown), 1 personal-data exposure handed to Compliance Manager Agent. The
public repo starts from a clean history."
