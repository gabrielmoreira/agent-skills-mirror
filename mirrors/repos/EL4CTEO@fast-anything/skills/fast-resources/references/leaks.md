# Investigate retained memory

Use `fast_inspect` to find `fast-leaks.json` or `fast-service.json`. Call `fast_resources` with `{"action":"leaks"}` for a configured function. Use trusted code and disposable data. Imports run initialization code, and every batch repeats the side effects.

## Pick the operation

**Function.** Use a module-level function in Python, Node.js or TypeScript that Node can load directly. Supply a project-relative source file and a JSON file with 1–16 distinct argument lists. For `total(4, 8)` and `total(9, 3)` the file contains `[[4,8],[9,3]]`. Pass `{"action":"leaks","focus":"app.py::total","inputs":"cases.json"}` to `fast_resources` or run `fast-anything leaks --focus app.py::total --inputs cases.json`.

A reusable `fast-leaks.json` can bundle these settings, for example `{"file":"app.mjs","name":"processRequest","inputs":[[73],[91]],"iterations":4}`.

**Local service.** Pass `{"action":"leaks","scenario":"fast-service.json"}` to `fast_resources`. Launch one server directly, without package runners, reloaders or worker pools. Let outstanding work finish between batches.

Node and Python normally measure retained allocations after garbage collection. Other servers can use OS counters where available. To request those counters for a service explicitly, add `resident:true` or run `fast-anything leaks --scenario fast-service.json --resident`. Check `leaks.counter` for Windows private bytes or Linux/macOS RSS. These readings exclude children, can include allocator retention and caches, and cannot identify allocation sites.

## Interpret both passes

Each fresh process runs warmup and ten measured batches. Read `leaks.status` together with the trends from both passes.

- `growth` indicates repeatable retention. A bounded cache may still be filling. Check recurring sites against object ownership and the required retention policy before changing caches or histories.
- `stable` applies only to the tested inputs and duration.
- For `inconclusive` inspect both trends before increasing iterations. Unstable results require a deterministic fixture.

Node samples may point to a containing function or omit external allocations. Python tracing can miss native allocations. Treat missing sites as unknown.

If a fix is requested, repeat the same cases before and after the edit. Compare retained bytes per call or request. Stable return values do not cover mutation or side effects. Test those separately.
