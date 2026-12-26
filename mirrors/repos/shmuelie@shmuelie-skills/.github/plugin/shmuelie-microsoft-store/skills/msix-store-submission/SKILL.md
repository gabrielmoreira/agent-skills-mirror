---
name: msix-store-submission
description: Microsoft Store submission for MSIX apps — Partner Center identity, signing, self-contained packaging, manifest alignment, and CI/CD for Store uploads
---

When preparing an MSIX-packaged application (WinUI 3, WPF, Win32, or any other
framework) for Microsoft Store submission, apply this domain knowledge. For
automated Partner Center listing metadata, screenshots/trailers, and delta-only
submission bundles, see `store-listing-automation`; for SVG-to-PNG MSIX and
Partner Center artwork generation, see `icon-assets`.

# Microsoft Store Submission — Domain Knowledge

## Partner Center Identity Alignment

### Required Manifest Changes
When you reserve an app name in Partner Center, you receive identity values that must be set
in `Package.appxmanifest`:

```xml
<Identity
    Name="12345Publisher.AppName"
    Publisher="CN=XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
    Version="1.0.0.0"
    ProcessorArchitecture="neutral" />

<Properties>
    <DisplayName>App Name</DisplayName>
    <PublisherDisplayName>Publisher Name</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
    <uap17:UpdateWhileInUse>defer</uap17:UpdateWhileInUse>
</Properties>

<mp:PhoneIdentity PhoneProductId="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
                  PhonePublisherId="YYYYYYYY-YYYY-YYYY-YYYY-YYYYYYYYYYYY" />
```

### Key Fields
| Field | Source | Notes |
|-------|--------|-------|
| `Identity Name` | Partner Center → App identity | Format: `<PublisherId>.<AppName>` (e.g., `12345Publisher.AppName`) |
| `Identity Publisher` | Partner Center → App identity | `CN=<PublisherGuid>` from your publisher certificate |
| `PublisherDisplayName` | Partner Center → Account settings | Must match exactly |
| `PhoneProductId` | Partner Center → App identity | Real app GUID assigned by Partner Center |
| `PhonePublisherId` | Partner Center → App identity | Real publisher GUID matching `CN=<PublisherGuid>` (not an all-zeros placeholder) |
| `Identity Version` | You set this | Must be 4-part: `x.y.z.0` |
| `uap17:UpdateWhileInUse` | Manifest `<Properties>` | Set to `defer` so Store auto-updates do not abruptly terminate running background servers, CLI sessions, or tray apps |

### Packaged Full-Trust & CLI Application Declarations
- On `<Application>`, declare `EntryPoint="Windows.FullTrustApplication"`,
  `uap10:TrustLevel="mediumIL"`, and `uap10:RuntimeBehavior="packagedClassicApp"`.
- For pure CLI / headless apps invoked through `windows.appExecutionAlias`, set
  `AppListEntry="none"` on `<uap:VisualElements>` and explain the alias launch
  steps in `notesForCertification`.

### Common Mistakes
- Using placeholder values (`CN=MyApp`) — Store rejects packages with wrong publisher.
- Leaving `PhoneProductId` or `PhonePublisherId` as dummy/all-zero GUIDs — align both with Partner Center and validate parity in `Test-StoreListing.ps1`.
- `PublisherDisplayName` mismatch — must be identical to your Partner Center account name.
- Emitting both `Square44x44Logo.png` and `Square44x44Logo.scale-100.png` — keep the unsuffixed base filename as `scale-100` to avoid duplicate MakePri `scale-100` candidates.

### App Name Availability & Reservation Holds
When Partner Center rejects a new app name with `"The name is not available"` even
though no public Microsoft Store listing is visible, check these verified rules:

- **No generic phrase/keyword blocklist**: descriptive phrases such as `"for Windows"`
  are allowed in app names. Disallowed characters produce a separate character-validation
  error rather than `"The name is not available"`.
