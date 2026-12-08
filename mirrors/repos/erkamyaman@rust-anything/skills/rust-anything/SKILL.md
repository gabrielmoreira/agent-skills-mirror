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

Tools: the `rust-anything` CLI, or the same steps as MCP tools (`rust-anything mcp`): `go`,
`profile`, `analyze`, `bridge`, `refresh`, `record`, `explore`, `build`, `diff`, `bench`, `shadow`, `gate`,
`enable`, `disable`, `report`, `rules`, `fuzz`, `map`, `log`, `package`, `selftest` (checks that `diff` and `gate` refuse planted wrong ports; not part of a port), for a whole app `app_record`, `app_replay`, `app_front_door`, `app_wire`, `app_lift`, `app_drift`, for the obligation registry `obligations`, `obligations_check` and
`obligations_fallbacks` (the first two only read; the third writes only with `write` or `inputs`;
none waives, attests or binds: those are the user's decisions and have no tool, see "Rules" in
[whole-app.md](whole-app.md)), and for a new app `new` and `spec_check`. `analyze`, `obligations`
and `obligations_check` answer with a summary and `delivery` facts when the whole answer is over
the delivery budget (32,768 bytes); `result` reads the rest of such an answer by JSON pointer,
`match` and pages, and `detail: "complete"` asks for all of it at once.
If the MCP tools are not available, use the CLI; if `rust-anything` is not installed, ask the user
to install it (`cargo install rust-anything`) and run
`rust-anything setup`, then restart the agent. When a step fails because a runtime, the agent
setup or the MCP server is missing or out of date, run `rust-anything doctor`: it checks each one
and prints the command that fixes it.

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
workload makes. You are the agent: port only that function, and do not pass `--agent` (that hands
the port to another agent process). `go` switches the unit on only when every case matches, gate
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
callers and advice. Go profiles only through `go test`. C, Kotlin, PHP, C#, PowerShell and Swift
are not supported: `profile` refuses them and names the profiler to use instead (`perf` for C).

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

- Present the `start_here` units (best first ports) and the order by package and wave.
- Call out `keep` units (UI, editor code: they stay in the source language), `blocked` units and
  their reason, and dependencies with fit `none` or `unknown`. Do not hand-roll a missing crate
  silently: flag it.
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
```

- If the original has tests, record their calls too: `record <crate> --from-tests -- npx jest`
  (TS/JS, any runner) or `-- pytest` (Python). Every call the suite makes to the unit's exported
  functions becomes a case; the source is restored afterwards.
- Add real-world inputs with `--inputs inputs.jsonl` (`{"fn": name, "args": [...]}` per line; a file of your own, not the recording) when
  the generated ones cannot reach the interesting paths (structured arguments, domain strings).
  A string argument there that holds JSON or base64 JSON gets cases with its inner values changed
  (dates in other shapes, numbers, strings), and `fuzz` varies them further.
- If the original has no tests, `record` is the characterization suite: keep `cases.jsonl`.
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
- Errors: return `Err("TypeName: message")`; the bindings raise that type in the caller's
  language (the language file says how names resolve and what `diff` compares). A unit recorded
  with `record --messages` is held to the original's message as well as its type. Inside
  `port.rs`, a small error enum is clearer; turn it into that string only in the exported
  function.
- Ordered maps and object keys: `indexmap` where order reaches output.
- Regex lookaround or backreferences: `fancy-regex`, not `regex`. Either way, `\w`, `\b`, `\d`
  and case-insensitive matching treat non-ASCII text differently from the source language's
  engine: passing the recorded cases is not enough. `record` adds regex traps (Turkish i, Kelvin
  sign, joiners, non-ASCII digits and spaces) to functions in files that use regexes; ask the user
  for real text the patterns see, record it with `--inputs`, and set `unicode(false)` or spell out
  ASCII classes (`[A-Za-z0-9_]`) where the original's `\w` is ASCII-only (JS without `u`, Java).
- No `unsafe`. If truly needed: minimal, isolated, with a `// SAFETY:` comment.
- Add Rust unit tests in `port.rs` for the cases you reason about. `cargo test` passing with no
  tests proves nothing: the recorded cases are the proof.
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
- A batch multiplies the port's per-item speed by the cores. Against compiled originals (Go,
  Java) the port itself must be fast: handle ASCII without Unicode tables, build each result in one
  pre-sized `String`, avoid intermediate copies. Keep `diff` passing.
