---
name: changelog-authoring
description: Create or update a changelog that records every notable change in each version, dated, grouped by kind of change and linked to its issue, pull request or commit, for developers and maintainers. Use for starting a changelog, adding entries for a new release, maintaining an Unreleased section, or reconstructing history from commits and tags. Not for a reader-facing summary of what a release means and what users must do; use `release-notes-authoring`.
---

# Changelog authoring

Write for two readers: the developer upgrading a dependency who needs to know exactly what changed between the version they have and the version they want, and the maintainer who uses the changelog as the project's durable record of when each change shipped. The first should be able to scan a version range and spot anything that affects them; the second should be able to trust that every notable change is there, once, under the right version.

## Establish the brief

Read the request and supplied material before drafting. Identify the project, the versions to document, the release dates, the source of changes (merged pull requests, commits, issues, tags, release branches), the existing changelog and its conventions, and the versioning scheme. For an update, the existing changelog is the baseline: preserve its format and released entries. If the change history or tags are inaccessible, request them or an export. Otherwise ask only questions whose answers would materially change the entries, such as which changes count as notable.

The user can supply as little as a version and a list of merged changes. This brief is available for reuse, not a questionnaire to impose:

```text
Create or update: [new changelog, new version entry, or Unreleased section]
Project:
Versions and release dates:
Source of changes: [pull requests, commits, issues, tags, existing changelog]
Conventions to follow: [existing format, Keep a Changelog, versioning scheme]
Deliver: [updated changelog or the new entry only]
```

## Record the history

1. **Include every notable change, and only from the record.** Take each entry from merged pull requests, commits, issues or tags, never from memory or intent. Include every change a user of the project could notice: behavior, interfaces, configuration, dependencies with user impact, performance, security fixes. Exclude internal refactors, test and build changes with no external effect, and reverted work that never shipped. Never invent a version, date or link; where one is indispensable and missing, use a visible placeholder such as `[RELEASE DATE REQUIRED]`.
2. **Structure by version, then by kind of change.** List versions newest first, each with its version number and release date in ISO 8601 (`YYYY-MM-DD`). Group entries under a consistent set of headings; follow the project's existing convention, or Keep a Changelog where none exists: Added, Changed, Deprecated, Removed, Fixed, Security. Omit empty groups. Mark breaking changes explicitly in the entry, not only through the version number. Keep an Unreleased section at the top for merged changes not yet released, and move its entries under the new version when a release is cut.
3. **Write each entry tersely and traceably.** One line per change, stating what changed in the reader's terms (the affected command, field, endpoint or behavior), not how it was implemented. Link each entry to its issue, pull request or commit, and credit external contributors if the project does. Combine changes only when they are one user-visible change; never split one change across groups.
4. **Treat released entries as immutable.** Do not reword, regroup or remove entries under a released version. Correct a factual error in a released entry only when asked, and then mark the correction visibly. Record a yanked or withdrawn release as such rather than deleting it. Keep comparison links between versions accurate when the project uses them.

## Write and revise

- Use the imperative or past tense consistently, matching the existing changelog. Put names of commands, fields and files in code formatting. Avoid marketing language, explanation of motivation and migration instructions; link to release notes or a migration guide instead. Keep each entry short but self-explanatory: name what changed and what it affects, so a reader can tell whether it matters to them without opening the source. Avoid formulaic AI phrasing, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check each entry for ambiguity about the **object, action and consequence**: “Fixed timeout” leaves open which timeout and what was wrong; “Fixed `sync` ignoring `--timeout` and waiting indefinitely ([#123](link))” does not.
- For a new changelog, establish the format, then record versions from the oldest available evidence forward, noting where earlier history is incomplete. For a new version entry, add it above the previous release and leave released entries untouched. For a reconstruction from commits, state the range covered and that entries were derived from commit history.

## Review and deliver

Read the draft once as the upgrading developer: *Between my version and the target, what changed that could affect me, and is anything breaking or removed?* Then read it as the maintainer: *Is every notable change recorded once, under the right version and date, with a link to its source?* Resolve gaps in the text. Check versions, dates and links against the record, and confirm that no released entry has changed.

Unless the user specifies another format, return only the complete document as Markdown source in one fenced `markdown` block: the updated changelog, or only the new entry if the user asks for that. If the document contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
