---
name: linux-self-hosted-runner
description: "Provision and operate multi-slot Linux GitHub Actions self-hosted runners in unprivileged Proxmox LXC containers with systemd resource slices, dynamic repository-variable routing, and PAT-less GitHub App budget failover. Use when offloading private GitHub Actions Linux builds to self-hosted hardware or recovering from GitHub Actions spending-budget limits."
---

# Linux Self-Hosted Runner & Budget Failover

Run persistent, multi-slot Linux GitHub Actions runners cleanly inside an
unprivileged Proxmox LXC container, route workflows dynamically via a repository
variable, and fail over automatically without long-lived Personal Access Tokens
(PATs) when GitHub Actions hosted minutes run out.

## Safety & Isolation Boundary

- **Never route untrusted public-fork pull requests** to a persistent
  self-hosted runner. Reserve persistent LXC runners for private repositories or
  trusted single-maintainer repositories where `pull_request` workflows only run
  on trusted branches.
- **Exclude runner LXCs from backup snapshots** (e.g., Proxmox Backup Server
  daily jobs) — runner work directories and Docker build caches churn heavily
  and are fully reproducible.
- **Never commit registration tokens, GitHub App private keys, or PATs** to
  workflows, scripts, or runner labels.

## 1. Multi-Slot Unprivileged Proxmox LXC Host

Use a single dedicated Ubuntu 24.04 LTS unprivileged LXC instead of spawning one
container per repository:

- **Container features:** enable `nesting=1,keyctl=1` so Docker CE + Buildx run
  cleanly inside the unprivileged container.
- **Base toolchain:** install only what enrolled repositories need (commonly
  Docker CE + Buildx, `pwsh`, `gh`, `git`, `jq`, `build-essential`, `cmake`,
  and headless GUI libs such as `xvfb` if Electron/UI tests run).
- **Resource caps via systemd slice:** place all runner instances inside a
  shared `gh-runners.slice` (e.g., `MemoryHigh=`, `MemoryMax=`, `CPUQuota=`,
  `TasksMax=`) so a runaway build cannot starve the host.
- **Template systemd unit (`gh-runner@.service`):** keep each runner slot in its
  own directory (`/opt/gh-runners/<slot-name>`) running as a dedicated non-root
  service user (`ghrunner`, member of `docker` only if Docker builds are needed):

```ini
[Unit]
Description=GitHub Actions Runner (%i)
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=simple
User=ghrunner
WorkingDirectory=/opt/gh-runners/%i
ExecStart=/opt/gh-runners/%i/run.sh
Slice=gh-runners.slice
Restart=always
RestartSec=10
KillSignal=SIGINT
TimeoutStopSec=45

[Install]
WantedBy=multi-user.target
```

- Pin a specific `actions/runner` release archive and verify its SHA-256 hash
  before extracting.
- Note that `systemctl list-units 'gh-runner@*'` must quote the pattern in shells
  and match the actual installed unit names; verify both `systemctl is-active`
  and GitHub's online/idle status via `gh api repos/<owner>/<repo>/actions/runners`.

## 2. Dynamic Workflow Routing via Repository Variable

Avoid editing workflow files every time you switch between GitHub-hosted and
self-hosted Linux runners. Gate `runs-on` on a repository (or organization)
Actions variable such as `USE_SELF_HOSTED_LINUX`:

```yaml
jobs:
  validate:
    runs-on: ${{ fromJSON(vars.USE_SELF_HOSTED_LINUX == 'true' && '["self-hosted", "linux", "x64", "my-host"]' || '"ubuntu-latest"') }}
    steps:
      - uses: actions/checkout@<pinned-sha>
        with:
          persist-credentials: false
```

Why `fromJSON(...)` is required:
- GitHub Actions `runs-on` expects either a **string** (`"ubuntu-latest"`) or a
  **JSON array of strings** (`["self-hosted", "linux", "x64", "my-host"]`).
- A plain ternary returning a literal array syntax fails YAML/expression
  parsing; wrapping the JSON-encoded array or quoted string in `fromJSON(...)`
  evaluates cleanly to the right type in both branches.
- Toggle per repository with:
  ```bash
  gh variable set USE_SELF_HOSTED_LINUX --repo owner/repo --body true
  ```

## 3. PAT-Less Budget Failover with a GitHub App

User-level GitHub Billing API endpoints do **not** accept GitHub App
installation tokens. You can still automate failover with **zero PATs** using
reactive check-run detection:

1. Create a personal GitHub App installed on the enrolled repositories with
   least-privilege **Repository permissions** only:
   - `Actions: Read and write` (list/re-run failed workflow runs)
   - `Checks: Read-only` (inspect check-run annotations)
   - `Variables: Read and write` (set `USE_SELF_HOSTED_LINUX=true`)
   - `Administration: Read-only` (inspect runner online state if needed)
2. Mint short-lived (1-hour) installation tokens from the App's private key stored
   outside the repository.
3. On a systemd timer (or webhook), inspect failed check runs with empty steps
   for the exact GitHub budget annotation:
   ```text
   The job was not started because an Actions budget is preventing further use.
   ```
4. When detected on an enrolled repository:
   - Confirm at least one matching self-hosted runner is `online`.
   - Set repository variable `USE_SELF_HOSTED_LINUX=true`.
   - Trigger `POST /repos/{owner}/{repo}/actions/runs/{run_id}/rerun-failed-jobs`
     so the blocked workflow immediately retries on the self-hosted runner.

## 4. Operational Health & Troubleshooting

- **Artifact storage quota vs. runner failure:** If a workflow starts on the
  self-hosted runner and fails inside `actions/upload-artifact`, check account
  artifact storage quota separately from runner health.
- **Stale runner entries after LXC replacement:** When migrating runners from an
  old container to a consolidated LXC, remove orphaned runner registrations via
  `gh api -X DELETE repos/<owner>/<repo>/actions/runners/<id>` after confirming
  the new slots are online and picking up jobs.
- **Routine health probe:** Verify active `gh-runner@*.service` count,
  `docker.service`, `systemctl --failed`, disk utilization (<80%), RAM/swap,
  and recent `journalctl -u 'gh-runner@*' --since '30 min ago'`.
