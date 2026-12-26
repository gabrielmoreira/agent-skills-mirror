---
name: dsc-v3-resources
description: "Microsoft DSC v3 command-based resources (especially Native AOT .NET executables and MSIX packages): fast-path dsc subcommands, Draft 2020-12 JsonSchemaExporter schemas, MSIX root manifest auto-discovery, DSC 3.3.0 settings/ACL/CLI invocation and PS 5.1/7 interop gotchas, SID canonicalization, AppInstaller bootstrap, schema conformance tests, PowerShell adapter pretest gotchas, and YAML expression traps. Use when authoring, packaging, or debugging DSC v3 resources."
---

When designing, implementing, packaging, or troubleshooting Microsoft DSC v3
command-based or PowerShell-adapted resources, apply this domain knowledge.

# Microsoft DSC v3 Resources — Domain Knowledge

## 1. Native AOT Command-Based Resource Architecture

Implementing DSC v3 directly inside a Native AOT `.NET` application (as a
`dsc` subcommand paired with `*.dsc.resource.json` manifests) avoids WinRM,
PowerShell runtime startup, and legacy MOF overhead:

- **Fast-path early exit**: check for `args[0] == "dsc"` at the top of
  `Program.Main` before initializing Kestrel, WinUI, tray hosts, or heavy DI
  containers so every `get`/`test`/`set`/`delete`/`export`/`schema` invocation
  finishes in ~20 ms.
- **User-context execution**: unlike legacy MOF `PSDscResources/Script`
  resources (which run as `SYSTEM` and target the wrong `%APPDATA%`), native
  DSC v3 command-based resources run as the invoking user and transparently
  honor MSIX Desktop Bridge `%APPDATA%` / `%LOCALAPPDATA%` redirection when
  invoked through the packaged app execution alias.
- **Composable, single-responsibility resources**: expose focused resources
  instead of only one monolithic config blob so modular `.dsc.yaml` documents
  (base settings + team/project partials) do not clobber each other:
  - `Namespace/Config` — whole configuration section (`get`, `test`, `set`, `export`, `schema`)
  - `Namespace/Settings` — top-level scalar settings without touching item arrays (`get`, `test`, `set`, `export`, `schema`)
  - `Namespace/<Item>` — individual keyed array entry (`get`, `test`, `set`, `delete`, `export`, `schema`)
- **Optional config targeting**: accept an optional `ConfigPath` property (and
  `--config <path>` CLI override) defaulting to the standard user config path,
  and omit `ConfigPath` on `export` when using the default.

## 2. Native AOT JSON, Draft 2020-12 Schemas & Safe Persistence

- **Zero-reflection JSON**: set
  `<JsonSerializerIsReflectionEnabledByDefault>false</JsonSerializerIsReflectionEnabledByDefault>`
  and serialize all resource inputs/outputs through a source-generated
  `JsonSerializerContext`.
- **Dynamic Draft 2020-12 schemas (`schema.command`)**: generate resource JSON
  Schemas directly from the source-generated `JsonTypeInfo` via
  `System.Text.Json.Schema.JsonSchemaExporter` in `dsc <resource> schema`, and
  reference it from the manifest's `schema.command` block so schemas never
  drift from the C# models.
