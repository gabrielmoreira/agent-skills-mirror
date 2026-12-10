# 将已有 Web App 发布为模板

分享的是可独立安装的材料。发布流程在工作副本中准备材料。用户要求统一模板的稳定模板 ID、版本更新、市场上下架，或来源 Web 已删除时，先读[统一模板对接边界](unified-templates.md)，确认目标协议后再操作。下文命令描述既有 Web ID 分享接口，不代表统一模板 API 已发布。

带后端服务时先读[后端服务模板](function-templates.md)，核对 Web → Function → SQLite 和共享 Git 关系，再按以下公开材料流程准备。

## 1. 核实应用与交付范围

读取 `tiana web publish-share-template --help` 和 `tiana web status-share-template --help`，确认当前 CLI 支持这组命令。读取目标 Web 详情，记录当前租户、真实 Web ID、固定入口、SQLite/Git 绑定和可构建源码位置。取得对应源码，在技能目录之外建立独立工作副本，保留用户原工程和数据。

默认分享源码；先按[数据与素材存储](storage-and-assets.md)检查持久化和预置素材。
含后端服务的模板必须包含经过公开检查的后端源码，供安装时编译；安装始终创建所需后端 Git，前端源码库按安装选择处理。
没有后端服务且没有外置素材时，可根据用户选择制作「仅安装，不分享源码」的旧格式包。含素材的
格式 2 包需要保留 source.zip 供服务端核对；没有后端服务的模板仍可直接安装，不创建源码库。
发布者要求不提供源码时说明此边界，不默默公开源码或删除必要素材。
两类包都准备经过公开检查的构建、安装说明、预览和封面。需要持久保存业务记录时
接入 SQLite 并将 `database_required` 填为 `true`；只有确实不需要数据库持久化时才填
`false`，不能根据旧 localStorage 实现或缺少 schema 就推断无数据库需求。

完成条件：应用身份、源码选择、SQLite 依赖、真实入口和构建方法都有依据。

## 2. 筛选结构和初始数据

读取已确认关联数据库的 `sqlite_schema`，结合源码整理应用必要的表、索引、视图和触发器，按依赖顺序形成 schema.sql。使用明确列名和筛选条件导出 seed，逐表说明用途：

| 内容 | 初始数据处理 |
| --- | --- |
| 固定分类、单位、枚举、系统字典 | 只保留已核实与个人无关的必要列和记录 |
| 用户、客户、账目、笔记、日程、消息、文件记录、操作历史 | 保留应用必要结构，数据留空；预览另造合成示例 |
| 系统初值和用户自定义内容混合 | 只有可靠区分条件时才导出通用初值 |
| 用途、归属或可公开性不明确 | 提问后再生成 seed |

有疑问时说明表和字段的用途，给出「留空」「合成示例」「仅保留列出的通用初值」供用户选择。问题与报告使用字段名和统计数量，不回显隐私值。分享应用不等于授权分享个人数据；不要直接把整库 dump 当作模板。用户文件默认不带。必需且可公开的预置素材按[模板素材文件](template-files.md)进入 `template-files/` 和独立安装材料，源码和 SQL 只引用应用相对路径；不复制作者链接，不把外置文件塞入 Web 包或 SQL BLOB。小图片与平台图标按存储规则处理。

在临时空 SQLite 中依次执行 schema、seed；遇到第一个错误就停止修正。核对行数、主外键、约束及应用首次启动。完成条件：每张 seed 表都有明确的数据来源说明，初始化可在空库成功完成。

## 3. 准备公开副本、预览和封面

根部 metadata.json 填写 name、display_name、description、database_required、可选 schema/seeds 和 variables。应用运行时用 `window.tiana.appId`、`window.tiana.connection()` 和现有账号授权 SDK 取得新安装的上下文。需要在源码或 SQL 中替换的值用 `__TIANA_<名称>_<随机十六进制串>__`，variables 记录全部出现文件。安装 SQL 支持 WEB_ID、SQLITE_INSTANCE_ID、APP_NAME；SQL 占位符优先放在字符串字面量内。

逐项检查源码、依赖锁文件、构建资源、图片、SQL 和展示文案，移除作者的账号绑定、凭据、环境文件、数据库副本、日志、缓存及 Git 管理文件。源码保留重建必需的工程文件；仅安装模式也要检查 JS bundle 和 source map 是否暴露私有内容。

制作 `showcase/preview.html`：复用应用视觉和代表流程，用合成数据和页面内状态实现可操作演示。自包含、压缩前不超过 500,000 字节，能在 `sandbox="allow-scripts"` 且无外部网络的 iframe 内工作。按下节完成响应式展示与验收，再用同份预览截图制作 `showcase/cover.webp`。包含源码时另写 `showcase/prompt.md`，说明功能、适用场景、数据模型和可定制点；安装落地页会补充真实分享链接和 CLI 拉取方式。

### 预览的响应式展示与验收

