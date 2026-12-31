# Open Artifacts 文档中心

[English](README.md)

这里的文档同时面向**用户**（快速上手、功能说明、使用示例）和 **AI Agent**（确切工具、命令行、选型规则与安全边界）。

## 入门与核心概念

| 文档 | 什么时候看 |
| --- | --- |
| [什么是 Open Artifacts？](overview.zh-CN.md) | 想快速了解 Open Artifacts 是什么、有什么核心优势、本地 daemon/Shell/Agent 如何闭环协作，以及如何上手。 |
| [Artifact 类型总览](artifact-types.zh-CN.md) | 想对比全部 9 种内置 Artifact 类型、判断某个需求该选哪种类型，或了解各种存储模型。 |
| [Agent 使用指南](agent-guide.zh-CN.md) | 你是 AI Agent（或正在为 Agent 配置工作流），需要快速掌握 MCP 工具、CLI 回退、创建流程、评论处理与安全规则。 |
| [设置，以及作品存在哪里](settings.zh-CN.md) | 想知道新作品的文件夹放在哪（你的 Open Artifacts 文件夹还是项目里），想为全部作品、某个项目或某一个作品选位置，或者想查看和修改 Open Artifacts 的设置（`open-artifacts config`，或首页上的设置页），包括页面调用模型和连接器时用到的模型来源、许可和用量文件；以及在自己的电脑上经一个转发的端口打开服务器上 Open Artifacts 的页面。 |
| [匿名统计](statistics.zh-CN.md) | 想知道 Open Artifacts 统计什么（官方模板的安装次数和每天的几个计数）、到底发送什么、什么时候发送、从不发送什么，怎么查看发送过的内容，以及怎么关掉。 |
| [作品库页面和文件夹](library.zh-CN.md) | 想在作品库页面里把一长串作品分到文件夹：新建、打开、重命名、置顶、移动和删除文件夹，把作品放进去，以及搜索时显示什么；在站点上，还有把文件夹共享给别人、别人共享给你的文件夹，以及会改变谁能打开时先确认的移动。库文件夹不是磁盘上的文件夹。 |
| [把作品分享到网上](sharing.zh-CN.md) | 想给一个作品一个任何人都能打开的只读链接，或把作品分享到某个站点：站点（本网络、内置站点、你添加的站点）、登录、分享、更新、停止、默认站点（`open-artifacts site`、`open-artifacts share`，以及旧的 `open-artifacts account`）。 |
| [把文档发到公众号、飞书、Google Docs 或你的博客](send.zh-CN.md) | 想把文档发进公众号草稿箱、飞书、Google Docs 或自己的博客：怎么拿密钥、怎么登录，发过去是什么样、哪些内容会变，以后怎么更新，哪些东西留在这台电脑上，以及出错时怎么办。 |
| [模板：制作、分享与安装](templates.zh-CN.md) | 想要一种可以反复用的做法，专门做某一类作品（按你的风格翻译、每周的周报）：用一句话交给 agent 做出来，再导出成 `.zip` 或放到 GitHub 分享，也能装别人的。 |
| [自己做作品类型](custom-types.zh-CN.md) | 想把反复要做的一种页面做成自己的类型：新建、检查、试用，把页面变成类型，停用类型，信任项目里的类型。 |

## 各 Artifact 类型详细指南

每种内置类型的功能拆解、用户用法与 Agent 用法：

