# Repository size and optional media

Source, template guides, small assets and browser dependencies remain in ordinary Git. README artwork and optional Library previews above 100 KB are served from immutable public R2 URLs and recorded in `repository-media.json`. Full reference/demo videos and the optional Presenter Tech `.motion` archive still use Git LFS. Registered optional media bytes, source credits and their integrity manifests are unchanged.

Local catalog reference images and gallery covers use WebP at their original dimensions. The conversion uses `cwebp -q 85 -m 6 -sharp_yuv`; source links, paths and manifest hashes describe the checked-in WebP files. Each affected template records the encoding in its provenance. Original CMS archives, source-video identities and remote-media locks remain unchanged. For new reference screenshots, prefer WebP and check small text at its intended display size before refreshing the source manifest.

Embedded documentation images must fit GitHub's 5 MB image-proxy limit. Three larger GIFs use smaller display versions while their unchanged originals remain publicly downloadable; see [display encoding and original links](readme/RESOURCES.md#retained-local-collection).

## Clone and run

```sh
git clone --depth 1 https://github.com/nexu-io/opengame.git
cd opengame
git lfs install --local --skip-smudge
npm ci
npm run build:studio
npm start
```

`--depth 1` avoids downloading old history. Omit it when you need the history, or run `git fetch --unshallow` later. A full clone still downloads large ordinary Git objects from old commits. Game Studio keeps catalog metadata (`game.json`), covers (`cover.webp`), Tidebreaker, and the featured in-repo showcase templates in ordinary Git, while the bulk game catalog is pinned by SHA-256 in `templates/game-downloads.json` and downloaded on demand from immutable public R2 bundles (`https://releases.open-design.ai/open-game/games/objects/<sha256>.zip`) into the workspace cache. Remaining in-repo templates with binary assets in Git LFS hydrate on demand when played or remixed (or manually via `git lfs pull --include="templates/games/<game-id>/**" --exclude=""`).

To run the local Game Studio against the published Prism game directory, set `OPENGAME_PRISM_ENV=dev` or `prod` and set `OPENGAME_PRISM_INTERNAL_ORIGIN` to the internal Prism HTTPS origin before starting the server. The server checks the selected environment for a new publication on catalog or template access at most once a minute. It verifies and caches the exact archives referenced by the published cards in the local workspace. The corporate network is required for a cold source download. After a successful refresh, the cache retires superseded publications last used over an hour ago. It keeps archive objects referenced by either environment. Workspace games and Remix copies use normal local storage. To prepare a snapshot separately, run `node scripts/sync-prism-game-templates.ts dev /path/to/cache` and set `OPENGAME_PRISM_TEMPLATE_DIR` to the returned templates directory. Use a separate cache directory for a snapshot you want to keep pinned.

### Contribute a hosted game without Prism access

Use the Node version pinned in CI. A normal checkout reads the repository catalog and downloads games from the public release CDN. For a game with source in `templates/games/<id>/`, edit that source directly. For a card-only game, open its verified R2 bundle in a separate directory:

```sh
node scripts/game-template-edits.ts open 3d-mahjong ../game-work
OPENGAME_PRISM_TEMPLATE_DIR="$PWD/../game-work" npm run dev
```

Edit the files in `../game-work/3d-mahjong/` and refresh the preview. To contribute the change, close the preview, then run:

```sh
node scripts/game-template-edits.ts save 3d-mahjong ../game-work
git diff --stat
git status --short
```

Include the changed source under `templates/game-edits/<id>/`, the download index, and any changed card or cover in your PR. The edit stores the original public bundle digest, changed files and deletions. Unchanged artwork stays in R2. For card-only games pinned as a single-file hosted HTML bundle (`"format": "html"` in `templates/game-downloads.json`), `open` downloads the verified HTML file alongside the repository `game.json` card and `save` records a standard edited ZIP pin while preserving the original HTML base pin in `edits.json`. Reviewers can run the same `open` command against the PR using a fresh directory even before its new bundle has been published. Do not commit the expanded working directory. Each changed file in a hosted edit must fit the 1 MiB ordinary Git limit. Unchanged files can be larger. Larger replacements require a maintainer to publish a new base bundle before updating the pin. A merged edit pin becomes available on the public CDN when the main publisher finishes. If publication fails, rerun the publisher for that commit after correcting the failure; the prior object remains available by its original digest.

