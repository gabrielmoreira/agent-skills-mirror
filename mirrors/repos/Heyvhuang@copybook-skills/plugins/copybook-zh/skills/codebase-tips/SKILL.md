---
name: codebase-tips
description: "Codebase · 38 tips: repo index and map, coding principles, AGENTS.md, scope rules."
disable-model-invocation: true
user-invocable: false
---

# Codebase · 38 tips

Copybook's 38 tips on codebase, most saved first. Each tip's text, where it goes and what the user should get are in its file in references/.

- If the user names a tip, use that tip. If they describe a task, choose the tip that best meets their goal and constraints from those that work with the agent doing the work. If several fit equally well, choose one. Tell the user in one sentence which tip you picked and why, then read its file and follow it. If another tip also fits and would materially change the approach or result, name it and say how it differs.
- If the user said nothing, show them the list below (each tip's name and what it does) and ask which to use.
- If none fits, say so and suggest copybook, which looks through all 183 tips.

| Tip | What it does |
| --- | --- |
| [codebase-memory MCP: an index of your repo](references/codebase-memory-repo-index.md) `codebase-memory-repo-index` | One question takes dozens of greps and file reads: get one graph of functions, files and dependencies, and find dead functions. |
| [Vibe-coding cleanup: 5 Codex /goal prompts](references/vibe-coding-cleanup-prompts.md) `vibe-coding-cleanup-prompts` | Half your quota is left and it resets soon: cut dead code, duplicates and extra dependencies, list scheduled tasks and worktrees. |
| [Clickable repo map](references/clickable-repo-map.md) `clickable-repo-map` | Before you change a repo: click any module for its callers, dependencies, tests and source evidence; a rule keeps it current. |
| [Scope Guard: AGENTS.md rules for small tasks](references/scope-guard-rules.md) `scope-guard-rules` | You ask for a config change and get a framework: rules to change the minimum, reuse what is there and ask before doing more. |
| [Disk map of dev leftovers](references/disk-map-of-dev-leftovers.md) `disk-map-of-dev-leftovers` | Disk almost full: a read-only scan, a treemap of what development left behind, and a cleanup script only for what you tick. |
| [One AGENTS.md for Claude Code and Codex](references/one-agents-md-for-both-agents.md) `one-agents-md-for-both-agents` | You use both agents: one rules file has them plan first, use subagents, verify before done and add a lesson per correction. |
| [Untangle /goal for spaghetti code](references/untangle-goal.md) `untangle-goal` | Months of vibe coding left your code in knots: see them on a diagram, the worst numbered in red, then fix and test one at a time. |
| [Codex plan prompt: stop before implementing](references/investigate-and-plan-prompt.md) `investigate-and-plan-prompt` | Codex starts building on a guess: now it reads the repo, restates the goal, lists assumptions and a plan, and waits for your OK. |
| [3 skills: principles, goals and research](references/principles-goals-research.md) `principles-goals-research` | Your agent asks you about every choice: three skills from your own commits and numbers, tested on 5 decisions you already made. |
| [Repeated PR comments as AGENTS.md rules](references/pr-comments-as-agents-md-rules.md) `pr-comments-as-agents-md-rules` | A reviewer keeps flagging the same things: 50 recent PRs scanned, issues ranked by count, your picks written into AGENTS.md. |
| [Archify: system diagrams from code](references/archify-system-diagrams.md) `archify-system-diagrams` | A system you have to explain: an HTML diagram you can search, trace up and downstream, compare across versions, export as PNG. |
| [REA: take apart another app's feature](references/rea-take-apart-a-feature.md) `rea-take-apart-a-feature` | A feature you like and can't see how it's built: taken down layer by layer, each finding with evidence, then a plan for your own. |
| [Less defensive code: 4 AGENTS.md rules](references/less-defensive-code.md) `less-defensive-code` | Even a tiny change gets null checks at every layer: Codex checks data once where it comes in, then just uses it. |
| [CI time audit: 150 runs, 9 checks](references/ci-time-audit.md) `ci-time-audit` | Code takes minutes, then each PR waits on CI: the 5 slowest jobs split into queue, setup and run, and the line to change per fix. |
| [MIT axiomatic design check for coupled code](references/axiomatic-design-coupling-check.md) `axiomatic-design-coupling-check` | Fixing one bug breaks ten other things: an MIT axiomatic design analysis that says whether your code is coupled. |
| [Agent workspace audit](references/agent-workspace-audit.md) `agent-workspace-audit` | Your agent feels dumber over time: every instruction, skill, MCP and memory marked KEEP or REMOVE, cleared on your OK. |
| [Agent memory tools: 8 repos in 4 kinds](references/agent-memory-tools-8-repos.md) `agent-memory-tools-8-repos` | No memory of code, notes, sessions or long tasks: 8 repos in those 4 kinds, one of each installed on your OK. |
| [3 slimmer AGENTS.md plans side by side](references/3-slimmer-agents-md-plans.md) `3-slimmer-agents-md-plans` | AGENTS.md past 200 lines gets followed less: 3 slimmer versions, each more aggressive, nothing lost, shown before changes. |
| [No compatibility code yet: AGENTS.md rules](references/no-compatibility-code-yet.md) `no-compatibility-code-yet` | No users yet, but the agent adds compatibility code and migrations: skip both, then docs, tests, smallest change and cleanup. |
| [Claude Code permissions: deny, ask and allow commands](references/deny-ask-and-allow-permissions.md) `deny-ask-and-allow-permissions` | Claude deleted a config that 'looked unused': risky commands blocked, pushes ask first, routine ones run, deny always wins. |
| [Ask before edge-case code: one AGENTS.md line](references/ask-before-edge-case-code.md) `ask-before-edge-case-code` | The agent codes for races that never happen: one line makes it state the risk and the odds, then wait for your OK. |
| [Repo bloat audit and cut plan](references/repo-bloat-audit-and-cut-plan.md) `repo-bloat-audit-and-cut-plan` | A vibe-coded repo where every fix breaks two things: 5 bloat sources found, stale configs flagged, a cut plan for your OK. |
| [Claude Code project instructions from your sessions](references/instructions-from-your-sessions.md) `instructions-from-your-sessions` | Background you re-explain every new session: pulled from your last 20 sessions and written up as project instructions. |
| [Claude Code auto memory review against code](references/claude-code-memory-review.md) `claude-code-memory-review` | Claude Code feels dumber the longer you use it: stale or unverified memory notes quoted, smallest change suggested for each. |
| [Codex prompt for a faster app](references/codex-prompt-for-a-faster-app.md) `codex-prompt-for-a-faster-app` | Your app is slow: Codex is dared to find and fix a 50x speedup Claude won't share; one API endpoint came back 323x faster. |
| [Skill for repeat work, from 30 days of chats](references/skill-for-repeat-work.md) `skill-for-repeat-work` | You explain the same tasks to your AI again and again: the one that costs you the most time becomes a skill you call by name. |
| [\~/.codex and \~/.claude sorted before cleanup](references/codex-and-claude-sorted.md) `codex-and-claude-sorted` | A cleanup that could delete your chats: items sorted Keep, History, Work, Clearable or Unknown, each command approved by you. |
| [Mod ideas from your last 20 sessions](references/mod-ideas-from-20-sessions.md) `mod-ideas-from-20-sessions` | Requests you repeat, commands you stop or undo, how you check changes: ranked by how much each would help, your words quoted. |
| [/teach: strategic programming on your project](references/teach-strategic-programming.md) `teach-strategic-programming` | Spend tokens learning what AI can't replace: 3 questions about your codebase, then MISSION.md, a curriculum and lessons on it. |
| [Claude Code stuck in a bug-fix loop: 4 rules](references/bug-fix-loop-rules.md) `bug-fix-loop-rules` | Agents that fix and review go back and forth: stop after two failed fixes, review only this round's changes; 3 of 3 runs vs 0. |
| [Clean Code agent rules: unclebob/ub-mode](references/ub-mode-clean-code-agent-rules.md) `ub-mode-clean-code-agent-rules` | Your agent's code hides bugs and its tests fool you: a skill it follows on every change, with crapper, dryer and mutator checks. |
| [Forward deployed engineer practice prompt](references/forward-deployed-engineer-prompt.md) `forward-deployed-engineer-prompt` | You want to be a forward deployed engineer but have no customer: your AI plays one, and you get a page to show in interviews. |
| [Outdated CLAUDE.md and AGENTS.md review](references/outdated-claude-md-review.md) `outdated-claude-md-review` | Agents follow an outdated CLAUDE.md over your code: its old instructions identified, and a rule that puts code first. |
| [Claude Code repeat mistakes: helpers and lint rules](references/repeat-mistakes-as-lint-rules.md) `repeat-mistakes-as-lint-rules` | Agent repeats one mistake: right way wrapped in a helper, old pattern banned with an error naming it; 3 of 3 runs vs 1. |
| [Claude Code settings that block .env and key reads](references/settings-that-block-env-reads.md) `settings-that-block-env-reads` | Claude Code opened in your home folder can read every key: .env, ~/.ssh and ~/.aws reads denied, bypass mode off, sandbox on. |
| [Situation routing rules for skills](references/situation-routing-for-skills.md) `situation-routing-for-skills` | Your agent often forgets to use what you install, so you call each by name: the best fit per task, with one line on which and why. |
| [Claude Code Co-Authored-By off: commits and PRs](references/claude-code-attribution-off.md) `claude-code-attribution-off` | Claude Code adds Co-Authored-By to commits and a Generated line to PRs: one setting hides both, tested on Claude Code 2.1.333. |
| [IMPOSSIBLE.md: log failed agent tasks to rerun on new models](references/impossible-md-for-failed-tasks.md) `impossible-md-for-failed-tasks` | Our Codex task failed 6/6 runs, then passed 6/6 after one skill edit. Log the starting revision, prompt and failed check. |
