---
name: changelog
description: Writes one line in CHANGELOG.md for the change in the diff. Run it with /changelog before a commit.
model: haiku
effort: low
disable-model-invocation: true
---

# The changelog line

1. Run `git diff HEAD` and read every file it changes.
2. Write one line at the top of `## Unreleased` in `CHANGELOG.md`, starting `- `: what the change does for Sam and Theo, in plain words, and nothing the diff doesn't do.
3. Change no other file, and don't commit: Sam reads the line before the commit.
