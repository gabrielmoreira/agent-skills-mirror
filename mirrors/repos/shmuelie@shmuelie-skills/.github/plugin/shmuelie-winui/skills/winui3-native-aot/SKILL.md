---
name: winui3-native-aot
description: "Native AOT (PublishAot) for WinUI 3 applications: day-one AOT/trim analyzer guardrails, CsWinRT partial-type rules, zero-reflection replacements for JSON/validation/DI/XAML, Community Toolkit AOT compatibility, DisplayArea workaround, x64/arm64 linking, and runtime verification. Use when enabling, auditing, or fixing Native AOT in a WinUI 3 app."
---

When enabling, auditing, or troubleshooting .NET Native AOT (`PublishAot=true`)
in a WinUI 3 / Windows App SDK application, apply this domain knowledge.

# WinUI 3 Native AOT — Domain Knowledge

## When Native AOT Applies (and When It Does Not)

- **Supported baseline**: Windows App SDK 1.6+ on .NET 9+ (prefer .NET 10 for
  current CsWinRT/trimming fixes and C# 13/14 `partial` property support).
- **When NOT to force Native AOT**: if the app must host an in-process library
  that depends on runtime `Reflection.Emit`, dynamic assembly loading, or
  untrimmable reflection graphs (for example, legacy ETW/TraceEvent decoders),
  use **ReadyToRun** (`PublishReadyToRun=true`) + self-contained MSIX instead of
  crippling trimming or fighting fragile workarounds.

## Day-One Analyzer & Project Guardrails

Enable analyzers on **every** project (`Core`, `ViewModels`, and `App`) from day
one so AOT/trim regressions fail during ordinary `dotnet build` / `dotnet test`,
not only during Release MSIX publishing:

```xml
<!-- Shared across Core, ViewModels, and App -->
<PropertyGroup>
  <IsAotCompatible>true</IsAotCompatible>
  <EnableAotAnalyzer>true</EnableAotAnalyzer>
  <EnableTrimAnalyzer>true</EnableTrimAnalyzer>
  <CsWinRTAotWarningLevel>2</CsWinRTAotWarningLevel>
</PropertyGroup>

<!-- In the WinUI 3 App .csproj for Release packaging -->
<PropertyGroup Condition="'$(Configuration)' == 'Release' and '$(RuntimeIdentifier)' != ''">
  <PublishAot>true</PublishAot>
  <PublishTrimmed>true</PublishTrimmed>
  <SelfContained>true</SelfContained>
  <WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>
  <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
</PropertyGroup>
```

- **Self-contained WinAppSDK is mandatory**: the framework-package
  WindowsAppRuntime deployment model is **incompatible** with Native AOT. Always
  pair `PublishAot=true` with `<WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>`.
- **Keep Debug fast**: leaving `PublishAot` off in Debug gives a fast JIT inner
  loop while `EnableAotAnalyzer` + `EnableTrimAnalyzer` still catch reflection
  regressions continuously.

## CsWinRT & XAML AOT Discipline

| Rule / Failure Mode | Fix |
|---|---|
| **`CsWinRT1028`** on custom WinUI types (frequently hit on `ContentDialog` subclasses) | Mark **every** class crossing the WinRT ABI (`Window`, `Page`, `UserControl`, `ContentDialog`, custom `DependencyObject`) as `partial` so CsWinRT emits AOT marshalling glue. |
| **`MVVMTK0045`** (field-backed `[ObservableProperty]`) | Do **not** suppress `MVVMTK0045`. Convert to C# 13/14 `public partial T Prop { get; set; }` (`CommunityToolkit.Mvvm` 8.4+). |
| Reflection `{Binding ...}` (e.g., `{Binding SelectedItem.Tag, ElementName=Tabs}` on `SwitchPresenter`) | Replace with compiled `{x:Bind}` bound to a typed ViewModel property updated from `SelectionChanged`. |
| `DisplayMemberPath="Name"` on `ComboBox` / `ListView` | Reflection-based property lookup breaks under trimming/AOT. Use a typed `<DataTemplate x:DataType="...">` with `{x:Bind Name}`. |
| **`ComboBox.ItemsSource = string[]` crashes at runtime (`0xc000027b` / `E_INVALIDARG`)** | Builds with **zero** AOT/trim warnings, then crashes `Microsoft.UI.Xaml.dll` / `CoreMessagingXP.dll` on pages or `ContentDialog`s (or throws `"Value does not fall within the expected range."`). Replace `string[]` `ItemsSource` bindings with explicit `<ComboBoxItem>` children (or an AOT-projected collection/template) and guard dialog presentation with `try/catch`. |
| **`DisplayArea.FindAll()` throws `E_NOINTERFACE` under Native AOT** | Do not rely on `DisplayArea.FindAll()` for multi-monitor window-bounds validation under AOT. Enumerate visible work areas via `CsWin32` (`EnumDisplayMonitors` + `GetMonitorInfo`). |

## Common AOT Blockers & Zero-Reflection Replacements

### 1. `System.Text.Json` (`IL2026` / `IL3050`)
- Never call reflection `JsonSerializer.Serialize`/`Deserialize` or non-generic
  `new JsonStringEnumConverter()`.
- Define a `[JsonSerializable]` `JsonSerializerContext` and use the generic
  `JsonStringEnumConverter<TEnum>` (or `[JsonConverter(typeof(JsonStringEnumConverter<MyEnum>))]`).
- If a third-party SDK exposes mutable `JsonSerializerOptions` (e.g., a static
  `JsonOptions` property), register a source-generated contract context and
  generic enum converters at startup before first use.

### 2. `ObservableValidator` & `DataAnnotations` (`IL2026` / `IL2075`)
- `CommunityToolkit.Mvvm`'s `ObservableValidator` (`ValidateAllProperties`,
  `ValidateProperty`) and `GetType().GetProperty(...)` helpers rely on runtime
  reflection and fail AOT analysis.
