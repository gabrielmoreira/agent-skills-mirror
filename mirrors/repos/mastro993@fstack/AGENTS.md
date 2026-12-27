# fstack

## Skills and recipes

- A **skill** (`skills/<name>/SKILL.md`) does one specialized action. It may call other skills, never a recipe. It names a skill that agents can invoke, and loads one with `disable-model-invocation: true` from `../<name>/SKILL.md`.
- A **recipe** (`skills/chef/recipes/<name>.md`) coordinates skills and agents toward one goal. chef routes to it, and to the next one when the work needs it.
- What comes before or after a skill's action goes in the recipe.

Write both as a goal and a path, and nothing else:

- `**Goal:**`, one sentence. Then the path: short numbered steps, each naming the skill that does it. Then `**Reply:**`.
- A line stays only if deleting it changes what the agent does. No reasons, narration, examples of the obvious, or rule said twice.
- Exact commands and formats stay when the agent can't guess them.

## Packaging

The whole repository ships as the plugin, evals included, and the Claude app rejects a plugin with any path more than 12 folders deep. Eval fixtures keep source roots short (`src/shop/...`, not `src/main/kotlin/com/example/shop/...`) to stay inside that limit.

The Claude app also rejects a plugin that contains any symlink. An eval case that reuses another case's files (a `gh` stub, `lib.sh`, a fixture) commits its own copy instead of linking to it.

The Claude app loads every `SKILL.md` in the plugin as an fstack skill, so the only ones committed are `skills/<name>/SKILL.md` and `.claude/skills/<name>/SKILL.md`. An eval fixture that holds a sample skill commits it as `SKILL.fixture.md`, and the case's `place-files.sh` renames it to `SKILL.md` before anything else uses it.
