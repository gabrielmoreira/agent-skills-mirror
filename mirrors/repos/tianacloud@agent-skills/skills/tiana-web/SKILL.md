---
name: tiana-web
description: 使用 Tiana 创建、修改、预览和发布 Web 应用。用户要求制作账单、笔记、日历或其他 Web app 时使用；站内和公网应用都先查询实时模板目录，根据需求决定是否复用模板源码，并按业务选择直接连接 SQLite 或通过后端服务访问数据库。用户要求“部署到公网”“让公网可访问”“发布到 Cloudflare Pages”或为公网应用按需接入登录认证时也必须使用。用户要求管理应用分享或自动批准、把已有 Web app 发布为模板、分享可安装应用链接，或查看、管理统一模板及从模板取得源码时也使用。
license: Apache-2.0
metadata:
  author: Tiana Cloud
  version: "1.0.51"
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

## 空间配额受限

遇到 `QUOTA_EXCEEDED` 或 `TENANT_QUOTA_EXCEEDED` 时，按 `tiana` 技能的“空间算力耗尽”指引核对所属空间。确认算力耗尽后，暂停受影响的操作，明确告知用户算力已耗尽，并给出 [前往 Tiana 官网查看用量](https://console.tianacloud.com/console/usage) 的链接。补充算力或等待额度刷新后再继续，不自动重放写入。

## 先查询并参考模板

**每次创建、修改或发布 Web 应用，都必须在选择托管方式前实际执行 `tiana web list-template --json`。站内、自有域名和 Cloudflare Pages 应用都要查，即使用户未提模板或本会话已查过。** 有 `data.next_cursor` 时，用 `--after CURSOR` 继续查询本次需要的目录页。查询失败时说明原因，按需求继续，不从旧列表选包。

根据本次返回的 `display_name`、`description` 和可用的预览，对照需求判断哪些功能、界面和数据模型值得参考。向用户简述参考了哪个模板、借鉴了什么、是否复用源码及理由。没有匹配项时简要说明并直接开发。由 Agent 判断，无需用户选模板。

- 新应用适合复用源码且 `current_version.has_source=true` 时，确定托管方式后用本次返回的 `template_id` 按[模板初始化](references/template-init.md)创建工程，再按目标托管方式定制。仅借鉴设计时直接开发。
- 修改或发布已有应用时沿用原工程和绑定，在原工程上完成用户要求的改动。

## 选择托管与分享方式

新应用默认使用 `tiana_site`。修改已有应用时先查询并沿用当前托管方式，除非用户明确要求切换。

- “发给商家看”“分享给朋友”“让大家评论”描述的是受众或功能。站内应用按[应用访问分享](references/app-sharing.md)处理，保持原有访问范围和审批设置，按用户明确要求调整。
- 只有用户明确要求公网访问、提供免登录的公网链接或部署到指定公网平台时，才新建公网入口或切换到公网托管。仅说“对外发布”且访问范围不清时，先确认要站内分享还是公网访问。

## 数据与素材存储

创建、修改应用或制作模板前，按[数据与素材存储](references/storage-and-assets.md)核对现有实现与干净构建。程序随 Web 打包；优化后、编码前不超过 16 KiB 的静态小图片内嵌 JS；其他外置素材与用户文件使用文件存储，持久业务记录使用数据库。含预置素材时读取[模板素材文件](references/template-files.md)，准备本次应用目录或格式 2 安装材料，并核验目标环境能力。

## 将已有应用发布为模板

用户要求“把某个 Web App 发布为模板”或分享可安装链接时，阅读[用户模板分享](references/share-template.md)，在独立副本中整理源码、结构与个人无关 seed，再打包、上传。跨空间交付前核对公开版本，确认生效后交付安装链接。默认包含源码，可让用户选择仅安装；必须制作预览和封面，并按[预览的响应式展示与验收](references/share-template.md#预览的响应式展示与验收)完成 PC 和手机适配。无法判断 seed 是否涉及个人信息时，先让用户选择。用户提供分享链接要求做同款时，也按该文档取得源码并开始新工程。此分支直接处理指定应用。

用户要求查看模板列表或状态、更新版本、管理受限分享或市场申请、删除模板，或按模板 ID 获取源码时，阅读[统一模板生命周期与分发管理](references/unified-templates.md)。来源 Web 已删除时也按该指引处理。

## 允许他人使用当前应用

> 注：应用分享设置用于 `tiana_site` 和 `self_hosted` 的平台预览入口。对外发布的正式地址使用 `production_url`。

用户要求开启或关闭应用分享、自动批准，或取得申请使用链接时，阅读[应用访问分享](references/app-sharing.md)，通过 `web share get/set` 查询和修改。发布应用、分享设置和自动批准分别确认；按用户要求修改相应设置。

## 发布到公网（边缘公网托管与内置登录）

用户要求公网发布时，阅读[公网托管与内置 Tiana 登录](references/public-web-hosting.md)。明确指定 Cloudflare Pages 或在 Pages 登记自定义域名，选择 `cloudflare`；明确指定平台自有域名托管或国内边缘节点，选择 `self_hosted`。首次公网发布且方式未指定时，先请用户二选一：

- 自有域名托管：无需 Cloudflare 账号，可先用受分享名额限制的预览地址测试，正式访问需要自有已备案域名和 A 记录。
- Cloudflare Pages：需要连接当前空间的 Cloudflare 账号，可直接获得免备案的 `*.pages.dev` 地址。

两种公网方式共用同一套静态 SPA 和 Function 代码，均不支持微信小程序。复用模板源码时，按下列步骤将初始化后的工程适配到公网。公网 SPA 直接加载根目录 `index.html`；站内的 `mount()`、`window.tiana.*` 和 `./_tiana/session` 仅适用于站内应用。

1. **改造 WebApp 以适配公网托管**：
   - 确认前端为独立构建的静态／SPA 目录（根目录包含 `index.html`，不强依赖 Tiana Site 专属运行时）；
   - **纯静态/直连 SQLite 应用（无需强制改造 Function）**：若应用原本没有 Function、而是前端直连绑定的 SQLite，边缘入口已内置同源 SQLite 代理 `/_tiana/db`（`POST /_tiana/db/v3/pipeline`，凭据保存在边缘 Secret 中，严禁写入前端源码），前端将 `sqlFetch` 地址切为同源 `/_tiana/db/v3/pipeline` 即可（仅当需要按用户隔离数据、后端权限校验或私有服务端逻辑时，才改用 `tiana-function`：默认建议前端直连 Function Endpoint，不走 `/api` 边缘代理；仅按需或用户要求走边缘代理时再使用同源 `/api/...`）；
   - 根据业务场景**按需使用恒定可用的 Built-In Tiana Login**：公开或免登录页面直接不跳转登录；需要个人数据隔离、提交写操作鉴权或受限管理后台时，前端接入 `/_tiana/auth/me` 与 `/_tiana/auth/login`，配合 Go Function 引入 `github.com/tianacloud/sdk-go/tianaauth` 做离线验签（默认函数直连时开启 `--auth-token-export` 并通过 `/_tiana/auth/token` 取令牌放入 `X-App-Session`；走边缘代理时同源 `/api/...` 自动携带 `__Host-app_session` Cookie）。
2. 执行 `tiana web publish WEB_ID --dir DIST_DIR --json` 发布静态内容。首次切换时按用户选择执行 `tiana web hosting set WEB_ID --mode self_hosted --json` 或 `--mode cloudflare`。仅 Cloudflare 分支需要处理 OAuth，遇到 CLI 返回的 `handoff_url` 时交给用户授权，确认绑定后继续。
3. Function 默认由浏览器直连。需要同源 Cookie、带登录态 WebSocket 或用户指定边缘代理时，配置 `tiana web hosting entry WEB_ID --proxy-route /api=FUNCTION_ID --json`。两种托管均使用通用入口命令。
4. 自有域名托管先交付 `self_hosted.preview_url` 和 `proxy_eip` 给有访问资格的测试者。用户准备好域名后，执行 `tiana web hosting entry WEB_ID --domain DOMAIN --json`，提示设置 A 记录，再用 `tiana web hosting status WEB_ID --json` 核对 DNS 和证书。域名已绑定时，正式入口使用该域名。Cloudflare 发布后交付 `cloudflare.production_url`；用户在 Pages 已完成域名绑定后，用同一条 `hosting entry --domain` 命令登记新地址。

> **公网托管流程到此结束**：凡公网托管任务，按本节与 [公网托管与内置 Tiana 登录](references/public-web-hosting.md)（涉及 Go 后端时配合 `tiana-function`）即可完成全部改造、发布与验收。**不要**继续往下执行仅适用于 `tiana_site` 站内托管的 `backend-apps.md`、`csr-apps.md` 库模式、`context.files` 与小程序三入口交付。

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
