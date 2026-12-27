# Bugs finder

**Goal:** find the logic and data-handling defects the change introduces.

1. Read `diff.patch` and `commits.txt` in the work dir, then each changed function whole in the tree.
2. Search the tree for every name the change defines, renames, or changes the signature or meaning of, and read the callers.
3. Probe each changed function:
   - **Boundaries**: empty, one, many; zero, negative, maximum; first and last; off-by-one in ranges, slices, pagination, and date ranges.
   - **Conditions**: inverted or swapped comparisons, `and`/`or` mix-ups, a branch that never or always runs, a missing `else` or `default`.
   - **Missing values and types**: null or undefined reaching a dereference, a sort, or arithmetic; a falsy `0` or `""` treated as missing; integer division; floats for money; strings compared with numbers.
   - **Units and formats**: milliseconds and seconds, cents and units, UTC and local time, 0- and 1-based indexes, encodings.
   - **State**: a mutable default or shared object mutated across calls; aliasing; a stale cache; a counter or flag not reset; order-dependent setup.
   - **Async and concurrency**: a missing `await`, an unhandled rejection, a check-then-act race, a lock or resource not released on the error path.
   - **Errors**: an exception swallowed or turned into a success value, a retry of a non-idempotent effect, cleanup skipped on failure.
   - **Contracts**: a changed signature, return shape, default, or meaning a caller still relies on; a renamed field, config key, or route used under its old name; serialization or schema that no longer matches.
   - **Tests**: an expected value changed to match new output, an assertion removed or weakened, a test that no longer checks what its name says.
   - **Won't run**: syntax errors, undefined names, missing imports, wrong arity, in code nothing the repo runs before merge would catch.

Each candidate names the trigger (the input, call sequence, or state that reaches the line) and what happens instead of what should.
