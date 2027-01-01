# Sharing to the web: the daemon's routes and the service it talks to

[中文](share-service.zh-CN.md)

What sits under `open-artifacts share` and `open-artifacts account` ([Sharing an artifact to the web](../sharing.md)):
the daemon's routes a Shell or a command line drives, the events it sends, what it keeps, and the HTTP API of the share
service it calls; and how a copy is made from a share's copy link (`Artifact import`, `open-artifacts import <copy
link>`). The types are in `packages/protocol/src/share.ts`; the client is `packages/daemon/src/web-share*.ts` and, for
copies, `packages/daemon/src/share-copy.ts`.

## The daemon's routes

Each is `/api/open-artifacts.<name>` on the daemon (`WEB_SHARE_ROUTES`). They are the person's:

- **Who may call:** the command line (the daemon token) and the daemon's own Shell and home page. A request from any
  other origin, an artifact's page included, is refused `403`.
- Requests with `X-Open-Artifacts-Agent` need `agentAccess` set to `sharing` or `full` for `webshare.start`,
  `.update`, `.stop` and `.settings`. Account changes, including signing in and out, require `full`. Refused
  requests return `403 not_granted`. MCP does not call these routes.
- **Turned off:** with sharing to the web turned off (`sharing.enabled` false, or the older `share.enabled` while that is
  unset), every route but `.account`, `.status`, `.signout`, `.signin.wait` and
  `.signin.cancel` answers `403 share_disabled`.
- **Method:** `.account`, `.status`, `.facts` and `.list` are `GET`; the others are `POST` with a JSON body. Another
  method is `405`.
- **Failures** are `{ code, message, fix?, current? }`. A code of the service passes through; its extra fields
  (`limit`, `value`, `missing`, `retry_after`, …) are in `current`.
- **The log:** signing in and out, sharing, updating, stopping and a settings change each write an `audit:` line
  naming who asked. The token is never in a log line or in an answer.

| Route | Request | Answer |
| --- | --- | --- |
| `webshare.account` | `GET [?endpoint=&fresh=1]` | `WebShareAccountView`: `enabled`, `endpoint`, `signedIn`, `user`, `device`, a `signIn` waiting; with `fresh=1` the `limits` and `usage` from the service. |
| `webshare.signin` | `{ endpoint?, browse?, app? }` | `WebShareSignInStart`: `user_code`, `verification_uri`, `verification_uri_complete`, `expires_in`, `opened`. The daemon opens the page (unless `browse: false`) and polls; the device code never leaves it. |
| `webshare.signin.wait` | `{ endpoint?, ms? }` | `{ status: "done", user }` or `{ status: "pending" }`; a refusal (`denied`) or a code that ran out (`expired`) is the error. |
| `webshare.signin.cancel` | `{ endpoint? }` | `{ cancelled }` |
| `webshare.signout` | `{ endpoint? }` | `{ endpoint, signedOut, revoked }`: revoked at the service when it answered, forgotten here in any case. |
| `webshare.status` | `GET ?id=` | `WebShareStatusView`: `share` as kept here (or `null`; its `preview` says whether the live revision has a preview picture, when known), `progress` of the upload under way or last, `auto` (`on`, `next_at`, `last_error`, `code`). |
| `webshare.facts` | `GET ?id=` | `WebShareFacts`: files and bytes that would go, `left_out` (history, comments, agent, hidden, unservable), `can_share` with the `refusal`, the `viewer`, `limits`, `terms_url`, `privacy_url`; `flattened` when it would go as a page made with its type's page (the type's id and title, its `files` and `bytes`, how many of the artifact's own files it `shadowed`, the `capabilities` its page declares, its `network`), and `template` when it was made with one. What a confirmation shows. |
| `webshare.start` | `{ id, allow_copy?, expires_in?, title?, template? }` | `WebShareStatusView` once the first revision is committed. For an artifact whose share was taken down and that the service has since restored, the revision goes to that share (`POST /shares/<id>/contents`), so its link is the same: restored `pending` (its files were gone), it goes live with this revision; restored `live` (its files were kept), the share is first taken back as `webshare.refresh` takes it back, and this is a new revision of it (`allow_copy`, when given, is sent to it; its end becomes the one asked for now, none when none is). `expires_in`: see [When a share ends by itself](#when-a-share-ends-by-itself). |
| `webshare.update` | `{ id }` | `WebShareStatusView` once the new revision is committed. |
| `webshare.stop` | `{ id }` | `WebShareStatusView` with `share: null`. |
| `webshare.settings` | `{ id, auto?, allow_copy?, expires_in?, title?, template? }` | `WebShareStatusView`. `auto` and `template` are kept here (`template`, from the share's next update: the share is `behind` until then); `allow_copy`, `expires_in` and `title` are sent to the service. |
| `webshare.refresh` | `{ id }` | `WebShareStatusView` with `remote`: the share as the service has it. A share stopped or removed there is forgotten here, and `ended` says how it ended (`expired` when its time ran out). For one taken down (`ended.status: "removed"`), it asks the service again: `remote.status` is `pending` once the service restored it without its files. A share kept here that the service answers `pending` (taken down and restored without its files while nothing here asked) ends here the same way: `share` is `null`, `ended.status` is `removed`, `remote.status` is `pending`, and `webshare.start` sends its files to that share. Restored `live` with its files, it is taken back: `share` is kept again from the answer (its link, revision, title, copy setting, `visibility`, `live_url`; on the revision this computer last sent it keeps that revision's digest, else `behind` is true), `ended` is `null`, and automatic updates are armed again when they were on. A live share whose revision the service says has no preview (`content.preview: false`) is sent this computer's picture (see [Previews](#previews)). |
| `webshare.list` | `GET [?all=1&endpoint=]` | `{ endpoint, shares }`: the person's shares, each with `artifact` (the artifact here, or `null`). |

`id` is an artifact id or its URL. `start`, `update` and `stop` answer when the work is done; while they run, the
progress comes as events.

### Events

On the library event stream (the Shell and the home page; not adapters):

| Event | When |
| --- | --- |
| `{ type: "webshare/progress", id, progress }` | Each phase of an upload (`listing`, `uploading`, `committing`, `done`, `failed`) and as files are sent. |
| `{ type: "webshare/account" }` | Signed in or out: read `webshare.account` again. |

An artifact's view (`ArtifactView.webShare`) carries `{ url, updated_at, auto, allow_copy, expires_at? }` or `null`. `url` is where a
reader opens it: the share's own link, also for one shared through shared folders (`visibility: "folder"`).

### What is kept

| Where | What |
| --- | --- |
| The artifact's record (`share`) | `ArtifactWebShare`: `id`, `url`, `endpoint`, `content_id`, `updated_at`, `allow_copy`, `auto`; `expires_at` when the service ends it by itself; `flattened` (the type id) for a share that goes as a page made with its type's page, and `template: false` when the person left the template out. |
| `share-accounts.json` (mode `0600`) | Per endpoint: the token, the user, the device, when it signed in. |
| `share-pending.json` | First shares not committed yet: when the daemon starts, they are deleted at the service. |
| `share-ended.json` (mode `0600`) | Per artifact, a share that ended without this computer stopping it (`WebShareStatusView.ended`, with the endpoint and share id, and for a `removed` one the share as the record kept it, to take it back when the service restores it live, and the snapshot folders that left it out then, which take it again once it is taken back), until the artifact is shared again, its sharing stopped, or the share taken back. |

## The service's API

The client speaks protocol `1`, under `<endpoint>/api/v1`. Bodies are JSON; a failure is
`{ "error": { "code", "message", … } }`. Every call but `meta` and the device calls carries
`Authorization: Bearer <token>`. A redirect is never followed. The one address the client builds itself is the
person's page for their shares, `<endpoint>/account` (**Manage all shares**).

| Call | What |
| --- | --- |
| `GET /meta` | `protocol`, `viewers` (runtime versions), `types`, `limits` (`share_bytes`, `file_bytes`, `files`), `share_origin`, `terms_url`, `privacy_url`. A revision is shown with the lowest viewer at least its runtime, else the newest; the client refuses only when `viewers` is empty, and the service answers `viewer_too_new` for a runtime it knows its viewers cannot show. |
| `POST /device/start` | Device approval: `device_code`, `user_code`, `verification_uri(_complete)`, `expires_in`, `interval`. |
| `POST /device/token` | Polled: `200` with the token, `428` pending, `410` expired, `403` denied. |
| `GET /me`, `POST /device/revoke` | The account's limits and usage; sign this computer out. |
| `POST /shares` | A new share with its first content (`expires_in`: [below](#when-a-share-ends-by-itself)): `201 { share, content }`, the content's `upload_url` and which files it still needs. |
| `POST /shares/<id>/contents` | A new revision. Files whose sha256 the live revision has are copied by the service, not uploaded. |
| `PUT <upload_url>/<path>` | One file, with `x-oa-sha256`. At most 6 at a time, retried on a lost connection, a server failure, `rate_limited` (after `retry-after`), `checksum_mismatch` and a timeout. |
| `PUT …/contents/<content id>/preview` | A PNG or JPEG of at most 1 MiB, for a new revision before its commit or for the share's live revision (sent only when the artifact has a fresh thumbnail in one of them; see [Previews](#previews)). |
| `POST …/commit` | Makes the revision live. `incomplete` names the `missing` files, which are sent and the commit tried again. |
| `GET`, `PATCH`, `DELETE /shares/<id>`; `GET /shares[?all=1]` | Read, change (`title`, `allow_copy`, `expires_in`, `live_url`, `visibility`), stop, list. A share's `content` says `preview: true` or `false` (absent from an older service: not known). |
| `POST /folders`, `GET /folders[?all=1]`, `GET`, `PATCH`, `DELETE /folders/<id>`, `PUT /folders/<id>/items` | Shared folders: see [Shared folders](#shared-folders). |

`live_url` is sent when the person turns a snapshot into a live artifact on the same site, and its page should then
redirect there (the address on the site's live origin), and `null` when it is turned back. A service from before the
field answers `400 invalid_request`: the client leaves the share as it was and says that its link keeps showing the
snapshot. The share's `live_url`, as the service answers it, is kept with the share here.

### When a share ends by itself

A site says that it ends links by itself with `snapshot.expires` in its
[discovery document](site-discovery.md#what-snapshot-and-live-say) (or in the account's `capabilities`). To any other site
the client sends no `expires_in` but refuses the request with `unsupported`, after reading the site once more: a service from
before the field would ignore it, and the link would never end.

- `expires_in` in `POST /shares` and `PATCH /shares/<id>`: whole seconds from the request, at least 3600 and at most the
  site's `max` (3650 days when it names none), or `null`: never. In a `PATCH` it replaces the end the share had; left out,
  the share keeps it. A client sends a length of time, not a date, so its own clock does not matter. Out of range is `400
  invalid_request`. A new revision never moves the end.
- Every share the service answers has `expires_at`: an ISO time, or `null`. The client holds the service to it: when the
  answer to `expires_in` has no end, a first share is deleted before any file goes up, and the caller gets `unsupported`.
- From that second on the share is over, as if its owner had stopped it: the page answers `410` and says the link has
  expired, `copy.json` answers `410` `expired`, its files are deleted, folders leave it out, and it counts toward no limit.
  It reads as `status: "revoked"` with `expired: true` and its `expires_at`. A call that would change it is `409 conflict`
  with `status` and `expired`; `DELETE` still answers as done. It never comes back: sharing again makes a new share.
- The daemon reads a share again shortly after its `expires_at`, and every so often while the service cannot be reached. Only the
  service's answer ends it here (`ended.status: "expired"`).

### Previews

A revision's preview picture is this computer's thumbnail of the artifact (the one chosen in Edit thumbnail, the one its
page declares, else the one captured, only when it was taken of the artifact as it is now; a captured thumbnail stays as
the artifact changes, so a newer picture is then kept beside it for this). It goes with each new
revision, before the commit, when there is one. A share whose live revision has none (`content.preview: false`, or
`preview: false` kept here: shared before there was a current picture) is sent one later, to the live revision,
with no new revision: a moment after a thumbnail is stored or chosen here (`artifacts.thumbnail`,
`artifacts.thumbnail.pick`), after a folder that uses the share as it is was sent, and after `webshare.refresh` reads
`content.preview: false`. Only while the share is not behind (the folder's digest and title are those of the live
revision), signed in, with sharing on, and once per revision in a run of the daemon. A share kept from before the
record said (`preview` absent) asks the service first (`GET /shares/<id>`), and nothing is sent when it does not say.
An older service refuses a live revision's preview (`conflict`): the daemon logs it once and does not try again for
that revision; the next update carries the picture. Success sets the kept share's `preview` to `true`.

The manifest lists each file's `path`, `size` and `sha256`, and for an upload its `source` and `content_type`; it
never carries a path on this computer. An upload is found as the type server finds it: `_blobs/<id>.<ext>`, or a bare
`_blobs/<id>` when its record `_blobs/<id>.json` is beside it (`<id>` is 32 lowercase hex characters). It is listed at
`_blob/<id>`, with its folder path as `source` and `content_type` the bare, lowercase media type the type server serves
it with: by extension for `<id>.<ext>`; for a bare upload its record's `contentType` when that is one a whiteboard
accepts (PNG, JPEG, WebP, GIF, MP4, WebM, QuickTime), else `application/octet-stream`, also when the record cannot be
read. Every other file of `_blobs/` (a bare upload's record, a second file of one id) is listed at its own path, so
one id never has two files at `_blob/<id>`. A path is refused (and left out by the client) when it is empty or longer than
512 bytes of UTF-8, starts or ends with `/`, has an empty, `.` or `..` segment or one starting with a dot, has a
backslash or control character, or starts with `_oa/` or `_share/` (in any case). Two paths that are equal lowercased
and in Unicode NFC cannot both be shared.

### Pictures of what other editors do not take: `_pictures/`

A doc's revision also lists `_pictures/<key>.png` (`<key>` is 32 lowercase hex characters): its charts, diagrams, SVG
uploads and cropped pictures as PNGs, which the page's Copy HTML gives an editor of another service. They are files like
any other to the service, typed by their extension. The client makes them before it sends a revision, with the type's
own `export` action, and keeps them by key; without Chrome, or when that fails or takes longer than a minute, the
revision goes without them. They follow from the doc's content, so they never make a share count as behind, and a copy
of the share leaves them out. The page looks for them in `/_share/manifest.json` on the content origin, and offers Copy
HTML only when that says `allow_copy: true`. For another site to show them, and the uploads at `_blob/<id>`, their
answers may not carry a `Cross-Origin-Resource-Policy` of `same-origin` or `same-site`.

### Where a revision came from: `_artifact.json`

The manifest has no field for where an artifact came from, and the service keeps no field but its own, and no dot file
(`.artifact.json`) is ever sent. So a revision says it in a file of its own, `_artifact.json` (`WEB_SHARE_ORIGIN_PATH`),
only when there is something to say: the artifact's marker without its `id` (`WebShareOrigin`), as JSON. A revision
with nothing to say has no such file, and a file of that name in the artifact's folder is never sent.

- **A page made with its type's page.** An artifact of a type that is not built in, whose page frame-host runs as it is
  (an `index.html` with a `// artifact.json` declaration, no `entry`, not a page type), sent to a service whose `types`
  have `page` but not that type. The manifest's `type` is `page` with no `type_release`; the type's `index.html` and
  every file of its `artifact-type/` (no dot file, no link) are listed at those paths, and an artifact's own file at
  one of them (in any case) is left out. `_artifact.json` has `type: "page"`, `release: null`, the `capabilities` the
  type's page declares, and `flattenedFrom`: `{ type, uid, source, release, network? }` (the type's id, uid, where it
  was installed from as `typeSource` says it, version, and its `openArtifacts.network` sites). The limits count the
  type's files. A share made this way keeps going this way (`ArtifactWebShare.flattened`); with the type gone or a
  different one under its id, an update is refused `409 type_missing`.
