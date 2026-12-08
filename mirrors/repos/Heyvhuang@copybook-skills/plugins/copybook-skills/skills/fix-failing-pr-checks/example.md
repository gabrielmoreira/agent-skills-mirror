# Example: a failing local check

One scratch run on 7 Dec 2026 with Claude Code 2.1.337 and Sonnet 5.5. The prompt named the skill.

## Task

Get the branch's checks passing. The scratch repo has no remote or pull request, so `npm run check` stands in for CI.

## Result

The first run passed `node --check format.cjs` and failed the first assertion in `node test.cjs`. The label for `' Ready '` came out as `' ready '`. The agent added a trim to the label function, ran the full check again, and saw `2 assertions passed`. Only the local check ran.
