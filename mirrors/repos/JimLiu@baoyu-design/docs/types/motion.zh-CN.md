# Motion（短动画）

[English](motion.md) · [所有 Artifact 类型](../artifact-types.zh-CN.md)

**Motion** 用于制作短动画影片——原理科普、产品宣传片、发布短片、界面演示、片头片尾与动图 GIF。每个场景都是按时间 `t` 纯函数绘制的 HTML/CSS/JavaScript 代码，画在有光有层次的绘制布景上，以小型 JSON 文档（`db/`）保存在本地，可在网页中即时播放、手改并逐帧导出为视频。一部影片可以有多个版本，也可以按多种画幅播放。

> **什么时候不用 Motion：** 如果需要演讲者手动翻页控制节奏，请用 [Slides](slides.zh-CN.md)；如果只需要静态视觉海报或界面，请用 [Design](design.zh-CN.md)。

## 核心功能

- **按时间确定性渲染的场景**：每个场景（`modules/scene-<id>.js`）都是关于时间 `t` 的纯函数，既支持浏览器丝滑拖拽进度条，也保证逐帧导出视频完全一致。
- **先粗剪、再实时精修**：先写出粗剪（`stage: "rough"`）并立即打开播放器，让你边看分镜预览，边看 Agent 实时补齐画面、动效、配乐和精修。整片完成后，Agent 会把每个场景截静帧看一遍，修好发现的问题再交给你。
- **绘制布景与可改的分镜计划**：每个场景分层绘制布景，有主光、纵深和天气；物件按共享的计划（`W.plan`）运动，之后改镜头或某个物件的时间只是改一小段数据。
- **场景转场**：每个场景可以淡入、推入、擦入或圆形展开进场（`scenes.json` 里的 `"enter"`），在页面上也能改。
- **代码合成配乐与带字幕旁白**：通过 `modules/score.js` 合成背景音乐与音效，通过 `modules/narration.js` 与音频素材加入带同步字幕的旁白，也可以直接播放视频片段自己的原声（采访、演讲），逐句配字幕，不用手动剪音频。
- **免写代码的直接手改**：在播放器里可以直接**改字（retype）**、**换色（recolor）**、**换字体（refont）**、**剪辑时长和转场（recut）**、**微调单个元素样式（retouch）**，还能**加标题**，在场景上叠加**视频、图片、形状和声音**。这些手改保存在独立记录中，后续 Agent 修改影片时也会尊重你的调整。
- **胶片时间轴**：带缩略帧的场景卡、时间标尺和缩放，标题、字幕、转场、叠加图层和声音各占一行。
- **你自己的照片、视频和字幕**：在页面上把照片或视频加成一个场景，直接在画面上改字幕，或导入 SRT、VTT 字幕文件。
- **多版本与多画幅**：让 Agent 再做三个版本或一个不同的版本，在播放器上方的版本条里切换；或给同一部片加上竖屏 9:16、方形 1:1、竖版 4:5，按新画幅重新排版，而不是裁切。
- **撤销 Agent 这一轮的改动**：Agent 做完后，页面会提供一键撤销它刚才的全部改动。
- **设计系统与真实产品素材**：支持安装 [Design System](design-system.zh-CN.md)，或上传真实的 Logo、图标、字体、产品界面截图和视频/音频片段。
- **频闪安全检测与视觉自检**：内置 Rust/WASM 频闪检测确保每秒闪烁/切换不超过 3 次；Agent 还可用无头 Chromium 运行 `stills` 截取任意时间点的静帧逐场检查画面。
- **时间点与画面位置评论**：可将评论钉在某一秒或画面中的具体坐标点，点击 **Send to agent** 交由 Agent 精准修改。
- **多格式导出**：在 **Share → Export** 中导出 **MP4**、**GIF**、带透明通道的 **MOV**（用作叠加层）、**独立 HTML 播放器** 或 **源码 ZIP**。导出 MP4、GIF 或 MOV 之前，对话框会给出文件大小和大约要多久；时长按导出的画法连续画几小段帧来测。渲染帧时，进度里还会显示这台电脑每秒画多少帧（按最近两秒算），可以借此大致看出它做这部片子有多快。导出 MOV 时，画好的帧先写到磁盘上浏览器给这个页面的存储（源私有文件系统，OPFS），不放在内存里，片子再长也不会占满电脑内存；文件存好、不再用到之后，这些帧会被删掉（页面先关掉的话，下次打开编辑器时删）。浏览器没有这种存储，或者存储空间不够时，帧仍放在内存里。

