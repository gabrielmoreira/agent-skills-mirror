# Engine and remote hosts

DSH can run right on this phone (this phone's engine), or on your computer or server with your phone connecting to it. Chats, workspaces and plugins belong to each host.

## This phone or remote

The first time you open the app, choose how to use it:

- **This phone**: installs the runtime on your phone; everything runs on this phone. The option shows the storage and memory it needs.
- **Remote host**: uses DSH on your computer or server, with nothing installed on the phone. Recommended when the phone is short on memory or storage.
- **Chat with characters**: the tavern only, with nothing installed; the app opens straight into the tavern, now and on later launches. Bringing chats over from DeepSeek starts here too.

You can add DSH to this phone anytime: tap **Install runtime** on the engine page, or tap **This phone** when switching hosts. Stay on that page while it installs; it starts once installed.

## This phone's engine

<!-- nav: commonSettings,hubSettingsEngine -->
`Settings › Local engine` · [Open](dshgo://open/engine)

- **Start**, **Stop**, **Restart**: stopping asks first; both stopping and restarting interrupt active chats.
- If the engine fails to start, the page shows the cause and ways to fix it, such as retrying, **Enter Safe mode**, **Restore configuration** or viewing logs.
- **Start when DSH Go opens**: on by default. As long as DSH is installed on this phone, opening the app starts it, even while you use a remote host. Turn it off if you don't need that.
- **Start in Safe mode**: enter Safe mode by hand. It starts with the default configuration that comes with the app, without the plugins you installed. Your chats stay and your own configuration isn't changed, though a global patch or `.env` can still affect the start. Once fixed, tap **Return to normal mode**. If the engine has already started since the app opened, entering and leaving both reopen the app; the dialog says so.
- Safe mode never starts by itself. After several unclean exits in a row the engine won't start on its own, and the failure card offers **Restore configuration**, **Enter Safe mode** and **Retry**.
- **Logs**: the engine's live output.
- **Background running** and **Diagnostics**: see [FAQ](11-faq.md).

## Linux environment

<!-- nav: commonSettings,linuxTitle -->
`Settings › Linux environment` · [Open](dshgo://open/linux)

Runs command-line tools such as gh and Python on this phone. This row exists only on HarmonyOS, in the Capabilities group of the settings home; it can be turned on only while the local engine runs.

Local Linux is optional. If the app reports missing Linux components, use a HarmonyOS build that includes them. Switch off **Turn on Linux** to stop automatic retries when the engine starts. Restarting the app, changing the proxy or reinstalling Linux cannot supply missing components.

- Turn on **Turn on Linux**. The first time downloads a 3.5 MB base system and installs it, which takes a minute or two; the switch shows the step it is on: downloading the base system, preparing disks, starting, installing tools. After that it starts in seconds.
- The switch is remembered: left on, Linux comes back on by itself each time the local engine starts.
- If installation fails, turn off the switch to stop automatic retries. Before updating the app, save important files to the chat workspace, turn the switch off and wait for Linux to stop.
- While Linux is on, the app uses roughly 100 MB more memory. Turning it off gives that back; turning it on again then needs the app reopened.
- When the page asks you to reopen the app (after you turned the switch off, including while it was getting ready), tap **Reopen app** or quit and open it yourself; then Linux can be turned on again.
- If Linux could not confirm a clean shutdown, your existing data remains on disk. Turn off the switch to stop automatic recovery attempts. Contact support first if you need the data. **Reinstall Linux** erases all data inside Linux.
- When the page says the existing Linux data can't be used any more (usually after an app update), tap **Reinstall Linux**. It deletes everything inside Linux: installed software and Python packages, files that exist only inside Linux, and accounts signed in there (such as gh); files in your chat workspaces aren't touched. It works while the switch is off or turning on failed; if Linux already started in this run of the app, turn the switch off and reopen the app first. Afterwards the switch stays off, and turning it on downloads and installs Linux again.

While it's on, `gh`, `python3`, `python`, `pip` and `pip3` run by the AI in chats on this phone's engine go to this Linux, and so do Python processes that plugins start; run anything else with `linux <command>`, for example `linux sh -c '…'`. `bash`, `git`, `rg` and `node` still run in the app's own command environment. While it's off, those commands report that the Linux environment is off; nothing is installed for you.

Commands in Linux see the chat's workspace at the same paths; when the chat's permission is **Read only**, the workspace is read-only in Linux too. Linux runs one command at a time, and `pip` is slow to start: it can take tens of seconds. Chats on remote hosts don't use this Linux.

**Network proxy** applies only to commands inside Linux. Choose a **Mode**:

- **Same as app** (default): uses the local engine's proxy when it has one, otherwise connects directly.
- **No proxy**: connects directly.
- **Manual**: enter an **HTTP proxy**, an **HTTPS proxy** (**Same as HTTP** when left empty) and **Bypass for** (NO_PROXY, comma-separated, such as `example.com,10.0.0.0/8`). Proxy addresses start with `http://` or `https://`, such as `http://127.0.0.1:7890`; `127.0.0.1` means this phone, not your computer, and a proxy app on the phone needs `http://`. Clearing both proxies goes back to **No proxy**.

Gitee, Huawei Cloud and other mirrors in China always connect directly. The proxy is saved only on this phone, and a change applies to the commands that follow.

Resetting or uninstalling the runtime doesn't delete what is installed in Linux; **Reinstall Linux** or uninstalling the app does. If it won't turn on, see [FAQ](11-faq.md).

## Resume after restart and account notices

If a host restarted while chats were running, an **After the restart** banner appears at the top once reconnected: tap **Resume all** or **Details** to pick which interrupted chats to continue (unselected ones are left stopped). Important DeepSeek account or host notices also appear in a notice card at the top of the shell.

## Workspace index recovery

<!-- nav: commonSettings,hubSettingsEngine,workspaceRecoveryEnable -->
`Settings › Local engine › Use a recovery workspace index`

If the local workspace index becomes damaged, switch to an isolated recovery index to rescue chats: enabling it restarts the local engine and rebuilds the list from existing folders without deleting the original index, chats, plugins or credentials (old custom names, order and archive state are not carried over, and empty folders may not appear). Tap **Use the original index again** anytime to switch back.

## Reset the runtime

<!-- nav: commonSettings,hubSettingsEngine,phoneEngineReset -->
`Settings › Local engine › Reset runtime`

Deletes data on this phone and reinstalls the runtime, to fix a runtime that won't start. In the dialog:

- **Keep interface settings and skills**: on by default.
- **Keep installed plugins and settings**: off by default.

With the defaults, chats, workspaces, plugins and settings are deleted, including custom model providers. Anything else in the home folder goes too, including files in your workspaces, `AGENTS.md` and data that plugins store themselves, such as memories. Your host list, app settings and saved keys aren't affected. The dialog spells out what will go; tap **Delete and reset** and the app reopens and finishes the reset as it opens. If it still needs reopening, the engine page says so: tap **Reopen**. The local engine won't start until then. A reset can't be undone, so export chats you need first with `/export` or **Export chat log** in All features.

## Uninstall the runtime

<!-- nav: commonSettings,hubSettingsEngine,localEnvUninstall -->
`Settings › Local engine › Uninstall runtime`

Deletes the unpacked runtime and local data. Chats, workspaces, plugins, settings, interface settings and skills on this phone are all deleted, the app reopens, and nothing is reinstalled. The copy of the runtime inside the app package stays; only uninstalling the app frees it. To use this phone's engine again, tap **Install runtime** on the same page. If you only need a break, stop the engine and turn off **Start when DSH Go opens**.

## Switch hosts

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

## Add an SSH host

For a Windows host running the built-in OpenSSH server, PowerShell passes the startup script to Git Bash. Install Git for Windows on the host and check that your SSH user can run `dsh` in Git Bash. If SSH opens WSL by default, check that you can also run `powershell.exe` directly from WSL.

The host needs SSH enabled and DSH installed (`npm i -g @deepseek-ai/dsh`).

1. On the remote hosts page, tap **Add SSH host**.
2. Enter the **Host** and **Username**. **Port** defaults to 22. The name is optional. You can also tap **Paste SSH address** to fill these fields from `me@host:2222`, `ssh -p 2222 me@host` or `ssh://me@host:2222`. Enter your password separately.
3. Sign in with a **Password** or a **Private key**. You can **Import from file**, and add a **Private key passphrase (optional)**. Passwords and keys stay on this phone.
4. **Instance management** defaults to **Managed DSH**: **Start command** defaults to `dsh web`; if you installed DSH with nvm, enter its full path. For an instance you manage yourself, select **Existing DSH** and enter its **Remote DSH port** and **DSH launch token** from its launch URL. **Working directory (optional)** is where new chats start; use an absolute path in existing-DSH mode.
5. Tap **Test connection**. The first time, **Trust this host?** appears: check the fingerprint on the host, and tap **Trust and connect** if it matches.
6. Tap **Save**, then select the host in the list.

Managed mode reads the launch URL from a foreground command. `tmux new-session -d` returns immediately. Start DSH in tmux on the host first, then select **Existing DSH** and tap **Paste launch URL**.

In managed mode, testing starts or reuses DSH on the host, and it keeps running afterwards. **Existing DSH** opens an SSH tunnel to the specified port on remote `127.0.0.1`. It never discovers instances, starts, stops or restarts DSH, or reads/writes managed state files. Start the instance yourself first and keep it running. If connection fails, check the port and token; the app never restarts it as a repair. The token stays on this phone, like the password and private key.

To open the same instance in the web view, use a DSH Web token accepted by that instance. Your SSH password connects to the computer. A desktop SSH token may only work in the native app. If you see HTTP 401, check the instance and token. When the desktop app provides no web token, use its own pairing or remote connection option if available. Starting managed DSH can open a different instance.

If the token changes on restart, choose **Remote file** under **DSH launch token**. Enter the path of an existing file such as `~/.dsh/web.token` or `C:\Users\me\dsh.token`. Have your launch process keep that file up to date with a single UTF-8 line containing only the token. Limit read access to your account. Each connection or reconnection reads that file over SFTP in the verified SSH session. The phone saves only the path. The app never creates this file, searches logs, or falls back to a previously entered token if reading fails.

Managed mode refuses to replace a live instance whose start command differs or launch log is missing. A rejected token or refused reused port never authorizes a restart either. Check the settings or use **Existing DSH** first. If you really intend to replace the app-recorded instance, choose **Restart managed DSH** in the connection section of Edit host and confirm. This may interrupt other clients and active chats; normal **Test connection** never performs it. Confirmed dead managed processes can still be started automatically.

**SSH compression** is on by default, negotiating compression after authentication. Unsupported servers continue uncompressed. Turn it off in the host form if needed; save and establish a new SSH connection to apply.

To change or delete a host, tap **Edit** next to it to open **Edit host**; **Delete this host** is at the bottom. Deleting removes only the settings, password, key and launch token saved on this phone; DSH and chats on the host stay.

## DSH Remote

No network setup, end-to-end encrypted. Good for computers on another network.

1. Install the remote plugin in the host's DSH and sign in.
2. On the remote hosts page, choose the same sign-in provider you used on that host, for example “Continue with GitHub”, and sign in with the same account. If the page lists no providers and shows only **Sign in in browser**, tap that button.
3. Select an online host. On first connection, check that the identity fingerprint matches the one the host's remote plugin shows, then tap **Trust and connect**.

When the server supports it, the remote hosts page shows **Pair a computer by scanning**: sign in to DeepSeek in the app, tap **Scan** to open the system scanner, scan the code shown by the computer’s Remote plugin, check the computer fingerprint, then enter the verification code as prompted. The scanner is the system’s own page and uses the camera itself, so DSH Go asks for no camera permission; if the code is in a screenshot, pick it from photos inside that page. You can also copy the pairing link and tap **Paste pairing link**. If the system scanner can't open, the app tells you to paste the link instead.

This version goes through the relay, end-to-end encrypted the whole way, not over LAN, P2P or TURN. Tap the route label on the connection card or beside a Host to see the actual route, connection time and available round-trip latency. Unmeasured values are not shown as zero.

<!-- nav: commonSettings,commonRemoteHost,remoteCompactHistory -->
`Settings › Remote host › Compact history`

**Compact history** is off by default. Supporting DSH Remote Hosts summarize historical tool arguments and output to reduce history transfer; message text, live replies, approvals and original Host records stay unchanged. Switch to another host (or this phone) and back, or restart the app, to apply. The current client and its automatic reconnects retain their original mode to avoid mixing cached history. After turning it off, select the host again and reopen the chat to load full history. Older Hosts continue sending full history; SSH is unaffected.

DSH Remote connects to one host at a time; switching disconnects the previous one. Over DSH Remote: older plugins accept images only while newer ones support chunked file uploads (see [Chat](01-chat.md)), DSH Web doesn't open in the app, plugins can only be turned on or off, and DS Bot and chat log export aren't available. Conversation backups use a separate session-transfer capability, not chat log export.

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

When the connected DSH Remote host supports it, tap **Remote inbox** in the native chat list. Questions and approvals come first, followed by running tasks and unread results. Tap a DSH chat to open it. For other backends, check the source, workspace and summary or copy the session ID. **Mark as read** applies only to completed or failed results and never grants an approval.

Open the inbox to see pending requests. Bots keep their own alerts. Updates require an active connection. After a disconnect or host change, reopen the inbox for the new connection.

## DSH Web on a Remote host

On HarmonyOS, DSH Web can't open over DSH Remote yet; the web entries say so. Native conversations, workspaces and conversation backups are unaffected.

Even when the host advertises `dsh.web.v1`, HarmonyOS cannot load web-only plugins over this tunnel. Open DSH Web on the host or connect to the same DSH instance over SSH.
