---
name: azure-pipelines-private-github
description: Set up Azure Pipelines with Managed DevOps Pools for private or personal GitHub repositories using Visual Studio Azure credits ($0 out-of-pocket) and PAT-less GitHub App authentication. Use when offloading private GitHub Actions Windows builds/releases to Azure Pipelines, fixing personal MSA/Entra MDP provisioning errors, minting short-lived GitHub App tokens, or cutting over branch protection.
---

Apply this guidance when setting up or troubleshooting **Azure Pipelines**
backed by **Managed DevOps Pools (MDP)** for a private or personal GitHub
repository funded by a monthly Visual Studio Enterprise Azure credit (`$0`
out-of-pocket spend) with zero GitHub Personal Access Tokens (PATs).

# Azure Pipelines + Managed DevOps Pools for Private GitHub Repos

Private GitHub repositories do not receive unlimited free GitHub Actions
minutes, and Windows runners consume minutes at a 2x multiplier. Pairing an
Entra-connected Azure DevOps organization with scale-to-zero Managed DevOps
Pools lets you run unlimited self-hosted parallel jobs funded directly by a
monthly Visual Studio Azure credit.

For Azure Pipelines expression phases, PowerShell quoting, and publication gate
patterns, also see the `azure-pipelines-powershell` skill. For persistent
Windows VMs running GitHub Actions directly, see `windows-self-hosted-runner`.

## 1. Billing Model & Pool Architecture (`$0` Out-of-Pocket)

### Keep Azure DevOps unlinked and the Azure `$0` spending limit ON

- **Do not link Azure DevOps org billing to a Visual Studio credit
  subscription.** Monthly Visual Studio Azure credits cannot purchase Azure
  DevOps Services paid parallel jobs, and linking an org to a credit
  subscription with an active spending limit fails with a spending-limit error.
- **Leave the Azure `$0` spending limit ON** so the subscription suspends
  rather than incurring out-of-pocket charges if credit runs out.
- **Use free self-hosted parallelism.** An Entra-connected Azure DevOps
  organization with an active Visual Studio Enterprise subscriber receives free
  self-hosted parallel jobs (unlimited minutes) plus 1 free Microsoft-hosted
  parallel job (1,800 min/month).
- **Managed DevOps Pools count as self-hosted parallel jobs** in Azure DevOps
  (`$0` in ADO) while billing VM compute, OS disk, and egress directly against
  the monthly Azure credit.
- Configure an **Azure Cost Management monthly budget alert** (for example at
  50% and 80% of the monthly credit) before running regular CI.

### Managed DevOps Pools vs. a single Dev/Test Azure VM

| Dimension | Managed DevOps Pool (MDP) | Single Dev/Test Azure VM |
|---|---|---|
| Idle cost | Scales to `0` standby agents (~$5–$15/mo credit burn for typical solo/small-repo CI) | Burns credit 24/7 unless auto-shutdown is enabled |
| Unattended PR builds | Always available 24/7 | Stalls PRs when shut down |
| Maintenance | Managed image refresh; zero OS/VS patching | Manual OS, SDK, and Visual Studio patching |
| Parallelism | Multi-VM parallel jobs up to `maximumConcurrency` | Single host unless you manage multiple VMs |
| Startup latency | ~2–5 min cold start (Stateless) or warm reuse (Stateful) | Instant while running |
| Azure Hybrid Benefit | Unsupported on MDP | Supported (Linux-rate Windows Dev/Test pricing) |

### SKU, quota, scaling, and built-in Windows images

