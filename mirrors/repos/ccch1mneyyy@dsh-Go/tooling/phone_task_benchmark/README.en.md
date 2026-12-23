# Reproducible task-route benchmark

[中文](README.md)

This harness connects the original 25 device scenarios to the production chain:
MCP dispatch and task admission → native Bridge → Dart Bridge → localhost HTTP/SSE
→ native child calls → Sessions, Core, and the interpreter. Transitions, inputs,
events, consent decisions, human handoffs, and final assertions remain those of
`PhoneDeviceBenchmarks`. The main side is scripted; the fast oracle reads only the
context actually sent, with no access to future device frames or transition queues.

Bidirectional JSON-line peers replace platform transport and allow nested Dart
callbacks while native code awaits the final result. Flutter codecs, Android sockets,
the outer real engine, real providers, and physical devices are outside this scope.

## Build and run

Run from the repository root with the project's Kotlin/JVM and Dart toolchains and
an already resolved Dart package configuration containing `http` and SDK dependencies.
The build binds `dsh_client` to this checkout and Flutter services to a test transport.
No Android SDK is needed. Use a separate build directory and a new results directory.

```sh
TASK_BENCH_BUILD="$PWD/../phone-task-build"
python3 tooling/phone_task_benchmark/build.py \
  --out "$TASK_BENCH_BUILD" --kotlinc /path/to/kotlinc --dart /path/to/dart \
  --packages app/.dart_tool/package_config.json --kotlin-heap-mib 256
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime > "$TASK_BENCH_BUILD/single.tsv"
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime --plans > "$TASK_BENCH_BUILD/run.tsv"
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime --time-accounting > "$TASK_BENCH_BUILD/single-time.json"
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime --plans --time-accounting > "$TASK_BENCH_BUILD/run-time.json"
python3 tooling/phone_task_benchmark/run.py \
  --build "$TASK_BENCH_BUILD" --dart /path/to/dart \
  --baseline "$TASK_BENCH_BUILD/single.tsv" --out "$TASK_BENCH_BUILD/task"
python3 tooling/phone_task_benchmark/report.py \
  --single "$TASK_BENCH_BUILD/single.tsv" --run "$TASK_BENCH_BUILD/run.tsv" \
  --single-time "$TASK_BENCH_BUILD/single-time.json" --run-time "$TASK_BENCH_BUILD/run-time.json" \
  --task-dir "$TASK_BENCH_BUILD/task" --output-prefix "$TASK_BENCH_BUILD/comparison"
```

Manifests record input hashes; production files must match Git HEAD. Compilation
supplies only the client-token type for the unexecuted Android skill service and
extracts the complete original leaf `Reasons` object. MCP, bridges, sessions, Core,
policy, and waiting remain real. Each case saves requests, native replies, assertions,
and stderr. The report emits a TSV, Chinese Markdown, and input hashes. All routes
must have identical scenario keys; missing rows, controls, and fixture errors are
rejected. Outputs may not alias inputs or one another.

## Metric boundaries

| Metric | Recorded boundary |
|---|---|
| Main calls | Scripted requests entering MCP; not physical provider POSTs |
| Fast calls | Each production HTTP client `send` |
| Main text | Received `ToolOutput.text.length`, including the final task body |
| Fast observations | UTF-16 lengths of actual POST `screens`/`collected_data`; retransmissions count again |
| Internal native text | Auxiliary child response text; unsent text is not a fast observation |
| Logical elapsed | Model delays, device transitions, captures, waits, consent, and human time on the monotonic fixture clock |

Fast observations do not additionally count request system/goal/hint/step text or JSON.
Main text counts the complete final body, including any goal or step summary it contains.
These columns do not represent full prompts, HTTP/MCP framing, images, or tokens.
Missing usage stays unknown. Ordinary model requests have a
declared 200 ms delay; slow navigation retains its original 500 ms thinking delay
at the corresponding read boundary. These are not measured provider speeds.
Production Dart Stopwatch/Timer behavior remains real; receipt duration includes
consumer backpressure and is saved separately. When model delay overlaps native
prelaunch, complete elapsed remains unknown rather than being serialized or set to zero.

