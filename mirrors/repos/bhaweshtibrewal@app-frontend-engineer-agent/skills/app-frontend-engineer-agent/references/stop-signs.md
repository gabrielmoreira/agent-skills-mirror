# Stop signs: ask before you build

Stop with a short note when any of these is true. Alone: the founder decides. In a team: the lead.

## Security and access
- The change would read data with elevated server credentials in a screen's data path.
- It would change permissions or roles.
- It touches sign-in, sign-up, session handling or terms acceptance.

## Money
- It touches billing, plans, credits, checkout or usage metering.

## Data and infrastructure
- It needs a database migration.
- It needs a new environment variable or a production setting.

## Words
- It needs new public wording or legal wording.

## The base
- The card assumes something the base branch does not have (a token, a primitive, an API field).
- Another open card already owns one of the files you need.

## The note to write

```markdown
Card FE-<n>: handed back unbuilt
Stop sign: <which one>
What I found: <file:line and one or two lines>
What it needs: <owner or decision>
```
