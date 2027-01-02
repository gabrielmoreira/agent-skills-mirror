# Artifact types developer reference

Load this reference when modifying an existing artifact type, adding a new type, or working on `artifact-types/`, `type-server`, or `*-core` / `*-editor` packages.

## Built-in artifact types & storage styles

Open Artifacts supports three storage architectures across its 8 editor-backed built-in types, plus the free page (`page`), the ninth:

| Style | Types | On-disk layout | How agents write |
| --- | --- | --- | --- |
| **Project files (`project`)** | `slides`, `design`, `design-system` | Index JSON + content files under `<root>/project/` (e.g., `project/deck.json`, `project/canvas.json`, `project/design-system.json`) | Direct file writes under `<root>/project/` (or `Artifact publish`), plus `check` / `upload` actions. |
| **Live document store (`db`)** | `whiteboard`, `data`, `motion` | Small JSON documents under `<root>/db/<collection>/<id>.json`, synced via `@openartifactsai/live-store` | `ArtifactData` (`get`/`list`/`query`/`set`/`update`/`delete`/`str_replace`/`batch`) or standalone `open-artifacts write-db`. |
| **Operational log / structured store (`sheet` / `doc`)** | `sheets`, `docs` | `sheet/sheet.json` + `sheet/edits.jsonl` (Sheets); `doc/doc.json` + character/block-ID tabs (Docs) | Structured `Artifact {action: "call", name: "read" \| "update" \| "batch" \| ...}` or standalone CLI commands; never hand-edit raw store files. |
| **Free page** | `page` | The folder itself: `<root>/index.html` written whole by the agent, files beside it; data through the runtime capabilities it declares (`db/`, `_blobs/`, `comments.json`) | File writes (or `Artifact publish`), capabilities through `publish`'s `capabilities` argument. |

Shared folder conventions across all types:
- `<root>/_blobs/` — Content-addressed uploads (`/_blob/<sha256-prefix>`). Managed via `upload` / `delete-asset`; agents never write here directly.
- `<root>/_agent/` — Local page-to-agent request channel.
- `<root>/comments.json` — Comment threads.
- `<root>/history/` — Version history snapshots.
- `<root>/.artifact.json` — Local server metadata.

## Anatomy of an `artifact-types/<type>/` folder

| File / Dir | Tracked in git? | Purpose |
| --- | --- | --- |
| `artifact-type.json` | Yes | Machine-readable manifest read by the daemon and hosts: `slug`, `name`, `title`, `description`, `intents`, `when`, `detect`, `titleFrom`, `entry`, `openArtifacts` (`style`, `store`, `comments`, `exports`, `uses`, `openEarly`), `media` (the kinds of generated media the type uses most, such as `["image"]`: only their order in the instructions' section on what can be generated, and Settings → Models' list of types per kind; every local type can use every kind; type and template checks warn `media_invalid` on a non-list, an unknown kind or a duplicate). |
| `SKILL.md` | Yes | Authoritative instructions returned to agents when creating/editing an artifact of this type. Only what every artifact of the type needs: see "What goes in `SKILL.md`" below. |
| `reference/` | Yes | Progressive-loading format/craft/workflow docs referenced by `SKILL.md`, one file per kind of work. |
| `scripts/` | No (gitignored) | Built output copied from `dist/server/` by `npm run build` (`cli.mjs`, `support.js`, `editors/`, `sheets.wasm`, etc.) so the type folder can run standalone. A packaged runtime has this once for all types, in `vendor/type-server/`, each file once: see "Shared page files" in [build-test-release.md](build-test-release.md). |

## What goes in `SKILL.md`, and what goes in `reference/`

A host returns the whole `SKILL.md` body with every artifact it creates (`instructions` of `publish`, `adopt` and
`read {type_url}`), and an agent that loads the type as a skill reads all of it too. So its size is paid on every
artifact, whatever the artifact uses. Keep it to what every artifact of the type needs, and put the rest in
`reference/<topic>.md`:

- **In `SKILL.md`**: what the artifact is and how it is stored; how the type's commands map to the `Artifact`,
  `ArtifactData` and `ArtifactComments` tools; the rules that hold on every turn and the ones about whose words to
  trust; what a first build needs (the essential format, the craft guidance, the steps); a short host-side paragraph
  each for comments, sharing and history; and a closing **The references** table (`| Read | Before |`) with one row
  per reference file. An agent cannot follow a pointer it does not know applies, so a rule that must hold *before*
  the reference is read stays here, in a sentence. When the type uses generated media, a short section on what it
  uses each kind for: the daemon already puts what can be generated now before the body (for a local type, after
  the host's note), so `SKILL.md` never lists sources or capabilities.
- **In `reference/`**: the type's own command line (`reference/cli.md`: the standalone path, plus history, archive,
  local sharing and git); work on an artifact that already exists when it is long (revising, requests sent from the
  page, the view context); and each capability only some artifacts use (a rare element, an import, a special
  export, field-by-field tables). Each file opens by saying when to read it and reads on its own.

`scripts/type-skills.test.mjs` (in `npm test`) holds this: every `SKILL.md` body stays within `SKILL_BUDGET`
(22,000 characters, about 5,500 tokens), every `reference/<file>` an instruction names exists, and every file in
`reference/` can be reached by name from `SKILL.md`. Over the budget, move text out; do not raise the number.

Agents read a reference file from the type's folder (the host note in the create result names it), or with
`Artifact {action: "read", type_url, path: "reference/<file>"}` where they have no folder (a hosted server: the Node
host reads the folder, the Cloudflare build puts each type's `reference/*.{md,json,txt,d.ts}` in its type table). Only
`reference/` is served that way — including the `page` type's references (`capabilities.md`, `capabilities.d.ts`,
`design.md`, `diagrams.md`, `charts.md`, `from-a-page.md`).

## Page types (`openArtifacts.style: "page"`)

`artifact-types/page/` has no `index.html`, no `scripts/` and no `*-core` / `*-editor` pair. Its manifest sets
`openArtifacts.style: "page"`, which `entryOf` (`packages/daemon/src/types.ts`) resolves to frame-host (runtime `frame`).
frame-host then runs in page mode (`ctx.page` in `packages/server-sdk/src/frame/local.ts`, `FrameEnv.page` in `core.ts`):

