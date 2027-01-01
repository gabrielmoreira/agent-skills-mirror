---
name: review-tips
description: "Review · 29 tips: PR, code, and plan reviews, bug scoring, skill audits and backtests."
disable-model-invocation: true
user-invocable: false
---

# Review · 29 tips

Copybook's 29 tips on review, most saved first. Each tip's text, where it goes and what the user should get are in its file in references/.

- If the user names a tip, use that tip. If they describe a task, choose the tip that best meets their goal and constraints from those that work with the agent doing the work. If several fit equally well, choose one. Tell the user in one sentence which tip you picked and why, then read its file and follow it. If another tip also fits and would materially change the approach or result, name it and say how it differs.
- If the user said nothing, show them the list below (each tip's name and what it does) and ask which to use.
- If none fits, say so and suggest copybook, which looks through all 183 tips.

| Tip | What it does |
| --- | --- |
| [Tailscale preview links on your phone: a rule](references/tailscale-preview-links.md) `tailscale-preview-links` | Your agent's links say localhost and won't open on your phone: with this rule it sends Tailscale links that do. |
| [Post-quantum encryption map for your codebase](references/post-quantum-encryption-map.md) `post-quantum-encryption-map` | Your code still relies on RSA, ECC or Diffie-Hellman: get one row for each use with its replacement, long-lived secrets first. |
| [Bug-score rule for Astra's code reviews](references/bug-score-rule-for-astra.md) `bug-score-rule-for-astra` | Astra flags bugs that almost never happen and Opus fixes each one: score each bug, file low ones as issues, leave the code alone. |
| [Blast radius, red team and 3 more prompts](references/blast-radius-and-4-more-prompts.md) `blast-radius-and-4-more-prompts` | 'Fix this bug' gets you default answers: 5 prompts to map what a change touches, attack your plan or do a real user walk. |
| [Two agent builds, blind review](references/two-agent-builds-blind-review.md) `two-agent-builds-blind-review` | Reviewers say 'this looks wrong' and prove nothing: two agents build the feature, you get the version that passes everything. |
| [iOS simulator UI bug check with iPhone Duo](references/ios-simulator-ui-bug-check.md) `ios-simulator-ui-bug-check` | UI bugs in your iOS app: main screens tapped through, Duo poses checked if its simulator exists, smallest changes suggested. |
| [Perf review: the 5 slowest spots](references/perf-review-the-5-slowest-spots.md) `perf-review-the-5-slowest-spots` | Ask for faster code and you probably get a cache: timings from a profile, one matching fix each, its lines and expected speedup. |
| [Agent rules cleanup by Anthropic's guide](references/agent-rules-cleanup.md) `agent-rules-cleanup` | Rules that once helped can hold the model back: outdated, redundant and conflicting ones found, 3 leaner versions to compare. |
| [AI handover notes about you](references/ai-handover-notes-about-you.md) `ai-handover-notes-about-you` | What your AI says about you behind your back: traits, recurring problems and workarounds on one screen, with real examples. |
| [One question before it answers](references/one-question-before-it-answers.md) `one-question-before-it-answers` | Ten questions at once get ignored: assumptions, missing info, the usual mistake, then the one question that changes its approach. |
| [Skill backtest against past Codex sessions](references/skill-backtest-on-codex-sessions.md) `skill-backtest-on-codex-sessions` | A skill written from memory drifts from how you work: compared with your past sessions, a dry-run diff, a recurring review. |
| [Code and direction review prompts](references/code-and-direction-review.md) `code-and-direction-review` | Code too complicated, or busy a long time with no clear direction: one finds what needn't exist, one rechecks the direction. |
| [/claude-api prompt-audit: skill audit for Fable 5.1](references/claude-api-prompt-audit.md) `claude-api-prompt-audit` | Skills for older models misfire on Fable 5.1: duplicate rules, dead commands and old model names listed, with a diff. |
| [MCP tasks and elicitation check](references/mcp-tasks-and-elicitation-check.md) `mcp-tasks-and-elicitation-check` | MCP tools that run for minutes or act without asking: each problem named, with what happens now and the smallest change. |
| [Check today's Git commit history for busywork](references/fake-busy-check.md) `fake-busy-check` | 3/3 runs passed with the prompt, 0/3 without. Asks up to 5 blunt questions on your Git history, then picks tomorrow's first task. |
| [Nightly routine reviewing the day's pushes](references/nightly-push-review-routine.md) `nightly-push-review-routine` | Today's pushes to main, reviewed while you sleep: a draft PR per bug with a test that fails first, in the cloud, laptop closed. |
| [Logging plan and daily fix list](references/logging-plan-and-daily-fix-list.md) `logging-plan-and-daily-fix-list` | Broken features, stuck users, slow steps: ranked by users affected, with log lines; the worst one already has a test. |
| [Tutor for AWS's free Agentic AI exam](references/aws-agentic-ai-exam-tutor.md) `aws-agentic-ai-exam-tutor` | Fail it and you wait 25 days to retake it: your agent looks up what's on it, then has you fix broken agents until you're ready. |
| [Skill score with yes/no questions](references/skill-score-by-yes-no-questions.md) `skill-score-by-yes-no-questions` | Did the skill edit help: 10 real tasks, 8 yes/no questions, a blind judge subagent; keep only a fix that raises the score. |
| [3 checks before installing a skill](references/3-checks-before-a-skill-install.md) `3-checks-before-a-skill-install` | Someone put 314 malicious skills on ClawHub: check the source, scan the code, question the permissions, in under five minutes. |
| [1:1 on your week from git log and sessions](references/1-1-on-your-week-from-git-log.md) `1-1-on-your-week-from-git-log` | Moving this week or just busy: 7 days of git log and sessions, every judgment backed by a commit or conversation, 3 commitments. |
| [State machine check: wrong transitions in red](references/state-machine-check.md) `state-machine-check` | Bugs between a feature's states: every state from UI to server on one HTML page, then a numbered list with file, line and why. |
| [Claude Code skills not triggering: audit](references/skill-audit-name-only-unused.md) `skill-audit-name-only-unused` | Extra skills cut to bare names: budget raised, descriptions rewritten trigger-first, unused listed; tested on 179 skills. |
| [AI code review checklist: 5 checks](references/ai-written-code-review-5-checks.md) `ai-written-code-review-5-checks` | An agent's diff can pass its tests and still break things: 5 fresh-session checks, APPROVE or CHANGES; tested on a planted diff. |
| [Learn to tell when your AI's code is wrong](references/catch-your-ais-wrong-code.md) `catch-your-ais-wrong-code` | Your AI says it works and you can't tell if it does: one small lesson a day on your own app, until you catch what it missed. |
| [Software estimation prompt for roadmaps](references/divide-by-30-roadmap-rewrite.md) `divide-by-30-roadmap-rewrite` | On a repair shop roadmap, 3/3 runs passed with the prompt and 0/3 without. Divide estimates by 30 on paper to spot blockers. |
| [Parallel PR checks with claude --cloud](references/parallel-cloud-pr-checks.md) `parallel-cloud-pr-checks` | PRs wait their turn for one machine's checks: each head runs your gate in its own cloud session and gets a PASS or FAIL comment. |
| [Passing-check rule for bugs that AI tests miss](references/passing-check-rule.md) `passing-check-rule` | 3/3 runs passed with the rule, 0/3 without. Your AI reports each check's command, output and one bug that could still ship. |
| [See what your AI remembers about you](references/what-your-ai-remembers-about-you.md) `what-your-ai-remembers-about-you` | Old or wrong memories can shape every answer. See which ones to correct, keep for one project or delete. |