1. **Check supported regions and MDP vCPU quota first.** Default Managed DevOps
   Pools quota is typically **5 vCPUs per VM family**:
   - `Standard_D2ads_v5` (2 vCPUs) runs **2 concurrent agents** immediately
     (4 vCPUs ≤ 5).
   - Running 2 × `Standard_D4ads_v5` (4 vCPUs each) requires requesting an
     8-vCPU quota increase on `standardDADSv5Family` under
     `Microsoft.DevOpsInfrastructure`.

   ```powershell
   az provider show --namespace Microsoft.DevOpsInfrastructure `
     --query "resourceTypes[?resourceType=='pools'].locations[]" -o tsv
   az mdp sku list --location eastus2 -o table
   ```

2. **Choose Stateless vs. Stateful scaling:**
   - **Stateless** (good starting point): clean VM per job, ~2–5 min cold start,
     zero cross-job state leakage.
   - **Stateful with `0` standby agents**: set
     `gracePeriodTimeSpan: "00:15:00"` and `maxAgentLifetime: "1.00:00:00"` with
     `standbyAgentCount: 0` so a warm agent carries directly from a `build`
     stage into a `package` stage without paying for idle standby hours.
3. **Verify current built-in Windows image aliases** before writing pool JSON
   (for example `windows-2025-g2-nvme/latest`, which includes Visual Studio,
   x64 + ARM64 VC tools, Windows SDK, MSIX packaging tools, .NET SDK, Node.js,
   PowerShell 7, and `gh`).

   ```powershell
   az mdp image list --location eastus2 -o table
   ```

## 2. Azure, Entra ID & Personal MSA Provisioning Gotchas

### Align Entra ID tenant and resource hierarchy

Managed DevOps Pools require the Azure DevOps organization to be connected to
the **same Microsoft Entra ID tenant** as the Azure subscription:

1. Connect the ADO org under
   `https://dev.azure.com/<org>/_settings/organizationAad`.
2. Register the required Azure resource providers:

   ```powershell
   az provider register --namespace Microsoft.DevOpsInfrastructure --wait
   az provider register --namespace Microsoft.DevCenter --wait
   ```

3. Provision resources in order:
   **Resource Group → Dev Center → Dev Center Project → Managed DevOps Pool**.

### Post-directory-connect ADO sign-in loop

- Allow **5–15 minutes** for identity propagation after connecting an ADO org
  to Entra ID.
- Avoid InPrivate/incognito windows whose third-party cookie blocking breaks
  redirects across `dev.azure.com`, `vssps.visualstudio.com`, and
  `login.microsoftonline.com`.
- Use a dedicated browser profile and, if stuck in a redirect loop, clear auth
  state via `https://aka.ms/vssignout` before signing in again.

### Personal MSA mandatory ARM MFA (`AADSTS50076` / `acrs: ["p1"]`)

- `az login --use-device-code` with `--claims-challenge` frequently fails on
  personal MSA MFA or passkeys. Prefer **interactive browser login** (or Azure
  Cloud Shell). On Windows, if the WAM broker interferes, disable it inside an
  isolated CLI config directory:

  ```powershell
  $env:AZURE_CONFIG_DIR = Join-Path $env:TEMP 'az-personal'
  az config set core.enable_broker_on_windows=false
  az login --tenant <tenant-id>
  ```

- **Separate Authenticator entries:** A personal MSA Authenticator TOTP code
  (8-digit) is distinct from the Entra `Default Directory` MFA registration
  (6-digit).
- **Self-recovery without support lockout:** Because Microsoft Graph is not
  gated by ARM mandatory MFA, an active Graph Global Administrator session can
  create a temporary cloud-only Global Admin in Entra ID and trigger
  **Require re-register multifactor authentication** on the affected user, then
  delete the temporary account once ARM login succeeds.

### Windows `az.cmd` argument parsing bug

On Windows, the `az.cmd` batch shim mis-parses arguments containing `?`, `(`,
or `)` (such as REST URLs with `?api-version=...` or JMESPath queries like
`--query "length(value)"`). Invoke the bundled Azure CLI Python directly:

