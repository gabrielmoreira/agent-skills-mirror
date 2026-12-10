# Docs（协作文档）

[English](docs.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Docs** 用于创建多标签页的富文本协作文档，底层采用带块 ID 与字符 ID 的结构化文档库（`doc/doc.json`）。适合方案、技术规格、项目计划、报告、备忘录、手册、指南、会议纪要等需要共同撰写、审阅修订建议、划词评论、分享和导出的长篇文档。

> **什么时候不用 Docs：** 看完即走的一次性回答直接留在对话即可；就地修改用户发来的 `.docx` 原文件请直接改原文件；按页演示请用 [Slides](slides.zh-CN.md)。

## 核心功能

- **多标签页与子标签页**：在一份作品内用多级标签页组织复杂方案或手册，并支持跨标签页实时链接芯片（重命名标签页时自动更新）。
- **富文本块与 Mermaid 图表**：标题、段落、无序/有序/任务清单、表格、代码块、引用、分割线、上传图片，以及实时渲染的 `mermaid` 图表。
- **行内智能芯片（Chips）**：插入日期（`YYYY-MM-DD`）、`@` 提及、标签页链接和自定义下拉状态选项（`enums`）。
- **修订建议模式（Suggestions）**：Agent 或协作者可以以“建议”形式提交修改，由你逐条接受或拒绝，并可针对某条建议直接评论讨论。
- **渐进式实时成稿（`pending` 占位块）**：Agent 先写出文档骨架与各章节 `pending` 占位块并立即打开页面，随后逐节填充，让你实时看到文档生长。
- **划词评论、表态、查找替换与分标签版本历史**：评论可精准锚定到具体字词或修订建议，支持查找替换以及每个标签页独立的版本回溯。
- **多格式导入与导出**：
  - **导入**：Markdown（`.md`）、纯文本、**Word（`.docx`）** 和 **PDF**（可新建文档，也可作为新标签页导入到已有文档）。
  - **导出**：在 **Share → Export** 或命令行导出 **Markdown**、**Word（`.docx`）**、**PDF**（Letter / A4）与 **HTML**，并支持整包 `.zip` 归档。

## 用户怎么用

### 创建或导入文档
```text
/open-artifacts docs 一份 2027 年招聘计划，分岗位、预算、时间线三个标签页
/open-artifacts docs 导入 ./spec.docx，并以修订建议模式优化表达清晰度
/open-artifacts docs 一份认证服务迁移技术 RFC，带 Mermaid 时序图
```

也可以不用 Agent 直接开始：在首页「新建」下面点 **文档**（Docs）图块（名字以后可以在卡片上改），就会打开一份空白文档的编辑器，自己动手写。在这里点 **Send to agent** 发出的评论会先等着，直到有会话接手这份文档（它调了 `adopt`，或你在 Ask 面板里选了一个会话），那个会话再收到它，只收到一次。

### 编辑、审阅建议与导出
- **直接撰写与组织**：在编辑器中直接输入与排版，在侧边栏增删标签页/子标签页，插入日期、下拉状态或任务清单。
- **页面四周的控件**：页面底部的工具栏里有 **Font**、**Table**、**Image**、**Checklist**、**Dropdown** 和 **More**（字数、列表、引用、代码块、分隔线、目录、日期，以及 **Make page wide**）；有 Agent 在听时，最后还有 **Ask Agent**，点它在光标处打开提问框。左上角的卡片（☰）打开标签页列表，**Show on page** 把标签页列在正文旁边。右上角的卡片切换 **Editing** 和 **Suggesting**（两者图标不同），并设置缩放（**Fit**、50% 到 200%），同一个菜单里还有 **Find and replace**（⌘/Ctrl+F）。点文档标题（⌄）打开它的菜单：**Show all comments**、**Version history**、**Rename**，所有者还有 **Lock document**。还有谁打开了这个文档，显示在 Shell 顶栏里 **History** 和 **Share** 旁边。Shell 顶栏的 **Comments** 按钮打开和关上评论列表；关上它（或在列表里按 Esc）后，评论回到打开列表前的样子：显示在正文旁边，或者是隐藏的（Alt+Shift+C）；换到别的标签页时列表也会关上。版本列表和评论列表在页面旁边一次只开一个：打开一个，另一个就关上。版本列表分两个标签：**History** 用时间作每个版本的标题（最新的一条标着 **Current**），同一个作者在同一天连着存下的版本合成一行，点它的箭头展开；每行的 **More actions**（⋯）可以恢复这个版本，或者另存一份副本。**Files** 列出加到各标签页里的图片，点一张就打开它所在的标签页。在正文里按 Esc 会跳到工具栏。
- **目录**：输入 `/`，选 **Table of contents**。目录把本标签页的标题（到三级为止）列成链接，标题改名、增删时自动跟着变。选中目录可以用它的工具条（或按 F6），按 Esc 离开目录。
- **移动表格**：鼠标移到表格上，表格左侧会出现拖动手柄。拖动它可以把整张表格挪到其他块之间（不能拖进表格里）；点击它会选中表格的全部单元格。
- **调整表格宽度**：鼠标移到表格上，拖动表格右下角的 ↔ 手柄。各列按比例一起变宽或变窄，最宽到正文旁边能放下的宽度；接近正文宽度或这个最大宽度时会自动对齐。撤销一次就能恢复。
- **在末尾加行或列**：鼠标移到表格最后一列，表格右侧会出现 **+** 条；移到最后一行，表格下方会出现一条。点击它会在最后一列之后加一列（或在最后一行之后加一行），光标落在新单元格里、与点击处对齐。
- **字数统计**：页面底部的 **More** 菜单（⋯）里显示当前标签页的字数和字符数，有选区时也显示选区的。中文、日文按词计数。
- **链接到选区**：选中一段文字，点 **Copy link to selection**（⌘/Ctrl+Alt+L）。打开这个链接会滚到那段文字并高亮它。
- **链接到标题**：鼠标移到标题上，标题最后一个字后面会出现链接按钮。点击它会复制指向这个标题的链接。
- **自己提建议**：切到 **Suggesting** 后，你打的字、删的字都会变成你的建议，不直接改正文；加格式（加粗、链接、高亮、文字颜色）也一样，被接受前文字先显示成新样式。在段落中间按回车，是建议在这里分段；在段首按退格（或跨两段删除），是建议去掉中间的分段；在你刚建议的分段后面按退格，就把这个建议收回。自己的建议只有自己能撤回（⌘/Ctrl+Z 撤回最近一条），别人只能接受或拒绝。
- **审阅修订建议**：逐条点击接受或拒绝 Agent 提出的建议，或在具体文字/建议上留评论后点 **Send to agent**。在已有线程里追问时，保留 **Send to agent** 的勾选就能发给 Agent。取消勾选可以只把回复留在评论里。如果连接中断，Docs 会在重连后发送评论或回复，并为新评论保留提交时的选区。评论发出前，它挂的文字如果已被删掉，就不会发出：评论框会说明原因并保留你写的内容；重连后补发的评论会显示为未发出，正文可以复制。
- **评论**：用 `@` 提及某个人或 Agent（提及 Agent 的评论会发给它），中文里写“请@宝玉看一下”“@Agent，帮我改”也能识别。可以在评论串的菜单里指派负责人，评论只提及一个人时也可以勾选 **Assign to** 直接指派。评论列表能按 **Open**、**Involving you**、**Resolved**、**All** 筛选，并标出你还没读的回复。
- **导入已有文件**：让 Agent 将本地 `.md`、`.docx` 或 `.pdf` 导入为新标签页。
- **把 Claude 文档搬过来**：claude.ai 上的文档不能从链接复制（它的正文留在 Claude Docs 里）。从它的 Export 菜单把每个 tab 导出成 Word 或 Markdown，再把这些文件导入这里的同一个文档，每个文件成为一个标签页。
- **导出**：打开 **Share → Export** 下载 Markdown、Word（`.docx`）、PDF 或 HTML。文档有多个标签页时，导出 Word 和 PDF 会先问只导出当前标签页还是全部标签页。

## Agent 怎么用

- **类型 ID**：`docs`（`type_url: "open-artifacts://type/docs"`）
- **存储结构**：带块/字符 ID 的多标签页文档库，位于 `<root>/doc/`（`doc/doc.json`）。**严禁手动编辑 `<root>/doc/` 下的文件**，必须通过类型动作操作。

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/docs/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/docs", title, open: "after_first_write"}`，再 `call` `create` | `open-artifacts create <root> <birth-json>`（或 `--markdown <file>`） |
| 导入文件 | `Artifact {action: "call", url, name: "import", args: {file: "<绝对路径>", name?}}` | `open-artifacts import <root> <file> [--name n]` |
| 读取大纲/正文/搜索/历史/建议 | `Artifact {action: "call", url, name: "read", args: {call: {ref, payload: {kind: "outline" \| "view" \| "search" \| "markdown" \| "history" \| "suggestions"}}}}` | `open-artifacts read <root> [<tab> [--view \| --search ... \| --markdown \| --suggestions \| --history]]` |
| 修改 / 提修订建议 | `Artifact {action: "call", url, name: "update", args: {call: {ref, payload: {ops: [...], ifRev?, suggest?: true}}}}` | `open-artifacts update <root> '{"tab":"<tab>","ops":[...],"suggest":true}'` |
| 批量建标签页 / 下拉列表 | `Artifact {action: "call", url, name: "batch", args: {call: ...}}` | `open-artifacts batch <root> <call>` |
| 上传图片 | `Artifact {action: "call", url, name: "upload", args: {file: "<绝对路径>"}}` | `open-artifacts upload <root> <file>...` |
| 导出 | `Artifact {action: "call", url, name: "export", args: {format: "md" \| "docx" \| "pdf" \| "html", tab?, paper?, out?}}` | `open-artifacts export <root> --format docx\|pdf\|html [--tab t] [--paper a4\|letter] [--out file]` |
| 校验 | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |

### Agent 关键规则
1. **先骨架后填充**：先用标题与各章节 `pending` 块建好文档并立刻展示页面，再逐章 `update` 替换占位块，让用户实时看到内容生成。
2. **严禁直接写 `<root>/doc/`**（也不要用 `Artifact publish` 传 `files`）：全部通过 `create`、`read`、`update`、`batch`、`delete`、`import`、`export` 完成。在 daemon 下用 `Artifact call` 调用，不要直接跑类型脚本：调用会经过打开着的页面的服务器。脚本连不上服务器时会自己写文件夹，写时持有文档的写锁（`doc/.write.lock`），服务器一秒内重新读入，所以打开着的页面能看到，后面的写入也不会把它覆盖。
3. 更新时传入 `ifRev` 防止覆盖用户正在打字的内容；修改用户已有文稿时，除非明确要求直接改写，否则优先用 `"suggest": true` 提出建议。
4. 在 Markdown 中使用 `<?oa block KEY?>` 放置芯片，并在 `blocks` 中定义对应条目（`pending`、`date`、`mention`、`dropdown`、`paragraph`）。

完整 ops 语法、芯片规范、标签页与修订建议工作流见 [artifact-types/docs/SKILL.md](../../artifact-types/docs/SKILL.md) 及 `artifact-types/docs/reference/`。
