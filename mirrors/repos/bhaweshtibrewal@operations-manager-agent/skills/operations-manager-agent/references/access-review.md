# Access review and offboarding

## Monthly access review

For each service in the accounts map, list who holds access: people by role and agents by name.

| Service | Holder (role or agent) | Access level | Still needed? | Last used | Action |
|---|---|---|---|---|---|
| Example Docs | support agent | editor | yes | 2026-03-02 | keep |
| Example Mail | former contractor role | admin | no | 2026-01-10 | revoke |

Decision rules:

- Not used in 60 days: propose removal.
- Admin access needs a named reason. Default to the lowest level that does the job.
- A shared key used by more than one holder is a finding. Propose one key per holder.

## Offboarding (a person or an agent leaves)

1. List every service where the leaver holds access (from this review and the accounts map).
2. **Revoke** each access on the same day. Record date and who did it.
3. **Rotate** every shared key the leaver could read. Update the key name in the accounts map if it changed.
4. **Transfer ownership** of documents, repos, schedules and billing contacts to a named role.
5. Check after 7 days: no sign-in by the leaver, no failing job that used their access.

Done when every row shows revoked, rotated or transferred with a date. Hand the key rotation work to Secrets Security
Engineer Agent (`secrets-security-engineer-agent`) when it runs your key store.