### Deliver a GitHub template change to Prism dev

When template changes reach `main`, **Deploy game templates to Prism dev** runs two jobs on separate GitHub-hosted Ubuntu machines. The staging job scans the source, builds the catalog and playable ZIPs for the push commit, and retains the artifact for seven days. Only the deploy job can use the `prism-dev` environment. It loads the importer and its helpers from the exact trusted main commit running the workflow and reads the selected build artifact as data. **Publish playable game template bundles** independently distributes the public R2 copies.

The newest template push publishes automatically to `dev/default` after staging. Its version is `0.YYYYMMDD.<workflow-run-number>` using the push commit date. A superseded push skips publication. For a manual preview, open **Actions → Deploy game templates to Prism dev → Run workflow**, choose `main`, enter the full 40-character main commit SHA with a retained artifact, and select **plan**. The summary gives aggregate counts. To apply that build, select **publish** and enter a new `MAJOR.MINOR.PATCH` dev version. Older commits can use a retained catalog from a successful main public publisher run and its digest-pinned public ZIPs.

#### Configure the protected dev environment

In repository **Settings → Environments → prism-dev**, restrict deployment branches to the selected branch `main`. Keep reviewed workflow and importer changes on protected `main`. The Warp operator submits three HTTPS forwarding rules for approval, each restricted to its specific upstream host, the `github:actions` source IP set and header tokens (`X-Warp-Token`). Configure the following rule IDs and endpoints. Confirm the gateway accepts the largest staged archive, including its multipart upload overhead.

| Warp rule ID | Allowed upstream methods and paths |
| --- | --- |
| `opengame-prism-dev-api` | `GET /api/machine/v1/whoami`, `GET` and `POST /api/machine/v1/editorial`, `POST /api/machine/v1/files` |
| `opengame-prism-dev-files` | `GET /files/*` for content-addressed player and archive reads |
| `opengame-prism-dev-channel` | `GET` on the exact game resource path `/resources/<game-resource-id>/channels/default/main.json` |

Once the rules are active, the rule owner issues a forwarding token for each and supplies its HTTPS gateway base ending in `/w/<rule-id>`. Use a dedicated Prism machine identity. The token console currently issues site-wide identities. For a restricted identity, its allowed resources must include the game resource and its workspace grant must cover the configured destination. The importer checks the game resource and its workspace against Prism before editing. Plan requires `content:read`. Publish also requires `content:write`, `files:write` and `dev:publish`. The importer rejects `prod:submit`. Hand the following values to the environment administrator through a private credential channel. Store each value as a `prism-dev` environment secret.

| Environment secret | Operator-supplied value |
| --- | --- |
| `OPENGAME_PRISM_MACHINE_WARP_URL`, `OPENGAME_PRISM_MACHINE_WARP_TOKEN` | Machine API gateway and its route token |
| `OPENGAME_PRISM_FILES_WARP_URL`, `OPENGAME_PRISM_FILES_WARP_TOKEN` | File gateway and its route token for player and archive reads |
| `OPENGAME_PRISM_CHANNEL_WARP_URL`, `OPENGAME_PRISM_CHANNEL_WARP_TOKEN` | Channel gateway and its route token for the live dev publication |
| `PRISM_TOKEN` | Prism machine credential authorized for the required file, draft and dev operations |
| `OPENGAME_PRISM_DEV_CHANNEL_URL` | Canonical HTTPS game directory channel JSON for `dev/default` |
| `OPENGAME_PRISM_INTERNAL_ORIGIN`, `OPENGAME_PRISM_PLAYER_URL` | Canonical bare HTTPS file origin and approved player URL on that origin at `/files/<sha256>` |
| `OPENGAME_PRISM_WORKSPACE`, `OPENGAME_PRISM_FOLDER` | Destination workspace and folder for the game archive library |

