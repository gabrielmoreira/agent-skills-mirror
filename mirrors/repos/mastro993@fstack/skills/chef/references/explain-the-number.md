# Explain the number

Before you measure, and before you trust, report, or act on a number (a speedup, a regression, a throughput, a latency, an eval result), find what limits it and rule out that it measured something other than the work you think.

- Write the decision down before you run: the result that would change it, and the noise floor.
- Ask "why not double?" Name the resource or code path that bounds the result, from a profile or counters taken during a run. Reading the code gives a guess, not a limiter.
- List what else the number could be measuring (errors, skipped or cached work, code that never ran, an untuned side, noise, a piece too small to matter) and rule out each one with evidence.
- Keep the run count, the spread, and the limiter with the number.

**Test:** the reported number carries its run count, spread, and limiter, and each other thing it could be measuring has evidence against it.
