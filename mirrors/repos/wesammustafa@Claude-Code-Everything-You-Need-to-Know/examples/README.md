# Examples

Copy-ready skills, hooks, subagents and settings snippets, written for the guide's earlier course. That course is retired, but each example still works once copied into a project. Each sits in the folder of the earlier lesson that used it, under `examples/<level>/<NN-lesson>/`.

Nothing here runs on its own. Files that Claude Code would load from a project carry a different name in this folder, so they stay inert until you copy them:

- `dot-claude/` becomes `.claude/` in your project;
- `dot-mcp.json` becomes `.mcp.json`;
- `CLAUDE.example.md` becomes `CLAUDE.md`, and `AGENTS.example.md` becomes `AGENTS.md`;
- `dot-claude-plugin/` becomes `.claude-plugin/` in a copied marketplace folder. Its marketplace manifest is renamed so neither the marketplace's folder nor this guide's repository can be added as a plugin marketplace by its folder path or as `owner/repo` ([Marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference#marketplace-file)). A plugin keeps its own `.claude-plugin/plugin.json`, because Claude Code doesn't discover a plugin here on its own: it doesn't scan a project's `.claude/plugins/` directory, and nothing here sits in a `.claude/skills/` folder ([Plugin loading reference](https://code.claude.com/docs/en/plugins/loading#plugins-shared-through-a-repository)).

Every executable example follows the guide's [safety contract](../CONTRIBUTING.md#adding-a-skill). Its header says what it does, when it runs, how to remove it, and whether it was tested in a Claude Code session at this edition's version. Review each file before you copy it into a project.

## Index

Each example is listed here, with the course page on its subject, its platforms and its test line.

- [`intermediate/01-first-skill/`](intermediate/01-first-skill/README.md): the `five-whys` skill and the unfinished `tdd` skill, on the subject of [Turn a repeated job into a skill](../courses/real-world/docs/intermediate/02-turn-a-repeated-job-into-a-skill.md). Any platform. Not yet tested in a session at this edition's version.
- [`intermediate/05-hooks/`](intermediate/05-hooks/README.md): three teaching hooks (protect-files, format-after-edit and desktop-notify) and the settings that register them, on the subject of [Hooks that fail closed](../courses/real-world/docs/intermediate/lab-hooks-fail-closed.md). macOS, Linux and WSL 2, with bash, jq and python3. Not yet tested in a session at this edition's version.
- [`intermediate/06-subagents/`](intermediate/06-subagents/README.md): the read-only `code-reviewer` subagent, on the subject of [Bring in a second reviewer](../courses/real-world/docs/intermediate/04-bring-in-a-second-reviewer.md). Any platform. Not yet tested in a session at this edition's version.
- [`intermediate/07-mcp/`](intermediate/07-mcp/README.md): Chrome DevTools MCP at project scope, pinned, with its data flows to Google and npm turned off, on the subject of [Connect an outside tool when it earns its place](../courses/real-world/docs/intermediate/05-connect-an-outside-tool.md). macOS, Linux and WSL 2, with Node.js and Chrome. Not yet tested in a session at this edition's version.
- [`advanced/06-share-your-setup/`](advanced/06-share-your-setup/README.md): the `team-tools` marketplace, its `team-kit` plugin (the `onboard` skill and the read-only `config-reviewer` subagent) and the settings that share it, on the subject of [Evaluate, trial and share a plugin](../courses/real-world/docs/intermediate/lab-evaluate-and-share-a-plugin.md). Any platform; its smoke test needs bash, jq and awk. Not yet tested in a session at this edition's version.
- [`advanced/electives/agent-teams/`](advanced/electives/agent-teams/README.md): the read-only `security-reviewer` and `test-reviewer` subagents, on the subject of [Choose how to split the work](../courses/real-world/docs/advanced/01-split-the-work.md). Any platform; its smoke test needs bash and awk. Not yet tested in a session at this edition's version.
