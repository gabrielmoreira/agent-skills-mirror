# Artifact 类型总览

[English](artifact-types.md)

Open Artifacts 内置了 **9 种 Artifact 类型**。每种类型都包含一套清晰的本地文件格式、一个专属交互式网页编辑器、锚定评论、版本历史、导出能力，以及一份独立的 skill（`artifact-types/<type>/SKILL.md`），让任何 AI Agent 都能按规范创建和修改它。唯一的例外是 `page`：Agent 整张写好的自由 HTML 页面，没有自己的编辑器和导出。

## 9 种内置类型一览

| 类型 ID | 详细指南 | 适用场景 | 存储方式与标识文件 | 支持导入 | 支持导出 | 支持设计系统 |
| --- | --- | --- | --- | --- | --- | --- |
| `slides` | [Slides 幻灯片](types/slides.zh-CN.md) | 演示文稿、融资推介、分享讲稿、汇报 PPT | 项目文件（`project/deck.json`） | 图片、视频、字体；claude.ai 上分享的幻灯片（用它的链接） | 通过 **Download** 下载 PDF、PPTX、HTML、PNG | 支持 |
| `design` | [Design 设计画布](types/design.zh-CN.md) | UI 界面、落地页、App 原型、可点击交互原型、海报、印刷品 | 项目文件（`project/canvas.json`） | 图片、视频、字体、CSS/JS；claude.ai 上分享的设计画布（用它的链接） | PNG、JPEG、PDF、HTML（含 Figma 采集页、Entire project (.zip)，项目太大时分成几个编号的 zip） | 支持 |
| `design-system` | [Design System 设计系统](types/design-system.zh-CN.md) | 品牌手册、设计令牌（tokens）、字体规范、实时组件预览、品牌素材库 | 项目文件（`project/design-system.json`） | 代码仓库、设计稿文件、品牌素材；claude.ai 上分享的设计系统（用它的链接） | 供其他类型安装复用（自动生成 `tokens.css`、`manifest.json`、`api/`） | —（作为来源） |
| `whiteboard` | [Whiteboard 白板](types/whiteboard.zh-CN.md) | 头脑风暴、复盘、流程图、架构图、思维导图、工作坊 | 实时文档库（`db/board/meta.json`） | 图片、SVG、交互网页嵌入 | PNG、流动箭头的 GIF 动图和 MP4 视频（及 `.zip` 归档） | 否 |
| `sheets` | [Sheets 电子表格](types/sheets.zh-CN.md) | 预算表、进度追踪、排期表、记录清单、带公式的财务模型 | 工作簿操作日志（`sheet/sheet.json`） | CSV | XLSX、CSV（及 `.zip` 归档） | 否 |
| `data` | [Data 数据看板](types/data.zh-CN.md) | 实时看板、KPI 记分卡、交互图表、周期报表、滚动叙事报告 | 实时文档库（`db/dash/meta.json`） | CSV、TSV、JSON、文本、Excel（经 Agent 转换）、实时 MCP 连接器 | PDF、HTML、JSON（及 `.zip` 归档） | 支持 |
| `docs` | [Docs 协作文档](types/docs.zh-CN.md) | 方案、规格说明、计划书、报告、手册、备忘录、会议纪要 | 多标签页块/字符库（`doc/doc.json`） | Markdown、纯文本、Word（`.docx`）、PDF | Markdown、Word（`.docx`）、PDF、HTML（及 `.zip` 归档） | 否 |
| `motion` | [Motion 短动画](types/motion.zh-CN.md) | 产品宣传片、原理科普动画、发布短片、功能演示、片头片尾、动图 GIF | 实时文档库（`db/film/meta.json`） | 图片、字体、视频/音频素材；影片的源码 ZIP（自己导出的，或 claude.ai 上的 Motion 导出的） | MP4、GIF、独立 HTML 播放器、源码 ZIP | 支持 |
| `page` | [Page 自由页面](types/page.zh-CN.md) | 其他类型都不合适的小型交互页面：小部件、小工具、计算器、小游戏、解释页、投票和清单 | 文件夹本身（`index.html`，能力声明在 `.artifact.json`） | 页面要加载的任意文件；claude.ai 上分享的网页（用它的链接） | —（可发布到 Node 或 Cloudflare 站点） | 否 |

Design 支持拖框评论。评论框随对应布局移动或缩放，Agent 可以读到留言时框内元素的摘要。

### 不经 Agent 新建