| 类型 | 详细指南 | 适用场景 | 导出格式 |
| --- | --- | --- | --- |
| `slides` | [Slides（幻灯片）](types/slides.zh-CN.md) | 16:9 / 4:3 演示文稿、演讲者备注、逐项动画、全屏演示 | PDF、PPTX、HTML、PNG |
| `design` | [Design（设计画布）](types/design.zh-CN.md) | 实时 `.dc.html` 画板组成的无限画布、可点击原型、海报印刷 | PNG、JPEG、PDF、HTML（含 Figma、ZIP） |
| `design-system` | [Design System（设计系统）](types/design-system.zh-CN.md) | 品牌手册、多主题令牌、实时组件预览、素材分组 | 供 Design、Slides、Data、Motion 安装复用 |
| `whiteboard` | [Whiteboard（白板）](types/whiteboard.zh-CN.md) | 多人共享无限白板：便利贴、图形、智能箭头、手绘、表格、交互网页嵌入 | PNG |
| `sheets` | [Sheets（电子表格）](types/sheets.zh-CN.md) | 多工作表表格、Rust/WASM 公式引擎、筛选表、图表、交互控制面板 | XLSX、CSV |
| `data` | [Data（数据看板）](types/data.zh-CN.md) | 直连 MCP 数据源、本地 CSV/JSON 或实时计算的交互看板与报表 | PDF、HTML、JSON |
| `docs` | [Docs（协作文档）](types/docs.zh-CN.md) | 多标签页活文档、智能芯片、修订建议、Mermaid 图表 | Markdown、Word（`.docx`）、PDF、HTML |
| `motion` | [Motion（短动画）](types/motion.zh-CN.md) | 按时间 `t` 绘制的短动画、合成配乐、旁白字幕、手改微调 | MP4、GIF、独立 HTML 播放器、ZIP |
| `page` | [Page（自由页面）](types/page.zh-CN.md) | Agent 自己写的 HTML 页面，按声明开放运行时能力 | — |

## 自托管站点与扩展

讲怎么把作品放到**站点**上（站点是一台服务器，给作品一个网址，你的电脑关机也能打开），以及怎么把电脑和 Agent 连到站点：

| 指南 | 什么时候看 |
| --- | --- |
| [把作品放到站点上](hosting.zh-CN.md) | 想先弄清站点怎么工作、该选哪一种。从这里开始。 |
| [家里或办公室内网的站点](hosting-lan.zh-CN.md) | 大家都在同一个网络里；不要域名，走 http。含 systemd、launchd 和 Docker 的配置。 |
| [带域名的自有服务器站点](hosting-server.zh-CN.md) | VPS 或 EC2，用 Docker Compose 加 Caddy；登录方式、AWS CloudFormation、备份。 |
| [Azure Container Apps 上的站点](hosting-azure.zh-CN.md) | 在你的 Azure 订阅里，没有服务器和磁盘要照看：Postgres、Blob Storage、托管标识。 |
| [Cloudflare 上的站点](hosting-cloudflare.zh-CN.md) | 不想自己维护服务器：一个 Worker，加 D1 和 Durable Objects。 |
| [连接你的电脑和 Agent](connecting-agents.zh-CN.md) | 连接电脑、发布、自动发布新建的作品、各个 Agent 应用的预设、远程 MCP、仪表盘的数据。 |
| [插件](plugins.zh-CN.md) | 想让大家用公司账号登录，权限来自你自己的服务或一张表，按规定拒绝某些操作，或者让别的系统知道发生了什么。在 Node 和 Cloudflare 上使用插件、五个实际演练的例子，以及怎么写插件。 |

每篇部署指南同时写给人和替人操作的 Agent：步骤均有编号，给出确切命令、预期输出、检查方法和排错提示，并在开头列出 Agent 必须先问人、不能自行猜测的问题。

## 把 Open Artifacts 接入 Agent 产品

写给发布 Agent 应用（桌面应用、IDE 扩展、命令行 Agent、带本地助手的网页应用）的工程师：让应用里的 Agent 能做作品，作品页面显示在应用里，人在页面上写的评论能回到 Agent：

