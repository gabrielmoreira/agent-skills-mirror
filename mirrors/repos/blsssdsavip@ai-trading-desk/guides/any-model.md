# One desk, any model

The desk is files and rules. The model is the worker. Swap the worker, keep the desk.

| | Grok Bot | Claude Code | Codex | Gemini CLI |
|---|---|---|---|---|
| Where it runs | Its own cloud computer | Your machine | Your machine or cloud | Your machine |
| Browser for exchange screens | Built in, you log in with Take control | Through a browser MCP | Through a browser MCP | Through a browser MCP |
| Market data | Web, or the APIs it calls from its shell | [MCP servers](../tools/README.md#mcp-servers-and-clis) | MCP servers | MCP servers |
| Skills | Paste a prompt | `SKILL.md` in `.claude/skills/` | `SKILL.md` in `.codex/skills/` (or `AGENTS.md`) | `GEMINI.md` |
| Start here | [GROKBOT.md](../GROKBOT.md) | [AGENTS.md](../AGENTS.md) | [AGENTS.md](../AGENTS.md) | [GEMINI.md](../GEMINI.md) |
| Runs while you sleep | Routines | Cron or a server | Cloud tasks | Cron |

## Using the prompts outside Grok Bot

The [prompts](../prompts/README.md) say "Grok Bot" and `/workspace`. In another agent:

1. Replace "Grok Bot" with the name of your agent. Replace `/workspace` with a folder on your machine.
2. Where a prompt says "open the page in your browser", give your agent a browser tool or paste a screenshot.
3. Keep every rule that limits money. Those lines are the point.

## The skill

[`skills/trading-desk/SKILL.md`](../skills/trading-desk/SKILL.md) packs the desk rules for Claude Code and Codex. Copy the folder into your skills directory. It refuses orders without a stop, checks the daily limit and logs every decision.

[← Guides](README.md)
