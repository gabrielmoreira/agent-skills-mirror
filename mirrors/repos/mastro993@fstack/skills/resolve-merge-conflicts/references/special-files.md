# Special files

Handle and stage each. Content conflicts that remain go back to step 3.

- **Lockfiles and generated files** (lockfiles, codegen output, snapshots): never merge them. Resolve their inputs first, check out the base's version (`git checkout origin/<base> -- <file>`), and regenerate with the project's tool (`npm install`, `pnpm install`, `cargo update -p <crate>`, `uv lock`, the codegen or snapshot-update command). A regenerated snapshot should change only where an input changed.
- **Binary files**: take the landing side's version. When the other side's change to the file is part of its intent, ask the user which to keep.
- **Modify/delete** (`UD` / `DU` in `git status --short`): find out why the file went, from the deleting commit's PR. If its code moved or was split, carry the change to the new location and `git rm` the old path. If the feature was removed on purpose, drop the change and report it.
- **Renames**: check that the other side's change arrived at the new path. When git missed the rename, handle it as a modify/delete.