- **Case-insensitive, whitespace-normalized `Application`-scope matching**: availability
  checks normalize casing and whitespace across the entire `Application` scope, not just
  live public US Store titles. A name with no public listing can still be occupied by:
  - an unpublished draft reservation (held for **3 months**),
  - a hidden, private-audience, direct-link, or delisted product,
  - a secondary or localized reserved name on an existing product — inspect **Manage app
    names** across your own apps in Partner Center, or
  - an add-on, IAP, or bundle sharing the `Application` scope.
- **~20-minute failed-create reservation hold**: if a previous app creation attempt
  failed mid-flight, Partner Center can keep a temporary reservation hold for roughly
  **20 minutes**. Wait ~20 minutes and re-check availability; Partner Center reconciles
  and frees the name automatically without requiring support intervention.
- **Store protocol URI**: to open the App Installer (WinGet) Product Display Page
  directly in the Microsoft Store client, use
  `ms-windows-store://pdp/?ProductId=9NBLGGH4NNS1`.

## Signing Configuration

### For Store Submission
The Microsoft Store re-signs packages with its own certificate. Disable local
signing and suppress sideloading/test wrapper artifacts:
```xml
<!-- In .csproj PropertyGroup -->
<AppxPackageSigningEnabled>false</AppxPackageSigningEnabled>
<GenerateTemporaryStoreCertificate>True</GenerateTemporaryStoreCertificate>
<GenerateAppInstallerFile>false</GenerateAppInstallerFile>
<GenerateTestArtifacts>false</GenerateTestArtifacts>
```
- `AppxPackageSigningEnabled=false` — don't sign during build (Store handles it).
- `GenerateTemporaryStoreCertificate=True` — creates a temporary cert for local dev/testing
  so the package can still be registered locally during development.
- `GenerateAppInstallerFile=false` & `GenerateTestArtifacts=false` — keep Store
  builds clean of sideloading `.appinstaller` files and test install scripts.

### For Sideloading (Non-Store)
If distributing outside the Store, you need to sign with your own certificate:
```xml
<AppxPackageSigningEnabled>true</AppxPackageSigningEnabled>
<PackageCertificateThumbprint>YOUR_CERT_THUMBPRINT</PackageCertificateThumbprint>
```

### For Unsigned Development / Internal Distribution
When producing unsigned MSIX packages (`AppxPackageSigningEnabled=false`),
**never append the unsigned OID (`OID.2.25.311729368913984317654407730594956997722=1`)**
to the `Identity Publisher` attribute. Keep the clean publisher subject string
consistent across signed, unsigned, and Store manifests.

## Self-Contained Packaging

### Why Self-Contained
Self-contained apps bundle the .NET runtime and don't require users to install it separately.
For Store apps, this ensures the app works on any Windows machine without prerequisites.

### Configuration
Gate `SelfContained` on a `RuntimeIdentifier` being set so per-architecture MSIX
packaging bundles the runtime while plain builds and test P2P references remain
framework-dependent:

```xml
<PropertyGroup Condition="'$(RuntimeIdentifier)' != ''">
    <SelfContained>true</SelfContained>
    <WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>
</PropertyGroup>
```

- **Multi-RID restore nuance (.NET 9 vs .NET 10)**: on .NET 9, multi-RID restore
  can demand foreign-architecture runtime packs even for framework-dependent
  builds (`NU1100` if absent from feeds/cache); on .NET 10, an ARM64 build only
  needs the ARM64 apphost pack when framework-dependent, while self-contained
  packaging still needs the target RID's runtime pack.

### Framework Dependency Stripping (CRITICAL)
`WindowsAppSDKSelfContained=true` does NOT automatically remove the `PackageDependency` element
from the generated `AppxManifest.xml`. The app will still require the WinAppRuntime framework
package at install time unless you strip it.

**Fix:** Add a post-build MSBuild target:
```xml
<!--
  WindowsAppSDKSelfContained=true doesn't strip the framework PackageDependency
  from the generated manifest. This target removes it post-build so the app runs
  without the WinAppRuntime framework package installed.
-->
<Target Name="RemoveWinAppRuntimeDependency"
        AfterTargets="Build"
        Condition="'$(WindowsAppSDKSelfContained)' == 'true'"
        Inputs="$(OutputPath)AppxManifest.xml"
        Outputs="$(OutputPath)AppxManifest.xml.patched">
    <Exec Command="powershell -NoProfile -Command &quot;if (Test-Path '$(OutputPath)AppxManifest.xml') { (Get-Content '$(OutputPath)AppxManifest.xml' -Raw) -replace '&lt;PackageDependency[^/]*/&gt;','' | Set-Content '$(OutputPath)AppxManifest.xml' -NoNewline }&quot;"
          Condition="Exists('$(OutputPath)AppxManifest.xml')" />
    <Touch Files="$(OutputPath)AppxManifest.xml.patched" AlwaysCreate="true" />
</Target>
```

