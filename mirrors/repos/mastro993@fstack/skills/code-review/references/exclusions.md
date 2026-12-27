# Exclusions

Drop a candidate at the first rule that matches. A standards smell (`problem` starts `Possible`) skips rules 3 and 5 and the inclusion bar.

1. **Pre-existing**: already there at base, and the change neither introduced it nor made it reachable. The first caller that passes a bad input to old code did introduce it.
2. **Correct after all**: a guard upstream, a type or schema that rules the input out, callers that never pass it, a test that pins the behavior as intended.
3. **Nitpick**: style, naming, formatting, structure, or taste.
4. **Tooling**: anything the repo's configured linter, formatter, or type checker reports.
5. **Generic quality**: test coverage, docs, refactoring, generic security hygiene, unless a rules file requires it; then quote the rule.
6. **Silenced**: a lint-ignore, `noqa`, `@ts-expect-error`, `#[allow]`, or a comment that accepts the risk or the exception a rule allows.
7. **Unreachable**: it needs inputs or state you can't show are reachable from a caller, a route, a job, or a stored value.
8. **Unsure**: you are not confident it is real.
9. **Repo guidance**: REVIEW.md (base) says not to flag it.

## Inclusion bar

Keep only a finding that fails to compile or parse where nothing the repo runs before merge would catch it, produces wrong results, or breaks a repo rule you can quote exactly.

## Strictness

- **critical-only**: the bar alone, with results wrong whatever the input. Critical and Important only; no questions.
- **balanced** (default): the bar, plus a reachable edge case with a concrete trigger you can name. Critical and Important only; up to 3 questions.
- **thorough**: as balanced, plus Minor findings: real, low impact, never style; includes the smells in finder-standards.md.
