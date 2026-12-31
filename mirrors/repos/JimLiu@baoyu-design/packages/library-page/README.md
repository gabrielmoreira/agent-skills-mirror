# @openartifactsai/library-page

The Open Artifacts library page as a React component: the list of artifacts (grid or list, search, filters by type,
project, date and sharing), new artifacts from the New menu, rename, pin, duplicate, copy link, delete with undo, thumbnails, an
update panel, the changelog, and the settings view (the sites artifacts are shared to, the send
targets, model sources, access and limits, usage, types, the version and its updates). Three hosts mount it: the DSH plugin (`plugins/dsh`) in DSH's sidebar, bundled into
its `lib/client.js`; Open Artifacts Desktop (`apps/desktop`) as its home tab, bundled into the window's page; and the
daemon's library page (`packages/shell/src/home/library/`, built into `dist/daemon/home/library/` and served at
`/_open-artifacts/home/library/`), which an agent app's MCP Apps view (Antigravity's sidebar) frames. The
package is private: hosts in this repository bundle it.

The page knows nothing of the app around it. A host gives it its routes, its app and its words through the interfaces
below, maps the page's `--oa-page-*` tokens onto its own design tokens, and sets two attributes on the page's root.

## Entries

| Import | What it has | DOM / React |
| --- | --- | --- |
| `@openartifactsai/library-page` | `ArtifactsPage` (and its `TileGroup`), `TypeIcon`, `EnvProvider`, `StoreProvider`, `createPageStore`, the update panel, the changelog views, `Dialog`, the settings view (`SettingsView`, `DEFAULT_SETTINGS_SECTIONS`, and the blocks a host's own section is drawn with: `SettingsGroup`, `SettingsRow`, `SettingsSwitch`, `SettingsSegmented`, `SettingsSelect`, `SettingsButton`, `SettingsNote`), Settings → Sharing's add-site dialog for a host to show on its own (`AddSiteDialog`, with `ApprovalBox` and `waitForApproval` for a sign-in), the words, the CSS, and everything below | React (a peer dependency, `>=19`) |
| `@openartifactsai/library-page/library` | What a host's server needs too: the route answers' shapes (`PageArtifact`, `ArtifactList`, `OpenAnswer`, `DeleteAnswer`, `TypeTile`), the Library API answers in those shapes (`pageView`, `artifactList`, `openAnswer`, `deleteAnswer`, `typeTiles`, `thumbnailStamp`), `isNewer`, `latestOf`, the changelog parser (`parseChangelog`, `releasesBetween`, …), `fetchReleaseNotes` and `repositoryChangelogSources` (a release's CHANGELOG.md from the web), `captureRecipe`, and the settings view's routes (`SETTINGS_ROUTES`, `settingsRouteOf`, `SettingsRoute`) | neither |
| `@openartifactsai/library-page/settings` | The settings view's logic: how model use is said (`usageRows`, `usageCsv`, `harnessDetailOf`, …), the model source form (`emptyDraft`, `draftProblem`, `saveRequestOf`, …), the model picker, "Always allow" and the limits (`alwaysAllowOf`, `limitsRequestOf`, …), the send targets (`sendTargetState`, `sendDraftProblem`, `sendSaveRequest`, and `sendErrorWords`, which the Shell's **Send to** uses too), and the types of connected sites (`typesSitesOf`, `siteTypeOffer`) | neither |
| `@openartifactsai/library-page/styles` | `PAGE_CSS`, `UPDATE_CSS`, `injectStyles` | DOM only |
| `@openartifactsai/library-page/words` | The page's words in Simplified Chinese, English and Brazilian Portuguese (`zh`, `en`, `ptBR`), plus `translator`, `fill` and `isKey`. Each dictionary includes its settings words, also available separately as `SETTINGS_ZH`, `SETTINGS_EN` and `SETTINGS_PT_BR`, keyed by `SettingsKey`. | neither |

The package ships TypeScript source (`src/`); a host bundles it. React and `react/jsx-runtime` are imported, not
bundled in: the host's bundler decides where they come from.

## Mounting it

```tsx
import { ArtifactsPage, createPageStore, EnvProvider, StoreProvider, translator, PAGE_CSS, UPDATE_CSS, injectStyles } from '@openartifactsai/library-page';

injectStyles('my-app/page.css', MY_TOKEN_CSS + PAGE_CSS + UPDATE_CSS);
const t = translator(myLocaleLookup); // An undefined lookup falls back to English.
const store = createPageStore({ api, host, t });

<EnvProvider env={{ t, api, sessions, updates, changelog, settings }}>
  <StoreProvider store={store}>
    <ArtifactsPage canCreate={host.canCreate()} theme="dark" platform="darwin" />
  </StoreProvider>
</EnvProvider>
```

## What the host implements

| Interface | Where it goes | What it is |
| --- | --- | --- |
| `PageApi` | `createPageStore({ api })`, `PageEnv.api` | The host's routes as functions: `list`, `open`, `preview`, `update` (title, pinned), `remove`, `restore`, `saveThumbnail`, `thumbnailUrl`, and `events` (library events; null where there are none), and optionally `duplicate(id)` (copies an artifact and answers with the copy; without it a card's menu has no Duplicate), `importLink(link)` (a copy of an artifact shared to the web or of a design canvas, slide deck, design system or page shared on claude.ai, from its link: see below) and `folders` (`FolderApi`, the library's folders: see below). `PageArtifact.folderId` names the folder an artifact is filed in, and `published.owner` whose artifact a local copy is when it is not the person's own. The answers are the `./library` shapes; a host's server makes them from the daemon's Library API with `artifactList`, `openAnswer`, `deleteAnswer`, `pageView` and `importedView`. |
| `PageHost` | `createPageStore({ host })` | The app: `canCreate`, `create(type?, into?, start?, to?)` (start a session, empty or to make one of `type`; the host decides what it says to the agent; `into`: the folder whose page is on screen, with `PageApi.folders`, where a host that makes the artifact itself files it), optionally `targets` (who a start form can hand the artifact to, below under Use), `folderLink(id)` (a folder's link, for its Copy link; without it there is none), `away`, `pendingWindow`, `show(answer, pending, from?)` (show an opened artifact and remember the folder it opened from, when supplied), `copy`, `visible`, and optionally `capture` (take a thumbnail of a page once the artifact is drawn on it: `captureRecipe`, `shownScript` and `almostEmptyPicture` of `./library`; reject when nothing is, as the thumbnail stays) and `storage` (where the layout choice is kept). |
| `Translate` | `createPageStore({ t })`, `PageEnv.t` | The page's words. `translator(lookup)` wraps the host's locale lookup and falls back to the page's own words for a key it does not know. |
| `ExternalStore<SessionsSnapshot>` | `PageEnv.sessions` | The host's conversation list (`ids`, `byId[id].title`), for the session titles a card and the search show. `EMPTY_SESSIONS` is none. |
| `PageUpdates` | `PageEnv.updates`, optional | An update offer and its run: an `ExternalStore<UpdateState>` plus `start`, `later`, `close`, `reopen` and the panel's words `t`, and optionally `check()`, `setPolicy(mode)` (`'auto' \| 'prompt' \| 'bundled'`) and `restart()`: a host that can finish an update itself (a runtime that takes effect when a service restarts) gives `restart`, and the finished panel of a `restart: true` state then has a primary button with the word `restart` beside Close. Without `restart` the panel only says what to do (`done.restart`), as before. When `check`, `setPolicy`, or `UpdateState` metadata (`checking`, `checkedAt`, `checkError`, `pending`, `restarting`, `policy`, `canCheck`, `statusText`) are supplied, the changelog dialog opened from `VersionBadge` shows version status, Check for updates, update/restart controls, and the update mode segmented control above the release notes; `VersionBadge` highlights when an update is available or waiting to restart. `quiet: true` draws no top banner panel, keeping controls inside the version dialog and the host's own UI. Without `updates` the page draws no update panel. |
| `SettingsApi` | `PageEnv.settings`, optional | Optional `imageUrl(route)`: the `<img>` address of a Templates picture route (`marketplaces.image?…`), for a host of the daemon's own origin; without it the page shows the route's `as=json` `data:` URL. `call(route, { query?, body? })`: one of the daemon's Library API routes in `SETTINGS_ROUTES`, sent with the method the table gives it (a `GET` with `query` as search parameters, a `POST` with `body` as JSON, `{}` when there is none), answered with its JSON. A failure throws an `Error` whose message is the daemon's own words. A host that forwards calls from somewhere else checks the name with `settingsRouteOf` first. **Send targets** (`send.*`: the services a doc is sent to) is on this computer's page only: a secret goes out in `send.set` and `send.test` and none comes back. Without `settings` the page draws no settings button and no settings view. Optional `browserKeys: { endpoints? }`: the model keys are kept in this browser, not by a daemon (a site's page, where the browser calls the endpoint): Models says so, the source form says where the key goes and offers **This tab only** (sent to `models.set` as `tabOnly: true`; such a source is marked), and Remove is **Forget**. `endpoints`, when set, are the only ones the host allows, and the form names them. |
| `openSite(id)` | `PageEnv.openSite`, optional | Opens a site (a `SiteView.id` of the `sites` route) where the host shows sites: with it, each site's menu in Settings → Sharing has **Open site** (this network's aside). A failure throws an `Error` (or rejects with one) whose message the page shows. Desktop gives `window.desktop.sites.open`. |
| `sitesChanged()` | `PageEnv.sitesChanged`, optional | Called after Settings → Sharing (or `AddSiteDialog` through its `onChanged`) changed the sites: added, removed, signed in or out, turned on or off, the default. A host that keeps its own copy of the sites reads them again. |
| `ChangelogReader` | `PageEnv.changelog`, optional | `(upcoming) => Promise<ChangelogAnswer \| null>`: the version installed and the release notes, for the version beside the title (with a quiet dot after it changed, until the changelog was opened), the offer's notes and the changelog. Without it the page shows none of them. A new reader is read again (a host that runs another version gives one). |

