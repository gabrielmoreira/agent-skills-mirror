---
name: powershell-scripting
description: Idiomatic PowerShell scripting — SupportsShouldProcess/-WhatIf/-Confirm, parameter-prefix compatibility, safe destructive operations, and preview-before-apply patterns
---

When writing or reviewing PowerShell scripts (`.ps1`) — especially ones that perform
destructive or bulk operations — apply this domain knowledge.

# PowerShell Scripting — Domain Knowledge

## Prefer Built-in ShouldProcess Over Custom Dry-Run Flags
Do **not** invent custom `-Execute` / `-DryRun` switches or a typed-`yes` prompt for
scripts that mutate state. Use PowerShell's built-in confirmation system so `-WhatIf`
and `-Confirm` work natively and consistently with every other cmdlet.

```powershell
[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
param(
    [Parameter(Mandatory)] [string] $Path
)

foreach ($item in $items) {
    if ($PSCmdlet.ShouldProcess($item.Target, 'Migrate repository')) {
        # ...perform the mutation only inside this block...
    }
}
```

- `-WhatIf` emits the standard `What if: Performing the operation "..." on target "..."`
  lines and changes nothing — this replaces a hand-rolled "print the plan" dry run.
- `-Confirm` (or `ConfirmImpact='High'` triggering it automatically) shows the native
  prompt: **[Y] Yes [A] Yes to All [N] No [L] No to All [S] Suspend [?] Help**.
  Press **A** to apply all remaining operations.
- `-Confirm:$false` suppresses prompts for unattended/CI runs.
- Every state-changing operation must be guarded by its own `ShouldProcess` call so
  `-WhatIf` and `-Confirm` gate it correctly. Read-only steps run unconditionally.

## Common Anti-Patterns to Replace
- **Typed-`yes` gate** (`Read-Host` then compare to `"yes"`) → replace with
  `ShouldProcess` + `ConfirmImpact='High'`.
- **Custom `-Execute` / `-Force` switches** that reimplement preview vs apply →
  delete them; `-WhatIf` previews and a normal run applies.
- Manually printing a plan then looping → `ShouldProcess` already narrates each action
  under `-WhatIf`; keep an optional summary line but don't build a parallel dry-run path.

## Verification Discipline
- Validate syntax without executing: parse the file or run with `-WhatIf` against a
  throwaway target and confirm nothing changed (e.g., the resource is still in its
  original state and the script reports 0 mutations).
- Then confirm a real apply on the same throwaway target succeeds before using it for real.

## Parameter-Prefix Compatibility When Adding Parameters
PowerShell resolves unambiguous parameter prefixes at bind time, **before** the
function body executes. Adding an optional parameter (or a parameter in another
parameter set) can silently break existing callers that rely on a previously
unique prefix — including explicitly supported short forms.

- **Metadata-only checks miss this regression:** inspecting
  `(Get-Command Foo).Parameters.ContainsKey('ServerName')` still passes after
  adding `-ServerMode`, even though `Foo -Server example` now throws
  `ParameterBindingException` (`Parameter cannot be processed because the parameter name 'Server' is ambiguous`).
- **Prefix collisions cross parameter sets:** PowerShell checks prefix
  ambiguity across *all* parameters of a command, not just the active parameter
  set. Adding `-ServerId` in a separate `ById` set still breaks `-Server`.
- **Two safe fixes:**
  1. Choose a **non-conflicting parameter name** (e.g. `-Mode` instead of
     `-ServerMode`, `-Id` instead of `-ServerId`) when no new `Server*` prefix
     is needed.
  2. Add an explicit **`[Alias('Server')]`** on `$ServerName` when a `Server*`
     parameter is required; an exact alias match wins over prefix ambiguity
     without altering canonical parameter names.
- **Scope compatibility promises intentionally:** explicitly document and test
  supported short forms (for example `-Server` via `[Alias('Server')]`), rather
  than promising to preserve every incidental truncation (`-Se`, `-Ser`,
  `-Serv`). Use full parameter names (`-ServerName`, `-ServerMode`) in new
  examples and scripts.

### Before/after binder probe and real binding tests
Use a probe that exercises real parameter binding across affected parameter sets
and aliases without running production side effects (for example, a stub or
test wrapper that records `$PSBoundParameters` and `$PSCmdlet.ParameterSetName`):

