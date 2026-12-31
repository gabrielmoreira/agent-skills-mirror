# Whole app to a pure Rust app

The goal: a standalone Rust app that does what the original does, with the original kept only as
reference. The app stays runnable at every step: a Rust **front door** owns the entry point early
and hands whatever is not ported yet to the original, units move to Rust one at a time through
steps 1 to 5 of [SKILL.md](SKILL.md), and the **lift** at the end removes the fallback. The user
makes the decisions; you find the facts.

Everything you write for the port lives in `<repo>/rust/`: `MAP.md`, `DECISIONS.md`,
`GLOSSARY.md`, `HANDOFF.md`, `RULES.md`, `research/`, `app-cases/`, the unit crates, and the `app/`
crate.
Why this shape, with sources:
https://github.com/erkamyaman/rust-anything/blob/main/docs/research/whole-app-port.md

## The map

A whole-app port outlasts one session, so `rust/MAP.md` carries it between sessions: the goal,
an index of the ADRs in `DECISIONS.md`, every unit of the plan with its state (`open`,
`claimed by <session> <date and time>`, `done`), open questions, and what is out of scope. Write
it after the grilling and keep it current; it points to the other files and never copies them.

A session **claims** one unit in the map before it starts, ports that unit, and marks it `done`
with its gate and replay results. A claim names the cases it means to close and the paths it will
change (`rust/<crate>/`, `rust/app/src/units/<unit>.rs`). Before editing, read the other claims
and pick a unit whose paths do not overlap; a claimed unit belongs to its session. A claim informs
and never locks: renew its time at each checkpoint, and a claim not renewed for two hours has
lapsed, so another session may take the unit and says so in the map. A new session starts by
reading `MAP.md`, then `HANDOFF.md` when there is one.

`rust-anything map --write` generates `rust/PORT_MAP.md` from the crates themselves: functions in
Rust and kept in the original, cases, last `diff`, glue that still falls back, units not ported,
and ports whose original changed upstream. A gate that "passed in the log" was not checked on this
machine: run `gate` before you rely on it. Run it at each checkpoint and check `MAP.md` against
it; the generated file is the measured state, `MAP.md` is the plan and the claims.

## 1. Grill the user

Interview the user until every decision the port depends on is settled. Map them as a **design
tree**: each decision branches into the ones that hang off it. Ask in **rounds**: a round is the
whole **frontier**, every decision whose prerequisites are already settled. Number each question,
give your recommended answer, and word it so "yes" accepts the recommendation:

```
❓ **Q1** - **<title>**: <question, with the choices>

➡️ <recommended answer>
```

Wait for the answers, recompute the frontier, ask the next round. A question that depends on
another open question waits for a later round.

Facts are yours to find, never the user's: run `analyze --whole-app` and `profile`, read the code,
and send subagents for the rest. `analyze --whole-app` gives the shape and entry points, every
dependency with its crate and fit, the pieces in port order, and a numbered list of decisions with
a recommended answer (keep units, blocked units, dependencies with no or partial crate, tangled
units): start the tree from them. Questions downstream of a running lookup wait; ask the rest now.

Seed branches (the tree grows from the answers):

- **Shape**: CLI, HTTP server, worker, library, desktop or UI app. Which entry points.
- **Scope**: every feature, or drop dead and deprecated ones. `keep` units (UI, editor code):
  their Rust replacement, or the part that stays outside Rust.
- **Equivalence bar**: byte-for-byte output, or equal after normalizing (key order, float
  formatting, whitespace, error text). Exit codes, error messages, log lines. For numeric code, a
  float tolerance (`--float-tolerance` on `record` and `app record`, e.g. `1e-9`), or the same
  state after N steps.
- **Compatibility**: config files, environment variables, on-disk and wire formats, CLI flags,
  HTTP routes and status codes that must stay the same.
- **Dependencies**: a Rust crate for every external dependency the plan lists, most of all fit
  `none` or `unknown`. Async runtime, HTTP framework, database layer.
