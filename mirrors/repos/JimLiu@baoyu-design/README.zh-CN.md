# Open Artifacts

[English](README.md) · 简体中文 · [日本語](README.ja.md)

> **前身是 `baoyu-design`。** 本项目由 [baoyu-design](https://github.com/JimLiu/baoyu-design)（旧地址会自动跳转到这里）
> 演变而来。baoyu-design 把 claude.ai 风格的 Artifact 类型带到了本地编码 Agent 上，每种类型一个 skill。Open Artifacts
> 把它们重做成一套开放、不绑定任何 Agent 的格式：一个本地守护进程（daemon）、一个页面框架、一个 `/open-artifacts`
> skill，再为每个 Agent 应用各配一个插件。

**Open Artifacts 让任何编码 Agent 都能做出可以打开、编辑、评论的东西，而不只是一堆文件。** 你让 Agent 做一份幻灯片、
一套 UI 设计、一个设计系统、一块白板、一张表格、一个数据看板、一份文档或一段短动画，Agent 写出一个普通的文件夹；本地页面用真正的编辑器打开它，你可以直接改标题、
挪便利贴、留评论、导出。点"Send to agent"，你的评论就回到 Agent 的会话里。

https://github.com/user-attachments/assets/0d141d5a-5176-4ddd-af0d-51c0df259363

一切都在你自己的电脑上运行：不需要账号，不用上传，也不限定模型或厂商。页面或编辑器要请模型写东西时（比如给答案打分的小测验、
Sheets 帮你写公式），用的是你选定并允许的来源：你自己的 API key，或者电脑上已有的 Agent 应用。页面也可以调用你的 MCP 连接器
里的工具，每个连接器都要你先允许（见[设置](docs/settings.zh-CN.md#模型允许和连接器)）。

```
  你 ──"/open-artifacts slides a 6-slide pitch"──▶ Agent（Claude Code、Codex、Cursor、Copilot……）
                                                    │ 写文件
                                                    ▼
                                          ./my-deck/project/deck.json + slides/*.html
                                                    │ 由本地 daemon 提供页面
                                                    ▼
  你 ◀── 编辑 · 评论 · 导出（PDF/PPTX/PNG/HTML）── http://127.0.0.1:<port>/a/<id>
   └──────────────── "Send to agent" ──────────────▶ 评论回到 Agent 的会话
```

## 文档指南

完整的双语（中/英）用户与 Agent 文档在 [docs/](docs/README.zh-CN.md)：

- [什么是 Open Artifacts？](docs/overview.zh-CN.md) — 核心概念、核心优势与快速上手。
- [Artifact 类型总览](docs/artifact-types.zh-CN.md) — 对比全部 9 种类型、选型建议与存储模型。
- [Agent 使用指南](docs/agent-guide.zh-CN.md) — MCP 工具、CLI 回退、生命周期、评论处理与安全边界。
- [设置，以及作品存在哪里](docs/settings.zh-CN.md) — 放在项目里还是 `~/OpenArtifacts` 下、怎么选，以及 `open-artifacts config`。
- [匿名统计](docs/statistics.zh-CN.md) — 统计什么、发送的原文、从不发送什么，以及怎么关掉（`open-artifacts statistics off`）。
- [作品库页面和文件夹](docs/library.zh-CN.md) — 在作品库页面里把作品分到文件夹，在站点上还能共享文件夹（库文件夹不是磁盘上的文件夹）。

### 在做 Agent 产品？

如果你发布的是一个 Agent 应用（桌面应用、IDE 扩展、命令行，或带本地助手的网页应用），可以把 Open Artifacts 做进去：你的 Agent 通过它自己的工具创建作品，页面显示在你的界面里，人从页面发出的评论送到正确的会话。从[把 Open Artifacts 接入 Agent 产品](docs/integrating.zh-CN.md)开始；Node SDK 是 [`@openartifactsai/harness-kit`](packages/harness-kit/README.md)，[examples/](examples/README.md) 里有可以运行的适配器。不是用 JavaScript 写的应用用 stdio 桥（`open-artifacts harness --stdio`）。

## Artifact 类型

| 类型 | 你得到什么 | 标识文件 | 导出格式 | 指南 |
|---|---|---|---|---|
| **Slides** | 演示文稿支持自定义画幅，导入 PowerPoint 和 PDF 时可中断后继续，还提供幻灯片栏、总览、演讲者备注、逐项动画、转场、演示模式、可编辑图表、布局检查和多边形相框 | `project/deck.json` | PDF、PPTX、HTML、PNG | [指南](docs/types/slides.zh-CN.md) · [SKILL](artifact-types/slides/SKILL.md) |
| **Design** | 由实时 `.dc.html` 画板组成的无限画布：界面、组件、可点击原型、便签、多页面 | `project/canvas.json` | PNG、JPEG（画板或单个元素）、PDF、HTML（单文件或 ZIP） | [指南](docs/types/design.zh-CN.md) · [SKILL](artifact-types/design/SKILL.md) |
| **Design System** | 可搜索的品牌手册，含主题令牌、对比度检查、字体、独立 HTML 页面、组件预览和素材。Design、Slides、Data 和 Motion 均可安装副本 | `project/design-system.json` | 整个文件夹（.zip） | [指南](docs/types/design-system.zh-CN.md) · [SKILL](artifact-types/design-system/SKILL.md) |
| **Whiteboard** | 多人共享的无限白板，支持便利贴、形状、箭头、手绘、分层插画、图片、表格、实时嵌入的网页、协作光标和计时器 | `db/board/meta.json` | PNG、GIF、MP4 | [指南](docs/types/whiteboard.zh-CN.md) · [SKILL](artifact-types/whiteboard/SKILL.md) |
| **Sheets** | 多人共享的电子表格：多工作表单元格、完整公式引擎、数字格式、边框、合并单元格、带筛选的数据表、下拉菜单、复选框、条件格式、冻结与分组行列、基于单元格的图表、CSV 导入、单元格历史、用你自己的模型按一句话写公式、规则和图表 | `sheet/sheet.json` | XLSX、CSV | [指南](docs/types/sheets.zh-CN.md) · [SKILL](artifact-types/sheets/SKILL.md) |
| **Data** | 用上传文件、MCP 实时查询和计算结果制作看板与报告。可追溯来源、查找文字、分享单张图表、跟随协作者和编辑草稿 | `db/dash/meta.json` | PDF、HTML、JSON | [指南](docs/types/data.zh-CN.md) · [SKILL](artifact-types/data/SKILL.md) |
| **Docs** | 分标签页的在线文档：标题、列表、表格、图表、图示、图片、日期、提及和下拉选项；幻灯片、白板和看板可以直接显示在页面里；可接受或拒绝的修改建议、评论、每个标签页各自的版本历史；可导入 Markdown、Word 和 PDF | `doc/doc.json` | Markdown、纯文本、Word、PDF、HTML；可[发到](docs/send.zh-CN.md)公众号草稿箱、飞书、Google Docs 或你的博客 | [指南](docs/types/docs.zh-CN.md) · [SKILL](artifact-types/docs/SKILL.md) |
| **Motion** | 制作动画短片或跨场景的软件演示。添加旁白、配乐、音效和字幕，调整场景时长，在画面上标注意见。录制和多版本对比可选。 | `db/film/meta.json` | MP4、GIF，可选 MOV、HTML 和 ZIP | [指南](docs/types/motion.zh-CN.md) · [SKILL](artifact-types/motion/SKILL.md) |
| **Page** | Agent 整张写好的自由 HTML 页面（小部件、小工具、小游戏或解释页），也可以按网址翻译或复刻一张网页，连同它的图片、样式和脚本；按声明开放运行时能力（共享数据库、上传、评论、实时消息、你选的模型、你的连接器里的工具）；可发布到自建的 Node 站点或 Cloudflare 站点 | `index.html` | PDF、Markdown；标出的文章部分可发到[公众号草稿箱](docs/send.zh-CN.md#发一张页面) | [指南](docs/types/page.zh-CN.md) · [SKILL](artifact-types/page/SKILL.md) |

每个类型文件夹都是一个独立的 skill：`SKILL.md` 告诉 Agent 怎么写，`reference/` 说明文件格式，`artifact-type.json`
向宿主描述这个类型，`scripts/`（构建产物）里是命令行工具和编辑器。

**模板**建在这些类型之上：一种可以反复用的做法，专门做某一类作品（按你的风格翻译、每周的周报、你的版式的幻灯片）。
用一句话描述，Agent 就能把它做出来；可以导出成 `.zip` 或放进 GitHub 仓库分享，装别人的模板也一样。见
[模板：制作、分享与安装](docs/templates.zh-CN.md)。

## 快速开始

### 1. 作为 Agent 应用的插件（推荐）

安装 **Node.js 22.18+**（从 GitHub 安装的应用还需要 Git），再运行下表中对应应用的命令，不用自己下载或解压文件。多数插件自带运行时和编辑器。豆包工作和 MiniMax Code 使用轻量启动器，首次使用时如果缺少兼容的运行时，会自动下载。电脑连不上 GitHub 时，可以用 [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases)
的 **Assets** 里每个应用各自的 ZIP（例如 `open-artifacts-codex.zip`），步骤见对应应用的指南。

如果已经有 Open Artifacts，也可以让它来装：装的是它自带的插件，不用下载，离线也能装。用 Open Artifacts Desktop
（侧边栏的 **Agent 插件**）或命令行（`npm install -g @openartifactsai/cli`），它会找到你电脑上的 agent 应用，显示每个应用里的插件版本，并为 Claude Code、Codex、GitHub Copilot CLI、Grok Build、Cursor、
Antigravity、Hermes、Devin、Pi、OMP、OpenCode、MiniMax Code、Trae 和 DeepSeek Harness（macOS 上的应用，或 PATH 上 npm 装的 `dsh`），以及 macOS 上的 Orca、WorkBuddy 和 Gemini 应用（本地 MCP 连接器）安装、更新或移除插件：

```bash
open-artifacts agents list
open-artifacts agents install claude-code
```

Orca 第一次装会请你批准插件可以做的事：Desktop 会问你，命令行则提示你加上 `--approve <指纹>` 再运行一次。插件由 Orca 自己装，所以 Orca 没开时会先在后台把它打开。ZCode
只能在它自己的插件市场里装：`open-artifacts agents guide zcode` 打印步骤，`open-artifacts agents prepare zcode`
准备好步骤里要用的文件夹。豆包工作用 `open-artifacts agents install doubao`：它通过豆包的开发者命令行上传插件，第一次要在豆包的页面上登录；
`open-artifacts agents guide doubao` 还给出一段可以贴进豆包任务的提示词，以及手动上传 ZIP 的步骤。Grok Bot 用 `open-artifacts agents prepare grok-bot` 生成 ZIP，再用 `open-artifacts agents guide grok-bot` 得到一条消息，发给 Bot，它就会复制这个 ZIP 并存好 skill。Kimi Work（macOS）用 `open-artifacts agents install kimi`：它用应用里自带的命令行把插件登记到 Kimi Work 的个人插件，你再在那里点一下安装。下表是另一种装法：从各插件自己的仓库安装，用应用自带的命令。一台电脑上请只用其中一种；
换用另一种时会怎样，见[安装与升级](plugins/README.md#install-and-upgrade)。

| Agent 应用 | 安装方法 |
|---|---|
| [Claude Code](plugins/claude-code/README.md)（CLI、桌面版、IDE） | 运行 `claude plugin marketplace add openartifactsai/open-artifacts-claude-code`，再运行 `claude plugin install open-artifacts@open-artifacts`。 |
| [Claude Desktop](plugins/claude-code/README.md#claude-desktop)（聊天） | 将 `open-artifacts mcp --harness claude-code` 配置为本地 MCP 服务。只需配置一次，无需安装 Claude Code 插件。 |
| [Codex](plugins/codex/README.md)（CLI、应用）和 ChatGPT 桌面版 | 运行 `codex plugin marketplace add openartifactsai/open-artifacts-codex`，再到 Plugins 安装 **Open Artifacts**。安装及每次更新后，重启 Codex 并在 `/hooks` 中批准插件的 hooks。 |
| [Cursor](plugins/cursor/README.md) | 运行 `git clone --depth 1 https://github.com/openartifactsai/open-artifacts-cursor ~/.cursor/plugins/local/open-artifacts`，再运行 **Developer: Reload Window**。 |
| [GitHub Copilot](plugins/copilot/README.md) CLI | 运行 `copilot plugin marketplace add openartifactsai/open-artifacts-copilot`，再运行 `copilot plugin install open-artifacts@open-artifacts`。 |
| [GitHub Copilot 桌面应用](plugins/copilot/README.md#github-copilot-desktop-app) | 启用 MCP Apps 后，沿用 Copilot CLI 配置的 Open Artifacts MCP 服务，或在 **Customize → MCP** 添加 `open-artifacts mcp --harness copilot`。 |
| VS Code 里的 [GitHub Copilot](plugins/copilot/README.md) | 运行 **Chat: Install Plugin from Source**，填入 `https://github.com/openartifactsai/open-artifacts-copilot`。 |
| [Antigravity](plugins/antigravity/README.md) | 运行 `agy plugin install https://github.com/openartifactsai/open-artifacts-agy`（或把解压出的 `antigravity/` 复制到 `~/.gemini/config/plugins/open-artifacts`），然后重启应用。 |
| [Grok Build](plugins/grok/README.md) | 运行 `grok plugin install openartifactsai/open-artifacts-grok --trust`（或用 `grok plugin install` 安装解压出的 `grok/`），再开一个新的 `grok` 会话。 |
| [Grok Bot](plugins/grok-bot/README.zh-CN.md)（xAI 的云端 Bot 应用） | 在 Open Artifacts Desktop 的 **Agent 插件** 里，点 Grok Bot 那一行的 **安装或升级**，再到 Grok Bot 里点发送，并批准复制一个文件：Bot 会把 skill 存给你所有的 Bot 用。没有 Desktop 时，把 Release 的 **Assets** 里的 `open-artifacts-grok-bot.zip` 附到发给任意一个 Bot 的消息里，连同 `npx -y @openartifactsai/cli@latest agents guide grok-bot` 打印的那段话一起发送。要允许它在你的电脑上运行命令：Open Artifacts 就在那里运行，需要 Node.js 22.18+。 |
| [ZCode](plugins/zcode/README.md) | 把 `https://github.com/openartifactsai/open-artifacts-zcode` 克隆到一个长期保留的位置，在插件市场里把这个文件夹添加为插件市场，再从列表安装 **Open Artifacts**。 |
| [Devin](plugins/devin/README.md)（CLI、Devin Desktop） | 运行 `devin plugins install openartifactsai/open-artifacts-devin`，再开一个新会话。 |
| [WorkBuddy](plugins/workbuddy/README.zh-CN.md)（WorkBuddy AI 桌面应用） | 在 WorkBuddy 里把 `openartifactsai/open-artifacts-workbuddy`（或解压出的 `open-artifacts-workbuddy` 文件夹）添加为插件市场，从中安装 **Open Artifacts**，再新建一个任务。 |
| [豆包工作](plugins/doubao/README.zh-CN.md)（Doubao Work，macOS） | 运行 `npx -y @openartifactsai/cli@latest agents install doubao`（或在 Open Artifacts Desktop 的 **Agent 插件** 里点 **安装**；npm 镜像还没同步时，在 `-y` 后面加上 `--registry=https://registry.npmjs.org`）。第一次会打印登录链接：打开它，核对验证码并同意授权，再运行一次。然后新建一个「本地电脑」任务，点名使用（「用 Open Artifacts 做……」），或在「技能」里选它；不点名的话豆包会用自带的技能。手动安装：从 Release 的 **Assets** 下载 `open-artifacts-doubao.zip`，在「插件 · 技能」的「插件」标签点「+ 添加」→「上传插件」。缺少兼容运行时才会在首次使用时下载（约 40 MB）。 |
| [Kimi Work](plugins/kimi/README.zh-CN.md)（月之暗面的桌面应用，macOS） | 运行 `npx -y @openartifactsai/cli@latest agents install kimi`（或在 Open Artifacts Desktop 的 **Agent 插件** 里点 **安装**），再在 Kimi Work 里打开「插件」→「个人」，安装 **Open Artifacts**（＋）。它没有自己的仓库：手动安装时，把 `open-artifacts-kimi.zip` 解压到一个长期保留的位置，用指南里的命令登记其中的 `kimi/` 文件夹。 |
| [MiniMax Code](plugins/minimax/README.zh-CN.md)（MiniMax 的桌面 agent 应用） | 运行 `npx -y @openartifactsai/cli@latest agents install minimax`（或在 Open Artifacts Desktop 的 **Agent 插件** 里点 **安装**），再在 MiniMax Code 里开一个新会话。它没有自己的仓库：手动安装时，把 `open-artifacts-minimax.zip` 里的 `minimax/` 文件夹复制成 `~/.minimax/plugins/open-artifacts`。电脑上没有运行时时，第一次使用会下载它。 |
| [Trae](plugins/trae/README.zh-CN.md)（字节跳动的 AI IDE，国际版） | 运行 `npx -y @openartifactsai/cli@latest agents install trae`（或在 Open Artifacts Desktop 的 **Agent 插件** 里点 **安装**），再在 Trae 里开一个新窗口。它没有自己的仓库：手动安装时，把 `open-artifacts-trae.zip` 里的 `trae/` 文件夹复制成 `~/.trae/plugins/local/open-artifacts/current`，再加上指南里的三个 hook。 |
| [Orca](plugins/orca/README.zh-CN.md)（1.4.276+） | 与各 agent 自己的插件一起用：运行 `orca plugin install https://github.com/openartifactsai/open-artifacts-orca`，核对它列出的权限后，带上它打印的 `--approve <fingerprint>` 再运行一次。 |
| [网页版 ChatGPT](plugins/chatgpt/README.md) | 用 `npx -y @openartifactsai/cli@latest chatgpt --workspace ~/Documents` 运行连接器，再通过 HTTPS 接入。 |
| [Gemini 应用](plugins/gemini/README.zh-CN.md)（macOS） | 先打开一次 Gemini。在 Desktop 的 **Agent 插件** 里找到 Gemini，点 **安装**。如果旧版只复制了启动器，点 **修复**。核对文件和网络访问权限，点 **允许完全访问** 后，退出并重新打开 Gemini，在 **Customize → Connectors → Custom apps** 下查找 **Open Artifacts**。用命令行安装时，运行 `npx -y @openartifactsai/cli@latest agents install gemini`，按提示授权。 |
| [DeepSeek Harness](https://www.npmjs.com/package/dsh-open-artifacts) | 在插件页面选择「添加插件」，输入 npm 包名 `dsh-open-artifacts`。CLI 的 web profile 可用 `dsh plugin --profile web add dsh-open-artifacts`（没装 dsh 的话用 `npx -p @deepseek-ai/dsh dsh plugin --profile web add dsh-open-artifacts`，需要 pnpm）。 |
| [Pi](plugins/pi/README.zh-CN.md) | 运行 `pi install npm:pi-open-artifacts`，再开一个新的 Pi 会话。 |
| [OMP](plugins/omp/README.zh-CN.md) | 运行 `omp plugin install npm:omp-open-artifacts`，再开一个新的 OMP 会话。 |
| [OpenCode](plugins/opencode/README.zh-CN.md)（OpenCode 2） | 运行 `opencode plugin add opencode-open-artifacts`，再开一个新会话。[Desktop 2.6.4 及以上版本](plugins/opencode/README.zh-CN.md#opencode-desktop)授权插件后，可在会话的侧边浏览器里打开作品。 |
| [Hermes Agent](plugins/hermes/README.zh-CN.md) | 把 `https://github.com/openartifactsai/open-artifacts-hermes` 克隆为 `~/.hermes/plugins/open-artifacts`，运行 `hermes plugins enable open-artifacts`，再用 `hermes config set plugins.entries.open-artifacts.allow_gateway_injection true` 允许它发起新一轮。多个 profile 共用一个网关时，[为每个 profile 分别关联账号](plugins/hermes/README.zh-CN.md#多个-profile-共用一个网关)。 |

升级时运行对应指南里的更新命令（`claude plugin update`、`codex plugin marketplace upgrade`、`copilot plugin update`、
`devin plugins update`，克隆出的文件夹用 `git pull`）：每次发版都会更新这些仓库。如果是用 `open-artifacts agents install`
装的，更新 Open Artifacts 之后运行 `open-artifacts agents update --all` 即可。原来从 ZIP 或源码仓库安装的，
指南的升级一节写了怎么切换到仓库，或者怎么用新版 ZIP 替换解压目录。豆包工作运行 `open-artifacts agents update doubao`（或再运行一次安装命令），或者上传新版本的 `open-artifacts-doubao.zip`。Grok Bot 在 Desktop 里再点一次 **安装或升级**，或者把新的 `open-artifacts-grok-bot.zip` 和同样的话再发给 Bot 一次。Kimi Work 在更新 Open Artifacts 之后运行 `open-artifacts agents update kimi`，再到 Kimi Work 的「插件」→「个人」里点 **Open Artifacts** 的「更新」。MiniMax Code 在更新 Open Artifacts 之后运行 `open-artifacts agents update minimax`，再开一个新会话。Trae 在更新 Open Artifacts 之后运行 `open-artifacts agents update trae`，再开一个新窗口。Gemini 应用运行 `open-artifacts agents update gemini`（Gemini 里的命令不用改），再退出并重新打开 Gemini。

从 Open Artifact（0.22 及以前，插件名是 `open-artifact`）升级过来：换装之前，旧插件照常能用，它的运行时也照常自动更新。
换装就是运行 `open-artifacts agents migrate <应用>`，或者卸载旧插件，再按上表安装 `open-artifacts`；细节见 [Switching from the `open-artifact` plugin](plugins/README.md#switching-from-the-open-artifact-plugin)，
各应用的命令在对应指南里。

在 DeepSeek Harness 中，可以在 Open Artifacts 页面点击「更新」来升级插件。如果之前链接的是本地源码目录，先在插件页面
移除该插件，再从 npm 添加 `dsh-open-artifacts`。安装 DeepSeek Harness 桌面端更新时，可以保持插件启用。

在新会话里试试下面的提示语。

```text
/open-artifacts slides a 6-slide pitch for this repo
/open-artifacts design three landing page options for a coffee shop
/open-artifacts whiteboard a retro board for last sprint
/open-artifacts sheets 按类别统计并汇总的月度预算表
/open-artifacts data 基于 signups.csv 制作按月注册看板
/open-artifacts docs 一份 2027 年的招聘计划，包括岗位、预算和时间线
/open-artifacts motion a 20-second launch animation for this app
/open-artifacts page a team lunch poll that remembers every vote
```

模板写在同一个位置：`/open-artifacts podcast-digest@open-artifacts <链接>`（见[模板](docs/templates.zh-CN.md#使用)）。

插件会添加 `Artifact`、`ArtifactData` 和 `ArtifactComments` 三个 MCP 工具、这个 skill，以及把页面评论带回会话的
hooks。豆包工作的插件只有 skill：它的 agent 用命令行，你发完评论后要告诉它去看。每个应用怎样收到评论、各自测过什么，见 [plugins/README.md](plugins/README.md)。

只有支持 [MCP Apps](https://modelcontextprotocol.io/docs/extensions/apps) 的应用才会提供 `ShowArtifact`。
在 [Claude Desktop](plugins/claude-code/README.md#claude-desktop)（聊天和 Claude Code 会话）、[Codex Desktop](plugins/codex/README.md#the-card-in-the-conversation) 和 [GitHub Copilot 桌面应用](plugins/copilot/README.md#github-copilot-desktop-app)里，你可以在只读预览卡中翻看幻灯片、画板、白板页面、标签页和场景，或查看交互式柱状图。[OpenCode Desktop](plugins/opencode/README.zh-CN.md#在-opencode-desktop-中启用预览卡片可选) 也可手动启用这张卡片。点 **Open in browser**（在浏览器打开）即可编辑或评论。
[VS Code 本地聊天](plugins/copilot/README.md#vs-code-local-chat)、[Grok Build 经典 IDE](plugins/cursor/README.md#grok-build-3354) 和 [Antigravity](plugins/antigravity/README.md) 可嵌入实时编辑器。

### 2. 作为 skill 给其他 Agent 用

用 [Skills CLI](https://github.com/vercel-labs/skills) 安装预构建的 skill。它自带后台服务，Agent 通过命令行使用：

```bash
npx skills add openartifactsai/open-artifacts-skills -g
```

升级用 `npx skills update`。Open Artifacts 也能自己装这个 skill：`open-artifacts agents skill install --global`（在 `~/.agents/skills`
里放一份完整副本），或 `open-artifacts agents skill install --project <文件夹>`（给项目放一份完整副本，大约 70 MB，别提交进 git；加 `--light` 则只放一个运行全局副本的很小的 `SKILL.md`，可以提交进仓库；加上 `--link .claude/skills`，Claude Code 读的也是这一份），
见[安装与升级](plugins/README.md#for-any-other-agent-the-skill)。每个版本都会提交到 [openartifactsai/open-artifacts-skills](https://github.com/openartifactsai/open-artifacts-skills)
并打上 `vX.Y.Z` tag。不用 Skills CLI 的话，解压 `open-artifacts-codex.zip`，把 `open-artifacts-codex/` 下的 `codex/skills/open-artifacts/` 复制到 Agent 的 skill 目录。
在 `open-artifacts-codex/` 目录中可以运行以下命令。

```bash
node codex/skills/open-artifacts/scripts/open-artifacts.mjs artifact '{"action":"list","scope":"types"}'
```

### 3. 单独使用某一种类型

[从源码构建](#从源码构建)后，每个类型文件夹都可以独立运行：

```bash
node artifact-types/design/scripts/cli.mjs open ./my-design --type design   # 启动本地服务并打印页面地址
node artifact-types/design/scripts/cli.mjs wait ./my-design                 # 一直等到有人点 "Send to agent"
```

其他命令：`check`、`generate`、`upload`、`context`、`comments`、`history`、`share`、`status`、`stop` 等。不带参数运行
CLI 可以看到完整列表。

## 远程访问和 Agent 授权

Open Artifacts 默认只允许本机访问。要在另一台设备上编辑同一份文件，可以指定监听地址和证书，
[开启内置 HTTPS 入口](docs/settings.zh-CN.md#通过-https-打开自己的作品库)，无需额外部署服务。

在**设置 → 权限与限额 → Agent 权限**中，为接入本机作品库的所有 Agent 选择**保护模式**（默认）、**允许分享**或**完整访问**。
[查看各级权限](docs/settings.zh-CN.md#agent-权限)。

## 部署到自己的服务器

站点给你的作品一个网址，你的电脑关机也能打开：别人登录后打开分享给自己的作品，一起编辑、评论，你的 Agent 把作品发布到
这里。指南在 [docs/](docs/README.zh-CN.md)：

- [把作品放到站点上](docs/hosting.zh-CN.md)：站点怎么工作、该选哪一种。从这里开始。
- [家里或办公室内网的站点](docs/hosting-lan.zh-CN.md)：不要域名，走 http。
- [带域名的自有服务器站点](docs/hosting-server.zh-CN.md)：Docker Compose 加 Caddy、登录方式、AWS。
- [Azure Container Apps 上的站点](docs/hosting-azure.zh-CN.md)：一个容器，加 Postgres 和 Blob Storage。
- [Cloudflare 上的站点](docs/hosting-cloudflare.zh-CN.md)：一个 Worker，加 D1 和 Durable Objects。
  - [用 GitHub Actions 部署](docs/hosting-cloudflare.zh-CN.md#用-github-actions-部署)：用一个模板仓库部署同样的站点。
- [连接你的电脑和 Agent](docs/connecting-agents.zh-CN.md)：`open-artifacts site add`（或 `remote add`）、发布、自动发布新建的作品、安装时的
  预设、远程 MCP、仪表盘的数据。
- [插件](docs/plugins.zh-CN.md)：接入公司账号登录、来自你自己服务的权限、操作规则、事件通知和邀请邮件；怎么用插件，怎么写插件。

## 开发

由于 PR 较多、维护精力有限，目前不再接受外部 PR；如遇到问题，请描述清楚后[提交 Issue](https://github.com/openartifactsai/open-artifacts/issues/new/choose)。本地环境准备和 Issue 说明见 [CONTRIBUTING.md](CONTRIBUTING.md)（英文）。

### 从源码构建

在源码目录里安装依赖，构建工作区和插件。

```bash
npm ci
npm run build
node scripts/build-plugins.mjs
```

开发时可以用 `dist/plugins/` 代替各插件安装说明中的解压目录。

要用本地最新源码启动 Desktop 并启用热更新，在仓库根目录运行 `npm run desktop`。它会补齐缺失依赖，
构建 runtime 和应用，并监听修改。React/CSS 原地更新；runtime 修改后重新构建，只重启 daemon（打开的标签页重新加载）；主进程和 preload 修改要等你在它的终端里输入 `r` 才重启，应用不会自己弹到前台。
开发配置目录默认为 `.desktop-dev/`，daemon 端口为 4890；可用
`npm run desktop -- --home /tmp/oa-desktop --port 4891` 覆盖。agent 用的是另一个 daemon，要在 Desktop 里让 agent
来做作品，请运行 `npm run desktop -- --shared-home`。详见 [Desktop 开发指南](apps/desktop/DEVELOPMENT.zh-CN.md)。

```bash
npm run typecheck
npm test             # 单元测试（node --test）
npm run e2e          # 端到端测试：用 CLI 和 Chrome 驱动构建好的类型，见 e2e/README.md
```

`crates/` 里的 Rust crate 会编译成 WebAssembly，产物已经提交在 `packages/wasm-*/generated/` 下，所以只有改了 crate
才需要 Rust 工具链：

```bash
node scripts/build-wasm.mjs   # 需要 cargo + wasm32-unknown-unknown、wasm-bindgen、wasm-opt
```

### 发布

`node scripts/build-npm.mjs` 把要发布的包整理到 `dist/npm/`：`@openartifactsai/*` 库包（编译成 JavaScript，带类型声明）、
`@openartifactsai/cli`（自带 daemon 的 `open-artifacts` 命令）、`dsh-open-artifacts`、`pi-open-artifacts`、`omp-open-artifacts` 和 `opencode-open-artifacts`。发布新版的步骤：

1. 运行 `node scripts/bump-version.mjs x.y.z` 改高版本号（所有包、插件清单和内置类型共用一个版本号）。
2. 运行 `node scripts/changelog.mjs` 列出上一个 tag 以来的提交，据此在 [CHANGELOG.md](CHANGELOG.md) 顶部加一节
   `## [x.y.z] - 日期`，按 Added / Changed / Fixed 写清用户能感知的变化，并在文末补上对比链接。
3. 将提交推送到 `main` 后，立即把同一提交的两个标签一起推送（`git push --atomic origin vx.y.z desktop-vx.y.z`）。
   npm 和桌面端构建与 CI 并行。两个发布任务都要求该提交通过 Ubuntu 和 Windows 检查。npm 发布无需等待桌面端。
   CHANGELOG.md 里没有这个版本的条目时，[Publish to npm](.github/workflows/publish-npm.yml)
   工作流会直接停下。有对应条目时，工作流通过 trusted publishing 发布 npm 上还没有的版本，并在该 tag 的 GitHub Release
   为每个插件分别上传 `open-artifacts-<app>.zip`，用该条目作为发布说明。随后把每个插件的构建产物提交到各应用安装它的仓库
   （`open-artifacts-claude-code`、`-codex`、`-copilot`、`-cursor`、`-devin`、`-zcode`、`-hermes`、`-agy`、`-grok`、`-workbuddy`、`-orca`），
   把 skill 提交到 `open-artifacts-skills`，并打上版本 tag，已安装的插件用各应用自己的更新命令就能升级。官网不在本仓库维护，在发布之后另行部署。

在本机也可以运行 `node scripts/publish-npm.mjs` 发布 npm 包，可加 `--dry-run` 预览。
新包首次发布时，用 `node scripts/publish-npm.mjs --claim` 发布已准备好的包，并将工作流设为其 trusted publisher。

0.23.0 是改名为 Open Artifacts 后的第一版，还要在本机用旧名字再发一次，让按旧名字装的东西能更新上来：
`node scripts/build-npm.mjs --legacy` 准备 `@open-artifact/cli`、`dsh-open-artifact`、`pi-open-artifact` 和 `omp-open-artifact`，
`node scripts/publish-npm.mjs --legacy` 发布它们，之后 `node scripts/publish-npm.mjs --deprecate-legacy` 把旧名字标为 deprecated
（见 [Build, test and release](docs/references/build-test-release.md#releasing)）。

Open Artifacts Desktop 共用版本号，使用独立的 `desktop-v<版本>` tag，只有 App 本身变了才发布。[Desktop release 工作流](.github/workflows/desktop-release.yml)
为 macOS 应用完成 Developer ID 签名、Apple 公证并在 GitHub 发布 ZIP / DMG 和更新清单，同一个 release 里还有 Windows x64
安装程序和免安装 ZIP（暂未做代码签名）。macOS Apple Silicon 正式签名版默认会检查更新，
只提供[一个更新](docs/settings.zh-CN.md#desktop-的更新)，并且只下载有变化的部分：服务和内置类型、App 自己的代码，小包换不了时才下载完整的 App。也可开启自动下载。
Open Artifact Desktop 0.19.x 会原地更新到它，设置、登录状态、装成应用的作品和 `open-artifact://` 链接都保留。
配置见[桌面应用发布指南](apps/desktop/RELEASING.zh-CN.md)。

## 仓库结构

| 路径 | 内容 |
|---|---|
| `artifact-types/` | 九种类型，各自是一个 skill：`SKILL.md`、`reference/`、`artifact-type.json`（`page` 没有自己的编辑器和 CLI）。 |
| `skills/open-artifacts/` | 统一的 `/open-artifacts <类型或模板>` skill；`vendor/`（构建产物）里是 daemon。 |
| `plugins/` | 为各个 Agent 应用打包的 skill，带 hooks 和 MCP 配置（[README](plugins/README.md)）。 |
| **平台** | |
| `packages/daemon` | `open-artifacts` daemon：类型注册、artifact 库、Agent 工具、MCP、唤醒路由、Harness API。 |
| `packages/shell` | daemon 的页面：包住每个 artifact 的 Shell 框架、`/` 上的作品库页面（`packages/library-page`，带模板库和设置页），以及站点的首页。 |
| `packages/protocol` | daemon、harness 适配器、类型服务、Shell 和页面之间共享的类型化协议。 |
| `packages/harness-kit` | Agent 应用用来连接 daemon、显示页面和接收唤醒的 SDK（[README](packages/harness-kit/README.md)）。 |
| `packages/runtime` | `window.openartifacts`，页面使用的能力 API（文件、上传、用户、Agent、在线状态、下载）。 |
| `packages/type-server`、`packages/server-sdk` | 每种类型的本地服务和 `cli.mjs`；服务端共享代码。 |
| **类型** | |
| `packages/slides-core`、`slides-editor` | Slides 的数据模型（HTML 子集、`deck.json`）和编辑器。 |
| `packages/design-core`、`design-editor`、`dc` | Design 的数据模型（`canvas.json`）、编辑器，以及 `.dc.html` 画板格式。 |
| `packages/design-system-core`、`design-system-editor` | Design System 的数据模型（令牌语法、CSS 编译器）和编辑器。 |
| `packages/whiteboard-core`、`whiteboard-editor` | Whiteboard 的数据模型（schema、实时同步、几何计算）和编辑器。 |
| `packages/sheets-core`、`sheets-editor` | Sheets 的数据模型（工作簿、单元格、样式、数据表、图表）和编辑器。 |
| `packages/data-core`、`data-editor` | Data 的数据模型（数据集、查询、规则、看板页面）和编辑器。 |
| `packages/docs-core`、`docs-editor` | Docs 的数据模型（带 ID 的块与字符、ops、修订建议、Markdown）和编辑器。 |
| `packages/motion-core`、`motion-stage`、`motion-audio`、`motion-export`、`motion-editor` | 影片文档和关键帧、沙箱舞台和 `kit`、声音合成与混音、时间轴编辑器和导出。 |
| **共享** | |
| `packages/live-store` | Whiteboard、Data 与 Motion 共用的实时文档同步库。 |
| `packages/ui`、`editor-kit`、`export-kit` | UI 组件库（Base UI + Tailwind）、各编辑器共用的部分（评论、历史、在线状态……）、浏览器端导出。 |
| `packages/canvas-engine`、`wasm-*`、`crates/` | WebGL2 画布引擎，以及背后的 Rust/WebAssembly crate（画布、导出、白板几何、数据规则、表格公式引擎与动效编码/频闪分析）。 |
| `examples/` | 可以运行的 Agent 应用接入示例（[README](examples/README.md)）。 |
| `e2e/` | 端到端测试。 |
| `scripts/` | `build.mjs`、`build-plugins.mjs`、`build-skill.mjs`、`build-wasm.mjs`。 |

## 许可证

[Apache License 2.0](LICENSE)，详见 [NOTICE](NOTICE)。
