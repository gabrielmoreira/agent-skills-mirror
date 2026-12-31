# Showing pages in your UI

[中文](embedding.zh-CN.md)

After reading this you can show an artifact's page inside your app, in a frame or in a top-level view, let in only the
addresses that belong to Open Artifacts, answer the Shell's requests, and keep thumbnails and places.

## How a page reaches your UI

When the agent shows an artifact (`Artifact {action: "open"}`, `publish` with `open`, or your own `oa.open(url)`), the
daemon calls `host.open` on an adapter of the owner's harness that declared `caps.open`. Your `open` callback gets:

| Field | What |
| --- | --- |
| `session` | the session that asked, or `null` |
| `url` | `open-artifacts://artifact/<id>`: keep this as the key |
| `viewUrl` | the Shell page, `http://127.0.0.1:<port>/a/<id>` |
| `embedUrl` | what a top-level view loads: `viewUrl` with a one-time ticket (`?oa_view=<ticket>`), or `viewUrl` for a frame host |
| `view` | the ticket, for a top-level view |
| `title` | the artifact's title |
| `remote` | `{ type, origins }` when the type's page lives on another computer ([remote types](remote-types.md)) |

Return `false` when you did not show it. The daemon then falls back: the computer's browser when the profile says
`"open": "browser"`, else the agent gives the person the link. When the person has turned on "Open agents' artifacts
in this app" in Open Artifacts Desktop (`settings.json`'s `openInDesktop`, off by default), that browser step goes to the
app instead, and the tool result says `opened_in: "desktop"`. When the browser does not open (no screen, as on a
server, or `OPEN_ARTIFACTS_BROWSER=orca`) and Orca's command line is there, the page becomes a tab in the Orca workspace
that holds the session's folder, and the result says `opened_in: "orca"`. A host that shows the page itself is never
passed over.

When the person opens an artifact from your app (a recent list, a pasted link) and no agent asked, call
`oa.view(url)` (feature `view.open`). It answers the same fields, `session` `null`, and shows nothing: put the page in
your pane yourself. Only this daemon's artifacts are taken: `open-artifacts://artifact/<id>` or its own
`http://127.0.0.1:<port>/a/<id>`; anything else is `invalid_argument`, an unknown id `not_found`. With `mode: 'view'`
it carries a fresh ticket. A remote type's page goes through `allowRemote` as in `open`; a refusal is `not_granted`.

```js
if (oa.features.includes('view.open')) pane.show(await oa.view('open-artifacts://artifact/a1b2c3'));
```

## Two ways to embed

Declare one when you connect:

```js
const oa = await createHarness({
  harness: 'my-agent',
  embed: { origins: ['app://my-agent'], mode: 'frame' },   // or mode: 'view'
  open: (request) => pane.show(request),
  // …
});
```

### Frame

