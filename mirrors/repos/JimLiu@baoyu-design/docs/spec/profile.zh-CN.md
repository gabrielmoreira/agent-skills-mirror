# Harness profile 参考

[English](profile.md)

harness profile 是 daemon 在适配器开口之前（以及之外）对一个 Agent 应用的了解：它的 Agent 怎么调用工具、唤醒怎么到达它、它的 hook、它的规则。本页列出每个字段、谁可以设置它，以及随附的 profile。类型是 `packages/protocol/src/harness.ts` 里的 `HarnessProfile`。

## profile 从哪里来

| 顺序 | 来源 | 文件 | `source` |
| --- | --- | --- | --- |
| 1 | 人自己的，`open-artifacts harness add <profile.json>` | `<home>/harnesses/<name>.json` | `user`（或没有） |
| 2 | 你的适配器在 `hello` 里报告的（`profile`） | 同一个文件 | `adapter` |
| 3 | 随 Open Artifacts 发布的 | `packages/daemon/harnesses/<name>.json`（用 `$OPEN_ARTIFACTS_HARNESS_PROFILES` 换目录） | `shipped` |
| 4 | 以上都没有 | — | 默认值：`level: "L1"`、`entry: "mcp"`、`wake: ["inbox"]`、`agentName: "Agent"` |