```powershell
$ErrorActionPreference = 'Stop'

function Test-Before {
    [CmdletBinding()]
    param([string]$ServerName)
    [pscustomobject]@{ Bound = @($PSBoundParameters.Keys); ServerName = $ServerName }
}

$afterBodyRan = $false
function Test-After {
    [CmdletBinding()]
    param([string]$ServerName, [string]$ServerMode)
    $script:afterBodyRan = $true
    [pscustomobject]@{ ServerName = $ServerName; ServerMode = $ServerMode }
}

# Before: legacy short form -Server binds unambiguously
$before = Test-Before -Server example
if ($before.ServerName -ne 'example') { throw 'Expected -Server to bind.' }

# After: adding -ServerMode breaks -Server at bind time before the body runs
$threwAmbiguous = $false
try {
    Test-After -Server example | Out-Null
} catch [System.Management.Automation.ParameterBindingException] {
    $threwAmbiguous = $_.Exception.Message -match 'ambiguous'
}
if (-not $threwAmbiguous -or $afterBodyRan) {
    throw 'Expected ParameterBindingException before body execution.'
}

# Fix: preserve legacy -Server with an explicit compatibility alias while
# writing new call sites with full parameter names
function Test-CompatAlias {
    [CmdletBinding(DefaultParameterSetName = 'ByName')]
    param(
        [Parameter(ParameterSetName = 'ByName', Mandatory)]
        [Alias('Server')]
        [string]$ServerName,

        [Parameter(ParameterSetName = 'ById', Mandatory)]
        [int]$ServerId,

        [string]$ServerMode = 'Default'
    )
    [pscustomobject]@{
        Set        = $PSCmdlet.ParameterSetName
        ServerName = $ServerName
        ServerId   = $ServerId
        ServerMode = $ServerMode
    }
}

$legacy = Test-CompatAlias -Server example
$full   = Test-CompatAlias -ServerName example -ServerMode Custom
$byId   = Test-CompatAlias -ServerId 42 -ServerMode Custom
if ($legacy.ServerName -ne 'example' -or
    $full.Set -ne 'ByName' -or $full.ServerMode -ne 'Custom' -or
    $byId.Set -ne 'ById' -or $byId.ServerId -ne 42) {
    throw 'Compatibility binding check failed.'
}
```

*Exercised on PowerShell 7.7.1 (`pwsh`) and Windows PowerShell 5.1.26735.1000 (`powershell.exe`).*

## Windows PowerShell 5.1 UTF-8 (No BOM) / Windows-1252 Trap

Windows PowerShell 5.1 reads `.ps1` files that lack a UTF-8 BOM using the
system ANSI code page (`Windows-1252`). Multi-byte UTF-8 punctuation inside
strings or comments (such as em-dashes, smart quotes, or Unicode arrows) decodes
into mojibake that can corrupt adjacent closing quotes and fail parsing on
Windows CI runners even when PowerShell 7 parses the file cleanly.

- **Fix**: keep cross-shell `.ps1` scripts **pure ASCII** (`--`, `->`, or
  `[char]0x2014` when Unicode output is needed) or save explicitly as UTF-8 with
  BOM, and parse/test cross-shell scripts under Windows PowerShell 5.1 in CI.

## Avoid Catastrophic Regex Backtracking with Multiline `\s+`

Multiline patterns like `(?m)^key:\s*\r?\n(?:\s+.*\r?\n)*?\s+subkey:` hang
PowerShell indefinitely when `subkey:` is absent: `\s+` matches newlines and
overlaps with `.*\r?\n`, causing exponential backtracking.

- **Fix**: replace nested multiline regexes for YAML or config inspection with
  a simple linear line-scanning helper (`foreach ($line in ...)`), and add
  negative-match regression tests against real configuration files.

## Pester CI Sharding & Parallel Module Validation

Large Pester suites running serially on `windows-latest` can exceed 20 minutes.
- Build and validate independent modules in parallel (`ForEach-Object -Parallel -ThrottleLimit 4`).
- Add deterministic `-ShardIndex` / `-ShardCount` partitioning across discovered
  `Describe` blocks in your test runner and fan out across a GitHub Actions
  matrix (observed >5× wall-clock speedup on cold caches).

## NuGet.Config `<disabledPackageSources>` Inheritance Gotcha

When PowerShell scripts invoke `dotnet restore` / `dotnet build` with a
repo-local `nuget.config`, `<packageSources><clear /></packageSources>` does
**not** clear `<disabledPackageSources>` inherited from the user's global
`NuGet.Config`. If a user disabled a source (such as `nuget.org`) globally,
clean-cache restores fail with `NU1100` unless `<disabledPackageSources>` is
explicitly cleared or overridden in the repo config.

## Dot-Sourced Script `param(...)` Clobbering & `AllScope` Globals

- **Dot-sourced top-level `param(...)` wipes matching caller variables**: if
  script A sets `$RepoRoot = 'C:\work'` and dot-sources `. .\Helper.ps1` whose
  top-level `param([string]$RepoRoot)` is omitted, PowerShell binds `$RepoRoot`
  to `''` directly in script A's scope. Keep dot-sourced helper scripts free of
  top-level `param()` blocks (place reusable functions in `.psm1` modules or
  param-free library files, separate from runnable entry-point scripts).
- **Avoid `AllScope` on shared globals**: `New-Variable -Option Constant,AllScope`
  (or `ReadOnly,AllScope`) copies the variable reference into every child scope,
  crashing unrelated functions, parameters, or `foreach` loops that reuse the
  name case-insensitively (`Cannot overwrite variable <Name> because it is
  read-only or constant.`); mutable `AllScope` silently overwrites the global.
  Use `-Scope Global -Option Constant` (or `ReadOnly`) without `AllScope` so
  callers can still read the global via dynamic scoping while safely shadowing
  local names. See `powershell-profile` for the loaded-profile + AST guard test
  that catches collisions missed by `-NoProfile` test runs.
