# State machines in the app

Most of the app's behaviour is a handful of state machines: onboarding, signing in, connecting an AI, the updater,
a render, an agent's turn. When one is left implicit (worked out inline from several booleans each time it's needed),
three things go wrong at once: people can land on a screen that no combination was meant to produce, a developer
can't see the states without reading every branch, and an agent or test can only guess where the app is from which
screens have gone away. This page lists the machines (11-08) and the convention new ones follow.

## The convention

1. **A named union.** The states are a TypeScript union (`"idle" | "checking" | ...`, or tagged objects when a state
   carries data, as `AuthState` does). Never two booleans that mean one state.
2. **One pure derivation.** When the state is computed from other values, it's computed in one pure function in its
   own file (`phaseOf`, `firstSession`), not inline in a component. The component switches on the result.
3. **A test table.** Each state gets a row in a table test of that function. When a derivation replaces inline code,
   the test also keeps the old inline code as an oracle and checks every combination gives the same answer, so the
   refactor provably changes nothing (`src/onboarding/phase.test.ts`, 960 combinations).
4. **Visible to agents and tests.** A machine a driver needs to wait on renders a hidden marker:
   `<span aria-hidden className="sr-only" data-testid="NAME" data-text={state} />`. Drivers wait for a state by name
   instead of inferring it (`onb-phase` reads `app` once onboarding is over).
5. **Defined once across the host boundary.** A state the host reports and a screen reads is typed in
   `host/wire.ts` (types only, no imports; `tsconfig.app.json` includes that one host file), and both sides import
   it. Before 11-08 each was written out twice and could drift.

## The machines

| machine | states | where | status |
|---|---|---|---|
| onboarding phase | loading, finish-on-web, mac-setup-ai, mac-setup-project, step-&lt;step&gt;, app | `src/onboarding/phase.ts` | explicit since 11-08 (was inline over 8 values); marker `onb-phase` |
| first session | the coach's moments after the first project | `src/onboarding/first-session.ts` | already the pattern: pure derivation + tests |
| raea sign-in | signed-out, waiting (code, url), signed-in, failed | `host/auth.ts` `AuthState` | tagged union |
| link code / made.app sign-in | waiting, signed-in, failed (null before asked) | `host/onboard-account.ts`, `host/onboard-ai.ts` → `wire.ts` `Link` | single-sourced 11-08 (was written 3×) |
| AI connect | install, login, handshake, ready, failed (+ part) | `host/onboard-ai.ts` → `wire.ts` `Connect` | single-sourced 11-08 (was written 2× in clean files; `src/plugins/data.ts` has a third copy, not yet moved) |
| agent login | waiting, done, failed | `host/acp/login.ts` `Login` | named union |
| updater | off, idle, checking, current, downloading, ready, failed | `host/update.ts` → `wire.ts` `UpdateStatus` | single-sourced 11-08 (was written 2×) |
| first-run fetches | waiting, ready, failed per tool (git, uv, registry) | `host/onboard.ts` `Fetch` | named union, host-only |
| telemetry sharing | usage on/off, crashes on/off | `host/telemetry.ts`, raea-api `usage.ts` | two independent switches, not a machine |

Left as local component state on purpose: a button's busy, a confirm dialog's open, a form's error. They're one
boolean each, local to one component, and a shared abstraction would cost more than it saves.

## Outside the app

The same convention, in the language at hand:

| machine | states | where |
|---|---|---|
| Ideate's voice | off, error, speaking, connecting, muted, listening | `apps/dashboard/voicelive.js` `voiceState`, every combination in `test/voice-echo.test.ts` |
| a job on a render server | waiting, running, leaving, gone | `sdk/cloud/deploy/host/jobs.py` `MOVES`, `sdk/cloud/test/farm_host.py` |

## Next

- `src/plugins/data.ts` keeps its own copies of `Probe` and the connect phase; move them to `wire.ts` when its owner
  is next in that file.