- **Atomic, non-destructive config persistence**:
  1. Guard writes with a per-file named `Mutex`.
  2. Validate the candidate configuration *before* writing.
  3. Preserve unrelated root JSON keys and sibling arrays (edit via `JsonNode`
     rather than re-serializing only the resource's subset).
  4. Write to a sibling temp file and atomically replace the target so a
     running app's `IOptionsMonitor` reloads cleanly without reading a partial
     file.

## 3. Manifests & MSIX Auto-Discovery

Stage one `*.dsc.resource.json` manifest per resource (e.g.,
`publisher.app.settings.dsc.resource.json`):

```json
{
  "$schema": "https://aka.ms/dsc/schemas/v3/bundled/resource/manifest.json",
  "type": "Publisher.App/Settings",
  "version": "1.0.0",
  "description": "Manage application scalar settings.",
  "get":    { "executable": "myapp.exe", "args": ["dsc", "settings", "get"],    "input": "stdin" },
  "set":    { "executable": "myapp.exe", "args": ["dsc", "settings", "set"],    "input": "stdin", "return": "state" },
  "test":   { "executable": "myapp.exe", "args": ["dsc", "settings", "test"],   "input": "stdin", "return": "state" },
  "export": { "executable": "myapp.exe", "args": ["dsc", "settings", "export"] },
  "schema": { "command": { "executable": "myapp.exe", "args": ["dsc", "settings", "schema"] } }
}
```

- **MSIX auto-discovery (`Microsoft.Windows.Appx/Discover`)**: place the
  `*.dsc.resource.json` manifests at the **MSIX package root** and stamp
  `executable` with the package's `uap3:AppExecutionAlias` (e.g., `myapp.exe`).
  For standalone portable ZIPs, stamp the real executable filename (e.g.,
  `MyApp.Server.exe`) from the same template via a staging script.
- Verify discovery end-to-end against real `dsc.exe`: `dsc resource list`,
  `dsc resource schema`, `dsc config set`, `dsc config test`, `dsc config export`,
  and `delete`.

## 4. Schema Conformance & DSC v3 Adapter Gotchas

### Offline Schema Conformance Tests
Pin the official `PowerShell/DSC` v3 JSON Schemas (which mix **Draft 7** and
**Draft 2020-12**, including `duration`, `uri`, and `date-time` formats) in
your test project and validate serialized C# models strictly offline.
- Prefer Apache-2.0 **`Corvus.Text.Json.Validator`** (`net10.0` native, built-in
  `duration` format, first-class `allowFileSystemAndHttpResolution: false`,
  `alwaysAssertFormat: true`) over `JsonSchema.Net` 9.x (which moved from MIT
  to `OSMFEULA`).

### PowerShell Adapter Pretest Bug (`PowerShell/DSC#1874`)
- Historically, `Microsoft.Adapter/PowerShell` and
  `Microsoft.Adapter/WindowsPowerShell` declared `"implementsPretest": true`
  without actually calling `Test()` before `Set()` during `dsc config set`,
  causing compliant resources to run `Set()` unnecessarily and breaking
  synthetic `dsc config set --what-if` (`NotImplemented`).
- **In adapter manifests**: set `"implementsPretest": false` so `dsc-lib` runs
  `invoke_test` before `invoke_set` on `dsc config set`, preserves `skip_test`
  on direct `dsc resource set`, and enables synthetic `--what-if`.
- **In class-based PowerShell DSC resources**: defensively guard `Set()` with
  `if ($this.Test()) { return }` so resources remain idempotent even on older
  DSC v3 adapter releases.
- **Property name casing**: newer DSC v3 embedded schemas canonicalize
  PowerShell resource property names to **camelCase** (`name`, `inDesiredState`)
  — update schema-validated tests and configs accordingly.

### YAML Leading-`[` Expression Trap
`dsc.exe` treats **any** YAML string value starting with `[` as a DSC
expression (such as `[resourceId(...)]`). A PowerShell script property whose
first line is `[bool](Test-Path ...)` fails with
`Parser: Unable to parse statement root`.
- **Fix**: prefix the script with `return ` (e.g., `return [bool](Test-Path ...)`)
  or avoid starting any non-expression YAML string with `[`, and add a CI test
  scanning `.dsc.yaml` script blocks for leading `[`.

### Splitting Class-Based PowerShell DSC Modules
PowerShell's `using module` and DSC class discovery require DSC resource classes
to be visible in the root `.psm1` (dot-sourcing class files inside `.psm1`
hides them from `using module`).
- When organizing sources into `DscResources/<Resource>.ps1`, `Public/`, and
  `Private/`, **assemble the root `.psm1` at build time** and verify visibility
  with live `dsc resource list -a Microsoft.Adapter/PowerShell`.

### Authoring Intelligence via `dsc-language-server`
The `shmuelie-powershell` plugin registers
[`@libredsc/dsc-language-server`](https://github.com/LibreDsc/dsc-vscode-completion/tree/main/server)
(`dsc-language-server --stdio`) for supported LSP harnesses (GitHub Copilot CLI
and Claude Code). Install it globally with
`npm install -g @libredsc/dsc-language-server` (requires Node.js 22+ and `dsc`
on `PATH`) to enable schema validation, hover docs, and expression evaluation on
`*.dsc.yaml`, `*.dsc.yml`, `*.dsc.json`, `*.dsc.config.*`, and DSC-schema
documents.

## 5. Discovery Performance Bottleneck (`DuringDeployment` + `Microsoft.DSC/Include`)

### The Performance Cliff
Combining `resourceDiscovery: DuringDeployment` with `Microsoft.DSC/Include` in
multi-file DSC v3 configurations can trigger a severe discovery bottleneck:
- **Uncached per-resource discovery**: `DuringDeployment` forces an uncached
  discovery pass before every resource — walking `PATH` and manifests, running
  `Microsoft.Windows.Appx/Discover` (which shells through Windows PowerShell
  5.1), `Microsoft.PowerShell/Discover`, and `Microsoft.Adapter/PowerShell`
  list calls. In large configs this can consume **>75% of total deployment
  time** (for example, 45+ minutes of discovery in a ~58-minute apply).
- **Double passes on `Microsoft.DSC/Include`**: each included document executes
  **two** child `dsc` invocations (`get` for `beforeState`, then `set` for
  `afterState`), doubling discovery overhead for every resource inside the
  include.

### Profiling `dsc` Trace Logs
When an apply is unexpectedly slow, run with trace logging enabled and separate
discovery time from actual resource execution time before blaming individual
resources:
1. Sum durations across discovery buckets:
   - `Microsoft.Windows.Appx/Discover`
   - `PATH` / `*.dsc.resource.json` manifest scans
   - `Microsoft.PowerShell/Discover` and `Microsoft.Adapter/PowerShell` list calls
   - `Microsoft.DSC/Include` `beforeState` (`get`) vs. `afterState` (`set`) child
     invocations
2. Compare that total against actual resource `get` / `test` / `set` durations.
   If discovery dominates, optimizing resource bodies will not fix the wall
   clock.

### Mitigation Patterns
- **Scope `resourceDiscovery: DuringDeployment` narrowly**: use default
  pre-deployment discovery across the configuration, and enable
  `DuringDeployment` **only** on the specific resource or include that
  genuinely depends on a resource installed earlier in the same deployment.
- **Batch homogeneous items into multi-item resources**: where supported (such
  as package lists, module saves, symlinks, NuGet sources, or registry batch
  entries), group N homogeneous items into a single list/batch DSC resource so
  discovery runs once instead of N times.
- **Separate timing diagnostics from execution failures**: isolate slow
  discovery passes from failing `test`/`set` invocations when triaging
  multi-file applies so root causes are not conflated.

## 6. DSC v3.3.0 Discovery, Settings & Manifest Gotchas

- **`DSC_RESOURCE_PATH` replaces `PATH` and hides built-ins**: on `dsc 3.3.0`
  (which lacks `appendEnvPath`), setting `DSC_RESOURCE_PATH` replaces default
  discovery and hides built-in resources such as `Microsoft.DSC/Include`.
  Prefer adding directories to `PATH` or configuring `dsc.settings.json`.
- **Individual manifests required (no bundle discovery in 3.3.0)**: multi-resource
  `*.dsc.manifests.json` bundles are not discovered by `dsc 3.3.0`; always
  export individual `*.dsc.resource.json` files.
- **Top-level `resourcePath` and strict ACL enforcement on
  `C:\ProgramData\dsc\dsc.settings.json`**:
  - Only `dsc_default.settings.json` nests settings under `"1"`. Machine-wide
    `C:\ProgramData\dsc\dsc.settings.json` must place `"resourcePath"` at the
    top level:
    ```json
    {
      "resourcePath": ["C:\\Program Files\\MyCompany\\DscResources"]
    }
    ```
  - `dsc.exe` emits a `WARN` and ignores `C:\ProgramData\dsc\dsc.settings.json`
    if the `C:\ProgramData\dsc` directory inherits `BUILTIN\Users: Write`
    (`0x500C0006` write-mask check). Lock down the directory ACL using a **fresh**
    `DirectorySecurity` object (calling `SetAccessRuleProtection($true, $false)`
    on an existing ACL leaves `$acl.Access` empty unless rules are explicitly
    added):
    ```powershell
    $dir = 'C:\ProgramData\dsc'
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
    $acl = [System.Security.AccessControl.DirectorySecurity]::new()
    $acl.SetAccessRuleProtection($true, $false)
    $inherit = [System.Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
    $prop = [System.Security.AccessControl.PropagationFlags]::None
    $allow = [System.Security.AccessControl.AccessControlType]::Allow
    $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new('NT AUTHORITY\SYSTEM', 'FullControl', $inherit, $prop, $allow))
    $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new('BUILTIN\Administrators', 'FullControl', $inherit, $prop, $allow))
    $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new('BUILTIN\Users', 'ReadAndExecute', $inherit, $prop, $allow))
    Set-Acl -Path $dir -AclObject $acl
    ```
- **`jsonrpc` transport field rejected by 3.3.0 schema**: resource manifests
  containing `"jsonrpc"` fail validation against `dsc 3.3.0`'s bundled schema
  (`dsc schema --type resource-manifest`). Default exported manifests to CLI
  transport when targeting DSC 3.3.x.

## 7. Reliable `dsc.exe` Invocation & PowerShell 5.1/7 Interop

- **STDIN input requires `--file -` (`-f -`)**: piping JSON into `dsc config`
  or `dsc resource` without `--file -` fails. Always append `--file -` and write
  BOM-less UTF-8 when supplying STDIN.
- **Canonical schema version flag**: pass `--required-version` (not the hidden
  undocumented alias `--version`) to `dsc resource schema`.
- **Windows PowerShell 5.1 inline JSON quote stripping**: out-of-the-box
  `powershell.exe` 5.1 strips double quotes from inline
  `--parameters '{"parameters":...}'` when invoking native `dsc.exe`. Write the
  JSON payload to a temporary UTF-8 file and pass `--parameters-file`, removing
  the temp file in `finally`:
  ```powershell
  $paramFile = Join-Path ([System.IO.Path]::GetTempPath()) "dsc-params-$([guid]::NewGuid()).json"
  try {
      [System.IO.File]::WriteAllText($paramFile, $parametersJson, [System.Text.UTF8Encoding]::new($false))
      & dsc config set --file $configPath --parameters-file $paramFile
  } finally {
      Remove-Item -LiteralPath $paramFile -Force -ErrorAction SilentlyContinue
  }
  ```
- **PowerShell 7 `PSModulePath` leaking into child Windows PowerShell 5.1**:
  spawning `powershell.exe` 5.1 from a PowerShell 7 parent inherits
  `C:\Program Files\PowerShell\7\Modules` on `PSModulePath`, causing
  `PowerShellGet` to load PowerShell 7's `PackageManagement` and fail looking
  for `fullclr\Microsoft.PackageManagement.dll`. Strip PowerShell Core module
  roots before launching Windows PowerShell 5.1:
  ```powershell
  $cleanModulePath = ($env:PSModulePath -split ';' | Where-Object {
      $_ -and $_ -notmatch '[\\/]PowerShell[\\/]7([\\/]|$)'
  }) -join ';'
  ```

## 8. Windows Resource & Bootstrap Pitfalls

- **Task Scheduler principal SID canonicalization**: `schtasks /Query /XML`
  outputs resolved SIDs (e.g., `S-1-5-18` for `SYSTEM`, `S-1-5-32-544` for
  `BUILTIN\Administrators`). Comparing `userId` / `groupId` with raw
  `string.Equals` falsely reports drift whenever desired state specifies account
  names. Canonicalize both actual and desired principals to SID strings (via
  `LookupAccountNameW` / `ConvertStringSidToSidW` / `ConvertSidToStringSidW` or
  `NTAccount`/`SecurityIdentifier`) before comparing.
- **Idempotent class-based DSC module discovery**: `Get-Module -ListAvailable`
  can return an empty `ExportedDscResources` list for class-based PowerShell DSC
  modules. Inspect `(Import-PowerShellDataFile $psd1Path).DscResourcesToExport`
  for reliable idempotency checks.
- **WinGet / AppInstaller bootstrap (`0x80073D02`) & unregistered alias probing**:
  - On Windows 11, re-passing already-installed framework packages
    (`Microsoft.WindowsAppRuntime.*`, `Microsoft.VCLibs.*`) to
    `Add-AppxPackage -DependencyPath` fails with `0x80073D02` when shell
    processes hold them open. Parse `DesktopAppInstaller_Dependencies.json` and
    filter out dependencies already satisfied by `Get-AppxPackage` before
    building `-DependencyPath`.
  - Wrap executable probes such as `& $candidate --version` in `try`/`catch`
    because unregistered `WindowsApps` app execution aliases can throw
    `Access is denied` instead of returning a non-zero exit code.
