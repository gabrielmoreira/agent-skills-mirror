# Workspace Volume cutover check

The **Workspace Volume** is per session. CompanyOS records its name (or the immutable ID of a verified fork) and region in `metadata.workspace_volume`. An eligible sandbox mounts that exact volume at `/workspace`. This is not the project's Files Drive, the configuration volume, or the Git repository.

## Run the provider check

Use a disposable local Platinum control plane or the designated synthetic org on Platinum Dev. The harness does not accept a production URL, use an existing volume, or read the application's credentials. Approve an exact org, region and Linux template that supports SharedFS at `/workspace` before running. The template must have a POSIX `sh`, `grep`, `cat`, `ln`, `chmod` and `sleep`. It must not depend on a Kortix session credential.

Set these variables in the operator's environment (inject the token from secure storage; do not put it in shell history or a dotenv file):

| Variable | Value |
| --- | --- |
| `WORKSPACE_VOLUME_TEST_CONFIRM` | `synthetic` |
| `WORKSPACE_VOLUME_TEST_ORIGIN` | `https://api-dev.platinum.dev` or `http://127.0.0.1:<port>` |
| `WORKSPACE_VOLUME_TEST_TOKEN` | Dedicated test-org credential for identity, volume files and sandbox lifecycle/exec |
| `WORKSPACE_VOLUME_TEST_ORG_ID` | Previously designated synthetic Platinum org ID; matches `GET /v1/me` |
| `WORKSPACE_VOLUME_TEST_TEMPLATE` | Approved SharedFS-capable template name or ID |
| `WORKSPACE_VOLUME_TEST_REGION` | Approved region, used for both resources |
| `WORKSPACE_VOLUME_TEST_CONTACT` | Operator contact email, required on Platinum Dev and sent only in `User-Agent` |

From the repository root:

```sh
bun test --no-env-file apps/api/src/__tests__/e2e-workspace-volume.test.ts
bun --no-env-file apps/api/scripts/e2e-workspace-volume.ts --preflight
bun --no-env-file apps/api/scripts/e2e-workspace-volume.ts
```

The local tests use loopback HTTP fixtures. They prove the script's target, identity, redirection, logging, and cleanup safeguards. The exec-lifetime regression holds real POSIX file descriptors in a temporary local directory; it does not prove Platinum storage behavior. `--preflight` only authenticates `GET /v1/me`; no fixture is created. The full command creates one randomly named SharedFS volume and one sandbox. It performs file I/O before the first sandbox create and while the sandbox is stopped, then verifies an explicit resume. Other checks exercise mounted reads and writes in both directions, range bytes, cursor pagination, competing `If-Match` saves, a stale API save after a guest write, and rename/unlink while the guest holds open descriptors. It also checks native hardlinks, symlinks, and executable mode. It never uses the sandbox filesystem API to make a failing Volume API operation pass.

Exit `0` means preflight or the requested check passed; exit `2` means preflight blocked; exit `1` means a contract or cleanup failure. A full pass requires the final `PASS Workspace Volume provider contract` line. The script first deletes the known sandbox, then its known volume, and verifies both are absent, including on assertion failures. The sandbox requests a hard 900-second TTL, verified in the create response. A lost create receipt is never retried or deleted by guessed identity. On an ambiguous operation, failed deletion, or killed process, use the printed `kws-check-…` name to verify ownership and remove only those fixtures. The volume has no automatic TTL. Do not ignore `CLEANUP UNCONFIRMED`.

## What still blocks a product cutover

Passing this check is necessary, not sufficient. Current CompanyOS selects a private block mount. Older Git-mode block mounts do not continuously pull API writes. Drive-mode block mounts publish and reconcile committed file changes, not live guest operations. A compare-and-set on the committed head does not fence writes through open guest descriptors. Do not enable the new file path solely because a block volume reports Drive sync mode.

Evaluate SharedFS on each supported regional template. Test migration separately on a synthetic copy with a working Git checkout, including `.git`, executable bits, symlinks, and pnpm-style hardlinks. Test a checkpoint, historical reads, tags, session fork, and workspace-cache restore as CompanyOS uses them. Check unsupported metadata and busy mounts before switching. An in-place conversion or a rollback must not turn a single good copy into a reduced copy. Do not convert a live session on a file request or change the default in this check.

| Product callers | Cutover expectation |
| --- | --- |
| Session Files explorer, edit/upload/rename/copy/delete, bulk ZIP and output cards | Bind operations to the owning session, not the active sandbox. Replace the parked Git mirror for eligible Workspace Volumes. |
| Session-owned previews, embedded transcripts, shared images, and SQLite viewers | Read workspace bytes for the named session. Keep preview invalidation scoped to that owner. |
| Composer workspace search | Use Workspace Volume metadata for workspace paths. Keep repository search separate. |
| `/drives` mounts, workspace config/versions, Git operations, stored attachments, artifacts and published shares | Keep their existing stores and access rules. These are not aliases of `/workspace`. |
| Sandbox-only paths, Git status/history in the live checkout, shell, and HTML preview servers | Keep runtime semantics where the feature requires executing a process or serving relative assets. Raw Workspace Volume bytes are a separate operation. |

After provider checks pass, verify the authenticated Kortix file boundary and web UI independently. Test owner/shared/revoked/cross-workspace access, denial without leaking path existence, refresh/invalidation on both sides, and no start on a file request. Measure first directory render, request count, and upload success on comparable synthetic trees before and after the product change. This harness reports none of those product results.
