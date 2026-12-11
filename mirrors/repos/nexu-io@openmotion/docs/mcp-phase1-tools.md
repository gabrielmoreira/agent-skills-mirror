# OpenMotion 一期 MCP Tool 契约与实现范围


## 结论与本次落地范围

本地候选包版本取自 `.codex-plugin/plugin.json`，避免误复用缺少模板目录接口的旧服务和宿主缓存；尚未发布。Cloud P1 源码和默认导出均使用 `phase1`，只公开以下 **23 个注册名称**（18 个视频/工作区名含一个资产兼容名；1 个 OpenDesign Kernel v2 OpenGame 只读目录 `opendesign_catalog`，原 `openmotion_game_catalog` 与 `openmotion_game_asset_search` 作为隐藏兼容名仍可调用、不出现在 tools/list；以及 4 个 Design Studio HTML 设计工具——其中 `openmotion_design_catalog` 为只读，其余 3 个工具与 `/motion-api/design/*` 在 Cloud P1 返回 `501 FEATURE_DEFERRED_P2`；12 个本地 Game Studio 工具仅保留本地定义，不在 Cloud P1 注册）。发现、调用门禁、接入元数据和构建使用同一注册表；旧名与未注册工具不可绕过调用。原有领域服务、Studio、渲染器和内部兼容 handler 保留。适配不只是改名：补了项目身份、批量导入、请求去重、版本和保存保护、取消终态、自动导出校验。

Skill 是指导文档，与公开 Tool 数量分开。本次后续命名与分发对齐后，一期装入 openmotion-production、openmotion-director、openmotion-template-to-video、openmotion-recreate、openmotion-video-to-template 五个创作入口及其参考，以及按需支撑多模态素材生成的 openmotion-media。模板使用与视频转模板保留已有实际流程；openmotion-recreate 包含实际复刻流程，规则与测量脚本随 Skill 分发，不新增自动创作算法或 Tool。原九个工程 Tool 保留，本次新增目录获取和模板详情入口；详见 [Skill 路由与能力边界](skills.md)。

## Program client HTTP identification