```powershell
$azPython = 'C:\Program Files\Microsoft SDKs\Azure\CLI2\python.exe'
& $azPython -IBm azure.cli rest --method get `
  --url 'https://dev.azure.com/<org>/_apis/distributedtask/pools?api-version=7.1' `
  --resource '499b84ac-1321-427f-aa17-267ca6975798'
```

### Workaround: `Microsoft.DevOpsInfrastructure` rejecting personal MSA tokens (`idp: live.com`)

On personal-MSA-owned subscriptions and ADO orgs, `az mdp pool create` can fail
with `PoolProvisioningFailed` / `does not have Manage permissions in the Azure
DevOps organization` even when your user is a Project Collection Administrator
and direct ADO REST pool creation succeeds.

**Workaround — use a short-lived native Entra Service Principal:**

1. Create a resource-group-scoped native Entra SP with `Contributor` on the MDP
   resource group.
2. Add the SP to the ADO org via Service Principal Entitlements:

   ```text
   POST https://vsaex.dev.azure.com/<org>/_apis/serviceprincipalentitlements?api-version=7.1-preview.1
   ```

   Body:

   ```json
   {
     "accessLevel": { "accountLicenseType": "express" },
     "servicePrincipal": { "origin": "aad", "originId": "<sp-object-id>" }
   }
   ```

3. Grant the SP:
   - Membership in **Project Collection Administrators** (`vssps.dev.azure.com/<org>/_apis/graph/memberships/...`), and
   - Explicit `Administrator` role on:
     - `distributedtask.globalagentpoolrole` (resource `"0"`), and
     - `distributedtask.agentqueuerole` (resource `"<project-guid>"`).
4. Wait **15–30 seconds** for Entra/ADO role replication.
5. Run `az mdp pool create` logged in as the SP inside a temporary
   `AZURE_CONFIG_DIR`, preserving `AZURE_EXTENSION_DIR` so the installed `mdp`
   extension remains visible:

   ```powershell
   $spConfigDir = Join-Path $env:TEMP ("az-mdp-sp-" + [guid]::NewGuid().ToString('N'))
   $existingExtDir = if ($env:AZURE_EXTENSION_DIR) { $env:AZURE_EXTENSION_DIR } else { Join-Path $HOME '.azure\cliextensions' }
   try {
       $env:AZURE_CONFIG_DIR = $spConfigDir
       $env:AZURE_EXTENSION_DIR = $existingExtDir
       & $azPython -IBm azure.cli login --service-principal `
         --username $spAppId --password $spPassword --tenant $tenantId | Out-Null
       & $azPython -IBm azure.cli mdp pool create `
         --name $poolName --resource-group $rgName --location $location `
         --devcenter-project-id $devCenterProjectId `
         --organization-profile "@$orgProfileJson" `
         --agent-profile "@$agentProfileJson" `
         --fabric-profile "@$fabricProfileJson" `
         --maximum-concurrency 2
   } finally {
       # Always remove the temporary SP from both ADO and Entra ID
       Remove-Item $spConfigDir -Recurse -Force -ErrorAction SilentlyContinue
   }
   ```

6. Delete the temporary SP from **both** Azure DevOps (`serviceprincipalentitlements`)
   and Microsoft Entra ID (`az ad app delete`) in the `finally` block.

### Switching an existing pool to Stateful on personal-MSA orgs

`az mdp pool update` and ARM `PATCH` can hit the same personal-MSA pool-update
permission check. Choose one of two reliable paths:

- Toggle scaling in **Azure Portal → Managed DevOps Pool → Settings → Scaling**,
  or
- Cancel active builds, delete the Azure MDP pool (and any leftover ADO org
  agent pool), recreate the pool as Stateful using the temporary native Entra SP
  flow above, and re-authorize the new ADO project queue:

  ```text
  PATCH https://dev.azure.com/<org>/<project>/_apis/pipelines/pipelinepermissions/queue/<queueId>?api-version=7.1-preview.1
  ```

  ```json
  {
    "allPipelines": { "authorized": true }
  }
  ```

## 3. PAT-less GitHub Integration

### Built-in Azure Pipelines GitHub App

Install the official **Azure Pipelines** GitHub App on the target repository for
checkout, PR triggers, and native GitHub Check Runs with zero stored secrets. If
the app is already installed on your GitHub account, grant access to the
repository at `https://github.com/settings/installations` and create the
pipeline from Azure DevOps.

