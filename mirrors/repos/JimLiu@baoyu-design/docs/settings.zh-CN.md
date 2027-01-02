# 设置，以及作品存在哪里

[English](settings.md)

一个作品就是磁盘上的一个文件夹。这一页讲新作品放在哪、怎么选，以及 Open Artifacts 的设置存在哪：一份你自己的文件，
加上项目里可选的一份。首页上的设置页见[下文](#首页上的设置)。

## 新作品放在哪

agent 的调用没有指定文件夹时，Open Artifacts 自己选一个，并按标题起名：

| 位置 | 文件夹 | 含义 |
| --- | --- | --- |
| `home` | `~/OpenArtifacts/<项目>/<slug>` | 放在你的 **Open Artifacts 文件夹**下，每个项目一个文件夹。仓库里什么都不多，`git status` 保持干净；检出目录或 worktree 删了，作品还在。 |
| `workspace` | `<会话的文件夹>/artifacts/<slug>` | 放在 agent 工作的文件夹里。作品和代码在一起，可以一起提交。 |

什么都没设置时，用哪个：

| 会话所在的应用 | 默认 | 原因 |
| --- | --- | --- |
| Claude Code、Codex、Cursor、GitHub Copilot、Antigravity、Grok Build、ZCode、Devin、WorkBuddy、豆包工作、Kimi Work、MiniMax Code、Trae、DeepSeek Harness | `workspace` | 实测过的几个在常用模式下，往工作文件夹之外写文件要先确认，或者直接被拒（见[下文](#让你的应用能写-open-artifacts-文件夹)）；其余几个在实测之前保持一致。 |
| 网页版 ChatGPT（`open-artifacts chatgpt`） | `workspace` | 这个连接器按路径区分自己的作品。 |
| Gemini 应用（`mcp --harness gemini`） | `home` | 它在临时文件夹里启动 MCP 服务器，没有项目，新作品放在 `~/OpenArtifacts/artifacts/<slug>`。 |
| Pi、OMP、Hermes Agent、`open-artifacts` 命令行、没有 profile 的应用 | `home` | 没有东西拦着写。 |
| Grok Bot | `home` | 它的命令从你的主目录启动，所以新作品放在与主目录同名的文件夹里：`~/OpenArtifacts/<主目录名>/<slug>`。 |
| OpenCode | `home` | 它的 profile 没有设默认值；OpenCode 2 的默认策略让 agent 往项目外写文件时不询问。如果你自己的 `permissions` 让 `external_directory` 询问，在它们之后加上 `{ "action": "external_directory", "resource": "~/OpenArtifacts/*", "effect": "allow" }`（[OpenCode](../plugins/opencode/README.zh-CN.md#作品放在哪里)）。 |
| 用 `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1` 启动 daemon 的应用 | 始终 `workspace` | 受限的 daemon 把所有文件夹都留在工作区里，任何设置和调用都改不了。 |

如果是应用的默认值让作品落进了 Git 检出目录，而且 `artifacts/` 这个文件夹是 Open Artifacts 这次新建的，它会同时
写一个 `artifacts/.gitignore`（只有一行 `*`），这样作品不会出现在 `git status` 里。想让 Git 跟踪它们，删掉这个文件
就行。文件夹原本就在，或者位置是你、项目或这次调用选的，就不写 `.gitignore`：那种情况下作品本来就是要给 Git 看的。

在豆包工作里，会话的文件夹就是任务自己的文件夹 `~/DoubaoWork/chats/<日期>/<slug>`。MiniMax Code 的所有会话共用一个 MCP 服务器。它带着 `--no-workspace` 运行，不报自己的文件夹。hook 能唯一确定会话时就用它的文件夹。有多个匹配会话且工作区未知时，新作品默认放在 `~/OpenArtifacts/artifacts/<slug>`，评论等会话接手后再送达。Trae 的服务器也带着 `--no-workspace` 运行，不过 Trae 每次调用都会报是哪个对话，所以每个对话用的是它的 hook 报过的文件夹。

从插件或 skill 自己的文件夹（由 `OPEN_ARTIFACTS_PLUGIN_DIR`、`PLUGIN_ROOT` 或应用的 `*_PLUGIN_ROOT` 指定）运行命令时，命令本身不提供工作区。在没人在里面干活的文件夹里运行时也一样：磁盘根目录（`/`、`C:\`）、临时文件夹（`/tmp`、`/private/tmp`、系统的临时文件夹）和 Windows 自己的文件夹。Gemini 应用这类桌面聊天应用就在这些地方启动 MCP 服务器。放在这些文件夹里面的项目照样算工作区。找不到会话的工作区时，作品放到 `home`。

你在主页上做的作品（没有会话）仍然放在 `~/OpenArtifacts/artifacts/<slug>`，和以前一样。

### Open Artifacts 文件夹

```text
~/OpenArtifacts/
├── artifacts/                     在主页上做的
│   └── reading-list/
├── shop/                          项目 ~/code/shop
│   ├── .open-artifacts-project.json
│   ├── launch-plan/
│   └── q3-review/
└── app-3f9c/                      第二个文件夹名也叫 "app" 的项目
```

- **项目**指会话所在的 Git 检出目录（它的顶层文件夹），不管 agent 是在里面哪一级启动的。同一个仓库的所有 worktree
  是同一个项目。不在任何检出目录里的文件夹，自己就是一个项目。带有项目设置文件（见[下文](#项目的文件)）的文件夹
  也是一个项目，monorepo 里的某个包可以这样单独算。
- 项目在这里的文件夹按项目文件夹的名字起名。`.open-artifacts-project.json` 记着它装的是哪个项目；两个项目重名时，
  第二个会加上路径哈希的几位（`app-3f9c`），每次都是同样的几位。
- 这个文件夹本身就是设置里的 `homeWorkspace`（`open-artifacts config set homeWorkspace ~/Documents/Artifacts`）。

“这个项目的作品”（`Artifact {action: "list"}` 给会话看的，以及 `quickstart` 建议复用的）指为这个项目做的作品，不管
文件夹在哪，再加上文件夹位于会话文件夹之内的作品。

你自己也能按项目看。在首页（`open-artifacts open`，也就是 Open Artifacts Desktop 首页标签里的那个作品库页面），
每张卡片在标题下写出作品所属的项目（鼠标停上去显示文件夹），筛选菜单有**项目**子菜单，其中**不属于项目**是在首页
创建的、或者在记录项目之前创建的作品，搜索也能按项目路径找。两个同名的项目用各自所在的文件夹区分（`app (work)`、
`app (play)`）。在 Desktop 里，鼠标停在侧边栏的某一行上也会显示项目。

### 怎么选

| 你想要 | 做法 |
| --- | --- |
| 某一个作品放到别处 | 告诉 agent：“放到项目里”或“放到我的 Open Artifacts 文件夹”。它会传 `location: "workspace"` 或 `location: "home"`。给出确切路径时，它传 `folder`。放着设置和密钥的 `~/.agents/open-artifacts/`（或 `$OPEN_ARTIFACTS_HOME`）里面的文件夹，或者包含它的文件夹，会被拒绝（`invalid_argument`）。 |
| 全部放进 Open Artifacts 文件夹 | `open-artifacts config set artifactsLocation home`，并且[让你的应用能写那里](#让你的应用能写-open-artifacts-文件夹)。 |
| 全部放在工作区，Git 能看到 | `open-artifacts config set artifactsLocation workspace` |
| 某个项目不一样，只对你自己 | 在项目里：`open-artifacts config set artifactsLocation home --local` |
| 某个项目对所有人都一样 | 在项目里：`open-artifacts config set artifactsLocation workspace --project`，然后提交 `.agents/open-artifacts/settings.json` |
| 恢复默认 | `open-artifacts config unset artifactsLocation`（上面两种分别加 `--local` 或 `--project`） |

已有的东西都不会动：设置只决定**下一个**作品放哪，之前做的作品留在原处，也仍然在它所属项目的列表里。

## 让你的应用能写 Open Artifacts 文件夹

agent 用自己的文件工具写作品的文件。多数 agent 应用只让这些工具写工作文件夹，所以它们的默认值是 `workspace`。
要在这类应用里用 `home`，把 Open Artifacts 文件夹加进它可以写的文件夹：

| 应用 | 设置 | 实测 |
| --- | --- | --- |
| Claude Code | `claude --add-dir ~/OpenArtifacts`，或在它的设置里写 `"permissions": {"additionalDirectories": ["/Users/you/OpenArtifacts"]}` | 2.1.318：加了之后，`acceptEdits` 模式不用确认就能写。`auto` 模式什么都不用加。 |
| Codex | `codex --add-dir ~/OpenArtifacts`，或在 `config.toml` 里写 `sandbox_workspace_write.writable_roots = ["/Users/you/OpenArtifacts"]` | 0.171.0-alpha：不加的话，`workspace-write` 拒绝写入。 |
| GitHub Copilot CLI | `copilot --add-dir ~/OpenArtifacts` | 1.0.114：不加的话，写入要等你批准。 |
| Cursor CLI | 没找到：`--add-dir` 不起作用。`--force` 放开所有写入。 | 2026.11.13 |
| Pi | 不用设置。 | 1.6.1 |

以上是在 macOS 上、用各应用的无界面模式测的。没有测：Antigravity、Grok Build、ZCode、Devin、WorkBuddy、豆包工作、Kimi Work、MiniMax Code、Trae、DeepSeek Harness、OMP、OpenCode、各应用交互界面里的
确认弹窗、Cursor 编辑器、Claude 桌面应用、Windows 和 Linux。这些文件夹权限由你自己设置。

作品的文件夹在 agent 的工作文件夹之外时，新建的结果里会说明。写不进去的 agent 仍然可以填内容：
`Artifact {action: "publish", url, files: {...}}` 让 daemon 代写这些文件。

## 设置文件

### 你的文件

`~/.agents/open-artifacts/settings.json`（设置了 `$OPEN_ARTIFACTS_HOME` 时是 `$OPEN_ARTIFACTS_HOME/settings.json`）保存你在
这台电脑上对所有应用和项目的设置。里面只有你改过的内容。把 Open Artifacts 做进自己产品的应用有它自己的主目录和自己的
`settings.json`；这个应用决定的事（类型、市场、文件夹）优先于那个文件（[说明](integrating/host-app.zh-CN.md)）。和作品位置有关的键：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `artifactsLocation` | 不设 | `home` 或 `workspace`。不设：用应用的默认值，见上表。 |
| `artifactsDir` | `artifacts` | 工作区下那个文件夹的名字；主页上做的作品在 Open Artifacts 文件夹下也用它。 |
| `homeWorkspace` | `~/OpenArtifacts` | 你的 Open Artifacts 文件夹。文件里没设时，`OPEN_ARTIFACTS_HOME_WORKSPACE` 可以指定它；Desktop 的开发或测试运行会把它设为 `<home>-workspace`。不设、没有 `~/OpenArtifacts` 而有 `~/OpenArtifact`（0.23 之前的名字）时，用后者。 |
| `projects` | 不设 | 你对单个项目的设置，按项目文件夹：`{"~/code/shop": {"artifactsLocation": "home"}}`。由 `config set --local` 写入。这里的 `artifactsDir` 相对于项目的文件夹。 |

其余的键（类型、信任的项目、站点、端口、运行时）各有自己的命令，见[自己做作品类型](custom-types.zh-CN.md)、
[连接你的电脑和 Agent](connecting-agents.zh-CN.md) 和[运行时与更新](integrating/runtime.zh-CN.md)；`sharing`（作品分享到哪些站点、默认站点、是否允许分享到网上、自动分享、[本地副本](connecting-agents.zh-CN.md#什么时候同步)什么时候同步）见
[把作品分享到网上](sharing.zh-CN.md#设置)；它取代的旧键 `share`、`cloud` 和 `remotes` 仍然会被读取。安装预设
（`preset.json`）是另一回事：它在安装时给电脑指定站点，不设置这一页里的任何东西。

`orca` 管的是这台电脑上 Orca 的终端和聊天里的 agent，远程 Orca 服务器上的也算（见
[远程 Orca 服务器](../plugins/orca/README.zh-CN.md#远程-orca-服务器ssh-和-wsl)）。页面消息在等这样的 agent、而它空闲时，
daemon 往它的终端输入（在聊天里就是发送）固定的一行，它的这一轮就开始了：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `orca.wakeIdleAgents` | `auto` | `auto`：聊天里都开；终端里，有 [Orca 插件](../plugins/orca/README.zh-CN.md)在运行、agent 所在的 Orca 是服务器（`orca serve`，从配对的桌面端使用），或这台电脑没有屏幕时开。`on`：哪里都开。`off`：不开。关掉插件自己的 **Wake idle agents** 后，不管这里怎么设，插件负责的 agent 都不会被唤醒。 |
| `orca.wakeLine` | `Open Artifacts: new messages from an artifact page are waiting. Handle them.` | 给有 Open Artifacts hook 的 agent 的那一行（hook 会把消息交给它；在 Orca 插件里改过 **Wake line** 时用那边的）。一行可打印文字，最多 200 个字符，不能以 `-` 开头。 |

首页的模板库和 `types search` 从哪些市场列出类型（[市场](custom-types.zh-CN.md#市场)）：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `marketplaces` | 官方市场 `open-artifacts` | 添加过的市场，按名字：`{"my-kits": {"source": {"source": "github", "repo": "owner/repo", "path": "templates", "ref": "main"}, "addedAt": "…"}}`（`source` 是 `github`、带 `url` 的 `url`，或带绝对路径 `path` 的 `directory`）。由 `open-artifacts marketplace add` 和 `remove`（以及模板库里的 **添加市场** 和 **移除**）写入；一旦写入，就包含全部市场，官方市场也在里面，可以用 `marketplace remove` 移除（模板库里它没有 **移除**）。每个市场读到的内容存在 `<OPEN_ARTIFACTS_HOME>/marketplaces/<name>/`，不在这里。 |
| `allowedMarketplaces` | 不设 | 设了之后，是唯一允许添加或读取的来源列表，写法和 `marketplace list` 显示的一样（`owner/repo/path#ref`、地址、文件夹）；GitHub 来源不带 `#ref` 时，它的任何分支或标签都允许。用于有人统一管理的电脑：之前添加、但不在列表里的市场仍然列出，带一条错误，不会被读取。`[]` 表示都不允许。 |
| `templateAttribution` | 不设（`true`） | `false`：使用模板时不再指示 agent 在作品元信息或署名行里添加 Open Artifacts 模板说明和链接。`true` 或不设：开启。和**设置 → 类型**里的开关、模板表单**更多选项**里的勾选框以及 `open-artifacts config set templateAttribution off` / `on` 同步记住。 |

[匿名统计](statistics.zh-CN.md)：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `statistics` | 不设 | `false`：不计数，不发送，也不读取官方模板的安装次数。`true` 或不设：告诉过你之后开启。和**设置 → 匿名统计**里的开关、`open-artifacts statistics on` / `off` 是同一个。环境变量 `DO_NOT_TRACK=1` 和 `OPEN_ARTIFACTS_STATISTICS=off` 不管它怎么设都会关掉统计。计数和发送过的内容在主目录的 `statistics/` 里，不在这个文件里。 |

你填的密钥（见[密钥存在哪里](#密钥存在哪里)）：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `keyStorage` | 不设 | `system`：存在这台电脑自带的密钥库里。`file`：存在 `models.json` 和 `send.json` 里，只有你能读。不设时，你自己的主目录 `~/.agents/open-artifacts` 用 `system`，别的主目录（设了 `OPEN_ARTIFACTS_HOME`，或者应用自己的主目录）用 `file`。`open-artifacts config set keyStorage file` 马上把密钥搬回文件，设成 `system` 则搬进密钥库。只有你能改：不管 [Agent 权限](#agent-权限)是哪一档，agent 来改都会被拒绝。 |

主目录里还有 `agent-plugins/`，它不是设置：`open-artifacts agents install` 为各个 agent 应用组装的插件文件夹（按 marketplace
的样子摆放，应用自己的命令从这里安装；Hermes 和 Devin 是交给应用的文件夹，由 `agents install` 生成、`agents update`
替换；ZCode 是 `agents prepare` 准备的文件夹；Grok Bot 是它写出的 ZIP，`agent-plugins/grok-bot/open-artifacts-grok-bot.zip`；豆包工作是它写出的 ZIP，`agent-plugins/doubao/open-artifacts-doubao.zip`，
以及两次运行 `agents install doubao` 之间最多保留 10 分钟、只有你能读的 `agent-plugins/.doubao-sign-in.json`，用来完成豆包的登录；Kimi Work 是登记到它个人插件里的文件夹 `agent-plugins/kimi`，`agents update` 会按新版本重新组装它），以及 `agent-plugins/installs.json`，里面只记这条命令装过或准备过什么，
某个操作写它时会加锁（`installs.json.lock`）。别手动改，交给这条命令：见
[安装与升级](../plugins/README.md#install-and-upgrade)。

环境变量 `OPEN_ARTIFACTS_NODE` 也不是设置：它是 OpenCode 插件用来启动 daemon 的 `node`（22.18 及以上）的路径。OpenCode
的可执行文件是用 Bun 构建的，所以插件自己找 Node.js：先看这个变量，再找 `PATH` 上的 `node`、登录 shell 找到的那个，
以及常见位置（[OpenCode](../plugins/opencode/README.zh-CN.md#它怎样启动-daemon)）。这些地方都没有够新的 Node.js 时，
在 OpenCode 启动的环境里设置它。

### 项目的文件

`<项目>/.agents/open-artifacts/settings.json`，和项目的类型（`.agents/artifact-types/`）在一起。把它提交进仓库，在这个
仓库里工作的每个人得到同样的结果。它可以设两个键：

| 键 | 含义 |
| --- | --- |
| `artifactsLocation` | `home` 或 `workspace`，对这个项目里的会话生效。 |
| `artifactsDir` | 项目把作品放在哪：相对于这个文件所在文件夹的路径，而且必须在它里面（`docs/artifacts`）。 |

```json
{ "artifactsLocation": "workspace", "artifactsDir": "docs/artifacts" }
```

这个文件里其他的键一律忽略。仓库可能是任何人写的：它不能让自己被信任，不能挪走你的 Open Artifacts 文件夹，不能
添加站点，也不能打开发布。`open-artifacts config list` 会列出被忽略的键。

0.23 之前设好的仓库，这个文件在 `.agents/open-artifact/settings.json`：旁边没有 `.agents/open-artifacts/settings.json`
时读它，`config set --project` 也写进它，你仓库里的东西一概不挪（见 [0.23 之前的名字](#023-之前的名字)）。

Open Artifacts 从会话的文件夹往上找这个文件，找到 Git 检出目录的顶层为止，用最近的那一份。它不会找到检出目录
之外；周围没有检出目录时，只看会话自己的文件夹；它也绝不会把你自己的设置文件当成项目的。（项目的**类型**仍然
只在会话的文件夹里找，见[自定义类型](custom-types.zh-CN.md)。）

### 谁说了算

从高到低：

1. 调用：`folder`（确切路径），其次 `location`。
2. 受限的 daemon（`OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1`）：工作区。
3. 你对这个项目的设置（`projects`，`config set --local`）。
4. 项目的文件。
5. 你的 `artifactsLocation`。
6. 应用的默认值（它的 harness profile 里的 `policy.artifacts`）。
7. `home`。

## `open-artifacts config`

```bash
open-artifacts config                          # 这里实际生效的设置（JSON）：每个值，以及是谁设的
open-artifacts config get artifactsLocation    # 一个值
open-artifacts config set artifactsLocation home             # 写进你的 settings.json
open-artifacts config set artifactsLocation home --local     # 只对你、只对这个项目
open-artifacts config set artifactsDir docs/artifacts --project   # 写进这个项目的设置文件
open-artifacts config unset artifactsLocation [--local | --project]
```

- **键：**`artifactsLocation`、`artifactsDir`、`homeWorkspace`、`serverPort`、`agentAccess`、`sharing.enabled`、`sharing.defaultSite`、`sharing.autoShare`、`sharing.sync`、`sharing.syncEvery`，旧的 `share.endpoint` 和 `share.enabled`（会写成取代它们的 `sharing` 键），`orca.wakeIdleAgents`、`orca.wakeLine`，`language`（[界面语言](library.zh-CN.md)：`en`、`zh-CN`、`pt-BR` 或 `ko`），`statistics`（[匿名统计](statistics.zh-CN.md)：`on` 或 `off`），`keyStorage`（[密钥存在哪里](#密钥存在哪里)：`system` 或 `file`），以及 `templateAttribution`（使用模板时是否在作品元信息中注明 Open Artifacts 模板与开源链接：`on` 或 `off`）。`--project` 和 `--local` 只接受前两个。`sharing` 各键见[把作品分享到网上](sharing.zh-CN.md#设置)，`orca` 各键见[叫醒 Orca 终端里的 agent](#你的文件)；它们只有你自己的文件里才有。
- **本地副本什么时候同步：**`sharing.sync` 是 `auto`（默认）或 `manual`；`sharing.syncEvery` 是 5 到 1440 之间的分钟数，0（默认）表示
  不定时同步。它们针对你发布过的作品在[你电脑上的副本](connecting-agents.zh-CN.md#什么时候同步)。
- **哪个项目：**当前文件夹所在的项目；`--workspace <dir>` 指定另一个。`--harness <name>` 让 `list` 和 `get` 按那个
  应用的会话来回答（`--harness claude-code`）。
- `list` 给每个值一个 `source`：`local`（你，对这个项目）、`project`（项目的文件）、`user`（你）、`environment`、
  `harness`（应用的默认值）或 `default`。`project.ignored` 列出项目文件里没被采用的键。
- `set` 和 `unset` 经过 daemon，所以改动立刻生效。手动改了文件之后，重启它：`open-artifacts daemon restart`。
- Agent 可以用 `list` 和 `get`。更改设置需要**完整访问**，`keyStorage` 则始终只有你能改。删除最后一项项目设置时，空文件会一起删掉。

## Agent 权限

在本机作品库打开**设置 → 权限与限额 → Agent 权限**，选好权限，核对允许的操作，再点**保存权限**。
保存之前 Agent 仍是原来的级别，点**取消**可以把选项改回去。
这项选择对**使用这个作品库的所有 Agent 应用**生效，包括已打开的会话。选**保护模式**时，页面还会列出你单独允许
Agent 发布的站点（[按站点授权](sharing.zh-CN.md#agent-权限)）。也可以在自己的终端里设置。

```bash
open-artifacts config get agentAccess
open-artifacts config set agentAccess sharing
open-artifacts config set agentAccess protected
```

| `agentAccess` | 你明确要求时，Agent 可以做什么 |
| --- | --- |
| `protected`（保护模式，默认） | 查看分享状态，替你打开分享面板，并在 `allowedMarketplaces` 允许时按请求自动检索和安装官方市场（`open-artifacts`）的模板，并[让它们保持最新](custom-types.zh-CN.md#更新)。你仍可[按站点授权](sharing.zh-CN.md#agent-权限)，允许在指定站点发布和撤回实时作品。还可以把文档存进[你连接的公众号](send.zh-CN.md#让-agent-替你发)的草稿箱，但不会发布；也可以发到你单独允许过的其他[发送目标](#发送目标)。 |
| `sharing`（允许分享） | 还可以分享作品和文件夹，创建局域网邀请，修改链接和自动更新设置，向已连接的站点发布，停止分享，以及把[文档发送](#发送目标)到你设置好的任何服务。拿到链接的人可能获得访问权限。 |
| `full`（完整访问） | 还可以用管理命令修改配置、管理站点、信任项目、安装第三方类型与可执行代码，并在明确指定时发布连接器的实时数据。仅在信任所有接入的 Agent 时开启。 |

只有你能更改上述授权、管理远程登录。项目配置不能授予这些权限。原有的 Agent 应用沙箱、站点权限、模型和连接器授权仍然有效。
无论哪一档（包括 `full`），只有你能设置、修改或测试[模型来源](#模型允许和连接器)、[媒体来源](#媒体声音图片和视频)和[发送目标](#发送目标)，允许 Agent 发到某个目标，也只有你能批准或拒绝页面调用模型、生成媒体的请求。
这些限制依赖应用标识自己的会话，无法隔离本来就能以你的系统身份读写文件的程序。

`config unset agentAccess` 恢复保护模式，立即限制后续操作。已有链接、站点和发送目标的单独授权、自动更新和已发布的内容会保留，需要单独关闭。
如果插件缓存了旧指引，重新连接插件或新建对话即可刷新。

## 0.23 之前的名字

0.23 之前 Open Artifacts 叫 Open Artifact，文件夹和环境变量也用这个名字。它们照样能用：已有的安装、旧版的应用和
插件、你自己的文件都和原来一样。新建的东西只用新名字。

| 0.23 之前 | 现在 | 怎么处理 |
| --- | --- | --- |
| 主目录 `~/.agents/open-artifact` | `~/.agents/open-artifacts` | 0.23 及以后的程序（daemon、命令行、Desktop、应用的适配器）第一次启动时，把它挪到新位置，并在旧位置留一个链接（Windows 上是 junction），旧版本照样找得到你的作品库。如果另一个程序正在迁移目录，启动时会短暂重试，以便找到新路径。如果迁移仍然失败，例如 Windows 上旧版程序还开着目录里的文件，本次使用旧目录，下次启动再试。两个目录都在时，启动时使用旧目录，`open-artifacts doctor` 会说明怎么只留一个。用 `OPEN_ARTIFACTS_HOME` 或 `--home` 指定的主目录原样使用，除非指的正是这两个位置之一。 |
| Open Artifacts 文件夹 `~/OpenArtifact` | `~/OpenArtifacts` | 你的设置没指定 `homeWorkspace`、没有 `~/OpenArtifacts` 而有 `~/OpenArtifact` 时用它。不挪。 |
| 项目的 `.agents/open-artifact/settings.json` | `.agents/open-artifacts/settings.json` | 没有新文件时读它；`config set --project` 写进它。等仓库里的每个人都用上 0.23 或更新的版本，再自己把文件夹改名。 |
| Open Artifacts 文件夹下项目文件夹里的 `.open-artifact-project.json` | `.open-artifacts-project.json` | 仍然表明这个文件夹属于哪个项目。新建的文件夹用新名字。 |
| 环境变量 `OPEN_ARTIFACT_*`（`OPEN_ARTIFACT_HOME`、`OPEN_ARTIFACT_PORT` 等） | `OPEN_ARTIFACTS_*` | 新名字没设时，旧名字当新名字用。Open Artifacts 启动的程序（daemon、类型服务、运行时的命令行）两套名字都拿到。 |
| 机器策略文件 `/Library/Application Support/Open Artifact/policy.json`、`/etc/open-artifact/policy.json`、`%ProgramData%\Open Artifact\policy.json` | `Open Artifacts`、`open-artifacts` | 新文件不在时读它（[运行时与更新](integrating/runtime.zh-CN.md)）。 |
| 自托管站点的数据 `~/.open-artifact-host` | `~/.open-artifacts-host` | 没设 `OA_DATA_DIR`、只有旧目录时用它（[自托管](hosting.zh-CN.md)）。 |
| Motion 配音用的包 `~/.cache/open-artifact/tts` | `~/.cache/open-artifacts/media/speech-sdk` | 不再读取。[媒体来源](#媒体声音图片和视频)的 Speech SDK provider 第一次用时把包装进新目录；`~/.cache/open-artifacts/tts` 里有它要的那个版本时，原地使用。 |

在 macOS 和 Linux 上，如果你把旧主目录设成了符号链接，迁移会在新位置创建一个指向同一作品库的链接，并保留原来的链接。

## 首页上的设置

首页（`open-artifacts open`，或者 daemon 的地址 `http://127.0.0.1:<port>/`）就是作品库页面，和 Open Artifacts Desktop
的首页标签、DeepSeek Harness 侧边栏里的 Open Artifacts 页面、Antigravity 里的 Open Artifacts 视图是同一个页面。标题
下面有三个标签页：**作品**（作品库，搜索、筛选、布局和新建按钮在这一行的右端）、**模板库**（各个市场和你连接的网站提供的
类型和模板，在这里安装、拿来新建，见[首页上的模板库](custom-types.zh-CN.md#首页上的模板库)）和**设置**。点**设置**，设置就显示在
同一个位置，标题和标签页都还在；各个分区列在左边（页面窄的时候，比如在侧边面板里，变成上方的一排标签）。点**作品**，
或者用浏览器的后退，回到作品库。页面窄于 600 像素时没有标签页：点顶栏的设置按钮，设置在一条带 **‹** 的栏下面打开，点 **‹**
回来（见[在侧边面板里](library.zh-CN.md#在侧边面板里)）。

浏览器里的设置页跟随[作品库的界面语言](library.zh-CN.md)：浏览器的语言，或你在**语言**里选的那种。浏览器设为葡萄牙语时，点 **Configurações**（设置），
即可选择 **Compartilhamento**（分享）、**Acesso e limites**（权限与限额）等分区。

| 分区 | 在这里做什么 |
| --- | --- |
| **分享** | 作品分享到的站点（本网络、官方站点、你添加的站点）：添加站点、登录、默认站点、自动分享、关闭站点、移除站点（见[站点](sharing.zh-CN.md#站点)）。在 Open Artifacts Desktop 里，站点的 **…** 菜单还有**打开站点**：提供实时分享的站点在 Desktop 标签页里打开，其他站点在浏览器里打开它的页面（见[在 Desktop 里管理站点](sharing.zh-CN.md#在-desktop-里管理站点)）。 |
| **模型** | 你的模型来源：添加、编辑、测试、设为默认、删除；密钥存在哪里；以及每个 Agent 应用的命令行用哪个模型、多大推理强度（见[下文](#模型允许和连接器)）。在**媒体**一组里设置由谁为作品生成语音、转写、图片、配乐、音效和视频（见[媒体](#媒体声音图片和视频)）。 |
| **发送目标** | 文档和页面的文章部分可以发到哪里，比如公众号、飞书、Google Docs、你的博客或你自己的程序：添加、编辑、测试、登录、删除（见[下文](#发送目标)）。 |
| **权限与限额** | 本机作品库的 [Agent 权限](#agent-权限)和[远程访问](#通过-https-打开自己的作品库)；**页面调用模型**里的**以后都允许**和它用的来源、你按类型允许过的类型（每一项都能撤销）、每个作品每小时的调用次数、每个来源每天的调用次数和今天用了多少、每次回答最多输出的 token，以及媒体每小时和每天的限额。 |
| **用量** | 每个作品今天、本月和累计的文本模型调用次数、token 和媒体用量。按**次数**排序时计入文本和媒体调用。**导出 JSON** 和 **导出 CSV** 会分开记录这两类用量。 |
| **类型** | 模板归属开关（**在元信息中注明 Open Artifacts 模板与开源链接**，对所有模板记住生效）、类型从哪些文件夹找、**安装类型**、**新建类型**、启用或停用类型、更新或卸载安装的类型、信任项目里的类型（见[自己做类型](custom-types.zh-CN.md)）。你连接的网站上的类型在**模板库**里，这一节有去那里的链接。 |
| **匿名统计** | 这台电脑的[匿名统计](statistics.zh-CN.md)（不是**用量**，那是页面调用模型的次数）：开关，以及环境变量把它关掉时的原因；发送什么、从不发送什么；接下来会发送的内容和已经发送的内容，一字不差；**清空记录**会清空后者。 |
| **语言** | 首页、工具栏和编辑器的语言：**跟随浏览器**、English、简体中文、Português (Brasil) 或 한국어（[哪些编辑器带哪些语言](library.zh-CN.md)）。选完页面重新加载。作品内容保持原文。显示这个页面的应用[有自己的语言](library.zh-CN.md)时，没有这一项。 |
| **关于** | 正在运行的版本、**检查更新**、更新方式（**自动更新**、**有更新时提醒**或**关闭**）、有新版本时的更新或**立即重启切换**按钮，以及更新日志。点击首页标题旁边的 `v…` 版本号也会在更新日志顶部打开同样的检查与更新选项。 |

在 daemon 的页面上，地址跟着分区走，形如 `#settings/<分区>`：`http://127.0.0.1:<port>/#settings/types` 打开类型，浏览器
的后退按钮回到作品库。以前的地址 `#models` 仍然打开模型。首页的旧地址 `/_open-artifacts/home/` 会跳到 `/`。

在 Open Artifacts Desktop 里，点侧边栏的**设置**（或者菜单里的**设置…**：macOS 在应用菜单里，`⌘,`；Windows 在
**文件**菜单里，`Ctrl+,`）会在首页标签里打开同一个设置页，前后加上 Desktop 自己的分区：通用、
作品、模型、权限与限额、用量、类型、服务与更新、高级。Desktop 能自己更新时（Apple 芯片的 macOS），App 和这台电脑上的服务合成
[一次更新](#desktop-的更新)。在 DeepSeek Harness 里，运行时随插件一起更新，所以「关于」显示
的是插件的更新，不能在那里单独更新运行时。

### Desktop 的更新

在 Apple 芯片的 macOS 上，Desktop 只显示一个版本号，只提供一个更新。它只下载有变化的部分，下载前会告诉你有多大：

- **服务和内置类型**（作品库、编辑器、agent 用到的东西）：下载通常很小。服务空闲时自动生效，也可以点**完成更新**马上生效。
  App 不用重启；正在进行的 agent 操作会中断，有没保存的更改时会先问你。
- **App 本身**：下载也很小，点**重启并更新**，或者下次退出时生效。
- **完整的 App**：只有小包换不了的东西变了才会下载，比如 Electron 换了版本。

Desktop 启动后检查一次，此后每 6 小时一次。新版本每天最多提示一次，所以一天里发了几个版本也只提示一回；重要的更新马上提示。
设置 → 服务与更新里随时能看到有没有更新，点**检查更新**会马上告诉你。不点**下载更新**就不会下载，除非你打开了**自动下载更新**。

更新下载好、还没完成时，出了更新的版本仍会查到，也能接着下载，所以只需完成一次。已经下载了完整的 App 时，装好以后才会再检查。

这台电脑上的其他应用共用同一个服务，可能先把它更新了。这时 Desktop 只提供自己的那部分。**服务可以单独更新**默认打开。
关掉后，Desktop 和其他应用都不会单独更新服务，Desktop 每次更新都下载完整的 App。

Windows、Linux 和 Intel Mac 上的 App 不能自己更新：到 [releases](https://github.com/openartifactsai/open-artifacts/releases)
下载新版本安装。服务在作品库首页更新。新版服务需要更新的 App 时，装好新版 App 之前不会提供这个更新，设置 → 服务与更新里会说明。

**Agent 插件**不是设置里的分区，而是单独的一页：点侧边栏底部、设置上面的那一行（有可更新的内容时带一个圆点），或者菜单里的
**Agent 插件…**（macOS 在应用菜单里，Windows 在**文件**菜单里）就能打开。它列出这台电脑上找到的 agent 应用，以及每个应用里 Open Artifacts 插件的版本，点一下就能安装、
更新或移除（应用有自己的命令行时用它的命令行）；ZCode 的插件只能在应用里面装，所以给的是手动步骤
（与 [`open-artifacts agents`](../plugins/README.md#install-and-upgrade) 相同）。豆包工作的插件在找得到豆包的开发者命令行（`dbx`）时用它上传：
第一次会在那一行显示验证码和 **打开登录页**，在那里同意授权后再点一次 **安装**（或 **升级**）。它的 **查看步骤**（那一行的按钮是 **安装** 或 **升级** 时，或者插件已是最新、那一行和别的应用一样没有按钮时，在那一行的 **⋯** 菜单里）里有 **下载 ZIP 包**，
把插件 ZIP 存到「下载」文件夹，文件名是 `open-artifacts-doubao-<版本>.zip`，并显示出来；还有 **复制提示词**，按这个应用的语言给出一段话，
贴进「本地电脑」任务，让豆包的 agent 自己安装。手动安装时直接上传 ZIP，无需解压。首次使用时如果缺少兼容的运行时，启动器会自动下载。Grok Bot 只有一个按钮 **安装或升级**：它写出 ZIP，再打开 Grok Bot，把一条消息交给你的主 Bot；你点 Confirm、点发送，再批准复制一个文件，Bot 就会存好 skill。之后的结果在这个页面上看不到，所以那一行一直显示 **状态未知**。⋯ 菜单里有 **怎么卸载**（要在 Grok Bot 里删除这个 skill）和 **查看步骤**：里面有同一条消息可以复制；Bot 只能从你的主目录里复制文件，复制不了时，可以改为自己附上 ZIP。Kimi Work 的 **安装** 和 **升级** 用应用里自带的命令行把插件登记到 Kimi Work 的个人插件；之后那一行的提示会说明要在 Kimi Work 里点什么（「插件」→「个人」：安装，或者「更新」），直到 Kimi Work 用上这个版本；没有 **卸载**，要在 Kimi Work 里移除。MiniMax Code 的 **安装**、**升级** 和 **卸载** 和 Cursor 一样，把插件文件夹复制进它的插件文件夹，或者删掉；那里另有文件夹也装着 Open Artifacts 时，那一行的提示会说明，因为 MiniMax Code 不会同时加载两份。Trae 的这三个按钮除了复制或删掉插件文件夹，还会往 `~/.trae/hooks.json` 里加上或去掉它的三个 hook，你自己的 hook 不动；缺了 hook（点 **修复** 补上），或者 Trae 里另有一份时，那一行的提示会说明。

使用 [Gemini 应用](../plugins/gemini/README.zh-CN.md)时，请先打开一次 Gemini。
点 **安装** 会把启动器放在 Open Artifacts 主文件夹的 `gemini/open-artifacts/` 下，
待你核对文件和网络访问权限并点 **允许完全访问** 后，添加本地 MCP 连接器。Desktop 会同时检查这两项。
旧版只装了启动器却没有连接器时，点 **修复**。**升级** 保留原命令。
**⋯ → 卸载** 会移除启动器以及命令与它完全匹配的连接器，保留使用其他命令的连接器。
改动后退出并重新打开 Gemini，在 **Customize → Connectors → Custom apps** 里查看结果。

Orca 的插件由 Orca 自己装，所以它没开时，**安装**、**升级**和**卸载**会先在后台把它打开。Orca 请你批准插件可以做的事时，页面会列出
这些事来问你，点**批准**才继续。**给其他 Agent 的 Skill** 下面列出每个全局
Skill 文件夹（装没装都列）和每个装了 Skill 的项目，各自显示版本，可以安装、升级或卸载；**添加项目…** 一次给多个项目各装一份完整的 Skill
（默认装在 `.agents/skills`，再从 `.claude/skills` 以及你勾选或添加的其他文件夹放一个指向它的链接），**全部升级** 把所有
旧版本的副本升到这里的版本。**MCP 服务器** 给出粘贴到 MCP 客户端的配置，按客户端的格式。每一行的状态是一个标签（未安装、
已是最新、可升级……）；列表顶部的 **全部更新** 一次把所有旧版本的插件更新到这里的版本（旁边写着有几个、更新到哪个版本；都已是最新时按钮不可点，
迁到新名的那种留给那个应用自己的按钮）；操作进行中这一行会显示（「正在安装…」），结果（完成，或出错和出错的那一步）就显示在这一行下面。
一行在安装时，其他行照样可以安装或升级。等所有已完成操作的结果都刷新到列表后，就可以再次点击**重新检测**。
如果你在桌面应用之外改动了插件，可以用它查看最新版本。

[站点](hosting.zh-CN.md)的首页显示站点名称。登录后可以打开**设置**。有哪些分区取决于站点配置和你的角色。

- **类型**列出你能看到的已发布类型，每一项都链接到它的页面。[单域名模式](hosting.zh-CN.md#只有一个域名)下，
  只有站点管理员能看到这一栏。这里显示本站能打开的内置类型的名称和 ID，只供查看。
  Agent 可以通过[站点远程 MCP](connecting-agents.zh-CN.md#远程-mcp) 查询自己能用的类型。
- **模型**、**权限与限额**和**用量**适用于站点允许查看者在本浏览器使用自己模型密钥的情况。
- [**默认文件夹**](library.zh-CN.md#在站点上的文件夹)决定新作品存放在哪里。
- **语言**让本站的页面和编辑器用你选的语言显示，由本浏览器记住。
- [**成员会话**](hosting.zh-CN.md#成员会话)让站点管理员可以将成员从所有设备上登出。
- **回收站**可以恢复作品，作品所有者还可以永久删除作品。

站点以前的地址 `/#types`、`/#models` 和 `/#trash` 会在对应分区可用时打开它。

## 模型、允许和连接器

页面可以请模型写一段文字（`use("sample")`），内置编辑器（Sheets）也可以。由哪个**模型来源**回答由你决定：你自己的
API key（OpenAI、Anthropic 或 Gemini 兼容的接口、代理，或者你网络里的模型），或者这台电脑上一个能替页面回答的
**Agent 应用**（见 [plugins](../plugins/README.md)）。页面还可以调用你的连接器的工具（`use("mcp")`）。这些都不会放进
作品文件夹，所以导出或复制作品时一样也带不走。

| 文件（在 `~/.agents/open-artifacts/` 里，或 `$OPEN_ARTIFACTS_HOME`） | 存的是 | 在哪里改 |
| --- | --- | --- |
| `models.json`（`$OPEN_ARTIFACTS_MODELS` 可指定别的路径） | 你的密钥来源（含各自的推理强度）、默认来源、限额，你为每个 Agent 应用的命令行选的模型和推理强度（`harness`），以及你的媒体来源（`media`，见[下文](#媒体声音图片和视频)）。写入时权限是 `0600`。密钥本身存在这台电脑的密钥库里，文件里只有代表它的引用（见[下文](#密钥存在哪里)）；密钥也可以写成 `${ENV_VAR}`，从环境变量里读。没有哪个接口会返回密钥：列表里只显示最后四个字符。 | 首页的**设置 → 模型**；授权对话框里的**添加模型来源…** |
| `grants.json` | 你允许过什么：一个作品、某个类型的所有作品，或所有作品（**以后都允许**）；用**这个页面不允许**拒绝的页面；每个作品的连接器许可；以及你为页面允许或拒绝过的设备（摄像头、麦克风等）。作品删除后，它的条目一起删掉。 | 页面第一次调用时弹出的对话框；页面的 **AI 模型**和**权限**面板；**设置 → 权限与限额** |
| `usage/models.jsonl` | 每次模型调用一行：时间、哪个作品、来源、模型、token（精确、估算或未报告）、网页搜索次数、耗时、结果。媒体调用那一行记的是它的 `kind` 和 `units`，不是 token。从不记提示词和回答，也从不记密钥。你拒绝的调用也会记下，显示为「未允许」，不计入任何合计；同一个作品在同一分钟里同一错误码的拒绝合成一行，带一个次数（面板里显示 ×N）。超过 400 天的记录合成每个作品一条合计；超过 50,000 行时，最早的几天合成每天一条合计。文件不会越来越大，合计也不变。 | 不用改：只是记录（在**设置 → 用量**里查看） |
| `connectors.json`（`$OPEN_ARTIFACTS_CONNECTORS` 可指定别的路径） | 你的连接器：页面和 Data 看板可以调用的 MCP 服务器。 | 手动编辑（[Data](types/data.zh-CN.md)） |
| `connector-usage.json` | 每个作品对每个连接器、每个工具的调用：次数、失败次数、最后一次调用。从不记参数和结果。 | 不用改：只是记录 |

`models.json` 里的限额，都在**设置 → 权限与限额**里：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `limits.perArtifactPerHour` | `60` | 每个作品每小时真正调到模型的次数；`0` 表示不限。超出的那次以 `rate_limited` 拒绝。 |
| `limits.perSourcePerDay` | `500` | 每个用你自己密钥的来源，一天里真正调到它的次数，所有作品合计，按这台电脑的日期算；`0` 表示不限。超出的那次还没发给来源就以 `rate_limited` 拒绝。 |
| `limits.maxOutputTokens` | `16000` | 每次回答的输出上限。 |

每日限额管的是：一个页面，或者一个调用 daemon 的程序，一天里最多能用你的密钥花多少。次数从用量记录里数，重启不会清零，
同时来很多调用也不会超。一次提问中途用了几轮页面的工具，仍算一次。Agent 应用用它自己的订阅回答、没有密钥的来源，以及**测试**
都不计入。**设置 → 权限与限额**里能看到每个来源今天用了多少，用到 80% 和用完时有提醒。密钥要是被人拿走、在别处用，这个限额
管不着，只有服务商那边的消费上限管得住。

在**设置 → 模型**里选来源的模型和推理强度：

- 密钥来源：它的**默认**、**快速**和**强力**模型（点过**获取模型**后是可搜索的列表，否则直接输入），以及**推理强度**
  （`low`、`medium` 或 `high`，存为来源的 `effort`）。
- Agent 应用：点旁边的**更改**，为它的命令行打开同样的选择器。模型来自应用自己列出的清单（Cursor、GitHub Copilot、
  Codex；读一次保留一天，**刷新清单**重新读）或它建议的名字（Claude Code）；**推理强度**是它接受的级别（最高到 `xhigh`
  和 `max`）。清单里还没有的模型可以直接输入。留在**应用自己的默认**的项什么都不传，由应用自己的默认回答。存为
  `harness.<应用>`：`{"models": {"default": "claude-sonnet-5.5"}, "effort": "xhigh"}`；**恢复应用默认**会删掉它。
  应用通过命令行回答时才生效；通过适配器或 MCP 连接回答的应用用它自己会话里的模型，编辑器里会说明。
- 页面没指定推理强度时用你选的；页面自己指定了就用页面的。来源不接受的级别不传。页面的 **AI 模型**面板会显示应用当前的
  选择。
- 授权对话框里，来源列表下面也能为选中的来源选**默认模型**（可搜索）和**推理强度**。点“允许”时改动保存到这个来源，用它的
  其他页面也会跟着用；点**不允许**什么都不保存。通过适配器或 MCP 连接回答的应用在这里没有可选的。

### 网页搜索

声明了这项能力的页面，可以让模型一边回答一边搜索网页（`sample` 加 `webSearch: true`）。

- 只有你自己的 API key、并且用的是服务商自己的地址时才能搜索：OpenAI（`https://api.openai.com/v1`）和 Anthropic
  （`https://api.anthropic.com`）。Gemini 的 key、兼容的接口或代理、Agent 应用都不能搜，模型就凭它已知道的内容回答，
  不会发出任何搜索。
- **会多花钱。** 服务商在 token 之外，还按搜索次数从你的 key 扣费。一次调用最多搜 5 次，搜索失败了这里也不会自动重来。
  `limits.perArtifactPerHour` 和 `limits.perSourcePerDay` 数的是调用次数，不是搜索次数：调用到了上限的页面，搜索次数可能
  是它的五倍。账单靠服务商那边的消费上限来管。
- **搜索词会离开服务商**，发到外部的搜索服务，而模型是从页面发给它的内容里取搜索词的。不要在会搜索的页面里填私人信息。
- 授权对话框会写明这个页面可以让模型搜索网页。以前允许过、当时还没有声明搜索的页面（单独允许的、按类型允许的、或者
  **以后都允许**），会再问你一次。
- 有页面搜索过以后，**设置 → 用量**、**AI 模型**面板和 CSV（每行末尾的 `today_searches`、`month_searches`、
  `total_searches`）会显示服务商报告的搜索次数。
- 站点上的页面和内置编辑器从不搜索。

### 允许和撤销

- 页面第一次调用时，Open Artifacts 窗口里会弹出对话框：选一个来源，再选**允许这个页面**、**所有「<类型>」作品都允许**
  或**以后都允许，不再问**。**不允许**就拒绝。因类型或**以后都允许**而放行的页面不弹对话框，窗口会在顶栏下方提示，并带
  **管理**和**这个页面不允许**两个按钮。
- 窗口里的 **AI** 标记打开页面的 **AI 模型**面板（页面用到连接器后叫 **AI 模型和连接器**）：来源，今天、本月和累计的
  调用次数与 token，这一小时的调用次数和上限，最近的调用，**换来源**（只对这个页面），正在用的来源的**模型和推理强度**
  （默认模型可搜索；每次改动立即保存到这个来源，用它的其他页面下次调用时也会用），**撤销对这个页面的允许**（或撤销
  对它的类型、关掉「以后都允许」），连接器则每个都有**停止允许**。
- 连接器只按作品允许，从不按类型或对所有作品允许。允许之后，连接器标为只读的工具直接运行；其他调用每次都带着参数问你
  （**允许这一次**、**总是允许这个工具**、**允许所有声明的工具**）。
- 通过只读运行的命令行回答的 Agent 应用来源（Codex、Cursor：程序写的时候仍能读文件）一次只能允许给一个作品，而且只要还有
  别的来源能回答，就不会默认选它。通过 MCP sampling 回答的来源，允许的是当时回答的那个客户端；之后同一个应用换了别的客户端
  回答，会再问你一次。
- 改一个密钥来源时，只有类型和接口地址的源都没变，已存的密钥才会保留；改了其中任何一个，都要重新填密钥。来源从不跟随重定向
  （消息里会请你填最终地址）；接口拒绝密钥时用固定的说明，任何消息都不带密钥或它的一段。
- agent 没法替你允许任何东西：改来源、限额和许可的接口会拒绝来自 agent 会话内部的请求，agent 也不会替你编辑这些文件。

`open-artifacts doctor --harness <名字>` 有一项 `harness-generate` 检查（**Model source**）：这个应用现在能不能替页面
回答模型调用，走哪条路（它的适配器、它的 MCP 客户端，还是它的命令行）。它从不调用模型。

**在站点上**（自托管的 Open Artifacts），页面的模型调用同样用你自己的密钥，但密钥存在你的浏览器里、只属于你在这个站点
上的账户，由浏览器直接调用接口，从不经过站点的服务器（接口必须允许来自这个站点的调用，即 CORS）。选**只在这个标签页用，
不保存**，密钥就只留在这个标签页的内存里。你的许可和用量也存在浏览器里，退出登录会先忘掉这个账户的密钥。只有在这个站点上你自己拥有的作品里，才能按类型或对所有作品允许。站点的运营者可以
关掉这项功能，或限定可用的接口（[自托管](hosting.zh-CN.md)）。站点上的页面用不了连接器。

### 密钥存在哪里

你为模型来源、媒体来源和发送目标填的密钥都留在这台电脑上，存在系统自带的密钥库里：

| 系统 | 密钥存在 |
| --- | --- |
| macOS | 你的登录钥匙串，条目名是 **Open Artifacts** |
| 有桌面的 Linux | 密钥环（Secret Service，如 GNOME Keyring、KWallet），通过 `secret-tool` 存取（Debian 和 Ubuntu 的包名是 `libsecret-tools`） |
| Windows | 仍在文件里，但已用你的 Windows 账户加密（DPAPI） |

`models.json` 和 `send.json` 里原来放密钥的地方换成一个引用：`oskey:…#wxyz`，或者带着密文的 `dpapi:…#wxyz`。末尾四个字符是
密钥的最后四位（密钥至少 12 个字符才有），给列表显示用。写成 `${ENV_VAR}` 的密钥原样不动。

- **以前存下的密钥**在 daemon 启动时搬过去：每一个先存进密钥库，再读出来比对，对得上才替换文件里的那份。中间哪一步失败，
  文件都保持原样。`<主目录>/logs/daemon.log` 里记一行，不含密钥。
- **没有密钥库**（通过 SSH、没有桌面的服务器、CI）、密钥库锁着，或者没有回应时，密钥存在权限 `0600` 的文件里，和 0.41.0 及更早的
  版本一样。**设置 → 模型**的 **key 的保存位置**和 `open-artifacts doctor` 会说明这一点和原因。
- **密钥库给不出密钥**时，那个来源会失败，并提示重新填写。这个版本从不把引用本身发给服务商。
- 删掉来源或目标，或者换了密钥，旧的那个会从密钥库里删掉。`<主目录>/key-store.json` 记着哪些条目属于这个主目录，不含密钥。
- 引用换一台电脑就没用了。把整个文件夹拷过去，或者恢复了旧的 `models.json`，都要重新填密钥。
- 想让密钥留在文件里：`open-artifacts config set keyStorage file`。

**它防得住什么，防不住什么。** 备份、同步盘、打包给别人排查问题的日志，或者到处搜集配置文件的程序，不会再顺手带走你的密钥。
它只是把门槛抬高了一些：以你的身份运行的程序，照样可以像 Open Artifacts 一样去问密钥库。所以还要做到：

- 给 Open Artifacts **单独建一个密钥，并在服务商那里设好消费上限**。密钥在哪里被用，这个上限都有效；出了事只停掉它，不影响别的。
- 每日限额设得接近你平时的用量。
- 装过信不过的东西，就去服务商那里把密钥停掉。只在这里删除不够。

**仍然存在文件里的**（权限 `0600`，只有你能读）：飞书和 Google 的登录（`send-tokens.json`）、各个站点的登录，以及 daemon 自己的
令牌（`daemon.json`）。

**旧版本用不了这些密钥。** 这台电脑上的应用共用一个 daemon，由它们带来的运行时里最新的那个启动，所以带着旧版本的应用平时
用的也是新的。只有两种情况会跑旧版本：你用 `open-artifacts runtime pin` 固定了它，或者新版本在这里启动不了。旧版本会把引用当成
密钥发出去，服务商回答密钥无效。它保存模型或媒体设置时，还会丢掉每日限额，之后按默认值算。所以，退回 0.41.0 或更早的版本之前，先运行：

```bash
open-artifacts config set keyStorage file    # 用新版本运行：密钥回到文件里
```

已经退回去了，就换回新版本再运行这条命令，或者重新填一遍密钥。

**没有哪个服务器保存你的密钥。** 这是项目[一直不变的规则](../AGENTS.md#security-rules-that-stay)：任何站点，包括官方站点，都不接收、
不保存、也不返回它们。在站点上，密钥只留在你的浏览器里（见上文）。

### 媒体：声音、图片和视频

有些作品要用到 Open Artifacts 自己做不出来的媒体：Motion 影片的配音、一段录音的转写、幻灯片、文档、设计稿或白板上的图片。
agent 用作品的 `media` 动作来要，每一种由谁来做由你决定：这就是**媒体来源**。来源生成的文件作为上传存进作品；来源和它的
密钥都不进作品。

| 种类 | 生成什么 | 最常用它的内置类型 |
| --- | --- | --- |
| 语音合成（`speech`） | 每行文字一段音频；来源给得出时，带每个词的时间 | Motion |
| 语音转写（`transcript`） | 一段录音的文字，分成带时间的片段 | Motion；任何类型都可以用它把一段录音或视频变成作品内容 |
| 图片生成（`image`） | 按提示词生成图片，或者按给的参考图改一张图 | Slides、Docs、Design、Whiteboard |
| 配乐（`music`） | 按提示词生成一段音乐，长度可以指定，要求时只有乐器、不带人声 | Motion（铺在影片下面）、Page |
| 音效（`sfx`） | 按提示词生成一段短声音（关门、雨声、人群），来源支持时可以无缝循环 | Motion（放在节点上）、Page |
| 视频生成（`video`） | 按提示词生成一段短视频，来源支持时从你给的图片开始 | Motion（素材）、Slides、Docs、Page |

视频要几分钟，也比别的贵：agent 的调用马上按任务回答，结果稍后送到；一次运行最长 30 分钟（其他种类 10 分钟；连接器里的工具每次调用
另外最多等 10 分钟，借来的服务器 2 分钟，见下）；除非你另设限额，
每个作品每小时最多 4 次视频调用、10 次配乐调用（其他种类 30 次）。

这台电脑上的任何作品都可以要任何一种。agent 每次拿到一个类型的说明时（新建作品、接手作品、读一个类型），说明开头都有一小节，
写明现在哪几种有来源、各能做什么，agent 在动笔之前就知道。agent 所在应用自带的工具排在前面（比如 Codex 自己就能生成图片，
不另外花你的钱），它做不到的（参考图、选定的声音、词时间）由你的来源来做；你也可以让某一种总是用自己的来源（下面的**优先用**）。
两样都没有时，agent 有别的工具就用，没有就不用它（影片把字打在画面上；其他类型自己画，或者不放图）。在另一台电脑上运行的类型没有这些：媒体只在这台电脑上生成。

来源有这几种：

- **providers 包里的一个 provider**：`openai`（语音、转写和图片，来自 OpenAI，或者在你给的地址上提供同样 API 的服务）、
  `elevenlabs`（带词时间的语音、转写、配乐和音效）、`gemini`（图片、Lyria 配乐和 Gemini Omni Flash 视频）、`ark`（火山方舟的
  Seedance 视频），或者 `speech-sdk`（经 Speech SDK 库接更多厂商的语音）。OpenAI 不做配乐、音效和视频：它的视频接口已经下线。
  Open Artifacts Desktop 自带这个包；命令行安装的 Open Artifacts 在第一次运行 provider 来源时从 npm registry 下载它，
  `open-artifacts media install` 现在就下载（见[包从哪里来](integrating/media.zh-CN.md#内置来源providers-包)）。
- **你自己的程序**：本机上的模型、你们公司的服务，任何能按媒体命令协议作答的程序（见[编写媒体来源程序](integrating/media.zh-CN.md)）。
- **智能体应用**：它的适配器用应用自己的模型和额度生成媒体（`harness:<name>`，见[用你应用自己的模型生成媒体](integrating/media-adapter.zh-CN.md)）。
  应用连着时，它出现在它能做的那几种的来源列表里；没连上时显示为灰色并写明原因。它不用添加也不用删除，随应用而来。
- **连接器里的工具**：`connectors.json` 里某个 MCP 服务器的一个工具，或者智能体应用借出的服务器（`host:<名字>`）的一个工具，比如
  ElevenLabs 的 `text_to_speech`、`text_to_sound_effects`、`compose_music`，MiniMax 的 `text_to_image`、`generate_video`。一份对应方式
  写明请求里的哪个值放进工具的哪个参数、文件从哪里拿回来；一些官方服务器的工具自带现成的对应方式，你也可以自己写（见
  [连接器里的工具](integrating/media.zh-CN.md#连接器里的工具)）。绑定它就是你的同意：Open Artifacts 为生成媒体调用这个工具，而且只调用它
  （以及对应方式里列声音用的、或问长任务进度用的那个工具：MiniMax 的视频交了任务后用 `query_video_generation` 问到做好为止，不超过
  视频的 30 分钟时限），不逐次询问；页面调用时仍然先问你，和其他来源一样。工具一次只做一段时，要几段音效或配乐就调几次，其中一段
  失败不影响别的。即使 HTTP 服务器在处理期间不发送任何数据，每次调用也可以等到 10 分钟。智能体应用借出的服务器最多等 2 分钟。
  用借出的服务器一次生成配乐或视频时，设置页、`media add` 和 doctor 会提醒你。超时后，错误信息会写明触及哪个上限，以及服务可能已经计费。
  密钥由连接器自己保管。连接器不存在、被关掉，或者借出它的应用没连上时，这个来源显示为灰色并写明原因，调用也会这样回答。

一次调用由谁来做，按这个顺序：给这个作品选的来源（作品页面的 AI 模型面板）、创建这个作品的会话所在的智能体应用（前提是它能做
这一种；用的是应用自己的模型和额度，不另外花你的钱）、这里给这一种选的来源。某一种的**优先用**选了**总用这里的来源**时，这里的
来源排在应用前面。除非你选了别的应用，否则不会花它的额度。你选的应用没连上时，调用失败并说明原因，
不会换别的来源顶替。

在首页的**设置 → 模型**里，**媒体**一组每种一行：**语音合成**、**语音转写**、**图片生成**、**配乐**、**音效**和**视频生成**。每一行显示现在由哪个来源来做，
并注明「会把内容发给 …」或「在这台电脑上运行」，没有来源时显示**未设置**；来源的密钥来自一个没设的环境变量时有警告；还有
「用到它的类型：…」，也就是 `artifact-type.json` 里写了这一种的类型。在一行里你可以：

- 在列表里选这一种用哪个来源，或者选**无**；
- 选**优先用**什么：**Agent 应用自带的工具**（默认：应用自带这一种的工具时先用它，它做不到的再用这个来源）或者**总用这里的来源**
  （这一种全都由这里来做，不用 agent 自带的工具，也不用它所在应用的适配器）。只有你能改：agent 会话里会被拒绝；
- **测试**：真的调用一次，很短，服务可能会收一点费。语音来源读一句话，页面播放出来；图片来源画一张简单的草图，页面显示出来；
  转写来源转写一秒静音，页面显示它听到了什么；配乐来源生成几秒钢琴，音效来源生成一声轻响，都会播放出来。视频来源只问它能做什么：
  测试一段视频要几分钟还要花钱，所以第一次真正的调用就是它的测试。什么都不保存，也不计入用量；
- **添加**来源，分两步。第一步选**服务商**还是**我自己的程序**，以及它能做什么。第二步填名字、密钥（**用环境变量**，只保存
  `${NAME}`；或者**粘贴 key**；你自己的程序可以不要密钥）、可不填的**服务地址**（代理或兼容的服务）、每一种的模型，语音还要
  选声音（**读取声音列表**会列出账户里的声音），以及要不要马上让它成为各种类的来源。保存之前，能做几种的来源每一种都有一个
  测试按钮（**测试语音合成**、**测试图片生成**）。更换模型或声音会清除对应种类的测试结果。每种媒体的第一个来源会成为默认来源。
  这台电脑上还没有服务商组件时，点击**下载服务商组件**即可安装。
- **连接器里的工具**是添加第一步的第三个选项：选连接器（`connectors.json` 里的，或者应用此刻借出的）和它的一个工具；有现成对应方式的
  工具直接用它，种类也跟着它（列出时带上它做的种类，比如 **ElevenLabs (MCP) · 音效**；要再问另一个工具的会说明）；没有的就写你自己的
  对应方式（JSON）。工具不需要参数时，在相应种类下填 `"args": {}`。向导会取消勾选对应方式不支持的种类。重新选择现成的对应方式会清除自定义参数。
  密钥和服务地址由连接器保管。第二步只需设置名称和传给工具的模型、声音。对应方式指定了列出声音的工具时，可以点击**读取声音列表**。
  列出工具时会启动这些连接器。
- 采用建议：某一种还没有来源、而某个通常放 provider 密钥的环境变量已经设了（`OPENAI_API_KEY`、`ELEVENLABS_API_KEY`、
  `GEMINI_API_KEY` 等）时，这一行会问要不要用那个服务商。点**使用**之前，这个密钥不会被使用。

要用豆包 Seedream 生成图片，选 `openai` 兼容接口，只勾选**图片生成**，**服务地址**填
`https://ark.cn-beijing.volces.com/api/v3`，模型填火山方舟提供的模型 ID，例如 `doubao-seedream-5-0-flash-260915`。
Seedream 5.0 Flash、5.0 Pro 和 5.5 在这里支持 16:9 横图和 9:16 竖图。素材来源记录会保留模型 ID 和请求的宽高比。

下面的**媒体来源**一组列出你存的所有来源，每个都有**编辑**和**删除**（智能体应用不在这里列出）。删掉一个来源后，它负责的那几种就没有来源了，直到你另选。
站点上这两组都是你这个浏览器里的，**删除**换成**忘掉**：见[站点上的媒体](#站点上的媒体)。

#### 页面或编辑器生成的媒体

声明了 `media` 的页面、请求了它的编辑器，可以在你使用时自己生成语音、转写、图片、配乐、音效和视频（agent 的调用从来不问）。每一种第一次调用时，
Open Artifacts 窗口里会弹出对话框：写明哪个作品、哪一种、由哪个来源生成，以及这个来源会不会把收到的内容发到这台电脑以外。
**允许这个页面**只放行这种媒体和当前来源。**不允许**会阻止这个页面的所有媒体请求，直到你在 **AI 模型**面板允许它再问。
只问作品的主人，访客的视图没有媒体。站点上见[站点上的媒体](#站点上的媒体)。

点作品标题打开菜单，选 **AI 模型**，或者点顶栏的 **AI** 标记。只用过媒体的作品会显示 **AI · 媒体** 和今天的媒体调用次数。
文本模型的调用和 token 单独统计。**语音、转写、图片、配乐、音效和视频**一节按种类显示调用次数、字符数、秒数和图片张数。
音频时长最多显示两位小数。窄屏上显示累计用量。每一种媒体还可以单独查看和设置以下两项。

- 只对这个作品生效的来源（包括 agent 的调用）：**默认（<来源>）**，或者你的某个来源，其中也有智能体应用（`harness:<名字>`）；
  现在用不了的来源是灰的。换了来源，页面下次调用这一种时会再问；
- 页面能不能用：「页面可以使用（<来源>）」「页面会先问你」或「不允许」，旁边有**收回**，收回后页面会再问。

你允许过什么记在 `grants.json` 的这个作品下（`media.allow`，按种类，带着当时允许的来源；以及 `media.denied`）；每个文件是怎么
生成的（种类、来源、模型、谁要的、请求里可重做的部分，从不含密钥）随作品保存，在 `_blobs/media-provenance.json` 里。它还记下是谁做的：你的某个来源，还是 agent 所在的应用用自带工具做的。
编辑器里的 **Regenerate image…** 和 **Record this line** 据此决定：你的来源做的直接用它重做，agent 的应用做的交回给 agent。

命令行里也一样：

```text
open-artifacts media [list] [--json]                  who makes speech, transcripts, pictures, music, sound effects and video
open-artifacts media add <name> --provider <p> [--kinds speech,transcript,image] [--key-env NAME | --key-stdin]
                     [--base-url URL] [--model M] [--voice V] [--label L] [--default]   a source of the providers package
open-artifacts media add <name> --kinds <kinds> [--key-env NAME | --key-stdin] [--label L] [--default] -- <program> [args…]
                                                      a source that runs your own program
open-artifacts media add <name> --server <connector> --tool <tool> [--kinds <kinds>] [--preset P | --map-file F] [--label L] [--default]
                                                      a source that calls one tool of a connector (or host:<name>)
open-artifacts media tools [<connector>] [--json]     the connectors' tools a source can bind, and the shipped mappings
open-artifacts media use <kind> <name>|harness:<app>|none   the source of a kind (speech, transcript, image, music, sfx, video)
open-artifacts media prefer <kind> app|source         the agent app's own tool first (the default), or always your source
open-artifacts media remove <name> | limit <kind> <n> [--daily] | install
open-artifacts media test <name> [--kind <kind>] [--text <words>] [--out <file>]   one short real call
```

```bash
open-artifacts media add sounds --provider elevenlabs --kinds music,sfx --key-env ELEVENLABS_API_KEY
open-artifacts media add clips --provider gemini --kinds video --key-env GEMINI_API_KEY
open-artifacts media limit video 2                    # 每个作品每小时 2 次视频调用
open-artifacts media add eleven --provider elevenlabs --key-env ELEVENLABS_API_KEY   # 语音和转写
open-artifacts media add pictures --provider openai --kinds image --key-env OPENAI_API_KEY
open-artifacts media add openai-voice --provider openai --kinds speech --key-env OPENAI_API_KEY
open-artifacts media use speech openai-voice          # 以后用 OpenAI 的声音，不用 ElevenLabs 的
open-artifacts media test eleven --kind speech --out ~/test.mp3
open-artifacts media limit image 10                   # 每个作品每小时 10 次图片调用
open-artifacts media limit image 50 --daily           # 每个用密钥的来源每天 50 次图片调用，所有作品合计
open-artifacts media prefer image source              # 图片都用你的来源，不用 agent 应用自带的工具
open-artifacts media tools                            # 列出连接器和它们的工具
open-artifacts media add eleven-mcp --server elevenlabs --tool text_to_speech   # 按工具名自动用现成的对应方式
```

- 密钥从不写在命令行上。`--key-env NAME` 存成 `${NAME}`，daemon 在来源运行时读这个变量，所以要在 daemon 启动的地方设好它。
  `--key-stdin` 从标准输入读密钥，存到[密钥该在的地方](#密钥存在哪里)。
- 不给 `--kinds` 时，provider 来源做这个 provider 能做的所有种类（要这台电脑上有 providers 包才知道是哪些）。`--model`
  设这个来源每一种的模型，`--voice` 设语音的声音，`--default` 让它马上成为它那几种的来源。
- `media add --server … --tool …` 有同名工具的现成对应方式时就用它（有几个时用 `--preset` 选），或者用 `--map-file` 给你自己的；
  不给 `--kinds` 时，种类就是对应方式能做的那些。它不收密钥。`media tools` 列出现成的对应方式、它们的工具和种类（以及长任务要问的
  那个工具），`open-artifacts doctor` 也会写出那个工具。
- `media test` 打印成没成功、模型、秒数和文字；`--out` 把那段音频或那张图写到文件里。
- `media list`（或 `media --json`）显示的和设置页一样：每一种由谁来做、各个来源、建议，以及 providers 包在哪。其余的都由你来做：
  在 agent 会话里会被拒绝，daemon 对应的接口也会拒绝，不管 [Agent 权限](#agent-权限)是哪一档。

`models.json` 里是这样：

```json
{
  "media": {
    "sources": {
      "eleven": { "provider": "elevenlabs", "kinds": ["speech", "transcript"], "apiKey": "${ELEVENLABS_API_KEY}", "speech": { "voice": "<voice id>" } },
      "pictures": { "provider": "openai", "kinds": ["image"], "apiKey": "${OPENAI_API_KEY}", "image": { "model": "gpt-image-2.6-sunburst", "models": { "draft": "gpt-image-2.6-flare" } } },
      "mine": { "command": ["node", "/path/to/my-source.mjs"], "kinds": ["speech"], "timeoutMs": 120000 },
      "minimax-pictures": { "tool": { "server": "minimax", "name": "text_to_image" }, "preset": "minimax-image", "kinds": ["image"] }
    },
    "default": { "speech": "eleven", "transcript": "eleven", "image": "pictures" },
    "limits": { "image": 10 },
    "dailyLimits": { "image": 50 },
    "prefer": { "image": "source" }
  }
}
```

| 键 | 含义 |
| --- | --- |
| `sources.<名字>` | 一个来源，名字用字母、数字、`.`、`-` 和 `_`（最多 64 个）。用量记录里写的就是这个名字。 |
| `provider` 或 `command` | 二选一（或者下面的 `tool`）：providers 包里的一个 provider，或者你的程序和它的参数（一个列表，从不经过 shell；`~`，以及以 `~/` 开头的程序或参数，指你的主目录）。 |
| `kinds` | 它做的种类。 |
| `tool` | 代替 `provider` 或 `command`：`{server, name}`，连接器（`connectors.json` 里的名字，或 `host:<名字>`）和工具。配 `preset`（现成对应方式的名字）、`map`（你自己的，按种类写）或者两个都有（你的盖在现成的上面）。没有 `apiKey` 和 `baseUrl`：连接器有它自己的。 |
| `apiKey` | 代表[密钥库](#密钥存在哪里)里那个密钥的引用、密钥本身，或者 `${ENV_VAR}`。来源从环境变量 `OPEN_ARTIFACTS_MEDIA_KEY` 拿到它，从不放在它的命令行上。 |
| `baseUrl` | 厂商服务的另一个地址（代理、兼容的服务）。 |
| `label` | 列表里显示的名字。不写时，服务商来源显示服务商的名称，你自己的程序显示来源名。 |
| `timeoutMs` | 一次运行最长多久：1,000 到 1,800,000 毫秒；不写就是 10 分钟（视频 30 分钟）。任何一种都不会超过它自己的时限。连接器里的工具：每次调用另外最多等 10 分钟，`host:` 服务器 2 分钟。 |
| `speech`、`transcript`、`image`、`music`、`sfx`、`video` | 这一种的设置：`model`；`models: {draft?, standard?, high?}`（图片请求的 `quality` 从中挑一个，`standard` 没设时用 `model`）；`voice`（语音）；以及来源要读的其他东西。 |
| `options` | 来源要读的其他东西。 |
| `default.<种类>` | 每一种的来源。没有的那一种就是没有来源，agent 不用它。 |
| `prefer.<种类>` | `source`：这一种全都用你的来源，排在 agent 应用自带的工具和它的适配器前面。不写（`app`）：先用 agent 应用自带的工具。 |
| `limits.<种类>` | 每个作品每小时的调用次数：不写是 `30`（配乐 `10`，视频 `4`），`0` 表示不限。同一个作品同一种最多 2 个同时在跑、4 个在等；再多的以 `rate_limited` 拒绝。 |
| `dailyLimits.<种类>` | 每个用你自己密钥的来源每天的调用次数，所有作品合计：不写是这一种每小时限额的十倍，`0` 表示不限。超出的那次还没发给来源就以 `rate_limited` 拒绝。Agent 应用自己的来源和没有密钥的来源不计入。两种限额都在**设置 → 权限与限额**的**媒体限额**里，旁边有今天的次数。 |

这个文件的规矩和模型来源一样：权限 `0600`，密钥存在密钥库里，也可以写成 `${ENV_VAR}`，没有哪个接口会返回密钥（列表里只显示最后四个字符，
或者变量名和它现在有没有设）。编辑时没给密钥、`options` 或 `timeoutMs`，就保留原来的；但来源的 provider、地址或命令改了，已存的密钥就不保留，要重新给。

每次媒体调用在 `usage/models.jsonl` 里记一行，带它的 `kind` 和 `units`：`chars`（读了多少字符）、`seconds`（生成了多少秒
音频或视频，或听了多少秒音频）、`images`（生成了几张图），视频还有 `pixels`（每段的宽乘高，加起来）。从不记文字、音频、提示词和
密钥。它们单独合计（**设置 → 用量**里每个作品的模型调用下面；用量汇总里的 `media`：每一种今天、本月和累计的调用次数、字符数、
秒数、图片张数和像素数），从不算进模型调用里。测试不计入。

CSV 保留原来的文本模型列，再为列表里用过的每种媒体追加今天、本月和累计用量列，例如 `today_media_speech_chars`、
`month_media_music_seconds` 和 `total_media_image_images`。作品没用过的种类填 0。整个作品库都没有媒体调用时，列保持不变。

agent 怎么用来源、没有来源时怎么办，见 [Agent 使用指南](agent-guide.zh-CN.md#声音图片和视频media)。

#### 站点上的媒体

在站点上（自托管的 Open Artifacts），页面或编辑器的媒体为作品的所有者和编辑者生成，在他们自己的浏览器里。其他人调用会被拒绝。
站点首页的**设置 → 模型**里，**媒体**一组每种一行；在那里**添加**时填服务商、它的地址和密钥。密钥存在你的浏览器里，只属于
这个站点和这个账户，和站点上的模型密钥一样：可以**只在这个标签页用**、可以**忘掉**，退出登录会先忘掉它。由你的浏览器直接调用
服务商，站点看不到密钥。网页用不了的会标为不可用，并写明原因：Speech SDK、OpenAI 自己的语音模型（回答 `/audio/speech`
的地址可以用）、你自己的程序、连接器里的工具。配乐和音效在站点上也能生成，用 ElevenLabs（两种都有）或 Gemini（配乐）；
每段都是作品的上传文件，秒数从文件本身读出。视频在站点上不生成：一段要几分钟，其间关掉标签页会丢掉已经付过钱的片段，站点
也不会让一个任务跑那么久。它那一行写明这一点，没有**添加**，调用会被拒绝（`unsupported`）：请作品的 agent 在电脑上生成，
用 Link 发布的作品同步时会把它带到站点上。站点有自有来源（主机插件）时，它生成的那几种在对应的行里写着它的名字：这几种不用你的密钥、
先用它，并受站点的每小时限额约束。授权对话框、限额和用量和这台电脑上一样，按浏览器和账户分别记（**设置 → 用量**）：没设时，
每种每小时的上限是配乐 10 次、视频 4 次、其他 30 次；用密钥的来源在那里同样有[每日限额](#媒体声音图片和视频)。站点的
运营者可以关掉你自己的密钥，或限定可用的地址（[自托管](hosting.zh-CN.md#生成媒体的页面和编辑器)）。

### 发送目标

**发送目标**是文档可以从页面直接发过去的地方：微信公众号的草稿箱、飞书或 Lark、Google Docs、博客或网站，或者你自己的程序。每种服务怎么设置，见
[发送文档](send.zh-CN.md)。在**设置 → 发送目标**里设置，也可以在终端里：

```bash
open-artifacts send targets                              # 看设置了哪些；给程序用加 --json
open-artifacts send targets add mp --provider wechat --set appId=wx… --secret-env WECHAT_APP_SECRET
open-artifacts send targets add fs --provider feishu --set region=lark --set appId=cli_… --secret-stdin
open-artifacts send targets add my-blog --provider micropub --set endpoint=https://example.com/micropub --secret-env BLOG_TOKEN
open-artifacts send targets add posts --set folder=/Users/me/posts -- node ~/bin/to-blog.mjs
open-artifacts send targets set mp --label "我们的公众号"   # 修改；没写的保持不变
open-artifacts send targets set fs --agent-may-send on   # 你让 Agent 发时，它可以发到这里；off 收回
open-artifacts send targets test mp
open-artifacts send targets check my-blog                # 只用于博客或网站：每样都试一遍，会在那边留下一篇测试文章
open-artifacts send targets signin fs                    # 在浏览器里打开对方的登录页
open-artifacts send targets remove mp
```

密钥从不写成参数，那样别的程序看得到。`--secret-stdin` 从标准输入读取并保存；`--secret-env 名字` 只保存名字，每次用时从 daemon 的
环境变量里读。改了地址或应用 ID，保存的密钥会一起清掉，免得它自己跑到新地方去：需要重新填。

Agent 读取本地文档时，能看到哪些目标接收这种文档、有没有权限发送。**允许 Agent 发到这里**（`--agent-may-send`）默认关闭，目标仍然可见。
打开后，不管 [Agent 权限](#agent-权限)是哪一档，Agent 都能按你的要求发到那里。换账号或程序会自动关掉这个开关。
公众号没有这个开关。Agent 总能把文档存进草稿箱，只有你能发布
（见[让 Agent 替你发](send.zh-CN.md#让-agent-替你发)）。

`--set` 的名字：`wechat` 有 `appId` 和 `apiBase`，`feishu` 有 `region`、`appId` 和 `folder`，`google` 有 `clientId`，`micropub`（博客或网站，
密钥是它的令牌）有 `endpoint`；你自己的程序用什么名字都行（见[编写发送文档的程序](integrating/send-program.zh-CN.md)）。程序也可以有密钥，
`--format` 选交给它哪种文件。

`check` 是给写网站接口的人用的。它会传文件、新建一篇文章、读出来再更新，每一步打印一行（见[试一试](integrating/blog-endpoint.zh-CN.md#试一试)）。
这篇文章会留在网站上。网站没有写明支持草稿时，它可能会公开，所以要加上 `--publish` 才会继续。

| 文件（在 `~/.agents/open-artifacts/`，或 `$OPEN_ARTIFACTS_HOME`） | 内容 |
| --- | --- |
| `send.json` | 目标、代表[密钥库](#密钥存在哪里)里那些密钥的引用（或密钥本身），是否允许 Agent 发送（`agentMaySend`），还有上次测试时发现的、网站用来收文件的另一个域名（`mediaHost`），权限 `0600`。页面、agent 和列表都拿不到密钥，只显示最后四位 |
| `send-tokens.json` | 飞书和 Google 的登录，权限 `0600`。**退出登录**或删除目标会删掉它 |
| `send/<作品 id>.json` | 发到过哪里：标题、填过的内容、那边文档的 id，下次发送靠它更新。作品在回收站里时仍然保留 |

发送由这台电脑上的 daemon 完成。站点上的作品，从发布它的那台电脑上发送。[通过 HTTPS](#通过-https-打开自己的作品库) 可以发送、修改目标，
但登录要在这台电脑上做：对方会让浏览器回到这台电脑自己的地址。

## 通过 HTTPS 打开自己的作品库

想在私有网络里的另一台设备上继续工作，可以直接启用内置的 HTTPS 入口。原来的 daemon 仍然读写原文件，无需部署站点或上传作品。
**登录后的浏览器可以管理整个作品库**，包括删除作品、更改 Agent 权限、安装类型和启动 Agent 会话。给别人看作品请用[分享面板](sharing.zh-CN.md)。
编辑器使用作品库所在电脑上的模型和媒体来源，授权提示和限额也和在那台电脑上操作时一样。

1. 选择**专用**的 IP 或域名，上面不要有别的服务。浏览器会把登录 Cookie 发给这个地址上的每一个 HTTPS 服务，不分端口，
   拿到 Cookie 就等于拿到你的作品库。要让设备[保持登录](#在一台设备上保持登录)时，这一点更重要。
   准备另一台设备信任、覆盖该域名或 IP 的证书，把 PEM 格式的证书链和私钥保存在运行 Open Artifacts 的电脑上。
   不想另外跑服务，可以用这两种办法拿到证书：
   - [mkcert](https://github.com/FiloSottile/mkcert)：`mkcert 192.168.1.20` 会生成 `192.168.1.20.pem` 和
     `192.168.1.20-key.pem`。其他设备要先信任一次 mkcert 的根证书（`mkcert -CAROOT` 显示它在哪里）。
   - 在 [Tailscale](https://tailscale.com/kb/1153/enabling-https) 网络里，`tailscale cert <机器名>.<tailnet>.ts.net`
     生成所有浏览器都信任的证书。用这个名字作 `--name`，用这台机器的 Tailscale IP 作 `--host`。
2. 在这台电脑上用自己的终端运行下面的命令，换成你的地址和路径。证书覆盖 IP 时可以省略 `--name`，直接用 IP 打开。
   监听所有网卡（`--host 0.0.0.0` 或 `--host ::`）时必须提供 `--name`。用防火墙把访问范围限制在受信任的设备内。

```bash
open-artifacts access enable --host 192.168.1.20 --name library.example.com --cert /path/fullchain.pem --key /path/key.pem --port 4840 --last-port 4899
```

3. 在另一台设备的浏览器里打开命令显示的 HTTPS 地址，输入登录码。登录码是四个一组的 12 个字符（比如 `7K2M-Q9XD-4HTR`，
   不区分大小写，空格也可以），5 分钟内有效，只能使用一次，输错 5 次就作废；重新获取也会让前一个未使用的码失效。
   每次登录最长保持 12 小时，daemon 重启也会让它结束，除非勾选了[在这台设备上保持登录](#在一台设备上保持登录)。
   请勿把登录码发给 Agent 或放进网址里。

```bash
open-artifacts access status            # 查看地址和当前使用的端口
open-artifacts access code              # 获取新登录码
open-artifacts access devices           # 查看已登录的浏览器
open-artifacts access logout <设备>     # 让其中一个退出登录
open-artifacts access disable           # 断开所有远程浏览器并关闭入口
```

**设置 → 权限与限额 → 远程访问**会显示是否开启、可复制的地址和获取登录码的命令；保存的入口没能恢复时，也会写明原因。

### 在一台设备上保持登录

在自己的手机或平板上，可以在登录页勾选**在这台设备上保持登录**。这个浏览器会一直保持登录，daemon 重启也不受影响，
直到连续 30 天没有使用。这个选项默认不勾选，第一次登录仍然要输入登录码，30 天不能修改。别人也会用的设备不要勾选。

在运行 Open Artifacts 的电脑上，**设置 → 权限与限额 → 已登录的设备**和 `open-artifacts access devices` 会列出每个已登录的
浏览器、上次使用的时间，以及是否保持登录。点那里的**退出登录**，或运行 `open-artifacts access logout <设备>`，就能让其中一台
立即退出，并关掉它打开着的页面，手机丢了就这样做。名称取自浏览器自己报告的信息，iPad 上的 Safari 可能会显示成 Mac。
远程设备看不到这个列表，只能在自己的设置里点**退出登录**让自己退出，其他设备仍然保持连接。Agent 不能查看这个列表，也不能让设备退出。

登录失效后，开着的作品页面会在顶部说明。点那里的**登录**，在新打开的标签页里输入新的登录码，再回到原来的页面，它会自己保存你的改动。

作品库的默认端口是 4840。默认可用后续 1024 个端口（最大 65535）按需打开编辑器。
每个类型的编辑器和每个隔离的网页都使用独立来源，分配时会跳过已占用的端口，重启后保留分配记录。
两台设备之间要能通过原端口号访问指定范围。自定义服务需支持按名称访问（`localNames`）。只想转发一个端口可以用下面的 SSH 方式。

远程访问默认关闭。开启后 daemon 会保持运行，将地址、端口范围和证书路径保存在 Open Artifacts 主目录下的 `owner-access.json`，
在 `owner-ports.json` 中保存来源分配。重启 daemon 后自动恢复监听，所有登录码和没有选择保持登录的会话都会失效。
开着的页面会留住没保存的改动，等这个浏览器登录后，它会自己保存。
`owner-devices.json` 保存选择了保持登录的设备，里面只有名称、两个日期和 Cookie 的哈希值，不能用来登录。
如果证书或端口不可用，可以用 `access status` 查看原因，本机仍可正常使用。证书在原路径续期后，重启 daemon 即可。
要换地址、端口范围或证书路径，先关闭再重新启用，所有设备都会退出登录。
原有回环端口、CLI、MCP 和 Harness 接口仍只供本机使用。所有 `access` 命令均支持 `--json`。

## 从另一台电脑打开：只要一个端口

Open Artifacts 跑在你不在跟前的电脑上（没有屏幕的服务器，用 SSH 或 Tailscale 这样的私有网络连过去）时，你在自己电脑的
浏览器里经一个转发的端口打开它的页面。一个端口就够了，就是 daemon 的端口（`serverPort`，没改过就是 4800）：首页、每个
作品的页面和每个内置类型的编辑器都经过它。

```bash
ssh -N -L 4800:127.0.0.1:4800 you@server      # 在你的电脑上运行，然后打开 http://127.0.0.1:4800/
```

你这边换一个端口也一样（`-L 4801:127.0.0.1:4800`，然后打开 `http://127.0.0.1:4801/`）：页面跟着浏览器用的端口走。通过 SSH 转发时，
请在浏览器里使用 `127.0.0.1` 或 `localhost`。需要用私有网络地址直连时，请用 [HTTPS](#通过-https-打开自己的作品库)。
有些 Agent 应用（如 DeepSeek Harness 的 `dsh web`）在自己的网页里嵌入 daemon 的页面，使用 daemon 的原地址。
这时两边要用同一个端口号，应用自己的端口另外转发。

每个类型的编辑器、每个页面仍各用自己的源：`<类型>.type.localhost` 和 `<作品 id>.frame.localhost`。浏览器把这些名字送到
回环地址，所以它们也走这条转发，daemon 再交给类型的服务器。一个页面存在浏览器里的东西，别的页面读不到。

- **转发就是钥匙。** 谁连得上转发的端口，谁就是整个作品库的主人，和坐在服务器前一样。让它只在你电脑的回环地址上，
  `ssh -L` 不另给地址时就是这样。
- **自己启动程序的类型**（`entry.start`）：程序在就绪行里说它认名字（`localNames: true`；`@openartifactsai/server-sdk`
  的 `serve()` 设了 `localNames` 选项就会说）时，也经 daemon 的端口；否则页面在程序自己的端口上，要单独转发，和指向本机
  地址的 `entry.url` 一样。
- **编辑器存在浏览器里的东西会从头来一次**（上次看到第几页、面板宽度）：它们属于编辑器新的源。作品本身是服务器上的
  文件，不受影响。
- **想回到**每个类型服务器各用自己端口的地址，启动 daemon（或启动它的 agent 应用）时设
  `OPEN_ARTIFACTS_EDITOR_ADDRESSES=ports`。
- 服务器没有屏幕时，在页面里导出的文件进你浏览器的下载（[导出的文件存到哪里](artifact-types.zh-CN.md#导出的文件存到哪里)）。
  要分享给同一网络里的其他人，用分享面板里的**这个网络**（[分享](sharing.zh-CN.md)）。

## 检查：`open-artifacts doctor`

```bash
open-artifacts doctor --harness claude-code      # 在项目里运行；--workspace <dir> 指定另一个文件夹
```

它的检查里有七项和这一页有关：

| 检查 | 说明 |
| --- | --- |
| `home-workspace` | 你的 Open Artifacts 文件夹，以及它能不能写（还没建出来不算问题）。不能写时失败。 |
| `artifacts-location` | 这个应用在这个文件夹里的会话把新作品放在哪，是谁选的。位置是你的 Open Artifacts 文件夹、而这个应用只让 agent 写工作文件夹时（Claude Code、Codex、Copilot CLI、Cursor），给出警告和要加的设置。对 Claude Code 和 Codex，doctor 会读应用自己的设置（`~/.claude/settings.json` 和项目里的 `.claude/settings*.json`；`~/.codex/config.toml`），里面已经放行这个文件夹就报 ok；命令行上给的 `--add-dir` 它看不到。 |
| `project-settings` | 项目的设置文件和它设了什么；有没被采用的键，或者文件不是 JSON 对象时给出警告；还有你对这个项目自己的设置。 |
| `settings-projects` | 你的设置里 `projects` 的条目，文件夹已经不在了，或者不是用绝对路径命名的，给出警告。 |
| `local-copies` | 你在每个站点的[本地副本](connecting-agents.zh-CN.md#你电脑上的副本)：从第一次同步到现在，有多少次同步带来或送出了改动，其中多少次两边都有改动，又有多少次要你来选。只在这台电脑上计数，不发到任何地方；经常要你选，就可以让它同步得勤一些（`sharing.syncEvery`）。 |
| `media` | 语音、转写、图片、配乐、音效和视频各由谁来做，以及 providers 包在哪。某个来源的密钥来自一个这里没设的环境变量，或者绑定的连接器在 `connectors.json` 里没有或被关掉时，给出警告。它只读 `models.json` 和 `connectors.json`：不运行任何来源或连接器，什么都不发出去。 |
| `keys` | 模型和媒体来源、发送目标的密钥各存在哪里。有密钥没能存进这台电脑的密钥库时给出警告，写明原因和文件里还有几个。它不会打开密钥库。 |

它的 `home` 检查会说 0.23 之前的主目录是不是已经挪过来；旧目录还在用（两个目录都在，或者挪不动）时给出警告和
处理办法。

doctor 只读取：它不改你的设置，也不改别的应用的设置。

## 给 agent

- 不要自己编文件夹。不传 `folder`：daemon 来选，并按标题起名。
- 人要求放在项目里（“放仓库里”“和代码一起提交”）：`location: "workspace"`。要放进他们的 Open Artifacts 文件夹：
  `location: "home"`。给了确切路径：`folder`。工作区受限的应用会拒绝 `location: "home"`（`not_granted`）。
- 新建结果里的 `root` 就是写文件的地方。它在你的工作文件夹之外时，结果的 `notes` 会说明：告诉人文件夹在哪；如果
  你的应用不让你往那里写，用 `Artifact {action: "publish", url, files}` 发送文件。
- 只有在具有完整访问权限且用户明确要求时才运行 `config set`。授权和登录码由用户管理。不要直接改文件绕过拒绝。
- 不要编辑 `models.json`、`grants.json` 或 `connectors.json`，也不要替人允许页面使用模型或连接器。你写的页面用到模型
  或连接器时，要能处理 `not_granted` 这个结果：告诉人去哪里允许（对话框，或页面的 **AI 模型**面板）。
- 不要设置、修改、测试或登录发送目标，不要自己打开 `--agent-may-send`，也不要索要它的密钥（在你的会话里，`open-artifacts send targets` 除 `list` 外会被拒绝）。只有用户要求时才
  发送文档，见 [Agent 使用指南](agent-guide.zh-CN.md#把文档发到别的服务send)。
- 不要设置、修改或测试媒体来源，也不要索要或传递密钥：在你的会话里，`open-artifacts media`（`list` 除外）会被拒绝。某一种
  没有来源时，告诉人去哪里设置（首页的**设置 → 模型**，或 `open-artifacts media add`）。