首页「新建」下面的类型图块列出你能新建的全部类型（Open Artifacts Desktop 的首页标签把内置类型按开始方式分成两组）。点一个图块，就新建一份这个类型的未命名作品并打开它。Docs、Sheets、Whiteboard、Slides、Design System 可以直接开始：建好时就带着该类型的初始文件，直接进入编辑器，由你自己动手写；Design System 的欢迎页上，「Start by hand」会带你到各个分区去添加颜色、字体和间距。Design、Data、Motion、Page 建好后交给 Agent 来搭，因为这几类目前还不能完全手工搭建：Design、Data、Motion 打开时是空作品，页面上就能把它交给 Agent。在「要做什么？」里写上要做的东西（主题、内容、给谁看、品牌），再在「交给一个 Agent」下选好由谁来做，点「交给它」：可以是某个 Agent 应用里现在在线的会话，也可以在一个能新建会话的 Agent 应用里「新建会话」：已连接的应用（比如 DeepSeek Harness），或者正在运行的 Antigravity。新建会话时，如果这个应用列出了它的模型，选择框下面还可以选模型和推理强度（应用有推理强度可选时才会列出）：默认是该应用自己的默认值（应用没有指明默认值时是「默认模型」，由应用自己决定用哪个），你上次为这个应用选的会记住，下次直接沿用。这个会话会收到你写的内容和这份作品，页面会显示它已接手，第一个文件写好后作品就显示在这里。「问 Agent」面板会自动在页面旁边打开（你关掉之后它就不再自动打开）。作品还没有会话拥有时，面板的输入框也能交接：输入框下面是同一个选择框，「交给它」取代了「发送」，你在这里写的内容会随作品一起交给选中的会话（按回车也一样）。已经写了内容但没有会话拥有的作品也是这样。选择框里还有「最近的会话」一组：你最近用过、并且 daemon 能通过应用自己的命令行唤醒的会话，比如 Antigravity 正在运行时你在里面的对话；选中其中一个，它会收到一条让它接手这份作品的消息，应用收下这条消息后，它就成为作品的所有者。有会话接手之后，就在这个面板里看 Agent 的进展、继续补充。「发送」旁边是同一个选择框，决定发给谁：默认是作品当前的会话，也可以改选别的会话或新建一个，作品就转到那边去（原来的会话不在了时很有用）。没有在线会话时，在某个 Agent 应用里开一个会话，把选择框下面的提示粘贴进去（「复制」）：你写的内容会放在提示前面。什么都没写、标题也看不出来时，Agent 会先问你要做什么。可以直接开始的那几类空作品，在 Shell 里也会多一个「从空白开始」按钮，点它不改变作品的归属。在这台电脑上做的类型也有图块，和 Design 一样建好时是空的，等 Agent 来做。在首页新建的作品不属于任何 Agent 会话，直到有会话接手。

## 应该选哪种类型？

无论是用户还是 Agent，都可以用以下原则快速选型：

- **Slides 还是 Docs？** 需要按页展示（16:9 或 4:3）、配合演讲者备注和逐项动画做汇报时选 **`slides`**；需要长文阅读、多标签页方案/规格、修订建议或导出 Word/Markdown 时选 **`docs`**。
- **Design 还是 Whiteboard？** 关注视觉质感、像素级 UI 排版、字体细节、可点击高保真原型或海报打印时选 **`design`**；需要空间化发散讨论、贴便利贴、画流程图/架构草图、多人自由协作时选 **`whiteboard`**。
- **Data 还是 Sheets？** 需要管理层看板、定制 d3 可视化、滚动叙事报告，或直连 MCP 数据源自动刷新数据时选 **`data`**；需要单元格网格、电子表格公式、带筛选的数据表、下拉菜单或交付 Excel（`.xlsx`）时选 **`sheets`**。
- **Motion 还是 Slides？** 核心是时间轴动效、节奏编排、配乐/旁白以及导出 MP4 或 GIF 时选 **`motion`**；需要演讲者手动翻页控制节奏时选 **`slides`**。
- **最后才选 Page**：只有上面的类型都不合适时才选 **`page`**：Agent 写成一张 HTML 页面的小型交互内容（小工具、计算器、小游戏、解释页），按声明开放运行时能力。
- **先建 Design System**：如果已有品牌规范、前端组件库，或要持续产出多份同一品牌的视觉作品，建议先做一份 **`design-system`**，之后 **`design`**、**`slides`**、**`data`** 和 **`motion`** 都能一键安装并复用同一套配色、字体和组件。

