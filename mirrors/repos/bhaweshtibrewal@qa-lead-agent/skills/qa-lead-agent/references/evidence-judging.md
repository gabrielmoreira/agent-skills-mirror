# Judging evidence

## An evidence line
Each line carries:
- the step number;
- the ids involved;
- a UTC timestamp;
- the result.

It never carries a key, password, cookie, token, private link or one-time code.

## The checks
1. **Right code.** The record names the deployment and its commit. The source diff between that commit and the reviewed
   branch is empty. If not, the proof is for different code.
2. **Every clause shown.** Map each "done when" clause to at least one evidence line. Any clause with none makes the
   feature PARTIAL.
3. **Evidence anyone can verify.** Ids can be looked up. Screens are named and saved. Timestamps line up with the
   run window.
4. **Cleanup proven.** A query or screen shows the created data is gone and the kept data is unchanged.
5. **No side effects.** No email to a real person, no charge, no change to data outside the plan.

## Verdicts
- **VERIFIED:** every clause shown on production, right code, cleanup proven.
- **VERIFIED ON STAGING:** the same, on staging. Not on the ready-to-mark list.
- **PARTIAL:** name each clause without evidence and what would show it.
- **FAILED:** name the step, the expected result and the actual result.

## Findings format (most serious first)

```markdown
1. <Blocker | Major | Minor, see severity-and-risk.md> Step <n>: <what was expected> / <what happened>. Evidence: <line or shot>. Owner: <area>.
```
