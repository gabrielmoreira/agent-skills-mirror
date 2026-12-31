---
name: network-policy
description: How a session sandbox's outbound network is restricted and enforced: kortix.yaml `environments.<name>.network` (allow / deny / residential_proxy), compiled by apps/api and enforced by Platinum on the host. Load before changing anything in that path (packages/shared/src/sandbox/network.ts, apps/api session-network*, the Platinum provider's network calls, the `## Network` prompt section), when a session refuses to start with `[network-policy]`, when an agent reports a blocked host, or when verifying egress enforcement.
---

# Sandbox network policy

A session's outbound network is its agent environment's `network` in
`kortix.yaml`. Kortix compiles it; **Platinum enforces it on the host**, outside
the guest. Nothing in the sandbox can turn it off.

| `network` | Platinum policy |
| --- | --- |
| omitted | none (open internet) |
| `allow: [...]` | `allow_out: [entries + Kortix hosts]`, `deny_out: ["0.0.0.0/0"]` |
| `deny: [...]` | `deny_out: [ranges]` (each `/8` or narrower) |
| `residential_proxy` | `residential_proxy: { bypass: [Kortix hosts], country? }` |

## The path

1. **Schema.** `packages/shared/src/sandbox/network.ts` holds the entry rules
   (`classifyNetworkEntry`), the validator (`networkProblems`) and the compiler
   (`compileNetworkPolicy`). The manifest validator, the CLI and the API all
   use it. `packages/manifest-schema/src/environments.ts` validates the
   environment. A broken environment is dropped and every agent on it is
   turned off (`usableManifest`): a typo never becomes open internet.
2. **Resolve.** `apps/api/src/projects/agents/parse.ts` puts the agent's
   environment and `network` on `AgentSpec`. Session create reads it with
   `networkFromLoadedAgents`, with no extra git read.
3. **Create.** `platform/services/session-network.ts` → `resolveSessionNetwork`
   compiles it and adds `kortixBoxHosts()`: the API (`KORTIX_URL`, which also
   serves git and the secrets relay), the LLM gateway, and the snapshot and
   config-archive stores. A restricted policy off Platinum throws
   `[network-policy]` and the session never starts. Platinum gets it in
   `POST /v1/sandboxes` (`network.allow_out/deny_out`), applied before the
   guest's first packet. The applied policy is recorded on
   `session_sandboxes.metadata.network_policy`.
4. **Change.** `projects/lib/session-network-apply.ts`:
   - `notifyBaseBranchMoved` on the default branch → `scheduleProjectNetworkApply`
     (10 s debounce) → every active and stopped session box of the project.
   - Resume (`resume-stopped-sandbox.ts`) and an agent re-point re-apply.
   - A box whose recorded policy equals the desired one costs no call.
   - `POST /v1/sandboxes/:id/network` replaces the whole policy, so the
     recorded residential option is resent with it.
5. **Tell the agent.** `CompiledAgent.network`
   (`packages/api-contract/src/runtime-relay.ts`) → pi's `networkSection`
   (`harness/pi/runtime.ts`) adds `## Network` to the system prompt. It updates
   with config convergence.
6. **Read.** `GET /v1/workspaces/:id/sessions/:sessionId/network` and
   `kortix sessions network` return the environment, the mode, the entries,
   the enforced policy and Platinum's blocked connections
   (`GET /v1/sandboxes/:id/network/blocked`, `null` where Platinum lacks it).
7. **Permissions.** Changing `environments`, `default_environment` or an
   agent's `environment` needs `project.sandbox.write`
   (`change-request-policy.ts`, `routes/agent-config.ts`).

## What Platinum enforces, and the limits

- nftables per tap plus a transparent egress proxy on :80/:443 that matches
  the TLS SNI or the HTTP `Host`. Clients that ignore `HTTP_PROXY` are covered.
- A domain covers ports 80 and 443 only; other ports match by address.
- IPv6 is refused under a restrictive policy; UDP/QUIC are dropped.
- DNS under `allow` goes to a host resolver that answers only allowed names
  (Platinum #3878), so DNS carries no data out.
- The policy of a running box changes in under a second. The Platinum repo
  documents the rest: `docs/networking.md`, `SECURITY.md`.

## Verify (real Platinum)

On a worktree stack (`pnpm worktree start <slug>`), with a synthetic user:

1. Commit `environments: { locked: { network: { allow: [pypi.org] } } }` and
   point an agent at it; start a session of that agent.
2. `GET https://<platinum>/v1/sandboxes/<ext>/network` shows `allow_out` with
   the Kortix tunnel host and `deny_out: ["0.0.0.0/0"]`.
3. Through the daemon's env-rpc `exec`: `curl https://pypi.org` → 200;
   `https://example.com` → `Could not resolve host` (DNS filtered under
   `allow`); a direct IP → refused; `kortix whoami` and
   `kortix workspaces clone` → work; `kortix sessions network` lists
   `example.com` under BLOCKED.
4. Send a prompt: the model answers (gateway reachable) and states the
   `## Network` section.
5. Change `allow` and commit: the running box takes it in ~13 s (10 s
   debounce + apply). Stop, change, start: the box runs the new policy after
   resume.

Measured on 2026-11-30, locally and on dev (Kortix dev runs on Platinum
production, `api.platinum.dev`): every step above passed.

## Triage

| Symptom | Look at |
| --- | --- |
| Session does not start, `[network-policy]` | The session's provider is not Platinum. Pin the workspace to Platinum or remove `network`. |
| Agent says a host is blocked | `kortix sessions network <id>`; add the host to `allow` by CR. |
| Policy did not change on a running box | API log `[session-network]`; `session_sandboxes.metadata.network_policy`; Platinum `GET …/network` `applied_at`. |
| Session cannot reach Kortix under `allow` | `kortixBoxHosts()` lacks a host the box calls: compare the box's `env` (`KORTIX_API_URL`, `KORTIX_LLM_BASE_URL`, download URLs) with `allow_out`. |

For certificate expiry on the in-guest secret proxy, see [secret proxy trust](references/secret-proxy-trust.md). That proxy is separate from the host network policy.

`references/gateway.md` is the earlier central-gateway design. It is superseded
by the Platinum host enforcement above; keep it for its threat model.