### Least-privilege private single-repo GitHub Apps for extra API scopes

Some tasks need GitHub API permissions beyond the built-in app — such as reading
Actions artifacts or Deployments, publishing GitHub Releases, or dispatching
workflows. Avoid `GitHubRelease@1` (which requires OAuth with broad `repo` scope
or a long-lived PAT). Instead:

1. **Split permissions across separate private single-repo apps:**
   - A read-only CI app (e.g., `actions: read`, `deployments: read`), and
   - A tag/release write app (e.g., `contents: write`) authorized **only** on
     the release pipeline.
2. **Provision without saving `.pem` files locally** using a temporary
   `127.0.0.1` **GitHub App Manifest** callback server:
   - Serve a form posting the manifest JSON to
     `https://github.com/settings/apps/new?state=<nonce>`.
   - **Manifest schema gotcha:** GitHub requires `hook_attributes.url` even when
     `hook_attributes.active` is `false`. Omitting `url` fails with
     `Error "url" wasn't supplied`. Supply a placeholder such as
     `"https://example.invalid/webhook"`.
   - On redirect callback, exchange `code` via
     `POST https://api.github.com/app-manifests/<code>/conversions`, keep the
     returned `pem` strictly in memory, and upload it directly to **Azure DevOps
     Secure Files**:

     ```text
     POST https://dev.azure.com/<org>/<project>/_apis/distributedtask/securefiles?api-version=7.1-preview.1&name=<file-name>.pem
     Content-Type: application/octet-stream
     ```

   - Store the non-secret `App ID` and `Installation ID` in an ADO **Variable
     Group**, and restrict sensitive Secure Files and Variable Groups solely to
     the authorized pipeline(s):

     ```text
     PATCH https://dev.azure.com/<org>/<project>/_apis/pipelines/pipelinepermissions/securefile/<secureFileId>?api-version=7.1-preview.1
     PATCH https://dev.azure.com/<org>/<project>/_apis/pipelines/pipelinepermissions/variablegroup/<groupId>?api-version=7.1-preview.1
     ```

     ```json
     {
       "allPipelines": { "authorized": false },
       "pipelines": [{ "id": 12, "authorized": true }]
     }
     ```

### Runtime 1-hour installation token minting

Mint a short-lived (1-hour) installation token at job runtime using a
zero-dependency `node:crypto` script (see `examples/mint-github-app-token.mjs`
and its offline test `examples/test-mint-github-app-token.mjs`):

- Download the `.pem` with `DownloadSecureFile@1`.
- Sign an `RS256` JWT (`iat` backdated 60s for clock skew, `exp` ≤ 10 min,
  `iss` = App ID).
- Call `POST https://api.github.com/app/installations/<id>/access_tokens`,
  optionally scoped to `{ "repositories": ["<repo-name>"] }`.
- Validate the output variable name (`^[A-Za-z_][A-Za-z0-9_]*$`) and verify the
  returned token is non-empty and single-line (no `\r`/`\n`) before emitting
  `##vso[task.setvariable variable=<name>;issecret=true]<token>`.
- **Workflow chaining bonus:** GitHub Releases created with a GitHub App
  installation token trigger downstream GitHub Actions `release: published`
  workflows (such as GitHub Pages deployment), whereas the default GitHub
  Actions `GITHUB_TOKEN` suppresses cascading workflows.

## 4. Pipeline YAML, Dual-Runner & Windows Agent Gotchas

### Put parameterized `pool:` on each `job:`, not at top level

