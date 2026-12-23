# Diagnosable failures

When the code fails, the first report a person or agent reads should say what went wrong, with which input, and where, without a debugger or a rerun.

- An error carries a kind the caller can branch on (an error type, code, or status) and a message naming what failed, the id or value involved, and what was expected. "Invalid input" is not a message; "order 4521: quantity -3, expected 1 or more" is.
- Let a failure travel to the code that can act on it. Add context as it passes a layer ("loading config from ./app.toml: ..."), keeping the original as its cause. A catch that logs and carries on, returns a default, or rethrows without the cause hides an unexpected failure (see fix-root-causes.md). Recovery the caller's contract defines, such as defaults when an optional config file is missing, stays: handle exactly that case at the boundary that owns it (see boundary-discipline.md) and let every other failure through.
- Fail at the first wrong state, at the boundary where bad data enters (see boundary-discipline.md), not three calls later where it surfaces as a null.
- Log through the project's logger with structured fields (ids, counts, durations) at the level the event deserves. Leave no print or console call in shipped code, and never log secrets, tokens, or personal data.

**Test:** for each error path the diff adds or touches, trigger it once and read the output: it names the failing operation, the input involved, and its cause, and a caller can tell this failure apart from the others it handles.