预览是用户判断是否安装的主要依据。PC 和手机首屏都应清楚展示应用用途、代表性内容和可尝试的核心操作；用有层次的合成数据展示真实使用效果，保持原应用的视觉风格与能力边界。

- **按可用宽度布局**：设置 viewport，使用流式容器和按内容需要选择的断点；iframe 内按自身视口宽度适配。PC 合理利用多列和留白，手机重排为清晰的单列或紧凑布局，保持正文与控件可读，不把整张桌面画布等比缩小。
- **处理窄屏内容**：侧栏收起或改为紧凑导航，工具栏允许换行；表格、日历等按场景改为卡片、列表或局部横向滚动，并保留关键内容。图片和图表随容器缩放，长标题自然换行；页面整体无横向溢出，不能靠裁切掩盖内容。
- **保证手机可操作**：主要按钮有足够触控面积和间距，功能可通过点击或触摸使用；弹窗宽高适合当前视口，内容可滚动，关闭和确认按钮可达。固定导航或底部操作区不遮挡正文。
- **实际查看并操作**：在浏览器中用上述离线 sandbox iframe 检查预览，至少覆盖 PC（如 1440×900）、常见手机（如 390×844）和较窄手机（如 360×800），再拖动宽度检查断点之间的布局。逐一查看首屏与滚动后的内容，完成一条核心演示流程，并检查涉及的导航、弹窗和切换状态；修正重叠、截断、过小文字、失效按钮和失衡留白后再截图。没有浏览器能力时明确列出尚未验证的尺寸与交互，不把静态代码检查称为视觉验收。

封面从已验收预览中选取能看清核心内容的构图，缩小后仍能辨认应用用途；保持实际界面比例，避免裁掉关键内容。

### 沿用应用图标

首次制作和更新模板都沿用源应用已有图标。检查工程根的 `icon.png`、实际静态资源目录（如 `public/icon.png`），以及应用当前设置的图标；当前应用单独更换过图标时，以该原图为准。源码未带图标时，通过应用现有图标读取入口取得原图，保存到公开副本的静态资源目录，并沿用构建复制流程。

