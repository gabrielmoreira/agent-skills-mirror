# fstack

## Skills and workflows

fstack holds two kinds of document, and every change keeps each one its own kind.

- A **skill** (`skills/<name>/SKILL.md`) is one specialized action. It guides that action alone, not what comes before or after it: pr-open guides opening a pull request, and the cleanup, review, and verify that come before belong to the workflow that calls pr-open.
- A **workflow** is orchestration toward a goal, such as fixing a bug or building a feature. Each workflow is a chef recipe, `skills/chef/recipes/<name>.md`; chef routes a task to its workflow.

Who calls whom:

- A skill may call other skills by name, loading each from `../<name>/SKILL.md`. Its calls stay on skills: it never calls a workflow or reads a file under `skills/chef/recipes/`.
- A workflow calls skills only, loading each from `../../<name>/SKILL.md`, and hands each step to the skill that owns it without copying that skill's steps. When the goal needs another workflow next, the workflow ends at its result and chef routes the next one.
- When a workflow needs more from a skill, change the skill only when the change stays inside that skill's action. Anything before or after the action is a step in the workflow.