The gateway addresses carry runner traffic. The importer writes canonical file and player references into Prism cards. Keep gateway mappings, credentials, internal addresses and per-card diagnostics in private operational records. The runner needs HTTPS access to GitHub, its artifact storage, Powerformer Warp and, for legacy artifacts, the public release CDN.

#### Verify a deployment or recover a failed attempt

1. Run **plan** with a retained build. It checks the machine identity, downloads the player and verifies its SHA-256, reads the live dev channel and computes aggregate changes. Exercise archive upload, draft save and publication with an authorized **publish** run containing changes. A matching catalog finishes as a no-op.
2. The importer verifies archive sizes and SHA-256 digests. Each game archive may be up to 50 MiB. Apply checks the current dev head, saves the planned locales, compares their contents, publishes to dev, and reads back the live result. Verify player playback separately by opening a changed game in dev. Production promotion belongs to Prism operators.
3. For an artifact failure, confirm the SHA, main staging result and artifact retention. For a gateway failure, have the Warp operator inspect the rule’s traffic audit at the run time. Check rule approval, source IP set, allowed method and path, and forwarding token expiry. For an upstream authorization failure, check the Prism credential and its workspace and folder permissions. Check the canonical player URL, file digest and archive size when file verification fails.
4. For an interrupted publish, check the live dev head and draft for the selected commit and version. Retry the same commit and version after resolving a transient failure. The runner keeps logs and receipts only in a private temporary directory for that attempt. Recovery on a fresh runner uses Prism state. If another editor changed dev or the existing draft conflicts with the intended contents, review a fresh plan and reconcile the conflicting state before publishing. Coordinate with editors so one publication runs at a time.

Existing editorial order, visibility, tags, CMS-only cards and translations missing from Git are preserved. New cards start hidden; editors choose when to list them. An explicitly withdrawn repository template is hidden. Updated playable sources reference the new package. The shared ZIP player follows the new package. Custom standalone preview URLs and editorial cover overrides remain managed in Prism. When changing the gameplay of a template with a standalone preview, update and check that preview in Prism as part of the release. The normal local startup continues to use the repository and R2. Only an internal tester who opts into `OPENGAME_PRISM_ENV=dev` needs Prism connectivity.

The corporate OpenGame server can use Prism's internal file library for migrated games. Mount the verified Prism bundle index as a read-only JSON file and set `OPENGAME_PRISM_BUNDLE_INDEX` to its path before starting the server. The file uses the same `schemaVersion: 1`, `games[id].sha256`, and `games[id].bytes` format as `templates/game-downloads.json`. Preview and Remix for those IDs use the pinned archive at `/files/<sha256>` on `OPENGAME_PRISM_INTERNAL_ORIGIN`. Other IDs follow the existing release or local source path. To roll back, mount the previous index and restart.

The checked-in `.lfsconfig` excludes LFS downloads by default. Normal clones with Git LFS installed keep pointers until you request the media. Without Git LFS installed, pointers remain ordinary text files. GitHub and local Markdown viewers load registered public README images/GIFs directly, without CMS authentication or an LFS download. Those previews require internet access. Built-in Studio templates and repository catalog source retain their local dependencies. Linked CMS references are not made available offline.

The preview migration removes 134,065,890 bytes from the default working tree. It preserves all catalog entries and their local source assets. The WebP conversion reduces 2,008 local images from 74.2 MB to 23.0 MB without an additional download step. The Git checkout has an advisory target of 128 MiB; it includes every tracked path even when identical files share a Git blob. Exceeding that total reports a warning without blocking contributions or media cleanup. Installed dependencies, optional downloads and old history are separate from this total.