Azure Pipelines rejects `${{ parameters.poolName }}` in a top-level `pool:`
block. Declare `pool:` on each `job:` so the pool remains overridable at queue
time:

```yaml
parameters:
  - name: poolName
    type: string
    default: my-mdp-windows

jobs:
  - job: Build
    displayName: Build and Test
    pool:
      name: ${{ parameters.poolName }}
    steps:
      - checkout: self
```

Validate YAML edits before pushing using the Azure Pipelines `preview` REST API
(`POST https://dev.azure.com/<org>/<project>/_apis/pipelines/<id>/runs?api-version=7.1`
with `{ "previewRun": true, "yamlOverride": "<yaml>" }`).

### Dual-runner helper scripts

When the same repository scripts run on both GitHub Actions and Azure Pipelines,
detect the host once and branch cleanly:

| Capability | GitHub Actions | Azure Pipelines |
|---|---|---|
| Detection | `$env:GITHUB_ACTIONS -eq 'true'` | `$env:TF_BUILD -eq 'True'` |
| Temp directory | `$env:RUNNER_TEMP` | `$env:AGENT_TEMPDIRECTORY` |
| Prepend to `PATH` | Append line to `$env:GITHUB_PATH` | `Write-Output "##vso[task.prependpath]$dir"` |
| Set step output | `Add-Content $env:GITHUB_OUTPUT "k=v"` | `Write-Output "##vso[task.setvariable variable=k;isOutput=true]$v"` |

### Elevated Windows MDP agent SID (`S-1-5-32-544`)

Managed DevOps Pools Windows agents execute elevated as Administrator. Kernel
objects created without an explicit owner — such as a raw
`NamedPipeServerStream` — default to owner SID `S-1-5-32-544`
(`BUILTIN\Administrators`) instead of the current user SID. Any test or service
verifying current-user pipe/object ownership must explicitly assign the owner
and ACL in its security descriptor (e.g., `PipeSecurity.SetOwner(currentUserSid)`
via `NamedPipeServerStreamAcl.Create`).

### Gate `dotnet vstest --Parallel` on `>= 4` vCPUs

On 2-vCPU SKUs (`Standard_D2ads_v5`), forcing `dotnet vstest --Parallel` can
expose disposal and timing races under CPU contention. Gate parallel execution
on CPU count:

```powershell
$parallelArgs = if ([Environment]::ProcessorCount -ge 4) { @('--Parallel') } else { @() }
dotnet vstest $testAssembly @parallelArgs
```

### Hybrid workflow split for GitHub OIDC

Keep workflows that depend on native GitHub Actions OIDC tokens — such as
`actions/deploy-pages` for GitHub Pages — in GitHub Actions (running on cheap
Linux runners) while offloading heavy Windows builds, tests, MSIX packaging, and
releases to Azure Pipelines.

## 5. Safe Shadow-Run & Branch Protection Cutover

1. **Shadow-run first:** Enable the Azure Pipelines PR trigger alongside the
   existing GitHub Actions workflows on a test PR until every Azure Pipelines
   check name and result reaches parity.
2. **Pin branch protection to `app_id: 9426`** (the official Azure Pipelines
   GitHub App) using `<pipeline-name> (<job-display-name>)` check contexts:

   ```powershell
   $payload = @{
     strict = $true
     checks = @(
       @{ context = 'CI (Build and Test)'; app_id = 9426 }
     )
   } | ConvertTo-Json -Depth 4

   $payload | gh api --method PATCH `
     "repos/$owner/$repo/branches/main/protection/required_status_checks" `
     --input -
   ```

3. **Retire old GitHub Actions workflows in a follow-up PR** so the removal
   itself is validated under the newly required Azure Pipelines status checks.

## Offline Verification

Run the zero-network token-minting helper tests from this skill directory:

```powershell
node ./.github/plugin/shmuelie-ci/skills/azure-pipelines-private-github/examples/test-mint-github-app-token.mjs
```
