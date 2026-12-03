# Fix root causes

Fix the fault, not the place where it surfaced. The root cause is the first place the system did something it should not do, or failed to handle a state it should handle.

- Reproduce first. Ask "why" until the answer is a wrong decision in the code. When stuck, instrument and read the actual state.
- Ask whether the state that triggered the symptom is legitimate. When it is, handle it where the code broke. When it should never exist, a check there hides the bug, so find what produced it. Guards, retries, swallowed errors, clamped values, and discarded state are the usual ways a bug gets hidden.
- Fix the pattern, not the instance: find every place with the same fault.
- Attack the premise. When two or more fixes that share one premise fail the same check, write the premise down (the one sentence every failed fix assumed) and test it before writing another fix: make an observation that would come out differently if the premise were false, and look at how the failures are spread, not only how large they are. When the evidence contradicts it, find what the failures share that the premise didn't predict. When one part always lands on the losing side, change what puts it there instead of adding a mechanism that cleans up after it.
- When the deciding fact took a deep dig, propose the cheap, always-on signal that would have shown it at first look.

**Test:** the reply names the first wrong decision and the fix lands there.
