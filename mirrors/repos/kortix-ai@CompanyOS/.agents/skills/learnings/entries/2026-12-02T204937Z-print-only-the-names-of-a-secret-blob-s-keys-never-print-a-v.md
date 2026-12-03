---
recorded: 2026-12-02T20:49:37Z
incident_date: 2026-12-02
---
# Print only the names of a secret blob's keys; never print a value picked by a substring filter

**Rule:** When a script reads an env blob (`kortix-<env>-env` in Secrets Manager, `dotenvx get`), print key names only. To find a setting, filter on names and print `(value hidden)`. Print a value only for a key you named exactly and know is not secret, such as a URL or a region. A substring filter such as `MAIL` or `KEY` matches secrets you did not mean to select.

**Trigger surface:** Reading a secret blob or a `.env*` file from a shell or agent session to look up one setting: a region, a sender address, a URL.

**Incident:** 2026-12-02, near miss, no outside exposure. During the Frankfurt move, an agent looked up the email sender settings with a filter on key names that contain `MAIL`. The command printed the full values of two secrets, the AgentMail API key and the Supabase auth email hook secret, into the agent's session log. Both are scheduled for rotation.

**Enforcement:** none yet: no gate reads a session log. The enforcer to build is a shared read helper that prints key names and redacts values by default.
