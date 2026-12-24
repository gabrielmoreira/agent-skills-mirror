# When the text is AGENTS.md or CLAUDE.md

The file loads in every session, so a line earns its place by mattering to most tasks.

## What usually earns a line

- A command with a twist: "`make test` needs `make db` running first."
- A convention no config enforces.
- A trap, or the reason something looks wrong but isn't: "`plugins/` has a circular import on purpose, because the loader needs both sides."
- How much testing is expected.

A rule for one folder goes in that folder's own file.

## Which file loads

- Some apps read AGENTS.md only when the working directory and the folders above it hold no CLAUDE.md or CLAUDE.local.md. A repo with both files needs the line `@AGENTS.md` in CLAUDE.md. In such a repo a subfolder's AGENTS.md goes unread too, so it needs its own CLAUDE.md with the same line.
- Imports load in full, so splitting a file by import saves no context.

## An existing file

Where the app has it, `/doctor prompt-audit` reports outdated and conflicting instructions. It is for the user to run, so mention it in your reply.