> **给 Agent 的提示：** 如果用户没有在 `/open-artifacts` 后指定类型 ID，调用 `Artifact {action: "quickstart", intent: "<用户意图>"}`，daemon 会推荐最匹配的已安装类型，并在 `related` 中列出可复用的现有作品（例如已有的 `design-system`）。

## 数据存储模型（面向 Agent 与开发者）

Open Artifacts 内部有三种存储模式，外加自由页面，了解它们就能立刻知道 Agent 该如何读写对应类型：

1. **项目文件型（`slides`、`design`、`design-system`）**
   - 内容以易读文件存放在 `<root>/project/` 下（索引 JSON + HTML/CSS/Markdown/tokens）。
   - Agent 直接使用常规文件工具写入 `<root>/project/`（或调用 `Artifact {action: "publish", url, files}`），并用 `Artifact {action: "call", url, name: "check"}` 校验。
2. **实时 JSON 文档库型（`whiteboard`、`data`、`motion`）**
   - 内容以小型 JSON 文档存放在 `<root>/db/<collection>/<id>.json`，通过 `@openartifactsai/live-store` 实时同步。
   - 在宿主下使用 `ArtifactData`（`get`、`list`、`query`、`set`、`update`、`delete`、`str_replace`、`batch`），独立模式下使用 `open-artifacts read-db` / `write-db`。
3. **结构化操作日志/节点库型（`sheets`、`docs`）**
   - 内容以结构化修订和操作流存储（Sheets 为 `sheet/edits.jsonl`；Docs 为带块/字符 ID 的标签页树）。
   - Agent 绝不直接手改底层 JSON，而是通过 `Artifact {action: "call", url, name: "read" | "update" | "batch" | ...}`（或独立 CLI 的 `read` / `update` / `batch`）操作。
4. **自由页面（`page`）**
   - 就是文件夹本身：`<root>/index.html` 是 Agent 整张写好的页面，旁边放它要用的文件。它没有自己的编辑器，数据通过声明的运行时能力保存（`db/`、`_blobs/`、`comments.json`）。
   - Agent 用文件工具（或 `Artifact {action: "publish", url, files}`）写 `index.html`，用 `publish` 的 `capabilities` 参数声明能力。

所有类型共用 `<root>/_blobs/`（通过 `upload` 写入的内容寻址附件）、`<root>/comments.json` 和 `<root>/history/`。

在页面里写的评论或回复，按 UTF-8 最多 4,096 个字节（`COMMENT_TEXT_BYTES`，和 claude.ai 的评论框一样；中文约 1,300 字）。输入和粘贴到 4,096 个字符就停；按字节算超长的评论不会发出，页面提示 “That comment is too long.”，草稿保留。文档（docs）的评论按字符计，框下有计数（4,000），超过 4,096 个字节时同样不发。Docs 的 Ask Agent 发的是一条评论，所以限长和评论一样，`@Agent ` 也算在内。

编辑器自己的 Ask 输入框（Slides、Design、Design System、Whiteboard、Sheets、Data）和 Shell 的 Ask 一样：去掉首尾空白后按 UTF-8 最多 8,000 个字节（中文约 2,600 字）。超长的请求不会发出，页面提示 “That’s too long to send.”，草稿保留；发送失败时草稿也保留。用户的字不会被截断，编辑器附在后面的内容（选区、当前页）也不会。白板的光标聊天是短气泡，到 500 个字符就停。

### 用你自己 AI 模型的编辑器