- The page is the artifact's own root `index.html` (an empty state while it is missing), and `index.html` is the
  artifact's file, so the page's `artifact.publish(html)` may replace it (compare-and-set on the view's `ver`).
- The declaration is `{key: "page", capabilities}`, the capabilities read only from `<root>/.artifact.json`
  (`pageDeclaration`); a change of the marker rewires the site. A `// artifact.json` block in the page is ignored.
- The page's `<title>` supplies its initial name (frame `touch`, and `titleFrom: "index.html"` in the daemon).
  A manual name remembers the HTML title it superseded. Rewriting the body or touching an unrelated file
  preserves that choice. A new, nonempty title in the HTML replaces it.
- The daemon keeps the declaration in the record and the marker (`ArtifactStore.setCapabilities`); only page types take
  the `capabilities` argument. `LinkHub` publishes a page only to a site whose `hello` says `features.pages` (`PAGE_NO_SITE` otherwise), and keeps its declaration in step by `link.capabilities` and the `artifact` event; a Node site runs it in `packages/host/src/node/frames.ts`.
- `page` is in `BUILTIN_TYPE_IDS`, but not in type-server `TYPES` nor `EDITORS` in `scripts/build.mjs`;
  `scripts/vendor-types.mjs` skips the `scripts/cli.mjs` shim for it.

## Custom types (frame types people make)

A folder in a user, extra or trusted project root with an `index.html` whose first 64 KB hold a `// artifact.json`
block (`hasInlineDeclaration`) runs on frame-host in type mode: the page and `artifact-type/` are the type's
(read-only to the page, `typePath` in `packages/server-sdk/src/frame/files.ts`), every other relative URL is the
artifact's folder, and `artifact.publish(html)` is refused.

- **Authoring** (`packages/daemon/src/type-authoring.ts`, shapes in `packages/protocol/src/type-authoring.ts`):
  `newType` (the `page` and `data` starters, `starterFiles`), `typeFromPage` (a `page` artifact's `index.html` and
  `artifact-type/`, its record's capabilities as the inline declaration), `checkType` (errors and warnings by stable
  `code`, plus `--for-share` limits `TYPE_SHARE_LIMITS`), `setTypeEnabled` (`disabledTypes`) and `setProjectTrusted`
  (`trustedProjects`). The CLI is `open-artifacts types new | check | from | enable | disable | trust | untrust | list`;
  the Library routes are `types.new`, `types.check`, `types.from`, `types.enable`, `types.disable`, `types.trust`.
- **The declaration, statically** (`packages/protocol/src/declaration.ts`): `declarationSource` finds the block (to
  the next full-line `//` comment, or 64 KB) and `readStaticDeclaration` parses it as literal data without running it.
  frame-host still evaluates the block in a V8 context (`packages/server-sdk/src/frame/declaration.ts`), which sees
  only `var`; `types check` reports `let`/`const` (`declaration_lexical`). `packages/server-sdk/test/declaration-parity.test.ts`
  keeps the two in step.
- `manifest.uid` names a type apart from others of the same id (`types new` and `types from` write one).
- The guides for agents are `skills/open-artifacts/reference/new-template.md` (`/open-artifacts new-template`: a
  template from the person's sentence) and `skills/open-artifacts/reference/new-type.md` (`/open-artifacts new-type`;
  templates' reference in its section 11), both in the `NEW_TYPE_TEXT` sections of `packages/protocol/src/skill.ts`;
  `new-template` and `new-type` are reserved ids (`RESERVED_TYPE_IDS`), and quickstart for one answers with the guide's
  path and published address (`AUTHORING_GUIDE_URL`). People's guides: `docs/templates.md` and `docs/custom-types.md`.

## Templates (types with `base`)

A manifest with `base` (`isTemplateManifest`, `packages/protocol/src/template.ts`) is a template: no page and no
server. The registry reads it as `runtime: "template"`, `entry: null`, runnable when every base is a built-in type
(`TypeInfo.base`, `starter`, `inputs`, `gallery`, `author`, `license`, `homepage`); an `index.html` in its folder is
not read, and `openPage` refuses a template (`type_not_runnable`), since its artifacts are of the base type.

- **Making an artifact** (`create` in `packages/daemon/src/tools.ts`, helpers in `packages/daemon/src/templates.ts`):
  `base` (one of the template's, else its first) is the record's `type`; the record and `.artifact.json` keep
  `template: {slug, uid, version, source}` (`markerSourceOf`). The starter (`starterFolderOf`, files listed by
  `template-files.ts`: no dot files, no links, nothing outside the type folder) is copied for slides, design,
  design-system and page, never over an existing file; a docs starter (one `.md`) goes through the docs type's
  `create` action after `openPage`. `instructions` = the base type's + `templateSection` (`# Template: <name>`, the
  notice and `TEMPLATE_INSTRUCTION_LIMIT` for an untrusted root, language guidance, `templateAttributionLine` with
  `OPEN_ARTIFACTS_REPO_URL` and the template's resolved `templateRepoUrl`, then the `SKILL.md` body); `adopt` and `read` give it
  again via `laterTemplateText`, or `missingTemplateLine` when no template of that uid is here; `ArtifactComments read`
  (what a woken session reads first) adds `template_note`.
- **A page, design or design system from an untrusted template** (`SCRIPTED_BASES` in `templates.ts`: the bases whose
  files hold scripts) gets `ArtifactRecord.restricted` (`templateRestriction`: the template's
  `openArtifacts.network` and capability names) and the template's `openArtifacts.capabilities` as its own. frame-host
  asks the Type API (`TypeApiArtifact.restricted`) at each mount and runs it with `installedTypeCsp`, the restricted
  sandbox and `FrameEnv.capabilityLimit`. `artifacts.unrestrict` (CLI `open-artifacts unrestrict`) clears it and reopens
  the page. The owner or an agent with full access can do this. A request from another web origin is refused.
- **Authoring** (`packages/daemon/src/template-authoring.ts`): `newTemplate` (`types new --base`), `templateFromArtifact`
  (`types from --as-template`; a doc's starter is its Markdown export, `docMarkdown` in the daemon) and
  `templateFromSkill` (`types from-skill`; the route takes the folder only with the daemon's token).
- **Checks** (`packages/daemon/src/template-check.ts`, called by `checkType`): `templateManifestProblems` always,
  `builtinIntentWarnings` (`intent_builtin`), a docs starter's shape, a starter for a base that takes none, and with
  `--for-share` `templateFileProblems` plus the base type's own `scripts/cli.mjs check <copy> --type <base> --json` on
  a temporary copy of the starter (`template_starter_check`; `template_starter_unchecked` when it cannot run). The
  page rules (`index.html`, the declaration, `entry`) are skipped. `checkTypePackage` (`packages/server-sdk`) refuses the
  same file rules on install; `readTypePackage`'s preview carries `template: {base, starter}`.
- quickstart's `typeSummary` adds `base`, `template: true`, `inputs` and `start_prompts`; an intent that names several takes the built-in
  one, then user/project/extra, then installed (`exactMatch` in `packages/protocol/src/quickstart.ts`). Unit tests: `packages/daemon/test/templates.test.ts`,
  `packages/server-sdk/test/frame-page-restricted.test.ts`; e2e: `e2e/templates.test.mjs`.

## Cross-type composition (`uses`)

Types declaring `"uses": ["design-system"]` in `artifact-type.json` (`slides`, `design`, `data`, `motion`) can install a `design-system` artifact so their editors expose brand tokens, colors, fonts, and (for `design`) mounted component bundles.

A custom type may declare `uses` too. Quickstart lists the person's artifacts of those types as `related`, and when a type it builds on ships `reference/calls.md` (the docs type does: every call a doc takes under the Artifact tool, written out whole), the instructions of each artifact send the agent to that page before its first call there (`hostNote` in `packages/daemon/src/tools.ts`).

## `version`, `formatVersion` and `entry`: what integrators see

- **`version`** in `artifact-type.json` is the type's release. A built-in type has the version of the Open Artifacts release it ships in (`scripts/bump-version.mjs` sets it with the rest), which is what `types list` and the home page show.
- **`formatVersion`** is the release that last changed how the type writes its files. It is what each artifact records as the release that wrote it (`typeRelease`, and `release` in `.artifact.json`). On a computer whose installed type has an older `version` than that, the artifact is read-only: the agent's writes are refused with `newer_release`, the Shell says how to update, and the type server serves every visitor as a viewer (`packages/daemon/src/release-guard.ts`). Taking in, copying or syncing a folder keeps the newer release its marker names. Without `formatVersion`, `version` is recorded; so is it when `formatVersion` is newer than `version` or is no version (`types check` warns: `format_version`).
- **When to raise `formatVersion`**: only when an older release would lose or damage what the type now writes. Set it by hand to the release that ships the change. Raising it without need makes everything people then write read-only for whoever has not updated. The built-in types say `0.1.0`, the `version` they all had up to 0.43.4, because those releases compare what an artifact records with that number.
- **`entry`** as a URL on a host other than loopback makes the type **remote**: its page and actions run on another computer, every place that lists the type says so (`remote`, `origin`), and agent apps gate its pages (`docs/integrating/remote-types.md`). No secret and no local path (`root`, `{root}`) is sent to a remote type.

## Checklist for adding a new artifact type

1. **Core & Editor packages**:
   - Create `packages/<type>-core` (schema, validation, checks, pure logic testable in `node --test`) and `packages/<type>-editor` (Vite + React editor adopting `@openartifactsai/ui` and `@openartifactsai/editor-kit`).
2. **Server & Build integration**:
   - Register the type in `packages/type-server` (server routes, actions, scaffold, check/export handlers).
   - Add `<type>: 'packages/<type>-editor'` to `EDITORS` in `scripts/build.mjs`.
   - Ensure `packages/daemon` type discovery and `packages/host` / `packages/host-cloudflare` support the type's storage style if new.
3. **Type skill & manifest**:
   - Create `artifact-types/<type>/artifact-type.json`, `artifact-types/<type>/SKILL.md`, and `artifact-types/<type>/reference/*.md` (split as "What goes in `SKILL.md`" says; `scripts/type-skills.test.mjs` checks it).
4. **Tests**:
   - Add unit tests in `packages/<type>-core/test/` and `packages/<type>-editor/test/`.
   - Add an E2E suite `e2e/<type>.test.mjs` and test fixture in `test-artifacts/<type>/`.
5. **Documentation sync (mandatory)**:
   - Update `skills/open-artifacts/SKILL.md`.
   - Add `docs/types/<type>.md` and `docs/types/<type>.zh-CN.md`.
   - Update `docs/artifact-types.md` & `.zh-CN.md`, `docs/README.md` & `.zh-CN.md`, `README.md` & `README.zh-CN.md`, `plugins/README.md`, and this file.
