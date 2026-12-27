# Getting to green and choosing the next test

- **Child test**: a test too big to pass in one step goes back on the list; write a smaller one, then return to it.
- **Regression test**: before fixing a bug, the test that would have caught it.
- **Learning test**: a test against a third-party library, to learn its behavior and pin it.

## Transformation Priority Premise

Going green, prefer the simplest transformation, and choose the next test so a simpler one can pass it. Simplest first:

| # | Transformation | # | Transformation |
| --- | --- | --- | --- |
| 1 | nothing → null (no code → return an empty value) | 8 | array → container |
| 2 | null → constant | 9 | statement → tail recursion |
| 3 | constant → constant+ (a more complex constant) | 10 | if → while |
| 4 | constant → scalar (a variable or argument) | 11 | statement → recursion |
| 5 | statement → statements | 12 | expression → function |
| 6 | unconditional → if | 13 | variable → assignment |
| 7 | scalar → array | 14 | case (adding an else or switch arm), last resort |

## Example

A credential is `valid`, `expiring` (30 days or fewer left), or `expired`. The list: far future; past; exactly now (boundary); under 30 days; exactly 30 days (boundary); 30 days and 1 second (boundary); invalid date throws.

1. **Fake It**: far future → `'valid'`, returned as a constant, with the clock as a parameter.
2. **Triangulate** (unconditional → if): past → `expiry <= now ? 'expired' : 'valid'`.
3. Exactly now passes at once. Keep the test, and prove it can fail: flip `<=` to `<`, watch it go red, flip back.
4. After the last case, refactor: named constants, a guard clause, and the examples folded into one table-driven test, one row per boundary, every expected value from the requirement.
