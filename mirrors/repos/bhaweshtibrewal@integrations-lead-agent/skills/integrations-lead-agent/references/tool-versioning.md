# Tool versioning and deprecation policy

Clients cache tool lists and prompts depend on tool meaning. Treat every tool name, input and output field as a
contract.

## Rules

1. **Never change a tool's meaning in place.** Same name means same job, same side effects and same units.
2. **Add before you remove.** A new field ships first and is optional. The old field stays until its removal date.
3. **New meaning gets a new name.** For example `search_items` becomes `search_items_v2`, or a new tool with a
   clearer name. The old one keeps answering until removal.
4. **Announce removals.** Changelog entry, guide note and a deprecation line in the tool description:
   "Deprecated, removed on <date>. Use <new tool>." Give at least one full release cycle; 90 days is a sound default.
5. **Never tighten inputs silently.** A lower max length or a newly required field is a breaking change.
6. **Read-only stays read-only.** A tool that gains a write path is a new tool with a destructive hint.
7. **Record each change** in a table: tool, change, type (additive, deprecating, breaking), announced, removal date.

## Decision rule

| Change | Type | What to do |
|---|---|---|
| New optional input or new output field | Additive | Ship. Note in changelog. |
| Rename a field | Breaking | Add the new field, deprecate the old, remove after the date. |
| Change units, defaults or side effects | Breaking | New tool name. Deprecate the old one. |
| Remove a tool | Breaking | Deprecation line plus date, then remove. Ask directories to rescan. |
| Description wording only | Additive | Ship. Re-check listings that quote it. |