`ArtifactsPage` takes these props:

| Prop | Default | What it does |
| --- | --- | --- |
| `canCreate` | (required) | The app can start something from here: the New menu's types and templates, and the templates' Use. |
| `theme` | light | `dark` draws the dark look (see the root attributes). |
| `platform` | none | `darwin` leaves room for a macOS title bar. |
| `searchButton` | `true` | The search button in the heading. With `false` the search box shows only after the host calls the store's `focusSearch()`, or while there is a query. |
| `createButton` | `true` | The **New** button in the heading, with `canCreate`, `PageApi.folders` or `PageApi.importLink`: its menu has the types and, with `gallery`, the installed templates in a list beside it that ends with **Browse templates…** (with `canCreate`), then **New folder** (with `folders`) and **Import from link…** (with `importLink`). It is the page's one way to start something of a type: turn it off only when the host has a New of its own. Without it a pasted or dropped link and the store's `openImport()` still open the import dialog. |
| `createSession` | `true` | The New menu's first item, **New session** (a session with no type). Off where `create` only makes an artifact of a type and starts no session, as on the daemon's own page. |
| `typeGroups` | one list | `TypeGroup[]` (`{ id, title, types }`): the New menu's types in groups, each under its own heading, in the order `types` lists; a group's element carries `data-group="<id>"`. A type no group names goes at the end of the last group; a group with no installed type is left out. |
| `headingTools` | none | A node the host puts first among the heading's tools (before filter and layout), such as a status button of its own. |
| `cardActions` | none | The host's own items in each card's More menu, after Share: `{ id, label, icon?, for?(artifact), run(artifact) }` (a desktop app's Show in Finder and Move To…; a site's Keep a copy on your computer, `for` the artifacts the person may edit). |
| `pinToSidebar` | `false` | With `PageApi.folders`: a folder's pin is a place in the host's sidebar, so its menu says **Pin to sidebar** / **Unpin from sidebar** instead of **Pin** / **Unpin**. |
| `settingsSections` | `DEFAULT_SETTINGS_SECTIONS` | The settings view's sections, in order: a shared one by id (`sharing`, `send`, `models`, `access`, `usage`, `types`, `statistics`, `about`), or a host's own, `{ id, label, icon?, description?, render() }`, drawn with the `Settings*` blocks. |
| `gallery` | `false` | With `PageEnv.settings` reaching this computer's daemon (its marketplaces): the **Templates** tab between Artifacts and Settings (see [Templates](#templates)), the home page's line of **Templates** over the artifacts (installed templates, then the official ones not installed), and the installed templates in a list of their own in the New menu, whose types are then the built-in ones only. The daemon's page, Desktop and DSH turn it on; a site's home page does not. |

