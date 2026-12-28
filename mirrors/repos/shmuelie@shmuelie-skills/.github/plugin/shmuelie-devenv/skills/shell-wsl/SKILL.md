---
name: shell-wsl
description: Shell script bugs, WSL quirks, upgrade scripts, embedded device deployment, and Rust/Cargo
---

When working on projects related to shell scripting and wsl patterns, apply this domain knowledge.

# Shell Scripting & WSL — Domain Knowledge

## Shell Script Bug Patterns

### exit vs return
- `return` only works in **sourced** scripts or functions.
- When a script is **executed** (`./script.sh` or `bash script.sh`), `return` is invalid.
- Use `exit 1` for executable scripts, `return 1` inside functions.
- `return -1` is technically undefined behavior — use `exit 1` or `return 1`.

### Variable Quoting (CRITICAL)
- Always quote variables: `"$var"`, `"$@"`, `"$file"`.
- Unquoted variables cause word splitting on spaces/newlines.
- `$@` → `"$@"` — preserves argument boundaries.
- `rm /path/$var/*` → `rm "/path/$var/"*` — prevents glob expansion of empty var.

### Directory Safety
- Always `mkdir -p` before writing to directories that may not exist.
- `rm dir/*` fails if directory is empty — use `rm -f dir/* 2>/dev/null || true`
  or check first: `[ -d dir ] && find dir -type f -delete`.

### Error Handling
- `set -euo pipefail` at the top of scripts:
  - `-e`: exit on error
  - `-u`: treat unset variables as errors
  - `-o pipefail`: pipe fails if any command fails (not just the last)
- Chain with `&&` when you want dependent commands to stop on failure.
- **`if ! func` silently disables `set -e` inside `func`:** Calling a helper
  function in an `if`, `while`, `||`, or `&&` condition turns off `errexit` for
  the entire function body, so failed `mv`, `mkdir`, or `ln` commands can fall
  through and print success. Check every critical command explicitly inside
  helpers (`mkdir -p "$dir" || return 1`) instead of relying on top-level
  `set -e`.
- **ShellCheck `SC2337` (`grep -q` under `pipefail`):** Piping a command into
  `grep -q` exits the reader early and can trigger `SIGPIPE` (exit 141) on the
  writer under `set -o pipefail`. Capture output once or use `awk` instead.
