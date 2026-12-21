# VAS 3.4 Memory

1. Keep approved rules in a local JSON file outside the project. Use the resolved project directory to distinguish projects with identical folder names.
2. Validate exported workflows against the existing schema and current catalog. Suggest up to five active rules and show the rule source and matching scope.
3. Preview and apply marked Markdown changes with a token bound to the destination and proposed bytes. Restore the previous file only when the applied content still matches.
4. Check rule selection, project isolation, private exports, symlink handling, stale previews, and byte-for-byte undo. Exercise the Workspace controls in browser preflight.

## Use Memory

Run these commands from your VAS checkout. Set `--project` to the project where you work. The default store is `~/.local/share/vas/memory.json`. Set `--store` to use another private file outside the project.

```sh
./vas memory signals --project ~/my-app
./vas memory add ui-fonts --project ~/my-app --task frontend-design --source team-review --text "Use system fonts."
./vas memory preview --project ~/my-app --workflow ~/Downloads/vas-workflow.json --target codex
./vas memory export --project ~/my-app --workflow ~/Downloads/vas-workflow.json --output ~/Downloads/vas-context.md
```

In My Workspace, choose **Export workflow** on a saved workflow. The resulting JSON contains the portable workflow and excludes the separately saved brief. **Open Memory context** opens the exported Markdown as selectable text for this session. The panel discards the text when closed.

Use the same rule ID for competing versions of the same instruction. Preview displays competing eligible text and requires a choice via `--select project:ui-fonts` or an exclusion via `--omit personal:ui-fonts`. This compares rule IDs and text. Review rules with different IDs for semantic conflicts. `--personal` sets a cross-project rule. `--expires YYYY-MM-DD` includes the expiry day. `disable` makes a rule ineligible.

```sh
./vas memory sync --project ~/my-app --task frontend-design --target codex
./vas memory sync --project ~/my-app --task frontend-design --target codex --apply PREVIEW_TOKEN
./vas memory undo --project ~/my-app --target codex
```

Claude uses `CLAUDE.md`, Codex uses `AGENTS.md`. Other targets use the Markdown export. File sync writes only between VAS markers, preserves surrounding bytes, and retains the latest backup for each target and project. Undo stops if the file has changed. Text entered as a rule may itself contain sensitive data. Review the selected rules before exporting or sharing them.

For a structured bundle, export with `--format json`. Run `memory import FILE --project PROJECT` to view the diff and token. Repeat with `--token TOKEN --approve RULE_ID` for each rule you intend to accept. Imports apply only to project rules.
