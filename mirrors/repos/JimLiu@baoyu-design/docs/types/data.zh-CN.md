# Data（数据看板）

[English](data.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Data** 用于打造实时数据看板、KPI 记分卡、交互式数据可视化与滚动叙事报表。数据与页面以小型 JSON 文档（`db/`）保存，由原生 HTML、CSS、JavaScript 和 `d3` 渲染，每次打开页面都会透明地重新计算最新指标。

> **什么时候不用 Data：** 如果用户要直接编辑单元格和电子表格公式，请用 [Sheets](sheets.zh-CN.md)；如果要按页放映汇报，请用 [Slides](slides.zh-CN.md)。

## 核心功能

- **三种透明的数据源**：
  1. **实时 MCP 连接器查询（`kind: "call"`）**：直接查询本机 `~/.agents/open-artifacts/connectors.json` 中配置的数据库、BI 或 SaaS 工具，按设定的新鲜度策略自动刷新数据。
     这些连接器由 daemon 为整台电脑统一运行；声明了 `mcp` 的 `page` 作品在用户允许后也用同样的连接器。
  2. **附加数据文件（`kind: "file"`）**：上传 CSV、TSV、JSON 或文本文件；CSV 按表头行里最多的分隔符（逗号、分号或制表符）拆分（在空白看板上传 Excel 工作簿时，Agent 会自动将其拆解为干净的 CSV 附表）。
  3. **浏览器端实时计算与解析（`dash.calc`、`dash.loader`）**：实时清洗、关联并计算衍生指标。
- **内置 Sources 溯源面板**：侧边栏清晰展示每个数字来自哪条查询、哪个文件以及数据刷新时间，杜绝“黑盒数字”。
- **交互式筛选器与安全规则**：页面筛选参数（`{{name}}`）直接绑定查询条件，并由 Rust/WASM 规则引擎（`open-artifacts-data-rules`）校验合法性。
- **手改文案、预设风格与设计系统**：支持直接在页面修改文字、切换内置视觉风格（looks），或安装 [Design System](design-system.zh-CN.md)。基础看板令牌默认包含中西文光学字体栈、中英文自动留白（`text-autospace`）、等宽表格数字，以及针对 `[data-read]` 长文栏的版心、行高与标点排版默认值，全部采用低优先级规则，安装设计系统（`dash/look`）或自定义样式时优先生效。
- **兼容 claude.ai 看板页面**：从 claude.ai 搬过来的看板页面，样式不用改。页面里的 `--cds-*` 和 `--font-anthropic-*` 变量名直接对应看板自己的 token，所以照样跟随浅色/深色和任何 look；本地没有对应项的 claude.ai 变量名，`check` 会报出来。
- **共享草稿**：能编辑看板的人共用一份自动保存的草稿，发布之前别人看不到。agent 的一轮修改在结束时自动发布，除非关了 **Auto-publish**（在 **Version history** 面板的 ⋯ 菜单或草稿菜单里）、草稿里还有别人的修改，或草稿开始后看板已有变化；这几种情况要等有人点 **Publish**。丢弃的草稿可以在版本历史里恢复，只能查看的人可以用 **See draft** 打开草稿。
- **Version history** 打开版本面板，从新到旧列出保留的每个版本。点一个版本，页面就换成那一版的内容，数据仍是今天的；开着 **Show changes** 时，下面会列出它改了什么。再点一次、按 Esc 或点 **Back to editing** 回到当前。所有者和编辑者可以在版本的 ⋯ 菜单里选 **Restore this version**（随后的提示里可以 **Undo**）、**Rename** 或 **Add a note**，把名字或备注清空就是删除。超过 500 个版本时，先清理没有名字也没有备注的旧版本，起了名字的最后才清理。
- **共享连接器访问**：在 Sources 里，连接器的 *Load data using* 可以从 *Their access*（按钮上显示 *Each viewer*，只有所有者的页面能跑实时查询）改成 *Your access*：所有者的电脑批准看板各数据集原样写出的调用，替所有打开看板的人运行，筛选器的值只能取规则允许的范围，每个结果至少复用五分钟。批准记录只留在所有者的电脑上，不进作品文件夹，也不进发布出去的副本。`read.sheet` 可以读取 Sheets 连接器返回的单元格。
- **Remix 重构与朗读**：支持将看板 Remix 改写为滚动数据故事或精简视觉短片草稿，并内置朗读（read-aloud）支持。
- **多格式导出**：在 **Share → Export** 中导出 **PDF**、独立 **HTML** 或 **JSON**，也支持整包 `.zip` 归档。PDF 直接在页面里生成文件（纸张大小的分页、浅色外观、文字可选中、链接可点击）；需要打印或自己选纸张和边距时，用 **Print…** 打开浏览器的打印对话框。

- **卡片链接**可以直接打开另一标签页里的图表。复制图表链接后，已有访问权限的人可以回到同一位置。
- **查看协作者的画面**可以同步标签和滚动位置。也可以在助手工作时跟随它正在修改的段落或图表。
- **界面语言**跟随浏览器语言、[设置 → 语言](../settings.zh-CN.md#首页上的设置)里选的语言，或[显示它的应用](../library.zh-CN.md)的语言，支持英文和另外 35 种语言。想换一种，在网址的片段前加参数，比如 `?lang=fr-FR` 使用法语。看板的原文、数据和代码保持原样。

## 用户怎么用

### 创建数据看板或报告
```text
/open-artifacts data 基于 ./signups.csv 制作按月注册与留存率交互看板
/open-artifacts data 连接我们的 postgres MCP 数据源，做一份每周研发 KPI 实时记分卡
/open-artifacts data 把 Q3 各区域营收数据做成一篇可交互的滚动数据故事
```

### 浏览、筛选与迭代
- **核对数据来源**：打开侧边 **Sources** 面板查看查询语句、附件和更新时间。
- **筛选与手改**：点击页面筛选器切换维度，直接点击文案手改，或在空白看板上直接开始：选一种格式，用 **Import a file** 加入 CSV/TSV/JSON/Excel 文件（存好后按文件名列出，可以移除），再按 **Build** 把两者一起发给 agent。还没有 agent 接手这个看板时，页面会说明请求在等待；在 **Ask Agent** 里可以把它交给一个会话，或复制提示粘到 agent 里。
- **评论与 Remix**：在具体图表或指标上留评论点 **Send to agent**，或使用 Remix 派生叙事版本。
- **评论与标记**：在评论模式下（**Comments** 按钮或按 C），点一张卡片、图表、数字或表格就能评论它，也可以用底部的标记工具在页面上画：**Pen**、各种形状（矩形、椭圆、箭头、直线和数字序号；按键 P、R、O、A、L，T 写文字，V 回到选取）、**Text**，以及颜色、粗细、撤销和重做（⌘Z、⇧⌘Z）、**Clear all** 和 **Write comment**。拿着形状工具按 Enter，会在看得到的仪表盘中间加上这个形状；焦点在工具栏上时，工具快捷键、撤销和重做、Delete 和 Esc 的作用跟在页面上一样。手里拿着绘图工具时，按下去是画，不会触发筛选、提示框或下钻；用评论工具时页面自己的点按照旧；离开评论模式一切照常。画好的标记保持选中：可以拖动、拉手柄或按 Delete 删除。**Write comment** 在标记旁边打开评论，并写明有几处标记；可以带文字发，也可以只发标记；对图表或数值的评论也能加标记（评论框右上角的 **Add marks**）。有未发出的标记或文字时离开评论模式会先问，并说明会丢掉什么（**Keep editing** 继续编辑，或 **Discard** 舍弃）。**Discard** 会把标记和为它们写的文字一起丢掉，下一条评论从空白开始；暂存在铅笔图钉上的评论保留它的文字。用键盘时，按 F6 从页面跳到标注工具栏（Tab 也能到），用方向键移到 **Write comment**，按回车进入评论输入框；在输入框里按 Esc 关掉这条评论并回到工具栏，在工具栏上按 F6 回到原来的位置。标记挂在圈住它的最小卡片、图表、表格或数值上，所以滚动、窗口变窄卡片重排、上方内容变化时都会跟着走；如果那个东西形状变化太大或已删除，卡片会说明位置可能变了。评论的东西已经不在页面上时没有图钉；在 **All comments** 里点这条评论，卡片会在列表旁边打开，并说明它所在的东西已被删除，照样可以查看、回复和解决。卡片里总会在评论下面附上这张图（带标记的回复也附上自己的），点它看大图。每个讨论都有编号，显示在图钉、卡片和 **All comments** 里，带标记的会显示缩略图。如果图片拍不了（那里有内嵌框架、视频或来自其他网站的图表），可以选 **Try again** 或 **Post without picture**。你的 agent 会收到编号、评论所在的东西（它的 id 或选择器和位置框、所在标签页、你改过的筛选条件、数据加载时间）、用文字描述的标记（柱子按图表和行、表格的行或单元格）以及图片。
- **把 Claude 数据看板搬过来**：claude.ai 上的数据看板不能从链接复制：它的布局和数据留在 claude.ai 上，数字是用每个查看者自己的连接器取的。请 agent 用同样的数据来源或文件，在这里重做成一个 data 看板。在 claude.ai 上，它的 Export 菜单能存下一个列出数据来源的 JSON 文件，可以交给 agent。
- **导出**：打开 **Share → Export** 导出 PDF、HTML 或 JSON，或选 **Print…** 打开浏览器的打印对话框。PDF 按看板当前的样子（当前标签页、生效的筛选条件）和你看到的宽度生成：窄看板用竖向纸张，宽看板用横向纸张，纸张按浏览器语言选 US Letter 或 A4。屏幕上要滚动才能看完的区域（比如长表格）会完整展开，卡片放得下时不会被分到两页。

### 在长看板里定位和讨论

- 按 Ctrl+F（Mac 上用 ⌘F）在可见正文中查找。先选中文字可以带入搜索词。按 Enter 或 Shift+Enter 切换结果。用 Ctrl+/ 或 ⌘/ 查看快捷键。
- 点一个数据点、拖选表格中连续的单元格，或只选中一句话里的几个字，再选择查看来源、评论或提问。选项随内容和权限变化。图表上的请求可以带上点击处的标签和数值。
- 在“来源”里展开“查询”。把鼠标放在参数上或用键盘聚焦，可以看到它在查询里的每处引用。编辑时用“显示规则”检查取值限制。共享查询的查看者能在允许范围内改值。
- 在编辑模式中按 Shift+F10 打开卡片菜单。用“属性”预览样式，单独重置一项就能恢复它的基础值。
- 在成员菜单中选一位协作者，或用“跟随我”邀请其他人。自己滚动、触摸页面或按 Esc 即可停止。查看者也可以拒绝邀请。
- 分享面板会先提示当前草稿尚未发布。草稿中有他人的改动时，“发布”会先让你确认。共享来源之前，留意谁能读到查询的完整结果。
- 嵌入整页时使用 `#view-inline`，嵌入图表时可用 `#traffic` 这样的卡片地址。只读嵌入允许筛选，禁止保存。链接不授予新权限。

## Agent 怎么用

- **类型 ID**：`data`（`type_url: "open-artifacts://type/data"`）
- **存储结构**：实时 JSON 文档库，位于 `<root>/db/`：
  - `db/dash/meta.json` — `{title, lang?}`
  - `db/dash/params.json` — 筛选器默认值
  - `db/dash/look.json` — 预设风格或已安装的设计系统
  - `db/dash/settings.json` — 数据刷新与新鲜度设置
  - `db/datasets/<id>.json` — 数据集定义（`source` 为 `call` 或 `file`，含 `title`、`description`、`langs`、`updated`、`fixed`）
  - `db/files/index.html.json`（及辅助 `files/*`）— HTML/CSS/JS + `d3` 页面源码

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/data/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/data", title, open: "after_first_write"}` | `open-artifacts open <root> --type data --title "<标题>" --json` |
| 读取文档库 | `ArtifactData {action: "list" \| "get", url, ...}` | `open-artifacts read-db <root> [path] [--text]` |
| 写入 / 修改 | `ArtifactData {action: "batch" \| "set" \| "update" \| "str_replace", url, ...}` | `open-artifacts write-db <root> '<writes>'`（支持 `{"$file":"..."}`） |
| 上传数据文件 | `Artifact {action: "call", url, name: "upload", args: {file: "<绝对路径>"}}` | `open-artifacts upload <root> <file>... [--name N]` |
| 校验 + 运行检查 | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| 查看当前视角/选区 | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |
| 定位图表 | `Artifact {action: "call", url, name: "show", args: {at: ["traffic"], in: "breakdown"}}` | `open-artifacts show <root> --at traffic --in breakdown` |
| 结束定位 | `Artifact {action: "call", url, name: "show", args: {done: true}}` | `open-artifacts show <root> --done` |

### Agent 关键规则
1. **默认只写只读查询**：仅存储只读的 MCP 连接器调用；任何会修改外部状态的调用必须先展示给用户并获得批准。绝不读取 `connectors.json` 中的 `env`/`headers`，也不要修改该文件。
2. **如实标注来源**：动态数据优先用实时查询（`kind: "call"`），静态文件用 `kind: "file"` 且必须填 `updated: {at, by}`，`at` 写当前时间的 ISO 格式，带小时和 `Z` 或时区偏移（只写日期时 `check` 会提醒）；附加文件时提醒用户所有能打开看板的人都可读到完整文件。
3. 覆盖或删除已有文档时必须带 `if_match`，局部修改 `files/index.html` 优先使用 `str_replace`。
4. 用 `check <root> --json` 检查文件，并查看 `pageCheck`。助手空闲时首次打开只报告失败。若报告过期，保持页面可见，约十秒后再查，并单独读取 `data/users/owner/runs`。
5. 给包含标题、图例和图形的外层元素加上 `data-embeddable` 和唯一稳定的 `id`。标签页可隐藏，卡片要保留在 DOM 中。用 `aria-controls` 关联标签按钮和面板。
6. 只改选中范围。行列从 1 开始，表头是第 0 行，`toRow` 和 `toColumn` 包含末格。`part` 表示只选了一段文字。`show` 可带 `filters`，用于临时展示所有者的实时页面，空对象恢复默认筛选。
7. 有认证查询目录时先确认指标口径是否一致。没有合适结果时说明哪些数字是独立计算的。`kind: "call"` 的文本参数由查询自己加引号，`source.rules` 限制可选值。
8. **生成媒体。** 说明开头写着现在能生成什么。图表来自数据，从不用图片来源生成；用户给的录音或视频可以先转写成文字，再拿来用。

完整数据集规范、筛选规则、风格预设与 Remix 指南见 [artifact-types/data/SKILL.md](../../artifact-types/data/SKILL.md) 及 `artifact-types/data/reference/`。