- **ShellCheck `SC1003` (trailing `\` in single quotes):** When emitting
  ST-terminated escape sequences inside single quotes, use octal `\134`
  (e.g., `printf '\033]9;4;0\033\134'`) instead of a trailing `\\`.

## Upgrade / Update Script Patterns

### git_pull_and_build Helper
```bash
git_pull_and_build() {
    local repo_dir="$1"; shift
    local old_head new_head
    cd "$repo_dir"
    old_head=$(git rev-parse HEAD)
    git pull --ff-only
    new_head=$(git rev-parse HEAD)
    if [ "$old_head" = "$new_head" ]; then
        echo "No changes, skipping rebuild"
        return 0
    fi
    "$@"  # Run build commands passed as remaining args
}
```
- Only rebuilds when `git pull` brings new commits.
- Build commands passed as trailing arguments for flexibility.

### Dependency Ordering
- Build in dependency order: e.g., ncurses → tmux, nano (both depend on ncurses).
- Each section is independent — failures propagate via `set -e`.

### Package Manager Detection
```bash
# Only run if the command exists
command -v snap >/dev/null 2>&1 && snap refresh
command -v npm  >/dev/null 2>&1 && sudo npm update -g
command -v pip3 >/dev/null 2>&1 && pip3 install --user --upgrade <packages>
command -v rustup >/dev/null 2>&1 && rustup update
command -v cargo >/dev/null 2>&1 && cargo install-update --all
```
- Guard each section with `command -v` — silently skipped if not installed.
- `npm update -g` needs `sudo` when global prefix is root-owned (`/usr/local`).

### Quieting Verbose Output (keep errors + status lines)
- Prefer **`apt-get -qq`** over `apt` in scripts — `apt-get` is the stable scripting
  interface and avoids the `WARNING: apt does not have a stable CLI` message; `-qq` silences
  progress while still printing errors to stderr.
- `snap refresh >/dev/null` (and similar) to drop chatty stdout; **don't** redirect stderr —
  you want failures to surface.
- Keep the script's *own* headers/status `echo`s; only suppress the noisy stdout of the tools
  it calls, so a run still reads as a clear progress log.

### Systemd Detection
```bash
# Check for systemd (important for WSL where it may not be PID 1)
if [ -d /run/systemd/system ]; then
    sudo fwupdmgr refresh && sudo fwupdmgr update
fi
```
- `fwupdmgr` needs `sudo` to bypass polkit (unavailable without systemd).
- Snap requires systemd — won't function in WSL without it.

## WSL-Specific Quirks

### Systemd in WSL
- By default, WSL2 does NOT run systemd as PID 1.
- To enable: add to `/etc/wsl.conf`:
  ```ini
  [boot]
  systemd=true
  ```
- Then restart: `wsl --shutdown` from PowerShell.
- Without systemd: snap, polkit, fwupd, and other systemd-dependent tools fail.

### Terminal / Progress Indicators & Hyperlinks (`tmux 3.8a` + Windows Terminal)
- `TERM=xterm-color` is too limited — causes Copilot CLI to skip progress indicators.
- Fix: set `TERM=xterm-256color` in tmux config:
  ```tmux
  set -g default-terminal "xterm-256color"
  ```
- **OSC `9;4` progress bars & OSC `8` clickable hyperlinks over SSH + `tmux 3.8a`:**
  - Inside `tmux`, Copilot CLI ignores `WT_SESSION` and inspects
    `tmux list-clients` (`client_termfeatures`) and `XTVERSION`.
  - Add both capabilities to `~/.tmux.conf`:
    ```tmux
    set -as terminal-features ",xterm*:progressbar"
    set -as terminal-features ",*:hyperlinks"
    ```
  - **`terminal-features` only applies on client attach** — after reloading
    (`tmux source-file ~/.tmux.conf`), detach and reattach, then verify with:
    ```bash
    tmux list-clients -F '#{client_termname} #{client_termfeatures}'
    ```
  - With `mouse on` in `tmux` and mouse capture enabled in TUIs, open OSC 8
    links in Windows Terminal with **`Shift+Ctrl+Click`**.
  - `tmux 3.8a` exposes `pane_pb_progress` for window-tab status indicators;
    clear stale progress states on return to bash with a `PROMPT_COMMAND` hook
    emitting `printf '\033]9;4;0\033\134'`.

### tmux Server and Pane Environment Boundaries
- tmux has a long-lived **server** process and one or more short-lived **clients** attached to it. Starting or attaching a client does not replace the server's baseline environment.
- tmux also maintains a **per-session environment**. New child environments
  combine global and session values, with session values taking precedence.
  The `update-environment` option can refresh selected session values from a
  client on session creation or attachment; do not assume every caller
  variable is automatically forwarded or that the global environment is the
  only source. Consult the installed `tmux(1)` manual for these rules.
- A new window or pane gets its environment when tmux creates that child process. `export FOO=bar` in one pane changes only that pane's shell and its descendants; it does **not** retroactively update sibling panes or unrelated future panes.
- Forward ephemeral values at the pane or window you are creating, not by mutating the whole tmux server. A portable pattern is to put the variable assignment on the child command itself:
  ```bash
  tmux new-window 'TOOLCHAIN_ROOT=/opt/sdk-a exec bash'
  tmux split-window 'DEPLOY_TARGET=test-box exec bash -lc "./deploy.sh"'
  ```
  This keeps the scope on the intended child and makes exit behavior obvious: when that shell exits, the temporary values go with it.
- These examples use fixed trusted literals and assume the referenced deployment
  script exists. They are shell command strings, not an argv-preserving API;
  do not interpolate arbitrary dynamic values without appropriate shell
  serialization and validation. Login/profile scripts may also overwrite a
  passed value, so choose the child startup mode deliberately.
- Avoid `set-environment -g` for one-off values such as SSH agent paths, test flags, or toolchain roots. Global tmux environment changes leak into later panes, later sessions on the same server, and sometimes unrelated attached clients.
- Existing panes keep whatever environment their child shell already has until that child exits. For a different SDK or compiler setup, start a fresh pane or window instead of trying to "switch" an already-running shell in place.
- Some tmux versions ship explicit environment-forwarding flags on session/window/pane creation. Check the `tmux(1)` manual that ships with **your** version before depending on a flag name; if portability matters, keep using inline `VAR=value command` or a small wrapper script.

### APT Troubleshooting
- **Broken repo files**: Check `/etc/apt/sources.list.d/` for wrong URLs
  (e.g., Edge repo pointing at Chrome URL).
- **Legacy keyrings**: `/etc/apt/trusted.gpg` is deprecated — migrate keys to
  `/etc/apt/trusted.gpg.d/` as individual `.gpg` files.
- **Expired signing keys (`NO_PUBKEY`) & temp artifacts**: Refresh rotated
  vendor keyrings under `/etc/apt/keyrings/*.gpg` (for example `githubcli-archive-keyring.gpg`),
  and clean up 0-byte `*.gpg~` backups and `/etc/apt/apt.conf.d/zzzz-temp-*`
  leftovers that cause noisy `apt-get update` warnings.
- **Stale local repos**: Check `/var/cuda-repo-*` and similar — can waste gigabytes.
  Remove the `.list` file and the local repo directory.
- `apt-key` is deprecated — use `signed-by=` in repo definitions.

### Python User Site-Packages & `pipx` Gotchas
- **`~/.local/lib/python3.*/site-packages` shadowing distro packages:**
  Installing user-level Python packages into `~/.local` (for example a newer
  `cryptography` wheel) shadows `/usr/lib/python3/dist-packages`, causing system
  scripts such as `/usr/bin/landscape-sysinfo` (invoked on every new tmux login
  shell via `update-motd`) to emit `CryptographyDeprecationWarning` or break.
  - Fix: migrate user CLI tools to isolated **`uv tool install`** environments
    and remove the conflicting packages from `~/.local/lib/python3.*/site-packages`.
- **`pipx install --force` metadata loop:** Running `pipx install --force`
  records `pip_args: ['--force-reinstall']` permanently in the package metadata
  so every future `pipx upgrade-all` needlessly reinstalls from scratch. Clear
  it with a clean `pipx uninstall <pkg> && pipx install '<pkg>'`.

### Cross-Compilation from WSL
- Rsync sources to WSL native filesystem for better build performance
  (avoid Windows filesystem overhead via `/mnt/c/`).
- Visual Studio remote development presets work with WSL via CMake vendor settings.

## Embedded Device Shell Patterns (mFi/OpenWrt)

### Symlink-Based Config
- DRY principle: shared files (profile, rc.poststart, mqtt.ini) aren't duplicated.
- Device directories contain only symlinks to shared files + device-specific configs.
- `add.sh` bootstraps a new device directory with appropriate symlinks.

### Deployment Pipeline
```bash
# 1. Archive device config
tar czf /tmp/config.tar.gz -C device_dir .
# 2. SCP to device
scp /tmp/config.tar.gz ubnt@device.local:/tmp/
# 3. SSH: stop, deploy, commit, restart
ssh ubnt@device.local 'cd /var/etc/persistent && \\
    /usr/bin/mfi-mqtt-client stop && \\
    tar xzf /tmp/config.tar.gz -C bin/ && \\
    cfgmtd -w -p /etc/ && \\
    /var/etc/persistent/rc.poststart'
```

### One-Connection Deploy (stream tar over SSH)
Collapse the separate `scp` + `ssh` into a **single** SSH connection by piping tar through it —
fewer auth round-trips, no temp file on the device:
```bash
tar -chf - -C "./$host/" ./ | ssh "ubnt@$host.local" \
    'tar -xf - -C /var/etc/persistent/ && \
     pkill -9 mfi-mqtt-client; \
     cfgmtd -w -p /etc/ && /var/etc/persistent/rc.poststart'
```
- `-c` = create, `-h` = **follow symlinks** (dereference the symlinked config into real files),
  `-f -` = write archive to stdout; the remote `tar -xf -` reads it from stdin.
- Everything after the extract runs in the *same* remote shell, so stop/clean/commit/restart
  need no extra connection.

### Version-Aware Updater (compare against GitHub, no marker file)
- Rather than tracking installed version in a marker file, ask the installed tool
  (`mytool --version` → `mytool 1.2.0`) and compare against the latest GitHub release tag.
- Only download when the remote tag is newer. Handle the `<tool> <version>` output and a
  `v`-prefixed tag with the same portable semver parse/compare.
- A portable shell semver comparator (no `sort -V` dependency assumed):
  ```bash
  ver_lt() { # returns 0 if $1 < $2
      [ "$1" = "$2" ] && return 1
      [ "$(printf '%s\n%s\n' "$1" "$2" | sort -t. -k1,1n -k2,2n -k3,3n | head -1)" = "$1" ]
  }
  ```

### Startup System
- `rc.poststart` runs all executable scripts in `rc.poststart.d/` in parallel (`&`).
- Modular: add new services by dropping scripts into the directory.
- Non-executable files are skipped.

## Rust/Cargo Patterns (from WSL-Hello-sudo)
- `clippy -- -D warnings` treats all warnings as errors (strict linting).
- `Cow<str>` → `Cow<'_, str>` — always make elided lifetimes explicit.
- `#[allow(dead_code)]` on enum variant fields that are matched structurally
  but never read directly.
- `Some(code) if code == 0` → `Some(0)` — simplify redundant guards.
- `bindgen` for C FFI bindings generation.

### Cargo.lock Reproducibility (CRITICAL for binaries)
- **Commit `Cargo.lock` for binaries/applications** (not for libraries). An unpinned
  lockfile means every build re-resolves dependencies and picks the newest patch versions,
  causing builds that "used to work" to break when a transitive dependency publishes an
  incompatible patch.
- Example failure: `actix-web 4.13 → cookie 0.16.2` breaks when `time >= 0.3.50` is resolved
  (`Parsable::parse` signature changed), while `simple_logger` requires `time >= 0.3.49` —
  only `time = 0.3.49` satisfied both. A fresh resolve picked 0.3.52 and broke the build.
- **Fixes** (in order of preference):
  1. Commit `Cargo.lock` pinned to a working set (`cargo generate-lockfile` +
     `cargo update -p <crate> --precise <version>`). Remove it from `.gitignore`.
  2. Constrain in `Cargo.toml`: `time = "=0.3.49"` (works without a committed lock).
  3. Drop unused features pulling the problematic crate:
     `actix-web = { default-features = false, features = [...] }` to exclude `cookies`.
- **Docker gotcha**: ensure the Dockerfile `COPY`s the real `Cargo.lock` before
  `cargo build`, otherwise the pin doesn't apply in-image.
- Diagnose transitive deps with `cargo tree -i <crate>`.