- **Targets**: platforms, minimum Rust version, packaging, binary size or speed goals.
- **Checkpoints**: when you stop for the user's go-ahead (default: after each wave of the plan).
- **Cutover**: switch at once, or run the Rust app beside the original first.

Done when the frontier is empty and the user confirms you share one understanding (when nobody can
answer, [SKILL.md](SKILL.md) says how to go on). Write every decision to `rust/DECISIONS.md` as a
short ADR, one section each, numbered in order and never renumbered; it is the source of truth for
the rest of the port:

```
## ADR-007: Keep the config file format
Status: accepted (2026-11-16)   (later: superseded by ADR-012)
Context: <the facts that forced the choice>
Decision: <what we do>
Consequences: <what it rules in and out>
```

A changed decision gets a new ADR that supersedes the old one. Start `rust/GLOSSARY.md` beside it:
each of the original's domain terms, its meaning, and its name in Rust (type, module, function),
so every unit names the same thing the same way. Add to it as units bring new terms.

## 2. Research, in the background

For each dependency and framework decision, and each risk the plan flags as `high`, send a
background subagent to research it against **primary sources** only: the source library's own
docs and code, docs.rs, the crate's repository, language specs. Each writes one file,
`rust/research/<topic>.md`, citing the source of every claim and listing the semantic traps it
found.

Keep working while they read: only units that depend on a pending topic wait for it. Read a
topic's file before porting any unit it covers.

## 3. Record the whole app

Capture what the app does from the outside, so every later build is held to it:

- **CLI**: arguments, stdin and environment in; stdout, stderr, exit code and files written out.
- **HTTP server**: requests in; status, headers that matter and bodies out.
- **Library**: the public API, through `rust-anything record` on each unit: there is no process
  to replay, so skip `app record`; the units' recorded cases are the proof.

Inputs: the app's tests, examples and real workloads, its error paths (bad input, missing files,
failed calls), and the semantic traps: non-ASCII and emoji strings, negative division and
modulo, integer overflow, large and tiny floats, map and set order, regex lookaround.

Run the original twice on every case. Where its own runs disagree, the difference is **noise**,
and `app record` sorts it into three kinds, each listed by case:

- `values`: parts of lines changed (timestamps, ids). They became `[..]` wildcards.
- `order`: the same lines in another order (hash maps, concurrency). Replay compares them in any
  order, but the port must produce exactly those lines.
- `lines`: a different number of lines. That stretch became `...`, which matches anything.

Never accept noise silently: an `order` or `lines` case is exactly the behavior that can change
for real in a port. Ask the user about each one in the grilling (is the order part of the
contract? should the output be sorted?), and narrow a `lines` wildcard by hand, or with an input
that makes the output stable, where you can. Normalize noise in the case, never in the port.

<!-- skillunit:start cli-app-record -->
Run `rust-anything app record <repo> -- <command that runs the original>`. It runs the
app's documented examples, `--inputs` and traps twice. Use `--no-traps` to skip the traps
and `--normalize` for named noise. `--fresh <path>` copies a snapshot into a clean working
directory before every CLI case or each HTTP server start. `--no-fresh` clears this setting.
If it warns that an error names a path in the repository, record again with the `--fresh` values
it prints: otherwise the port is compared with the original's crashes. If it only lists documented
examples that failed, check whether they should fail. Files a server writes are compared only through `--db-dump`.
Use `--sandbox` to isolate the original. On Linux, `--sandbox` cannot run with `--http` or
`--effects` because the server and effect sinks need loopback.

- CLI cases are trycmd files in `rust/app-cases/`. Use `--stderr` with `exact` or `status-only`
  for failing commands.
- For servers add `--http`. The server takes the port from `PORT` or `{port}`. Use `--port`
  for a fixed port, `--arg` for server arguments, and `--ready "GET /health"` with
  `--ready-timeout` to check startup. For HTTP status 400 and above, `--error-bodies`
  accepts `exact` (default) or `status-only`. Requests come from documented `curl` lines
  and `--inputs`, and are saved under `rust/app-cases/http/`.
