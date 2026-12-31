# Compare a port with a local change

Use the full scan when a quick scan left dependencies unresolved. Inspect `fast_status` with `action:"context"` for measured callers, effects and data crossing the boundary. An I/O wait usually persists after switching languages. If calls are tiny, evaluate a whole batch including marshaling and startup.

Request `fast_plan` with `mode:"port"`. Its `decision` gives the measured facts: whether the numbers favor keeping the language, what to try there, the highest speedup the whole run could get from this function and the toolchains that are installed. The order of the ports is only a hint. You make the recommendation:

- Read the project: the languages and build files it already has, how it is packaged and installed, its platforms, its libraries and who will maintain the result.
- Recommend one thing in plain words. Either "keep the language, change this" or "port only this function to X", where X is the language that fits this project best. Say why, what it costs and what the ceiling is.
- When `favors` is `keep`, try the same-language change first, unless you can say what the measurements missed.
- Let the user choose before you port. A request that already names the target is a choice.
  Check `fast_inspect` with `action:"languages"` for verification coverage and `action:"doctor"` for available tools. Match the target to data layout, existing build tools, deployment platforms and maintenance cost. A supported source language may have only whole-workload verification. In that case select the source file explicitly and obtain independent evidence for the port. For advice alone, return the ranked recommendation, evidence and uncertainties.

## Stage one target

- Call `fast_prepare` with the session, one focus and an explicit `target`. An example is `fast prepare --session ID --focus src/rank.py::score --target cpp --json`. Keep joint multi-function trials in the original language.
- Check the saved objective, caps and allowed elapsed change. Create a separate same-language trial from the same snapshot for comparison when it fits the requested scope.
- Inline replacements cannot create native files. Confirm the editor can access the private workspace before proceeding. In that workspace, preserve the original API and a working fallback in the selected source. Place new sources under `native/`. Supply a reproducible build from the project root through `native/build.py`, `native/build.mjs` or a custom build argument array on `fast_verify`. Avoid unnecessary runtime dependencies.
- Test range and overflow, precision, Unicode, ownership, mutation and exception behavior. Exercise the fallback separately and confirm the compiled implementation actually runs on the measured path.

## Verify the complete path

Run `fast_verify` on the port attempt. Include conversion, library loading and startup in the timed path. Compare the chosen resource and elapsed time under the same goal and checks. A GPU helper in a separate process can leave GPU measurements incomplete. Read the verdict, evidence level and limitations before recommending delivery.

For an authorized application, document the build steps needed after applying the patch. Rebuild and recheck the application. Do not assume a generated binary is portable to deployment targets.