- **Replacement**: use a lightweight zero-reflection base class (e.g.,
  `ValidatableDialogViewModel` or `ValidateRules(...)`) that evaluates explicit
  lambda/method rules and updates an error collection or `ValidationMessage`
  property.

### 3. `ObservableRecipient.IsActive` Auto-Registration
- Setting `ObservableRecipient.IsActive = true` uses reflection to discover
  `IRecipient<T>` interfaces on the type.
- **Replacement**: inject `IMessenger` and call
  `messenger.Register<MyMessage>(this, static (r, m) => ((MyVm)r).Receive(m))`
  explicitly (and `messenger.UnregisterAll(this)` on disposal/unload).

### 4. Dependency Injection & Hosting
- Prefer `Host.CreateEmptyApplicationBuilder(...)` (or plain `ServiceCollection`)
  over `Host.CreateApplicationBuilder(...)` to avoid reflection-heavy default
  configuration/logging providers.
- Use explicit generic registrations (`AddSingleton<IFoo, Foo>()`); never use
  assembly scanning or open `GetService(Type)` on statically unknown types.
- Use source-generated `[LoggerMessage]` for structured logging.

### 5. Third-Party SDKs, Native Sidecar DLLs, YAML & WebView2
- **Root the full transitive SDK assembly graph (including type-forwarded crypto
  types)**: when an unavoidable third-party SDK uses internal reflection
  (`Activator.CreateInstance`, service activation, or protocol message
  factories), rooting only top-level `Contracts` / `Management` assemblies is
  insufficient. Root the transport and protocol implementation assemblies as
  well — for example, with `Microsoft.DevTunnels`, omitting
  `Microsoft.DevTunnels.Connections`, `Microsoft.DevTunnels.Ssh`, and
  `Microsoft.DevTunnels.Ssh.Tcp` causes
  `ActivateService<PortForwardingService>()` to throw `MissingMethodException`
  and `SshMessage` subclasses to fail `Activator.CreateInstance` under Release
  Native AOT. Type-forwarded cryptography implementations (such as
  `System.Security.Cryptography.ECDiffieHellmanCng`, forwarded from
  `System.Security.Cryptography.Cng` into `System.Security.Cryptography`) can
  also be trimmed away unless explicitly rooted. Scope preservation narrowly
  with `<TrimmerRootAssembly Include="Sdk.AssemblyName" />` (and targeted
  descriptor roots where needed) plus an end-to-end Release AOT smoke test —
  never disable trimming globally.
- **Fatal exceptions inside infinite retry loops & false-positive active UI
  state**: SDK connectors configured with `EnableRetry = true` and no retry cap
  or fatal-exception filter will retry deterministic AOT/reflection failures
  (such as `MissingMethodException`, `TypeLoadException`, or
  `NotSupportedException`) indefinitely. When `ConnectAsync` never throws and
  retry callbacks do not surface errors, error banners remain hidden and
  ViewModels, filters, or tray indicators can falsely report a `Host` or
  `Client` session as `Connected` / `Hosting` while stuck in a permanent retry
  loop:
  - Classify deterministic programming/AOT exceptions (`MissingMethodException`,
    `TypeLoadException`, `MissingMemberException`, `NotSupportedException`) as
    **non-retryable** and abort the retry loop immediately.
  - Enforce bounded retry counts/backoff and populate observable error state on
    every retry and disconnect callback.
  - Keep `Connecting`, `Retrying`, `Disconnected`, and `Faulted` states
    explicitly distinct from genuinely active `Connected` / `Hosting` states in
    ViewModels, status filters, and tray indicators.
- **Adjacent native sidecar DLLs**: when AOT apps depend on native broker or
  interop binaries (for example, `msalruntime.dll` for MSAL WAM), verify the
  packaging script copies those sidecar DLLs alongside the native `.exe` in
  both MSIX and portable ZIP layouts.
- **Reflection-free YAML under AOT**: standard `YamlDotNet` reflection
  deserialization fails trimming/AOT; use
  `Vecc.YamlDotNet.Analyzers.StaticGenerator` with a static `StaticContext`
  when parsing YAML in `PublishAot=true` apps.
