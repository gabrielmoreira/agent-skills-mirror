# Open Artifacts skill

The `open-artifacts` skill, prebuilt, for any agent that reads skills: slide decks, design canvases, whiteboards,
spreadsheets, data dashboards, docs, animated films and free HTML pages as folders of files that open in one local
page where you view, edit and comment: `/open-artifacts slides …`, `design …`, `whiteboard …`, `sheets …`, `data …`,
`docs …`, `motion …` or `page …`. It carries the local daemon and every type's editor in `vendor/`, and the agent
drives it from the command line. Needs Node.js 22.18+.

The source is [openartifactsai/open-artifacts](https://github.com/openartifactsai/open-artifacts); this repository is written by its
release workflow, one commit and one `vX.Y.Z` tag per release. Issues and changes go to the source repository.

## Install

With the [Skills CLI](https://github.com/vercel-labs/skills), for every agent it finds on this computer:

```bash
npx skills add openartifactsai/open-artifacts-skills -g
```

Leave out `-g` to install into the current project instead, or add `-a <agent>` to pick the agents. Then try
`/open-artifacts slides a 6-slide pitch for this repo` in a new session.

Without the Skills CLI, copy `skills/open-artifacts/` from a clone of this repository to your agent's skill folder.

## Upgrade

```bash
npx skills update
```

## Agent apps with their own plugin

Claude Code, Codex, Cursor, GitHub Copilot, Antigravity, Grok Build, ZCode, Devin, WorkBuddy, Kimi Work, MiniMax Code, Trae, DeepSeek Harness,
Pi, OMP, OpenCode and Hermes Agent have a plugin that carries the same skill and adds tools and hooks that bring page comments back into the session. Use the
plugin there: see the [quick start](https://github.com/openartifactsai/open-artifacts#quick-start). Doubao Work (豆包工作)
has one too, a ZIP to upload with a light skill that downloads the runtime the first time, and so does Grok Bot, a ZIP to give a Bot whose skill runs the
command line with npx. MiniMax Code's plugin
carries the skill without the runtime: its launcher runs the one on the computer, or downloads it the first time.

## License

See [LICENSE](LICENSE) and [NOTICE](NOTICE).
