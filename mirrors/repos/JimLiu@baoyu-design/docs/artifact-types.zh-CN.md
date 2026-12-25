# Artifact 类型总览

[English](artifact-types.md)

Open Artifacts 内置了 **9 种 Artifact 类型**。每种类型都包含一套清晰的本地文件格式、一个专属交互式网页编辑器、锚定评论、版本历史、导出能力，以及一份独立的 skill（`artifact-types/<type>/SKILL.md`），让任何 AI Agent 都能按规范创建和修改它。唯一的例外是 `page`：Agent 整张写好的自由 HTML 页面，没有自己的编辑器和导出。

[模板](templates.zh-CN.md)建在这些类型之上，比如一份周报、一套公司风格的演示文稿、一篇播客导读。用它做出来的作品在
那个类型的编辑器里打开，编辑和导出一样不少；模板加上的是 Agent 要走的步骤、要守的风格，有时还有起步内容。一句话
就能做一个，可以导出成 `.zip` 文件分享，也可以放进 GitHub 仓库。

[给作品改名](library.zh-CN.md#给作品改名)会同时更新编辑器保存的标题。`page` 的 HTML 保持原样，以后修改网页的 `<title>` 可以再次改名。

## 9 种内置类型一览

| 类型 ID | 详细指南 | 适用场景 | 存储方式与标识文件 | 支持导入 | 支持导出 | 支持设计系统 |
| --- | --- | --- | --- | --- | --- | --- |
| `slides` | [Slides 幻灯片](types/slides.zh-CN.md) | 演示文稿、融资推介、分享讲稿、汇报 PPT | 项目文件（`project/deck.json`） | PowerPoint（`.pptx`）、PDF、图片、视频、音频、字体；claude.ai 上分享的幻灯片（用它的链接） | 通过 **Download** 下载 PDF、PPTX、HTML（支持页码范围）、PNG | 支持 |
| `design` | [Design 设计画布](types/design.zh-CN.md) | UI 界面、落地页、App 原型、可点击交互原型、海报、印刷品 | 项目文件（`project/canvas.json`） | 图片、视频、字体、CSS/JS；claude.ai 上分享的设计画布（用它的链接） | PNG、JPEG、PDF、HTML（含 Figma 采集页、Entire project (.zip)，项目太大时分成几个编号的 zip） | 支持 |
| `design-system` | [Design System 设计系统](types/design-system.zh-CN.md) | 可搜索的品牌手册、主题令牌、字体规范、独立 HTML 页面、组件预览、分组素材 | 项目文件（`project/design-system.json`） | 代码仓库、设计稿文件、品牌素材、受支持的设计系统公开分享链接 | 安装到其他作品（`tokens.css`、`manifest.json`、`api/`），或下载整个文件夹的 ZIP 包 | —（作为来源） |
| `whiteboard` | [Whiteboard 白板](types/whiteboard.zh-CN.md) | 头脑风暴、复盘、流程图、架构图、思维导图、工作坊 | 实时文档库（`db/board/meta.json`） | 图片、SVG、交互网页嵌入 | PNG、流动箭头的 GIF 动图和 MP4 视频（及 `.zip` 归档） | 否 |
| `sheets` | [Sheets 电子表格](types/sheets.zh-CN.md) | 预算表、进度追踪、排期表、记录清单、带公式的财务模型 | 工作簿操作日志（`sheet/sheet.json`） | CSV | XLSX、CSV（及 `.zip` 归档） | 否 |
| `data` | [Data 数据看板](types/data.zh-CN.md) | 实时看板、KPI 记分卡、可独立嵌入的交互图表、周期报告与滚动叙事 | 实时文档库（`db/dash/meta.json`） | CSV、TSV、JSON、文本、Excel（经 Agent 转换）、实时 MCP 连接器 | PDF、HTML、JSON（及 `.zip` 归档） | 支持 |
| `docs` | [Docs 协作文档](types/docs.zh-CN.md) | 方案、规格说明、计划书、报告、手册、备忘录、会议纪要 | 多标签页块/字符库（`doc/doc.json`） | Markdown、纯文本、Word（`.docx`）、PDF | Markdown、纯文本、Word（`.docx`）、PDF、HTML（及 `.zip` 归档）；在站点或分享的副本里可以 **Copy HTML**；可[发到](send.zh-CN.md)公众号草稿箱、飞书或 Google Docs | 否 |
| `motion` | [Motion 短动画](types/motion.zh-CN.md) | 动画故事、录屏演示、发布短片、科普动画、片头片尾和 GIF | 实时文档库（`db/film/meta.json`） | 图片、字体、音频、视频、影片源码 ZIP，可选录屏和相机录制 | MP4、GIF，可选 MOV、独立 HTML 和含 SRT 字幕的源码 ZIP | 支持 |
| `page` | [Page 自由页面](types/page.zh-CN.md) | 其他类型都不合适的小型交互页面：小部件、小工具、计算器、小游戏、解释页、投票和清单；按网址翻译、复刻或保存副本的网页 | 文件夹本身（`index.html`，能力声明在 `.artifact.json`） | 页面要加载的任意文件；claude.ai 上分享的网页（用它的链接）；在本机按网址镜像的网页（`capture`） | —（可发布到 Node 或 Cloudflare 站点） | 否 |

将 PowerPoint 或 PDF 文件拖入空白的 [Slides 演示文稿](types/slides.zh-CN.md) 即可导入。PowerPoint 版式可复用，PDF 的每页会转为图片。如果只保存了部分页面，点击 **导入剩余部分** 并重新选择原文件即可继续。可编辑的 PowerPoint 可保留分步动画的时序，离线 HTML 可播放自定义转场。

Design 页面上的画板较多时，点击预览即可优先加载对应的画板。
在缩放菜单里打开**画布帧率**（Canvas FPS），可查看平移或缩放时的画布帧率和最大帧间隔。

在 Design 里，可以用浮动工具栏设置文字格式，打开「属性 → 调整」预览选中元素的效果。原型运行时也能缩放和平移。制作[多屏原型](types/design.zh-CN.md#多屏原型)时，可以单独编辑每一屏，从 Main 播放完整流程。Design 还支持拖框评论。评论框随对应布局移动或缩放，Agent 可以读到留言时框内元素的摘要。

在 Design、白板、幻灯片、表格和文档的工具栏上双指捏合，默认只缩放内容，工具栏大小不变。评论模式下的标注工具栏也一样。
Motion 还可以按时切换一组标题卡，或在转动的地球上画出行程。开启麦克风降噪后，新录音会在本机处理。

在 Motion 中，可以分别捏合缩放时间线和并排显示的版本网格。这些编辑器的顶部标题栏都不响应捏合。

在 Motion 中，可以用画面下方的场景卡片找到镜头，在卡片上点一下或拖动就能移动播放头，拖过的一段还可以评论或循环播放，评论以图钉显示在卡片上方。编辑工具在时间轴下面。从顶栏打开「版本历史」即可预览旧版，恢复后会多出一个新版本。Page 内置的助手和下载工具也遵循所有者的分享设置。

### 不经 Agent 新建

首页「新建」下面的类型图块列出全部内置类型（Open Artifacts Desktop 的首页标签把内置类型按开始方式分成两组）。点一个图块，就新建一份这个类型的未命名作品并打开它。Docs、Sheets、Whiteboard、Slides、Design System 可以直接开始：建好时就带着该类型的初始文件，直接进入编辑器，由你自己动手写；Design System 的欢迎页上，「Start by hand」会带你到各个分区去添加颜色、字体和间距。在 Motion 的空白编辑器里，可以先加标题、形状、视频或录制一段画面，也可以把影片交给 Agent 来做。Design、Data 和 Page 要由 Agent 开始搭建。在「要做什么？」里写上要做的东西（主题、内容、给谁看、品牌），再在「交给一个 Agent」下选好由谁来做，点「交给它」：可以是某个 Agent 应用里现在在线的会话，也可以在一个能新建会话的 Agent 应用里「新建会话」：已连接的应用（比如 DeepSeek Harness），或者正在运行的 Antigravity。新建会话时，如果这个应用列出了它的模型，选择框下面还可以选模型和推理强度（应用有推理强度可选时才会列出）：默认是该应用自己的默认值（应用没有指明默认值时是「默认模型」，由应用自己决定用哪个），你上次为这个应用选的会记住，下次直接沿用。这个会话会收到你写的内容和这份作品，页面会显示它已接手，第一个文件写好后作品就显示在这里。「问 Agent」面板会自动在页面旁边打开（你关掉之后它就不再自动打开）。作品还没有会话拥有时，面板的输入框也能交接：输入框下面是同一个选择框，「交给它」取代了「发送」，你在这里写的内容会随作品一起交给选中的会话（按回车也一样）。已经写了内容但没有会话拥有的作品也是这样。选择框里还有「最近的会话」一组：你最近用过、并且 daemon 能通过应用自己的命令行唤醒的会话，比如 Antigravity 正在运行时你在里面的对话；选中其中一个，它会收到一条让它接手这份作品的消息，应用收下这条消息后，它就成为作品的所有者。有会话接手之后，就在这个面板里看 Agent 的进展、继续补充。「发送」旁边是同一个选择框，决定发给谁：默认是作品当前的会话，也可以改选别的会话或新建一个，作品就转到那边去（原来的会话不在了时很有用）。没有在线会话时，在某个 Agent 应用里开一个会话，把选择框下面的提示粘贴进去（「复制」）：你写的内容会放在提示前面。什么都没写、标题也看不出来时，Agent 会先问你要做什么。可以直接开始的那几类空作品，在 Shell 里也会多一个「从空白开始」按钮，点它不改变作品的归属。在这台电脑上做的类型（模板）在首页图块下面的「模板」一栏里，和 Design 一样建好时是空的，等 Agent 来做。在首页新建的作品不属于任何 Agent 会话，直到有会话接手。

## 应该选哪种类型？

评审[幻灯片](types/slides.zh-CN.md)时，点击缩放百分比，选择 **Check layout**，再点检查结果查看对应位置。复制单页链接后，即使有人调整了顺序，链接仍会打开原来那一页。

无论是用户还是 Agent，都可以用以下原则快速选型：

- **Slides 还是 Docs？** 需要按页展示（16:9 或 4:3）、配合演讲者备注和逐项动画做汇报时选 **`slides`**；需要长文阅读、多标签页方案/规格、修订建议或导出 Word/Markdown 时选 **`docs`**。
- **Design 还是 Whiteboard？** 关注视觉质感、像素级 UI 排版、字体细节、可点击高保真原型或海报打印时选 **`design`**；需要空间化发散讨论、贴便利贴、画流程图/架构草图、多人自由协作时选 **`whiteboard`**。
- **Data 还是 Sheets？** 需要管理层看板、定制 d3 可视化、滚动叙事报告，或直连 MCP 数据源自动刷新数据时选 **`data`**；需要单元格网格、电子表格公式、带筛选的数据表、下拉菜单或交付 Excel（`.xlsx`）时选 **`sheets`**。
- **Motion 还是 Slides？** 核心是时间轴动效、节奏编排、配乐/旁白以及导出 MP4 或 GIF 时选 **`motion`**；需要演讲者手动翻页控制节奏时选 **`slides`**。
- **最后才选 Page**：只有上面的类型都不合适时才选 **`page`**：Agent 写成一张 HTML 页面的小型交互内容（小工具、计算器、小游戏、解释页），按声明开放运行时能力。给出网址要翻译、复刻或保存副本的网页也用 `page`：Agent 把原网页自己的图片、SVG、字体、样式表和脚本搬过来，而不是重画。
- **先建 Design System**：如果已有品牌规范、前端组件库，或要持续产出多份同一品牌的视觉作品，建议先做一份 **`design-system`**，之后 **`design`**、**`slides`**、**`data`** 和 **`motion`** 都能一键安装并复用同一套配色、字体和组件。

> **给 Agent 的提示：** 如果用户没有在 `/open-artifacts` 后指定类型 ID，调用 `Artifact {action: "quickstart", intent: "<用户意图>"}`，请求精确点名了某个类型时，daemon 直接返回它，并在 `related` 中列出可复用的现有作品（例如已有的 `design-system`）；否则返回一份 `catalog`，已安装的模板和类型各一行：选对得上的那一行，用它的 id 作为 `type` 再调一次 quickstart。

## 数据存储模型（面向 Agent 与开发者）

Open Artifacts 内部有三种存储模式，外加自由页面，了解它们就能立刻知道 Agent 该如何读写对应类型：

1. **项目文件型（`slides`、`design`、`design-system`）**
   - 内容以易读文件存放在 `<root>/project/` 下（索引 JSON + HTML/CSS/Markdown/tokens）。
   - Agent 直接使用常规文件工具写入 `<root>/project/`（或调用 `Artifact {action: "publish", url, files}`），并用 `Artifact {action: "call", url, name: "check"}` 校验。
   - Design 组件可以[接收其他画板传来的属性和内容](types/design.zh-CN.md#向组件传递数据和内容)。
2. **实时 JSON 文档库型（`whiteboard`、`data`、`motion`）**
   - 内容以小型 JSON 文档存放在 `<root>/db/<collection>/<id>.json`，通过 `@openartifactsai/live-store` 实时同步。
   - 在宿主下使用 `ArtifactData`（`get`、`list`、`query`、`set`、`update`、`delete`、`str_replace`、`batch`），独立模式下使用 `open-artifacts read-db` / `write-db`。
3. **结构化操作日志/节点库型（`sheets`、`docs`）**
   - 内容以结构化修订和操作流存储（Sheets 为 `sheet/edits.jsonl`；Docs 为带块/字符 ID 的标签页树）。
   - Agent 绝不直接手改底层 JSON，而是通过 `Artifact {action: "call", url, name: "read" | "update" | "batch" | ...}`（或独立 CLI 的 `read` / `update` / `batch`）操作。
4. **自由页面（`page`）**
   - 就是文件夹本身：`<root>/index.html` 是 Agent 整张写好的页面，旁边放它要用的文件。它没有自己的编辑器，数据通过声明的运行时能力保存（`db/`、`_blobs/`、`comments.json`）。
   - Agent 用文件工具（或 `Artifact {action: "publish", url, files}`）写 `index.html`，用 `publish` 的 `capabilities` 参数声明能力。
   - 声明 `comments` 后，用户可以点击页面或用 Tab 和 Enter 写评论。自行绘制内容的页面可以为[讨论和草稿](types/page.zh-CN.md#评论在哪里)定位图钉。
   - 给文本框设置稳定的 `id`，便于[实时更新](types/page.zh-CN.md#核心功能)时保留当前输入框里的草稿和选区。
   - 声明了 `camera`、`microphone` 等设备后，用户允许了页面才能使用（见 [Page](types/page.zh-CN.md#核心功能)）。

所有类型共用 `<root>/_blobs/`（通过 `upload` 写入的内容寻址附件）、`<root>/comments.json` 和 `<root>/history/`。

在页面里写的评论或回复，按 UTF-8 最多 4,096 个字节（`COMMENT_TEXT_BYTES`，和 claude.ai 的评论框一样；中文约 1,300 字）。输入和粘贴到 4,096 个字符就停；按字节算超长的评论不会发出，页面提示 “That comment is too long.”，草稿保留。文档（docs）的评论按字符计，框下有计数（4,000），超过 4,096 个字节时同样不发。Docs 的 Ask Agent 发的是一条评论，所以限长和评论一样，`@Agent ` 也算在内。也可以直接在评论框或回复框里从剪贴板粘贴一张参考图片或截图（包括 `page` 作品）：图片会随讨论保存在 `_comments/` 下，并在发给 Agent 时一并附带。

编辑器自己的 Ask 输入框（Slides、Design、Design System、Whiteboard、Sheets、Data）和 Shell 的 Ask 一样：去掉首尾空白后按 UTF-8 最多 8,000 个字节（中文约 2,600 字）。超长的请求不会发出，页面提示 “That’s too long to send.”，草稿保留；发送失败时草稿也保留。用户的字不会被截断，编辑器附在后面的内容（选区、当前页）也不会。白板的光标聊天是短气泡，到 500 个字符就停。从这些输入框发出的请求也会出现在 Shell 的「问 Agent」面板里，显示你的原话，Agent 的回复就在下面。按钮发出的请求（如 **Ask agent to fix**）不在那里列出，评论的回复仍在评论线程里。

在 Shell 的「问 Agent」面板里，按 **Enter** 发送或交接，按 **Shift+Enter** 或 **Alt+Enter**（Mac 上为 Option+Enter）换行。一条消息最多可以加 4 张图片（PNG、JPEG、GIF 或 WebP，每张最多 20 MB）：点图片按钮、粘贴，或拖到输入框上；带图片的消息也要写几句话。Agent 收到的是这台电脑上的图片文件，Ask 记录里你的消息会列出图片名。只有这台电脑上的 Shell 能加图片，云端宿主上不行。拖动面板左边缘可以调宽或调窄（360 到 720 像素，最多占窗口的四分之三）；也可以聚焦边缘后用方向键（按住 Shift 一次挪得更多）、**Home** 和 **End**；双击边缘回到最初的宽度。宽度对所有作品都记住。收起面板会保留草稿和你选的会话、应用、模型与推理强度。如果所选项已不可用，需要重新选择后才能发送。交接过程中重新打开面板，可以继续写，但要等交接完成后才能再次发送。刷新页面或切换作品会清空草稿。

把空作品交给本地会话时，Agent 会收到你的需求和接手作品的操作说明。「问 Agent」的历史记录里只显示你写的需求，在新标签页打开也是如此。

### 用你自己 AI 模型的编辑器

内置编辑器可以像页面一样，调用你在这台电脑上配好的模型来源（Shell 的 AI 模型面板）。目前 Sheets 已经支持：单元格右键菜单里的 **Suggest tools**（推荐格式工具，选中后才应用），用一句话写公式、条件格式规则和图表，版本摘要，以及导出 `.xlsx` 时给图表写的说明。你自己发起的第一次请求会弹出 Shell 的授权对话框，选一个来源并允许这个作品（或这个类型、或全部作品）；导出带图表的 `.xlsx` 时也会在这个对话框里先问你，这一步不调用模型。编辑器在后台发起的请求不会自己弹框，要等作品获得允许后才发出。Shell 的 AI 标记会统计调用次数。访客的编辑器不会发起请求，设了 `OA_SAMPLE=off` 的站点和较旧版本的 Open Artifacts 里也没有这些功能。在站点上，编辑器用的是看的人自己的 key：在同一个对话框里添加，存在他的浏览器里（见[放到站点上](hosting.zh-CN.md#调用模型的页面和编辑器)）。

### 用你自己的来源生成声音、图片和视频

这台电脑上的每个类型都可以用你在**设置 → 模型**里（或用 `open-artifacts media`）设置的来源生成的语音、转写、图片、配乐、音效和
视频片段。Agent
每次拿到一个类型的说明时（新建作品、接手作品、读这个类型），说明开头都有一小节，写明现在能生成什么，每一种一行；回答里还带着
同样内容的 `media` 字段。类型不用为此声明任何东西；在另一台电脑上运行的类型没有这一节：媒体只在这台电脑上生成。Agent 调用作品的
`media` 动作，文件存为作品的上传。Agent 所在应用自带的工具排在前面（它做不到的由你的来源来做，除非你让某一种总用你的来源）；
两样都没有时，Agent 用别的工具，或者不用它：影片里把字打在画面上，其他类型自己画，或者
不放图（见[媒体](settings.zh-CN.md#媒体声音图片和视频)）。

每个内置类型的说明都写了它把每一种用在哪里：Motion 录旁白、转写录音；Slides、Docs、Design 和 Whiteboard 在内容需要时生成
一张图；任何类型都可以先把一段录音或视频转成文字，再变成自己的内容。配乐、音效和视频片段也一样：Motion 把配乐铺在影片下面，
把音效放在配乐里没有对应声音的节点上，把生成的镜头当素材放进场景；Page 播放它们；Slides 和 Docs 在某一页或正文需要时放一段短片。
视频要几分钟，按任务回答。`artifact-type.json` 里的 `"media"`（Motion 的是
`["speech", "transcript", "image", "music", "sfx", "video"]`）不决定类型能用什么：它只让这几种在那一节里排在前面，并让**设置 → 模型**在每一种下面列出这个类型。

### 导出

**导出**在分享面板底部，每种格式只有一行，放不下的在**更多格式**里（包括**整个文件夹（.zip）**）。点一行就按常用设置导出；一种格式有几种导法时（PDF 的纸张、PowerPoint 的字体、存哪些画板），那一行会写明现在用的是哪一种，点行尾的箭头可以换别的。文档的导出页还列出可以[发送到](send.zh-CN.md)的地方。

### 导出的文件存到哪里

在站点实时分享的作品中，所有者关闭查看者导出后，查看者的分享面板和编辑器会收起导出入口。内置工具在开始渲染前和交付文件或打印前都会核对权限。这个开关也管 Page SDK 下载和打印。浏览器自身的命令和截图仍可用。局域网访客不能写入宿主电脑的下载目录。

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
- **模板**：把一种做法变成模板，建在上面任何一个类型之上。用一句话说清每份作品要做成什么（`/open-artifacts new-template`，
  或首页**模板库**里的**做一个自己的模板**），Agent 会写好模板、检查它，并做一个示例。分享时点**导出**（一个 `.zip` 文件），
  或放进 GitHub 仓库；别人用**安装类型**或 `open-artifacts types install <文件 | 文件夹 | owner/repo[/路径]>` 安装。
  详见[模板：制作、分享与安装](templates.zh-CN.md)。
- **自己做的类型**：因为每个类型都是包含 `artifact-type.json` 的独立文件夹，你也可以自己做：`open-artifacts types new <id>`（或首页**设置 → 类型**里的 **新建类型**）生成一个拿来就能用的类型，`open-artifacts types from <page 作品 | 保存下来的页面>` 把页面（或从 claude.ai 保存下来的页面）变成类型，`open-artifacts types check` 指出哪里有问题。项目里的类型在信任项目之前是受限的（和安装的类型一样）；任何类型都可以停用。`open-artifacts types publish <id>` 把自己做的类型放到 Node 网站上，这样它的作品也能发布到那里。详见 [自己做作品类型](custom-types.zh-CN.md)。Agent 可通过 `Artifact {action: "list", scope: "types"}` 动态发现全部可用类型。

## 各类型详细指南

- [Slides（幻灯片）](types/slides.zh-CN.md) — 多画幅比例演示文稿、原生可编辑图表、结构化图示、Animate 与 Layers 面板、标尺参考线、富文本备注、PowerPoint/PDF 导入、全屏演示、多边形裁剪、导出 PDF/PPTX/HTML
- [Design（设计画布）](types/design.zh-CN.md) — 用分区整理画板，跨页查找替换名称和文字，预览视频，在原型中搜索屏幕，导出屏幕预览或印刷稿。
- [Design System（设计系统）](types/design-system.zh-CN.md) — 品牌手册、多主题令牌与对比度检查、实时组件预览、素材分组
- [Whiteboard（白板）](types/whiteboard.zh-CN.md) — 多人共享无限白板、便利贴、图形、智能箭头、手绘、表格、交互网页嵌入。浮动工具栏的「列表」菜单可添加或去掉项目符号和编号。蜡笔、斜头马克笔和水彩笔支持压感和倾角。可以在整幅画或单个图层上涂改、换色，也能隐藏或清除涂改。刷新标签页后会恢复原来的页面和视图。
- [Sheets（电子表格）](types/sheets.zh-CN.md) — 多工作表表格、Rust/WASM 公式引擎、筛选表、图表、交互控制面板、XLSX/CSV
- [Data（数据看板）](types/data.zh-CN.md) — 追溯指标、按图表分享、选中单元格提问、跟随协作者和改编报告
- [Docs（协作文档）](types/docs.zh-CN.md) — 多标签页活文档、按标签页和标题导航的大纲、文档主题、浮动格式工具栏、图片裁剪、拖动行列、复制整张表格为 Markdown 或 PNG、智能芯片、修订建议、可编辑的图表和图注、SVG 和 Mermaid 图示、写作与审阅工具、Word/PDF 导入导出
- [Motion（短动画）](types/motion.zh-CN.md) — 用关键帧调动效，剪场景、录旁白，分组管理不同剪辑，导出单个场景或整部影片。
- [Page（自由页面）](types/page.zh-CN.md) — Agent 自己写的 HTML 页面，按声明开放运行时能力（数据库、上传、评论、实时消息、模型、连接器工具）。数据文件改动时可以保留当前视图，原地更新内容。在本机上还能在自己的某个元素里实时显示另一件作品或它的一部分
