---
name: windows-desktop-auth
description: "Windows desktop authentication patterns for WinUI 3, WPF, WinForms, and headless helper apps: MSAL with WAM broker HWND anchoring, silent-token IsSignedIn pitfalls, DPAPI token cache vs MSIX LocalAppData virtualization, device-code and WebView2 ICustomWebUi fallbacks, and windowed Windows Hello (UserConsentVerifier). Use when implementing or debugging sign-in or Windows Hello in a Windows desktop app."
---

When implementing or troubleshooting user authentication (Entra ID / MSA /
OAuth) or Windows Hello verification in a Windows desktop application (WinUI 3,
WPF, WinForms, or a headless native-messaging / tray helper), apply this domain
knowledge.

# Windows Desktop Authentication (MSAL, WAM, DPAPI & Windows Hello) — Domain Knowledge

## MSAL + Windows Account Manager (WAM) Broker

### CRITICAL Gotcha: Never Anchor WAM to `GetConsoleWindow()` in a `WinExe`
SDK helpers written for console CLIs frequently pass `GetConsoleWindow()` as
the parent window handle to MSAL `.WithParentActivityOrWindow(...)`. In a
`WinExe` (WinUI 3, WPF, WinForms), `GetConsoleWindow()` returns `IntPtr.Zero`,
causing WAM interactive sign-in to fail or hang behind other windows.

**Fix**: pass a delegate that resolves the real active window HWND on demand:
- **WinUI 3**: `WinRT.Interop.WindowNative.GetWindowHandle(mainWindow)`
- **WPF**: `new WindowInteropHelper(mainWindow).Handle`
- **WinForms**: `mainForm.Handle`

Configure MSAL with `Microsoft.Identity.Client.Broker`:

```csharp
var app = PublicClientApplicationBuilder
    .Create(clientId)
    .WithAuthority(authority)
    .WithBroker(new BrokerOptions(BrokerOptions.OperatingSystems.Windows))
    .WithParentActivityOrWindow(getParentWindowHandle)
    .Build();
```

### CRITICAL Gotcha: Do Not Set `IsSignedIn = true` from WAM Account Enumeration Alone
WAM can report OS-level signed-in accounts via `GetAccountsAsync()` even when no
token has been issued for your app/scopes yet. Setting `IsSignedIn = true`
before `AcquireTokenSilent(...).ExecuteAsync()` succeeds causes background
pollers and auto-loading views to spam `MsalUiRequiredException`.

**Fix**:
1. Treat `IsSignedIn` as `true` **only after** a real `AuthenticationResult`
   is obtained (via `AcquireTokenSilent` or `AcquireTokenInteractive`).
2. On `MsalUiRequiredException`, clear the cached signed-in state, stop
   automatic background retries, and surface a clear **Sign In** prompt to the
   user.

## DPAPI Token Cache & MSIX File Virtualization

Use `Microsoft.Identity.Client.Extensions.Msal` (`MsalCacheHelper`) to persist
an encrypted token cache via DPAPI (`%LOCALAPPDATA%` on Windows) so users stay
signed in across app restarts.

### MSIX `%LOCALAPPDATA%` Virtualization Boundary
Packaged MSIX apps redirect writes under `%LOCALAPPDATA%\<AppName>` into
`%LOCALAPPDATA%\Packages\<PFN>\LocalCache\Local\<AppName>` **unless** the path
is explicitly unvirtualized or outside the redirected container:
- **Packaged-only cache**: lives under `Packages\<PFN>\LocalCache\...` and is
  **deleted on `Remove-AppxPackage`** (back it up before swapping dev/packaged
  installs).
- **Shared CLI / cross-install cache**: when a desktop app optionally shares a
  DPAPI token cache with an unpackaged CLI (for example,
  `%USERPROFILE%\AppData\Local\<ToolName>`), confirm whether MSIX virtualization
  isolates the path, expose cache sharing as an explicit user setting, and
  document the security boundary (same-user DPAPI scope).

## Fallback Auth Flows When WAM Redirect URIs Are Unavailable

WAM requires a broker redirect URI (`ms-appx-web://microsoft.aad.brokerplugin/<clientId>`)
registered on the Entra ID application (and system-browser auth requires
`http://localhost`). If you must authenticate against an existing OAuth client
that lacks those redirect URIs:

1. **Device-code OAuth (`AcquireTokenWithDeviceCode` / GitHub Device Flow)**:
   - Works without any localhost or WAM redirect URI and is **100% Native AOT-safe**.
   - Expose the flow through a cancellable command
     (`[RelayCommand(IncludeCancelCommand = true)]`) with copy-code and
     open-browser buttons so the user can abort a stalled sign-in cleanly.
2. **In-app WebView2 `ICustomWebUi`** (only when a registered HTTPS redirect URI
   must be intercepted in-app):
   - Set `CoreWebView2EnvironmentOptions { AllowSingleSignOnUsingOSPrimaryAccount = true }`
     so Windows Entra ID SSO still flows automatically without re-typing
     credentials.
   - Intercept `NavigationStarting` when the URL matches the registered redirect
     URI and complete `ICustomWebUi.AcquireAuthorizationCodeAsync`.
   - **Native AOT tradeoff**: verify WebView2 compatibility with `PublishAot=true`
     on your exact Windows App SDK / WebView2 package versions before adopting
     this fallback in an AOT app.

## Windowed Windows Hello (`UserConsentVerifier`)

`Windows.Security.Credentials.UI.UserConsentVerifier.RequestVerificationAsync`
(the parameterless UWP overload) throws on desktop Win32/WinUI apps because it
requires an owner window handle.

### From a WinUI 3 / Desktop Window
Call `IUserConsentVerifierInterop.RequestVerificationForWindowAsync(hwnd, message, ...)`
parented to the active window HWND:
- Use `[GeneratedComInterface]` (never `[ComImport]`) for Native AOT support.
- **`IInspectable` vtable gotcha**: `IUserConsentVerifierInterop` derives from
  `IInspectable`, while `[GeneratedComInterface]` generates an `IUnknown`-only
  vtable. You **must** pad the 3 `IInspectable` methods (`GetIids`,
  `GetRuntimeClassName`, `GetTrustLevel`) before `RequestVerificationForWindowAsync`
  or the call will access-violate (`0xc0000005`). See `csharp-interop` for the
  exact vtable pattern.
- **Name collision gotcha**: avoid naming your helper class
  `UserConsentVerifierInterop` — it collides with the projected WinRT type
  `Windows.Security.Credentials.UI.UserConsentVerifierInterop`.

### From a Windowless / Headless Helper Process (e.g., Native-Messaging Host)
When a console or browser native-messaging host must trigger Windows Hello
without a visible app window:
1. Create a **transient top-most 1×1 Win32 `"Static"` owner window** via
   `CreateWindowEx` (`CsWin32`), pass its `HWND` to
   `RequestVerificationForWindowAsync`, and destroy the window in `finally`.
2. Note that the OS `CredentialUIBroker` prompt may occasionally appear behind
   the calling browser if focus wasn't transferred; ensure the user gesture
   triggers the request directly.