- For email, webhooks or API calls, use `--effects http,smtp` with `--effect-env VAR=KIND`
  for connection settings and `--effect-response` for canned HTTP replies. Use `--db-reset`
  and `--db-dump` for a database. Ask the user for the commands when it is not a local file.
- If replay fails only on a SQLite file the CLI writes (`file data/app.db (binary)`) and the dump
  matches, the data is the same and only the file's bytes differ (another SQLite version or page
  size can do that). `--dumped data/app.db` compares the file by the dump instead. It drops a
  comparison, so ask the user first; over MCP only they can set it.

Run `rust-anything app replay <repo>` and confirm the original passes 100% of cases.
<!-- skillunit:end cli-app-record -->

A PHP server runs as `php -S 127.0.0.1:{port} router.php`; a C# app is recorded built
(`dotnet out/app.dll`, a server with `--urls http://127.0.0.1:{port}`). Flags are saved in `rust/app-cases/rust-anything.json`; see
[Saved settings](https://github.com/erkamyaman/rust-anything/blob/main/docs/whole-apps.md#saved-settings-rustapp-casesrust-anythingjson)
for which settings stick, merge, or clear on re-record.

When later HTTP requests need an ID returned by an earlier one, use the opt-in
[response bindings](https://github.com/erkamyaman/rust-anything/blob/main/docs/whole-apps.md#requests-that-depend-on-a-previous-response)
in the inputs file: capture the ID, bind later path segments, and check response references.
Keep business fields in the comparison; do not normalize an entire response to hide the ID.

Then list what the original offers and what no case exercises yet:
`rust-anything obligations <repo> --evidence`. Every obligation without a case comes with a
candidate input: write the entries (lines for `--inputs`) and record again. A family listed as
`enumerated` or `none-found` (commands, flags, routes, environment variables, error paths) is not
proven complete: the detectors list what they recognise, and the user attests the rest. When
the original is out of sight (an ignored `reference/` folder, an executable with no extension) or
its language is detected wrong, write `rust/obligations-source.toml` with `lang = "python"` and
`entry = ["reference/tool"]`: `obligations`, `--check` and `app lift` all read it. Commands and
flags behind a dispatch the detectors cannot follow (a table of handlers, `getattr`) go under
`commands` and `flags` in the same file, read from the original's source. The obligations cover
the code `analyze` plans: the published code by default, so a private package of scripts is not
listed. For a port of part of the repository, put the `analyze` options in the same file
(`package = ["tool"]`, `include = ["src/**"]`, `exclude = ["scripts/"]`) so `obligations`,
`--check`, `waive`, `attest`, `app record` and `app lift` all read the same scope.

## 4. Build the front door

Create `rust/app`, which owns the entry point from now on, with the argument parser, config
loading and server setup from `DECISIONS.md`. Everything it does not handle yet falls back to the
original:

- **CLI**: run the original with the same arguments, stdin and environment, and pass its output
  and exit code through.
- **HTTP server**: proxy every route not ported yet to the original server.
- **Library**: a Rust crate with the public API; the original package keeps its callers and
  reaches each unit's Rust through the unit's shadow drop-in.

`rust-anything app front-door <repo>` scaffolds it and replays it: for a CLI a clap parser from
the recorded commands and flags, for a server an axum app that starts the original on a port of
its own and proxies to it, for a library (no `main`, no server, or `--library`) a library crate
that lists every unit's exports. `replay` against the front door must match 100% before any unit
moves. Count the fallbacks: the **fallback rate** is the share of cases (for a library, of public
exports) the original still answers, and it only goes down. The code in `rust/app` is yours once
scaffolded: `front-door` never overwrites it. If it reads a CLI or server as a library and finds
no exports, record the app first. For a library, check that you passed its root folder.

## 5. Port every unit

Follow the plan's waves, lowest first, so every unit's dependencies are already Rust; take a
tangled core in one large piece rather than writing glue around it. Claim the unit in `MAP.md`,
and run `rust-anything rules <repo>` first: `rust/RULES.md` holds every behavior the user has
corrected so far, and the port keeps each one. When the user corrects behavior, add it with
`rust-anything rules <repo> --add "<rule>"` before going on. Each unit goes through steps 1 to 5
of SKILL.md with `--end-state scaffold` (the lift deletes its bindings), then:

1. Wire the unit into the front door, and stop falling back for what it covers:
   `rust-anything app wire <repo> <unit> --command <name>` (the app's own name as the command
   takes argv that names no command: no arguments, unknown commands). For a server,
   `--route 'GET /users/{id}'` (axum syntax; `/path` for any method, `*` for every route no
   other unit answers). Write the glue in `rust/app/src/units/<unit>.rs` (read the arguments or
   the request, call `<crate>::port`, answer what the original answers: output and exit code, or
   status, headers and body), then run `app wire <repo> <unit>` again. A CLI unit is reached
   through whole commands only: for a unit of helpers (an escaping function, a parser), wire the
   commands that call them and write those commands' Rust code in the glue; never answer a
   command in `rust/app/src/main.rs` before `units::dispatch`. For a library,
   `app wire <repo> <unit crate>` with no command or route: the unit's exports become a module of
   `rust/app`, and `wire` writes the unit's shadow; change the original package to import the
   shadow in place of the unit, so its callers reach the Rust.
2. `wire` replays: 100% again, and a lower fallback rate.
3. Keep the **kill switch** `wire` adds: `RUST_ANYTHING_UNIT_<NAME>=original` sends the unit back
   to the original, until the lift (a C library's shadow switches at build time instead).

When `replay` goes red, fix one case at a time: `rust-anything app replay <repo> --build <build>
--case <name>` reruns only the case the report names (a library: only that unit), in seconds and
the same way every time. Read its diff, form one hypothesis, change the port, rerun that case
until it is green, then run the full `replay` so the fix broke nothing else. The report's "Distinct differences" table
groups the failing cases that differ the same way; `app replay --redact` writes it as shapes only,
for sharing.

Units in one wave do not depend on each other, so a wave can go **in parallel**: you coordinate,
and give each unit to its own subagent with the unit id, the `MAP.md` claim, and the files to read
(`DECISIONS.md`, `GLOSSARY.md`, the unit's research). Each runs steps 1 to 5 of SKILL.md and
returns its gate and diff results. Before wiring a unit, have a fresh agent (a different model
when you can) review its port against the original, as step 5 of SKILL.md says; then wire the
units one at a time and replay after each. Keep fixing and finding apart: the subagents close the
failing cases, and a separate pass runs `fuzz --keep` and `app shadow --keep` for new ones. Turn
every mistake a subagent made into a rule for the next: an ADR, a glossary entry, a test, or a
port rule (`rules --add`), so the next unit cannot make it again.

Translate faithfully first, with the original's structure, types and error paths; make it
idiomatic only after `replay` passes, and run `replay` again. Where the original returns or throws
an error, return an error: `unwrap`, `expect` and `panic!` are for states the original also
treats as impossible, marked `// INFALLIBLE: <why>`; `gate` fails on any other in a function whose
original returns an error, and on an error path no recorded case reaches.

Stop at the checkpoints from `DECISIONS.md`, and report the units done, gate results, `replay`
results, the fallback rate, what is left, and the number of blockers `rust-anything obligations <repo>
--check` lists. At each checkpoint, update `MAP.md` and write
`rust/HANDOFF.md` for a fresh session: where the port stands (fallback rate, the wave, the next
unit), what is in progress or broken, and links to `MAP.md`, the ADRs that matter now and the last
replay report, plus the skill to load next (this one). Point to files; copy nothing from them.

## 6. Lift to a pure Rust app

When the fallback rate is zero, every unit passes `gate` and `rust-anything obligations <repo>
--check` lists nothing, run `rust-anything app lift <repo>`. It refuses until the first two hold
and lists the blockers it found (cases still falling back, by name, or for a library the exports
still only in the original; glue still a stub; units failing gate). It also refuses while the
obligation registry is open (`rust-anything obligations <repo> --check` lists everything, and the
`obligations_check` tool says the same). A failure before those checks (no front door, a crate
that cannot be found, a gate error) stops with its own error and says nothing of the registry:
run `obligations --check` yourself. There are four kinds of blocker, and for each one you record a
case that really exercises it first; what no case can cover goes to the user, who waives it,
attests the family or binds cases to it (see the rules below):

- an obligation without a case;
- a family that is not attested, or whose attestation no longer matches the ledger;
- an expected file with a `...` line (narrow it with an input that makes the output stable);
- a fallback outside the registry (see below).

Before the lift, collect the fallbacks the front door still sends to the original: run it next to
the original with `RUST_ANYTHING_FALLBACK_JOURNAL=<file>` set, over the real workload, then
`rust-anything obligations fallbacks <journal> --repo <repo> --write --inputs <file>`. The stored
`rust/obligations-fallbacks.jsonl` holds command lines as typed, so review it before committing.
A journal never holds a stdin or a body: complete those entries by hand in the `--inputs` file,
record them, and the fallback is explained by a case.

Then, on a copy first, the lift:

1. Deletes the fallback path and the kill switches.
2. Turns each unit crate into a plain library of `rust/app`: no `cdylib`, bindings, generated
   wrappers or shadows; `rust/app` calls `port.rs` through the glue (a library re-exports it).
3. Works the lift checklist: assets read at run time or asset folders not embedded (warnings to
   act on), every target in `DECISIONS.md` built or checked where it is installed, and
   `rust/app/tests/app_cases.rs`, which runs `rust/app-cases` with trycmd on `cargo test`, so CI
   runs replay with nothing but cargo (for a server, run `app replay --build <binary>` in CI;
   a library's cases ran through the bindings the lift removes, so turn the ones that matter
   into Rust tests). For a library it also lists files of the original that still import the
   shadows: point them back at the original's own modules, which stay as reference.
4. Runs fmt, clippy `-D warnings` and `cargo test` on every unit crate and on `rust/app`, then
   `replay` on the pure binary (a library: builds it as one crate, with every `port.rs` as it was
   when its cases matched).

Only when everything passes are the changes written back; a failure leaves the repo as it was
and names the copy to look at. Fix each `warn` line and each skipped target (packaging and
release are yours), then report them to the user.

## 7. Prove the app, then cut over

`app lift` ends with `replay` against the pure Rust app; run `rust-anything app replay <repo>
--build <path to the binary>` again after any change, and `cargo test` in `rust/app` in CI: every
case matches to the bar in `DECISIONS.md`. A library is proved before its lift: every unit's
`app replay` at 100%; after it, `cargo test` and the Rust tests you added. A mismatch is a bug in the port, never in the cases;
change a case only with the user's approval, and record why in `DECISIONS.md`.

Before a CLI command that writes files goes live, run `rust-anything app handoff <repo> --build
<binary>`: the build reads what the original wrote, and the original reads what the build wrote (a
rollback). First run it without `--build`, which must find no difference. Tell the user which
writes it lists as not checked.

To keep up with the original after that, run `rust-anything app drift <repo>` (in CI too): it
replays the original and the build against the cases and lists documented examples no case
records. Cases the original changed mean `app record` again, then port the change; a port
regression is a bug in the port.

After the lift, the Rust app no longer has to mirror the original's structure: the cases check
behavior at the app's edges, not its internals. Offer the user a reshape pass (merge units that
only existed because of the old layout, replace ported workarounds with idiomatic Rust, drop
indirection the bridge needed), one change at a time, with `app replay` passing after each.

For a server, offer to check the build on live traffic before the cutover: `rust-anything app
shadow <repo> --build <binary> --listen <port>` in front of the original (or `--upstream
HOST:PORT` for one already running) answers every request with the original and logs the build's
mismatches as shapes in `rust/app-cases/shadow/mismatches.jsonl`. With `--keep`, each mismatching
request goes to `rust/app-cases/shadow/inputs.jsonl`; `app record --inputs` on it turns them into
cases to fix with `app replay --case`.

For nondeterministic dependencies, check whether the installed CLI supports `app shadow-replay`. Capture approved samples once and replay offline with an independent expected count. Change a request and confirm the runner withholds its reply. For client ports use `app client-check` with separate measurements from both implementations. Never infer coverage from a generated plan alone.

<!-- skillunit:start cli-app-shadow-sampling -->
Use `--path-prefix /v1` or `--sample-every <N>` to restrict `app shadow` comparisons to
eligible `GET`, `HEAD` and `OPTIONS` requests. `--requests <N>` stops the proxy after N
parsed requests, including those excluded from comparison.
<!-- skillunit:end cli-app-shadow-sampling -->

<!-- skillunit:start cli-app-capture-inspect -->
To capture traffic with only the original server running, start
`rust-anything app capture --upstream <IP:PORT> --out <dir>`. Choose `--listen <port>`
or let the tool pick a free loopback port. Send clients to the listener address printed
on stderr. It forwards requests to the upstream and saves only metadata in `trace.jsonl`
by default. For synthetic traffic, `--save-cases` saves plaintext replay fixtures.

Review the capture offline with `rust-anything app inspect <dir>`. Filter with `--method`,
`--status`, `--min-ms` and `--limit`. Use `--show-case <N>` without those filters only
for an exchange saved with `--save-cases`. Skipped exchanges have no fixture to show.
<!-- skillunit:end cli-app-capture-inspect -->

Report to the user: replay results, gate results for every crate, speed against the original, and
every known behavior difference. The user decides the cutover. Leave the original in place as
reference until they say otherwise.

Do every cutover step you can yourself. For the steps only the user can do (deploys, DNS, secrets,
store listings, switching production traffic, retiring the original), write `rust/cutover.sh`: an
interactive bash script that walks them through one step at a time, says what to do and where,
waits for Enter, checks the result where a command can (the new binary answers, a health route is
up), and offers the way back at each step (the original kept beside the new app). Tell the user
to run it.

## Rules

1. Never declare the port finished, propose the switch-over or write a final report while
   `rust-anything obligations <repo> --check` lists a blocker or fails. The report gives the exact
   count of blockers AND the list of what a decision closed instead of a case: the items waived,
   the families attested and the obligations bound by hand. The `obligations_check` tool returns
   them as `waived`, `attested` and `closed_by_binding`; with the CLI, read `obligations <repo>
   --check --json` (`waived`, `attested`) and `obligations <repo> --evidence` (the entries in the
   state `declared`).
2. Never run `rust-anything obligations waive` or `obligations attest` on your own initiative,
   and never write a binding on your own either: waiving an obligation, attesting a family and
   binding cases to an obligation are the user's decisions, and the reason is theirs. Present
   each item to the user (its id, what it is, the candidate entry; for a binding the obligation,
   the case and the reason); the user decides item by item. Never use a `*` pattern to waive what
   the user has not seen.
3. Never delete or hand-edit `rust/obligations-decisions.toml`, `rust/obligations-fallbacks.jsonl`
   or the ADRs that `waive` and `attest` wrote in `rust/DECISIONS.md` (the ADRs you write yourself
   in step 1 are yours). A binding is one `[[bind]]` table in `rust/obligations-bindings.toml`
   with three keys, all required: `obligation` (an id from the ledger, bound once), `cases` (a
   non-empty array of case references: `cli:<name>`, `http:<name>` or `unit:<crate>:<line>`, of
   cases that exist and are not skipped) and `reason` (why the cases exercise the obligation).
   It holds even for a case that failed or never reached the obligation, and it leaves no ADR and
   no decision entry: that is why it is the user's call, to be written only on their yes and
   never to a case that fails or does not reach the obligation.
4. Never change a recorded case to make a port match; changing one needs the user's approval
   (step 7). Narrowing a `...` wildcard or normalizing noise in a case (step 3) is not that: it
   follows the user's answer on each `order` or `lines` case.
