# Sandboxing code an agent wrote

Code a model wrote is untrusted input. It never runs on the worker, the host or any machine that holds secrets.

## The sandbox

- An isolated runtime: a WebAssembly runtime with a capability model, a throwaway container or a short-lived virtual
  machine. Pick the one that runs the languages you need. Test each language before you promise it.
- Network denied by default. Allow named hosts only, per task, through an egress filter that logs every request.
- No environment secrets, no cloud credentials and no access to the agent's own tokens.
- Inputs mounted read-only. One scratch folder is writable and is deleted after the run.
- Caps on wall time, CPU, memory and output size (defaults: 30 seconds, one core, 256 MB, 1 MB of output; change
  them to fit). Hitting a cap ends the run with a named outcome.

## The run

1. Record the code's hash, the language, the allowed hosts and the caps before it starts.
2. Run it. Capture standard output, standard error and the exit code.
3. Treat the output as untrusted data: validate its shape before any other step uses it, and never execute it.
4. Write the outcome: `ok`, `failed`, `timeout`, `over_memory`, `blocked_egress` or `over_output`.

## Decision rules

- The code needs a host that is not on the allow list: stop and ask a human. Never widen the list from inside a run.
- The code asks for a secret: refuse. Pass the result of a trusted call in as data instead.
- The same code fails the same way twice: stop retrying and report it.

## Review

The sandbox design, the egress rules and any change to the caps get an independent security review before they go
live.
