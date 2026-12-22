# Open Artifacts for MiniMax Code

[English](README.md)

给 MiniMax Code 用：MiniMax Code 是 MiniMax 的桌面 agent 应用（`MiniMax Code.app`，macOS 和 Windows）。幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统，每件作品是一个文件夹，在同一个本地页面里查看、编辑和评论：`/open-artifacts slides …`、`design …`、`whiteboard …`、`sheets …`、`data …`、`docs …`、`motion …` 或 `page …`。PATH 上要有 Node.js 22.18+：MiniMax Code 用它在 PATH 上找到的 `node` 运行插件的 MCP 服务器和 hook。

这是一个轻量插件：MiniMax Code 不加载超过 1024 个文件或 64 MiB 的插件，也不加载路径里有 ASCII 字母、数字、`.`、`_`、`-` 以外字符的插件，运行时不符合这些规则，所以插件不带运行时。它的启动器运行这台电脑上已有的 Open Artifacts 运行时（Open Artifacts Desktop 或命令行登记的那份），一份都没有时，第一次使用会下载插件自己那个版本。

按 MiniMax Code 3.1.24 写成，依据是它的代码和它自己的插件读取器。已经装进应用，但还没有会话用过它：见[检查过什么](#检查过什么)。Windows 除了项目的 CI 之外没有看过。

## 安装

一条命令，或者 Open Artifacts Desktop 侧边栏的 **Agent 插件**（**安装**），就能装上 Open Artifacts 自带的插件（和你的命令行或 Desktop 同一个版本，不下载任何东西）：

```bash
open-artifacts agents install minimax
```

电脑上还没有 Open Artifacts 时，用 npx 运行：`npx -y @openartifactsai/cli@latest agents install minimax`。

它自己把插件文件夹复制到 `~/.minimax/plugins/open-artifacts`，并在里面写上 `.open-artifacts-install.json`（谁装的、哪个版本、什么时候）；不运行任何 MiniMax 的命令，MiniMax Code 也不必开着。然后在 MiniMax Code 里开一个新会话：它盯着自己的插件文件夹，复制进去的插件会自己加载，不用重启。`open-artifacts agents list` 显示装的是哪个版本、要不要升级。

插件放在 MiniMax Code 数据文件夹的 `plugins/` 里。数据文件夹是：设了 `MINIMAX_DATA_DIR` 就用它，否则用 `MAVIS_DATA_DIR`，否则用 MiniMax Code 的设置把数据挪去的文件夹（它桌面设置存储里的 `localRuntimeDataParentDir`，再加 `/.minimax`），否则是 `~/.minimax`（Windows 上也是，即 `%USERPROFILE%\.minimax`）。在 macOS 上靠它的 `.app` 找到 MiniMax Code，在任何系统上也靠这个数据文件夹找到它。

MiniMax Code 会读插件文件夹里的每个文件夹，以点开头的也读，同名的插件只加载一个。所以命令把新文件夹建在、把旧文件夹挪到数据文件夹里 `plugins/` 的旁边，从不放进 `plugins/`。那里另有文件夹也装着 Open Artifacts 时（比如 ZIP 里的 `minimax/` 按原名复制了进去，或者手动复制进去的 Claude Code 或 Codex 插件，它们的清单 MiniMax Code 也读），`agents list` 会提示（`minimax-name-taken`）：删掉那个文件夹。MiniMax Code 会跳过插件文件夹里的链接，所以放在 `open-artifacts` 位置上的链接（比如指向源码仓库的 `dist/plugins/minimax`）永远不会被加载：`agents list` 会提示（`minimax-link-skipped`），命令也从不改动链接。从 ZIP 来的或手动复制的文件夹，要等你同意才会替换：Desktop 会问你，命令行要加 `--replace`。

MiniMax Code 没有插件仓库：在 MiniMax Code 里从 GitHub 导入的插件只是某一次提交的拷贝，它从不更新；人能自己添加的插件市场是测试功能，默认关着。手动安装：从 [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases) 下载 `open-artifacts-minimax.zip`，解压后把其中的 `minimax/` 文件夹复制成 `~/.minimax/plugins/open-artifacts`。文件夹名请保持不变：`agents` 在那里找插件，换个名字的话，以后运行 `agents install` 会再加一份 Open Artifacts，而 MiniMax Code 不会加载它。在源码仓库里，`node scripts/build-plugins.mjs` 会写出 `dist/plugins/minimax/`：复制它，不要链接它。

## 升级

先更新 Open Artifacts，再运行 `open-artifacts agents update minimax`（或者 Desktop 侧边栏 **Agent 插件** 里的 **升级**；`agents update --all` 会更新所有插件比它旧的应用）。它用新版本替换那个文件夹；开一个新会话即可。你在 MiniMax Code 里关掉的插件仍然关着：MiniMax Code 按文件夹的路径记住这一点，而路径没变。

手动安装的，用新 ZIP 里的 `minimax/` 文件夹整个替换 `~/.minimax/plugins/open-artifacts`。

`open-artifacts agents uninstall minimax`（Desktop：**卸载**，会先问你）删掉这个文件夹。

## 带来什么

| 部分 | 文件 | 作用 |
|---|---|---|
| 清单 | `.minimax-plugin/plugin.json` | MiniMax 自己的插件格式：名字 `open-artifacts`、版本、MiniMax Code 显示的说明和三条示例请求、分类 `Productivity`、图标，以及下面这些文件 |
| MCP 服务器 | `open-artifacts.mcp.json` | 服务器 `open-artifacts`，提供 `Artifact`、`ArtifactData` 和 `ArtifactComments` 工具：`node ./skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness minimax --no-workspace`（stdio，经本地 daemon），每次调用最多 10 分钟，第一次启动也一样 |
| Hook | `hooks/hooks.json` | `SessionStart`、`UserPromptSubmit` 和 `Stop`，Claude Code 的格式，每个都是一条命令 `node "${MINIMAX_PLUGIN_ROOT}/skills/open-artifacts/scripts/open-artifacts.mjs" hook <event> --harness minimax`，超时用 MiniMax 允许的最长值 10 秒 |
| Skill `open-artifacts` | `skills/open-artifacts/SKILL.md`、`reference/` | 每个插件都带的那个 skill，原样不动 |
| 启动器 | `skills/open-artifacts/scripts/open-artifacts.mjs` | 约 95 KB，只用 Node 自带的模块：找到或下载运行时并运行它 |
| 图标 | `assets/icon.png` | |

MiniMax Code 从插件文件夹运行 MCP 服务器；hook 则从它按插件内容另存的一份只读副本里运行，即 `<数据文件夹>/v2/plugin-hook-cache/sha256-tree-v1-<摘要>/`（hook 的 `MINIMAX_PLUGIN_ROOT`），数据文件夹是 `<数据文件夹>/v2/plugin-data/hooks/open-artifacts`。插件不往这两处写任何东西。

另外还有 `LICENSE`、`NOTICE` 和这两份 README：一共 11 个文件，约 200 KB。插件违反 MiniMax Code 加载插件的任何一条规则时，构建会失败（`packages/daemon/src/minimax-package.ts` 里的 `miniMaxPluginProblems`：数量和大小的上限、只用 ASCII 的路径、清单的字段、MCP 文件、hook 和 skill）；`dist/plugins/minimax/` 和 skill 带在 `vendor/agent-plugins/minimax/` 里的那份（`agents install` 复制的就是它）都要检查。

## 图片

MiniMax Code 自带生成图片的工具，随应用提供（它的档案里的 [`agentMedia`](../../docs/spec/profile.zh-CN.md#agentmedia)）。所以作品的
说明会让它的 agent 先用这个工具，不另外花你的钱，再用 `upload` 把文件存进来（`provenance: {kind: "image", app: true}`）；
在设置 → 模型里设置的图片来源做应用的工具做不到的（参考图、透明背景），或者你在那里选了**总用这里的来源**时，所有图片都由它来做
（见[媒体](../../docs/settings.zh-CN.md#媒体声音图片和视频)）。

## 运行时

MCP 服务器和 hook 都运行启动器，它：

1. 选这台电脑上版本最高的运行时：登记在 `<主目录>/runtimes.json` 里的（Open Artifacts Desktop 和命令行会登记自己的），或者在 `<主目录>/runtime/<version>/` 里的；版本不低于插件的版本，Harness API 版本要合得上，并且在你的 `runtime.pin` 范围内。`<主目录>` 是 `~/.agents/open-artifacts`。
2. 一份都没有时，下载正好是插件版本的 `@openartifactsai/cli`，从不跟最新版，和豆包工作的插件一样（见[它的指南](../doubao/README.zh-CN.md#怎么运行)）：先用 npm 设置的注册表，那里没有这个版本时再用 `https://registry.npmjs.org/`（设了 `OPEN_ARTIFACTS_REGISTRY` 或 `settings.json` 里的 `runtime.registry` 时只用它），按注册表给的 sha512 核对，解到 `<主目录>/runtime/<version>/`。电脑关掉了运行时下载，或者你的锁定范围把插件的版本和所有更新的版本都排除在外时，它不下载，这次调用会说明要在你自己的终端里做什么。
3. 用同样的参数运行那份运行时的命令行，harness 是 `minimax`，`OPEN_ARTIFACTS_PLUGIN_DIR` 设成插件的文件夹（从不当作工作目录），并把退出码原样传回。MiniMax Code 自己的凭据（`MCODE_PROVIDER_API_KEY`，以及名字以 `MINIMAX_`、`MAVIS_` 或 `MCODE_` 开头、含 `TOKEN`、`KEY` 或 `SECRET` 的变量）不会传给运行时，它们的值也从不读取。

hook 从不下载：MiniMax Code 10 秒后就会停掉 hook。电脑上没有运行时，hook 什么也不做，所以在一台还没有运行时的电脑上，第一个会话要等 MCP 服务器第一次启动把运行时下载好之后，由它的下一个 hook 登记。

想看会用哪份运行时，不下载、也不启动任何东西：

```bash
node ~/.minimax/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs runtime-path
```

## 作品放在哪里

新作品放在会话的文件夹里：`artifacts/<slug>`，归这个会话所有（`minimax:<会话 id>`）。MiniMax Code 在这个文件夹里运行 hook，并在 hook 的输入里写明它（`cwd`）；没有项目文件夹的会话，MiniMax Code 把它放在哪里，没有实测。在 Git 仓库里，daemon 建这个文件夹时会加上 `artifacts/.gitignore`，作品就不会出现在 `git status` 里（想让 git 跟踪，删掉这个文件即可）。

MiniMax Code 在主目录里为所有会话启动一个 MCP 服务器。服务器用 `--no-workspace` 运行，避免把主目录当作项目。hook 能唯一确定会话时，Open Artifacts 用该会话的文件夹。无法确定工作区时，作品默认放在 `~/OpenArtifacts/artifacts/<slug>`。

想放在你自己的 Open Artifacts 文件夹下（`~/OpenArtifacts/<项目>/<slug>`），在你自己的终端运行 `open-artifacts config set artifactsLocation home`。MiniMax Code 的 agent 往会话文件夹之外写文件前会不会先问你，没有实测。见[设置](../../docs/settings.zh-CN.md)。

## 打开作品

`Artifact {action: "open", url}` 在电脑的浏览器里打开页面（profile 写的是 `"open": "browser"`），agent 也会在回复里给你链接（`view_url`）。

## 发布到服务器

插件没有设置项。把站点写进 `~/.agents/open-artifacts/preset.json`（`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`），或者自己用 `open-artifacts remote add <name> <https://host>` 关联一个服务器。MiniMax Code 启动时环境里的变量能到 MCP 服务器，到不了 hook，而这两者都可能先启动 daemon，所以用 `preset.json` 才可靠。见[插件 README](../README.md#use-a-server-instead-of-this-computer)。

## 发送给 agent

从页面发出的评论和请求会送到做这件作品的那个会话：

- 随你的下一条消息（`UserPromptSubmit`）；
- 会话开始时（`SessionStart`，作为附加的上下文）；
- 一轮结束时，让这一轮接着做（`Stop`）。

会话空闲时送不到：没有什么能在那里开始一轮（profile 写的是 `wakesIdle: false`），页面会说明会话下一轮才会收到。

hook 按 MiniMax Code 认得的 `claude-code` hook 方言回答：`SessionStart` 和 `UserPromptSubmit` 用 `hookSpecificOutput.additionalContext`；`Stop` 返回 `decision: "block"`，消息放在 `reason` 里，MiniMax Code 把它作为一条新消息发给 agent，这一轮就接着做（一轮最多续 8 次）。续出来的那一轮再跑 `Stop` 时（`stop_hook_active: true`），期间到达的消息也照样交出去；没有消息在等时，这一轮就结束。

hook 拿得到会话（`session_id`）和它的文件夹，并把会话和文件夹一起登记。MiniMax Code 不给 MCP 服务器、也不给 agent 自己运行的 shell 命令任何会话变量。只有进程或近期的 hook 能唯一确定会话时，daemon 才会把工具调用归给它。多个会话都匹配时，请查看返回的 `root` 确认文件位置。新作品暂时没有归属，评论会等到有会话接手后再送达。

## 向模型提问的页面

插件的 profile 没有 `generate`，所以向模型提问的页面（`use("sample")`）不会提供 MiniMax 自己的模型，除非 MiniMax Code 的 MCP 客户端声明了 sampling；这样的页面会提供本机找到的其他应用。

## 限制

- **给应用设的变量。** MiniMax Code 只给 hook 一小串变量（`PATH`、`HOME`、`LANG`、`TERM`、`SHELL`、`USER`、临时文件夹、Windows 自己的几个，以及它的插件文件夹和项目文件夹），所以给 MiniMax Code 设的 `OPEN_ARTIFACTS_HOME` 和其他 `OPEN_ARTIFACTS_*` 变量能到 MCP 服务器，到不了 hook。设了 `OPEN_ARTIFACTS_HOME`，hook 和 MCP 服务器就会用两个不同的主目录：和 MiniMax Code 一起用时请保持默认的主目录，设置写在那里的 `settings.json` 或 `preset.json` 里。
- **只该由你运行的命令。** 不知道有哪个变量能标出 MiniMax 的 agent 运行的命令（profile 没有 `sessionEnv` 或 `markers`），所以只该由你运行的命令（`open-artifacts agents …`、`config set`、`remote …`、`runtime update`）在它的 agent 运行时不会被拒绝。
- **多个会话同时工作**时，可能需要先接手作品才能收到评论（见[上文](#发送给-agent)）。
- **第一个会话**：电脑上还没有运行时时，MCP 服务器下载好之前 hook 什么也不做，所以在下一个 hook 登记这个会话之前，它的工具调用不归任何会话、也没有文件夹，这时做的作品会放进你的 Open Artifacts 文件夹。

## 排查问题

- `open-artifacts agents list`（或 Desktop 的 **Agent 插件**）显示插件的版本和状态；MiniMax Code 插件文件夹里另有文件夹也装着 Open Artifacts，或者插件的文件夹是个链接时，会附一条提示。
- 新会话里没有这些工具：看看插件在 MiniMax Code 的插件设置里是不是开着，PATH 上的 `node` 是不是 22.18 或更新，再看 `runtime-path`（见[上文](#运行时)）怎么说。第一次启动可能还在下载运行时。
- 在会话的文件夹里运行 `open-artifacts doctor --harness minimax`，它会说明作品放在哪里，并检查插件。

## 检查过什么

应用里还没有会话用过它。2026-12-09，macOS 上的 MiniMax Code 3.1.24：

- 读了它的代码，核对上面各节说的：数据文件夹和其中的插件文件夹（会盯着变化；每个文件夹都读，以点开头的也读；跳过链接；同名插件只加载一个），它读哪些清单、它自己格式的字段，插件的数量和大小上限、路径规则，MCP 文件和服务器怎么启动（只启动一次，在主目录里，用应用的环境），以及 hook（事件、10 秒超时、hook 拿到的变量、Claude Code 的输入和回答、`Stop` 一轮最多续 8 次）。
- 构建出的插件用 MiniMax Code 3.1.24 自己的插件读取器加载，没有任何诊断信息。
- 端到端测试 `minimax` 把 skill 带的插件复制到一个临时主目录下的 `~/.minimax/plugins/open-artifacts`，按 MiniMax Code 的方式运行它：每个 hook 都是 `hooks/hooks.json` 里的命令，在一个项目文件夹里由系统 shell 运行，带着 MiniMax 的输入，只有 MiniMax 会传的那些变量；MCP 服务器按 `open-artifacts.mcp.json` 的参数在主目录里启动一次。会话登记上了，通过工具做的作品落在项目的 `artifacts/` 里，归 `minimax:<会话 id>` 所有，从页面发出的评论随下一条消息、在一轮结束时都回来了。端到端测试 `agents` 在一个假的 MiniMax Code 里安装、升级和卸载它。单元测试覆盖插件的文件、MiniMax 的每条规则、启动器，以及带 `--no-workspace` 的桥。
- 在运行中的应用里执行 `open-artifacts agents install minimax`：MiniMax Code 没有重启就加载了插件，在主目录里启动了一次 MCP 服务器，带着 `--no-workspace`；服务器列出了 `Artifact`、`ArtifactData` 和 `ArtifactComments`。MiniMax Code 已经在 `~/.minimax/v2/plugin-hook-cache/` 里建好了 hook 用的只读副本。（它运行的是这次改动构建出的运行时，不是已发布的版本。）

还要在应用里检查：

1. 新会话里有这个 skill 和 MCP 服务器 `open-artifacts`。
2. 让它做一份幻灯片时走的是 daemon，作品落在会话文件夹的 `artifacts/` 里，归 `minimax:<会话 id>` 所有。没有项目的会话把文件夹放在哪里，记在这里。
3. 三个 hook 都会运行：`SessionStart` 登记会话；从页面发出的评论随下一条消息送到；一轮结束时 `Stop` 让它接着做。
4. 在一台没有运行时的电脑上，MCP 服务器第一次启动时在 10 分钟内把它下载好。
5. 更新 Open Artifacts 后运行 `open-artifacts agents update minimax`：新会话用的是新版本，关掉的插件仍然关着。
6. Windows。
