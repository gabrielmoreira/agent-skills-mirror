---
name: winui3-msix
description: "WinUI 3 application architecture, compiled {x:Bind} with partial [ObservableProperty], WinUI-free ViewModels, reactive TTL-cached MVVM lifecycles, XAML/windowing gotchas, Windows Community Toolkit controls, and MSIX packaging. Use when building, structuring, testing, or packaging WinUI 3 apps."
---

When working on WinUI 3 applications, MVVM view-model architecture, XAML gotchas,
or MSIX packaging, apply this domain knowledge. For Native AOT (`PublishAot=true`)
guardrails and Community Toolkit AOT compatibility, also use `winui3-native-aot`.
For system-tray lifecycles and Windows desktop auth, see `winui3-tray-shell` and
`windows-desktop-auth`.

# WinUI 3 / MSIX / WinAppSDK — Domain Knowledge

## Data Binding & MVVM (Modern .NET 9/10 + CommunityToolkit.Mvvm 8.4+)

### Preferred Pattern: C# 13/14 `partial` `[ObservableProperty]` + `{x:Bind}`
With `CommunityToolkit.Mvvm` 8.4+ and C# 13/14 (`<LangVersion>13.0</LangVersion>`
or `14.0`), declare observable properties as **`partial` properties**, not backing
fields:

```csharp
public partial class ItemViewModel : ObservableObject
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasSelection))]
    [NotifyCanExecuteChangedFor(nameof(DeleteCommand))]
    public partial string? SelectedId { get; set; }

    public bool HasSelection => !string.IsNullOrEmpty(SelectedId);

    [RelayCommand(CanExecute = nameof(HasSelection))]
    private Task DeleteAsync(CancellationToken ct) => /* ... */;
}
```

- **Compiled `{x:Bind}` works everywhere**: bind directly on pages
  (`{x:Bind ViewModel.SelectedId, Mode=OneWay}`), inside
  `<DataTemplate x:DataType="vm:ItemViewModel">`, and on buttons
  (`Command="{x:Bind ViewModel.DeleteCommand}"`).
- **Do NOT suppress `MVVMTK0045`**. Keep the analyzer active so field-backed
  `[ObservableProperty]` regressions (which break CsWinRT / Native AOT marshalling)
  fail at build time.
- **Prefer static `{x:Bind}` helpers over `IValueConverter`**: small static
  methods such as `XamlBind.Visible(bool)` and `XamlBind.Collapsed(bool)` stay
  compile-time checked and reflection-free.

### Legacy / Reflection `{Binding}` Caveats (Only When `{x:Bind}` Cannot Be Used)
- Field-backed `[ObservableProperty]` triggers `MVVMTK0045` and can fail with
  `E_NOINTERFACE` under `{x:Bind}` in DataTemplates / CsWinRT. Migrate to
  `partial` properties instead of suppressing `MVVMTK0045`.
- Reflection `{Binding}` requires `[Bindable]` (`Microsoft.UI.Xaml.Data`) on
  ViewModel classes and is **not Native AOT-safe**.
- `[GeneratedBindableCustomProperty]` generates `ICustomPropertyProvider` but
  does not automatically replace proper `INotifyPropertyChanged` wiring.
- `{Binding SelectedItem, Mode=TwoWay}` on `ComboBox` can fail to propagate
  complex objects reliably; prefer `{x:Bind}` with `TwoWay` + generated
  `partial void On<Prop>Changed(...)` or an explicit `SelectionChanged` handler.
- Avoid `required` / `init`-only properties on models instantiated or mutated
  through XAML/WinRT reflection paths.

## Testable Architecture: WinUI-Free ViewModels

### Primary Pattern: Separate `*.ViewModels` Class Library
Do **not** reference the WinUI app project from a unit-test project — the
Windows App SDK module auto-initializer (`.cctor`) crashes in a test host.
Instead, split the solution into four clean layers:

1. **`MyApp.Core`** (`net10.0`) — domain models, API/service clients, persistence.
2. **`MyApp.ViewModels`** (`net10.0`) — WinUI-free ViewModels using plain CLR
   types (`bool`, `string`, `ObservableCollection<T>`, domain enums) and thin
   platform seams:
   - `IUiDispatcher` (`TryEnqueue(Action)`) — tests inject an immediate synchronous dispatcher.
   - `IDialogService` — hosts WinUI `ContentDialog`s behind testable methods.
   - `IClipboardLauncher` — clipboard copy and browser launch.
   - `IStartupTaskService` — MSIX startup-task status/toggle.
   - `IMessenger` (`WeakReferenceMessenger.Default`) — cross-page banners and navigation.
3. **`MyApp.App`** (`net10.0-windows10.0.26100.0`) — WinUI 3 views, XAML,
   `XamlBind` helpers, and WinUI implementations of the platform seams.
