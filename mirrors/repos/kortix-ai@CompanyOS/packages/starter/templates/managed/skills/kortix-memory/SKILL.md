---
name: kortix-memory
description: "Load to curate durable workspace knowledge in the shared workspace memory: the project folder's Memory/ or the repository memory/."
---

<skill name="kortix-memory">

<overview>
Workspace memory is curated, team-shared Markdown about the workspace's purpose,
connections, conventions and decisions. Use the file tools, not the retired
`memory` tool. Load `kortix-drives` before reading or saving memory: its
`<memory>` routing table owns placement and privacy. Personal or private-channel
facts never become workspace memory merely because their folder is unavailable.

Read the routed index at task start, then relevant sub-files.
</overview>

<where>
`/drives/README.md` decides where workspace memory is. It is written when the
session starts; the `## Memory` list of a turn is current, so when that list
says the project folder is not mounted, the second row holds:

| `/drives/README.md` | Workspace memory | Read | Write |
| --- | --- | --- | --- |
| lists the workspace's project folder (`/Project`, mounted at `/drives/project`) | its `Memory/` folder: `/drives/project/Memory/MEMORY.md` and its sub-files | `cat` through the mount | the file tools, in place: a save is live for every reader, with no change request |
| says (or a turn's `## Memory` list says) the workspace's memory is in a project folder this session does not mount | out of reach in this session | not here: tell the user | not here: tell the user |
| lists no project folder and does not say it is unmounted, and no turn says so either | the repository's `memory/` folder | `kortix files cat memory/MEMORY.md`, without a clone | a change request (`<writing>` step 5) |

- With a project folder, mounted or not, never read or write the
  repository's `memory/` for memory: it is no longer the copy people and
  agents read.
- A read-only project folder mount means you may read workspace memory but
  not change it. Tell the user; never save the fact somewhere else.
- The project folder exists but has no `Memory/` yet: workspace memory is
  empty. Create `Memory/MEMORY.md` with your first fact.
- Use the workspace's existing path when the repository has an older layout.
</where>

<when-to-load>
Curate a durable fact, correct stale knowledge, reorganize the index, or run
a curator pass. Session state and facts already documented elsewhere do not belong here.
</when-to-load>

<file-layout>
A new workspace has `MEMORY.md` only. The usual sub-files, in either place:

```
Memory/ (or memory/)
├── MEMORY.md           Index. `view` this first. One line per sub-file.
├── overview.md         What this project IS — purpose, shape, stakeholders.
├── connections.md      Third parties, MCP servers, channels, and connectors.
├── conventions.md      Coding patterns, naming, do / don't, style decisions.
└── decisions.md        Architectural and business decisions worth not re-debating.
```

Use the index and topic-file format in `kortix-drives` → `<memory>`.
Create a topic page only when its depth warrants it; a one-line fact may stay
in the index. Keep `MEMORY.md` synchronized with additions and removals.
</file-layout>

<rubric>

### What to remember (KEEP)

- **The workspace's purpose** — what we're building, for whom, and the
  one-sentence pitch.
- **Architecture-level decisions** — why we use X over Y, which
  service owns what, the data flow.
- **Connection details** — which third parties / MCP servers /
  channels are wired, what credentials they need, how they're scoped.
- **Conventions** — naming, code style, branching, review norms — the
  stuff that's *de facto* across the codebase but not stated.
- **Workarounds and quirks** — known env issues, ordering constraints,
  flaky dependencies, gotchas that bit us once.
- **Ops runbooks** — how to deploy, how to roll back, how to debug the
  thing that breaks every quarter.
- **Glossary** — domain terms specific to this workspace that an
  outsider wouldn't know.
- **People & ownership** *(optional)* — who owns which surface, how to
  reach them, what they care about.

### What NOT to remember (DROP)

- One user's personal preferences — those are not workspace memory. They
  go in that user's own memory, `/drives/me/Memory` (the
  `kortix-user-memory` skill).
- Facts derivable from the repo layout, file names, or `git log`.
- One-off task state that won't matter next week.
- Anything that's already in `kortix.yaml`, `AGENTS.md`, or a SKILL.md.
- Secrets, tokens, API keys, PII — those live in the Kortix Secrets
  Manager, never in memory files.
- Speculation about future plans. Memory describes what *is*, not
  what might be.

### Style for entries

- **Plain prose** with short sentences.
- **State facts, not narratives** — "The web app talks to Supabase
  Postgres for auth" beats "We decided to use Supabase…".
- **Cite file paths** when the fact maps to code: `path/file.ts:120`.
- **Date hard-to-verify facts** in `YYYY-MM-DD` so readers can judge
  staleness.
- **Prefer editing existing entries** over piling new ones on. A
  bloated file is worse than a tight one.

</rubric>

<writing>
1. Read the routed index and list its folder.
2. Edit the existing topic file; create a kebab-case file only for a distinct topic.
3. Keep entries factual and short. Delete wrong entries.
4. Update `MEMORY.md` after adding, renaming or deleting a file.
5. In the project folder, save the file and you are done: there is no change
   request. In the repository, load `kortix-system` and follow
   `<change-requests>` in a workspace clone. Never push directly to the default
   branch or merge your own CR without the required user request and permission.
</writing>

<curator>

A new workspace has no scheduled memory curator. To add one, add an agent
(for example `agents/memory-curator.md`) and a cron trigger in
`kortix.yaml` that runs it. The `kortix-harness-refinement` skill
describes the full reflection protocol; memory curation is one of its
passes. On each run the curator:

1. Loads this skill.
2. Surveys recent workspace activity (git log since last run, recent
   merged CRs, session digests via `kortix sessions digest`).
3. Decides what's worth keeping per the **rubric** above.
4. CRUDs workspace memory accordingly (`<where>`).
5. In the repository: opens one `memory: …` CR with the edits and does not
   merge it. In the project folder: the saves are the change.
6. Leaves memory untouched when nothing is worth changing.

Kortix manages this skill: an edit to it is replaced on the next update.
To change *what gets remembered*, write the workspace's own rules into the
curator's prompt. A merged CR takes effect on the next run.

</curator>

<gotchas>
Keep the index a table of contents, not a dump. Use small Markdown topic files,
not generated databases. Load `kortix-system` → `<credentials>` for secrets;
never store credentials or PII in shared memory.
</gotchas>

</skill>
