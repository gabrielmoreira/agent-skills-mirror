# Decisions

## 2026-12-05

**D1. The terminal is a passthrough with a byte ring, not an emulator.**
The daemon keeps each terminal's output as bytes with an absolute offset. A
client names the offset it has; the daemon continues from that byte. The
primary client (`kortix sessions shell`, and the TUI's full-screen terminal)
writes those bytes to the person's own terminal unchanged. The TUI side panel
stays an embedded emulator for a quick look.

- Rejected: a larger replay buffer. A replay duplicates history and cannot
  restore modes set before the buffer starts.
- Rejected: a terminal multiplexer in the sandbox. It redraws its own grid, so
  the local scrollback is no longer the program's output.

**D2. The link rides the computer agent's service, not its RPC path.**
`@kortix/agent-tunnel` keeps pairing, the machine credential, the service
lifecycle, the access file and the capability ceiling. The RPC path is
request/response JSON with a 30 s timeout, a per-minute call limit and a
database hop between API replicas, so it cannot carry a byte stream. The
computer agent dials the session through the sandbox WebSocket proxy and
multiplexes streams on that socket. The relay carries only the signal that
names the session to link.

**D3. `kortix local` is the one command in the sandbox for the person's
computer.** The standard tools (`xdg-open`, `xclip`, `wl-copy`, `wl-paste`,
`pbcopy`, `pbpaste`, `notify-send`, `$BROWSER`) are shims over it, so
programs that already call those tools work unchanged.

**D4. Ports come from real listeners.** The daemon reads the sandbox's
listening sockets and pushes changes. The computer binds the same port
number, moves to the next free port when it is taken, and moves back when it
is free.

**D5. Protocol v2 is opt-in per connection.** A client without `v=2` gets
the previous behavior (text frames, full replay), so released web, CLI, TUI
and mobile clients keep working against a new daemon. A v2 client that
meets an old daemon (no `start` frame) falls back to the previous behavior.

**D6. Control messages are WebSocket text frames, terminal bytes are binary
frames.** Resize, acknowledgement, liveness and exit travel beside the byte
stream, never inside it. Nothing the protocol sends is ever typed into the
shell or printed on the screen.

**D7 (2026-12-05). Kortix Computer: any path on your computer works in your
private sessions.** The person's connected computer (the computer agent,
`@kortix/agent-tunnel`) is the backbone. The sandbox shows it at `/computer`
(a FUSE mount the daemon serves) and maps the computer's own paths at their
own place (`/Users`, `/var/folders`, `/private/var/folders` for a Mac; the
home folder for Linux), so a path pasted, dragged or typed works as is.

- The link is on demand: the daemon asks the API (`POST /v1/computer/link`,
  its own session token and a fresh ticket) when something needs the computer
  and when a person attaches a terminal. The API applies the one personal
  resource rule (a private session acting for that person), picks that
  person's online computer, and calls the agent's `computer.link` method on
  the connection it already holds. The agent dials the session through the
  preview proxy with its machine credential; the daemon accepts only its
  current ticket. Same shape as Kortix in Chrome.
- Not a terminal trigger only: the agent in a chat can read a path the person
  pastes, too.
- Clipboard, `open` and notifications go to the computer only in the person's
  own terminal (shims on that terminal's `PATH`, `BROWSER`). The agent's own
  tools keep the sandbox desktop and its browser.
- Files need the computer's `filesystem` switch; clipboard, `open` and
  notifications need its `desktop` switch. No new capability: the server
  rejects an agent that registers more than three.
- The computer answers with its own rules: home read and write, temp folders
  read only, never the keys, logins and production env files, never a write to
  a file that runs code. A refused path says so.
- Link traffic never keeps a sandbox awake, and a link never wakes one.
- Mount from a non-root daemon: the daemon opens `/dev/fuse`; a root helper
  (`sudo` + system `python3`) copies that descriptor with `pidfd_getfd` and
  mounts with it. Proved on a cloud sandbox on 2026-12-05.
- Rejected: a file-based trigger from the terminal client (only the terminal
  would get the computer); the CLI serving the link itself (not the computer
  agent the person controls).
