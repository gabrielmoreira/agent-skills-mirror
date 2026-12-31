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

If `ERR_IOS_GUEST_FAULTED` appears after you cancel a command, the app could not confirm that the previous Linux task stopped safely. It has disabled the current environment. Save your work, fully quit DSH Go and reopen it. Restarting the local engine alone may leave Linux unavailable. Check the previous task’s result before deciding whether to run it again.

## This phone or remote

The first time you open the app, choose how to use it:

- **This phone**: installs the runtime on your phone; everything runs on this phone. The option shows the storage and memory it needs.
- **Remote host**: uses DSH on your computer or server, with nothing installed on the phone. Recommended when the phone is short on memory or storage.
- **Chat with characters**: the tavern only, with nothing installed; the app opens straight into the tavern, now and on later launches. Bringing chats over from DeepSeek starts here too.

You can add DSH to this phone anytime: tap **Install runtime** on the engine page, or tap **This phone** when switching hosts. It starts once installed.

If Android reports insufficient storage during installation, compare the required and available space in the message. If the bundled runtime fails its SHA-256 check or cannot be unpacked, download a fresh package from the official releases page and install it over the current app. Keep your data by avoiding an uninstall or runtime reset.

## This phone's engine

<!-- nav: commonSettings,hubSettingsEngine -->
`Settings › Local engine` · [Open](dshgo://open/engine)

The Android engine listens on `127.0.0.1` on the phone. It normally uses port 3080 and may choose another port if it is busy. A browser on a computer still needs to sign in after port forwarding with `adb forward`. A 401 response is expected without authentication. Keep launch URLs containing credentials out of logs and issue reports. To use DSH from both devices, you can run it on your computer and add it as a remote host on the phone.

- **Start**, **Stop**, **Restart**: stopping asks first; both stopping and restarting interrupt active chats.
- If memory is tight on Android, lower **Local engine heap cap (MiB)** in **Performance**. On the next start, the engine uses the smaller of your cap and the automatic device budget. The cap applies only to the Node old-space heap. Other processes still use memory. A low cap can interrupt long chats. Switch back to **Auto** if needed. An explicit `NODE_OPTIONS` setting takes priority.
- On Android, **Network proxy** accepts an HTTP or HTTPS proxy address without credentials. It takes effect on the next normal local engine start. Clear the field to restore your previous configuration. See [Terminal](16-terminal.md).
- If the engine fails to start, the page shows the cause and ways to fix it, such as retrying, **Start in Safe mode** or viewing logs.
- **Start when DSH Go opens**: when restoring your last remote host, DSH Go skips the local engine by default. Turn this on to start both. Your explicit choice takes priority. Switching hosts leaves an existing local engine running.
- **Stop the local engine when swiped away** (Android) is off by default. When enabled, removing DSH Go from Recents stops the local engine and interrupts local tasks. Switching apps and locking the screen do not trigger this setting. Some phones close the process on their own. Use Home to leave a task running.
- **Automatic Safe mode**: on by default. After two failed starts in a row, starts without plugins.
- **Start in Safe mode**: enter Safe mode by hand. Once fixed, tap **Return to normal mode**. Entering and leaving both restart the engine.
- **Logs**: recent output from the engine. On Android, a line larger than the live queue appears as a masked preview. Tool results in the conversation stay intact. A notice about a missing PRoot temporary directory means that cache folder is gone. Press and hold the notice to see the original line. Copying or sharing the logs retains it too.
- **Background running** and **Diagnostics**: see [FAQ](11-faq.md).

If Android schedules an automatic restart after the local engine exits unexpectedly, the latest plan appears above the logs with its timestamp, exit code, attempt number within ten minutes and planned delay. Check the engine status at the top to see whether it recovered. The exit code alone cannot identify the cause.

When Android shows “Process started. Waiting for the local engine to be ready…”, DSH is still initializing. Once the engine is running, you can start a conversation. If it stays at this stage, check the latest logs on the **Local engine** page.

If startup is slow on Android, open **Diagnostics** → **Developer options** → **Local engine startup timeout** and increase the default 3 minutes to 5 or 10. This takes effect on the next start. A timeout waiting for the startup signal ends that attempt and preserves the tawcroot setting. An explicit launcher failure can still trigger a compatibility fallback. If tawcroot fails to start, the **Local engine** page shows **Compatible launch** and the tawcroot exit code if observed during this run. The code alone does not establish the cause. Once active tasks finish, stop the engine and choose **Start with tawcroot** to retry.

### Local engine DNS on Android

The local engine follows the current network by default. If only the engine fails to resolve names after a network change, open **Diagnostics** → **Developer options** → **Local engine DNS**. Enter up to three trusted DNS server IP addresses, separated by spaces or commas. Saving updates the resolver configuration without closing existing connections. Manual addresses persist across restarts and network changes and may fail to resolve private names on a work network or VPN. Clear the field and save to return to automatic selection. System networking and VPN routes stay unchanged.

### When Android commands fail to start

For `spawn bash ENOENT`, check that the working directory still exists and the host can find the command. For `EACCES`, check execute permissions. If known commands fail in several directories, check the active launch method in **Diagnostics**. If it is tawcroot, let your tasks finish before stopping the local engine. Turn off tawcroot in the developer options on the **Diagnostics** page, leave direct launch off, then start the engine again to compare. Stopping the engine interrupts running tasks.

If startup fails with `/usr/local/bin/dsh: Permission denied`, runtimes that carry a checksum can restore a missing execute bit when the bundled script is unchanged. If the failure persists, use the failure card to reinstall the engine components while keeping your workspace.

## Resume after restart and account notices

If a host restarted while chats were running, an **After the restart** banner appears at the top once reconnected: tap **Resume all** or **Details** to pick which interrupted chats to continue (unselected ones are left stopped). Important DeepSeek account or host notices also appear in a notice card at the top of the shell.

## Updates and installed tools

Local DSH updates with the app. See the runtime version on the engine page. Supported platforms also show **Check for updates** there. Installed and bundled versions are listed separately when they differ. On Android, compare the DSH and Node.js versions in those two rows. If the installed component versions are unknown, the header shows “—”. To use a different DSH version, manage it on your computer and connect over SSH with **Existing DSH**.

When the Android update feed lists a runtime, the update sheet shows its full version for your APK. Compare it with the bundled version in Diagnostics before downloading. The app pins the engine at build time and does not automatically follow npm releases.

When the Android runtime includes Python, the terminal and the chat Bash tool can run commands that pip installs in `/opt/python/bin` by name. Both search `/usr/local/bin` before `/opt/python/bin`, then look in the system directories. Use `command -v name` to check which executable runs.

Normal engine updates replace only app-managed engine components without rebuilding your Linux system: apt tools (such as gh), default global npm packages, Python/pip packages, settings and workspaces stay. Bundled DSH, Node, pnpm and bridge directories are app-managed — do not install custom software there. After a major Node update, third-party native extensions may need rebuilding.

Upgrades verify architecture, Ubuntu version and Python before adopting an existing runtime. If compatibility cannot be confirmed, the manifest is invalid or leftover processes are running, the update stops and explains why without wiping the environment. Retry an interrupted upgrade instead of deleting recovery directories manually.

If an upgrade cannot confirm the old processes have exited, look for `first missing` in the runtime log. It counts unavailable fields. For example, `uid=1` means one process owner could not be identified. This alone does not establish that the engine is still running.

On Android, a startup error that names `/opt/dsh/node_modules/@deepseek-ai/dsh-web-app/cordis.patch.yml` and `YAMLException` can offer an engine-only reinstall. This replaces edits to bundled components and keeps your workspaces and personal settings. If you use a cloned app, use the affected instance.

Before a base-system change, take a full external backup while the engine is stopped (diagnostics bundles and exported chat logs are not environment backups). On a compatibility warning, keep the environment intact rather than resetting or uninstalling the app.

### Codex reports a missing platform package

If signing in or scanning reports `Missing optional dependency @openai/codex-…`, check that your npm registry has the named package, then rescan in Agent settings. If the app detects a global npm installation on this device and knows which version to install, choose **Reinstall Codex** and check the version before confirming the replacement. You can also point **Custom CLI path** to a working copy of Codex.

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
- **Back up home directory** is available in maintenance mode even when the engine cannot start. Choose a trusted location outside the shared folders for the unencrypted ZIP. Keep maintenance mode on and pause other apps’ writes until saving finishes. Keep the archive private as it may contain keys, chats and sign-in details.
  - If you deleted `/root/.l2s`, keep the engine stopped and select **Back up only /root/.dsh**. This saves readable files in that folder, including remaining chat logs, history caches and settings. Links to missing files are skipped. Check `root/.dsh/sessions/` and `root/.dsh/storages/session_projcache/` inside the ZIP. Caches may be incomplete. Export cannot restore deleted files.
- **Open in file manager**: launches the system file browser, or shows manual mount instructions on ROMs without a native entry.

For everyday sharing, put the files you need in `/root/workspace`. The home directory `/root` also contains chats and settings. Leave maintenance mode off for file transfers. Both switches share directories from the local engine. If the system picker blocks another app’s `Android/data` or `Android/obb` folder, export the files you need from that app to Downloads and open them there.

The ZIP stores regular files, including hidden files, under `root/`. Emulated PRoot and tawcroot hard links are saved as individual files, so the archive may require more space than the original folder uses. It skips symbolic links, special files and names containing a backslash. Check the saved and skipped counts, then open the ZIP to verify the files you need. Use it to recover files. It cannot restore the whole runtime, link relationships or Linux permissions.

When freeing up space on Android, keep `/root/.l2s`, `/root/.dsh/sessions` and their contents intact. The first directory holds files backing PRoot hard links. The second holds chat history. Even renaming or moving these files can prevent plugins and chats from loading. To remove old chats, export any records you need, then press and hold the chat in the list and choose **Delete permanently**.

If you renamed `/root/.l2s`, restart the local engine. When the original directory is missing, startup tries to restore a single verified backup whose name starts with `.l2s`. If no backup is found, startup creates an empty directory. It cannot recover deleted files. If there are multiple copies or their origin is unclear, inspect them in the terminal and keep all copies without merging or overwriting them.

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

To continue a desktop chat on your phone, connect to the computer that hosts it, select the same workspace and open the conversation. Each host keeps its own chats and workspace files. Switch back to the local engine for chats created on your phone. To copy history between two Remote hosts that support conversation backups, see Conversation backups and restore below.

If a remote host disconnects, tap **Reconnect** in the chat or at the bottom of the sidebar. Once connected, tap **Sync again** if the conversation is still out of date. Repeated short connections gradually slow automatic retries. Manual retries start immediately.

Open the chat list and tap the current host's name at the bottom to open **Switch host**, then choose **This phone** or a remote host. With no remote hosts yet, tap **Connect a computer or server**; otherwise tap **Manage remote hosts**.

Tap the icon to the left of the host name for details: remote hosts show their name, connection status and current network path, with an on-demand latency measurement where supported. For this phone, it opens **Local engine**. The host name and dropdown arrow still switch hosts.

Press and hold an SSH host or paired computer in the switcher, then confirm removal. Removing the local pairing keeps the computer in your account. If the server supports removal, you can also press and hold an offline DSH Remote host that is not in use.

<!-- nav: remoteSwitchHost,remoteManageHosts -->
`Switch host › Manage remote hosts` · [Open](dshgo://open/remote)

It's in Settings too:

<!-- nav: commonSettings,commonRemoteHost -->
`Settings › Remote host`

On launch, the app reconnects to the host you used last. To start on this phone every time, turn off **Connect to the last host** on the remote hosts page; saved hosts stay, and you can connect to them by hand any time.

If the sidebar keeps showing a reconnecting computer, tap **Retry now**. DSH Remote skips the retry delay. If the current computer’s handshake is stuck, the app starts a fresh connection to that computer. Other connected computers stay connected.

## Reconnecting to DSH on desktop

On **This computer**, external agents can work while DSH is stopped. In **Settings**, open **Engine parameters** ([Open](dshgo://open/engine-settings)) and choose **Start DSH** or **Reconnect** as prompted. If DSH is missing, install it and tap **Retry** to check again. Retrying never installs DSH.

## Connect directly to an existing DSH Web server

Open Remote hosts and tap **Add a direct server** under **Direct servers**. Enter the HTTPS address, for example `https://example.com/dsh`. You can also use **Paste launch URL** to fill both fields. For manual entry, paste the value of the `token` parameter from the launch URL into the separate token field. Check the destination and tap **Sign in and connect**.

- A reverse proxy must forward the page, API requests and WebSocket upgrades under the same base path and preserve a consistent host name. Redact login queries from proxy logs. The certificate must be trusted by the device.
- For a port forwarded locally on the device running this app, a loopback address such as `http://127.0.0.1:3080` also works.
- The app saves only the session obtained at login. If it expires, edit the host and enter a new token. Add a separate host for a new address to keep conversation and draft ownership intact.
- Use direct servers in native mode. Removing a connection clears its saved session on this device and leaves the server's conversations intact.

## Add an SSH host

For a Windows host running the built-in OpenSSH server, PowerShell passes the startup script to Git Bash. Install Git for Windows on the host and check that your SSH user can run `dsh` in Git Bash. If SSH opens WSL by default, check that you can also run `powershell.exe` directly from WSL.

The host needs SSH enabled and DSH installed (`npm i -g @deepseek-ai/dsh`).

1. On the remote hosts page, tap **Add SSH host**.
2. Enter the **Host** and **Username**. **Port** defaults to 22. The name is optional. You can also tap **Paste SSH address** to fill these fields from `me@host:2222`, `ssh -p 2222 me@host` or `ssh://me@host:2222`. Enter your password separately.
   You can also paste a single SSH config `Host` block with a literal alias, `HostName`, `User`, `Port` and `IdentityFile`. Missing user and port values leave the fields unchanged. Select the private key on this device. Blocks containing wildcards, `ProxyJump` or `ProxyCommand` are not imported.
3. Sign in with a **Password** or a **Private key**. You can **Import from file**, and add a **Private key passphrase (optional)**. Passwords and keys stay on this phone. If the server explicitly accepts a username alone, choose **None**. Saving removes any SSH password and key stored for this host. Check the host fingerprint on first use. Existing DSH still requires a token or token file.
4. **Instance management** defaults to **Managed DSH**: **Start command** defaults to `dsh web`; if you installed DSH with nvm, enter its full path. For an instance you manage yourself, select **Existing DSH** and enter its **Remote DSH port** and **DSH launch token** from its launch URL. **Working directory (optional)** is where new chats start; use an absolute path in existing-DSH mode.
5. Tap **Test connection**. The first time, **Trust this host?** appears: check the fingerprint on the host, and tap **Trust and connect** if it matches.
6. Tap **Save**, then select the host in the list.

Managed mode reads the launch URL from a foreground command. `tmux new-session -d` returns immediately. If you use tmux, start DSH on the host first.

To reuse an instance that is already running, select **Existing DSH** and tap **Paste launch URL** in the token row. Paste its HTTP launch URL to fill in the host, port and token. Review the destination before testing or saving. Enter the new token if the SSH or DSH endpoint changes.

In managed mode, testing starts or reuses DSH on the host, and it keeps running afterwards. **Existing DSH** opens an SSH tunnel to the chosen address and port. The address defaults to `127.0.0.1` on the SSH host. It never discovers instances, starts, stops or restarts DSH, or reads/writes managed state files. Start the instance yourself first and keep it running. If connection fails, check the port and token; the app never restarts it as a repair. A manually entered token stays in secure storage on this phone along with the SSH password and private key.

With **Existing DSH**, you can still use external agents if SSH is connected and the computer already has a reachable standalone Agent Host. Check the DSH error on the host page, fix the port or token, then tap **Retry**. This does not install or start a service.

If the phone cannot read saved credentials, retry or choose to enter them again. Cancelling leaves the saved credentials in place.

For DSH on another computer, enter an IP address or hostname reachable from the SSH host in **Remote DSH address**. Set the port separately. The destination must accept that address. The SSH host sends the login token to DSH over HTTP, so use this only on a trusted network. A token file path still refers to the SSH host.

To open the same instance in the web view, use a DSH Web token accepted by that instance. Your SSH password connects to the computer. A desktop SSH token may only work in the native app. If you see HTTP 401, check the instance and token. When the desktop app provides no web token, use its own pairing or remote connection option if available. Starting managed DSH can open a different instance.

If the token changes on restart, choose **Remote file** under **DSH launch token**. Enter the path of an existing file such as `~/.dsh/web.token` or `C:\Users\me\dsh.token`. Have your launch process keep that file up to date with a single UTF-8 line containing only the token. Limit read access to your account. Each connection or reconnection reads that file over SFTP in the verified SSH session. The phone saves only the path. The app never creates this file, searches logs, or falls back to a previously entered token if reading fails.

Managed mode refuses to replace a live instance whose start command differs or launch log is missing. A rejected token or refused reused port never authorizes a restart either. Check the settings or use **Existing DSH** first. If you really intend to replace the app-recorded instance, choose **Restart managed DSH** in the connection section of Edit host and confirm. This may interrupt other clients and active chats; normal **Test connection** never performs it. Confirmed dead managed processes can still be started automatically.

On Windows, the startup script can exit while DSH is still running. If the start command matches and `curl` on the host can sign in at the loopback address with the logged token, the app reuses that instance. It cannot stop or restart a process whose ownership it cannot verify.

If chat works but `pwsh`, `grep` or `glob` reports a `Windows Job runner` exit code of `3221225794` (`0xC0000142`), try starting DSH in a desktop terminal. Make sure nobody is using the original instance and stop it first. Run `dsh web --host 127.0.0.1 --port 0 --no-open` in a Windows desktop terminal and leave it open. Edit the SSH host, select **Existing DSH**, paste the new launch URL and test the connection.

If you switch computers often, turn on **Keep SSH connections open** under **Connection settings** on the remote hosts page. It is off by default. When enabled, switching back reuses the SSH connection if it is still available. The host list shows connection states without connecting to saved hosts. After five minutes in the background, the app releases idle connections. Hosts still in use and files being uploaded or downloaded can finish first. Turning the setting off releases idle connections.

Use **Stop managed DSH** on the current host card to disconnect SSH and stop the DSH server the app started. Check that nobody else is using it before you confirm. This can interrupt conversations and transfers on other clients. Hive will not restart DSH automatically for this connection during the current app session. Select the host again to reconnect. The action is hidden for existing DSH servers and shared agent-host instances. Switching hosts or closing the app leaves the remote server running.

**Restart managed DSH** keeps the current host and chat selected. After you confirm, the app checks the process behind your connection, stops it and waits for it to exit before reconnecting. Wait for the connection to return before sending another message. Switching hosts, changing the address or an unconfirmed stop interrupts the restart. Check the process and connection settings, then select the host again or tap **Retry**.

**SSH compression** is on by default, negotiating compression after authentication. Unsupported servers continue uncompressed. Turn it off in the host form if needed; save and establish a new SSH connection to apply.

To change or delete a host, tap **Edit** next to it to open **Edit host**; **Delete this host** is at the bottom. Deleting removes only the settings, password, key and launch token saved on this phone; DSH and chats on the host stay.

## DSH Remote

No network setup, end-to-end encrypted. Good for computers on another network.

1. In the host’s DSH plugin manager, install `ds-harness-remote` from npm. Restart the desktop app and sign in to the plugin. If you are signed in on your phone and the host list is empty, tap the empty row to copy the package name. See the [plugin setup guide](https://github.com/liguobao/ds-harness-remote).
2. On the remote hosts page, choose the same sign-in provider you used on that host, for example “Continue with GitHub”, and sign in with the same account. If the page lists no providers and shows only **Sign in in browser**, tap that button.
3. Select an online host. On first connection, check that the identity fingerprint matches the one the host's remote plugin shows, then tap **Trust and connect**.

If the sign-in page does not open, tap **Reopen browser** or **Copy sign-in link** and open it in your browser. Both options use the same sign-in request.

Once signed in, the account sits at the top of the remote hosts page, with **Sign out** beside it; its hosts are listed below. The host list refreshes each time you open the page, or tap the refresh button at the top right. Tapping an offline host checks again and tells you if it's still offline.

To tell similar computers apart, go to Manage remote hosts and tap the icon beside a DSH Remote host to set a nickname. The host list, switcher and chat show the nickname. It stays on this device, separate for each server and account. Clear the field and save to show the original name again. The computer name and trusted fingerprint stay the same.

When the server supports it, you can also choose **Pair a computer by scanning**: sign in to DeepSeek in the app, scan the code shown by the computer’s Remote plugin, check the computer fingerprint, then enter the verification code as prompted. Camera permission is only for capturing the QR code; reading an image from photos or pasting the pairing link still works without it. Opening the scanner initializes the shared ML Kit SDK on demand, without requiring or enabling phone control’s text recognition. See the [FAQ](11-faq.md#local-text-recognition-and-google-ml-kit) for SDK statistics disclosures.

<!-- nav: commonSettings,commonRemoteHost,remoteTransportTitle -->
`Settings › Remote host › DSH Remote transport`

**Auto** tries LAN / P2P, then TURN, and finally Relay. Select **Skip TURN** to go straight to Relay after a failed direct connection. If direct attempts regularly time out, **TURN first** skips them and falls back to Relay if TURN is unavailable. **Relay only** uses the server relay for every connection. The change applies on the next connection or automatic reconnect without interrupting the current conversation. Each path requires compatible server and Host support.

After returning to Wi-Fi, tap the host’s network label and select **Reconnect** to try the current route preferences immediately. This briefly interrupts traffic.

If mobile connections often stall, turn on **Relay only on mobile data**. The next connection over mobile data skips direct and TURN attempts. Wi-Fi and Ethernet keep the selected connection mode. For example, choose **Skip TURN** with this switch on to try direct connections on Wi-Fi and use only Relay on mobile data. Changing the setting leaves an active session running.

Tap the route label on the connection card or beside a Host to see the actual route, connection time, available round-trip latency and fallback reason. WebRTC routes also show the selected ICE candidates' phone/Host IPv4 or IPv6 and UDP or TCP, never raw IP addresses. Unmeasured or unconfirmed values are not presented as known results.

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

On later backups, select **Skip backed-up chats with no new messages**. A chat on the same host and workspace is skipped when its message sequence is unchanged and its local copy passes verification. Chats with new messages get a fresh snapshot. Earlier snapshots stay on the phone.

Files and the catalog are encrypted in app-private storage, with the key protected by system secret storage. Uninstalling the app or clearing app data loses these backups. Only complete entries whose length and SHA-256 match are published; interrupting a batch keeps completed entries. Every restore creates a new full snapshot without merging later messages. Attachments, workspace source files and cross-session relationships are excluded.

If a commit disconnects or its outcome is unclear, **Restores to check** keeps the pending record. Connect to the original target with the original Remote device identity and tap **Check**. The server retains results for about five minutes; if unknown, inspect the target first. The app never automatically imports again. After checking, you can acknowledge and clear the pending record; another import may create a duplicate. If history was restored but not attached to the workspace, find the shown conversation ID instead of importing again. Deleting a local backup never deletes conversations on hosts.

Remote currently connects to one host at a time, so copying uses backup-to-phone followed by switching and restoring, rather than simultaneous host-to-host forwarding.

## Remote inbox

When the connected DSH Remote host supports it, tap **Remote inbox** in the native chat list. Questions and approvals come first, followed by running tasks and unread results. Tap a DSH chat to open it. You can also open a running Codex or ACP session when the host finds a match. If the task has ended or the session is unavailable, you can copy its ID. When several results are unread, tap **Mark all read** at the top right to clear the completed and failed results in the current list. Questions and approvals stay pending.

With live activities enabled, Android can show pending requests even when their chats are closed. On iOS, other requests count towards the badge on an existing live activity. A running chat and its first pending request count once. Bots keep their own alerts. Updates require an active connection. After a disconnect or host change, reopen the inbox for the new connection.

## Open DSH Web on a Remote host

<!-- nav: commonSettings,hubSettingsInterface,hubInterfaceOpenWeb -->
`Settings › Interface › Open the web app`

Once a DSH Remote host is connected, DSH Web opens the same way as on any host: tap **Switch mode** at the top of the chat list and choose **Switch to Web**, or open it once from here or **Web** in All features (see [Web mode](05-web.md)). The host needs DS Harness Remote plugin 0.6.6 or later with DSH Web running; otherwise the entry tells you what's missing. Android and iPhone use an embedded page without another sign-in, landing on DSH Web's home page.

On Android and iPhone the current connection must also advertise `dsh.web.v1`. Native chat may work even if web plugins cannot open. Start DSH Web on the computer, check the Remote plugin version and reconnect the host. If the web view is still unavailable, open it on the computer or connect to that instance over SSH.

DSH Web travels through the Remote server's web tunnel: the phone reaches the tunnel over HTTPS, but the tunnel decrypts the traffic before passing it to the host, so this part isn't end-to-end encrypted. Native conversations still use the end-to-end encrypted connection; if that matters, use the native interface or connect to that computer over SSH.

The first load obtains a one-use access grant over the current paired connection; ordinary refresh does not reuse it. Closing the page, disconnecting or switching hosts requests an end to this access. If that request cannot be delivered, access expires according to the server's validity period. If the page fails or expires, tap **Retry** on it. If the connection dropped there is no Retry: reconnect the host, close the page and open DSH Web again; in Web mode it reopens by itself once the host reconnects. Self-hosted tunnel domains must be included in trusted app configuration beforehand.

If the page says the service is busy, wait a little before tapping **Retry**. Reconnect the host if the connection dropped; the app does not retry automatically.