## 用户怎么用

### 创建短动画
```text
/open-artifacts motion 为我们的开源 CLI 工具做一段 20 秒的发布宣传动画
/open-artifacts motion 做一段 30 秒的动画科普，讲清 DNS 解析是如何工作的
/open-artifacts motion 用 Acme 设计系统做一段 10 秒循环播放的宣传 GIF
```

### 播放、手改与导出
- **观看与拖拽**：随时播放/暂停、拖拽时间轴、开关字幕与声音，从粗剪阶段即可实时观看成片进度。
- **直接手改**：点击画面文字直接改写，切换配色方案和字体，拖拽调整单个场景时长，换转场，加标题或形状，或点选单个元素微调样式。
- **更多版本与画幅**：在播放器上方的版本条里让 Agent 做更多版本，复制或重命名某个版本，或加一种画幅。
- **按时间点/画面位置留评论**：暂停在任意帧，在时间点或具体元素上钉一条评论（如“这里入场放慢半秒，主标题字号再大一点”），点击 **Send to agent**。
- **导出**：打开 **Share → Export** 渲染并下载 MP4、GIF、MOV、独立 HTML 播放器或源码 ZIP。MP4 和 MOV 的声音在画帧的同时渲染；帧先画完时，对话框会显示声音渲染到了多少。点 **Cancel** 两者一起停下。

### 导入影片的源码 ZIP

影片的源码 ZIP 可以在这里变回一部 Motion 影片：可以是用这个类型自己的导出（**Share → Export** 里的 **Code**）存下的，也可以是 claude.ai 上的 Motion 导出的。把 ZIP 交给你的 Agent（“导入这部影片：~/Downloads/launch.zip”），或者运行：

```bash
open-artifacts import ~/Downloads/launch.zip                     # 放进你的 Open Artifacts 文件夹
open-artifacts import ~/Downloads/launch.zip --folder ./launch   # 放进你指定的文件夹
```

在 Open Artifacts Desktop 里，**文件 > 导入…**也能导入它。

- 影片是这台电脑上的一个新 motion 作品，按影片标题命名（`film.json` 里的，或 claude.ai 的 `film/meta.json` 里的），所在文件夹按 ZIP 里的文件夹命名。
- 保留的：成片脚本（`cut.js`，或 claude.ai 的 `film/script.js`）、`modules/` 里的每个模块（一个文档放不下的大模块，按影片存储的方式拆开），以及 `assets/` 里的图片、字体、视频片段和声音，它们会变成影片的上传素材。
- 不提示就略过的，因为导出时会重新生成：说明文件、`index.html`、`score.mid`（配乐就是 `modules/score.js`）和 `fonts/`（播放器有自己的字体，页面会重新获取影片用到的 Google Fonts 字体）。
- 其他文件也会略过，并列在答复的 `notes` 里：`open-artifacts import` 会把它们打印出来，Desktop 的“导入…”不会显示。
- 素材的尺寸和备注不会恢复，回来的只有文件本身和它的类型。
- 不能存成影片的 ZIP 会被拒绝，并写明是哪个 ZIP、哪个文件，什么都不会写下。比如 `film.json` 或 `film/meta.json` 里没有标题、模块或素材的文件名结尾影片不认识、文本不是 UTF-8、模块拆开后还是太大。导入时 ZIP 里的任何东西都不会运行。
- 来回一趟：用 **Code** 存下的影片再导入，播放起来和原来一样。导出时，手改过的文字、颜色和字体已经写进影片的代码；成片脚本、模块和素材按存下时的样子回来，影片的时间是导出的时间。

## Agent 怎么用

