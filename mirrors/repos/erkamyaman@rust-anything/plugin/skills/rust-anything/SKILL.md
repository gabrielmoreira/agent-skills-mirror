---
name: rust-anything
description: Port or migrate TypeScript/JavaScript, Python, C, Go, Ruby, Java, Kotlin, PHP, C#, PowerShell and Swift to Rust with the rust-anything CLI or MCP tools, from one hot function up to a whole app rewritten as a pure Rust app - profile, plan, bridge one unit at a time, record the original's behavior, port, diff, bench, shadow and gate; batch hot loops so they run in Rust on all cores. Also writes a new CLI app in Rust spec first, checked against cases the user approved. Use when asked to rewrite, port or migrate code or an app to Rust, to plan such a migration, to make slow code faster with Rust, or to build a new command-line tool in Rust.
---

# Migration to Rust with rust-anything

rust-anything gives you ground truth; you write the Rust. Port one unit at a time, even when the
goal is the whole app, and call a unit's port done only when `gate` passes. A whole app is done
only when `rust-anything obligations <repo> --check` also lists nothing and `app lift` has passed.

**Whole app to a pure Rust app** (the user wants the app rewritten in Rust, with the original kept
only as reference): read [whole-app.md](whole-app.md) first and follow it. It grills the user on
the decisions, researches the dependencies, records the whole app, puts a Rust front door in front
of the original, runs the steps below for every unit, then lifts the app to a standalone Rust
binary (or, for a library, one pure Rust crate). CLIs, HTTP servers and libraries.

**When nobody can answer** (a headless or background run, or the user said so): keep every check,
and take your recommended answer wherever a step waits for the user. Write each one to
`rust/DECISIONS.md` as `Status: assumed` and list them at the end. Record the original before you
write any Rust. An app you can read whole needs no front door: port it as one crate at `rust/`, run
`rust-anything app replay <repo> --build <binary>` until every case passes, then
`rust-anything gate <repo>`. Whatever loosens a check stays with the user: leave it red and report it.

**A new app in Rust** (nothing to port: the user wants a new command-line tool): read
[new-app.md](new-app.md) and follow it. The user's approved cases stand in for the original:
`rust-anything new` starts the app with a spec, the user approves its cases, and `spec check`
decides when it is done.

The language is detected; `--lang` overrides it. The steps are the same for every language; the
bridge and the traps differ, and the original's callers keep their API. **Before writing a port,
read the file for the unit's language** in [languages/](languages/): how its constructs map to
Rust, and the traps that made recorded cases differ.
[typescript.md](languages/typescript.md) (TS and JS), [python.md](languages/python.md),
[go.md](languages/go.md), [ruby.md](languages/ruby.md), [java.md](languages/java.md),
[kotlin.md](languages/kotlin.md), [c.md](languages/c.md), [php.md](languages/php.md),
[csharp.md](languages/csharp.md), [powershell.md](languages/powershell.md),
[swift.md](languages/swift.md).

<!-- skillunit:start cli-explain-topics -->
Before reading the whole source, run `rust-anything brief <crate>` for a bridged unit's exports,
signatures, files, recording and last diff. Use `rust-anything explain <topic>` for the docs
on `inputs` (what each type draws), `messages`, `values` (recording markers), `types <lang>`,
`status <lang>` (what works for one language), `dev` or `rust <issue>` (a migration check).
For a move error, try `rust-anything explain rust E0382`. Add `--domain web` for HTTP behavior.
<!-- skillunit:end cli-explain-topics -->

