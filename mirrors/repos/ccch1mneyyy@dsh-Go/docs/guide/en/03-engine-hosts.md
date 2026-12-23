# Engine and remote hosts

DSH can run right on this phone (this phone's engine), or on your computer or server with your phone connecting to it. Chats, workspaces and plugins belong to each host.

## Running in the background on iPhone

The local engine continues after leaving the app only while the system actually allows background execution. A playing, unsuspended picture-in-picture pet and an accepted continued-processing task are independent sources; ending one must not clear the other. An enabled switch, downloaded assets or a previously visible PiP does not prove current execution permission.

Pet PiP is off by default and is not a prerequisite for phone control or pet selection; native phone tasks request system continued execution directly. If you explicitly enable PiP on the phone-control page and choose to keep it after tasks, it can also support ordinary local chats. Start a real PiP from the foreground before switching apps. If PiP closes, pauses, the device locks or audio is interrupted, and no other system execution grant remains, the engine pauses at its next tool boundary. iOS can still suspend or terminate the app; permanent uptime is not promised.

PiP does not approve tools, disable safe mode or resume a phone task you manually paused. Return to the app for confirmations; restoring PiP does not approve a previous request. An engine on a remote host does not depend on the iPhone's PiP.

## Linux and Python on iPhone

<!-- nav: commonSettings,hubSettingsEngine -->
`Settings › Local engine` · [Open](dshgo://open/engine)

On iPhone, find the **Linux environment** section on that page.

Install the optional environment, then restart the local engine. It uses Alpine. Installing the environment does not also install Python, git or rg. Commands have a different available set when Linux is missing or paused; check its actual status first.

You can explicitly ask a local chat to install Python and pip:

```sh
apk add python3 py3-pip
python3 --version
python3 -m pip --version
```

Installing packages changes the Linux system and needs approval for that system write. Workspace-write permission does not replace it. Inspect the actual download, installation or execution error; do not reset, uninstall or change pairing settings to address a missing package. The Linux environment does not grant arbitrary access to other iOS apps.

## This phone or remote

The first time you open the app, choose how to use it:

- **This phone**: installs the runtime on your phone; everything runs on this phone. The option shows the storage and memory it needs.
- **Remote host**: uses DSH on your computer or server, with nothing installed on the phone. Recommended when the phone is short on memory or storage.
- **Chat with characters**: the tavern only, with nothing installed; the app opens straight into the tavern, now and on later launches. Bringing chats over from DeepSeek starts here too.

You can add DSH to this phone anytime: tap **Install runtime** on the engine page, or tap **This phone** when switching hosts. It starts once installed.

## This phone's engine

<!-- nav: commonSettings,hubSettingsEngine -->
`Settings › Local engine` · [Open](dshgo://open/engine)

- **Start**, **Stop**, **Restart**: stopping asks first; both stopping and restarting interrupt active chats.
- If the engine fails to start, the page shows the cause and ways to fix it, such as retrying, **Start in Safe mode** or viewing logs.
- **Start when DSH Go opens**: on by default. As long as DSH is installed on this phone, opening the app starts it, even while you use a remote host. Turn it off if you don't need that.
- **Automatic Safe mode**: on by default. After two failed starts in a row, starts without plugins.
- **Start in Safe mode**: enter Safe mode by hand. Once fixed, tap **Return to normal mode**. Entering and leaving both restart the engine.
- **Logs**: the engine's live output.
- **Background running** and **Diagnostics**: see [FAQ](11-faq.md).

## Resume after restart and account notices

If a host restarted while chats were running, an **After the restart** banner appears at the top once reconnected: tap **Resume all** or **Details** to pick which interrupted chats to continue (unselected ones are left stopped). Important DeepSeek account or host notices also appear in a notice card at the top of the shell.

## Updates and installed tools

Normal engine updates replace only app-managed engine components without rebuilding your Linux system: apt tools (such as gh), default global npm packages, Python/pip packages, settings and workspaces stay. Bundled DSH, Node, pnpm and bridge directories are app-managed — do not install custom software there. After a major Node update, third-party native extensions may need rebuilding.

Upgrades verify architecture, Ubuntu version and Python before adopting an existing runtime. If compatibility cannot be confirmed, the manifest is invalid or leftover processes are running, the update stops and explains why without wiping the environment. Retry an interrupted upgrade instead of deleting recovery directories manually.

Before a base-system change, take a full external backup while the engine is stopped (diagnostics bundles and exported chat logs are not environment backups). On a compatibility warning, keep the environment intact rather than resetting or uninstalling the app.

## Workspace index recovery

<!-- nav: commonSettings,hubSettingsEngine,workspaceRecoveryEnable -->
`Settings › Local engine › Use a recovery workspace index`

If the local workspace index becomes damaged, switch to an isolated recovery index to rescue chats: enabling it restarts the local engine and rebuilds the list from existing folders without deleting the original index, chats, plugins or credentials (old custom names, order and archive state are not carried over, and empty folders may not appear). Tap **Use the original index again** anytime to switch back.

## Ubuntu directory sharing (Android)

<!-- nav: commonSettings,hubSettingsEngine,fileSharingWorkspaceTitle -->
`Settings › Local engine › Share workspace directory`

<!-- nav: commonSettings,hubSettingsEngine,fileSharingRootMaintenanceTitle -->
`Settings › Local engine › Ubuntu rootfs (maintenance mode)`

<!-- nav: commonSettings,hubSettingsEngine,fileSharingOpenFilesTitle -->
`Settings › Local engine › Open in file manager`

Shown on Android once the local runtime is unpacked. Exposes directories to external SAF file managers (such as MT Manager or Material Files); these folders do not appear over USB (MTP).

- **Share workspace directory**: lets SAF file managers read and write `/root/workspace` concurrently while the engine runs; turning it off revokes external bookmarks immediately.
- **Ubuntu rootfs (maintenance mode)**: high-risk repair switch. Stops and locks the engine so external file managers can repair system libraries or configs inside the full rootfs; turn it off when done to resume engine starts.
- **Open in file manager**: launches the system file browser, or shows manual mount instructions on ROMs without a native entry.

## Reset the runtime

<!-- nav: commonSettings,hubSettingsEngine,phoneEngineReset -->
`Settings › Local engine › Reset runtime`

Deletes data on this phone and reinstalls the runtime, to fix a runtime that won't start. In the dialog:

- **Keep interface settings and skills**: on by default.
- **Keep installed plugins and settings**: off by default.

With the defaults, chats, workspaces, plugins and settings are deleted, including custom model providers; the DeepSeek key saved in the app is filled back in. Anything else in the home folder (`/root`) goes too, including files in your workspaces, `AGENTS.md` and data that plugins store themselves, such as memories. The dialog spells out what will go; tap **Delete and reset** and the app reinstalls the runtime. A reset can't be undone, so export chats you need first with `/export` or **Export chat log** in All features.

## Uninstall the runtime

<!-- nav: commonSettings,hubSettingsEngine,localEnvUninstall -->
`Settings › Local engine › Uninstall runtime`

Frees up storage. Chats, workspaces, plugins, settings, interface settings and skills on this phone are all deleted, and nothing is reinstalled. To use this phone's engine again, tap **Install runtime** on the same page. If you only need a break, stop the engine and turn off **Start when DSH Go opens**.

## Switch hosts

Open the chat list and tap the current host's name at the bottom to open **Switch host**, then choose **This phone** or a remote host. With no remote hosts yet, tap **Connect a computer or server**; otherwise tap **Manage remote hosts**.

Tap the icon to the left of the host name for details: remote hosts show their name, connection status and current network path, with an on-demand latency measurement where supported. For this phone, it opens **Local engine**. The host name and dropdown arrow still switch hosts.

<!-- nav: remoteSwitchHost,remoteManageHosts -->
`Switch host › Manage remote hosts` · [Open](dshgo://open/remote)

It's in Settings too:

<!-- nav: commonSettings,commonRemoteHost -->
`Settings › Remote host`

On launch, the app reconnects to the host you used last. To start on this phone every time, turn off **Connect to the last host** on the remote hosts page; saved hosts stay, and you can connect to them by hand any time.

## Add an SSH host

The host needs SSH enabled and DSH installed (`npm i -g @deepseek-ai/dsh`).

1. On the remote hosts page, tap **Add SSH host**.
2. Enter the **Host** and **Username**. **Port** defaults to 22. The name is optional.
3. Sign in with a **Password** or a **Private key**. You can **Import from file**, and add a **Private key passphrase (optional)**. Passwords and keys stay on this phone.
4. **Instance management** defaults to **Managed DSH**: **Start command** defaults to `dsh web`; if you installed DSH with nvm, enter its full path. For an instance you manage yourself, select **Existing DSH** and enter its **Remote DSH port** and **DSH launch token** from its launch URL. **Working directory (optional)** is where new chats start; use an absolute path in existing-DSH mode.
5. Tap **Test connection**. The first time, **Trust this host?** appears: check the fingerprint on the host, and tap **Trust and connect** if it matches.
6. Tap **Save**, then select the host in the list.

In managed mode, testing starts or reuses DSH on the host, and it keeps running afterwards. **Existing DSH** opens an SSH tunnel to the specified port on remote `127.0.0.1`. It never discovers instances, starts, stops or restarts DSH, or reads/writes managed state files. Start the instance yourself first and keep it running. If connection fails, check the port and token; the app never restarts it as a repair. The token stays in secure storage on this phone, like the SSH password and private key.

Managed mode refuses to replace a live instance whose start command differs or launch log is missing. A rejected token or refused reused port never authorizes a restart either. Check the settings or use **Existing DSH** first. If you really intend to replace the app-recorded instance, choose **Restart managed DSH** in the connection section of Edit host and confirm. This may interrupt other clients and active chats; normal **Test connection** never performs it. Confirmed dead managed processes can still be started automatically.

**SSH compression** is on by default, negotiating compression after authentication. Unsupported servers continue uncompressed. Turn it off in the host form if needed; save and establish a new SSH connection to apply.

To change or delete a host, tap **Edit** next to it to open **Edit host**; **Delete this host** is at the bottom. Deleting removes only the settings, password, key and launch token saved on this phone; DSH and chats on the host stay.

## DSH Remote

No network setup, end-to-end encrypted. Good for computers on another network.

1. Install the remote plugin in the host's DSH and sign in.
2. On the remote hosts page, choose the same sign-in provider you used on that host, for example “Continue with GitHub”, and sign in with the same account. If the page lists no providers and shows only **Sign in in browser**, tap that button.
3. Select an online host. On first connection, check that the identity fingerprint matches the one the host's remote plugin shows, then tap **Trust and connect**.

Once signed in, the account sits at the top of the remote hosts page, with **Sign out** beside it; its hosts are listed below. The host list refreshes each time you open the page, or tap the refresh button at the top right. Tapping an offline host checks again and tells you if it's still offline.

When the server supports it, you can also choose **Pair a computer by scanning**: sign in to DeepSeek in the app, scan the code shown by the computer’s Remote plugin, check the computer fingerprint, then enter the verification code as prompted. Camera permission is only for capturing the QR code; reading an image from photos or pasting the pairing link still works without it. Opening the scanner initializes the shared ML Kit SDK on demand, without requiring or enabling phone control’s text recognition. See the [FAQ](11-faq.md#local-text-recognition-and-google-ml-kit) for SDK statistics disclosures.

Connections automatically try LAN / P2P, then TURN, and finally Relay without a direct-connection switch. Each path requires compatible server and Host support. Tap the route label on the connection card or beside a Host to see the actual route, connection time, available round-trip latency and fallback reason. WebRTC routes also show the selected ICE candidates' phone/Host IPv4 or IPv6 and UDP or TCP, never raw IP addresses. Unmeasured or unconfirmed values are not presented as known results.

<!-- nav: commonSettings,commonRemoteHost,remoteCompactHistory -->
`Settings › Remote host › Compact history`

**Compact history** is off by default. Supporting DSH Remote Hosts summarize historical tool arguments and output to reduce history transfer; message text, live replies, approvals and original Host records stay unchanged. Switch to another host (or this phone) and back, or restart the app, to apply. The current client and its automatic reconnects retain their original mode to avoid mixing cached history. After turning it off, select the host again and reopen the chat to load full history. Older Hosts continue sending full history; SSH is unaffected.

DSH Remote connects to one host at a time; switching disconnects the previous one. Over DSH Remote: older plugins accept images only while newer ones support chunked file uploads (see [Chat](01-chat.md)), plugins can only be turned on or off, and DS Bot and chat log export aren't available. Conversation backups use a separate session-transfer capability, not chat log export.

### Signed-in devices

<!-- nav: commonSettings,commonRemoteHost -->
`Settings › Remote host` · [Open](dshgo://open/remote)

On supported hosts, tap **Signed-in devices** to view phones, desktops, and browsers that have signed in to this host (including the current device, online status, and last sign-in time) and remotely **Sign out** any device you don't recognize.

## Conversation backups and restore

<!-- nav: commonSettings,commonRemoteHost,backupTitle -->
`Settings › Remote host › Conversation backups`

Connect the source Remote host, select a workspace and either one conversation or **Entire workspace**, then tap **Back up to phone**. Switch to the target host, reopen this page, choose an existing target workspace and tap a local backup to restore. Export and import are checked independently against each host; older plugins without the respective capability are identified.

Files and the catalog are encrypted in app-private storage, with the key protected by system secret storage. Uninstalling the app or clearing app data loses these backups. Only complete entries whose length and SHA-256 match are published; interrupting a batch keeps completed entries. Every restore creates a new full snapshot without merging later messages. Attachments, workspace source files and cross-session relationships are excluded.

If a commit disconnects or its outcome is unclear, **Restores to check** keeps the pending record. Connect to the original target with the original Remote device identity and tap **Check**. The server retains results for about five minutes; if unknown, inspect the target first. The app never automatically imports again. After checking, you can acknowledge and clear the pending record; another import may create a duplicate. If history was restored but not attached to the workspace, find the shown conversation ID instead of importing again. Deleting a local backup never deletes conversations on hosts.

Remote currently connects to one host at a time, so copying uses backup-to-phone followed by switching and restoring, rather than simultaneous host-to-host forwarding.

## Open DSH Web on a Remote host

<!-- nav: commonSettings,hubSettingsInterface,hubInterfaceOpenWeb -->
`Settings › Interface › Open the web app`

Once a DSH Remote host is connected, DSH Web opens the same way as on any host: tap **Switch mode** at the top of the chat list and choose **Switch to Web**, or open it once from here or **Web** in All features (see [Web mode](05-web.md)). The host needs DS Harness Remote plugin 0.6.6 or later with DSH Web running; otherwise the entry tells you what's missing. Android and iPhone use an embedded page without another sign-in, landing on DSH Web's home page.

DSH Web travels through the Remote server's web tunnel: the phone reaches the tunnel over HTTPS, but the tunnel decrypts the traffic before passing it to the host, so this part isn't end-to-end encrypted. Native conversations still use the end-to-end encrypted connection; if that matters, use the native interface or connect to that computer over SSH.

The first load obtains a one-use access grant over the current paired connection; ordinary refresh does not reuse it. Closing the page, disconnecting or switching hosts requests an end to this access. If that request cannot be delivered, access expires according to the server's validity period. If the page fails or expires, tap **Retry** on it. If the connection dropped there is no Retry: reconnect the host, close the page and open DSH Web again; in Web mode it reopens by itself once the host reconnects. Self-hosted tunnel domains must be included in trusted app configuration beforehand.

If the page says the service is busy, wait a little before tapping **Retry**. Reconnect the host if the connection dropped; the app does not retry automatically.