- **The template it was made with.** `template: { slug, uid, version, source }` (`ArtifactTemplateRef`), unless the
  person left it out (`template: false` on `webshare.start`, `webshare.settings`, `shares.start`, `shares.settings`).
  For a type the service shows, the file has the manifest's `type` and `release`, and `typeUid` and `typeSource` when
  the type here has the uid the artifact was made with.

A client reading someone else's `_artifact.json` (at most 64 KiB) keeps only well-formed fields (`readWebShareOrigin`):
a type id, short strings without control characters, a capabilities object, `https` origins in `network`, a template
with its slug and source.

## Shared folders

A library folder of this computer is shared to a service that takes folders (its discovery document says
`snapshot.folders`; `GET /me` then has `limits.folders` and `usage.folders`) as one link with everything in it
(`folders.share*`, [Harness API](harness-api.md#sharing-a-folder)). The client:

1. Uploads each artifact of the tree that has no share there yet as a share with `visibility: "folder"` in
   `POST /shares`: shared through the folders it is in (it ends when it leaves the last of them), with its own page,
   copy link and player like any live share. An artifact shared there already is used as it is (and is sent the
   preview its live revision lacks, see [Previews](#previews)). Its record keeps that share as its `share`, with
   `visibility: "folder"`, so updating it and its automatic updates work as for any share.
2. Sends the tree: `POST /folders` (`WebFolderCreate`: `title`, `description`, `home` (a share id), `folders` (each
   subfolder's `key`, the library folder id, its `name` and `parent` key), `items` (each artifact's `share` and the
   `folder` key it is in)) the first time, then `PATCH /folders/<id>` (`title`, `description`, `home`) and
   `PUT /folders/<id>/items` (the whole tree). A folder the service no longer has (`not_found`, or `conflict` when it
   is not live) is made anew. A refusal that names one `share` of the tree (`conflict`, or `not_found`) has the client
   read that share again: once the service says it ended, the tree goes again without it, and later sends leave it out.
3. Forgets what the service ended: `PUT …/items` and `DELETE /folders/<id>` answer `{ folder, revoked }`, the shares
   shared through folders (`visibility: "folder"`) that are in no live folder any more; the client clears them from
   their records.

The folder's link is `<share origin>/f/<id>`, an artifact inside it `<share origin>/f/<id>/<share id>`. What is kept is
the folder's record in `folders.json` (`FolderRecord.shares[<site>]`: the service's folder id and URL, `members`
(artifact id → share id), `folders` (key → name), `excluded`, `sent` (what the last send had), `auto`, `allow_copy`).
`visibility` says why a share is shared, not whether it has a page: every live share has its own page (`/a/<id>`).
`link` (the default) is shared on its own and stays when its folders stop; `folder` is shared through shared folders
and ends with the last of them. An artifact whose share is stopped (`shares.stop`, which has no `keepInFolders` any
more: stopping stops it everywhere on the site) is left out of the folders' shares at that service from then on
(`excluded`). `shares.settings` takes no `visibility` either: both are refused with `invalid_argument`.

Refusals of the service pass through: `quota_exceeded` with `limit: "folders"`, `too_large` with `limit`
`folder_items`, `folder_folders` or `folder_depth` (`WEB_FOLDER_LIMITS`: 50 folders, 500 artifacts, 200 subfolders, 8
levels), `not_found` or `conflict` with `share`.

## The copy link

A share whose owner allows copies has a copy link, `<share page>/copy` (`https://openartifacts.net/a/<id>/copy`, `<id>`
being 20 characters of `[a-z0-9]`). The share page's **Make a copy** gives it in a prompt to paste into an agent app
with Open Artifacts. Opened without Open Artifacts, the link answers plain text that says what it is and how to make
the copy; Open Artifacts reads `<share page>/copy.json` instead:

```json
{ "share": "<id>", "url": "<share page>", "title": "…", "type": "slides", "updated_at": "…",
  "content": "https://<content id>.openartifacts.net", "manifest": "https://<content id>.openartifacts.net/_share/manifest.json" }
```

or a failure: `not_found` (`404`: no such share, or one not live), `removed` (`410`: taken down by the service), `expired` (`410`: its time ran out),
`copy_not_allowed` (`403`: the owner turned copies off).

What the client does (`fetchSharedCopy`; `parseWebShareCopyLink` reads the link):

1. It takes `<share page>/copy`, `<share page>/copy.json` or the share page itself, with or without a trailing slash,
   ignoring a query and a fragment; any `https` host, plain `http` only on a loopback host. Anything else is
   `invalid_argument`. It reads `copy.json` from the link's own origin.
2. `content` must be an `https` origin (plain `http` only on a loopback host) and `manifest` an address on it. The
   client reads the manifest, then each file from `content` at its `path`, every segment percent-encoded, six at a
   time, with `sec-fetch-dest: empty` (the content origin serves a path a browser would show as a page only to such a
   request), and checks each file's size and sha256 against the manifest.
3. No redirect is followed (`download_failed`), and nothing is sent but the requests themselves: no token, no cookie.
   Each answer has a time limit (30 seconds for `copy.json` and the manifest, two minutes a file: `timeout`), and a
   copy has limits (65,534 files, 256 MiB a file, 1,472 MiB in all: `too_large`). A file that does not match is
   `checksum_mismatch`. Any failure stops the copy, and nothing is written.
4. The files go at their folder paths (`source`, else `path`; an upload listed at more than one address is written
   once), with a `.artifact.json` holding the manifest's `type` and, when given, its `type_release` as `release`.
   `_artifact.json` ([above](#where-a-revision-came-from-_artifactjson)) is read and never written: a `template` it
   names goes into the marker. For a page made with its type's page (`flattenedFrom`), a type of this computer with
   that uid (or, with none, that id) whose page frame-host runs makes the copy that type's artifact again: the marker
   has its id, `release`, `typeUid` and `typeSource`, and the type's `index.html` and `artifact-type/` are left out.
   Without one, the copy is a `page` keeping them, its marker has `flattenedFrom` and the capabilities a copied page
   may have (`db`, `artifact`, `assets`, `downloads`, `comments`, `user`, `room`, `permissions`, `embed`: never
   `sample`, `mcp` or `network`), and the answer's `notes` say which type it was and how to install it. The
   folder is then added the way an archive is imported: the same checks, a type of this computer must open it
   (`type_missing`), a new id. Nothing of the share's own comes along: the copy has no `share` record, history or
   comments. The daemon log has an `audit:` line naming the link, the share page and who asked.

Two ways in:

| Way | Request | Answer |
| --- | --- | --- |
| `Artifact {action: "import", source, folder?, location?, open?}` | A tool call (kind `write`; needs `create`). `open: "now"` (the default) shows the copy in the caller's app; `"never"` leaves it closed. | Like a create's: `url`, `root`, `view_url`, `title`, `type`, `files`, `bytes`, `copied_from` (the share page), `open` when it was shown, `note`, `next`, `notes` when there is something to say. The session owns the copy. |
| `artifacts.import` | `POST` JSON `{ url, folder? }` (`open-artifacts import <copy link> [--folder <dir>]`); refused from a page's origin, as an archive import is. | `201` with the artifact's view, `files`, `bytes`, `copied_from`, and `notes` when there is something to say. |

A site's hosted MCP answers `Artifact import` with `unsupported`: a copy is made on the computer of the person who
wants it.

Both ways in also take the link of a design canvas, a slide deck, a design system or a page shared on claude.ai
(`https://claude.ai/artifact/<id>`), which no share service is part of:
[Design](../types/design.md#bring-a-design-over-from-claudeai),
[Slides](../types/slides.md#bring-a-deck-over-from-claudeai),
[Design System](../types/design-system.md#bring-a-design-system-over-from-claudeai) and
[Page](../types/page.md#bring-a-page-over-from-claudeai) say what they copy, and the
architecture reference (`docs/references/architecture.md`) how.

Tests run against a fake service (`e2e/lib/fake-share-server.mjs`) on `127.0.0.1`; none calls the real one.
