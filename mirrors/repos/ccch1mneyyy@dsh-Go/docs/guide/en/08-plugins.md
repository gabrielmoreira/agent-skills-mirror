# Plugins

Add abilities to DSH from the plugin market, and turn installed plugins on or off, change their settings or uninstall them. Plugins with a native UI appear above the composer, in the message menu and in panels.

Plugins install on the current host. The top of the page says **Install to: This phone** or the host's name; check it before you go ahead. In Safe mode, over DSH Remote or when not connected, it says why instead.

## Plugins page

<!-- nav: commonSettings,hubPlugins -->
`Settings › Plugins` · [Open](dshgo://open/plugins)

Two tabs: **Installed** and **Plugin market**. Installed shows your plugins and **DSH official** components; some official components need **Get** to install first. Pull down or tap refresh at the top right.

The first time you open the plugin market, **Plugin marketplace risks and disclaimer** comes up: third-party plugins are submitted and maintained by their developers, and being listed or passing automated checks is no official endorsement or guarantee of safety. **I’ve read this. Continue** goes in and is not asked again; **Not now** stays out, and it asks again next time.

When installed plugins have updates, tap **Update available** and the count to see just those plugins. Tap again to see all installed plugins.

When **Thinking translation** is enabled on the current host, open a description in the market, installed plugins or inventory. Only tapping **Translate** sends the description to the service shown beside the button. To use your own key, select **DeepSeek API (paid)** in the host’s translation settings. Reopening the same description uses the translation saved on this device. Tap **View original** or **View translation** to switch.

## Install

<!-- nav: commonSettings,hubPlugins,pluginsMarketTitle -->
`Settings › Plugins › Plugin market`

Tap the bookmark at the top of a plugin’s details to save it on this device without installing it. Pick the default folder or create one. Use **Saved plugins** or a folder at the top of the market to filter the current catalog. Tap the bookmark again to move the plugin or remove it from your saved list.

1. Search in **DSH Go Market** or **Community**, **Sort** by **Default**, **Trending**, **Most installed**, **Most liked**, or **Newest**, or filter by category and **Tags**, then tap a plugin for its description, **DSH Go features**, source, and required DSH version. You can paste the listed `package@version` or Git repository URL into search. If nothing matches, clear any filters and use the button below the empty results to search the other catalog with the same query. Installation uses the version and source shown in the plugin details.
2. Tap the install button at the bottom; it names the target host.
3. If a restart is needed, choose **Restart engine** or **Later** on this phone. Restarting interrupts replies in progress. For a remote host, restart DSH there as prompted.

If build scripts block the install, **Allow scripts and retry** appears. The scripts run on the target host; review the package list, then tap **Allow and retry**.

Web-only plugins in **Community** are hidden by default; use the button in the market to show them (tap **Hide Web plugins** to hide them again), or tap **Reset filters** if no results match.

If you’re asking AI in a chat on the Android local engine to make a native plugin, say “Build it, check it, and install it on this phone.” AI can install it from the folder it creates, without packaging it or asking you to import a file.

### Import from a local file (Android only)

**Import from local file** appears at the top of the **Installed** tab when you’re connected to the local engine on Android and plugin installation is allowed.

1. Tap the button and choose a `.tgz` file made with `npm pack`. The package’s `package.json` must declare `dsh.bundle`. ZIP files and folders aren’t supported. The limit is 32 MB compressed and 128 MB unpacked.
2. Check the package name, version, and source. Tap **Install** only if you trust the package. The plugin code will run in the local engine on this phone. If a plugin with the same name is already installed, the import is rejected rather than overwriting it.

This option isn’t available on iOS. When connected to a remote host, the app doesn’t upload plugin packages from your phone. If the host can access the file, you can install it there using DSH tools.

## Turn on or off, settings, update and uninstall

- **Enable**: use the switch in the Installed list, or in the plugin's details. Some plugins need an engine restart.
- If a plugin has no effect, open its installed details. **Load status** shows affected components when the host reports an incomplete load, failure or metadata problem. Refresh there or open **Engine logs** on the local engine.
- After editing the code of an enabled plugin installed from a local directory, tap **Restart engine to reload** in its details. Confirming restarts the entire local engine and interrupts running tasks.
- **Settings**: if a plugin has settings, open them from its details once it's enabled; see Edit plugin settings in the app below. Some plugins also add rows under Plugins on the Settings page.
- **Update**: in the plugin's market details, tap the update button. Updating uninstalls the old version first; if the new one fails to install, the plugin is left uninstalled and you can retry. Restart to use the new version. On the local engine, a finished update shows **Engine restart needed**. Tap **Restart engine** or **Later**.
- **Uninstall**: in the details, tap **Uninstall** and confirm; you can tap **Undo** on the notice within 4 seconds, and leaving the app uninstalls it at once. The plugin is removed from the host; its data and settings are kept. Sometimes an engine restart is needed to remove it fully.
- If an uninstall or update asks you to disable the plugin, turn off **Enable** in its details, restart the engine on this host, and try again. Restarting while the plugin is enabled loads it again.
- **DSH official** components can be turned on or off but not uninstalled, and the switch applies to every chat on that host.

A remote plugin restart notice does not trigger a restart by itself. For DSH managed by this app on the current SSH host, tap **Restart now** and confirm after checking that nobody else is using it. Your chat stays selected when the host reconnects. For other connections, tap **How to restart** and follow the steps for the original launch method. If the notice goes away after an install or update, open the plugin marked **Restart pending** in **Installed** to see the action again.

Over DSH Remote, plugins can only be turned on or off. To install or uninstall, tap **Get install command** or **Get uninstall command** and run it on that computer. Plugins can't be installed or uninstalled in Safe mode.

## Connectors & MCP

<!-- nav: commonSettings,hubPlugins -->
`Settings › Plugins` · [Open](dshgo://open/plugins)

Open **Connectors & MCP** from the **Installed** tab to view accounts signed in to official connectors (such as Feishu, DingTalk, or Notion) alongside MCP servers running on the current host (connected tool count, connecting, needs authorization, missing credentials, stopped, or failed). Use **More actions** to **Test connection** or **Restart** a server; turning official connectors themselves on or off stays under the **DSH official** plugin group.

On hosts that allow MCP management, tap **Import from JSON** and paste a `mcpServers` or `servers` map or a single server configuration. Choose one server at a time. Disabled or unsupported servers appear dimmed in the list. You can still select the others. If the Connectors plugin is off, the app turns it on only when you tap **Save**. Check commands, arguments and secrets before saving. Commands run on the current host.

To run a browser on a computer in the background, first install [Playwright MCP](https://github.com/microsoft/playwright-mcp) and a browser on that computer. Connect to that host and select **Add MCP server** → **Local command** → **Fill in the Playwright MCP command**. Check that the host can find `playwright-mcp` or enter its full path. Save the server and test the connection. The template uses `--headless` and `--isolated`, so closing the browser clears its sign-in state. The command still runs with your host account’s permissions.

## Edit plugin settings in the app

On **Installed**, tap **Plugin settings** at the top right to search the current host’s settings. You can also add **Plugin settings** to the swipe shortcuts. Native forms open directly. SSH can jump to the plugin’s web page. On DSH Remote hosts with web access, choose the plugin from the list on the host’s home page. If web access becomes unavailable before you confirm, the app keeps your draft.

Some plugins show fields based on your unsaved choices. Hiding a field leaves its existing value intact. If the model field offers a picker, select a provider and model from this host or enter their IDs manually. Reset restores both fields together.

Enable the plugin, then open **Settings** in its details. When the plugin supplies supported settings, the app shows switches, choices, text or number inputs directly, without switching to the web. Some changes take effect at once. If the page shows **Unsaved**, tap **Save** at the bottom and wait for **Applied**. For fields that need typing, tap **Done** in the sheet, then check whether the page still shows **Unsaved**. These changes apply to the plugin on the current host.

If the host has `@furongjun1999/dsh-memory` installed, its settings let you choose whether to keep user messages, assistant messages and tool results, and whether to recall entries automatically. Check the storage scope and database location first. Configure each host separately.

Some items can only be edited on the web. Their rows say **Edit this item on the web**; tap one to open the plugin's web settings. Other supported items on the same page remain editable in the app. If the plugin has no usable native settings page, follow its entry to the web interface.

Locked settings, read-only hosts and disconnected hosts can't be edited. If a save fails, check the reason shown on the page and try again. If DSH Web can't be opened over DSH Remote, make the change in DSH Web on that computer.

Some plugins run on the host and show their panels only in DSH Web. Open the enabled plugin’s details and look under **In DSH Web**. A chat panel opens the current conversation in the web app, where you may need to select the plugin tab. Some Remote hosts can only open the web home page. You do not need to copy or share a login token.

## Native UI

To hide a web plugin in chats, open its details and turn off **Show web plugin in conversations** under **In-app interface**. This device remembers the choice separately for each host. The web entries disappear from chats and conversation details. The plugin and its native panels remain available. The switch appears when the host reports a web entry.

Plugins with a native UI can appear in these places:

- **Composer buttons** appear above the composer. Tapping one fills in the composer or runs an action without sending a message. Press and hold a plugin button and drag it left or right to reorder it. Each host keeps its own order. Shortcuts from `ui.json` stay ahead of plugin buttons.
- **Status line** shows live information such as a balance above the composer capsules. During a DSH reply, swipe up or down on the cards above the composer to see the line. Tap the counter to switch lines, press and hold to read the full text, or tap a line to open its panel or run its action. The status line stays inside the app. Up to four lines update live at a time. You can still switch to other lines when plugins provide fallback text.
- **Message menu**: touch and hold an AI reply; plugin actions are below, grouped by plugin.
- **Panels** are available on the **Plugins** tab of the right sidebar and in All features. To reorder panels in the sidebar, hold a panel name at the top and drag it. Each host remembers its own order. You can also open a panel from its status line during a reply. If a plugin links a row to a chat turn, tap the row to jump to that turn’s prompt. Web plugins with a sidebar entry and matching global panel are also available from **Plugins** above the composer.
- **Plus panel tools**: a plugin's tools in the composer's plus panel.
- **Chat actions**: actions on this chat in the side panel's **Info**, with the plugin's name on the right.
- **Turn notes**: a few words at the end of a reply's footnote.

A plugin can show a balance or download progress in the status line and open a panel with details. The app sizes each button to its label. Live updates require a data source from the plugin. Static text and layouts stay unchanged.

Read-aloud plugins can submit several clips together. The app plays them in order. If the plugin supports pausing, you can pause while the next clip downloads. It waits until you resume. Stopping playback, speaking to interrupt, locking the screen, moving the app to the background or encountering a playback error cancels the remaining clips.

Tap a chat error to see the original message from the host. Check it for account details and service addresses before sharing.

Turn off any of these places in the plugin's details. To turn off the whole plugin, use **Enable**. Tap **Native UI** to see how it's running and any problems.

“Running” describes a component loaded on the host. If a capsule, status line or panel is missing, check the active host and plugin version, then open **Native UI** in the plugin details. Check the switch for that location and any issues listed. A web-only plugin cannot add native controls through the web visibility switch.

The first time a plugin reads your draft, clipboard or a reply, it asks first. It reads only after you tap **Allow**, and only when you tap it. Once allowed, it can't be revoked separately; turn off that place or the plugin instead.

The native UI needs the dsh-go bridge on the host: this phone's engine has it built in, remote hosts usually don't, and it never shows over DSH Remote.

Set `"density": "compact"` in the host’s `ui.json` to reduce spacing between messages and turns in native chats. If your theme already uses tighter spacing, it stays in place. Switch to `"comfortable"` or remove the setting to restore theme spacing.

## DSH Go market

The plugin market has two independent views that load without blocking each other: **DSH Go Market** and **Community**. Both support search, **Sort** (**Default**, **Trending**, **Most installed**, **Most liked**, **Newest**), category filtering, and multi-select **Tags**:

- **DSH Go Market** (default): lists every plugin in the official index, with **All**, **Official**, and **Made for DSH Go** scope filters and **Submit a plugin** at the bottom. The official index is cached locally for 6 hours; pull down to revalidate immediately.
- **Community**: uses **DSH Market Pro** by default (an open-source MIT third-party catalog maintained by Bruce Van — not affiliated with DeepSeek or DSH Go, and listing does not imply a security review). It offers clear categories, CDN mirror fallbacks, local caching, and both npm and Git sources (Git-sourced installs require GitHub access). You can switch to **dshfind** with one tap (broader npm coverage, though direct access from mainland China may be blocked); if a community source fails to load, **DSH Go Market** stays usable and you can tap **Switch source**.

With a host connected, tap **Plugin market indexes** at the top of the market and open **Index sources** to add or remove URLs. This changes the current host’s Discover page and its `plugin_market` tool. The two catalogs in the app stay the same. The host must have the plugin market enabled.

When a package appears in both views, the official index's checked, pinned version takes precedence. Cards show install and like counts once available. Details let you tap **Like** at the top, and display installs, **Tags**, **DSH Go features** (such as **Native slots**, **Native cards**, **Media generation**, and **Native settings**), risk flags, **Community impressions**, minimum app version, screenshots, and localized descriptions. Liking and picking up to 2 tags under **Community impressions** (**Reliable**, **Well adapted**, **Useful**, **Polished**, **Fun**, **Great look**) need no sign-in—they are signed with an anonymous key generated on this device. Risk flags describe capabilities rather than a guarantee of safety; medium- and high-risk installations ask for confirmation.

Before installation or an update, the app compares the declared digest with npm registry metadata. An unavailable or mismatching digest stops the operation before removing an old version. This does not verify the bytes eventually downloaded by the host; that requires host protocol support. Changing host or connection invalidates pending consent. Withdrawn installed versions show a warning. When **Send anonymous usage stats** is on, a finished install reports one anonymous, deduplicated install count in the background without blocking the install.

Share a plugin page from its details (the web landing page also displays install and like counts when available). Opening a shared link leads to the matching details so you can choose the installation host.

The **Official** filter in **DSH Go Market** includes Images and video, with no npm package name to enter. Connect to and select the target Host, then open the card to install.

<!-- nav: commonSettings,mediaSettingsTitle -->
`Settings › Images and video` · [Open](dshgo://open/media)

When the plugin is missing, this page also offers installation on the current Host. Configure the provider and key on that page afterwards. Over DSH Remote or in Safe mode, the page explains why direct installation is unavailable.