Tools: the `rust-anything` CLI, or the same steps as MCP tools (`rust-anything mcp`): `projects`, `worth_it`, `go`,
`profile`, `analyze`, `bridge`, `refresh`, `record`, `explore`, `build`, `diff`, `bench`, `shadow`, `gate`,
`next`, `coverage`, `confidence`, `mutate`,
`enable`, `disable`, `report`, `rules`, `fuzz`, `drift`, `map`, `log`, `cases`, `package`, `selftest` (checks that `diff` and `gate` refuse planted wrong ports; not part of a port), for a whole app `app_record`, `app_replay`, `app_front_door`, `app_wire`, `app_lift`, `app_drift`, for the obligation registry `obligations`, `obligations_check` and
`obligations_fallbacks` (the first two only read; the third writes only with `write` or `inputs`;
none waives, attests or binds: those are the user's decisions and have no tool, see "Rules" in
[whole-app.md](whole-app.md)), and for a new app `new` and `spec_check`. The `accept_*` arguments of
`gate` and every `force` go past a check, so the server answers `owner_decision_required`: ask the
user, and do not run the command line instead unless they say yes. `analyze`, `obligations`
and `obligations_check` answer with a summary and `delivery` facts when the whole answer is over
the delivery budget (32,768 bytes); `result` reads the rest of such an answer by JSON pointer,
`match` and pages, and `detail: "complete"` asks for all of it at once.
If the MCP tools are not available, use the CLI; if `rust-anything` is not installed, ask the user
to install it (`cargo install rust-anything`) and run
`rust-anything setup`, then restart the agent. In a cloud session (Claude Code on the web, Codex
cloud) the MCP server starts only if `rust-anything` is on PATH when the session starts: put
`npm install -g rust-anything` (a prebuilt binary) or `cargo install rust-anything` (in a clone of
rust-anything, `cargo install --path .`) in the environment's setup script. When a step fails because a runtime, the agent
setup or the MCP server is missing or out of date, run `rust-anything doctor`: it checks each one
and prints the command that fixes it.

## Which project, and is it worth it

When the user has several projects and asks where Rust could help, look first, then measure:

```sh
rust-anything projects ~/work                                        # reads only, runs nothing
rust-anything worth-it <repo> --json -- python3 bench.py > shop.json  # runs the project's code
rust-anything projects ~/work --results shop.json
```

The `commands` that `projects` finds in a project are suggestions. Show the user the exact command
and folder, and run it only after they agree. `recommended` means worth trying one port: the
ceiling is the most that is possible, and a real port lands below it. Without a run the answer is
`not-measured`: do not call such a project slow or a good candidate.

## Only the slow part: `go`

When the user wants one slow command faster rather than a migration, `go` runs steps 0 to 5 for
the top hot function in one call:

```sh
rust-anything go -- python3 app.py          # profile, bridge, record, write rust/<fn>-rs/TASK.md
# port src/port.rs as TASK.md says (build, diff, gate), then the same command again:
rust-anything go -- python3 app.py          # build, diff, gate, and enable when all pass
```

It picks the outermost exported function of a portable unit that takes arguments, batched where
`profile` advises it (`--function` picks another), and records generated cases plus the calls the
workload makes.

<!-- skillunit:start cli-go-flags -->
You are the agent. Port only that function. Do not pass `--agent`, which hands the port to
another agent process. In that mode `--rounds` sets the turn limit and `--stop-on-repeat`
halts after two identical full replay failures.
<!-- skillunit:end cli-go-flags -->

`go` switches the unit on only when every case matches, gate
passes and `bench` shows it is not slower as its callers call it; a `slower` stage names the
batch class to call from the loop or the caller to port with it. Report its stage and next step
to the user. `rust-anything report <crate>` then writes
`report/REPORT.md` and `report/card.svg` with measured numbers for the pull request.

## 0. Profile: find what is worth moving

When the goal is speed, measure before choosing anything:

```sh
rust-anything profile <repo> -- node bench.mjs      # or: python3 bench.py, ruby bench.rb,
                                                #     java -cp out Main, go test -run X -bench . ./pkg
```

It runs a real workload under the runtime's own profiler and lists hot functions with their
callers and advice. Add the shares of two functions only when `nesting.status` in `--json` is
`complete` and neither is in the other's `above`. Go profiles only through `go test`. C, Kotlin, PHP, C#, PowerShell and Swift
are not supported: `profile` refuses them and names the profiler to use instead (`perf` for C).

<!-- skillunit:start cli-profile-hotpath -->
To time functions inside an existing Rust port, run `rust-anything profile --hotpath <crate>`
without `--lang` or a workload command.
<!-- skillunit:end cli-profile-hotpath -->

- A small function called once per item is **not** worth porting alone: one call into Rust costs
  more than its work, and JITs (V8, the JVM, Go) run it in nanoseconds. Port it together with its
  callers, or batch it (step 2b). The advice line says which, with the exact command.
- Code that is already compiled (numba `@njit`, Cython, `@jax.jit`) runs as machine code: a Rust
  port gains little speed. `profile` lists it under "Already compiled" and says so in the advice of
  every hot function that calls it; tell the user before porting it for speed.
- If the user only wants a migration, skip to step 1.

## 1. Plan, then stop

