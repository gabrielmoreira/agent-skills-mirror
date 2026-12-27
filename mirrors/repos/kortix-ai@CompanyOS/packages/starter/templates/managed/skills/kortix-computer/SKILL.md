---
name: kortix-computer
description: "Load to act on or connect a user’s computer, access their local files, or distinguish what “my desktop” means."
---

<skill name="kortix-computer">

<which-desktop>
Load `kortix-drives` for file destinations, persistence and mount access.
A file the user keeps follows that routing, not the computer connector.
A program is different:

- “My laptop”, “my Mac”, or an explicit local path means their computer.
- “Install it on my desktop”: list `computer` accounts first. With an online
  computer, ask once whether they mean it or the session's Desktop panel.
- No connected computer: install on the session desktop, open on display `:1`
  (`/MACHINE.md`), and say it is in the Desktop panel, not on their machine;
  offer to connect their computer.

Software for their computer must match its platform (`status` → platform).
A Linux package on your session desktop is not on their computer, and an
installer file in `~/Desktop` is not installed anywhere.
</which-desktop>

<paths>
**Paths on the person's computer.** In a private session of a person whose
computer is connected, their own paths work in this sandbox as they are:
`/Users/…` on a Mac, their home folder on Linux, and every path under
`/computer/…` (`/computer/Users/ada/notes.md` is their `/Users/ada/notes.md`).
A path they paste, type or drag into the terminal or the chat reads and
writes their real file. Use normal shell and fs tools on it; no connector
call is needed.

1. Check once before you rely on it: `kortixd local status` (`--json` for the
   fields). Exit `0`: linked; it prints the computer and what it allows.
   Exit `69`: no computer now; it prints the reason.
2. The link opens on demand when a path is used. Never retry in a loop. When
   the status names a reason, tell the person its fix in one sentence:
   - `not_private`: only their private sessions reach their computer; this
     session is shared or a trigger started it.
   - `no_computer`: connect the computer (below), then ask again.
   - `computer_offline`: wake the computer or open Kortix on it.
   - `agent_outdated`: update the Kortix app on the computer.
   - `access_off`: turn access back on in Kortix (Settings → My computer).
   - `no_file_access`: turn on Files for the computer (Settings → My
     computer).
3. Never read keys, logins or env files (`~/.ssh`, `~/.aws`, keychains,
   `.env*`), even when the person gives the path. The computer refuses them
   too, and a refused path says so.
4. Writes change the person's real files. Confirm before you overwrite or
   delete one. The computer refuses writes to files that run code.

The person's own terminal in the session (`kortix sessions shell`) also sends
the clipboard, `open <url>` and (not to a Mac) notifications to their computer
when its Screen & keyboard switch is on. Your own tools keep this sandbox's desktop
and browser.
</paths>

<overview>
A member connects their own computer to Kortix (the desktop app, or
`kortix computer connect`). Each connected computer is one
**account** of the workspace's **`computer`** connector — exactly like one Gmail
mailbox is one account of the Gmail connector. You reach it with the normal
connector path (`kortix connectors accounts` → `show` → `call`); there is no
token and no tunnel client in the sandbox. The live connection is the
credential, resolved server-side.

- A **private** computer (the default) follows its owner: it is an account in
  every workspace they belong to, reachable only in their own private sessions.
- A **shared** computer (shared with the workspace) is reachable by everyone in
  the workspace, including unattended runs (triggers, schedules, Slack).
- The owner decides **on the computer** who may use it: *Ask each time* (a
  prompt on their screen, allowed for up to 24 hours; the default for a
  computer connected in the desktop app), *Always allowed* (the default for a
  computer connected with the CLI alone, which has no app to show a prompt),
  or *Off*. You cannot change this from the sandbox.

Tools on the `computer` connector:

- `status` — **call it first.** The selected computer's name, `online`,
  platform, capabilities, `home_dir`, `allowed_paths`, and `access`
  (`{ mode, granted_until }`: `ask`, `always`, or `off`; `null` on older
  agents). File tools only work inside `allowed_paths` (by default the user's
  home folder); start there, never at `/` or `/Users`. With `mode: 'off'`, stop
  and tell the human. With `mode: 'ask'` and no current `granted_until`, your
  first call shows them a prompt; say so before you make it.
- **filesystem** — `fs.read` / `fs.write` / `fs.list` / `fs.stat` / `fs.delete`
- **shell** — `shell.exec` (stdout / stderr / exitCode)
- **desktop** — `desktop.cua.list_windows` / `get_window_state` (one
  window's screenshot plus its elements) / `get_desktop_state` (the whole
  screen) / `click` / `double_click` / `right_click` / `type_text` /
  `press_key` / `hotkey` / `scroll` / `drag` / `set_value` / `launch_app` /
  `list_apps` / `get_screen_size` / `health_report`, plus `desktop.cua.call`
  for any other driver tool (`desktop.cua.list_tools` lists them)

**This is for a connected, external computer — not this sandbox.**
</overview>

<usage>
**1. List the computers you can reach.** Each account label is a machine name.

```sh
kortix connectors accounts computer
```

The slug is `computer` in most workspaces. An older workspace may use another
slug for its computer connector; `kortix connectors ls` shows it.

If there is no account, no computer is connected yet. This sandbox cannot see
the user's disk, so never guess at a local path or pretend to read it. Say so
in one line and tell the human how to connect it:

- **In the Kortix desktop app:** Settings → My computer → **"Connect this
  computer"**. One click; the "Your computer" dialog then asks macOS for the
  permissions it needs (Desktop, Documents and Downloads first).
- **In the browser:** Settings → My computer, then install the desktop app or
  copy the command it shows and run it on that computer.
- **In a terminal on that computer:** `kortix computer connect`.
- **In a private session:** the computer button in the session header opens
  the same "Connect your computer" dialog.

Then ask them to tell you when it is connected, and continue from step 2.
There is no feature flag to turn on, and nothing to set up per workspace. For a
single file, uploading it into the chat is the faster path; offer both.

**2. Check the machine before real work.** Read `online` and `access`.

```sh
kortix connectors call computer status '{}' --account "Studio Mac"
```

**3. Call a tool on the machine you mean.** Pass `--account "<name>"` (or
`me` for your own default). With one reachable computer you may omit it.

```sh
kortix connectors call computer fs.read '{"path":"/Users/me/notes.md"}' --account "Studio Mac"
kortix connectors call computer shell.exec '{"command":"git","args":["status"],"cwd":"/Users/me/proj"}' --account "Studio Mac"
```

`kortix connectors show computer.<action>` prints a tool's input schema.

**4. Drive an app: find it, look at it, act on an element, look again.**
Desktop tools act on one app (`pid`) and window (`window_id`), in the
background, without taking over the screen.

```sh
kortix connectors call computer desktop.cua.list_windows '{"on_screen_only":true}' --account "Studio Mac"
# → pick the window: its pid and window_id
kortix connectors call computer desktop.cua.get_window_state '{"pid":4242,"window_id":17}' --account "Studio Mac"
# → screenshot + elements, each with an element_token
kortix connectors call computer desktop.cua.click '{"pid":4242,"element_token":"<token>"}' --account "Studio Mac"
kortix connectors call computer desktop.cua.type_text '{"pid":4242,"text":"hello"}' --account "Studio Mac"
kortix connectors call computer desktop.cua.hotkey '{"pid":4242,"keys":["cmd","s"]}' --account "Studio Mac"
```

Prefer `element_token` over pixel `x`/`y`. A key, chord, or text without a
`pid` goes to the frontmost app only with `"scope":"desktop"`. Check the
result with `get_window_state` again: a keystroke is never verified by the
driver itself. When desktop calls fail for no clear reason, call
`desktop.cua.health_report` and report its failing checks.
</usage>

<errors>
Treat these as real outcomes; do not retry blind:

- `account_required` — several computers are reachable and none was named or
  pinned. Ask which one, then pass `--account`.
- `account_not_found` — `--account` (or a legacy `computer` argument) names no
  reachable computer. Use a label from `kortix connectors accounts computer`.
- `computer_access_pending` — the owner has not answered the access prompt on
  their computer yet. Tell them: **"Allow Kortix on your computer (the prompt
  on your screen), then tell me to continue."** Retry once, after they confirm.
  Never loop-retry.
- `computer_access_denied` — the owner chose Deny. Do not retry; the prompt is
  held back for 10 minutes. Ask them to allow it from the Kortix menu-bar icon
  or Settings → My computer, then continue when they say so.
- `computer_access_off` — the owner turned access off on the computer. Tell
  them; only they can turn it back on (Settings → My computer → Access in
  Kortix, or `kortix computer access ask` on that computer). Do not retry.
- `computer_offline` — the machine is paired but not connected. Ask the human
  to wake it or resume access in the Kortix desktop app.
- `computer_unpaired` — the account's machine was disconnected. The human must
  connect the computer again.
- `computer_capability_not_approved` — the human approved this computer
  without that capability (filesystem, shell, or desktop). They must connect
  the computer again and select it.
- `computer_desktop_permission_missing` — macOS has not given Kortix
  Accessibility or Screen Recording on that computer, so it cannot see or
  use apps. Tell the human: **"Open the Kortix app → Your computer → Allow
  all."** Retry once after they confirm; Kortix applies a new grant within
  30 seconds.
- `Not allowed on this computer: …` — the call is outside the computer's
  approved scope (for example a path outside `allowed_paths`). Change the
  call; do not ask for re-pairing.
- `connector_not_connected` — no computer is reachable from this session.
  None is connected, or every connected computer is private to someone else
  (an unattended run reaches only computers shared with the workspace). With
  `--account`, the error lists `available_accounts`. Say so; do not look for
  another way in.
- `denied` — a connector policy or a grant blocks this call. Report the
  reason; do not retry.
- A call that needs approval waits for a human under the connector's policy.
  Tell them what you are doing and why.
</errors>

<rules>
- Use the `computer` connector. Never hand-roll a tunnel client or look for a
  tunnel token. There is none in the sandbox by design.
- Every error above is an answer, not a glitch. Never retry a computer call in
  a loop, and never wait-and-retry an access error on your own.
- Pick the machine deliberately. With more than one computer, name it with
  `--account`, and report which one ran (the result's `account` field).
- The computer's local config (allowed paths, blocked commands) is the hard
  ceiling. A refusal from it is final; tell the human what was blocked.
- Be careful with `fs.write`, `fs.delete`, `shell.exec`, and desktop control:
  they act on someone's real machine. Confirm intent for anything
  irreversible.
- For this sandbox's own files, use normal shell/fs, not the `computer`
  connector.
</rules>

</skill>
