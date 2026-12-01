---
title: Managed pi agents in Platinum; Kortix wraps them (the agent loop leaves the sandbox)
status: parked, intent only (Marko, 2026-11-30); research done, nothing built, 7 decisions open
owner: Marko Kraemer (decisions), agent sessions (build)
updated: 2026-11-30
---

# Managed pi agents in Platinum

## The intent (Marko, 2026-11-30)

Platinum gets a managed agents product built on pi. The agent loop runs as a
durable object ("Pi Durable" / "pi cloud"), not inside the sandbox. Every
sandbox interaction is a tool call into the sandbox. Kortix wraps the product:
it keeps the company layer and stops running its own agent runtime.

References he named:
[Cloudflare Agents, Pi harness](https://developers.cloudflare.com/agents/harnesses/pi/),
[Rivet, Pi Durable](https://rivet.dev/changelog/2026-10-07-introducing-pi-durable-for-rivet/),
[pi.dev](https://pi.dev/).

## Problem it solves

Today the loop lives in the box. kortixd (`apps/kortix-sandbox-agent-server`)
runs pi in-process next to the workspace. That costs:

- **Size and churn.** kortixd is ~47.1k LOC (plus ~33.8k LOC of tests), with
  314 commits from 2026-10-01 to 2026-11-30. apps/api adds ~52.7k LOC of
  sandbox and runtime orchestration (`projects/session-lifecycle` 15.6k,
  `sandbox-proxy` 9.4k, `platform` 9.1k, `snapshots` 8.0k, `projects/reaping`
  4.6k, `projects/session-open` 3.7k).
- **Two copies of every transcript.** pi's store sits on the box disk. The box
  posts it to Postgres every 5 s and at each turn end
  (`harness/shared/session-log-journal.ts`). Each new box restores it from
  Postgres before pi starts (`session-log-boot.ts`). Restore is ~2.8 s at p99
  (`stateless-sessions/`).
- **The loop dies with the box.** Wake, edge hangs, sandbox capacity and
  daemon version skew all stop a conversation. A daemon self-update path
  (`services/runtime-assets`, 2.7k LOC) and a runtime floor exist only for this.
- **A VM stays up while the agent only waits.** It waits on a person, a
  trigger or a model stream, and the VM bills for that time.
- **Credentials in the box.** `KORTIX_TOKEN`, an in-box LLM proxy and the
  egress shim (`services/egress-shim`, 1.6k LOC) all exist because the loop and
  its tools share one VM.

## What exists (verified 2026-11-30)

| Piece | Fact |
|---|---|
| pi | `@earendil-works/pi-*`, MIT. Kortix pins `1.4.0`. Latest is `1.7.0` (2026-11-27). Pi Durable (`@earendil-works/pi-durable`) shipped with pi 1.x. Cloudflare's `agents` SDK 0.34+ supports pi `~1.6.1`. |
| Pi Durable | One agent per durable object or actor. Transcript, inbox and tasks live in the object's SQLite (`pi_*` tables). Each step is checkpointed before the next one starts. Tools are registered JS functions; `replay: "safe"` reruns a tool after a crash. A watch streams chord deltas (`applyImmutable`). Marked experimental. No built-in approval step. Cannot delete a conversation. A model stream over 15 min can be cut. Roll-forward only across pi minors. |
| Rivet | Runs the loop in the backend actor. The sandbox is "just a set of tools": `read`, `write`, `edit` and `bash` go to a `SandboxProvider` (E2B, Daytona, Docker, custom). |
| Platinum Workers (`runtime: cell`) | A cell is a V8 isolate with a private SQLite database replicated to object storage. A stopped cell holds no memory. Platinum's celld fork supports Durable Objects with SQL, RPC, alarms and hibernating WebSockets (`../platinum/infra/celld/README.md`). CPU per request defaults to 30 s, up to 300 s (`docs/runtimes.md`). Flag `flags.cell_runtime_enabled`, off by default. |
| Platinum sandbox API | exec, files (incl. grep, watch SSE), processes with SSE logs, PTY, expose, snapshot, fork, volumes. The in-VM agent is Go, vsock RPC. |
| Platinum secrets | The host egress proxy injects a secret into outbound HTTPS (header or placeholder mode). Kortix does not use it yet. |
| Platinum compat | E2B and Daytona-compatible APIs (`apps/api/src/compat/`). Untested: Rivet's `e2bProvider` against them. |
| Platinum agents | No agent product, no loop code, nothing on the roadmap. Product pattern to copy: Browsers (`browsers/service.ts` calls the sandbox handlers in-process; flag; 404 gate; SDK namespace; `sdk-parity.json`). |
| Platinum Inference | OpenAI-compatible router only. No Anthropic `/v1/messages`. |

## The shape

```
Kortix (wraps)                      Platinum (generic)
─────────────────────────           ─────────────────────────────────────
IAM, workspaces, members            /v1/agents  (flag agents_enabled)
connectors + rules        ──tools─▶   agent  = one pi-durable object per session
kortix.yaml → agent def   ──create─▶           (cell, SQLite transcript, alarms)
triggers, channels        ──prompt─▶   tools  → sandbox API in-process
LLM gateway (billing)     ◀─model──             (exec, files, procs, PTY, browser)
UI / SDK / CLI / mobile   ◀─watch──   env    = template + volumes + egress + secrets
                          ◀─webhook─  sandbox: created on the first tool call that
                                       needs it, stopped when idle; the loop
                                       does not need it alive to wait
```

- **Platinum stays generic.** It knows agents, environments, sessions, tools
  and events. It never learns Kortix names (connectors, kortix.yaml, Drive).
- **Kortix-specific behavior arrives as tools.** Connectors, memory, web search,
  child sessions and the `kortix_*` platform tools become remote tools the
  agent definition registers, served by apps/api. This is the K half of kortixd
  today (`services/tools`, `pi/cloud-subagent.ts`, `extensions/*`).
- **The client contract does not change.** apps/api maps the pi-durable watch
  to `kortix.transcript.v1`. `@kortix/sdk`, web, desktop and mobile see the
  same stream.
- **Candidates to delete in Kortix:** the in-box daemon's runtime half, the
  session-log journal and restore, runtime-assets self-update, the egress
  shim, the in-box LLM proxy, most of session-open wake logic. Not counted
  until the probe below gives a parity list.

## What does not fit (must be answered before a spec)

1. **Claude subscription models** run the `claude` binary per step
   (`pi/claude/`). A V8 isolate cannot run it. That step must run in the
   sandbox as a process the loop calls.
2. **Parity.** Kortix uses pi-coding-agent's `AgentSession`: extensions,
   compaction, codemode, subagents, workflows (~2.5k LOC), goal mode,
   follow-through, permissions and questions. Pi Durable is a different
   runtime (conversations, tasks, documents). Approvals must be built on a
   parked signal.
3. **Tool latency.** Every `bash`/`read` crosses cell → sandbox. A turn with 50
   tool calls pays 50 round trips. Measure it.
4. **Pi Durable maturity.** Experimental, minor-version API changes,
   roll-forward only, no conversation delete.
5. **Migration.** Live transcripts are in Postgres (`kortix.session/2`). They
   need an importer into pi-durable SQLite. Old daemons keep the old path
   until their sessions end.
6. **Self-host.** A Kortix self-host then needs Platinum Workers, or a mode
   that runs pi-durable in a Node process with SQLite (the Rivet shape).

## Extension: every kortix.yaml agent is a durable object, the computer is opt-in (Marko, 2026-11-30)

Each agent in `kortix.yaml` runs as a durable object. A sandbox is opt-in. A
"fake" environment (a virtual filesystem in the object's SQLite, JS execution)
is a third option.

Downsides, each with what would contain it:

| # | Downside | Containment |
|---|---|---|
| 1 | Two or three capability worlds. Skills, the `kortix` CLI, git commit-push, Drive mounts, previews, Apps and presentations assume a real computer. An agent without one fails on them mid-task. | The agent declares `computer:`. Compile-time check: a skill or tool that needs a computer refuses on an agent without one. |
| 2 | A partial shell fails on what it lacks. Models assume git, npm, node and real binaries. "command not found" costs turns. | Use a shell that is honest about its scope (just-bash, below), and escalate to a real computer on the first command it cannot run. |
| 3 | Isolate limits. V8 memory per isolate, 30 s CPU per request by default (max 300 s), no native code, partial Node APIs. pi-coding-agent and kortixd's `runtime.ts` use Node APIs. Large-context work (compaction, big attachments) runs in that memory. | Probe pi-durable's real memory per session at p99 context size. Heavy steps become sandbox or service calls. |
| 4 | Shared isolates. Durable objects of one Worker share isolates and threads: a busy one delays the others. Customer pi extensions are untrusted code, and a V8 isolate is a weaker boundary than Platinum's micro-VM. | One Worker per workspace (Platinum's isolation boundary). Customer extension code runs in the sandbox, not in the object. |
| 5 | One code version per Worker. A deploy moves every object within 30 s, and pi upgrades are roll-forward only. Today each box pins its own daemon. | Versioned Workers per pi minor, and a canary group of workspaces. |
| 6 | Data scattered in thousands of SQLite files. Session search, shares, MCP `read_session`, admin, analytics, compliance export and the 90-day retention erasure query Postgres today. | An append-only export from each object to Postgres or object storage for read paths. That reintroduces a second copy (read-only, never restored from). |
| 7 | Two stores that move apart. The conversation is in the object, the files are in the sandbox or volume. Rewind and fork must move both. | Fork and rewind are one Platinum operation over object + volume. |
| 8 | Lazy sandbox start inside a turn. The first tool call that needs a computer waits for a cold start (~1.2 s measured on a volume mount, 2026-11-02). | Start the sandbox at turn start when the agent declares one. |
| 9 | Debugging. No shell into the agent itself; today an operator can exec into the box and read pi's state. | An admin read route over the object's tables. |
| 10 | Self-host needs Platinum Workers everywhere, or a Node mode of pi-durable. | D1. |

What it buys: an agent that only uses connectors (My Kortix routing, email
triage, scheduled reports) costs a few KB of memory while it waits, wakes in
milliseconds, and never boots a VM. The share of prod sessions that never call
`bash` or a file tool decides how much this is worth. Not measured yet.

## Computer tiers (Marko asked about just-bash and unkernel, 2026-11-30)

Verified from each project's README on 2026-11-30.

| Tier | What it is | Runs | Does not run | Start | Fit |
|---|---|---|---|---|---|
| none | Connector and Kortix tools only | — | files, commands | 0 | Routing, triage, reports |
| [just-bash](https://justbash.dev/) (`just-bash` 3.6.1, Vercel Labs, Apache-2.0, beta) | A bash interpreter in TypeScript over a virtual filesystem | Pipes, redirects, loops, functions, globs; `cat ls find grep rg sed awk sort jq yq tar gzip sqlite3`; `python3` (CPython in WASM) and `js-exec` (QuickJS) opt-in; `curl` through an allow-list | Real binaries, git, node, npm, ports, long-lived processes | in-process | File work, data transforms, scripts |
| [unkernel](https://unkernel.dev/) (`pithings/unkernel`, created 2026-11-12, kernel GPL-2.0, SDK MIT) | Linux 7.3 compiled to WASM with a real MMU; aarch64 user binaries emulated with a JIT | Alpine and Debian packages unmodified: node, npm, python, git; ext4 disk; TCP/IP; save and restore a running machine | CPU-heavy work at native speed (`apk add python3` ~3.4 s) | Alpine prompt 0.3 s in Node, 48 MiB guest | A real Linux with no VM, if it matures |
| Platinum micro-VM | Cloud Hypervisor VM | Everything: ports, previews, Apps, the `claude` binary, full CPU | — | cold start (~1.2 s volume mount, 2026-11-02) | Coding, builds, anything heavy |

Open facts:
- just-bash's `MountableFs` takes any filesystem instance, but the README documents no backend interface. A backend over the Platinum volume API is unverified.
- Neither project states support for a V8 isolate (Cloudflare Workers, a Platinum cell). Both run in Node. just-bash's core runs in browsers. unkernel's Debian demo allocated 2 GiB of guest memory.
- just-bash runs "without VM isolation" (its README). unkernel's boundary is the WASM sandbox of its host process. Customer-controlled input reaches both, so the host process must hold nothing secret.

## Substrate: Platinum cells (celld), not a new WASM runtime (2026-11-30)

Platinum already has the isolate tier. A `cell` is a V8 isolate with a private
SQLite database, run by [celld](https://github.com/denoland/celld) (Deno's
self-hosted Durable Objects) inside one Platinum microVM per Worker
(`../platinum/infra/celld/README.md`). V8 also runs WASM modules, so a second
WASM runtime (wasmtime, WASI) adds a technology without a new capability.

Measured by Platinum (celld v0.6.2, dev hosts, 2026-10-19):

| | |
|---|---|
| hibernate → wake | 69.8 ms p50 |
| durable write, fleet-acked | 5.96 ms p50 |
| resident cell | ~1.25 MiB RAM, 0 KiB host disk |
| failover after the owner node dies | 11.8 s |
| Cloudflare Workers parity suite | 104 of 104 claims (new gateway, local MinIO) |

Gaps before cells carry managed agents:
1. **Billing.** A cell bills like a microVM (cpu, ram, storage). Per-request
   or per-CPU-ms metering does not exist (README, "Billing").
2. **Durability.** Two celld nodes on guest loopback lost 37.2 % of
   acknowledged writes under `SIGKILL` of both. Peering across the VM
   boundary fixes it and is proven end to end. It must be the default for
   agent fleets.
3. **Trust.** celld is "not safe for hostile multi-tenant use". The microVM
   per Worker is the tenant boundary. One Worker per org or workspace.
4. **Visibility.** The runtime is off by default (`flags.cell_runtime_enabled`)
   and its docs page is not published.
5. **Unverified:** Cloudflare's `PiHarness` on celld; the idle cost of a
   celld node microVM when all its cells hibernate; just-bash and unkernel
   inside a cell's memory limits.

### How cells scale and isolate (read from `../platinum`, 2026-11-30)

Two meanings of "cell": a Platinum `runtime: cell` sandbox is one microVM
running one celld node. celld's own "cell" is one Durable Object instance
inside that node.

| | Fact | Source |
|---|---|---|
| Per node | 4 GiB microVM (tier t1+), ~1,024 resident objects (fd limit 8,192), ~30 MB RSS idle | `infra/celld/README.md` "A cell needs tier t1" |
| Per object | 128 MB V8 heap, 30 s CPU per request (max 300 s), memory guard at 85 % of the node incl. WASM memory | `infra/celld/fork/README.md` pt.2–pt.9 |
| Hibernated object | 0 CPU, 0 RAM; wake 69.8 ms p50 | `infra/celld/README.md` "Measured behaviour" |
| Scale-out ceiling | **All live nodes of one Worker run on ONE host.** A full host refuses a new node. Peer groups cap at 8 nodes. | `apps/api/src/workerFleetHost.ts`, `PEERING.md` |
| Durability | Lose one microVM of a peered pair: 0 of 200 acked writes lost. Lose the host: 1.5–16 % lost (5 runs). | `PEERING.md` failure table |
| Tenant boundary | The microVM, one Worker per fleet; celld is "not safe for hostile multi-tenant use" | `infra/celld/README.md` |
| Storage fence | The host S3 gateway scopes every key to `orgs/<org>/workers/<worker>/`; env that moves the endpoint is refused | `CREDENTIALS.md`, `RUNBOOK.md` |
| Network fence | nftables allows guest-to-guest only for same org + Worker + host; the unauthenticated `:8090` is closed by the allowlist and an operator-token patch | `PEERING.md`, `fork/README.md` |
| Inside a node | Objects of one Worker share isolates and threads (one per CPU). Not a security boundary. A 30 s CPU request holds its thread. | `docs/runtimes.md` |
| Agent trap | An object holds its input gate across storage calls only. `read → await model → write` interleaves: 30 concurrent writes ended at 1. | `infra/celld/README.md` "The application-side trap" |

For agents this means: one org's active agents fit on one host (nodes × ~1,024
resident objects), hibernated agents cost nothing, and host loss can drop the
last seconds of a turn. Cross-host fleets need routable guest addresses, a
Platinum change, not a celld setting.

The managed agents product is then a Platinum-owned Worker (pi-durable) that
Platinum deploys into each org's fleet: one Durable Object per agent session,
tools over the sandbox API.

## Larger intent: Platinum is the AI agent cloud (Marko, 2026-11-30)

Marko asked: make Platinum the AI agent cloud end to end, Kortix wraps pi
agents, and every part of Kortix becomes a Platinum primitive that anyone can
mix and match.

Platinum's stated goal is already "one stop for every AI workload"
(`../platinum/docs/POSITIONING.md`). The change is the unit: from workloads
(sandboxes, runners, apps) to agents. Each Kortix part maps to a primitive:

| Kortix part today | Platinum primitive | Platinum today |
|---|---|---|
| Computer: sandbox, snapshot, fork, network rules, secrets on egress | Sandboxes, volumes | Available |
| Files, drive, memory | Volumes | Available |
| Browser | Browsers | Early access (`flags.browsers_enabled`) |
| Kortix Apps | Apps | Early access (`flags.apps_enabled`) |
| Agent loop and transcript (pi in kortixd) | Agents (pi-durable in Workers) | Not built (this topic) |
| LLM gateway: routing, billing, budgets, Claude passthrough | Inference | Routing only: no budgets, no Anthropic passthrough |
| Connectors: OAuth, MCP, APIs, rules, approvals | Tools | Not built |
| Triggers and schedules | Agents alarms, webhooks | Alarms in Workers only; no trigger product |
| Channels, email inbox | Inbound | Not built |

Kortix keeps the product layer: workspaces, IAM, members, `kortix.yaml`,
templates, the web, desktop and mobile apps, and billing to its customers.
The `@kortix/sdk` and `kortix.transcript.v1` stay the client contract.

Conditions:

1. Kortix is customer #1 through Platinum's public API and SDK only. No
   internal route, no private flag. This proves each primitive.
2. One primitive at a time. Each runs Kortix in production before the next
   starts.
3. Primitives stay generic. No Kortix concept (project, `kortix.yaml`,
   workspace) enters Platinum (the same rule that keeps the gateway and SDK generic).
4. Every primitive self-hosts. Platinum ships nothing that runs only on its
   own infrastructure (`POSITIONING.md`, "What we're not").

Risks:

- Platinum runs one control plane and one Postgres; HA is on its roadmap
  (`POSITIONING.md`, "The honest constraint list"). Every Kortix surface then
  depends on it. This is already true for sandboxes.
- Two products for one small team. The market is crowded: Cloudflare (Agents,
  Sandbox, AI Gateway), Anthropic Managed Agents, Vercel, Rivet, E2B, Daytona.
  Platinum's difference: self-hostable, a microVM per sandbox, open models,
  an open agent loop (pi, MIT).
- Moving the gateway into Platinum Inference reverses D3. D3 holds until
  Inference has budgets and the Claude passthrough.

## Decisions open

| # | Decision | Recommendation |
|---|---|---|
| D1 | Where the loop runs: a Platinum cell (Durable Object) or a dedicated Node service in Platinum | Cell, if the probe passes: per-session isolate, SQLite, sleep and alarms already match. |
| D2 | Claude subscription models | Keep. Run the Claude step as a sandbox process the loop calls. |
| D3 | Model endpoint | The Kortix LLM gateway stays the endpoint (billing, budgets). Platinum agents accept any OpenAI- or Anthropic-compatible base URL. |
| D4 | Public Platinum product or internal substrate first | Internal first. Public after Kortix runs on it. |
| D5 | Computer per agent | No declaration. Tiers escalate on demand over one set of files on the agent's volume: just-bash first, then a Platinum micro-VM on the first command just-bash cannot run. unkernel is a later middle tier, after a probe. |
| D6 | Fleet layout: one celld microVM per org, or shared platform fleets | Shared fleets, sharded by org (one fleet per host, orgs assigned by hash). The loop host runs only Platinum's own pi-durable code, so it needs the isolation of a multi-tenant SaaS process, not a VM per tenant. Every object is keyed by org and session. Customer code (extensions, custom tools) runs in the sandbox, never in the loop host. A dedicated fleet per org stays an enterprise option. |
| D7 | Platinum becomes the AI agent cloud: every Kortix part a generic Platinum primitive, Kortix the product layer and customer #1 | Yes, under the four conditions above. Order: Agents (after the probe; removes kortixd, ~47k LOC, and ~53k LOC of apps/api orchestration), then Inference with budgets (absorbs the gateway), then Tools (connectors), then triggers and Inbound. |

## How to pick it up

1. **Probe, 1–2 days, no product code.** Deploy Cloudflare's `PiHarness`
   example to Platinum Workers through `pt worker deploy`, unmodified. Give
   it `read`/`bash` tools that call a Platinum sandbox. Measure: cold wake,
   tool round trip, crash recovery mid-turn, a 20-minute turn. Try Rivet's
   `e2bProvider` against Platinum's E2B compat API.
2. Upgrade Kortix pi `1.4.0` → current. This is needed on either path.
3. Write the parity list: every kortixd module → pi-durable registration,
   Kortix remote tool, Platinum API, or delete.
4. Then a Platinum spec on a Platinum branch (`/v1/agents`, Browsers
   pattern) and a Kortix spec (a new session kind behind a flag, the watch →
   `kortix.transcript.v1` mapping).

Related: [`stateless-sessions/`](../stateless-sessions/README.md) (this
supersedes its transcript half: the transcript lives in the agent's SQLite),
[`platinum-machines-apps/`](../platinum-machines-apps/README.md) (same
direction: Kortix keeps the product layer, Platinum owns the runtime).