```sh
rust-anything analyze <repo> -o plan.md        # people
rust-anything analyze <repo> --json            # you: schema rust-anything/analyze@1
```

- Present `start_here` in runtime order. Read `next[].plan` for dependencies, state, and reasons to defer.
<!-- skillunit:start cli-verification -->
- Run `rust-anything next <crate> --json` to get one suggested step. Inspect `argv` first and
  stop for human review if `review_required` is true. At a repository root, `next` names the most urgent unfinished port. With `settles: true`, run `argv` and ask again. With `argv: null`, stop and ask the user.
- Use `rust-anything coverage <crate> --interval sampleCurve:0:0:1` to inspect a numeric
  domain. Replace `sampleCurve`, the zero-based argument index and the bounds with your own.
  Run `rust-anything confidence <crate> --json` to separate current evidence from stale results.
- Only for trusted JS/TS N-API ports, `rust-anything mutate <crate> --limit 8` builds and runs
  deliberate changes in private copies. The CLI also accepts `--variant <FILE>` for a replacement
  `src/port.rs`. Review survivors and inconclusive trials with a person before deciding what
  to test next. `--hunt` looks for an input that tells each survivor apart and prints the command
  that records it. A local assessment never approves rollout.
- When you change a port that already passes, for example to make it faster, keep the old file and
  run `rust-anything equiv <crate> --reference <FILE>` (or `--base <ref>`; TS/JS N-API and PyO3
  ports). It shows an input where the two differ. A match is with the old port only, so run `diff`
  and `gate` again.
<!-- skillunit:end cli-verification -->
- Call out `keep` units (UI, editor code: they stay in the source language), `blocked` units and
  their reason, and dependencies with fit `none` or `unknown`. Do not hand-roll a missing crate
  silently: flag it. Read the note of a `good` row too: fit is a judgement, not a test, so record
  inputs where the library and the crate could differ.
- Before bridging any unit, ask the user its **end state**, which `bridge --end-state` records:
  - `replace`: the Rust replaces the original, which is deleted after cut-over.
  - `bindings`: callers keep importing the unit through the bindings for good, so the binding
    surface is public API.
  - `scaffold`: the bindings are temporary and are deleted at cut-over.
- `record` compares what a function **returns or throws**; for TS/JS, Python, Ruby, Go, Java, Kotlin, PHP and C# functions it also
  keeps the arguments after the call and what it printed to standard output, and `diff` compares
  both (the port takes a changed argument as `&mut` and writes its output to `stdout: &mut String`).
  In PowerShell and Swift, `bridge` keeps an export in the original (and says why) when it returns
  nothing, prints or changes an argument in place; in every language when it reads the environment or
  module state, or takes a callback or a class instance: a port that did nothing would pass every case. Tell the user which exports stayed and why; do not try
  to bridge them with `--force` (it does not apply to them) or by editing the recording.
- **Wait for the user's approval of the plan, the first unit and its end state.**

## 2. Port one unit

```sh
rust-anything bridge <repo> <unit-id> --end-state <replace|bindings|scaffold>   # crate in <repo>/rust/<name>; never overwrites
rust-anything record <crate>                   # the original's behavior on edge-case inputs -> cases.jsonl
rust-anything cases <crate>                    # what the recording holds: kinds per parameter, share that throws
```

- Read `bridge`'s notes and tell the user which exports are not in the port: `kept` (functions and
  classes that stay, with the reason), constants, and places it reports as unknown.
- Read the lines `record` prints under "not reached by any recorded input" (TS/JS, Python): the port
  is not compared there. If a caller can get there, add an input with `record --inputs`. If none can,
  tell the user. An empty list does not mean the port is complete.
- Use made-up values in `--inputs`, with addresses at `example.com`: recordings are committed. When
  `record` or `app record` warns about personal data or a key, tell the user, replace the values and
  record again.

<!-- skillunit:start cli-record-options -->
- Record test calls with `record <crate> --from-tests -- npx jest` (TS/JS), `-- pytest`
  (Python) or `-- bundle exec rspec` (Ruby). The tool samples up to 1,000 calls per exported
  function, skips non-data Ruby arguments such as `Object.new`, and restores the source.
  `--sandbox` isolates the original during recording and cannot be used with `--from-tests`.
