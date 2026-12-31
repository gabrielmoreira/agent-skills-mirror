# Embed reference

[中文](embed.zh-CN.md)

This page lists the messages between an artifact's Shell (or the home page) and the app that shows it, and the API of
`@openartifactsai/harness-kit/embed`. The types are in `packages/protocol/src/shell.ts` (`HostToShell`, `ShellToHost`,
`HomeToHost`). For how to use them, read [Showing pages in your UI](../integrating/embedding.md).

## Channels

A [portal displaying a site artifact](../hosting.md#embedding-an-artifact-in-a-portal) uses neither channel.
Its iframe sends `shell_hello` to the portal's origin (not to `*`) on each load and when the title changes, with the
artifact's address on the site in `artifact`. It sends nothing else and ignores `host_hello` and `goto`.

| Mode | How messages travel |
| --- | --- |
| Frame | `window.postMessage` between your page and the Shell's iframe. The Shell sends `shell_hello` to `*`; every later message goes to the host's origin only. |
| Top-level view | Through the daemon. The Shell, loaded with `?oa_view=<ticket>`, claims the ticket; what it says reaches your adapter as `shell.event`; you answer with `shell.command`. A host whose origin cannot be declared (a `file://` page) may load the ticketed address in its own iframe: that Shell also talks through the daemon, and neither greets nor hears its parent frame. |

Every message is an object with the key `openArtifacts` naming it. Host protocol version: `1` (`HOST_PROTOCOL`). Text
fields are cut to 8000 characters (`MAX_HOST_TEXT`).

Before the rename (0.22 and earlier) the key was `openArtifact`. The Shell, the home page and the kit send both keys, and
read a message that has only `openArtifact` as if it had `openArtifacts`, so a host on an older kit and a newer Shell (or
the other way round) still understand each other. Write `openArtifacts`; a Shell from before the rename may also send an
artifact as `open-artifact://artifact/<id>`.

## Host → Shell

| Message | Fields | |
| --- | --- | --- |
| `host_hello` | `caps` (`sessions?`, `toolbar?`, `artifacts?`, `message?`, `switcher?`, `home?`, `browser?`), `agentName?`, `harness?`, `protocol?`, `theme?` (`scheme`, `accent?`), `destinations?` (`id`, `label`; at most 8), `library?` (`harness?`, `workspace?`), `sidebar?` (`true` shown, `false` hidden), `shown?` (`false` while you have put the view away and keep it loaded), `language?` (a BCP 47 tag; what is none is left out) | the answer to `shell_hello` or `home_hello`; send it again when the theme changes (a theme without `accent` takes back the accent an earlier one set), your sidebar opens or closes, you put the view away or show it again, or the person switches your app's language |
| `goto` | `hash` | show this place; the Shell answers with `place`. One sent while the artifact is still loading is kept and followed once it can be (the last one wins; Shells up to 0.40.3 lose it) |

`caps.sessions`: you can start and open sessions. `caps.toolbar`: you draw your own toolbar, so the Shell hides its
close button. `caps.message` (the home page only, with `artifacts`): the page is shown beside a conversation, and you
put a message into it; the start form then offers **Start in this conversation** and no other agent. `caps.switcher`:
your app lists and switches artifacts itself, so the Shell's title menu has no "Switch artifact" (with "All artifacts").
`caps.home`: your app has a home to go back to (its library), so the Shell's bar starts with a home button left of the
title and has no close button at the right; the home button sends `close`, as the close button does (asking first when
leaving loses work). It is ignored with `caps.toolbar`. `caps.browser`: you open pages in the computer's browser and
your view opens no tabs of its own, so the title menu offers "Open in browser", which sends `open_browser`, in place of
"Open in new tab". `caps.artifacts` (home page only): a click on an artifact sends `open_artifact` instead of
navigating. `library` (home page only): list only that harness's artifacts (by the owner session's harness), or that
folder's: the owner session works in it, the artifact's folder is under it, or the artifact was made for a project the
folder is in or holds (so an artifact kept in the person's Open Artifacts folder is still listed for its project).

## Shell → host

| Message | Fields | Declared host only |
| --- | --- | --- |
| `shell_hello` | `version`, `protocol`, `artifact`, `id`, `title`, `type` | |
| `shell_ready` | `artifact` | |
| `new_session` | `prompt`, `artifact` | `prompt` is empty to an undeclared host |
| `open_session` | `session` (or `null`), `harness` | |
| `close` | — | |
| `place` | `artifact`, `hash` | |
| `comment_summon` | `text` | `text` is empty to an undeclared host |
| `open_external` | `url` (`http(s)` only) | yes |
| `open_browser` | `url` (`http(s)` only) | no: it goes to any host that set `caps.browser` |
| `sidebar` | `show` (`true` or `false`) | no; only to a host whose `host_hello` had `sidebar` |
| `saved_file` | `path` (absolute) | yes |
| `saved` | `state` (`saved`, `saving`, `unsaved`, `reconnecting`, `readonly`, or `null`), `leaveLosesWork` | |
| `model_use` | `artifact`, `source`, `running`, `calls`, `tokens` (or `null`), `approx` | yes |
| `model_notice` | `artifact`, `source`, `scope` (`type` or `all`) | yes |

`place` comes after `shell_ready`, whenever the place changes, and in answer to `goto`. A place is the type's own
fragment: a slide (`#slide-…`), a doc heading, a sheet (`#page=…`), a whiteboard element (`#element=…`), a design's
page, playing screen or preview (`#page=…`, `#play-…`, `#preview-…`), or for a page
the `#name` of the view it shows (letters, digits and `._~-`; not `#comment-…` nor the Shell's own `#sidebar`,
`#settings`, `#customize`, `#upgrade`, `#downloads`). `goto` opens the panel of a page that hides the element with that
id (a closed `<details>`, an unselected tab, a view behind the page's own buttons). When nothing has the id, the name's
words, joined with `-`, find a part of the page: a button of its navigation, a tab, a heading or a section
(`#open-orders` for the heading "Open orders"); a page that draws a view for each fragment itself is left to do so.
`saved` comes after
`host_hello` and whenever the page's save state or `leaveLosesWork` changes; `state` is `null` before the page reports
one and while another page loads. `leaveLosesWork: true` means closing now loses work: ask before you close the view.
An older Shell sends no `saved`.

One more message comes from the harness kit, not from a Shell: `view_ended` (no fields), on `on('shell')`, for each
view of a connection that dropped and could not be taken back, once the adapter is connected again (see
[View tickets](#view-tickets)).

Data accepts `#<id>` with 1 to 128 ASCII letters, digits or characters from `._~-`. The Shell fragments above
and the `#comment-` prefix are reserved. `#view-inline` and `#view-pieces` select embedded views. For a dashboard
opened at a card fragment in an outer iframe, the Shell adds `dashboard_view=part` to the editor URL. In a normal
browser tab or an already open full editor, the fragment navigates within the dashboard.

Design accepts `#page=<id>` and `#page-<id>` (a page of the canvas), `#artboard-<name>` and `#play-<name>` (an artboard,
named as the editor's own links name it). It reports `#page=<id>` while the canvas shows and `#play-<name>` while a
screen plays in Prototype view. Opened at `#artboard-<name>` or `#play-<name>` in an outer iframe, the Shell hides its
bar and adds `design_view=part` to the editor URL: the editor shows that artboard alone, view-only. An interactive one
plays and reports `#play-<name>`, following the screens its links reach; any other reports `#artboard-<name>`. There,
`goto` to another artboard moves it, and a page or an artboard not on the canvas leaves it and sends the place again.
`#preview-<name>` asks for the same view in an outer iframe or not (the Shell hides its bar and adds
`design_view=part` at any level), and reports `#preview-<name>` for every artboard it shows. In a normal browser tab
or an already open full editor, the fragments navigate within the canvas; there `#preview-<name>` plays the artboard
as `#play-<name>` does.

Motion accepts `#page-<id>`, `#version-<id>`, `#watch` and moments such as `#t2.5`. A page or version
can include a moment or watch mode, as in `#version-vnight1-watch-t3`. A page link opens a cut from
that group. The film reports its selected version and watch mode in `place`. The time in a link is a
one-time seek. Returning to the original with editing tools sends an empty `hash` to clear the old place.

`open_browser` comes from "Open in browser" in the title menu (offered with `caps.browser`): open `url` in the computer's
browser. `url` is the Shell's own address with the place the page shows (the last `place`, else the address's own
fragment), without the view ticket `oa_view`. Unlike `open_external`, an undeclared host gets it too: it carries only the
address you framed and the place that `place` already tells you.

`model_use` and `model_notice` come only while the Shell bar is hidden (`?toolbar=0`, an inline view; `caps.toolbar` alone does not hide it),
where the bar's AI mark and its notice cannot show. `model_use` comes when a page's model call starts and when it
ends: `source` is the model source by name, `running` the calls running now, `calls` and `tokens` today's for this
artifact (`tokens` is `null` when the source reported none), and `approx: true` when some of those token numbers are
estimated. `model_notice` comes when a page starts using a model without asking, because its type's permission
(`scope: 'type'`) or "Always allow" (`'all'`) let it; the bar would say so with "Manage" and "Not this page". Show it
your way, and send the person to the Shell page (its AI models panel) to change it. With the bar hidden and no
declared host, the Shell shows that notice over the top of the page instead.

## Home page → host

| Message | Fields |
| --- | --- |
| `home_hello` | — (sent to `*` on load) |
| `home_ready` | — |
| `open_artifact` | `url`, `id`, `title`, `type`, `message?` (only with `caps.message`, at most 8,000 characters, `MAX_HOST_TEXT`: the person pressed **Start in this conversation**; show the artifact and put this into the conversation in their name) |
| `open_session`, `new_session` | as from the Shell |

## Artifact page → Shell: initial view and saving

An editor using `@openartifactsai/runtime` can request several capabilities at once. If the Shell answers none
within 1.5 seconds, the editor falls back to its local provider. A long task on the page's thread, which a Shell of
the same site shares, counts for at most 0.3 seconds of that wait. Any `cap_grant`, including a refusal, confirms
that the Shell handles these requests. Each `use()` then waits for its own reply for up to 10 seconds by default,
measured from the call. A refusal or timeout returns `null` for that capability for the rest of the page load.

The page's `connectShell()` connection from `@openartifactsai/runtime` sends `ChromeReport` with
`report(...)` (chrome protocol 1). These reports are between the artifact page and the Shell, separately from the
host messages above.

- `peers` and `following` describe the people present and the selected guide. When `leading` is present the people menu can send `{cmd: "lead", on: true}` to invite others or `false` to withdraw. `{cmd: "follow", key}` selects a peer by key or stops with `null`.
- `shareNotice` has `tone: "warning"`, `text` and an optional `action: {id, label}`. Choosing it closes Share and sends `{cmd: "share_notice", action: id}`. The only action ids are `publish` and `sources`. The page rechecks permissions and current state.
- `comments.annotate: true` says comment mode offers mark tools (pen, box, ellipse, arrow, line, numbered step, text) as well as picking a place. The Shell then calls its button "Comment or mark" and may send `{cmd: "comments_mode", on: true, tool}` with `tool` one of `pick`, `pen`, `rect`, `ellipse`, `arrow`, `line`, `step`, `text` (`ANNOTATE_TOOLS`); a page that does not report it gets no `tool`.

- `ready: false` keeps the Shell's loading cover over the initial view. Send it before the frame loads, then
  `ready: true` once the view is restored. Omitting `ready` also shows the page. Once a document is shown, later
  `false` reports cannot cover it again; the Shell lifts the cover after `CHROME_READY_TIMEOUT_MS` (10 seconds)
  even if the page never becomes ready.
- `saved: 'saving'` includes edits waiting for a debounced write. The Shell shows “Saving…” only after 500 ms.
  Use `saved: 'unsaved'` for a failed save, and leave `saved` out when there is no save state to report.
- `shellArtifactId()` and `ShellConnection.artifactId` read the stable `open_artifacts_id` from the framed page's
  URL, or return `null` outside the Shell or without an id. Use it to key remembered page state instead of a
  cloud-host page path whose token changes on each reload; it is not an authorization credential.

## A page that embeds an artifact (`open_artifacts_embed=1`)

On this computer a page artifact can show another artifact inside one of its elements (`use('embed')`, see the page
type's `capabilities.md`). The page's runtime frames the other artifact's Shell,
`/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1` (with `open_artifacts_card=read` when the page asked for it view-only,
`path` for a page other than the first, `open_artifacts_host=<id>` with the embedding artifact's id, which the page gets
as `embed.host()`, and the part's fragment or the route), in a closed shadow root of the element. That Shell talks with
the page that frames it over four messages of its own:

| Message | Direction | Fields | |
| --- | --- | --- | --- |
| `embed_input` | page → Shell | `input` (JSON of at most 256 KB, `MAX_EMBED_INPUT_BYTES`, or `null`) | after each `shell_hello`, and when the input changes |
| `embed_size` | Shell → page | `height` (px up to `MAX_EMBED_HEIGHT`, or `null` for the embed's own height), `fills: true` with `null` when the page is as tall as whatever frame it gets, optional `tall` for a numeric height. `tall.shape` is the positive height-to-width ratio of the content. `tall.across` and `tall.room` give the combined side margins and available height in units of frame width. All three must be finite. Invalid hints are discarded. | as the embedded page reports it |
| `embed_emit` | Shell → page | `data` (JSON of at most 64 KB, `MAX_EMBED_EMIT_BYTES`) | as the embedded page sends it |
| `embed_part` | Shell → page | `found` (boolean) | `false` when the part the address names is not there, `true` when it is back |

- The Shell takes `embed_input` only when its address has `open_artifacts_embed=1`, it holds no view ticket, and the
  message comes from its parent window. The origin of that message is the one `embed_size` and `embed_emit` go to.
  Until an `embed_input` came, the Shell keeps the last height and the first 32 messages.
- The Shell passes `embed_input` on to its page frame (again after each load of it), and the page's `embed_size` and
  `embed_emit` up. Only a page artifact's inner shell reads `embed_input`; it hands it to the page as `embed.input()`.
- The embedding page is an undeclared host: it answers `shell_hello` with a `host_hello` carrying only `theme`, so an
  artifact made from a type takes the page's scheme (a page artifact keeps its own colors). Where adapters declared
  origins, it is refused and the embed keeps the viewer's scheme.
- An embedded Shell hands its page no board port, and its page cannot embed again (`nested`).
- `embed_part` comes from an editor whose address named a part (`#artboard-…`, `#play-…`, `#page-…`, `#slide-…`):
  design, whiteboard, motion and slides, and from a page shown in an embed or a card, about its `#name`. An editor
  judges once its content has loaded, waits until the part has been gone for a second and nobody is typing or dragging
  in it, and says `found: true` as soon as the part is there again. A new document in the frame counts as found. The
  embedding page keeps the frame, out of sight, under a line and Open. A live card on a canvas on this computer
  (`open_artifacts_card=read` or `edit`) hears the same message from the Shell it frames.
- A live card's Shell also sends `embed_escape` (no fields) to its parent window: Escape was pressed in the page and
  nothing there took it (not typed in a field, not prevented, and it closed and changed nothing). A board takes the
  keyboard back on the card. The Shell of a page embedded in a page sends none.
- A board can take more of what a live card's page has no use for. See [below](#a-live-card-on-a-board).
- With `open_artifacts_card=read`, a page artifact's inner shell adds `card=read` to its requests: the server serves it
  as a viewer that may only view, so saves, data writes and comments are refused.

### A live card on a board

A board, a canvas or a deck that shows an artifact as a live card (`open_artifacts_card`) says which input it takes, and
the card's Shell passes on that input when the page made nothing of it. Validators: `cardTakesOf`, `cardKeyOf`,
`cardGestureOf`.

| Message | Direction | Fields | |
| --- | --- | --- | --- |
| `card_ready` | Shell → board | none | when the Shell starts: the board answers with `card_takes` |
| `card_takes` | board → Shell | `takes`: `keys`, `wheel`, `zoom`, `drag`, each `true` or left out | after `card_ready`, and when it changes |
| `card_key` | Shell → board | `key`: an arrow key, `PageUp`, `PageDown` or `' '` | the page did not use the key |
| `card_gesture` | Shell → board | `gesture`: `kind` `wheel` (`x`, `y`, `dx`, `dy`), `zoom` (`x`, `y`, `dy`), `drag-start` (`x`, `y`, `screenX`, `screenY`), `drag-move`, `drag-end` or `drag-cancel` (`screenX`, `screenY`) | the page had nothing to scroll, zoom or drag there |

- `x` and `y` are shares of the card's width and height, from 0 to 1. The steps of a drag give only the place on the
  screen, since the card moves with it.
- A page uses a key when it is typed in a field, when a control or a scrolling box at the focus answers it, or when a
  listener prevents it or changes the page. It uses a wheel turn when something under the pointer can still scroll that
  way, and a drag that starts on a control, on text or on what can be dragged or edited.
- A board takes a message only from the card's own window and origin, and the Shell takes `card_takes` only from its
  parent.

### On a site

On an Open Artifacts site the page cannot frame the other artifact's Shell: the page's frame is on a content domain,
and the app's `/a/<id>` may only be framed by the app itself. So the page's own Shell draws the embedded Shell over the
page, at the element's place, and the page's inner shell tells it where. The page gets only a key (`{overlay: key}`),
never the other artifact's id, title or address. Validators: `embedOverlayOf`, `embedEventOf`, `embedRectOf`.

| Message | Direction | Fields | |
| --- | --- | --- | --- |
| `embed_frame` | inner shell → Shell | `key` (`EMBED_KEY`), `id`, `type`, `title`, `part` (`''` or a fragment), optional `path`, `editable`, `scheme` (`light` \| `dark`), `input` | when the page shows an embed, and again when its scheme or input changes |
| `embed_place` | inner shell → Shell | `key`, `rect` (the element's box in the inner shell's viewport, px), `clip` (the part of it that shows, or `null`), `inert` (the page is in comment mode) | when any of them changes, and for every key when the page's frame moves or resizes |
| `embed_drop` | inner shell → Shell | `key`, or `null` for every key | when the page removes an embed, and with `null` when the page's frame loads another document |
| `embed_event` | Shell → inner shell | `key`, `event`: `hello`, `size` (`height`, `fills`), `emit` (`data`), `part` (`found`), `refused` (`reason`), `scroll` (`dx`, `dy`) | passed to the page for a key it holds |

- Only a site's Shell draws overlays, and only from its own content frame. It holds at most `MAX_EMBEDS` (12) and
  refuses another (`too_many`; the page's runtime then gives it the place of one that is out of view), its own artifact
  (`self`), any while it is itself an embed (`nested`), and an `embed_frame` it cannot take (`bad_call`).
- The Shell builds the overlay's address itself: `/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1` on its own origin,
  plus `open_artifacts_card=read` when `editable` is false, `path`, the embedding artifact as `open_artifacts_host`, and
  `part` as the fragment. The site answers that request
  with `frame-ancestors 'self'` (and the portals) and checks the viewer's access as for any `/a/<id>`.
- Between the two Shells, on the same origin, the messages of this computer travel: `shell_hello`, `embed_size` and
  `embed_emit` and `embed_part` up, `host_hello` (theme only) and `embed_input` down. The embedded Shell opens that channel only when
  its parent is on its own origin, and posts to `location.origin`. The outer Shell takes a message only from that
  overlay's window and origin.
- The overlay has its own footer (kind, title, Open). It takes the pointer only while the part that shows is at least
  160 × 120 px and has not moved for 500 ms; until then a shield over it swallows clicks. In comment mode (`inert`)
  it lets every press through to the page. While the inner shell's own views cover the page (comment mode, the
  comments list, a card or composer, the problem card), it sends every place with `clip: null`, so no overlay hides
  them.
- A wheel or touch scroll over the overlay comes back to the page as `scroll` (`dx`, `dy`), and the page's runtime
  scrolls the element's scrollable ancestor (or the document) by that much.
- An overlay the person had the focus in stays for 5 seconds after its `embed_drop`, out of sight and out of reach, so
  that what they typed last can be saved.
- The frame core resolves a link with the viewer's own access: an artifact the viewer may not open is `not_found`, and
  a share link to the page gives its guest none of the artifacts it embeds (only those they may open anyway).

## Who is a declared host

The Shell reads `GET /api/open-artifacts.embed` (`hosts`: the origins connected adapters declared in
`caps.open.origins`) and judges the origin that sent `host_hello`:

| Verdict | When | Effect |
| --- | --- | --- |
| declared | a connected adapter declared the origin, or the Shell runs in a view opened with a ticket (top-level or framed) | everything |
| refused | adapters declared origins, but not this one | `host_hello` is ignored; a host this origin made while no list could be read is dropped |
| undeclared | no adapter declared any origin, or no list could be read yet | empty `prompt` and `text`; no `open_external`, `saved_file` or destinations |

The list is read again for each `host_hello`. A read that fails after one succeeded is judged by the last list read,
so a declared host stays declared through a theme change while the daemon is slow. When two hellos are in flight, the
later one's answer stands.

## View tickets

| Rule | Value |
| --- | --- |
| URL parameter | `oa_view` |
| Use | once, by the connection it was issued to |
| Unclaimed after | 2 minutes |
| A Shell that reloads may come back within | 30 seconds |
| A Shell may come back after `view.resume` within | 2 minutes |
| Commands queued before the Shell connects | 32 |
| Views per adapter connection | 64 |
| `shell.event` order | as the Shell said them: it sends one at a time, the next once the daemon took the last |

A ticket ends with its adapter connection, unless the harness takes the view back. When the connection drops or the
daemon starts again, the Shell in the view stays on screen and asks until it may come back. The adapter, connected
again, calls `view.resume` with the view, its `embed_url` and the session that `host.open` named, if any. From the
ticket the daemon tells whether it gave it to this harness for this artifact and session; if so, the view goes on with
the new connection, and its Shell says `shell_hello` again, then `shell_ready`, its place and `saved`. The answer is `not_found` for a ticket of another release of the daemon or
of another port, for one that no Shell used, and when the artifact is gone. That view has ended: nothing it says reaches
the adapter, and `shell.command` answers `not_found`. Open a new one with `view.open`.

The harness kit takes back each view that it has heard from, and says `view_ended` for the others and for those the
daemon refused (`onViewEnded` of `embedArtifact`). A program on the [stdio bridge](../integrating/non-node.md) calls
`view.resume` itself after `bridge.state` says `connected`.

## When the service starts again

The address of a page inside the Shell stays the same when the same release of the service starts again. A page left
open goes on where it was: the built-in editors save what was changed while the service was down, and nothing loads
again. (A call that a page's own script made meanwhile has failed, as the script was told.)

The address is another one after an update of the service, after a change to the type's files, or when the home's
`home-key.json` is gone. A Shell left open notices (the daemon's event stream opens again, or the page's server does not
have the page) and asks for the address anew:

- Nothing unsaved: the page opens at its new address, without a reload of the Shell. A page in full screen waits until
  it leaves it.
- Changes that were not saved: the page stays as it is. A line at the top says so, with **Reload** (a doc says it in its
  own banner and keeps the changes for the reload).
- Another version of the service: the whole Shell loads again, except in a view opened with a ticket.

A Shell framed at a port the daemon no longer uses cannot be helped from inside: load `viewUrl(url)` again when
`on('state')` says `connected`.

## `embedArtifact(target, options)`

`target` is an iframe (frame mode) or a transport `{ send(command), onEvent(listener) }` (a view opened with a ticket, also when your iframe shows it).

| Option | |
| --- | --- |
| `url` | `viewUrl` (frame) or `embed_url` (view); set as the iframe's `src` when it differs |
| `agentName`, `harness`, `toolbar`, `switcher`, `home`, `theme`, `destinations`, `sidebar`, `shown`, `language` | what `host_hello` says; in a frame `language` also goes on the address (`lang`) |
| `onReady(info)` | `info`: `artifact`, `id`, `title`, `type`, `version`, `protocol` |
| `onOpenSession({ session, harness, artifact })` | sets `caps.sessions` |
| `onNewSession({ prompt, artifact })` | sets `caps.sessions` |
| `onCommentSent({ text })` | |
| `onPlace({ artifact, hash })` | |
| `onClose()` | the `close` message (with `home`, the home button sends it) |
| `onOpenExternal(url)` | default: `window.open` |
| `onOpenBrowser(url)` | sets `caps.browser`; the `open_browser` message |
| `onSidebar(show)` | the `sidebar` message; only with `sidebar` set |
| `onSavedFile(path)` | |
| `onSaved({ state, leaveLosesWork })` | the `saved` message |
| `onViewEnded({ artifact, place, unsaved })` | `view_ended`; only with a transport, once: ask for a new view. It does not come for a view that was taken back: that one is `ready` again (`onReady`) |
| `onModelUse({ artifact, source, running, calls, tokens, approx })` | the `model_use` message (bar hidden, declared host) |
| `onModelNotice({ artifact, source, scope })` | the `model_notice` message (bar hidden, declared host) |
| `capture()`, `saveThumbnail(jpeg, artifact)` | thumbnails: 2 s after ready, then after a place change at most once a minute; the daemon keeps the first one that shows the artifact |
| `onError(error)` | a callback or a thumbnail failed |
| `window` | the window to listen on |

Returns `{ artifact, place, ready, saved, goto(hash), setTheme(theme), setSidebar(shown), setShown(shown), setLanguage(language), url(), destroy() }`. `setSidebar`,
`setShown` and `setLanguage` send `host_hello` again when what they say changed. `url()` is the Shell's address with
the last place and without a ticket or the app's language.

## `embedLibrary(iframe, options)`

Options: `url`, `view` (`templates`: the Templates view alone, at `?view=templates#templates`), `template` (with it: open
on `<slug>@<marketplace>`), `harness`, `workspace`, `agentName`, `theme`, `language`, `onOpenArtifact(artifact)` (sets `caps.artifacts`),
`onOpenSession({ session, harness })`, `onNewSession({ prompt, artifact })`, `onReady()`, `onError`, `window`. Returns
`{ setTheme(theme), setLanguage(language), destroy() }`.

## `withLanguage(url, language)`

The address with `lang` set to the language, over the one it has; for a view that loads the address you give it. An
address that does not parse, or a language that is none, comes back as it was.

## Snapshot view

For a page that mounts the Shell's `App` itself to show a read-only snapshot to anyone with a link
([how](../integrating/embedding.md#a-read-only-snapshot-for-anyone-with-a-link)). The boot's part is in
`packages/protocol/src/library.ts`; the actions' part in `packages/shell/src/shell/snapshot.ts`.

`ShellBoot.snapshot` (`ShellSnapshot`): present, the bar is a snapshot view and the Shell reads the boot as
`typeServer: { role: 'viewer' }`.

| Field | |
| --- | --- |
| `brand?` | `{ label, href, logoUrl? }`: the home link at the left, an icon the size of the bar's buttons (same tab). `logoUrl` absent: a house. `label` is its accessible name and tooltip, not shown beside it. `href` and `logoUrl` must be an `https:`/`http:` URL or a path on this origin, `label` 1–120 characters; otherwise there is no link |
| `updatedAt?` | ISO 8601: "Updated 27 minutes ago" as the first line of the title's menu (not a row: it takes no focus), the full date and time as its title; a time that does not parse is left out |

`setSnapshotActions({ main?, menu? })` sets what the bar offers beyond the boot; called again, it replaces both (a run
in progress is let go and the button is idle). No effect outside a snapshot view.

| Field | |
| --- | --- |
| `main?` | `{ label, icon, run({ progress }) }`, or `null`: the main action. `run` may return a promise; while it runs the button is busy (`aria-busy`, "Working…" or the last `progress(text)`) and a press does nothing; it settles idle, or failed when it throws or rejects (the error's message, else "Didn't work — try again"), and a press runs it again |
| `menu?` | rows of the menu the title opens, in order, under the updated line: `{ label, icon?, href }` (an `<a>` with `target="_blank"` and `rel="noopener noreferrer nofollow"`; an unsafe address drops the row), `{ label, icon?, run() }`, or `{ separator: true }` (kept only between two rows). With no rows and no `updatedAt`, the title is plain text |

The bar, left to right: the home link, the title, "Read-only" (quiet text, only for screen readers on a narrow bar),
then the main action at the right. The title is a button with a chevron that opens the menu below it, aligned to its
start; Escape closes the menu and gives the focus back to the title, and the arrow keys move through the rows.

Data attributes for tests: `header[data-shell-snapshot]`, `a[data-shell-snapshot-brand]`, `[data-shell-title]` (the
title button, or plain text when there is no menu; its text is the title), `button[data-shell-snapshot-menu]` (the same
button), `time[data-shell-snapshot-updated]` (in the open menu), `[data-shell-snapshot-readonly]`,
`[data-shell-snapshot-main="idle|busy|failed"]`.

## Details kept by the page

For a page that mounts the Shell's `App` itself for a type server's boot
([how](../integrating/embedding.md#edit-details-on-a-type-servers-own-shell)), in
`packages/shell/src/shell/details-host.ts`. `setDetailsHost(host)` says how the page keeps the artifact's details;
called again, it replaces what was set, and `null` takes the details off the Settings page. No effect on a Shell with a Library.

| Field | |
| --- | --- |
| `thumbnail?` | the thumbnail shown at first: an address an `<img>` loads, or `null` for none |
| `thumbnailPicked?` | that thumbnail was picked in Edit thumbnail (Use original is offered) |
| `rename?(title)` | keeps a new title (trimmed, 1–200 characters). Absent: the title has no Edit. A doc's title is renamed by its page either way, and a rename its page could not save is a failed save too |
| `pickThumbnail?(picture)` | keeps a picked thumbnail (a 1200×630 JPEG `data:` URL), or with `null` goes back to the page's own; returns `{ thumbnail, thumbnailPicked }`, what shows now. Absent: no thumbnail on the Settings page, and no Edit thumbnail in the title menu |
| `viewPicture?({ width, height, hash? })` | a PNG of the current view at that size (CSS pixels) and place: Take screenshot. Absent: none |

A callback that throws or rejects is a failed save: the page says so and keeps what was typed or chosen, and nothing it was
given is shown. With no field but the first two, the Share panel has no Settings page.

## Remote pages

`remotePolicyOf`, `remoteGate` and the types `RemotePagePolicy`, `AllowRemote` are exported from the kit's main entry
for apps that gate remote pages themselves ([remote types](../integrating/remote-types.md#showing-a-remote-page)).
