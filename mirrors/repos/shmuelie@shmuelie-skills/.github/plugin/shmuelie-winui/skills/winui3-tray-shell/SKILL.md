---
name: winui3-tray-shell
description: "System-tray icons (H.NotifyIcon.WinUI), background lifecycle, window restore, single-instance activation, MSIX startup tasks, and Windows toast notifications for WinUI 3 apps. Use when building a tray-hosted or background WinUI 3 desktop application."
---

When building a WinUI 3 application that runs in the Windows notification area
(system tray), starts minimized, handles single-instance activation, or sends
Windows toast notifications, apply this domain knowledge.

# WinUI 3 System Tray, Background Lifecycle & Notifications — Domain Knowledge

## System Tray (`H.NotifyIcon.WinUI`)

### CRITICAL Gotcha: `ContextMenuMode.PopupMenu` Ignores `MenuFlyoutItem.Click`
In `H.NotifyIcon.WinUI`, `ContextMenuMode.PopupMenu` translates XAML
`MenuFlyout` entries into native Win32 `PopupMenuItem`s and invokes
**`MenuFlyoutItem.Command` only** — `MenuFlyoutItem.Click` event handlers are
silently ignored (clicking "Open" or "Quit" does nothing).

**Fix**: wire **every** tray menu item through `ICommand` (for example,
`CommunityToolkit.Mvvm.Input.RelayCommand` or a ViewModel `[RelayCommand]`):

```csharp
var openItem = new MenuFlyoutItem
{
    Text = "Open",
    Command = new RelayCommand(RestoreMainWindow),
};
var quitItem = new MenuFlyoutItem
{
    Text = "Quit",
    Command = new AsyncRelayCommand(QuitAsync),
};
```

Do not mix `Click` handlers into a `PopupMenu`-mode tray `MenuFlyout`.

### Restoring the Window from the System Tray
Calling `Window.Activate()` alone often leaves a minimized or backgrounded
window hidden behind other apps. When restoring from the tray:
1. Show the window (`AppWindow.Show()`).
2. If the presenter is an `OverlappedPresenter` with
   `State == OverlappedPresenterState.Minimized`, call `presenter.Restore()`.
3. Call `Activate()` and bring the window forward via `CsWin32`
   `SetForegroundWindow(hwnd)` (avoid hand-written P/Invoke).

### Tray Icon File Availability in Loose MSIX Layouts
`H.NotifyIcon.WinUI` loads `.ico` assets from disk (or an icon handle), not
from `resources.pri`. Ensure `Assets\*.ico` has
`CopyToOutputDirectory="PreserveNewest"` so loose-registered dev builds and
packaged MSIX builds both resolve the icon at
`Path.Combine(AppContext.BaseDirectory, "Assets", "app.ico")`.

### Windowless Tray-Only Apps & Pure Win32 AOT Tray Hosts
- **Tray-only settings (`ContextMenuStrip`)**: for lightweight background
  utilities that do not need a persistent Settings window, expose full settings
  parity directly on the tray context menu. Keep checkbox toggle items' parent
  menu open for multi-select ergonomics, and load DPI-appropriate frames
  (`16/20/24/32/48/256px`) from an embedded `App.ico` instead of `SystemIcons`
  (surfacing status/errors in the tooltip and menu header).
- **Pure Win32 Native AOT tray host**: in non-WinUI tray services where
  WinForms `NotifyIcon` blocks `PublishAot=true`, replace it with a minimal
  `CsWin32` `Shell_NotifyIconW` + hidden message-window host.

## Background & Window Lifecycle

### CLI + Tray Dual-Subsystem Pattern (vs. `AttachConsole`)
Windows shells (`pwsh.exe`, `powershell.exe`, `cmd.exe`) decide whether to
block and wire `stdout`/`stderr` from the PE header subsystem (`WinExe` vs.
`Exe`) **before `Main` executes**. A `WinExe` binary silently drops `--version`,
`--help`, and `--console` output unless explicitly piped.
- **Recommended pattern**: ship the main executable as `<OutputType>Exe</OutputType>`
  so CLI invocations block and emit output natively, and detach bare `--tray`
  launches via `CreateProcess` (`CREATE_NO_WINDOW`, `bInheritHandles: false`)
  so no console window flashes or inherits caller pipes.
- Pair it with a tiny `<OutputType>WinExe</OutputType>` GUI launcher that
  spawns the server with `--tray` (`CREATE_NO_WINDOW`) for Explorer, Start
  Menu, and startup shortcuts.

### Avoid UI-Thread Shutdown Deadlocks
Calling `host.StopAsync().GetAwaiter().GetResult()` or `DisposeAsync()`
synchronously inside a WinForms tray click handler can deadlock shutdown and
leave an orphan process holding the single-instance mutex.
- **Fix**: inside the menu handler, dispose the tray icon and owner window and
  call `ExitThread()`; after `Application.Run` returns, clear
  `SynchronizationContext.SetSynchronizationContext(null)` and run
  `StopAsync`/`DisposeAsync` on a thread-pool task.

