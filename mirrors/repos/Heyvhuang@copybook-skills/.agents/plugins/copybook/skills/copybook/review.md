# Review · 22 tips

Copybook's 22 tips on review. The order is by saves, not by fit: read the whole list before choosing, since the tip that fits is often further down. Each tip's file is `../review-tips/references/<name>.md`.

| Tip | What it does |
| --- | --- |
| tailscale-preview-links | Agent links that say localhost: Tailscale links to previews, review pages and dashboards that open right on your phone. |
| post-quantum-encryption-map | Code that still relies on RSA, ECC or Diffie-Hellman: one row per use with its post-quantum replacement, long-lived secrets first. |
| bug-score-rule-for-astra | Astra flags bugs that almost never happen and Opus fixes each one: bugs scored, low scores filed as issues, code left alone. |
| blast-radius-and-4-more-prompts | 'Fix this bug' hands you defaults: what your diff touches, an end-to-end goal, a red-teamed plan, a user walk, a thinking budget. |
| ios-simulator-ui-bug-check | UI bugs in your iOS app: main screens tapped through, Duo poses checked if its simulator exists, smallest changes suggested. |
| perf-review-the-5-slowest-spots | Ask for faster code and you probably get a cache: timings from a profile, one matching fix each, its lines and expected speedup. |
| one-question-before-it-answers | Ten questions at once get ignored: assumptions, missing info, the usual mistake, then the one question that changes its approach. |
| skill-backtest-on-codex-sessions | A skill written from memory drifts from how you work: compared with your past sessions, a dry-run diff, a recurring review. |
| code-and-direction-review | Code too complicated, or busy a long time with no clear direction: one finds what needn't exist, one rechecks the direction. |
| claude-api-prompt-audit | Skills for older models misfire on Fable 5.1: duplicate rules, dead commands and old model names listed, with a diff. |
| fake-busy-check | A pile of sessions and nothing done: today's merges told apart from busywork, then one sentence on tomorrow's first task. |
| nightly-push-review-routine | Today's pushes to main, reviewed while you sleep: a draft PR per bug with a test that fails first, in the cloud, laptop closed. |
| logging-plan-and-daily-fix-list | Broken features, stuck users, slow steps: ranked by users affected, with log lines; the worst one already has a test. |
| skill-score-by-yes-no-questions | Did the skill edit help: 10 real tasks, 8 yes/no questions, a blind judge subagent; keep only a fix that raises the score. |
| 3-checks-before-a-skill-install | Someone put 314 malicious skills on ClawHub: check the source, scan the code, question the permissions, in under five minutes. |
| 1-1-on-your-week-from-git-log | Moving this week or just busy: 7 days of git log and sessions, every judgment backed by a commit or conversation, 3 commitments. |
| state-machine-check | Bugs between a feature's states: every state from UI to server on one HTML page, then a numbered list with file, line and why. |
| skill-audit-name-only-unused | With many skills, the least-used show by name only and get picked less: budget raised, descriptions trigger-first, unused listed. |
| ai-written-code-review-5-checks | An agent's diff can pass its tests and still break things: 5 fresh-session checks, APPROVE or CHANGES; tested on a planted diff. |
| divide-by-30-roadmap-rewrite | Agents build faster but the plan runs at human pace: estimates cut to a thirtieth, blockers sorted, tests with kill dates. |
| parallel-cloud-pr-checks | PRs wait their turn for one machine's checks: each head runs your gate in its own cloud session and gets a PASS or FAIL comment. |
| passing-check-rule | All checks pass and a bug still ships: each check's command, output and coverage, and for each pass one bug it would let through. |
