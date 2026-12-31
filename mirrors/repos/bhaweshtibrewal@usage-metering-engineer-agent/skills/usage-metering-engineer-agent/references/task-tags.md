# Task tags

A tag lets you total the cost of one piece of work across every agent that touched it.

## Format

- Begin the agent launch description with `[task:<id>]`.
- Allowed id characters: ASCII letters, digits, `.`, `_` and `-`. Keep it short (the meter accepts up to 64).
- Example: `[task:pdf-export] add the PDF export button`.

## Rules

- Pick the id when the first agent for a deliverable starts. Its tester, its reviewer and any agent that resumes
  the work reuse that same id.
- Different deliverable, different id.
- Skip ids that only say who ran it or when. Role, date and session are in the logs already.
- Only the description is read. Writing the tag inside the prompt body has no effect.
- Get it right at launch. Descriptions are fixed once the agent starts and untagged runs are never guessed.

## Optional guard

A pre-launch hook can refuse an untagged launch and print the fix. If you add one, make it fail open: when the hook
cannot parse its input, let the launch through so a broken hook never blocks work.