Use the maintained [cloud connection guide](install.md#program-client-identification) and `shared/program-user-agent.ts` when implementing an official HTTP transport. Keep the existing software/host marker alongside the `OpenDesign-MCP/<major.minor>`, `OpenDesign-CLI/<major.minor>`, or `OpenDesign-Skill/<major.minor>` declaration, without user, device, installation, or credential identifiers. Local stdio clients have no HTTP User-Agent; externally managed MCP hosts continue sending their own headers and standard initialize clientInfo. A Skill invoking MCP is an MCP request, not a separate Skill HTTP request. These declarations are not used for authorization.

## Shared template guide pages

Every catalog `preview.html` URL uses the maintained guide interface. It preserves that entry's own authored sequence, declared parameters, timing, reference film, rules and frames. The authored examples are motion illustrations, not verified reconstructions of the reference films. Entries without the supported declaration retain their own source preview and Agent handoff; no substitute film or unsupported trial fields are inserted. `?raw=1` and `motion.md` preserve the original source bytes.

`openmotion_create_project` accepts optional `guideDraft: { title, accent }` with `projectType=template` and the exact catalog `templateId`. It validates the selected guide's declaration and copies that guide's own canvas code, duration and motion document into an independent native project. Title and accent are declared as native variables for Agent editing; the JavaScript source remains available for deeper edits. The current Studio layout does not expose a Variables panel, so the guide does not promise that control. The original reference is not automatically recreated, no export is started, and the source catalog is not modified. Existing request-id deduplication and version/history protection apply. Replay the complete original creation payload, including namingLanguage, when retrying the same draft. Creation errors explicitly marked applied=false confirm that the unregistered project was cleaned up; only those permit a fresh requestId. Transport loss and unknown outcomes must retain the original request. The Studio MCP handbook exposes the same copyable guide-example scenario with its prerequisites and limits. Studio's direct and sandbox-embedded guide actions use the same authority.

## Optional native template presentation

The twenty-three registered domain names in Cloud P1 (eighteen video/workspace names including one asset compatibility alias, the read-only OpenDesign Kernel v2 OpenGame catalog `opendesign_catalog`, and four `openmotion_design_*` Design Studio HTML tools; the twelve local Game Studio tools in `shared/game-tools.ts` are not registered in Cloud P1) share the same HTTP authority; `openmotion_assets_use` with its `openmotion_assets` compatibility name provides workspace assets without changing existing project calls. A phase-one stdio connection may additionally discover `openmotion_show_template_recommendations` when its `initialize` capabilities declare `extensions["io.modelcontextprotocol/ui"].mimeTypes` containing `text/html;profile=mcp-app`, the feature is enabled and the local presentation assets are valid. Do not infer this capability from a client name or protocol date. Clients without that declaration, including the installed direct CLI client, still discover exactly twenty-three names in Cloud P1.

This read-only adapter extension accepts exactly three distinct `templateIds` from the seven approved IDs in `shared/onboarding-templates.ts` (the three original builtin examples and four curated catalog references), preserving their supplied order. It neither enters the shared HTTP backend nor creates/selects a project. Cards stay in a compact three-column layout, with visible complete previews muted and looping. Current installation onboarding passes `onboarding:true` after opening the right-hand library once. The maintained welcome appears above exactly three full-video cards in the persistent conversation component. Do not repeat the welcome in the final reply or keep it only in collapsed commentary. Library opening needs no detailed inventory or playback audit; audiovisual acceptance is a separate check. Ordinary calls can omit the flag and retain the same cards-only structured payload. Both modes add result `_meta.ui.resourceUri` for the negotiated immutable resource and `_meta["openai/widgetSessionId"]` for the recommendation identity; this additive binding prevents reuse of an older mounted widget. The Recreate template button uses the negotiated OpenAI `ui/message` extension with `_meta["openai/message"]: {target: "active", send: false}` to append an editable brief with the actual template title/ID; it never submits a task. Unsupported hosts receive no message and show a copyable prompt. Only a pending append temporarily disables the buttons. Completion restores every template button and clears transient feedback; no persistent success message or composer-submission observer is used. Only a later user-submitted brief authorizes the Agent's existing workflow. The returned frozen `createArgs` remain compatible with explicitly accepted unchanged samples; customized requirements/attachments and requested HTML/MP4 delivery use their actual intent, never those sample defaults. Unknown write outcomes still require reconciliation before retrying.

The Agent always supplies `language` from the latest user request or their explicit output-language preference: `zh`, `en`, `ja`, `ko`, `fr`, `es` or `pt`. This explicit per-result language overrides host context for the welcome, descriptions, all controls/status labels and the editable composer prompt. Template names and IDs remain canonical identifiers, and previews are unchanged. Descriptions are localized at render time; canonical payload/media validation remains intact. Regional host locales (including `pt-BR` and `pt-PT`) map to the base language. Omitted `language` preserves compatibility with older callers by falling back to the host locale, then Chinese when absent; unsupported host languages fall back to English. The Agent uses English for unsupported request languages. The component does not read or classify chat messages itself.

Default installation preparation returns `prepared` with a frozen three-of-four selection and a self-contained document containing prebuilt silent renders of those editable source projects. The final reply places the welcome before the published card reference. This route needs no native discovery or external media origin. Native MCP cards retain the original reference films and use `onboarding:true` for a combined welcome/cards component; explicit original-reference document requests return `native_required`. Preparation, shell RPC and registration do not establish visible delivery or automatic activation. See the [shared onboarding contract](install-onboarding.md#installation-success-reply).

UI-capable connections list and read one immutable `ui://openmotion/template-recommendations/<contentHash>/index.html` resource. Its CSP permits Blob media and the exact public media origin `https://r.open-design.ai` for catalog video/poster elements; script/network connections remain disabled. Existing workflow and engine resources retain their original semantics. Resource identities include the browser bundle, approved media, source fingerprints and presentation metadata; an old connection keeps the old bytes after a compatible installation update. Missing/corrupt optional presentation assets disable only the extension, not the domain tools. `OPENMOTION_TEMPLATE_CARDS=0` disables the presentation on new connections without changing projects or stopping exports.

Production reads a prebuilt browser bundle, three integrity-locked builtin MP4 previews and four metadata-locked catalog references. Native reference cards stream the complete original films from their existing content-addressed public CMS URLs and require network access. Reference results include `templateKind: reference` without `createArgs`; this presentation provenance does not determine editable-source availability. Cards use the same localized creation brief as the template library through `shared/template-prompts.ts`, preserving the selected title/ID without forcing a workflow. After the user submits the brief, retrieve the exact ID with `openmotion_get_template` and read `instructions` and `motionDocument`. When `hasHtmlProject` is true, use `openmotion-template-to-video` to reuse the editable source, preserving unchanged content when no customization was requested; use `openmotion-recreate` only for reference-only sources without an editable project. First-run preparation samples three distinct references from the curated pool in `shared/onboarding-templates.ts` and shares that ordered selection across presentation routes. Mounted cards never redraw on playback, return or host-context changes. It does not depend on the browser SDK package at runtime, render previews on installation, download template media or use online catalog credentials. Source packaging rejects missing or stale browser builds using the shipped build identity, and verifies the full media/source manifest and response budget before accepting an artifact. The 1.5 MiB final response budget is a build constraint, not a general host limit. Publication metadata records this optional extension separately from the seventeen domain capabilities. Native host discovery, visible presentation, actual playback and project creation require separate evidence.

## Public MCP names (18, including one compatibility alias)


| 公开 Tool | 复用来源 | 本次实现到的边界 |
| --- | --- | --- |
| openmotion_manage_project | Shared project management and review services | Manage local projects and revision-guarded time/element review comments |
| openmotion_project_archive | Shared project archive service | Export selected/all projects and import ZIP copies with bounded validation and request deduplication; see [Project archives](project-archives.md) |
| openmotion_assets_use | Workspace assets, Brand Kits and Model Gateway | Style-only Brand Kit commands, list/get, bounded media read, upload, generate/jobs/status/cancel/retry_save, rename/trash/restore, immutable versions/references and explicit version import into projects; see [Assets](assets.md) |
| openmotion_assets | Compatibility name | The original operations plus save-only recovery, shared records and request identities |
| openmotion_media_use | Shared Model Gateway | Discovery and references for new assets_use generation; project-direct generate (optional project referenceAsset; audio mode follows the selected model)/status/cancel retained for compatibility with dedicated media adapters, OpenDesign account models and registered compatible image/speech APIs; service-owned keys, explicit project, stable request ID, automatic local asset-library saving and original project paths, save-only recovery; does not edit the composition |
| openmotion_list_templates | Repository, hosted CDN or configured CMS catalog | No query arguments; returns source, a local JSONL index, count and catalog version for local search |
| openmotion_get_template | Same repository/hosted/CMS reader | Exact ID; repository entries return local instructions, motionDocument content and absolute localSource paths |
| openmotion_list_skills | Repository library/skills or hosted main catalog | No arguments; returns a local JSONL Skill index, total and skillVersion |
| openmotion_get_skill | Same repository/hosted reader | Exact skillId; returns SKILL.md, file inventory and localSource paths or hash-verified objects |
| openmotion_create_project | 项目目录、空白工程、模板复制、会话归属 | 新建独立载体、保存需求/来源、返回初始内容版本；宿主 Agent 制作影片 |
| openmotion_open_preview | 原预览、项目选择、原生 lint | 打开指定已有工程；仅明确绑定的 OpenMotion 会话可省 projectId；返回真实 URL |
| openmotion_import_assets | 素材目录、FFprobe/FFmpeg | 实际本机媒体批量持久化、逐项结果、稳定素材 ID、去重；不自动排入时间线 |
| openmotion_get_project | 项目目录与原生文件读取、导出记录 | 项目分页5条、显式工程详情、分段文本读取、当前版本、具名导出任务状态 |
| openmotion_edit_project | 原写文件职责、Studio 原生 history | 双重版本校验；文本批量保存及需求一起写入；失败恢复保护；通知原生文件监听 |
| openmotion_export_request | 原 request/get/verify export、原生渲染器 | 冻结工程版本和本地素材、后台 MP4、自动 lint/规格/完整解码校验；同请求找回任务 |
| openmotion_list_versions | Studio history/checkpoint | 内容快照、稳定 ID/vN、来源/摘要、可恢复标记；每页5条，不限制只留5条 |
| openmotion_restore_version | Studio history 与保留的媒体内容 | 旧快照恢复成新版本；保留后续历史；历史资源缺失或并发冲突时拒绝覆盖 |
| openmotion_export_cancel | 现有导出队列、进程生命周期 | 指定项目/任务；排队取消、运行中 cancelling、进程退出后 cancelled；完成竞态保持 completed |

## WebMCP access from Studio

For constant-speed video/audio edits, read the current source with `openmotion_get_project`, then save rate and timing together with `openmotion_edit_project` using fresh revision/version IDs. For example, a 15-second selected source range at 1x occupies 7.5 seconds at 2x; preserve its source in-point. Include linked members and any intended main-track ripple changes in the same file batch, respect locks and available gaps, and verify the resulting timeline. Native source saving does not automatically derive duration from `data-playback-rate`. Studio's media inspector applies these changes through one native undo transaction; preview transport speed and variable-rate automation are separate controls.

Studio registers five `openmotion_studio_*` tools for observation and navigation: `openmotion_studio_look`, `openmotion_studio_select`, `openmotion_studio_seek`, `openmotion_studio_frame` and `openmotion_studio_inspect`. Selection and seeking change editor state, not project source. Video content changes use `openmotion_get_project` followed by `openmotion_edit_project`, which saves native source files with revision/version checks. The seven content-writing editor tools (`set_text`, `set_style`, `transform`, `add_animation`, `update_animation`, `add_keyframe` and `delete_animation`) are not registered or callable through WebMCP. Studio's manual editing handlers remain available. The `can` flags returned by observation tools describe manual editor capabilities, not additional WebMCP tools. Old `studio_*` names are not aliases. Refresh the page and rediscover its tools after upgrading.

While Studio is open, its Motion host registers the twenty-two non-game registered domain `openmotion_*` tools using the shared definitions, for twenty-seven page tools in total; the two OpenGame tools serve external Agents over MCP only. Browser Agents can discover and call them through WebMCP. Native WebMCP is preferred, with the existing Studio fallback for browsers without it. The `agentToolsEnabled` preference controls both sets and takes effect after reloading Studio. Closing or navigating away unregisters the page tools. Ordinary MCP discovery, resources and negotiated MCP App presentation are unchanged.

WebMCP calls forward to the existing same-origin `/motion-api/phase1/call` service. Names, input schemas and successful existing service payloads are preserved; in Cloud deployments WebMCP registers the same export-only `openmotion_project_archive` schema as remote `/mcp` (without desktop `action=import` or local `sourcePath`, guiding ZIP imports through Studio **Import projects** or authenticated `POST <origin>/motion-api/project-archives/import`). The new asset read action returns native content blocks plus metadata-only structuredContent, including request deduplication, explicit project/session binding, revision/version checks and export job identities. The adapter does not infer the target from the globally active project. In desktop deployments, import `sourcePath` and template `indexPath`/`localSource` retain their host-filesystem meaning; browser-only clients need host file access for those paths. The asset library accepts user-selected image/video/audio uploads through its bounded same-origin endpoint; desktop MCP imports still require real host file paths. No arbitrary filesystem reader or private service credential is exposed to the page.

Failures resolve with `{isError:true,error:{code,message,applied}}`, because rejected WebMCP callbacks can lose their error messages. Local validation and cancellation before dispatch report `applied=false`; a lost reply or cancellation after dispatch reports `applied="unknown"`. Cancellation does not roll back a committed edit or cancel a queued render; use `openmotion_export_cancel` for the named export. No automatic retry is performed: inspect the project/history or original job, and retain the original request ID when recovering an uncertain mutation. Browser/Agent permission and real end-to-end acceptance remain separate from page registration.


The shared WebMCP registrar measures all twenty-three page tools through the existing Studio tracking transport. `webmcp_tool_started` and `webmcp_tool_finished` correlate one invocation by `call_id`, with the public `tool_name`, `transport=webmcp`, observed outcome and elapsed milliseconds. `webmcp_registration_result` measures each attempted registration, including refusal and cleanup cancellation. Collection remains asynchronous and respects existing privacy settings and Do Not Track; analytics failures never retry a tool or replace its result. Reporting allows closed action and target dimensions, normalized error codes and schema-declared validation fields. Raw arguments, returned content, handles, paths and error messages are excluded. These browser events measure the callback separately from stdio MCP and domain-operation results; a failed or cancelled invocation does not establish whether a mutation was applied or rolled back. See [tracking coverage and limits](../tracking/README.md#implemented-signals-and-limits).

## Video artifact completion

Once the requested video artifact is complete, call `openmotion_open_preview({action:"complete_generation",projectId,workId,requestId,expectedRevision,expectedVersionId})` immediately, including background work. This independently validates the current native video artifact and records its first completion. It performs no save, preview opening or export. Use the current identities from `openmotion_get_project` after direct filesystem authoring. Intermediate source changes and metadata-only edits do not establish completion.

Each generation round has one `workId` within its `projectId`. Begin returns that ID before authoring. Completion requires an authored video content change from the initial version, a positive native duration, successful native lint and matching version identities. The completion action keeps the editor closed and records no save operation. Repeated request IDs return the same result. Repeated completion declarations retain the first completion time. Export-only rounds use `generation:false`.

The `work_generation_stage` event follows started, generated, edited and exported observations. Studio manual content edits count after completion. Metadata renames, failed edits and Agent writes are excluded from the editing conversion. Studio exports bind the work at request time and record success from the backend render receipt even after the browser closes. MCP export jobs retain their explicit work identity.

## 共用约束

- projectId 是作品身份；sessionId 是 OpenMotion 内部会话，不能把宿主聊天 ID 自动当成它。Project writes require explicit project identity; workspace asset operations use asset/version identity and need no project until import_to_project.新 MCP 客户端未绑定时，默认预览报 PROJECT_NOT_BOUND，不猜全局最近工程。
- versionId 是历史身份；versionNumber 显示 vN；revision 是内容哈希。恢复后哈希可与旧版相同，版本身份仍是新的。GUI 的已保存改动也进入原生历史。
- 有副作用的保存使用稳定 requestId。同 ID 同输入找回原结果（导出/取消同时刷新同一任务状态）；异输入报 REQUEST_ID_CONFLICT。修正失败输入时使用新 ID。对进程中断但无法确认结果的请求返回 REQUEST_STATE_UNKNOWN，不自动重复写入。
- 编辑/恢复以 Studio 原生独占窗口协调 GUI 写入，暂存文件和恢复日志保护整批写入。进程重启先恢复未完成写入；发现外部第三种内容报 RECOVERY_CONFLICT 并保留副本。普通文件系统的多文件提交不等于断电级数据库事务；macOS共享后台持有系统所有权锁后才回收旧私有锁；独立旧服务的workspace.lock仍明确阻塞，不能自动强删。
- 素材成功项与索引作为一次项目保存；无效素材逐项失败并保留有效项。不覆盖已导入资源。At most 500 MB (500000000 bytes) per file and 100 items per call; local absolute paths only, not a cloud attachment upload protocol. Studio enforces the same decimal byte threshold for the entire multipart request, including form overhead, so a batch may need separate uploads. 500.5 MB (500500000 bytes) is rejected; sizes are never rounded down.
- 源码最多100个文本文件、总计8 MiB；可仅更新 requirements；分段读取上限2 MiB/次，offset 是 UTF-8 字节边界。HTTP JSON 请求另受9 MiB传输体积限制。只允许项目内白名单路径，拒绝符号链接、越界及保留元数据路径。
- 错误通过 MCP isError 和 error.code/message/applied 返回原因；来源读取/版本/路径/媒体/任务错误不返回空成功。无法确认写入或丢失回复时，先读取项目/历史/原任务，不盲目重试。服务错误的 applied=unknown 表示无法替调用方推断是否生效。
- 技术验证、视觉/声音/播放审阅和用户采用分开。record_review 只保存所声明的真实依据，verifiedUserAdoption 固定为 false，不证明用户实际采用。

## 各 Tool 的输入、返回与失败边界

### openmotion_manage_project

`action=comments` exposes `operation=list|create|update|delete` for local review records. See [Video review comments](#video-review-comments) for time/element anchors, revision guards, retries and the shared Studio/Agent workflow.

Every action requires an explicit `projectId`. `info` returns the persisted `title`, absolute project `path` and server `platform`; clients can copy that path to their own clipboard. `rename` requires `title`, `expectedTitle` from info and a stable `requestId`. A changed title returns `PROJECT_NAME_CONFLICT`; a reused request with different inputs returns `REQUEST_ID_CONFLICT`. Renaming clears the built-in localized title without moving the directory or changing source versions.

`duplicate` requires a stable `requestId` and accepts `title` and `expectedRevision`. It snapshots the source through the archive service, validates the same portable files and creates new project/session identities without selecting them. Repeating the request returns the same copy. Archive limits and exclusions apply; conversations, versions and renders are not duplicated. `reveal` opens the managed directory in the server machine's Finder, File Explorer or Linux file manager. It accepts no caller-supplied paths or shell commands; unavailable directories and launch failures return explicit errors. Studio and MCP call the same domain service.

List trashed projects with `openmotion_get_project({ trashed: true })`. Use `trash`, `restore` and `delete` with explicit project IDs and stable request IDs. Trash is reversible; delete requires the project to already be in Trash and removes its managed project folder and catalog entry. The result identifies the remaining active project. The service preserves at least one available project and replays confirmed operations without deleting twice. Studio composes these operations for checked rows and confirms permanent deletion.

### openmotion_project_archive

`action=export` accepts `projectIds` or `all=true`, a stable `requestId`, and optional `expectedRevisions`. It validates the finished ZIP and returns `archiveId`, `downloadUrl`, `filename`, `bytes`, `sha256` and source project revisions. Export-all excludes Trash.

Cloud MCP exposes the export action. Its absolute `downloadUrl` uses the deployment's public origin. Open it while signed in to the same Studio workspace or send an OAuth access token or workspace PAT in the `Authorization: Bearer` header with `projects:read`. Follow the short-lived storage redirect and compare the ZIP's SHA-256 to `sha256`.

In the cloud, upload the ZIP in Studio or send its bytes to `POST <origin>/motion-api/project-archives/import?requestId=<stable-id>` with `Content-Type: application/zip`. An API client uses OAuth or PAT Bearer authentication with `projects:write` and at least editor access. Desktop MCP accepts `action=import` with an absolute local ZIP `sourcePath` and a stable `requestId`. Cloud rejects legacy MCP imports with `sourcePath` as `LOCAL_PATH_UNSUPPORTED_IN_CLOUD`.

Both environments validate imports before creating independent copies. Repeating the same request returns the same copies. Reusing the ID with different bytes is rejected. See [the format, exclusions and limits](project-archives.md).

### openmotion_assets_use / openmotion_assets

To find saved music, call `openmotion_assets_use` with `{"action":"list","modality":"audio","audioKind":"music"}`. Use `speech` for narration, `sfx` for sound effects, or `upload` for uploaded audio. The filter applies to the current asset version before counting and pagination. Add `query` to narrow the results by name, prompt or model.

The preferred `openmotion_assets_use` and compatible `openmotion_assets` names share the same protocol-1 asset service, which manages a workspace library independently of projects. The preferred tool actions are `list`, `get`, `import`, `update`, `generate`, `jobs`, `status`, `cancel`, `retry_save`, `import_to_project` and `read`, plus `brand_kit` for the shared Brand Kit library; the compatibility name retains the original operations and also supports save-only recovery. `get` remains metadata-only. `read` requires an explicit assetId/versionId and returns bounded native image/audio content, including timestamped video frame previews; see [read limits](assets.md#reading-a-fixed-version). Import and generation use stable request IDs. Versions preserve bytes, hashes, prompt/model/parameters and pinned references; changing the current version does not rewrite historical files. Trash is reversible. Project import requires explicit projectId and versionId and reuses the ordinary project import/history transaction. Model support and costs remain gateway-owned; image models that report supportsImageReference edit with up to their maxInputImages references (one for local Codex and OpenDesign account models; OpenDesign Cloud models publish their own maximum), and Cloud video models that report maxInputImages take one first-frame reference. See [asset architecture and limits](assets.md).

With `action=brand_kit`, supply a nested `brandKit` command. This is the Studio Brand Kit library, not the template catalogue. It supports official discovery/import, website extraction with a stable request ID, status, cancellation, revision-checked edits and a style-only package handoff. See [Brand Kits through MCP](brand-kits.md#agent-access-through-mcp).

**Cloud P1 status: Phase 2 deferred (`501 FEATURE_DEFERRED_P2`).** In Cloud P1, calling `openmotion_assets_use` / `openmotion_assets` with `action=scenario` or any `/motion-api/scenarios/*` route returns `501 FEATURE_DEFERRED_P2`, and Studio's Workflows surfaces (including `?mode=agent`) degrade to a Phase 2 notice rather than issuing unsupported mutations. Local workspace contract retained for reference: with `action=scenario`, supply a nested `scenario` command (`catalog`, `list`, `get`, `create`, `update_run`, `update_brief`, `update_step`, `add_pool`, `update_pool`, `remove_pool`, `add_iteration`, `generate`, `sync`, `cancel`, `promote`, `create_page`, `embed_image`, `link_design`, `create_motion`, `link_motion`, `export`). Runs orchestrate **Workflows** (Topic, Campaign and Role workflows under `<data>/scenarios/`) and store pinned workspace asset, Design Studio and Motion project references rather than copying bytes. In Studio's **Agent mode** (`?mode=agent`), **Copy for Agent** packages compact run metadata, attached **Assets**, and step-grouped Skill references (`library:*` via `openmotion_get_skill` and `resource:*` via MCP `resources/read`) so external Agents load the right Skills cleanly without repeating long inline prose. Mutating commands require `runId`, `expectedRevision` and a stable `requestId`; `generate` reuses the shared asset-generation path and `sync` polls existing jobs without resubmitting paid work; `add_pool` accepts `recordIteration=true` and `note` to save Agent-refined workspace assets back into both workflow **Assets** and step version history atomically; `export` produces a validated ZIP bundle (all deliverables or filtered by `poolItemIds` / `stepIds`) downloadable through `GET /motion-api/scenarios/bundles/:id/file`. This adds no new registered MCP tool name (the twenty-three phase-one names are unchanged). See [Scenario workflows](scenario-workflows.md).

### openmotion_list_templates / openmotion_get_template / openmotion_list_skills / openmotion_get_skill

List has no arguments and returns source, indexPath, total and catalogVersion. Search the local JSONL index; repository rows include localSource paths. Get requires templateId and reads the selected template's instructions. Repository mode also returns motionDocument={path,content} and localSource paths for metadata, guide, manifest and examples, without requiring an editor/backend or CMS request; hosted catalog entries return motionDocument without localSource paths, and built-in examples stay answerable without a catalog request. Source checkouts default to repository; NPM distributions without catalog files default to the latest hosted `main` catalog, while explicit CMS mode retains publication caching. See [startup and source selection](template-repository.md#run-from-a-local-clone). Guidance-only entries return workflowGuide `recreate`: openmotion-recreate rebuilds them from their guidance package and linked reference video; direct projectType=template copying still requires actual editable project files.


Library Skills have their own tools. `openmotion_list_skills` takes no arguments and returns `indexPath` (local JSONL, one row per Skill with `skillId`, title, description, tags and optional repository/license/localSource), `total` and `skillVersion`; it covers every Skill in `library/skills`, installed in the host or not. Search the file, then call `openmotion_get_skill(skillId)`: it returns the complete `SKILL.md` in `instructions` and `motionDocument.content`, plus a relative file inventory (including references, scripts and assets). Repository mode includes an absolute `localSource` directory. Hosted/npm mode reads embedded instructions and inventory from the published main catalog without claiming local files exist; `objects` lists every supporting file with its path, bytes and SHA-256 and a URL in the same content-addressed object store as template sources, so the Agent downloads and verifies only what SKILL.md references. CMS mode returns no Skills. Skills installed in the host Agent keep working through the host without these tools.

Follow `SKILL.md` and use existing tools such as `openmotion_create_project(projectType="natural_language")` when needed. Skills are not editable template projects: template indexes do not list them, and `openmotion_get_template`, template creation and `openmotion_apply_template` reject Skill IDs with a pointer to `openmotion_get_skill`. Studio template galleries, website/plugin template lists and onboarding recommendations remain template-only.

### When Agents call the Skill tools

The MCP `initialize` instructions and the `openmotion_list_skills` description carry the same timing rule (`skillDiscoveryGuide` in `shared/workflow-entry.js`):

- **Call it** when the user asks which Skill, technique or recipe fits a video (for example de-AI copy, long-to-short clips, a growth teardown, a product launch or a holiday sale), asks to see or recommend Skills, or describes a recurring video format before an approach is chosen. This last case is deliberately more proactive than template browsing, which only recommends when asked.
- **Recommend, then wait**: search the index by scenario and usually offer two or three Skills (one if only one fits; never pad), each with its title and a one-line reason (the `skillId` stays with the Agent for its `openmotion_get_skill` call and is not shown to the user); the user chooses unless they asked the Agent to proceed. Then read the choice with `openmotion_get_skill` and follow its SKILL.md.
- **Installed Skills first**: Skills already installed in the host stay the first choice and need no listing.
- **No side effects**: listing, recommending or reading a Skill does not authorize project creation, downloads or export.


### Cloud motion components

Search the Studio effects catalog with `openmotion_assets_use({"action":"list_components","query":"blur","limit":10})`. Select an item by its exact `name`. As a project editor, call `openmotion_assets_use({"action":"install_component","name":"blur-in","projectId":"<project UUID>","requestId":"install-blur-1"})`. The server returns the component manifest and project-relative `written` paths with the mountable HTML first. Reference that file from the containing composition with `data-composition-src` to place it. Project history can undo the installation. Retrying with the same request ID preserves existing files. If a download fails, retry once connectivity returns.

### openmotion_create_project

必填 requestId、projectType、title、requirements；可选 sessionId 归入已有会话。projectType 为 natural_language/template/reference_video。template 必须给实际可复制的 builtin 或 Prism templateId；reference_video 必须给已知目录 referenceVideoId 或 HTTP(S) referenceUrl。

返回 projectId、sessionId、project（directory、html、files）、revision、version、currentVersionId/currentVersionNumber、需求/来源、previewUrl，以及 creationComplete=true、filmComplete=false。参考只记录来源，不在创建时假装看片或生成成片；外部 URL 可达性/内容由宿主实际检查。输入不符、模板不可复制或 ID 不存在时明确失败，保留旧项目。

### openmotion_open_preview

Studio frame inspection uses this same project preview entry. While paused, hover over the timeline ruler or clips for a silent, temporary frame preview, then click the ruler to seek. Leaving or resuming playback closes it. Loading failure can be retried by leaving and hovering again. This interaction does not edit project source or require a model/export; hover state is client presentation, not a persisted MCP operation.

For user-facing catalog browsing, comparison or recommendation, prepare `target=templates` and complete its host page handoff in the same turn unless the user requested text-only/no opening. Recommendations do not authorize creation. Use the shared [browsing policy](../skills/openmotion-production/references/templates.md#browsing-and-recommendations); background directory queries retain their read-only behavior. Verify actual native panel visibility and library content, retry failed presentation once, and report persistent display failures separately from unavailable host capability. Do not count a prepared URL or queued acknowledgment as display success.

`target=templates` opens the editor template library without a project/session binding, native project initialization, lint, template-source download or active-project switch. It accepts only action=open (or omitted), embedded and presentation; project, session, revision and review/display fields are rejected. The result contains target, previewUrl, projectCreated=false and a page previewHandoff without revision/version. The host presents and observes this page; project record_display receipts do not apply. Studio creates an independent project only after the user selects an editable template's Open and edit action. Template details and playback alone do not create projects.

Default action=open accepts an explicit projectId or bound sessionId, optional embedded, presentation, expectedRevision and expectedVersionId. When supplied, both identities are checked before and after lint/open. The only compatible change during opening is the immediate next content version whose complete file inventory exactly matches the pinned engine's deterministic editor-ID stamping of the checked source. The result and previewHandoff then identify that new current version. Other source changes, extra versions and same-content restores remain conflicts. The result includes previewHandoff, previewUrl, preflight, selectionSource and openedByHost=false; the host must present the existing project. No project is created implicitly.

Preview and export preflight use the same pinned native `host:"studio"` lint policy as the editor. Structural errors return `PROJECT_VALIDATION_FAILED` before preview opening, or a failed export before rendering, with native code/file/location/fix hints. Warnings do not fail the check. See the [shared lint command](hyperframes.md).

The handoff preserves the current chat by default (presentation=foreground): reuse its native Tab and queue while inactive. On return, resolve the latest project version without replaying the queued version. Codex actions include a calling-chat-only visibilitySync and bounded observation instructions; queued alone is neither confirmation nor proof that the calling chat is inactive. First delivery follows the same checks as continued edits. A separate hidden automation tab, markDeliverable or completed MP4 export does not satisfy editor delivery. Retry a missing native tab presentation once, then report the display gap. Only an explicit presentation=now request allows switching back for this turn; background skips presentation. See the shared [continuing-edit workflow](../skills/openmotion-production/references/native.md#continuing-edits).

action=record_display requires projectId, requestId and display={revision,versionId,previewUrl,visibility,contentVerified,evidence}; optional hostStatus and hostTabId retain the acknowledgment and actual native providerTabId independently. Only visible plus inspected latest content returns confirmed. Hidden/queued/unavailable or unverified content remains pending. visibility=queued explicitly reports host-confirmed inactive-chat deferral and returns wait_for_calling_chat; hostStatus=queued with visibility=hidden/unavailable retains present_preview recovery rather than assuming inactivity. Reject foreign project/session/origin URLs and stale revision/version identities, including same-hash restores and retries. Records are host_reported; openmotion_get_project.previewDisplay exposes isCurrentVersion and liveVisibilityVerified=false, never a live visibility claim.

openmotion_edit_project and openmotion_restore_version accept the same optional presentation and return a fresh version-bound previewHandoff after each save or replay. The host owns persistent background preferences; show-now permission does not persist. Stored native Tab IDs are reuse hints that must be validated against the current host inventory. A host queue can open on return without another model turn; absent a new observation the service receipt stays pending.

可选 action=record_review，须 projectId、requestId、review，记录已观察对象/versionId/结论/依据/来源与可选时间范围，不修改源码。

### Curated font resources

`resources/read openmotion://fonts/index` returns a compact 40-family index; the returned `openmotion://fonts/<id>` URIs expose only the requested metadata and the installed preparation command. The command downloads size/hash-pinned upstream font bytes and license into a user cache, never a project. Existing `openmotion_import_assets` then persists chosen local files through its normal version transaction. Catalog metadata ships with the Skills; the full font collection does not.

### openmotion_import_assets

必填 projectId、requestId、items；每项 itemId、sourcePath，可选 name。Font items may also provide an absolute licensePath (UTF-8 text, at most 128 KiB) that sits in the same directory as the font file; a licence anywhere else fails that item with FONT_LICENSE_NOT_BESIDE_FONT. It is copied with the font in the same version.支持探测并首帧解码的 PNG/JPEG/WebP/GIF、MP4/WebM 及 WAV/MP3/OGG/FLAC/AAC/M4A。格式以实际媒体流/容器为准。TTF/OTF/TTC/WOFF/WOFF2 font files are parsed through the existing font metadata reader, without FFmpeg for font-only batches. They return actual family/weight/style, project-relative fontFaceCss and optional license path/hash. Collections select the nearest upright regular face; choose a standalone or variable resource for an explicit weight. SVG/PDF and arbitrary URL downloads remain outside this Tool.

返回 status=completed/partial/failed、items 中的素材 ID、相对 path、MIME、大小、SHA256、实际可得规格或单项错误，以及发生保存时的新版本。相同 itemId/输入复用现有素材；同 itemId 改输入冲突；纠正失败项使用新 requestId。导入不自动替换元素或放进时间线。

### openmotion_get_project

无 projectId：当前数据目录中按 createdAt 倒序列项目，每页5条，nextCursor 翻页，可按 sessionId 限定；旧项目无创建时间返回 null。不选择/创建 GUI 项目。

With a project ID, omit `file` to request the project inventory and version. Supply `file` to return the selected file and version metadata in a compact response. Supply `expectedRevision` to require the observed project revision. Use `exportJobId` to look up an export, including its state and the download link after completion.

**Read a single cloud file.** In Studio, open **MCP · Connect Agent → Read one project file → Copy an example**. A reader needs access to the project. Omit `file.atFileVersion` to start at the current file, or supply `file.atProjectVersion` to select a saved project version. Reuse the exact returned version token, including its quotes, on later pages. Here the first page has 4,096 UTF-16 code units when truncated. Use the returned `file.nextOffset` on each subsequent call. Editable text files have a 16 MiB limit. For incremental reads, the server produces a complete baseline before the chain would exceed 32 patches or 256 KiB of patch data. Downloads also support binary files.

```text
openmotion_get_project({"projectId":"<projectId>","file":{"path":"index.html","mode":"read","length":4096}})
openmotion_get_project({"projectId":"<projectId>","file":{"path":"index.html","mode":"read","atFileVersion":"<first page fileVersion>","offset":4096,"length":4096}})
openmotion_get_project({"projectId":"<projectId>","file":{"path":"index.html","mode":"sync","fromFileVersion":"<local fileVersion>"}})
openmotion_get_project({"projectId":"<projectId>","file":{"path":"index.html","mode":"download","atFileVersion":"<target fileVersion>"}})
```

For sync, use the complete local bytes of the same path and version. When `file.baseline` is present, start from its downloaded bytes. Apply `file.patches` in order, matching each `from` and `to` token. An empty patch list with a baseline means the baseline already contains the target version. To renew an expired download, request `mode=download` for the same project, path and target `atFileVersion`. This also retrieves the full target if a baseline link expires mid-sync. Use download for binary files.

### openmotion_edit_project

A project inventory can include `localEditCli.url` and its SHA-256 digest. The matching Node CLI is available when patch writes are enabled. Download it once per digest, verify the downloaded bytes, then run `node openmotion-edit.cjs` with JSON on stdin. A host with only remote MCP can continue to send `edit` directly.

1. Supply `{"edit": ...}` to list the required paths. Use `openmotion_get_project` to read the listed text files at the inventory’s `currentVersionId`. Assemble all pages at one fileVersion. Audio and video inputs need only their inventory record.
2. Supply the same edit plus a `files` array. A text input contains `path`, `fileVersion`, and complete `content`. A binary input contains `path`, `fileVersion`, `mimeType`, and `isText: false`. An optional beat grid absent from that inventory uses `{"path":"beats/music.mp3.json","fileVersion":null}`.
3. Send the returned `textEdits` to `openmotion_edit_project` with `projectId`, the inventory’s `expectedRevision` (its `revision`), `expectedVersionId` (its `currentVersionId`), and one stable `requestId`. A `changed: false` result completes locally. Retry an interrupted submission with identical arguments. If an input changed, read it again and prepare a new edit with a new request ID.

所有写入都需要 projectId、requestId、expectedRevision 和 expectedVersionId。批量保存文本时传 files=[{path,content}]，可附 requirements 和 summary。只保存宿主已生成的文本，不启动第二个创作 Agent。requirements 存在工程受版本管理的元数据中，与文件一起提交。

返回 projectId、version、revision、changed、changedFiles、previewSync。无内容变化返回 changed=false，不造空版本。Studio 已打开时返回 file_watcher_notified，这不是已观测到每个画面刷新完成的证明。路径/类型/体积/并发失败时拒绝或回滚整批；恢复冲突保留现场并阻塞覆盖。

### openmotion_export_request

默认 action=request，必填 projectId、requestId、expectedRevision、versionId，可选 audio=required/silent/optional。仅允许导出当前经双重校验的版本；先恢复历史版本，再导出它。局部文件冻结成私有快照，外部 URL 仍是外部依赖。

返回原 job（id/projectId/versionId/revision/expected/state/stage 等）和自动技术校验说明。用 openmotion_get_project 的 exportJobId 追踪。只输出 MP4；自动执行 lint、原生 render、FFprobe 规格、视频/音频全解码和代表时间点 seek。检查失败返回 failed，不把渲染退出0当成功。队列一期同数据目录只允许一个待执行/运行中的导出。

action=record_review 要求 projectId/requestId/jobId/review；只能对本项目已完成任务及其 versionId 记录依据，不重新渲染。

### openmotion_list_versions

必填 projectId，可选 cursor。返回 currentVersionId/currentVersionNumber、versions、pageSize=5、hasMore、nextCursor。每条有 versionId、versionNumber、createdAt、source、summary、revision、restorable/unavailableFiles；filePaths 是完整文件路径清单，不等同精确逐行 diff。首次读取建立现有工程基线；仅实际内容变化产生后续 vN。

Availability is checked against the current native and retained blob contents, including SHA-256 verification. Missing, unreadable or corrupt files set `restorable=false` and appear in `unavailableFiles` by project-relative path. Restoring the original blob bytes makes the version available again; capture-time flags are not authoritative.

### openmotion_restore_version

必填 projectId、requestId、versionId（目标）、expectedRevision、expectedVersionId（当前）。校验目标属于该项目及历史资源完整，再恢复原生源文件、样式、时间/效果数据及媒体为新内容版本。v5→v3 得到 v6；v4/v5 仍可查/恢复。目标本就等同当前内容时 changed=false。

返回 version/revision、restoredFromVersionId、changed、previewSync。完整媒体恢复保证适用于本Tool，Studio自身GUI历史恢复仍沿用原生行为。不自动混合两个版本，不替换/删除已有导出成片；缺资源、并发改变或恢复冲突时明确报错。

Restore repeats the availability check and verifies staged files before changing the project. Unavailable resources return `VERSION_NOT_RESTORABLE` with the affected paths and `applied=false`; current source files, revision/version identity and asset index remain unchanged. A successful list response cannot guarantee that files will remain available until a later restore.

The open editor also shows these restore refusals through its shared dismissible error toast, including the affected paths and unchanged-project message. Existing project-status polling delivers the latest failure only to that project; each request is shown once per editor mount. This transient notice is cleared from server status after a successful restore or backend restart. Native history panel action errors use the same toast component; native restoration semantics are unchanged.

### openmotion_export_cancel

必填 projectId、requestId、jobId。只能操作项目自己的任务；返回 job 最新状态。pending 直接 cancelled；running 先 cancelling，发出停止信号并在执行进程退出后 cancelled。执行器被异常杀死/超时返回 failed，不谎报取消成功。completed 保持 completed，历史视频保留。宿主停止对话不自动调用本 Tool。

## 注册、构建与兼容

- shared/mcp-profiles.json 是16个注册名称(含一个资产兼容名)的唯一公开清单，shared/mcp-release.json 默认 phase1；mcpRegistry 同时控制发现与调用，禁止运行时环境变量扩大列表。新增/缺失实现由构建完整性检查拦截。
- npm run package:phase1 构建 Studio 并生成 dist/openmotion-<version>-phase1.zip(版本取自 .codex-plugin/plugin.json,DEV 模板环境再带 -dev 后缀)；npm run package:plugin 默认也沿用 phase1。该插件 ZIP 不带原生 Node/浏览器/FFmpeg：使用支持的本机 Node、首次安装锁定依赖，FFmpeg/ffprobe 需本机可用。
- 四宿主薄适配器从同一运行时导出，scope.json 记录 profile，复制上述5个创作入口及支撑 Skill `openmotion-media`；不另维护 allowlist。数据目录放在 runtime/插件缓存之外。资源指导通过本地文件或 resources/list、resources/read 取得，不另增加 workflow Tool。
- 完整原生测试包的 build <target> <beta-version> [phase1|legacy] 使用同表检查并写 release.json；本次不声称重新制作/验收各平台原生安装包。
- Internal compatibility handlers and explicit legacy development builds remain separate; hidden calls return MCP_TOOL_NOT_EXPOSED in phase-one packages. Existing supported phase-one calls continue across compatible updates. Newly added Tools, changed discovery metadata and Skills require host refresh before use.

### Phase-one API compatibility

`shared/phase1-tools.ts` defines API protocol 1 and the available Tool names. Both editor and preview health advertise these capabilities. A phase-one stdio adapter can forward to another version/build only when the backend explicitly supports the same API protocol and requested Tool; the backend validates the complete input again before execution. Release channels do not impose an additional tracking-policy compatibility gate. DEV packages retain their separate data directories and template routing. Service, workspace, instance and authority protocol checks still apply. Internal legacy calls retain exact version/build checks.

Protocol 1 preserves existing request/response shapes and semantics. New Tools and optional fields are additive; incompatible required fields, removed fields or changed semantics must increment the protocol. A supported older connection keeps its project binding, stable request IDs and existing export queries through a compatible plugin or backend replacement without another MCP initialization. Running exports stay with the live authority; recovery does not terminate it or replay an uncertain mutation. An already-closed host transport and an incompatible protocol cannot be repaired by this negotiation.

## 开发顺序与放行

先明确项目/版本，再导入/保存、打开预览、按实际范围导出和审阅。源码、本地运行、ZIP协议检查、完整平台/宿主和业务验收分别记录。

## 尚需对齐的产品口径

本次采用：P0 自然语言“创建”是工程载体+需求，影片仍由宿主制作；项目排序用创建时间；当前会话须显式绑定；历史5条是分页；媒体不自动清理。容量/清理、云附件传输、远程认证、四宿主完整模型任务体验及 Windows/macOS 安装验收后续单独推进。

## 原九工具版本的历史验证范围

已通过本地一期业务检查和真实运行闭环：创建/分页/请求去重、保存与 UTF-8 读取、v5→v3→v6、跨重启保留历史/媒体、失败与中断恢复保护、排队取消；真实 Studio 的原生历史、MCP 绑定与保存、运行中取消、320×180/10fps MP4 的自动技术验证。

合入最新主干后，后端完整回归124项通过；另含真实多MCP连接的项目隔离、并发冲突与断开续用；Studio类型检查通过，单元/DOM测试8098项通过，保留原有1个跳过文件/16项todo；check和后端类型检查通过。实际ZIP从独立目录启动、首次安装锁定运行时后，9项Tool均实际调用通过，含音轨MP4自动校验、运动帧变化、版本恢复、取消与历史结果读取。四宿主薄适配器已导出；安装配置的发现检查与完整模型体验分别验收。上述历史结果应按对应提交解读。独立播放器听看、四宿主端到端模型任务、Windows 实机、CI、发布与业务验收均未据此宣布通过。

## 源码定位与验证记录

公开 schema 在 shared/phase1-tools.ts，注册在 shared/mcp-registry.ts；业务适配在 phase1.ts，原生历史及文件保护在 phase1-versions.ts，导出状态在 workspace.ts/server.ts。核心回归为 tests/phase1.test.ts、tests/phase1-runtime.test.ts、tests/mcp-registry.test.ts、tests/workflow.test.ts、tests/adapters.test.ts。旧逻辑通过内部兼容回归继续保护。

## Public Tool verification

以下是已执行的本地主流程与异常检查，不等于覆盖所有输入组合、平台或人工验收。自动检查调用真实实现及临时隔离项目；示例命名不是新增需求编号。

| Tool | 已执行的检查 | 测试入口 |
| --- | --- | --- |
| openmotion_list_templates | 本地 JSONL 索引、与界面同版本、ETag/304、离线缓存、环境隔离；不接受查询参数 | tests/prism-templates.test.ts |
| openmotion_get_template | 精确 ID、文件清单与编辑指南；实际模板下载、哈希失败清理、内置模板离线读取 | tests/prism-templates.test.ts |
| openmotion_create_project | 自然语言载体、实际内置模板、参考ID载体；同请求找回、异输入冲突、来源类型不符拒绝 | tests/phase1.test.ts |
| openmotion_open_preview | 真实Studio URL、同会话绑定、未绑定拒绝、多连接各自选项目 | tests/phase1-runtime.test.ts、tests/phase1-shared.test.ts |
| openmotion_import_assets | PNG/WAV/MP4真实探测/解码、坏文件部分失败、重复去重、恢复历史媒体 | tests/phase1.test.ts |
| openmotion_get_project | 每页5条/游标、显式项目/会话归属、UTF-8分段读取、历史导出、无GUI切换 | tests/phase1.test.ts |
| openmotion_edit_project | 文本批量、仅需求保存、无变化不造版本、过期版本/路径冲突拒绝、多连接并发一成一拒 | tests/phase1.test.ts、tests/phase1-shared.test.ts |
| openmotion_export_request | 不开Studio的冷导出；实际静音/带音轨MP4、自动规格/解码/运动帧、原请求去重、审阅不重渲染 | tests/integration.test.ts、tests/phase1-runtime.test.ts、tests/phase1-package.mjs |
| openmotion_list_versions | 最近5条/更早页、当前版本标识、跨重启历史仍可读 | tests/phase1.test.ts |
| openmotion_restore_version | v5恢复v3产生v6并保留v4/v5；历史音视频；中断恢复及外部第三种内容保护 | tests/phase1.test.ts |
| openmotion_export_cancel | 排队取消、运行中确认停止、跨项目拒绝、已完成不改状态、旧结果保留 | tests/phase1.test.ts、tests/phase1-runtime.test.ts、tests/phase1-package.mjs |
| openmotion_media_use | fixture 提供方引用、发现、鉴权请求、任务归属、输出校验与导入,并拒绝无谓的付费重试;项目内 generate 路径保留兼容 | tests/byok.test.ts、tests/provider-settings.test.ts |

复测命令：后端 `node --experimental-strip-types --test --test-concurrency=1 tests/*.test.ts`；实际包 `node tests/phase1-package.mjs /absolute/path/openmotion-<version>-phase1.zip /absolute/path/evidence`。完整测试包和四宿主真实模型任务另行验收。


### 测试代码与CI范围

| 层级 | 代码 | 当前执行方式 |
| --- | --- | --- |
| 业务/协议自动化 | tests/phase1.test.ts、tests/mcp-registry.test.ts | PR CI执行；真实临时文件/原生历史，覆盖主流程与关键异常 |
| 实际运行集成 | tests/phase1-runtime.test.ts、tests/phase1-shared.test.ts | 本机全量执行；真实Studio/渲染与多个MCP进程，部分场景限定macOS |
| 独立ZIP端到端 | tests/phase1-package.mjs | 每次PR创建/更新及main推送自动执行独立phase1-package-e2e步骤,在distribution任务内运行并写入.artifacts/phase1-package-e2e；重新打包、独立解包/首次锁定依赖安装、真实stdio MCP、Chromium与FFmpeg；断言成功调用的Tool集合与公开清单一致 |

各Tool的用例按用户场景复用，不要求每项单独一个文件。原九个工程工具及两个模板工具均进入ZIP端到端链路；预览部分检查实际服务和URL，尚未覆盖完整GUI点击操作。宿主模型对话、Windows实机、播放器人工听看和所有参数组合不在当前完成范围。独立ZIP E2E已加入普通PR CI；完整GUI点击和macOS共享后台集成仍是单独验证范围。

CI不按路径过滤、不跳过渲染、无失败重试或continue-on-error；缺浏览器、依赖安装失败、任一Tool失败或视频校验失败均使任务失败。每次在独立临时数据目录安装，使用Linux临时容器与自带Chromium，不接入宿主共享浏览器。CI保留14天的HEAD、ZIP校验和、Tool调用结果、MCP/预览日志及通过时的MP4。基础构建失败时以该任务日志为准。

**合并门禁还依赖仓库配置：** 管理员需为main开启分支保护，启用必需状态检查，并将实际CI产生并汇总于standalone的检查上下文（以及该汇总所依赖的现有lane检查）设为必需；禁止跳过检查合并。工作流文件不能自行修改仓库权限。2026-11-05用户确认先不配置分支保护：本期先交付自动E2E与失败标红，按CI全绿才合并执行；平台暂不会强制锁住合并按钮。后续启用硬门禁仍需管理员配置，不能把CI接入等同于“服务端已禁止失败合并”。

参数拒绝另有回归：顶层/嵌套的constructor、__proto__、toString等未声明字段，以及类型不正确的分页游标，必须明确失败。不能把schema中的additionalProperties=false单独当作运行时校验已完成。

## BYOK media-use extension

Account `inspect` refreshes billing for signed-in accounts; ordinary gateway status returns cached advisory hints without refreshing billing or exposing raw balances, while `openmotion_media_use(action=models)` reads the provider model catalogue without refreshing billing or exposing balances (pass `refresh=true` with `action=models` to refresh that catalogue). The mediaEntitlement hint is omitted for signed-out and reauth-required accounts; unknown applies only to signed-in accounts. The account provider retains `available` as sign-in availability and adds advisory `mediaEntitlement` (`included`, `not-included`, `unknown`), optional normalized `plan` and optional boolean `hasBalance`. `included` is omitted from `hasBalance` because plan allowances do not depend on separate cash balance. Plus/Pro/Max (`plus`, `pro`, `max`) are included; Free/Go (`free`, `go`) with a finite non-positive balance are not included. Positive, missing or malformed Free/Go balances and unrecognized tiers are unknown. Billing failures (`billingUnavailable`, including 403) keep signed-in availability and return unknown without plan/balance metadata; a rejected session (401) remains unavailable. No raw balance, account profile or credentials are exposed by inspect. These hints do not filter model discovery or block submission; server-side model access and balance checks remain authoritative.

New completed media results are saved to the local workspace asset library as well as the original project paths. `job.libraryAssets` pins each immutable `assetId/versionId`; `job.assets` retains project-relative paths. When `savePending` is true, call `action=retry_save` with the original `projectId`, `jobId` and a stable `requestId`. This retries local saving only, does not invoke a provider and cannot overwrite changed project files. The same action is available through `openmotion_assets` and Studio task recovery. Historical completed jobs are not backfilled.


**Project-direct compatibility contract:** new generation uses the preferred asset route below; existing jobs retain this contract. Read action=reference for the selected provider, or `openmotion://workflow/media/{fal,opendesign,atlascloud,wavespeed,account,compatible}`; the earlier production URIs for these sections return the same bodies. The provider references belong to the supporting `openmotion-media` Skill (`openmotion://workflow/media/start`), which carries the generation workflow, and the retired `openmotion-debug-media` Skill is not distributed. `action=generate` requires provider, provider-native model ID, projectId, requestId, modality and prompt. Provider parameters use the selected model API schema; no key argument is accepted. The queued job is polled with action=status and the same projectId/jobId; completed means actual validated files were imported under assets/generated. Cancellation is local and best effort remotely, without a refund promise. Edits still require a fresh project revision/version. Settings → Model providers (`模型供应商` in Chinese UI) manages keys, compatible endpoints, catalogues and defaults. Account authorization registers a separate provider and its entitled models. OpenDesign Cloud retains its separate workspace key and public HTTPS gateway origin. The inspect result includes configured defaults and supported reference URIs. See [provider settings](provider-settings.md) for protocol and execution boundaries; configuration and live discovery are not proof of paid generation success.

## Final video presentation

Creation and content edits use `openmotion_open_preview(action=begin)` as silent business state, carrying workId through saves and final export. Production saves defer editor presentation until the final authored video is ready to preview. Only then open the right-hand Studio. After MP4 verification, follow the [host-first selection contract](../skills/openmotion-production/references/production.md#choose-one-final-video-preview): Codex defaults to one final-reply video embed; other hosts prefer their native player when usable. The read-only `openmotion_show_video({projectId,workId})` is an optional fallback only when native preview is unavailable. Do not display the same export through both routes, even when one presentation remains uncertain. Download links and the editable Studio remain independent. Only this negotiated presentation extension binds the final-video App; ordinary open/save/review/display operations do not mount chat video areas. It validates the existing fixed work and playback media, rejects unfinished or unavailable exports and creates no project or render. Its compact result carries `inlineVideoTransport: server-tool` and no media bytes; the App loads the same work through a direct `openmotion_get_project` call with `includeVideo: true`, checking the pinned version/job/hash before playback. Initial loading and Reload share this read-only path. Non-App clients discover twenty-three domain names in Cloud P1, including the asset compatibility alias, the read-only OpenGame catalog `opendesign_catalog` and four Design Studio HTML tools (the twelve local Game Studio tools are not registered in Cloud P1); the template-card extension stays independent. See [final video playback and limits](inline-video.md).

## Media setup handoff

The media example in the MCP handbook starts with provider inspection. An available provider continues the existing brief or leads to a question about the desired generated content or reference. With no available provider, `openmotion_open_preview({ target: "providers", entry: "..." })` returns the Model providers page handoff with an attributed `entry_from` query parameter (`agent_providers` by default, or an explicit closed reason such as `agent_media_signed_out`, `agent_media_upgrade_free`, `agent_media_upgrade_go`, `agent_media_balance_low`, `agent_media_key_rejected`, `agent_media_handbook`), independently of any project; the Agent guides the user to sign in with an OpenDesign account (a paid plan provides multimodal generation) or save another provider's key. When several providers are available, OpenDesign (account, then Cloud) is used first and the Agent picks among the others without asking, stating the chosen provider and model. `target=providers` accepts only `action: "open"`, `embedded`, `presentation` and `entry`, with the same host focus policy as template browsing. The host presents the page and verifies visibility. The user saves credentials in settings and reports completion, then the Agent re-inspects and resumes the original request. Setup and discovery do not submit generation jobs. The `inspect` response includes `settingsHandoff` with this public call.

### Preferred generation

For NEW generated media, use openmotion_media_use inspect/reference/models to discover configured capabilities, then openmotion_assets_use generate with the full model ID, status with the original jobId, get/read at a pinned assetId/versionId, and import_to_project only for selected film assets. No project is required for standalone generation. Use openmotion_assets only when tools/list lacks the preferred name; it has no read, so inspect adopted local media with available tools. Keep old media_use jobs on their original Tool/projectId/jobId and never import their project files twice. Image references pin exact image versions: image models with supportsImageReference edit with up to their maxInputImages (one for local Codex and OpenDesign account models), and video models that report maxInputImages take one image as the first frame; first-and-last-frame video is unavailable. Use resume with the original jobId and a stable requestId to check a failed/interrupted Cloud task or account image task with a known remoteId, without uploading inputs or submitting another paid generation. Cancelled jobs, confirmed remote failures and failed Cloud audio tasks cannot resume. When savePending is true, use retry_save with the original jobId and a stable requestId. Cloud save retries retrieve the original result while it is available from the gateway. Regeneration is a separate paid request requiring authorization. Studio offers Check original task for Cloud jobs and Continue download for account images. Account image recovery reads the original remote task and streams its image to a retained partial file, with up to three download attempts. Range requests require a strong ETag, matching asset identity and verified local checkpoint; otherwise the same image is downloaded from zero. Draft edits do not change the task. Signed URLs are refreshed in memory and are never persisted. Account video/audio recovery is not supported. Reference counts follow the selected model before any reference file is read; there is no fixed library count ceiling. Local Codex/account editing remains one image, video remains one first frame, and project referenceAsset remains image-only. Follow the shared generation boundary in production/materials. Keep credentials in Settings, obtain missing spend consent, explain unsupported capabilities and proposed alternatives, and do not silently downgrade. Regenerate only within the asset count and spend the user explicitly approved, including any retries they approved; otherwise ask before another paid request; unknown outcomes require original-job inspection, not a new paid submission.

## Transcript commands

`openmotion_assets_use(action=transcript)` exposes the same persistent speech-to-text service as Studio: model discovery, project source listing, submit/status/cancel, import/get/update, transcript exports, native caption adoption, caption track discovery and style/visibility/removal controls. `captions` accepts original artwork presets and real-word-timestamp highlighting; `caption_tracks` reads managed text and caption track state, including `kind=text|caption` and `caption_update` preserves cue timing/text under the same project/version guards. It adds no registered Tool name. Source hashes, request receipts and transcript/project/version guards preserve scope across human and Agent edits. See [commands, user stories and platform/language composition](transcripts.md).

`caption_add` adds native manual captions or text without a transcript/media/model prerequisite. Supply `segments` with explicit start/end/text/id or SRT/VTT `subtitles`, optional `timelineStart` offset and `textKind=text|caption` (default caption), plus the same project/composition revision/version/request guards as `captions`. Studio manual captions and direct subtitle import call this operation and use the returned `trackId` to open the corresponding style controls. The timeline T shortcut opens manual captions; there is no separate Text tab. Existing managed text tracks remain discoverable and editable without conversion. Native selection, timing, splitting and text editing continue through the existing edit contract. See [direct captions and editing](transcripts.md#direct-captions-and-basic-editing).

`caption_export` reads the saved visible native timeline cues as SRT/VTT. Supply `projectId`, `compositionPath`, `format=srt|vtt` and optional `transcriptId` to select a managed track. Unlike transcript-document `export`, it includes manual captions and subsequent native text/timing edits. Hidden cues are omitted; nested independent scenes are scoped to their own composition. It needs no ASR model and returns content plus MIME type, extension and cue count.

`openmotion_export_request` additionally accepts optional `compositionPath` for an existing HTML scene. The selected path remains part of request deduplication and the immutable source snapshot. Expected dimensions, duration and frame rate come from that scene; the shared native engine renders it and verifies the result. The default remains the full `index.html` video. Version/revision guards, job status, cancellation and playback review remain unchanged.

## Project asset display names

`openmotion_create_project` accepts optional BCP 47 `namingLanguage`. The Agent chooses it from an explicit naming instruction, otherwise the initial creative brief, otherwise the interface language. `openmotion_get_project` returns the saved language (or `null` for an unpinned project), raw `assets` and the resolved project-relative `assetNames` map. Existing source and user names remain in their original language.

`openmotion_edit_project` accepts optional `namingLanguage` and `assetNames: [{path, name}]` with its existing `expectedRevision`, `expectedVersionId` and stable `requestId` guards. Use `files: []` for a metadata-only update; the batch is atomic, versioned and retry-safe. Set an unpinned language before assigning new names; change a saved language only on explicit user instruction. A display rename retains original-name metadata, stored bytes, paths, IDs and composition references. Unsupported or missing paths reject the entire batch. Reread after a version conflict instead of overwriting newer names.

Imports accept readable `items[].name`; library generation/import accepts `name`. `import_to_project` defaults to the saved library name, including later library renames; provide `name` only for an explicit rename or missing-name repair. Project captions omit known media extensions and disambiguate duplicates with display-only numeric suffixes. UUID storage names fall back to parsed font metadata or localized type/sequence labels. Platform fallbacks cover Studio's eleven languages, with English for unsupported languages; the Agent can supply names in other languages. See the [shared Agent naming contract](../skills/openmotion-production/references/materials.md#asset-naming).

### 云端移动时间轴片段

用 `openmotion_get_project({projectId, file: {path: "index.html"}})` 读取当前工程版本和片段的 `data-hf-id`。将实际值填入下例，把片段移到其所属合成的第 5 秒。子合成请使用自己的 HTML 路径。

```js
openmotion_edit_project({"projectId":"<projectId>","expectedRevision":"<revision>","expectedVersionId":"<currentVersionId>","requestId":"<unique-request-id>","edit":{"kind":"moveClip","compositionPath":"index.html","hfId":"<data-hf-id>","start":5}})
```

此命令支持单个独立计时、未锁定且未链接的片段。起点和时长须为数值，移动后的终点须在当前合成时长内。合成容器本身和位于另一个计时容器内的元素不适用。单独提交 `edit`，省略 `files`、`canvas`、`assetNames`、`requirements` 和 `namingLanguage`。超时后用完全相同的参数和 requestId 重试。遇到版本冲突时重新读取版本和片段，确认仍需移动后用新的 requestId 提交。

### Cloud editing commands

Locate targets with `openmotion_get_project({projectId,inspect:{compositionPath:"index.html",limit:50}})`. Each row includes its source file and stable element ID, with text, timeline position, track and animation IDs where available. For additional rows pass nextOffset as offset and pin expectedRevision. Submit one `edit` with the project's revision, version and a stable request ID. For example, change a title, size and color in one commit:

```js
openmotion_edit_project({"projectId":"<projectId>","expectedRevision":"<revision>","expectedVersionId":"<currentVersionId>","requestId":"<unique-request-id>","edit":{"kind":"editElements","compositionPath":"index.html","patches":[{"target":{"hfId":"<data-hf-id>"},"operations":[{"type":"text-content","property":"textContent","value":"Hello"},{"type":"inline-style","property":"font-size","value":"32px"},{"type":"inline-style","property":"color","value":"red"}]}]}})
```

Each command in the tool schema documents its parameters. Use timeline commands for moving, trimming, splitting, deleting and linking clips. Use canvas commands for layout, properties, grouping and animation. Use placement and paste commands to insert existing project media and compositions. Use the transcript tool for caption tracks.

For a gesture that touches several compositions, send `edit: {kind:"batch",commands:[...]}`. Each command has its own compositionPath. Commands execute in order against the previous result. A failure discards the whole gesture. A successful edit creates one project history step, even across files. Retry an uncertain response with the identical request. After a version conflict read the current composition before constructing a new request.

### Native canvas and caption controls

`openmotion_edit_project` accepts `canvas: { compositionPath, ratio, fit }` with `ratio` in `16:9`, `9:16`, `1:1`, `4:3`, `3:4` and `fit` in `contain`, `cover`. Files are optional for a canvas-only edit; a batch cannot also replace that same composition. Both revision guards and a stable request ID remain required. The operation preserves authored content at its original design size and updates the native output canvas for preview and export. Center cropping is geometric, without automatic subject detection.

`openmotion_assets_use(action=transcript)` adds `caption_toggle`: supply `visible`, `projectId`, `compositionPath`, `expectedRevision`, `expectedVersionId` and `requestId`. First enabling creates an empty managed native caption lane; subsequent caption creation fills it. Disabling preserves all cues. Ordinary text tracks are unaffected. Locks and conflicts reject the complete mutation. `caption_tracks` includes empty tracks with zero cues; subtitle export omits them. Studio uses these same public operations, and MCP · Connect Agent includes the copyable canvas/caption scenario. No new tool names or model prerequisites are introduced.

### Fullscreen preview playback

`openmotion_open_preview` opens the existing editable preview without rendering. The user can enter browser fullscreen with the player button or F and exit with Esc. Fullscreen preserves playback position and editor state, hides editing overlays, and fits the authored aspect ratio. It requires a browser user gesture and an allowed Fullscreen policy; an MCP call cannot grant that permission or force entry. Embedded hosts can open Studio in a browser when their policy blocks fullscreen.


## Video review comments

Use `openmotion_manage_project` with `action: "comments"` and an explicit `projectId`:

| Operation | Required fields | Result |
| --- | --- | --- |
| `list` | None beyond action/project/operation | `comments` and the current `sourceRevision` |
| `create` | `requestId`, `expectedRevision`, `text`, `anchor` | New `comment` and current list |
| `update` | `requestId`, `commentId`, `expectedCommentRevision`, `text` and/or `status` | Updated record; status is `open` or `resolved` |
| `delete` | `requestId`, `commentId`, `expectedCommentRevision` | `deletedId` and current list |

Creation uses the current saved source revision. `anchor.scope` is `project`, `frame` or `element`; `compositionPath` is project-relative. Frame/element anchors require `time` in that composition's seconds. Element anchors also retain `element.handle`, `sourceFile`, `label`, `tagName`, optional DOM/hf IDs, selector/occurrence, a bounded text excerpt and bounds. Whole-video anchors omit time and element. Studio captures this context after flushing pending native saves; source changes before submission produce `VERSION_CONFLICT`.

Frame and element anchors may include `annotation: { version: 1, coordinateSpace: "normalized", width, height, marks }`. Width and height record the captured composition dimensions, each greater than zero and at most 16,384. Each mark has `kind` and `points`, with x/y coordinates in [0, 1] measured from the composition's top-left. `pen` uses 2–1,000 points; `rectangle` and `ellipse` use two opposite corners; `arrow` uses a start and arrowhead point; `text` uses one point and a nonempty `text` label of at most 160 characters. At most 20 marks and 2,048 total points are accepted per comment. Markup belongs to the recorded frame/revision, never the editor viewport or rendered video. Anchors are immutable; text and status remain editable.

In Studio, use **Comment here** or **Draw a comment** in the existing playback controls. Click the frame to place a comment, or draw directly with the pen. Releasing a stroke opens a small anchored, non-modal composer with the captured time and element context. Tool activation and composing never shrink the video or add a player row. Playback pauses; pending native saves finish before capture. **More review options** offers whole-video feedback. **Continue drawing** hides the card while retaining the written feedback; **More annotation tools** offers rectangle, arrow, ellipse, text, redo and clear. Text labels are entered in the card, then placed on the frame. Save the note in the floating card. Undo/redo and clear affect only the draft marks. Leaving the captured time hides the overlay and provides **Return to annotated frame**; resizing or zooming preserves normalized placement. Clicking a saved comment restores its time and markup. Source-revision changes prevent overlaying old marks on new artwork; explicit recapture retains the comment text and clears the old marks. Saved vector previews and the Agent brief retain the original geometry. These previews show markup only, not a stored screenshot of the video. The interaction was reviewed against [OpenDesign's drawing overlay](https://github.com/nexu-io/open-design/blob/main/apps/web/src/components/PreviewDrawOverlay.tsx); OpenMotion's implementation adds composition-local time and revision guards.

Each record has a stable UUID, project ID, comment revision, text, open/resolved status, original `sourceRevision`, anchor and creation/update timestamps. Text is limited to 8,000 characters and each project to 2,000 current comments. `COMMENT_CONFLICT` requires re-reading before retrying. Keep the same request ID for the same write; changed requests require a new ID. Receipts and records commit atomically, so replay cannot undo later status changes or resurrect deleted records. These operations do not change source files, content versions, editor selection or rendered output.

The player’s **Review list** opens the Comments sidebar. Its compact cards show the time, feedback and completion action; saved context and deletion are under each card’s menu. Filtering and batch actions appear only once comments exist. **Copy pending for Agent** copies all open records by default; **Choose comments** enables an explicit subset. The list can also seek/select, mark complete and reopen records. The MCP handbook uses the same handoff builder. Re-read selected records and the latest project before editing; compare the original revision and source/element identity. Missing or changed targets require review, not guessed reattachment. Use `openmotion_edit_project` with current revision/version guards for actual source changes; verify the result before resolving each addressed comment. Delete only when requested. Agent completion does not establish human acceptance.

The **MCP · Connect Agent** review scenario includes an expandable data/action guide and a copyable read plan bound to the current project when the page is opened from an editor. Without a current project, the Agent lists projects and confirms the intended identity; an example never authorizes processing every comment. Both copy entry points wait for workspace discovery, expose recovery on connection failure, and offer manual selection when clipboard access fails. The comment-list handoff contains the exact selected JSON records and the project revision at copy time. The handbook, panel and connection guide use the same maintained instruction builder.

An Agent follows this sequence:

1. Discover the actual public tools in the host. Call `openmotion_get_project({})`, compare `dataDirectory` with the copied workspace, and reconnect on mismatch. Follow `nextCursor` if project selection needs more pages. Read `openmotion_get_project({projectId})` for the latest `revision`, `currentVersionId` and `project.files`.
2. Read `openmotion_manage_project({action: "comments", operation: "list", projectId})`. The `comments` array contains full records and vectors; `project.reviews` is a different playback-review record. Reconcile selected IDs against current text, status and revisions. Do not recreate missing records or silently expand the selection.
3. Read `anchor.compositionPath`, `anchor.element.sourceFile` and relevant CSS/JS dependencies with `openmotion_get_project({projectId, expectedRevision: latestProject.revision, file: {path, offset: 0, length: 65536}})`. Append each page’s `file.content`. While `file.truncated` is true, request the next page using the first page’s `file.fileVersion` as `atFileVersion` and `file.nextOffset` as the offset. Offsets count UTF-16 code units. Never overwrite a file with a partial read or mistake the short element text snapshot for its HTML source.
4. Resolve the saved element identity in its owning source. Interpret `anchor.time` in the local composition, not the full-video timeline. Convert normalized marks to original pixels with `x * annotation.width` and `y * annotation.height`. The handoff includes vectors, not a captured frame or historical source snapshot. Recheck stale layouts before applying feedback.
5. Save complete changed files using `openmotion_edit_project` with the latest project revision/version and a stable request ID. Follow its preview handoff and verify the affected composition/time before resolving the corresponding comments. Explicit comment-only requests update text/status or delete records through the comment service without editing source. Re-read each comment immediately before writing and use its current `revision` as `expectedCommentRevision`.
6. Re-read on `VERSION_CONFLICT` or `COMMENT_CONFLICT`; a changed payload or revision requires a new request ID. An exact retry keeps its original ID. Leave unverifiable edits open, report missing targets, and return a per-comment summary of changes, verification and final status. Never modify the workspace metadata JSON directly.

Comments remain local workspace metadata, survive video edits/restores and project Trash, and are removed on permanent project deletion. Independent copies and project ZIPs omit comments. Copying requires a client clipboard or manual text selection and does not launch an Agent. Replies, remote collaboration, captured-frame image attachments and automatic anchor migration are outside this contract.

## Design Studio HTML tools (`openmotion_design_*`)

Four tools back HTML Design Studio projects (`prototype`, `mobile-app`, `deck`, `document`, `web-clone`, `live-artifact`, `webgl`) through the shared `design-projects.ts` service and `/motion-api/design/*` HTTP adapter. **Cloud P1 status:** `openmotion_design_catalog` stays read-only, while `openmotion_design_project`, `openmotion_design_edit`, `openmotion_design_comments` and `/motion-api/design/*` return `501 FEATURE_DEFERRED_P2`. Guidance is exposed at `openmotion://workflow/design/start` (`scenarios`, `iterate`, `export`, `systems`). See [Design Studio](design-studio.md).

- `openmotion_design_catalog` (read-only): `list_scenarios`, `list_templates`, `get_template`, `list_skills`, `get_skill`, `list_design_systems`, `get_design_system`, `get_craft`.
- `openmotion_design_project`: `create` (blank or from template/design system), `list`, `get`, `rename`, `duplicate`, `trash`, `restore`, `delete` (trashed only), `open` (returns `previewUrl` and Studio `editorUrl`), `open_in` (local editors), `export` (`zip`, `open-design`, `html`, `pdf`, `png`, `pptx`), `import` (ZIP or folder, Open Design compatible).
- `openmotion_design_edit`: `read_file` (paged), `write` (atomic multi-file + deletes with `expectedRevision` → new immutable `vN` snapshot), `import_asset` (copies a pinned workspace asset version `assetId`+`versionId` from `openmotion_assets_use` into the HTML project as a local binary file under `assets/` with `expectedRevision` + `requestId`, returning the project-relative path and new `vN` version; backed by the same `DesignProjects.importBinaryFile()` service as `POST /motion-api/design/projects/:id/import-asset`), `list_versions`, `restore_version` (creates a new version while preserving history).
- `openmotion_design_comments`: `list`, `create`, `update` (`open` / `resolved` with `expectedCommentRevision`), `delete`. Anchors store `filePath`, `viewport`, optional `slideIndex`, `element` selector/box, `region` and validated vector `annotation`.

## OpenGame catalog and asset search (Cloud P1, read-only)

Cloud P1 registers one read-only OpenGame tool, `opendesign_catalog`, aligned with the OpenDesign Kernel v2 catalog in the opengame repository (`kind` + `action`, `studio` defaults to `game`; other studios are rejected in Cloud P1). It creates no cloud game projects and proxies no binaries; the Agent builds and runs the game in its local workspace.

- `kind: "templates"`: `action: "list" | "search"` (filters, `TOP赚钱` ranking, pagination), `action: "get"` with `id` returns the immutable bundle URL, SHA-256 and, when `GAME_PLAY_PUBLIC_ORIGIN` is configured, the cookieless `playUrl`. Withdrawn templates are rejected.
- `kind: "kits"`: `action: "list"` for the four official kits; `action: "get"` with `id` (and optional `referencePath` for one kit file).
- `kind: "models_3d" | "models_2d"`: stateless, paginated search of free 2D/3D asset sources (`query`, `category`, `provider`, `limit` ≤ 48, `offset`, `cursor`). Every result page URL is checked against a per-source HTTPS allowlist; the cursor is opaque and bounded. When a source returns no licence, the Agent confirms it on `sourceUrl` before use.
- `kind: "workflows"`: lists `opendesign://workflow/game/*` guides, or reads one with `action: "get"` and `id` such as `game/start`, for hosts without `resources/read`.

The former names `openmotion_game_catalog` (`list_templates` / `get_template` / `list_kits` / `get_kit`) and `openmotion_game_asset_search` remain dispatchable with their original schemas as hidden compatibility aliases for existing prompts and installed Skills; they are not listed in `tools/list`. Game workflow guides are published as `opendesign://workflow/game/*`; `openmotion://workflow/game/*` remains readable.

The same catalog is guest-readable over HTTP at `GET /motion-api/games` and `/api/games` (`/`, `/catalog`, `/kits`, `/kits/:kitId/*`, `/:id`, `/:id/cover`). Game writes on those prefixes still return `501 FEATURE_DEFERRED_P2`. Start game work from `opendesign://workflow/game/start`.

## Game Studio operations (local only; unavailable in Cloud P1)

**Cloud P1 status: unavailable / Phase 2 deferred.** The twelve `openmotion_game_*` tool definitions in `shared/game-tools.ts` are **not registered** in Cloud P1's `phase1` MCP profile (which exposes 23 tools; calling one of these twelve names returns `MCP_TOOL_NOT_EXPOSED`), and game project writes under `/motion-api/games*` return `501 FEATURE_DEFERRED_P2`. Local workspace behavior is retained below for reference only:

Read `opendesign://workflow/game/start` for local playable browser games. `openmotion_game_create` accepts the shared GameBrief (prompt, multiplayer, optional genre/style/setting/orientation/playableAd; `playableAd` applies only to a portrait single-player brief, adds the playable-ad recipe to the Agent instruction and lets the game name App Store / Google Play pages for its call-to-action, which the external-host check otherwise rejects) and returns a draft GameCard plus a complete Agent instruction. `openmotion_game_get` reads the card and file inventory; `openmotion_game_read_file` reads source; `openmotion_game_write_files` writes up to 100 text files / 8 MiB within an owned game. Templates remain read-only and can be remixed through the local market.

`openmotion_game_update_meta` merges title, description, controls, cover and locale fields without changing lifecycle status. `openmotion_game_capture_cover` captures only the game canvas/root using isolated headless Chrome; `openmotion_game_playtest` runs 1–4 clients and reports automatic-join, authoritative state, movement and narrow-layout assertions. Both require an existing Chrome installation and local loopback permission; missing prerequisites fail without installing software. `openmotion_game_simulate` executes bounded deterministic idle/reference routes without a browser; a reference win and terminal idle loss remain separate from human gameplay acceptance. `openmotion_game_trailer` starts or reads a persistent background job that records real gameplay and exports a silent editable video through the existing pipeline. It additionally requires ffmpeg and the pinned export runtime; interrupted jobs fail and preserve their clips.

`openmotion_game_validate` checks index.html, allowed CDN hosts, six multiplayer logic exports and a deterministic 50-tick smoke run. `openmotion_game_set_status` accepts building/ready/failed. `openmotion_game_publish` revalidates and sets published, returning playUrl and the multiplayer roomInviteUrlPattern. Example: create a pixel space racer with multiplayer=true, retain its returned id, read it, write source, validate, play-test in two browsers and publish when authorized. Never select a game from another conversation.

Files and HTTP/MCP share the same workspace. Client HTML is served unchanged; authoritative rooms use join/start/input messages and per-player views from shared/game-contract.ts. Publication lists a game locally and does not deploy to the internet. Likes/favorites belong to one local viewer; rooms are ephemeral. Optional image/audio generation depends on actual host/model discovery and explicit spend approval. The legacy openmotion_generate_asset name is not exposed by phase-one discovery. The game writer is text-only; binary assets require authorized local file operations. Browser play and human acceptance remain separate from mechanical validation. The Studio MCP handbook describes all twelve Game Studio tools, prerequisites and recovery boundaries.