- **WebView2 caveat**: `Microsoft.Web.WebView2` / WinUI `WebView2` has historically
  lagged full Native AOT compatibility. Prefer external browser / WAM broker auth
  in AOT apps; if `WebView2` is required, verify your exact SDK + `PublishAot`
  combination end-to-end before committing to it.

## Windows Community Toolkit (`CommunityToolkit.WinUI.*`) AOT Matrix

See `winui3-community-toolkit` for full XAML/C# control recipes and
reflection-removal migrations. Summary for `8.2.x` on `nuget.org`:

| Package / Type | Native AOT Status (`8.2.x` on `nuget.org`) | Notes |
|---|---|---|
| `Controls.SettingsControls` (`SettingsCard`, `SettingsExpander`) | **Verified AOT-safe** | Works with `{x:Bind}` and `x:Uid` resources. |
| `Controls.Sizers` (`GridSplitter`) | **Verified AOT-safe** | Works for horizontal and vertical split panes. |
| `Controls.Primitives` (`WrapPanel`, `SwitchPresenter`) | **Verified AOT-safe** | Bind `SwitchPresenter.Value` via `{x:Bind}`, never `{Binding}`. |
| `Controls.Segmented` (`Segmented`, `SegmentedItem`) | **Verified AOT-safe** | Use `SelectionChanged` or `{x:Bind}` selected index/value. |
| `Controls.MetadataControl` | **Verified AOT-safe** | Clean replacement for manual bullet `<Run>` chains. |
| `Helpers` (`NetworkHelper`), `Extensions` (`DispatcherQueueTimer.Debounce`, `TextBoxExtensions`), `Animations` (`Implicit`) | **Verified AOT-safe** | Unsubscribe `NetworkHelper` on `Window.Closed`; stop debounce timers in `OnNavigatedFrom`. |
| `Collections` (`AdvancedCollectionView`) | **Avoid under AOT** | `SortDescription("PropertyName", ...)` uses runtime reflection. Use typed LINQ filtering/sorting in the ViewModel instead. |
| `CommunityToolkit.Labs.WinUI.Shimmer` | **Avoid under AOT** | Requires a non-NuGet.org Labs feed, targets `net7.0`, and emits `IL2104`. Use native WinUI indeterminate `ProgressBar` instead. |

## Linking, Symbols & Runtime Verification

### Toolchain Prerequisites (`x64` and `arm64`)
Native AOT linking requires the Visual Studio C++ toolchain for the target
architecture **and** `vswhere.exe` on `PATH` (otherwise linking fails with
`'vswhere.exe' is not recognized` or native exit `123`):

```cmd
call "C:\Program Files\Microsoft Visual Studio\18\Enterprise\VC\Auxiliary\Build\vcvarsall.bat" amd64
set PATH=C:\Program Files (x86)\Microsoft Visual Studio\Installer;%PATH%
```

Use `amd64_arm64` (cross-compile from x64 host) or `arm64` for ARM64 builds, and
scope the environment change to the build shell. On GitHub Actions, `windows-2025`
includes `VC.Tools.ARM64` for cross-compilation and `windows-11-arm` supports
native `win-arm64` AOT linking.

### Packaging Publish PDBs (`.appxsym`) & Source-Path Stripping
- Ensure your MSIX packaging script archives the **real Native AOT publish PDB**
  from the publish output (matching the packaged native `.exe` bytes) into
  `.appxsym`, rather than an intermediate JIT build PDB.
- **`ContinuousIntegrationBuild=true` alone is not enough for AOT PDBs**: native
  linking can still embed local workstation and user-profile paths into the
  binary or PDB. Combine `<Deterministic>true</Deterministic>`, `<PathMap>`,
  `<ContinuousIntegrationBuild>true</ContinuousIntegrationBuild>`, and native
  linker `/PDBALTPATH:%_PDB%` (via `<LinkerArg Include="/PDBALTPATH:%_PDB%" />`),
  then scan both the packaged `.exe` and `.pdb` in CI to assert zero leaked
  workspace or user-profile paths.

### Proving the Packaged App Is Truly Native AOT
A green build is not proof that the packaged MSIX contains the AOT binary:
1. **Static PE check**: inspect the `.exe` inside the `.msix` and confirm it has
   no CLR header (`HasCLR=False`) and matches the expected machine architecture
   (`Amd64` / `Arm64`).
2. **Runtime module check**: launch the installed/registered app and verify zero
   CoreCLR/JIT modules are loaded:
   ```powershell
   $proc = Get-Process -Name 'MyApp'
   $clr = $proc.Modules | Where-Object { $_.ModuleName -match 'coreclr|clrjit' }
   if ($clr) { throw "Unexpected CLR modules loaded: $($clr.ModuleName -join ', ')" }
   ```
3. **Crash check**: confirm the process stays responsive (`$proc.Responding`) and
   no new `.NET Runtime` or `Application Error` events appear in the Windows
   Application Event Log.
4. **End-to-end Release AOT transport test**: exercise real network/protocol
   connection establishment (not just Debug/JIT runs or launch-only smoke
   checks) whenever the app hosts reflection-heavy third-party SDKs, so trimmed
   transport/message types or crypto implementations fail fast during testing.