| 指南 | 什么时候看 |
| --- | --- |
| [接入 Open Artifacts](integrating.zh-CN.md) | 从这里开始：从一个 skill 文件到在你的界面里显示页面的各个层级，附示例代码和上线前检查清单。 |
| [Agent 工具](integrating/tools.zh-CN.md) | 调用方、用于审批提示的操作类别、哪些数据会离开电脑、会话权限、归属。 |
| [唤醒](integrating/wake.zh-CN.md) | 评论和页面请求怎么到达正确的会话；所有者与协作者的区别。 |
| [MCP 事件](integrating/mcp-events.zh-CN.md) | 把反馈以 `artifact.feedback` 事件推给 MCP 客户端（Beta）：轮询、流，站点上还有 webhook。 |
| [在你的界面里显示页面](integrating/embedding.zh-CN.md) | 框架与顶层视图、允许的源、Shell 的请求、缩略图。 |
| [远程类型](integrating/remote-types.zh-CN.md) | 页面在另一台电脑上的类型。 |
| [把 Open Artifacts 做进你的产品](integrating/host-app.zh-CN.md) | 你的产品把它当成自己的来提供：只开放部分类型、自己的市场和预装模板、在你的页面里安装（`oa.templates`），Agent 通过你的应用来问用户。 |
| [运行时与更新](integrating/runtime.zh-CN.md) | 随应用附带运行时、哪一份会启动、更新策略。 |
| [非 JavaScript 应用](integrating/non-node.zh-CN.md) | stdio 桥，附 Python 示例。 |
| [替页面调用模型](integrating/sampling.zh-CN.md) | 让你的应用成为页面的模型来源：`sample.create`，用你自己的模型一次答一轮。 |
| [编写媒体来源程序](integrating/media.zh-CN.md) | 自己写程序为作品生成语音、转写、图片、配乐、音效或视频：通过标准输入输出回答 `describe` 和 `run`；或者用一份对应方式绑定 MCP 连接器里的一个工具。 |
| [编写发送文档的程序](integrating/send-program.zh-CN.md) | 让自己的程序成为文档的发送目标：通过标准输入输出回答 `describe` 和 `run`，附一个简短的例子。 |
| [给自己的网站加一个接收文档的接口](integrating/blog-endpoint.zh-CN.md) | 让你的博客或网站直接收下文档，连同图片和视频变成文章：接口（Micropub）、最小版本、草稿、更新、安全、怎么检查，附一个示例服务端。可以直接交给你的编程 Agent。 |
| [把你的应用的连接器借给页面](integrating/connectors.zh-CN.md) | 页面以 `host:<名字>` 调用你的应用的 MCP 服务器：`mcp.listTools` 和 `mcp.callTool`（特性 `mcp.proxy`）。 |
| [安全](integrating/security.zh-CN.md)、[测试](integrating/testing.zh-CN.md)、[已知限制](integrating/limits.zh-CN.md) | 信任边界、假 daemon 与 `doctor`、目前还不能用的部分。 |
| [Harness API](spec/harness-api.zh-CN.md)、[Embed](spec/embed.zh-CN.md)、[Profile](spec/profile.zh-CN.md) 参考 | 每个方法、消息和字段。 |
| [站点发现](spec/site-discovery.zh-CN.md) | 站点告诉连接它的电脑什么（`/.well-known/open-artifacts`）：名字、实时还是快照分享、访问级别、角色，以及账号有什么、能升级到什么。 |
| [分享到网上：路由和服务](spec/share-service.zh-CN.md) | Shell 驱动的 daemon `webshare.*` 路由和事件，以及 daemon 调用的分享服务 API。 |

可运行的代码：[examples/](../examples/README.md)。

## 给运维与贡献者的更多参考（英文）

- [AGENTS.md](../AGENTS.md) 与 `docs/references/` — 编码 Agent 指南、系统架构、构建测试发布流程与文档同步规则。
- [plugins/README.md](../plugins/README.md) — 各 Agent 应用插件机制、Hooks 与 MCP 配置。
- [packages/host/README.md](../packages/host/README.md) — Node 站点的全部设置。
- [deploy/cloudflare/README.md](../deploy/cloudflare/README.md) — Cloudflare Worker 的内部结构、限制与费用。
- [deploy/aws/README.md](../deploy/aws/README.md) — AWS 部署说明。
- [deploy/azure/README.md](../deploy/azure/README.md) — Azure 模板会创建什么，以及它的参数（英文）。
