---
name: winui3-community-toolkit
description: "Windows Community Toolkit (CommunityToolkit.WinUI 8.2.x and CommunityToolkit.Mvvm 8.4+) for WinUI 3: verified nuget.org control packages, Native AOT reflection-removal migrations, SettingsCard/Segmented/GridSplitter/WrapPanel/NetworkHelper/Debounce recipes, and C# 13/14 partial [ObservableProperty] MVVM patterns. Use when adopting, refactoring, or auditing Windows Community Toolkit packages in a WinUI 3 app."
---

When adopting `CommunityToolkit.WinUI.*` controls/helpers or
`CommunityToolkit.Mvvm` source generators in a WinUI 3 application — especially
one targeting Release Native AOT (`PublishAot=true`) — apply this domain
knowledge. Pair with `winui3-msix` for overall app/ViewModel architecture and
`winui3-native-aot` for build/linking/runtime verification.

# Windows Community Toolkit for WinUI 3 — Domain Knowledge

## Package Selection (`nuget.org` vs. Labs)

Stick to stable **`CommunityToolkit.WinUI.*` `8.2.x`** packages published on
`nuget.org`. They work cleanly with compiled `{x:Bind}` and Release Native AOT:

| Package (`8.2.x` on `nuget.org`) | Key Types / APIs | Primary Use |
|---|---|---|
| `CommunityToolkit.WinUI.Controls.SettingsControls` | `SettingsCard`, `SettingsExpander` | Native Windows 11 Settings pages and grouped option cards |
| `CommunityToolkit.WinUI.Controls.Sizers` | `GridSplitter`, `ContentSizer` | Resizable master/detail columns and log/diagnostics rows |
| `CommunityToolkit.WinUI.Controls.Primitives` | `WrapPanel`, `SwitchPresenter`, `Case` | Responsive toolbars/summary strips; declarative view switching |
| `CommunityToolkit.WinUI.Controls.Segmented` | `Segmented`, `SegmentedItem` | Modern pill-style section/filter tabs replacing `Pivot` |
| `CommunityToolkit.WinUI.Controls.MetadataControl` | `MetadataControl`, `MetadataItem` | Bullet-separated metadata rows without manual `<Run>` chains |
| `CommunityToolkit.WinUI.Helpers` | `NetworkHelper` | Real-time Online/Offline indicator and reconnect auto-sync |
| `CommunityToolkit.WinUI.Extensions` | `DispatcherQueueTimer.Debounce`, `TextBoxExtensions` | Debounced live search and input validation hints |
| `CommunityToolkit.WinUI.Animations` | `Implicit.ShowAnimations` | Subtle Fluent entrance animations on cards/panels |
| `CommunityToolkit.Mvvm` (`8.4+`) | `ObservableObject`, `[ObservableProperty]`, `[RelayCommand]`, `WeakReferenceMessenger` | Source-generated MVVM in WinUI-free ViewModels |

### Avoid `CommunityToolkit.Labs.WinUI.*` in Production / AOT Apps
- Labs packages (such as `CommunityToolkit.Labs.WinUI.Shimmer`) require a
  non-`nuget.org` feed, can target older TFMs (e.g., `net7.0`), and emit
  `IL2104` trim/AOT warnings under `PublishAot=true`.
- **Replacement for `Shimmer`**: use WinUI's native indeterminate `ProgressBar`
  inside a shared `StatusBannerControl` or page header.

## Native AOT Compatibility Matrix & Reflection-Removal Migrations

Several otherwise useful Toolkit types rely on runtime reflection and fail
`EnableAotAnalyzer` / `EnableTrimAnalyzer` or crash under `PublishAot=true`.
Migrate them up front rather than retrofitting later:

