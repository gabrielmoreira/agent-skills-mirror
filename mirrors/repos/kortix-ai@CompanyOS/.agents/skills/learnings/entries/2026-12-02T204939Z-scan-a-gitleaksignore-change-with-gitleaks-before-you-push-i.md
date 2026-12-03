---
recorded: 2026-12-02T20:49:39Z
incident_date: 2026-12-02
---
# Scan a .gitleaksignore change with gitleaks before you push it, and never quote the flagged value in its comment

**Rule:** Before you push a change to `.gitleaksignore`, run `gitleaks git --log-opts="-1 HEAD" --no-banner --redact` on the commit and see "no leaks found". Describe a false positive by its file and kind ("a hostname", "a placeholder ARN"). Never quote the flagged value in the comment: gitleaks scans the ignore file too, and the quote is a new finding.

**Trigger surface:** Fixing a red `secret-scan` run on `dev`, or adding any fingerprint line to `.gitleaksignore`.

**Incident:** 2026-12-02. PR #13508 left `secret-scan` red on `dev` with two false positives (a hostname and a placeholder ARN). PR #13512 ignored both but quoted the placeholder in its comment, so the scan went red again on its own merge commit. PR #13513 reworded the comment and ignored that line, and the scan went green. `dev` was red for about 40 minutes.

**Enforcement:** `.github/workflows/secret-scan.yml` goes red on the push to `dev`. No local hook runs gitleaks: `.githooks/pre-commit` and `.githooks/pre-push` do not call it. The local scan in this rule is the only check before the push.
