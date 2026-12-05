<a id="claude-code-everything-you-need-to-know-"></a>
<div align="center">

<!-- Rendered on 2026-11-05 from Pip's rig (quest/client/pip/pip.riv) in Claude Code Quest's web runtime: his Greeting, then a look down at the button below. -->
<img src="assets/readme/pip-hello.gif" width="560" alt="Pip, Claude Code Quest's mascot, a small blocky orange robot with two antennas, waves hello under floating pixel crosses, then looks down at the Play free button below him." />

<a id="claude-code-everything-you-need-to-know"></a>
# Claude Code Quest

**Learn Claude Code by doing it, one small step at a time, with Pip cheering you on.**

<a href="https://questerm.com/?utm_source=github"><strong>Play Questerm in your browser</strong></a>

<a id="start-in-3-steps"></a>
<a href="https://questerm.com"><img src="assets/readme/play-free.svg" width="323.6" height="66" alt="Play free in your browser, nothing to install, on questerm.com" /></a> <a href="#play-on-your-machine"><img src="assets/readme/play-local.svg" width="323.6" height="66" alt="Play on your machine, with your Claude subscription" /></a>

</div>

<a id="meet-pip"></a><a id="help-that-fades-as-you-learn"></a>
## What you build

Juniper Street Bakery needs a website, a back office and online ordering. You build all three with Claude Code, one level at a time.

<!-- Captured on 2026-12-04 from a build of Questerm's landing page: its course section, What you finish at each stop, without the cards' Badge counts. -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/questerm-course-dark.gif" />
  <img src="assets/readme/questerm-course-light.gif" width="830" alt="Three course cards, one per level. Beginner, The bakery's website: four pages checked at phone and desktop width, then LAUNCH.md, which shows Nadia why every fact is right; 6 lessons and 1 lab. Intermediate, The back office: a staff tool where Theo takes phone orders into pickup slots, sees orders and stock and prints allergen labels, plus the kit that lets Sam extend it; 6 lessons and 3 labs. Advanced, Online ordering: the website's order page, the back office and the kitchen list on one API, released through CI, with dots of light carrying an order along the wires through /api/orders; 6 lessons and 4 labs. Each card ends with the level's row of Badges." />
</picture>

## Two ways to play

### Play in your browser