内置编辑器可以像页面一样，调用你在这台电脑上配好的模型来源（Shell 的 AI 模型面板）。目前 Sheets 已经支持：单元格菜单里的 **Suggest tools**，用一句话写公式、条件格式规则和图表，版本摘要，以及导出 `.xlsx` 时给图表写的说明。你自己发起的第一次请求会弹出 Shell 的授权对话框，选一个来源并允许这个作品（或这个类型、或全部作品）；导出带图表的 `.xlsx` 时也会在这个对话框里先问你，这一步不调用模型。编辑器在后台发起的请求不会自己弹框，要等作品获得允许后才发出。Shell 的 AI 标记会统计调用次数。访客的编辑器不会发起请求，设了 `OA_SAMPLE=off` 的站点和较旧版本的 Open Artifacts 里也没有这些功能。在站点上，编辑器用的是看的人自己的 key：在同一个对话框里添加，存在他的浏览器里（见[放到站点上](hosting.zh-CN.md#调用模型的页面和编辑器)）。

### 导出的文件存到哪里

在页面里发起的导出（PowerPoint、图片、视频、Word 文件）会存到你面前这台设备上。

| 页面开在哪里 | 文件去哪里 |
| --- | --- |
| 运行 Open Artifacts 的那台电脑上的浏览器 | 那台电脑的 Downloads 文件夹。 |
| Agent 应用自己的视图里 | 同一个文件夹，并把路径告诉应用：这类视图常常不声不响地丢掉下载。 |
| 另一台设备上的浏览器（Open Artifacts 在服务器上，经端口转发或代理访问） | 这个浏览器自己的下载，存到哪里、要不要弹另存为，都听浏览器的设置。 |
| 站点上，或别人分享给你的链接 | 你的浏览器自己的下载。 |

Open Artifacts 只凭确定的迹象判断「另一台设备」：运行它的电脑没有屏幕（没有显示环境的 Linux），浏览器的操作系统和那台
电脑不同，或者页面地址不是那台电脑自己的地址（`127.0.0.1`、`localhost`）。隧道两头是同一种系统时，这几样都看不出来：
在那边启动 daemon（或启动它的 Agent 应用）时加上 `OPEN_ARTIFACTS_DOWNLOADS=browser`，所有导出就都由浏览器下载。
`OPEN_ARTIFACTS_DOWNLOADS=folder` 则相反，所有导出都留在那台电脑的 Downloads 文件夹。Agent 发起的导出（`export`、
快照）不是页面的导出：文件去 Agent 指定的地方。

## 跨类型协同工作流

- **Design System → Design / Slides / Data / Motion**：一次建好品牌设计系统（`design-system`），之后做界面设计、演示文稿、数据看板或宣传动画时，只要告诉 Agent“用我们的 XX 设计系统”，Agent 就会自动安装它的 tokens、字体和（针对 Design 的）实时组件包，编辑器里的配色与字体选择器也会同步展示品牌规范。
- **自己做的类型**：因为每个类型都是包含 `artifact-type.json` 的独立文件夹，你也可以自己做：`open-artifacts types new <id>`（或首页**设置 → 类型**里的 **新建类型**）生成一个拿来就能用的类型，`open-artifacts types from <page 作品 | 保存下来的页面>` 把页面（或从 claude.ai 保存下来的页面）变成类型，`open-artifacts types check` 指出哪里有问题。项目里的类型在信任项目之前是受限的（和安装的类型一样）；任何类型都可以停用。`open-artifacts types publish <id>` 把自己做的类型放到 Node 网站上，这样它的作品也能发布到那里。详见 [自己做作品类型](custom-types.zh-CN.md)。Agent 可通过 `Artifact {action: "list", scope: "types"}` 动态发现全部可用类型。

## 各类型详细指南

- [Slides（幻灯片）](types/slides.zh-CN.md) — 16:9 / 4:3 演示文稿、演讲者备注、逐项动画、全屏演示、面板和照片的多边形裁剪、导出 PDF/PPTX
- [Design（设计画布）](types/design.zh-CN.md) — 由实时 `.dc.html` 画板组成的无限画布、可点击原型、响应式与打印导出
- [Design System（设计系统）](types/design-system.zh-CN.md) — 品牌手册、多主题令牌与对比度检查、实时组件预览、素材分组
- [Whiteboard（白板）](types/whiteboard.zh-CN.md) — 多人共享无限白板、便利贴、图形、智能箭头、手绘、表格、交互网页嵌入
- [Sheets（电子表格）](types/sheets.zh-CN.md) — 多工作表表格、Rust/WASM 公式引擎、筛选表、图表、交互控制面板、XLSX/CSV
- [Data（数据看板）](types/data.zh-CN.md) — 连接 MCP 数据源/本地文件/实时计算的交互看板、Sources 溯源与 Remix 重构
- [Docs（协作文档）](types/docs.zh-CN.md) — 多标签页活文档、智能芯片、修订建议、Mermaid 图表、Word/PDF 导入导出
- [Motion（短动画）](types/motion.zh-CN.md) — 按时间渲染的 HTML/CSS/JS 动画短片、合成配乐、旁白字幕、手动微调、MP4/GIF 导出
- [Page（自由页面）](types/page.zh-CN.md) — Agent 自己写的 HTML 页面，按声明开放运行时能力（数据库、上传、评论、实时消息、模型、连接器工具）
