# Slides（幻灯片）

[English](slides.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Slides** 用于创建可编辑的 16:9（`1920×1080`）或 4:3（`1440×1080`）演示文稿，以普通的本地 HTML/CSS/JSON 文件保存。适合融资推介、技术分享、季度汇报、培训课件等需要编排顺序、直接改字、配演讲者备注、全屏演示和导出的场景。

> **什么时候不用 Slides：** 不适合长篇阅读文档（请用 [Docs](docs.zh-CN.md)）或一次性单文件 HTML 网页。

## 核心功能

- **所见即所得编辑**：直接在页面修改文案、移动/缩放元素、调整字体和配色，并在左侧幻灯片栏或总览网格中拖拽排序。
- **移动视图**：在 Canvas 视图里，滚轮或触控板双指滑动平移，**⌘ + 滚轮**（Ctrl + 滚轮）或双指捏合以指针为中心缩放；在单页上，**⌘ + 滚轮**或双指捏合缩放这一页。在 Canvas 视图里，以及放大到超出窗口的单页上，按住鼠标**右键**或**中键**拖动（单页上也可以按住**空格**拖动）都能平移；右键拖动不改变选中、也不弹菜单，右键单击不动仍然打开右键菜单。想用滚轮直接缩放（适合用鼠标的人），在Canvas 视图的 **View** 菜单里打开 **Scroll to zoom**：之后在 Canvas 视图里滚轮不用按 ⌘ 就以指针为中心缩放，平移改用拖动；本身能滚动的内容照旧滚动。打开时触控板的双指滑动也会缩放。这个选择记在当前浏览器里，设计画布、白板和幻灯片的 Canvas 视图共用。
- **章节大纲与总览**：按章节组织幻灯片，为每个章节写一句话说明，在总览视图中一目了然。
- **演讲者备注、逐项动画与转场**：每页支持独立的演讲者备注（`<aside>`）、分步出现动画（builds）和切页转场效果。
- **演示模式**支持全屏、当前窗口或独立窗口放映，可用键盘翻页，也可显示演讲者备注。
- **文字样式**：主题面板列出这份文稿用到的每一种文字样式（字体、字重、字号，以及有几处在用）。在那里改一种样式的字体、字重、字号、行高或字距，用这种样式的文字全部跟着变。
- **设计系统**：主题面板列出这份文稿装的每个设计系统，以及副本和它来源的系统比对的结果（「已是最新」「落后于源版本」「找不到已安装的副本」或「找不到源文件」）。文稿里存的是自己的一份副本，不会自己更新；文稿的所有者和编辑者可以点「同步」，重新复制有改动的文件。打不开那个系统的人看到「找不到源文件」；能打开的，系统名字是一个链接。
- **安装设计系统**：支持安装 [Design System](design-system.zh-CN.md)，把品牌颜色、字号样式与字体文件接入编辑器的颜色/样式选择器，保持视觉统一。
- **图表编辑**支持在形状里写文字，把曲线两端连接到形状上。拖动形状时，连线会跟着移动。
- **界面语言**由宿主或网址里的参数指定，例如用 `?lang=pt-BR` 显示巴西葡语，用 `?lang=zh-Hans` 显示简体中文。编辑器有 34 个翻译包，缺少翻译时显示英文。切换界面语言会保留文稿内容、语言和书写方向。
- **自定义字体与多媒体**：支持 Google Fonts 或本地上传字体（`.woff2`/`.woff`/`.ttf`/`.otf`），以及上传图片与视频片段（`.mp4`/`.webm`）。
- **多语言与从右到左**：每页标明语言（`lang`），其中别的语言的标题或段落保留自己的语言，朗读和导出都按它来。阿拉伯语、希伯来语、波斯语和乌尔都语的页面从右到左排（`dir="rtl"`），舞台上和 PowerPoint 里都是。
- 点选图片或绘图，在属性面板的 **Alt text** 里写描述。勾选 **Decorative** 后，读屏软件会跳过这张图。取消勾选可恢复原描述，重新打开文稿后也能恢复。换图时，请检查保留下来的描述是否仍然准确。
- **多边形裁剪**支持在面板和照片上使用任意多边形，坐标可采用 px、百分比或混合 `calc()`。简单面板和照片会导出为可编辑的 PowerPoint 形状与图片。
- **评论协作与历史版本**：在具体页面上锚定评论，或直接在页面上画标记，发送给 Agent，支持随时查看和恢复历史版本。进入评论模式（**Comment** 按钮的菜单里也有 **Mark…**）后，底部工具栏换成标记工具：**Comment**（点一个元素，或拖出一块区域）、**Pen**（画笔）、**Shapes**（形状：直线、箭头、矩形、椭圆和数字序号；快捷键 L、A、R、O，P 是画笔，T 是文字，V 回到选取）、**Text**（文字）；拿起工具后出现颜色、粗细（所以可以先选好颜色再画）和 **Write comment**（写评论），有可撤销的操作时出现撤销和重做（⌘Z、⇧⌘Z；Windows 上也可以按 Ctrl+Y）以及 **Clear all**（全部清除）。用画笔点一下会留下一个点。拿着形状工具按 Enter，会在视图中间加上这个形状；拿着数字序号或文字工具按 Enter，则在那里放一个序号或打开文字框。方向键移动选中的标记，按住多久都只算一步撤销。窗口窄时工具会收进一个菜单。整条工具栏只占一个 Tab 位，用方向键、Home 和 End 在里面移动。焦点在工具栏上时，工具快捷键、撤销和重做、Delete 和 Esc 的作用跟在页面上一样；有菜单开着时，Esc 先关菜单。用手指画时，另一根手指搭在屏幕上也不会打断这一笔。刚画好的标记处于选中状态：可以拖动、拉手柄调整（按住 Shift 保持正方形或 45° 线）、把箭头拉弯，或按 Delete 删掉。**Write comment** 打开带着这些标记的评论（写明有几个标记），有地方时放在标记旁边、不盖住它们；可以配上文字发，也可以只发标记。在元素上发起的评论同样可以 评论框右上角的 **Add marks**（标记）。带着没发出的标记或文字离开评论模式时会先问一句，并说明会丢掉什么（**Keep editing** 继续编辑，或 **Discard** 舍弃）。**Discard** 会把标记和为它们写的文字一起丢掉，下一条评论从空白开始；暂存在铅笔图钉上的评论保留它的文字。用键盘时，按 F6 从幻灯片跳到标注工具栏（Tab 也能到，会先经过幻灯片上的各个元素），用方向键移到 **Write comment**，按回车进入评论输入框；在输入框里按 Esc 关掉这条评论并回到工具栏，在工具栏上按 F6 回到原来的位置。每个讨论都有编号，显示在图钉、卡片和 **All comments** 列表里，带标记的讨论在列表里有缩略图。打开讨论会在原处重新画出它的标记，元素挪了位置，标记也跟着走；元素被删掉时，卡片会说明位置可能变了。把评论的图钉拖到别处，评论跟着移动，标记留在原来画的地方。卡片里总会在评论下面附上这张图（带标记的回复也附上自己的），点它看大图。截图失败时可以选 **Try again**（重试）或 **Post without picture**（不带截图发布）。Agent 收到的是编号、位置（元素的 id 和它在页面上的方框）、用文字描述的标记，以及截图。只有其他人也打开这份文稿时，**Download** 旁才会显示 **People here** 卡片。点击头像即可打开跟随菜单。
- **多格式导出**：通过 **Download** 或 **Share → Export** 导出 **PDF**、**PowerPoint（`.pptx`）**、独立 **HTML** 或 **PNG** 图片，也可以 **Print…** 打印，一页一张幻灯片。

## 用户怎么用

### 创建幻灯片
```text
/open-artifacts slides 为我们的开发者工具做一个 6 页投资人推介 PPT
/open-artifacts slides 用 Acme 设计系统做一份 10 页的 Q3 研发复盘（4:3 比例）
```

也可以不用 Agent 直接开始：在首页「新建」下面点 **幻灯片**（Slides）图块（名字以后可以在卡片上改），就会打开一份还没有幻灯片的演示文稿，停在 **Start your deck**：选一种第一页（标题、要点、图片加说明、空白，或设计系统自带的版式），或者直接问 Agent。这还是唯一一页时，页面下方有一排 **Change layout**，可以换成别的版式，第一段文字里打过的字会带过去。这时再让 Agent 做，它会在你这一页上接着写，保留你打的标题。点 **Send to agent** 发出的内容会先等着，直到有会话接手这份演示文稿。

### 编辑、演示与导出
- **直接修改**：点击文字直接改写，在左侧栏或总览中拖拽排序，在底部编辑演讲者备注。
- **各个按钮在哪**：左侧栏顶上是 **+**（Add slide）和 **View**；**Download**（下载）、**Present**（演示）、属性面板开关和缩放位于右上角的同一张卡片里。底部工具栏插入文字、**Media**（图片、视频文件，或 YouTube、Vimeo、Loom、Google Drive 视频链接）、表格和形状（按钮插入上次用的形状，旁边的箭头列出全部形状），工具栏里的 **Comment** 按钮（或按 **C**）打开评论模式，右侧同时出现 **All comments** 面板，画布随之变窄。用方向键或缩放旁边的左右箭头翻到上一页或下一页，箭头中间显示当前页（`3 / 12`）。**⇧⌘0** 在单页和 Canvas 视图之间切换。按 **⌘/**（或 **?**）查看键盘快捷键，其中的 **Single-key shortcuts** 开关可以关掉不按 ⌘ 或 Ctrl 的单键快捷键。
- 按 **⌘F** 或 **Ctrl+F** 查找当前页或整份文稿，可勾选 **Notes** 搜索演讲者备注，也可以区分大小写。有编辑权限时可逐个替换或全部替换。一次撤销即可恢复整批内容。
- 点击缩放百分比，选择 **Check layout**。点击结果可跳转到对应页面。检查重叠是否有意为之，调整越界或对比度不足的文字。
- 双击形状编辑标签。把连接线端点拖到目标形状上，拖动直线中间的控制点就能调出弧度。编辑列表时，**Tab** 和 **Shift+Tab** 会将当前步骤和下级条目一起缩进或移出。
- 从电子表格复制一块数据，粘贴到表格里。可按选区设置行、列或单个单元格的格式。同一格内可以混排粗体、斜体、不同颜色和链接。
- **表格**：选中表格后，行和列上的把手打开 **Row options** 或 **Column options**（插入、移动、删除、表头行）；拖动把手移动整行或整列，按住 Shift 或 ⌘ 点把手可以一次选几行或几列。
- **文字和对象**：选中图片或视频，属性面板里有 **Download image** 或 **Download video**。**Bring forward** 和 **Send backward** 把对象往前或往后挪一层；选中三个以上时，**Distribute horizontally** 和 **Distribute vertically** 让它们间距相等。
- **窄窗口**：窗口宽度小于约 1000px 时左侧缩略图栏自动隐藏，**Add slide** 和 **View** 移到画布左上角的一张卡片里（**View › Slide thumbnails** 仍可临时显示缩略图栏）。
- **网络较慢时**，浏览器可以推迟加载屏幕外实时缩略图中的图片。后台生成快照时仍可能读取其他页的图片。要避免这些请求，可以在单页视图中取消勾选 **视图 › 幻灯片缩略图**（View › Slide thumbnails）。在同一浏览器里重新打开这份文稿，编辑器就能显示当前页，无需为缩略图栏加载其他页的图片。需要时从同一菜单重新打开缩略图栏。
- 点击 **Present** 从当前页开始放映。点击按钮右侧的下拉箭头，可选 **Full screen**（全屏）、**This window**（当前窗口）或 **New window**（新窗口）。文稿有备注时可勾选 **Speaker notes**。选择新窗口时，原窗口显示演讲者视图。若浏览器拦截弹窗，放映会在当前窗口继续。放映时，正在跟随你的人会在各自的编辑器里跟着翻页；自己开始放映则会停止跟随别人。
- **视频**：画布和缩略图上的视频中间有一个圆形播放按钮；在编辑器里，视频在播放前显示封面图。自己加的视频默认有声音、只播一次，放映时等点击才播（可在属性面板里改）。演示时，设成随页开始的视频随这一页自动播放，等点击的视频在点击或按下一步时开始；鼠标移到正在播放的视频上，左下角出现控制条（从头播放、播放/暂停、声音），点视频本身可以暂停或继续，不会翻页。YouTube、Vimeo、Loom 或 Google Drive 视频先显示封面和播放按钮，点了之后才加载播放器并开始播放。
- 拖入图片可添加新图。按住 **Alt** 或 **Option** 拖到已有图片上可替换它。裁剪时点击完成保留修改，按 **Esc** 取消。导入较大的视频时，可按提示使用压缩后的副本。
- **让 Agent 继续改**：在需要修改的页面留评论（如“把这张对比表精简成 3 条要点”），再点 **Send to agent**。
- **实时更新**：Agent 写的幻灯片会直接出现在编辑器里。连接断开期间的改动，会在重新连上后合并进来。
- 复制单页链接，例如 `#slide-~route`。页面调序后链接仍有效。加上 `.only` 可隐藏编辑控件，直接放映。若要始终打开排在第三位的页面，则用 `#slide-3`。从历史记录复制的链接可能指向特定版本。
- 点击缩放百分比可以放大缩小、适应窗口、缩放到选中的对象，或看 100%。指针停在浮动控件上时，双指捏合会缩放当前幻灯片或 Canvas 视图。控件大小保持不变，评论模式下的标注工具栏也一样。在顶部标题栏上捏合不会触发缩放。
- 在 **Download** 中将当前页保存成 PNG，或把整份文稿导出为 PDF、HTML 或 PowerPoint。**Print…** 每张纸打印一页幻灯片。**Cancel export** 可取消正在进行的导出。
- 导出 PowerPoint 时，选 **Current fonts** 保持可编辑性，编辑器会尽可能嵌入允许嵌入的字体。**Basic fonts** 改用常见字体，**Slides as pictures** 将每页变成一张图。可在转换详情里查看差异。独立 HTML 可以离线播放本地媒体，引用外部网站的视频仍需联网。
- 断线后编辑器会重试保存。若磁盘上的幻灯片已改动，先对照可用版本，再决定要保留哪些修改。

### 把 claude.ai 上的幻灯片搬过来

在 claude.ai 上做的幻灯片，用的就是这个类型自己的格式（`project/deck.json` 加 `project/slides/<id>.html`），所以 Open Artifacts 能在本机复制一份。先在 claude.ai 上把幻灯片分享给任何拿到链接的人，再从它的 Share 菜单复制链接（`https://claude.ai/artifact/<id>`）。然后把链接贴给你的 agent（“导入这个：https://claude.ai/artifact/…”），或者运行：

```bash
open-artifacts import https://claude.ai/artifact/<id>                      # 放进你的 Open Artifacts 文件夹
open-artifacts import https://claude.ai/artifact/<id> --folder ./pitch     # 放进你指定的文件夹
```

不用 agent 的话，把链接粘贴到首页 **+** 菜单里的**从链接导入…**（`open-artifacts open`；Open Artifacts Desktop 里在标签栏的 **+** 菜单里，或者用**文件 > 从链接导入…**），再点**复制一份**：副本放进你的 Open Artifacts 文件夹并打开。有素材没带过来时，对话框会在打开副本之前先说明是哪个，点**打开**再打开它。别的类型的 claude.ai 作品会在对话框里被拒绝，对话框也会说明 Claude 文档、表格、白板和数据看板该怎么搬过来。

- 副本是这台电脑上的一个新 slides 作品，按幻灯片标题命名；交给 agent 做的话，它会为你打开。改它不会改动 claude.ai 上的任何东西。
- 幻灯片必须公开分享，也就是分享给任何拿到链接的人；否则副本会被拒绝（`not_found`）。请它的所有者这样分享一下。
- 搬过来的：幻灯片项目里的全部文件（`deck.json`、`project/slides/` 下的每一页、装在 `project/ds/` 下的设计系统，以及有共享样式表时的 `deck.css`），以及这些文件用到的上传素材（图片、字体、视频），它们会变成副本自己的上传。claude.ai 上已经没有的素材会被略过，答复里会写明是哪个。
- 不搬的：评论、作品存的数据（claude.ai 只给登录的人看）、claude.ai 编辑器自己的文件。
- 能这样复制的有幻灯片、[设计画布](design.zh-CN.md#把-claudeai-上的设计搬过来)、[设计系统](design-system.zh-CN.md#把-claudeai-上的设计系统搬过来)和[网页](page.zh-CN.md#把-claudeai-上的网页搬过来)。Claude 文档、表格、白板和数据看板会被拒绝（`unsupported`）：它们的内容留在 claude.ai 上，链接分享出来的只是 Claude 的编辑器。答复会说明改用什么办法搬过来（见 [Docs](docs.zh-CN.md)、[Sheets](sheets.zh-CN.md)、[Whiteboard](whiteboard.zh-CN.md)、[Data](data.zh-CN.md)）。别的作品也会被拒绝，答复会说明它是什么。
- `https://claude.ai/code/artifact/<id>` 和幻灯片的内容地址（`https://<uuid>.frame.claudeusercontent.com/…`）也可以；`#` 后面（比如 `#slide-…`）和 `?` 后面的部分会被忽略。
- 不会发出你的任何东西：不用登录，不带 cookie。任何一步失败都不会写下任何东西。claude.ai 要求做只有浏览器才能通过的验证时，这次就复制不了（`download_failed`），过一会儿再试。

## Agent 怎么用

- **类型 ID**：`slides`（`type_url: "open-artifacts://type/slides"`）
- **存储结构**：项目文件位于 `<root>/project/`：
  - `project/deck.json` — 索引文件（`v: 5`、`createdOnFiles`、`lists: "css"`、`format: {v: 1, shared: ["project/deck.css"]}`、`title`、`order`、`cover`、`sections`、`faces`、可选 `size: "4:3"`、`designSystems`）。
  - `project/deck.css` — 全局 CSS 变量和复用布局样式（禁用 `@import`）。
  - `project/slides/<id>.html` — 每页一个文件，只包含单个 `<section id="<id>">...</section>`（演讲者备注作为最后一个 `<aside>` 子节点；不含 `<html>`/`<head>`/`<body>`）。
  - `project/ds/<folder>/` — 安装设计系统时复制过来的 `tokens.json`、字体和素材。
- **限制**：最多 500 页；单页不超过 1 MB；最多 4 个自定义字体族；单个上传媒体不超过 25 MB（在本机页面上加的视频片段不超过 32 MB）。
- **来自 claude.ai**：claude.ai 上公开分享的幻灯片，用 `Artifact {action: "import", source: "https://claude.ai/artifact/<id>"}` 就能变成一个 slides 作品；有素材没搬过来时，结果的 `notes` 会写明（见[把 claude.ai 上的幻灯片搬过来](#把-claudeai-上的幻灯片搬过来)）。

### 多边形形状与图片框

可在行内样式或共享的 `deck.css` 中为 `<div>`、`<img>` 或 `<x-shape>` 设置 `clip-path: polygon(...)`。百分比坐标可定义三角形、六边形、箭头和凹多边形。`calc(100% - 12px)` 等混合坐标可在框尺寸变化时保持距边缘的固定距离。将照片的裁剪路径设在 `<img>` 上，导出到 PowerPoint 时可编辑裁剪和自定义轮廓。含子元素的裁剪容器，以及同时带边框、阴影、滤镜或圆角的裁剪，导出到 PowerPoint 时会变成图片。只支持 `polygon()`：圆角或圆形的框请用 `border-radius`。行内 `style` 属性不支持 `var()`，要直接写 px 值。[多边形裁剪参考](../../artifact-types/slides/reference/images.md#polygon-clipping)

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/slides/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/slides", title, open: "after_first_write"}` | `open-artifacts open <root> --type slides --title "<标题>" --json` |
| 写入内容 | 用文件工具写入 `<root>/project/deck.json`、`deck.css` 和 `slides/*.html`（或带 `if_match` 调用 `Artifact publish`） | 直接写入 `<root>/project/` |
| 上传图片/字体 | `Artifact {action: "call", url, name: "upload", args: {file: "<绝对路径>"}}` | `open-artifacts upload <root> <file>...` |
| 校验 | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| 查看选中项 | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |

### Agent 关键规则
1. 选色和选字体前先检查是否存在可复用的 `design-system`；若安装，需把 `tokens.json` 与用到的字体/素材复制到 `project/ds/<folder>/` 并在 `project/deck.css` 中声明变量。
2. 先写 `project/deck.json`、`project/deck.css` 和封面，再按文稿顺序每次写三页。工具支持并行写入时，可同时写互不依赖的页面。
3. 禁止在幻灯片中引用外部 `http(s)` 图片链接或 `data:` URI，媒体和字体必须通过 `upload` 上传后引用 `/_blob/<id>`（或 `project/ds/<folder>/...`）。
4. 运行 `check`，处理错误、警告、布局问题和被忽略的样式。宿主有幻灯片模拟器时，用它检查结果。否则先给用户链接，再预览布局复杂、手动放置标签或带动画的页面。无法预览时，说明哪些地方需要目视检查。
5. 保留形状 id 和连接线的附着位置。换图时一并清除 `data-alt-kept`、旧描述、装饰标记、裁剪数据和预览帧。只写能确认准确的描述。

完整规范与排版指南见 [artifact-types/slides/SKILL.md](../../artifact-types/slides/SKILL.md) 及 `artifact-types/slides/reference/`。