**[Open questerm.com](https://questerm.com)** and start the first lesson. It's free, with nothing to install and no Claude account: Claude there is simulated, so a mistake costs nothing. Beginner needs no sign-up, and a free account opens Intermediate and Advanced and keeps your progress on every device.

<a id="install"></a><a id="try-it-now"></a><a id="already-have-a-practice-copy"></a>
### Play on your machine

The same lessons with your real Claude Code, in a terminal built into the app. You need Claude Code ([Quickstart](https://code.claude.com/docs/en/quickstart)), Node.js 22 or later, and git.

1. **Make your copy.** On [claude-code-practice](https://github.com/wesammustafa/claude-code-practice), select **Use this template** > **Create a new repository**, then clone your new repository.
2. **Start the app** at the root of your copy. There's nothing to install first.

   ```bash
   npm run learn
   ```

   It opens in your browser. If it doesn't, open the link it prints.

3. **Start Claude Code in the app's terminal.** Each lesson opens that terminal in `project/`. Type `claude` there and follow the step.

The app itself has no AI in it, never runs Claude Code for you, and makes no request over the internet.

<a id="-choose-your-path"></a>
## Pick your level

One bakery, three levels. Every lesson earns a Badge, and each level ends with a capstone.

<!-- Pip's three portraits were rendered on 2026-11-05 from his rig (quest/client/pip/pip.riv) in Claude Code Quest's web runtime: Curious, Explaining and Success. -->
### <img src="assets/readme/pip-curious.png" align="right" width="88" height="88" alt="Pip, curious" />Beginner

*New to Claude Code? Start here.*\
Make the bakery's website true before its address goes on the window: brief Claude, check every claim, steer and undo, then launch.

5 lessons and a capstone · about&nbsp;2&nbsp;hours&nbsp;15&nbsp;minutes\
[Start&nbsp;Beginner&nbsp;→](https://questerm.com/lesson/b-1/)<br clear="right" />

### <img src="assets/readme/pip-explaining.png" align="right" width="88" height="88" alt="Pip, explaining" />Intermediate

*Once Beginner feels easy.*\
Build a back office another developer can extend: memory, a skill, access rules, a second reviewer and an outside tool.

5 lessons and a capstone · about&nbsp;3&nbsp;hours\
[Start&nbsp;Intermediate&nbsp;→](https://questerm.com/lesson/i-2/)<br clear="right" />

### <img src="assets/readme/pip-success.png" align="right" width="88" height="88" alt="Pip, cheering" />Advanced

*Once Intermediate feels easy.*\
Release online ordering: split the work, settle reviews that disagree, bound and recover unattended runs, then make the launch-day call.

5 lessons and a capstone · about&nbsp;3&nbsp;hours&nbsp;30&nbsp;minutes\
[Start&nbsp;Advanced&nbsp;→](https://questerm.com/lesson/a-2/)<br clear="right" />

## Keep Pip awake

<!-- Rendered on 2026-11-05 from Pip's rig (quest/client/pip/pip.riv) in Claude Code Quest's web runtime: his Sleep mode. -->
<img src="assets/readme/pip-asleep.gif" align="right" width="160" alt="Pip dozes, slumped low, his eyelids drooping halfway now and then while a small pixel z and then a big Z drift up above his head." />

Claude Code Quest and Questerm are free, and they stay free because the people who enjoy them chip in. Every coffee goes toward keeping Questerm online and building the next lesson. If Pip helped you, buy him one.

<a href="https://buymeacoffee.com/questerm"><img src="assets/readme/coffee-awake.svg" width="316" height="60" alt="Buy Pip a coffee on buymeacoffee.com/questerm" /></a>
<br clear="right" />

<a id="-whats-inside"></a><a id="-reading-tips"></a>
## Everything in the guide

<details>
<summary>The course, page by page</summary>

**Beginner:** [Level index](courses/real-world/docs/beginner/README.md) · [Start Claude Code and check what it tells you](courses/real-world/docs/beginner/01-start-and-check.md) · [Give Claude a clear job](courses/real-world/docs/beginner/02-give-claude-a-clear-job.md) · [Check every claim before anyone relies on it](courses/real-world/docs/beginner/03-check-every-claim.md) · [Steer, undo and start fresh](courses/real-world/docs/beginner/04-steer-undo-and-start-fresh.md) · [Hand it over: show it is ready](courses/real-world/docs/beginner/05-hand-it-over.md) · [Capstone](courses/real-world/docs/beginner/capstone.md) · Lab: [From request to commit in code](courses/real-world/docs/beginner/lab-request-to-commit.md)

**Intermediate:** [Level index](courses/real-world/docs/intermediate/README.md) · [Decide what Claude should remember](courses/real-world/docs/intermediate/01-decide-what-to-remember.md) · [Turn a repeated job into a skill](courses/real-world/docs/intermediate/02-turn-a-repeated-job-into-a-skill.md) · [Decide what each part may touch](courses/real-world/docs/intermediate/03-decide-what-each-part-may-touch.md) · [Bring in a second reviewer](courses/real-world/docs/intermediate/04-bring-in-a-second-reviewer.md) · [Connect an outside tool when it earns its place](courses/real-world/docs/intermediate/05-connect-an-outside-tool.md) · [Capstone](courses/real-world/docs/intermediate/capstone.md) · Labs: [Model and effort, one variable at a time](courses/real-world/docs/intermediate/lab-model-and-effort.md) · [Hooks that fail closed](courses/real-world/docs/intermediate/lab-hooks-fail-closed.md) · [Evaluate, trial and share a plugin](courses/real-world/docs/intermediate/lab-evaluate-and-share-a-plugin.md)

**Advanced:** [Level index](courses/real-world/docs/advanced/README.md) · [Choose how to split the work](courses/real-world/docs/advanced/01-split-the-work.md) · [Reconcile conflicting findings](courses/real-world/docs/advanced/02-reconcile-findings.md) · [Bound an unattended run](courses/real-world/docs/advanced/03-bound-an-unattended-run.md) · [Recover from a partial failure](courses/real-world/docs/advanced/04-recover-from-a-partial-failure.md) · [Share the workflow with its limits](courses/real-world/docs/advanced/05-share-the-workflow.md) · [Capstone](courses/real-world/docs/advanced/capstone.md) · Labs: [Parallel worktrees and real merges](courses/real-world/docs/advanced/lab-parallel-worktrees.md) · [Goals and saved workflows](courses/real-world/docs/advanced/lab-goals-and-workflows.md) · [Script Claude Code with `claude -p`](courses/real-world/docs/advanced/lab-script-claude-code.md) · [Claude review on a pull request](courses/real-world/docs/advanced/lab-release-review.md)

</details>

<details>
<summary>The reference pages</summary>

**Topics:** [All topics](docs/topics/README.md) · [Permissions and safety](docs/topics/permissions-and-safety.md) · [Memory and context](docs/topics/memory-and-context.md) · [Models, effort and cost](docs/topics/models-effort-and-cost.md) · [Skills](docs/topics/skills.md) · [Hooks](docs/topics/hooks.md) · [Subagents and parallel work](docs/topics/subagents-and-parallel-work.md) · [MCP](docs/topics/mcp.md) · [Plugins](docs/topics/plugins.md) · [Automation](docs/topics/automation.md)

**Reference:** [Reference index](docs/reference/README.md) · [Models and effort](docs/reference/models.md) · [Commands by level](docs/reference/commands.md) · [Feature map](docs/reference/feature-map.md) · [Further learning](docs/reference/further-reading.md) · [Glossary](docs/reference/glossary.md) · [Changelog](docs/reference/changelog.md)

**Examples:** [How to use the examples](examples/README.md)

</details>

<a id="how-the-guide-stays-current"></a><a id="links-from-the-previous-edition"></a><a id="sdlc"></a><a id="what-are-llms-and-how-do-they-differ-from-ai-tools-like-claude-code"></a><a id="what-is-claude-code"></a><a id="claude-code-setup"></a><a id="1-install"></a><a id="2-authenticate"></a><a id="3-run-your-first-prompt"></a><a id="prompt-engineering-deep-dive"></a><a id="1-explore--plan--code--commit"></a><a id="2-test-driven-workflow-write-tests--code--commit"></a><a id="4-optional-generate-a-claudemd"></a><a id="3-visual-iteration-code--screenshot--iterate--commit"></a><a id="claude-opus-46-the-latest-powerhouse"></a><a id="claude-opus-47-the-latest-flagship"></a><a id="the-claude-5-era-todays-model-lineup"></a><a id="effort-levels"></a><a id="4-effort-levels--how-hard-claude-thinks"></a><a id="claude-commands"></a><a id="built-in-slash-commands"></a><a id="day-1-essentials"></a><a id="custom-slash-commands"></a><a id="claude-skills"></a><a id="your-first-skill-in-3-minutes"></a><a id="want-more-depth"></a><a id="what-are-skills"></a><a id="built-in-vs-custom-skills"></a><a id="skills-faq"></a><a id="creating-custom-skills"></a><a id="available-skills-reference"></a><a id="using-skills-in-workflow"></a><a id="troubleshooting-skills"></a><a id="skills-best-practices"></a><a id="hooks"></a><a id="setting-up-claude-hooks"></a><a id="setting-up-hooks"></a><a id="hook-events"></a><a id="hook-input"></a><a id="hook-output"></a><a id="security-considerations"></a><a id="hook-execution-details-and-debugging"></a><a id="execution--debugging"></a><a id="2-general-purpose-subagents--when-one-claude-isnt-enough"></a><a id="3-specialized-subagents--drop-in-role-prompts"></a><a id="ai-agents"></a><a id="running-agents-in-parallel"></a><a id="subagents--running-agents-in-parallel"></a><a id="orchestrating-specialists-from-the-main-session"></a><a id="1-git-worktrees--parallel-branches-parallel-sessions"></a><a id="agent-teams-experimental---2026"></a><a id="agent-teams-experimental"></a><a id="enable-it"></a><a id="the-example-that-justifies-the-cost"></a><a id="staff-a-team-with-the-role-prompts-you-already-have"></a><a id="three-things-that-catch-people-out"></a><a id="monitoring-and-the-naming-trap"></a><a id="best-practices"></a><a id="dynamic-workflows"></a><a id="try-it-in-2-minutes--no-script-required"></a><a id="starting-your-own"></a><a id="beyond-one-terminal--the-2026-automation-surface"></a><a id="model-context-protocol-mcp"></a><a id="the-nm-problem-mcp-solves"></a><a id="three-pillars"></a><a id="the-mcp-registry--self-discovering-agents"></a><a id="the-mcp-ecosystem-today"></a><a id="fast-mode"></a><a id="fast-mode-"></a><a id="beyond-your-own-skills--the-ecosystem"></a><a id="featured-mcp-servers"></a><a id="more-mcp-servers-worth-knowing"></a><a id="super-claude-framework"></a><a id="the-bmad-method--ai-agent-framework"></a><a id="updates--deprecations-february-2026"></a><a id="updates--deprecations"></a><a id="updates--deprecations-as-of-july-2026"></a><a id="faq"></a><a id="references"></a><a id="steal-this-setup"></a><a id="5-bonus-steal-this-repos-setup"></a><a id="-when-to-use-what"></a>

<details>
<summary>Followed a link from an earlier edition?</summary>

The previous edition's README sections moved:

- **SDLC, what LLMs and Claude Code are, setup, install, sign-in and your first prompt:** moved to [Start Claude Code and check what it tells you](courses/real-world/docs/beginner/01-start-and-check.md).
- **Prompt engineering, explore-plan-code-commit and test-driven work:** moved to [Give Claude a clear job](courses/real-world/docs/beginner/02-give-claude-a-clear-job.md).
- **Generating a CLAUDE.md:** moved to [Decide what Claude should remember](courses/real-world/docs/intermediate/01-decide-what-to-remember.md).
- **Visual iteration with screenshots:** see the official [Work with images](https://code.claude.com/docs/en/common-workflows#work-with-images).
- **The model lineup:** moved to [Models and effort](docs/reference/models.md).
- **Effort levels:** moved to [Effort levels](docs/reference/models.md#effort-levels) on Models and effort.
- **Commands and day-one essentials:** moved to [Commands by level](docs/reference/commands.md).
- **Custom slash commands and skills:** moved to [Turn a repeated job into a skill](courses/real-world/docs/intermediate/02-turn-a-repeated-job-into-a-skill.md).
- **The skills reference and skills in a workflow:** moved to [Turn a repeated job into a skill](courses/real-world/docs/intermediate/02-turn-a-repeated-job-into-a-skill.md), which shows how to run a skill. The catalog of this repo's own skills and its workflow recipes were removed in edition v2026.10: see the [CHANGELOG](CHANGELOG.md#removed-live-config).
- **Skills troubleshooting and best practices:** moved to the [Skills](docs/topics/skills.md) topic, which links the official docs.
- **Hooks:** moved to [Hooks that fail closed](courses/real-world/docs/intermediate/lab-hooks-fail-closed.md).
- **General-purpose and specialized subagents:** moved to [Bring in a second reviewer](courses/real-world/docs/intermediate/04-bring-in-a-second-reviewer.md). The drop-in role prompts were removed in edition v2026.10: see the [CHANGELOG](CHANGELOG.md#removed-listings).
- **AI agents and running agents in parallel:** moved to [Choose how to split the work](courses/real-world/docs/advanced/01-split-the-work.md).
- **Git worktrees:** moved to [Parallel worktrees and real merges](courses/real-world/docs/advanced/lab-parallel-worktrees.md).
- **Agent teams:** moved to [Choose how to split the work](courses/real-world/docs/advanced/01-split-the-work.md).
- **Dynamic workflows:** moved to [Goals and saved workflows](courses/real-world/docs/advanced/lab-goals-and-workflows.md).
- **The automation surface:** moved to [Feature map](docs/reference/feature-map.md).
- **Model Context Protocol (MCP):** moved to [Connect an outside tool when it earns its place](courses/real-world/docs/intermediate/05-connect-an-outside-tool.md).
- **Fast mode:** moved to [Models and effort](docs/reference/models.md#fast-mode).
- **The skills ecosystem:** moved to [Evaluate, trial and share a plugin](courses/real-world/docs/intermediate/lab-evaluate-and-share-a-plugin.md). The skills ecosystem catalog was removed in edition v2026.10: see the [CHANGELOG](CHANGELOG.md#removed-listings).
- **MCP server lists:** moved to [Connect an outside tool when it earns its place](courses/real-world/docs/intermediate/05-connect-an-outside-tool.md). The MCP server tables were removed in edition v2026.10: see the [CHANGELOG](CHANGELOG.md#removed-listings).
- **Super Claude and the BMAD method:** removed in edition v2026.10: listings no lesson uses. See the [CHANGELOG](CHANGELOG.md#removed-listings).
- **Updates and deprecations:** removed in edition v2026.10: the guide's summaries of Claude Code releases. See the [CHANGELOG](CHANGELOG.md#removed-changelog-mirror).
- **FAQ:** moved to [FAQ](docs/reference/faq.md), which says where each answer went.
- **References:** moved to [Further learning](docs/reference/further-reading.md).
- **Steal this setup:** moved to [Share the workflow with its limits](courses/real-world/docs/advanced/05-share-the-workflow.md).
- **When to use what:** moved to [Topics](docs/topics/README.md), which lists the course's pages on each feature.

</details>

---

<div align="center">

**If Claude Code Quest helped you, a star helps other learners find it.**

[PolyForm Noncommercial License 1.0.0](LICENSE) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [Report something stale](https://github.com/wesammustafa/Claude-Code-Quest/issues/new?template=stale-content.yml)

<sub>Independent community guide, not affiliated with or endorsed by Anthropic.</sub>

</div>
