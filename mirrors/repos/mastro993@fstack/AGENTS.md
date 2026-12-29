# fstack

## Skills

- A **focused skill** (`skills/<name>/SKILL.md`) does one specialized action, plus the next one only when the user asked for it. What else comes before or after it goes in a workflow skill.
- A **workflow skill** takes a request to its end through other skills: `implement`, `implement-issues`, `optimize`, `perf-hunter`, and `ship`. Only the user starts one, with `disable-model-invocation: true`, except `implement`, `implement-issues`, and `ship`, which agents can start too.
- A skill refers to another one, its reference files and scripts included, as "the **<name>** skill", never by path.
- A step that needs another agent asks for a subagent, on the session's model unless the user names one.

Write each as a goal and a path, and nothing else:

- `**Goal:**`, one sentence. Then the path: short numbered steps, each naming the skill that does it. Then `**Reply:**`.
- A workflow skill, `shape`, and `shape-ux` say, right after the goal: "Before you start, copy every step into your todo tool."
- A line stays only if deleting it changes what the agent does. No reasons, narration, examples of the obvious, or rule said twice.
- Exact commands and formats stay when the agent can't guess them.

## Packaging

The whole repository ships as the plugin, evals included, and the Claude app rejects a plugin with any path more than 12 folders deep. Eval fixtures keep source roots short (`src/shop/...`, not `src/main/kotlin/com/example/shop/...`) to stay inside that limit.

The Claude app also rejects a plugin that contains any symlink. An eval case that reuses another case's files (a `gh` stub, `lib.sh`, a fixture) commits its own copy instead of linking to it.

The Claude app loads every `SKILL.md` in the plugin as an fstack skill, so the only ones committed are `skills/<name>/SKILL.md` and `.claude/skills/<name>/SKILL.md`. An eval fixture that holds a sample skill commits it as `SKILL.fixture.md`, and the case's `place-files.sh` renames it to `SKILL.md` before anything else uses it.