- `--pin-clock` pins `Date.now()`, `new Date()` and `Math.random()` on TS/JS N-API.
  In Python it pins `time.time()`, `time.time_ns()`, `datetime.now()`, `datetime.utcnow()`,
  `datetime.today()`, `date.today()`, `uuid.uuid4()` and module-level `random` draws.
  Pass other sources such as `time.monotonic()` as inputs. Use `--no-pin-clock` to undo pinning.
- On TS/JS units, `bridge --as-json <TYPE_PARAM>` can send a generic data parameter as JSON.
<!-- skillunit:end cli-record-options -->
- Add real-world inputs with `--inputs inputs.jsonl` (`{"fn": name, "args": [...]}` per line; a file of your own, not the recording) when
  the generated ones cannot reach the interesting paths (structured arguments, domain strings).
  A string argument there that holds JSON or base64 JSON gets cases with its inner values changed
  (dates in other shapes, numbers, strings), and `fuzz` varies them further.
- If the original has no tests, `record` is the characterization suite: keep `cases.jsonl`.
- Generated inputs, and `gate`'s held-out inputs, are drawn from each parameter's declared type
  (`rust-anything explain inputs`). When the real domain is smaller (a `string` that reaches a
  regex or a parser), declare it in the types (a string-literal union, a small adapter type)
  instead of porting how the original treats every random string, and feed real data with
  `--inputs` and `fuzz --generator <command>` (your program prints `--inputs` lines from
  `RUST_ANYTHING_SEED`).
- `record` prints each function's cases, throws and top errors, and warns when one threw on more than
  a third of its cases: give it real inputs before porting. `rust-anything cases <crate> --stats`
  shows argument kinds, array items and codec markers (no scripts over `cases.jsonl`), and
  `record --again <crate>` repeats the last `record` with its flags (saved in `recorded-from.json`).
- A class (TS/JS, Python) is explored: `record` calls every method in every state the class
  reaches (up to `--explore-states`, default 100) and records each transition followed by the calls
  that tell the state it reaches from every other state, so a port that answers right but keeps the
  wrong state fails `diff` within those bounds: transitions past `--explore-depth` or the state
  bound, and checks past 10,000 scenarios a class, are not made. Read the line `record` prints for
  each class (the bound that stopped it, how many transitions were checked) before relying on it.
  Before porting a class, read its states with `rust-anything explore
  <crate>` (each by its shortest call sequence, with its fields): the port must keep what tells them
  apart. When the small default arguments cannot reach the states that matter, set them in
  `explore.json` in the crate (`{"Class": {"ctor": [[..]], "calls": {"method": [[..]]}}}`).
  `fuzz` and `gate`'s held-out check explore each class again with values drawn from their seed.

**A port keeps behavior, bugs included.** Port a known bug as it is, and fix it in its own change
once the port's `gate` passes, with each case the fix changes listed in `known-diffs.jsonl` and its
reason, but only after the user says yes (step 3): never to turn a red `diff` or `gate` green. A change that ports and fixes at once cannot be told apart from a regression.

Write the port in `src/port.rs` only; `src/lib.rs` and the wrappers are generated. After changing
a signature in `port.rs`, run `rust-anything refresh <crate>`.

Before writing code, run `rust-anything rules <repo>` and follow every rule it lists: behavior the
user already corrected in an earlier unit. Each time the user corrects how the port behaves, add
it right away with `rust-anything rules <repo> --add "<the rule, in one sentence>"`, so the next
unit and the next agent keep it.

- Read each risk the plan lists for the unit, at its `file:line`, before writing code.
- Errors: return the original's error class and its exact message text, built the same way
  (same words, quoting and numbers), as the language file says: `Err("TypeName: message")` in
  most languages. Never reword an error. Inside
  `port.rs`, a small error enum is clearer; turn it into that string only in the exported
  function. Never replace an error on its way out (a retry helper, a catch-all variant) unless
  the original does.

<!-- skillunit:start cli-error-matching -->
- Go, C and Swift compare error text by default. With `record --no-messages`, Go still
  checks recorded sentinels, and Swift checks the error type and any enum case it can
  parse from the recorded description. Other languages check text under `record --messages`.
  A mismatch only in the text is labelled `error wording only`.
