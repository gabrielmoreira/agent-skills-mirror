# Connecting your computers and agents to a site

[中文](connecting-agents.zh-CN.md)

For a second browser on your private network, [open the original library over HTTPS](settings.md#open-your-library-over-https). This works without a site and keeps the local agent connection on loopback.

**At the end** your computer's Open Artifacts is connected to a site, artifacts you publish have a web address that
works when your computer is off, and (if you want) every new artifact is published by itself. Agents that cannot run
Open Artifacts locally can use the site over remote MCP.

**Before you start** you need a running site ([hosting.md](hosting.md)), an account on it (the owner key, or a sign-in
someone set up for you), and Open Artifacts installed in your agent app (see the main [README](../README.md)).

> **If you are an agent doing this for someone**
>
> - Ask, never guess: which site and what to name it; whether new artifacts should be published by themselves; whether
>   a dashboard's data may go to the site (its query results become visible to everyone who can open it).
> - The person approves this computer and remote MCP clients on the site. A local agent needs
>   [Full access](settings.md#agent-permissions) and an explicit request to turn on automatic publishing, choose
>   the default site or send a dashboard's live data with `share --data`.
> - Never print a secret: Link tokens (`oa_rt_…`) and OAuth tokens. A token goes in `preset.json` with mode 600; say
>   the path.
> - Check each step before the next. After two failures of the same step, stop and report.

**The words.** "Connect a site" is `remote add` in the CLI: a **remote** is a site this computer is connected to, by a
short name you choose (`work`, `home`). The connection is called the **Link** in the code and logs. Your computer's
Open Artifacts is the **daemon**.

**Sites.** A site you connect is one of the **sites** an artifact can be shared to ([Sharing](sharing.md#sites)): the
same list holds this network, the official share service and the sites you add. The newer spellings of what this guide
runs are `open-artifacts site add <url> --name <name>` for `remote add <name> <url>`, `site list | status | remove |
default` for `remote list | status | remove | default`, `share <id> --site <name> --sync live` for `publish <id>`,
`share <id> --stop --site <name>` for `unpublish <id>`, and `config set sharing.autoShare auto|manual` for `remote auto
on|off`. Both spellings work and do the same; a site added with either is in `remote list` and in `site list`. The steps
below use the older ones, whose output was run.

**The command.** `open-artifacts` below is the CLI that comes with every plugin and the skill. How to run it depends
on where you are:

| Where | Run | Checked |
| --- | --- | --- |
| A computer with an agent app that has the Open Artifacts plugin or skill | `node <skill folder>/scripts/open-artifacts.mjs`, where `<skill folder>` is the installed `open-artifacts` skill (for example `codex/skills/open-artifacts` inside the extracted `open-artifacts-codex/` folder) | Run (from a checkout, below) |
| A clone of this repository | `node skills/open-artifacts/scripts/open-artifacts.mjs`. It runs `skills/open-artifacts/vendor/`; `npm run build` does **not** rebuild that folder, so run `node scripts/build-skill.mjs` after pulling (without `vendor/` it runs the daemon from source) | Run |
| Anywhere with Node 22.18 or later | `npm install -g @openartifactsai/cli`, then `open-artifacts` | Not run (the package is on npm: `npm view @openartifactsai/cli bin` answers `{ 'open-artifacts': 'scripts/open-artifacts.mjs' }`) |

An alias saves typing: `alias open-artifacts='node /path/to/skills/open-artifacts/scripts/open-artifacts.mjs'`.

**A computer's Open Artifacts lives in one folder**, `OPEN_ARTIFACTS_HOME` (default `~/.agents/open-artifacts`): its
settings, sites, artifacts it knows and its log, `<OPEN_ARTIFACTS_HOME>/logs/daemon.log`. Any `open-artifacts` command
starts the daemon when none runs for that folder, on the port in its `settings.json` (`serverPort`, default 4800, the
next free one when taken). The log has `daemon <version> listening at …` when the daemon starts and
`daemon <version> stopped (<why>)` when it stops by itself: `SIGTERM` (which `open-artifacts daemon stop` sends),
`SIGINT`, `SIGHUP`, `idle`, or `leaving for runtime <version>`. A log that ends without that line belongs to a daemon
that was killed. `open-artifacts daemon status` shows the daemon of that folder: `running`, and `answering: false` when it
runs but does not answer in time (it is busy, or held). `daemon stop` leaves such a daemon running and says so with its
process id. To try a site **without touching your own Open Artifacts**, give the trial a folder and a
port of its own, before the first command:

```bash
export OPEN_ARTIFACTS_HOME=/tmp/oa-try
mkdir -p $OPEN_ARTIFACTS_HOME
echo '{"serverPort": 4978}' > $OPEN_ARTIFACTS_HOME/settings.json
```

(`OPEN_ARTIFACTS_PORT=4978` does the same for one shell.) Or start the daemon yourself and leave it running in its own
terminal:

```bash
open-artifacts daemon run --port 4978
```

**Expect:** `open-artifacts daemon at http://127.0.0.1:4978`

> **Warning.** With a new `OPEN_ARTIFACTS_HOME` and no port of its own, the first command starts a second daemon on
> 4800, the port your own daemon uses: if yours is stopped at that moment, the trial takes the port and your agent
> apps' next daemon starts on 4801, so the page addresses they gave out before stop working.

**What was run.** The CLI steps below, but for those about local copies (`sync`, `pull`), were run while writing this
guide against a site on the same computer (`http://127.0.0.1:4977`, artifacts on `127-0-0-1.nip.io`), with a separate
`OPEN_ARTIFACTS_HOME` and port 4978 as above; the **Expect:** lines are copied from that run, with the site's address written as
`https://artifacts.example.com`. Per-app notes come from `plugins/README.md`, which says for each app how it was
checked. Remote MCP was run with curl standing in for a client.

## Connect a computer to a site

### 1. Add the site

```bash
open-artifacts remote add work https://artifacts.example.com
```

**Expect** (the browser opens on the approval page):

```
Opened https://artifacts.example.com/link/device?user_code=HRHX-MHGN in your browser: check that it shows the code HRHX-MHGN, then approve.
Waiting for the approval...
```

The command waits until the code is approved, denied or expires (a few minutes). On a computer without a browser (a
server, a session over SSH), or to approve on another device, add `--no-browser`:

```bash
open-artifacts remote add work https://artifacts.example.com --no-browser
```

**Expect:**

```
Open https://artifacts.example.com/link/device?user_code=GXKR-DLVC in a browser where you are signed in to the site, check that it shows the code GXKR-DLVC, then approve.
Waiting for the approval...
```

The same line is printed when the browser could not be opened.

### 2. Approve it (the person)

The page says, with your own code:

> **Link a computer** — Open Artifacts daemon asks to be linked to your account. It says it is open-artifacts 0.16.1.
> Code: HRHX-MHGN. You are signed in as Owner. Once linked, it can publish artifacts to this site and read and change
> the artifacts you own here, and it hears comments and requests sent to your agent. Only approve a code you started
> yourself. It can also change who may open the artifacts you own here: share them with people, turn their links on or
> off, and make them public where this site allows it.

Check the code matches, then **Approve**. The terminal then prints:

```
Linked work (https://artifacts.example.com) as Owner.
```

(`Owner` is the owner-key account's name; other accounts show their name or email.)

**What the computer may do once linked.** It publishes, syncs and unpublishes the artifacts you own on the site, and
hears your agent's comments and requests. It tells the site which agent has each of them and whether it is listening
(the agent's name, no session's id or title). When you ask your agent something from an artifact's page on the site, the
answer goes to the site too, and shows under your question in the Ask pane there: to you alone, for seven days. When the
agent is not listening, the artifact's page on the site gives you, the owner, a
button that opens the agent's session or a new one in its app on this computer, where you send the message yourself; set
`OPEN_ARTIFACTS_APP_LINKS=off` for the daemon to offer none. It may also read and change the sharing of those artifacts (who they are
shared with, the general access, the role links and their guests, the export and ask-the-agent settings), so the Share
panel on your computer manages a published artifact without opening the site. That goes through the site's own rules:
its limits (`OA_LINK_MAX_ROLE`, `OA_PUBLIC_ACCESS`), its plugins' `share.change` guard, and its audit log, which names
the computer. It never manages an artifact someone else owns, even one shared with you. A computer linked before a site
offered this keeps working for everything else, but it may not change sharing until it is connected to the site again
and you approve it once more (the site answers it `scope_missing`). A token made in advance (`link-token`, below) does
not carry it either.

An individual artifact's first publish from a linked computer with the `share` scope uses the person's
[default folder](library.md#folders-on-a-site) and inherits its sharing. Sending a folder or replacing an existing
artifact skips this step. Older clients that omit `useDefaultFolder=1` keep the top-level behavior.

When updating a sign-in group's role through `link.share` or `link.folder.share`, keep the full member id returned
by the site, including the provider id (for example, `group:plugin:teams:design` or `group:oidc:corp:design`).
The group name can contain colons, slashes or Unicode text. The picker for your own groups is available on the site.
Linked computers receive the grants, without a list of other groups you belong to.

The panel can show inherited access without granting control of the parent folder. A live sync may be
private. When sharing by link for the first time, the computer requests just the selected role (viewer by
default). Check higher roles separately before sending an invitation.

**Without a browser at all (tests only).** The approval is an ordinary form post, so a script that holds a session
cookie of the person can approve the code. This is how the run for this guide approved it, with the owner key the
site printed at start-up; it is for testing a site you run yourself, never for approving on someone's behalf:

```bash
# Test only: sign in with the owner key (kept in a cookie file), then approve the code.
curl -s -o /dev/null -c jar -H 'Origin: https://artifacts.example.com' \
  --data-urlencode "key=$OWNER_KEY" https://artifacts.example.com/auth/owner-key
curl -s -b jar -H 'Origin: https://artifacts.example.com' \
  --data 'user_code=GXKR-DLVC&decision=approve' https://artifacts.example.com/link/device
```

The second answers 200 with a page saying "Open Artifacts daemon is linked."; the waiting `remote add` then prints
`Linked work (…) as Owner.` (`decision=deny` refuses the code.) The `Origin` header may be left out (a client without a
browser's `Sec-Fetch-Site` is judged by it); one naming another origin is refused with 403 `Cross-site requests may
not change anything here.`

**Check:**

```bash
open-artifacts remote status
```

**Expect:**

```
work (https://artifacts.example.com): signed in as Owner, connected
  nothing published
```

**If it fails:**

- `a host must use https (http only on this computer or a private network: …)`: the address is `http://` on a public
  name. Use https. On a network you trust, `--insecure-http` allows it.
- For a `nip.io` address it prints `Warning: … uses plain http …` and continues; that is expected on a LAN.
- The code expired: run `remote add` again and approve within a few minutes.

The same can be done in the Share panel of any artifact: **Publish to the web > Connect a site…**.

The sign-in is kept in `<OPEN_ARTIFACTS_HOME>/remotes.json` (mode 600). The daemon writes what it does with sites to
`<OPEN_ARTIFACTS_HOME>/logs/daemon.log`; after the steps above it has:

```
audit: connecting the site work (https://artifacts.example.com), asked by the open-artifacts command line, route remotes.add
link: signed in to work (https://artifacts.example.com) as Owner
```

When a site admin [ends your sessions](hosting.md#member-sessions) or a plugin calls
[`endSessions`](plugins.md#when-someone-leaves-your-directory), the site revokes the tokens for your linked
computers and MCP clients. To use them again, sign in and reconnect them.

**Remove a site:**

```bash
open-artifacts remote remove work
```

**Expect:** `Removed the site work: this computer no longer publishes or syncs there.` (`--json` prints the same as
JSON.) If that site was where new artifacts were published by themselves, the next line says publishing by itself is
now off:

```
Automatic publishing went to that site, so it is now off: new artifacts stay on this computer until you publish them. After connecting a site, turn it back on with open-artifacts remote auto on.
```

A site that still has published artifacts is refused, with status 1:

```
open-artifacts: 1 artifact is published to work: art_0mwrwt1jtf8c269e185698c2e.
  Unpublish it first (open-artifacts unpublish <id>), or pass --force to keep it local only.
```

A computer signed in to a site also installs the types published there by their page's address:
`open-artifacts types install https://artifacts.example.com/t/<id>` fetches the package through that remote, as you, and
`types update <id>` reads it from there again. Without a remote of that exact address it is fetched from the site's
public address, which only a `link` type on a site with public access answers
([A type's page on a site](custom-types.md#a-types-page-on-a-site)).

## Publish an artifact

### Your first artifact: a folder

`publish` takes a folder that holds an artifact of a known type (its `.artifact.json`, or a type's own files such as a
whiteboard's `db/board/meta.json`), whether this computer knows it yet or not. A new one is added first, then
published, and the CLI says so on an extra line:

```bash
open-artifacts publish ./team-board
```

**Expect:**

```
Added /path/to/team-board as open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e (whiteboard, "Whiteboard element test").
Published to work: https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
A copy stays on this computer, at http://127.0.0.1:4978/a/art_0mwrwt1jtf8c269e185698c2e: go on working there. It syncs by itself, or with open-artifacts sync art_0mwrwt1jtf8c269e185698c2e.
```

The last line is left out for an artifact that is edited on the site
([below](#edit-it-on-the-site-live)), as docs and sheets are on a site that needs an update for their copies.

The title is the one the content declares (a document's or board's name), else the folder's name, and the site keeps
it in step with the content. A folder whose type cannot be told is refused with `No artifact in <folder>.` and a fix
that names the `adopt` call with a `type_url`.

An artifact this computer already has is published by its id: `open-artifacts publish art_0mwrnigw79b6e26beae1fac85`
answers `Published to work: https://artifacts.example.com/a/art_0mwrnigw79b6e26beae1fac85`. `--remote <name>` picks a
site other than the default. In the Share panel: **Publish to the web > Publish**. An agent needs a grant for that site or
[sharing or full access](settings.md#agent-permissions).

**Check:** `open-artifacts remote status` lists it:

```
work (https://artifacts.example.com): signed in as Owner, connected
  art_0mwrwt1jtf8c269e185698c2e  "Whiteboard element test"  https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
    in sync (2026-11-22T14:05:36.037Z)
```

and `daemon.log` has `link: published art_0mwrwt1jtf8c269e185698c2e to work (https://artifacts.example.com/a/…)`.

### The copy on your computer

Publishing puts the artifact on the site and leaves a whole **local copy** of it on your computer: its files, comments,
data and version history. You and your agent go on working in that copy, with no connection to the site. From time to
time the copy **syncs**: what changed on your computer goes to the site, what others changed there comes back, and
changes to the same artifact are joined.

- **Two addresses.** `/a/<id>` on your computer opens your copy. The site's address (`https://…/a/<id>`) is the one to
  give other people. An agent's results have the first as `view_url` and the second as `cloud.view_url`.
- **Comments and requests** made on the site reach your agent with the next sync, and what it answers in the Ask pane is
  on the site after the one that follows. A comment you write in your copy is on the site after the next one.
- **Docs and Sheets** are copies like the others, and an open page shows what a sync brought without a reload. The site
  has to take them: on one that needs an update they are edited on the site
  ([Edit it on the site](#edit-it-on-the-site-live)). When it is updated later, they stay there until you choose
  otherwise. So does an artifact that was published before this computer kept local copies, and what a computer
  [signed in with a token](#set-computers-up-in-advance) publishes.
- **Version history** goes with the copy, but a doc's tabs have one on each side: a sync adds a version with what it
  brought.
- **Snapshots and exports** by the agent run on your computer, from the copy.
- **Sharing needs the site.** Who may open the artifact is decided there. The Share panel on your computer reads and
  changes it through the site, and so works only while the site answers.
- A copy nobody changes costs the site no requests.

### When it syncs

By itself, unless you turn that off:

- when you open the artifact, or your agent starts to work on it: the daemon asks the site what is new, at most once in
  15 seconds for each site (opened sooner than that, the site is asked when the time is over);
- when your agent's turn ends, when you close the artifact's last page, or two minutes after the last change, whichever
  comes first;
- when the daemon starts, for changes that were not sent yet;
- every so many minutes, if you say so: `open-artifacts config set sharing.syncEvery 30` (5 to 1440; 0, the default, is
  off). Use it when others often write to your agent on the site and you rarely open the artifacts here.

With `open-artifacts config set sharing.sync manual` nothing syncs until you ask for it, in the Share panel or with:

```bash
open-artifacts sync
```

This syncs every local copy and prints a line for each that had something to send or receive, then how many were up to
date:

```
art_0mwrwt1jtf8c269e185698c2e "Team board": Sent 1 file to work.
3 other local copies are up to date.
```

`open-artifacts sync <id>` syncs one, and `--json` prints all of it as JSON. Ask your agent to sync and it does the
same (`Artifact {action: "sync", url}`).

A sync goes through whole or not at all: nobody on the site sees half of it. When the site does not answer, the changes
stay in your copy and the daemon tries again, first after 30 seconds and at last every 30 minutes. When the site answers
that it cannot take a doc or a sheet (its owner locked it there, it is too large for the site, or the site went back to
a version that takes none), the copy says why, keeps your changes, and tries again when you change something or ask, and
every 30 minutes. `open-artifacts remote status` says how each artifact stands: `in sync`, `2 changes waiting for the next sync`, `sync failed (…): …`, or
that it waits for a choice. `daemon.log` has the details.

If the daemon cannot replace a file in the folder (`EPERM`, `EACCES`), it keeps the original and tries again later.
Check that the app may write that file, then run `open-artifacts sync <id>`.

### When both sides changed the same thing

Changes to different files, slides, elements or fields are joined. So are the words of a doc, also when both sides wrote
in the same paragraph (but not when both put other words in the place of the same ones), and the cells, rows and formats
of a workbook. One slide, artboard, page or preview that both sides changed is joined too when the changes are in
different elements, words or styles and it is certain what belongs where; else the whole slide or file is asked about. The
more both sides changed in it, the likelier that is: with a change or two on each side most are joined, after a dozen on
each few are. When you and someone on the site changed the same
thing in different ways, or one deleted what the other changed, the sync stops and asks. Neither side wins by itself,
and nothing of the artifact is sent until every such place has an answer. You can go on editing the artifact, and your
other artifacts sync on.

```bash
open-artifacts sync art_0mwrwt1jtf8c269e185698c2e
```

```
art_0mwrwt1jtf8c269e185698c2e "Launch plan": Nothing was sent to work: 1 file changed on both sides in a way that cannot be joined without a choice.
  slides/title.html (Title): changed here and on work
    take this computer's: --mine slides/title.html   the site's: --site slides/title.html
    to compare: base _agent/conflicts/slides/title.html/base, local _agent/conflicts/slides/title.html/local, site _agent/conflicts/slides/title.html/site
  Answer all of them: open-artifacts sync art_0mwrwt1jtf8c269e185698c2e --mine <path>   (the files are in /path/to/launch-plan)
```

- `--mine <path>` takes your computer's version, `--site <path>` the site's, and `--both <path>`, where it is offered,
  keeps both as two items. Give one for each path, in one command. The path `all` answers every one that is left:
  `--site slides/title.html --mine all`. The command ends with exit code 1 while something waits.
- To join them by hand, read the three versions (`base` is what both sides last had), write the file as you want it in
  the artifact's folder, and answer `--mine`. Your agent is told of the conflict and can do this for you. It asks you
  when a choice would drop what someone wrote.
- The artifact's page shows the same choice.

In a doc or a workbook, a conflict is one place: a paragraph in which both replaced the same words, or that one side
deleted and the other wrote in, a name both changed, a cell both filled in. Its path has a `#`, and the command shows what each side has there:

```
art_0mwrwt1jtf8c269e185698c2e "Budget": Nothing was sent to work: 2 places changed on both sides in a way that cannot be joined without a choice.
  sheet/edits.jsonl#sht_k3.0/row_k3.1/col_k3.1 (Costs!B2): changed here and on work; both changed value
    here: 1300
    on work: 1400
    take this computer's: --mine "sheet/edits.jsonl#sht_k3.0/row_k3.1/col_k3.1"   the site's: --site "sheet/edits.jsonl#sht_k3.0/row_k3.1/col_k3.1"
    to compare: base _agent/conflicts/sheet/edits.jsonl/base, local _agent/conflicts/sheet/edits.jsonl/local, site _agent/conflicts/sheet/edits.jsonl/site
  …
```

Many cells, as after both sides pasted into the same rows, are shown as the ranges they fill (`Costs!A2:C40`), each
answered as one. Of many conflicts the command prints the first 20. A file's path (`sheet/edits.jsonl`) answers every
place in that file, and an answer for one place counts more than one for its range, its file or `all`. To join a place by
hand, edit the doc or the sheet on its page, or have your agent do it, and answer `--mine`. Its files are not for
editing.

### Edit it on the site (live)

To work on an artifact together with others at the same time, edit it on the site: everyone sees each change as it is
made.

```bash
open-artifacts sync art_0mwrwt1jtf8c269e185698c2e --live
open-artifacts sync art_0mwrwt1jtf8c269e185698c2e --local
```

- `--live` syncs, then opens the artifact at the site's address from then on: `/a/<id>` on your computer leads there.
  Files the agent writes in the folder are on the site within seconds, and changes people make on the site come back to
  the folder. If both change the same file at the same moment, the site's version stays and yours is kept in
  `_agent/conflicts/` in the folder; the agent is told.
- It becomes a local copy again by itself, 30 minutes after its last page closed and its last change. `--local` does it
  now, and so does **Work on a local copy** in the title's menu on the site's page
  ([more](sharing.md#a-local-copy-on-your-computer)). The daemon keeps running until then.
- For a [Data](types/data.md) dashboard whose **Refresh** other people press on the site, `--live` is the better choice:
  its queries run on your computer, and a local copy hears of the press only at its next sync.
- While the site cannot be reached, `/a/<id>` on your computer shows the folder as it is, and changes wait. What is
  typed in a doc or a sheet meanwhile cannot be sent: once the site is back, its version returns to the folder, and what
  was typed is kept in `_agent/conflicts/`, for your agent to make the edit again if you want it.
- The daemon asks the site about a live artifact when something in the folder changed, when the site says that files
  changed, after its connection to the site was away, and every 10 minutes in case it missed something. On a network
  that passes no event stream it asks every 30 seconds.

### A second computer

An artifact you published from one computer can have a copy on another. Connect the second computer to the site
([above](#connect-a-computer-to-a-site)) as the same person, then give `pull` the artifact's address:

```bash
open-artifacts pull https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
```

```
Copied to this computer: open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e
It opens at http://127.0.0.1:4800/a/art_0mwrwt1jtf8c269e185698c2e
```

Both copies sync with the site, each when its computer does. Comments and requests for the artifact's agent reach the
agent of each computer that has a copy.

### An artifact someone shared with you

`pull` takes the address of an artifact somebody else owns on the site too, when they shared it with you:

```bash
open-artifacts pull https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
```

```
Copied to this computer: open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e
It opens at http://127.0.0.1:4800/a/art_0mwrwt1jtf8c269e185698c2e
It is Ada's artifact, which you may edit: this copy syncs with it.
```

You get the same with **Import from link…** in the library, or by asking your agent to import the address. On the
site's library page, **Keep a copy on your computer** in the artifact's menu copies the address to paste there. What the
copy is depends on your role at the moment you make it:

- **Editor.** A copy that syncs, as those of your own artifacts do. Several people's copies and the page on the site can
  change at the same time; what was changed in different places is joined, and the same place is a
  [conflict](#when-both-sides-changed-the-same-thing) on the computer that syncs later.
- **Commenter or viewer.** An artifact of your own with the same content, which has no link to the site. The answer says
  so. Where the owner turned off downloads for viewers, a viewer gets none.

What to know of a copy that syncs with someone else's artifact:

- **Whose it is.** The owner's name is in the copy's status on its page, on its card in the library and in your agent's
  results.
- **What only the owner does.** Publish and unpublish it, share it, name it on the site, decide what a page may do, and
  publish a dashboard's data. Your computer refuses these and names the owner and the artifact's address on the site. A
  title you change here goes to the site only for the types that keep it in their files. Work live on it with others on
  its page on the site.
- **Scripts run restricted.** Other people go on writing in it, so a page, a design or a design system reaches only its
  own files here (the editors also load Google Fonts), and a page gets no model, connector, camera or microphone. A bar
  above it says so. This cannot be lifted while the copy syncs; the page on the site has what the site allows.
- **What is not sent.** Files only the owner may change on the site stay on your computer, and the sync names them.
- **Comments** you write in the copy are on the site after the next sync, under the name you have there. Nobody else's
  comment changes. A request you send from the copy goes to your own agent. To ask the owner's agent, use the page on the
  site.
- **When your role is lowered** to commenter or viewer, changes from the site still come to the copy (not to a viewer's
  while downloads are off for viewers), and nothing goes there. What you change waits on your computer. The copy says so,
  and sends it when you are an editor again.
- **When the artifact is not shared with you any more, or is deleted**, the copy becomes an ordinary artifact of your
  computer, with everything in it, at the next sync. Its page says so once, and so do the `sync` command and your agent's
  session. What ran restricted still does, until you lift it on its page. It does not link itself again. If the artifact is shared with you again, delete the copy from your library and
  its folder, then pull it.

The site has to be able to do this. One that needs an update says so, and nothing is made on your computer.

### What stays on this computer

A copy is ordinary files in the artifact's folder. The site cannot take them back:

- When you unpublish the artifact, or it is deleted on the site, the folder stays, as an artifact of this computer only.
  The same goes for a copy of [someone else's](#an-artifact-someone-shared-with-you): taking away a person's role stops
  the syncs and takes back nothing they have.
- When the site signs this computer out ([sessions ended](hosting.md#member-sessions), an account closed, a remote
  removed with `--force`), syncing stops. What was on this computer until then can still be opened and copied here.
- For content that must not stay on computers, edit it on the site only: open the site's address, and use
  [remote MCP](#remote-mcp) for the agent.

To compare the two sides, the daemon also keeps the last synced contents in `<OPEN_ARTIFACTS_HOME>/replicas/<id>/`,
readable by your user only. It is removed when the artifact is unpublished or deleted.

### Unpublish

```bash
open-artifacts unpublish art_0mwrwt1jtf8c269e185698c2e
```

**Expect:** `Unpublished open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e; it opens at http://127.0.0.1:4978/a/art_0mwrwt1jtf8c269e185698c2e again.`
A last sync comes first, so the folder has the latest changes from the site. When both sides changed the same thing, that
sync waits for your choice and the artifact stays published until you made it. The site's copy then goes to the site's
trash and its web address stops working. The folder stays. Publishing again works.

### Commands in an agent session

The CLI recognizes agent sessions by variables set by the agent app. The default `protected` mode leaves sharing
and administration to the person. In [Agent permissions](settings.md#agent-permissions), `sharing` delegates
sharing and live publishing, and `full` also delegates CLI administration. The CLI checks the variables listed in
`packages/daemon/src/agent-session.ts`.

| Variable | Set by |
| --- | --- |
| `CLAUDECODE`, `CLAUDE_CODE_SESSION_ID` | Claude Code |
| `CODEX_THREAD_ID` | Codex |
| `ANTIGRAVITY_AGENT`, `ANTIGRAVITY_CONVERSATION_ID` | Antigravity |
| `GROK_AGENT`, `GROK_SESSION_ID` | Grok Build |
| `CODEBUDDY_SESSION_ID` | WorkBuddy |
| `HERMES_AGENT`, `HERMES_SESSION_KEY` | Hermes Agent |
| `PI_CODING_AGENT`, `PI_SESSION_ID` | Pi |
| `OMP_BASH_SESSION` | OMP |
| `OPENCODE_SESSION_ID` | OpenCode |
| `DOUBAO_OFFICE_AGENT_NAME`, `MCP_VM_CONVERSATION_ID` | Doubao Work |
| `SAND_LOCAL_EXEC_GENERATION`, or `--harness grok-bot` before the command | Grok Bot |
| `KIMI_CODE_SESSION_ID` | Kimi Work |
| the `markers` and `sessionEnv` of each agent app profile | the profiles in `<OPEN_ARTIFACTS_HOME>/harnesses/*.json` and the ones shipped with Open Artifacts (the shipped ones add none beyond the above) |

`remote status`, `remote list`, `daemon …` and the agent's own tools are not refused. Run here with only
`CLAUDE_CODE_SESSION_ID` set:

```
open-artifacts: This requires Full access in Settings → Access & limits → Agent permissions.
Turning automatic publishing on or off is the person's decision, and this command runs inside an agent session (claude-code: CLAUDE_CODE_SESSION_ID is set), so it was not done.
Ask the person to switch it in an artifact’s Share panel, or to run `open-artifacts remote auto on` in their own terminal.
```

and with `CODEX_THREAD_ID`:

```
open-artifacts: This requires Allow sharing or Full access in Settings → Access & limits → Agent permissions.
Taking an artifact off its site is the person's decision, and this command runs inside an agent session (codex: CODEX_THREAD_ID is set), so it was not done.
Ask the person to unpublish it from the artifact’s Share panel, or to run `open-artifacts unpublish art_0mwrwt1jtf8c269e185698c2e` in their own terminal.
```

The command exits with status 1. Give the person the last line of the message so they can use the Share panel or
run the exact command in their terminal. Wait for them to finish. Do not unset the variable, edit `settings.json`
or call the daemon's routes to get round it. Once the person says it is done, check with `open-artifacts remote status`
(allowed in an agent session).

`agentMayPublish` (below) lets `publish` and `unpublish` (and `share <id> --site <site>` and its `--stop` for a live
share) through for that one site in protected mode. Changes to invitations and conversions require sharing access.
This is a guard rail, not a lock: the agent runs as the person's own user. The daemon logs every publish, unpublish,
data confirmation and site change with who asked (`asked by the open-artifacts command line, route …`).

**Without a terminal, a dashboard goes up without its rows.** For a dashboard with live queries, `publish` asks at
the terminal "This publishes the rows from your connectors to everyone the dashboard is shared with. Publish the data
too? [y/N]". With no terminal to ask at (a script, CI, output piped), and always inside an agent session, it publishes
the page and leaves the rows out, saying:

```
Its live data was not published: the page there shows no figures until the person publishes the data, from the dashboard's Share panel ("Publish its data") or with `open-artifacts publish art_…` in their own terminal, which asks.
```

The `publish` command leaves unconfirmed rows out of agent requests. With full access and an explicit request for
those rows, the agent can use `open-artifacts share <id> --site <site> --sync live --data --yes`.

### Rename a published artifact

Rename a local copy on this computer; the site has the new name after the next sync. Only the owner names an artifact on
the site: a copy of someone else's has a name of its own here.

For an artifact edited on the site, **Rename** on this computer asks the site to save the name and syncs the result back.
If the site is offline, reconnect before renaming. If it runs an older version without this Link operation,
open the artifact on the site to rename it there.

## The default site and publishing by itself

- The **default site** is the one `publish` and the Share panel use when none is named. The first site you add is the
  default while you have chosen none; with one site, it is always that one. It is `sharing.defaultSite` in your settings
  (the older `cloud.default` is still read); `site default <site>` is the newer spelling of the command below, and
  `site default --clear` says you want none chosen.

  ```bash
  open-artifacts remote default work
  ```

  **Expect:** `The default remote is work.` (`remote default --clear` forgets the choice; with a single site that site
  is still the default.)

- **Publishing by itself** sends every artifact **created after** you turn it on to the default site, in the
  background. The agent's tool answers at once. Once the publish finished, `Artifact read` gives the web address as
  `cloud.view_url`.
  Failures are retried and shown in `remote status` and the Share panel. Artifacts made earlier, and any you
  unpublished, are left alone.

  ```bash
  open-artifacts remote auto on
  ```

  **Expect:** `New artifacts are now published to work by themselves (artifacts made before are left as they are).`
  `remote auto off` answers `New artifacts are published only when you publish them.`

  The Share panel has the same switch, **Publish new artifacts automatically**, and with more than one site a
  **Default site** picker. An agent can change these through the local CLI with full access. The switch is `sharing.autoShare` (`auto` or `manual`) in
  your settings; the older `cloud.publish` is still read, and `config set sharing.autoShare auto` does the same as
  `remote auto on`.

- **Letting an agent publish.** By default `Artifact {action: "share", url, cloud: "<site>"}` is refused with
  "Only the person publishes an artifact to the cloud". The person can allow it for one site with
  `open-artifacts site <site> --agent-may-publish on` in their own terminal, which writes it to
  `<OPEN_ARTIFACTS_HOME>/settings.json`: `{"sharing": {"sites": {"work": {"agentMayPublish": true}}}}`; the older
  `{"remotes": {"work": {"agentMayPublish": true}}}` is still read. Not run here.

## Set computers up in advance

For a team, a managed laptop or a CI runner, the site can be given to the daemon at install time. It reads these once,
when it starts:

| Variable (also a `preset.json` key) | Meaning |
| --- | --- |
| `OPEN_ARTIFACTS_REMOTE` | The site's address. Added once, as the default. |
| `OPEN_ARTIFACTS_REMOTE_NAME` | Its short name. Default: the first word of the host name (`oa.example.com` gives `oa`). |
| `OPEN_ARTIFACTS_REMOTE_TOKEN` | A Link token: signs in once with no browser approval. Without it, the daemon starts an approval and shows its link in `remote status`, the Share panel and the agent's next tool result. |
| `OPEN_ARTIFACTS_PUBLISH` | `auto` (publish new artifacts by themselves) or `manual`. |
| `OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP` | `1`: allow plain http for this address even if it is not private. |
| `OPEN_ARTIFACTS_DEFAULT_SITE` | The default site's name (`official`, or a site's name): `sharing.defaultSite` while you have chosen none. |
| `OPEN_ARTIFACTS_OFFICIAL_SITE` | `0`, `false`, `no` or `off`: this computer does not offer the official site at all. It is turned off and cannot be turned on, for a team whose artifacts may only go to its own site. |
| `OPEN_ARTIFACTS_PLUGIN_REMOTE` | Set by a plugin's own setting (Claude Code, Cursor); used only when `OPEN_ARTIFACTS_REMOTE` is unset. |

`<OPEN_ARTIFACTS_HOME>/preset.json` takes the same keys, for apps that do not pass the environment on:

```json
{
  "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com",
  "OPEN_ARTIFACTS_REMOTE_NAME": "work",
  "OPEN_ARTIFACTS_REMOTE_TOKEN": "oa_rt_…",
  "OPEN_ARTIFACTS_PUBLISH": "auto"
}
```

Where: `~/.agents/open-artifacts/preset.json` on macOS and Linux, `%USERPROFILE%\.agents\open-artifacts\preset.json` on
Windows. With a token in it, make it readable only by you:

```bash
chmod 600 ~/.agents/open-artifacts/preset.json
```

(A `preset.json` holding a token that others can read is still used, with a warning in `daemon.log`.)

**Which wins**, highest first: what the person set (`settings.json`, `remotes.json`, the CLI, the Share panel), then
the environment, then `preset.json`, then the defaults. A preset adds its site once: a site the person removed is not
added back, and a used token is never sent again. An address, its name and its token travel together: a token in
`preset.json` is not paired with an address from the environment. A value still written as `${…}` (an app that did not
fill it in) counts as unset. A daemon that is already running keeps what it started with:
`open-artifacts daemon stop`, and the next tool call starts it again (or `open-artifacts daemon restart` in your own
terminal).

On a computer that signed in with a token, new artifacts are **live** on the site, not
[local copies](#the-copy-on-your-computer): nobody approved that computer, so people open what it makes on the site, and
the agent's tools answer with the address there. `open-artifacts sync <id> --local` makes one a local copy. Without a
token somebody approves the computer, and new artifacts start as local copies like anywhere else.

A preset is about the site only. Where artifacts are kept on the computer, and the settings file a project may carry,
are in [Settings, and where artifacts are kept](settings.md).

### Make a Link token

On a **Node site**, on the server, with the same environment as the site (so the address it prints is right):

```bash
node packages/host/src/node/main.ts link-token --user ada@example.com --label "Ada laptop"
```

**Expect:**

```
A Link token for ada@example.com (agt_WYqw6wWyaEWampMsO1X_xg) on the site at https://artifacts.example.com. It is shown this once; set it on the computer as
  OPEN_ARTIFACTS_REMOTE=https://artifacts.example.com
  OPEN_ARTIFACTS_REMOTE_TOKEN=oa_rt_…
It is good for one sign-in within 90 days. Revoke it: open-artifacts-host link-token --revoke agt_WYqw6wWyaEWampMsO1X_xg
```

With Docker: `docker compose exec host node packages/host/src/node/main.ts link-token --user …` (not run here). Run
without the site's `OA_APP_ORIGIN`, it prints `http://localhost:4900` and warns that this is only the default address:
use the address people open.

On both Node and Cloudflare, the site treats the address you specify as verified. It issues the token to the account
that verified it and refuses a disabled verified account. If only an unverified account has the address, the site
moves it to a separate new account. If nobody has it, the site creates the account.

Revoke: `link-token --revoke agt_…` answers `Revoked agt_…: the computer that used it is signed out.`

On a **Cloudflare site**, use the admin API ([hosting-cloudflare.md](hosting-cloudflare.md#link-tokens-on-cloudflare)).

### Check a preset

Run here with the environment form, in a fresh `OPEN_ARTIFACTS_HOME` whose `settings.json` gives it its own port, with
the token `link-token` printed (above). The first command starts the daemon with these variables:

```bash
OPEN_ARTIFACTS_REMOTE=https://artifacts.example.com \
OPEN_ARTIFACTS_REMOTE_NAME=work \
OPEN_ARTIFACTS_REMOTE_TOKEN=oa_rt_… \
OPEN_ARTIFACTS_PUBLISH=auto \
open-artifacts remote status
```

**Expect:**

```
work (https://artifacts.example.com): signed in as ada@example.com, connected
  nothing published

New artifacts are published automatically to work.
```

`<OPEN_ARTIFACTS_HOME>/logs/daemon.log` shows:

```
link: added the preset remote work (https://artifacts.example.com)
link: signed in to work (https://artifacts.example.com) with the preset token as ada@example.com
```

and after the agent made an artifact (here `Artifact {action: "adopt"}` on a whiteboard folder), within a second:

```
link: published art_0mwrwucojb833c54804e959cb to work (https://artifacts.example.com/a/art_0mwrwucojb833c54804e959cb)
link: published art_0mwrwucojb833c54804e959cb to work by itself
```

If the daemon was already running when you set the variables, it did not read them: `open-artifacts daemon stop`,
then run the command again. `preset.json` with the same keys is read the same way (`packages/daemon/src/preset.ts`);
that form was not run for this version of the guide.

## Each agent app

One daemon serves every app on the computer, so **the app that starts it first decides its environment**. The apps
differ in what they pass on (from `plugins/README.md`, which records how each was checked):

| App | Point it at a site | Publish by itself | Checked |
| --- | --- | --- | --- |
| Claude Code | The plugin's **Open Artifacts server** setting (asked when the plugin is enabled); or `OPEN_ARTIFACTS_REMOTE` in the environment `claude` starts in; or `preset.json` | `OPEN_ARTIFACTS_PUBLISH=auto` there or in `preset.json`; or `remote auto on`, or the Share panel | Run with a probe server |
| Codex | **`preset.json` only.** Codex starts MCP servers with a fixed short list of variables, so your shell's variables never arrive | `"OPEN_ARTIFACTS_PUBLISH": "auto"` in `preset.json`; or the CLI or Share panel | Read from Codex's source; not run |
| Cursor | A team admin sets **Open Artifacts server** (`OPEN_ARTIFACTS_SERVER`) in the Cursor dashboard; or `OPEN_ARTIFACTS_REMOTE` in the environment Cursor starts in; or `preset.json` | As Claude Code | cursor-agent with a probe; the dashboard setting and the Cursor app not tried |
| GitHub Copilot CLI | `OPEN_ARTIFACTS_REMOTE` in the environment `copilot` starts in, or `preset.json` | As Claude Code | Run with a probe; VS Code agent mode not tried |
| Antigravity | `preset.json` | `preset.json`, the CLI or the Share panel | Docs read; not run |
| Grok Build | `OPEN_ARTIFACTS_REMOTE` in the environment `grok` starts in, or `preset.json` | As Claude Code | Run with a probe |
| WorkBuddy | The plugin's `remote` setting, which WorkBuddy shows no place for (`pluginConfigs["open-artifacts@open-artifacts"].options.remote` in `~/.workbuddy-ai/settings.json`); or `preset.json` | `preset.json`, the CLI or the Share panel | The setting's place read from the app's files; not run end to end |
| Doubao Work | **`preset.json` only.** The plugin has no settings, and you cannot set the environment its agent's commands run in | `preset.json`, the CLI or the Share panel | Read from the code; not run |
| Grok Bot | **`preset.json` only**, for commands on your computer. A Bot can also use a site with no computer of yours, as a custom connector to its [remote MCP](#remote-mcp) | `preset.json`, the CLI or the Share panel | Read from the code; not run |
| Kimi Work | `preset.json`. Kimi Work has no plugin settings, so the plugin has no `remote` setting | `preset.json`, the CLI or the Share panel | Read from Kimi Work's code; not run |
| MiniMax Code | `preset.json`. The plugin has no settings, and a variable set for MiniMax Code reaches its MCP server but not its hooks, which may start the daemon first | `preset.json`, the CLI or the Share panel | Read from MiniMax Code's code; not run |
| Trae | `preset.json`. The plugin has no settings | `preset.json`, the CLI or the Share panel | Read from Trae's code; not run |
| DeepSeek Harness | The environment it runs in, or `preset.json` | As Claude Code | Read from the plugin's code; not run |
| ChatGPT on the web | The environment of `open-artifacts chatgpt`, or `preset.json` | As Claude Code | Read from the code; not run |
| The Gemini app | **`preset.json` only.** Its connector takes a command and no variables, and an app opened from the Dock sees none from your shell | `preset.json`, the CLI or the Share panel | Read from the app's connector form; not run |
| Any agent with the skill | The environment the agent runs `open-artifacts` in, or `preset.json` | As Claude Code | Read from the code; not run |

An app opened from the Dock or the Start menu does not see variables from your shell profile: use `preset.json`.
When in doubt, `preset.json` works for every app.

## Remote MCP

The owner can let editors send comments to the agent in **Share**. A Page can queue a request while the agent
is away. A queued request is still waiting for pickup. Saving a comment without sending it creates no request.

An agent that cannot run Open Artifacts on its computer (a hosted agent, a phone app) can use the site directly at
`<app origin>/mcp` (MCP over streamable HTTP). It acts as the person who approves it, with that person's roles.

1. Add the server to the MCP client with the address `https://artifacts.example.com/mcp`. The client finds the rest
   itself: an unauthenticated call answers 401 with

   ```
   www-authenticate: Bearer resource_metadata="https://artifacts.example.com/.well-known/oauth-protected-resource/mcp", scope="artifacts.read artifacts.write comments share.read"
   ```

   and the metadata names the authorization server (`/oauth/authorize`, `/oauth/token`, `/oauth/register`,
   `/oauth/revoke`; OAuth 2.1 with PKCE). Clients register themselves, use a Client ID Metadata Document (an https
   client id), or are listed by the site's admin in `OA_OAUTH_CLIENTS`. The address a client comes back to must be
   one it registered. For an `http` address on the client's own computer (`127.0.0.1`, `[::1]` or `localhost`) the
   port may differ, since such clients open a new port at each sign-in; the host, path and query must still match.
2. The person signs in to the site if needed and sees the consent page:

   > **Connect an app** — Test MCP client asks to use Open Artifacts on this site as you. It runs at 127.0.0.1:9, and
   > you will be sent back there. This app registered itself: its name is not verified. It will be able to: see the
   > artifacts you can open here and read their files; make new artifacts and change the ones you may edit; read and
   > answer comments, and get the comments and requests sent to your agent; see how your artifacts are shared.

   **Allow** sends the client back with a code it exchanges for a token (valid 3600 s, refreshed by the client).
   Each refresh gives a new refresh token. For a minute the one it replaced still gives the same new tokens, so two
   refreshes at once or a retry after a lost answer keep the app connected; used later, it disconnects the app.
3. The tools are `Artifact`, `ArtifactComments`, `ArtifactData` and `ShowArtifact`.

**Check:** ask the agent to list your artifacts (`Artifact {action: "list"}`); it shows them with your role.

Run here with curl as the client: registration, consent, token, `initialize` (server `open-artifacts 0.16.1`), the tool
list, `list` and `snapshot`. Not run with a real agent app; how to add an MCP server with OAuth differs per app (for
example a "custom connector" or `mcp add --transport http`), see the app's documentation.

What it can and cannot do: there is no picture made on the site. `Artifact {action: "call", name: "snapshot"}` answers
with a read-only page address valid for 5 minutes (`page_url`, 1440×900) for a client that can open pages itself.
On a deck, `args: {slide}` (a slide's place from 1, or its id) opens it at that slide.
The page there is read-only, whatever the person's role: nothing done on it is saved, nobody sees the agent there, and
no other site can frame it.

`page` artifacts and types published to the site have one too. Their `snapshot` takes `width`, `height` and `scheme`
(`light` or `dark`), and answers them back as the window to open: clicks, scrolling and waiting the agent does in its own
browser. The page shows as a viewer sees it, with only the owner named among its people, and what it asks of a model, a
connector or an agent is refused. When the five minutes are over both of its hosts stop
([Page artifacts](hosting.md#page-artifacts)); asking again gives a new address.

In an app that shows MCP Apps, `ShowArtifact {url}` puts a card in the conversation with the artifact's page, **Open** and
**Send comments** (a message asking the agent to read them). The page is read-only, whatever the person's role, and its
address works for 30 minutes; the card asks for a new one when it needs it. Slides, dashboards and films turn their pages
in the card; the other types show a picture that opens the artifact. `page` artifacts and types that are not installed on
the site get the title and the buttons alone, and so does an app that keeps other sites' pages out of the card. Only this
address can be framed by any site: treat it as you would the page itself. It goes to the card in the result's `_meta`,
which apps do not show the model, and each one is recorded in the site's audit log (`mcp.snapshot_link`, `card: true`).

Exports and PDFs need a person's browser or a connected computer. `Artifact {action: "call", name: "media"}` is
refused (`unsupported`): media is made on a computer or in a person's browser
([Pages that use a model or connectors](#pages-that-use-a-model-or-connectors)). A browser-based client must call from the app origin
or an origin listed in `OA_MCP_ORIGINS`. Allowing a [portal to frame artifacts](hosting.md#embedding-an-artifact-in-a-portal)
with `OA_FRAME_ANCESTORS` grants no access to MCP. OAuth consent and computer approval still open outside the frame.

On creation, omitting `library_folder` uses the person's saved site folder and its sharing. An explicit
`library_folder: "top"` keeps the new artifact at the top level. Naming a folder explicitly still requires that
filing there leaves the audience unchanged.

For library folders, `list` gives each artifact's `library_folder` (the path is
made of folders the person can see), `list` with `scope: "folders"` lists the person's folders, and `move` files one of
their own artifacts in a folder or at the top level (`library_folder` on a create too). A move into or out of a folder
shared with others changes who can open the artifact, so it is refused (`not_granted`): the person does it with
**Move to** on the site ([Folders on a site](library.md#folders-on-a-site)). The agent does not make, rename, delete or
share folders there.

When a built-in type's instructions name a file under `reference/`, read it with that type's `type_url`.
For example, the Design canvas guide is available through
`Artifact {action: "read", type_url: "open-artifacts://type/design", path: "reference/canvas.md"}`.

Call `Artifact {action: "list", scope: "types"}` on the site's MCP server to see the built-in types available to
your agent. With [one domain for both](hosting.md#one-domain-for-both), the list omits `page` and all published
types. Site admins can see the built-in editors under **Settings → Types** in this mode. On Node, a custom
`OA_TYPES_DIR` can give agents a shorter list than the one admins see there.

On a site that runs pages, the list and `quickstart` also show the published types the person can see.
Each includes `source: "site"`, `published_by`, `version` and `third_party_notice`. Call `publish` with its `type_url`
to create an artifact of that type. Its `SKILL.md` follows the notice in the instructions.
A delisted type is refused (`not_granted` to its publisher, an unknown type to others).
The site's MCP tools cannot publish, change or unpublish a type. [Publish the package](custom-types.md#publish-to-a-site)
from your computer. Its publisher or a site admin can manage it on [the type's page](custom-types.md#a-types-page-on-a-site).

Comments and requests sent to the agent reach a remote MCP client in the next tool call that names the artifact, or in
`ArtifactComments {action: "wait"}`. With the owner's `comments` scope, omit `url` to wait across that owner's
artifacts, including ones this connection has never read. Repeat the call after each result or timeout. A wait
claims the messages it returns, so a linked computer cannot pick them up again.

When the site's operator sets `OA_MCP_EVENTS` (Beta), a client that speaks MCP
revision `2026-07-28` with the Events extension can have them pushed as `artifact.feedback` events instead: by
`events/poll`, an `events/stream`, or, when the site offers `webhook`, signed POSTs to a URL. A connection gets the
feedback on artifacts it read or wrote, once. [MCP events](integrating/mcp-events.md) has the details.

If you run the site and just need to know when someone sends a comment, a [site plugin](plugins.md#events)
can listen for `agent.comments_queued`. This leaves the message for the owner's linked computer or MCP client.

A page can also stage a request for confirmation. This skips the [site plugin's delivery hook](plugins.md#hooks)
but can still reach a remote client through `wait` or an event. If the message says the person staged the request,
ask them to confirm before acting on it.

## Comments with marks

A comment someone posts on the site with marks reaches the agent with the same lines as on a computer
([Comment numbers and marks](integrating/wake.md#comment-numbers-and-marks-n-annotation-and-picture)): `Comment: #n`,
`Where:`, the marks in words (`Marks (N)`) and `Picture:`. Where the picture can be opened depends on how the agent
reaches the site:

- **Through a linked computer**, `Picture:` is a PNG in the copy on it,
  `<folder>/_comments/<message id>/marked.png`. The daemon syncs the artifact before it tells the agent, so the file
  is there when the agent opens it with its own file tools.
- **Through the site's remote MCP**, `Picture:` (and `picture` in an `artifact.feedback` event) is the path under the
  artifact folder, `_comments/<message id>/marked.png`: the site has no folder on the agent's computer.
  `ArtifactComments read` gives the same path, and `Artifact read` of it answers that it is a binary file without
  showing it. Such an agent works from the marks in words; the person and the others see the picture on the page.

## Dashboards and their data

A Data dashboard's live queries run through **connectors**, which exist only on the owner's computer. The site never
runs them. So, for a published dashboard, the owner's computer runs the queries and puts the answers on the site, and
the page there shows them with **Data as of <time>, from <owner>'s computer**.

- **Who decides.** Publishing a dashboard yourself in the Share panel publishes its data too; `open-artifacts publish`
  in your own terminal asks first ([above](#publish-an-artifact)), and without a terminal leaves the rows out. The
  Share panel says so before you press Publish: "Publishing this dashboard publishes its data too: this computer runs
  its live queries and puts the rows on the site, where everyone who can open it sees them." A dashboard published by
  itself (auto-publish) or by an agent goes up **without** rows; the Share panel then shows "Its live data isn't on the
  site yet" and a **Publish its data** button. Only the person presses it.
- **When it refreshes.** When it is published; when someone presses **Refresh** on the site's page (the owner, or an
  editor while the owner lets editors ask the agent); and on a timer while the computer is connected, every 6 hours by
  default. A refresh asked for while your computer is off waits until it is back, and one for a
  [local copy](#the-copy-on-your-computer) until its next sync.
- **Why only every 6 hours.** Each refresh runs every live query of every published dashboard against your data
  source, and most warehouses bill per query; your computer may also be asleep. Press Refresh when you need newer
  figures. To change the timer, set minutes in `<OPEN_ARTIFACTS_HOME>/settings.json`, for example
  `{"cloud": {"dataRefresh": 60}}`; `0` turns the timer off (publish and Refresh still work).
- **Keeping a query private.** A dataset with `"snapshot": false` next to its `source` never leaves your computer;
  readers of the site see "Live data isn't available in this view." for it.
- **Size.** One query's answer over 256 KB fails by name and is never cut; aggregate in the query.
- **What is not replayed.** The site replays exactly the answers taken at the dashboard's stored filters. A reader's
  own filter changes are not re-run; a loader's own `call(...)` is not replayed (give it a dataset of its own).
- **Failures.** A failed refresh keeps the last answers; the owner sees why ("The last refresh failed: …").
- **Taking it back.** Unpublishing removes the answers from the site. (The daemon can also take back the confirmation
  alone, through its `artifacts.data` API with `publish: false`; the Share panel has no button for that yet.)

Not run here: no dashboard with a live connector was published while writing this guide. The behaviour above is read
from `packages/daemon/src/data-refresh.ts`, the Share panel and the Data editor; the repository's
`e2e/host-data.test.mjs` and `e2e/cloudflare-data.test.mjs` cover it.

## Pages that use a model or connectors

A page published to a site keeps its declaration, but what it reaches there differs from your computer:

- **`sample`** runs with **each viewer's own key**, added in the same consent dialog and kept in their browser, which
  calls the endpoint itself. Your keys, your agent apps and your permissions stay on your computer; a viewer allows
  the page again for themselves. The site's operator may turn this off (`OA_SAMPLE=off`); then the page's calls reject
  and it should show that a model is not available. See
  [Pages and editors that ask a model](hosting.md#pages-and-editors-that-ask-a-model).
- **`mcp`** is not served on a site: every call rejects `server_not_connected`. Unlike a Data dashboard, a page's
  connector answers are not taken on your computer and put on the site.
- **`media`** is made for the artifact's owner and editors only, with **their own key** (added in the home page's
  Settings → Models and kept in their browser) or with the site's own source, a host plugin, for the kinds it makes.
  Anyone else's call rejects `not_granted`. What is made is stored as the artifact's uploads, as a person's upload
  there is. The site's operator may turn viewers' media keys off (`OA_MEDIA=off`) independently of `OA_SAMPLE`. See
  [Pages and editors that make media](hosting.md#pages-and-editors-that-make-media).
- **Your agent makes media on your computer.** `Artifact {action: "call", name: "media"}` on an artifact you
  published with Link runs there, with your sources; the files and their provenance reach the site with the next sync.
  Through the site's remote MCP the call is refused (`unsupported`), with that fix.

## Limits

- Snapshots, PDFs and videos are made on a computer: yours (the agent's, from the copy there) or a person's
  browser. Never on the site.
- A dashboard's figures on the site are only as new as the last refresh from the owner's computer.
- An artifact belongs to one site at a time: publish it elsewhere only after unpublishing it.
- A site takes up to 100 MiB per push on Node, 32 MiB on Cloudflare.
- Publishing an artifact that someone else already published under the same id is refused; duplicate it and publish
  the copy.
