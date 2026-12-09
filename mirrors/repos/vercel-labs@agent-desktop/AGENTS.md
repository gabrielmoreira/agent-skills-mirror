# AGENTS.md

Guidance for AI coding agents working in this repository.

agent-desktop is a tool that AI agents invoke, not an agent. It is a Rust CLI and C library that reads native
accessibility trees and returns structured JSON with ref-based element ids. The observe-act loop lives in the
calling agent. It never embeds an LLM and has no GUI or interactive prompt. It does not automate web pages (use
agent-browser). It cannot see UIs that expose no accessibility tree.

## Critical: fixes must be application-agnostic

Every fix must work through the platform's shared accessibility and lifecycle contracts across applications.
Never add app-specific branches keyed by app names, bundle IDs, executables, window titles, or a known app's UI layout.
Use observed capabilities, roles, ownership, and process identity in the shared platform adapter. Preserve safe failure
when the platform cannot establish the required identity or capability. Verify changed behavior against multiple real
apps and relevant UI toolkits; one app passing does not establish platform-wide correctness.

## Commands

`bash scripts/verify.sh` runs the host-scoped gates: source rules, architecture, clippy and library tests, with the
same package set the pre-commit hook uses. `--full` adds every host test target, `--test NAME` runs one test,
`cross` checks core isolation and cross-compiles, and `e2e` and `perf` cover the macOS harnesses. A platform adapter
compiles only on its own OS; never pass `--workspace`.

## Architecture

```
crates/core/     agent-desktop-core: PlatformAdapter trait, shared types, command implementations
crates/macos/    agent-desktop-macos: AX API
crates/windows/  agent-desktop-windows: UI Automation
crates/linux/    agent-desktop-linux: AT-SPI
crates/ffi/      agent-desktop-ffi: cdylib and the committed C header
src/             the agent-desktop binary: cli/, dispatch/, batch/, command_policy/, mcp/
skills/          agent skills, compiled into the binary
tests/           golden fixtures, E2E harness per OS, FFI smoke tests
probes/          raw platform measurements; FINDINGS.md rows are citable evidence
apps/docs/       Geistdocs site served at agent-browser.dev/desktop
```

Dependency inversion is the non-negotiable rule. Core defines `PlatformAdapter` and every shared type; platform
crates implement it; only `src/` and `crates/ffi/` wire a platform to core. `scripts/check_architecture.py` enforces
the boundaries, layout and capability placement. Core must run on every OS: a `#[cfg]` branch that no CI lane
executes is a hypothesis, not shipped code, so add a lane or move it behind `PlatformAdapter`.

## Refs and state

- Refs are snapshot-qualified (`@s8f3k2p9:e1`) and allocated depth-first. Only the qualified form is accepted as
  input; a bare `@e1` fails with `INVALID_ARGS`.
- An element gets a ref when its role is interactive (`INTERACTIVE_ROLES` in `crates/core/src/tree/roles.rs`) or it
  advertises a primary action. `SetFocus`, `RightClick` and `ScrollTo` alone do not qualify.
- A ref resolves from its capture proof: role plus every recorded stable field, counted over one complete
  observation of the window it was captured from. Control values and bounds are never identity. Zero live matches is
  `STALE_REF`, two or more is `AMBIGUOUS_TARGET`, and a ref that was not unique at capture is refused before the
  application is read. A proof that is not unique in the window may instead be unique below its nearest ancestor
  whose own proof is; the ref records that chain in `scope.chain`.
- All state lives under `~/.agent-desktop` (`AGENT_DESKTOP_HOME` relocates it). A session is selected by
  `--session`, then `AGENT_DESKTOP_SESSION`, then none; `session start` does not activate a session for later
  processes. Snapshot lookup never searches another session's namespace.

## macOS adapter gotchas

- macOS reuses `AXUIElementRef` pointers across sibling branches. Guard traversal with an ancestor-path set, never a
  global visited set, or real subtrees disappear.
- `AXElement` keeps its pointer `pub(crate)` to prevent a double free. `Clone` must `CFRetain` and `Drop` must
  `CFRelease`.
- Read attributes in batches with `AXUIElementCopyMultipleAttributeValues`, not one call per attribute.

## Output contract

Every command prints one JSON envelope. `docs/json-output.md` is the contract, and golden fixtures plus the binary
contract tests pin it. Never add an unconditional success flag: pointer, drag, clipboard, close-app and window
commands return the adapter's `OperationReport`, and an action reports only what a postcondition read proved.
