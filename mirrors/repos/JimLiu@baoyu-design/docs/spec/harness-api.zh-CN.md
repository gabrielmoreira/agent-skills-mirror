# Harness API 参考

[English](harness-api.md)

本页列出 Harness API（协议 1）的每个方法、通知、事件、功能和错误。TypeScript 类型在 `packages/protocol/src/harness.ts`（`AdapterToDaemon`、`DaemonToAdapter`、`HarnessEvent`）。要知道怎么用它们，从[接入 Open Artifacts](../integrating.zh-CN.md) 开始。

## 传输

| | |
| --- | --- |
| WebSocket | `ws://127.0.0.1:<port>/__harness`，子协议 `open-artifacts-harness` |
| 消息 | JSON-RPC 2.0；双方都发请求 |
| 端口和令牌 | `<home>/daemon.json`（`port`、`token`、`pid`、`version`） |
| stdio | `open-artifacts harness --stdio --harness <name>`：同样的方法，以 JSON 行传输（[非 JavaScript 应用](../integrating/non-node.zh-CN.md)） |
| HTTP 轮询 | [见下文](#http-轮询) |

第一个请求必须是 `hello`。在它之前的任何请求都以 `unauthorized` 拒绝。

## 版本与兼容承诺

`PROTOCOL_MIN` 和 `PROTOCOL_MAX` 都是 `1`。适配器在 `hello` 里说明它讲的版本（`protocols: { min, max }`；省略即为 1）；daemon 用双方都讲的最高版本回答。没有共同版本时，`hello` 以 `unsupported_protocol` 失败，修复提示写明该升级哪一方。

在同一个协议版本内，方法、可选字段、事件和功能名只会**增加**。使用某个功能前按名字检查它；绝不比较 daemon 版本。忽略你不认识的字段和事件。

从 0.14.0 起，凡是改动了 Harness API、Shell 或唤醒消息、kit、随附 profile 或 stdio 分帧的版本，[CHANGELOG.md](../../CHANGELOG.md) 里都有一节 `### Integrators`，说明对你有什么变化。

### 改名前的名字

0.22 及以前产品叫 Open Artifact，名字里没有 `s`。请用本页的名字。daemon 仍然回答基于 0.22 写的适配器：子协议 `open-artifact-harness`，路由 `/api/open-artifact.*` 和 `/__open-artifact/health`（回答里 `openArtifacts: 1` 旁边还有 `openArtifact: 1`），请求头 `X-Open-Artifact-*`，以及工具参数里的链接 `open-artifact://artifact/<id>` 和 `open-artifact://type/<id>`（回答给出 `open-artifacts://`）。只要了 `open-artifact-harness` 子协议、或在 `/api/open-artifact.session.attach` 挂接的适配器，收到的唤醒 `source.kind` 是 `open-artifact.event`；其他适配器收到 `open-artifacts.event`。以 `open-artifact-harness` 连上的连接，收到的 `open-artifacts://` 链接都写成 `open-artifact://`，这是 0.22 的 kit 的 `owns()` 认的写法。kit 两个子协议都要，新的在前；还在运行的 0.22 daemon 它也找得到（按 `/__open-artifact/health`），调它的 Library API 走 `/api/open-artifact.*`，所以 `ensureDaemon` 会像对待任何更旧的 daemon 一样，用更新的运行时替换它。

## 功能

`hello` 的回答列出 `features`。daemon 只列出它实现了的功能。

| 功能 | daemon 的行为 |
| --- | --- |
| `hello.profile` | 保留适配器在 `hello` 里报告的 profile |
| `skill.get` | 回答 `skill.get` |
| `commands.list` | 回答 `commands.list` |
| `embed.origins` | 回答 `embed.origins` 并发送 `embed/origins` 事件 |
| `shell.command` | 回答 `shell.command` |
| `shell.event` | 为顶层视图调用 `shell.event` |
| `view.context` | 回答 `view.context` 并发送 `view/context` 事件 |
| `session.may` | 执行 `session.attach` 的 `may` 和 `role` |
| `wake.drafted` | 接受回答 `drafted` |
| `wake.held` | 接受回答 `held`：消息留在会话收件箱里，不运行 profile 的 nudge |
| `session.orca` | 在 Orca 应用里唤醒用 `orca` attach 的会话，并回答 `session.wake`（[见下文](#orca-里的会话)） |
| `wake.session` | 接受 `{ status, session }`，并把归属转到那个会话 |
| `wake.from` | 在唤醒的 `source` 里放入 `reason` 和 `from` |
| `tools.actions` | 在 `tools.list` 里给出每个工具的 `actions`（操作 → 类别） |
| `quickstart.steps` | `quickstart` 回答 `steps`、`existing`、`rules`、`replaces`，并接受 `type` |
| `types.remote` | 用 `remote` 和 `origin` 描述类型，给出 `remoteActions`，并在 `host.open` 里放入 `remote` |
| `hello.runtime` | 记录 `hello` 的 `runtime`，并启动最新的兼容运行时 |
| `runtime.update` | 回答 `runtime.status` 和 `runtime.update`，并发送 `runtime/update` 事件 |
| `types.source` | 在列出类型的地方、读取作品时，用 `source`（`builtin`、`local`、`installed`）描述类型，安装的类型还带 `installed_from` 和 `third_party_notice`；新建或接管作品时，把 `third_party_notice` 放在 `instructions` 旁边；还没信任的项目里的类型带它自己的 `third_party_notice`，读取这两种类型的作品时（`Artifact`、`ArtifactData`、`ArtifactComments`）再加一句页面内容的说明 |
| `view.open` | 回答 `view.open`：在你的应用里显示它自己的某个作品所需的地址，不需要会话 |
| `view.resume` | 回答 `view.resume`：让一个顶层视图接到你的新连接上 |
| `inbox.return` | 回答 `inbox.return`：你从会话收件箱取走、却没能交给它的 agent 的消息，放回去继续等 |
| `wake.request.parts` | 可能在唤醒的 `source.requests` 各项上放 `userText`（用户打的字）和 `selectionSnapshot`（按发送时选中的内容） |
| `wake.comment.marks` | 可能在唤醒的 `source.threads` 各项、以及 `source.requests` 中是评论的项上，放评论编号 `n`、它的 `target` 和 `space`、最新的 `annotation`（画在作品上的标注）和 `picture`（作品文件夹里的一张 PNG）；Agent 的 `text` 里有一行 `Comment: #n`，标注用文字写出 |
| `wake.request.attachments` | 可能在唤醒的 `source.requests` 各项上放 `attachments`（用户在 Shell 的 Ask 面板里加的图片：每张的 `name`、`type`，和它在这台电脑上的绝对路径 `path`）；Agent 的 `text` 里写出这些路径 |
| `sample.create` | 对 caps 声明了 `sample` 的适配器调用 `sample.create`，接收它的 `sample.delta` 通知，并发送 `sample.cancel` |
| `mcp.proxy` | 把页面对 `host:<名字>` 的调用交给 caps 声明了 `mcp` 的适配器：调用 `mcp.listTools` 和 `mcp.callTool`，并发送 `mcp.cancel` |
| `session.start` | 用户为没有会话拥有的作品选了某个应用时，对 caps 声明了 `sessions.start` 的适配器调用 `session.start` |
| `session.models` | 对 caps 还声明了 `sessions.models` 的适配器调用 `session.models`，之后的 `session.start` 带上用户从它的回答里选的 `model` 和 `effort` |
| `media.create` | 对 caps 声明了 `media` 的适配器调用 `media.create`（为作品生成语音、文字稿、图片、配乐、音效和视频），接收它的 `media.progress` 通知，发送 `media.cancel`，并提供这次调用的一次性文件地址 |
| `install.request` | 在[把 Open Artifacts 做进自己产品](../integrating/host-app.zh-CN.md)的应用的主目录里，Agent 需要一个由用户决定的模板时，对该应用的适配器调用 `install.request`，并接受 `install.requests` 和 `install.answer` |
| `embed.language` | 用应用说的语言显示页面：页面地址上的 `lang`，以及 [`host_hello`](embed.zh-CN.md#宿主--shell) 里的 `language` |
| `embed.shown` | 应用把页面收起来但仍让它保持加载时，页面什么都不播放：[`host_hello`](embed.zh-CN.md#宿主--shell) 里的 `shown: false` |

`session.*`、`tools.list`、`tools.call`、`agent.wrote`、`artifact.open`、`inbox.take`、`inbox.wait` 和 `subscribe` 是基础协议，不需要功能名。

## `hello`

| 参数 | 类型 | |
| --- | --- | --- |
| `harness` | string | `^[a-z0-9][a-z0-9._-]{0,40}$` |
| `token` | string | 来自 `daemon.json`（stdio 上不传） |
| `caps` | `AdapterCaps` | 见下文 |
| `protocols` | `{ min, max }` | |
| `kit` | `{ name, version }` | 你所基于的 SDK |
| `profile` | [profile](profile.zh-CN.md) 的一部分 | daemon 列出 `hello.profile` 时保留；绝不含 `nudge` |
| `runtime` | `{ dir, version, update? }` | 你附带的运行时（[运行时](../integrating/runtime.zh-CN.md)） |

结果：`{ protocol, daemon, connection, features }`。

### `AdapterCaps`

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `wake` | `{ resume?, mode?: 'auto' \| 'draft' }` | 你接收 `wake.deliver`；`resume`：你能恢复已关闭的会话；`draft`：你把文本放进输入框 |
| `open` | `true` 或 `{ embed: 'frame' \| 'view', origins, remote?: 'allow' \| 'ask' \| 'deny' }` | 你接收 `host.open` |
| `agentName` | string | 你的应用怎么称呼它的 Agent |
| `tools` | `'cli' \| 'mcp' \| 'native'` | 你的 Agent 怎么调用工具 |
| `commands` | `{ names, menu? }` | 你的命令名；`menu`：你为每个类型列一个条目 |
| `library` | `'home' \| 'cards' \| 'own'` | 人在哪里找到作品；`cards` 会改变 Agent 得到的说明（见下文） |
| `sample` | `{ tiers?, images?, tools?, stream?, inherit? }` | 你回答 `sample.create`：用你应用自己的模型答页面的一轮模型调用（[见下文](#samplecreate)） |
| `mcp` | boolean | 你回答 `mcp.listTools` 和 `mcp.callTool`：把你应用的 MCP 服务器以 `host:<名字>` 借给页面（[见下文](#mcpcalltool)） |
| `media` | `{ speech?, transcript?, image?, music?, sfx?, video?, remote? }` | 你用自己应用的模型回答这几类的 `media.create`；每类写明能做什么（[见下文](#mediacreate)） |
| `sessions` | `{ start?: boolean, models?: boolean }` | `start`：你接收 `session.start`，你的应用能新开一个会话，并把一条消息交给它的第一个回合（[见下文](#sessionstart)）。`models`：你还回答 `session.models`，列出这样的会话能用哪些模型，供用户挑选（[见下文](#sessionmodels)）；没有 `start` 时它不起作用 |
| `installs` | boolean | 你接收 `install.request`：Agent 需要模板时，由你的应用去问用户。只对这个主目录所属的应用有效（[见下文](#installrequest)） |

`library: 'cards'` 改变 Agent 得到的文字（`skill.get`、其中的 `prompt`、`quickstart` 的步骤、`publish` 和 `import` 的结果）：它只说作品的标题，不给页面地址，因为你的应用里有卡片能打开它。`Artifact open` 没能在任何地方显示时，回答 `{ opened: false, next }`，不带 `view_url`，`next` 说作品已经做好、从卡片打开。别的值不改变任何行为。daemon 检查这个值、记下它、写进日志和 `GET /api/open-artifacts.harnesses`，`doctor --session` 会把它打印出来（不写时显示 `library (not said)`）。不管写哪个值或不写，作品事件、首页和 `embedLibrary` 都一样工作。你的应用没有列出作品的地方时就不写它；没有专门表示这种情况的值。

## 适配器 → daemon

| 方法 | 参数 | 结果 |
| --- | --- | --- |
| `session.attach` | `session`、`workspace`、`title?`、`status?`（`idle` \| `running`）、`pid?`、`may?`、`role?`、`orca?` | `{ key, inbox, waiting? }` |
| `session.status` | `session`、`workspace`、`status` | `{ ok }` |
| `session.detach` | `session`、`workspace` | `{ ok }` |
| `session.rename` | `session`、`workspace`、`title` | `{ ok }` |
| `session.wake` | `session`、`workspace` | `{ ok, reason? }`；功能名 `session.orca`，[见下文](#orca-里的会话) |
| `tools.list` | `{ short? }` | `{ tools }`（name、description、inputSchema、`actions`、`remoteActions`）。`short: true`：工具和参数不变，说明用短的；profile 写了 [`leanTools`](profile.zh-CN.md) 的给精简工具。细节随 `quickstart` 的 `steps`、`{action: "help", name}`（动作名，或不带 `name` 时列出的主题）和被拒调用的 `fix` 给出。没有这个参数的旧 daemon 返回完整说明 |
| `tools.call` | `name`、`arguments`（和 `action` 并列，或放在 `args` 里）、`caller?` | 工具的结果 |
| `agent.wrote` | `paths`、`caller?` 或 `session`/`workspace` | `{ ok, artifacts? }` |
| `artifact.open` | `url`、`caller?` 或 `session`/`workspace` | `{ opened, view_url? }` |
| `inbox.take` | `session`/`workspace` 或 `caller` | `{ messages }` |
| `inbox.wait` | 同上，加 `timeoutMs?`（默认 10 分钟，最多 1 小时） | `{ messages }` |
| `inbox.return` | `session`/`workspace` 或 `caller`，加 `messages`（照 `session.attach` 的 `inbox` 原样，最多 500 条） | `{ ok, returned }`；功能名 `inbox.return` |
| `subscribe` | `on` | `{ ok }`；开启期间随后有 `event` 通知 |
| `skill.get` | `form?`（`entry` \| `full`）、`command?`、`agentName?`、`tools?`、`toolNames?`、`opens?`、`locale?` | `{ name, description, argumentHint, body, version, etag, prompt? }` |
| `commands.list` | `command?`、`locale?` | `{ commands }`：`text`、`type`、`title`、`description`、`base?`（只有模板有：它做的内置类型）、`templates?`（起始提示）、`remote?`、`origin?`。顺序：内置类型、其他类型、模板。`text` 用条目名（`<slug>@<marketplace>`）称呼市场里的模板 |
| `embed.origins` | — | `{ origins, entries }`；一个条目有 `origin` 或 `pattern`、`kind`（`daemon` \| `frame` \| `server` \| `url`）、`type?`、`remote` |
| `shell.command` | `view`、`command`（一条宿主消息） | `{ ok }` |
| `view.context` | `url`、`session?`、`workspace?` | `{ at, context, changed }`；只限所有者会话 |
| `runtime.status` | — | `RuntimeStatus`，[见下文](#runtimestatus) |
| `runtime.update` | `version?` | `{ installed, pending, message }` |
| `view.open` | `url`（`open-artifacts://artifact/<id>`，或这个 daemon 的 `http://<host>:<port>/a/<id>`） | `{ url, view_url, title?, view?, embed_url?, remote? }`：即 `host.open` 带的内容，没有 `session` |
| `view.resume` | `view`、`url`（视图的 `embed_url`）、`session?` | `{ ok }` |
| `install.requests` | — | `{ requests }`：Agent 在等、用户还没答复的，内容和 `install.request` 一样；功能名 `install.request` |
| `install.answer` | `id`、`answer`（`install` \| `decline`） | `{ state: 'installed', type }`、`{ state: 'declined' }` 或 `{ state: 'failed', code, message }`；功能名 `install.request`，[见下文](#installrequest) |

`session.status`（以及 `session.attach` 的 `status`）就是人看到的状态：会话处于 `running` 时，这一轮正在处理的作品页面会显示 Agent 正在工作（Shell 顶栏、作品库的标记和页面本身）。这一轮对某个作品调用了作品工具或创建了它、打开了它、写了它的文件（`agent.wrote`），或者收下了它的唤醒，就算在处理它；唤醒在会话空闲时到达的，算在它引起的那一轮里。它拥有的其他作品页面保持原样，这一轮结束时全部清空。这一轮结束时（包括失败或被停止）把它设回 `idle`，否则这些页面会一直这样显示。

`skill.get` 的 `form`：`full`（默认）是整份 skill；`entry` 是短的一份，让 Agent 调用 `quickstart` 取得其余内容，给有工具的 Agent 用（[命令与 skill](../integrating.zh-CN.md#命令与-skill)）。

`skill.get` 的 `opens` 决定 skill 里“展示给人”那一步怎么写：`host`（你的应用自己显示页面）、`agent-browser`（Agent 在它自己的浏览器面板里打开 `view_url`）、`system`（电脑的浏览器）、`link`（Agent 把 `view_url` 给人）。不传时，你的 caps（来自 `hello` 或 profile）有 `open` 就用 `host`，否则用一段兼顾内置浏览器和电脑浏览器的通用说明。

`view.open` 用于人在你的应用里（最近列表、一个链接）打开作品、并没有 agent 发起的情况。它只接受这个 daemon 自己的作品：别的 daemon 的地址、已发布的页面或 `/page/` 地址是 `invalid_argument`，未知的 id 是 `not_found`。`caps.open.embed: 'view'` 的适配器拿到 `view` 和带票据的 `embed_url`；其他适配器拿到不带票据的 `embed_url`。daemon 自己不显示任何东西。

`view.resume` 在你的连接断开过、或 daemon 重新启动过之后，把一个顶层视图认领回来（[视图票据](embed.zh-CN.md#视图票据)）。`session` 要填当初 `host.open` 给的会话；`view.open` 要来的视图不填。填错会被拒绝，填对了，这个视图的 `shell.event` 会继续带着它。回答 `not_found` 表示视图已经结束：用 `view.open` 换一个。

`session` 和 `workspace` 指调用方 harness 的一个会话。没有 id 的会话以它的工作目录为键。`may` 是 `{ create?, modify?, remove?, reply? }`（[Agent 工具](../integrating/tools.zh-CN.md#会话权限)）。
设为 `modify: false` 的会话可以查询媒体来源，不能调用带 `kind` 的 `media`，包括转写（`transcript`）。

### Orca 里的会话

给在 Orca 应用里运行、替那里的 agent 说话的适配器用（功能 `session.orca`）。`session.attach` 带上 `orca`，daemon 就用 Orca 的命令行唤醒这个会话的空闲 agent：

| 字段 | 含义 |
| --- | --- |
| `wake` | 用户在 Orca 里的开关。`true`：`orca.wakeIdleAgents` 是 `auto` 时 daemon 也唤醒这个 agent；`false`：不自动唤醒 |
| `terminal?` | agent 的终端，用 Orca 的叫法（`term_…`）；聊天里的不写，由 agent 的 hook 说明 |
| `line?` | 用户在 Orca 里设的那一行，优先于 `orca.wakeLine` |
| `cli?` | 这个 Orca 的命令行的绝对路径，daemon 自己找不到时用 |

等着的消息留在会话的收件箱里：`inbox` 为空，`waiting` 列出它们属于哪些作品（id）。`wake.deliver` 回答 `failed`，照常上报 `session.status`，字段有变化时重新 attach。

`session.wake` 是用户要求现在就发那一行：不管开关怎么设都发，只限这个连接用 `orca` attach 的会话。没发时回答 `ok: false` 和 `reason`：`empty`（没有消息在等，或在询问 Orca 时已被 agent 取走）、`working`、`blocked`、`waiting`（Orca 说 agent 正在做什么）、`gone`（Orca 里没有这个 agent）、`unavailable`（没有命令行，或它没有回答）、`refused`。

## daemon → 适配器

| 方法 | 参数 | 结果 |
| --- | --- | --- |
| `wake.deliver` | `session`、`workspace`、`artifact`、`artifactId`、`text`、`source` | `{ status, session? }`；`status` 是 `delivered`、`resumed`、`queued`、`drafted`、`held` 或 `failed` |
| `host.open` | `session`、`url`、`view_url`、`title?`、`view?`、`embed_url?`、`remote?`（`{ type, origins }`） | `{ opened }` |
| `shell.event` | `view`、`session`、`event`（一条 Shell 消息） | `{ ok }` |
| `sample.create` | `id`、`session?`、`workspace?`、`artifactId`、`artifact`、`system`、`turns`、`tier`、`model?`、`effort?`、`maxOutputTokens`、`tools?`、`lastRound?` | `{ text, stop, toolCalls?, model?, usage? }`；功能名 `sample.create`，[见下文](#samplecreate) |
| `mcp.listTools` | `server?`、`artifactId?` | `{ servers: [{ server, tools, authStatus? }] }`；功能名 `mcp.proxy`，[见下文](#mcpcalltool) |
| `mcp.callTool` | `id`、`server`、`tool`、`arguments`、`artifactId` | `{ content, structuredContent?, isError? }`；功能名 `mcp.proxy`，[见下文](#mcpcalltool) |
| `session.start` | `text`、`artifact`（`{ id, url, title, type, root }`）、`model?`、`effort?` | `{ started, session?, workspace? }`；功能名 `session.start`，[见下文](#sessionstart) |
| `session.models` | 无（`{}`） | `{ models: [{ id, label, group?, efforts?, defaultEffort? }], default? }`；功能名 `session.models`，[见下文](#sessionmodels) |
| `media.create` | `id`、`kind`、`request`、`options`、`artifactId`、`artifact`、`session?`、`workspace?`、`inputs`、`put` | `{ files?, model?, voice?, failed?, text?, language?, segments?, revisedPrompt? }`；功能名 `media.create`，[见下文](#mediacreate) |
| `install.request` | `id`、`entry`、`name`、`summary`、`base`、`marketplace`、`official`、`at`、`sessions` | `{ ok }`；功能名 `install.request`，[见下文](#installrequest) |

在 stdio 上，桥只在你的 caps 有 `wake` 时转发 `wake.deliver`，只在有 `open` 时转发 `host.open` 和 `shell.event`。没有就收不到这些调用；守护进程不会发，万一来了，桥会回答 `method_not_found`。只在你的 caps 有 `sample` 时转发 `sample.create` 和 `sample.cancel`，并把你发的 `sample.delta` 传给 daemon。只在你的 caps 有 `mcp` 时转发 `mcp.listTools`、`mcp.callTool` 和 `mcp.cancel`。只在你的 caps 有 `sessions.start` 时转发 `session.start`（还有 `sessions.models` 时才转发 `session.models`）。只在你的 caps 的 `media` 至少有一类时转发 `media.create` 和 `media.cancel`，并把你发的 `media.progress` 传给 daemon。只在你的 caps 有 `installs` 时转发 `install.request`。

daemon 等待回答 30 秒（`sample.create` 更长，`session.models` 是 10 秒，见下文）。没有回答、出错、`failed` 或 `held` 都会让唤醒留在收件箱里（[唤醒](../integrating/wake.zh-CN.md)）；只有 `held` 不运行 profile 的 nudge。

### `sample.create`

页面一次 `sample` 调用中的一轮模型调用。只发给 `hello` 的 caps 声明了 `sample` 的适配器，而且只在用户选了这个应用作为该页面的模型来源时才发。授权、次数上限、缓存、框架说明（daemon 发来的 `system`）和页面工具的多轮循环都由 daemon 负责；适配器只回答这一轮。完整讲解见[替页面调用模型](../integrating/sampling.zh-CN.md)；类型是 `packages/protocol/src/sample.ts` 里的 `HarnessSampleCreateParams` 和 `HarnessSampleCreateResult`。

回答的不是会话里的 Agent。这一轮不带对话历史，也不带会话的任何工具；`session` 和 `workspace` 只供参考（拥有该作品的会话），这一轮也不属于那个会话的对话。

| `caps.sample` 字段 | 含义 |
| --- | --- |
| `tiers` | 你有模型的档位（`quick`、`default`、`complex`）；默认三个都有 |
| `images` | 你接受最后一个 user turn 上的 `images` |
| `tools` | 你接受 `tools` 并回答 `toolCalls`；不声明时 daemon 把页面工具写进文本里描述 |
| `stream` | 你边写边发 `sample.delta` |
| `inherit` | 你能用会话正在用的模型回答 `tier: 'inherit'` |

| 参数 | |
| --- | --- |
| `id` | 这一轮的 id；`sample.delta` 和 `sample.cancel` 用它指明是哪一轮 |
| `turns` | `{ role: 'user', content, images? }`、`{ role: 'assistant', content, toolCalls? }`、`{ role: 'tool', results }` |
| `tier` | `quick`、`default`、`complex` 或 `inherit` |
| `maxOutputTokens` | 这一轮的输出上限 |
| `tools` | 页面的工具（`name`、`description`、`inputSchema?`），在你声明了 `caps.tools` 时才有 |
| `lastRound` | 直接回答，不要调用工具 |

结果的 `stop` 是 `end`、`length`、`tools`（配 `toolCalls`：`{ id, name, input }`）或 `refusal`；`usage` 是 `{ input, output }` token 数。`model` 是你的应用自己对回答模型的叫法，用量记录里原样显示。在 `lastRound` 上回答里带的工具调用不会执行：daemon 把这一轮的文字当作回答，不再跑下一轮。

和它配套的有两种通知，都带这一轮的 `id`：

| 通知 | 方向 | 参数 | |
| --- | --- | --- | --- |
| `sample.delta` | 适配器 → daemon | `{ id, text }` | 这一轮新写出的文字（增量，不是到目前为止的全文），在回答之前发；只在 `caps.sample.stream` 为真时发 |
| `sample.cancel` | daemon → 适配器 | `{ id }` | 停掉这一轮：中止模型调用，之后不再为它发任何东西（没有增量，也没有回答） |

daemon 为回答最多等 `SAMPLE_ROUND_TIMEOUT_MS`（295 000 毫秒），之后发送 `sample.cancel`。可以同时有几轮在进行。连接断开时，这条连接上的所有轮次都结束。

要拒绝，就回一个 `data.code` 为下列之一的 JSON-RPC 错误：

| `data.code` | |
| --- | --- |
| `rate_limited` | 你的模型或账户此刻被限流 |
| `unavailable` | 你的应用现在答不了 |
| `not_granted` | 你的应用自己的规则不允许它替这个页面回答 |
| `session_expired` | 你的应用自己的登录或密钥被拒：页面收到 `session_expired`，并提示用户去登录你的应用 |
| `prompt_too_large` | 这一轮超出了你的模型的上下文 |

其他任何错误都算这一轮失败。没有 `caps.sample` 的适配器回答 `method_not_found`。

### `mcp.callTool`

页面对你的应用借出的服务器的一次工具调用。只发给 `hello` 的 caps 声明了 `mcp` 的 WebSocket 适配器（轮询的适配器不会被问到）。页面把服务器写成 `host:<名字>`，参数里的名字不带前缀。调用你之前，daemon 已经检查过：页面声明了这个工具，用户允许页面使用这个连接器；对你的清单里没标 `readOnlyHint: true` 的工具，用户还确认过这次调用。完整讲解见[把你的应用的连接器借给页面](../integrating/connectors.zh-CN.md)；类型在 `packages/protocol/src/page-mcp.ts`。

`mcp.listTools` 回答你借出的服务器：`{ servers: [{ server, tools, authStatus? }] }`，每个工具是 `{ name, description?, inputSchema?, outputSchema?, annotations? }`，`authStatus` 为 `connected`（默认）或 `needs_reauth`。带 `server` 时只回答那一个。daemon 把 `host:<名字>` 交给清单里有 `<名字>` 的适配器，拥有该作品的会话所属的应用优先；它为清单等 15 秒，并一直留用到连接断开。

| `mcp.callTool` 的参数 | |
| --- | --- |
| `id` | 这次调用的 id；`mcp.cancel` 用它指明 |
| `server`、`tool` | 服务器（不带 `host:`）和工具 |
| `arguments` | 页面的输入，一个对象 |
| `artifactId` | 发起调用的页面所属的作品 |

绑定了你的某个工具的媒体来源（[媒体来源](../integrating/media.zh-CN.md#连接器里的工具)）也这样调用它：用户在设置 → 模型里做的绑定就是同意，所以没有页面声明，也不逐次确认。这时 `artifactId` 是这次生成的媒体（六种里的任何一种）所属的作品；从设置里发起的测试或声音列表则为空。

结果就是工具的结果：`content`（数组）、`structuredContent?`、`isError?`。工具执行了但失败，就返回带 `isError: true` 的结果；页面会收到带着它的 `tool_error`。daemon 最多等 `HARNESS_MCP_CALL_TIMEOUT_MS`（120 000 毫秒）；页面不等了或时间到了，它发送通知 `mcp.cancel` `{ id }`：停下调用，不再回答。

要拒绝，就回一个 `data.code` 为下列之一的 JSON-RPC 错误：

| `data.code` | 页面收到 |
| --- | --- |
| `rate_limited` | `rate_limited`，可重试；`data.retryAfterMs` 会传过去 |
| `needs_reauth` | `needs_reauth` |
| `server_unavailable` | `server_unavailable`，可重试 |
| `timeout` | `upstream_error`，可重试 |

其他任何错误都是 `upstream_error`。没有 `caps.mcp` 的适配器回答 `method_not_found`。

### `media.create`

一次生成语音、文字稿、图片、配乐、音效或视频片段的调用。只发给 `hello` 的 caps 在 `media` 里声明了这一类的 WebSocket 适配器，而且只在它是这次调用的来源时才发：用户给作品选的来源，没有就用作品所属会话的应用，再没有就用用户给这一类选的来源（用户让这一类总是用自己的来源时，即 `media.prefer`，这个来源排在应用前面）。别的应用的作品，除非用户给它选了你的应用，否则不会发给你。次数上限、测量和保存文件、用量记录都由 daemon 负责。完整讲解见[用你应用自己的模型生成媒体](../integrating/media-adapter.zh-CN.md)；类型是 `packages/protocol/src/media.ts` 里的 `AdapterMediaCaps`、`HarnessMediaCreateParams` 和 `HarnessMediaProgress`。

| `caps.media` 字段 | |
| --- | --- |
| `speech` | `{ voices?, defaultVoice?, timestamps?, formats?, instructions?, models? }` |
| `transcript` | `{ words?, segments?, languages?, models? }`（`segments: false`：只有文字，没有时间） |
| `image` | `{ references?, transparent?, aspects?, maxCount?, models? }` |
| `music` | `{ instrumental?, seconds?: { min, max }, maxCount?, models? }` |
| `sfx` | `{ loop?, seconds?: { min, max }, maxCount?, models? }` |
| `video` | `{ aspects?, resolutions?, seconds?: { min, max }, firstFrame?, references?, maxReferences?, audio?, silent?, models? }` |
| `remote` | `false`：收到的东西只留在这台电脑上（默认 `true`） |

| 参数 | |
| --- | --- |
| `id` | 这次调用的 id；`media.progress` 和 `media.cancel` 用它指明是哪次 |
| `kind`、`request` | `speech`、`transcript`、`image`、`music`、`sfx` 或 `video`，以及请求本身，其中文件用输入名指代（`audio`、`reference-1`……、`first-frame`） |
| `options` | 请求里给你的应用的选项（`options["harness:<name>"]` 或 `options["<name>"]`） |
| `artifactId`、`artifact` | 作品和它的标题 |
| `session`、`workspace` | 作品所属的会话，只在它是你的会话时给 |
| `inputs` | `[{ name, mime, bytes, path?, url? }]`：在 daemon 所在电脑上读 `path`，否则 `GET` `url` |
| `put` | `{ dir?, url? }`：在 daemon 所在电脑上把文件写进 `dir`，否则把每个文件 `PUT` 到 `<url>/<name>` |

回答就是媒体命令的 `result`（`MediaCommandResult`）：`files`（`path` 是 `put.dir` 里的绝对路径、相对它的路径，或你 `PUT` 时用的名字）、`model`，以及各类自己的 `voice`、`failed`、`text`、`language`、`segments`、`revisedPrompt`。`PUT` 的名字只能是普通文件名（`^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$`），单个最多 64 MB，每次调用最多 104 个。调用结束后这些地址就失效。

| 通知 | 方向 | 参数 | |
| --- | --- | --- | --- |
| `media.progress` | 适配器 → daemon | `{ id, done, total?, note? }` | 调用进行到哪一步 |
| `media.cancel` | daemon → 适配器 | `{ id }` | 停下这次调用，不要再回答 |

daemon 最多等 `MEDIA_RUN_TIMEOUT_MS`（600 000 ms；视频是 `MEDIA_VIDEO_RUN_TIMEOUT_MS`，1 800 000 ms），到时发送 `media.cancel`。
视频要几分钟：隔一会儿发一次 `media.progress`。要拒绝，回答一个 JSON-RPC 错误，`data.code` 取 `MEDIA_REFUSAL_CODES` 之一：`rate_limited`、`unavailable`、`not_granted`、`session_expired`、`unsupported`、`invalid_request`。其他错误都算调用失败（调用方收到 `upstream_error`）。没有 `caps.media` 的适配器回答 `method_not_found`。

### `session.start`

让你的应用新开一个会话。只发给 `hello` 的 caps 声明了 `sessions: { start: true }` 的 WebSocket 适配器（轮询的适配器不会被问到）。只有一种情况会发：用户在一份没有会话拥有的作品的页面里选了你的应用（“新会话”），也就是 `POST /api/open-artifacts.artifacts.start`（[见下文](#适配器用到的其他-http-路由)）；Agent 调这个路由会被拒绝。声明了这项能力，你的应用才会出现在那里供用户选，即使它当时一个会话都没挂上。完整讲解见[唤醒](../integrating/wake.zh-CN.md#新开一个会话)。

| 参数 | |
| --- | --- |
| `text` | 新会话第一个回合收到的内容：先是用户的要求，再是怎么接手这份作品（`Artifact {action: "adopt", url}`）。原样交给 Agent |
| `artifact` | 为哪份作品开的会话：`{ id, url, title, type, root }`（`url` 是 `open-artifacts://artifact/<id>`，`root` 是它的文件夹） |
| `model?` | 用户选的模型：你的 `session.models` 回答里的某个 `id`（[见下文](#sessionmodels)）。只在你的 caps 声明了 `sessions.models` 时才会发；不带时，会话用你应用的默认模型 |
| `effort?` | 用户选的推理强度：该模型 `efforts` 里某一项的 `id`。只会和 `model` 一起发 |

会话建好就回答 `{ started: true }`，要在 `SESSION_START_TIMEOUT_MS`（30 000 毫秒）内，不用等它的回合结束。马上就知道新会话的 id（也就是之后挂上它时用的那个）时带上 `session`：daemon 会把这个会话设为作品的所有者，作品之前发出、还在等的消息会像 `artifacts.assign` 之后那样交给它。知道会话的工作文件夹时带上 `workspace`。不带 `session` 时，作品暂时仍没有所有者，等新会话按 `text` 里说的调 `adopt` 接手。回答 `{ started: false }`、出错，或者超时没回答，都算没开成：用户会看到提示，其他什么都不变。

没有适配器的应用也能出现在那里供用户新开会话：daemon 自己运行它 profile 里的 `start` 命令，这个字段只有随附的 profile 或用户自己的 profile 才能有（[profile](profile.zh-CN.md#start)）。

daemon 原样转交 `model` 和 `effort`，不会再问一遍你的列表：请你自己核对，遇到应用此刻不提供的模型或推理强度就拒绝（`{ started: false }` 或报错），不要换一个模型照开。

### `session.models`

你的应用新开的会话能用哪些模型。只发给接收 `session.start`、并且 caps 还声明了 `sessions: { start: true, models: true }` 的适配器。用户每次准备为作品选你的应用时，daemon 都会问一次（`GET /api/open-artifacts.harnesses.models`，[见下文](#适配器用到的其他-http-路由)）；参数是 `{}`。要在 `SESSION_MODELS_TIMEOUT_MS`（10 000 毫秒）内回答：

```json
{
  "models": [
    { "id": "opus", "label": "Opus", "group": "Anthropic",
      "efforts": [{ "id": "low", "label": "Low" }, { "id": "high", "label": "High" }], "defaultEffort": "high" }
  ],
  "default": { "model": "opus", "effort": "high" }
}
```

| 字段 | |
| --- | --- |
| `models[].id` | 你自己给这个模型定的 id：`session.start` 的 `model` 传回来的就是它 |
| `models[].label` | 它的名字，和你的应用里显示的一样 |
| `models[].group?` | 把它列在哪个标题下（它的提供方），你的应用有不止一个时才需要 |
| `models[].efforts?` | 它提供的推理强度，每项是 `{ id, label }`；不写或为空表示没有可选的。`session.start` 的 `effort` 传回来的是这里的 `id` |
| `models[].defaultEffort?` | 用户不选时它用的推理强度：`efforts` 里某一项的 `id` |
| `default?` | `{ model, effort? }`：用户什么都不选时新会话用什么；选择器一开始停在它上面。不写时，选择器一开始停在「默认模型」上，这一项不发 `model`：由你用自己的默认模型开 |

daemon 会先整理这个回答，再给用户看。只保留前 200 个带有自己 `id` 的模型对象：`id` 必须是非空字符串，最多 200 个字符，首尾不能有空白；`id` 重复的，后一个丢弃。`label` 和 `group` 超过 200 个字符会被截断，没有 `label` 时用 `id` 代替。每个模型按同样的规则保留前 20 个 `efforts`；`defaultEffort` 只有在这些强度当中才保留；`default` 只有它的 `model` 在保留下来的模型当中才保留（它的 `effort` 只有该模型提供才保留）。出错、超时没回答，或者回答里没有可用的模型，都算没有模型可选，不算失败：用户用你应用的默认模型开会话，`session.start` 不带 `model`。

### `install.request`

Agent 需要一个还没安装、又不能自己安装的模板。只在[把 Open Artifacts 做进自己产品](../integrating/host-app.zh-CN.md)的应用的主目录里（有 `host.json`）才有，而且只发给 harness 名和这个文件一致、caps 里有 `installs` 的适配器。

| 参数 | |
| --- | --- |
| `id` | 请求的编号，`install.answer` 要用 |
| `entry` | `<slug>@<marketplace>` |
| `name`、`summary` | 发布者写的文字：按纯文本显示 |
| `base` | 用它做出来的作品是哪些类型；自带页面的类型是 `null` |
| `marketplace`、`official` | 来自哪个市场；只有 Open Artifacts 自己的市场 `official` 才是 true |
| `at` | 第一次提出的时间（ISO） |
| `sessions` | `[{ session, workspace }]`：在等的会话 |

立刻回答 `{ ok: true }`，用你自己的方式问用户，再调 `install.answer`。答 `install` 时，装好后才返回；`failed` 时请求还在，用户可以再试；错误码是 `not_found` 时（市场里不再有这个模板），请求就此结束。结果通过原因为 `task` 的[唤醒](../integrating/wake.zh-CN.md)告诉在等的会话。每个条目只有一个请求，一直保留到有答复；你的适配器重新连上，或者又有会话需要它时，会用同一个 `id` 再发一次，请按 `id` 识别。其他连接来答复，得到 `not_granted`。

## 事件

除了 `event`，通知还有 `sample.delta` 和 `sample.cancel`（[见上文](#samplecreate)），`mcp.cancel`（[见上文](#mcpcalltool)），以及 `media.progress` 和 `media.cancel`（[见上文](#mediacreate)）。订阅期间，通知 `event` 携带以下之一：

| `type` | 字段 | 时机 |
| --- | --- | --- |
| `artifacts/changed` | `id`、`author?`、`paths?`、`removed?` | 作品被创建、写入或删除 |
| `folders/changed` | — | 库文件夹被新建、重命名、置顶、移动或删除：请重新读一遍 `folders`（作品放进了别的文件夹，则以 `artifacts/changed` 到来） |
| `types/changed` | — | 类型被安装、删除或改变 |
| `harness/changed` | — | 适配器或会话变化 |
| `wake/state` | `artifactId`、`via`、`status?` | 一次唤醒的结果；所有者会话从收件箱取走等着的唤醒时为 `via: "taken"`；所有者会话的某个 MCP 客户端开着事件流、消息一到就被它取走时为 `via: "events"`（[MCP 事件](../integrating/mcp-events.zh-CN.md)） |
| `view/context` | `id`、`at`（来自 Harness API 时还有 `url`） | 所有者在页面上的选择变了（尽力而为） |
| `embed/origins` | `origins`、`entries` | `embed.origins` 的结果变了 |
| `runtime/update` | `current`、`available`、`installed` | 有可用更新，或已安装 |

## 错误

失败是一个 JSON-RPC 错误，其 `data` 是 `{ code, message, fix? }`。`fix` 是一行说明该怎么做的文字。

| JSON-RPC 代码 | 时机 |
| --- | --- |
| `-32700` | 消息不是 JSON（`data.code` 为 `parse_error`） |
| `-32601` | 未知方法（`data.code` 为 `method_not_found`） |
| `-32602` | 参数不对（`data.code` 为 `invalid_argument`） |
| `-32000` | 其他任何失败；读 `data.code` |

按 `data.code` 判断，不要按 JSON-RPC 代码。

WebSocket 和 stdio 桥用同一套数字回答（`@openartifactsai/protocol` 里的 `rpcErrorCode`）；HTTP 轮询用 HTTP 状态码和同样的 `{ code, message, fix? }` 请求体回答。

| `data.code` | 含义 |
| --- | --- |
| `invalid_argument` | 参数缺失或不对 |
| `parse_error` | 这一行或这条消息不是 JSON |
| `method_not_found` | 没有这个方法，或适配器没在 caps 里声明它（stdio） |
| `unauthorized` | 还没 `hello`，或令牌错误 |
| `unsupported_protocol` | 双方没有共同的协议版本 |
| `unknown_session` | 在 `session.attach` 之前轮询 |
| `not_found` | 作品、会话、文件或版本不存在 |
| `invalid_host` | 应用声明自己产品提供什么的文件（`host.json`）读不懂，或者不属于这个主目录 |
| `not_granted` | 会话权限、只限所有者的读取、仅限本人的操作、更新已关闭 |
| `conflict` | 东西在你手下变了，或已经存在 |
| `duplicate` | 评论回复和上一条完全相同 |
| `too_large` | 请求体或文件超过上限 |
| `bad_path` | 路径离开作品文件夹、指向它的记账文件，或含引号、控制字符 |
| `rate_limited` | 调用太多；稍后再试 |
| `unsupported` | 守护进程或类型不做这件事（例如它没列出的功能） |
| `unknown_action`、`unknown_tool` | 类型没有这个动作；没有这个工具 |
| `type_missing`、`type_not_runnable` | 类型没安装（导入时写明它的 id、uid 和来源）；装了但无法运行 |
| `type_mismatch` | 作品是同 id 的另一个类型做的（`typeUid` 不同）：不打开也不写入 |
| `server_failed` | 类型服务器或远程类型失败 |
| `unavailable` | 需要的服务现在不在 |
| `newer_release` | 作品是更新的 Open Artifacts 写的；先更新 |
| `redirected` | 链接主机回了重定向；什么都没有转发 |
| `download_failed`、`integrity_failed`、`bad_archive` | 运行时更新或类型包下载失败、与 integrity 不符，或无法安全解包（要导入的压缩包不是作品压缩包也是它） |
| `connect_failed`、`disconnected`、`timeout` | 连不上、连接断了，或太久没回；kit 还会在应用停掉 daemon（`harness.daemon.stop()`）且没有再启动时返回 `disconnected` |
| `no_daemon`、`daemon_failed` | kit 或 CLI 找不到守护进程，或无法启动它，或正在运行的那个没有回答、没有及时退出 |
| `error` | 其他 |

类型可以加自己的代码。工具本身的失败以带 `error` 的普通结果返回，不是 JSON-RPC 错误。

## `RuntimeStatus`

`runtime.status` 的回答，也是 `open-artifacts runtime status --json` 打印的内容（[更新](../integrating/runtime.zh-CN.md#更新)）：

| 字段 | |
| --- | --- |
| `running` | 正在运行的 daemon 的版本，或 `null` |
| `selected`、`runtimes`、`missing` | 将会启动的运行时、这里的每个运行时（`source`：`own` \| `registered` \| `shared`，`dir?`、`version`、`protocols`、`harness?`、`types?`），以及登记过但文件夹已经不在的 |
| `policy`、`pin`、`registry` | 生效的更新策略和它由谁设置、用户锁定的版本范围或 `null`，以及注册表 |
| `check` | 上次检查的结果，或 `null`：`at`、`available`（最新的兼容版本，或 `null`）、`error?`、`attestation?`，以及关于 `available` 的几个可选项：`size`（在这里大约要下载多少字节）、`important`（`true`：谁都不该停在它之前）、`requires`（`{ desktop }`：能配合它的最旧的 Open Artifacts Desktop）。它保持原样直到下次检查，装好 `available` 之后也不变，所以要拿它和 `running` 比较 |
| `pending` | daemon 空闲后会切换到的更新版本，或 `null` |
| `download?` | 只在 daemon 下载更新时才有：`{ version, received, total }`，单位是字节。`total` 可能是 `null`，`received` 可能从 0 重新开始 |

不认识的字段请忽略；更早的 daemon 不会给出后来才有的字段。

## HTTP 轮询

给无法保持 WebSocket 的适配器用。每个路由都是 `POST`，带 `Authorization: Bearer <token>` 和 `X-Open-Artifacts-Harness: <name>`；请求体是 JSON。

| 路由 | 请求体 | 回答 |
| --- | --- | --- |
| `/api/open-artifacts.session.attach` | attach 的参数、`agentName?` | `{ key, inbox }` |
| `/api/open-artifacts.session.wait` | `session`、`workspace`、`timeoutMs?`（默认 25 秒，1 到 60 秒） | `{ messages }`，超时后为 `[]` |
| `/api/open-artifacts.session.status` | `session`、`workspace`、`status` | `{ ok }` |
| `/api/open-artifacts.session.detach` | `session`、`workspace` | `{ ok }` |
| `/api/open-artifacts.tools` | `workspace?`（查询参数） | `{ tools, instructions }`：`instructions` 是常驻说明，带那个工作区已安装的类型和模板 |
| `/api/open-artifacts.tools.call` | `name`、`arguments`、`caller?` | 工具的结果 |

每个会话同时只有一个 `session.wait`；新的会以 `[]` 结束旧的。20 秒没再出现的轮询适配器算断开，它的唤醒进收件箱。轮询适配器收不到事件，也收不到 `host.open`、`shell.event` 或 `wake.deliver`：它们的唤醒以 `session.wait` 消息的形式到达。

## 适配器用到的其他 HTTP 路由

| 路由 | |
| --- | --- |
| `GET /__open-artifacts/health` | daemon 在运行；`pid` 是它的进程，和 `daemon.json` 里的一样（0.42.0 及更早的 daemon 不带） |
| `GET /api/open-artifacts.harnesses` | 适配器、它们的 caps、会话（需令牌）。还有 `starters`，一个都没有时不带：daemon 此刻能自己用 profile 的 `start` 命令新开会话的应用（[profile](profile.zh-CN.md#start)），每项是 `{ id: "profile:<harness>", harness, title, models }`（`models`：它列出可选的模型）。应用有已连接的适配器并声明了 `caps.sessions.start`（轮询的不算）时不在其中：问的是它的适配器。接着是承载多个智能体的应用里、daemon 能通过这个应用的命令行启动的每个智能体：`{ id: "host:<host>:<agent>", harness: "<host>:<agent>", title: "<应用> · <智能体的名字>", models: true }`。`host` 是 `paseo` 或 `orca`。`paseo` 列出 Paseo 正在运行的 daemon 里已启用、可用的 provider（`paseo provider ls --json`）。`orca` 在 Orca 运行时列出 `orca agent installed --json` 给的智能体。应用列出的内容会保留一分钟；还没有保留的内容时，这个路由最多等 1.5 秒，晚到的智能体下次调用时才出现。daemon 会在 `PATH` 和应用的安装位置找 `paseo` 和 `orca`；`OPEN_ARTIFACTS_PASEO`、`OPEN_ARTIFACTS_ORCA` 可以指定别的路径，设成 `off` 就不列这个应用。再接着是能打开并填好消息、由用户在那里发送的应用：`{ id: "link:<harness>:<link>", harness, title, models: false, mode: "link" }`，profile 里的每个 `link`，这台电脑上有应用能打开的各一项（[profile](profile.zh-CN.md#link)）；从应用自己的文件里既没找到 Open Artifacts 插件也没找到 skill、又没有它的会话来过消息时，带 `pluginMissing: true`（仍然可以打开）；其他 `starters` 都会自己开始，不带 `mode`（写 `"auto"` 也是这个意思）。能自己新开会话的应用不列，从别的设备登录的页面也不列。有这些项时还带 `platform`，即 daemon 所在的系统（Node 的 `process.platform`）：浏览器在另一种系统上的页面（通过端口转发打开）不提供它们。还有 `recent`，一个都没有时不带：没有挂上、但 daemon 仍然能在里面开始一个回合的会话，每项是 `{ key, harness, harnessTitle?, agentName?, session, workspace, title?, seenAt, waiting?, running? }`（`agentName`：profile 里写的、应用对自己 Agent 的称呼，`starters` 里也有；`title`：应用报的标题，没报时按 profile 的 `sessionInfo` 从应用自己的记录里读；`waiting`：它空闲着，应用的 hook 正在等消息，所以来一条消息就会开始一个回合，不用运行应用的命令；`running`：它正在运行一个回合，并且最近 24 小时内用过作品，回合结束时应用的 hook 会取走消息）：最近 24 小时内有过动静（hook、工具调用），并且所属应用的 profile 有此刻能运行的 `nudge`（[profile](profile.zh-CN.md#nudge)），最近的在前，每个应用最多 5 个；带 `waiting` 或 `running` 的都会列出。用户可以把没有会话拥有的作品交给其中一个：`POST /api/open-artifacts.artifacts.assign` `{ id, session: key }`（这条路由也接受在线会话的 key）；会话既不是 `waiting` 也不是 `running` 时，daemon 先运行 nudge，消息内容是怎么接手这份作品，命令成功了才把这个会话设为所有者（否则回 502 `unavailable`，什么都不变）。作品已有所有者时会被拒绝（`conflict`），除非带了 `move: true`，这时作品转过去，原来那个会话里还在等的消息也跟着走 |
| `GET /api/open-artifacts.harnesses.models?adapter=<id>` | 适配器连接 `adapter`（`harnesses` 里的 `adapters[].id`）所属的应用新开的会话能用哪些模型：你的 `session.models` 回答，按[上文](#sessionmodels)整理后的 `{ models, default? }`。适配器没有同时声明 `caps.sessions.start` 和 `caps.sessions.models`、没连上或者没回答时，是 `{ models: [] }`。`adapter=profile:<harness>`（`starters[].id`）时：这个 profile 的 `start` 有 `modelsFrom` 时是运行中的应用列出的模型，否则是它的 `models`，每项是 `{ id, label }`，没有推理强度，也没有 `default`。`adapter=host:<host>:<agent>` 时，是这个应用给这个智能体列出的模型，保留一分钟。Paseo 用 `paseo provider models --json -- <provider>`，每个模型的 thinking 选项就是它的推理强度。Orca 用 `orca agent models --agent=<agent> --json`，每个模型带着自己的推理强度，Orca 标为默认的模型就是 `default`。启动时不接受模型的智能体，回答里没有模型。只能来自 Shell 或命令行（来自其他源是 `not_granted`，403）；不带 `adapter`，或者用 `POST`（405），是 `invalid_argument` |
| `POST /api/open-artifacts.artifacts.start` | 只能由用户发起，来自 Shell 或命令行（会话内部和其他源都不行）：`{ id, adapter, text?, model?, effort? }` 让适配器连接 `adapter`（`harnesses` 里的 `adapters[].id`，要有 `caps.sessions.start`）所属的应用为没有会话拥有的作品 `id` 新开一个会话。`text` 是第一条消息（去掉首尾空白，按 UTF-8 最多 8,000 个字节）；除非文本里已经写了作品的链接，后面会接上接手提示；不传 `text` 时整条消息就是接手提示。`model` 和 `effort` 是用户从 `harnesses.models` 里选的（各自去掉首尾空白，最多 200 个字符），原样交给 `session.start`；只有 `effort` 没有 `model`，或者适配器没有声明 `caps.sessions.models` 却带了 `model`，是 `invalid_argument`。回答 `{ artifact, started: true, session? }`；没有能开会话的这个适配器时是 `not_found`，作品已有所有者时是 `conflict`，除非带了 `move: true`：用户为一份已有会话拥有的作品选了新会话，作品就离开原来的会话（`artifacts.assign` 的 `move` 也是这个意思）。应用没开成时是 `unavailable`（502），应用没回答时是 `timeout`（504）。`adapter` 也可以是 `starters[].id`（`profile:<harness>`）：这时 daemon 自己运行这个 profile 的 `start` 命令，命令打印了会话 id 的话，它就是 `session`。这种情况下带 `effort` 是 `invalid_argument`（这个应用只接受模型，不接受推理强度），`model` 不在 profile 列出的模型里也是；profile 没有 `start` 时是 `not_found`；应用没在运行或找不到它的程序时是 `unavailable`（502，解决办法：打开应用再试一次），命令失败或运行超过 30 秒时也是。`adapter` 还可以是 `host:<host>:<agent>`：daemon 让这个应用启动这个智能体，第一条消息是用户写的文字加接手提示。工作目录是作品所属项目的文件夹，没有项目时用作品自己的文件夹。Paseo 运行 `paseo run --no-wait --json --provider=<agent> [--model=<model>] [--thinking=<effort>] --cwd=<文件夹> --title=<标题> -- <文字>`。Orca 在这个文件夹里运行 `orca agent launch --agent=<agent> [--model=<model>] [--effort=<effort>] --prompt=<文字> --json`；文件夹还不在任何 Orca 工作区里时，先运行 `orca repo add --path=<文件夹> --kind=folder` 把它加进去。两个应用都不告诉 daemon 新会话的 id，所以回答里没有 `session`，新会话自己接手作品。应用此刻没有列出这个智能体时是 `not_found`。`model` 或 `effort` 不在这个智能体的列表里（daemon 已经拿到列表时才检查），或者以 `-` 开头，是 `invalid_argument`。应用没在运行或命令失败时是 `unavailable`（502）。`adapter` 也可以是 `link:<harness>:<link>`：daemon 打开这个应用并填好一条消息，由用户在那里发送。消息先是一行 `Open Artifacts · <类型或模板> · <标题>`，再是 `text`，最后是接手提示。回答 `{ artifact, started: false, opened: true }`：什么都没有转手，作品的所有者不变，没有的仍然没有，开始表单的请求继续等着接手的会话。作品的记录里会写上打开了哪个应用，`handedTo: { id, title, at }`，直到有会话拥有它。带 `move: true` 时还可以带 `release: true`：应用一打开，或者开了会话却没说是哪一个，作品就离开原来的所有者。用户是在发送一条评论时选的它，这条评论就等着接手作品的会话，不再唤醒原来那个。这时 `handedTo` 还有 `from`，即作品离开的那个会话的 key（它下一次写作品不会把作品拿回去，它自己调 `adopt` 才会）；应用自己开了会话时还有 `started: true`。什么都没打开、也没开成时，所有者不变。这台电脑上此刻没有应用能打开这个链接，或者页面在别的设备上，是 `not_found`；带了 `model` 或 `effort` 是 `invalid_argument`；消息比应用能接受的长是 `too_large`（413）；应用打不开是 `unavailable`（502） |
| `GET /api/open-artifacts.embed` | 已声明宿主的源（`hosts`）和 `embed.origins` |

## 库文件夹

人在作品库页面里把作品库整理成文件夹（[指南](../library.zh-CN.md)）。库文件夹不是磁盘上的文件夹：作品的文件还在原来的地方（`ArtifactView.root`），文件夹记在 Open Artifacts 主目录的 `folders.json` 里，每个作品自己的记录写着它放在哪个文件夹。下面这些路由是 Library API 的，和上面的路由一样，带 `Authorization: Bearer <token>`（来自 `daemon.json`）调用。`GET /api/open-artifacts.folders` 是 `GET`；其余都是带 JSON 请求体的 `POST`（对它们发 `GET` 会被 405 `invalid_argument` 拒绝）。文件夹 id 是 `fld_` 加 10 到 40 个小写字母和数字。

| 路由 | 请求体 | 回答 |
| --- | --- | --- |
| `GET /api/open-artifacts.folders` | | `{ folders, limits }`：每个文件夹的 `FolderView`，以及上限 `{ depth: 8, folders: 1000, children: 1000, name: 200 }` |
| `POST /api/open-artifacts.folders.create` | `{ name, parentId?, description?, source?, follow?, artifacts? }`（`parentId` 不写或为 `null`：最上层） | 201 `{ folder }` |
| `POST /api/open-artifacts.folders.update` | `{ id, name?, pinned?, description?, home?, follow?, designSystem?, etag? }` | `{ folder }`；检查后名称没变就什么都不改 |
| `POST /api/open-artifacts.folders.delete` | `{ id, etag?, contents? }` | `{ moved: { artifacts, folders } }`：上移了多少 |
| `POST /api/open-artifacts.folders.move` | `{ kind: "artifact" \| "folder", id, to, from?, confirm?, publish? }`（`to`：文件夹 id，或 `null` 表示最上层） | `{ kind, id, folderId, folder? }`：它现在在哪，移动的文件夹则带上它现在的样子 |
| `GET /api/open-artifacts.folders.suggestions?id=` | | `{ id, suggestions }`：文件夹来源里不在任何文件夹的作品，新的在前，每项 `{ id, title, type, updatedAt, source }` |
| `POST /api/open-artifacts.folders.suggestions.dismiss` | `{ id, artifacts }` | `{ id, suggestions }`：跳过的不再推荐 |
| `GET /api/open-artifacts.design-systems.default` | | `{ you }`：本人设为自己默认的设计系统（id，或 `null`） |
| `POST /api/open-artifacts.design-systems.default` | `{ id, level: "you", on }` | `{ you }`；`on: false` 只在正是这一个时才清掉。带 `X-Open-Artifacts-Agent` 的调用方被拒绝（`403 not_granted`）；不是设计系统的答 `design_system_invalid` |

`FolderView` 是 `{ id, name, parentId, path, createdAt, updatedAt, pinned, etag, shared, can, description?, home, source?, follow, suggested?, shares?, sharedBy?, ended?, designSystem? }`。`parentId` 在最上层时是 `null`。`path` 是它所在的各级文件夹，从上到下，每项 `{ id, name }`。`etag` 是字符串，文件夹每次写入都会变；在 `folders.update` 和 `folders.delete` 里原样作为 `etag` 传回，就能拒绝覆盖你没看到的改动。`can` 列出能对它做什么：`add_artifact`、`add_child`、`delete`、`delete_keeps`、`move`、`rename`，分享打开且有站点接收文件夹时还有 `share`。在这台电脑上：

- `description` 是最多 2,000 个字符的纯文本（否则 `folder_description_invalid`）；空的就清掉。
- `home` 是直接放在文件夹里的一个作品，或 `null`（其他的答 `folder_home_invalid`）。
- `folders.update` 的 `designSystem` 是放在这个文件夹或其上层文件夹里的一个设计系统（id 或 URL），或 `null` 表示不选（其他的答 `design_system_invalid`）。视图里的 `designSystem` 是 `{ id, title, from }`，即文件夹里新的设计和幻灯片要用的那个：它自己选的，否则是上层最近的文件夹选的（`from` 是选它的文件夹）。进了回收站或被移出那个文件夹链的会被跳过。作品是本人自己的默认时，它的视图带 `designDefault: { you: true }`（`design-systems.default`，存在 Open Artifacts 文件夹的 `design-systems.json` 里）。
- `source` 是 `{ kind: "project", project }`（磁盘上的一个文件夹）或 `{ kind: "session", harness, session }`。它里面不在任何文件夹的作品是 `suggested`（个数；`folders.suggestions` 列出它们）。`folders.create` 带 `source` 而不带 `artifacts` 时，会把来源里还不在任何文件夹的作品放进来；`artifacts`（id 或 URL）放进新文件夹，有一个不存在就什么都不建（`not_found`）。
- `follow` 是 `suggest`（默认）、`auto`（来源通过 `Artifact` 工具新建、又不在任何文件夹的作品，放进用 `auto` 跟随它来源的最早的文件夹，记一行 `audit:`）或 `off`。带 `X-Open-Artifacts-Agent` 的调用方设 `auto` 需要 `agentAccess: "full"`。
- 文件夹自己或它上层文件夹的某个分享包含它时，`shared` 为 true。`shares`（按站点）是文件夹自己的分享：`{ id, url, endpoint, sync, auto, allow_copy, updated_at, members, folders?, excluded?, behind?, behindBy?, unsent? }`。`sharedBy` 列出每个站点上它上层最近的分享，`{ site, id, name }`。`ended`（按站点）说明没经这台电脑停止就结束了的分享（`revoked`、`removed`、`gone`）。

#### 分享文件夹

这些路由把这台电脑作品库里的文件夹连同里面的一切分享到站点（`packages/daemon/src/folder-shares.ts`）。它们和 `shares.*` 一样把关：只接受命令行和 daemon 自己的页面（其他来源答 `403 not_granted`），带 `X-Open-Artifacts-Agent` 的调用方写入时需要[允许分享或完整访问](../settings.zh-CN.md#agent-权限)。每次改动记一行 `audit:`。

| 路由 | 请求体 | 回答 |
| --- | --- | --- |
| `GET folders.share.facts?id=&site=[&sync=]` | | `FolderShareFacts`：方式（`sync`）、沿用的（`reused`）、要上传的（`uploads`）或要发布的（`publishes`）、子文件夹、跳过的（`skipped`）、占用的分享名额、`can_share` 和 `refusal` |
| `GET folders.share.status?id=[&fresh=1]` | | `FolderShareStatus`：`{ folder, progress, live? }`；`fresh=1` 会从各个站点重新读它的分享 |
| `POST folders.share` | `{ id, site?, sync?, allow_copy?, auto?, update?, access?, role? }` | 发送完成后答 `FolderShareStatus` |
| `POST folders.share.settings` | `{ id, site, auto?, allow_copy?, sharing? }` | `FolderShareStatus`；`sharing` 是实时站点上的访问权限、成员和链接 |
| `POST folders.share.stop` | `{ id, site }` | `FolderShareStatus` |
| `POST folders.share.exclude` | `{ id, site, exclude?, include? }` | `FolderShareStatus`；排除的东西随下一次发送生效 |

发到分享服务时，文件夹以快照方式发送：还没在那里的作品用 `visibility: "folder"`（通过文件夹分享，用它自己的链接也能打开）上传，然后发送结构（`POST /folders` 或 `PUT /folders/<id>/items`；见[分享服务](share-service.zh-CN.md#共享文件夹)）。发到实时站点时，以 `link.folders` 发送（以文件夹 id 为键的 `LinkFolderPut`），里面还没在那里实时发布的作品先发布；`remove` 列出之前发送时放进去、现在已不在文件夹里的作品，站点把它们移到这个人在那里的作品库最上层。两种都不接收的站点答 `folders_unsupported`（400）。发送进度通过作品库事件流以 `{ type: "folders/progress", id, site, progress }` 发出。

分享的 `auto` 打开时，人做的改动（名字、简介、主页、移进移出的作品、新版本）大约 30 秒后自动发送；除了 `follow: auto` 的来源自动归档的作品和人带 `publish: true` 移进来的作品，不会上传新东西。agent 做的改动从不发送。放进回收站的作品立刻离开所有分享，`artifacts.restore` 把它放回每一个。

#### 共享文件夹的移动和删除

让一项加入或离开共享文件夹（`folderMoveShares`）的 `folders.move` 会被 409 `move_preview_required` 拒绝，并在 `code`、`message` 旁带上 `preview`（`FolderMovePreview`：`gains`、`loses`、`from`、`to`、`sites`（离开的站点带 `leaves`）和 `digest`），直到请求把预览的 `digest` 当作 `confirm` 带上；`confirm` 不再是预览的 `digest` 时答 `move_preview_stale`，带现在的预览。这样的移动从其他来源发起会被拒绝。确认后，离开分享的东西立刻从站点撤下；加入分享的东西带 `publish: true` 时立刻发送（作品库页面的“移动并分享”和命令行总是这样发），否则等着、不发送。带 `X-Open-Artifacts-Agent` 的调用方的移动不预览，也什么都不发送。`folders.delete` 删除已共享、或里面有已共享文件夹的文件夹，会被 409 `folder_shared` 拒绝。

- 名称会去掉首尾空白；不能为空，不能含控制字符、不可见字符或换行分隔符（粘贴时常带进来的那些），不能超过 200 个码点。两个文件夹可以同名。
- `folders.delete` 不带 `contents` 时只能删空文件夹（否则 `folder_not_empty`）。带 `contents: "up"` 时，里面的文件夹和作品先移到它的父文件夹（或最上层）。它从不删除任何作品。
- `folders.move` 带 `from` 时，如果这一项现在不在那个文件夹里（`null` 表示最上层），就被拒绝（`moved_elsewhere`）。把东西移到它已经在的地方算完成，不是错误。文件夹不能移进它自己，也不能移进它里面的文件夹。
- `ArtifactView.folderId`（`artifacts`、`artifact` 和上面这些路由的回答里都有）是作品放在哪个文件夹，或 `null`；文件夹已经不存在时读作 `null`。`artifacts.create` 接受 `folderId`，把新作品放进那里；没有这个文件夹就是 `not_found`，什么都不创建。复制出来的副本放在原作品所在的文件夹。把作品归到文件夹不会移动它的任何文件。

拒绝时返回通常的错误体 `{ code, message }`：

| `code` | HTTP | 何时 |
| --- | --- | --- |
| `folder_name_invalid` | 400 | 名称为空、含不允许的字符，或太长 |
| `not_found` | 404 | 文件夹、作品、目标或父文件夹不存在 |
| `folder_limit` | 409 | 作品库已经有 1,000 个文件夹 |
| `folder_full` | 409 | 目标（或父文件夹）里已经有 1,000 个文件夹 |
| `folder_depth_limit` | 409 | 这个文件夹连同里面的内容会超过 8 层 |
| `folder_cycle` | 409 | 文件夹被移进它自己或它里面的文件夹 |
| `folder_closed` | 409 | 目标不接受它（它的 `can` 里没有 `add_artifact` 或 `add_child`） |
| `folder_not_empty` | 409 | `folders.delete` 删一个有内容的文件夹，又没带 `contents: "up"` |
| `folder_stale` | 409 | 传的 `etag` 已不是文件夹现在的 |
| `moved_elsewhere` | 409 | 传的 `from` 不是这一项现在所在的位置 |
| `folder_description_invalid` | 400 | 简介超过 2,000 个字符或不是文本 |
| `folder_home_invalid` | 400 | 主页不是直接放在文件夹里的作品 |
| `folder_shared` | 409 | `folders.delete` 删除已共享、或里面有已共享文件夹的文件夹 |
| `move_preview_required`、`move_preview_stale` | 409 | 移进或移出共享文件夹而未确认（带 `preview`） |
| `folders_unsupported` | 400 | `folders.share` 到不接收文件夹的站点 |

`folders/changed`（[事件](#事件)）表示文件夹变了（记录、推荐或分享），请重新读一遍 `folders`。

### 在站点上

站点（`packages/host`，[它的 README](../../packages/host/README.md#library-folders)）的 Library API 用同样的路由名，面向登录的人回答，用会话 cookie 代替 daemon 的令牌，并在同样的形状里多了一些东西。这台电脑的 daemon 从不发送也不要求这些。

- `FolderView` 还有 `role`（`owner`、`editor`、`commenter` 或 `viewer`：这个人自己的文件夹和站点管理员是 `owner`；其他人取文件夹本身或它所在文件夹的分享、
  已打开的链接所给的最高角色），以及在别人的树里的文件夹上有 `owner`（`{ id, name }`）。文件夹自己被分享（有分享，或一般访问权限是 `link` 且有开着的链接）时，
  `shared` 为 true。`can` 跟着角色走：`owner` 有 `add_artifact`、`add_child`、`delete`、`delete_keeps`、`move`、`rename` 和 `share` 全部；`editor` 有 `add_artifact` 和 `add_child`；其余没有。
  文件夹的 `path` 到这个人能看到的最上一层为止。置顶是每个人自己的，不管什么角色。
- `ArtifactView.role` 包含作品所在文件夹给的角色；`ArtifactView.folderId` 只在这个人对那个文件夹有角色时才是它，否则是 `null`（单独分享给他的作品在他的最上层）。
- `folders.move` 接受 `confirm`。会改变谁能打开的移动（它加入或离开共享文件夹）会被 409 `move_preview_required` 拒绝，直到请求把预览的 `digest` 当作 `confirm` 带上；
  错误体里，预览在顶层，和 `code`、`message` 并列：`{ code, message, preview: { gains: { people, link }, loses: { people, link }, from, to, digest } }`。
  `gains` 和 `loses` 数的是人数（一个人、一个地址、一个域名或一个群组各算一个），并说明是否有开着的链接通过它要加入或离开的文件夹到达它；`from` 和 `to` 是它现在所在文件夹和要去的文件夹的名字（`null`：最上层）；
  这些里任何一项变了，`digest` 就变。`confirm` 不再是现在预览的 `digest` 时，答 409 `move_preview_stale`，带新的 `preview`。不改变任何人访问权限的移动不需要 `confirm`。
  只有作品的所有者能移动作品（否则 403 `not_granted`），目标文件夹的 `can` 要有 `add_artifact`；文件夹只能在它所有者的树里移动（否则 `folder_closed`）。
- `GET folder.share?id=` 和 `POST folder.share` 读取和修改文件夹的分享。`POST` 的请求体是 `{ id, access?, members?, links?, reset? }`：`access` 是 `restricted` 或 `link`；
  `members` 把成员 id（和作品的 `artifact.share` 一样：`user:<id>`、`email:<地址>`、`domain:<域名>`、`group:<提供方>:<名称>`）对应到 `editor`、`commenter`、`viewer` 或 `null`（移除）；
  `links` 把角色对应到开或关；`reset` 列出要换新地址的链接角色。整个请求先检查完才应用，并返回新的视图。视图是 `{ id, name, links, cloud, inherited }`：
  `links` 和 `cloud` 同作品的 `ShareView`（`cloud` 有 `url`（文件夹的页面，`/f/<id>`）、`access`、`owner`、`members` 和 `canManage`，没有 `settings`），
  `inherited` 是上层的共享文件夹，最近的在前，只列读者有角色的，每项 `{ id, name, access, members }`；站点关掉了某类人（`OA_SHARE_PEOPLE`）时还有
  `people`，即文件夹能按名字分享给的那几类人，读法同 `ShellCloud.people`（没有这个字段：所有类别都可以；其他类别的成员不给任何权限，显示为没有访问权限）。
  只有文件夹的所有者或以个人身份登录的站点管理员能改（否则 403 `not_granted`，添加站点已关掉的那类成员也是这样）；
  `guests`、`settings` 和 `lan` 会被 400 拒绝（`invalid_argument`、`unsupported`）。
- 对文件夹没有角色的人，每个文件夹路由都答 404 `not_found`。`folders/changed` 只发给登录的人的事件流。