## Download only what you need

Install [Git LFS](https://git-lfs.com/), then initialize it in the checkout:

```sh
git lfs install --local
```

Choose one scope and override the default exclusion explicitly:

```sh
# Reference films for one optional Library Skill.
git lfs pull --include="library/skills/openmotion-design-remix/**" --exclude=""

# Presenter Tech archive and its full preview video.
git lfs pull --include="library/templates/presenter-tech/**" --exclude=""

# Full README reference films; public images/GIFs do not need this.
git lfs pull --include="docs/readme/**" --exclude=""

# Everything needed for complete plugin/platform bundles and resource verification.
git lfs pull --include="docs/readme/**,library/**,examples/**,templates/games/**" --exclude="library/templates/catalog/**"
```

For a contributed catalog template, use the [template-specific pull command](template-repository.md#contribute-media-without-cms-access). LFS objects are fetched from the selected remote; reviewing a fork contribution requires the remote that holds its objects. A pointer is not playable video or an executable archive. Full bundles and Library Skill copying refuse unresolved pointers with a download command. Fetch the selected Motion Design profile before materializing it. Once fetched, those resources retain their existing offline behavior.

## Prepare final PR media before merging

Contributors edit their original PR normally. A new catalog video, audio file or large image/font can be committed under `<id>/source/assets/` (at most 50 MiB per file). Git LFS remains a supported input, not a required account or separate upload step. Keep small imported assets and small README artwork in ordinary Git. Raw media can make the policy check red until final preparation; do not repeatedly transfer every draft update.

Each PR can transfer up to 100 changed media files and 320 MiB of media in total. Split larger additions into separate PRs and prepare each batch independently.

After the content review, a maintainer opens `nexu-io/opengame` in GitHub, chooses **Actions → Prepare and merge PR → Run workflow**, selects `main` and enters the original PR number. Starting this workflow authorizes preparation and subsequent Squash merge of the prepared commit:

1. Lock the current PR commit and check maintainer identity, fork edit permission and Squash-only repository settings.
2. Build and validate a cleanup commit without running PR code, hooks, dependencies or `.lfsconfig`.
3. Upload only changed media to immutable `open-game/media/sha256/` keys in the public R2 bucket. Read the public objects back and verify their SHA-256 and sizes.
4. Push one cleanup commit to the original PR. Catalog media becomes `template.json.remoteAssets`; relative guide references become public URLs. Other optional media is registered in `repository-media.json`, with its local path ignored by Git.
5. A separate job, without R2 credentials, waits up to 30 minutes for the prepared commit's CI, resolved review threads and required reviews. It calls GitHub's Squash merge API with that exact head SHA. A contributor push, CI failure, change request, conflict or hold stops the merge. Missing checks or pending reviews time out with the PR open; fix the blocker and start a fresh run.

The PR author stays unchanged. On a personal-account fork, the contributor must enable **Allow edits from maintainers**. Missing permission, a changed PR head, failed upload, wrong public bytes or a rejected push stops preparation. Failed attempts can leave harmless immutable objects in storage; they do not advance to the merge job. Reruns reuse already verified objects. If the contributor edits media after preparation, process that new revision before merging.

### One-time maintainer setup

- Merge this workflow into `main` to register its manual Actions entry.
- Configure **Squash merge only**: enable Squash merging and disable merge commits and rebase merging. CI verifies these settings before accepting sanitized PR trees. Existing history is unchanged.
- Add Actions secret `OPENGAME_MEDIA_MAINTAINER_TOKEN` for a maintainer user identity with upstream write access and access to allowed fork edits. A classic PAT with `public_repo` access is suitable for public repositories; organization SSO and token policies still apply. A base-repository installation token or default `GITHUB_TOKEN` cannot edit an arbitrary fork. Do not store a token in a checked-in file.
- Configure Actions secrets `OPENGAME_R2_ACCESS_KEY_ID` and `OPENGAME_R2_SECRET_ACCESS_KEY`, and variables `OPENGAME_R2_BUCKET` and `OPENGAME_R2_ENDPOINT`. Use the bucket served by `https://releases.open-design.ai`. The media preparation job writes to `open-game/media/sha256/`. Existing hash-verified OpenMotion media URLs remain readable.

Ordinary code PRs with no changed media skip upload and cleanup and keep their original head; fork edit permission is needed only when a cleanup commit must be pushed. Template metadata/text changes still receive normal policy checks but do not upload media.

Only a maintainer starts the Action after review. There is no upload on PR open, push or approval, no contribution label, replacement PR or contributor-applied patch. Ordinary PR CI has no storage or maintainer token. The workflow checks out only its trusted main commit and reads PR blobs as data. It is an explicit Actions merge entry, not a hook on GitHub's native Merge button. The native button does not start media preparation.

For a read-only local preview of the plan, use `npm run media:prepare -- <PR-number>` with GitHub CLI authentication. `--apply` performs the same transfer/write operation using the maintainer identity and configured AWS CLI credentials; use the Action to reuse the repository's R2 credentials.

### Read and package transferred media

Catalog search and MCP detail read local source and return the public preview/poster URL. They do not download media in the background. HTML and Markdown use public asset URLs. Reading the logical source asset through the local API downloads and verifies its bounded body.

For Skill cards, the registered URL in `repository-media.json` takes precedence for both animations and WebP posters. Existing covers without a registry entry use their [pinned public source snapshots](../studio/skill-cover-attribution.md). New animations and posters go through **Prepare and merge PR** to receive registered URLs. If the preview host is unreachable, Studio falls back to the Skill card's built-in motif illustration.

Other optional media retains its local logical path in `repository-media.json`. Fetch one scope or the complete legacy set:

```sh
npm run media:pull -- library/skills/openmotion-design-remix

# Recover original README artwork at its recorded local paths.
npm run media:pull -- docs/readme

# Fetch a prepared Skill preview for local editing.
npm run media:pull -- studio/src/motion/skill-covers/example.mp4

# Restore registered media used by full bundles and resource verification.
npm run media:pull
```

Only those registered files are downloaded, with size/hash verification and atomic replacement. Skill card animations and WebP posters are excluded from an unscoped pull because Studio loads them on demand. These commands do not fetch all catalog media. Legacy files still in LFS need the scoped pulls above. Full bundles and resource verification explicitly fetch both stores; npm application packages exclude showcase and optional Library payloads.

### Checks and history

Stage changes, then run `npm run templates:check` and `npm run storage:check` to validate the final tree. Ordinary Git checkout contents above 128 MiB produce an advisory warning, including the measured size, rather than a validation failure. This applies to PR CI, local checks and media preparation, including new growth. The catalog has no separate aggregate hard cap. Preparation still fetches the exact PR base and validates the cleaned index before uploading or pushing. Newly staged ordinary files above 1 MiB still fail. Catalog small assets are limited to 100 KB, media files to 50 MiB and total assets per template to 150 MiB. Metadata, source manifests, canonical URLs, identities and duplicate local/remote storage are checked without downloading media.

PR CI uses `--final-tree` with the PR base to check the final merge tree after verifying Squash-only settings. Passing a base SHA to the local checkers additionally checks every intermediate branch commit; that stricter history audit intentionally rejects raw files added and later removed. It is not the merge gate for this final-preparation flow. Squash commits the sanitized final tree; merge/rebase would retain the intermediate media, so they must stay disabled.

The existing LFS migration removes approximately 291 MB from ordinary Git, and the preview migration removes another 134 MB. Optional downloads restore those bytes locally; full clones retain old binary history. Routine PR preparation only transfers media changed in the selected PR. The existing 71 LFS resources remain in LFS. The preview migration verifies each public R2 object's size and SHA-256 before removing its local Git copy. It does not rewrite history or configure branch protection. An independent contributor-fork write remains unverified.