只有确认应用和源码都没有图标时，才按[应用图标](csr-apps.md#应用图标)生成真实 PNG。已有图标读取失败时先解决读取问题，保留复用原图的选择。将选定图片原样用于干净构建根目录的 `icon.png`，核对 `site.tweb` 的 `data/icon.png` 和安装包的 `icon.png` 与该图片一致。

完成条件：公开副本可独立构建，预览通过上述响应式展示与验收，封面来自该预览，图标沿用已确认的原图或在确认缺图后生成，所有材料不含私有数据。

## 4. 打包和发布

1. 在工作副本形成已检查的源码提交，用 `git archive --format=zip --output=/绝对路径/source.zip COMMIT` 导出该提交；从同一提交另取干净目录安装依赖并构建。
2. 使用本技能[打包脚本](../scripts/pack-template.py)，入口和目录取工程实际值：

   ```sh
   python3 /技能实际路径/scripts/pack-template.py --source /绝对路径/source.zip --dist /干净构建目录/dist --entry assets/app.js --output /绝对路径/install.zip
   ```

   没有外置素材且发布者选择不分享源码时增加 `--without-source`。声明素材时保留
   source.zip，并生成与其逐字节相同的独立 `files/`、固定格式/能力及文件清单。
   复核目标环境已支持并启用该能力。脚本不替代数据、公开内容或应用行为检查。

   若返回 `[preflight/...]`，保存原始报告，并逐项向作者说明阶段、字段／文件位置、原因和修复办法，可等义整理，不只转述为“打包失败”。字段位置中的数组下标从0开始；报告截断时说明仍有问题未展示，修复后再次检查。在既有任务授权内修正明确的机械错误；数据库需求、私有数据库访问方式或内容可公开性不明确时，先让作者判断。

   修正公开副本后，重新执行第1–2步，直到原命令成功并返回本轮回执；编辑本地文件不会更新已有source.zip。这类前置失败不读取dist、不生成或覆盖安装包；已有output未更新，不能当作本次成功产物。尚未执行的构建材料和服务端检查仍需继续完成。
3. 复查脚本输出的大小、SHA-256、源码选择及数据库依赖。有素材时再核对 file_count、file_bytes、file_manifest_sha256、源/独立素材字节和干净构建。安装包上限 32 MiB，单材料 16 MiB，所有解析层累计展开 128 MiB、5,000 个条目；site.tweb 同时遵守 16 MiB 和 4,097 条目的 Web 归档限制。超限时先移除无用依赖、压缩资源或精简材料。
4. 通过统一发布入口提交安装包（`share` 与市场共用同一模板体系，`--request-id` 必须稳定保存以备恢复）：
   - 首次从该 Web 创建模板：`tiana web publish-share-template WEB_ID --request-id REQUEST_ID --file /绝对路径/install.zip --wait --json`
   - 更新已有模板：`tiana web publish-share-template WEB_ID --template-id TEMPLATE_ID --request-id NEW_REQUEST_ID --file /绝对路径/install.zip --wait --json`
   上传峰值包含原模板材料、中转 ZIP 和新材料，全部计入当前租户额度。CLI 申请精确对象授权、直传上传并提交异步发布。
5. 用 `tiana web status-template TEMPLATE_ID --json`（或按原任务查 `tiana web status-template TEMPLATE_ID --job-id JOB_ID --json`，也可通过 `tiana web status-share-template WEB_ID --json` 按来源 Web 查关联模板）核对 `current_version.version`、`current_version.material_version`、`published_version`、`revision` 和 `distribution`。上传响应未知或等待被中断时保留原 `--request-id` 与 `job_id` 只读核对，不把新请求或新上传当作恢复。发布失败时核对服务端返回的 `last_error` 与修复指引后修正重打。
6. 每次发布版本成功后都会自动开启链接分享（`share_enabled=true`），首次发布和后续更新相同；不会自动上架市场，也不改变 `market_enabled`。若作者明确要求仅保留材料、不对外分享，发布完成后调用 `set-template-distribution --share-enabled=false` 并核对关闭回执。其他分发管理按[统一模板生命周期与分发管理](unified-templates.md)读取 `revision` 后调用 `tiana web set-template-distribution`。

完成条件：原发布任务 `status=complete` 且 `published_version` 非空（如需对外访问还须确认对应 `share_enabled`/`market_enabled` 开关已开启），才能报告发布成功。交付统一模板 ID、分享链接（`/templates/{template_id}`）、材料摘要、源码选择、数据库结构和 seed 处理说明。既有模板更新沿用原 `template_id` 与链接；新版本不影响已安装应用。身份、分发开关及链接规则详见[统一模板生命周期与分发管理](unified-templates.md)。

## 停用、删除和做同款

- **关闭分享或下架市场**：使用 `tiana web set-template-distribution TEMPLATE_ID --request-id REQUEST_ID --expected-revision REVISION --share-enabled=false --json`（或 `--market-enabled=false`）。已有应用继续独立运行。
- **永久删除模板**：使用 `tiana web delete-template TEMPLATE_ID --request-id REQUEST_ID --expected-revision REVISION --json`，删除后 `template_id` 不可复用，旧链接不得改指新作品。
- **做同款**：用户提供 `/templates/{template_id}` 链接时执行 `tiana web init-share-template LINK --dir PROJECT_DIR --json`；直接按市场模板 ID 做同款时执行 `tiana web init-template TEMPLATE_ID --dir PROJECT_DIR --json`（或 `init-unified-template TEMPLATE_ID --channel share|market --dir PROJECT_DIR --json`）。读取回执中的 `prompt` 和工程 `metadata.json`，再按[模板初始化](template-init.md)及普通 Web 开发流程创建新应用。没有源码（`has_source=false` / `TEMPLATE_SOURCE_UNAVAILABLE`）的模板只支持安装，不能做同款。

## 将公网托管应用发布为模板

将已开启公网托管的应用发布为模板时，按以上流程准备副本并补充以下配置，使他人一键安装后直接拥有独立的公网站点：

1. **`metadata.json` 声明 `cloudflare`**：
   ```json
   "cloudflare": {
     "hosting_target": "cloudflare",
     "tiana_login_enabled": true,
     "proxy_routes": [
       { "prefix": "/api", "function_key": "api" }
     ]
   }
   ```
   - 纯静态或直连 SQLite 的公网托管模板省略 `proxy_routes`；仅当包含 Go 后端服务（结合[后端服务模板](function-templates.md)声明 `functions`）时配置 `proxy_routes`，`function_key` 对应 `functions[].key`。
2. **构建产物同时包含 `index.html` 与 `--entry` `.js`**：
   - `site.tweb` 校验仍要求存在 `--entry` 指定的相对 `.js`/`.mjs`（如 `assets/app.js`），同时公网托管要求构建根目录包含 `index.html`；在 Vite 中配置 `build.rollupOptions.output.entryFileNames = 'assets/app.js'`（以及按需固定 `app.css`）即可让 `dist/` 同时满足两者。
3. **直连 SQLite 应用的归属键**：
   - 前端通过同源 `/_tiana/db/v3/pipeline` 访问安装者新建的 SQLite（服务端自动挂载 `TIANA_DB_ENDPOINT` / `TIANA_DB_TOKEN`），不要硬编码作者的 `web_id`；若表结构需要按 `app_id` 作用域过滤，使用 `site_variables`（`WEB_ID` 占位符）或从 `GET /__tiana_runtime.json` 读取 `web_id`（需兼容 `window.tiana?.appId`）。
4. **安装侧前置说明**：
   - 安装 `hosting_target: "cloudflare"` 的模板前，安装者当前 Tiana 空间须已连接公网托管账号（否则返回 `CF_NOT_CONNECTED`）；微信小程序侧不支持安装并会自动隐藏此类模板。
