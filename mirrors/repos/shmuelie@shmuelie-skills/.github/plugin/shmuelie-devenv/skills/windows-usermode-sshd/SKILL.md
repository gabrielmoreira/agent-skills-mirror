---
name: windows-usermode-sshd
description: "Elevation-free, loopback-only user-mode Windows OpenSSH server (sshd.exe) over Microsoft Dev Tunnels with dtssh: bypassing SYSTEM S4U logon failures on Entra-joined Windows, hardened per-user sshd_config (lowercase AllowUsers, key-only auth, ED25519 host key ACLs), headless AtLogOn Task Scheduler autostart via conhost.exe --headless, leaked terminal environment scrubbing, and dtssh ProxyCommand client setup. Use when setting up or troubleshooting remote SSH access to Entra-joined or non-elevated Windows machines over Dev Tunnels."
---

When configuring or troubleshooting an elevation-free, loopback-only user-mode
Windows OpenSSH server (`sshd.exe`) tunneled over Microsoft Dev Tunnels with
`dtssh`, apply this domain knowledge.

# User-Mode Windows OpenSSH (`sshd`) Over Dev Tunnels — Domain Knowledge

## 1. Why User-Mode `sshd` on Entra-Joined Windows

- Running the built-in Windows `sshd` service as `SYSTEM` hits **S4U logon
  limitations** on Microsoft Entra-joined devices (`PowerShell/Win32-OpenSSH#1787`),
  preventing key-based authentication from obtaining a usable user token or
  accessing user-scoped resources.
- Running `C:\Windows\System32\OpenSSH\sshd.exe` in **user mode** as the
  signed-in user avoids administrator elevation and S4U failures while preserving
  the user's normal desktop/login session context.
- **Stop and disable the `SYSTEM` `sshd` service** (one-time elevation) if it is
  installed and running so it does not hold port `22` or conflict with the
  user-mode daemon:
  ```powershell
  Stop-Service -Name sshd -ErrorAction SilentlyContinue
  Set-Service -Name sshd -StartupType Disabled
  ```

## 2. Hardened Loopback-Only Per-User Configuration

Keep server configuration and host keys in a dedicated per-user directory such
as `~/.ssh/sshd/`:

### Per-User `sshd_config` (`~/.ssh/sshd/sshd_config`)
```sshconfig
# Bind strictly to loopback (no LAN exposure)
ListenAddress 127.0.0.1
ListenAddress ::1
Port 22

# Host key owned by the user (generated once; restricted ACLs)
HostKey __USERPROFILE__/.ssh/sshd/ssh_host_ed25519_key

# Key-only authentication
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitEmptyPasswords no

# Always read the user's authorized_keys (avoid administrators_authorized_keys mismatch)
AuthorizedKeysFile .ssh/authorized_keys

# CRITICAL: Windows OpenSSH requires lowercase domain\user
AllowUsers contoso\alice

# Subsystems (adjust pwsh path as needed)
Subsystem sftp sftp-server.exe
Subsystem powershell C:/Program Files/PowerShell/7/pwsh.exe -sshs -NoLogo
```

Key hardening rules:
- **Disable LAN exposure**: when tunneling exclusively over Dev Tunnels,
  bind only `127.0.0.1` and `::1` and disable the inbound LAN firewall rule
  `OpenSSH-Server-In-TCP` (when admin access is available) so port 22 is never
  reachable on the local network:
  ```powershell
  Disable-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -ErrorAction SilentlyContinue
  ```
- **Lowercase `AllowUsers`**: Windows OpenSSH normalizes incoming user names to
  lowercase (`<domain>\<user>`). Mixed-case entries like `CONTOSO\Alice` fail
  authentication even when the key is valid.
- **Explicit `AuthorizedKeysFile .ssh/authorized_keys`**: avoids Win32-OpenSSH's
  default `Match Group administrators` fallback to
  `%ProgramData%\ssh\administrators_authorized_keys`, which a non-elevated user
  cannot maintain.