- **类型 ID**：`motion`（`type_url: "open-artifacts://type/motion"`）
- **存储结构**：实时 JSON 文档库，位于 `<root>/db/`：
  - `db/film/meta.json` — `{"v": 1, "title", "updatedAt"}`
  - `db/film/script.json` — `{"code": "window.CUT = kit.scenes();"}`（首批次最后写入）
  - `db/modules/scenes.json.json` — 场景列表与转场、阶段（`"rough"` → `"final"`）、画幅尺寸、帧率、配色板与字体、`"prompt": "2"`、其他画幅（`"ratios"`）
  - `db/modules/base.css.json`、`shared.js.json`（分镜计划和它的 runner）、`shared-<n>-<名字>.js.json`（kit 和各场景共用的绘制）、`scene-<id>.js.json`、`score.js.json`、`narration.js.json`
  - `db/versions/`、`db/version-modules/`、`db/version-edits/` — 影片的其他版本
  - `db/assets/<name>.json` — 上传的图片、字体、视频/音频素材（`/_blob/<id>`）
  - **页面手改记录（Agent 只读，禁止写入）**：`retyped.json`、`recolored.json`、`refaced.json`、`fetched-fonts.json`、`recut.json`、`retouched.json`、`laid.json`、`hand-titles.json`。
- **限制**：1–24 个场景；片长最多 36000 秒（10 小时）；单文档不超过 200 KiB（超大模块拆分为 `<name>~1`…`~99`）；最多 500 个模块（总计 16 MiB）、96 个素材；单批最多 50 条写入 / 1 MB。
- **从源码 ZIP 导入**：`open-artifacts import <file.zip> [--folder <dir>]`（Open Artifacts 自己的命令，经过守护进程）把影片的源码 ZIP（这个类型用 **Code** 导出的，或 claude.ai 上的 Motion 导出的）变成一个新的 motion 作品；答复的 `notes` 列出略过的文件（见[导入影片的源码 ZIP](#导入影片的源码-zip)）。`Artifact import` 只接受链接。

### 常用工作流与命令

| 操作 | daemon 下（MCP 工具） | 独立 CLI（`artifact-types/motion/scripts/cli.mjs`） |
| --- | --- | --- |
| 创建 | `Artifact {action: "publish", type_url: "open-artifacts://type/motion", title, open: "after_first_write"}` | `open-artifacts open <root> --type motion --title "<标题>" --json` |
| 读取文档库 | `ArtifactData {action: "list" \| "get", url, ...}` | `open-artifacts read-db <root> [path] [--text]` |
| 写入 / 批处理 | `ArtifactData {action: "batch" \| "set" \| "update" \| "str_replace", url, ...}` | `open-artifacts write-db <root> '<writes>'`（支持 `{"$file":"..."}`） |
| 上传媒体/配音 | `Artifact {action: "call", url, name: "upload", args: {file: "<绝对路径>"}}` | `open-artifacts upload <root> <file>... [--name N]` |
| 校验 | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| 截帧查看 | `Artifact {action: "call", url, name: "snapshot"}`（页面当前画面） | `open-artifacts stills <root> --at <t1,t2,...> [--scale n]` |
| 把旧影片升到当前格式 | `Artifact {action: "call", url, name: "upgrade"}` | `open-artifacts upgrade <root> [--dry-run] [--json]` |
| 标记等待用户回复 | `Artifact {action: "call", url, name: "asking"}` | `open-artifacts asking <root> [--done]` |
| 查看当前时间/场景/版本 | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |

### Agent 关键规则
1. **粗剪即展示**：先一次写入 `film/meta`、`modules/scenes.json`（`"stage": "rough"`、`"prompt": "2"`）、`modules/base.css` 和 `film/script` 并立即展示页面，再继续绘制世界、各场景和配乐，让用户实时看到进度。
2. **尊重用户手改**：绝不写入页面维护的手改记录文件（包括 `laid.json`、`hand-titles.json`）；若影片中存在任何手改记录，编辑前务必先通读 `artifact-types/motion/reference/by-hand.md`。
3. 在影片页面已打开且你要向用户提问等待答复时，先调用 `asking`，让页面显示“Waiting for you”。
4. **安全与真实性**：单个场景不少于 1 秒，画面闪烁/切换不超过每秒 3 次，禁止虚假倒计时或外部 URL；完成后务必运行 `check`，再用 `stills`（或 `snapshot`）把整片看一遍并修好发现的问题。
5. **旧影片**：`scenes.json` 里没有 `"prompt": "2"` 的影片，第一次改之前先运行一次 `upgrade`。

完整 `kit` API、粗剪/定稿/看片指南、绘制布景、配乐合成、旁白、多版本、多画幅与科普影片规范见 [artifact-types/motion/SKILL.md](../../artifact-types/motion/SKILL.md) 及 `artifact-types/motion/reference/`。
