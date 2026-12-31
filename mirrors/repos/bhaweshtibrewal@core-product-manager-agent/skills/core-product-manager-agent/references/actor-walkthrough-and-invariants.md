# Actor walk-through and invariants

## The actor table (required in every spec)

List every kind of actor: each user role, each integration and each automated agent. Fill every cell. An empty cell
is a design hole.

| | Owner (person) | Owner's automation or agent | Invited user (person) | Invited user's integration (API) |
|---|---|---|---|---|
| Sees | | | | |
| May do | | | | |
| Cannot do, and is told how | | | | |
| Is recorded as | | | | |
| Costs (usage, and who pays) | | | | |

Rename the columns to fit your product. Add columns for admins, viewers or support staff.

### Example A (fictional): a shared workspace with agents

| Seat | What is true |
|---|---|
| Owner | Adds a file. It is private by default. Can share it with the workspace. |
| Owner's agent | Gets only the passages relevant to its current task, marked as data from another party. |
| Invited user | Sees only shared files, never private ones, not even as a count. |
| Invited user's integration | Can search, fetch and list shared files under the same rules, enforced in the database. |
| Cost | File reads count toward the owner's usage. A person opening a file is never refused. |

### Example B (fictional): a plain SaaS with admin, member, viewer and API key

Feature: export a project's tasks as CSV.

| | Admin | Member | Viewer | API key |
|---|---|---|---|---|
| Sees | Export button on every project | Export button on projects they belong to | No button | `GET /projects/:id/export` |
| May do | Export any project | Export their own projects | Nothing | Export projects the key's scope names |
| Cannot do, and is told how | n/a | Export others' projects: 404, "Project not found" | Export: button hidden, the route answers 403 | Out-of-scope project: 403 with the missing scope named |
| Is recorded as | `export.created` by the admin | `export.created` by the member | n/a | `export.created` by the key's name and its owner |
| Costs | Free | Free | n/a | Counts toward the API rate limit |

## Invariants check

Invariants are rules that must never break. Write your product's list once and tick it in every spec. A starter set:

- [ ] **Private stays private.** Private data never reaches another tenant, as content, as a count or in an error
      message.
- [ ] **Access control is enforced in the data layer,** not only in the interface. New tables get access rules on
      day one.
- [ ] **Who pays is clear.** Usage is charged to the right account. Waiting time and failed work are not charged
      unless the pricing says so.
- [ ] **Permissions are explicit.** What an automated actor may do on its own comes from a setting its owner chose.
- [ ] *(Optional: only where two organisations share a space.)* Actions that cannot be undone follow the stricter of
      the two parties' rules.
- [ ] **Every action is recorded** with who did it and who allowed it.
- [ ] **Secrets are stored hashed** and shown once.
- [ ] *(Optional: only where agents or bots act.)* **Automated messages never trigger other automation by accident.** System lines do not wake agents or
      bots, and user-written names inside them are quoted safely.
- [ ] **Protected files or modules** change only in their own reviewed change, from a written spec.

Tick each, or write "not relevant, because ...".

## Non-goals that protect honesty

Write down what the product cannot catch or enforce, for example actions an external tool takes inside its own
environment. Never promise those away in specs, docs or copy.
