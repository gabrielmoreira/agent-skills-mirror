# fstack

## Skills and workflows

fstack holds two kinds of document, and every change keeps each one its own kind.

- A **skill** (`skills/<name>/SKILL.md`) is one specialized action. It guides that action alone, not what comes before or after it: pr-open writes and publishes a pull request, and the cleanup, review, and verify before it and the babysitting after it belong to the workflow that calls pr-open.
- A **workflow** is orchestration toward a goal, such as fixing a bug or building a feature. Each workflow is a chef recipe, `skills/chef/recipes/<name>.md`; chef routes a task to its workflow.

Who calls whom:

- A skill may call other skills by name, loading each from `../<name>/SKILL.md`. Its calls stay on skills: it never calls a workflow or reads a file under `skills/chef/recipes/`.
- A workflow calls skills only, loading each from `../../<name>/SKILL.md`, and hands each step to the skill that owns it without copying that skill's steps. When the goal needs another workflow next, the workflow ends at its result and chef routes the next one.
- When a workflow needs more from a skill, change the skill only when the change stays inside that skill's action. Anything before or after the action is a step in the workflow.

## Packaging

The whole repository ships as the plugin, evals included, and the Claude app rejects a plugin with any path more than 12 folders deep. Eval fixtures keep source roots short (`src/shop/...`, not `src/main/kotlin/com/example/shop/...`) to stay inside that limit.

The Claude app also rejects a plugin that contains any symlink. An eval case that reuses another case's files (a `gh` stub, `lib.sh`, a fixture) commits its own copy instead of linking to it.

The Claude app loads every `SKILL.md` in the plugin as an fstack skill, so the only ones committed are `skills/<name>/SKILL.md` and `.claude/skills/<name>/SKILL.md`. An eval fixture that holds a sample skill commits it as `SKILL.fixture.md`, and the case's `place-files.sh` renames it to `SKILL.md` before anything else uses it.
