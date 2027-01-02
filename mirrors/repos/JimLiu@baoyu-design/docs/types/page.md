# Page

[中文](page.zh-CN.md) · [All artifact types](../artifact-types.md)

**Page** is a free HTML page: one complete document the agent writes itself, kept as `index.html` in the artifact's folder with any files it loads beside it. It opens as a live local page you use and comment on. Use it for small interactive things no other type fits: a widget or tool, a calculator, a mini game, an explainer page, a poll, checklist or sign-up sheet that remembers what people do on it. It also takes a web page you give by URL to translate, rebuild or keep a copy of.

> **When NOT to use Page:** Don't use it for a slide deck ([Slides](slides.md)), a UI design or landing page to iterate on ([Design](design.md)), a dashboard from data ([Data](data.md)), a document ([Docs](docs.md)), a spreadsheet ([Sheets](sheets.md)) or an animated film ([Motion](motion.md)).

## Key features

- **Your own page, whole**: no template, framework or build step. The page's `<title>` supplies the initial name. A [library rename](../library.md#rename-an-artifact) keeps the HTML intact and lasts until the page's title changes.
- **Runtime capabilities you declare**: the page asks `window.openArtifacts.use("db")` (`window.claude` is the same object, for pages written for claude.ai; their `room.sendToClaudeSession` reaches the artifact's agent session, as `room.sendToAgentSession` does) for a small shared database, uploads, a file to save, who is viewing, live messages between open views, comments, one of your model sources (`sample`) and tools of your connectors (`mcp`). Only what the agent declares is granted, and you allow models and connectors yourself.
- **Camera, microphone and other devices, when you allow them**: a page the agent declares them for can use your camera, microphone, speech recognition, location, motion sensors, MIDI devices or a shared screen. Nothing is on until you say **Allow** in the dialog its first call opens; the page then reloads, so press its button once more. **Permissions** in the title menu takes a device back, or lifts a **Decline**. Screen sharing has no dialog of its own: the browser asks which screen each time. Open Artifacts Desktop gives the camera, the microphone and your location to the artifacts on your computer, and macOS asks you once too. For MIDI devices, screen sharing, speech recognition, motion sensors, or a page of a site, use a browser.
- **Live updates**. When `index.html` or the declaration changes, the page you are looking at stays on the screen until the new version has drawn, and you keep your place by the words you were reading, even when text or pictures are added above them. What you scroll or type while the new version loads carries over, and a change waits a moment for text you are still composing with an input method. After a request you sent from the Ask pane, the page goes to the largest change, unless you have scrolled, pressed or typed something since. Pictures and styles that a lost connection cut off come back by themselves. The active text field keeps your draft and selection even in a background tab if its `id` stays the same. A new default or a value the page supplies takes precedence. Sensitive fields are excluded. A form the agent builds puts back every field you filled in, never a password, card number or key. Database writes show in every view at once. A page can hand its own state to the next view (`window.openArtifacts.hot`), or take a change without reloading.
- **Where you left off**. In the same browser, a page opens again where you had scrolled to; a link to a section or a comment goes there instead. The place is found by what was at the top of the window, so after a large edit it can land a little off. This stays in your browser; a page shown inside a card, a frame or another app keeps none.
- **Your other artifacts, live in it**: a page can show another of your artifacts (a dashboard, a doc, a deck, another page), or one part of one, running inside one of its elements (`embed`), instead of a copy redrawn by the agent. You can make it view-only there. A link to a heading shows that section, and a link to a screen of an app-like page opens that screen. It works on this computer and on a site, with the artifacts of that same place.
- **Views you can link to**: a page that shows its views by `#name` (`#q3-costs`) puts the name in the Shell's address as you move between them, so a reload or a copied link opens the same view.
- **Goes to what is folded away**: a link to something inside a closed note, an unselected tab or another view of the page opens it there, by the page's own buttons. While you comment, no button of the page is pressed.
- **Links stay useful**: an email or phone link opens in its app, unless the page did something else with the click. A link or a form that leads to a page the artifact does not have, or that would post somewhere, says so and leaves you where you are.
- **Quiet when put away**: when an app closes the panel an artifact is in and keeps it loaded, a page's sound and video pause, and go on when you open it again. A tab in the background of your browser plays on.
- **Found by what it does**: the library's search and the agent's `Artifact list` match a page's `<meta name="description">` as well as its title.
- **A picture of its own**: a page can name its library and share thumbnail, with one for the dark scheme (`<link rel="artifact-thumbnail" href="thumb.png">`); one you pick in [Edit thumbnail](../sharing.md#title-and-thumbnail) still wins on this computer. A site you publish the page to shows the named one in its library too.
- **Comments**: with `comments` declared, threads are kept beside the page and answered by the agent.
- **On a site too**: a page published to a site (self-hosted Node, or Cloudflare) runs there for everyone it is shared with, each person on a page host of their own; the database, comments and uploads sync both ways with this computer.
- **Pictures and sound from your own sources**: the agent can make the page's pictures, or a spoken clip it plays, with the sources you set up in **Settings → Models** ([Media](../settings.md#media-sound-pictures-and-video)). The files sit in the page's folder, under `media/`.
- **Music, sound effects and video clips from your own sources**: with those sources set up, the agent can make a tune, a sound or a short clip the page plays, and the page itself can ask for one while you use it (`use("media")`: `music`, `sfx`, `video`), the first time of each kind with your permission. A video clip takes minutes and costs more than a picture.
- **Sends an article to WeChat**: one part of a page, animated SVG included, can go to the drafts of your WeChat Official Account ([Send a page](../send.md#send-a-page)).
- **Prints as a document**: **Share → Export → PDF**, or ⌘P (Ctrl+P), prints the page itself, laid out for paper ([Print a page](#print-a-page)).

## How to use (for users)

```text
/open-artifacts page a unit converter for cooking measures
/open-artifacts page a team lunch poll that remembers everyone's vote
/open-artifacts page a small memory game with emoji cards
```

Ask in plain words too ("make me a widget", "做个小游戏"): with no type word, the agent chooses `page` from quickstart's catalog when nothing else fits.

**Share > Export** saves a page as a PDF, with the browser's print dialog, or as Markdown: its headings, text, lists, tables,
code and links as they are now, with what you typed or ticked. Passwords, card numbers and other private fields are left out,
as is any field with `autocomplete="off"`. A page that declares export formats of its own offers those instead.

### Translate or rebuild a web page

```text
/open-artifacts page translate https://example.com/blog/post into Chinese, animations included
/open-artifacts page keep a copy of https://example.com/pricing that works offline
```

The agent carries the page over rather than redrawing it: it opens the page in a browser, scrolls through it so every
picture loads, and downloads the page's pictures, SVGs, fonts, stylesheets, video and scripts into the artifact's
folder. Animations come over with the stylesheets; an interactive part keeps the original's markup and takes its
numbers and timing from the original's scripts. Only what you asked for changes (the words, for a translation), and a
line on the page names the original and links to it. When it has finished, the agent compares the copy with the
original section by section and tells you what did not come over: words inside pictures, a part that needed the
site's own server, or a file too big for a Cloudflare site (over 16 MB). The copy holds someone else's work: it is
marked as a copy and never passes for the original site.

An agent with no browser of its own has Open Artifacts capture the page: headless Chrome on your computer loads it,
with none of your cookies or sign-ins, scrolls through it, takes screenshots, and downloads its files into the
artifact's folder ([Mirror a web page](#mirror-a-web-page-capture)). A page behind a sign-in captures as its sign-in
page; when headless Chrome is blocked (HTTP 403) or sign-in is required, you or the agent can save the rendered HTML
from a normal browser and hand `html_file` (and optional `collected_file`) to `capture` to mirror its assets offline.

### Print a page

Open **Share → Export** and press **PDF**, or press ⌘P (Ctrl+P on Windows and Linux) with the page in front. The browser's print dialog opens with the page alone; choose **Save as PDF** there for a file. For the print the page is laid out anew, and it is as you left it once the dialog is closed:

- What scrolls inside the page (a list, a side panel, a chat) is printed to its end. What would only appear as you scroll down is there too; an answer or a menu you have not opened stays closed.
- A table or a chart wider than the paper is made smaller to fit, down to half its size.
- A deck that shows one slide at a time prints every slide on a sheet of its own, on its side. The slide on show is printed as you see it.
- A dark page prints in its light colors when it has them, and what you drew in white on it in dark lines.

The page has about two seconds to get ready. If no print dialog can open where you are (some apps' built-in browsers), the Shell says so: open the page in a regular browser tab. **File → Print** in the browser's own menu prints the page alone as well, but as it stands on the screen.

### Bring a page over from claude.ai

A page Claude made on claude.ai without a type (an HTML artifact) is one self-contained document, so Open Artifacts can make a local copy of it as a page. On claude.ai, share the page with anyone who has the link and copy the link from its Share menu (`https://claude.ai/artifact/<id>`). Paste it to your agent ("import this: https://claude.ai/artifact/…"), or run:

```bash
open-artifacts import https://claude.ai/artifact/<id>                      # into your Open Artifacts folder
open-artifacts import https://claude.ai/artifact/<id> --folder ./quiz      # into a folder of your choice
```

Without an agent, paste the link into **Import from link…** in the home page's **New** menu (`open-artifacts open`; in
Open Artifacts Desktop the tab bar's **+** menu, or **File > Import from Link…**) and choose **Make a copy**: the copy goes into your Open Artifacts folder and
opens. When it leaves something out, the dialog says what before the copy opens, and **Open** opens it. Another kind
of claude.ai artifact is refused in the dialog, which says how to bring a Claude doc, sheet, whiteboard or dashboard over instead.

- The copy is a new page artifact of this computer, named from the page's `<title>` (`claude-page` without one); an agent opens it for you. Changing it changes nothing on claude.ai.
- The page must be shared publicly, with anyone who has the link; otherwise the copy is refused (`not_found`). Ask its owner to share it that way.
- What comes over: the document claude.ai serves, as the copy's `index.html`, without the runtime claude.ai puts into it (the block from `<!-- frame-runtime -->` to `<!-- /frame-runtime -->` right after `<head>`, or at the very start of a file written without one). A page Claude built with files beside its `index.html` (its script in `app.js`, say) comes over with each of them at the same path, every HTML file of it without that runtime too, and each checked against the size and sha256 claude.ai lists for it. A page written without a `<head>` of its own keeps the one claude.ai wraps it in. Pictures and files it loads from claude.ai's uploads (`/_blob/<id>`) become the copy's own uploads; one claude.ai no longer has is left out, and the answer names it. Here the page runs on this computer's runtime: `window.claude` is the same object as `window.openArtifacts`.
- What does not: the capabilities the page declared on claude.ai and the data it stored there, and comments. A page that calls `use()` gets `null` for every capability until capabilities are declared here: the answer says so in a note, and an agent declares the ones the page needs ([The `capabilities` argument](#the-capabilities-argument)).
- Fonts claude.ai serves to the page through its runtime do not come over: text set in them shows in another font.
- Pages, [design canvases](design.md#bring-a-design-over-from-claudeai), [slide decks](slides.md#bring-a-deck-over-from-claudeai) and [design systems](design-system.md#bring-a-design-system-over-from-claudeai) copy this way. A Claude doc, sheet, whiteboard or dashboard is refused (`unsupported`): its content stays on claude.ai, and what its link shares is only Claude's editor. The answer says how to bring it over instead ([Docs](docs.md), [Sheets](sheets.md), [Whiteboard](whiteboard.md), [Data](data.md)). Another kind is refused too, and the answer says what it is.
- `https://claude.ai/code/artifact/<id>` and the page's content address (`https://<uuid>.frame.claudeusercontent.com/…`) work too; anything after `#` or `?` is ignored.
- Nothing of yours is sent: no sign-in, no cookie. Any failure writes nothing. When claude.ai asks for a check that only a browser passes, the copy cannot be made just then (`download_failed`): try again later.

## How to use (for agents)

- **Type ID**: `page` (`type_url: "open-artifacts://type/page"`)
- **Storage model**: the folder itself. `<root>/index.html` is the page; other files beside it are served by relative URL. `<root>/db/` holds the database (one JSON file per document), `<root>/_blobs/` uploads, `<root>/comments.json` comments. The declared capabilities are kept in the artifact's record and in `<root>/.artifact.json`.
- **Runtime**: served by `frame-host` in page mode, on the artifact's own origin (`<id>.frame.localhost`). The type folder has no `index.html`; its manifest says `openArtifacts.style: "page"`.
- **From a web page**: a URL to translate, rebuild or copy is carried over, never redrawn. The agent reads `reference/from-a-page.md` first: capture the rendered page and every file it loads, bring the pictures, SVGs, fonts, stylesheets and scripts into the folder, change only what was asked, name the source, compare with the original ([Translate or rebuild a web page](#translate-or-rebuild-a-web-page)). An agent with no browser of its own runs the `capture` action, which does the capture and the downloads on this computer ([Mirror a web page](#mirror-a-web-page-capture)).
- **From claude.ai**: a link to a page shared publicly on claude.ai becomes a page artifact with `Artifact {action: "import", source: "https://claude.ai/artifact/<id>"}`, with no capabilities declared. When the result's `notes` say the page asks for capabilities, declare the ones it uses (`Artifact {action: "publish", url, capabilities: {…}}`); the notes also name any upload left out ([Bring a page over from claude.ai](#bring-a-page-over-from-claudeai)).

### Workflow & commands

| Task | Under daemon (MCP tools) |
| --- | --- |
| Create, declaring capabilities | `Artifact {action: "publish", type_url: "open-artifacts://type/page", title, capabilities: {"db": true}, open: "after_first_write"}` |
| Write the page | Your file tools into `root`, or `Artifact {action: "publish", url, files: {"index.html": "…"}}` |
| Change the declaration | `Artifact {action: "publish", url, capabilities: {…}}` (files may be left out) |
| Read or write its database | `ArtifactData {action: "list" \| "get" \| "set" \| "batch", url, …}` |
| Look at it | `Artifact {action: "call", url, name: "snapshot", args: {width?, height?, scheme?, scroll?, screens?, compare_capture?, hovers?, clicks?, wait_ms?, after_ms?}}` |
| Check the article part | `Artifact {action: "call", url, name: "article"}` |
| Write the article part as files | `Artifact {action: "call", url, name: "export", args: {format: "article", out?, title?, links?, pictures?}}`, or `{facts: true}` |
| Mirror a web page into the folder | `Artifact {action: "call", url, name: "capture", args: {source, width?, index?, html_file?, collected_file?, screens_dir?}}` |
| Generate a picture or a spoken clip | `Artifact {action: "call", url, name: "media", args: {kind: "image", prompt, aspect?}}` or `{kind: "speech", lines: [{text}]}`. A page has no uploads, so the files land in its folder under `media/`, and each `ref` (`media/image-1.png`, `media/line-001.mp3`) is the relative URL for `<img src>` or `<audio src>` |
| Generate music, a sound effect or a video clip | The same call with `{kind: "music", prompt, seconds?}`, `{kind: "sfx", prompt, seconds?, loop?}` or `{kind: "video", prompt, seconds?, aspect?}` (video answers as a task); each `ref` goes in `<audio src>` or `<video src>` |
| Answer comments | `ArtifactComments` |

There is no standalone type CLI: a page needs the daemon to be served.

### The `capabilities` argument

Open local pages reload when their capability declaration changes, even if no page files change.

| Given | Means |
| --- | --- |
| left out | Keep the current declaration. |
| `{}` | Declare none: only `artifact` and `permissions`. |
| `{"db": true, "assets": {}}` | The whole set from now on (replaces the previous one). |

`capabilities` is only for page artifacts: any other type answers `invalid_argument`. Values are `true` or an object of options (`false` declares nothing). The result of `publish` repeats the declaration in `capabilities` and, in `notes`, names any capability that only answers with an error here (`tts`, `paste`, and `mcp` declared as `true` alone), a declared connector this computer has not set up, or a capability that does not exist.

The devices are `camera`, `microphone`, `speech`, `geolocation`, `motion`, `midi` and `screenshare` (`{"camera": true}`; `{"optional": true}` declares one without ever asking). The page uses the browser's own calls for them, and its frame is given a device only once the person allowed it, for that artifact alone. What they allowed is kept in `grants.json` (on a site, in the viewer's browser).

Capabilities served on this computer: `db`, `artifact`, `assets`, `downloads`, `comments`, `user`, `room`, `permissions`, `network`, `sample`, `mcp`. With `sample` declared, `await sample(prompt)` asks one of the person's model sources to write; the person allows each page first in a dialog the first call opens, and until then calls reject `not_granted`. `{"sample": {"images": true}}` also lets a call carry pictures, which the page side makes smaller before they leave. `{"sample": {"webSearch": true}}` lets a call ask the model to search the web (`await sample(prompt, { webSearch: true })`) and get back the pages its answer cites (`sources`). Only your own API key at some providers can search. The search words go to an outside search service, the provider charges for each search, and a call makes at most 5; the dialog says so, and asks again about a page you allowed before it searched ([Settings](../settings.md#web-search)). `permissions.state('sample')` tells whether the page may call without asking, `permissions.request('sample')` asks ahead of a call, and `permissions.manage()` opens the person's AI models panel; there, refusals of the same code in the same minute show as one row with ×N. An agent app's command line that can still read files while it writes (Codex, Cursor) can be allowed for one page at a time only, and is never picked first. On a site, `sample` uses the viewer's own key, added in the same dialog and kept in their browser; a site set to `OA_SAMPLE=off` answers `tools_unavailable` ([Hosting](../hosting.md#pages-and-editors-that-ask-a-model)). With `mcp` declared tool by tool (`{"mcp": {"servers": [{"server": "github", "tools": ["search_issues"]}]}}`, or `host:<name>` for a connector an agent app lends), `mcp.callTool(server, tool, input)` calls a tool of a connector you set up; `listTools`, `describeTool`, `watchTool` (polls, never asks) and `invalidate` are there too, and read-only answers can be cached in the view. You allow each connector for that artifact only, on its first call, in a dialog that lists its declared tools, and you confirm each call of a tool the connector does not mark read-only (once, always for that tool, or for every declared tool), seeing its whole arguments and their size; arguments over 64 KB are refused (`bad_request`) without a dialog. One confirmation of an artifact is open at a time. "Don't allow" has the focus, and a refusal rejects `not_granted`; for 30 seconds after "Don't allow" that tool is refused again without asking. An artifact runs 4 connector calls at once, 16 more wait, and 3600 run an hour; past them a call rejects `rate_limited`. The panel is then called **AI models and connectors**: it lists the connectors the page may use, with call counts (never arguments or results), and **Stop allowing**. `permissions.state('mcp:<server>')` tells without asking. On a site connectors are not served: every call rejects `server_not_connected`. With `network` declared, `await network.origins()` lists the external origins granted by the host to the type. The built-in page type has an empty list. Database snapshots are immutable, and unchanged documents keep their identity across listener updates. `embed` needs no declaration: `embed.render(element, {slug: 'art_…#part'})` shows another artifact of the same computer or site, or one part of it, live in a `div` or `section` of the page (12 at most; `editable: false` makes it view-only, the embedded page's writes refused; `input` passes JSON to a page made to be embedded, which reads `embed.input()` and answers with `embed.emit()`); the element's own children show where it does not run. A doc shown this way takes `input: {tab, tools: 'writing'}` (the tab to show, changed without loading the doc again, and the writing tools kept in sight) and tells the page its word counts and save state as the person types. With `artifacts` declared (`{"artifacts": true}`), `artifacts.info(link)` reads another of your artifacts without showing it (its title and type, and a doc's tabs with each one's word count and revision) and `artifacts.watch(link, fn)` follows its changes; it is yours alone, on this computer, and never reads the text. What each one does is in `artifact-types/page/reference/capabilities.md`, with TypeScript declarations beside it.

### On your local network

A page is shared on your network like the other types: **Share** → **This network**, or
`Artifact {action: "share", url, lan: true, role: "viewer"}` when you allow the agent to share
([Share](../sharing.md)). The links, the three roles, the guest's name and removing a guest work the same way.

- **Its address**: guests open `http://<this computer's address>:<port>/…`, and the page itself loads from a second port
  of the same address, so that its scripts stay apart from the controls around it. A firewall that lists ports must let
  both through. The second port opens while the page is shared and closes when you stop.
- **Roles**: a viewer reads, a commenter also comments, an editor also writes the database, uploads files and changes
  the page's own files (frame level `admin`), as on a site. `db` rules apply. The page learns a guest's name only when
  it declares `user` with the `profile` scope.
- **What stays yours**: your models, connectors and media sources, the other artifacts a page embeds, and your agent's
  session are never used for a guest, an editor included. There `use("media")`, `use("embed")` and `use("artifacts")` are `null`, `sample`
  rejects `tools_unavailable` and `mcp` rejects `server_not_connected`.
- **Plain http**: browsers keep some things for https and for this computer. At a network address a page has no camera,
  microphone or location, no clipboard access, no service worker and no `crypto.subtle`. `crypto.randomUUID()` works.
- **When a guest changes the page**: what you had allowed it (models, connectors, media, devices) was for the page you
  knew, so it is taken back before the change is saved, and the page asks you again when it next needs one. From then on
  a permission for all pages does not cover this one, only one for the page itself. What you refused stays refused.

An artifact of a type you made or installed that runs as a page cannot be shared on the network yet. It can go to a site
that has the type.

### On a site

A page goes to a site (`open-artifacts publish <id>`, publishing by itself, or `Artifact share {cloud}` where the
person lets agents publish) when the site runs pages: its Link `hello` says `features.pages`. An older site, or one in
single-domain mode (`OA_CONTENT_SAME_SITE`) whose admin has not
[turned pages on](../hosting.md#page-artifacts-on-one-domain) (`OA_SAME_SITE_PAGES`), refuses it with `unsupported`, and
the page stays on this computer. The
Cloudflare host runs pages as the Node site does ([Page artifacts](../hosting-cloudflare.md#page-artifacts)).

- **Where it runs**: the artifact's content host frames the inner shell (`art-<id>.<content domain>/page/<page token>/`),
  and the inner shell frames the page on a page host of the viewer's own, `art-<id>--<opaque>.<content domain>`. The
  page host serves the page's files, read only; every write and capability call goes through the inner shell.
- **Levels**: viewer reads, commenter also comments, editor also writes the database and the page's files (frame level
  `admin`), owner does everything. `db` rules apply as here. Guests are marked as guests; the page learns names and
  emails only as the `user` declaration allows. With names allowed, a page an editor or the owner has open can also ask
  what role the people it lists have (`user.profiles(ids, { roles: true })`), up to 32 people a call.
- **Sharing controls** apply to open pages. When the owner turns off viewer exports, a viewer cannot use the
  built-in Print / PDF and Markdown exports or save files through the Page SDK. A commenter can manage a discussion they started
  and delete their own replies. Editors and the owner can manage all discussions. Viewers have no access to comments.
- **What syncs**: `index.html` and the files beside it, `db/`, `comments.json` and `_blobs/`, both ways. The
  declaration travels on its own: a change made here goes to the site, and one the owner makes there (the site's MCP,
  owner only) comes back; open pages reload with it.
- **Network**: the site's `OA_PAGE_NETWORK` decides it for every page: `self` (default), the page's own origin only;
  `https`, any https origin too, and `network.origins()` then answers `["https:"]`. `OA_PAGE_CDN_ORIGINS` lists CDN
  origins scripts, stylesheets and fonts may also load from (unset by default). On this computer the built-in page
  type runs without this policy, so a page that loads from a CDN works here and may not on a site.
- **Media on a site**: a page's `media` makes speech, transcripts, pictures, music and sound effects for the owner and
  editors only, with their own key kept in their browser or with the site's own source (a host plugin). Never video:
  a clip takes minutes, so `limits().video` says why and a call rejects `unsupported` (the agent makes the clip on the
  computer, and it syncs). Anyone else's call rejects
  `not_granted`; a site set to `OA_MEDIA=off` with no such source has no `media` (`use("media")` is `null`). What is
  made is stored as the page's uploads (`/_blob/…`) and syncs back with `_blobs/`
  ([Hosting](../hosting.md#pages-and-editors-that-make-media)). An agent makes media on this computer.
- **Not on a site**: snapshots (pictures) are made on this computer from the working copy, as for other types. An agent
  that only has the site's MCP gets a page address in their place, read-only and good for 5 minutes, to open with its own
  browser ([Remote MCP](../connecting-agents.md#remote-mcp)): `snapshot` takes `width`, `height` and `scheme` there.
  `capture` runs on this computer only: a site answers `unsupported`, because it never fetches a page for an agent.
  `article` and `export` do too, and so does sending.
- **Many embeds, and connectors' apps**: a long page may show any number of artifacts. Those near the view run, with the
  last 12 that left it; the others start again as you come near. Some tools of your connectors answer with an interactive
  page of their own, and a page that declares such a tool under `mcp` can show it (`embed.render` with `{server, tool,
  input}`). You are asked as for any connector call, the tool runs each time the embed starts, and nothing of the page is
  open to it.
- **Embeds on a site**: a page shows another artifact of the same site, and each viewer sees only the ones they may
  open themselves; the others are refused (`not_found`) and the element shows its own words. A site's page cannot
  frame the site, so the Shell draws the embedded artifact over the page, where the element is: the page's own menus,
  popovers and fixed headers do not cover it. The element is at least 160 × 120 px, and the embed takes clicks only
  while that much of it shows and once it has stayed in place for half a second; a wheel over it scrolls the page.
  While comments are open on the page, the embeds are hidden. The site lets its own app frame an artifact only for an
  embed ([Hosting](../hosting.md#a-page-that-embeds-other-artifacts)).

### Key rules for agents

1. Write one self-contained document: inline CSS and scripts or put them in files beside it; a CDN may not load. Write new code as plain scripts or modules, neither bundled nor minified; a project that already has a build step keeps it and writes its build into the folder.
2. Give it a `<title>` (short, in sentence case, or the person's own name for the thing as they wrote it), and right after it a `<meta name="description">` of two to four plain sentences (what the page is, what someone does on it, how it looks, other names for it). Keep the description true on every change, and name nobody in it.
3. Ask for each capability with `await window.openArtifacts.use(name)` and handle `null`.
4. Keep state that must last or be shared in `db`, not `localStorage`.
5. Never write `.artifact.json`, `db/`, `history/`, `comments.json` or names starting with `.` or `_` yourself.
6. `artifact.publish(html)` from the page replaces `index.html` only if nobody else changed it since that view loaded (else `conflict`); every view reloads. A page that sends its own `outerHTML` gets back the file it was written as: the runtime served in its `<head>` is not saved.
7. Design it: nothing styles a page for you. Read the type's `reference/design.md` before writing the page (start from the subject and its real content, colour and type as tokens with a dark set, system fonts or font files beside the page, typography proximity and CJK–Latin spacing rules, works from 360px wide, complete when loaded, designed loading and empty states), `diagrams.md` before a drawn figure and `charts.md` before a chart.
8. Look at it before handing over: `Artifact {action: "call", url, name: "snapshot", args: {width: 400, height: 900, scheme: "dark"}}` returns the path of a PNG of the page (see below); also one read of what the page stored, and `name: "info"` for its files and declaration. For a small new page, fix what is broken in one pass (for a chart page the look goes to the chart, and a calculator-like page may also run its calculation once as a pure function); for a page carried over from an existing URL, follow the section-by-section comparison in `reference/from-a-page.md` (`compare_capture`, `hovers`, `clicks`, `after_ms`).
9. When a reload would lose something (a game under way, a long form), the page registers `hot.snapshot(() => state)` and starts through `hot.ready(start)`. Restoring a draft does not fire an `input` event. Use these hooks to restore form state and update controls such as the Save button. Use `hot.accept(update => …)` to take a change in place ([`hot`](../../artifact-types/page/reference/capabilities.md)). For example, when `update.changed` contains only `scores.json`, call `update.adopt()` and fetch the new scores without resetting the view. A page with fields to fill in ends its `<body>` with the field-keeping script `SKILL.md` gives (an `id` on each field; fields for secrets and fields that save or send as they change left out of its selector). A page whose script holds that state keeps it with `hot` instead, never with both.
10. When changing a page, what people saved must still load: keep `db` shapes, `localStorage` keys and ids, or convert them. Data over about 100 KB goes beside the page as `.csv` or `.json` and is fetched.
11. Route on `#name` only for views worth linking to; `#comment-…`, `#sidebar`, `#settings`, `#customize`, `#upgrade` and `#downloads` belong to the Shell.
12. A thumbnail only when you ask for one: a PNG or JPEG next to the page, roughly 1200×630 and no bigger than 1 MB, named by `<link rel="artifact-thumbnail">` within the first 8 KB of the page's `index.html`, plus one with `media="(prefers-color-scheme: dark)"`.
13. A comment names the element it is on by its `id`, else by a selector ([Where a comment is](#where-a-comment-is)): give the parts people will talk about an `id`, and keep it when you change the page.
14. To show one of the person's artifacts in the page, embed it (`embed.render`, [`embed`](../../artifact-types/page/reference/capabilities.md)): never redraw it and never write an `iframe` for it. Give the element words or a link of its own for where embeds do not run, and a height for an artifact made from a type.
15. **Generated media.** Your instructions start with what you can generate now. Use a picture or a clip only where the page needs one, and refer to it by its `ref`, a relative URL. Each call spends the person's account.

### A picture of the page (`snapshot`)

`Artifact {action: "call", url, name: "snapshot", args?}` draws the page in headless Chrome on this computer and answers `{image, images, width, height, scheme, bytes, outline, clickable, problems, note}` (plus `screen_offsets` with `screens`/`compare_capture`, `pairs` with `compare_capture`, and `motion` with `after_ms`); `image` is the path of a PNG under `<root>/_agent/snapshots/` (the last 40 are kept), and `images` lists it with one more for each screen, hover, click, or delayed frame that ran. `outline` lists the page's landmarks in that view (headers, sections, headings, tables, forms, images, buttons), each with its place, size, type style and words. `clickable` lists what can be clicked in the page (tabs, buttons, checkboxes, options, links within the page, and anything else drawn with a pointer cursor), one selector a line, with what it says or its state after ` — `. `problems` lists what a person would see is wrong: a file of the page that did not load (a picture, a font only a stylesheet names, a script; by its path and status), console errors, script errors, sideways scrolling and text cut off by the box it is in. When `_agent/capture/capture.json` is present, `problems` also flags carry-over defects: requests still hitting the original site (ignoring files intentionally `left_out`, such as embedded iframes) and captured `assets/css/` stylesheets the page never loaded. The runtime's own requests are left out, and a file from another site this computer did not reach is marked so: offline, the page may be fine for the person. Every character in the page's text that shows nothing (zero-width, direction marks, tag characters) is written out as its escape (`\u200b`). A page whose shell did not answer gives no outline. Every artifact of a page-kind type has it, your own types included.

| Argument | Values | Default |
| --- | --- | --- |
| `width` | 320 to 3840 | 1440 (or capture width with `compare_capture`) |
| `height` | 240 to 2160 | 900 (or capture height with `compare_capture`) |
| `scheme` | `light` or `dark` (the page's `prefers-color-scheme`) | `light` |
| `scroll` | Vertical pixel offset (`>= 0`) or a CSS selector scrolled into view before taking the picture | top |
| `screens` | `true` (up to 12 screens) or an integer `1`–`12` to photograph a long page from top to bottom, stepping screen by screen or spaced evenly when the page is taller than the screen limit (cannot be combined with `scroll`, `hovers`, `clicks`, `after_ms` or `compare_capture`) | none |
| `compare_capture` | `true` to photograph at the exact viewport size and scroll positions of `_agent/capture/capture.json`, returning `pairs: [{screen, y, original, current}]` (cannot be combined with `screens`, `scroll`, `hovers`, `clicks` or `after_ms`) | `false` |
| `hovers` | Up to 10 selectors (combined with `clicks`) hovered in turn with a real mouse move, a PNG after each | none |
| `clicks` | Up to 10 selectors (combined with `hovers`) clicked in turn inside the page, a PNG after each: a line of `clickable` (`role=tab[name="Pricing"]`, `role=button >> nth=1` for the second), `text=<words it shows>` (`text="Save"` for exactly those words) or a CSS selector. The answer then has `outline_after` and `clickable_after`: the page's words and what can be clicked once they are made | none |
| `wait_ms` | Extra settle delay in milliseconds (0 to 5000) before the first picture | 0 |
| `after_ms` | Wait this many milliseconds (100 to 5000) after the first picture, take a second PNG, and report `motion: {after_ms, changed}` (whether the pixels changed) | none |

- **Hovers and clicks, as a mouse would.** Each hovered selector is scrolled into view and receives a real mouse move; each clicked selector is scrolled into view and clicked in the middle of what it finds on screen. It waits up to 2.5 seconds for the element to show, be enabled (for clicks) and not be covered, and gives the page 0.7 seconds to answer before its picture. Hovers run before clicks; the first action that cannot be made is named in `problems` and ends the list. What the actions brought (a script error in a handler, text cut off in the tab it opened) is listed as `after the actions: …`.
- **It only reads.** The snapshot is a visitor of its own with your view of the page: it can read the database, files and comments, and every write is refused. A page that writes as it loads (a visit counter, a seed) shows that write refused in the picture, where you would see it succeed.
- **Nobody sees it.** It is no participant for other open views, reloads none of them, wakes no agent, and its pictures are not served, archived, duplicated or synced to a site.
- **It does not wait forever.** The picture is taken once the page has drawn; an artifact with no `index.html` is pictured with its empty state, and a page that has not started within 8 seconds with its "did not start" card.
- **This computer only.** It needs Chrome, Chromium or Edge (`OPEN_ARTIFACTS_CHROME` names another); without one the answer is `unsupported`. A page published to a site is drawn from its working copy here; a site makes no pictures.

### Mirror a web page (`capture`)

`Artifact {action: "call", url, name: "capture", args: {source, width?, index?, html_file?, collected_file?, screens_dir?}}` mirrors the web page at `source` (an
`http` or `https` address) into the page artifact's folder, for an agent that has no browser of its own
(`from-a-page.md`). In direct mode (`source` alone), headless Chrome on this computer opens the page at `width` (320 to 3840, default 1440) × 900,
waits for the network to be quiet, scrolls to the end so lazy pictures load, takes a screenshot of each screen from the
top, and runs the collector of `from-a-page.md`. Then it downloads every file the page shows (its `inPage` list) and
points the stylesheets and the rendered page at the copies.

When headless Chrome is blocked by the site (HTTP 403 / anti-bot check) or the page requires a sign-in you already have
in your own browser, pass `html_file` (the saved rendered HTML on this computer, such as `document.documentElement.outerHTML`
or Chrome's "Webpage, Complete" HTML beside its `_files/` folder), optionally `collected_file` (the JSON from running
`from-a-page.md`'s collector in that browser), and optionally `screens_dir` (a folder of per-screen PNG screenshots
saved by that browser, with an optional `screens.json` specifying offsets `[0, 900, …]` or `{width, height, offsets}`).
`capture` then parses `html_file` on `about:blank` without sending Chrome to the site, copies relative local sibling
files into `assets/`, downloads remaining remote assets via Node, imports the browser screenshots into
`_agent/capture/screens/` so `snapshot` `compare_capture` works identically, and rewrites the stylesheets and HTML the
same way.

| Where | What |
| --- | --- |
| `assets/css/`, `js/`, `fonts/`, `img/`, `media/`, `files/` | The page's files, under their own names, by what they are. Each stylesheet's `url(…)` and `@import` point at the copies. |
| `_agent/capture/source.html` | The rendered page: every `src`, `srcset`, `href`, `poster`, `data` and `url(…)` pointed at its copy (paths relative to the folder, as `index.html`'s), scripts off (`type="text/plain"`, the original in `data-captured-type`), no `<base>`, `<meta>` CSP, `integrity` or loading hints to the site; links to other pages keep the site's address. |
| `_agent/capture/screens/01.png`, … | The original, up to 12 screens from top to bottom (spaced evenly when the page is taller than 12 screens, in direct capture). |
| `_agent/capture/capture.json` | The collector's lists, screenshot scroll offsets (`screens`), script classification (`scripts: {app, third_party}`), animation/hover/figure clues (`motion`), every file written and every one left out. |
| `index.html` | Written only with `index: true`; otherwise never touched. |

It answers `{url, title, lang, source, index?, written, left_out, screenshots, scripts, motion, manifest, counts, notes?, limits, note}`:
`written` lists each file's path, address, kind and size, `scripts` splits captured JS into `app` vs `third_party` (known analytics/tag/chat vendors), `motion` summarizes `@keyframes`, `:hover` rules/selectors, active animations, `:root` custom properties and major figure/canvas/video regions, and `left_out` lists each file not kept with its `reason`:
`css_only` (named only by stylesheet rules that match nothing on the page), `embedded_page` (an iframe, which keeps
its address), `private_address`, `too_large`, `total_limit`, `file_limit`, `http_error`, `not_a_file` (an HTML or JSON answer where a
file was named: an error or sign-in page is never kept as a picture), `wrong_type`, `failed`, `timeout` or
`not_saved`. Each list holds at most 100 entries in the answer (`truncated: true`); `capture.json` has them all.

- **Limits.** 16 MB a file (the most a Cloudflare site takes), 100 MB and 400 files in all, about a minute in all (`html_file` up to 32 MB, `collected_file` up to 16 MB).
  A page that answers an HTTP error, or that is no web page, is refused in direct mode (with a hint to retry via `html_file` handoff).
- **Nothing of yours goes along.** Chrome starts with a fresh profile, and the downloads, made by this computer
  outside it, carry no cookies or sign-in. An address with a user name or password is refused. A page on the
  internet that names a file on this computer or its local network (a loopback or private address, directly or by a
  redirect) gets nothing from there (`private_address`), as Chrome refuses it too; a page served here may. In `html_file` mode, relative local sibling files are copied only when they resolve inside `html_file`'s own folder (never via `..` or symlinks escaping it).
- **It writes over nothing you changed.** `_agent/capture/` is replaced by each capture and is never served,
  archived, shared or synced. A file in `assets/` that an earlier capture wrote, unchanged since, is written again;
  any other file at that name is kept, and the copy takes the name with a short hash added.
- **This computer only.** It needs Chrome, Chromium or Edge (`OPEN_ARTIFACTS_CHROME` names another; `unsupported`
  without one). A site answers `unsupported`.

The agent then builds `index.html` directly from `source.html` and `assets/css/` as `from-a-page.md` says: checking `scripts.app` and `motion`, turning back on the scripts it keeps, wiring interactive parts with the original's numbers, making only the change asked for, adding the source line, and comparing with the original (`snapshot` `compare_capture`, `hovers`, `clicks`, `after_ms`).

### The article part (`article`, `export`)

A page whose `index.html` has exactly one element with `data-oa-article` can be [sent](../send.md#send-a-page). Both actions
read that element in headless Chrome, after the page has loaded and once the element has no `aria-busy="true"` (10 seconds
at most, then `failed`). Without such an element they answer `unsupported`; without Chrome, `no_browser`.

`article` says what the part holds and what WeChat would do to it:

```json
{"article": {"bytes": 602, "characters": 26, "pictures": 1,
  "counts": {"svg": 1, "animate": 1, "animateTransform": 0, "animateMotion": 0, "set": 0, "image": 1},
  "problems": [{"code": "svg_element", "severity": "error", "message": "WeChat removes <filter>, or what it does.",
                "count": 1, "sample": "<filter id=\"f\">"}]}}
```

An `error` is something WeChat removes, refuses or shows broken; a `warning` goes without harm.

| `code` | Is about |
| --- | --- |
| `id_reference` | `url(#…)`, `href="#…"`, `begin="a.end"` |
| `svg_element` | a filter, gradient, mask, clip path, pattern, `use` or `foreignObject` |
| `style_element`, `script_element`, `event_attribute`, `media_element` | `<style>`, `<script>`, `onclick`, and `<iframe>`, `<audio>`, `<video>`, `<mpvoice>` and other embeds |
| `xlink_href`, `fill_opacity_animation`, `picture_animation` | `xlink:href`; animating `fill-opacity` or a picture's address |
| `remote_picture`, `data_picture`, `picture_missing`, `picture_type`, `picture_size` | a picture of another site, in the text, not there, not PNG or JPEG, over 1 MB |
| `too_large`, `too_long`, `empty` | 1 MB of text, over 50,000 characters, nothing to send |
| `cover` | `data-cover` names no PNG or JPEG of the folder |
| `id`, `class`, `no_cover` (warnings) | ids nothing refers to, classes, no cover and no picture |

`export` has the arguments a doc's has for an article. `{facts: true}` answers `{facts: {title, digest, tabs: [], pictures,
properties?}}`, with the cover first in `pictures` and in `properties.cover`. `{format: "article", out}` writes `article.json`,
`article.html` and `pictures/` into the folder `out` (without it, `_agent/article/`). A page has one look and no Markdown:
`look`, `markdown`, `videos` and `pictures.maxWidth` are passed over. A picture that is missing, of another type or too
large is refused by its name, and so is an empty part.

### Design guidance

The type ships four short guides in `reference/`, beside `capabilities.md`, that the agent reads when the page calls for them:

| File | Covers |
| --- | --- |
| `design.md` | How much design a request wants (and checking the plan of a page with a point of view against generic looks), starting from the subject, tokens and both themes, type without remote fonts, layout down to phone width, the first frame and its loading, empty and cannot-save states, pages people operate (actions that need a click, `mailto:` and `tel:` links, forms, sideways carousels, a recurring event's dates), motion, wording and the tics of generated prose, the looks a generated page falls into, library versions, changing an existing page. Also what a page can say about its print: rules of its own for paper, where a sheet starts, a landscape sheet. |
| `diagrams.md` | When a figure is worth drawing, what to draw (the mechanism, the difference between options, labelled arrows), and how to hand-write it as inline SVG that follows the theme (Mermaid and DOT source is not rendered). |
| `charts.md` | Whether it is a chart at all, the form for each job, one honest scale, marks, colour by job with a second signal beside colour, hover and accessibility, drawing without a remote library. |
| `from-a-page.md` | A page made from an existing web page (a translation, a rebuild, a copy): capturing it as a browser renders it, listing every file it loads, bringing its pictures, SVGs, fonts, stylesheets and scripts into the folder, wiring a framework app's widgets with the original's own numbers, changing only what was asked, naming the source and comparing with the original. `design.md` does not apply to such a page. |

You can ask for any of it by name ("make it less generic", "add a diagram of the flow", "chart the votes by day").

### Where a comment is

With `comments` declared, the Shell's Comment button (or Alt+C) turns comment mode on: click any element of the page and
write. You can also:

- **Drag over anything but text** to comment on an area. Hold **Shift** to start on text. The agent reads what you marked in
  words, such as `Marked area: only heading row, body row 1 to 3 of 8`, and its box.
- **Select words** to comment on them. The agent gets a quote of up to about 400 characters. A longer selection keeps its
  beginning and end, and a list or table keeps the beginning of every item. When the same words stand there more than once,
  the quote says which ones you chose.
- **Hold Alt** and click, with comment mode off, to write one comment and go straight back to the page. A page that needs the
  key itself sets `data-comment-alt="off"` on its `<html>`.

A disabled button takes a comment too. So do the words over a canvas or video that fills the window. A page that holds the
pointer, as a game does, lets go of it while you comment and gets it back after.

Every thread is numbered: `#12` on its pin, in its card's header and in the comments list. Each comment also says
what it is on, for the agent, in the thread's `location`:

- `target`: the element: its `id` when it has one (`hero`), else a selector that finds it in the page
  (`main > section > p`, from the nearest `#id`, with `:nth-of-type(n)` only where a tag repeats), its kind
  (its `role`, else a word for its tag: `heading`, `paragraph`, `link`, `image`, `button`, …), its words (the first 80
  characters) and its box in page pixels: CSS pixels from the document's top-left corner, the scroll included, round
  the words for a heading or a paragraph.
- `space`: `{kind: "page", unit: "px", width: <the page's layout width then>, at: {file: "index.html", view?}}`, with
  `view` the page's `#name` view when one was showing.

The agent reads these as lines of the comment: `Comment: #12`, `Where: Spring sale (file index.html; heading "Spring
sale" (hero))` and `Target box: x 24, y 120, w 166, h 42, in page pixels`, and `ArtifactComments` `read` gives `target`
and `space` with the thread. A comment the page places itself with `anchorFor(element)` says the same; one on the page's
own anchor (`customAnchors`) names the element under its pin. Moving a pin takes the new place with it.

When the agent rewrites the page, a pin follows its words: a paragraph with a new section before it keeps its comment, also
after a small edit. An element's own `id` holds the comment as long as its words are nearly the same. When the words are gone,
or stand in several other places, the comment has no pin. Text that changes by itself, such as a clock or a score, keeps
its comment with `data-comment-live` on the element.

In comment mode, press **Tab** to reach text or an image and **Enter** to write a comment there. **Shift+Tab**
moves back. Controls and fields keep their keyboard behavior. The page keeps any tab stops you set yourself: **Enter** on
one of those writes a comment too, unless the page does something with the key. The focus goes back there afterwards.

To comment on particular words, select them with the mouse or the keyboard and press the **Comment** button that appears by
them: comment mode turns on with a new comment there, and the words are its label. Text in a field, or inside
`data-comment-pass`, offers none, and neither does a page that places its own pins (`customAnchors`).

A pin shows the first people to join the discussion. With four or more participants, you see two avatars and the
number of other participants, such as `+2`. The thread keeps its `#12` badge. A hollow dot means the comment is queued
for the agent. A filled dot means the agent has received it. The status clears after a reply or resolution. A comment whose
element was taken out of the page, is hidden, or is behind an open dialog has no pin. Nor does a comment on the page itself
while the page shows another of its screens. Click it in **All comments** and its card opens beside the
list, saying that what it was on is not showing on the page now. You can still read it, reply and resolve it there.
When it is on another slide of a slideshow the page made itself, the page turns to that slide: with the `goTo(index)` of
the element that holds the slides, or with the arrow keys. Slides are siblings with the class `slide`, `data-deck-slide` or
`aria-roledescription="slide"`.

If your page places its own pins with `customAnchors`, it can track drafts on string anchors by id without reading
their text. Use `open(id)` to resume one. The `posted` callback reports saved thread ids and `reveal` can ask the
page to show several overlapping pins together.

A page offers no mark tools (pen, shapes, text): the Comment button stays "Comment". The page runs in a frame of its
own, so marks drawn above it would trail the page while it scrolls, and only the page itself could take their picture.
You can still paste a reference image or screenshot from your clipboard (⌘V / Ctrl+V) directly into a comment or reply
box: it is stored alongside the comment under `_comments/` and passed to the agent when you send the comment.

### Keys and focus

- **⌘P** (Ctrl+P) prints the whole page, as Export › PDF does, from the page and from the Shell. A page that handles the
  key itself keeps it.
- **Escape** closes the comment card or list and ends comment mode, also while the page has the keyboard. The page keeps an
  Escape it handles (`preventDefault()`), one typed in a field, and one that closes its open dialog or popover.
- A button in the page that opened a question in the Shell (for the camera, say) has the focus again once the question
  closes. A field you were typing in has it again, with its caret, whenever the keyboard comes back to the page. A `focus()` the
  page calls before you have used it waits for that too, when the site around the artifact lets no frame take the focus.
- On a board's live card, a page that uses **Tab** itself (a code editor, a grid) can still be left with the keyboard:
  press Escape twice, then Tab.
- Where a phone's number pad has a comma, the comma types the decimal point in an
  `<input type="number" inputmode="decimal" step="any">`. A field of whole numbers (`step="1"`) takes no point.

### Comments sent to the agent

On a site the owner can let editors send comments to the owner's agent. If delivery fails after the comment is saved,
open that thread and send it again when permitted. Leave the text out to avoid posting it twice. A queued comment is
waiting for the agent to pick it up. If the page cannot confirm delivery, check the thread before you retry.

A page can register a listener with `comments.onSendToAgent(fn)`. Listeners run in registration order. Return `{ handled: true, reply }` to finish a send on the page, or `{ reply }` to let the comment go on to the agent. When no listener handles the send, the first nonblank reply (up to 500 UTF-8 bytes) is kept. The agent and the saved thread get the person's own comment, nothing the page adds.

### Importing capabilities from an ES module

A page module can import a capability by name. A declared database supplies its synchronous document and collection builders immediately.

```js
import db from '/_/openartifacts:db';
import use, { at } from '/_/openartifacts:use';

if (db.available) {
  const doc = db.collection('votes').doc('first');
  const stop = doc.onSnapshot(snapshot => render(snapshot.data()));
  window.addEventListener('pagehide', stop, { once: true });
}
const room = await use('room');
if (room.available) room.on('vote', renderVote);
```

`doc.set(data)` replaces the document. `doc.set(data, { merge: true })` keeps the fields `data` does not name, by the rules of `doc.update()`, and creates the document when there is none. Data that is not plain JSON is refused with `invalid_argument`.

`at(name)` returns a stable reference synchronously. The default `use(name)` waits for the frame handshake and resolves to that same reference. Use `available` to check this viewer's declaration and grant. Calls on an unavailable reference reject with `not_granted`. An explicit contract can be requested with `/_/openartifacts:db@0.2.92` or `at('db', {contract: '0.2.92'})`. The host accepts its current contract exactly. The page's existing `window.openArtifacts.use(name)` still resolves to its namespace or `null`.

A page written before the rename keeps working: `/_/openartifact:<name>` imports the same module as
`/_/openartifacts:<name>`, and `window.openArtifact` is the same object as `window.openArtifacts`.

TypeScript pages can import `at` and the default `use` from `@openartifactsai/server-sdk/frame/imports`. To use that specifier directly in a browser, place this import map before the page's module scripts. Both names then resolve to the host's accessor.

```html
<script type="importmap">
{"imports":{"@openartifactsai/server-sdk/frame/imports":"/_/openartifacts:use"}}
</script>
```

Check `ref.available` before using synchronous members such as `db.collection()`. The SDK types describe this host's page capabilities, including immutable database snapshots and the nullable sender identity in room events. Import `FramePageRuntime` from `@openartifactsai/server-sdk/frame/page-api` as a type when passing the injected runtime to a page component.
