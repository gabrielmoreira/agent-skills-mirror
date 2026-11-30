# A new app in Rust, spec first

There is no original to record, so the user's approved examples are the ground truth. You write
the cases and the code; `spec check` decides when the app is done, and only the user approves
cases. CLIs today; libraries and servers come later.

## 1. Start it

```sh
rust-anything new <dir>                # a binary crate with spec/ (or --name <bin>)
```

```
<dir>/
  Cargo.toml, src/main.rs     main fails every case until you write the app
  spec/SPEC.md                what it does, what it does not, open questions
  spec/RULES.md               corrections (`rust-anything rules <dir> --add "..."`)
  spec/cases/                 the cases: <name>.toml, <name>.stdout, <name>.stderr, <name>.stdin
  spec/approved.json          written by `spec approve`, never by you
```

## 2. Write the spec with the user

Ask, one question at a time, until SPEC.md answers each of these: what goes in (arguments,
stdin, files), what comes out (stdout, files, exit codes), what happens on bad input, and what is
out of scope. Use the user's words. Every question they leave open goes under
`## Open questions` as `- [ ] the question`; when they answer, write `- [x] the question: the
answer`. `spec check` does not call the app done while one is open. Do not guess an answer and
build on it.

Keep a short plan in plain words (3 to 7 steps) and update it as you go.

## 3. Write the cases, then stop for approval

A case is one run of the app. `hello` is an example: replace it.

```toml
# spec/cases/add-two.toml
bin.name = "calc"
args = ["add", "2", "3"]
status.code = 0
fs.sandbox = true
```

Its expected output goes beside it: `add-two.stdout` (`5` and a newline), `add-two.stderr`, and
`add-two.stdin` for input. A side without a file is not compared. Files the app reads go in
`add-two.in/`, files it must write in `add-two.out/`.

- Start from the user's own examples, then the edges: no arguments, empty input, non-ASCII text
  (`İstanbul`, `straße`, emoji), large numbers, a missing file, a bad flag. One behavior per case.
- Show the user every case (arguments, input, expected output and exit code) and ask them to
  approve in their terminal:

  ```sh
  rust-anything spec approve <dir>                 # all cases
  rust-anything spec approve <dir> --case add-two  # one
  ```

  There is no MCP tool for this step, and you do not run it: the approval is the user's. A case
  nobody approved never makes the app done, even when it passes.
- **Wait for the approval before writing the app.**

## 4. Write the app until `spec check` says done

```sh
rust-anything spec check <dir>              # or the spec_check tool; --case <name> for one case
```

It builds the app, runs every case against the binary, runs fmt, clippy with warnings as errors,
`cargo test`, the `unsafe` audit and a `todo!`/`unimplemented!` scan, and prints `Next:` with the
one step to take. It is the only verdict: run it after each change, and do not tell the user the
app works until it says done.

- A failing approved case means the code is wrong. Fix the code, never the case.
- If you think an approved case is wrong, show the user why. Only they change it: after an edit,
  the case fails as "changed since approval" until they approve it again. Deleting an approved
  case fails the same way until they approve the spec without it.
- When the user corrects a behavior, add it as a rule (`rust-anything rules <dir> --add "..."`) and
  a case for it, and ask them to approve the case.
- When `spec check` says stalled (the last 3 changes to `src/` passed no more approved cases),
  stop editing. Show the user what still fails and ask: they may know the rule you are missing.
- Pick crates the way a port does: well-known, maintained, and say which and why.
- Add Rust unit tests for the logic you reason about; the cases are the proof, the tests help you
  get there.

## 5. Report

Tell the user: what the app does now, `spec check`'s counts, the crates you added, the open
questions answered, and anything you could not check with a case (timing, a network service,
a terminal UI). Then wait for their go-ahead before the next feature: each one starts again at
step 2 with new cases.
