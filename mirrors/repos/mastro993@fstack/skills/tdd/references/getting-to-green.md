# Getting to green and choosing the next test

The order of tests and the size of each step shape both the session and the final design. When a step is hard to choose, or you keep getting stuck in red, pick from the patterns below.

## Test patterns

- **Child test**: a test too big to pass in one step goes back on the list; write a smaller one, then return to it.
- **Regression test**: before fixing a bug, the test that would have caught it.
- **Learning test**: a test against a third-party library, to learn its behavior and pin it.

## Transformation Priority Premise

When going green, prefer the simplest transformation of the code, and choose the next test so that it can pass with a simpler one: this leads to better algorithms and fewer impasses. A heuristic; map each step onto your language's nearest form. Simplest first:

| # | Transformation | # | Transformation |
| --- | --- | --- | --- |
| 1 | nothing → null (no code → return an empty value) | 8 | array → container |
| 2 | null → constant | 9 | statement → tail recursion |
| 3 | constant → constant+ (a more complex constant) | 10 | if → while |
| 4 | constant → scalar (a variable or argument) | 11 | statement → recursion |
| 5 | statement → statements | 12 | expression → function |
| 6 | unconditional → if | 13 | variable → assignment |
| 7 | scalar → array | 14 | case (adding an else or switch arm), last resort |

## Worked example

Feature: a credential's status is `valid`, `expiring` (30 days or fewer left), or `expired`. The test list:

| # | Case | Expected |
| --- | --- | --- |
| 1 | Expiry far in the future | valid |
| 2 | Expiry in the past | expired |
| 3 | Expiry exactly now (boundary) | expired |
| 4 | Fewer than 30 days left | expiring |
| 5 | Exactly 30 days left (boundary) | expiring |
| 6 | 30 days and 1 second left (boundary) | valid |
| 7 | Invalid date | throws `RangeError` |

**Cycle 1, Fake It.** The clock is a parameter, so the test is deterministic.

```ts
const NOW = new Date('2026-11-12T10:00:00Z');

it('returns valid when expiry is far in the future', () => {
  expect(getCredentialStatus(new Date('2027-06-01T00:00:00Z'), NOW)).toBe('valid');
});

export const getCredentialStatus = (_expiry: Date, _now: Date): CredentialStatus => 'valid';
```

**Cycle 2, Triangulate** (unconditional → if). The second example forces the comparison.

```ts
it('returns expired when expiry is in the past', () => {
  expect(getCredentialStatus(new Date('2026-01-01T00:00:00Z'), NOW)).toBe('expired');
});

export const getCredentialStatus = (expiry: Date, now: Date): CredentialStatus =>
  expiry.getTime() <= now.getTime() ? 'expired' : 'valid';
```

**Cycle 3** passes at once because cycle 2 chose `<=`. Keep the test, since it documents a decision, and prove it can fail: flip `<=` to `<`, watch it go red, flip back.

**After cycle 7, refactor**: named constants and a guard clause in the code, and the examples folded into one table-driven test.

```ts
const DAY_MS = 24 * 60 * 60 * 1000;
export const EXPIRING_WINDOW_DAYS = 30;

export const getCredentialStatus = (expiry: Date, now: Date): CredentialStatus => {
  if (Number.isNaN(expiry.getTime())) throw new RangeError('Invalid expiry date');
  const msLeft = expiry.getTime() - now.getTime();
  if (msLeft <= 0) return 'expired';
  if (msLeft <= EXPIRING_WINDOW_DAYS * DAY_MS) return 'expiring';
  return 'valid';
};

it.each([
  ['2027-06-01T00:00:00Z', 'valid'],
  ['2026-12-12T10:00:01Z', 'valid'],    // 30 days + 1 s
  ['2026-12-12T10:00:00Z', 'expiring'], // exactly 30 days
  ['2026-11-12T10:00:01Z', 'expiring'],
  ['2026-11-12T10:00:00Z', 'expired'],  // exactly now
  ['2026-01-01T00:00:00Z', 'expired'],
] as const)('expiry %s -> %s', (iso, expected) => {
  expect(getCredentialStatus(new Date(iso), NOW)).toBe(expected);
});
```

Each boundary has its own row, and every expected value came from the requirement, never from the output.
