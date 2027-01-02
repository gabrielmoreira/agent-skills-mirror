# Open Artifacts Desktop

An Electron app that shows the local library's artifacts, with no agent attached: one window with a sidebar, a tab bar
and the library page (the home tab), and one sandboxed `WebContentsView` per artifact tab showing its Shell, with a
switcher for the default site among the sites the daemon knows.

- It carries its own Open Artifacts runtime (`resources/runtime`, a copy of the built `skills/open-artifacts`, with the
  media providers in `resources/runtime/media-providers/` so a media source of any kind needs no download) and starts
  the daemon with its own executable as Node (`ELECTRON_RUN_AS_NODE=1`), detached, so no Node.js has to be installed
  and the daemon keeps running after the app quits.
- It connects with `createHarness({ harness: 'open-artifacts-desktop' })` from `@openartifactsai/harness-kit`: no
  session, no wake, `embed: 'view'`. The daemon's token stays in the main process; pages get no Node, no preload and
  no bridge.
- A view may only show the daemon's origin and the page origins the daemon lists (`embed.origins`); its frames are
  checked again at each server redirect, so an allowed address cannot redirect a frame elsewhere. A frame may also
  be a slide's video player (https YouTube, Vimeo, Loom or Google Drive embeds only), and the player's own frames may
  go anywhere on the web but this computer. Links to the web
  go to the system browser (only http(s), without a user name or password; the log keeps the origin and the path);
  new windows are denied; another artifact's Shell address opens a tab of its own; the
  daemon's home page goes to the first tab; the Shell's `close` closes the tab (asked first when its work is not
  saved, as the bar's close is). The window's own page (the library) takes the same exit for its links that ask for a
  new window (a folder share's Open, a site's sign-in page, the release notes).
- One app per profile: Electron's single-instance lock, on the userData folder (`<home>/desktop/user-data` in a
  development or test run, so two homes run side by side). A second start in the same home hands its arguments to the
  app running (`--open <id>` and `open-artifacts://` links open there; the window comes to the front, only logged in
  test mode) and exits 0.
- The app takes two links (`src/links.ts`), from a start's arguments, from macOS's `open-url` (which may come before
  `ready`; it is queued) and from a second start's arguments. Any other form is refused and logged, and nothing opens.
  - `open-artifacts://artifact/<id>` opens the artifact (the id checked as every id is; `open-artifact://artifact/<id>`,
    written before the rename, is taken the same way).
  - `open-artifacts://install?entry=<slug>@<marketplace>` (the entry checked as `parseEntryKey` checks it; no other
    parameter, and only the new scheme) brings the Library tab to the front at the page's Templates, on that entry's
    details (the `gallery` page command, after the page has loaded). Nothing is installed until the person clicks
    Install there. The app never registers itself for the
  scheme: a development or test run calls no `setAsDefaultProtocolClient` and no `lsregister`, and a package declares
  it in its `Info.plist` only when packaged with `OA_DESKTOP_URL_SCHEME=1` (see Packaging).

## The window

The window's page (`renderer/`, a React app bundled into `out/renderer/app.js`) draws the chrome and the home page:

- **Sidebar** (240 px, can be folded; the choice is kept in `<userData>/settings.json`; each tab's page is told whether
  it shows, and a motion film's `⌘\` folds and unfolds it with the film's side panel): room for the macOS traffic
  lights, fold, back and forward over the tabs the person went to and the library folders opened on the Library tab;
  New (the new dialog), Search (the library tab with its search field focused), Library (from another tab: the
  library as it was left; on the Library tab at a folder: its top level), Templates (the Library tab with the page's
  Templates view open; the row is the current one while it is), Pinned (foldable: the pinned library folders
  first, by name, with a folder icon, then the pinned artifacts) and Recent (every artifact not pinned, the most
  recently changed first, up to `RECENT_MAX`, 500; the lists scroll under the rows above them), each artifact with its type's colored icon; at the bottom, Agent plugins above Settings. Pointing at a row shows its title and, on a
  second line, the project it was made for (a folder's row: the folders it is in). A pinned folder's row opens the
  library at that folder, from any tab; it is not a place to drop on. It follows the library's events: a folder
  unpinned or deleted leaves, a renamed one follows.
- **Tab bar** (`TabStrip` of `packages/ui`): the Library tab first (it cannot be closed or moved), then one tab per artifact (its type's icon in the
  type's color, title, close, a dot in place of × while it has unsaved work, reconnecting, stopped, "reload", "saving…"
  while a close waits for the save, and "folder not found" states), and `+`. `+` opens a menu: New, Folder (the
  library page's new-folder dialog on the Library tab, making it where the library is: the folder on screen or the
  top level), one line per installed type (a pick makes it at once, with no name, at the library's top level, and
  opens it in a tab; ⌘N still opens the new dialog), Import
  from link… (the home page's dialog, as File > Import from Link…), then the artifacts made for the same project as
  the tab in front that are not open (with none, the ones opened last; six
  at most). Tabs are dragged to
  change their order (`desktop.move`; the main process keeps it, so ⌘⇧[ / ⌘⇧] follow it); ⌘⇧← / ⌘⇧→ (Ctrl+Shift
  elsewhere) moves the focused tab. A middle click, Delete or Backspace closes a tab. Tabs that do not fit go into the
  list behind ▾ (each with its type, a click brings it into the row next to the last tab shown, × or Delete closes it).
  A tab's right-click menu has Install as App… (macOS only), Close Tab, Close Other Tabs, Close Tabs to the Right and Close All Tabs
  (each close asks about unsaved work as ⌘W does). The view of the tab in front is hidden while a menu is open.
  When the window comes back (focus, restore, show), the tab in front is asked whether its page is hidden (in an
  isolated world) and, only then, laid out again (`Tabs.wake`): on Windows a view made or shown while the window was
  minimized or covered (an artifact an agent opened here, `--open`, a link) stayed hidden, a white tab, until the person
  switched tabs.
- **Unsaved work** (built on what each tab's Shell says of its saving: `saved` and `unsaved`): closing a tab (its ×,
  ⌘W, File ▸ Close Tab, the Shell's own `close`) with work not saved waits up to 3 s for the save, the tab saying
  "saving…"; saved, it closes; not saved, the window's page asks "<title> has changes that are not saved" with Close
  anyway and Cancel (Return and Escape cancel). Quitting (⌘Q, the window's close) waits the same way for every such
  tab, then names them and asks with Quit anyway and Cancel. When the service starts again, a tab with unsaved work is
  not loaded again: its page is connected to the new daemon by itself, the tab saying "reconnecting" until then, and
  saves (also what was written while the service was away). Only a page that cannot be connected again (the daemon is
  another release now) is kept as it was (`stale`) with Reload in its tab, which asks first while work is unsaved; the
  service panel's Restart and Stop questions name the tabs with unsaved work. A tab whose Shell never said anything of
  its saving (`saved` null) is never asked about. The question is drawn by the window's page (the service panel's
  look, `Confirm`), with the artifact's view hidden while it shows (the overlay). While the overlay is up the window's
  page has the keyboard focus (the tab in front gets it back after), and Close Tab, Reload and Move Files To… are off:
  they would act on a tab the person cannot see.
- **A folder that is gone**: the library still lists an artifact whose folder was moved, renamed or deleted outside
  the app (the Library API's `folderMissing`). Its tab loads no Shell; it shows "The folder of this artifact cannot be
  found", the folder the library had, Relocate… (the system's folder dialog, then `artifacts.relocate`; the tab opens
  from the new place, and a folder that is not the artifact's shows the daemon's answer as it is) and Remove from
  Library (the library's delete: the record goes, with Undo; no file is touched).
- **Home**: the shared `ArtifactsPage` of `@openartifactsai/library-page`, with the page's own search button hidden
  (the sidebar has Search), its New button in the heading (a menu of the types, the installed templates, New folder and
  Import from link; what it makes goes where the library is, a folder's page or the top level), the line of templates over
  the artifacts, the filter and layout buttons on the Your artifacts heading, and the menu's types in two groups: types that start blank and open in their editor
  (`BUILTIN_START.blank`), and types an agent builds (`BUILTIN_START.agent`, made empty, the Shell shows the hand-over
  prompt). Thumbnails are taken by the main process in a hidden offscreen window of their own partition and shown
  through the `oa-thumbnail:` scheme: one for each artifact that has none, once its page shows something of it, also
  while a tab is in front (see [the picture on a card](../../docs/library.md#the-picture-on-a-card)); they are taken only
  while the window is on screen (or with `--thumbnails` in test mode). Each artifact says the project it was made for under its title (the daemon's `ArtifactView.project`, see
  [where artifacts go](../../docs/settings.md)); the filter menu's Project submenu narrows the list to one or more
  projects, and the search finds a project by its path.
  **Library folders** (the daemon's `folders*` routes, `PageApi.folders`): the top level shows the top-level folders
  beside the artifacts in none; a folder's card opens its page (its path back to Artifacts, what is directly in it, and
  the page's own New: the types, New folder and Import from link; what is made there is filed in that folder,
  `folderId` of `artifacts.create`). A card's and a folder's menus have the page's Move to (into a library folder; no
  file moves) and Pin to sidebar / Unpin from sidebar (`pinToSidebar`); a card can be dragged onto a folder. The
  folder on screen is part of the Library tab's place in back and forward; a new window starts at the top level.
  Folders have no link here (no `folderLink`: no address of this app opens one for anyone else). A folder is shared
  from its page as on the daemon's (its description, home page, source, the sharing dialog, the strips, Move and share):
  `folders.create`, `folders.update` and `folders.move` carry the new fields, checked by the main
  process, and the page's other folder routes go by name over `library:folders.call` (only the routes of
  `FOLDER_ROUTES`, each with its method). A refusal keeps its code and the move's `preview`. The daemon sends a send's
  progress (`folders/progress`) to its Library event stream only, so while connected the main process reads
  `/api/open-artifacts.events` itself (with its token) and passes each one to the page as a library event.
- **New dialog**: the two groups (each type with its icon), a title field, Create and open; a failed create says the
  daemon's reason in the dialog, which stays open. With a folder chosen in Settings, the app names the new artifact's
  folder itself, as the daemon would: `<folder>/<slug of the title>`, `-2`, `-3`… past one that exists and is not
  empty (`src/folders.ts`); without one the daemon decides (`<homeWorkspace>/<artifactsDir>/<slug>`).
- **Service status** (the first of the home page's heading tools, `headingTools`): a dot and the state (running,
  reconnecting, stopped, started elsewhere, failed) with how many apps are connected; it opens the service panel.
- **Site switcher** (next to the service status; `renderer/src/SiteSwitcher.tsx`, its logic `renderer/src/site-switcher.ts`):
  the button names the default site, where a share goes when no site is chosen ("Only on this computer" when there is
  none), with the site's icon and a dot when it is signed out or cannot be reached. There is no "current site": the
  library is always this computer's, and switching is choosing the default site. Everything is the daemon's `GET
  sites` (the same answer as Settings → Sharing); the page reads it when the panel opens, after each change, when the
  window comes to the front and every 5 s while the window is on screen, so changes made with `open-artifacts site …`
  or `open-artifacts remote …` show within seconds.
  - **Rows**: every site that is on, in the daemon's order: "Only on this computer" (this network) first, then each
    site with its icon, name, host, a badge (Live collaboration or Snapshots), the account it is signed in as and its
    state. The default is checked (this network's row when there is none).
  - **Choose**: a click on a row makes it the default (`sites.default`); on this network's row it clears the default.
    A site that is not signed in is signed in first (`sites.signin`, the code, a waiting state, Open the approval page
    and Cancel, as in Settings → Sharing), then made the default. Nothing is shared or published by choosing.
    Automatic sharing stays in Settings → Sharing.
  - **Open**: on each site but this network, `window.desktop.sites.open(id)`: the main process reads `sites` again and
    opens that site's live address in a tab, or else its account page (or its address) in the system browser; this
    network, a turned-off site and an unknown id are refused. The page names a site by its id, never an address.
  - **Add a site…** (and File → Add Site…, the page command `add-site`): Settings → Sharing's add dialog
    (`AddSiteDialog` of the library page): the address, what the site offers, a name, "Make this the default site"
    (checked when there is no default site), then the approval. The official site's live address offers to sign in to
    the official site for live instead. **Manage sites…** opens Settings → Sharing.
  - **Main process**: it reads the daemon's `remotes` and `sites` every 3 s while connected, and at once when the page
    says it changed them (`window.desktop.sites.changed()`). Adding, signing in, the default site and removing are the
    daemon's `sites.*` routes, called by the page through `library.settings`.
  - **Sites' pages**: a published artifact that is worked on here, in a local copy (the default), opens its page of this
    computer. The tab of one worked on live (the daemon's redirect to its site) and a site opened with Open are in a
    partition of their own (`persist:open-artifacts-servers`: no preload, no daemon channel, never the token). Such
    tabs may load only the remotes' addresses and the live address of each enabled site (https, or http on this
    computer) at the top level. Other web addresses open in the system browser. When a site's
    sign-in redirects to an external provider, Desktop checks `GET /api/open-artifacts.auth.me` for `desktopSignInUrl`:
    if the site supports `/auth/desktop`, Desktop starts an ephemeral `127.0.0.1` callback listener and opens
    `/auth/desktop` in the system browser with a PKCE challenge, then redeems the single-use code at
    `POST /auth/desktop/redeem` inside `persist:open-artifacts-servers` and reloads the waiting tab(s); on an older site
    that does not advertise `desktopSignInUrl`, Desktop falls back to an isolated, sandboxed sign-in window in
    `persist:open-artifacts-servers` (no preload, local daemon and loopback origins blocked) until sign-in returns to
    the site. Neither browser cookies nor the computer's Link token are imported.
    Such a tab has no saved state or place, takes its title from the library and closes without asking. When the
    site cannot be reached, the same tab shows the editable working copy here until reloaded.
    The tab of an artifact worked on live has an icon that says so. A tab's menu switches between the two ways
    (`window.desktop.workLocal`, `library.copies.mode`), and so does the menu beside the title in the page: the tab
    changes in place, after the page has saved. When something else made it a local copy, a tab in front stays as it is
    until another tab is in front.
- **Service panel**: the daemon this app shares with the agent apps (its version, and whether it is the one the app
  carries; address and process; the profile folder), the apps connected with their sessions, the editors (type
  servers) running with a restart each (`types.restart`), the runtime and its updates, Restart and Stop (each asked
  first, naming the other apps it affects), Start or Connect, the logs folder, and `open-artifacts doctor`. Stop is the
  kit's `daemon.stop()`: the app does not start the daemon again by itself, and says that the other apps may; it
  reads `daemon.json` every 1.5 s meanwhile, so when another app starts it again the panel says so and offers to
  connect. `doctor` and the runtime commands run with the app's own executable as Node (`ELECTRON_RUN_AS_NODE=1`)
  and the entry of the newest runtime here (`newestRuntime` in `main.ts`; often newer than the carried one, as the runtime
  is updated on its own); no `node` needs to be installed.
- **Updates**: one update for the app and the service, where the app updates itself (a released build for macOS on Apple
  silicon; [below](#desktop-application-updates)). It is the only offer: the button beside Settings in the sidebar, a dot
  on the version beside the library's title, and Update in the changelog (`PageUpdates.quiet`: no panel over the cards).
  The service panel then says "Updated together with the app" and has no Check. An update of the service alone is
  finished by restarting the service (Finish Update); the window and its tabs stay. When the service was updated first
  (the command line, a plugin or another app), the app offers the rest and downloads nothing unasked. Checks go on
  while an update waits to be finished: a newer one is offered beside it (`staged` is the one in place, `release` the
  newest) and joins it once downloaded, so finishing once is enough.
- **Runtime updates where the app has no updates of its own** (Windows, Linux, Intel Macs, development and ad hoc
  builds): the shared update panel at the top of the library (`PageUpdates`): Update and Later, then
  "It takes effect when the service restarts" with Restart now, which asks in the service panel as its Restart does.
  The service panel and Settings → Service & updates show the version running, the last check, a newer one and Check (the command line's
  `runtime status --json --check`). Nothing is offered or checked when updates are off for the computer or the
  person set `bundled`.
- **Release notes**: the library shows the version of the runtime that runs beside its title (a dot while a newer one
  is offered, a quiet grey one after it changed until the changelog was opened; a click opens the changelog), and what
  an offered version brings in its offer. No panel announces a new version's notes. The notes are the repository's `CHANGELOG.md`, copied into the app by the build (`out/CHANGELOG.md`,
  read by `src/changelog.ts` over `desktop.changelog(upcoming)`); a runtime newer than that copy, and an offered one,
  are asked for at the repository's release tag (jsDelivr, then GitHub). `OPEN_ARTIFACTS_RELEASE_NOTES=off` asks the
  web for none, and a URL with `{version}` in it asks there instead.
- **Templates** (the page's tab between Artifacts and Settings, and the home page's line of templates): the library
  page's Templates view, in the Library tab in place of the library, as Settings is; the sidebar's Templates row opens it
  and is the current row while it is on screen (Settings is not); the sidebar's Library row, a
  search, New folder and Import from link go back to the library.
- **Settings** (the sidebar's Settings at the bottom, Settings… `⌘,`, and the page's Settings tab under its title): the
  library page's settings view, in the Library tab in place of the library (the tab comes to the front first). The
  page's Artifacts tab and the sidebar's Library row go back to the library; the sections are listed on the left, or as a row of pills when the
  window is narrow. The app's own sections are drawn with the view's rows and switches; the service panel, the
  site switcher and the update window stay dialogs over the view. In order:
  - **General**: the look, at once; the language, with "Reopen" when it changed.
  - **Artifacts**: the folder new ones go to (chosen with the system's dialog), the default site (from `sites`, with
    Manage sites…, which opens Settings → Sharing),
    and "Open agents' artifacts in this app" (the daemon's `desktop.settings {openInDesktop}`, off by default): when
    an agent app that shows no pages itself opens an artifact, the page opens in a tab here instead of the browser
    (the app started with the `open-artifacts://artifact/<id>` link when it is not running; that start has unit tests
    only, no run on a real machine).
  - **Send targets**, **Models**, **Access & limits**, **Usage**, **Types**: the view's own sections, through `library.settings` (below).
  - **Service & updates**: the service's state and its panel; the updates. Where the app updates itself they are one
    group: the version and Check, the automatic check and download, and "Update the service on its own" (the runtime
    policy, which other apps' pages follow; off, the app's updates are the whole app). Elsewhere the runtime has its group (Check and the "check for updates"
    switch) and the app says why it has no updates. The policy's switch on is `prompt`, off is `bundled`, written by the
    person-only `runtime policy`; it is read-only under `auto` or the computer's switch. Check for Updates… opens this
    section.
  - **Advanced**: the profile folder with Show in Finder, the versions.
- **Menu bar** (`src/menu.ts`, built again when the language, the types or the tab in front change): the app menu
  (About, Settings… `⌘,`, Services, Hide, Quit); File (New ▸ each type in the new dialog's two groups, New… `⌘N`,
  Open Folder… `⌘O` adds a folder that holds an artifact (`artifacts.add`), Import… `⇧⌘O` a `.zip` of one, or a
  Motion film's source ZIP, which the daemon makes a motion artifact (`artifacts.import`; its notice names what was
  imported, not the daemon's `notes` on files of the ZIP it left out), Import from Link… opens the home tab's dialog for
  the link of an artifact shared to the web or of a design canvas, slide deck, design system or page shared on
  claude.ai (the library page's Import from link, as the tab bar's + menu does; the
  home tab comes to the front first, then the dialog opens with its input taking the keyboard; the page sends `{ url }` to
  `artifacts.import` over IPC as `library:import-link`, the copy goes where the daemon puts new ones, as Import…'s
  does, and the daemon's `notes` on what a copy left out come back with it, for the dialog to say), Add Site… (the site
  switcher's add dialog over the window), Show in Finder `⌥⌘R`,
  Move Files To…, Close Tab `⌘W`); Edit (the standard items, sent to the tab in
  front, or to the window's page while a dialog is over it); View (Reload Tab `⌘R`, Toggle Sidebar `⌃⌘S`, Actual
  Size, Zoom In and Out, Enter Full Screen `⌃⌘F`); Window (the standard items, Previous and Next Tab `⇧⌘[` `⇧⌘]`);
  Help (the logs folder, Run doctor in the service panel). Its labels follow the app's language. The items for an
  artifact are greyed out while the Library tab is in front, the ones that need the service while it is not
  connected. Every item is a named command of the main process. The zoom is that of the tab in front. With the Library in
  front it is the window's whole page, its sidebar and tab bar too (Chromium keeps it between runs): the artifacts' views
  are placed beside and under them as they are drawn, and the macOS window buttons, which keep their size, keep their room.
- **On Windows** (and Linux) the window keeps the system's title bar and menu bar, with the app's icon. The menu
  bar has no app menu: its titles have access keys (`&File`, `文件(&F)`: Alt+F opens File); File holds Settings…
  `Ctrl+,` and Agent Plugins… above Close Tab `Ctrl+W` and Exit (`E&xit`, `退出(&X)`); Help ends with About Open
  Artifacts (Electron's about panel, given the name, version and icon); Window has Minimize and Previous and Next Tab
  `Ctrl+Shift+Tab` `Ctrl+Tab`. Redo is `Ctrl+Y` (`Ctrl+Shift+Z` on Linux), paste as plain text `Ctrl+Shift+V`, full
  screen `F11`, the sidebar `Ctrl+Shift+S`. Not there: Install as App… (anywhere: menu bar, card, row and tab menus)
  and Check for Updates… (app updates are macOS-only; Settings → Service & updates says so and leaves out the
  automatic check and download switches). The words follow the system (`PLATFORM_WORDS` in `renderer/src/words.ts`):
  Show in File Explorer / 在文件资源管理器中显示 where macOS says the Finder, This PC where it says This Mac, and the
  Windows menus' own Chinese words (复制, 查看, 粘贴为纯文本). Scroll bars are thin and in the look's colours, and the
  Chinese UI font is Microsoft YaHei UI.
- **Show in Finder and Move Files To…**: also in a card's More menu (`cardActions` of the library page) and in a
  sidebar row's right-click menu, where it reads Move files to… (named apart from the library page's own Move to, which
  files the artifact in a library folder and moves no file). Move Files To… asks for a folder on disk, closes the artifact's tab once its work is saved, moves the
  folder there (`<name> (2)` when the name is taken; across volumes, copied then removed), tells the daemon
  (`artifacts.relocate`) and opens the tab again; when the daemon refuses, the folder is put back.
- **Downloads** (`src/downloads.ts`, `src/notice.ts`): what an artifact's view saves goes to `~/Downloads` with no
  dialog: an editor's export (the Shell's `saved_file`, written by the type server) and the view's own downloads (the
  folder's zip, a page's `blob:` file; ` (2)`, ` (3)`… when the name is taken). A download from anywhere the views may
  not show is cancelled and logged. A notice at the window's bottom right names the file and the folder, with Show in
  Finder; it goes after a few seconds (not while the pointer is on it). The same notice says how Move Files To…, Import… and
  Open Folder… went while an artifact's tab is in front (the home page's toast says it while the library is).

The page reaches the main process through a small preload bridge (`window.desktop`); every call checks that it came
from the window's own page. The Library API calls (list, update title or pinned, delete, restore, create, thumbnails,
and the folders: `library.folders.list`, `create(name, parentId)`, `update(id, { name?, pinned? }, etag?)`,
`remove(id, { etag?, contents? })`, `move({ kind, id }, to, from?)`) are made by the main process with the daemon's
token, which the page never sees; it checks each argument first (ids, the fields a change may carry, `contents: 'up'`
only) and passes the daemon's refusals on with their codes (`folder_stale`, `folder_cycle`, …), which the page says in
its own words. The page gets the library's events forwarded (`folders/changed` too, which reloads the folders and so
the sidebar's pinned ones). The settings view's calls go the same way: `library.settings(route, { query?, body? })` takes only a
route of the view's table (`SETTINGS_ROUTES` of `@openartifactsai/library-page/library`) other than `runtime.update`
(the app updates the runtime through the service panel), sends it with the table's method (a `GET` with `query` as
search parameters, a `POST` with `body` as JSON) and answers the daemon's reply or its error message.

## A page's devices

A `page` artifact can declare a camera, a microphone and other devices; its Shell asks the person before the page gets
one. A browser asks a second time by itself. The app does not, and the Shell delegates the camera and the microphone to
the frame of every type of artifact, so the app's permission guard (`guardSession`, `src/devices.ts`) checks the
decision itself. A request passes only when it comes from an artifact's own origin (`<id>.frame.localhost`), in a view
that shows that artifact's Shell, and the daemon's record (`grants.list`, read for each request) says the person allowed
that device for that artifact. A decision taken back stops the next request.

| Device | In the app |
| --- | --- |
| Camera, microphone | Yes. macOS asks once for the app too (`NSCameraUsageDescription`, `NSMicrophoneUsageDescription`). |
| Location | Yes, from the computer's location service. |
| MIDI | No: Electron asks for one permission for notes and for the system-exclusive messages that rewrite a device. |
| Screen sharing | No. Electron names a screen picked in a picker and one captured with none the same (`display-capture`). |
| Speech recognition | No: it needs a speech service Electron does not have. |
| Motion sensors | No. |
| Pages of a site | No device: the person's decisions are kept in the site's own view, where the app cannot check them. |

The app says in its views' `Permissions-Policy` header that MIDI, the motion sensors and screen capture are not lent
(`NOT_LENT`), so the Shell there never asks the person for them: the page gets `unavailable`.

A release is signed with the device entitlements (`build/entitlements.mac.plist`); an artifact installed as an app
carries the same usage descriptions and is asked about under its own name.

## Look and language

Settings in `<userData>/settings.json`, beside the sidebar's fold state: the look (`theme`: `system`, `light`,
`dark`), the language (`locale`: `system`, `en`, `zh-CN`) and the folder for new artifacts (`artifactsFolder`: empty
for the library's default, else an absolute folder). Settings' General and Artifacts sections read and set them through
`window.desktop.settings` (`get()`, `set(name, value)`, both answering the settings, what this run uses and
`restartNeeded`; `chooseFolder()` shows the system's folder dialog), and every state the page is sent carries them
(`settings`). A value that is not one of a setting's choices is refused, and one read from the file is the default.
`desktop.relaunch()` opens the app again with the same arguments, for a changed language.

They reach every page the app shows, the artifacts' Shells and their editors' frames too, through Chromium, with no
message to the Shell for it:

- **Look**: `nativeTheme.themeSource`, so `prefers-color-scheme` is the chosen one in every view and frame; the Shell
  is also told it in `host_hello` (it pins `data-theme` on its root and passes it on to the editor). It changes at once,
  in the open views as well.
- **Language**: Chromium's `--lang` (`zh-CN` or `en-US`; none for `system`), which sets `navigator.language`, what the
  Shell and the editors read, and the `Accept-Language` the pages send. It can only be given when the app starts, so a
  changed language takes effect when the app is opened again: until then the settings say `restartNeeded`. The app's
  own words follow the language Chromium runs with (`app.getLocale()`), so they always match the Shell's.

The Sheets editor's own View menu choice of a look (kept in that page's storage) still comes before the app's.

## Agent plugins

**Agent plugins**, a row at the bottom of the sidebar above Settings, is a page of its own: the Open Artifacts plugin in each agent app
on this computer, and the skill for any other agent. The row opens it on the home tab, in place of the library and the
settings view, at the library's width, with its own title and the service chip (it is not a section of Settings). The
row is the one in front while the page is on screen; Library, Templates, Settings, a pinned folder, Search, an artifact's tab and
back or forward leave it. The app menu's **Agent Plugins…** opens it too (with the sidebar collapsed, it and the notice
below are the ways in). The row has a dot while an app's plugin or a copy of the skill can be updated. Everything the
page shows and does is the carried command line's `open-artifacts agents … --json` (`src/agent-apps.ts`, run like
`runtime status` with this app's executable as Node); the app knows no agent app's files itself.

- **Detected**: each app found (or with something of its plugin's here), with its state as a badge (Not installed, Up
  to date, Update available, Old name, Newer, Broken, Development link, and Status unknown when the
  app's files do not show whether it has the plugin: Grok Bot and ZCode always, Devin until `agents` installs it) and its version in words (x → y for an
  update), the engine's notes, one main button
  (the first action offered: Install, Update, Migrate, Repair, Steps…; never one that removes; Update and Migrate in
  the orange of their badge, so they are told from Install's blue) and a ⋯ menu with the
  rest and Show in Finder. **Update all**, in the group's heading, is a plain button (not a main one) with, beside it,
  how many it updates and to which version (`3 to update → 0.26.0`; its tooltip says the same); it runs
  `agents update --all`'s apps as a queue and is off, saying "All up to date, 0.26.0", when none is older. It leaves a
  move to the new name (Migrate: asked on its own row), a guide app and a repair to the app's own buttons. Hermes, Devin, WorkBuddy, Pi, OMP, OpenCode, DeepSeek Harness, Orca, Doubao Work and Kimi Work install with one
  click like the others (OpenCode 1 gets only Steps…, with a warning that OpenCode 2 is needed); their ⋯ menu also has Steps… (the main button only when their command line is not found), and
  ZCode, which installs its plugin only in the app, has Steps… alone: a dialog with
  the numbered steps, their commands to copy and folders to show; for Hermes, Devin, WorkBuddy, ZCode and Kimi Work it also has
  Prepare the Folder, which puts the plugin folder in Open Artifacts' managed
  folder (the result and its next step show in the dialog, and the steps are read again). Doubao Work's Install and
  Update upload the plugin with Doubao's `dbx`; the first time, the result under its row (and in Steps…) shows the code
  to check, **Open the Sign-in Page** (only a `https://open.doubao.com` page is opened) and to press Install or Update
  again once approved. Its Steps… has **Download the ZIP** (making it first when it is missing, older or broken, then
  saving `open-artifacts-doubao-<version>.zip` in Downloads over one of that name and showing it in the Finder, with
  "Saved to <path>" and Show in Finder) and **Copy the Prompt**, the message for a Doubao task in this app's language;
  the prompt is in the list of steps too. Grok Bot has **Install or Update** (`send`), whatever its state, which is never known
  (its badge says Status unknown): it prepares the ZIP when needed and opens
  `grokbot://app/v1/prompt?text=…` with the message that names the ZIP's path (this app's language, or English when that
  does not fit in the 2,048 characters Grok Bot takes; `grokBotLink`). It is the only link to another app this one opens
  (`openAppLink`, `appLinkTarget`: that scheme, host and path, `text` and nothing else; the log leaves the message out).
  The result under the row says the message was handed over and what to do in Grok Bot, with **Copy the Message** for
  when nothing shows there; a ZIP outside the home folder, a message no link takes and a link no app opened each say so
  instead. Its ⋯ menu has Steps… (the same button, then **Download the ZIP** and **Copy the Prompt** for attaching it) and
  **How to Uninstall**, the guide's last step alone. Kimi Work's Install and Update register the plugin in Kimi Work's Personal
  plugins; its row's note then says what to click there (install it, or Update) until Kimi Work runs that version, and
  it has no Uninstall (its Steps… say how to remove it in the app). MiniMax Code's Install, Update and Uninstall copy
  the plugin folder into its plugins folder, or remove it, as for Cursor; its row's note says when another folder there
  holds Open Artifacts too (`minimax-name-taken`) or when its folder is a link MiniMax Code never loads
  (`minimax-link-skipped`), and the next step is a new MiniMax Code session. Trae's copy the plugin folder and add its
  hooks to `~/.trae/hooks.json`, or remove both; its row's note says when the hooks are missing (`trae-hooks-missing`) or
  when Trae has another copy (`trae-other-copy`), and the next step is a new Trae window.
  For Gemini on macOS, Install copies the launcher and registers a local MCP connector after **Allow Full Access**
  (file and network access). Repair fixes a copy left without a connector. Uninstall removes the exact launcher
  registration and folder. Quit and reopen Gemini after a change to refresh **Customize → Connectors → Custom apps**.
  When Orca requests approval, the page shows you the permissions and fingerprint. Approve runs the command again
  with `--approve`. An app that must be signed in or running first says so under its row. The apps not found are folded under "Not detected",
  each with a link to its setup page. Re-detect reads the list again; so does opening the page, the window coming
  back to the front (at most every 30 seconds, once the page was opened) and every action.
- **Skill for other agents**: a list of places, each with its state and buttons. **Global folders**: every known
  skills folder (`~/.agents/skills` first, then each agent app's, named with its app), with the copy in it or none
  (the engine's `skillTargets[].skill`): Install where there is none, Update where it is older (the main button),
  Uninstall and Show in Finder in its ⋯ menu; a newer copy, a link (never changed) or one not installed here is said
  in words. A whole copy elsewhere the engine knows is a row too; **Add Folder…** puts one in any folder picked.
  **Projects**: each project with a copy (skills folder, the folders linked to it, version, state; a light copy, made
  by the command line's `--light`, says so), with the same buttons; **Add Projects…** puts a whole copy in each project
  (as `--full`, the command line's default too; about 70 MB, which it says): it asks for the folder the copy goes in (`.agents/skills` by default, or another listed or added one) and the project's other skills folders
  that get a link to it (checkboxes: `.claude/skills` checked, `.github/skills`, and any folder added by its path inside
  the project, checked once added; `--link`), kept in the page's `localStorage` for next time, then for several folders
  at once, and installs into each in turn (a project with a copy already is brought to this version). **Update All**
  shows when more than one copy can be updated.
- **MCP server**: the entry for the global copy in the form each client takes (JSON `mcpServers`, VS Code `servers`,
  Codex's TOML, a command line; the main process writes it from the engine's command and arguments, `mcpText` in
  `src/agent-contract.ts`), with where it goes and Copy (which says Copied). A switch, when Node was found, writes its
  full path in place of `node`. With no global copy it says so, with Install (into `~/.agents/skills`).
- **Side by side**: each app and each folder of the skill runs its own action, so while one row installs the others can
  be clicked (`busy` lists what is under way; another action on the same app or folder is refused meanwhile). The
  engine writes its ledger (`installs.json`) under a lock, so actions running at once lose nothing of each other's;
  after each, the list is read again (once more when a read was already under way). The row does not wait for that
  read: what the action says it left (`app`, or the copy) goes into the list at once, in a queue too.
- **Queues**: several projects, Update All of the skill's copies and Update all of the apps' plugins run in the main
  process one command line at a time (their entry in `busy` names the folder or app under way, `queue` how far it is);
  one queue runs at a time. The skill's queue is alone among the skill's actions (the apps' still run); the apps' queue
  holds each app it updates (their buttons are off meanwhile; the other apps and the skill's actions still run). A
  failure does not stop the rest, the list is read again at the end, and the result shows each folder or app. A copy the
  service runs from, or a plugin that replaces an install from elsewhere, comes back asking: asked once for all of
  them, then those run again; an app that asks for the person’s approval (Orca or Gemini) is left to its own row, as the
  fingerprint is its own. Closing the app stops the queue.
- **Questions**: Uninstall, Migrate, Remove old version and uninstalling a copy of the skill are asked first, as is replacing an
  install that came from elsewhere (`--replace`) and changing the plugin the service runs from (`--restart-daemon`);
  an action that comes back `needs_replace`, `daemon_in_use` or `needs_approval` is asked about and run again. The main process decides
  them from the list and answers the page with a question and a ticket; only that ticket's yes runs it.
- **What the page sends** (`window.desktop.agents`: `get(refresh)`, `do(request)`, `onChange`): an app by id, an action
  from that app's actions, a skills folder by id, an installed copy by its place in the list shown (with the list's
  `generation`), a result's step by the result's id. It never names a path or a command; every argument is checked
  against the last list. An action runs for 5 minutes at most.
- **Progress and results**: while a command runs, its row's badge says what it does (Installing…, Updating…, …) over
  a moving bar, and its button too; a project or folder being installed that has no row yet shows as one. The result
  names its row (`row`: `app:<id>`, `target:<id>` or `copy:<path>`) and its part of the page (`section`): it shows under
  that row (brought into view; × puts it away), or under the part's heading when the row is gone (an uninstalled copy).
  Each row keeps its own: the results since the page was opened (and the newest one from before) stay until put away.
  Done says what the person still does (restart the app, …); an error says the failing step, with its command to copy
  and the end of its output. A queue's results show together under its heading (one project: under its row). A request
  the main process refuses shows under the row it was asked from.
- **Words**: every code of the engine's has this app's words in both languages; a code it has none for yet is shown in
  the engine's English.
- **A new version of the service**, which the plugins come with: the app's first run with it reads the list and, when an
  app has a plugin to update or move to the new name here, says so once in the notice, whose button (Open Agent Plugins) opens the page (`agentsNoticeVersion` in
  `settings.json` remembers the version). Nothing is installed by itself.

Test mode logs Copy, Show in Finder and links instead of doing them, and the engine looks at no Applications folder,
command-line folder or login shell of the computer's: a test passes its own (`OPEN_ARTIFACTS_AGENTS_APP_DIRS`,
`OPEN_ARTIFACTS_AGENTS_BIN_DIRS`, `OPEN_ARTIFACTS_AGENTS_LOGIN_SHELL=off`) over its throwaway HOME.

## Desktop application updates

Signed macOS Apple Silicon releases look for updates 15 seconds after launch and every 6 hours, in two places at once:
GitHub for the newest stable `desktop-v*` release (`src/desktop-release.ts`: the tags, then that release and its manifest,
`open-artifacts-desktop-darwin-arm64.json`; drafts, prereleases and releases without a manifest are passed over), and the npm
registry for the newest runtime (the daemon's own check). `src/update-plan.ts` makes one update of what it finds, from three
parts:

| Part | What | When |
| --- | --- | --- |
| `runtime` | the service and the built-in types, downloaded by the daemon (a delta where there is one) | npm has a newer one |
| `code` | this app's code (`out/`), a signed pack of about 1 MB ([code packs](RELEASING.md#code-packs)) | a newer Desktop with the same shell (`shell` in the manifest: Electron, the boot code, the native parts) |
| `full` | the whole app with a runtime, through Electron's native updater | the shell differs, this version's pack did not start here, or the runtime may not be updated on its own |

`src/app-update.ts` is the state of that one update:

- **The version** the app says it is, is the newer of its code's and its runtime's (`shownVersion`), and while an update is
  offered never the version offered.
- **Notices**: a new version is brought up at most once in 24 hours (`NOTICE_INTERVAL_MS`). Until then the update is `quiet`:
  Settings says it, the sidebar, the dot and the changelog do not. A check the person asked for, one marked important
  (`importantSince` in the manifest, `important` in the runtime's check) and one already on show are never held back.
  `<userData>/updates.json` (`src/update-memory.ts`) keeps when the last notice was.
- **Order**: the runtime is put in place first, as the new code may need it (`minRuntime`). npm may list a release later
  than GitHub does; the app then waits for it, up to a day, before it takes the whole app instead. A part that is done
  stays done when a later one fails.
- **Finishing**: with `code` or `full` the app starts again through the unsaved-work guard, and with `full` it is also installed
  on quit. With the runtime alone only the service restarts, after the same question; the daemon does so by itself once idle.
- **At start**, when the code needs a newer runtime than the service runs, the service is restarted on the newest here; with
  none new enough, the app steps back to the code it came with.

Automatic checks default on (`appAutoCheck`); automatic downloads default off (`appAutoDownload`). Both are saved
in `<userData>/settings.json`. The sidebar's Update button starts the download and opens a window with the progress in
bytes of all parts together, the release notes and Cancel Download (not while the service downloads: the other apps may be
waiting for it too). Closing the window keeps a download running. Chromium downloads the app's files and verifies their size
and SHA-256 against the manifest; the whole app then goes through a private loopback handoff to Electron's native updater,
which verifies it again and checks code signing. Development, local ad hoc and test builds never check or install.
Test mode's `--app-update [full:]<version>[,…]` stands in for releases of the app. See the bilingual
[release and update guide](RELEASING.md) / [签名、发布与更新指南](RELEASING.zh-CN.md).

## From Open Artifact 0.19.x

The app was called Open Artifact before 0.23.0. An app of then updates in place and keeps what it had; the old names
are spelled only in `src/legacy.ts`, which says for each why it is still taken:

- **Updates**: each release also carries the files 0.19.x apps look for (`desktop-updates-darwin-arm64.json` and
  `Open-Artifact-<version>-darwin-arm64.zip`, the same ZIP) and GitHub sends the old repository's addresses on; see
  [RELEASING.md](RELEASING.md#from-open-artifact-019x). The update keeps the package's file name,
  `Open Artifact.app`; artifact apps look for the desktop app there too, after `Open Artifacts.app`.
- **Electron's folder** (the person's run): `~/Library/Application Support/Open Artifact` is renamed to
  `Open Artifacts` before the single-instance lock, the settings or a session opens it, and a link is left at the old
  path. While an app of before runs in it, the new start uses it as it is (the lock hands the start over); a rename
  that fails keeps the old folder until the next start. With both folders there, the new one is used. A development
  or test run uses `<home>/desktop/` as always.
- **Sign-ins**: Chromium encrypts a session folder's cookies with the keychain item "<app name> Safe Storage". A
  folder that has sessions from before the rename keeps "Open Artifact Safe Storage"; `safe-storage.json` in the folder
  records the name it uses. The partitions `persist:open-artifact-pages` and `persist:open-artifact-servers` take the
  new names (their folders are renamed at start).
- **Installed artifact apps**: `~/Applications/Open Artifact Apps` is read beside `~/Applications/Open Artifacts Apps`.
  The apps there stay where they are (the Dock, Launchpad and aliases know them by path), refresh, repair and uninstall
  there, and their packages are claimed there when renamed; new installs go to the new folder, and the old one is
  removed once it holds no app. Records and `artifact-app.json` are unchanged.
- **Links**: `open-artifact://artifact/<id>` opens as `open-artifacts://artifact/<id>`, in the desktop app and in an
  artifact app.

## Setup and build

At the repository root, build the runtime pieces first:

```bash
npm run build && node scripts/build-skill.mjs
```

Then in `apps/desktop`:

```bash
npm run setup    # npm install, then install-electron (Electron 45 downloads its binary only on this step)
npm run typecheck # strict types for sources, pages, scripts and all tests
npm run build    # copies the runtime into resources/runtime, bundles src/ and renderer/ into out/
```

TypeScript development and validation: [English](DEVELOPMENT.md) · [简体中文](DEVELOPMENT.zh-CN.md).

## Running it in development

From the repository root, `npm run desktop` handles missing dependencies, builds the latest local runtime and app,
then starts Vite React/CSS hot updates and watches changes: runtime changes rebuild and restart only the daemon (tabs
reload), main/preload changes wait for `r` typed in its terminal, so the app is never brought to the front by an edit. It defaults
to `<repo>/.desktop-dev/` and daemon port 4890; `npm run desktop -- --home /tmp/oa-desktop --port 4891` overrides them.
Such a run keeps new artifacts in `<home>-workspace/artifacts/`, and your agents do not see it: `--shared-home` runs on
your own library and the daemon they use.
Closing the app or pressing Ctrl+C stops Vite and the development daemon. See [English](DEVELOPMENT.md) ·
[简体中文](DEVELOPMENT.zh-CN.md) for the update and restart behavior.

For manual runs after building:

A development build (not packaged) always runs on a profile of its own. It refuses to start on the default home
(`~/.agents/open-artifacts`) or on port 4800, so it never connects to, stops or replaces your own daemon:

```bash
npx electron . --home /tmp/oa-desktop/oa --port 4890 [--open <artifact id>]
```

`--home` (or `OPEN_ARTIFACTS_HOME`) and `--port` (or `OPEN_ARTIFACTS_PORT`) are both required. Electron's own folders
(user data, session data, logs, crash dumps) go under `<home>/desktop/`. The daemon started this way keeps running
after the app quits; stop it by the pid in `<home>/daemon.json` once the app is closed (while the app runs, it starts
a daemon again when its daemon goes away).

Test mode (`--test-mode`, with `--devtools-port <n>`) keeps the window hidden, keeps the app out of the Dock, only
logs links that would go to the system browser, and opens DevTools on that port for the tests to drive; it also turns off
Chromium's backgrounding of hidden windows, so the pages of a window never shown keep their animation frames and
timers. Only in test
mode: `--locale en|zh` and `--theme light|dark` set the language and the look, before the settings, and
`--thumbnails` takes thumbnails although the window is never shown, and `--offline` refuses every request a page of
the app makes past this computer (the window's, the views', the thumbnails'), logged as `offline: blocked …`.
`--app-update <x.y.z>` stands in for a newer release of the app: the offer, its download and "ready" run in the app
with nothing asked of the web, downloaded or installed. With several versions (`0.99.0,0.99.1`), each comes out once the
one before it is downloaded.

## Artifacts installed as apps

An artifact can be installed as a macOS app of its own (`src/installed-apps.ts`, `src/installed-apps-macos.ts`).
**Install as App…** is in a card's More menu (through the library page's `cardActions`), a sidebar row's right-click
menu, a tab's right-click menu and the File menu (for the tab in front), on macOS only (elsewhere none of these is
there). Each opens one dialog
(`renderer/src/InstallAppDialog.tsx`), which asks `desktop.apps.state(id)` when it opens and shows:

- **unavailable**: why (a development run, an artifact of a site, the artifact or its folder missing). A development
  build shows the entries, but the dialog says only the packaged Open Artifacts can install;
- **available**: the name and the install folder; where the package cannot be cloned, the room a copy takes and a box
  to say yes to it (`allowCopy`); a name taken meanwhile, a clash or an error in words;
- **installing** / **busy** (another call works on it: asked again every second);
- **installed**: Open, Show in Finder, Uninstall… (asked first), and Update when the desktop app changed since;
- **needsRepair**: why; Repair when its place holds its own package or nothing, Remove Record always (only Remove
  Record when its place holds something else).

The bridge: `desktop.apps.state(id)`, `install(id, { confirmedName, allowCopy })`, `open(id, installId)`,
`reveal(id, installId)`, `uninstall(id, installId)`, `refresh(id, installId, { allowCopy })`,
`repair(id, installId, { allowCopy })` and `forget(id, installId)`.

- **The package**: an APFS clone (`cp -Rc`) of the packaged desktop app in
  `~/Applications/Open Artifacts Apps/<title>.app` (apps installed before the rename stay in
  `~/Applications/Open Artifact Apps`, see [From Open Artifact 0.19.x](#from-open-artifact-019x)), the title as it is (Chinese, `#`, `?`, `%` included; `/` and `:`
  become `-`, tabs and line breaks spaces, other control characters are dropped). Only `CFBundleDisplayName`, `CFBundleIdentifier` (`dev.openartifact.app.<installId>`) and the icon
  (`AppIcon.icns`, one per type from `Contents/Resources/app-icons/`) change, and `CFBundleURLTypes` is removed;
  `CFBundleName`, `CFBundleExecutable` and the helpers stay the desktop app's. The menu bar's bold name stays
  "Open Artifacts"; the Finder shows the artifact's name; what the Dock and ⌘Tab show has not been checked. It gets
  `Contents/Resources/artifact-app.json` (home, artifact, install id, the desktop app's version) and is signed ad hoc
  on the outer package only, then checked with `codesign --verify --strict`. Where the folder is not on the same APFS
  volume as the desktop app, the answer is `needsCopy`; `allowCopy` copies it with `ditto`. Two artifacts of one title
  get `<title>` and `<title> (2)`.
- **The records**: `<home>/desktop/apps/<installId>.json`, written atomically, one operation per artifact at a time;
  phases `installing`, `installed`, `uninstalling` and `refreshing`. The steps are checked again at every start
  (`reconcileAll`): a finished one is committed, an unfinished one cleaned up or put back, anything else answers
  `needsRepair`. Every path written is checked to be inside the install folder, inside `HOME`, and a package is touched
  only when its `artifact-app.json` names the record's install id.
- **Renamed or moved in the Finder**: renamed inside the install folder, the package is claimed (the record's
  `bundlePath` and `displayName` follow it) by the desktop app's next check and by the app's own start. Moved out of
  the folder, it is not: the record answers `needsRepair` (`missing`, repairable), and the app's own page says where it
  belongs (move it back, or install it again) with a button that opens the artifact in the desktop app. Moved back, it
  is installed again, with the same install id.
- **Uninstall**: the record says `uninstalling` (with the time it was asked); a running app (its pid in
  `<home>/desktop/apps/<installId>/running.json`) sees it within a second and quits as ⌘Q would (unsaved work asked
  about). After 15 s without it quitting, the record is put back and the person is asked to close the app. Then the
  package goes to the Trash (`shell.trashItem`), its preferences are forgotten (`defaults delete <bundle id>` clears
  its keys; then its file `<bundle id>.plist` in `<CFFIXED_USER_HOME, else the account's home>/Library/Preferences`
  is removed, for a bundle id of the app's own form only), and the record and the app's own folder are removed.
  Remove Record forgets the preferences the same way. A package that is not the record's is left where it is. Installed
  again, an artifact gets a new install id, so an old uninstall never touches the new app.
- **Refresh and repair** (one rebuild): a new package is built beside the old one (`<installId>.app` in
  `<home>/desktop/apps/`), with the same install id, bundle id and name, then swapped in (`refreshing`, the old one kept
  as `<installId>.old.app` until the swap is committed). Only while the app does not run. After the desktop app's
  check at start, the apps made by another version are refreshed; the dialog's Update does it for one; Repair rebuilds
  one that needs repair when its place holds its own package or nothing. The check at start also points the records at
  the desktop app where it is now (`templatePath`).
- **The daemon running from an app's package** (`src/daemon-host.ts`): an app that started the home's daemon with its
  own executable or runtime writes `<home>/desktop/daemon-host.json` (`{ pid, startedAt, exe, bin, bundlePath,
  installId }`; it counts only while `daemon.json` names that pid and it is alive). With it, the daemon's runtime
  folder in `<home>/runtimes.json` and the daemon's own `runtime.status`, the desktop app knows when the daemon lives
  inside a package. Before an uninstall, refresh or repair moves or removes that package, the daemon is restarted from
  the desktop app's own runtime (the service panel's restart; never while a tab holds unsaved work) and checked again;
  when it still runs from there, nothing is moved, the record stays as it was, and the answer says `daemonInUse` (the
  dialog says so in words). The refresh after the check at start never restarts the shared daemon: such an app is left
  (`daemon-in-use`) for the dialog's Update. At start, the desktop app and the app (after it connects, before its
  artifact opens) restart a daemon that lives in an installed app's package that is gone (renamed, moved or
  removed: a file its marker names, or a path of it inside the install folder); a daemon whose files are gone anywhere
  else is left to itself.
- **The app**: `src/start.ts` reads `artifact-app.json` first; with it, `src/artifact-app.ts` runs one window for one
  artifact (`src/artifact-window.ts`, its views made as tabs make theirs by `src/artifact-view.ts`), with the
  standard title bar, its own Electron folder (`<home>/desktop/apps/<installId>/`, one instance), the desktop app's
  look and language, and a short menu (File: Show in Finder, Close). The daemon is started with a desktop app's
  executable and runtime: the record's `templatePath`, else another record's, else `/Applications/Open Artifacts.app`
  or `~/Applications/Open Artifacts.app`, then `Open Artifact.app` in those folders (where an update from 0.19.x left
  it; never these in test mode), the first with a runtime it can use; the app's
  own only when none is found. Links to the desktop app go to the first of those. Links to other
  artifacts, "All artifacts" and Duplicate go to the desktop app. An agent's open is never shown here (the daemon gives
  those to the desktop app only). Without its record, moved out of its folder, or with the artifact gone from the
  library, it shows why on its own page (`renderer/artifact-app/`). Its pages are checked by `src/page-url.ts`
  (`pathToFileURL`), so a name with `#`, `?` or `%` works.
- In test mode, opening a package (`open`) is only logged (an install answers `launch: 'skipped'`), and the Trash is
  not used: the package (checked to be the record's, inside the install folder) is removed and that is logged.
  `defaults delete` of the exact bundle id runs in test mode too; the preferences file is removed in test mode only
  when its folder is inside the test's own `HOME` (and that `HOME` is not the account's), else it is left and that is
  logged. macOS writes it in the account's own `~/Library/Preferences` whatever `HOME` or `CFFIXED_USER_HOME` say, so
  a test run leaves an empty `<bundle id>.plist` there for each generated app it started.

## Packaging

```bash
npm run package        # npm run build, then scripts/package.ts
npm run package:release # Developer ID signed, notarized ZIP / DMG; requires signing credentials (Windows: installer + ZIP)
npm run test:packaged  # the packaged app's checks (test/packaged/); package first
```

On Windows, `scripts/package.ts` makes `dist/Open Artifacts-win32-x64/` (x64, `Open Artifacts.exe` with the app's
`.ico`, `out/` in `resources/app.asar`, the runtime in `resources/runtime`), unsigned. `npm run package:release` there
also writes the Squirrel.Windows installer (`Open-Artifacts-<version>-win32-x64-setup.exe`), a portable ZIP,
their SHA-256 files and `release-win32-x64.json` to `dist/release/` (`scripts/windows-distribution.ts`); the app
answers the installer's `--squirrel-*` starts in `src/squirrel.ts`. `npm run test:packaged` runs the packaged app's
checks there too; the install-as-app suites are macOS only. See [RELEASING.md](RELEASING.md#windows).

`scripts/package.ts` makes `dist/Open Artifacts-darwin-arm64/Open Artifacts.app` (`dist/` is ignored by git): macOS
arm64, a folder signed ad hoc on this computer
(`codesign --force --deep --sign -`, the package only). It carries `out/` (the main process, the preloads, the
pages) in `Contents/Resources/app.asar` (Electron checks it against `ElectronAsarIntegrity` in `Info.plist`) and the
runtime in `Contents/Resources/runtime`, and the icons of installed artifact apps in
`Contents/Resources/app-icons/`. The app icon (the Open Artifacts mark on a white rounded square with a faint grey edge: both sheets' lines
in the brand blue, the back sheet filled pale blue, the front one white, the dot amber) and the type icons (still placeholders) are drawn by `scripts/placeholder-icon.ts`; `node build.ts` also
writes the app icon as `out/icon.png`, which a development run puts in the Dock. The
stable bundle id is `dev.openartifact.desktop`. The package's entry is `out/boot.mjs` (`src/boot.ts`), which runs the
app's own `out/main.mjs` or a newer code pack from `<userData>/code/`. `dist/code/` holds this build's own pack, signed ad
hoc, which only a local build takes ([code packs](RELEASING.md#code-packs)). Electron's fuses are left as they are: `RunAsNode` stays
on, the daemon and the type servers run on the app's own executable. No URL scheme is declared by default, and
nothing is installed or registered. `OA_DESKTOP_URL_SCHEME=1 npm run package` declares `open-artifacts://` and
`open-artifact://` (links written before the rename) in the package's `Info.plist` (`CFBundleURLTypes`, from
`scripts/info-plist.ts`); macOS then sends such links to the app once
it has been run from where it is installed. Nothing is registered by the app or the script either way. Electron's zip
comes from `@electron/get`'s cache when it is there.

`npm run package:release` signs nested code inside out with Developer ID, hardened runtime and a secure timestamp,
notarizes and staples the app and DMG, signs the code pack, verifies the extracted ZIP and Gatekeeper, and writes ZIP / DMG,
the code ZIP, SHA-256 files and a public report plus the updater's manifest and feed to `dist/release/`. Missing credentials or failed Apple checks stop the release. GitHub Actions
supports credential validation, candidate builds and publication from `desktop-v<version>` tags, independently of npm
releases. The desktop version follows the bundled runtime; a release may leave Desktop out
(`node scripts/desktop-changed.mjs` at the repository root says whether it needs one). See the signing, backup, secrets and release guide:
[English](RELEASING.md) · [简体中文](RELEASING.zh-CN.md).

The packaged app started with no arguments uses your own home and port, as it will for the person. Start it for a
test only through the test code (`launchApp(…, { binary })`), which always passes `--home`, a port other than 4800,
`--test-mode` and a throwaway `HOME`; a test-mode run of the package is guarded like a development one.

## Tests

```bash
npm run check         # strict typecheck, then builds and runs development tests
npm test              # builds, runs non-Electron unit tests in parallel, then Electron tests sequentially
npm run test:unit     # non-Electron unit tests in parallel only
npm run test:electron # builds, then runs Electron tests sequentially
```

- `unit.test.ts`: the profile guards and test-mode flags, the navigation rules, back and forward over tabs (and the
  Library tab's folders), the window's settings file (and the choices of the look and the language), what the page
  may ask of the Library API (the folders' calls checked field by field and the daemon's codes passed on, the settings
  view's routes too, each with its method, and the app's words agreeing with the view's; Move files to… named apart
  from the page's Move to),
  the links the app takes (`open-artifacts://artifact/<id>`, and `open-artifact://` of before the rename;
  `open-artifacts://install?entry=<slug>@<marketplace>`, and the forms refused) and the
  arguments that ask to open, what a package adds to its `Info.plist` (the devices' usage descriptions, and the URL
  type with both schemes with `OA_DESKTOP_URL_SCHEME=1`), that no source registers the
  scheme, and the sites' navigation rules against a fake daemon; no Electron.
- `site-switcher.test.ts` (in `npm test`): the site switcher's logic: the button (the default site, or only this
  computer; its dot and words), the rows (the sites that are on, in order; the default checked; what a click does; which
  have Open).
- `no-node.test.ts`: with no `node` on PATH, Electron as Node starts a detached daemon on a free port and the blank
  Docs, Sheets, Slides and Whiteboard artifacts it creates open with their editors (`test/probe/chain-probe.ts`).
- `smoke.test.ts`: the app in test mode: a blank doc in a tab, typing reaches the artifact's folder, no Node or
  bridge in the view, the tab comes back after `open-artifacts daemon restart` and after the daemon is stopped (the bar
  says it is reconnecting meanwhile), the daemon outlives the app.
- `devices.test.ts`: which request gets a device (`src/devices.ts`), then a `page` artifact in the running app with
  Chromium's fake camera: none before the Shell's dialog is answered, a working one after Allow, refused once it is
  taken back.
- `navigation.test.ts`: the navigation guards and the permission handler in the running app (a frame from the web is
  refused, a slide's YouTube player is let in, a page's full screen covers the window and ends when another tab comes
  forward), `--open`, and the refusal of port 4800 and the default home.
- `home.test.ts`: the sidebar, the tab bar and the home page in the running app: the list and its live updates,
  opening a card, pin and fold, rename, delete and undo, Duplicate, the new dialog (a blank doc whose typing reaches its folder,
  an empty design with the Shell's prompt, a failed create that says why), the tab bar's + menu (its types, then Import
  from link…, which opens the home tab's dialog with the keyboard in its input; the home page's heading has no button
  for it; Folder first), back and forward, folding the sidebar,
  search, that the page never sees the token or reaches the daemon itself, and that artifacts two agent sessions made
  (kept in the Open Artifacts folder) say their project under the title and in the sidebar row's tooltip, with the
  filter menu's Project submenu narrowing the library to one project or two; and that Recent lists every artifact not
  pinned (27 here, past the 8 it used to stop at) with the sidebar scrolling to the last.
- `folders.test.ts`: library folders in the running app: the daemon's folders on the home page and a folder's page,
  its own New filing what it makes in that folder, a pinned folder in the sidebar (Pin to sidebar, opening the library
  there from an artifact's tab, following a rename, leaving when unpinned or deleted), back and forward over the
  folders opened, and the main process refusing what is not a folder call while the daemon's codes reach the page.
- `look.test.ts`: Chinese words and the dark look (`--locale zh --theme dark`), the thumbnail of an
  artifact that has none taken, saved at its version and shown through `oa-thumbnail:` (`--thumbnails`), the same one
  after a change, none for a blank doc, and the scheme refusing what is not an id.
- `service.test.ts`: the service panel against the real daemon (version, address, pid, the apps, the editors),
  an editor's restart, `doctor` with no `node` on PATH, Restart (the pid changes, the tab comes back), Stop (it stays
  stopped) and Start, a stop while a second kit harness is connected (it starts the daemon again; the panel says so
  and connects), and that the daemon's token is in no answer, pushed view or error the page gets.
- `update.test.ts`: runtime updates against a fake registry on `127.0.0.1` serving a newer runtime that runs:
  Check, the offer, Update and Restart now (asked first; the daemon then runs the newer one), a failed check, the
  "check for updates" switch (`bundled` and back), and updates off for the computer (nothing offered, no buttons).
- `one-update.test.ts`: one update for the app and the service, with a stand-in release (`--app-update`): a new
  version's notes as a dot on the version and no panel, the app's update as the only offer (sidebar, dot, changelog),
  the one Updates group in Settings, the app following a service that was updated first, and a newer release that comes
  out while one waits for a restart.
- `settings-view.test.ts`: the settings view in the Library tab: the sections' order, names and icons, the sidebar's
  current row, the success and warning colors in both looks, the page's Artifacts and Settings tabs, Search and the
  Library row; Settings,
  `⌘,` and Check for Updates… bringing the Library tab forward with an artifact in front; the app's updates and
  the service line (its panel over the view, the section kept); `library.settings` against the real daemon (the
  view's routes answer, `runtime.update` and other names refused) and the shared sections drawn; the look at once,
  a changed language with Reopen (only logged), the folder for new artifacts and the names made in it, Show in Finder
  (only logged), the versions; the defaults with no switches and no settings file; `--locale` and `--theme` making
  those controls read-only.
- `agent-apps.test.ts`: Agent plugins in the main process with the command line replaced: the list picked field by
  field (the global folders with their copies, the copies to update), one action per app or folder at a time (others
  side by side, a queue alone among the skill's, a read after an action), every request checked
  against the last list, the questions (and the flags their yes adds), `needs_replace` and `daemon_in_use` asked about
  and run again, results and the row each names, several projects, Update All of the skill's copies and of the apps'
  plugins as a queue (one failing, the restart or the replacement asked once, an approval left to its row, one queue at
  a time, closing stops it), a project's skills folder and links checked (`projectDirOf`), the MCP entry in each
  format (`mcpText`), the notice's count, the test-mode environment; Doubao Work's Download the ZIP (prepared first
  when offered, saved by version into the test's downloads folder over one of that name, shown; a failed prepare saves
  nothing), Copy the Prompt in Chinese and English (the English the engine's `DOUBAO_PROMPT`), Grok Bot's, which names no command, and the sign-in page
  opened from an install's result only when it is `https://open.doubao.com`; Grok Bot's Install or Update (prepared first,
  the link's message in both languages and in English when the Chinese one is too long, one link for two clicks, and what
  each refusal says); every code of the engine's has words in
  both languages, with its arguments.
- `agents.test.ts`: Agent plugins against the carried command line over a throwaway HOME and a fake Applications
  folder: the sidebar's row opens the section (the page in front, Settings not), the badges, Install (Installing… seen
  while it runs, the result under Cursor's row, put away with ×) and Uninstall (asked first) on Cursor, the old name's
  folder moved with Migrate (the dot meanwhile), DeepSeek Harness's Steps, Hermes's Prepare the Folder, Grok Bot's Install or
  Update (refused with the ZIP outside the home folder; in an app whose home is inside it, the link logged, the message
  copied, Steps and How to Uninstall), Pi and OpenCode
  installed with one click and Orca's approval asked and given (fake command lines from `e2e/lib/fake-agent-bin.mjs`; Orca on
  macOS only), Gemini on macOS (a temporary Core Data store, no files or connector before approval, three tools
  registered after **Allow Full Access**, both the connector and launcher gone after Uninstall), the skill's
  global folders listed not installed (the MCP entry says to install one), Install in `~/.agents/skills`, the MCP entry
  in each format and Copy, an older copy in `~/.claude/skills` (the dot) updated, a whole copy into two projects at once
  (`desktop.test.pickNext` twice: the folder dialog picks every path given) each linked from `.claude/skills`, one
  uninstalled (asked first) with its link, a third with its copy in `.claude/skills` and a link from a folder added in
  the dialog (a bad one refused; the choice kept), a failed action with its step under its row, a folder's Install
  clicked while Antigravity installs (both done, each result under its row); then a new version's notice, once, in
  Chinese, whose button opens the section.
- `stale-tab.test.ts`: a tab with unsaved work (its folder read-only) keeps its page across a service restart (whose
  question names it), is connected again by itself with no Reload, and saves once the folder can be written; the same for
  words written while the service was stopped. A page the new daemon does not know (the test takes the home's key away)
  is kept as it was and shows Reload; Reload asks first: Cancel keeps the tab, Reload lets the work go and brings it back.
- `unsaved.test.ts`: a tab's close waits for the save (saved in time: it closes, no question), else asks: Cancel and
  Escape keep it, Close anyway closes it, through the ×, Close Tab and `desktop.close`; a tab with no saved state
  closes at once; a real unsaved edit (a read-only folder) is asked about; the quit and the window's close wait, name
  every tab with unsaved work, and Cancel keeps the app while Quit anyway quits it. The saved states are set by the
  test (`desktop.test.saved`), so nothing waits on timing.
- `instance.test.ts`: a second start in the same home exits 0 at once and its `--open` and link open in the first;
  links of other forms are refused (a second start's, `open-url`'s, the `open-url` command's, a start's arguments);
  two homes run side by side; a link as a start's argument opens; `open-artifact://` links of before the rename open
  the same way; a partition folder of before is renamed at start; a new session folder records the keychain item of
  now in `safe-storage.json`.
- `legacy.test.ts`: the rules for the names of before the rename (`src/legacy.ts`), in throwaway folders: Electron's
  folder renamed with a link left, kept while an app of before runs in it (a lock of a dead or another computer's
  process does not count), kept when the rename fails, the new one when both are there; the folder an artifact app
  reads the settings from; the partitions; the keychain item's name, written once and kept; both link schemes; the
  release's files for 0.19.x apps, checked with 0.19.2's own feed code (`test/lib/app-update-feed-0.19.2.ts`).
- `relocate.test.ts`: an artifact whose folder was moved: its tab says so with the old path and loads no Shell;
  Relocate… to a wrong folder shows the daemon's answer, to the right one opens it; Remove from Library forgets it and
  leaves the folder. The folder dialog is never shown (`desktop.test.pickNext`).
- `acceptance.test.ts`: beside a fake agent app (harness-kit's `createHarness`): Open Folder… on the folder of an
  agent's artifact gives one owned by nobody; an agent's artifact edited in the app keeps its owner; an agent's
  `update` to a doc open in the app shows in its tab without a reload.
- `settings.test.ts`: the look and language settings in an artifact's view: `navigator.language`,
  `prefers-color-scheme` and `data-theme` in the Shell page and in its editor's frame, the Shell's words, the look
  switched at once in an open view, a changed language waiting for the app to open again (`restartNeeded`) and then
  taking effect, and test mode's `--locale` and `--theme` coming before the settings.
- `downloads.test.ts`: a Docs export (Markdown) and a Sheets export (CSV, twice: ` (2)`), the folder's zip twice and
  a page's `blob:` file twice, each in the throwaway HOME's Downloads with no dialog and named in the notice (its Show
  in Finder and Close); a download from another loopback server cancelled.
- `menu.test.ts`: the menu bar's structure, shortcuts and greyed-out items, and each command by name: New by type,
  the Edit items, previous and next tab, Close Tab, Reload, the sidebar, zoom, Show in Finder, Move Files To… (the folder
  moved, the artifact opening from there), Open Folder…, Import…, Import from Link… (from Settings: the home tab in
  front with the dialog, its input with the keyboard, and a link the share service took down said in it), the logs, doctor, About, Settings, and
  the card's and the sidebar row's menus.
- `offline.test.ts`: with `--offline`, and the daemon and the type servers sent to a proxy of the test's that
  refuses everything: Docs, Sheets, Slides and Whiteboard each made new, edited, quit, opened again with the edit,
  and exported once; the daemon and at least one type server are checked to run with the proxy variables
  (`HTTP_PROXY`, `HTTPS_PROXY`, `NODE_USE_ENV_PROXY=1`); Slides is also exported as PowerPoint with its current fonts,
  whose outcome is reported, not asserted; what was refused is listed (`OA_DESKTOP_OFFLINE_REPORT=<file>` writes it as
  JSON).
- `servers.test.ts`: against two real sites (`packages/host`, `test/lib/host.ts`) on loopback ports, data in the
  profile, approved through the site's own forms (no browser): the switcher's rows (the daemon's sites that are on, in
  order); adding from its Add a site… (what the site offers, the name, "Make this the default site", the code, the
  wait); Settings naming the default site; choosing a site in the switcher sets only the default, and "Only on this
  computer" clears it; automatic publishing on (the app's and an agent's new artifacts go up, their tabs stay here on
  the local copy) and off; an artifact worked on live and on a local copy again (its tab goes to the site's page, says
  that it is live, and comes back: from elsewhere once it is not in front, from the tab's menu at once); changes made on
  the command line (default, automatic publishing) shown; a site that stops (the tab of an artifact worked on live shows
  the editable working copy); Open site (`desktop.sites.open`: a tab in the servers' partition with no preload, no
  token, no ticket, that closes without asking; this network, an unknown id and an address refused); removing asked
  first.
- `open-in-app.test.ts`: a fake agent app (harness-kit, no `open` of its own): with "Open agents' artifacts in this
  app" off, its `Artifact open` opens no tab; turned on in Settings, it opens a tab here and the browser is not used
  (`opened_in: "desktop"`); the setting refused from an agent's session.
- `packaged/packaged.test.ts` (`npm run test:packaged`, not in `npm test`): the packaged app uses the throwaway
  folders when given them; with no `node` on PATH the four types open and the daemon and the type servers run the
  package's executable; an edit kept across quitting; doctor; a copy of the package in another folder starts; the
  default package's `Info.plist` declares no URL scheme.
- `code-pack.test.ts` (in `npm test`): which code a start runs, the state file, a pack put in place or refused, the code
  that says it works, a pack waiting for its runtime, the two ids and the signature a build gives it.
- `packaged/code-pack.test.ts` (`npm run test:packaged`, macOS): real starts of the packaged app with packs signed ad hoc,
  most of them a stand-in (`lib/stand-in-code.ts`), one the app's whole code: a good one is confirmed, a changed one deleted,
  one that throws marked bad and the app started again, one that never comes up dropped after three starts; a second start,
  a pack for another app and an artifact installed as an app change nothing.
- `installed-apps.test.ts` (in `npm test`): the installer with a fake package and signing: names, records, the steps
  cut at each point and put right at the next start, the path guards, clashes, `needsCopy`; renamed and moved
  packages; uninstall (not running, running, given up after the timeout, a Trash that fails); refresh and repair cut at
  each step; a package that is not the record's never moved; the daemon running from a package (restarted first, or
  refused with `daemonInUse` and nothing moved; skipped by the refresh at start; a stale `daemon-host.json` ignored);
  the preferences file's removal and its test-mode guard; the install folder of before the rename (its apps listed,
  refreshed, claimed and uninstalled there, new installs in the new folder, the emptied folder removed, the path
  guards on both).
- `install-app-ui.test.ts`: a development run: the four ways in open the dialog, which says only the packaged app
  installs; nothing written to the install folder.
- `packaged/installed-apps.test.ts` (`npm run test:packaged`): installed through the bridge (signature, bundle id,
  name, manifest, record, distinct inodes and shared APFS content IDs for over 75% of the bytes in the template); two
  artifacts of one title; a cold start with no `node` and no daemon (the daemon runs the desktop app's executable, an
  edit is saved and the desktop app shows it); the daemon ending while something is not saved, or is written meanwhile
  (the same page, connected again, no Reload); the daemon killed while the desktop app is open too (one starts, for
  both); one instance, and side by side with the desktop app; an agent's open never shown in it; a broken manifest, a
  removed record, an artifact removed from the library. Its apps are started
  only through `launchArtifactApp` (their executable, `--test-mode`, a port other than 4800), and the preferences
  macOS keeps for them are forgotten after the run (`defaults delete` of their exact bundle ids clears the keys; macOS
  still leaves an empty `<bundle id>.plist` in the account's `~/Library/Preferences`, which a test never removes).
- `packaged/installed-apps-names.test.ts`: a title with Chinese, `#`, `?` and `%`: installed, a cold start, the
  unsaved question's Yes, the "needs repair" page's button.
- `packaged/installed-apps-manage.test.ts`: the dialog state by state (installing held at a step, busy, Update,
  Repair, Remove Record only); the desktop app moved (the app's own executable runs the daemon); "Open in App" off;
  renamed and moved out in the Finder; an app in the install folder of before the rename (claimed there by its own
  start, refreshed there at the desktop app's start, moved to the folder of now and claimed, the emptied folder
  removed); refresh at start; uninstall running (quits by itself), with unsaved work kept
  (given up after the timeout) and not running, its preferences file removed (a planted one: that desktop app runs
  with `CFFIXED_USER_HOME` set to the test's `HOME`); installed again with a new install id.
- `packaged/installed-apps-daemon.test.ts`: the daemon started by an app's own package (no desktop app), then: the
  package renamed and the app started again, its Update, another app's uninstall, and its own uninstall (refused first
  while a tab holds unsaved work). Each time the artifact opens, the daemon's log never says "is not installed", and
  the daemon has a new pid when the package it ran from moved (the same pid for the other app's uninstall).

Every test uses a throwaway profile (`HOME`, `OPEN_ARTIFACTS_HOME`, `TMPDIR`) and a free port other than 4800, with a
whitelisted environment (`OPEN_ARTIFACTS_BROWSER=none`, `OPEN_ARTIFACTS_DESKTOP_LAUNCH=off`,
`OPEN_ARTIFACTS_RUNTIME_UPDATE=off`, `OPEN_ARTIFACTS_RELEASE_NOTES=off` and `OPEN_ARTIFACTS_REGISTRY` on a closed loopback port
unless a test brings its fake registry; never the computer's policy file), and stops the daemons it started by the
pid in their `daemon.json`. In test mode, opening a folder, Show in Finder, the folder and file dialogs, Reopen,
About and full screen are only logged (a test gives Open Folder…, Import… and Move Files To… their path, and
`desktop.test.pickNext(path)` the next pick of a page's button such as Relocate…; a dialog of several folders, such as
Add Projects…, picks every path given). Test mode only, in the bridge:
`desktop.test.saved(id, saved)` sets what a tab's Shell said of its saving, `openUrl(url)` is macOS's `open-url`,
`quit(force)` is ⌘Q (`force`: without asking, for a test's cleanup) and `closeWindow()` the window's close button. Set `OA_DESKTOP_KEEP=1`
to keep the profiles, `OA_DESKTOP_VERBOSE=1` to see the app's log.