The time ledger tags each existing `advance` call with exactly one category: main
thinking, fast thinking, capture, dispatch, device waiting, consent/human waiting, or
unallocated. Event callbacks do not advance time again; nested advances fail. Tags do
not change event order or the existing wait total. The report reconciles all seven
categories against actual clock advancement and does not calculate a complete delta
for unknown elapsed. It does not infer time by multiplying request counts by one delay.
Supply both `--time-accounting` JSON files to obtain phase deltas for the same verified set.

See [docs/phone-eval/benchmark.en.md](../../docs/phone-eval/benchmark.en.md) and [docs/phone-eval/compare.en.md](../../docs/phone-eval/compare.en.md) for benchmark methodology and comparisons.

## Verification and fallbacks

Every case attempts task. Original action order, response, consent/refusal, and final
transition assertions remain active. `goal_verified` refers only to these assertions.
Background cases first use the public screen tool. Human cases execute native handoff
and put its actual non-error reply into the next task hint. If plan collect has no
`until`, the original collect is an explicit fallback with its five-page cap and stop
text. Every such main request counts.

Slow navigation must first pass the original tap→Loading assertion. After the fast
repeated-screen guard returns control, at most four main recovery reads are allowed.
Only this case and phase may treat a successful pure read of a complete current Loading
screen as auxiliary; it does not satisfy the final assertion. Search results must
really appear. Errors, timeouts, and failed conditions are never erased by later success.
All added requests, bodies, and thinking delays count; mixed recovery is not task-only.

Reports distinguish descriptive totals for all executed rows from comparisons over
the same strictly verified subset. Different refusal contracts or missing human work
remain failed rows; a short incomplete prefix is not a gain. Fewer main requests alone
do not prove a speedup: added fast requests, observations, and total time also matter.

## Bounded checks

```sh
python3 -m unittest discover -s tooling/phone_task_benchmark -p 'test_rpc.py'
/path/to/dart tooling/phone_task_benchmark/dart/oracle_test.dart
python3 tooling/phone_task_benchmark/run.py \
  --build "$TASK_BENCH_BUILD" --dart /path/to/dart \
  --scenario slow-navigation --hold-loading --out "$TASK_BENCH_BUILD/negative-loading"
```

The first two commands check transport and oracle input boundaries, not the complete
cross-language route. The last creates a separate world that stays Loading while
retaining the Search-results assertion and production budgets. It should return
`goal_verified=false`; the reporter rejects it as an ordinary comparison row.

## Uniform model delays and CI execution

Uniform model-delay experiments fix the 24 common-goal
cases and actually execute a legacy control, A/B/C/D uniform main/fast delays, and the
persistent-Loading negative control. `delay_sensitivity.py` retains failures and unknowns;
it never selects a smaller successful cohort. Coarse-grid and refinement points also require
actual execution. `run.py --main-delay-ms M --fast-delay-ms F` overrides every main request
and fast HTTP request, including the slow-navigation 500 ms exceptions. Omitting both retains
legacy behavior.

`--native-classpath` accepts the JSON exported from the actual Gradle Test by
`ci-runtime.init.gradle`. This is distinct from the standalone `benchmark.jar` build.
CI uses the current complete native production classes. Dart still uses the JSON-line
transport and Flutter service boundary substitute; Android/Flutter codec execution is not claimed.

## Skill replay at profile B

`replay.py --native-classpath <this Gradle runtime JSON> --out <new directory>` keeps
the same 24 cases, executes read-plan training, compiles through the existing compiler,
then calls `run {skill,params}` on a fresh device. Rejections, deviations, recovery
requests and the phase ledger remain visible. It requires the real Gradle classpath,
not the standalone jar. The manual workflow defaults to `measurement=replay`; select
`delay-matrix` for the existing 57 points. See [docs/phone-eval/benchmark.en.md](../../docs/phone-eval/benchmark.en.md)
for measurement scope and methodology.

The exporter checks Git state before project compilation and at Test export; replay
checks it again and requires the same head/tree at all three points. The scope is
`app/android`, `tooling/phone_task_benchmark`, `app/pubspec.yaml` and `app/pubspec.lock`.
Commit or restore staged, unstaged and non-ignored untracked changes, then rebuild.
Old runtime JSON without `source_guard` cannot be reused. Export with
`--no-configuration-cache`; the comparison document gives the full local command and limits.