## Version Management

### MSIX Version Requirements
- MSIX requires a **4-part version**: `Major.Minor.Patch.0` (the 4th part must be 0 for Store).
- Keep `<Version>` in the csproj and `<Identity Version>` in the manifest in sync.
- Follow SemVer for the first 3 parts; always set the 4th to `0`.

### Where to Set Version
```xml
<!-- .csproj -->
<Version>1.2.0</Version>

<!-- Package.appxmanifest -->
<Identity Version="1.2.0.0" ... />
```

### Date-Based Pre-Release Versioning Gotchas
- Each of the 4 MSIX version fields is a **`uint16` (0–65535)** — a full
  `yyyyMMdd` value like `20260820` overflows and fails packaging. Encode dates
  as `Year.MMdd.HHmm.0` (e.g., `2026.820.1150.0`), which stays monotonic within
  a day and preserves `0` in the 4th field for Store compliance.
- When stamping `Identity Version` programmatically in PowerShell, use a
  **case-sensitive, anchored** replacement (or XML DOM update) targeting only
  `<Identity ... Version="..."` — a broad case-insensitive `-replace` on
  `version="..."` will corrupt `<?xml version="1.0"?>`, `MinVersion`, or
  `MaxVersionTested`.

### Symbols, Deterministic Builds, Native AOT CLI Packaging & Third-Party Notices
- **Native AOT console `Exe` MSIX packaging**: the Windows App SDK only
  auto-enables the publish output group for `WinExe` apps. For a console
  `OutputType=Exe` published with `dotnet publish -p:PublishAppxPackage=true`,
  enable the publish output group explicitly and reference only the MSIX build
  tooling (without bundling the WinUI runtime):
  ```xml
  <PropertyGroup>
      <IncludePublishItemsOutputGroup Condition="'$(PublishAppxPackage)' == 'true'">true</IncludePublishItemsOutputGroup>
      <DefaultItemExcludes>$(DefaultItemExcludes);AppPackages\**;BundleArtifacts\**</DefaultItemExcludes>
  </PropertyGroup>
  <ItemGroup>
      <PackageReference Include="Microsoft.WindowsAppSDK.Base">
          <ExcludeAssets>runtime;native;contentFiles</ExcludeAssets>
      </PackageReference>
  </ItemGroup>
  ```
- **Native AOT `.appxsym` parity**: for `PublishAot=true` builds, pack the
  **actual Native AOT publish PDB** matching the packaged native `.exe` into
  `.appxsym` for both `x64` and `arm64` inside the Store `.msixupload`, and
  assert in CI that `.msixupload` contains `1` `.msixbundle` and `2` `.appxsym`
  entries.
- **Strip private source paths (including Native AOT PDBs)**: enable
  `<Deterministic>true</Deterministic>`, `<PathMap>`,
  `<ContinuousIntegrationBuild>true</ContinuousIntegrationBuild>`, and native
  linker `/PDBALTPATH:%_PDB%` so local workstation and user-profile paths are
  not embedded in release binaries or `.appxsym` PDBs. Verify with an automated
  package check script (`Verify-Msix.ps1`) asserting zero leaked workspace or
  profile paths in both `.exe` and `.pdb`.
- **Bundle `THIRD-PARTY-NOTICES.txt`**: include attribution notices for bundled
  NuGet and native dependencies in the package payload before public/Store
  release.
