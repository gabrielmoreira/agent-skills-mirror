# Whiteboard（白板）

[English](whiteboard.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Whiteboard** 是一块多人共享、以小型实时同步 JSON 文档存储的无限白板，让你和 Agent 在同一块画布上并肩梳理思路。适合头脑风暴、迭代复盘、流程图、系统架构图、思维导图、用户旅程图和团队工作坊。

> **什么时候不用 Whiteboard：** 不适合像素级 UI 界面设计或印刷品（请用 [Design](design.zh-CN.md)）、分页演示文稿（请用 [Slides](slides.zh-CN.md)）或长篇文档（请用 [Docs](docs.zh-CN.md)）。

## 核心功能

- **丰富的白板元素**：便利贴、基础图形、分区框（sections）、自由文本、智能连线箭头（由 Rust/WASM 几何引擎驱动）、手绘笔迹、上传图片与 SVG、表格、投票贴纸（stickers）、倒计时器、链接卡片，以及**可运行交互网页嵌入（embeds）**（小型原型、计算器、动态图表等）。
- **多人实时协作**：分享到局域网或自托管站点后，支持实时光标、协作者头像、同步编辑和工作坊计时器。
- **懂空间的 AI 队友**：Agent 能感知你当前选中或评论锚定的区域，按逻辑排版整理杂乱内容，在已有分区上自然延伸而不是在旁边复制一份，并在放大元素时自动推开相邻项避免重叠。
- **评论与 “Send to agent”**：将评论钉在具体元素或区域上，一键发给 Agent 处理。
- **导出与归档**：在 **Share → Export** 中导出 **PNG** 图片（白板上有流动箭头时还能导出 **GIF 动图**或 **MP4 视频**），或用 CLI 将整个白板（文档、上传素材、评论、历史）打包为可迁移的 `.zip`。

## 用户怎么用

### 创建白板
```text
/open-artifacts whiteboard 上个迭代的复盘白板，包含做得好的、痛点和改进项
/open-artifacts whiteboard 事件驱动支付系统的整体架构图
/open-artifacts whiteboard Q4 增长实验的思维导图
```

也可以不用 Agent 直接开始：在首页「新建」下面点 **白板**（Whiteboard）图块（名字以后可以在卡片上改），就会打开一块空白白板的编辑器，自己添加便利贴（在白板上右键，选 **Add a note here**）。用别的方式建出来的空白板会先显示空状态页，点其中的 **从空白开始**（英文界面是 **Start blank**）打开同一个编辑器。点 **Send to agent** 发出的内容会先等着，直到有会话接手这块白板。

### 协作与导出
- **自由创作与整理**：拖拽便利贴、用分区归类、画连线和草图、用贴纸投票、打开计时器主持讨论。
- **移动视图**：滚轮或触控板双指滑动平移，**⌘ + 滚轮**（Ctrl + 滚轮）或双指捏合以指针为中心缩放。按住鼠标**右键**或**中键**拖动、按住**空格**拖动，或用抓手工具（**Hand**）都能平移白板；右键拖动不改变选中、也不弹菜单，右键单击不动仍然打开右键菜单。想用滚轮直接缩放（适合用鼠标的人），在缩放菜单里打开 **Scroll to zoom**：之后滚轮不用按 ⌘ 就以指针为中心缩放，平移改用拖动；本身能滚动的内容照旧滚动。打开时触控板的双指滑动也会缩放。这个选择记在当前浏览器里，设计画布、白板和幻灯片的 Canvas 视图共用。
- **跳到分区**：打开右上角的缩放菜单，在 **Go to section** 里选一个分区，视图会平滑地移到那里（连同标题，最多放大到 100%）。没有标题的分区不列出。
- **链接到白板上的内容**：右键一个元素选 **Copy link to item**，再把它粘贴到白板上成为链接卡片，或粘贴到图片的链接、文字链接里；在文字链接的输入框里也可以直接从列表选一个分区。点这样的链接，视图会移到那个元素并短暂圈出它；底部的 **Back** 回到原来的位置。目标元素被删掉的卡片会变灰。在浏览器里打开复制的链接，会直接打开白板并定位到那个元素。
- **流动箭头**：选中一根箭头，打开 **Line**，选 **Flowing**，虚线的小段就会一直朝箭头方向走，用来表示有东西沿这条线在流动（请求、数据、资金）。选 **Dashed** 就停下来。只想在自己屏幕上不动，可以在缩放菜单里关掉 **Animate lines**；系统设置了减少动态效果时也不动。
- **结合上下文让 Agent 协助**：框选一组便利贴或留一条评论（如“按主题聚类并总结前三大风险”），点击 **Send to agent**。会话一时接不了时，发出的请求显示 **Queued**；会话取走后显示 **Sent**，会话这一轮结束时显示 **Done**，不论 Agent 有没有在白板上标出它正在处理的区域。
- **把 Claude 白板搬过来**：claude.ai 上的白板不能从链接复制：白板上的内容留在 claude.ai 的实时存储里，链接分享出来的只是 Claude 的编辑器。从它的 Export 菜单下载成 PNG，再把图片拖到这里的白板上；或者让 Agent 在这里把它重画成一个白板。
- **导出**：打开 **Share → Export** 下载 PNG 图片；白板上有流动箭头时，还可以下载循环播放的 **Animated GIF**（半秒一圈、10 帧，取景和 PNG 一样）或 **MP4 video**（6 秒、无声，最长边 1920 像素）。浏览器不能生成视频时，MP4 一行显示为灰色，并说明原因。生成文件期间白板显示 **Exporting…**；在运行 Open Artifacts 的那台电脑的浏览器里，文件存进那台电脑的 Downloads 文件夹，不走浏览器的下载，所以随后白板显示 **Exported** 和文件的完整路径（[导出的文件存到哪里](../artifact-types.zh-CN.md#导出的文件存到哪里)）。

## Agent 怎么用

- **类型 ID**：`whiteboard`（`type_url: "open-artifacts://type/whiteboard"`）
- **存储结构**：实时 JSON 文档库，位于 `<root>/db/`：
  - `db/board/meta.json` — 白板标题与元素叠放顺序。
  - `db/elements/<id>.json` — 每个白板元素一个文档（便利贴、图形、分区、文本、箭头、手绘、图片、表格、贴纸、计时器、链接卡片、嵌入网页）。

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/whiteboard/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/whiteboard", title, open: "after_first_write"}` | `open-artifacts open <root> --type whiteboard --title "<标题>" --json` |
| 读取白板 | `ArtifactData {action: "list", url, collection: "elements"}` / `get` `board/meta` | `open-artifacts read-db <root> [elements \| board/meta]` |
| 写入 / 批处理 | `ArtifactData {action: "batch", url, writes: [...]}`（`set`/`update`/`delete`；覆盖已有文档的 `set` 和 `delete` 要带 `if_match`） | `open-artifacts write-db <root> '<writes>'`（支持 `{"$file":"..."}`） |
| 上传图片 | `Artifact {action: "call", url, name: "upload", args: {file: "<绝对路径>"}}`（返回的 `/_blob/<id>` 就是图片元素的 `src`） | `open-artifacts upload <root> <file>...` |
| 校验 | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| 查看视角/选中项 | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |

### Agent 关键规则
1. 用贴合主题的空间形态布局（循环用环形、跨团队流转用泳道、拆解用树状、对比用矩阵），避免千篇一律的方框网格。
2. 新建白板整体范围控制在约 `1500×750`，保证打开时缩放比例清晰可读；留足间距（相邻元素 24 px、箭头间距 64 px、带文字箭头 144 px）。
3. 尊重用户在白板上的手动修改：写前先重新读取，原地扩展而不在旁边另起一套副本，放大元素时同步平移相邻元素和附着贴纸。
4. 优先用 `ArtifactData` `batch`（单批最多 500 条写入）原子提交；在 `update` 中用 `{"__delete__": true}` 删除字段。
5. 只有在「有东西沿这条线在走」是重点时，才用 `"dash": true, "flow": true` 让箭头流动；它算白板上的一种标记，要在图例或标签里说明含义（只写 `flow` 不写 `dash` 时 `check` 会提示）。
6. 用 `#element=<id>` 链接同一白板上的元素（链接卡片、图片的 `href`，或文本里的 `[文字](#element=<id>)`），做目录或在大白板上串起一条路线；删掉元素时一并修改或删除指向它的链接（`check` 会提示）。

完整元素 schema、绘图与创意协作规范见 [artifact-types/whiteboard/SKILL.md](../../artifact-types/whiteboard/SKILL.md) 及 `artifact-types/whiteboard/reference/`。
