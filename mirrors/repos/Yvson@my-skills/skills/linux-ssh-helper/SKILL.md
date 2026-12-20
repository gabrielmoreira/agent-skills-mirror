---
name: linux-ssh-helper
description: Set up and troubleshoot SSH (key generation, ssh-copy-id, config file, tunnels/port forwarding, permissions, common errors). Use when the user asks "set up SSH keys", "connect to server", "SSH tunnel", "permission denied (publickey)", or needs ~/.ssh/config entries.
metadata:
  namespace: linux
  topic: ssh-helper
---

# Linux SSH Helper

Keys, config, tunnels, and the permission errors that block them all. Output **only** the Markdown with exact commands/config.

## Format

```markdown
## Task: <connect/keys/tunnel/debug>

**Generate + install key**
```bash
ssh-keygen -t ed25519 -C "<user>@<host>"     # modern default; rsa -b 4096 for legacy
ssh-copy-id <user>@<host>                    # installs pubkey (password auth once)
ssh-add ~/.ssh/id_ed25519                    # load into agent
```

**Config (`~/.ssh/config`, mode 600)**
```
Host <alias>
    HostName <host>
    User <user>
    IdentityFile ~/.ssh/id_ed25519
    Port <port>
```

**Permissions (SSH is strict)**
```bash
chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519 ~/.ssh/config
chmod 644 ~/.ssh/authorized_keys            # server side
```

**Tunnels**
```bash
ssh -L <local>:<remote-host>:<remote-port> <user>@<jump>   # local forward
ssh -D <port> <user>@<jump>                                # SOCKS proxy
ssh -J <jump> <user>@<target>                              # jump host
```

**Debug:** `ssh -vvv <host>` — <last lines to check: identity offered, auth methods>
**Verify:** `ssh <alias> 'whoami && hostname'` — <expected output>
```

## Rules

- **Ed25519 by default**, RSA-4096 only for legacy compatibility — state the trade-off in one line.
- **Permissions are the #1 failure:** `~/.ssh` 700, private keys/config 600, `authorized_keys` 644. Always include the chmod block.
- **Never print private keys** or suggest sharing them; `ssh-copy-id` installs only the public key.
- **Config over long commands:** reusable hosts go in `~/.ssh/config` with aliases; tunnels documented with the exact `-L`/`-D`/`-J` form and what each port means.
- **Debug with `-vvv`** and name the lines to look for (offered identities, `Authentications that can continue`, server `Permission denied`).
- **Server-side hardening pointers** (disable password auth, `PermitRootLogin`) only as one-line notes — full hardening belongs to `linux-security-hardening`.
- Exact commands/config with verification. No invented hosts, users, or ports — `<TODO>` placeholders.
