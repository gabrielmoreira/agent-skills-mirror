# Worked example: Company A's delete project flow

Invented company, invented strings. Company A makes a project tracker in English and French.

## The ask

"Write the words for deleting a project: the button, the confirmation, the success message and the error. Check our
English and French files before release."

## Code first

`deleteProject()` removes the project and its tasks at once. Files stay in storage for 30 days and can be restored by
support. Only admins see the button.

## Words

| Location | State | New words |
|---|---|---|
| Icon button (accessible name) | admin, project open | Delete project |
| Dialog title | confirm | Delete "{projectName}"? |
| Dialog body | confirm | This deletes the project and its {count, plural, one {# task} other {# tasks}} now. Files can be restored by support for 30 days. |
| Confirm button | confirm | Delete project |
| Cancel button | confirm | Keep project |
| Success (live region, polite) | done | "{projectName}" deleted. |
| Error | network fails | We could not confirm that "{projectName}" was deleted. Check your connection and reload the page. |

Why "Delete project" on the button and not "Yes": the button names the verb and the object so it makes sense alone.

## Lint before release

```
python3 scripts/string_lint.py en.json --compare fr.json --max 120 --glossary glossary.csv
en.json | project.delete.error | stock phrase: 'please try again later'
fr.json | project.delete.body | placeholders differ: base ['count'] vs []
fr.json | project.delete.success | missing in this locale
150 strings, 1 locale(s) compared, 3 problems
```

The old error used a stock phrase; replaced by the line above. The French body had dropped the plural; sent back to
translation with a note. The missing success key was added.

## Hand-back

- The word sheet with the proof in code for each line.
- To `ui-engineer-agent`: the strings, the live region and the accessible name.
- To `localization-engineer-agent`: the two French fixes and translator notes.
