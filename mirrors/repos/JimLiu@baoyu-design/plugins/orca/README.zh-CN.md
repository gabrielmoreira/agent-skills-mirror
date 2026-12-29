# Open Artifacts for Orca

[English](README.md)

Orca 在自己的终端里运行编码 agent（Claude Code、Codex、Cursor、Copilot、Antigravity 等）。这个插件把它们和
Open Artifacts 在 Orca 里接起来：agent 做的幻灯片、设计稿、白板、文档和看板，会在 Orca 自带的浏览器里以标签页打开；
你从页面发出的评论，即使 agent 正空闲，也会送到做这个 artifact 的那个 agent；侧边栏面板列出每个工作区的 artifact。

需要 **Orca 1.4.276 或更新版本**、**Node.js 22.18+**，以及 Open Artifacts 本身：

- 你所用 agent 各自的 Open Artifacts 插件（Claude Code、Codex、Cursor、Copilot、Antigravity，见
  [插件](https://github.com/openartifactsai/open-artifacts/blob/main/plugins/README.md)），它带来工具、skill 和运行时；或者
- 命令行 `npm i -g @openartifactsai/cli`，供没有 Open Artifacts 插件的 agent 使用（见[其他 agent](#其他-agent)）。

## 安装

`open-artifacts agents list` 会显示 Orca 里有没有这个插件、是哪个版本（Desktop：侧边栏的 **Agent 插件**）。插件是从 Orca 的 `~/Library/Application Support/orca/plugins/plugins.lock.json` 读的，所以只在 macOS 上有效。`open-artifacts agents install orca`（Desktop：**安装**）调用应用里自带的命令行 `Orca.app/Contents/Resources/bin/orca plugin install openartifactsai/open-artifacts-orca@v<版本>`，固定装这个 Open Artifacts 版本对应的发布。这个命令行只是把请求交给正在运行的 Orca，所以 Orca 没开时会先在后台把它打开（你正在用的应用仍在前面）；打不开时才会停下，提示你打开 Orca。第一次安装会在写入任何东西之前停下，列出插件要的权限（见下表）和一个 fingerprint：用 `open-artifacts agents install orca --approve <fingerprint>` 批准（Desktop 会问你）。Open Artifacts 更新后，`agents update orca`（Desktop：**升级**）用同样的方式装上新的发布，没有新增权限时沿用你的批准；`agents uninstall orca` 运行 `orca plugin uninstall`。别的仓库装的同名插件，只有加 `--replace` 才会被替换，而且要等新的装好之后才删。`open-artifacts agents guide orca` 会打印下面的步骤。

在 Orca 里打开 设置 → 插件，添加 `openartifactsai/open-artifacts-orca` 并批准；或者运行
`orca plugin install openartifactsai/open-artifacts-orca`，再带上它打印的 `--approve <fingerprint>` 运行一次。它是**完全访问插件**（`trusted-worker`）：它的 worker 在独立的
Node.js 进程里以你的用户权限运行，这样才能连上本机的 Open Artifacts daemon。批准前 Orca 会列出它要的权限：

| 权限 | 用途 |
|---|---|
| `agent:read` | 哪个终端或聊天里跑的是哪个 agent，它在工作、在等你，还是已完成 |
| `workspace:read` | Orca 的工作区，以及每个工作区在哪台电脑上，用来告诉 daemon 每个 agent 在哪里工作 |
| `notifications:show` | 页面消息等了五分钟时提醒一次 |
| `settings:own` | 下面的插件设置 |

从源码检出：`node scripts/build-plugins.mjs --only orca --no-skill`，然后
`orca plugin dev load dist/plugins/orca --approve <fingerprint>`（Orca 会打印 fingerprint；先跑 `orca plugin validate dist/plugins/orca`）。

## 从 `open-artifact` 换过来

0.22 及以前这个插件叫 **Open Artifact**（`open-artifact`）。换之前它照常能用。`open-artifacts agents migrate orca`（Desktop：**迁移**）会先装上新的（第一次要带 `--approve <fingerprint>`），再删掉旧的。手动换装：在 设置 → 插件 里移除它，再按上面的步骤安装 `openartifactsai/open-artifacts-orca`。如果你给[其他 agent](#其他-agent) 加过命令为 `open-artifact` 的 MCP server，装上 `@openartifactsai/cli` 后把这个 server 的名字和命令改成 `open-artifacts`（只要 `@open-artifact/cli` 还装着，旧命令就还能用）。

## 它做什么

- **页面在 Orca 里打开。** agent 打开 artifact 时，页面会作为标签页出现在 Orca 浏览器里，落在那个 agent 的工作区；
  已经有标签页显示同一个 artifact 时，把它切到前面，而不是再开一个。关掉 **Open pages in Orca** 就改用系统浏览器。
- **agent 状态。** 插件会上报 Orca 会话的工作或空闲状态，也会同步会话连接期间发生的状态变化。
- **agent 空闲时的评论。** 你从页面发出的评论先放进会话的收件箱，agent 自己的 hook 会在它下一轮把评论交给它。
  如果这个 agent 处于**已完成**状态（没在工作、没在提问、没在等权限），就往它的终端输入一行固定的话（在聊天里是作为一条
  消息发送），让这一轮马上开始，不管它在哪个工作区。发的是 **Wake line** 设置里的那一行，绝不是页面上的文字；agent 在
  工作、提问或等待时一律不发。发送的是 Open Artifacts daemon，用 Orca 的命令行；插件只告诉它 agent 在哪个终端、你在这里
  设了什么。聊天需要 Orca 1.4.287 或更新的版本，还要 agent 的 hook 知道自己在哪个聊天里：Codex 和 Hermes 几个聊天共用
  一个进程，它们的聊天在下一轮拿到评论。Claude Code 交给它自己的插件处理：会话用过 `/open-artifacts` 技能后，那边的
  monitor 会开始这一轮；没用过的 Claude Code 会话在下一轮拿到评论。本机的 Open Artifacts 太旧、做不到这件事时，面板会
  说明；更新之前，评论等 agent 的下一轮。
- **侧边栏面板。** 当前工作区的 artifact（切到别的工作区时跟着换），按更新时间排列，有消息在等的会标出来。可以在 Orca 或系统浏览器里打开，
  也可以让它空闲的 agent 去读消息。daemon 没在运行时，面板可以启动它。工作区在另一台电脑上时，面板改为说明这一点（见
  [远程 Orca 服务器、SSH 和 WSL](#远程-orca-服务器ssh-和-wsl)）。
- **状态栏。** 铃铛显示有多少 artifact 的消息在等一个忙着、在等你、或五分钟还没取走的 agent；点它打开面板。
  命令 **Open Artifacts: Ask idle agents to read their waiting messages** 会给每个空闲的 agent 发那一行，关掉了 **Wake idle agents** 也一样。

在 Orca 里新开会话不需要这个插件。Orca 运行时，artifact 页面会把 Orca 装好的每个 agent 都列成一个选项：**New session in Orca · Claude**、**Orca · Cursor** 等，模型和推理强度来自 `orca agent models`。daemon 用 `orca agent launch` 启动你选的那个，放在包含 artifact 所属项目的 Orca 工作区里；文件夹还不在任何工作区里时，先把它加为文件夹工作区。新会话会自己接手 artifact。见 [Harness API](https://github.com/openartifactsai/open-artifacts/blob/main/docs/spec/harness-api.zh-CN.md#适配器用到的其他-http-路由)。

## 远程 Orca 服务器、SSH 和 WSL

插件管的是 Orca 桌面版所在这台电脑上的工作区。配对的 Orca 服务器（`orca-ide serve`）、SSH 主机或 WSL 里的 agent，
用的是它所在那台机器上装的 Open Artifacts，不是本机的。对这样的工作区，面板会说明这一点，插件不显示列表和铃铛，
也不会唤醒那里的 agent：Orca 只显示桌面版自己的插件，它的服务器不运行插件。

配对的 Orca 服务器，要像在本机一样在服务器上装好 Open Artifacts：你在那里用的每个 agent 各自的 Open Artifacts 插件，
它带来运行时；没有插件的 agent 用 `npm i -g @openartifactsai/cli`。之后：

- **页面。** 没有屏幕的服务器上没有浏览器可开，那里的 daemon 就改用 Orca 的命令行打开 agent 的页面（Orca 终端里的
  `orca` 或 `~/.local/bin/orca`，或者 `orca-ide`；`OPEN_ARTIFACTS_ORCA` 可以指定别的路径，或设为 `off`）。页面会作为
  标签页出现在本机 Orca 的浏览器里，落在包含 agent 文件夹的那个工作区。Orca 把这个标签页访问 `127.0.0.1` 的流量转到
  服务器，所以页面来自服务器上的 daemon。agent 的工具结果里写着 `opened_in: "orca"`；没有配对的桌面版显示浏览器页面时，
  agent 会把链接给你。服务器自己有屏幕时（通过远程桌面或 VNC 登录的桌面），Orca 终端和聊天里的 agent 也一样：daemon 用 Orca
  的命令行（`orca status`）问这个 Orca 是不是服务器，是的话页面就开到 Orca 里，不开在那块屏幕的浏览器里。在服务器上
  daemon 的环境里，`OPEN_ARTIFACTS_BROWSER=none` 关掉自动打开，`OPEN_ARTIFACTS_BROWSER=orca` 让 agent 打开的每个页面都
  开到 Orca 里。本插件的设置管不到那里。
- **评论。** Claude Code 自己的插件会让空闲的会话自己开始这一轮。其他 agent 由服务器上的 daemon 唤醒，和本机一样，只是没有插件可问：
  页面消息在等 Orca 终端里的某个 agent、而这个 agent 已经**完成**（done）时，daemon 用 Orca 的命令行往它的终端输入
  固定的一行（`orca worktree ps` 看 agent 的状态，`orca terminal send` 输入），这一轮就马上开始。Orca 聊天里的 agent
  收到的是一条消息，内容就是这一行（`orca agent send`，Orca 1.4.287 起有）。agent 在工作、提问或等待时不输入、
  不发送，内容也从来不是页面上的文字。agent 的 Open Artifacts hook 会告诉 daemon 它在哪个终端或聊天里（`ORCA_PANE_KEY`、
  `ORCA_AGENT_SESSION_ID`）；通过下面的 MCP 服务器接入的 agent 收到的那一行会写明该调用哪个工具。会话在 Orca 里时，
  这一行代替 profile 自己的 nudge（Codex 的 `codex queue`）。一个终端或聊天同一时间只跑一个 agent：换成另一个 agent 后，
  就不再为前一个往这里发，它的消息留在它的收件箱里，等它下一轮。几个聊天共用一个进程的 agent（Codex、Hermes）不知道
  自己在哪个聊天里，它们的消息也等下一轮。在服务器上，
  `open-artifacts config set orca.wakeIdleAgents off` 关掉它（默认 `auto`：聊天里都开，终端里 Orca 是服务器、或电脑
  没有屏幕时开；`on`：哪里都开），`orca.wakeLine` 设定输入的那一行。
- **作品库。** 在 Orca 浏览器里、服务器上的某个工作区中打开 daemon 的地址：`http://127.0.0.1:4800/`，4800 被占用时
  是下一个空闲端口。在服务器上运行 `open-artifacts daemon status` 会打印它（`url`）。
  `open-artifacts config set serverPort <端口>` 换一个端口，daemon 下次启动时生效。

## 设置

| 设置 | 默认 | 作用 |
|---|---|---|
| Open pages in Orca | 开 | 在 Orca 浏览器里显示页面；关：系统浏览器。 |
| Wake idle agents | 开 | 页面消息在等一个已完成的 agent 时，往它的终端或聊天里发那一行。关：不自动发。`open-artifacts config set orca.wakeIdleAgents off` 对这台电脑上的每个 Orca 都关掉。 |
| Wake line | `Open Artifacts: new messages from an artifact page are waiting. Handle them.` | 发的那一行。一行可打印文字，最多 200 个字符，不能以 `-` 开头。没改过时用 daemon 的 `orca.wakeLine`。 |
| Agents | `claude,codex,cursor,copilot,antigravity` | 插件负责的 Orca agent 种类。 |
| Other agents | 关 | 也负责没有 Open Artifacts 插件的 agent（见下）。 |
| Orca command line | 空 | Orca 的 `orca` 命令路径，用来打开浏览器标签页和发唤醒的那一行；空：自动查找。 |

Pi、OMP、OpenCode 和 Hermes 有自己的适配器，插件从不接管它们。

## 其他 agent

没有 Open Artifacts 插件的 agent（Gemini 等）通过你自己添加的 MCP server 使用 Open Artifacts。插件不自带
MCP server：Orca 会给每个 agent 都打开插件带的 server，已经装了自己 Open Artifacts 插件的 agent 就会每个工具都有两份，
通过第二份做出的 artifact 还会记到错误的会话上。

1. 安装命令行 `npm i -g @openartifactsai/cli`，让 `open-artifacts` 在 `PATH` 上。
2. 在 Orca 里打开 设置 → MCP servers，添加一个名为 `open-artifacts` 的 command server：命令 `open-artifacts`，参数
   `mcp --harness orca --session-env ORCA_PANE_KEY`。
3. 在它的 **Agents** 下**只为这些 agent 打开它**。**Share one process across agents** 保持关闭：每个 agent 要有自己的进程，
   它才知道自己在哪个终端。
4. 在本插件的设置里打开 **Other agents**。

每个终端是一个会话（Orca 的 pane key）。这类 agent 没有 hook，所以给它输入的那一行会写明用哪个工具调用来取消息。

## Artifact 放在哪里

和 agent 自己的插件一样：放在 agent 工作的文件夹里，`artifacts/<slug>`；通过这个 MCP server 接入的 agent 用 `orca`
profile，行为相同。见[设置](https://github.com/openartifactsai/open-artifacts/blob/main/docs/settings.zh-CN.md)。
