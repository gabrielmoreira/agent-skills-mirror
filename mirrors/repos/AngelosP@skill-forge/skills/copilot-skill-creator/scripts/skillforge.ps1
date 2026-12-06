<#
.SYNOPSIS
    Runs skillforge, the copilot-skill-creator command-line tool, with the given arguments.
.DESCRIPTION
    Every argument is passed to skillforge unchanged, and the script exits with skillforge's
    exit code. The tool is looked for in this order:
      1. The folder named by the SKILLFORGE_ROOT environment variable: the tool's own folder,
         the one that holds its package.json.
      2. tools\copilot-skill-creator in the repository this script belongs to, when the script
         runs from a checkout rather than from an installed copy.
      3. A skillforge command on PATH.
    When the tool cannot be found or cannot run here, the script says why on stderr and exits 4,
    the code skillforge itself uses when this machine cannot run it.
.EXAMPLE
    & .\skillforge.ps1 doctor
.EXAMPLE
    & .\skillforge.ps1 validate C:\work\skills\meeting-actions --json
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$PackageName = 'copilot-skill-creator'
$MinimumNode = [version]'22.18.0'
$SetupHint = "Set SKILLFORGE_ROOT to the tools\$PackageName folder of a skill-forge checkout in which 'npm install' has run."

function Stop-Unavailable([string]$Message) {
    [Console]::Error.WriteLine("skillforge.ps1: $Message")
    exit 4
}

# Returns why $Root is not the tool's folder, or $null when it is.
function Get-RootProblem([string]$Root) {
    $manifest = Join-Path $Root 'package.json'
    if (-not (Test-Path -LiteralPath $manifest -PathType Leaf)) { return 'it has no package.json' }
    try { $package = Get-Content -LiteralPath $manifest -Raw -Encoding UTF8 | ConvertFrom-Json }
    catch { return 'its package.json is not valid JSON' }
    if ($null -eq $package -or $null -eq $package.PSObject.Properties['name'] -or
        $package.name -ne $PackageName) {
        return "its package.json is not the $PackageName package"
    }
    if (-not (Test-Path -LiteralPath (Join-Path $Root 'src\cli\index.ts') -PathType Leaf)) {
        return 'it has no src\cli\index.ts'
    }
    $null
}

# Whether PowerShell builds the program's command line the legacy way: by joining the arguments
# and adding quotes around any with whitespace, without escaping the double quotes inside them
# and dropping empty ones. Windows PowerShell 5.1 and PowerShell 6 to 7.2 always do; 7.3 and later
# do with $PSNativeCommandArgumentPassing set to Legacy, or set to Windows for batch files.
function Test-LegacyArgumentPassing([string]$Program) {
    $mode = Get-Variable PSNativeCommandArgumentPassing -ValueOnly -ErrorAction SilentlyContinue
    if ($null -eq $mode -or "$mode" -eq 'Legacy') { return $true }
    "$mode" -eq 'Windows' -and [IO.Path]::GetExtension($Program) -in @('.bat', '.cmd')
}

# Quotes an argument so the legacy command line carries it to the program unchanged, by the rules
# of the C runtime that Node and most programs use. Backslashes before a quote, or at the end, are
# doubled. PowerShell adds quotes of its own around an argument with whitespace outside quotes, so
# each double quote inside is written the way that keeps the whitespace inside quotes for this
# PowerShell: as "" (one quote to the C runtime) for Windows PowerShell 5.1, which counts every
# quote, and as \" for PowerShell 6 and later, which skip a quote that follows a backslash.
function ConvertTo-LegacyArgument([string]$Value) {
    if ($Value -ne '' -and $Value -notmatch '[\s"]') { return $Value }
    $quote = if ($PSVersionTable.PSVersion.Major -ge 6) { '\"' } else { '""' }
    '"' + ($Value -replace '(\\*)"', ('$1$1' + $quote) -replace '(\\+)\z', '$1$1') + '"'
}

function Get-ProgramArguments([string]$Program, [object[]]$Arguments) {
    if (-not (Test-LegacyArgumentPassing $Program)) { return , $Arguments }
    # An array argument, as in 'create a,b', is passed as separate arguments, as PowerShell would.
    , @($Arguments | ForEach-Object { $_ } | ForEach-Object { ConvertTo-LegacyArgument "$_" })
}

$root = $null
if (-not [string]::IsNullOrWhiteSpace($env:SKILLFORGE_ROOT)) {
    # An explicit setting that is wrong is an error, never a reason to look elsewhere.
    $root = [IO.Path]::GetFullPath($env:SKILLFORGE_ROOT)
    $problem = Get-RootProblem $root
    if ($problem) { Stop-Unavailable "SKILLFORGE_ROOT is $root, but $problem. $SetupHint" }
}
else {
    $checkout = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\..\..\tools\$PackageName"))
    if (-not (Get-RootProblem $checkout)) { $root = $checkout }
}

if (-not $root) {
    $command = Get-Command skillforge -All -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandType -in @('Application', 'ExternalScript') -and $_.Source -ne $PSCommandPath } |
        Select-Object -First 1
    if (-not $command) { Stop-Unavailable "Cannot find the skillforge tool. $SetupHint" }
    $ErrorActionPreference = 'Continue'
    # A script gets the arguments as they are; a program gets them through a command line.
    $forwarded = $args
    if ($command.CommandType -eq 'Application') { $forwarded = Get-ProgramArguments $command.Source $args }
    & $command.Source @forwarded
    exit $LASTEXITCODE
}

$node = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $node) { Stop-Unavailable "Node.js is not on PATH. skillforge needs Node.js $MinimumNode or later." }
$versionText = (& $node.Source -p 'process.versions.node' | Out-String).Trim()
$version = $null
if (-not [version]::TryParse($versionText, [ref]$version) -or $version -lt $MinimumNode) {
    Stop-Unavailable "Node.js '$versionText' cannot run skillforge from source; it needs $MinimumNode or later."
}
if (-not (Test-Path -LiteralPath (Join-Path $root 'node_modules\@github\copilot-sdk\package.json') -PathType Leaf)) {
    Stop-Unavailable "The tool's dependencies are not installed. Run 'npm install' in $root."
}
$ErrorActionPreference = 'Continue'
$forwarded = Get-ProgramArguments $node.Source $args
& $node.Source (Join-Path $root 'src\cli\index.ts') @forwarded
exit $LASTEXITCODE
