# Handoff

1. Draft the spec in the format of [formats.md](formats.md#spec): the catalog with a tier for every component, every opportunity with its call sites, and the slices in order with their checks and dependencies. Its Docs section holds the exact text of `DESIGN.md` or of each approved change to it, each approved token change, and what to change in every page under `docs/` the work makes wrong.
2. File it with the create-issues skill, and wait for the yes it asks for. The contract is the spec; its slices are a proposed split, in build order (tokens, atoms, molecules, organisms). [formats.md](formats.md#sub-issue) says what each sub-issue adds.
3. Ask whether to start building now. On yes, start a new session with the harness's own means; without one, give the user a prompt to paste. The prompt names the issues, or the plan file, and says:
   - build them with the implement-issues skill, or the implement skill when there is only one;
   - write the module README from the spec's outline in the first slice, and add each component to its catalog as it lands;
   - ask before adding any dependency, or before changing `DESIGN.md` or the tokens beyond what the spec approved.
