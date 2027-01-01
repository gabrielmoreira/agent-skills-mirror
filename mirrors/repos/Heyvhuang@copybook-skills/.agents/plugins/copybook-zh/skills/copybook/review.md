# Review · 29 tips

Copybook's 29 tips on review. The order is by saves, not by fit: read the whole list before choosing, since the tip that fits is often further down. Each tip's file is `../review-tips/references/<name>.md`.

| Tip | What it does |
| --- | --- |
| tailscale-preview-links | Your agent's links say localhost and won't open on your phone: with this rule it sends Tailscale links that do. |
| post-quantum-encryption-map | Your code still relies on RSA, ECC or Diffie-Hellman: get one row for each use with its replacement, long-lived secrets first. |
| bug-score-rule-for-astra | Astra flags bugs that almost never happen and Opus fixes each one: score each bug, file low ones as issues, leave the code alone. |
| blast-radius-and-4-more-prompts | 'Fix this bug' gets you default answers: 5 prompts to map what a change touches, attack your plan or do a real user walk. |
| two-agent-builds-blind-review | Reviewers say 'this looks wrong' and prove nothing: two agents build the feature, you get the version that passes everything. |
| ios-simulator-ui-bug-check | UI bugs in your iOS app: main screens tapped through, Duo poses checked if its simulator exists, smallest changes suggested. |
| perf-review-the-5-slowest-spots | Ask for faster code and you probably get a cache: timings from a profile, one matching fix each, its lines and expected speedup. |
| agent-rules-cleanup | Rules that once helped can hold the model back: outdated, redundant and conflicting ones found, 3 leaner versions to compare. |
| ai-handover-notes-about-you | What your AI says about you behind your back: traits, recurring problems and workarounds on one screen, with real examples. |
| one-question-before-it-answers | Ten questions at once get ignored: assumptions, missing info, the usual mistake, then the one question that changes its approach. |
| skill-backtest-on-codex-sessions | A skill written from memory drifts from how you work: compared with your past sessions, a dry-run diff, a recurring review. |
| code-and-direction-review | Code too complicated, or busy a long time with no clear direction: one finds what needn't exist, one rechecks the direction. |
| claude-api-prompt-audit | Skills for older models misfire on Fable 5.1: duplicate rules, dead commands and old model names listed, with a diff. |
| mcp-tasks-and-elicitation-check | MCP tools that run for minutes or act without asking: each problem named, with what happens now and the smallest change. |
| fake-busy-check | 3/3 runs passed with the prompt, 0/3 without. Asks up to 5 blunt questions on your Git history, then picks tomorrow's first task. |
| nightly-push-review-routine | Today's pushes to main, reviewed while you sleep: a draft PR per bug with a test that fails first, in the cloud, laptop closed. |
| logging-plan-and-daily-fix-list | Broken features, stuck users, slow steps: ranked by users affected, with log lines; the worst one already has a test. |
| aws-agentic-ai-exam-tutor | Fail it and you wait 25 days to retake it: your agent looks up what's on it, then has you fix broken agents until you're ready. |
| skill-score-by-yes-no-questions | Did the skill edit help: 10 real tasks, 8 yes/no questions, a blind judge subagent; keep only a fix that raises the score. |
| 3-checks-before-a-skill-install | Someone put 314 malicious skills on ClawHub: check the source, scan the code, question the permissions, in under five minutes. |
| 1-1-on-your-week-from-git-log | Moving this week or just busy: 7 days of git log and sessions, every judgment backed by a commit or conversation, 3 commitments. |
| state-machine-check | Bugs between a feature's states: every state from UI to server on one HTML page, then a numbered list with file, line and why. |
| skill-audit-name-only-unused | Extra skills cut to bare names: budget raised, descriptions rewritten trigger-first, unused listed; tested on 179 skills. |
| ai-written-code-review-5-checks | An agent's diff can pass its tests and still break things: 5 fresh-session checks, APPROVE or CHANGES; tested on a planted diff. |
| catch-your-ais-wrong-code | Your AI says it works and you can't tell if it does: one small lesson a day on your own app, until you catch what it missed. |
| divide-by-30-roadmap-rewrite | On a repair shop roadmap, 3/3 runs passed with the prompt and 0/3 without. Divide estimates by 30 on paper to spot blockers. |
| parallel-cloud-pr-checks | PRs wait their turn for one machine's checks: each head runs your gate in its own cloud session and gets a PASS or FAIL comment. |
| passing-check-rule | 3/3 runs passed with the rule, 0/3 without. Your AI reports each check's command, output and one bug that could still ship. |
| what-your-ai-remembers-about-you | Old or wrong memories can shape every answer. See which ones to correct, keep for one project or delete. |