- **ED25519 host key & strict ACLs**: generate the host key once with
  `ssh-keygen -t ed25519 -N "" -f "$HOME\.ssh\sshd\ssh_host_ed25519_key"`, then
  restrict permissions on `ssh_host_ed25519_key` (and `~/.ssh/sshd/`) to
  `NT AUTHORITY\SYSTEM`, `BUILTIN\Administrators`, and the owning user only
  (disable inheritance and remove `BUILTIN\Users` / `Everyone`):
  ```powershell
  $keyPath = Join-Path $HOME '.ssh\sshd\ssh_host_ed25519_key'
  icacls $keyPath /inheritance:r /grant:r "NT AUTHORITY\SYSTEM:(F)" "BUILTIN\Administrators:(F)" "${env:USERDOMAIN}\${env:USERNAME}:(F)"
  ```
- **Validate before starting**: always test syntax and host-key readability with:
  ```powershell
  & 'C:\Windows\System32\OpenSSH\sshd.exe' -t -f "$HOME\.ssh\sshd\sshd_config"
  ```

### Default SSH Shell & Store MSIX `pwsh.exe` Caveat
To make PowerShell 7 the default SSH login shell instead of `cmd.exe`, set
`HKLM:\SOFTWARE\OpenSSH\DefaultShell` (`REG_SZ`, requires one-time elevation):
```powershell
New-Item -Path 'HKLM:\SOFTWARE\OpenSSH' -Force | Out-Null
New-ItemProperty -Path 'HKLM:\SOFTWARE\OpenSSH' -Name DefaultShell `
    -Value 'C:\Program Files\PowerShell\7\pwsh.exe' -PropertyType String -Force
```
- **Verify MSIX `WindowsApps\pwsh.exe` before relying on it**: the Microsoft
  Store MSIX build of PowerShell exposes an App Execution Alias at
  `%LOCALAPPDATA%\Microsoft\WindowsApps\pwsh.exe`. Depending on the host's
  token context, `sshd.exe` may fail to spawn that reparse point (access denied
  or `The file cannot be accessed by the system`). Test an actual SSH login and
  `Subsystem powershell` session; if the Store alias fails, install the
  non-MSIX `C:\Program Files\PowerShell\7\pwsh.exe` package and point both
  `DefaultShell` and `Subsystem powershell` to it.

## 3. Headless Autostart & Environment Hygiene

### `AtLogOn` Scheduled Task via `conhost.exe --headless`
Launching `sshd.exe` directly from a user scheduled task opens a visible console
window on the desktop. Wrap it with `conhost.exe --headless` in a
`RunLevel Limited` user scheduled task with no execution time limit and
automatic restart on failure:

```powershell
$configPath = Join-Path $HOME '.ssh\sshd\sshd_config'
$action = New-ScheduledTaskAction `
    -Execute 'C:\Windows\System32\conhost.exe' `
    -Argument "--headless C:\Windows\System32\OpenSSH\sshd.exe -D -f `"$configPath`""
$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$principal = New-ScheduledTaskPrincipal `
    -UserId "$env:USERDOMAIN\$env:USERNAME" `
    -LogonType Interactive `
    -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1)

Register-ScheduledTask `
    -TaskName 'UserModeOpenSSH' `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Force
```

### Leaked Host Terminal / Multiplexer Environment Variables
If user-mode `sshd.exe` is ever started manually from an interactive Windows
Terminal or terminal-multiplexer pane instead of Task Scheduler, child SSH
shells inherit the parent terminal's variables (`WT_SESSION`, `WT_PROFILE_ID`,
`TMUX`, `WTMUX`, `WTMUX_PANE`, etc.).
- **Mitigation**: start `sshd.exe` from the scheduled task (clean logon
  environment), and in SSH login profiles detect inbound SSH via
  `SSH_CONNECTION` / `SSH_CLIENT` / `SSH_TTY` and scrub stale host terminal /
  multiplexer variables unless a multiplexer ancestor process inside the SSH
  session actually owns the current pane.

## 4. Hosting Over Microsoft Dev Tunnels & Client Connection (`dtssh`)

### Host Side
Expose loopback port `22` through an authenticated Microsoft Dev Tunnel:
```powershell
devtunnel create my-windows-box --allow-anonymous:$false
devtunnel port create my-windows-box -p 22
devtunnel host my-windows-box
```

### Client Side (`~/.ssh/config` on Windows or Linux)
Connect through `dtssh` as a `ProxyCommand`:
```sshconfig
Host my-windows-box
    HostName <tunnel-id>
    User <lowercase-domain\user>
    Port 22
    IdentityFile ~/.ssh/id_ed25519
    ProxyCommand dtssh devtunnel connect %h --port %p
