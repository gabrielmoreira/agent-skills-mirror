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

在 Orca 里打开 设置 → 插件，添加 `openartifactsai/open-artifacts-orca` 并批准；或者运行
`orca plugin install openartifactsai/open-artifacts-orca`，再带上它打印的 `--approve <fingerprint>` 运行一次。它是**完全访问插件**（`trusted-worker`）：它的 worker 在独立的
Node.js 进程里以你的用户权限运行，这样才能连上本机的 Open Artifacts daemon。批准前 Orca 会列出它要的权限：

| 权限 | 用途 |
|---|---|
| `agent:read` | 哪个终端里跑的是哪个 agent，它在工作、在等你，还是已完成 |
| `workspace:read` | 本机的工作区，用来告诉 daemon 每个 agent 在哪里工作 |
| `terminal:send` | 往空闲 agent 的终端里输入一行固定的话（见[agent 空闲时的评论](#agent-空闲时的评论)） |
| `notifications:show` | 页面消息等了五分钟时提醒一次 |
| `settings:own` | 下面的插件设置 |

从源码检出：`node scripts/build-plugins.mjs --only orca --no-skill`，然后
`orca plugin dev load dist/plugins/orca --approve <fingerprint>`（Orca 会打印 fingerprint；先跑 `orca plugin validate dist/plugins/orca`）。

## 从 `open-artifact` 换过来

0.22 及以前这个插件叫 **Open Artifact**（`open-artifact`）。换之前它照常能用。换装：在 设置 → 插件 里移除它，再按上面的步骤安装 `openartifactsai/open-artifacts-orca`。如果你给[其他 agent](#其他-agent) 加过命令为 `open-artifact` 的 MCP server，装上 `@openartifactsai/cli` 后把这个 server 的名字和命令改成 `open-artifacts`（只要 `@open-artifact/cli` 还装着，旧命令就还能用）。

## 它做什么

- **页面在 Orca 里打开。** agent 打开 artifact 时，页面会作为标签页出现在 Orca 浏览器里，落在那个 agent 的工作区；
  已经有标签页显示同一个 artifact 时，把它切到前面，而不是再开一个。关掉 **Open pages in Orca** 就改用系统浏览器。
- **agent 状态。** 插件会上报 Orca 会话的工作或空闲状态，也会同步会话连接期间发生的状态变化。
- **agent 空闲时的评论。** 你从页面发出的评论先放进会话的收件箱，agent 自己的 hook 会在它下一轮把评论交给它。
  如果这个 agent 处于**已完成**状态（没在工作、没在提问、没在等权限），插件会往它的终端输入一行固定的话并回车，
  让这一轮马上开始。输入的是 **Wake line** 设置里的那一行，绝不是页面上的文字；agent 在工作、提问或等待时一律不输入。
  Claude Code 交给它自己的插件处理：那边的 monitor 已经会开始这一轮。
- **侧边栏面板。** 当前工作区的 artifact，按更新时间排列，有消息在等的会标出来。可以在 Orca 或系统浏览器里打开，
  也可以让它空闲的 agent 去读消息。daemon 没在运行时，面板可以启动它。
- **状态栏。** 铃铛显示有多少 artifact 的消息在等一个忙着、在等你、或五分钟还没取走的 agent；点它打开面板。
  命令 **Open Artifacts: Ask idle agents to read their waiting messages** 会给每个空闲的 agent 输入那一行。

只有本地工作区参与：SSH 主机或 WSL 里的 agent 连不到本机的 daemon。

在 Orca 里新开会话不需要这个插件。Orca 运行时，artifact 页面会把 Orca 装好的每个 agent 都列成一个选项：**New session in Orca · Claude**、**Orca · Cursor** 等，模型和推理强度来自 `orca agent models`。daemon 用 `orca agent launch` 启动你选的那个，放在包含 artifact 所属项目的 Orca 工作区里；文件夹还不在任何工作区里时，先把它加为文件夹工作区。新会话会自己接手 artifact。见 [Harness API](https://github.com/openartifactsai/open-artifacts/blob/main/docs/spec/harness-api.zh-CN.md#适配器用到的其他-http-路由)。

## 设置

| 设置 | 默认 | 作用 |
|---|---|---|
| Open pages in Orca | 开 | 在 Orca 浏览器里显示页面；关：系统浏览器。 |
| Wake idle agents | 开 | 页面消息在等一个已完成的 agent 时，往它的终端输入那一行。 |
| Wake line | `Open Artifacts: new messages from an artifact page are waiting. Handle them.` | 输入的那一行。一行可打印文字，最多 200 个字符。 |
| Agents | `claude,codex,cursor,copilot,antigravity` | 插件负责的 Orca agent 种类。 |
| Other agents | 关 | 也负责没有 Open Artifacts 插件的 agent（见下）。 |
| Orca command line | 空 | Orca 的 `orca` 命令路径，用来打开浏览器标签页；空：自动查找。 |

Pi、OMP 和 Hermes 有自己的适配器，插件从不接管它们。

## 其他 agent

没有 Open Artifacts 插件的 agent（OpenCode、Gemini 等）通过你自己添加的 MCP server 使用 Open Artifacts。插件不自带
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
