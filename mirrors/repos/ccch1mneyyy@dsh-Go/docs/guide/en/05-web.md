# Web mode

Use the full DSH Web interface inside the app, and switch back to the native interface anytime. Switching keeps the current host and chat, and the app remembers your choice next time.

## Switch interfaces

<!-- nav: commonSettings,hubSettingsInterface -->
`Settings › Interface` · [Open](dshgo://open/interface)

Under **Home**, choose **Native** or **Web** to switch right away. You can also tap **Switch mode** at the top of the chat list and choose **Switch to Web**.

Going to Web brings the current chat along, or starts a new one in Web if none is open. Coming back brings the chat you were viewing in Web. DSH Web on a DSH Remote host is the exception: it opens on its home page without the chat, and switching back doesn't bring back the chat you viewed there.

On Windows, the built-in engine on **This computer** opens DSH Web in a separate WebView2 window. You can also open a plugin’s Web interface from its details page. Closing that window leaves the app open. Changing chats inside the Web window does not switch the native chat. Switching hosts closes the Web window.

## App features in Web mode

Tap the app logo at the top left of the page (above the sidebar on wide screens, at the top right when the engine isn't running) to open the DSH menu:

- **Switch to native**: back to the current chat.
- **App settings**: the app's full settings.
- **Switch host**: change hosts; the current one is shown on the right.
- If a local or SSH page stays on “Reconnecting”, choose **Reopen web page**. Save any unsent text and attachments before confirming.

## Phone layout

<!-- nav: commonSettings,hubSettingsInterface,hubInterfacePhoneLayout -->
`Settings › Interface › Phone layout`

On by default: adapts DSH Web to phone screens, folding the sidebar into a menu button in the header on narrow screens. Turn it off for DSH Web's original layout. The page reloads when you change it.

## Open Web once

<!-- nav: commonSettings,hubSettingsInterface,hubInterfaceOpenWeb -->
`Settings › Interface › Open the web app`

In the native interface, opens the current host's DSH Web without changing your interface; **Web** in All features does the same. In Web mode, it takes you back to the current host's Web page.

## Web display and sending

Further down **Interface** are DSH Web's own options, kept in the current host's engine and read only by DSH Web: under **Web display**, **Show coding view**, how work steps show and when they fold, and performance and usage; under **Web sending**, how messages send while the AI works and how links open. They appear once a host is connected.

Under **Settings** → **Interface** → **Web**, turn on **Send on Enter in the mobile web view** for the updated built-in DSH editor. Enter inserts a line break by default. Shift+Enter still inserts a line break when enabled. The native hardware keyboard setting is independent.

## If it won't open

If a local or SSH page returns HTTP 401 after the login redirect, the app tries the original launch address once. If it still fails, check your host connection and tap **Retry**.

On Android, DSH Web and embedded plugin pages cannot record directly from the microphone. Their voice controls may report a permission denial even if the app has microphone access. Use voice input in the native chat instead.

If an Android page stays blank and warns that the system WebView is outdated, update the system WebView and tap **Retry**. If an update is unavailable, switch back to the native interface.

If the sidebar works but the chat area stays blank, turn off **Phone layout** under **Interface** and open the same chat again. If the problem persists, switch to the native interface and export diagnostics. After the page loads, reports of uncaught script errors and unhandled promise rejections include only a category. They omit the original error, URL and conversation.

- **This computer** on Windows needs the built-in engine running and Microsoft Edge WebView2 Runtime installed.

- **This phone**: if the engine isn't running, tap **Start engine**; if DSH isn't installed on this phone, tap **Install runtime**.
- **SSH hosts**: DSH Web appears once the host is connected.
- DSH Remote hosts: the host needs DS Harness Remote plugin 0.6.6 or later with DSH Web running; see [Open DSH Web on a Remote host](03-engine-hosts.md#open-dsh-web-on-a-remote-host).

On Android and iPhone, DSH Remote needs `dsh.web.v1` on the current connection. Reconnect after starting DSH Web on the computer. HarmonyOS does not support this web tunnel yet. Open web plugins on the computer or connect to the same instance over SSH.
