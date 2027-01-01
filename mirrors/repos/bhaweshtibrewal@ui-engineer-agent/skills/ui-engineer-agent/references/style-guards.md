# Style guards

Style guards are tests that scan source files and fail the build when a screen breaks a design rule. They keep a design
system honest when many people and agents build at once.

## Useful guards
- No literal colours in screen and shell files. Ready to use: `scripts/literal_colours.py`, also as a limit with `--max`.
- No inline style for colour, background, font size, radius, shadow or opacity.
- No text below the minimum size class.
- No font weights outside the allowed list.
- Icons only from the shared icon module.
- Gradients and shadows only in the files the design doc allows.

## How to write one
1. List the files in scope with a glob. Keep a short, named allow list for real exemptions.
2. Match offenders with a pattern. Report file, line and the offending text.
3. Fail with a message that says how to fix it ("use a token from tokens.css").

## Prove it works: planted offenders
- Keep a fixture with one offender per rule. Assert each one is caught.
- Keep a fixture of real, allowed patterns and assert none is caught.
- When you change a guard, both fixtures must still pass. If an offender stops firing, the change weakened the guard.

## Rules for changing a guard
- Never loosen a guard to make your own change pass.
- Change a guard only on a card that names the change, with the planted-offender proof in the hand-back.