| Reflection-Dependent Pattern | AOT Failure Mode | Zero-Reflection Replacement |
|---|---|---|
| `ObservableValidator` + `DataAnnotations` (`ValidateAllProperties`, `ValidateProperty`, `GetType().GetProperty(...)`) | `IL2026` / `IL2075` reflection over attributes and properties | Lightweight base class (`ValidatableDialogViewModel` / `ValidateRules(...)`) evaluating explicit C# predicates and exposing `ValidationMessage` / `IsValid` |
| `ObservableRecipient.IsActive = true` | Runtime reflection scan for `IRecipient<T>` interfaces | Inject `IMessenger` and register explicitly: `messenger.Register<MyMsg>(this, static (r, m) => ((MyVm)r).OnMsg(m))`; call `messenger.UnregisterAll(this)` on teardown |
| `AdvancedCollectionView` (`SortDescription("PropertyName", ...)`) | Runtime property-name reflection breaks trimming/AOT | Typed LINQ filtering/sorting in the ViewModel projecting into an `ObservableCollection<T>` |
| `SwitchPresenter` bound via `{Binding SelectedItem.Tag, ElementName=Tabs}` | Reflection `{Binding}` fails under Native AOT | Bind `Value="{x:Bind ViewModel.ActiveTab, Mode=OneWay}"` to a typed ViewModel property updated from `Segmented.SelectionChanged` |
| `IValueConverter` / `EmptyCollectionToObjectConverter` | Extra XAML resource ceremony and dynamic boxing | Small static `{x:Bind}` helpers (`XamlBind.Visible(bool)`, `XamlBind.Collapsed(bool)`, `XamlBind.IsEmpty(int)`) |
| `CommunityToolkit.Labs.WinUI.Shimmer` | Non-NuGet.org Labs feed, `net7.0`, `IL2104` | Native WinUI indeterminate `ProgressBar` |

## Concrete Control & Helper Recipes

### 1. `SettingsCard` & `SettingsExpander`
```xml
<ctk:SettingsExpander x:Uid="Settings_CacheCard"
                      HeaderIcon="{ui:FontIcon Glyph=&#xE74E;}">
    <ctk:SettingsExpander.Items>
        <ctk:SettingsCard x:Uid="Settings_ShareCacheCard">
            <ToggleSwitch IsOn="{x:Bind ViewModel.ShareTokenCache, Mode=TwoWay}" />
        </ctk:SettingsCard>
    </ctk:SettingsExpander.Items>
</ctk:SettingsExpander>
```
- **Localization**: map `x:Uid="Settings_CacheCard"` to
  `Settings_CacheCard.Header` and `Settings_CacheCard.Description` entries in
  `Strings/en-US/Resources.resw`.
- **`ScrollViewer` clipping gotcha**: disable horizontal scrolling on the parent
  `ScrollViewer` (`HorizontalScrollMode="Disabled"` /
  `HorizontalScrollBarVisibility="Disabled"`) and left-align padded content so
  `SettingsExpander` chevrons are never pushed off-screen on medium windows.

### 2. `Segmented` + `SwitchPresenter` (Replaces `Pivot` and `string[]` `ComboBox`)
Using `Segmented` for short enum/severity filters also avoids the Native AOT
`ComboBox.ItemsSource = string[]` crash (`0xc000027b`):

```xml
<ctk:Segmented x:Name="FilterTabs"
               SelectedIndex="{x:Bind ViewModel.SelectedTabIndex, Mode=TwoWay}">
    <ctk:SegmentedItem Content="Overview" />
    <ctk:SegmentedItem Content="Logs" />
</ctk:Segmented>

<ctk:SwitchPresenter Value="{x:Bind ViewModel.SelectedTabIndex, Mode=OneWay}"
                     TargetType="x:Int32">
    <ctk:Case Value="0">
        <!-- Overview content -->
    </ctk:Case>
    <ctk:Case Value="1">
        <!-- Logs content -->
    </ctk:Case>
</ctk:SwitchPresenter>
```
- Always bind `SwitchPresenter.Value` with **`{x:Bind}`** and set `TargetType`
  explicitly — never `{Binding SelectedItem.Tag, ElementName=...}`.

### 3. `GridSplitter` (Master/Detail Columns & Collapsible Log Rows)
- **Horizontal split (columns)**: place a `ctk:GridSplitter` in a dedicated
  `Width="Auto"` column between `MinWidth="240"` (master list) and
  `MinWidth="380"` (detail pane) with `ResizeBehavior="BasedOnAlignment"` and
  `ResizeDirection="Columns"`.
- **Vertical split (rows)**: set `ResizeDirection="Rows"` in a `Height="Auto"`
  row between summary/metrics and a live trace-log pane so users can expand
  logs without resizing the whole window.

### 4. `WrapPanel` & `MetadataControl`
- **`WrapPanel`**: wrap horizontal action-button bars and dashboard KPI summary
  strips in `ctk:WrapPanel` (`HorizontalSpacing="8" VerticalSpacing="8"`) so
  buttons reflow cleanly instead of clipping on narrow windows.