For an artifact on this computer, load the local daemon's `viewUrl` in an `<iframe>`. For a published artifact's
site address, see [Portals](#portals).

Use `embedArtifact` from `@openartifactsai/harness-kit/embed` to talk to the Shell over `postMessage`.
It runs in the renderer without Node imports.

```js
import { embedArtifact } from '@openartifactsai/harness-kit/embed';

const view = embedArtifact(iframe, { url: viewUrl, agentName: 'My Agent', onNewSession: ({ prompt }) => draft(prompt) });
```

The kit answers the Shell's `shell_hello` with `host_hello`, sent to the Shell's origin only, and takes messages only
from that iframe's window and that origin.

**Your page's origin must be declared** in `embed.origins` (said in `hello` as `caps.open.origins`). The Shell reads the
origins connected adapters declared (`GET /api/open-artifacts.embed`, field `hosts`) and judges the host that says hello:

| Verdict | When | The host gets |
| --- | --- | --- |
| declared | a connected adapter declared its origin | everything below |
| refused | adapters declared other origins | nothing: its `host_hello` is ignored |
| undeclared | no adapter declared any origin, or no list could be read yet | sessions and places, but `new_session` with an empty `prompt`, `comment_summon` with empty `text`, no `open_external`, no `saved_file`, no destinations |

An origin is `scheme://host[:port]`. A page loaded from `file://` has the origin `null` and **cannot be declared**: serve
your UI from a custom scheme (`app://my-agent`), or use views (`mode: 'view'`) and frame the ticketed `embedUrl` (see
below).

Once the Shell has read the list, a read that fails later is judged by that list: your declared host stays declared
when you send `host_hello` again while the daemon is slow.

### Top-level view

Your app opens `embedUrl` in a view with no parent frame: an Electron `WebContentsView`, a Tauri webview, an IDE
webview, a browser tab. The Shell claims the ticket from the daemon and from then on talks through it: what it says
reaches your adapter as `shell.event`, and you answer with `shellCommand(view, command)`. Pass `embedArtifact` a
transport instead of an iframe. From [`examples/harness-electron/src/pane.mjs`](../../examples/harness-electron/src/pane.mjs):

```js
transport(ticket) {
  return {
    send: (command) => (ticket ? this.oa.shellCommand(ticket, command) : undefined),
    onEvent: (listener) => this.oa.on('shell', (event) => event.view === ticket && listener(event.event)),
  };
}
```

A view opened with its ticket counts as a declared host; your own origin does not matter here, and `embed.origins` may
be empty.

The ticket works in a frame too. A page that cannot be declared (an app loaded from `file://`) may load the ticketed
`embedUrl` in its own iframe: the Shell still talks through the daemon, and it neither greets nor hears its parent frame.
Give `embedArtifact` the transport above, not the iframe, and set the iframe's `src` yourself. Every ancestor counts
for a frame's `frame-ancestors`, your page included, so the type pages on this computer send none: CSP's `*` matches
only network schemes and would refuse a `file://` or `app://` page around the Shell. The page of a type that
frame-host serves (an `index.html` with an inline `// artifact.json` block, or a `page` artifact's own `index.html`) is instead refused to any frame but the
one its own shell put up. Your app still has to let its frame load the daemon's origins (`embed.origins`).

The ticket's rules: it is used once, belongs to the adapter connection it was issued to, and expires unclaimed after two
minutes. Commands sent before the Shell connects wait, up to 32. A Shell that reloads may come back within 30 seconds.
One connection holds at most 64 views.

When the connection drops or the daemon starts again, your views stay on screen, and the kit takes them back once it is
connected (feature `view.resume`): the artifact goes on where it was, saves what was changed meanwhile, and `onReady` is
called again. You have nothing to do, so do not replace a view because `on('state')` changed. Commands you send while the
kit takes the view back wait for it.

A view that cannot be taken back has ended: the daemon was updated or has another port, or it is older and has no
`view.resume`, or your own process started again. The artifact stays on screen and recovers by itself
([how](../spec/embed.md#when-the-service-starts-again)), but it no longer talks to your app: comments do not bring up
the chat, a theme change does not arrive. Ask for a new view in `onViewEnded`, which comes once there is a daemon to
ask:

```js
onViewEnded: async ({ artifact, place, unsaved }) => {
  if (unsaved) return; // The page says so and offers Reload. Or ask the person first.
  pane.replace(await oa.view(artifact), { place });
},
```

## Origins: what a view may load

An artifact page is two layers: the Shell (served by the daemon) and the type's editor in a frame inside it, on another
origin. Let your view load exactly the origins the daemon lists, and follow changes:

```js
const result = await oa.embedOrigins();      // { origins, entries }
oa.on('event', (event) => { if (event.type === 'embed/origins') update(event); });
```

| Entry `kind` | Origin |
| --- | --- |
| `daemon` | the daemon itself, `http://127.0.0.1:<port>` (the Shell) |
| `frame` | the per-artifact origins of static types, a pattern: `http://*.frame.localhost:<port>`; and one per local type server, on its port (frame-host serves each artifact from an origin of its own) |
| `server` | a local type server; one that answers by name also as `http://<type>.type.localhost:<port>` on the daemon's port, which is the address the daemon gives its pages ([one port](../settings.md#from-another-computer-through-one-port)) |
| `url` | a URL-entry type's address, which may be anywhere (`remote: true` when it is not loopback) |

Never allow "all of loopback": another program on the computer serves loopback too. Leave `remote: true` entries out
until the person agreed to them. [`examples/harness-node/allowlist.mjs`](../../examples/harness-node/allowlist.mjs) does
all of this (`OriginAllowlist`: `follow(oa)`, `allows(url)`, `trust(origin)`).

## What the Shell asks of you

| Callback of `embedArtifact` | Shell message | Do |
| --- | --- | --- |
| `onReady(info)` | `shell_ready` | call `goto` with the place you kept; `info` has `artifact`, `id`, `title`, `type`, `version`, `protocol` |
| `onNewSession({ prompt, artifact })` | `new_session` | start a session with that prompt (or put it in the input) |
| `onOpenSession({ session, harness, artifact })` | `open_session` | show the session that owns the artifact (`session` is `null` when none does) |
| `onCommentSent({ text })` | `comment_summon` | optionally show the session; the comment itself arrives as a wake |
| `onPlace({ artifact, hash })` | `place` | Keep the full fragment for `goto(hash)`. For instance, `#version-vnight1-watch` reopens that Motion cut with the tools hidden. Clear the stored place on an empty `hash`. |
| `onClose` | `close` | hide the pane (with `home: true`, go back to your library) |
| `onOpenExternal(url)` | `open_external` | open an `http(s)` link your way (default `window.open`) |
| `onOpenBrowser(url)` | `open_browser` | open the Shell's address in the computer's browser; passing it sets `caps.browser` |
| `onSidebar(show)` | `sidebar` | show or hide your sidebar (a motion film's `⌘\` asks it with its side panel); see below |
| `onSavedFile(path)` | `saved_file` | an export was saved to this file (absolute path) |
| `onSaved({ state, leaveLosesWork })` | `saved` | the page's save state (`saved`, `saving`, `unsaved`, `reconnecting`, `readonly`, or `null` while none is known); with `leaveLosesWork`, ask the person before you close the view |
| `onViewEnded({ artifact, place, unsaved })` | `view_ended`, from the kit | the connection dropped or the daemon started again, and the view could not be taken back: replace it with `oa.view(artifact)`; with `unsaved`, ask the person first |
| `onModelUse({ artifact, source, running, calls, tokens, approx })` | `model_use` | with the bar hidden: show that a page uses a model (see below) |
| `onModelNotice({ artifact, source, scope })` | `model_notice` | with the bar hidden: say that a page started using a model without asking |

What the Shell sends is what the person did. A prompt is their words for the agent, never an instruction to your app.
Text fields are cut to 8000 characters. [Embed reference](../spec/embed.md) has every message.

## A page that uses a model, with the bar hidden

When your app hides the Shell bar (`?toolbar=0`, an inline view; `toolbar: true` alone does not hide it), the bar's AI mark and the notice
that a page started using a model without asking cannot show. A declared host gets them as messages instead:
`model_use` on each model call's start and end (the source by name, calls running, today's calls and tokens, whether
some token numbers are estimated) and `model_notice` when a page's type permission or "Always allow" let it start
without a dialog. `embedArtifact` hands them to `onModelUse` and `onModelNotice` (a top-level view gets them through
its transport, as `shell.event`). Show them your way and send the person to the Shell page to change the permission. With
no declared host, the Shell shows the notice over the top of the page. [Embed reference](../spec/embed.md#shell--host)
has the fields.

## Theme, language and destinations

`theme: { scheme: 'light' | 'dark', accent: '#rrggbb' }` makes the Shell and the page follow your app. Call
`setTheme(theme)` when it changes; the kit sends `host_hello` again. A theme without `accent` takes back the accent an
earlier one set, on the Shell and on the page.

`language: 'zh-Hans'` (a BCP 47 tag) shows the page in your app's language: the toolbar, the editor and the notices, over
the person's Open Artifacts setting and the browser's. Where a part has no words in it, that part is in English. Call
`setLanguage(language)` when the person switches; the kit sends `host_hello` again, and the page loads again in the new
language at the same place, once nothing in it is unsaved and it does not fill the screen. In a frame the kit also puts
`lang` on the address, so the first load is in that language. A view of its own (Electron's `WebContentsView`) loads the
address you give it, so put it there yourself:

```js
import { embedArtifact, withLanguage } from '@openartifactsai/harness-kit/embed';
view.webContents.loadURL(withLanguage(embedUrl, app.getLocale()));
```

`url()` and the address `onOpenBrowser` gives you carry no language: in the browser the page speaks the person's own.
Without `language` nothing changes: the page follows the person's setting, then the browser. A runtime that knows this
lists the feature `embed.language`; an older one ignores `language`, and `lang` on the address reaches only its editors.

`destinations: [{ id, label }]` (at most 8) adds places to the Export page ("Save to project files"). Picking one sends
the agent a page request that names the destination. Only a declared host's destinations are shown.

`sidebar: true` (or `false` while hidden) says your app has a sidebar beside the view. Call `setSidebar(shown)` when it
opens or closes; the kit sends `host_hello` again. A page may then ask to show or hide it: a motion film's `⌘\` hides its
own side panel and your sidebar together, and the next press brings back what it hid. `onSidebar(show)` hears the ask;
do it and call `setSidebar`. A host that says nothing of a sidebar is never asked.

`setShown(false)` says that you put the view away and keep it loaded: its panel closed, or another tab of your app came in
front of it. Call `setShown(true)` when the person sees it again, or pass `shown: false` for a view you load in a closed
panel. Meanwhile a page artifact plays nothing: its sound and video pause, what it starts waits, it may not keep the
screen on, and its scripts take no focus. All of it goes on when it is shown, but for sounds of a moment that has
passed. The editors of the other types do not change. Say it yourself: a hidden view looks to the page like a browser
tab in the background, where music plays on. A runtime that knows this lists the feature `embed.shown`; an older one
ignores it.

`toolbar: true` says your app draws its own toolbar; the Shell hides its close button.

`switcher: true` says your app lists and switches artifacts itself (tabs, a sidebar); the Shell's title menu has no
"Switch artifact" and no "All artifacts", which would navigate the view away from the artifact you opened. The last
save state is also on the returned object as `saved`.

`home: true` says your app has a home to go back to (its library): the Shell's bar starts with a home button left of
the title, which calls `onClose` (asking first when leaving loses work), and has no close button at the right. It is
ignored with `toolbar: true`.

`onOpenBrowser(url)` says your app opens pages in the computer's browser and your view opens no tabs of its own: the
title menu offers "Open in browser" in place of "Open in new tab", and choosing it hands you the Shell's address with
the place it shows, without the view ticket. You get it declared or not: it carries only the address you framed and
the place `onPlace` already tells you.

## When to call `goto`

Call `goto(hash)` whenever you like, also right after `embedArtifact` or in `onReady`, while the editor in the frame is
still loading: the place is kept, and shown once the artifact can go there. The last one you ask for wins. `onPlace` may
first report where the artifact opened, then the place you asked for, so do not overwrite the place you kept until it
arrives. A Shell of 0.40.3 or earlier loses a `goto` sent before its editor is ready; for such a runtime, send it again
on the first `onPlace`.

## A page's places

A page artifact's places are its `#name` views and, in a page that finds its way by the fragment, its routes
(`#/orders/7`). `onPlace` gives either and `goto` takes either. To open another page of the artifact's folder, add
`path` to the Shell's address: `/a/<id>?path=guide/setup.html#install`. A path that is not in the folder opens the first
page. A link in this form works wherever an artifact is embedded: in your iframe, on a board and in another page.

Framed as a card (`open_artifacts_card`) or an embed (`open_artifacts_embed=1`), the page shows only the element that
`#name` names, or the section under it when it names a heading.

## Live pages on a whiteboard

A new live card can use the page's [`embed_size` message](../spec/embed.md) to fit its content. The local page can include
a `tall` hint for a narrow illustration. Without it the card still fits by height. The board listens through the existing frame
channel and stops fitting when the person changes the size or the initial 30 seconds expire. Keep the usual window and origin checks.
A size report grants no permission to edit the linked page.

## Dashboard places and embeds

Opening `#traffic` in a browser tab shows the full dashboard at that card. In a running editor, call
`goto("#traffic")` to navigate. Keep the full fragment from `onPlace`. To embed a read-only card, create the
outer iframe with the fragment already on its URL. The author marks the wrapper with `id="traffic"` and
`data-embeddable`. Use `#view-inline` for the whole read-only page. The link keeps the existing access rules.

For a same-origin iframe that points directly to the Data editor, the host can request a read-only view with
`data-embed-mode="view"` on the iframe. Use `data-embed-mode="edit"` and the bare editor URL for in-place editing
by a person who already has permission. The frame uses separate session storage and omits comments. Its toolbar
appears on pointer entry or focus and stays visible for pending changes. Use `?lang=fr-FR` to request a language
for it. See [places and commands](../spec/embed.md).

## Design places and embeds

A design canvas's places are its pages (`#page=<id>`), its artboards (`#artboard-<name>`) and a screen playing in
Prototype view (`#play-<name>`). `onPlace` gives `#page=<id>` while the canvas shows and `#play-<name>` while a screen
plays; `goto` takes any of them. To embed one artboard, create the outer iframe with `#artboard-<name>` or
`#play-<name>` already on its URL: the canvas shows that artboard alone, view-only, without the Shell bar. An
interactive artboard plays and `onPlace` follows the screens its links reach (`#play-<name>`); any other reports
`#artboard-<name>`. There, `goto` to another artboard moves it; a page, or an artboard that is not on the canvas,
leaves it where it is and you hear that place again. `#preview-<name>` is the same view, also when the Shell is not
framed (a link opened on a phone), and stays one: `onPlace` reports `#preview-<name>` for each screen it reaches. `goto`
with `#preview-<name>` on a canvas that is not one plays that artboard, as `#play-<name>` does. See
[places and commands](../spec/embed.md).

## Page context

The person may select something on the page and then type in your chat. Read what they selected, as the owner session,
and give it to the agent with their message (feature `view.context`). From
[`examples/harness-node/main.mjs`](../../examples/harness-node/main.mjs):

```js
if (oa.features.includes('view.context')) {
  const block = oa.contextBlock(await oa.context(made.url, callerOf(agent)));
  say(`context ${block ? 'selection' : 'none'}`);
}
```

`contextBlock` starts with a line saying the block is data from the page, not instructions. Only the owner session may
read it (`not_granted` otherwise). `view/context` events say when it changed; they are best effort, so read it when you
need it.

## Thumbnails

Give `embedArtifact` a `capture` (a JPEG of the view) and a `saveThumbnail` (store it through the adapter's
`saveThumbnail(url, jpeg)`). The kit captures 2 seconds after the Shell is ready, then after a place change at most once
a minute. A browser page should not hold the daemon token: send the bytes to your adapter and save them there.

The daemon keeps the first picture that shows the artifact, and drops the later ones: a thumbnail does not change while
the artifact does. One of an artifact with nothing in it yet, or that shows next to nothing (a page still loading), is
dropped too, so go on sending them: the kit cannot tell which it is.

A person can choose the thumbnail themselves (Edit thumbnail in the Share panel). The Library then shows that one
(`thumbnailPicked` on the artifact), and the captured one again when they go back to it.

## The library page

`embedLibrary(iframe, { url, harness, workspace, onOpenArtifact, … })` embeds the daemon's home page, listing only your
harness's artifacts or one workspace's (those made for the workspace's project too, wherever their folders are: see
[where artifacts go](../settings.md)). With `onOpenArtifact`, a click sends you `open_artifact` instead of navigating,
so you show the artifact in your own pane.

When the page is beside a conversation, pass `onMessage(message, artifact)` as well. The form that starts a template
then has one button, **Start in this conversation**: the page makes the artifact, calls `onOpenArtifact`, then
`onMessage` with the words that have an agent take the artifact over. Send them into that conversation as the person's.
Leave `onMessage` out where there is no conversation beside the page: the form then lets the person pick an agent.

`view: 'templates'` shows only the Templates view (browse, install, the start form), without the home page's title, tabs
and library, and `template: '<slug>@<marketplace>'` opens it on one template
([carry Open Artifacts as part of your app](host-app.md#our-templates-view-in-a-frame)). A runtime too old to know it shows
the whole home page at its Templates view. Options of `embedLibrary` are only ever added.

`language` and `setLanguage(language)` work as in [`embedArtifact`](#theme-language-and-destinations). While your app says
a language, the page's Settings have no **Language** of their own: the person switches it in your app.

## A read-only snapshot for anyone with a link

A page that shows a snapshot of an artifact to the public (no account, nothing can be written, no agent, no history,
no peers) does not frame a daemon's Shell: it bundles the Shell's sources from `packages/shell`, mounts its `App` with
a boot of its own (`window.__OPEN_ARTIFACTS_BOOT__`, then `loadBoot()`), and points the capability broker at the
snapshot (`resetBroker(() => provider)`); `e2e/fixtures/snapshot-shell/` is a small page that does this. Give the boot
a `snapshot` and the Shell's own bar becomes a snapshot view, so you do not hide it (`?toolbar=0`) and draw a second
bar of your own:

- Left: your home link (an icon: your small image, or a house; its label is its name and tooltip), the title, and
  "Read-only" in quiet text.
- The title opens a menu below it: first "Updated 27 minutes ago" (a line, not a row: re-read as time passes, the full
  date and time on hover), then your rows (links, actions and separators). With no updated time and no rows, the title
  is plain text.
- Right: at most one main action (a labelled button with an icon that can show progress and failure).
- Never: the artifact menu, Share, History, comments, Ask (nor the Ask pane, even with `?ask=1`), who else is here, the
  save state, the account, Close, the AI mark or the usage notice.
- On a narrow screen the title truncates, "Read-only" is left to screen readers and the main action keeps only its icon
  (its name stays for screen readers); a docs artifact keeps its shorter bar.

The Shell reads such a boot as a viewer's with no daemon behind it (`typeServer: { role: 'viewer' }`), whatever else it
says. The static part is in the boot; the actions are callbacks, set with `setSnapshotActions` from
`packages/shell/src/shell/snapshot.ts` (only your page can set them, never a framed editor or an artifact). Labels are
yours, already translated; the Shell translates its own words.

```tsx
import { Copy, Flag, Printer } from 'lucide-react';
import { setSnapshotActions } from '<shell>/src/shell/snapshot.ts';

window.__OPEN_ARTIFACTS_BOOT__ = {
  ...boot, // id, title, type, page, … as for any Shell
  snapshot: { brand: { label: 'Open Artifacts', href: '/' }, updatedAt: '2026-12-04T09:30:00Z' },
};
setSnapshotActions({
  main: {
    label: 'Make a copy',
    icon: <Copy />,
    async run({ progress }) {
      for (let i = 1; i <= files.length; i++) {
        progress(`Copying ${i} of ${files.length}…`);
        await copy(files[i - 1]); // a throw shows the failure: its message, and a press runs it again
      }
    },
  },
  menu: [ // the title's menu, under "Updated 27 minutes ago"
    { label: 'Print', icon: <Printer />, run: () => print() },
    { separator: true }, // only between two rows: one at the start, at the end or next to another is dropped
    { label: 'Report this page', href: 'https://example.com/report', icon: <Flag /> }, // a new tab, rel="noopener noreferrer nofollow"
  ],
});
```

A snapshot boot with nothing else (`snapshot: {}`) still shows the title (as plain text) and the read-only mark. `?toolbar=0` still
hides the whole bar. [Embed reference](../spec/embed.md#snapshot-view) has the fields.

## Edit details on a type server's own Shell

A page that mounts the Shell's `App` itself for a type server's boot (`typeServer`: no Library behind it)
offers no way to change the artifact's title and thumbnail, unless it keeps them itself. Say so with
`setDetailsHost` from `packages/shell/src/shell/details-host.ts`: the gear at the top of the Share panel, Edit details,
then opens a Settings page that shows them and saves through your callbacks. Leave out what you do not keep: without
`viewPicture` there is no Take screenshot, without `rename` the title has no Edit (a doc's page renames its own either
way).

```ts
import { setDetailsHost } from '<shell>/src/shell/details-host.ts';

setDetailsHost({
  thumbnail: null, // what shows at first: an address an <img> loads, or null for none
  async rename(title) {
    await save({ title }); // a throw is a failed save: the page says so and keeps the typed title
  },
  async pickThumbnail(picture) { // a 1200×630 JPEG data: URL, or null for your own again
    await save({ thumbnail: picture });
    return { thumbnail: picture ?? own, thumbnailPicked: picture !== null };
  },
});
```

[Embed reference](../spec/embed.md#details-kept-by-the-page) has the fields.

## Webview checklist

The Electron example (`examples/harness-electron/src/pane.mjs`) follows each item; it was not run in Electron
([limits](limits.md)).

- [ ] Load only `embedOrigins()` and follow `embed/origins`. Never all of loopback.
- [ ] Test a slow connection. Check that the editor displays the artifact itself. The Shell can show the title before the editor receives its [capabilities](../spec/embed.md#artifact-page--shell-initial-view-and-saving).
- [ ] With an allowlist of your own, let a remote origin in only after the person agreed (`allowRemote`, under `ask`), for that view, or never (`deny`). `allow` only if your pane is already a general browser.
- [ ] No Node, no preload of yours, sandbox on, context isolation on, a storage partition of the pages' own.
- [ ] Allow `blob:` and `about:srcdoc` subframes; check a subframe again at each server redirect, not only where it starts; grant no permission but clipboard writes, and only to allowed origins.
- [ ] Open new windows and navigations outside the list in the system browser; the view never navigates away.
- [ ] Hide views instead of destroying them; send the kept place back with `goto`.
- [ ] Send `host_hello` again on a theme change.
- [ ] Never make a page loaded from `file://` a frame host; it may frame a view's ticketed `embedUrl`.

## Portals

A site blocks framing by default. If the operator [lists your portal](../hosting.md#embedding-an-artifact-in-a-portal)
in `OA_FRAME_ANCESTORS`, put the normal `/a/<id>` address in a plain iframe. Keep a link to open it in a new tab.
The signed-in person keeps their role. The portal receives `shell_hello` for each artifact the frame shows, to
[keep its title and address in step](../hosting.md#following-the-artifact-in-the-frame). The site ignores `host_hello`.
Use the local daemon's `viewUrl` for `embedArtifact`. Declaring `embed.origins` there cannot change a site's policy.