- **Store release-notes contract**: keep plain-text release notes in
  `store/release-notes/vX.Y.Z.txt` (drafted with `scripts/New-StoreReleaseNotes.ps1`
  from `CHANGELOG.md`) and enforce **<= 1,500 characters** in CI before tagging
  a release. Reuse the exact file as both the GitHub Release body and Partner
  Center "What's new" text. Keep the content strictly user-visible — tag build,
  packaging, Native AOT / NAOT, manifest, `.appxsym` PDB, dependency, and CI
  items with `<!-- internal -->` in `CHANGELOG.md` so they are omitted from
  Store release notes.

## Solution Configuration

### Platform Locking
Lock the solution to only the platforms you actually build for — don't include AnyCPU:
```xml
<!-- .slnx -->
<Solution>
    <Configurations>
        <Platform Name="x64" />
    </Configurations>
    <Project Path="src/MyApp.csproj">
        <Platform Project="x64" />
        <Deploy />
    </Project>
</Solution>
```

### ProcessorArchitecture
Set `ProcessorArchitecture="neutral"` in the manifest `<Identity>` if you want the Store to
determine architecture, or use `x64`/`arm64` for architecture-specific packages.

## CI/CD for Store Builds

### GitHub Actions Workflow
```yaml
name: Store Build
on:
  push:
    tags: ['v*']
permissions:
  contents: read
concurrency:
  group: store-build-${{ github.ref }}
  cancel-in-progress: true
jobs:
  build:
    runs-on: windows-latest
    strategy:
      matrix:
        platform: [x64, ARM64]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '10.0.x'
      - uses: microsoft/setup-msbuild@v2
      - run: msbuild MyApp.csproj -restore -p:Platform=${{ matrix.platform }} -p:Configuration=Release -p:ContinuousIntegrationBuild=true
      - uses: actions/upload-artifact@v4
        with:
          name: msix-${{ matrix.platform }}
          path: '**/*.msix'
          retention-days: 14
```

### Key CI & Release Notes
- **MSBuild required** — `dotnet build` doesn't support MSIX packaging tasks.
- Use `microsoft/setup-msbuild@v2` to find MSBuild.
- Build per-platform (`x64`, `ARM64`) — not `AnyCPU`.
- **3-way version parity check**: in tag-driven `release.yml`, assert that the
  pushed tag (`vX.Y.Z` minus `v`), `.csproj` / `Directory.Build.props`
  `<Version>`, and `Package.appxmanifest` `<Identity Version>` (`X.Y.Z.0`) all
  match before building.
- **Release artifacts, baseline & automated Partner Center submission**: pack
  the combined `x64` + `ARM64` `.msixbundle` and real publish-PDB `.appxsym`
  files into `.msixupload` (verifying 1 `.msixbundle` + 2 `.appxsym` entries),
  resolve the prior stable release's `*_store-listing.zip` across paginated
  releases (`per_page=100`) to build a delta listing bundle and compute
  `IS_LATEST_STABLE`, emit `SHA256SUMS.txt` + SLSA provenance via
  `actions/attest-build-provenance` (`id-token: write`, `attestations: write`),
  and submit both `.msixupload` and listing deltas via the Partner Center
  Submission API (`scripts/Ci/Submit-MicrosoftStore.mjs` with release-intent
  gating and `targetPublishMode=Manual`) rather than package-only `msstore publish`
  (see `store-listing-automation`).
- **Store install & verification docs**: publish a `docs/install-from-store.md`
  page documenting unambiguous WinGet Store installation
  (`winget install --id <StoreProductId> --source msstore`) and post-install
  verification (`winget show --id <StoreProductId> --source msstore` and
  `Get-AppxPackage -Name '<PackageIdentityName>'`).
- **GitHub Actions artifact storage trap**: dual-arch `.msix` and `.msixupload`
  artifacts quickly exhaust private-repository Actions storage under the 90-day
  default retention. Always set an explicit short `retention-days` (e.g., `7`–`14`)
  on CI upload steps.
- Tests can use `dotnet test` (MSBuild not required for test projects).

## Distribution Channels: Microsoft Store vs. `microsoft/winget-pkgs`