- **`MetadataControl`**: bind a small typed `MetadataItem[]` list for
  bullet-separated details (status, region, port count, timestamp) instead of
  hand-authoring `<Run Text=" • " />` chains.

### 5. `NetworkHelper` (Online/Offline Status & Reconnect Sync)
```csharp
private bool _wasOnline = NetworkHelper.Instance.ConnectionInformation.IsInternetAvailable;

private void OnNetworkChanged(object? sender, EventArgs e)
{
    var isOnline = NetworkHelper.Instance.ConnectionInformation.IsInternetAvailable;
    _dispatcher.TryEnqueue(() =>
    {
        ViewModel.IsOnline = isOnline;
        if (!_wasOnline && isOnline)
        {
            _messenger.Send(new NetworkReconnectedMessage());
        }
        _wasOnline = isOnline;
    });
}
```
- **Mandatory cleanup**: `NetworkHelper.Instance` is a process-wide singleton —
  **always unsubscribe** (`NetworkHelper.Instance.NetworkChanged -= OnNetworkChanged`)
  in `Window.Closed` so the window and ViewModel are not leaked.

### 6. `DispatcherQueueTimer.Debounce` (Debounced Live Search)
```csharp
private readonly DispatcherQueueTimer _searchTimer =
    DispatcherQueue.GetForCurrentThread().CreateTimer();
private CancellationTokenSource? _searchCts;

private void SearchBox_TextChanged(object sender, TextChangedEventArgs e)
{
    var query = SearchBox.Text;
    _searchTimer.Debounce(async () =>
    {
        _searchCts?.Cancel();
        _searchCts?.Dispose();
        _searchCts = new CancellationTokenSource();
        await ViewModel.ApplySearchAsync(query, _searchCts.Token);
    }, TimeSpan.FromMilliseconds(250));
}
```
- **Mandatory cleanup**: call `_searchTimer.Stop()` and cancel/dispose
  `_searchCts` inside `OnNavigatedFrom` so stale timers never fire on an
  inactive page.

### 7. `TextBoxExtensions` & `Implicit.ShowAnimations`
- Use `TextBoxExtensions` (`Regex`, `ValidationMode`) only for lightweight UI
  input hints; keep your zero-reflection ViewModel rule validator as the
  authoritative gate before submitting mutations.
- Keep `Implicit.ShowAnimations` subtle (short opacity/translation transitions
  on detail or summary cards) so keyboard navigation feels instantaneous.

## `CommunityToolkit.Mvvm` 8.4+ Patterns

Use C# 13/14 **`partial` `[ObservableProperty]`** properties so CsWinRT and
compiled `{x:Bind}` work cleanly under Native AOT:

```csharp
public partial class ItemsPageViewModel : ObservableObject
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(HasSelection))]
    [NotifyCanExecuteChangedFor(nameof(DeleteCommand))]
    public partial ItemViewModel? SelectedItem { get; set; }

    public bool HasSelection => SelectedItem is not null;

    [RelayCommand(IncludeCancelCommand = true)]
    private async Task RefreshAsync(CancellationToken ct)
    {
        // Bind ProgressBar.IsIndeterminate to RefreshCommand.IsRunning
        // and Cancel button to RefreshCancelCommand.
    }

    [RelayCommand(CanExecute = nameof(HasSelection))]
    private Task DeleteAsync(CancellationToken ct) => /* ... */;
}
```

- **Keep `MVVMTK0045` enabled**: never suppress it in `.csproj`; it catches
  field-backed `[ObservableProperty]` regressions before they fail CsWinRT AOT.
- **Built-in concurrency guard**: `AsyncRelayCommand` blocks concurrent
  invocations by default (`AllowConcurrentExecutions = false`) — bind
  `ProgressRing`/`ProgressBar` directly to `Command.IsRunning` and use
  `IncludeCancelCommand = true` for cancellable refreshes, searches, and
  device-code auth flows.
- **Reactive cross-page invalidation**: publish small immutable record
  messages (`AccountSessionChangedMessage`, `SettingsChangedMessage`,
  `NetworkReconnectedMessage`) over `WeakReferenceMessenger.Default` with
  explicit `Register<T>` calls (never `ObservableRecipient.IsActive = true`).