- 人自己的文件**替换**随附的 profile（叠在默认值之上）。适配器的报告绝不覆盖它。
- 适配器的报告叠在随附的 profile 之上。适配器不能设置的字段、或形状不对的字段会被丢弃。
- `open-artifacts harness list [--json]` 显示每个 harness 生效的 profile 及其来源。
- `open-artifacts harness remove <name>` 删除 `<home>/harnesses/` 里的文件；随附的 profile 重新生效。随附的 profile 永远不会被删除。
- Agent 会话执行 `harness add` 和 `harness remove` 需要 `agentAccess: "full"`。只有用户能设置
  [Agent 权限](../settings.zh-CN.md#agent-权限)，harness profile 和项目不能授予这些权限。

## 字段

| 字段 | 类型 | 适配器可设置 | 含义 |
| --- | --- | --- | --- |
| `name` | string | 否（就是 `hello.harness`） | harness 名 |
| `title` | string | 是 | 给人看的名字：Shell 的提问面板、打开会话的按钮和菜单、首页的所有者标记都用它（没有时原样显示 harness 名字） |
| `agentName` | string | 是 | harness 怎么称呼它的 Agent |
| `level` | `L1` \| `L2` \| `L3` | 是 | 简称：只有 MCP（或只有命令行）、MCP 加 hook、完整适配器 |
| `entry` | `harness-api` \| `mcp` \| `mod` \| `cli` | 是 | harness 怎么连到 daemon：通过 Harness API 的适配器、MCP 服务器、应用的 mod，或者它的 Agent 运行的命令行（`cli`：skill 里的启动器去运行 `open-artifacts`，给插件里只能带 skill 的应用用） |
| `plugin` | string | 是 | harness 插件的包 |
| `mcp` | `{ command, args }` | **否** | 怎么启动 MCP 桥 |
| `cli` | string，一行，最多 300 个字符 | **否** | harness 的 Agent 运行的命令行，用于它不是这台电脑上的启动器时（见[下文](#cli)） |
| `sessionEnv` | string | 是 | 工具进程里存放会话 id 的环境变量 |
| `skillsDir` | 路径 | **否** | harness 在哪里找 skill |
| `wake` | `("live" \| "inbox")[]` | 是 | 唤醒路径，按顺序 |
| `wakesIdle` | boolean | 是 | `false`：没有任何办法在空闲会话里开启回合；消息等人的下一个回合。省略时，有 `hookDialect`、没有 `nudge`、`wake` 里没有 `live` 的应用逐个会话判断：会话自己的 hook 或 monitor 在听，才算叫得醒（[唤醒](../integrating/wake.zh-CN.md)） |
| `open` | `"browser"` | 是 | 没有适配器显示时页面去哪里；省略：由 Agent 给出链接。人打开了“agent 做的作品在这个 App 里打开”（`settings.json` 的 `openInDesktop`）时，浏览器这一步先交给 Open Artifacts Desktop。浏览器打不开（没有屏幕，比如在服务器上，或者设了 `OPEN_ARTIFACTS_BROWSER=orca`）而这里有 Orca 的命令行时，在包含会话文件夹的 Orca 工作区里开一个标签页（`opened_in: "orca"`） |
| `markers` | string[] | 是 | harness 在其 Agent 的命令里设置的环境变量（设置了它们的地方，仅限本人的命令会被拒绝） |
| `hookDialect` | 名字或映射 | 是 | hook 格式（[见下文](#hook-方言)） |
| `nudge` | `{ command, args, env?, envFile? }` | **否** | 在空闲会话里开启回合的命令 |
| `start` | `{ command, args, env?, envFile?, session?, models?, modelsFrom? }` | **否** | 为没有会话拥有的作品新开一个应用会话的命令（[见下文](#start)） |
| `link` | `HarnessLink[]` | **否** | 应用自己的链接：打开它，新建一个第一条消息已经填好的对话，由用户发送（[见下文](#link)） |
| `generate` | `{ command, args, input, output, isolation, models?, efforts?, listModels?, knownModels?, env?, images? }` | **否** | 为页面的模型调用写文字的命令行（[见下文](#generate)） |
| `sessionWorkspace` | `"codex-rollout"` | **否** | 没有人告知时怎么找到会话的目录 |
| `sessionInfo` | `"antigravity"` \| `"codex"` \| `"claude-code"` | **否** | 怎么读出人认得这个会话的信息：它在应用里的标题、模型和推理强度，从这台电脑上那个应用自己的记录里读。会话处理这个作品时，Shell 顶栏、Ask 面板和页面的评论线程会显示它们，只给这台电脑上的所有者看 |
| `caps` | `AdapterCaps` | 是 | harness 在每个维度上做到哪一步（[Harness API](harness-api.zh-CN.md#adaptercaps)） |
| `agentMedia` | `("speech" \| "transcript" \| "image" \| "music" \| "sfx" \| "video")[]` | 是 | 应用的 Agent 用应用自带的工具做的媒体种类（[下文](#agentmedia)）；只影响文字，不给任何权限 |
| `policy` | `{ offer?, reuse?, artifacts?, roles?, confirm? }` | 是 | 以数据表示的规则（[见下文](#policy)） |
| `rules` | string，最多 4000 个字符 | 是 | 以文本表示的规则：会放在 MCP `initialize` 指令、`skill.get`、`quickstart`、`publish` 和 `adopt` 的最前面，优先于随后的指令；不改变任何权限 |
| `leanTools` | boolean | 是 | 应用每次请求都把所有工具完整发给模型、不按需查找，并且会把 schema 没声明的参数传过来：它的会话拿到[精简工具](../../plugins/README.md#when-a-session-gets-the-tools)，只声明常用参数，其余放在 `args` 里。只影响文字，不给任何权限 |
| `commands` | string[] | 是 | harness 的命令名，例如 `["artifact"]` |
| `toolNames` | `{ Artifact?, ArtifactData?, ArtifactComments? }` | 是 | harness 给工具起的名字 |
| `source` | `shipped` \| `adapter` \| `user` | 否 | profile 的来源 |

适配器不能设置的，是会让 daemon 运行命令（`mcp`、`nudge`、`start`、`generate`）、打开应用（`link`）、写入某处（`skillsDir`）或读取文件（`sessionWorkspace`、`sessionInfo`）的字段，以及 Agent 会当作命令运行的那个字段（`cli`）。它们只来自随附的文件或人自己的文件。

### `cli`

为某个 harness 渲染的 skill（`skill install --harness <name>`、`skill.get`）和 `quickstart` 给出的步骤，都会写明要运行的命令行：
`node <skill>/scripts/open-artifacts.mjs`，也就是这台电脑上的一个文件。如果 Agent 在别处工作，就用 `cli` 写明改给哪条命令行。其中的
`${version}` 是这个运行时的版本：

```json
"cli": "npx -y @openartifactsai/cli@${version} --harness my-agent --session-env MY_CHAT_ID"
```

写在命令前面的 `--harness <name>` 和 `--session-env <VAR>` 指明应用和存放会话 ID 的变量，对整条命令有效。它们用于 Agent 的 shell
里没有自己专用变量的应用。这样写明应用的命令算那个应用的 Agent 的命令：只有人能做的事会被拒绝，和设了该应用的 `markers` 时一样。

### `policy`

| 字段 | 取值 | 含义 |
| --- | --- | --- |
| `offer` | `asked`（默认）、`allowed` | 只在被要求时创建作品，或对人允许的类型主动提出 |
| `reuse` | `workspace`（默认）、`session`、`none` | `quickstart` 在多大范围内找可复用的已有作品 |
| `artifacts` | `home`、`workspace` | 调用没有指定文件夹、人和项目也都没选时，会话的新作品放在哪：人的 Open Artifacts 文件夹下（`~/OpenArtifacts/<项目>/<slug>`），或会话的工作区里（`<workspace>/artifacts/<slug>`；这个文件夹是 daemon 在 Git 检出目录里新建的时候，会带一个 `.gitignore`）。不写：`home`。你的应用不让 Agent 往工作文件夹之外写时，写 `workspace`（[设置](../settings.zh-CN.md)） 此项只决定本机文件的位置。[站点默认文件夹](../library.zh-CN.md#在站点上的文件夹)单独设置。 |
| `roles` | `{ <role>: { create?, modify?, remove?, reply? } }` | 每种角色的会话可以做什么（[Agent 工具](../integrating/tools.zh-CN.md#会话权限)） |
| `confirm` | `ActionKind[]` | 每次都要人批准的操作类别；skill 会告诉 Agent |

### `nudge`

```json
{
  "nudge": {
    "command": ["${env:OPEN_ARTIFACTS_CODEX_BIN}", "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex", "codex"],
    "args": ["queue", "--thread", "${session}", "--message", "${text}"]
  }
}
```

`command` 是一个程序，或按顺序尝试的一组程序（路径、`~/…`、`PATH` 上的名字，或 `${env:NAME}`；列表里的列表是一个程序加上排在前面的参数）。`args` 里的 `${session}` 和 `${text}` 各自成为一个参数。不使用 shell。`env` 增加变量（`${file.<field>}` 读 `envFile`，`${env:NAME}` 读 daemon 自己的环境）。`envFile` 是 `{ dir, pattern, pid? }`：运行中的应用写的一个 JSON 文件；没有进程存活的文件时，什么都不运行。在 Windows 上只运行 `.exe`。

有了 nudge，人还可以把没有会话拥有的作品交给这个应用里没有挂上的会话：nudge 此刻能运行时，daemon 最近 24 小时内有过动静的会话会列在 Ask 面板的「最近的会话」下（`GET harnesses` 的 `recent`，见 [Harness API](harness-api.zh-CN.md#适配器用到的其他-http-路由)）。这时 nudge 的 `${text}` 是怎么接手这份作品，命令成功后这个会话成为所有者。

这里和 `start` 里，`command` 与 `envFile.dir` 中的 `~/` 指人的主目录；设了 `$OPEN_ARTIFACTS_APP_HOME` 时指它（测试把它设成一个空文件夹，所以测试找不到把文件放在那里的应用，比如正在运行的 Antigravity）。

### `start`

没有适配器的应用怎么为没有会话拥有的作品新开一个会话：人在作品页面里选了这个应用的“新会话”，daemon 就运行应用自己的命令行（`artifacts.start`，`adapter` 为 `"profile:<name>"`，见 [Harness API](harness-api.zh-CN.md#适配器用到的其他-http-路由)）。应用有已连接的适配器并声明了 `caps.sessions.start` 时，改用 `session.start` 去问适配器。

```json
{
  "start": {
    "command": ["${env:OPEN_ARTIFACTS_ANTIGRAVITY_AGENTAPI}", "~/.gemini/antigravity/bin/agentapi",
                ["~/AppData/Local/Programs/antigravity/resources/bin/language_server.exe", "agentapi"],
                ["/Applications/Antigravity.app/Contents/Resources/bin/language_server", "agentapi"],
                ["C:/Program Files/antigravity/resources/bin/language_server.exe", "agentapi"]],
    "args": ["new-conversation", ["--model=${model}"], ["--title=${title}"], "--", "${text}"],
    "envFile": { "dir": "~/.gemini/antigravity/daemon", "pattern": "^hub_\\d+\\.json$", "pid": "pid" },
    "env": { "ANTIGRAVITY_LS_ADDRESS": "127.0.0.1:${file.httpPort}", "ANTIGRAVITY_CSRF_TOKEN": "${file.csrfToken}" },
    "session": "response.newConversation.conversationId",
    "modelsFrom": {
      "url": "http://127.0.0.1:${file.httpPort}/exa.language_server_pb.LanguageServerService/GetAvailableModels",
      "headers": { "Connect-Protocol-Version": "1", "x-codeium-csrf-token": "${file.csrfToken}" },
      "ids": "response.agentModelSorts.*.groups.*.modelIds.*",
      "label": "response.models.${id}.displayName"
    },
    "models": [{ "id": "flash_lite", "label": "Flash Lite" }, { "id": "flash", "label": "Flash" }, { "id": "pro", "label": "Pro" }]
  }
}
```

| 键 | 含义 |
| --- | --- |
| `command`、`env`、`envFile` | 同 nudge |
| `args` | 参数（最多 64 个）。其中恰好有一个是单独的 `${text}`，不在任何组里：新会话的第一条消息（先是人写的内容，再是接手提示），作为一个参数传入。列表里的列表是一个可选组（最多 8 个参数）：`${model}`（人从 `models` 或 `modelsFrom` 里选的 id）和 `${title}`（作品的标题，压成一行，最多 200 个字符）只能出现在组里。组里提到的值缺了，或者某个值会让组里的一个参数以 `-` 开头（命令可能把它当成选项），整个组就省略 |
| `session` | 新会话的 id 在命令打印到标准输出的 JSON 里的位置：用 `.` 连接的字段名，最多 8 级。找到了，这个会话立刻成为作品的所有者（它的文件夹要等会话自己连到 daemon 时才知道）。不写或没找到，作品暂时没有所有者，等新会话按第一条消息说的接手（adopt） |
| `models` | `[{ id, label }]`，最多 32 个，id 不能重复：供人挑选的模型。id 要匹配 `^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,199}$`。有 `models`（或 `modelsFrom`）就要有 `${model}` 组，有 `${model}` 组就要有 `models` 或 `modelsFrom`。选择器一开始停在「默认模型」上，这一项不传 `${model}`，由应用自己决定。不写：没有选择器，会话用应用的默认模型。有 `modelsFrom` 时，只在运行中的应用没列出自己的模型时才显示它 |
| `modelsFrom` | `{ url, headers?, body?, ids, label? }`：运行中的应用在哪里列出它此刻提供的模型，显示出来代替 `models`。选择器要这个应用的模型时，daemon 带着 `headers`（最多 16 个；没给 `content-type` 时用 `application/json`）把 `body`（一个 JSON 对象，默认 `{}`）`POST` 到 `url`，回答保留一分钟（`PROFILE_MODELS_TTL_MS`）。`url` 必须是 `127.0.0.1`、`localhost` 或 `[::1]` 上的 `http:` 或 `https:`，填好之后还会再查一次；它和各个 header 的值里只能写 `${file.<field>}`，也就是 `envFile` 的字段，所以这时 `modelsFrom` 需要 `envFile`。`ids` 是模型 id 在 JSON 回答里的位置：用 `.` 连接的字段名，最多 12 级，`*` 表示列表的每一项（或对象的每个值）；不匹配 `models` 那个模式的 id 跳过，同一个 id 只算一次，最多 100 个（`PROFILE_MODELS_FROM_MAX`）。`label` 是模型显示名的位置，写法同 `ids`，其中字段 `${id}` 代表这个模型的 id；那里没有时就用 id 本身。应用 5 秒内没回答（`PROFILE_MODELS_TIMEOUT_MS`）、回答出错或者一个模型都没列出时，用 `models`，daemon 的日志里会写原因 |

命令不经过 shell 运行，最多运行 30 秒（`PROFILE_START_TIMEOUT_MS`）；在 Windows 上只运行 `.exe`。只有命令此刻能运行时才会提供这个应用：找得到它的程序，并且在有 `env` 要读的 `envFile` 时应用正在运行（有进程存活的文件）。这里没有推理强度可选：对这样的应用，`artifacts.start` 会拒绝 `effort`，也拒绝 `models` 和运行中应用的 `modelsFrom` 列表里都没有的 `model`。

和 `nudge` 一样，`start` 只从随附的 profile 或人自己的文件（`harness add`）读取；适配器在 `hello` 里报告的 profile 带的 `start` 会被丢弃，绝不运行。

随附的：`antigravity`，就是上面的例子（`agentapi new-conversation [--model=<id>] [--title=<title>] -- <text>`，通过应用的 hub 文件指向正在运行的应用）。在 Windows 上 `agentapi` 是一个 `.bat`，因此从不运行；运行的是应用自己的 `language_server.exe`，第一个参数是 `agentapi`。它提供 Antigravity 自己的模型选择器里列出的那些模型（比如 Gemini 4 Neon、Carbon、Hydrogen 的各档思考强度），顺序也一样，是向应用的语言服务问来的（`GetAvailableModels` 的 `agentModelSorts`）；问不到时，提供 Antigravity 自己的几档：Flash Lite、Flash 和 Pro。命令打印的对话 id 成为所有者，之后这个对话的 hook 像其他对话一样向 daemon 登记它。在 macOS 上对 Antigravity 2.37.0、在 Windows 11 上对 2.43.1 手动验证过；Linux 上没有验证。

### `link`

从外面启动不了的应用，用户怎么把作品交给它：daemon 打开应用自己的链接，应用里出现一个新对话，第一条消息已经填好，由用户在那里发送（`artifacts.start`，`adapter` 为 `"link:<name>:<id>"`，见 [Harness API](harness-api.zh-CN.md#适配器用到的其他-http-路由)）。链接本身什么都不发送；新对话接手之前，作品的所有者不变，没有所有者的仍然没有。如果用户是在发送评论时选的它，应用打开后作品就离开原来的所有者，评论等着新对话接手（`release`）。

```json
{
  "link": [
    { "id": "desktop", "title": "Claude Desktop", "url": "claude://code/new?q=${text}", "maxChars": 14000 },
    { "id": "terminal", "title": "Claude Code (terminal)", "url": "claude-cli://open?q=${text}", "maxChars": 5000 }
  ]
}
```

| 键 | 含义 |
| --- | --- |
| `id` | 这个链接在 profile 里的名字：小写字母、数字和连字符，最多 64 个字符，不能重复 |
| `title` | 用户挑选时看到的名字，最多 100 个字符 |
| `url` | 链接，最多 500 个字符，用的是应用自己登记的 scheme。`${text}` 恰好出现一次，是某个查询字段的整个值，会换成 URL 编码后的消息。浏览器或系统自己会打开的 scheme（`http`、`https`、`file`、`mailto`、`ssh` 等）和 Open Artifacts 自己的 scheme 都不接受 |
| `maxChars` | 应用能接受的最长消息，500 到 100,000 个字符（默认 4,000，`HARNESS_LINK_MAX_CHARS`）。超过时不会截断：`artifacts.start` 回答 `too_large`，由用户改为复制提示词 |

有一个链接不符合这个格式，整个列表都不要。只有这台电脑上有应用能打开这个 scheme 时才会列出它：macOS 问 Launch Services，Windows 看 `HKEY_CLASSES_ROOT` 下这个 scheme 的键，Linux 在有显示器时用 `xdg-mime`。查到的结果保留一分钟（`LINK_STARTERS_TTL_MS`）。能自己新开会话的应用（通过适配器或 `start`）不再列出它的链接。从别的设备登录的页面也不列，因为应用会在这台电脑的屏幕上打开。

和 `start` 一样，`link` 只从随附的 profile 或用户自己的文件读取；适配器报告的 profile 里带的会被丢弃，绝不打开。daemon 设了 `OPEN_ARTIFACTS_APP_LINKS=off` 时一个都不列。

随附的：`claude-code`，就是上面的例子；`codex`（`codex://new?prompt=${text}`）。在 macOS 上手动验证过终端里的 Claude Code 和 Codex；Windows 和 Linux 上没有验证。

### `openSession`

作品已经归某个会话所有时，用户在作品页面（空白等待页、Ask 面板、标题菜单或顶部「正在处理」状态条）点击打开按钮，daemon 如何在这台电脑上跳转到该会话或切回对应应用（`artifacts.open_session`，本地请求才会在 `owner.openable` 中返回 `"session"` 或 `"app"`）。

```json
{
  "openSession": {
    "url": "codex://threads/${session}",
    "app": { "darwinBundleId": "com.google.antigravity" }
  }
}
```

| 键 | 含义 |
| --- | --- |
| `url` | 打开已有会话的深链接模板（最多 500 个字符），使用应用自己登记的自定义 scheme。`${session}` 恰好出现一次，由经过安全校验的会话 id（URL 编码）替换。系统或浏览器自带的 scheme 以及 Open Artifacts 自身的 scheme 都会被拒绝。本机有应用处理该 scheme 时优先使用，返回 `mode: "session"` |
| `app.darwinBundleId` | 应用暂未提供按会话 id 跳转的深链接时，在 macOS 上用来唤起该应用的 bundle identifier（如 `com.google.antigravity`，经 Launch Services 检查后执行 `open -b`），返回 `mode: "app"` |

和 `link`、`start` 一样，`openSession` 只从随附 profile 或用户自己的文件读取；适配器在 `hello` 里报告的会被丢弃，绝不使用。`OPEN_ARTIFACTS_APP_LINKS=off` 时不开放。随附：`codex`（`codex://threads/${session}`）、`claude-code`（`claude://resume?session=${session}`，打开 Claude 桌面端）、`antigravity`（macOS `com.google.antigravity`）。

会话没在听时，页面会在等它的评论旁边给出这个入口。对已发布的作品，daemon 只告诉站点「能打开」（`link.agents`），站点页面把入口给作品的所有者。

### `agentMedia`

应用的 Agent 用应用自带的工具（随应用提供、不按次计费的 API）自己做的种类：会画图的 Agent 写 `["image"]`。它只改变 Agent
看到的说明：类型说明开头的状态小节（以及 `media` 回答里的 `first` 和 `app`）把这些种类的 Agent 自带工具排在前面，用户的来源
排在后面，做自带工具做不到的；除非用户让这一种总是用自己的来源（`models.json` 的 `media.prefer`）。Agent 用自带工具做出的文件
用 `upload` 存进来，带上 `provenance: {kind, app: true}`，记为这个应用做的。它不是 `caps.media`：那是适配器替 daemon 的
`media` 调用生成媒体（见[用你应用自己的模型生成媒体](../integrating/media-adapter.zh-CN.md)）。daemon 不会去探测 Agent 有哪些工具：
只有应用自己的文档写明它的 Agent 有这些工具时，档案才这样写。

随附档案里写了 `["image"]` 的：Codex、Antigravity、Doubao Work、MiniMax Code、Grok Build。<!-- agent-media-apps -->

### `generate`

让人自己安装并已登录的应用，用人自己的套餐，为页面的模型调用写文字：daemon 以非交互模式运行它的命令行。这是 Agent 应用回答页面模型调用的第三种方式（[sampling](../integrating/sampling.zh-CN.md)）；同一个应用若还作为声明了 `caps.sample` 的适配器、或声明了 `sampling` 的 MCP 客户端连着，就先用那种方式（先适配器，再 MCP，最后命令行）。

```json
{
  "generate": {
    "command": ["${env:OPEN_ARTIFACTS_CLAUDE_BIN}", "claude"],
    "args": ["-p", "--output-format", "stream-json", "--tools", "", "--system-prompt", "${system}",
             ["--model", "${model}"], ["--effort", "${effort}"], "--max-turns", "1"],
    "input": "stdin",
    "output": "claude-stream-json",
    "models": { "quick": "haiku", "default": "sonnet", "complex": "opus" },
    "isolation": "no-tools"
  }
}
```

| 键 | 含义 |
| --- | --- |
| `command` | 同 nudge：一个程序，或按顺序尝试的一组程序（路径、`~/…`、`PATH` 上的名字，或 `${env:NAME}`） |
| `args` | 参数；`${system}`（平台的指令）、`${prompt}`（整段对话合成的一段文字）、`${model}`、`${effort}`（`low`、`medium` 或 `high`，或 `efforts` 列出的级别）和 `${image}` 会被填进各自所在的那个参数，只填一次。列表里的列表是可选组：组里每个占位符都有值时整组传入，否则整组省略，所以不会出现缺了值的选项。`${model}` 和 `${effort}` 只能放在组里；含 `${image}` 的组每张图传一次 |
| `input` | `stdin`（提示词走标准输入）或 `arg`（放进含 `${prompt}` 的参数，此时 `args` 必须有它） |
| `output` | 标准输出的读取器（见下表） |
| `models` | 每个档位（`quick`、`default`、`complex`）对应的、命令行认的模型名；没写的档位不传 `${model}` 组，由 CLI 自己的默认模型回答。用户在设置 → 模型里的选择（`models.json` 的 `harness`，见[设置](../settings.zh-CN.md)）优先 |
| `isolation` | `no-tools`：参数拿走了所有工具。`read-only`：参数做不到，只能让它只读；这时授权对话框会说明这个命令行仍能读取这台电脑上的文件 |
| `env` | 往它的环境里加的变量（`${env:NAME}` 读 daemon 自己的环境） |
| `images` | `true`：它接受图片（通过 `${image}` 组，每张图是临时文件夹里的一个文件） |
| `efforts` | 它的 `${effort}` 组接受的级别，取自 `low`、`medium`、`high`、`xhigh`、`max`（默认前三个）。需要有 `${effort}` 组。页面要的 `effort` 它不接受时，不传 |
| `listModels` | `{ args, output }`：设置 → 模型怎么列出它接受的模型。`args`（最多 16 个，不能有占位符）接在 `command` 后运行一次，环境和空文件夹与一轮调用相同，最多 20 秒；列表保留一天。`output` 是 `lines`（每行 `id` 或 `id - 名字`）、`cursor-models`（`cursor-agent --list-models`）、`copilot-help-config`（`copilot help config` 里 `model` 的取值）或 `codex-models`（`codex debug models` 的 JSON，隐藏的模型不列）。需要有 `${model}` 组 |
| `knownModels` | 设置 → 模型里建议的名字（最多 64 个），排在列表最前，列不出模型时只显示这些。需要有 `${model}` 组 |

| `output` | 读取的内容 |
| --- | --- |
| `text` | 标准输出就是回答，边到边转交；没有模型名、用量或带内错误 |
| `claude-stream-json` | Claude Code 的 `-p --output-format stream-json`：从流事件取文字增量，从 `result` 取完整回答和 token 用量，错误和套餐限额在输出里报告 |
| `cursor-stream-json` | Cursor 的 `cursor-agent -p --output-format stream-json --stream-partial-output`：新的 `assistant` 文字作为增量（跳过推理），从 `result` 取回答和用量 |
| `copilot-jsonl` | GitHub Copilot CLI 的 `--output-format json --stream on`：`assistant.message_delta` 的文字，最后一条 `assistant.message` 作为最终文字，从 `session.usage_checkpoint` 取用量 |
| `codex-jsonl` | Codex 的 `exec --json`：最后一条 `agent_message` 就是回答（不流式），从 `turn.completed` 取用量 |

和 `nudge` 一样，`generate` 只从随附的 profile 或人自己的文件（`harness add`）读取；适配器在 `hello` 里报告的 profile 带的 `generate` 会被丢弃，绝不运行。它从不通过 shell 运行。

每一轮：

- 对话合成一段提示词：只有一个用户回合时原样传入；更长的对话按回合逐个写出，每个回合带角色标记。`args` 里有 `${system}` 时平台的指令从那里传，否则放在提示词最前面。
- 程序在一个新建的空临时文件夹里运行（结束后删除），所以不会带上任何项目的指令、设置或 MCP 服务器。它的环境里只有命令行需要的东西：主目录和用户、`PATH`、语言区域和时区、临时文件夹和平台目录、代理和额外证书，以及这些应用自己的配置目录变量（`CLAUDE_CONFIG_DIR`、`CODEX_HOME`、`COPILOT_HOME`），再加上 profile 的 `env`。没有 API key，没有 Agent 会话标记，没有 Open Artifacts 的变量。
- 每轮有自己的时限（`SAMPLE_ROUND_TIMEOUT_MS`，295 秒）。程序在自己的进程组里运行：取消或超时会结束整个进程组；它自己结束时也一样，所以它留下的辅助进程（比如 Cursor 的 `worker-server`）不会继续运行。程序本身退出以后，只给它进程组里剩下的进程发信号，不再按它的进程 id 发，因为这个 id 可能已经给了别的程序。

怎么结束：写出的文字就是回答。没有文字的失败，未登录时是 `session_expired`，碰到套餐限额是 `rate_limited`，其余是 `upstream_error`，用命令行自己的原话。已经写出一些文字后非零退出或超时，保留这些文字，标为被截断。token 数用命令行报告的；没报告时按字符数估算。

随附的：

| 应用 | 程序 | `isolation` | `output` | 档位 |
| --- | --- | --- | --- | --- |
| Claude Code | `$OPEN_ARTIFACTS_CLAUDE_BIN`、`claude` | `no-tools` | `claude-stream-json` | `haiku`、`sonnet`、`opus` |
| Cursor | `$OPEN_ARTIFACTS_CURSOR_BIN`、`cursor-agent`、`~/.local/bin/cursor-agent` | `read-only`（`--mode ask`） | `cursor-stream-json` | CLI 的默认模型 |
| GitHub Copilot | `$OPEN_ARTIFACTS_COPILOT_BIN`、`copilot` | `no-tools` | `copilot-jsonl` | CLI 的默认模型 |
| Codex | `$OPEN_ARTIFACTS_CODEX_BIN`、ChatGPT 应用自带的 `codex`、`codex` | `read-only`（`--sandbox read-only`） | `codex-jsonl` | CLI 的默认模型 |

每一项都对照过真实命令行的一次实际运行记录；读取器的测试用的就是这些记录。

用户在设置 → 模型里能为每个应用选的：

| 应用 | 模型 | 推理强度（`${effort}`） |
| --- | --- | --- |
| Claude Code | 建议 `haiku`、`sonnet`、`opus`、`fable`；也可以输入任何名字 | `--effort`：`low` … `max` |
| Cursor | 它的列表（`--list-models`） | 无：它的模型名里已经带了 |
| GitHub Copilot | 它的列表（`help config`） | `--reasoning-effort`：`low` … `max` |
| Codex | 它的列表（`debug models`） | `-c model_reasoning_effort`：`low` … `max` |

### Hook 方言

`open-artifacts hook <event> --harness <name>` 把 harness 的 hook 事件映射到 daemon 的 `SessionStart`、`UserPromptSubmit` 和 `Stop`。

| 名字 | 使用者 |
| --- | --- |
| `claude-code` | Claude Code、Codex、ZCode、Devin、WorkBuddy、MiniMax Code、Trae |
| `cursor` | Cursor |
| `copilot` | GitHub Copilot |
| `antigravity` | Antigravity |
| `grok` | Grok Build（Claude Code 的格式；消息由 `PostToolUse` 带上，`SessionStart` 和会话关闭时发的 Stop 只登记会话） |
| `kimi` | Kimi Work（Claude Code 的事件名和附加上下文的回答；`Stop` 回答 `hookSpecificOutput.permissionDecision: "deny"`，消息放在 `permissionDecisionReason` 里；输入里是 `stop_hook_active: true` 的 `Stop` 只登记会话，因为 Kimi Work 不理会它的回答） |

或者一个映射：`{ events: { <their event>: "SessionStart" | "UserPromptSubmit" | "Stop" }, answer: { <their event>: { field, wrap? } }, session?: [<input field names>], workspace?: [<input field names>] }`。

## `harness add`

`open-artifacts harness add <profile.json>` 在写入前检查文件：`name` 必须是合法的 harness 名，`rules` 最多 4000 个字符，`nudge` 是 `{ command, args }`，`start` 如[上文](#start)所述，`generate` 如[上文](#generate)所述，`markers` 是环境变量名，`cli` 是一行、最多 300 个字符且不含反引号，`hookDialect` 是已知名字或映射，`sessionWorkspace` 和 `sessionInfo` 是已知名字。不合格的字段会被拒绝，并附一句说明它应有的形状。

```json
{
  "name": "my-agent",
  "title": "My Agent",
  "agentName": "My Agent",
  "level": "L2",
  "entry": "mcp",
  "wake": ["inbox"],
  "sessionEnv": "MY_AGENT_SESSION_ID",
  "markers": ["MY_AGENT_SESSION_ID"],
  "hookDialect": "claude-code",
  "open": "browser",
  "caps": { "tools": "mcp", "commands": { "names": ["open-artifacts"] } }
}
```

## 随附的 profile

| 名字 | 级别 | 入口 | 唤醒 | Hook | Nudge | 会话变量 |
| --- | --- | --- | --- | --- | --- | --- |
| `antigravity` | L2 | mcp | inbox | `antigravity` | 有 | `ANTIGRAVITY_CONVERSATION_ID` |
| `chatgpt` | L1 | mcp | inbox（`wakesIdle: false`） | — | — | — |
| `claude-code` | L2 | mcp | inbox | `claude-code` | — | `CLAUDE_CODE_SESSION_ID` |
| `codex` | L2 | mcp | inbox | `claude-code` | 有（`codex queue`） | `CODEX_THREAD_ID` |
| `copilot` | L2 | mcp | inbox（`wakesIdle: false`） | `copilot` | — | — |
| `cursor` | L2 | mcp | inbox（`wakesIdle: false`） | `cursor` | — | — |
| `devin` | L2 | mcp | inbox（`wakesIdle: false`） | `claude-code` | — | — |
| `doubao` | L1 | cli | inbox（`wakesIdle: false`） | — | — | `MCP_VM_CONVERSATION_ID` |
| `dsh` | L3 | harness-api | live、inbox | — | — | — |
| `gemini` | L1 | mcp | inbox（`wakesIdle: false`） | — | — | —（一个会话：`app`） |
| `grok` | L2 | mcp | inbox（`wakesIdle: false`） | `grok` | — | `GROK_SESSION_ID` |
| `grok-bot` | L1 | cli | inbox（`wakesIdle: false`） | — | — | —（`--session-env CURSOR_CONVERSATION_ID`） |
| `hermes` | L3 | harness-api | live、inbox | — | — | `HERMES_SESSION_KEY` |
| `kimi` | L2 | mcp | inbox（`wakesIdle: false`） | `kimi` | — | `KIMI_CODE_SESSION_ID` |
| `minimax` | L2 | mcp | inbox（`wakesIdle: false`） | `claude-code` | — | —（`--no-workspace`） |
| `omp` | L3 | harness-api | live、inbox | — | — | `OMP_BASH_SESSION` |
| `opencode` | L3 | harness-api | live、inbox | — | — | `OPENCODE_SESSION_ID` |
| `orca` | L1 | mcp | live、inbox | — | — | —（`--session-env ORCA_PANE_KEY`） |
| `pi` | L3 | harness-api | live、inbox | — | — | `PI_SESSION_ID` |
| `trae` | L2 | mcp | inbox（`wakesIdle: false`） | `claude-code` | — | `TRAE_CHAT_SESSION_ID`（`--no-workspace`） |
| `workbuddy` | L2 | mcp | inbox（`wakesIdle: false`） | `claude-code` | — | `CODEBUDDY_SESSION_ID` |
| `zcode` | L2 | mcp | inbox（`wakesIdle: false`） | `claude-code` | — | — |

除 `chatgpt`、`dsh`、`kimi` 和 `workbuddy` 外，每个随附的 profile 都写了 `"open": "browser"`。除 `pi`、`omp`、`opencode`、`hermes`、`gemini` 和 `grok-bot` 外，每个随附的 profile 都写了
`"policy": { "artifacts": "workspace" }`。

`doubao`（豆包工作，它的个人插件只能带 skill）是 `entry: "cli"`：它的 Agent 运行 skill 里的启动器
`node "<skill>/scripts/open-artifacts.mjs" …`，启动器带着 `OPEN_ARTIFACTS_HARNESS=doubao` 运行运行时。它的 `sessionEnv`
是 `MCP_VM_CONVERSATION_ID`：每个豆包任务一个，同一个任务的几轮里不变，所以作品归做它的那个任务，评论也回到那个任务。
它的 `markers` 是 `DOUBAO_OFFICE_AGENT_NAME`，豆包工作会在 Agent 运行的命令里设置它；豆包工作没有给人用的终端，人自己的
命令不会带上它。那里没有办法开启新的一轮，所以它的 `rules` 让 Agent 每次给出 `view_url` 时都说明：从页面发出之后，回到这个
任务说「看评论」；也不在后台跑 `wait`。

`grok-bot`（Grok Bot，它的 Bot 在云端电脑上工作）是 `entry: "cli"`，它的 [`cli`](#cli) 是 Bot 用 npx 在人的电脑上运行的命令行。它没有
`sessionEnv`：Cursor 也会设置 `CURSOR_CONVERSATION_ID`，所以由命令行指明这个变量。它的 `markers` 是 `SAND_LOCAL_EXEC_GENERATION`，
Grok Bot 的应用会在它启动的 shell 里设置它（来自对应用代码的阅读，没有运行验证）。那些 shell 从主目录启动，主目录不是项目，所以这个
profile 不设 `policy.artifacts`（见 [Grok Bot 插件](../../plugins/grok-bot/README.zh-CN.md)）。

`kimi`（Kimi Work）没有 `open`：`Artifact {action: "open"}` 把页面链接交给 Kimi Work 的 agent，agent 可以在 Kimi Work 的内置浏览器里打开它。它的 `sessionEnv` 是 `KIMI_CODE_SESSION_ID`，设在 agent 自己运行的 shell 命令里。Kimi Work 不给 MCP 服务器会话变量，所以会话经 hook 传给 daemon（`session_id`，对话的文件夹在 `cwd` 里），daemon 只在近期有且仅有一个匹配会话时用它来识别调用者（见 [Kimi Work 插件](../../plugins/kimi/README.zh-CN.md#发送给-agent)）。

`gemini`（macOS 上的 Gemini 应用，作为本地 MCP 服务器接入：`open-artifacts mcp --harness gemini`；见
[Gemini 接入说明](../../plugins/gemini/README.zh-CN.md)）没有 `sessionEnv`、hook，也没有文件工具。Gemini 在临时文件夹里启动服务器，
桥不把那里当工作区，所以这个 profile 不设 `policy.artifacts`：新作品放进 Open Artifacts 文件夹。`L1`、没有 `sessionEnv`
也没有 `hookDialect` 的 profile，它的桥既没有工作区、自己也报不出会话时（也没带 `--no-workspace` 或 `--session-env`），
会报会话 `app`。于是 Gemini 的所有对话是同一个会话 `gemini:app`：一个对话做的作品在别的对话里也算 `mine`，从页面发来的评论
等着这个会话。没有办法开启 Gemini 的新一轮，所以它的 `rules` 让 agent 用 `Artifact {action: "publish", url, files}`
写文件，每次给出 `view_url` 的回复末尾都请用户回来说「看评论」，也不跑 `ArtifactComments wait`。

`minimax`（MiniMax Code）没有 `sessionEnv` 和 `markers`：MiniMax Code 既不给 MCP 服务器、也不给 agent 运行的 shell 命令任何会话变量。它给所有会话只启动一次插件的 MCP 服务器，在主目录里启动，所以服务器的命令运行的是 `open-artifacts mcp --harness minimax --no-workspace`：桥不报工作区，hook 登记每个会话（`session_id`，会话的文件夹在 `cwd` 里），能确定会话就用它的文件夹，否则新作品暂时没有归属，默认放进用户的 Open Artifacts 文件夹（见 [MiniMax Code 插件](../../plugins/minimax/README.zh-CN.md#发送给-agent)）。

`trae`（Trae）给每个窗口启动一次插件的 MCP 服务器，在插件的文件夹里启动，所以它的命令也带 `--no-workspace`。Trae 每次调用都会报是哪个对话（`_meta.chatSessionId`），hook 又登记了每个对话和它的文件夹，所以同一个窗口里的几个对话不会混在一起。它的 `sessionEnv` 是 `TRAE_CHAT_SESSION_ID`，Trae 的 agent 运行的命令里都有。Trae 不接受插件自带的 hook：`agents install trae` 把它们写进 `~/.trae/hooks.json`（见 [Trae 插件](../../plugins/trae/README.zh-CN.md#hook)）。

`orca`（在 Orca 设置里添加的 MCP server，供没有自己 Open Artifacts 插件的 agent 使用；见 [Orca 插件](../../plugins/orca/README.zh-CN.md)）没有 `sessionEnv`：
Orca 在每个终端里都设置 `ORCA_PANE_KEY`，包括人自己运行的命令，作为 `sessionEnv` 会把这些命令当成 agent 的。它改由 MCP 命令指明：
`open-artifacts mcp --session-env ORCA_PANE_KEY`。

`workbuddy` 没有 `open`：WorkBuddy 的 agent 会根据链接在 WorkBuddy 自己的预览面板里显示页面。WorkBuddy 不给 MCP 服务器会话变量，所以 `CODEBUDDY_SESSION_ID` 经 hook 传给 daemon。所有任务都在同一个应用进程里运行，近期有多个匹配任务时，新作品暂时没有归属（见 [WorkBuddy 插件](../../plugins/workbuddy/README.zh-CN.md#发送给-agent)）。
