# Agent host integration

Neuromancer uses Agent Skills instructions and project-owned records. Identify the active host from its environment and repository guidance before choosing installation paths, instruction files, or tool interfaces. A model name alone does not establish those capabilities.

## Project integration

| Host | Project skills | Project instructions |
| --- | --- | --- |
| Codex | `.agents/skills/` | Applicable `AGENTS.md` files |
| Claude Code | `.claude/skills/` | Applicable `CLAUDE.md` files and existing Claude rules |
| GitHub Copilot | `.github/skills/`; some surfaces also accept `.agents/skills/` or `.claude/skills/` | `.github/copilot-instructions.md` and other instruction files supported by that surface |
| Other hosts | Confirm supported Agent Skills locations | Discover the host's actual project instructions |

Use the host's documented behavior and the repository's existing setup. Preserve instruction scope and precedence, and merge only the guidance the adoption request authorizes. Do not create every host's configuration merely because it appears in this table. When several hosts are in scope, give each an appropriate pointer to the same authoritative contract, work records, and validation commands. Keep substantive governance in those shared records instead of copying it into separate host histories.

## Skill and tool availability

Confirm that the required skills and their references are discoverable in the installation being used. Use native skill loading when available. When the host permits file-based instruction loading, the installed `SKILL.md` and its required references can supply the instructions. Respect intentionally disabled skills, workspace trust, access restrictions, and tool permissions in either case.

Match actions to the tools actually available. Reading a skill does not supply shell access, a renderer, external credentials, or delegation. Record missing capabilities against the work they block. Use sequential execution for work that can safely proceed without delegation; preserve any required independent review.

## Resuming under another host

Read the existing feature record, decisions, approvals, and candidate-specific evidence. Revalidate changed inputs and continue ready work within the current authority and tool permissions. Preserve applicable progress and approval references, and record new results in the existing records.

## Host documentation

- [Codex skills](https://learn.chatgpt.com/docs/build-skills) and [project instructions](https://developers.openai.com/codex/guides/agents-md/)
- [Claude Code skills](https://code.claude.com/docs/en/skills) and [project memory](https://code.claude.com/docs/en/memory)
- [Copilot skills](https://docs.github.com/en/copilot/concepts/customizations/agent-skills) and [repository instructions](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions)
