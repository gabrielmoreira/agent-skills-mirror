# Page（自由页面）

[English](page.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Page** 是一张自由的 HTML 页面：Agent 自己写的一份完整文档，存成 Artifact 文件夹里的 `index.html`，它要加载的文件放在旁边。打开后是一张可以直接使用、也可以评论的本地实时页面。适合其他类型都不合适的小型交互内容：小部件或小工具、计算器、小游戏、解释页，以及能记住大家操作的投票、清单或报名表。也可以把你给出网址的网页翻译、复刻或留一份副本。

> **什么时候不用 Page：** 演示文稿用 [Slides](slides.zh-CN.md)，需要反复打磨的 UI 设计或落地页用 [Design](design.zh-CN.md)，基于数据的看板用 [Data](data.zh-CN.md)，文档用 [Docs](docs.zh-CN.md)，电子表格用 [Sheets](sheets.zh-CN.md)，动画短片用 [Motion](motion.zh-CN.md)。

## 核心功能

- **整张页面由你决定**：没有模板、框架或构建步骤。初始标题来自页面的 `<title>`。从[作品库改名](../library.zh-CN.md#给作品改名)会保留 HTML 原文，直到页面的标题确实变了才重新取名。
- **按声明开放运行时能力**：页面通过 `window.openArtifacts.use("db")`（`window.claude` 是同一个对象，为 claude.ai 写的页面可以照常运行；这类页面调用的 `room.sendToClaudeSession` 会像 `room.sendToAgentSession` 一样，送到这个作品的 agent 会话）取得小型共享数据库、文件上传、给访问者保存的文件、当前访问者、打开页面之间的实时消息、评论、你的某个模型来源（`sample`）和你的连接器里的工具（`mcp`）。只开放 Agent 声明过的能力，模型和连接器还要你亲自允许。
- **摄像头、麦克风等设备，你允许才给**：Agent 为页面声明后，页面可以使用你的摄像头、麦克风、语音识别、位置、运动传感器、MIDI 设备或共享屏幕。在第一次调用弹出的对话框里点 **允许** 之前什么都不会开；点了以后页面重新加载，再按一次页面上的按钮即可。标题菜单里的 **权限** 可以收回设备，或解除之前的 **拒绝**。屏幕共享没有单独的对话框，浏览器每次都会问你共享哪个屏幕。Open Artifacts Desktop 里，本机作品的页面可以使用摄像头、麦克风和位置，macOS 还会另外问你一次。MIDI 设备、屏幕共享、语音识别、运动传感器，以及站点上的页面，请在浏览器里使用。
- **实时更新**。`index.html` 或能力声明变化时，所有打开的视图都会保留滚动位置。正在输入的文本框只要有稳定的 `id`，即使标签页切到后台也能保留草稿和选区。如果新页面修改了默认值或主动填入了其他内容，则以新页面为准。敏感字段不保留草稿。Agent 做的表单会把你填过的每个字段放回去，但不包括密码、卡号和密钥。数据库写入会立即出现在每个视图里。页面可以把自己的状态交给下一个视图（`window.openArtifacts.hot`），也可以直接接收改动，省去重新加载。
- **回到上次读到的地方**：同一个浏览器里再次打开页面，会滚到上次读到的位置；指向某一节或某条评论的链接直接跳过去。位置按当时窗口顶部的内容找回，页面大改后可能略有偏差。记录只在你的浏览器里；卡片、嵌入框和别的应用里显示的页面不记。
- **实时显示你的其他作品**：页面可以在自己的某个元素里显示你的另一件作品（看板、文档、幻灯片、另一张页面）或它的一部分，显示的是正在运行的原作品（`embed`），不是 Agent 照着重画的副本；也可以设成只读。在这台电脑上和站点上都能用，嵌入的是同一处的作品。
- **可以链接到某个视图**：页面用 `#名字`（如 `#q3-costs`）区分视图时，切换视图会把这个名字写进 Shell 的地址，刷新或复制链接后打开的还是同一个视图。
- **按用途搜得到**：资料库的搜索和 Agent 的 `Artifact list` 除了标题，也会匹配页面的 `<meta name="description">`。
- **自带缩略图**：页面可以指定资料库和分享用的缩略图，深色模式可以另给一张（`<link rel="artifact-thumbnail" href="thumb.png">`）；你在[编辑缩略图](../sharing.zh-CN.md#标题和缩略图)里选的图仍然优先。
- **评论**：声明了 `comments` 后，评论线程保存在页面旁边，由 Agent 回复。
- **也能放到站点上**：发布到站点（自建 Node 站点或 Cloudflare）的页面，对分享到的每个人都能运行，每人各有一个自己的页面主机；数据库、评论和上传的文件与这台电脑双向同步。
- **用你自己的来源生成图片和声音**：Agent 可以用你在**设置 → 模型**里设置的来源生成页面的图片，或者页面要播放的一段语音（见[媒体](../settings.zh-CN.md#媒体声音图片和视频)）。文件放在页面文件夹的 `media/` 下。
- **用你自己的来源生成配乐、音效和视频片段**：设置了这些来源时，Agent 可以生成页面要播放的一段曲子、一个音效或一段短视频；页面自己在你使用时也可以要（`use("media")` 的 `music`、`sfx`、`video`），每种第一次会先问你。一段视频要几分钟，比图片贵。

## 使用方法（用户）

```text
/open-artifacts page 一个做菜用的计量单位换算器
/open-artifacts page 一个能记住每个人选择的团队午餐投票
/open-artifacts page 一个用 emoji 卡片的翻牌记忆小游戏
```

也可以直接用自然语言（"做个小工具""做个小游戏"）：不写类型词时，如果其他类型都不合适，Agent 会从 quickstart 的目录里选 `page`。

### 翻译或复刻一张网页

```text
/open-artifacts page 把 https://example.com/blog/post 翻译成中文，动画也要
/open-artifacts page 给 https://example.com/pricing 留一份离线也能看的副本
```

Agent 会把原网页搬过来，而不是照着截图重画：它在浏览器里打开网页，滚动到底让所有图片都加载出来，再把网页的图片、SVG、字体、样式表、视频和脚本下载到 Artifact 的文件夹里。动画随样式表一起过来；交互部件保留原网页的结构，数值和节奏取自原网页的脚本。只改你要求改的部分（翻译时就是文字），页面上会有一行注明原文并链接过去。做完后，Agent 会逐段对照原网页，告诉你哪些没能搬过来：图片里的文字、要靠原网站服务器才能运行的部分，或者超过 16 MB、Cloudflare 站点放不下的文件。副本里是别人的作品：它始终标明是副本，不会冒充原网站。

Agent 自己没有浏览器时，由 Open Artifacts 来抓取：你电脑上的无头 Chrome 打开网页（不带你的任何 Cookie 或登录状态），滚动到底，逐屏截图，再把网页的文件下载到作品文件夹里（见[镜像一张网页](#镜像一张网页capture)）。需要登录才能看的网页，抓到的会是它的登录页；遇到无头 Chrome 被网站拦下（HTTP 403）或需要登录时，也可以先用普通浏览器把渲染后的 HTML 存下来，再传 `html_file`（以及可选的 `collected_file`）给 `capture` 离线镜像资源。

### 把 claude.ai 上的网页搬过来

Claude 在 claude.ai 上不按类型做出的网页（HTML 作品）是一个自成一体的文档，所以 Open Artifacts 能在本机把它复制成一个 page 作品。先在 claude.ai 上把网页分享给任何拿到链接的人，再从它的 Share 菜单复制链接（`https://claude.ai/artifact/<id>`）。然后把链接贴给你的 Agent（“导入这个：https://claude.ai/artifact/…”），或者运行：

```bash
open-artifacts import https://claude.ai/artifact/<id>                      # 放进你的 Open Artifacts 文件夹
open-artifacts import https://claude.ai/artifact/<id> --folder ./quiz      # 放进你指定的文件夹
```

不用 Agent 的话，把链接粘贴到首页 **+** 菜单里的**从链接导入…**（`open-artifacts open`；Open Artifacts Desktop 里在标签栏的 **+** 菜单里，或者用**文件 > 从链接导入…**），再点**复制一份**：副本放进你的 Open Artifacts 文件夹并打开。有东西没带过来时，对话框会在打开副本之前先说明是什么，点**打开**再打开它。别的类型的 claude.ai 作品会在对话框里被拒绝，对话框也会说明 Claude 文档、表格、白板和数据看板该怎么搬过来。

- 副本是这台电脑上的一个新 page 作品，按网页的 `<title>` 命名（没有标题时叫 `claude-page`）；交给 Agent 做的话，它会为你打开。改它不会改动 claude.ai 上的任何东西。
- 网页必须公开分享，也就是分享给任何拿到链接的人；否则副本会被拒绝（`not_found`）。请它的所有者这样分享一下。
- 搬过来的：claude.ai 提供的那份文档，作为副本的 `index.html`，但去掉了 claude.ai 塞进去的运行时（紧跟在 `<head>` 后面、从 `<!-- frame-runtime -->` 到 `<!-- /frame-runtime -->` 的那一段；文件没写 `<head>` 时在文件最开头）。Claude 搭的网页如果在 `index.html` 旁边还有别的文件（比如脚本放在 `app.js` 里），这些文件会按原路径一起搬过来；其中每个 HTML 文件同样去掉那段运行时，每个文件都和 claude.ai 列出的大小与 sha256 核对。网页自己没写 `<head>` 时，保留 claude.ai 给它包上的那个。它从 claude.ai 上传素材里加载的图片和文件（`/_blob/<id>`）会变成副本自己的上传；claude.ai 上已经没有的会被略过，答复里会写明是哪个。在这里，网页用的是这台电脑的运行时：`window.claude` 和 `window.openArtifacts` 是同一个对象。
- 不搬的：网页在 claude.ai 上声明的能力、它存在那里的数据，以及评论。调用 `use()` 的网页，在这里声明能力之前，每个能力拿到的都是 `null`：答复会用一条说明讲清楚，由 Agent 声明网页需要的能力（见 [`capabilities` 参数](#capabilities-参数)）。
- claude.ai 通过它的运行时提供给网页的字体不会带过来：用这些字体的文字会换成别的字体显示。
- 能这样复制的有网页、[设计画布](design.zh-CN.md#把-claudeai-上的设计搬过来)、[幻灯片](slides.zh-CN.md#把-claudeai-上的幻灯片搬过来)和[设计系统](design-system.zh-CN.md#把-claudeai-上的设计系统搬过来)。Claude 文档、表格、白板和数据看板会被拒绝（`unsupported`）：它们的内容留在 claude.ai 上，链接分享出来的只是 Claude 的编辑器。答复会说明改用什么办法搬过来（见 [Docs](docs.zh-CN.md)、[Sheets](sheets.zh-CN.md)、[Whiteboard](whiteboard.zh-CN.md)、[Data](data.zh-CN.md)）。别的作品也会被拒绝，答复会说明它是什么。
- `https://claude.ai/code/artifact/<id>` 和网页的内容地址（`https://<uuid>.frame.claudeusercontent.com/…`）也可以；`#` 后面和 `?` 后面的部分会被忽略。
- 不会发出你的任何东西：不用登录，不带 cookie。任何一步失败都不会写下任何东西。claude.ai 要求做只有浏览器才能通过的验证时，这次就复制不了（`download_failed`），过一会儿再试。

## 使用方法（Agent）

- **类型 ID**：`page`（`type_url: "open-artifacts://type/page"`）
- **存储方式**：文件夹本身。`<root>/index.html` 是页面，旁边的其他文件按相对地址提供。`<root>/db/` 是数据库（每个文档一个 JSON 文件），`<root>/_blobs/` 是上传的文件，`<root>/comments.json` 是评论。声明的能力保存在 Artifact 记录和 `<root>/.artifact.json` 里。
- **运行方式**：由 `frame-host` 以页面模式提供，每个 Artifact 有自己的源（`<id>.frame.localhost`）。类型文件夹里没有 `index.html`，清单中写的是 `openArtifacts.style: "page"`。
- **来自网页**：要翻译、复刻或保存副本的网址一律搬原物，不重画。Agent 先读 `reference/from-a-page.md`：抓取浏览器渲染后的页面和它加载的每个文件，把图片、SVG、字体、样式表和脚本放进文件夹，只改要求改的部分，注明来源，再和原网页对照（见[翻译或复刻一张网页](#翻译或复刻一张网页)）。Agent 自己没有浏览器时运行 `capture` 动作，由它在本机完成抓取和下载（见[镜像一张网页](#镜像一张网页capture)）。
- **来自 claude.ai**：claude.ai 上公开分享的网页，用 `Artifact {action: "import", source: "https://claude.ai/artifact/<id>"}` 就能变成一个 page 作品，不声明任何能力。结果的 `notes` 说网页要用能力时，声明它用到的那些（`Artifact {action: "publish", url, capabilities: {…}}`）；有素材没搬过来时，`notes` 也会写明（见[把 claude.ai 上的网页搬过来](#把-claudeai-上的网页搬过来)）。

### 工作流与命令

| 任务 | 守护进程下（MCP 工具） |
| --- | --- |
| 创建并声明能力 | `Artifact {action: "publish", type_url: "open-artifacts://type/page", title, capabilities: {"db": true}, open: "after_first_write"}` |
| 写页面 | 用文件工具写入 `root`，或 `Artifact {action: "publish", url, files: {"index.html": "…"}}` |
| 修改能力声明 | `Artifact {action: "publish", url, capabilities: {…}}`（可以不带 files） |
| 读写数据库 | `ArtifactData {action: "list" \| "get" \| "set" \| "batch", url, …}` |
| 看一眼页面 | `Artifact {action: "call", url, name: "snapshot", args: {width?, height?, scheme?, scroll?, screens?, compare_capture?, hovers?, clicks?, wait_ms?, after_ms?}}` |
| 把一张网页镜像到文件夹 | `Artifact {action: "call", url, name: "capture", args: {source, width?, index?, html_file?, collected_file?, screens_dir?}}` |
| 生成图片或一段语音 | `Artifact {action: "call", url, name: "media", args: {kind: "image", prompt, aspect?}}` 或 `{kind: "speech", lines: [{text}]}`。页面没有上传，文件落在它的文件夹的 `media/` 下，每个 `ref`（`media/image-1.png`、`media/line-001.mp3`）就是 `<img src>` 或 `<audio src>` 用的相对 URL |
| 生成配乐、音效或视频片段 | 同一个调用，`{kind: "music", prompt, seconds?}`、`{kind: "sfx", prompt, seconds?, loop?}` 或 `{kind: "video", prompt, seconds?, aspect?}`（视频按任务回答）；每个 `ref` 用在 `<audio src>` 或 `<video src>` 里 |
| 回复评论 | `ArtifactComments` |

Page 没有独立的类型 CLI：页面需要守护进程来提供。

### `capabilities` 参数

修改能力声明后，已打开的本地页面会重新加载，即使页面文件没有变化。

| 传入 | 含义 |
| --- | --- |
| 不传 | 保留当前声明。 |
| `{}` | 不声明任何能力：只剩 `artifact` 和 `permissions`。 |
| `{"db": true, "assets": {}}` | 从此以后的完整能力集合（替换之前的声明）。 |

`capabilities` 只适用于 page 类型的 Artifact，其他类型会返回 `invalid_argument`。值为 `true` 或一个选项对象（`false` 表示不声明）。`publish` 的结果会在 `capabilities` 中回显声明，并在 `notes` 中指出在本机只会返回错误的能力（`tts`、`paste`，以及只写了 `true` 的 `mcp`）、本机没有配置的已声明连接器，或不存在的能力。

设备类能力有 `camera`、`microphone`、`speech`、`geolocation`、`motion`、`midi` 和 `screenshare`（如 `{"camera": true}`；写成 `{"optional": true}` 是声明但从不询问）。页面用浏览器自带的接口调用它们，页面的 frame 只有在用户允许后才拿到这个设备，且只对这一件作品有效。允许过什么记在 `grants.json` 里（站点上记在访问者的浏览器里）。

本机提供的能力：`db`、`artifact`、`assets`、`downloads`、`comments`、`user`、`room`、`permissions`、`network`、`sample`、`mcp`。声明 `sample` 后，`await sample(prompt)` 请用户的某个模型来源写一段内容；用户要先在第一次调用弹出的对话框里允许这个页面，在此之前调用会以 `not_granted` 拒绝。`{"sample": {"images": true}}` 还允许调用带上图片，页面这一侧会先把图片缩小再发出。`permissions.state('sample')` 告诉页面能否不经询问直接调用，`permissions.request('sample')` 在调用前先询问，`permissions.manage()` 打开用户的 AI 模型面板；面板里同一分钟、同一错误码的拒绝合成一行，显示 ×N。写的时候仍能读文件的 Agent 应用命令行（Codex、Cursor）一次只能允许给一个页面，也从不默认选它。在站点上，`sample` 用的是看的人自己的 key：在同一个对话框里添加，存在他的浏览器里；设了 `OA_SAMPLE=off` 的站点返回 `tools_unavailable`（见[放到站点上](../hosting.zh-CN.md#调用模型的页面和编辑器)）。按工具逐个声明 `mcp` 后（`{"mcp": {"servers": [{"server": "github", "tools": ["search_issues"]}]}}`，Agent 应用借出的连接器写成 `host:<name>`），`mcp.callTool(server, tool, input)` 调用你配置的连接器里的工具；还有 `listTools`、`describeTool`、`watchTool`（定时轮询，从不询问）和 `invalidate`，只读工具的结果可以在当前视图里缓存。每个连接器在第一次调用时由你允许，只对这个作品有效；对话框会列出页面声明的工具。连接器没有标成只读的工具，每次调用都要你看过完整参数和它的大小后确认（只这一次、总是允许这个工具，或允许所有声明的工具）；参数超过 64 KB 的调用不弹对话框，直接以 `bad_request` 拒绝。一个作品同时只开一个确认框。焦点默认在“不允许”上，拒绝时调用以 `not_granted` 失败；点了“不允许”后的 30 秒内，同一个工具再调用会直接拒绝，不再询问。一个作品同时最多跑 4 个连接器调用，另有 16 个排队，每小时最多 3600 次；超出时以 `rate_limited` 拒绝。这时面板改名为 **AI 模型和连接器**：列出页面可以用的连接器和调用次数（从不记录参数或结果），并提供 **停止允许**。`permissions.state('mcp:<server>')` 不询问就能告诉页面结果。站点上不提供连接器，每次调用都以 `server_not_connected` 失败。声明 `network` 后，`await network.origins()` 返回宿主允许该类型访问的外部源，内置 page 类型返回空数组。数据库快照只读，同一监听器连续收到的快照会复用内容未变的文档对象。`embed` 不用声明：`embed.render(element, {slug: 'art_…#part'})` 在页面的一个 `div` 或 `section` 里实时显示同一台电脑或同一个站点上的另一件作品或它的一部分（最多 12 个；`editable: false` 设为只读，被嵌页面的写入一律拒绝；`input` 把 JSON 传给专门做来被嵌入的页面，它用 `embed.input()` 读取，用 `embed.emit()` 回话）；嵌入跑不起来的地方显示元素自己的子节点。每个能力的用法见 `artifact-types/page/reference/capabilities.md`，旁边附有 TypeScript 声明。

### 在站点上

站点运行页面时（它的 Link `hello` 带 `features.pages`），页面可以发布过去：`open-artifacts publish <id>`、自动发布，或者在
用户允许 Agent 发布时用 `Artifact share {cloud}`。旧版站点、或单域名模式（`OA_CONTENT_SAME_SITE`）的站点会以 `unsupported`
拒绝，页面留在本机。Cloudflare 站点和 Node 站点一样运行页面（见 [Page 作品](../hosting-cloudflare.zh-CN.md#page-作品)）。

- **在哪里运行**：作品的内容主机提供内层外壳（`art-<id>.<内容域名>/page/<页面令牌>/`），内层外壳再把页面放在这个访问者自己的
  页面主机 `art-<id>--<opaque>.<内容域名>` 上。页面主机只读地提供页面的文件；所有写入和能力调用都经过内层外壳。
- **权限级别**：查看者只读；评论者还能评论；编辑者还能写数据库和页面文件（frame 级别 `admin`）；所有者什么都能做。`db` 规则
  和本机一样生效。访客会标记为访客；页面能知道的名字和邮箱只限 `user` 声明允许的范围。
- **分享设置**对已打开的页面也生效。所有者关闭查看者导出后，查看者无法使用内置的打印或 PDF 导出，也无法通过页面 SDK 保存文件。
  评论者可以管理自己发起的讨论、删除自己的回复。编辑者和所有者可以管理全部讨论。查看者无法访问评论。
- **同步什么**：`index.html` 和旁边的文件、`db/`、`comments.json`、`_blobs/`，双向同步。能力声明单独同步：在本机改的会推到
  站点，所有者在站点上改的（站点的 MCP，只有所有者能改）会同步回来；打开的页面会按新声明重新加载。
- **网络**：由站点的 `OA_PAGE_NETWORK` 统一决定：`self`（默认）只能访问页面自己的源；`https` 还能访问任意 https 源，这时
  `network.origins()` 返回 `["https:"]`。`OA_PAGE_CDN_ORIGINS` 列出还可以加载脚本、样式表和字体的 CDN 源（默认不设）。
  在这台电脑上，内置 page 类型不按这套策略运行，所以从 CDN 加载的页面在本机能用，到站点上不一定能用。
- **站点上的媒体**：页面的 `media` 只为所有者和编辑者生成语音、转录稿、图片、配乐和音效，用他们存在自己浏览器里的 key，或站点的自有
  来源（主机插件）。从不生成视频：一段要几分钟，所以 `limits().video` 写明原因，调用以 `unsupported` 拒绝（由 agent 在电脑上
  生成，再同步过去）。其他人调用时以 `not_granted` 拒绝；站点设为 `OA_MEDIA=off` 又没有自有来源时没有 `media`
  （`use("media")` 是 `null`）。生成的文件存为页面的上传文件（`/_blob/…`），随 `_blobs/` 同步回来
  （见[自托管](../hosting.zh-CN.md#生成媒体的页面和编辑器)）。Agent 在这台电脑上生成媒体。
- **站点上没有的**：快照（图片）和其他类型一样，在这台电脑上从工作副本生成。只连了站点 MCP 的 Agent 拿到的是一个
  页面地址，只读，5 分钟内有效，用自己的浏览器打开（[远程 MCP](../connecting-agents.zh-CN.md#远程-mcp)）：`snapshot` 在那里接受
  `width`、`height` 和 `scheme`。`capture` 只在这台电脑上运行：站点回答
  `unsupported`，因为站点从不替 Agent 去抓取网页。
- **站点上的嵌入**：页面可以显示同一站点的另一件作品，每个访问者只看得到自己有权打开的那些；其余的被拒绝（`not_found`），
  元素显示它自己的文字。站点上的页面框不住站点本身，所以由 Shell 在页面上方、元素所在的位置画出被嵌入的作品：页面自己的
  菜单、弹层和固定的页头盖不住它。元素至少 160 × 120 px；嵌入要露出这么大、并且在原地停留半秒后才接受点击；在它上面
  滚动滚轮会滚动页面。页面上打开评论时，嵌入的作品会暂时隐藏。站点只在嵌入时才允许自己的应用框住作品（见[放到站点上](../hosting.zh-CN.md#嵌入其他作品的页面)）。

### Agent 须知

1. 写成一份自包含的文档：CSS 和脚本内联，或放在旁边的文件里；CDN 可能加载不到。新写的代码用普通脚本或模块，不打包、不压缩；已有构建步骤的项目保留它，把构建结果写进文件夹。
2. 写上 `<title>`（简短，英文标题只大写首字母，或者照用户自己写的名字），紧跟着写一个 `<meta name="description">`：两到四句平实的话，说明页面是什么、人在上面做什么、长什么样、还可能被叫作什么。每次修改页面都要让描述仍然属实，描述里不点任何人的名。
3. 用 `await window.openArtifacts.use(name)` 获取每个能力，并处理返回 `null` 的情况。
4. 需要长期保存或共享的状态放在 `db`，不要放在 `localStorage`。
5. 不要自己写 `.artifact.json`、`db/`、`history/`、`comments.json` 或以 `.`、`_` 开头的文件。
6. 页面里调用 `artifact.publish(html)` 时，只有在该视图加载后没有别人改过页面才会替换 `index.html`（否则返回 `conflict`）；之后所有视图都会重新加载。页面把自己的 `outerHTML` 发回来时，服务端注入 `<head>` 的运行时不会写进文件。
7. 要做设计：页面没有任何默认样式。写页面前先读类型自带的 `reference/design.md`（从主题和真实内容出发，颜色和字体写成 token 并配一套深色值，用系统字体或放在页面旁的字体文件，遵循层级亲密性与中英文混排规范，360px 宽也能用，加载完就是完整的，加载中和空状态都要设计）；画图示前读 `diagrams.md`，画图表前读 `charts.md`。
8. 交付前先看页面：`Artifact {action: "call", url, name: "snapshot", args: {width: 400, height: 900, scheme: "dark"}}` 返回页面的一张 PNG 的路径（见下文）；再读一次页面存下的数据，`name: "info"` 可以列出它的文件和能力声明。新建的小页面只改一轮、不反复（画图表的页面把这一眼用在图表上，以计算为主的页面可以把计算当作纯函数跑一次）；从已有网页搬过来的页面按 `reference/from-a-page.md` 逐屏对照（`compare_capture`、`hovers`、`clicks`、`after_ms`）。
9. 对于游戏、长表单等需要保留状态的页面，用 `hot.snapshot(() => state)` 登记要交接的状态，用 `hot.ready(start)` 启动。恢复输入框草稿时不会触发 `input` 事件。如果保存按钮等控件依赖输入内容，请用这两个钩子恢复表单并更新控件状态。还可以用 `hot.accept(update => …)` 让页面原地接收改动（[`hot`](../../artifact-types/page/reference/capabilities.md)）。例如，`update.changed` 里只有 `scores.json` 时，可以先调用 `update.adopt()`，再读取新比分，保留当前视图。有字段要填的页面，在 `<body>` 末尾放 `SKILL.md` 给出的保留字段脚本（每个字段都要有 `id`；密码、卡号这类机密字段，以及一改就会保存或发送的字段，不放进它的选择器）。如果字段状态由页面脚本自己管理，就改用 `hot` 自己交接，两者不要同时用。
10. 修改页面时，大家已经存下的东西必须还能读出来：保留 `db` 的数据形状、`localStorage` 的键和 id，或者把旧数据转换过来。超过约 100 KB 的数据放在页面旁边的 `.csv` 或 `.json` 文件里，用 `fetch` 读取。
11. 只有值得链接的视图才用 `#名字` 路由；`#comment-…`、`#sidebar`、`#settings`、`#customize`、`#upgrade` 和 `#downloads` 归 Shell 使用。
12. 用户要求时才加缩略图：在页面旁边放一张 PNG 或 JPEG（约 1200×630，不超过 1 MB），在 `index.html` 的前 8 KB 里用 `<link rel="artifact-thumbnail">` 指定，深色模式再加一个带 `media="(prefers-color-scheme: dark)"` 的。
13. 评论用元素的 `id` 指明它在什么上面，没有 `id` 就用选择器（见[评论在哪里](#评论在哪里)）：给大家会讨论的部分加上 `id`，改页面时保留它。
14. 要在页面里显示用户的某件作品，就嵌入它（`embed.render`，见 [`embed`](../../artifact-types/page/reference/capabilities.md)）：不要照着重画，也不要自己写 `iframe`。给元素写上嵌入跑不起来时用的文字或链接；类型作品要给元素设高度。
15. **生成媒体。** 说明开头写着现在能生成什么。只在页面需要时用图片或语音，用它的 `ref`（相对 URL）引用。每次调用花的都是用户的账户。

### 页面截图（`snapshot`）

`Artifact {action: "call", url, name: "snapshot", args?}` 在本机用无头 Chrome 把页面画出来，返回 `{image, images, width, height, scheme, bytes, outline, clickable, problems, note}`（带 `screens` 或 `compare_capture` 时还会返回 `screen_offsets`，带 `compare_capture` 时返回 `pairs`，带 `after_ms` 时返回 `motion`）；`image` 是 `<root>/_agent/snapshots/` 下一张 PNG 的路径（保留最近 40 张），`images` 列出它以及每次滚屏、悬停、点击或延时帧多拍出来的图。`outline` 列出这个视口里页面的主要部分（页眉、区块、标题、表格、表单、图片、按钮），每项带位置、大小、字体样式和文字。`clickable` 列出页面里能点的东西（标签页、按钮、复选框、选项、页内链接，以及其他显示成手形光标的元素），一行一个选择器，` — ` 后面是它上面的文字或状态。`problems` 列出人会看到的毛病：页面的文件没加载出来（图片、只在样式表里引用的字体、脚本，写明路径和状态码）、console 错误、脚本错误、页面能横向滚动、文字被所在的框截掉。当目录里存在 `_agent/capture/capture.json` 时，`problems` 还会做搬迁守卫检查：标出仍在向原网站发起的请求（忽略主动 `left_out` 的 iframe 等资源）以及抓进了 `assets/css/` 却从未被页面加载的样式表。运行时自己的请求不算在内；其他网站的文件因为本机连不上而失败时会注明，这时多半是本机离线，对看页面的人可能没问题。页面文字里看不见的字符（零宽字符、方向控制符、标签字符）都写成转义形式（`\u200b`）。页面外壳没有回答时不给 `outline`。所有页面型类型的作品都有这个动作，包括你自己做的类型。

| 参数 | 取值 | 默认 |
| --- | --- | --- |
| `width` | 320 到 3840 | 1440（`compare_capture` 时默认用原抓取宽度） |
| `height` | 240 到 2160 | 900（`compare_capture` 时默认用原抓取高度） |
| `scheme` | `light` 或 `dark`（页面的 `prefers-color-scheme`） | `light` |
| `scroll` | 截图前先滚到的纵向像素偏移（`>= 0`）或滚动到视野里的 CSS 选择器 | 顶部 |
| `screens` | `true`（最多 12 屏）或整数 `1`–`12`，从顶部到底部拍摄长页面：总高度不超过屏数上限时逐屏推进，更长时在顶部与底部之间均匀分布采样（不可与 `scroll`、`hovers`、`clicks`、`after_ms` 或 `compare_capture` 同时使用） | 无 |
| `compare_capture` | `true`，按 `_agent/capture/capture.json` 记录的视口尺寸与每屏纵向偏移拍摄，返回 `pairs: [{screen, y, original, current}]` 便于逐屏对比（不可与 `screens`、`scroll`、`hovers`、`clicks` 或 `after_ms` 同时使用） | `false` |
| `hovers` | 最多 10 个选择器（与 `clicks` 合计），用真实鼠标移动依次悬停，每次悬停后多拍一张 PNG | 无 |
| `clicks` | 最多 10 个选择器（与 `hovers` 合计），在页面里依次点击，每点一次多拍一张 PNG：`clickable` 里的一行（`role=tab[name="Pricing"]`，第二个匹配写 `role=button >> nth=1`），或 CSS 选择器 | 无 |
| `wait_ms` | 拍首张截图前额外等待稳定下来的毫秒数（0 到 5000） | 0 |
| `after_ms` | 首张截图后再等指定毫秒（100 到 5000）拍第二张 PNG，并返回 `motion: {after_ms, changed}` 验证画面是否真的动了 | 无 |

- **像鼠标一样悬停和点击。** 每个选择器找到的元素先滚到视口里，再在它的正中用真实鼠标事件悬停或点击；最多等 2.5 秒让它出现、可用（点击时）、不被遮挡，操作完给页面 0.7 秒反应再拍。`hovers` 先于 `clicks` 执行；第一个做不了的操作会写进 `problems`，后面的不再执行。操作带出来的毛病（处理函数里的脚本错误、打开的标签页里文字被截掉）写成 `after the actions: …`。
- **只读。** 截图是一个独立的访问者，看到的页面和你看到的一样：能读数据库、文件和评论，所有写入都会被拒绝。加载时就写数据的页面（访问计数、初始化数据），截图里显示的是写入被拒，而你自己打开时看到的是写入成功。
- **别人看不到它。** 它不会出现在其他打开的视图的参与者里，不会让它们重新加载，不会唤醒智能体；截图文件不会被页面访问到，也不会进入归档、副本或同步到站点。
- **不会一直等。** 页面画好后才拍；没有 `index.html` 的作品拍到的是空状态，8 秒内没启动的页面拍到的是“页面未启动”卡片。
- **只在本机。** 需要 Chrome、Chromium 或 Edge（可用 `OPEN_ARTIFACTS_CHROME` 指定）；没有时返回 `unsupported`。发布到站点的页面用本机的工作副本来画；站点不生成图片。

### 镜像一张网页（`capture`）

`Artifact {action: "call", url, name: "capture", args: {source, width?, index?, html_file?, collected_file?, screens_dir?}}` 把 `source`（`http` 或 `https`
地址）上的网页镜像到这个 page 作品的文件夹里，给自己没有浏览器的 Agent 用（`from-a-page.md`）。直接抓取模式下（只传 `source`），本机的无头 Chrome 以
`width`（320 到 3840，默认 1440）× 900 打开网页，等网络安静下来，滚动到底让懒加载的图片加载出来，从顶部起逐屏截图，再运行
`from-a-page.md` 里的收集脚本。然后下载网页展示的每个文件（`inPage` 列表），把样式表和渲染后的页面都指向这些本地副本。

如果网站拦住了无头 Chrome（HTTP 403 / 反爬检查），或者网页需要你在自己的浏览器里登录后才能看，可以先在普通浏览器里把渲染后的 HTML 存成文件（例如 `document.documentElement.outerHTML`，或 Chrome 的“网页，全部”HTML 连同旁边的 `_files/` 目录），也可以一并保存运行 `from-a-page.md` 收集脚本得到的 JSON 和逐屏 PNG 截图目录（`screens_dir`，可选放一份 `screens.json` 记录偏移 `[0, 900, …]` 或 `{width, height, offsets}`），再把 `html_file`（以及可选的 `collected_file`、`screens_dir`）传给 `capture`。此时 Chrome 只在 `about:blank` 解析已保存的 HTML，不再向原网站发网络请求；旁边的相对本地文件会被安全复制到 `assets/`，其余远程资源通过 Node 下载，原页截图会导入 `_agent/capture/screens/` 以便后续直接用 `snapshot` `compare_capture` 逐屏配对，样式表和 HTML 照常改写。

| 位置 | 内容 |
| --- | --- |
| `assets/css/`、`js/`、`fonts/`、`img/`、`media/`、`files/` | 网页的文件，按类型分放，用各自原来的文件名。每个样式表里的 `url(…)` 和 `@import` 都指向本地副本。 |
| `_agent/capture/source.html` | 渲染后的页面：每个 `src`、`srcset`、`href`、`poster`、`data` 和 `url(…)` 都指向本地副本（路径相对于作品文件夹，和 `index.html` 里的一样），脚本被关掉（`type="text/plain"`，原来的类型留在 `data-captured-type`），去掉了 `<base>`、`<meta>` 里的 CSP、`integrity` 和会去原网站加载的预加载提示；指向其他网页的链接保留原网站的地址。 |
| `_agent/capture/screens/01.png` 等 | 原网页从顶部到底部的多屏截图（直接抓取模式下最多 12 张，页面超过 12 屏时均匀覆盖至底部）。 |
| `_agent/capture/capture.json` | 收集脚本给出的列表、逐屏纵向偏移（`screens`）、脚本分类（`scripts: {app, third_party}`）、动效/悬停/图示线索（`motion`），以及写下的和没留下的每个文件。 |
| `index.html` | 只有 `index: true` 时才写；否则从不动它。 |

返回 `{url, title, lang, source, index?, written, left_out, screenshots, scripts, motion, manifest, counts, notes?, limits, note}`：
`written` 列出每个文件的路径、地址、类型和大小；`scripts` 把抓到的 JS 分成 `app`（站点自身业务/交互脚本）和 `third_party`（常见统计/客服/广告第三方脚本）；`motion` 汇总 `@keyframes`、`:hover` 规则与选择器、运行中的动画数、`:root` CSS 变量数以及主要图示/画布/视频区块；`left_out` 列出没留下的文件和原因 `reason`：`css_only`（只有在本页上
匹配不到任何元素的样式规则提到它）、`embedded_page`（iframe，保留原地址）、`private_address`、`too_large`、`total_limit`、`file_limit`、
`http_error`、`not_a_file`（该是文件的地方回的是 HTML 或 JSON：错误页或登录页绝不会被当成图片留下）、`wrong_type`、
`failed`、`timeout` 或 `not_saved`。返回里每个列表最多 100 项（多了会有 `truncated: true`），`capture.json` 里是全部。

- **限制。** 单个文件 16 MB（Cloudflare 站点能放的上限），总共 100 MB、400 个文件，整个过程约一分钟（`html_file` 上限 32 MB，`collected_file` 上限 16 MB）。直接抓取模式下回 HTTP 错误的网页，
  或者根本不是网页的地址，会被拒绝，并提示改用 `html_file` 交接模式。
- **不带走你的任何东西。** Chrome 用全新的配置启动；下载由这台电脑在浏览器之外完成，不带 Cookie，也不带登录信息。地址里
  带用户名或密码的会被拒绝。互联网上的网页
  如果指向这台电脑或本地网络上的文件（回环或私有地址，直接写的或经重定向到达的），一律不下载（`private_address`），和
  Chrome 自己的做法一致；本机提供的网页可以。在 `html_file` 模式下，相对本地同级文件只在解析后仍位于 `html_file` 所在目录内时才会被复制（绝不允许通过 `..` 或符号链接越界读取）。
- **不覆盖你改过的东西。** `_agent/capture/` 每次抓取都会被替换，从不对外提供，也不进入归档、分享或同步。`assets/` 里
  之前抓取写下、之后没人改过的文件会被重写；同名的其他文件保留不动，副本改用加了一段短哈希的名字。
- **只在这台电脑上。** 需要 Chrome、Chromium 或 Edge（用 `OPEN_ARTIFACTS_CHROME` 指定别的；找不到时回答
  `unsupported`）。站点回答 `unsupported`。

之后 Agent 按 `from-a-page.md` 直接从 `source.html` 和 `assets/css/` 做出 `index.html`：先看 `scripts.app` 和 `motion`，重新打开要运行的脚本，用原网页的数值接好交互部件，
只做要求的改动，加上注明来源的一行，再用 `snapshot`（`compare_capture`、`hovers`、`clicks`、`after_ms`）对照验证。

### 设计指引

类型在 `reference/` 里（和 `capabilities.md` 放在一起）带了四份简短的指引，智能体在页面需要时读取：

| 文件 | 内容 |
| --- | --- |
| `design.md` | 这个请求需要多少设计（有鲜明风格的页面先拿方案对照常见套路检查一遍）、从主题出发、token 和明暗两套主题、不依赖远程字体的字体方案、一直到手机宽度的布局、首屏以及加载中、空、无法保存三种状态、供人操作的页面（要点击才能调用的接口、`mailto:` 和 `tel:` 链接、表单、横向滑动的轮播、周期性活动的日期）、动效、文案和生成文字的腔调、生成页面常见的几种套路、库的版本、修改已有页面。 |
| `diagrams.md` | 什么时候值得画图、画什么（机制、方案之间的差别、带说明的箭头），以及怎样手写跟随主题的内联 SVG（Mermaid 和 DOT 源码不会被渲染）。 |
| `charts.md` | 到底要不要用图表、每种目的对应的形式、统一且诚实的刻度、图形标记、按用途配色并在颜色之外再给一个信号、悬停与无障碍、不依赖远程库的画法。 |
| `from-a-page.md` | 从已有网页做出的页面（翻译、复刻、副本）：按浏览器渲染后的样子抓取、列出它加载的每个文件、把图片、SVG、字体、样式表和脚本放进文件夹、用原网页自己的数值给框架应用的部件接上交互、只改要求改的部分、注明来源、和原网页对照。这类页面不用 `design.md`。 |

这些都可以直接点名要求（“别那么模板化”“加一张流程图”“按天画出投票数”）。

### 评论在哪里

声明了 `comments` 后，Shell 的评论按钮（或 Alt+C）打开评论模式：点页面上任意元素就能写评论。每个讨论都有编号：图钉上、卡片
标题里和评论列表里都显示 `#12`。每条评论还会为 Agent 记下它在什么上面，存在讨论的 `location` 里：

- `target`：那个元素。有 `id` 就用它的 `id`（`hero`），没有就用能在页面里找到它的选择器（`main > section > p`，从最近的
  `#id` 算起，只有同一标签重复时才加 `:nth-of-type(n)`）；它的种类（它的 `role`，没有就用标签对应的词：`heading`、
  `paragraph`、`link`、`image`、`button`……）；它的文字（前 80 个字符）；以及它在页面像素里的框：从文档左上角算起的 CSS
  像素，包含滚动距离，标题和段落量的是文字所占的框。
- `space`：`{kind: "page", unit: "px", width: <当时页面的布局宽度>, at: {file: "index.html", view?}}`；当时显示着页面的
  `#name` 视图时带上 `view`。

Agent 读到的是评论里的几行：`Comment: #12`、`Where: Spring sale (file index.html; heading "Spring sale" (hero))` 和
`Target box: x 24, y 120, w 166, h 42, in page pixels`；`ArtifactComments` 的 `read` 随讨论给出 `target` 和 `space`。页面用
`anchorFor(element)` 自己放的评论也一样；用页面自己的锚点（`customAnchors`）放的评论，记下的是它的图钉下面的元素。拖动图钉
时位置随之更新。

在评论模式下，按 **Tab** 选中正文或图片，按 **Enter** 在该处写评论，按 **Shift+Tab** 返回上一处。
控件和输入框保留原有的键盘操作，页面设置过的焦点顺序也会保留。

图钉按发言顺序显示参与者。四人及以上时显示前两位的头像和其余人数，例如 `+2`。讨论编号 `#12` 保持不变。
空心圆表示评论正在排队，实心圆表示智能体已收到评论。智能体回复或讨论解决后，处理状态消失。
评论所在的元素从页面上去掉了或被隐藏时，它没有图钉；在 **All comments** 里点这条评论，卡片会在列表旁边打开，
并说明它所在的东西现在没有显示在页面上，照样可以查看、回复和解决。

用 `customAnchors` 自行定位图钉的页面，可以通过 ID 跟踪字符串锚点上的草稿，草稿正文留在输入框里。
用 `open(id)` 可接着写。`posted` 在保存后通知页面对应的讨论 ID，`reveal` 可以让页面同时显示位置重叠的多个图钉。

页面不提供标记工具（画笔、形状、文字）：评论按钮仍叫"评论"。页面运行在自己的框架里，画在它上面的标记会在页面滚动时跟不上，
而且只有页面自己才能给它们拍照。不过你仍然可以直接在评论框或回复框里从剪贴板粘贴参考图或截图（⌘V / Ctrl+V）：图片会随评论存放在
`_comments/` 下，并在发给智能体时连同本地路径一起送达。

### 发送评论给智能体

在站点上，所有者可以允许编辑者把评论发给自己的助手。如果评论已保存但发送失败，获得授权后打开原讨论重新发送即可，无需再发一遍评论。
已排队表示仍在等待助手领取。如果页面无法确认投递结果，重试前请先查看原讨论。

页面可调用 `comments.onSendToAgent(fn)` 注册监听器，按注册顺序执行。返回 `{ handled: true, reply }` 会在页面内完成这次发送。返回 `{ reply }` 会让评论按通常流程交给智能体。所有监听器都未处理时，保留首个有效回复（最多 500 个 UTF-8 字节），空白字符串会跳过。智能体收到的和讨论串里保存的都只是用户原话，页面不能附加内容。

### 在 ES 模块中导入能力

页面模块可以按名称导入能力。声明了数据库后，即可同步构造文档或集合引用。

```js
import db from '/_/openartifacts:db';
import use, { at } from '/_/openartifacts:use';

if (db.available) {
  const doc = db.collection('votes').doc('first');
  const stop = doc.onSnapshot(snapshot => render(snapshot.data()));
  window.addEventListener('pagehide', stop, { once: true });
}
const room = await use('room');
if (room.available) room.on('vote', renderVote);
```

`at(name)` 同步返回一个可复用的引用，默认导出的 `use(name)` 等待 frame 握手后返回同一引用。`available` 表示当前查看者能否使用声明的能力，调用不可用的能力会以 `not_granted` 拒绝。可以用 `/_/openartifacts:db@0.2.92` 或 `at('db', {contract: '0.2.92'})` 指定契约，版本须与当前宿主提供的一致。页面原有的 `window.openArtifacts.use(name)` 仍返回能力命名空间或 `null`。

改名前写的页面照常工作：`/_/openartifact:<name>` 导入的模块和 `/_/openartifacts:<name>` 是同一个，`window.openArtifact`
和 `window.openArtifacts` 是同一个对象。

TypeScript 页面可以从 `@openartifactsai/server-sdk/frame/imports` 导入 `at` 和默认导出的 `use`。要在浏览器中直接使用这个包名，在页面的模块脚本前加上 import map，让它和页面模块地址指向宿主的同一份实现。

```html
<script type="importmap">
{"imports":{"@openartifactsai/server-sdk/frame/imports":"/_/openartifacts:use"}}
</script>
```

使用 `db.collection()` 等同步方法前先检查 `ref.available`。SDK 类型包含只读数据库快照，以及房间事件中可能为 `null` 的发送者身份。将注入的运行时传给页面组件时，可以从 `@openartifactsai/server-sdk/frame/page-api` 导入 `FramePageRuntime` 类型。
