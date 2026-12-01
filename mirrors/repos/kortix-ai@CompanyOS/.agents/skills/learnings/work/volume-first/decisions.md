# Volume first — decisions

## 2026-11-30 (Marko)

- **Direction.** The workspace volume is canonical. Git moves to the
  background. Change requests leave the day-to-day path.
- **D1 Config write is a scope.** "It's a scope and you can give it to an
  agent or not, every agent; doesn't have to be the default." The folder is
  `/config`. Decided: no agent holds it by default; any agent or person can be
  given it.
- **D2 Approvals.** Marko unsure ("right now config changes are driven via
  CLI/API, right?"). Answer given: API routes commit to `main` directly; an
  agent editing files in its session pushes only its own branch, and that is
  where change requests come from. Technical call (mine, reported): a person
  approves only a grant escalation, one card in Review.
- **D3 History retention.** Marko unsure. Technical call (mine, reported):
  `config/` keeps every version forever (it is small); other files keep
  Platinum's current 7 days until a cost figure exists.
- **D4 Git sync.** "To be decided. But git moves to the background. We will
  decide how." "Two-way is default, I guess." Open: conflict rule, debounce,
  what happens to an existing GitHub link at cutover.

## Stopgap shipped

- #13386 (`645507ffbc`): the change request merge runs its check again when
  `main` moved during the merge, up to 3 attempts within 12 s. Before, the
  person got `409 CR_HEAD_MOVED` "moved after it was checked … Retry the
  merge."
