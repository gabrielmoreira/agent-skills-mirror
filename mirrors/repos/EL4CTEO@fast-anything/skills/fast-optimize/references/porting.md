# Compare a port with a local change

Use the full scan when a quick scan left dependencies unresolved. Inspect `fast_status` with `action:"context"` for measured callers, effects and data crossing the boundary. An I/O wait usually persists after switching languages. If calls are tiny, evaluate a whole batch including marshaling and startup.

Request `fast_plan` with `mode:"port"`. Check `fast_inspect` with `action:"languages"` for verification coverage and `action:"doctor"` for available tools. Match the target to data layout, existing build tools, deployment platforms and maintenance cost. A supported source language may have only whole-workload verification. In that case select the source file explicitly and obtain independent evidence for the port. For advice alone, return the ranked recommendation, evidence and uncertainties.

## Stage one target

- Call `fast_prepare` with the session, one focus and an explicit `target`. An example is `fast-anything prepare --session ID --focus src/rank.py::score --target cpp --json`. Keep joint multi-function trials in the original language.
- Check the saved objective, caps and allowed elapsed change. Create a separate same-language trial from the same snapshot for comparison when it fits the requested scope.
- In the returned workspace, preserve the original API and a working fallback in the selected source. Place new sources under `native/`. Supply a reproducible build from the project root through `native/build.py`, `native/build.mjs` or a custom build argument array on `fast_verify`. Avoid unnecessary runtime dependencies.
- Test range and overflow, precision, Unicode, ownership, mutation and exception behavior. Exercise the fallback separately and confirm the compiled implementation actually runs on the measured path.

## Verify the complete path

Run `fast_verify` on the port attempt. Include conversion, library loading and startup in the timed path. Compare the chosen resource and elapsed time under the same goal and checks. A GPU helper in a separate process can leave GPU measurements incomplete. Read the verdict, evidence level and limitations before recommending delivery.

For an authorized application, document the build steps needed after applying the patch. Rebuild and recheck the application. Do not assume a generated binary is portable to deployment targets.
