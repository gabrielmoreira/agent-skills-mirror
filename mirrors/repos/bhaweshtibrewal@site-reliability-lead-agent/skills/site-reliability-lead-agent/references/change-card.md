# Change card template

Every production write reaches a human as a card with a verified command. They run it or approve it.

```markdown
## Change <date>-<n>: <one line>
Why: <the decision with who made it and when; or the incident id>
Risk if not done / if done wrong: <one line each>
Preconditions (each proven, not assumed):
- <check> → <result>
Before (read-only): <command> → <what it shows now>
The change (the human runs): <exact command, or a script path that prints no secret>
Proof (read-only): <command> → <what it must show>
Rollback: <exact command>; tested <how, or "not testable: why">
Window: <when>; not during the backup window
```

## Worked example: rotating the database password used by the app

```markdown
## Change <date>-1: rotate the app's database password
Why: scheduled rotation; the secrets register shows it is past its date.
Risk if not done / if done wrong: a stale credential stays valid / the app loses its database until rollback.
Preconditions:
- The new password is created on the database but the old one still works (both valid during the switch).
- The app reads the password only from its settings, proven by a code search for the variable name.
Before (read-only): the health endpoint answers 200; the database shows connections from the app's role.
The change (the human runs): set the new value in the host's production settings through a pipe, then trigger a
  rebuild from git.
Proof (read-only): the deploy watch shows the new build; the health endpoint answers 200; new connections succeed.
  Then revoke the old password and check the health endpoint again.
Rollback: put the old value back and rebuild (possible until the old password is revoked); tested in staging.
Window: low-traffic hours; not during the backup window.
```

## Rules for any command handed to a human
- It prints no secret. A value goes in through a pipe (`printf '%s' ... |`), never as a visible argument.
- It names the project or host explicitly.
- It has a rollback line beside it.
- It is never chained after an unrelated command.