- Items and other arguments: numbers, booleans and strings (Ruby: any value); results: numbers,
  booleans or strings. Not for C, PHP, C#, PowerShell or Swift: `bridge --batch` refuses them.
- Batch crates allocate with mimalloc, which is built from C. Pass `--allocator rusty_alloc` to
  `bridge` if the target has no C compiler.

## 3. Prove it

```sh
rust-anything build <crate>
rust-anything diff <crate>                     # must be N/N
rust-anything bench <crate>                    # original vs Rust, bridge included, with a verdict
```

`diff` groups the mismatches into distinct differences (fix the largest group first) and names
where each first differs (`at`: the channel, the JSON path, the character). To hand a failing diff
to someone else, `diff --redact` shows only shapes and hashes, no arguments or outputs.

A mismatch is a behavior difference: fix the port, never the recording. An intended difference
(the bug fix that follows a passing `gate`, or a value Rust cannot hold, such as a lone surrogate)
needs the user's yes first, then one line per case in `<crate>/known-diffs.jsonl`:
`{"fn", "args", "actual", "reason"}`, with `fn`, `args` and `actual` copied from `diff --json`. That case then passes only with exactly that result,
and `gate` fails once it no longer differs, so remove the line then. For a Python port that keeps
`int` as `i64`, `{"fn", "when": "int-beyond-i64", "reason"}` covers every mismatch of that function
whose original result is an int beyond `i64`, so `gate`'s held-out draws do not keep failing on it.
If `gate` says the recording is stale, the original changed: record again before porting further. After pulling upstream
changes, run `rust-anything map` (the `map` tool): every port marked changed needs `record`, then
`diff`, and the new mismatches are what changed upstream.

When `diff` says the port is stalled (its `trend.stalled`: three changes to `port.rs` in a row
gained no matching case), stop editing. Show the user the remaining mismatches and ask: they may
know the rule you are missing, or decide to keep those functions in the original for now. Each
failed `gate` check carries a `fix`: run that first.

Numeric code (physics, statistics, graphics) rarely gives bit-identical floats once ported:
operation order, fused multiply-add and the math library differ. When the user accepts that,
record with `--float-tolerance 1e-9` (their number): floats then match within that share of the
larger value (absolute below 1), and `diff` and `gate` use it. Integers, strings and the same
value written differently (`3` and `3.0`) still must match exactly. Never widen a tolerance to make
a mismatch go away: a difference beyond it is a bug in the port.

Follow `bench`'s verdict: ship, keep the slower functions in the source language, or port a
bigger unit (batch or include the callers). Do not ship a port that makes callers slower without
saying so.

## 4. Ship it safely

```sh
rust-anything shadow <crate>                   # drop-in with the original's API
```

Load the shadow where the app loaded the original. `RUST_ANYTHING_MODE=shadow` (default) returns the
original's results and reports Rust mismatches; `new` switches to Rust; `old` turns Rust off.
The public API does not change. PHP, C#, PowerShell and Swift have no shadow module: `shadow`
refuses them and names what to do instead once `diff` passes (require or compile the generated
wrapper in place of the original; for PowerShell, `enable`).

For TS/JS, Python and PowerShell, `rust-anything enable <crate>` switches a gated unit on in place instead: one
marked block in the original files rebinds its functions to Rust for every caller.
`rust-anything disable <crate>` removes it byte for byte; `RUST_ANYTHING_UNIT_<NAME>=original`
runs the original for one run. Ask the user before enabling: it edits their source files.

## 5. Done means gate passes

```sh
rust-anything gate <crate>
```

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
decides to use them, after reading what they cover: `--accept-known-diffs`,
`--accept-smaller-recording`, `--accept-dropped` and `record --allow-dropped`, `--float-tolerance`
(above `1e-6` also `--allow-large-tolerance`), `--ignore-key-order`, `record --no-messages`, and
`enable --force`. Do not
write a `[[size]]` decision, add lines to `known-diffs.jsonl`, delete `recorded-from.json` or a recorded case, or lower
`go --min-cases` to get a pass. Each loosening is printed on the first line of the verdict; quote
it in your report. A pass whose `comparison` line lists a tolerance, accepted differences or
dropped inputs is a weaker pass: say so.

Then report to the user, and **wait for their go-ahead before the next unit**:

- what changed (files, functions, bridge, batches),
- gate output, diff counts and bench numbers,
- behavior differences or risks left (e.g. error messages differ, a napi `String` refuses lone
  surrogates), and what is left in the plan.
