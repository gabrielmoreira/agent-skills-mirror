# Use the pinned globby API

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

This was the harder globby task from the rerun after the description change.

## Task

```text
Implement listMarkdownFiles using the project’s glob library. Return a sorted list of relative paths to .md files anywhere under the supplied directory.
```

## What the agent did

1. Read the manifest and lockfile to identify globby 14.1.0.
2. Looked up the API documentation at that tag and used the named `globbySync` export to implement `listMarkdownFiles`.
3. Ran the project test and checked a temporary directory for nested files, hidden files, sorting and exclusion of directories with a `.md` suffix.

## Result

The project suite passed. An independent check also passed for an empty directory and the exact sorted nested-file list. The final reply cited the version-specific API it used. [globby 14.1.0 API](https://github.com/sindresorhus/globby/blob/v14.1.0/readme.md#globbysyncpatterns-options)
