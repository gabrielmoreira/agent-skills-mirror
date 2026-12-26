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
  reachable on the local network.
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
- **Default login shell (optional, requires elevation once)**: set
  `HKLM:\SOFTWARE\OpenSSH\DefaultShell` (`REG_SZ`) to PowerShell 7
  (`C:\Program Files\PowerShell\7\pwsh.exe`) when PowerShell should be the
  default SSH login shell instead of `cmd.exe`.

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
  the system/user non-interactive `PATH`, or specify full executable paths in
  `ProxyCommand`.

## 5. Troubleshooting Checklist

| Symptom | Likely Cause & Fix |
|---|---|
| Public key rejected on Entra-joined host despite valid `authorized_keys` | System `sshd` service hit S4U failure, or `AllowUsers` used uppercase characters, or `AuthorizedKeysFile` fell back to `administrators_authorized_keys`. Switch to user-mode `sshd.exe` with lowercase `AllowUsers` and explicit `AuthorizedKeysFile .ssh/authorized_keys`. |
| `sshd.exe -t` complains about unprotected host key | `ssh_host_ed25519_key` inherits `BUILTIN\Users` or `Everyone`. Reset ACLs with `icacls /inheritance:r` granting only `SYSTEM`, `Administrators`, and the owning user. |
| `ProxyCommand` fails with `devtunnel: command not found` | `devtunnel` is only added in interactive shell profiles. Add it to the non-interactive user/system `PATH` or pass its absolute path in `ProxyCommand`. |
| Host key verification fails on first `known_hosts` entry | `~/.ssh/known_hosts` was saved with a UTF-8 BOM (common with Windows PowerShell 5.1 `Set-Content -Encoding UTF8`). Rewrite as BOM-less UTF-8. |
| Incoming SSH session corrupts host multiplexer status bar or OSC notifications | `sshd.exe` was launched from an interactive terminal and leaked `WT_SESSION` / multiplexer variables. Restart via the headless Task Scheduler job and scrub inherited terminal vars in SSH profiles. |
