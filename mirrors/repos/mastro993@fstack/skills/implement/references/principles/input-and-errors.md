# Input and errors

- Parse outside input (a request, env, config, a file, a row) once, where it enters, into typed values. Pass those in; the code inside trusts them and doesn't check again.
- Business logic goes in functions that know nothing of the framework. The handler, command, or job around them parses, calls, and renders; request objects, ORM rows, and SDK responses stay there.
- When a wrong mock would ship a costly bug (payments, database locking, a file format another program reads), back it with one check against the real service. When you can't reach it, say what is unchecked.
- An error names what failed, the ids and values involved, and what was expected. It gets its own type or code when a caller treats it differently.
- Let a failure reach the code that can act on it, with the original as its cause. No catch that logs and carries on, or hides a failure behind a success reply, unless the contract defines that recovery, such as defaults for a missing optional file. A failure that a retry can't fix isn't sent back for one.
- Log through the project's logger, with ids, counts, and durations as structured fields, and leave no print or console call behind. Never log or print a secret, token, or personal data.
