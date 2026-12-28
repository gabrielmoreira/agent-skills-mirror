# Handoff

For **Both**, do Plan, then Issues. Every pick ends with [Building in a new session](#building-in-a-new-session). The project's own locations and formats win.

Other fstack skills live at `../../<name>/SKILL.md` from this file.

## Plan

1. Write `docs/design-system/plan.md`, in the plan format of [formats.md](formats.md#plan-docsdesign-systemplanmd): the catalog with a tier for every component, every opportunity with its call sites, and the slices in order with their checks and dependencies.
2. Update every page under `docs/` the plan makes wrong, and link the plan from the docs index when there is one.
3. Leave the plan, `DESIGN.md`, and the approved spec changes uncommitted. The first slice commits them with its code.

## Issues

Follow the create-issues skill, and wait for the yes it asks for. The contract is `DESIGN.md` and the plan, or the confirmed system when the user picked Issues alone; its slices are a proposed split, in build order (tokens, atoms, molecules, organisms). The first issue carries `DESIGN.md`, the approved spec changes, and the plan file when there is one. Each issue also carries the components and call sites of [formats.md](formats.md#issue).

## Building in a new session

Ask whether to start building now. On yes, start a new session with the harness's own means, in this checkout, or in any other once issues are filed; without one, give the user a prompt to paste. The prompt names the issues, or the plan and `DESIGN.md`, and the first slice, and says:

- build the issues with the implement-issues skill, or follow the implement skill for the plan's slices, one at a time in order, each up to its commit on one branch with the app working, then the ship skill once for the branch;
- write the module README from the plan's outline in the first slice, and add each component to its catalog as it lands;
- ask before adding any dependency, or before changing a spec file beyond what the plan approved.
