# Design System（设计系统）

[English](design-system.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Design System** 将品牌规范、前端代码库、设计稿或品牌素材整理成一套结构化、可浏览、可编辑的本地**品牌手册**，同时作为唯一事实来源，供 **Design**、**Slides**、**Data** 和 **Motion** 作品直接安装复用。

> **什么时候不用 Design System：** 不适合做一次性页面草图或自由排版的 HTML 样式指南（请用 [Design](design.zh-CN.md)）。

## 核心功能

- **多主题设计令牌（Tokens）与对比度检查**：在 `project/tokens.json` 中统一管理 `color`（支持 Light/Dark 等多主题并自动检查 WCAG 对比度）、`type`（字体文件，支持可选的 `features`、`unicodeRange` 与用于中西文光学字号校准的 `sizeAdjust`，以及字体栈、文字样式分组）、`spacing`、`radius`、`shadow` 以及自定义令牌族（`opacity`、`zIndex`、`motion` 等）。
- **活的品牌手册**：支持 `project/README.md` 与最多 24 篇额外 Markdown 规范章节（默认应用舒适版心、内紧外松的标题节奏、等宽表格数字与中英文自动留白），顶部配有可视化封面（`components/Cover/preview.html`）。
- **组件预览**。在 `components/<Comp>/preview.html` 旁配上组件指南 `README.md` 和 TypeScript 属性表。纯 HTML 卡片可以单独显示，交互组件可以加载本地组件包及其依赖。开启系统的“减少动态效果”设置后，编辑器会静态预览 SVG 动画，保留原文件。
- **自己写的页面**。放在 `project/` 里的 HTML 文件（如 `guides/voice.html`）会成为单独的一节，在侧栏里按顶层目录分组。组件包以外的组件也可以在预览开头标上 `page`，单独显示为一节。在页面开头写一行 `<!-- @dsCard name="Voice" group="Guides" subtitle="…" width=1280 height=720 -->`，就能指定名字、分组、说明和尺寸。页面之间的链接会跳到对应的那一节。
- **品牌素材库分组管理**：在 `project/assets/<Group>/` 下按组整理 Logo、图标、插图、视频和 PDF，支持自定义网格平铺大小（`xl` 到 `xs`）。
- **派生文件**。编辑器保存时和执行 `open-artifacts generate` 时都会更新样式表、清单、API 卡片和使用说明。手写的 `tokens.css` 和 `api/tokens.md` 会原样保留。
- **嵌入浏览**。在其他作品的只读卡片里可以浏览各节。要编辑或评论，请打开设计系统本身。支持这项操作的 Android 浏览器会先用返回键关闭最上层菜单或对话框。
- **打印**。用浏览器的打印功能，可以把整本品牌手册从头到尾打印出来，不带工具栏、侧栏和编辑控件。
- **从真实来源提取**：支持直接从前端代码仓库、设计工具导出文件或品牌资产目录提取精确令牌、字体和组件，也可从零快速起步。
- **跨作品复用**。安装时，其他作品各自保留一份副本。品牌规范变动后，请让 Agent 更新需要跟进的作品。

## 用户怎么用

### 创建设计系统
```text
/open-artifacts design-system 从 ./src 提取我们的品牌令牌、字体和 React 组件库
/open-artifacts design-system 基于这些 Logo 和视觉规范为 Acme 创建一套品牌手册
```

不经 Agent：在首页的**新建**菜单里选 **设计系统**（Design System），会从空白开始并直接打开。欢迎页上的「Start by hand」会带你到各个分区，自己添加颜色、字体、间距和素材。

### 浏览、编辑与跨作品复用
- **管理文件**。从文件详情可以跳到使用它的分区，删除前可以查看受影响的分区。设置期间，如果文件在打开确认框后有更新，编辑器会保留新版。媒体上传上限为本机 32 MiB、站点 25 MiB，SVG 均为 2 MiB。
- **实时调整令牌**：在页面中直接修改颜色（支持 hex/oklch 等）、查看明暗主题对比度、调整字号和间距，或拖入新的品牌素材。
- **在其他作品中复用**：创建幻灯片、界面设计、数据看板或动画时，只需告诉 Agent“使用我们的 Acme 设计系统”。
- **与代码同步**：若系统标记为代码同步模式（`"editing": "code"`），请修改源代码后让 Agent 重新同步。
- **评论、标记与迭代**：在评论模式下（**Comments** 按钮或按 C），点一个令牌、色块、文字样式、组件、素材、文件或 README 段落就能评论它，也可以用底部的标记工具在页面上画：**Pen**、各种形状（矩形、椭圆、箭头、直线和带数字的步骤；按键 P、R、O、A、L，T 写文字，V 回到选取）、**Text**，以及颜色、粗细、撤销和重做（⌘Z、⇧⌘Z）、**Clear all** 和 **Write comment**。手里拿着绘图工具时，按下去是画，不会打开取色器或输入框；用评论工具时，按下去是评论下面那一项；离开评论模式后，搜索、分区链接、复制和预览都照常。画好的标记保持选中：可以拖动、拉手柄或按 Delete 删除。**Write comment** 在标记旁边打开评论，并写明有几处标记；可以带文字发，也可以只发标记；对某一项的评论也能加标记（评论框右上角的 **Add marks**）。有未发出的标记或文字时离开评论模式会先问，并说明会丢掉什么（**Keep editing** 继续编辑，或 **Discard** 舍弃）。**Discard** 会把标记和为它们写的文字一起丢掉，下一条评论从空白开始；暂存在铅笔图钉上的评论保留它的文字。用键盘时，按 F6 从页面跳到标注工具栏，用方向键移到 **Write comment**，按回车进入评论输入框；在输入框里按 Esc 关掉这条评论并回到工具栏，在工具栏上按 F6 回到原来的位置。标记挂在圈住它的最小一项上（令牌行、文字样式、组件卡片、文件），并记住画在哪一页，所以滚动、窗口变窄、上方新增令牌时都会跟着走；从 **All comments** 打开讨论会先回到它所在的页或文件；如果那一项形状变化太大或已删除，卡片会说明位置可能变了。卡片里总会在评论下面附上这张图（带标记的回复也附上自己的），点它看大图。每个讨论都有编号，显示在图钉、卡片和 **All comments** 里，带标记的会显示缩略图。组件预览会画进图片；如果图片拍不了（那里有视频，或页面读不到的内嵌框架），可以选 **Try again** 或 **Post without picture**。点 **Send to agent** 后，你的 agent 会收到编号、按文件里的名字写出的那一项（连同它的值和位置框）、用文字描述的标记（色块按主题、文字样例、组件预览里的按钮）以及图片。

### 查找和编辑规范

按 **Ctrl+/**（Mac 上按 **⌘/**）查看快捷键。用 **F6** 和 **Shift+F6** 在区域间切换。允许评论时，按 **Ctrl+Alt+M**（**⌘⌥M**）切换评论模式。焦点在输入框外时也可以直接按 **C**。

在输入框外按 **Ctrl+K** 或 **Ctrl+F**（**⌘K** 或 **⌘F**）查找规范。名称匹配的结果排在前面。用方向键选中段落，按 **Enter** 跳到对应位置。

在品牌手册中选中文字，可以调整标题层级、应用格式或编辑链接。在段首输入 `##`、`>`、`-` 或 `1.` 再按空格，就会变成标题、引用或列表。撤销一次即可恢复刚才输入的标记。按 **Shift+Enter** 可在同一段内换行。

字号既能从菜单里选，也能直接输入。要恢复颜色或阴影的继承值，在次要主题中清空对应的覆盖值即可。给令牌改名时，编辑器会更新能识别的引用，包括别名。在 **Undo or redo** 菜单中撤销一次就能还原整组变更。

在 **Assets** 里，滚动到图片附近时，浏览器才会加载预览。预览还没加载时也能按名称搜索素材。

把焦点移到素材卡片，按 **Ctrl+A**（**⌘A**）即可选中所有组的素材。要调整顺序，在同一组内拖动并松开，按 **Esc** 可取消。要查看素材、令牌或文件的更多操作，可以右键单击、聚焦后按 **Shift+F10**，或在触屏上长按。

保存失败后编辑器会自动重试，连接恢复后马上再存。保存完成前请保留当前标签页，也可以按 **Retry** 立即重试。浏览器无法保留草稿时，页面会提示。若其他人也改了同一文件，先查看差异再决定保留哪一版。可以在 **History** 中查看和恢复单个文件。预览历史版本时，下载到的也是该版本的文件。

允许下载时，可以在宿主的导出面板选择 **Whole folder (.zip)** 备份整个项目。准备压缩包期间可以取消。若提示有文件被跳过，请留意遗漏数量。较大的压缩包由浏览器直接下载。

编辑器有对应语言时用浏览器语言打开，也可以在[设置 → 语言](../settings.zh-CN.md#首页上的设置)里选定，或由宿主指定。想换一种，可在链接末尾加 `?lang=ja-JP`，已有查询参数时用 `&lang=ja-JP`。可选语言包括 `de-DE`、`es-ES`、`es-419`、`fr-FR`、`hi-IN`、`id-ID`、`it-IT`、`ja-JP`、`ko-KR`、`pt-BR`、`zh-Hans` 和 `zh-Hant`。找不到对应词表时回退到英文。文件名、品牌文案、评论和发给 Agent 的请求均保留原文。

### 把 claude.ai 上的设计系统搬过来

在 claude.ai 上做的设计系统，用的就是这个类型自己的格式（`project/design-system.json`、`tokens.json`、`README.md`、`components/`、`assets/`），所以 Open Artifacts 能在本机复制一份。先在 claude.ai 上把设计系统分享给任何拿到链接的人，再从它的 Share 菜单复制链接（`https://claude.ai/artifact/<id>`）。然后把链接贴给你的 Agent（“导入这个：https://claude.ai/artifact/…”），或者运行：

```bash
open-artifacts import https://claude.ai/artifact/<id>                      # 放进你的 Open Artifacts 文件夹
open-artifacts import https://claude.ai/artifact/<id> --folder ./brand     # 放进你指定的文件夹
```

不用 Agent 的话，把链接粘贴到首页**新建**菜单里的**从链接导入…**（`open-artifacts open`；Open Artifacts Desktop 里在标签栏的 **+** 菜单里，或者用**文件 > 从链接导入…**），再点**复制一份**：副本放进你的 Open Artifacts 文件夹并打开。有素材没带过来时，对话框会在打开副本之前先说明是哪个，点**打开**再打开它。别的类型的 claude.ai 作品会在对话框里被拒绝，对话框也会说明 Claude 文档、表格、白板和数据看板该怎么搬过来。

- 副本是这台电脑上的一个新 design-system 作品，按设计系统的标题命名（没有标题时叫 `claude-design-system`）；交给 Agent 做的话，它会为你打开。改它不会改动 claude.ai 上的任何东西。这里的其他作品可以像安装别的设计系统一样安装它。
- 设计系统必须公开分享，也就是分享给任何拿到链接的人；否则副本会被拒绝（`not_found`）。请它的所有者这样分享一下。
- 搬过来的：设计系统项目里的全部文件（`design-system.json`、`tokens.json`、README 和各规范章节、`components/`、`assets/` 等），以及这些文件里写到的上传素材（比如 `design-system.json` 以上传形式保存的 Logo 和字体），它们会变成副本自己的上传。claude.ai 上已经没有的素材会被略过，答复里会写明是哪个。
- 不搬的：评论、作品存的数据（claude.ai 只给登录的人看）、claude.ai 编辑器自己的文件。
- 能这样复制的有设计系统、[设计画布](design.zh-CN.md#把-claudeai-上的设计搬过来)、[幻灯片](slides.zh-CN.md#把-claudeai-上的幻灯片搬过来)和[网页](page.zh-CN.md#把-claudeai-上的网页搬过来)。Claude 文档、表格、白板和数据看板会被拒绝（`unsupported`）：它们的内容留在 claude.ai 上，链接分享出来的只是 Claude 的编辑器。答复会说明改用什么办法搬过来（见 [Docs](docs.zh-CN.md)、[Sheets](sheets.zh-CN.md)、[Whiteboard](whiteboard.zh-CN.md)、[Data](data.zh-CN.md)）。别的作品也会被拒绝，答复会说明它是什么。
- `https://claude.ai/code/artifact/<id>` 和设计系统的内容地址（`https://<uuid>.frame.claudeusercontent.com/…`）也可以；`#` 后面和 `?` 后面的部分会被忽略。
- 不会发出你的任何东西：不用登录，不带 cookie。任何一步失败都不会写下任何东西。claude.ai 要求做只有浏览器才能通过的验证时，这次就复制不了（`download_failed`），过一会儿再试。

## Agent 怎么用

- **类型 ID**：`design-system`（`type_url: "open-artifacts://type/design-system"`）
- **存储结构**：项目文件位于 `<root>/project/`：
  - `project/design-system.json` — 索引文件（`v: 3`、`layout: "files"`、`createdOnFiles`、`title`、`namespace`、`libraries`、`groups`、`assetGroups`、`lastChange`）。**务必最后再写此文件。**
  - `project/tokens.json` — 列表结构的令牌文件（每个族为 `{"tokens": [{"name","value","usage"}]}`，`type` 使用 `fonts`/`families`/`groups`）。*注意：若输入是 W3C DTCG 键值映射格式，必须先转换为列表结构。*
  - `project/README.md`（及可选 `*.md` 章节）— 品牌手册；不要改动 `<!-- open-artifacts:usage -->` 自动生成块内部。
  - `project/components/<Comp>/` — `preview.html`、`README.md`、`<Comp>.d.ts`，以及 `components/bundle.js`、`bundle.css`、`index.d.ts`、`lib/*.js` 和 `components/Cover/preview.html`。
  - `project/assets/<Group>/<file>` 与 `project/fonts/<file>` — 优先保存为真实文件而非上传项，便于其他作品安装时完整复制。
  - **自动生成文件（禁止手写）**：`tokens.css`、`manifest.json`、`api/*`。
- **来自 claude.ai**：claude.ai 上公开分享的设计系统，用 `Artifact {action: "import", source: "https://claude.ai/artifact/<id>"}` 就能变成一个 design-system 作品；有素材没搬过来时，结果的 `notes` 会写明（见[把 claude.ai 上的设计系统搬过来](#把-claudeai-上的设计系统搬过来)）。

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/design-system/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/design-system", title, open: "after_first_write"}` | `open-artifacts open <root> --type design-system --title "<名称>" --json` |
| 生成派生文件 | `Artifact {action: "call", url, name: "generate"}` | `open-artifacts generate <root>` |
| 上传素材到分组 | `Artifact {action: "call", url, name: "upload", args: {file, group}}` | `open-artifacts upload <root> <file> --group <Group>` |
| 校验 | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |

### Agent 关键规则
1. 修改时**只在最后写一次 `project/design-system.json`**，且写入前先重新读取最新版本，避免覆盖用户在页面中新增的改动或素材，并同步更新 `lastChange`。
2. 改令牌前先看 `tokens.css`、`api/tokens.md` 和 README。同步修正示例中失效的数值和相关描述，重新导入时也一样。保留其他正文和自动生成的说明块，运行 `check` 和 `generate` 后核对两份派生文件中的新值。若 `check` 提示某份文件为手写版本，保留原件并告知用户。
3. `tokens.json` 中避免使用 `var()`、`calc()`、`color-mix()` 或命名色（如 `red`、`transparent`），否则会被解析器丢弃；务必运行 `check` 检查是否有令牌被丢弃。
4. 从代码库或设计工具导入前，先阅读 `artifact-types/design-system/reference/from-code.md` 或 `from-design-tool.md`。
5. **生成媒体。** 说明开头写着现在能生成什么。生成的图片只用作品牌插画或摄影风格的样张，调用时带 `upload: {group: "<分组>"}`，让它进那个素材分组；品牌的 Logo、图标和真实产品都是它自己的文件：从不生成一张来代替。转写把对方给的录音变成可读的素材。

完整格式、封面与组件打包规范见 [artifact-types/design-system/SKILL.md](../../artifact-types/design-system/SKILL.md) 及 `artifact-types/design-system/reference/`。
