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
| Claude Code、Codex、Cursor、GitHub Copilot、Antigravity、Grok Build、ZCode、Devin、WorkBuddy、豆包工作、Kimi Work、MiniMax Code、DeepSeek Harness | `workspace` | 实测过的几个在常用模式下，往工作文件夹之外写文件要先确认，或者直接被拒（见[下文](#让你的应用能写-open-artifacts-文件夹)）；其余几个在实测之前保持一致。 |
| 网页版 ChatGPT（`open-artifacts chatgpt`） | `workspace` | 这个连接器按路径区分自己的作品。 |
| Gemini 应用（`mcp --harness gemini`） | `home` | 它在临时文件夹里启动 MCP 服务器，没有项目，新作品放在 `~/OpenArtifacts/artifacts/<slug>`。 |
| Pi、OMP、Hermes Agent、`open-artifacts` 命令行、没有 profile 的应用 | `home` | 没有东西拦着写。 |
| OpenCode | `home` | 它的 profile 没有设默认值；OpenCode 2 的默认策略让 agent 往项目外写文件时不询问。如果你自己的 `permissions` 让 `external_directory` 询问，在它们之后加上 `{ "action": "external_directory", "resource": "~/OpenArtifacts/*", "effect": "allow" }`（[OpenCode](../plugins/opencode/README.zh-CN.md#作品放在哪里)）。 |
| 用 `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1` 启动 daemon 的应用 | 始终 `workspace` | 受限的 daemon 把所有文件夹都留在工作区里，任何设置和调用都改不了。 |

如果是应用的默认值让作品落进了 Git 检出目录，而且 `artifacts/` 这个文件夹是 Open Artifacts 这次新建的，它会同时
写一个 `artifacts/.gitignore`（只有一行 `*`），这样作品不会出现在 `git status` 里。想让 Git 跟踪它们，删掉这个文件
就行。文件夹原本就在，或者位置是你、项目或这次调用选的，就不写 `.gitignore`：那种情况下作品本来就是要给 Git 看的。

在豆包工作里，会话的文件夹就是任务自己的文件夹 `~/DoubaoWork/chats/<日期>/<slug>`。MiniMax Code 的所有会话共用一个 MCP 服务器。它带着 `--no-workspace` 运行，不报自己的文件夹。hook 能唯一确定会话时就用它的文件夹。有多个匹配会话且工作区未知时，新作品默认放在 `~/OpenArtifacts/artifacts/<slug>`，评论等会话接手后再送达。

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

以上是在 macOS 上、用各应用的无界面模式测的。没有测：Antigravity、Grok Build、ZCode、Devin、WorkBuddy、豆包工作、Kimi Work、MiniMax Code、DeepSeek Harness、OMP、OpenCode、各应用交互界面里的
确认弹窗、Cursor 编辑器、Claude 桌面应用、Windows 和 Linux。Open Artifacts 不会替你改别的应用的权限设置。

作品的文件夹在 agent 的工作文件夹之外时，新建的结果里会说明。写不进去的 agent 仍然可以填内容：
`Artifact {action: "publish", url, files: {...}}` 让 daemon 代写这些文件。

## 设置文件

### 你的文件

`~/.agents/open-artifacts/settings.json`（设置了 `$OPEN_ARTIFACTS_HOME` 时是 `$OPEN_ARTIFACTS_HOME/settings.json`）保存你在
这台电脑上对所有应用和项目的设置。里面只有你改过的内容。和作品位置有关的键：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `artifactsLocation` | 不设 | `home` 或 `workspace`。不设：用应用的默认值，见上表。 |
| `artifactsDir` | `artifacts` | 工作区下那个文件夹的名字；主页上做的作品在 Open Artifacts 文件夹下也用它。 |
| `homeWorkspace` | `~/OpenArtifacts` | 你的 Open Artifacts 文件夹。文件里没设时，`OPEN_ARTIFACTS_HOME_WORKSPACE` 可以指定它；Desktop 的开发或测试运行会把它设为 `<home>-workspace`。不设、没有 `~/OpenArtifacts` 而有 `~/OpenArtifact`（0.23 之前的名字）时，用后者。 |
| `projects` | 不设 | 你对单个项目的设置，按项目文件夹：`{"~/code/shop": {"artifactsLocation": "home"}}`。由 `config set --local` 写入。这里的 `artifactsDir` 相对于项目的文件夹。 |

其余的键（类型、信任的项目、站点、端口、运行时）各有自己的命令，见[自己做作品类型](custom-types.zh-CN.md)、
[连接你的电脑和 Agent](connecting-agents.zh-CN.md) 和[运行时与更新](integrating/runtime.zh-CN.md)；`sharing`（作品分享到哪些站点、默认站点、是否允许分享到网上、自动分享）见
[把作品分享到网上](sharing.zh-CN.md#设置)；它取代的旧键 `share`、`cloud` 和 `remotes` 仍然会被读取。安装预设
（`preset.json`）是另一回事：它在安装时给电脑指定站点，不设置这一页里的任何东西。

`orca` 管的是这台电脑上 Orca 终端里、没有 Orca 插件负责的 agent，比如远程 Orca 服务器上的（见
[远程 Orca 服务器](../plugins/orca/README.zh-CN.md#远程-orca-服务器ssh-和-wsl)）。页面消息在等这样的 agent、而它空闲时，
daemon 往它的终端输入固定的一行，它的这一轮就开始了：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `orca.wakeIdleAgents` | `auto` | `auto`：agent 所在的 Orca 是服务器（`orca serve`，从配对的桌面端使用），或这台电脑没有屏幕时开。`on`：哪里都开。`off`：不开。 |
| `orca.wakeLine` | `Open Artifacts: new messages from an artifact page are waiting. Handle them.` | 给有 Open Artifacts hook 的 agent 输入的那一行（hook 会把消息交给它）。一行可打印文字，最多 200 个字符，不能以 `-` 开头。 |

首页的模板库和 `types search` 从哪些市场列出类型（[市场](custom-types.zh-CN.md#市场)）：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `marketplaces` | 官方市场 `open-artifacts` | 添加过的市场，按名字：`{"my-kits": {"source": {"source": "github", "repo": "owner/repo", "path": "templates", "ref": "main"}, "addedAt": "…"}}`（`source` 是 `github`、带 `url` 的 `url`，或带绝对路径 `path` 的 `directory`）。由 `open-artifacts marketplace add` 和 `remove`（以及模板库里的 **添加市场** 和 **移除**）写入；一旦写入，就包含全部市场，官方市场也在里面，可以用 `marketplace remove` 移除（模板库里它没有 **移除**）。每个市场读到的内容存在 `<OPEN_ARTIFACTS_HOME>/marketplaces/<name>/`，不在这里。 |
| `allowedMarketplaces` | 不设 | 设了之后，是唯一允许添加或读取的来源列表，写法和 `marketplace list` 显示的一样（`owner/repo/path#ref`、地址、文件夹）；GitHub 来源不带 `#ref` 时，它的任何分支或标签都允许。用于有人统一管理的电脑：之前添加、但不在列表里的市场仍然列出，带一条错误，不会被读取。`[]` 表示都不允许。 |

主目录里还有 `agent-plugins/`，它不是设置：`open-artifacts agents install` 为各个 agent 应用组装的插件文件夹（按 marketplace
的样子摆放，应用自己的命令从这里安装；Hermes 和 Devin 是交给应用的文件夹，由 `agents install` 生成、`agents update`
替换；ZCode 是 `agents prepare` 准备的文件夹；豆包工作是它写出的 ZIP，`agent-plugins/doubao/open-artifacts-doubao.zip`，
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

- **键：**`artifactsLocation`、`artifactsDir`、`homeWorkspace`、`serverPort`、`sharing.enabled`、`sharing.defaultSite`、`sharing.autoShare`，旧的 `share.endpoint` 和 `share.enabled`（会写成取代它们的 `sharing` 键），以及 `orca.wakeIdleAgents` 和 `orca.wakeLine`。`--project` 和 `--local` 只接受前两个。`sharing` 各键见[把作品分享到网上](sharing.zh-CN.md#设置)，`orca` 各键见[叫醒 Orca 终端里的 agent](#你的文件)；它们只有你自己的文件里才有。
- **哪个项目：**当前文件夹所在的项目；`--workspace <dir>` 指定另一个。`--harness <name>` 让 `list` 和 `get` 按那个
  应用的会话来回答（`--harness claude-code`）。
- `list` 给每个值一个 `source`：`local`（你，对这个项目）、`project`（项目的文件）、`user`（你）、`environment`、
  `harness`（应用的默认值）或 `default`。`project.ignored` 列出项目文件里没被采用的键。
- `set` 和 `unset` 经过 daemon，所以改动立刻生效。手动改了文件之后，重启它：`open-artifacts daemon restart`。
- **只有你能改设置。**在 agent 的会话里，`config set` 和 `config unset` 会被拒绝，和信任项目、发布一样；`list` 和
  `get` 在哪都能用。`--project` 在文件里什么都不剩时会把文件删掉。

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
| Motion 配音用的包 `~/.cache/open-artifact/tts` | `~/.cache/open-artifacts/tts` | 原地使用；新装的放到新目录。 |

在 macOS 和 Linux 上，如果你把旧主目录设成了符号链接，迁移会在新位置创建一个指向同一作品库的链接，并保留原来的链接。

## 首页上的设置

首页（`open-artifacts open`，或者 daemon 的地址 `http://127.0.0.1:<port>/`）就是作品库页面，和 Open Artifacts Desktop
的首页标签、DeepSeek Harness 侧边栏里的 Open Artifacts 页面、Antigravity 里的 Open Artifacts 视图是同一个页面。标题
下面有三个标签页：**作品**（作品库，搜索、筛选、布局和新建按钮在这一行的右端）、**模板库**（各个市场和你连接的网站提供的
类型和模板，在这里安装、拿来新建，见[首页上的模板库](custom-types.zh-CN.md#首页上的模板库)）和**设置**。点**设置**，设置就显示在
同一个位置，标题和标签页都还在；各个分区列在左边（页面窄的时候，比如在侧边面板里，变成上方的一排标签）。点**作品**，
或者用浏览器的后退，回到作品库。页面窄于 600 像素时没有标签页：点顶栏的设置按钮，设置在一条带 **‹** 的栏下面打开，点 **‹**
回来（见[在侧边面板里](library.zh-CN.md#在侧边面板里)）。

浏览器里的设置页跟随[作品库的界面语言](library.zh-CN.md)。浏览器设为葡萄牙语时，点 **Configurações**（设置），
即可选择 **Compartilhamento**（分享）、**Acesso e limites**（权限与限额）等分区。

| 分区 | 在这里做什么 |
| --- | --- |
| **分享** | 作品分享到的站点（本网络、官方站点、你添加的站点）：添加站点、登录、默认站点、自动分享、关闭站点、移除站点（见[站点](sharing.zh-CN.md#站点)）。在 Open Artifacts Desktop 里，站点的 **…** 菜单还有**打开站点**：提供实时分享的站点在 Desktop 标签页里打开，其他站点在浏览器里打开它的页面（见[在 Desktop 里管理站点](sharing.zh-CN.md#在-desktop-里管理站点)）。 |
| **模型** | 你的模型来源：添加、编辑、测试、设为默认、删除；以及每个 Agent 应用的命令行用哪个模型、多大推理强度（见[下文](#模型允许和连接器)）。 |
| **权限与限额** | **以后都允许**和它用的来源、你按类型允许过的类型（每一项都能撤销）、每个作品每小时的调用次数、每次回答最多输出的 token。 |
| **用量** | 每个作品今天、本月和累计的模型调用次数与 token；**导出 JSON** 或 **导出 CSV**。 |
| **类型** | 类型从哪些文件夹找、**安装类型**、**新建类型**、启用或停用类型、更新或卸载安装的类型、信任项目里的类型（见[自己做类型](custom-types.zh-CN.md)）。你连接的网站上的类型在**模板库**里，这一节有去那里的链接。 |
| **关于** | 正在运行的版本、**检查更新**、更新方式（**自动更新**、**有更新时提醒**或**关闭**）、有新版本时的更新或**立即重启切换**按钮，以及更新日志。点击首页标题旁边的 `v…` 版本号也会在更新日志顶部打开同样的检查与更新选项。 |

在 daemon 的页面上，地址跟着分区走，形如 `#settings/<分区>`：`http://127.0.0.1:<port>/#settings/types` 打开类型，浏览器
的后退按钮回到作品库。以前的地址 `#models` 仍然打开模型。首页的旧地址 `/_open-artifacts/home/` 会跳到 `/`。

在 Open Artifacts Desktop 里，点侧边栏的**设置**（或者菜单里的**设置…**：macOS 在应用菜单里，`⌘,`；Windows 在
**文件**菜单里，`Ctrl+,`）会在首页标签里打开同一个设置页，前后加上 Desktop 自己的分区：通用、
作品、模型、权限与限额、用量、类型、服务与更新、高级。Desktop 能自己更新时（Apple 芯片的 macOS），App 和这台电脑上
的服务一次更新完；**在其他应用里提示更新**只决定浏览器里的作品库和 agent 应用要不要提示。在 DeepSeek Harness 里，运行时随插件一起更新，所以「关于」显示
的是插件的更新，不能在那里单独更新运行时。

**Agent 插件**不是设置里的分区，而是单独的一页：点侧边栏底部、设置上面的那一行（有可更新的内容时带一个圆点），或者菜单里的
**Agent 插件…**（macOS 在应用菜单里，Windows 在**文件**菜单里）就能打开。它列出这台电脑上找到的 agent 应用，以及每个应用里 Open Artifacts 插件的版本，点一下就能安装、
更新或移除（应用有自己的命令行时用它的命令行）；ZCode 的插件只能在应用里面装，所以给的是手动步骤
（与 [`open-artifacts agents`](../plugins/README.md#install-and-upgrade) 相同）。豆包工作的插件在找得到豆包的开发者命令行（`dbx`）时用它上传：
第一次会在那一行显示验证码和 **打开登录页**，在那里同意授权后再点一次 **安装**（或 **升级**）。它的 **查看步骤**（那一行的按钮是 **安装** 或 **升级** 时，或者插件已是最新、那一行和别的应用一样没有按钮时，在那一行的 **⋯** 菜单里）里有 **下载 ZIP 包**，
把插件 ZIP 存到「下载」文件夹，文件名是 `open-artifacts-doubao-<版本>.zip`，并显示出来；还有 **复制提示词**，按这个应用的语言给出一段话，
贴进「本地电脑」任务，让豆包的 agent 自己安装。手动安装时直接上传 ZIP，无需解压。首次使用时如果缺少兼容的运行时，启动器会自动下载。Kimi Work 的 **安装** 和 **升级** 用应用里自带的命令行把插件登记到 Kimi Work 的个人插件；之后那一行的提示会说明要在 Kimi Work 里点什么（「插件」→「个人」：安装，或者「更新」），直到 Kimi Work 用上这个版本；没有 **卸载**，要在 Kimi Work 里移除。MiniMax Code 的 **安装**、**升级** 和 **卸载** 和 Cursor 一样，把插件文件夹复制进它的插件文件夹，或者删掉；那里另有文件夹也装着 Open Artifacts 时，那一行的提示会说明，因为 MiniMax Code 不会同时加载两份。Gemini 应用的 **安装** 和 **升级** 会在 Open Artifacts 的主文件夹里放一个轻量插件（`gemini/open-artifacts/`），它的 `mcp.sh` 运行这台电脑上最新的运行时；**查看步骤** 给出要在 Gemini 里加一次的 `/bin/sh …/mcp.sh` 那一行，那一行的提示会根据 Gemini 自己的存储说明：Gemini 还没运行它、运行的是别的命令、少了 `--harness gemini`，或者没有全盘访问权限。Orca 的插件由 Orca 自己装，所以它没开时，**安装**、**升级**和**卸载**会先在后台把它打开。Orca 请你批准插件可以做的事时，页面会列出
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
| `models.json`（`$OPEN_ARTIFACTS_MODELS` 可指定别的路径） | 你的密钥来源（含各自的推理强度）、默认来源、限额，以及你为每个 Agent 应用的命令行选的模型和推理强度（`harness`）。写入时权限是 `0600`；密钥可以写成 `${ENV_VAR}`，从环境变量里读。没有哪个接口会返回密钥：列表里只显示最后四个字符。 | 首页的**设置 → 模型**；授权对话框里的**添加模型来源…** |
| `grants.json` | 你允许过什么：一个作品、某个类型的所有作品，或所有作品（**以后都允许**）；用**这个页面不允许**拒绝的页面；以及每个作品的连接器许可。作品删除后，它的条目一起删掉。 | 页面第一次调用时弹出的对话框；页面的 **AI 模型**面板；**设置 → 权限与限额** |
| `usage/models.jsonl` | 每次模型调用一行：时间、哪个作品、来源、模型、token（精确、估算或未报告）、耗时、结果。从不记提示词和回答，也从不记密钥。你拒绝的调用也会记下，显示为「未允许」，不计入任何合计；同一个作品在同一分钟里同一错误码的拒绝合成一行，带一个次数（面板里显示 ×N）。超过 400 天的记录合成每个作品一条合计；超过 50,000 行时，最早的几天合成每天一条合计。文件不会越来越大，合计也不变。 | 不用改：只是记录（在**设置 → 用量**里查看） |
| `connectors.json`（`$OPEN_ARTIFACTS_CONNECTORS` 可指定别的路径） | 你的连接器：页面和 Data 看板可以调用的 MCP 服务器。 | 手动编辑（[Data](types/data.zh-CN.md)） |
| `connector-usage.json` | 每个作品对每个连接器、每个工具的调用：次数、失败次数、最后一次调用。从不记参数和结果。 | 不用改：只是记录 |

`models.json` 里的限额，都在**设置 → 权限与限额**里：

| 键 | 默认 | 含义 |
| --- | --- | --- |
| `limits.perArtifactPerHour` | `60` | 每个作品每小时真正调到模型的次数；`0` 表示不限。超出的那次以 `rate_limited` 拒绝。 |
| `limits.maxOutputTokens` | `16000` | 每次回答的输出上限。 |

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

允许和撤销：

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

## 从另一台电脑打开：只要一个端口

Open Artifacts 跑在你不在跟前的电脑上（没有屏幕的服务器，用 SSH 或 Tailscale 这样的私有网络连过去）时，你在自己电脑的
浏览器里经一个转发的端口打开它的页面。一个端口就够了，就是 daemon 的端口（`serverPort`，没改过就是 4800）：首页、每个
作品的页面和每个内置类型的编辑器都经过它。

```bash
ssh -N -L 4800:127.0.0.1:4800 you@server      # 在你的电脑上运行，然后打开 http://127.0.0.1:4800/
```

你这边换一个端口也一样（`-L 4801:127.0.0.1:4800`，然后打开 `http://127.0.0.1:4801/`）：页面跟着浏览器用的端口走。地址
必须是 `127.0.0.1` 或 `localhost`；别的名字 daemon 一律拒绝，比如服务器在私有网络里的地址。自己的网页界面里显示页面的
agent 应用（DeepSeek Harness 的 `dsh web`）给页面的是 daemon 自己的地址：这时两边要用同一个端口号，应用自己的端口另外转发。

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

它的检查里有四项和这一页有关：

| 检查 | 说明 |
| --- | --- |
| `home-workspace` | 你的 Open Artifacts 文件夹，以及它能不能写（还没建出来不算问题）。不能写时失败。 |
| `artifacts-location` | 这个应用在这个文件夹里的会话把新作品放在哪，是谁选的。位置是你的 Open Artifacts 文件夹、而这个应用只让 agent 写工作文件夹时（Claude Code、Codex、Copilot CLI、Cursor），给出警告和要加的设置。对 Claude Code 和 Codex，doctor 会读应用自己的设置（`~/.claude/settings.json` 和项目里的 `.claude/settings*.json`；`~/.codex/config.toml`），里面已经放行这个文件夹就报 ok；命令行上给的 `--add-dir` 它看不到。 |
| `project-settings` | 项目的设置文件和它设了什么；有没被采用的键，或者文件不是 JSON 对象时给出警告；还有你对这个项目自己的设置。 |
| `settings-projects` | 你的设置里 `projects` 的条目，文件夹已经不在了，或者不是用绝对路径命名的，给出警告。 |

它的 `home` 检查会说 0.23 之前的主目录是不是已经挪过来；旧目录还在用（两个目录都在，或者挪不动）时给出警告和
处理办法。

doctor 只读取：它不改你的设置，也不改别的应用的设置。

## 给 agent

- 不要自己编文件夹。不传 `folder`：daemon 来选，并按标题起名。
- 人要求放在项目里（“放仓库里”“和代码一起提交”）：`location: "workspace"`。要放进他们的 Open Artifacts 文件夹：
  `location: "home"`。给了确切路径：`folder`。工作区受限的应用会拒绝 `location: "home"`（`not_granted`）。
- 新建结果里的 `root` 就是写文件的地方。它在你的工作文件夹之外时，结果的 `notes` 会说明：告诉人文件夹在哪；如果
  你的应用不让你往那里写，用 `Artifact {action: "publish", url, files}` 发送文件。
- 不要自己运行 `open-artifacts config set`，也不要为了改作品位置去编辑任何一份设置文件。把命令告诉人。
- 不要编辑 `models.json`、`grants.json` 或 `connectors.json`，也不要替人允许页面使用模型或连接器。你写的页面用到模型
  或连接器时，要能处理 `not_granted` 这个结果：告诉人去哪里允许（对话框，或页面的 **AI 模型**面板）。