4. **`MyApp.Tests`** (`net10.0`) — references `MyApp.Core` and `MyApp.ViewModels`
   directly with zero Windows App SDK dependency.

### Single-Project Fallback (When ViewModels Cannot Be Split)
If you cannot extract a separate ViewModels project:
- Compile only non-UI source files into the test project via
  `<Compile Include="..\Models\*.cs" />`.
- Set `<WindowsAppSdkAutoInitialize>false</WindowsAppSdkAutoInitialize>` and
  `<Compile Remove="**\*AutoInitializer*.cs" />` in the test `.csproj`.
- Set `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` if compiled files include
  `[LibraryImport]` or `[GeneratedComInterface]` generated code.

## Reactive MVVM Page Lifecycle (`AsyncPageViewModelBase`)

Avoid reloading remote data on every `Loaded` event or forcing users to click
manual "Load" buttons. Use a shared base ViewModel for data-backed pages:

- **TTL cache + in-flight deduplication**: guard `EnsureLoadedAsync(bool forceRefresh = false, CancellationToken ct = default)` with a `SemaphoreSlim(1, 1)` and a configurable `CacheDuration` (e.g., 2–5 minutes). Expose `HasLoadedOnce`, `IsBusy`, `LastUpdatedText`, and `InvalidateCache()` (called after any mutation).
- **Navigation hooks over `Loaded`/`Unloaded`**: wire page `OnNavigatedTo(NavigationEventArgs)` / `OnNavigatedFrom(NavigationEventArgs)` to `ViewModel.OnNavigatedToAsync(parameter, ct)` / `OnNavigatedFrom()`, forwarding optional navigation parameters (e.g., search query from global search).
- **Cancellable commands**: use `[RelayCommand(IncludeCancelCommand = true)]` for refresh and long-running search/auth operations, binding `ProgressBar`/`ProgressRing` to `IAsyncRelayCommand.IsRunning`.
- **Cross-cutting reactive invalidation via `IMessenger`**: register explicitly
  for `AccountSessionChangedMessage` (clear cached collections in `OnSignedOut()`,
  reload active view on sign-in or environment switch), `SettingsChangedMessage`,
  and `NetworkReconnectedMessage` (auto-refresh after sleep/VPN reconnect).

## XAML, Windowing & Fluent Shell Gotchas

### `InitializeComponent()` Event-Firing Crash (`0x80004003` / `0xc000027b`)
Setting inline `IsSelected="True"` on a `ComboBoxItem` or `IsOn="True"` on a
`ToggleSwitch` alongside a code-behind `SelectionChanged`/`Toggled` handler
fires the event **during `InitializeComponent()`**, before constructor DI fields
or later-declared XAML controls are initialized.
- **Fix**: drive initial selection through `TwoWay` `{x:Bind}` ViewModel
  properties, or set `SelectedIndex` *after* `InitializeComponent()`, resolve DI
  fields *before* `InitializeComponent()`, and null-guard code-behind handlers.

### `NavigationView` Settings Item
`NavigationView` renders a built-in Settings gear when `IsSettingsVisible="True"`.
Handle `args.IsSettingsSelected` instead of adding a second custom Settings
`NavigationViewItem` in `FooterMenuItems` (which creates duplicate Settings tabs).

### Window Icon & Loose MSIX Layout Assets
- `<ApplicationIcon>Assets\app.ico</ApplicationIcon>` embeds the icon in the
  `.exe` but does **not** automatically set the WinUI 3 window title-bar icon.
- PNG/ICO assets included only for PRI compilation (`resources.pri`) are not
  copied as loose files on disk, causing `AppWindow.SetIcon("Assets\\app.ico")`
  to fail silently in loose-registered layouts.
- **Fix**: add `<Content Include="Assets\*.png;Assets\*.ico" CopyToOutputDirectory="PreserveNewest" />` and call `AppWindow.SetIcon(Path.Combine(AppContext.BaseDirectory, "Assets", "app.ico"))`. Prefer `AppWindow.SetIcon(path)` over hand-written `ExtractIconExW` P/Invoke (which leaks `HICON` handles unless freed with `DestroyIcon`).

### Window Bounds, Theme, Localization & Accessibility
- **Window bounds persistence**: save/restore window size and position, and
  validate saved bounds against currently visible monitors so disconnected
  monitors never strand the window off-screen. Under Native AOT, validate via
  `CsWin32` `EnumDisplayMonitors`/`GetMonitorInfo` rather than
  `DisplayArea.FindAll()` (which can hit a CsWinRT `E_NOINTERFACE` bug).
- **Custom title bar & theme sync**: enable `ExtendsContentIntoTitleBar = true`
  with a `48px` title bar grid (`SetTitleBar(AppTitleBar)`). When applying a
  `System`/`Light`/`Dark` theme preference, update both root content
  `RequestedTheme` and title-bar caption button colors.