<!-- skillunit:end cli-error-matching -->
- **Before fixing a Rust diagnostic**, run `rust-anything explain rust` to see supported codes
  and topics. If the named [Rust Skills](https://github.com/actionbook/rust-skills) guide is
  already installed, use it to explore the design. Otherwise use the local check. For instance,
  before adding `clone()`, compare reads through two handles after a write on the original.
  Keep a caller test if the bridge cannot preserve identity. Rebuild and rerun diff and gate.
- **No silent defaults.** For each type, port its conversions (to integer, float, string),
  truthiness, equality and ordering, and iteration from the original's definition, or make the
  call fail with the original's error. No trait default body, `#[derive(PartialEq)]` or
  `unwrap_or_default()` that returns a plausible value where the original does something else: a
  conversion that quietly returns 0 passes every case until one happens to reach it.
- Ordered maps and object keys: `indexmap` where order reaches output.
- Regex lookaround or backreferences: `fancy-regex`, not `regex`. Either way, `\w`, `\b`, `\d`
  and case-insensitive matching treat non-ASCII text differently from the source language's
  engine: passing the recorded cases is not enough. `record` adds regex traps (Turkish i, Kelvin
  sign, joiners, non-ASCII digits and spaces) to functions in files that use regexes; ask the user
  for real text the patterns see, record it with `--inputs`, and set `unicode(false)` or spell out
  ASCII classes (`[A-Za-z0-9_]`) where the original's `\w` is ASCII-only (JS without `u`, Java).
- No `unsafe`. If truly needed: minimal, isolated, with a `// SAFETY:` comment.
- Add Rust unit tests in `port.rs` for the cases you reason about. `cargo test` passing with no
  tests says nothing: the recorded cases are what the port is compared with.
- To silence a lint, use `#[expect(lint, reason = "...")]`, not `#[allow]`, so it is flagged once
  it no longer applies.

## 2b. Batch a hot loop

For a function called over many items (search, scoring, formatting a list):

```sh
rust-anything bridge <repo> <unit> --batch fn:param    # or: rust-anything refresh <crate> --batch fn:param
```

This generates a class that takes the `param` values once and keeps them in Rust:
`new FnBatch(items)` (TS, Java), `FnBatch(items)` (Python, Kotlin), `Mod::FnBatch.new(items)`
(Ruby), `NewFnBatch(items)` (Go). Per query, `run(<other args>)` returns every result as one
array, and `rank(<other args>, min)` returns the item indexes, best first. It runs on all cores,
and errors are the original's.
Close the batch when done in Go and Java (finalizers are only a fallback).

- Make the caller build the batch once, not per query. Map returned indexes back to items with a
  plain loop; in JS, `Array.from(order, fn)` costs 20x more.
- To prepare items once (lowercase, masks, position tables), define `pub struct FnIndex` in
  `port.rs` with `new(items)` and `run(<other args>) -> Result<Vec<R>, String>`. It must give the
  same result as the function, item by item: test it against the function over every item.
- When ranking can skip work, give the index its own `rank(<other args>, min) -> Result<Vec<u32>,
  String>` (narrowing to the last query's matches as the user types, table lookups). It must
  match ranking the function's results: score high to low, ties in item order.
- Batching can spread work across cores. Compare against the original using the same inputs
  and include the cost of packing arguments and reading results. Keep `diff` passing.
<!-- skillunit:start cli-batch-types -->
- Items and other arguments: numbers, booleans and strings. The same types work for results.
  Ruby also accepts JSON values, and N-API can return `Vec<u16>`. C, PHP, C#, PowerShell
  and Swift refuse `bridge --batch`.
<!-- skillunit:end cli-batch-types -->
- Crates allocate with mimalloc, batches or not (TS/JS, Python, Ruby, Go, Java, Kotlin), which is
  built from C. Pass `--allocator rusty_alloc` to `bridge` if the target has no C compiler.
- To drop a batch the port can no longer serve and keep the rest: `rust-anything refresh <crate>
  --no-batch fn` (or `fn:param`).

## 3. Check it

```sh
rust-anything build <crate>
rust-anything diff <crate>                     # must be N/N
rust-anything bench <crate>                    # original vs Rust, bridge included, with a verdict
```

`bench` prints the port alone and the crossing next to the original, and the machine's load and
Node version: rerun on a busy machine or the wrong Node. `bench --explain --counts` says which
dominates per function (allocations per call, and the original's regex, Date, JSON and Intl calls);
`--instructions` counts instructions with callgrind on Linux. `bench --baseline` times a TS/JS
original before there is a port.

<!-- skillunit:start cli-batch-sweep -->
For a trusted JS/TS N-API port with a generated batch, use a recording where only the batch
parameter varies. Run `rust-anything bench <crate> --batch-sweep <function> --json` to find
the smallest tested batch size with a sustained win. Choose sizes with `--batch-sizes <sizes>`
or use the defaults. MCP `bench` accepts `batch_sweep` and `batch_sizes`. A mismatch stops the
sweep. This experiment does not replace the scalar benchmark or approve activation.
<!-- skillunit:end cli-batch-sweep -->

`diff` groups the mismatches into distinct differences (fix the largest group first) and names
where each first differs (`at`: the channel, the JSON path, the character). `diff --group <id>
--show 5` prints the mismatches of one difference, and `.rust-anything/last-diff.json` keeps a few
of each. Port leaves first and check each as you go: `diff --fn <name>` compares only that
function's cases and says how many it left out. A group named `engine limit` is a case where the
original ran out of stack or memory; one named `marker not revived` points at the generated glue,
not the port. To hand a failing diff to someone else, `diff --redact` shows only shapes and
hashes, no arguments or outputs. A group can also name a likely cause (float rounding, int vs
float, null vs undefined, -0 vs 0, key order, whitespace, letter case, unicode, error class,
error wording only, sentinel error), and a mismatch whose case
came from a test, an inputs file or a fuzz find says so on its `from` line: read that test or input
before guessing. `diff --all` lists every mismatch, not only the first 20.

To land a port a function at a time, the cases it does not match yet can be listed in
`<crate>/known-failures.txt` (`diff --write-known-failures`). A listed case that fails counts as a
known failure; one that starts passing fails `gate` until its line is deleted
(`diff --prune-known-failures`), so the list only shrinks. Listing cases is the user's call: new
entries fail `gate` until they pass `--accept-known-failures N`. `gate --history` shows passing,
known-failing and failing cases over the last runs.

A mismatch is a behavior difference: fix the port, never the recording. An intended difference
(the bug fix that follows a passing `gate`, or a value Rust cannot hold, such as a lone surrogate)
needs the user's yes first, then one line per case in `<crate>/known-diffs.jsonl`:
`{"fn", "args", "actual", "reason"}`, with `fn`, `args` and `actual` copied from `diff --json`. That case then passes only with exactly that result,
and `gate` fails once it no longer differs, so remove the line then. For a Python port that keeps
`int` as `i64`, `{"fn", "when": "int-beyond-i64", "reason"}` covers every mismatch of that function
whose original result is an int beyond `i64`, or whose int argument the port refuses with an
`OverflowError`, so `record`'s wide inputs and `gate`'s held-out draws do not keep failing on it.
If `gate` says "the original changed since it was recorded", do not change the port to make it pass.
Run `rust-anything drift <crate>`: it lists each input with its old and new answer and says which one
the port gives. Show the user the list and ask whether the port should follow. If yes, record
again with the same inputs (`record --again <crate>` repeats the saved flags and `--inputs` file; if
`fuzz --keep` added cases, run `record` with those flags and a file that holds them too, or they are
lost), `diff`, port the difference, `gate`. If not,
the package, runtime or file that changed has to go back.
`unstable` means the original varies by itself: record with `--pin-clock`, or find the cause.
If `gate` says the recording is stale, the original's files changed: record again before porting further. After pulling upstream
changes, run `rust-anything map` (the `map` tool): every port marked changed needs `record`, then
`diff`, and the new mismatches are what changed upstream.

When `diff` says the port is stalled (its `trend.stalled`: three changes to `port.rs` in a row
gained no matching case), stop editing. Show the user the remaining mismatches and ask: they may
know the rule you are missing, or decide to keep those functions in the original for now. A
failed `gate` check can carry a `fix`: run that first. It can also carry `owner_options`, which make
the check easier to pass: stop, show them to the user and ask. Do not run one yourself.

Numeric code (physics, statistics, graphics) rarely gives bit-identical floats once ported:
operation order, fused multiply-add and the math library differ. When the user accepts that,
record with `--float-tolerance 1e-9` (their number): floats then match within that share of the
larger value (absolute below 1), and `diff` and `gate` use it. Integers, strings and the same
value written differently (`3` and `3.0`) still must match exactly. Never widen a tolerance to make
a mismatch go away: a difference beyond it is a bug in the port.

Follow `bench`'s verdict: ship, keep the slower functions in the source language, speed up a
port that is slower on its own, or port a bigger unit (batch or include the callers) where the
crossing is the cost. Do not ship a port that makes callers slower without
saying so. When the crate has budgets in `gate-settings.json`, run `bench` before `gate`: gate
checks them against the last `bench` of the same port version and never runs it itself.

Where the original calls a standard-library routine (`path.extname`, `File.basename`,
`strings.TrimSpace`, `urllib.parse.quote`, `int(s, 16)`), use the Rust equivalent that behaves the
same, not a hand-written split or loop. `gate` names each hand-written copy it finds with the
inputs where such copies usually differ (`..png`, `.bashrc`): add those with `record --inputs`.

## 3b. Find new cases: a separate lane

Fixing and finding are two lanes. While fixing, work only on the mismatches `diff` lists; do not
stop to hunt for new inputs. Finding is its own step, after `diff` passes or by another agent:

```sh
rust-anything fuzz <crate> --time 600 --keep   # inputs where the port differs go into cases.jsonl
```

Also `record --from-tests -- <test command>` (TS/JS, Python, and Ruby with
`-- bundle exec rspec` or any runner), real inputs with `record --inputs`, and the mismatches
`shadow` reports. In a running app (TS/JS, Python), limit the shadow with `--sample`, `--until` and
`--side-effects`, and set `RUST_ANYTHING_SHADOW_JOURNAL=<file>`: `fuzz <crate> --journal <file>
--keep` turns each journaled call the original answers the same twice and the port gets wrong into
a case. Every new mismatch goes back to the fixing lane. Keep an input you add by hand only when
the original answers it the same way twice and the port differs. Each case keeps where it came from
(`cases` counts them by source). When a lane has added many, `cases --minimize` lists the ones that
add nothing new; drop them with `--write` only with the user's yes.

## 4. Ship it safely

```sh
rust-anything shadow <crate>                   # drop-in with the original's API
```

Load the shadow where the app loaded the original. `RUST_ANYTHING_MODE=shadow` (default) returns the
original's results and reports Rust mismatches; `new` switches to Rust; `old` turns Rust off.
The public API does not change. PHP, C#, PowerShell and Swift have no shadow module: `shadow`
refuses them and names what to do instead once `diff` passes (require or compile the generated
wrapper in place of the original; for PowerShell, `enable`).

<!-- skillunit:start cli-enable-flags -->
For TS/JS, Python and PowerShell, `rust-anything enable <crate>` switches a unit on
in place. One marked block rebinds the original functions to Rust for every caller.
For TS/JS and Python, `--only <fn>` selects exports and `--partial` selects functions whose
recorded cases all match. `--partial` conflicts with `--only` and `--force`. PowerShell
refuses a subset because dot-sourcing rebinds every function in the file.
<!-- skillunit:end cli-enable-flags -->

`enable` refuses when the last `gate` of this port failed on its answers: fix the port, do not force
it. `rust-anything disable <crate>` removes the block byte for byte, and refuses when somebody edited
it: move their lines out of the block as the message says. `RUST_ANYTHING_UNIT_<NAME>=original` runs
the original for one run. While a unit is on, edits to the original have no effect and a shadow has
nothing to compare: `disable` first. Ask the user before enabling: it edits their source files.

## 5. Done means gate passes

```sh
rust-anything gate <crate>
```

A whole app ported by hand into a crate at `rust/` (no `rust-anything.json`, recorded cases in
`rust/app-cases`) is gated with `rust-anything gate <repo>`: the Rust checks, every recorded case
replayed against the program it builds from the code as it is (`--build "<command>"` names another
one), and `obligations --check` when the repository keeps obligations. Once it passes, leave the
check to whoever changes the port next, person or agent: put this first in `rust/DECISIONS.md`, and
tell the user it is there.

```markdown
## How to check a change
After any change to `rust/` or to the original, run `rust-anything gate .` in the root of the
repository. It replays the recorded runs of the original in `rust/app-cases` against the code as it
is. The change is done when it passes.
```

After a pass, tell the user what the first line says was not shown. For an `error cases` warning,
record an input that gets there; waiving it is the user's decision. For a `side effects` warning,
check by hand that the port makes the same change, and say that the gate did not compare it.

<!-- skillunit:start cli-contract -->
Run `rust-anything contract <crate>` to validate the recording and print its SHA-256 digest.
Check the built port independently with `rust-anything contract <crate> --check <SHA256>`.
This check allows no accepted differences.
<!-- skillunit:end cli-contract -->

fmt, clippy with warnings as errors, cargo tests, `unsafe` only with SAFETY comments, nothing
`unimplemented!`, every place the original fails on purpose (`throw`, `raise`, an `error` result)
reached by a recorded failing case (add one with `record --inputs` when gate names it), no
`unwrap`, `expect` or `panic!` in a function whose original returns an error (return `Err`; for a
state the original also treats as impossible, a `// INFALLIBLE: <why>` comment), the port at most
3x the original's lines plus 50 for imports and signatures (over that, use the crates `analyze` lists and fold repeated code; if
matching the original needs more, such as a parser no crate reproduces, tell the user instead of
dropping behavior: only they can allow the unit more, with a `[[size]]` decision), the
module builds, every export present, every recorded case matches. A Rust panic never matches a
recorded error: return `Err` where the original throws. In a Swift crate a panic is a trap and
matches a recorded trap, and only a trap: see [swift.md](languages/swift.md). Gate also fails a port that writes
recorded results into its code, has fewer tests or assertions than at its last passing gate, or
runs on an edited `cases.jsonl`: compute every result, and never weaken a test or the recording.

**Never loosen a verdict to turn it green.** These flags make a pass weaker, and only the user
decides to use them: `--accept-known-diffs`,
`--accept-known-failures`, `--accept-missing-baseline`, `--accept-trust-changes`,
`--accept-smaller-recording`, `--accept-dropped` and `record --allow-dropped`, `--float-tolerance`
(above `1e-6` also `--allow-large-tolerance`), `--ignore-key-order`, `record --no-messages`, and
`enable --force`. Ask first, every time: name the flag, what it covers and what would go
unnoticed, then wait for the answer. A yes covers that one flag on that one crate. Do not
write a `[[size]]` decision or a `proved_dependencies` entry, run `obligations size`, add lines to `known-diffs.jsonl` or `known-failures.txt`, raise a budget in
`gate-settings.json`, delete `recorded-from.json`, `.rust-anything/tests.json` or a recorded case, or lower
`go --min-cases` to get a pass. Each loosening is printed on the first line of the verdict; quote
it in your report. A pass whose `comparison` line lists a tolerance, accepted differences or
dropped inputs is a weaker pass: say so.

**Review before done.** Before calling a set of cases done, get a review from a different
model, or at least a fresh agent that has not seen your reasoning. Give it the original unit,
`port.rs`, `rules` and the `gate` output, and ask what the port does differently from the
original that no case checks: silent defaults, replaced errors, hand-written versions of routines
the original took from its standard library, inputs no case covers. Turn each finding into a case
(`record --inputs`) or a fix, never into a comment.

**Several agents on one port.** Each agent claims its work before editing: the unit, the cases it
means to close and the paths it will change, with the time (in `rust/MAP.md` for a whole app, see
[whole-app.md](whole-app.md)). Read the other claims first and pick work whose paths do not
overlap. A claim informs, it never locks: renew it at each checkpoint, and treat one not renewed
for two hours as lapsed.

**Say what was tested, not more.** `gate` ends with its answer, and `gate --json` has the same in
`say`. Pass it on as it is. Each line has its evidence level: `tested` means compared on those
inputs, `measured` a timing on this machine, `unknown` a check that did not run or did not finish.
Name every `unknown` line and everything after `rests on` in your report, also when the gate passes:
a pass with new inputs `unknown` covers the recorded calls only. A test result is never `proven`,
and no level is raised because several checks passed. If a check still fails, report that, with the
cases that differ, instead of a way around it.

Then report to the user, and **wait for their go-ahead before the next unit**:

- what changed (files, functions, bridge, batches),
- gate's `say`, its `unknown` lines, diff counts and bench numbers,
- behavior differences or risks left (e.g. a napi `String` refuses lone surrogates), and what
  is left in the plan.

## When a port needs a change in rust-anything

A port can expose a bug in rust-anything itself (generated glue, a check that counts the wrong
thing). Fix it in rust-anything with a test that fails without the fix, keep that change apart
from the port, and tell the user. Before relying on it, have it reviewed independently: a separate
agent or person who reads the rust-anything diff without your reasoning. On the maskito port such a
review found seven real bugs in the porting agent's fixes. A debug build of rust-anything is
enough to run `record`, `diff` and `gate` again (`rust-anything explain dev`).
