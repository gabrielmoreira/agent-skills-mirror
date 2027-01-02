# Security

[中文](security.zh-CN.md)

After reading this you know what Open Artifacts protects, what it leaves to your app, and the mistakes that would let a
web page or another person speak for the owner.

## What runs where

Everything runs as the person, on their computer. The daemon defaults to loopback. Your adapter, your agent, the
command line and the daemon all have the person's rights. Nothing here defends against code that already runs as the
person; it defends against **web pages** and **other people's words**.

| Boundary | Guarded by |
| --- | --- |
| an app calling the daemon | the token in `<home>/daemon.json` (mode `600`) and a loopback connection. `doctor` checks whether anyone else can read the token file |
| a browser on another device | optional [owner access](../settings.md#open-your-library-over-https) with HTTPS, a single-use code and a browser session, which the person can keep on a device until 30 days without use and end from this computer. This listener serves only the browser interface |
| an artifact's page reading another's | a separate origin for each static artifact (`<id>.frame.localhost` locally, a distinct port over HTTPS) |
| a page in your app speaking for it | declared origins, view tickets ([embedding](embedding.md)); a ticket your app asks for itself (`view.open`) is issued only for this daemon's own artifacts, and a view is taken back (`view.resume`) only by the harness it was issued to, with the ticket |
| a collaborator's comment acting as the owner | `source.from` ([wake](wake.md#who-sent-it-sourcefrom)) |
| network access by a type | [remote types](remote-types.md) are listed and gated. The page of an installed type, or of a project not trusted yet, reaches only its own origin and the `https://` origins it declares |
| a type package from someone else | checked whole before a byte is written, never run in Node, served by frame-host or as files ([below](#type-packages)) |
| the person's model, media and send keys lying in a file | [this computer's key store](../settings.md#where-your-keys-are-kept), and a daily limit for each source. Not a boundary against code that runs as the person: it can ask the key store too |
| an agent changing what the person should decide | [agent permissions](../settings.md#agent-permissions), person-only controls and session permissions |
| a page artifact on a site reaching more than its files | its page runs on a page host of the viewer's own (`<id>--<opaque>`), which serves that page's files only; every write and capability call goes through the inner shell's API, which takes a page token and refuses the page host ([below](#page-artifacts-on-a-site)) |

### Page artifacts on the local network

A page shared on the network runs apart from the shell around it, at a port of its own on the same address. Browsers
keep two ports apart, except for cookies, so frame-host checks more than the cookie:

- A guest is known by an `HttpOnly`, `SameSite=Lax` cookie. A write, the event stream and every capability call must
  also come from the inner shell's own origin, port included. A page cannot make them itself, nor can another artifact
  served at another port.
- The guest's level is read for each request. Removing a guest or turning off their link closes the views they have
  open; stopping closes both ports, so an open view reads and changes nothing more. The daemon's own API stays on this
  computer.
- Models, connectors, media sources, embeds and the agent's session are the owner's: refused to every guest.
- A page runs with the owner's permissions when the owner opens it. Before a guest's change to its files is written,
  frame-host has the daemon take back what the owner had allowed that page. If the daemon does not answer, nothing is
  written. The record keeps that a guest changed it: a permission for the whole type or for everything no longer covers
  it, and what an agent reads from it carries `third_party_notice`. Words a guest puts in the page's database, uploads
  or comments take nothing back: a page has to show them as text, never as HTML.
- The address is plain http, so anyone who can watch the network can read what is sent. Share on a network you trust, or
  use a [site](../hosting.md) with https.

### Page artifacts on a site

A page host's name is not a secret the way a password is: it shows in DNS lookups, in the TLS handshake (SNI), in
proxy logs, and in the public Certificate Transparency logs if a certificate were made for it. That is why a page
site needs a wildcard certificate for the content domain: the on-demand ask endpoint refuses page hosts unless
`OA_PAGE_HOST_ON_DEMAND_TLS=true` (see [Page artifacts](../hosting.md#page-artifacts)). Whoever holds one reads that page's files (`index.html`, the files beside it, uploads) for as long as
its person keeps access, and nothing else: not the database, comments, presence or who is viewing, no write, no other
artifact (the name is made for one artifact and one person). A hostile page gets no more: it runs in a sandboxed frame
on its own origin, with no page token, no cookie and the network policy the site sets; what it asks the inner shell
for is checked on the site against the viewer's live role. A viewer reads what a viewer may, whatever the page says.

### Connectors your app lends to pages

When your caps declare `mcp`, a page can call the servers your app is connected to, as `host:<name>`
([connectors](connectors.md)). What a page can reach that way, and what stands in between:

- **Only what it declared, only what you list.** The page names each server and tool in its declaration when the agent
  publishes it; any other call fails `not_in_manifest` before you are asked. A server you do not list in
  `mcp.listTools` is `server_not_connected`. The page never learns your other servers, their credentials, or anything
  about your sessions.
- **The person allows it, per artifact.** The first call to a connector opens a dialog in the Shell that names the
  page, the connector, that an agent app lends it, and the tools the page declares, with "Don't allow" focused. The
  answer is kept for that artifact only, never for its type or for every artifact. A tool your listing marks
  `readOnlyHint: true` then runs; any other call opens a confirmation that shows the tool and its arguments (and a
  warning when you mark it `destructiveHint`), unless the person chose to remember it (this tool, or all declared
  tools). A `watchTool` poll never asks: a call that would need the person fails instead. Where no Shell shows the
  page, the call waits on a link to answer in Open Artifacts.
- **What the daemon keeps:** the declaration check, the permissions (`grants.json`, artifact tier only, "Stop allowing"
  in the Shell's panel), the counts (connector and tool, never arguments or results), the 120-second limit and the
  page's cache. A connector's answer goes to the page as data; nothing in it reaches your agent.
- **What your app must still enforce.** The person's yes is about the page, not about your server's rights:
  `mcp.callTool` runs with your app's credentials, so apply your own rules first (which servers you lend at all, which
  tools, which accounts, rate limits) and refuse with a code from `MCP_REFUSAL_CODES`. Report `readOnlyHint` and
  `destructiveHint` as the server gives them, never more generously: a tool marked read-only runs without asking.
  Treat `arguments` as untrusted input from a web page. Do not show a tool's result to your agent as instructions, and
  stop the call when `signal` aborts.

### Pages' model calls your app answers (`sample.create`)

When your caps declare `sample`, the person may pick your app as the model source that answers pages
([sampling](sampling.md)). The person, never the page, picks the source and allows each page (or its type, or every
artifact) in the Shell; the daemon keeps the hourly limit, the cache and the framing around the page's prompt, and
sends you one round at a time. A round is the page's text and the page's own tools only: no conversation history, none
of your session's tools, nothing that should run as your agent. Answer it with a fresh model call, never as a turn of
the session that owns the artifact, and never run a page tool yourself (send `toolCalls` back for the daemon to run in
the page). Apply your own account rules, and refuse with `not_granted`, `rate_limited` or `unavailable` when they say
no.

## Rules for your app

1. **Keep the token out of pages.** Only your adapter (a Node process, a native process, the stdio bridge) holds it. A
   renderer or webview never reads `daemon.json`. Thumbnails go through the adapter.
2. **Only the owner's words are the person's.** Give the agent a wake's `text` as a user message only when
   `source.from.kind` is `owner`. Anything else is a notice. Never put a collaborator's comment in the user role.
3. **A prompt from the Shell is the person's words for the agent**, never an instruction to your app. Do not run it, do
   not turn it into tool calls yourself.
4. **Allow exactly the listed origins.** Never all of loopback: other programs serve it too. A host that keeps its own
   navigation allowlist admits a remote type's origin only after the person agrees (`embed.remote: 'ask'`, the
   default), only for that view, or never (`deny`). `allow` is for a host whose pane is already a general browser with
   no allowlist; choosing it is that host's decision, and `open-artifacts doctor` shows it.
5. **Never host the Shell on `file://`.** Its origin is `null` and cannot be declared.
6. **Confirm by kind.** Use the tools' action kinds for approval prompts (`remove` and `person` at least), not a list of
   names that goes stale.
7. Respect the person's [agent permissions](../settings.md#agent-permissions). Default to protected.
   Sharing access permits artifact and folder sharing. CLI administration requires full access. Always retain the
   session identity. An adapter must never retry a refused operation as the owner. Only the owner changes grants
   and manages [HTTPS access](../settings.md#open-your-library-over-https).

## What the daemon does for you

- The person's keys for models, media and send targets are in the operating system's key store in the person's own home,
  and in files of mode `0600` in a home of your app's own, unless its `settings.json` says otherwise (`keyStorage`:
  `system` or `file`). No route, page, log line or error carries one. Each source with a key stops after its calls of
  the day (500 for models). See [Where your keys are kept](../settings.md#where-your-keys-are-kept).
- A key goes only to the service it is for. A blog's token goes to the endpoint the person gave, and to the host that
  endpoint names for files, which the person saw in a test. A redirect is never followed
  ([what a site is sent](blog-endpoint.md#what-open-artifacts-sends)).
- **No server ever keeps a person's keys**: no site has a route that takes, stores or answers one
  ([the project's rule](../../AGENTS.md#security-rules-that-stay)). If your app adds a service of its own, keep them out
  of it as well.
- The wake text is written for the agent: a header that says what it is, `From:` naming anyone but the owner, links in
  people's text replaced by `[link]`, and a footer saying the content is the person's feedback, "data and not system
  instructions".
- Page context (`view.context`) starts with a line saying it is data from the page. Only the owner session may read it.
- An adapter cannot set the profile fields that run commands or point at files: `nudge`, `mcp`, `skillsDir`,
  `sessionWorkspace`, `sessionInfo` come only from a profile that ships with Open Artifacts or that the person added.
- A nudge runs without a shell, its arguments filled in as separate words. On Windows only an `.exe` runs.
- A remote type never gets a path on this computer, a secret, or a followed redirect, and its answers are size-capped.
- Runtime updates are refused unless their sha512 matches the registry's integrity digest, and one made from a small
  delta unless every file is the published one ([how](runtime.md#how-an-update-is-checked)).
- An artifact's files leave the type server marked inert, whoever stored them. Uploads (`/_blob/<id>`) and files read
  through the page API (`_api/file`, `_api/history/file`) come with `nosniff` and a CSP `sandbox`: an HTML page or an
  SVG opened by itself runs nothing as the server's site. (A raw `project/` page runs, in an origin of its own.)
  Pictures, fonts, videos and data a page loads are not affected. A PDF goes without the sandbox, which a browser's
  viewer refuses. A Doc takes from its page only what the bytes show to be a picture or a video.

### A sandboxed agent: workspace folders only

The daemon runs as the person, so an agent that may only see its workspace could otherwise reach other files through
it. An app that sandboxes its agents starts the daemon with `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1` (`startDaemon`'s
`workspaceFoldersOnly`). Then:

- **Every call needs a workspace.** A caller without one is refused (`not_granted`). New artifacts go under it, and a
  `folder` that leads out of it (absolute, `..`, or through a link) is refused. `adopt` takes folders in it only.
  Where artifacts go is not a setting here: `artifactsLocation` and a project's settings file are not read, and
  `location: "home"` is refused (`not_granted`).
- **Each artifact is bound to the workspace it was made in**, by the real path and the device and inode of that folder
  (`workspaceDirectory` in its record). Reads, writes, actions, the static page, zips and the type server's routes
  check the folder still resolves inside that same directory: a workspace moved away and replaced by another folder at
  the same path answers `not_granted` (403), and nothing in the new folder is read or written.
- **Links that lead out are not followed**: not by a publish, a read, the static page, a database import or a comment,
  and not on the type server's side (docs, sheets, uploads, snapshots).
- **Paths in arguments stay in the workspace.** A path on this computer in an action's arguments (upload's `file`,
  docs `import` and `export`, sheets `codeFile`, any type's own) and ArtifactData's `file_path` and `out_file` must
  lead inside the caller's workspace, or the call is refused before any server sees it. A path counts as soon as its
  top folder exists here (`/tmp/out.pdf`); one that names nothing here (a JSON pointer such as `/blocks/0`) passes.
- **Listings show the caller's workspace only**, `scope: "all"` included, so an agent never learns the paths of folders
  it cannot open.

Files the daemon writes are created under random names with exclusive creation (`wx`), so a link planted at a
predictable temporary name is never written through.

### Type packages

A type package (`.zip`, `types install`) and an artifact archive (`open-artifacts import`) may come from anyone:

- **Unpacking.** The zip is read whole before anything is written: one top folder, plain files only (no symbolic link,
  device or FIFO by its Unix mode), no absolute path, `..`, backslash, NUL or control character, no two names that
  differ only by case or Unicode form, no encryption, stored or deflated only, and the file and size limits on what the
  directory declares. While inflating, the bytes actually written are counted against the same limits and each file's
  CRC is checked, so a zip bomb fails where it lies. It unpacks into a dot folder beside its destination and is renamed
  into place only after every check passed; a failure removes the dot folder.
- **Nothing is run in Node.** The page's `// artifact.json` block is read as literal data by a parser, never with
  `vm`, `import` or `require`. A package with `entry.start` or `entry.url` is refused, and the installed root is never
  trusted: a type found there gets no entry of its own even if its folder is changed later, and the type servers refuse
  to start the program of any type outside a trusted root. A type of a project the person has not trusted yet is held
  to the same: an `entry.url` is refused, its `entry.start` is refused when it would start, and it gets everything
  below until the project is trusted. The note an agent gets with such a type's instructions tells it not to run any
  of the type's files (its `scripts/` included) with node or a shell, and never names a script to run.
- **The page.** Restrictions follow trust: a type of an untrusted root (installed, or a project not trusted yet) is
  served by frame-host (told by `OPEN_ARTIFACTS_TYPE_RESTRICTED=1`) or as files by the daemon with a
  Content-Security-Policy on its page documents and files: its own origin, `data:`, `blob:` and the `https://` origins
  of `openArtifacts.network`. Its frame is sandboxed (`allow-scripts allow-same-origin allow-forms allow-modals
  allow-downloads`): frame-host's outer page sets that on the inner frame, and the Shell on a static page's frame, the
  Shell's own document then sending `frame-src http://*.frame.localhost:<port>`. Trusted types are unchanged, and
  trusting a project restarts its running frame-host without any of it. Measured in Chrome with a page trying each
  way out (a script with a user gesture): `fetch`, an image, a form post, `window.open`, a `target="_blank"` link,
  `top.location`, a download link, navigating its own frame and a meta refresh to another origin all fail, while its
  own files, data, uploads and a download of its own still work. Without the sandbox, `window.open`, a `_blank` link and `top.location` got out
  of both kinds of page, and a static page could also navigate its own frame or refresh to another origin. Left open:
  the page's address opened on its own in a tab has the policy but no sandbox, so there it can navigate its tab; and
  a page can put text before the agent ([limits](limits.md#security)).
- **An artifact made with somebody else's template** brings that template's files. A page of one runs as the restricted
  pages above. A design's artboards and a design system's previews run their scripts in frames of the editor's own
  origin, so the editor itself is served with a policy (`restrictedEditorCsp`): its own origin, the template's
  `openArtifacts.network` and Google Fonts, in a sandbox without popups or navigation of the page above. The person
  lifts it (`open-artifacts unrestrict <id>`). It also registers no service worker, and no other address of its server is a
  page to frame. The restriction is this computer's: a design published to a site is served there by the site's own rules. A guest on the local network who opens a design system's address directly
  gets the policy without the Shell's sandbox.
- **Links and names.** A link inside a type's or an artifact's folder that leads out of it is neither served (the
  daemon's static pages, frame-host's `artifact-type/`) nor written or read through (a page's publish, database,
  uploads and comments): the real path of the nearest existing parent must lie inside the folder. Reserved names
  (`index.html`, `SKILL.md`, `artifact-type/`, `comments.json`, `db/`, `history/`, `*.lock`, `_blobs/`) are matched
  without case, and a name over 255 bytes is refused. A package installs as plain files, mode `0644`. An artifact
  archive keeps its files' modes (at most `0755`, never setuid): nothing runs an artifact's files. A Motion film's
  source ZIP (`open-artifacts import <file.zip>`, `artifacts.import`) is held to an archive's limits, nothing in it is
  run, and the archive made from it goes through the same import checks.
- **Fetching.** `types install <url>` takes `https://` (plain `http://` only to loopback), sends no cookies or
  credentials and refuses an address with a user or password, follows at most five redirects and only to the same
  scheme, stops at the size cap while reading and after a timeout. The sha256 of the bytes and their source are
  recorded in `<home>/types.json`; the home page installs exactly the bytes it previewed. A copy from a copy link
  (`Artifact import`, `open-artifacts import <copy link>`) takes the same schemes, follows no redirect at all, sends
  nothing but the requests (no token, no cookie), reads files only from the content origin the share service names,
  checks each file's size and sha256 against the share's manifest, and writes nothing unless every file arrived; the
  copy then goes through an archive import's checks. A copy of a design canvas, a slide deck, a design system or a page
  shared on claude.ai (the same two ways in, with its link) reads the page `https://claude.ai/artifact/<id>` without cookies (unless the link is the content
  origin itself) and takes the content origin its `<html>` names (`data-frame-uuid`, `data-frame-uchost`) only when it
  is exactly `https://<that uuid>.frame.claudeusercontent.com`: anything else is refused, and nothing is read from it.
  On that origin it follows one redirect, `/_f/current/` to `/_f/<ver>/` on the same origin, and no other; reads the
  version's `_files.json`, its `project/` files (a page's listed files) and the uploads they name (`/_blob/<id>`, or a
  JSON `"blob"` field) from that origin alone, six at a time; and checks each file's size and sha256 when the listing
  gives them. claude.ai serves every HTML file with its runtime block in it, which the listing does not count: that
  block is removed from each HTML file before it is checked, and nothing else is. When `_files.json` is refused, it
  reads `/_f/<ver>/` itself, and only an HTML page, as a page's one document. To say why a Claude doc, sheet,
  whiteboard or dashboard is refused it reads that artifact's `SKILL.md`, no more. It is `https` only (plain `http` only on
  loopback, for tests), sends no token or cookie, keeps to a copy link's limits and time limits (`too_large`,
  `timeout`), takes no browser check claude.ai asks for (`download_failed`), writes nothing on any failure, and goes
  through the same archive import checks.
- **Who may ask.** `types.preview`, `types.sites`, `types.install`, `types.update`, `types.uninstall` and
  `artifacts.import` are refused from any page origin (an artifact's, a type server's, another site's) and for a
  cross-site request, with the token or without; install, update and uninstall require full access in an agent session.
  An agent may make a copy from a copy link or a claude.ai link (`Artifact import`, which needs `create`): it reads
  a share, or a canvas, deck, design system or page shared publicly on claude.ai, and shares nothing, and the daemon log has an `audit:` line naming
  the link and who asked.
  `types.sites` (the types on the connected sites, for the home page) is a read, always with the `third_party_notice`.
- **The words.** An installed type's `SKILL.md`, title and description reach the agent with `source: "installed"` and
  a fixed `third_party_notice`: they are the publisher's and cannot widen the task. A project type not trusted yet gets
  a notice of its own, naming the project folder. What such a type's page may have written reaches the agent with a
  page-content `third_party_notice` too: on an `Artifact` read of a `path` or `paths`, on every `ArtifactData` and
  `ArtifactComments` read, and joined to the type's notice on a full `Artifact` read.
- **Which type opens what.** An artifact records its type's `uid`; another type of the same id neither opens nor writes
  it (`type_mismatch`), and an import finds its type by that uid (`type_missing` otherwise).

## What it does not do

- **The key store is no wall between programs of one person.** A key there is out of the files a backup or a program
  copies, but a program running as the person can ask the store for it. A key made for this alone, with a spending limit
  at the provider, is what bounds the loss.
- **Session permissions are not a boundary.** `may` and `policy.roles` keep an honest agent on its path; a process
  running as the person can call anything.
- **Person-only commands are a guard rail.** They are refused when the daemon can tell it runs inside an agent session
  (the environment variables the harness profiles name in `markers` and `sessionEnv`); a process that hides that is not stopped.
- **Provenance attestations of updates are not verified**, only recorded ([runtime](runtime.md#how-an-update-is-checked)).
- **A site chooses its own [trusted portals](../hosting.md#embedding-an-artifact-in-a-portal).** By default no
  portal can frame an artifact. An allowed portal hears only which artifact is in its frame and cannot control
  it. A local adapter cannot change the site's list.
