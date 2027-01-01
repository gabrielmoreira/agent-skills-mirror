# Sheets（电子表格）

[English](sheets.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Sheets** 是一款内置 Rust/WASM 公式引擎的多工作表共享电子表格，底层以操作日志（`sheet/edits.jsonl`）保存在本地文件夹中。适合预算表、项目追踪表、排期表、台账清单以及你和 Agent 共同维护的财务模型。

> **什么时候不用 Sheets：** 如果用户只要一个静态 `.csv`/`.xlsx` 文件，直接生成文件即可；如果要做管理层看板、定制 d3 可视化或直连 MCP 数据源的报表，请用 [Data](data.zh-CN.md)。

## 核心功能

- **完整 Rust/WASM 公式引擎**：支持多工作表实时重算，自动适配区域数字与日期格式。
- **丰富的表格格式与布局**：数字/货币/百分比/日期格式、字体、填充色、边框、合并单元格、自带列筛选按钮的自动美化数据表、冻结行列以及行列分组折叠。
- **数据校验与条件格式**：支持下拉菜单验证、复选框以及条件格式高亮规则。
- **模型与汇总**：数据透视表（按组归拢一张表的记录并求合计）、公式里用的命名区域、给模型输入设默认值和上下限（页面标出改过默认值的输入，并可一键恢复），以及只有指定编辑者能改的受保护区域。
- **追踪与引导**：agent 能追出一个数字由哪些单元格算出、又有哪些单元格依赖它，再在页面里用一步步的引导或点亮单元格的链接带你看。
- **图表与交互控制面板**：直接基于单元格区域绘制图表；还可在独立标签页构建**交互面板**（滑块、按钮、输入框），实时驱动数据页里的假设单元格和公式。选中图表后复制（⌘C、Ctrl+C，或图表菜单里的 **Copy**）：粘贴回表格得到图表，粘贴到别的应用得到它的图片，白底、浅色配色，按屏幕显示尺寸的 2 倍，最长边不超过 4096 像素。
- **多人协作与双层历史**：支持实时光标、单元格/区域锚定评论、整体版本历史以及单单元格修改历史。
- **连接表**：一个标签页的行来自 agent 发起的连接器调用。所有者点 **Refresh**（首次取数前是 **Load data**）就会请 agent 刷新：agent 用自己的工具发起调用，再用 `refresh` 交回记录，或说明为什么没有数据，原因会显示在表格的工具条上。一个调用的第一次刷新会先请所有者确认。agent 处理刷新期间，再按一次会被挡回，最长一分钟；如果 agent 既没交回记录也没说明原因就结束了，所有者过一分钟就能再按。
- **编辑器里用你自己的 AI 模型**：在这台电脑上配好模型来源后，表格的所有者可以让它帮忙：可编辑单元格右键菜单里的 **Suggest tools**，以及用一句话写公式、条件格式规则和图表、生成版本摘要等功能。第一次使用会弹出 Open Artifacts 的授权对话框，选一个来源并允许这个表格（导出带图表的 `.xlsx` 时，图表说明由模型来写，也会先在这个对话框里问你，这一步不调用模型）；版本摘要等后台请求会等表格获得允许后才发出，自己不会弹框。Shell 顶部的 AI 标记会统计调用次数。没有可用模型时（访客、设了 `OA_SAMPLE=off` 的站点、较旧版本的 Open Artifacts）这些功能不显示。在站点上用的是你自己的 key：在同一个对话框里添加，存在你的浏览器里（见[放到站点上](../hosting.zh-CN.md#调用模型的页面和编辑器)）。
- **导入与导出**：支持导入 **CSV**；在 **Share → Export** 或命令行中导出 **Excel（`.xlsx`）** 或单工作表 **CSV**，并支持整包 `.zip` 归档。

## 用户怎么用

有可用模型时，右键点击可编辑的单元格，在 **Find formatting tools** 中输入文字即可在本地搜索格式工具。选择 **Suggest tools** 后，模型只会收到你输入的文字和可用格式工具的名称、ID，不会收到单元格内容。点击建议项或按回车键确认高亮的工具后，表格才会应用相应的格式。

### 创建电子表格
```text
/open-artifacts sheets 按类别统计预算、实际支出与差额的月度家庭预算表
/open-artifacts sheets 带定价与流失率滑块的 SaaS 12 个月财务预测模型
/open-artifacts sheets 带状态下拉菜单、复选框和条件格式的招聘进度追踪表
```

也可以不用 Agent 直接开始：在首页的**新建**菜单里选 **表格**（Sheets）（名字以后可以在卡片上改），就会打开一张空白表格的编辑器，自己在单元格里输入。点 **Send to agent** 发出的内容会先等着，直到有会话接手这张表。

### 编辑、分析与导出
- **直接编辑单元格**：像常规表格一样输入数值和公式（`=SUM(...)`、`=IF(...)` 等）、使用表头筛选、增删工作表或调整格式。
- **缩放表格。** 指针停在单元格、公式栏、工具栏或缩放按钮上时，触控板双指捏合默认只缩放表格，评论模式下的标注工具栏、打开的评论和 **All comments** 列表也一样。在顶部标题栏、面板或菜单上捏合不会触发缩放。要缩放整个网页，可以在缩放菜单里打开 **Zoom shortcuts enlarge everything**。
- **选中单元格留评论**：框选单元格或区域（如 `B4:C6`），留评论（如“加一列同比增长率并画成柱状图”），点击 **Send to agent**。
- **在单元格上标注**：进入评论模式（外壳里的 **Comment or mark** 按钮）后，格式工具栏让位给标注工具：**Pen** 画笔、矩形、椭圆、箭头、直线、带数字的 **Step** 序号和 **Text** 文字，可选颜色和线宽，还有 **Undo**、**Redo** 和 **Clear all**（单键 **P**、**R**、**O**、**A**、**T**，**V** 回到评论工具；⌘Z 和 ⇧⌘Z，或 Ctrl）。圈住单元格或从一格指向另一格，点一个标记可以移动或调整大小，然后点 **Write comment** 在标记旁边写下你的意思；从一个单元格开始的评论也能点右上角的 **Add marks** 加标记。标记属于评论而不是工作簿：它们挂在所圈住的单元格上，所以 Agent 听到的是它自己写法的地址（`Sheet1!B2:D4`），并附一张表格的图。评论带编号（卡片和 **All comments** 里显示 **#3**）；打开评论会在它的单元格上重新画出标记，上方或左边插入行列时标记跟着走。单元格的形状变了，卡片会说明位置可能变了。评论所在的工作表、行或列被删掉后，网格上就没有它的标记了；在 **All comments** 里点这条评论，卡片会在列表旁边打开，并说明它所在的东西已被删除，照样可以查看、回复和解决。卡片里总会在评论下面附上这张图（带标记的回复也附上自己的），点它看大图。冻结的表头行和合并单元格按它们显示的样子命名。带着没发出的标记或文字离开会先问你，并说明会丢掉什么（**Keep editing** 继续编辑，或 **Discard** 舍弃）。**Discard** 会把标记和为它们写的文字一起丢掉，下一条评论从空白开始；暂存在铅笔图钉上的评论保留它的文字。用键盘时，按 F6 从表格跳到标注工具栏，用方向键移到 **Write comment**，按回车进入评论输入框；在输入框里按 Esc 关掉这条评论并回到工具栏，在工具栏上按 F6 回到原来的位置。标记压在图表上时拍不了图，评论会给出 **Try again** 或 **Post without picture**。只画在图表上的标记说的就是这张图表：Agent 收到的是图表的标题和 `chartId`，而不是它下面的单元格。写带标记的评论或打开它时，它的单元格只描边、淡淡着色而不填满，让标记更醒目。
- **追溯改动**：随时打开版本历史或单元格历史查看数值演进。
- **把 Claude 表格搬过来**：claude.ai 上的表格（Sheets）不能从链接复制：它的单元格留在 claude.ai 上，链接分享出来的只是 Claude 的编辑器。从它的 Export 菜单导出成 Excel（`.xlsx`）或 CSV。在这里，用添加工作表菜单（左下角的列表按钮）里的 **Import CSV**，或者把 CSV 拖到表格上，每个 CSV 成为一张工作表，公式会变成它们算出的值；同一个菜单里的 **Import from Excel** 接收 `.xlsx`，并请 agent 把它导进来。
- **导出**：打开 **Share → Export** 导出 Excel（`.xlsx`）工作簿或单表 CSV。Excel 收不下的公式会存成它的值，导出时会说明：用了 Excel 没有的函数，或超过了 Excel 的上限（公式里的一段文字超过 255 个字符、函数嵌套超过 64 层、参数超过 255 个）。
- **界面语言**跟随浏览器语言，或[显示它的应用](../library.zh-CN.md)的语言：有英文、简体中文和韩文。想指定一种，在[设置 → 语言](../settings.zh-CN.md#首页上的设置)里选，或在表格地址上加 `?lang=zh-CN`、`?lang=ko` 或 `?lang=en`。单元格内容、工作表名称、函数名和公式保持原样。筛选框、单列的搜索框和条件格式规则也认中文句子，如`只看金额大于100的`；有认不出的部分时不猜，和其他读不懂的句子一样处理。

## Agent 怎么用

- **类型 ID**：`sheets`（`type_url: "open-artifacts://type/sheets"`）
- **存储结构**：结构化操作日志，位于 `<root>/sheet/`（`sheet/sheet.json` + `sheet/edits.jsonl`）。**严禁直接手改底层文件**，必须通过 `read`、`update`、`refresh`、`batch`、`widget` 动作读写。

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/sheets/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/sheets", title, open: "after_first_write"}` | `open-artifacts open <root> --type sheets --title "<标题>" --json` |
| 读取工作表/单元格 | `Artifact {action: "call", url, name: "read", args: {payload: {kind: "readSheets" \| "readCells" \| ...}}}` | `open-artifacts read <root> '<payload>'` |
| 写入编辑 | `Artifact {action: "call", url, name: "update", args: {payload: {kind: "applyEdits", base: <rev>, edits: [...]}}}` | `open-artifacts update <root> '<payload>'` |
| 添加图表/交互面板 | `Artifact {action: "call", url, name: "batch", args: {calls: [...]}}` | `open-artifacts batch <root> <file>` |
| 查看当前选区 | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root> [--json]` |
| 导出 XLSX / CSV | `Artifact {action: "call", url, name: "export", args: {file?: "<绝对路径>"}}` | `open-artifacts export <root> [file.xlsx \| --csv --sheet <名称>]` |
| 刷新连接表 | `Artifact {action: "call", url, name: "refresh", args: {payload: {sheet, callDigest, records} \| {sheet, callDigest, failed: {why}}}}` | `open-artifacts refresh <root> '<payload>'` |

### Agent 关键规则
1. 首次操作前先阅读 `artifact-types/sheets/reference/core.md`（建表看 `building.md`，图表和交互面板看 `charts.md` / `interactives.md`，数据透视表、模型输入和追踪看 `pivot-tables.md`、`defaults.md`、`pointing.md`）。
2. `writeCells` 不可撤销且会覆盖整块区域，写入前务必先读取单元格；始终传入最新版本号 `base`（空目录首次写入可传 `0`），遇版本冲突时先 `readSheets` 重读再合并重试。
3. 窄窗默认约显示 6 列，把最重要的列排在最前面；汇总区与参数输入放在表格上方并空一行，冻结到表头行。
4. 需要滑块/按钮实时调参的看板，将交互面板建在独立标签页，由其驱动旁边数据页里的公式。
5. **发布到站点后**，表格是一份会同步的[本地副本](../connecting-agents.zh-CN.md#你电脑上的副本)：照样用这些调用，断网时也行。同步会合并两边的编辑，公式和图表会跟着在那边插入或移动过的行走。同步之后 revision 会变新：写之前先读。两边改了同一个单元格或设置，或者一边删掉了另一边写过的工作表、行或列时，它会来问（[冲突](../agent-guide.zh-CN.md#已发布的作品和它的本地副本sync)）。
6. **生成媒体。** 说明开头写着现在能生成什么。用户给的录音或视频可以先转写成文字，再填进表格；图表来自单元格。

完整编辑操作、公式函数、图表与交互面板参考见 [artifact-types/sheets/SKILL.md](../../artifact-types/sheets/SKILL.md) 及 `artifact-types/sheets/reference/`。
