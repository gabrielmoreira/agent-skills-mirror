---
name: kortix-workspace-files
description: "The workspace's files in /workspace: edit them in place and save with one `kortix config push`. Load before you change any workspace file (config, an agent, a skill, an App's source, a script, a document of the repository), before a save, when a save is refused or waits for a person, and when a file you expect is not there."
metadata:
  kortix-feature-flag: config_one_tree
---

<skill name="kortix-workspace-files">

<overview>
`/workspace` holds the workspace's files at their repository paths:
`kortix.yaml`, `agents/`, `skills/`, `apps/<slug>/`, scripts, documents. You
have exactly the files your agent may read. Edit them in place. Nothing is
saved until you run `kortix config push`.

These rules replace what other skills say about `kortix config pull <dir>`,
a checkout, a project folder, `/Project` and `/drives/project`. There is no
clone, branch or `git push` for these files.
</overview>

<steps>
1. Edit in `/workspace`. `kortix config status` lists your changes;
   `kortix config diff` shows them.
2. Changed `kortix.yaml` or a file it names? Run `kortix validate` until it
   exits 0. The running config changes only when you save.
3. Save: `kortix config push -m "<imperative summary>"`, with no folder. Then
   do what it prints:
   - `Saved version vc_…`: live. Say so; ask nobody to approve it.
   - Exit 3, `A person must merge change request #<n>`: nothing is saved yet.
     Tell the user why in one line and end the turn; the merge wakes you.
   - Exit 1 with `<path>.mine`: that file changed in the workspace too. Merge
     your `.mine` copy into `<path>`, delete the copy, push again.
   - A refusal names the files you may not write. `kortix drive access <path>`
     says who can give you access. `--only <path>` saves the others.
4. Undo a version: `kortix config revert <version>` (`kortix-system`,
   `<config>`).
</steps>

<rules>
- **You save; nothing saves for you.** An edit you do not push stays in this
  session, and no other session sees it. Push finished work before you end the
  turn. Leave unfinished work unsaved and say so.
- One push is one version: all of it lands, or none. It takes at most 500
  files and 25 MB. Past that it prints the folders. Split with
  `--only <file or folder>` (repeat it), and keep an agent and the skills or
  tools it names in one part.
- Never saved: what `.gitignore` names, `node_modules/`, `.git/`, `memory/`.
  Add build output (`dist/`, `.next/`) to `.gitignore` before you build.
- Put scratch files and downloads in `/tmp`: a new file in `/workspace` that
  `.gitignore` does not name is part of your next push.
- Files that others save arrive at the start of your next turn;
  `kortix config pull` brings them now. A file you edited is never replaced.
- A file you expect is missing? Your agent may not read it, or it is not there.
  Do not create it again under the same name: ask the user, or
  `kortix drive access <path>`.
- No files at all in `/workspace` yet: they are on their way. Run
  `kortix config pull`.
</rules>

<apps>
An App is `/workspace/apps/<slug>`. `kortix apps source <slug>` and
`kortix apps stage <slug>` both print that folder: edit, install and build
there.

`kortix apps deploy` sends the files as they are now, saved or not, and warns
when some are not saved. Push first, then deploy, so the next session has the
source of what is live. The deploy records the App's folder and its version. A
deploy over a newer version is refused: run `kortix config pull`, build again.
</apps>

<memory>
With `memory_v2` on, read and save workspace memory with `kortix memory` (the
`kortix-memory` skill, "Memory v2"), never by editing `memory/`. The command
decides your access, also where no `memory/` is mounted. The rest of this
section is for a workspace without it.

Workspace memory is `/workspace/memory/`, a shared Drive folder. A save there
is live at once; `kortix config push` leaves it out. No `memory/` there means
your agent has no access to it: tell the user, and save the fact nowhere else.
What belongs in it: `kortix-memory`.
</memory>

</skill>