### Minimize-to-Tray vs. True Quit
- Intercept `AppWindow.Closing`: when `MinimizeToTrayOnClose` is enabled and the
  user did not explicitly invoke **Quit**, set `args.Cancel = true` and call
  `AppWindow.Hide()`.
- On explicit **Quit**: set a `isExiting` flag, dispose the tray icon cleanly so
  no ghost icon remains in the taskbar overflow, run graceful async teardown of
  background sessions/connections, and exit.

### Starting Minimized (`--minimized`)
- Parse `Environment.GetCommandLineArgs()` in `Program.cs` / `App.OnLaunched`.
- When launched with `--minimized` (or when `StartMinimizedToTray` is enabled),
  initialize the tray controller and background services without showing the
  main window (or hide it immediately before first activate).
- Validate `--minimized` as a headless smoke test after MSIX packaging to verify
  startup and clean exit without crashes.

### Single-Instance Activation (`AppInstance`)
Use a custom `Program.cs` (`<DefineConstants>$(DefineConstants);DISABLE_XAML_GENERATED_MAIN</DefineConstants>`)
with `Microsoft.Windows.AppLifecycle.AppInstance`:
1. Call `AppInstance.FindOrRegisterForKey("MyPublisher.MyApp.MainInstance")`
   (use a stable, app-specific instance key).
2. If `!instance.IsCurrent`, call `await instance.RedirectActivationToAsync(args)`
   and return before starting XAML.
3. Subscribe to `instance.Activated` in the primary instance to restore and
   foreground the existing window on the UI `DispatcherQueue`.

### MSIX Startup Task (`windows.startupTask`)
Declare the startup task in `Package.appxmanifest`:

```xml
<desktop:Extension Category="windows.startupTask"
                   Executable="$targetnametoken$.exe"
                   EntryPoint="Windows.FullTrustApplication">
  <desktop:StartupTask TaskId="MyAppStartupTask"
                       Enabled="false"
                       DisplayName="My App" />
</desktop:Extension>
```

- Wrap `Windows.ApplicationModel.StartupTask.GetAsync("MyAppStartupTask")`
  behind a small `IStartupTaskService` interface so ViewModels stay WinUI-free
  and testable.
- Handle all `StartupTaskState` values cleanly (`DisabledByUser` and
  `DisabledByPolicy` cannot be enabled programmatically — surface status text
  explaining why the toggle is disabled).
- Guard calls for unpackaged runs where `StartupTask.GetAsync` throws or has no
  package identity.

## Windows Toast Notifications & Error Surfacing

### App Logo Override in Toasts
Use Windows App SDK `AppNotificationBuilder` (`Microsoft.Windows.AppNotifications`):

```csharp
var logoPath = Path.Combine(AppContext.BaseDirectory, "Assets", "AppLogo.png");
var builder = new AppNotificationBuilder()
    .AddText(title)
    .AddText(message);

if (File.Exists(logoPath))
{
    builder.SetAppLogoOverride(new Uri(logoPath), AppNotificationImageCrop.Default);
}

AppNotificationManager.Default.Show(builder.BuildNotification());
```

- Include a dedicated 96×96 `Assets\AppLogo.png` with
  `CopyToOutputDirectory="PreserveNewest"` so notifications display the app icon
  in both loose-file and packaged installs.
- Always check `AppNotificationManager.IsSupported()` and guard against missing
  package identity in unpackaged test runs.

### Live Indeterminate Progress Toasts (`AppNotificationProgressBar` Gotcha)
`AppNotificationProgressData.Value` is a `double` and defaults to `0`, so
progress cards constructed purely through typed progress-data properties render
a static empty grey bar instead of animated indeterminate dots.
- **Fix**: emit `value="indeterminate"` directly on the `<progress>` element
  in the toast XML while data-binding `title`, `status`, and
  `valueStringOverride`:
  ```xml
  <progress title="{progressTitle}"
            value="indeterminate"
            valueStringOverride="{progressValueString}"
            status="{progressStatus}" />
  ```
- **Lifecycle discipline for live progress cards**:
  - Post with **`SuppressDisplay = true`** so cards appear silently in
    Notification Center without banner popups.
  - Put live progress cards in a **separate notification `Group`** (e.g.,
    `live-progress`) with the same per-session `Tag` so updates and removals
    never disturb or unpin interactive inline-reply toasts.
  - Debounce initial creation (e.g., 2–3s) and coalesce in-place
    `AppNotificationManager.Default.UpdateAsync(...)` calls (e.g., 1.5s).
  - Treat `AppNotificationProgressResult.AppNotificationNotFound` as a per-turn
    dismissal latch so a card dismissed by the user does not pop back mid-turn.
  - Remove the progress card explicitly on completion, error, pause, or
    disconnect.

### Never Swallow Background Tray Errors
Actions triggered from the tray menu (for example, quick-start, reconnect, stop
session) run without a visible page. Do **not** let failures disappear into a
trace log only:
- Emit an in-app `BannerMessage` (via `IMessenger`) so the status is visible
  when the user opens the window, **and**
- Post a Windows toast notification summarizing the failure when notifications
  are enabled.
- Wrap fire-and-forget async handlers in Settings/Tray callbacks in an
  error-catching helper rather than `async void` methods that crash the process
  on unhandled exceptions.
