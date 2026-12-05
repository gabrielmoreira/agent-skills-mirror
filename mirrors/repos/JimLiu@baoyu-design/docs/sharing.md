# Sharing an artifact to the web

[中文](sharing.zh-CN.md)

Sharing gives one artifact a link that **anyone with the link** can open in a browser: they see it read-only, with no
Open Artifacts of their own and no account. The artifact stays on your computer; the share service keeps a copy of its
files and serves them at the link until you stop sharing.

This is not the same as [putting artifacts on a site](hosting.md): a site is a server you run, where people sign in,
comment and edit together. A share is one read-only copy at the official share service.

You share from the **Share** button of the artifact's page (and of Desktop), or from the command line. Both use the
same daemon routes, so what you set in one shows in the other.

## From the Share panel

The panel's **Anyone with the link** section, on your own computer's daemon:

1. **Sign in.** The section shows a code and opens the share service in your browser; approve this computer there and
   the panel signs in by itself. Cancel stops waiting; a refused or expired code says so, with Try again.
2. **Share.** The confirmation says how many files and how much will be sent, what is left out, whether viewers may copy
   it (the box), and the service's terms and privacy policy. When the service cannot take it (too large, a type it does
   not show yet, out of quota) it says why and offers no Share button.
3. **Shared.** The link with Copy and Open, when it was last updated, **Update now** when the artifact changed since,
   the **Automatic updates** and **Allow copies** switches, and **Stop sharing** (it asks first). The account row
   names who is signed in, with Sign out and **Manage all shares** (the service's page for them, `<endpoint>/account`).

A failure is said in words, with what to do (sign in again, try again in a few minutes, remove big files). A share the
service took down, or that you stopped from another computer, says so in the panel. The Share button, the home page
and the library page mark an artifact that is shared to the web.

## Before the first share: sign in

```bash
open-artifacts account login            # opens the share service in your browser; approve this computer there
open-artifacts account login --no-browser   # prints the address and the code instead
open-artifacts account status           # who this computer is signed in as (--json for the details)
open-artifacts account logout           # forget the sign-in here and revoke it at the service
```

Signing in is per computer. The token the service gives is kept in `~/.agents/open-artifacts/share-accounts.json`
(mode `0600`); it is never printed, logged or answered by any route. When the service says it is no longer valid
(you revoked the computer in your account), it is forgotten and `account login` asks again.

## Share

```bash
open-artifacts share <id|url>
```

The first time, the command says what will be sent and what is left out, then asks `Share it? [y/N]`:

- **Sent:** the artifact's files as an export carries them. Its uploads (the files in `_blobs/`: images, videos, data
  files) go at the web address the page asks for them by, `_blob/<id>`, with their media type; every other file goes at
  its own path.
- **Left out:** the version history, the comments, the agent's channel (`_agent/`), every dot file (`.artifact.json`,
  `.gitignore`, …), and names the web cannot serve (a reserved folder such as `_share/`, two files that would have one
  address). The command counts and names them.
- The size, against the service's limits; a type the service does not take, or a runtime newer than its viewers, is
  refused before anything is sent.

`--yes` answers for you (the only way to share where there is no terminal to ask at). The upload shows its progress,
and the command ends with the link.

| Option | Means |
| --- | --- |
| `--no-copy` / `--copy` | Whether viewers may copy it into their own Open Artifacts. |
| `--auto on` / `--auto off` | Update the share by itself 30 seconds after you stop changing the artifact, at most once a minute. Off by default. |
| `--update` | Send a new revision now. Only files that changed are uploaded; the service keeps the rest. |
| `--status` | Show the link, when it was last updated, and its settings. For a share the service took down, it asks the service again and says why, and whether it was restored. |
| `--refresh` | Read the share again from the service. |
| `--stop` | Stop sharing: the link stops working at once, and the copy at the service is deleted. |
| `list [--all] [--json]` | Your shares at the service, newest first (`--all` also those you stopped). |

Every update sends the artifact's current title. If a file changes while it is being sent, the update starts again
once; a second change ends it with `conflict`, and you run it again.

With `--auto on`, the daemon watches the folder and sends one update at a time. It skips an update when nothing that
is shared changed, starts at most one update a minute for each artifact however often it changes, waits longer after
each failure (up to 30 minutes), and stops trying on a failure that waiting will not fix (signed out, the share stopped
at the service, too large, out of quota): `share <id> --status` says why. When the service says there were too many
updates (`rate_limited`), the next try waits at least as long as its `retry-after`; this shows in `--status` and the
Share panel, with when the next try is, only when it happens several times in a row (a manual Update now shows it at
once). When the daemon starts again, a share whose files changed while it was off is updated.

### When the share service takes a share down

The share service can take a link down (for example after a report). The Share panel and `share <id> --status` say
so, with the reason the service gives, and this computer remembers it across restarts until you share the artifact
again. If the service later restores the share, sharing the artifact again (`open-artifacts share <id>`, or Share in
the panel) sends its files to the same share, and the same link works again. Otherwise sharing it again makes a new
link. A share stopped elsewhere (at the service's site or from another computer) always gets a new link.

## Settings

| Key | Default | Means |
| --- | --- | --- |
| `share.endpoint` | `https://open-artifacts.ai` | The share service. An `https` address; plain `http` only for this computer (`localhost`, `127.0.0.1`). |
| `share.enabled` | `true` | `false` turns sharing to the web off on this computer: nothing new is shared or updated, the Share panel no longer offers it, and links already shared keep working. You can still stop them (`share <id> --stop`, or Stop in the panel), see them (`share list`) and read them again (`--refresh`). |

```bash
open-artifacts config set share.enabled false
open-artifacts config set share.endpoint https://share.example.com
```

## Deleting a shared artifact

Deleting moves the artifact to the trash and keeps its folder, so it can be restored; its link keeps working. The
delete confirmation, the undo bar and the agent's answer say so. To take the link down, stop sharing first, or stop it
later at the share service's site (Manage all shares). Restoring the artifact picks its share up again.

## Only you share

Sharing to the web publishes the artifact, so only you decide it. Inside an agent's session, `account login` and
`share` (to share, update, stop, or change a setting) are refused; `share --status`, `--refresh` and `share list`
work. The agent tools have no way to share. The daemon refuses the same routes from an agent and from another web
page, and writes each share, update, stop, settings change, sign-in and sign-out to its log.

## For agents

- You cannot share an artifact to the web, and must not try (no tool does it; the CLI refuses in your session).
- When the person wants a web link, tell them to use **Share → Anyone with the link** on the artifact's page, or to run
  `open-artifacts share <id>` in their own terminal (`open-artifacts account login` first if they have not signed in).
- Deleting a shared artifact does not take its link down: the delete answer says so (`web_share`). Tell the person; only
  they can stop it.
- You may read the state: `open-artifacts share <id> --status --json`.
