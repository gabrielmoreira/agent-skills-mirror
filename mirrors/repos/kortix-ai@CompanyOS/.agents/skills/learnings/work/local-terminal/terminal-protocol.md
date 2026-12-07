# Terminal protocol v2

The wire between a terminal client and kortixd, on the existing endpoint
`GET /kortix/pty/<id>/connect` (WebSocket). The constants and types are in
`packages/api-contract/src/terminal.ts`; `@kortix/sdk` holds a copy that a
test keeps equal.

## Rules

1. **Binary frames are terminal bytes. Text frames are JSON control
   messages.** A control message is never typed into the shell and never
   printed.
2. **Every output byte has an absolute offset** in its terminal's stream. The
   first byte a terminal prints is offset `0`. Offsets never restart while the
   terminal lives.
3. **A terminal has an `epoch`**: a random id minted when its shell is
   spawned. A client that resumes with another epoch learns that its shell is
   gone.
4. **The daemon never sends more than `TERMINAL_WINDOW_BYTES` beyond the
   client's last acknowledged offset.** A slow client slows its own stream; it
   never grows a queue in the daemon or the API proxy.

## Connect

```
/kortix/pty/<id>/connect?v=2&client=<window>.<n>&cols=<c>&rows=<r>[&from=<offset>&epoch=<epoch>]
```

| Parameter | Meaning |
|---|---|
| `v=2` | Selects this protocol. Absent: the previous behavior (text frames, 64 KiB replay), unchanged. |
| `client` | `<window>` is a random id for one client window, stable across its reconnects. `<n>` is that window's connection number, starting at `1`. A connection with a higher `n` supersedes the window's older connections: the daemon closes them with `4409 superseded` and ignores their input. |
| `cols`, `rows` | The client's size. The daemon resizes the PTY before it sends `start`. |
| `from`, `epoch` | A resume: the offset of the next byte the client needs, and the epoch it was reading. Both absent: a fresh attach. |

## Daemon to client

The first frame is always `start`. Binary frames after it are the stream,
contiguous from `start.from`.

```jsonc
{ "t": "start",
  "id": "kpty_…",          // the terminal
  "epoch": "…",            // its incarnation
  "from": 1234,            // offset of the first binary byte that follows
  "total": 5678,           // offset one past the last byte the terminal has printed
  "reason": "resume",      // resume | fresh | gap | new
  "modes": { … },          // TerminalModes at offset `from`
  "cols": 120, "rows": 40 }
{ "t": "exit", "code": 0, "signal": null }   // then close 1000 "pty exited (0)"
{ "t": "pong", "n": 7 }
```

| `reason` | When | `from` |
|---|---|---|
| `resume` | `from` and `epoch` match a byte the ring still holds | the requested offset |
| `fresh` | no `from` | on the main screen: the start of a line at most `TERMINAL_FRESH_REPLAY_BYTES` before `total`; on the alternate screen: `total` |
| `gap` | the epoch matches and the requested offset is older than the ring | as `fresh` |
| `new` | the epoch does not match: the shell the client was reading is gone, this is another one | as `fresh` |

After a `fresh`, `gap` or `new` start on the alternate screen the daemon
makes the program repaint (a resize to one row less and back).

The daemon may send `start` again on a live connection (reason `gap`) when a
client falls behind the ring. The client applies it like a first `start`.

A terminal whose shell has exited still answers an attach: `start`, the
bytes the client asked for, `exit`, then close `1000`. `GET` and `POST
/kortix/pty` rows carry the terminal's `epoch`, so a client that created a
terminal can attach with `from=0` and read its output from the first byte.
A command that ends before its client connects loses nothing.

## Client to daemon

```jsonc
// binary frame: input bytes, written to the PTY unchanged
{ "t": "resize", "cols": 120, "rows": 40 }
{ "t": "ack", "offset": 5678 }   // every TERMINAL_ACK_EVERY_BYTES and when output goes quiet
{ "t": "ping", "n": 7 }          // answered with pong; proves the whole path, both proxies included
```

## Modes

`TerminalModes` is the set of terminal modes a program can leave on: mouse
reporting and its encoding, focus reporting, bracketed paste, the alternate
screen, cursor visibility, application cursor keys and keypad, the keyboard
protocol stack, `modifyOtherKeys`. `TerminalModeTracker.observe` advances a
`TerminalModes` over output bytes; `terminalModeDelta(a, b)` gives the bytes
that move a terminal from `a` to `b`. The delta pops the keyboard stack
before it changes the screen, because a terminal keeps one stack per screen.
The mouse modes are one group, as in xterm: setting one clears the others.

- The daemon tracks modes over every byte and reports the modes at `from`.
- The client tracks modes over every byte it writes to the local terminal.
- On `start` the client writes `terminalModeDelta(local, start.modes)`, then
  the stream.
- While it replays (`from` < `total` at `start`), the client strips terminal
  queries from the bytes it writes, so the local terminal does not answer a
  question the program asked earlier.
- When the connection is down for 1 s the client turns mouse and focus
  reporting off locally. It turns them back on from `start.modes`.
- On exit the client writes `terminalModeDelta(local, initial)` and restores
  the cooked terminal, on every exit path.

## Client behavior

| Event | Behavior |
|---|---|
| Socket closes with anything except an `exit` frame, `4409` or `4403` | Reconnect to the same terminal with `from` = the next byte it needs. Backoff 300 ms × attempt, cap 2 s. No attempt limit while the session exists. |
| No frame for 6 s after a `ping` | The connection is dead: close it and reconnect. Ping every 2 s. |
| The process was stopped or the computer slept (a timer fires more than 2 s late) | Drop the connection, discard input that piled up, reconnect at once. |
| Keys typed while down | Held when typed in the first 1 s of the outage, and sent after the resume when the outage lasted under 3 s. Dropped otherwise. |
| The sandbox is stopped | A window that was connected does not wake it. It says so in the title and waits; a key wakes it and is not typed. |
| `exit` frame | Restore the terminal and exit with the shell's code. |
| `start.reason = "new"` | Write the reset delta, print one dim line that the terminal was restarted, continue. |
| Local terminal closes (SIGHUP) | Close the socket. The remote shell keeps running. |

## Constants

| Name | Value |
|---|---|
| `TERMINAL_PROTOCOL_VERSION` | `2` |
| `TERMINAL_RING_BYTES` | 4 MiB |
| `TERMINAL_FRESH_REPLAY_BYTES` | 64 KiB |
| `TERMINAL_WINDOW_BYTES` | 1 MiB |
| `TERMINAL_ACK_EVERY_BYTES` | 128 KiB |
| `TERMINAL_PING_MS` | 2000 |
| `TERMINAL_DEAD_AFTER_MS` | 6000 |
| Close `4409` | superseded by a newer connection of the same window |

## Capability

kortixd lists `terminal.resume` in `GET /kortix/health` `capabilities`. A
client that sent `v=2` and receives a text frame that is not a `start`
message is talking to an older daemon: it treats the stream as the previous
protocol.
