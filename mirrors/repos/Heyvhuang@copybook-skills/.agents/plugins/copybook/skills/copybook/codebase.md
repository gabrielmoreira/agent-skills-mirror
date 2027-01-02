# Codebase · 38 tips

Copybook's 38 tips on codebase. The order is by saves, not by fit: read the whole list before choosing, since the tip that fits is often further down. Each tip's file is `../codebase-tips/references/<name>.md`.

| Tip | What it does |
| --- | --- |
| codebase-memory-repo-index | One question takes dozens of greps and file reads: get one graph of functions, files and dependencies, and find dead functions. |
| vibe-coding-cleanup-prompts | Half your quota is left and it resets soon: cut dead code, duplicates and extra dependencies, list scheduled tasks and worktrees. |
| clickable-repo-map | Before you change a repo: click any module for its callers, dependencies, tests and source evidence; a rule keeps it current. |
| scope-guard-rules | You ask for a config change and get a framework: rules to change the minimum, reuse what is there and ask before doing more. |
| disk-map-of-dev-leftovers | Disk almost full: a read-only scan, a treemap of what development left behind, and a cleanup script only for what you tick. |
| one-agents-md-for-both-agents | You use both agents: one rules file has them plan first, use subagents, verify before done and add a lesson per correction. |
| untangle-goal | Months of vibe coding left your code in knots: see them on a diagram, the worst numbered in red, then fix and test one at a time. |
| investigate-and-plan-prompt | Codex starts building on a guess: now it reads the repo, restates the goal, lists assumptions and a plan, and waits for your OK. |
| principles-goals-research | Your agent asks you about every choice: three skills from your own commits and numbers, tested on 5 decisions you already made. |
| pr-comments-as-agents-md-rules | A reviewer keeps flagging the same things: 50 recent PRs scanned, issues ranked by count, your picks written into AGENTS.md. |
| archify-system-diagrams | A system you have to explain: an HTML diagram you can search, trace up and downstream, compare across versions, export as PNG. |
| rea-take-apart-a-feature | A feature you like and can't see how it's built: taken down layer by layer, each finding with evidence, then a plan for your own. |
| less-defensive-code | Even a tiny change gets null checks at every layer: Codex checks data once where it comes in, then just uses it. |
| ci-time-audit | Code takes minutes, then each PR waits on CI: the 5 slowest jobs split into queue, setup and run, and the line to change per fix. |
| axiomatic-design-coupling-check | Fixing one bug breaks ten other things: an MIT axiomatic design analysis that says whether your code is coupled. |
| agent-workspace-audit | Your agent feels dumber over time: every instruction, skill, MCP and memory marked KEEP or REMOVE, cleared on your OK. |
| agent-memory-tools-8-repos | No memory of code, notes, sessions or long tasks: 8 repos in those 4 kinds, one of each installed on your OK. |
| 3-slimmer-agents-md-plans | AGENTS.md past 200 lines gets followed less: 3 slimmer versions side by side, with the cuts listed, before anything changes. |
| no-compatibility-code-yet | No users yet, but the agent adds compatibility code and migrations: skip both, then docs, tests, smallest change and cleanup. |
| deny-ask-and-allow-permissions | Claude deleted a config that 'looked unused': risky commands blocked, pushes ask first, routine ones run, deny always wins. |
| ask-before-edge-case-code | The agent codes for races that never happen: one line makes it state the risk and the odds, then wait for your OK. |
| repo-bloat-audit-and-cut-plan | A vibe-coded repo where every fix breaks two things: 5 bloat sources found, stale configs flagged, a cut plan for your OK. |
| instructions-from-your-sessions | Background you re-explain every new session: pulled from your last 20 sessions and written up as project instructions. |
| claude-code-memory-review | Claude Code feels dumber the longer you use it: stale or unverified memory notes quoted, smallest change suggested for each. |
| codex-prompt-for-a-faster-app | Your app is slow: Codex is dared to find and fix a 50x speedup Claude won't share; one API endpoint came back 323x faster. |
| skill-for-repeat-work | You explain the same tasks to your AI again and again: the one that costs you the most time becomes a skill you call by name. |
| codex-and-claude-sorted | A cleanup that could delete your chats: items sorted Keep, History, Work, Clearable or Unknown, each command approved by you. |
| mod-ideas-from-20-sessions | Requests you repeat, commands you stop or undo, how you check changes: ranked by how much each would help, your words quoted. |
| teach-strategic-programming | AI writes the code now, so you plan it: a lesson page built on your own project, with a quiz and a task your AI marks. |
| bug-fix-loop-rules | Agents that fix and review go back and forth: stop after two failed fixes, review only this round's changes; 3 of 3 runs vs 0. |
| ub-mode-clean-code-agent-rules | Your agent's code hides bugs and its tests fool you: a skill it follows on every change, with crapper, dryer and mutator checks. |
| forward-deployed-engineer-prompt | You want to be a forward deployed engineer but have no customer: your AI plays one, and you get a page to show in interviews. |
| outdated-claude-md-rule | Agents follow an outdated CLAUDE.md over your code: one rule that puts your code first, and names each line that is out of date. |
| repeat-mistakes-as-lint-rules | Agent repeats one mistake: right way wrapped in a helper, old pattern banned with an error naming it; 3 of 3 runs vs 1. |
| settings-that-block-env-reads | Claude Code opened in your home folder can read every key: .env, ~/.ssh and ~/.aws reads denied, bypass mode off, sandbox on. |
| situation-routing-for-skills | Your agent often forgets to use what you install, so you call each by name: the best fit per task, with one line on which and why. |
| claude-code-attribution-off | Claude Code adds Co-Authored-By to commits and a Generated line to PRs: one setting hides both, tested on Claude Code 2.1.333. |
| impossible-md-for-failed-tasks | Our Codex task failed 6/6 runs, then passed 6/6 after one skill edit. Log the starting revision, prompt and failed check. |