- **Localization**: keep user-facing strings in `Strings/en-US/Resources.resw`
  bound via `x:Uid` with `<Resource Language="x-generate" />` in
  `Package.appxmanifest`.
- **Accessibility**: set `AutomationProperties.HeadingLevel`,
  `AutomationProperties.Name` (especially on icon-only buttons), and
  `AutomationProperties.LiveSetting` on dynamic status banners.

### Layout Gotchas
- `GridView`/`ItemsWrapGrid`: `ItemsPanelRoot` is `null` while the control is
  `Collapsed`; `SizeChanged` timing can lag visibility changes.
- `UniformGridLayout` in `ItemsRepeater` does not stretch items to fill parent
  width — use `WrapPanel` (for fluid toolbars/summary strips) or compute item
  width explicitly on `SizeChanged`.

## Windows Community Toolkit (`CommunityToolkit.WinUI.*` `8.2.x`)

High-value Windows 11 controls available on `nuget.org` (verified compatible with
compiled `{x:Bind}` and Release Native AOT):
- `Controls.SettingsControls` — `SettingsCard`, `SettingsExpander` (native Win11 Settings layout).
- `Controls.Sizers` — `GridSplitter` (horizontal master/detail and vertical log/pane resizing).
- `Controls.Primitives` — `WrapPanel` (prevents narrow-window action-button clipping), `SwitchPresenter` (bind `Value` via `{x:Bind}` to a typed ViewModel property, not reflection `{Binding SelectedItem.Tag, ElementName=...}`).
- `Controls.Segmented` — `Segmented` / `SegmentedItem` pills (replaces legacy `Pivot`).
- `Controls.MetadataControl` — bullet-separated metadata rows without `<Run Text=" • " />` chains.
- `Helpers` — `NetworkHelper.Instance.NetworkChanged` for Online/Offline badges and reconnect auto-sync (always unsubscribe in `Window.Closed`).
- `Extensions` — `DispatcherQueueTimer.Debounce(...)` for debounced live search (stop the timer in `OnNavigatedFrom`) and `TextBoxExtensions`.
- `Animations` — `Implicit.ShowAnimations` for subtle card entrances.

Avoid reflection-dependent Toolkit types (`AdvancedCollectionView`,
`ObservableValidator`) and non-NuGet.org Labs packages (`Labs.WinUI.Shimmer`)
when targeting Native AOT — see `winui3-native-aot` for the full compatibility
matrix.

## DI Pattern
- Compose services explicitly at startup (`Host.CreateEmptyApplicationBuilder`
  or `ServiceCollection`) — avoid reflection assembly scanning.
- Register singletons for core services, platform adapters, `IMessenger`, and
  persistent page ViewModels so cached state survives tab switches.
- Resolve ViewModels via constructor injection or `App.Services.GetRequiredService<T>()`.

## MSIX Packaging

### EnableMsixTooling
- Set `<EnableMsixTooling>true</EnableMsixTooling>` — generates `AppxManifest.xml`
  in the output directory (not an `AppX` subdirectory).
- Set `<WindowsAppSdkDeploymentManagerInitialize>false</WindowsAppSdkDeploymentManagerInitialize>`
  for loose-file registration when appropriate.
- `resources.pri` filename is auto-generated by `EnableMsixTooling`; MSIX
  runtime expects lowercase.

### Package.appxmanifest
- Require `uap10:TrustLevel="mediumIL"` and `uap10:RuntimeBehavior="packagedClassicApp"`.
- `ProcessorArchitecture` must match the target (`x64`/`arm64`) for per-arch
  packages (or `neutral` when Store/packaging resolves architecture).
- Framework dependency on `WindowsAppRuntime` must match the installed version
  unless `<WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>` is used.

### Building & Packaging Troubleshooting
- Single-project MSIX packaging tasks require **Visual Studio MSBuild** (not
  `dotnet build`).
- Use `-p:WindowsPackageType=None` for unpackaged builds/tests without packaging.
- Use [packaging troubleshooting](packaging-troubleshooting.md) for Visual Studio
  MSBuild discovery, single-architecture RID/restore scope, publish-versus-build
  trimming/AOT failures, `vswhere` lookup failures, recursive bundle inputs, and
  older-platform `.appx` payload requirements.

## MSIX Deployment (Loose-File / Sideload)
- `Add-AppxPackage -Register <manifest-path>` for local development registration.
- `WinAppDeployCmd`: use `deployfiles` (copies files) then `registerfiles` (registers on device).
- `Deploy.ps1` pattern: auto-detect MSBuild via `vswhere`, detect OS architecture,
  build, assemble layout, and register (see `deploy-scripts`).