The store's `focusSearch()` (in `PageActions`) asks the page to show its search box and put the keyboard in it; each
call counts up `searchFocus` in `PageState`, so the page focuses it again even when the box is already showing.

## Importing from a link

With `PageApi.importLink`, **Import from link…**, the New menu's last item (the heading has no button of
its own for it), opens a dialog for the link of an artifact shared to
the web (its copy link `https://<share origin>/a/<id>/copy`, or the share page's own address), or of a design canvas,
slide deck, design system or page shared on claude.ai (`https://claude.ai/artifact/<id>`, with or without its `#page-…` or `#slide-…` fragment), as the protocol's
`importLinkKind` reads them, or for an artifact's address on a site this computer is connected to
(`https://<site>/a/art_…`, `artifactAddress`; `sharedLinkIn` here takes all of them, and `isHere` leaves out the library's own pages). Make a copy calls `importLink(link)`, which sends `{ url }` to the
daemon's `artifacts.import` and answers the new artifact as `importedView` makes it (`ImportedArtifact`: `pageView`'s
shape, with the daemon's `notes` when it sent any, `unlinked` when the copy of a site's artifact does not sync because the
person may not edit it there, and `already` when it was here before: that one is not moved); the store then reloads the list, opens the copy as a card opens it,
and says so in a notice. A copy that left something out (an upload claude.ai no longer has, or a page's capabilities and stored data) has `notes`, the
daemon's own sentences: the dialog then stays open in a done state (`importDialog.done`: the copy and its notes) that
says what was left out, its input off, its primary button **Open** (`openImported()`, which opens the copy and closes
the dialog) beside **Close**. It says so before the copy opens because on the daemon's own page opening leaves the
page, where a notice would never be seen. When the person closes the dialog during the download, a notice offers **Open** and carries any notes.
The destination is the folder at the start of the import. The same move and confirmation apply to a ZIP passed
to `finishUpload(artifact, folder)`. A canceled or failed move leaves the copy available and the notice offers a
retry when the original destination can still take it. A retry only moves the existing copy. A link pasted on the page outside any field, or dropped on it as `text/uri-list` or `text/plain` (a
drag carrying files is left to the host), opens the dialog with the link in it, and nothing is copied until the person
chooses Make a copy. One copy runs at a time; the dialog may be closed meanwhile; a new link typed, or the dialog
opened again, starts a new import. A failure says the page's words for the daemon's error code
(`importFailure(error, t, link)`): the host's `importLink` throws a `RouteError` (from `./library`) whose `code` is the
daemon's (`not_found`, `removed`, `copy_not_allowed`, `checksum_mismatch`, `too_large`, `type_missing`,
`invalid_argument`, for an artifact's address on a site `not_found`, `unauthorized` and `unsupported` in words of their own, and for a claude.ai link `not_found` and `unsupported` in words of their own: `unsupported` names
the four kinds that copy and says how to bring over a Claude doc, sheet, whiteboard or dashboard, whose content stays on
claude.ai), else its message is shown. When it closes, the keyboard goes back to the New button its menu hung from. In `PageActions`,
`openImport(link?)`, `setImportLink`, `closeImport`, `importLink` and `openImported` run it; `PageState.importDialog`
and `importing` are its state. A host with no New button (`createButton={false}`) gives the person its own
entry, which calls `openImport()`.

## Folders

With `PageApi.folders` the library has folders, as the daemon keeps them (`folders.ts` in the protocol: a folder is how
the person organizes the library, not a folder on disk). Without it the page shows nothing of them, and lists every
artifact as before.

| `FolderApi` | What it is |
| --- | --- |
| `list()` | Every folder and the limits: `FolderList` (`{ folders: PageFolder[], limits }`; `PageFolder` is the daemon's `FolderView`). `folderList()` in `./library` makes it from the daemon's `folders` answer. |
| `create(name, parentId, options?)` | A new folder, at the top level (`null`) or in a folder; answers it. `options` (`FolderCreateOptions`, this computer's library): `description`, `source` (a project or a session), `follow` and `artifacts`; with a source and no artifacts, the daemon files the source's artifacts in no folder. |
| `update(id, patch, etag?)` | Changes one; answers it. `patch` (`FolderPatch`): `name`, `pinned`, `description` (empty clears it), `home` (an artifact directly in it, or `null`) and, on this computer's library, `follow`. |
| `remove(id, { etag?, contents? })` | Deletes one; with `contents: 'up'` what it holds moves to its parent first. |
| `move({ kind, id }, to, from?, { confirm, publish }?)` | Moves an artifact or a folder into a folder, or to the top level (`to: null`). `confirm` is the digest of the move preview the person agreed to; the page passes it only after a `move_preview_required`. `publish` (this computer's library): what joins a shared folder is sent now (`true`) or waits (`false`). |
| `call?(route, { query?, body? })` | This computer's library only: one of the daemon's folder routes by name (`FolderRoute`, the `FOLDER_ROUTES` table in `./library`, each with its method): `folders.share.facts`, `folders.share.status`, `folders.share`, `folders.share.settings`, `folders.share.stop`, `folders.share.exclude`, `folders.suggestions`, `folders.suggestions.dismiss`. Its JSON answer, or a `RouteError`. A host that has it is this computer's library: the page shares folders itself (below). |

A failure throws a `RouteError` with the daemon's code (`folder_name_invalid`, `not_found`, `folder_limit`,
`folder_full`, `folder_depth_limit`, `folder_cycle`, `folder_closed`, `folder_not_empty`, `folder_stale`,
`moved_elsewhere`, `folder_shared`), which the page says in its own words.

The page's top level lists the top-level folders and the artifacts in none, together, sorted as the filter menu says (a
folder by its own time or the latest of what is in it, pinned folders first). A folder card shows four places: the
artifacts in it, then the folders in it, `+N` for the rest. Opening one shows its page (`PageState.folder`,
`openFolder(id | null)`): its path (`Artifacts / … / name ▾`, the current one's menu), the same tools, **New** with the
types and **New folder** (an artifact made there goes into it: `PageHost.create(type, into)`; a copy imported there is
moved into it), and what is directly in it. A search or a filter lists everything in reach flat: the whole library, or
the folder's subtree, folders whose name matches above the artifacts, each saying the folder it is in. The New menu's
**New folder** makes one; a folder's menu pins, renames, moves (**Move to…**, a dialog), copies its link
(`PageHost.folderLink`) and deletes (what it holds moves up a level); an artifact's menu has **Move to**, a panel of the
folders (a dialog on a page narrower than 560px). In the list view the top level and a folder's page are a tree: a
folder's row has a button that opens it in place (`PageState.expanded`, `expandFolder(id, open)`, kept in
`PageHost.storage`), and a drop lands in the folder whose rows it is among. **Select** chooses several artifacts
(`pick.ts`, `PageState.picked`, `startPick`, `movePicked`, `pinPicked`, `removePicked`), only the person's own and only
among those listed; a move that would ask who it lets in is left undone and stays chosen. A card can be dragged onto a folder, or onto the path's folders and
**Artifacts** (out to the top level): the browser's own drag, of type `application/x-open-artifacts-move`
(`PAGE_MOVE_TYPE`), which the page never reads as a link to import. A move shows at once and is undone when the daemon
refuses it; what it did is said in a notice, or only to a screen reader (`role=status`) when the folder it went to is on
screen. A host keeps the folder in its address if it likes (the daemon's page: `#folder/<id>`).

### Shared folders (a site's library)

A site's library says who may do what, and the page offers only that. A host on this computer's own library (the
daemon's page, DSH, Desktop) has nothing to do here: it sends no roles and no owners, and the page looks and works as
above, with sharing from this computer (below).

| What the host gives | What the page does with it |
| --- | --- |
| `PageArtifact.role` (`owner`, `editor`, `commenter`, `viewer`; `pageView` keeps the Library API's `role`) | Rename takes `editor` or more; Move to, dragging and Delete take `owner`. Pin, Copy link and Share stay. No `role`: the person owns it. |
| `PageFolder.can` | Rename (`rename`), Move to… and dragging (`move`), Delete (`delete` or `delete_keeps`), New folder in it (`add_child`), New and moving or dropping an artifact in it (`add_artifact`). What it does not allow is left out of menus, of the New menu and of an empty folder's words; a folder that takes nothing does not light up or take a drop, and Move to lists it off ("Things can't be moved here."). A folder of the person's own does not go into someone else's. Pin is always there. |
| `PageFolder.role`, `PageFolder.shared` | With any `role`, or any folder shared, every folder is marked: **Shared** (a people icon on its card or row, words beside its page's title and in Move to) or **Only you** (words for a screen reader on its card, words beside its title and in Move to). Without them nothing is marked. |
| `PageFolder.owner` (`{ id, name }`, someone else's folder) | `folderList()` keeps it. Its card says **Shared with you** in place of its time on the home page, **By {name}** in a search. Move to lists such folders after the person's own, under **Shared with you**, each saying whose it is. |
| `PageHost.shareFolder?(folder)` | **Share…** in a folder's menu (after Move to…) and a **Share** button on its page, for a folder whose `can` has `share` or that is `shared`. The page only calls it; the host draws the dialog. |
| A `move_preview_required` or `move_preview_stale` refusal of `FolderApi.move` | The move is undone on screen and a dialog asks "Change who can open {what}?", saying from the error's `preview` (`FolderMovePreview`: people and a link gained through the folder it goes to, lost through the one it leaves) what changes. **Move artifact** / **Move folder** sends the move again with `{ confirm: preview.digest }`; a stale answer shows the new preview and asks again; Cancel moves nothing. |

The host passes the error body of a 409 on as it is: `new RouteError(message, code, { preview })` (the third argument),
or its own error with `code` and `preview`. `errorPreview()` in `./library` reads it back. Without the `preview` the page
cannot ask, and says the move failed.

### A description and a home page

A folder's `description` shows under its name on its page, and its `home` marks that artifact's card **Home page**, for
everyone who can open the folder. Whoever may rename it (`can` has `rename`) has **Edit description…** in its menu and,
in the menu of an artifact directly in it, **Set as folder home page** / **Remove as home page**: both go through
`FolderApi.update`. This is the same on a site's library and on this computer's.

### Sharing from this computer

With `FolderApi.call` (the daemon's page, Desktop, DSH) the page shares the library's folders itself, through the
daemon's folder routes; the sites and signing in come from `PageEnv.settings`. A site's library has none of it.

- **Share** on a folder's page and **Sharing…** in its menu (for a folder whose `can` has `share`, or that is shared)
  open the folder's sharing: a card per site that takes folders (`sites`, read afresh once). **Share** asks first from
  `folders.share.facts` (the way when the site takes both, what goes, its subfolders, what is left out, who can open
  it, copies, automatic updates, the shares it uses; signing in when the computer is not), then `folders.share`. While
  it runs, the card shows the `folders/progress` events `PageApi.events` passes on (the page's store keeps the newest
  per folder and site, `folderProgressOf`). Shared, the card has the link, Copy link and Open, what is behind or not
  sent with **Send now** (`update: true`), the switches (`folders.share.settings`), what did not go, what is left out
  with **Share with the folder**, and **Stop sharing** (asked first, `folders.share.stop`). A live share's access and
  people are changed there too, through `folders.share.settings`.
- In a folder, an artifact's menu has **Do not share with the folder** / **Share with the folder** per site
  (`folders.share.exclude`); the card of one left out is marked **Not shared**.
- Above a folder's contents: what its source suggests (`folders.suggestions`; **Add** is a move, **Pass over**
  `folders.suggestions.dismiss`), and each share with artifacts not sent yet, with **Send now**.
- The filter menu, with one project chosen, has **File this project’s artifacts in a folder** (`create` with the project
  as `source`); a folder with a source has **New artifacts from …** in its menu (`follow`).
- A move that joins a shared folder asks with **Move and share** (`publish: true`: everything in a shared folder is
  shared) and Cancel. Delete of a shared folder (`deleteBlocked`, or a `folder_shared` refusal) says so and opens its
  sharing.

`PageApi.events(onEvent, onError)` passes each event's data to `onEvent` (the daemon's page parses each message, Desktop
and DSH pass on what their servers read); a host that has none calls it with nothing, and the page reloads.

## Templates

With the `gallery` prop, **Templates** (the gallery) is a view like the settings: under the same title and tabs, in
the library's place. `PageState.gallery` says what it shows (`null`: not on screen; `''`: the cards; a card's key,
`<slug>@<marketplace>`, `site:<remote>/<id>` or `local:<id>`: that card's details); `openGallery(card?, { install? })`
and `closeGallery()` move it (the settings and Templates take turns), and `galleryInstall` is set when a link asked to
install that entry: its details open as for any card, and Install waits for the person's click.

At the top: a search with **+ Add marketplace** at its right, the source menu, each source with its count (`sourceChips` in
`gallery/logic.ts`: All, Official for the official marketplace, Installed, each other marketplace by its title, each
connected site; a line counts the cards matching the search in every category, and choosing one resets the category,
so it shows what it counts) and the categories present. Each marketplace is read on its own
(`marketplaces.entries`): one that is slow or cannot be read is marked in the menu and says why where its cards would
be, with Retry, and the others show. A card (`gallery/TemplateCard.tsx`) shows its first picture,
its name (an **Official** mark only for the official marketplace's) and summary in the page's language (else its own),
the built-in types a template makes as chips in their own colors (`TypeChips`; or **Own page**), its license when that is
not MIT (`licenseView` in `gallery/logic.ts`: one whose words say "confirmation pending" is **License pending**), where a
third party's comes from, **Installed** or **Update available**, and for an official one how often it was installed
("1,234 installs", `GalleryEntry.installs`; nothing when the daemon does not know, or it is 0). The card calls the
store's `startTemplate`; over its picture are **Quick look** and **Copy prompt** (`CopyTemplate`: the prompt of
`gallery/template-prompt.ts`, none for a template no agent could use by its address), which the quick look has too.
The details (`gallery/GalleryDetail.tsx`) have the pictures (large, with a strip of them) and under them a table of the
category, version, license, original design, author, source and homepage (`gallery/DetailFacts.tsx`; addresses are linked
only when they are `https:`); beside them, scrolling apart, the name and buttons, **Ask your agent**, the description
(the package's own once it is read, when the listed one was cut), the start prompts, the start form's fields (**You'll be
asked**) and a box with whether it reaches any site and the capabilities it uses (the package's own once it is read),
the line every agent session is told, and its SKILL.md behind **Show them** (`types.preview`, read when they open; under the installed id for an update, so it says
what the update changes from the installed copy, with the same `Changes` Settings → Types shows, and its warnings).

The details' buttons are beside the name, at the top right, and stay there as they scroll: **Use this template** (the
card's Use; for a third party's not installed, it installs at the click as Install does, then calls
`startInstalled`), **Install**, **Update to <version>** and **Uninstall**. Install, Update and Uninstall act at a click
(`types.install {sha256}`, under `as` for one whose id is taken here, or `types.update {id, sha256}` of the package the
details read, `types.uninstall {id}`); the button says it is at work (Installing…, Updating…, Uninstalling…), and one
that failed says why under the name and turns to Retry, which reads the package again. A type no source lists is
asked about before it is uninstalled. So is a marketplace card that is `published-here` with a local type of the `user`
scope (a template in the person's own types folder, put there by hand; a type published to a site is the person's own
and has no Uninstall): `removalOf` gives it `folder: true`, the question names the folder, and Uninstall calls
`types.uninstall {id, scope: 'user'}`, which moves that folder to the library's `trash/types/`; the card then stands as
not installed. The details open with the keyboard on the panel, not on a button. Under the
cards, **Marketplaces**: a row for each (its title, Official or Third-party, where it is, its count and when it was
read, or why not) with **Refresh** and, but for the official one, **Remove** (the types installed from one stay); **+
Add a marketplace by its repository address**; and **Make your own template** (New type, on a built-in type). The
connected sites' types are chips here, and Settings → Types links to Templates instead of listing them.

Adding a marketplace (`gallery/AddMarketplace.tsx`, its parts without a DOM in `gallery/add-market.ts`) takes two
steps: **Read** calls `marketplaces.add {source, preview: true}`, which writes nothing, and shows the marketplace as
read (`previewView`: its publisher, place, branch and commit, description, entries, the name it gets here and how one
is installed) or why it could not be (`failureView`, by `addFailureOf`: no marketplace.json there, no such repository,
not allowed here with the daemon's words, unreachable, too slow, not an index, not an address); `added` says it is
here already (Show it). What was read belongs to the address read (`addStateOf`): editing it puts that away. The name
is checked as it is typed (`nameProblemOf`, against the marketplaces listed and the official name, with a free one
from the protocol's `freeMarketplaceName`, the daemon's own suggestion); **Add marketplace** calls `marketplaces.add
{source, as}`, then Templates chooses it as the source; a `conflict` is shown as a taken name and the list is read again. After
8 seconds a read says it is slow, with Stop reading.

**Use** (`startTemplate(card)`, `templateFlow` in `gallery/logic.ts`): one on this computer calls `begin`; an official
entry not installed sets `templateUse` to the install-and-start dialog (`gallery/TemplateUse.tsx`), its form drawn
from the listing (`entryTile`, `StartFields`), which installs and then calls `startInstalled(id, filled)`: the
library is read again until it lists the type, and the artifact is made with what was filled in when the installed
type asks the same (`sameStartForm`: the same fields, start prompts with the base each picks, and bases), else its own
form opens with what still applies (`carryStartForm`, `startFill`). A third party's not installed sets `templateUse` to
the confirmation (`TemplateConfirm`: everything from `types.preview`, `confirmFacts`), since nothing of it is on screen
yet; its Install only and Install and use act at that click, and Install and use then calls `startInstalled(id)`. A
clash opens its details. `templatesChanged()` counts the installs these dialogs make, so the cards read how they stand
again.

The start form and the install dialog hold the prompt they make of what is filled in (`startPromptText` in
`start-prompt.ts`), closed under the fields. It is read-only and follows them; Copy copies it, and Start passes it on as
`StartRequest.request`, which the daemon makes the first request word for word. A host passes `request` on as it is
(`startedCreateBody` does). A template's details have **Ask your agent** instead (`components/PromptBox.tsx`), an editable
prompt with the template's address and the language only. A language chosen in either is kept in this browser
(`languages.ts`); **Auto** clears the choice. See [Use it](../../docs/templates.md#use-it).

Both sit in one frame (`components/StartFrame.tsx`): the template on the left, with the line that starts it from any
conversation (`startCommand` in `start-command.ts`, following the form; a marketplace's template by its entry), the form on the right, and at the foot who takes
the work (`components/StartTarget.tsx`), **Copy prompt** (what the form makes so far, copied; nothing is made) and the button
that goes on. Who can be picked is the host's `PageHost.targets`
(`choices()`, `models(adapter)`, `storage`), grouped by `startTargets` in `start-target.ts`: conversations already open,
apps that start by themselves, apps opened with the message filled in, and Copy prompt. The form opens on the one used
last, never on an open conversation unless the person picks it. The choice goes to the host as `create`'s fourth argument
(`StartTo`); the host makes the artifact first and hands it over after. Only the target and its model are kept in the
browser, never what was typed. A host without `targets` has two buttons instead, Copy prompt and Start.

The start form (`components/StartDialog.tsx`; its fields, `useStartForm` and `StartFields`, are in
`components/StartFields.tsx`) has on screen what `startFormLayout` says: the required inputs and one for material, the start prompts, the
language (the type's own field for it, when `languageFieldOf` finds one) and a line for anything else; the other inputs
wait under More options, and with them which base to make, when the template has several. It opens on Auto for both the
start prompt and the base (a sole start prompt is picked, and its base with it); a start prompt that names one of the
template's bases (`base` in its `templates`) picks that base when it is chosen (`selectStartPrompt` in `start-form.ts`).

On a narrow page ([below](#a-narrow-page)) the details take the whole page, and their buttons go to its footer
(`.oa-pfoot`): Use this template across it, then Install, Update or Uninstall, a failure's words above them.

With the gallery, the New menu's types are the built-in ones, with the installed templates by their last use
(`PageArtifact.template`, `ownTiles` in `gallery/logic.ts`) in a list beside them, and the home page shows one line of
**Templates** over the artifacts (`gallery/HomeTemplates.tsx`): the installed ones, then the official marketplace's
templates not installed, read from `marketplaces` and the official one's `marketplaces.entries` (no `refresh`; the
daemon reads it from GitHub the first time). `templateShelf` in `gallery/logic.ts` makes the list (an installed template
that is an official entry is one item); `cardAt` lets a `local:<id>` key open its details. Each is a button with its
picture and name; how it stands, its installs and its line are its tooltip, and a dot says that an update waits. The line
scrolls sideways, with ‹ › when more than fit, and **Browse all templates →**. With no template at all it is left out.
Under it, the library's search, filter and layout buttons sit on the **Your artifacts** heading (with a count) instead of
the page's heading; on a folder's page they stay in the page's heading.

Everything a publisher wrote is drawn as text, cut to a length, never as HTML. Pictures come only through the daemon:
`SettingsApi.imageUrl(route)`, when the host gives it, makes a `marketplaces.image?…` route an `<img>` address (the
daemon's page, of the daemon's own origin); otherwise the page asks the route with `as=json` and shows the `data:` URL
it answers. The page never asks a marketplace's host itself.

## The settings view

With `PageEnv.settings`, two tabs sit under the page's title: **Artifacts** (the library, its tools at the end of the
row: the host's `headingTools`, then search, filters, the layout and New) and **Settings** (with the `gallery` prop,
**Templates** between them). The Settings tab shows the
settings view in the library's place, under the same title and tabs (the row then keeps only the host's tools): the
sections on the left (a row of pills when the page is narrower than 720px), and the section on screen on the right.
Without `PageEnv.settings` there are no tabs, and the tools stay at the end of the title's row. `PageState.settings` names that section (`null`: the library; `''`:
the first one, until the view names it); `openSettings(section?)` and `closeSettings()` in `PageActions` move it, so a
host can keep its address in step with it. `PageState.changes` counts the library's events: the sections read their
routes again when it moves. Installing, uninstalling and the like ask in the page's own dialogs, and every result is a
line in the section, never a toast.

The view calls no route outside `SETTINGS_ROUTES`: `sites` and `sites.*`, `models.*`, `grants.*`, `usage.summary`,
`runtime.status`, `runtime.check`, `runtime.policy`, `types` and `types.*`, `marketplaces` and `marketplaces.*` (Templates), `statistics` and `statistics.*`, plus `runtime.update` and `runtime.restart`
for a host whose update offer runs through it. A host that forwards the view's calls through `settingsRouteOf` forwards
the `sites.*` routes with no change of its own. The `shares.*` routes are not in the table: the Share panel is the
Shell's, which calls the daemon itself.

Settings → Sharing (`sharing`, the first shared section) lists the sites in the daemon's order (this network, the
built-in site, the added ones), each with what it offers in words, the account signed in there or Sign in (the device
code, a link to the approval page, Cancel), how many artifacts are shared there, a link to manage them on the site, a
`…` menu (sign in or out, make default, remove an added site) and its switch. Turning off a site that is the default
asks for the next default first; one with shares asks whether to only hide it or stop them too. **Add a site** reads
the address (`sites.probe`), shows what the site offers, its terms and a name, then waits for the approval. Below the
list: the default site, automatic sharing (only to a default site that shares live) and sharing to the web as a whole.

The Sharing filter and the list's mark read `PageArtifact.shares` (every site an artifact is shared on, from the
daemon's `shares`), else the older `shared` (this network) and `webShare` fields; the filter adds a choice per site. The host's
update offer (`PageEnv.updates`) and its release notes (`PageEnv.changelog`) show in About as well.
`TypeIcon` is the type glyph the page draws on cards and menus, for a host that lists artifacts around the page.
`SiteIcon` takes a `SiteView` or `SiteProbe` and draws `ArtifactsIcon` for the official site. For other sites it shows
their own image or the optional `fallback` when they supply none.

## Tokens

`PAGE_CSS` and `UPDATE_CSS` read these custom properties and define none of them. The host declares them, as its own
design tokens, on `.oa-page`, and on `.oa-btn` and `.oau-tag` too when it draws the update button or tag outside the
page: a `var()` in a custom property is read where the property is declared.

| Token | What it is | DSH maps it to |
| --- | --- | --- |
| `--oa-page-text-primary` | Text | `--dsw-alias-label-primary` |
| `--oa-page-text-secondary` | Secondary text, icons | `--dsw-alias-label-secondary` |
| `--oa-page-text-tertiary` | Section titles, meta | `--dsw-alias-label-tertiary` |
| `--oa-page-text-caption` | Placeholders, disabled | `--dsw-alias-label-caption` |
| `--oa-page-bg` | The page's background | `--dsw-alias-bg-base` |
| `--oa-page-hover-bg` | Hover, quiet buttons | `--dsw-alias-interactive-bg-hover` |
| `--oa-page-accent` | Primary buttons, focus, selection | `--dsw-alias-state-business-primary` |
| `--oa-page-danger` | Errors, delete | `--dsw-alias-state-error-primary` |
| `--oa-page-success` | What worked, in the settings view (falls back to `#1f8a4c`, `#4cc38a` dark) | `--dsw-alias-state-success-primary` |
| `--oa-page-warning` | Warnings, in the settings view (falls back to `#b26b00`, `#e0a43c` dark) | `--dsw-alias-state-warn-label` |
| `--oa-page-border-strong` | Checkboxes, strong lines | `--dsw-alias-border-l1` |
| `--oa-page-border` | Cards, fields | `--dsw-alias-border-l2` |
| `--oa-page-border-floating` | Menus, dialogs, badges (falls back to `rgba(0,0,0,.16)`) | `--dsw-alias-border-l4` |
| `--oa-page-skeleton-bg` | Loading placeholders (falls back to `--oa-page-hover-bg`) | `--dsw-alias-bg-skeleton` |
| `--oa-page-focus-ring-width` | Focus ring width (falls back to `2px`) | `--dsw-focus-ring-width` |
| `--oa-page-focus-ring-color` | Focus ring color (falls back to `--oa-page-accent`) | `--dsw-focus-ring-color` |
| `--oa-page-top-clearance` | Room a macOS title bar takes, with `data-platform="darwin"` (falls back to `0px`) | `--dsh-frame-top-clearance` |

DSH's mapping is `PAGE_TOKENS` in `plugins/dsh/src/client/styles.ts`; a test there checks it maps every token the
page reads.

## Root attributes

`ArtifactsPage` writes these on its root, `section.oa-page`, from its props and its own width:

| Attribute | Prop | Effect |
| --- | --- | --- |
| `data-theme="dark"` | `theme` | The dark look of the type glyphs (cards and menus). Anything else is the light one. |
| `data-platform="darwin"` | `platform` | Adds `--oa-page-top-clearance` above the heading, for a macOS window's title bar. |
| `data-narrow="true"` | none: the page's own width, below 600 px (`NARROW_PAGE` in `src/narrow.ts`) | The layout for a side panel (below). |

## A narrow page

The page watches its own width (a `ResizeObserver` on its root), so a host needs no flag: below 600 pixels it lays
itself out for a side panel, and back again when it is wider. The bar (`.oa-nbar`) has the title and the host's
`headingTools`, search (with `searchButton`), and settings (with `PageEnv.settings`); under it New as chips with
More… (the New menu), Templates as rows, the first four of the line (with `gallery`), and Recent. All artifacts ›, Templates and
Settings open under a bar with back. `Dialog`'s `panel` makes a dialog fill `.oa-page` (it is drawn in place, so it
covers the page's box, a host's slot included); the template dialogs and the start form set it on a narrow page and
draw a bar with back and the name (`.oa-pbar`) and a footer (`.oa-pfoot`). The rules are `NARROW_CSS`, part of `PAGE_CSS`. Which
four types the chips offer and what Recent lists are `newChips` and `recentArtifacts` in `src/narrow.ts`.

Every class starts with `oa-` (the page; `oa-set-` in the settings view) or `oau-` (the update panel), so the CSS
reaches nothing around the page.
The layout choice is kept under the `open-artifacts.view` key of `PageHost.storage`.

## Test

```bash
node --test packages/library-page/test/*.test.ts   # part of npm test
```