| Channel | Signing Requirement | Notes |
|---|---|---|
| **Microsoft Store (`winget --source msstore`)** | Store signs `.msixbundle` for free on ingestion | Preferred path for MSIX distribution without purchasing a code-signing certificate. |
| **WinGet Community Repo (`microsoft/winget-pkgs`)** | Rejects unsigned and self-signed MSIX during clean-VM sandbox validation | Requires either Store (`msstore`), a publicly trusted CA certificate signing the `.msixbundle` in CI, or shipping a portable `.zip` (`NestedInstallerType: portable`) alongside Store MSIX. |

## Pre-Public & Store Compliance Checklist

Before flipping a Store app repository public or submitting to Partner Center:
- **Public Privacy Policy URL**: required by both Partner Center and
  `microsoft/winget-pkgs` policy 1.5.1 whenever an app handles credentials or
  caches metadata/logs. Host it at a stable public URL (e.g., GitHub Pages) and
  link it from the app's Settings About page.
- **Security & attribution files**: include `SECURITY.md` (covering auth/token
  and network threat boundaries) and bundle `THIRD-PARTY-NOTICES.txt`.
- **Capability justifications**: prepare written Partner Center justifications
  for restricted/broad capabilities (such as `runFullTrust` and
  `privateNetworkClientServer`).
- **Non-production environment gating & repo audit**: strip or gate staging/dev
  endpoints out of default public Release builds, verify third-party public
  distribution terms for any reused OAuth client IDs, and run a git-history and
  working-tree leak scan before making the repository public.

## WACK & Clean-VM Validation
- Run **Windows App Certification Kit (`AppCertKit` / WACK)** against the
  built `.msix` / `.msixbundle` before submitting to Partner Center.
- Test install, launch, upgrade, and uninstall on isolated **clean `x64` and
  `ARM64` VMs** that have neither .NET nor Windows App Runtime preinstalled.
- See `store-listing-automation` for source-controlled `store/listing.json`
  validation, Partner Center artwork/screenshots/trailers, and delta-only
  submission bundles.

## Installer Parity (Migrating from Inno Setup / MSI to MSIX)

When converting a traditional installer (Inno Setup, MSI, NSIS) to MSIX, audit the
old installer's `[Code]`/registry sections for behaviors MSIX must replicate declaratively:

- **File-type associations**: Declare via `uap:Extension Category="windows.fileTypeAssociation"`.
  Each file type can specify its own icon (`Logo`). Generate the manifest block from a
  file-type→icon mapping rather than hand-authoring dozens of entries.
- **App Paths**: The installer's `App Paths` registry key (for launching by exe name from
  Run dialog) has no direct MSIX equivalent — the app alias comes from
  `uap3:Extension Category="windows.appExecutionAlias"`.
- **Context menus**: `windows.fileTypeAssociation` covers file/folder right-click; for
  Drive or Background context menus, use a sparse package or `desktop4:` / `desktop5:`
  context menu extensions.
- **PATH / environment**: MSIX apps can't modify the system PATH; use execution aliases
  instead.
- Verify which icon files the old installer references so each file-type association
  points at the right icon.

## VM Testing MSIX Packages

- MSIX must be **signed** or sideloaded with `Add-AppxPackage -AllowUnsigned` (dev only).
- Enable Developer Mode or the sideloading policy on the test VM.
- For unsigned test packages, either self-sign with a cert added to the VM's Trusted
  People store, or use `-AllowUnsigned` on Windows 11+.
- Insider/context-menu features may require `quality: "insider"` and a registered CLSID
  in `product.json` (relevant when building forks like packaged VS Code).

## Store Submission Checklist
1. Reserve app name in [Partner Center](https://partner.microsoft.com/dashboard)
2. Update `Package.appxmanifest` with Partner Center identity values
3. Set `AppxPackageSigningEnabled=false` and `GenerateTemporaryStoreCertificate=True`
4. Configure self-contained packaging + framework dependency stripping
5. Set version to 4-part format (`x.y.z.0`)
6. Build MSIX packages for each target platform
7. Upload to Partner Center → Packages
8. Complete Store listing (user-focused description, features, captions, screenshots, release notes, age rating, etc. — omit implementation details like Native AOT / NAOT, UI frameworks, or packaging internals; keep technical notes in `notesForCertification`; see `store-listing-automation`)
9. Submit for certification
