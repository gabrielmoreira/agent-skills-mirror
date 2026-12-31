# Recover a useful profile

Read the saved session with `fast_status` and `{"session":"s1","compact":false}` before spending another run. Check `scan.notes`, `scan.command`, `execution` and `scan.stdoutPolicy`. A missing counter or excluded output cannot establish equivalence.

## The build dwarfs the run

- `scan.seconds` measures the clean command. Fast Anything records a separate baseline build in `scan.buildSeconds` when available. `scan.profileSeconds` belongs to the instrumented run. Never subtract one from another.
- If the timed command launches a build, check the notes for combined time. Compare commands exercising the same data. To isolate runtime, prefer a configured workload whose `[checks].build` produces the executable in each private tree and whose `run` launches that relative executable. For Cargo, use the project's actual release binary, package and arguments. Avoid absolute paths back to the original build.
- When a binary is missing or the scan marks it prebuilt, verify the build target in the copy. Have the build create the program in a directory excluded from snapshots and rescan before verifying source edits. Preserve build work in scope when the user is investigating build speed.
- An existing trusted profiler can supply `profileCommand` separately. Match its inputs and code path to the timed run. Omit `quick` and `whole` with that field.

## No useful function time

- Check `fast_inspect` with `{"action":"languages","language":"rust","compact":true}` for the actual language and `{"action":"doctor","compact":true}` for tool availability. If `whole:true` skipped profiling, omit it on the next authorized scan. For short runs use a representative larger batch with stable output.
- `quick:true` samples JS, TS or Python and omits argument counting. Run a full profile when input diversity or dependencies matter. Low distinct counts alone cannot establish cache safety.
- Check `scan.callReplay` independently of timing. On a fresh scan, `calls:true` requires replay. For stdin cases, supply `inputs`, `focus` and `argv` together. Omit `scenario`, `quick`, `whole` and `profileCommand`. Command replay compares per-case stdout. Report side effects that still need independent checks.
