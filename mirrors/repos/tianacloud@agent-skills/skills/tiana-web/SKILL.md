---
name: tiana-web
description: 使用 Tiana 创建、修改、预览和发布 Web 应用。用户要求制作账单、笔记、日历或其他 Web app 时使用；根据实时模板目录和需求决定采用模板或直接开发，并按业务选择直接连接 SQLite 或通过后端服务访问数据库。用户要求“部署到公网”“让公网可访问”“对外发布”或为公网应用按需接入登录认证时也必须使用。用户要求管理应用分享或自动批准、把已有 Web app 发布为模板、分享可安装应用链接，或查看、管理统一模板及从模板取得源码时也使用。
license: Apache-2.0
metadata:
  author: Tiana Cloud
  version: "1.0.41"
  parent: tiana
  source: https://github.com/tianacloud/agent-skills/tree/main/skills/tiana-web
---

# Tiana Web

安装、登录和通用实例管理见 `tiana` 技能，SQL 与连接见 `tiana-sqlite` 技能，后端服务见 `tiana-function` 技能，源码见 `tiana-git` 技能。

## 每个会话一次的更新检查

**本会话首次使用任一 Tiana 技能时，先完成以下步骤，再开始登录、查询模板或操作应用：**

CLI 与 Skills 各自独立比较本包的 npm 最新正式版。下面的版本检查与安装只访问公共包仓库，不需要 Tiana 登录，不操作 Tiana 云端资源；用户要求暂不登录或不操作云端资源时仍执行。用户明确要求离线、禁止联网或禁止安装时遵从该限制。

1. 执行 `tiana version`，按 `tiana` 技能的“开始使用”指引核验最低版本；缺少 CLI 或版本过低时，自动安装 npm latest 正式版并重新核验。
2. CLI 满足最低版本后，从本会话实际加载的 SKILL.md 的 `metadata.version` 取得 `SKILLS_VERSION`，在同一次 shell 调用中赋值并**实际执行** `tiana version check --skills-version "$SKILLS_VERSION" --json`。这一步检查是否有更新版本。
3. `updates` 中 CLI 或 Skills 有新正式版且 `should_notify=true` 时，**先展示包名、当前版本和实际返回的 `latest_version`，询问用户是否升级；仅在用户同意后安装对应版本**。Skills 升级会覆盖已有技能并补齐新增技能，询问时说明这一影响。用户拒绝或尚未回复时保留当前版本；安装目标及重载按 `tiana` 技能的“更新”指引，连接器内使用时再读其中链接的宿主说明。
4. 在对话中简短报告实际 CLI/Skills 版本、检查状态与更新结果（包括新增技能及是否需要重载）；检查不可用时明确说明未能确认是否有新版，更新失败时说明实际错误。

实际发起检查命令后才记录已尝试，保留检查结果或执行错误，以及两个包的安装与核验结果。各 Tiana 技能共享这份记录；后续轮次、重复加载或切换技能复用记录，每个包失败后本会话不自动重试。上下文压缩或任务交接时保留记录，新会话重新检查。仅运行 `tiana version` 只完成第 1 步。

CLI 管理检查缓存和共同的 24 小时提醒额度。按更新流程处理 `should_notify`、用户选择和安装核验；未升级时，当前 CLI 满足基线且所需技能可加载即可继续原任务。

## 数据与素材存储

创建、修改应用或制作模板前，按[数据与素材存储](references/storage-and-assets.md)核对现有实现与干净构建。程序随 Web 打包；优化后、编码前不超过 16 KiB 的静态小图片内嵌 JS；其他外置素材与用户文件使用文件存储，持久业务记录使用数据库。含预置素材时读取[模板素材文件](references/template-files.md)，准备本次应用目录或格式 2 安装材料，并核验目标环境能力。

## 将已有应用发布为模板