```

Key client hygiene rules:
- **Pin the host ED25519 public key in `~/.ssh/known_hosts`**: copy
  `ssh_host_ed25519_key.pub` from the host and record `<tunnel-id> ssh-ed25519 <key>`
  in `~/.ssh/known_hosts` encoded as **UTF-8 without BOM** (a UTF-8 BOM on line 1
  breaks OpenSSH `known_hosts` parsing on the first entry).
- **Non-interactive `PATH` for `devtunnel`**: `ProxyCommand` executes without
  loading interactive shell profiles; ensure `devtunnel` (and `dtssh`) are on
  the system/user non-interactive `PATH` (for example, install or symlink
  `devtunnel` to `/usr/local/bin/devtunnel` on Linux clients), or specify full
  executable paths in `ProxyCommand`.

## 5. End-to-End Verification

Run these checks after starting the scheduled task and `devtunnel host`:

1. **Host listens on loopback only** (run on the Windows host):
   ```powershell
   Get-NetTCPConnection -LocalPort 22 -State Listen |
       Select-Object LocalAddress, LocalPort, OwningProcess
   ```
   Confirm only `127.0.0.1` and `::1` appear (no `0.0.0.0` or `::`).

2. **Key authentication & PowerShell 7 default shell** (run on the client):
   ```bash
   ssh -o BatchMode=yes my-windows-box '$PSVersionTable.PSVersion.ToString()'
   ```
   Confirm key auth succeeds without prompting and prints a `7.x` version.

3. **Password authentication is rejected** (run on the client):
   ```bash
   ssh -o BatchMode=yes -o PubkeyAuthentication=no -o PreferredAuthentications=password my-windows-box
   ```
   Confirm the connection is immediately rejected with `Permission denied (publickey)`.

4. **SFTP subsystem works** (run on the client):
   ```bash
   printf 'pwd\nls\n' | sftp -b - my-windows-box
   ```
   Confirm `sftp-server.exe` connects and lists the user's home directory.

5. **PowerShell remoting subsystem works** (optional, from a PowerShell 7 client):
   ```powershell
   $s = New-PSSession -HostName my-windows-box
   Invoke-Command -Session $s -ScriptBlock { $PSVersionTable.PSVersion.ToString() }
   Remove-PSSession -Session $s
   ```

## 6. Troubleshooting Checklist

| Symptom | Likely Cause & Fix |
|---|---|
| Public key rejected on Entra-joined host despite valid `authorized_keys` | System `sshd` service hit S4U failure, or `AllowUsers` used uppercase characters, or `AuthorizedKeysFile` fell back to `administrators_authorized_keys`. Stop/disable the `SYSTEM` `sshd` service and switch to user-mode `sshd.exe` with lowercase `AllowUsers` and explicit `AuthorizedKeysFile .ssh/authorized_keys`. |
| `sshd.exe -t` complains about unprotected host key | `ssh_host_ed25519_key` inherits `BUILTIN\Users` or `Everyone`. Reset ACLs with `icacls /inheritance:r` granting only `SYSTEM`, `Administrators`, and the owning user. |
| SSH login or `Subsystem powershell` fails to spawn `pwsh.exe` | `DefaultShell` or `Subsystem powershell` points to the Microsoft Store MSIX `WindowsApps\pwsh.exe` alias, which may fail under the host's SSH token context. Install non-MSIX PowerShell 7 at `C:\Program Files\PowerShell\7\pwsh.exe` and update both paths. |
| `ProxyCommand` fails with `devtunnel: command not found` | `devtunnel` is only added in interactive shell profiles. Put it on the non-interactive `PATH` (e.g. `/usr/local/bin/devtunnel` on Linux) or pass its absolute path in `ProxyCommand`. |
| Host key verification fails on first `known_hosts` entry | `~/.ssh/known_hosts` was saved with a UTF-8 BOM (common with Windows PowerShell 5.1 `Set-Content -Encoding UTF8`). Rewrite as BOM-less UTF-8. |
| Incoming SSH session corrupts host multiplexer status bar or OSC notifications | `sshd.exe` was launched from an interactive terminal and leaked `WT_SESSION` / multiplexer variables. Restart via the headless Task Scheduler job and scrub inherited terminal vars in SSH profiles. |
