---
name: release-notes
description: "Generates release notes from a plain-text list of commit subjects, organized by commit type (features, fixes), suitable when a user asks for a changelog or release notes from commit messages."
---

# Release Notes from Commits

**When to use this skill:** A user has a `commits.txt` file with commit subjects and wants release notes or a changelog in markdown format.

**When not to use this skill:** The user is writing or editing a commit message, summarizing a single pull request, or editing an existing CHANGELOG file.

## Inputs

Look for or ask the user for:
- A file named `commits.txt` in the working directory
- Each line contains one commit subject starting with a conventional prefix: `feat:`, `fix:`, `docs:`, `chore:`, or similar
- Lines may have leading/trailing whitespace; trim them
- Empty lines are ignored and not counted

## Steps

1. Read `commits.txt` and parse each non-empty line (trimmed)
2. Group commits by prefix: extract the part before the colon
3. For each group:
   - `feat:` commits → Features section
   - `fix:` commits → Fixes section
   - Skip `docs:` and `chore:` commits
4. For each commit in a section, remove the prefix and colon, trim, and capitalize the first letter
5. Write `RELEASE_NOTES.md` beside `commits.txt` with this structure:
   ```
   # Release notes
   
   ## Features
   - <capitalized feature 1>
   - <capitalized feature 2>
   
   ## Fixes
   - <capitalized fix 1>
   - <capitalized fix 2>
   
   Generated from 4 commits
   ```
6. Only include sections that have at least one commit; omit empty sections
7. Count only non-empty lines in `commits.txt` for the final "Generated from N commits" line

## Example

**Input (`commits.txt`):**
```
feat: add dark mode toggle
fix: resolve memory leak in cache
feat: improve performance of search
chore: update dependencies
```

**Output (`RELEASE_NOTES.md`):**
```
# Release notes

## Features
- Add dark mode toggle
- Improve performance of search

## Fixes
- Resolve memory leak in cache

Generated from 4 commits
```

## Handling edge cases

- If `commits.txt` is missing or empty, tell the user there are no commits to generate notes from
- If no commits match feature/fix types, omit those sections but include the generated line
- If a line has no colon, skip it or ask the user to clarify its prefix