用户要求“把某个 Web App 发布为模板”或分享可安装链接时，阅读[用户模板分享](references/share-template.md)，在独立副本中整理源码、结构与个人无关 seed，再打包、上传并交付安装链接。默认包含源码，可让用户选择仅安装；必须制作预览和封面，并按[预览的响应式展示与验收](references/share-template.md#预览的响应式展示与验收)完成 PC 和手机适配。无法判断 seed 是否涉及个人信息时，先让用户选择。用户提供分享链接要求做同款时，也按该文档取得源码并开始新工程。此分支直接处理指定应用。

用户要求查看模板列表或状态、更新版本、管理分享/市场开关、删除模板，或按模板 ID 获取源码时，阅读[统一模板生命周期与分发管理](references/unified-templates.md)。来源 Web 已删除时也按该指引处理。

## 允许他人使用当前应用

> 注：仅适用于 `tiana_site` 站内托管；公网托管应用请直接分享返回的公网地址（`production_url`）。

用户要求开启或关闭应用分享、自动批准，或取得申请使用链接时，阅读[应用访问分享](references/app-sharing.md)，通过 `web share get/set` 查询和修改。发布应用、分享设置和自动批准分别确认；按用户要求修改相应设置。

## 发布到公网（边缘公网托管与内置登录）

> **模式二选一分流（公网 vs 站内）**：凡涉及公网部署 / 边缘公网托管的任务，走本节与 [公网托管与内置 Tiana 登录](references/public-web-hosting.md) 流程，**禁止混用标准 `tiana_site` 站内托管写法**——**不要**套用 `references/index.html`、`references/csr-apps.md` 的 Vite 库模式与 `export function mount()`、`./_tiana/session`、`window.tiana.*` 或 `references/backend-apps.md` 的 `context.functions.fetch`。公网应用统一使用标准浏览器静态 SPA（根目录 `index.html`）+ 内置登录 `/_tiana/auth/*`（或无 Function 时 `POST /_tiana/db/v3/pipeline`）；调用 Go Function 时**默认建议采用函数直连**，按 [公网托管与内置 Tiana 登录](references/public-web-hosting.md#4-函数直连模式不走边缘代理) 由浏览器直连 Function Endpoint（同时覆盖支持与不支持内置 Tiana 登录两种分支，不配置 `--proxy-route`）；仅当需要同源 Cookie 透传、带登录态 WebSocket 或用户明确要求走边缘代理时，才改用同源 `fetch('/api/...')` + `--proxy-route`。**未明确要求公网发布时，默认走 `tiana_site` 站内托管（即使当前空间已绑定公网托管账号也不要擅自切到公网托管）。**

当用户提出“部署到公网”“让公网可访问”“生成公网链接给外部访客用”“对外发布”等公网发布诉求时，**必须先阅读 [公网托管与内置 Tiana 登录](references/public-web-hosting.md)**，并按其中的端到端工作流主动完成以下全套改造与部署（不要把配置细节推给用户手写）：

1. **改造 WebApp 以适配公网托管**：
   - 确认前端为独立构建的静态／SPA 目录（根目录包含 `index.html`，不强依赖 Tiana Site 专属运行时）；
   - **纯静态/直连 SQLite 应用（无需强制改造 Function）**：若应用原本没有 Function、而是前端直连绑定的 SQLite，边缘入口已内置同源 SQLite 代理 `/_tiana/db`（`POST /_tiana/db/v3/pipeline`，凭据保存在边缘 Secret 中，严禁写入前端源码），前端将 `sqlFetch` 地址切为同源 `/_tiana/db/v3/pipeline` 即可（仅当需要按用户隔离数据、后端权限校验或私有服务端逻辑时，才改用 `tiana-function`：默认建议前端直连 Function Endpoint，不走 `/api` 边缘代理；仅按需或用户要求走边缘代理时再使用同源 `/api/...`）；
   - 根据业务场景**按需接入默认开启的 Built-In Tiana Login**：公开或免登录页面直接不跳转登录（如需网关禁用传 `--tiana-login=false`）；需要个人数据隔离、提交写操作鉴权或受限管理后台时，前端接入 `/_tiana/auth/me` 与 `/_tiana/auth/login`，配合 Go Function 引入 `github.com/tianacloud/sdk-go/tianaauth` 做离线验签（默认函数直连时开启 `--auth-token-export` 并通过 `/_tiana/auth/token` 取令牌放入 `X-App-Session`；走边缘代理时同源 `/api/...` 自动携带 `__Host-app_session` Cookie）。
2. **主动引导完成空间级公网托管账号连接**：
   - 先用 `tiana cf status --json` 或 `tiana web hosting set WEB_ID --mode cloudflare --json` 检查绑定状态；若未绑定，直接把 CLI 返回的 `handoff_url` 交接链接发给用户引导浏览器 OAuth 授权，确认 `bound` 后继续部署。
3. **发布静态内容并安装公网边缘入口**：
   - 通过 `tiana web publish`、`tiana web hosting set --mode cloudflare` 与 `tiana web cf install-entry` 完成上线：涉及 Go Function 时默认采用函数直连——先签发单实例 Function Token 并写入前端，安装入口时不传 `--proxy-route`（若此前配过反代则传 `--clear-proxy-routes`），按需传 `--auth-token-export`（启用 Tiana 登录）或 `--tiana-login=false`（不启用 Tiana 登录）；仅当按需或用户要求走边缘代理时，才配置 `--proxy-route /api=FUNCTION_ID`。交付返回的公网地址（`production_url`），并说明公网托管模式（`--mode cloudflare`）不支持微信小程序展示。

> **公网托管流程到此结束**：凡公网托管任务，按本节与 [公网托管与内置 Tiana 登录](references/public-web-hosting.md)（涉及 Go 后端时配合 `tiana-function`）即可完成全部改造、发布与验收。**不要**继续往下执行仅适用于 `tiana_site` 站内托管的模板查询、`backend-apps.md`、`csr-apps.md` 库模式、`context.files` 与小程序三入口交付。

## 开发与普通发布：查询当前模板目录

> 仅适用于 `tiana_site` 站内托管（默认）；公网部署无需执行本节。

**每次创建、修改或普通发布 Web 应用，都必须实际执行 `tiana web list-template --json`。同一会话之前查过、记得某个模板、用户未提模板，都不能代替这次调用。** 有 `data.next_cursor` 时，以 `--after CURSOR` 继续查询本次需求需要的目录页。检查命令实际成功；当前目录不可用时说明结果并按通用方式继续，不能从旧列表选包。

用户只需描述应用。根据本次返回的 `template_id`、`display_name`、`description` 及 `current_version.has_source` 判断核心功能、数据模型、是否可获取源码与可定制范围：合适的模板可加速制作，局部差异在工程中修改；没有合适模板就直接开发。已有工程继续修改自己的工程。以需求为依据决定，不要求用户选择模板，也不硬编码模板名称或模板版本。

## 选择数据访问方式

> 仅适用于 `tiana_site` 站内托管；公网托管应用的数据与后端选择见 [公网托管与内置 Tiana 登录](references/public-web-hosting.md)。

简单应用优先直接访问 SQLite。复杂业务、敏感数据或配置、需要限制用户可见数据时，采用后端服务，必须阅读[带后端服务的 Web 开发流程](references/backend-apps.md)。默认复用 Web 的 Git，后端私有数据库不绑定 Web。

本 skill 负责选择访问方式、前端开发、Web 资源绑定、预览、发布与分享验收。后端的创建、源码、参数配置与读取、数据库访问和编译发布由 `tiana-function` 技能负责；取得后端发布结果后回到本流程完成前端接入。

## 管理已有应用的资源关联

用户要求为已创建的 Web 补绑 SQLite／Git，或取消其关联时，阅读[SQLite 与 Git 关联](references/resource-bindings.md)。使用 `web bindings get/bind/unbind`，先读当前关联与 revision；页面解绑需要二次确认。

## 展示当前用户

> 注：本节仅适用于 `tiana_site` 站内托管；公网托管请按 [公网托管与内置 Tiana 登录](references/public-web-hosting.md) 读取 `/_tiana/auth/me` 与后端 `tianaauth.PrincipalID(r.Context())`。

应用需要展示登录用户、昵称或区分用户与应用所属租户时，阅读[当前用户信息](references/csr-apps.md#当前用户信息)，使用同源会话接口取得实际字段。

需要 App 作者专属界面或初始权限管理时，用会话的 `is_app_owner` 判断当前用户是否为该 Web 的创建者，具体见[App 作者判断](references/csr-apps.md#app-作者判断)。后端权限校验交由 Tiana Function 的 `caller.IsAppOwner()`，前端只控制展示。

## 创建、初始化和发布

> 注：本节（包括 `references/index.html`、`csr-apps.md` 库模式/`mount()`、`context.functions.fetch` 与小程序三入口交付）仅适用于 `tiana_site` 站内托管；**公网托管任务禁止套用**，请按上方「发布到公网」与 [公网托管与内置 Tiana 登录](references/public-web-hosting.md) 执行。

1. 阅读 [Web 开发与发布](references/csr-apps.md)；前端直连模式转 `tiana-sqlite` 技能，按其“JavaScript 数据库连接”指引确认目标实例、分支、SDK 与连接方式，再回到本流程接入前端。新应用默认为本次需求创建所需的 SQLite 和 Git 实例，并等待就绪、保存实际 ID；仅在用户明确指定已有实例时核实后复用。修改已有工程时沿用其已确认绑定。实例名称按当前应用命名，模板变量使用 CLI 回执中的 ID。先确定最终入口路径；创建 Web 时用 `--entry` 固定入口，按所选访问方式配置数据库或后端服务绑定，并配置 Git 绑定，并等就绪。Web ID 取 `web create` 返回的 `data.id`。
2. 采用模板时，先确认该项的 `current_version.has_source` 为 `true`，再使用目录返回的 `template_id` 执行 `tiana web init-template TEMPLATE_ID --dir PROJECT_DIR --json`（无源码模板仅支持平台安装，不支持源码做同款）。PROJECT_DIR 是用户项目的不存在目录，位于技能安装目录之外。CLI 下载并原样解压；按 [模板初始化](references/template-init.md)读取工程根部 `metadata.json`，由 Agent 完成全部变量替换及 SQLite 数据初始化。
3. 直接开发时，使用 [固定 index.html](references/index.html)、哈希路由、支持动态账号鉴权的 SDK，按实际数据库结构编写应用及构建清单。
4. **模板和直接开发都由 Agent 处理数据库初始化。** 模板先执行已配置且存在的 schema，再执行已配置且存在的 seeds；两项独立跳过，SQL 失败先核对结果并停止后续发布。普通源码开发还须按[模板素材文件](references/template-files.md)准备新 Web ID 的预置素材；`web publish` 只发布程序包。
5. 构建前按[应用图标](references/csr-apps.md#应用图标)准备真实 PNG：使用用户指定图片或已有的合适图标；需要制作时优先调用可用的 AI 生图工具，以应用核心功能设计图形图标。图片保存到源码，查看缩小后的效果，并核验干净构建根目录和发布包中都有该图片。
6. 按用户需求完成交互和定制。采用后端服务时，先完成[后端交接与接入验证](references/backend-apps.md)，再交付可用前端。安装依赖并从确定源码提交构建；转 `tiana-git` 技能完成源码同步，带回 Git 实例 ID、完整提交号和远端同步结果后，用 `web publish` 发布当前归档，再用 `web status --publish-id` 核对。除非用户仅要求本地开发，按[发布结果交付](references/csr-apps.md#发布结果交付)展示本次返回的浏览器、管理和小程序三个入口链接，并报告资源 ID 和对应源码提交；未验证的阶段如实说明。

## 素材、文件上传、预览与下载

> 注：`context.files` 仅适用于 `tiana_site` 站内托管；公网托管应用的文件访问由 Go Function 按 `tiana-function` 的文件存储指引代理。

应用有外置素材或用户文件时，阅读[WebApp 文件存储](references/files.md)，核对配套目标环境后使用平台提供的 `context.files`。先创建 WebApp 获得 ID 即可本地预览，无需先发布；文件路径相对于该 WebApp 的目录。没有上传 UI 的应用也须核对预置素材，不能依赖作者的文件链接。
