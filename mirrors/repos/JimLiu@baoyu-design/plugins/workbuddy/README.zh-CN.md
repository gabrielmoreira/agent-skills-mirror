# Open Artifacts for WorkBuddy

[English](README.md)

给 WorkBuddy 用：WorkBuddy 是腾讯的桌面 AI 办公助手，底下跑的是它的 CodeBuddy Code agent 命令行。幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统，每件作品是一个文件夹，在同一个本地页面里查看、编辑和评论：`/open-artifacts slides …`、`design …`、`whiteboard …`、`sheets …`、`data …`、`docs …`、`motion …` 或 `page …`。需要 Node.js 22.18+。

检查用的是 WorkBuddy AI（国际版，[workbuddy.ai](https://workbuddy.ai)）5.12.3，macOS。国内版 WorkBuddy 和 Windows 没有检查。

## 安装

在 macOS 上，一条命令，或者 Open Artifacts Desktop 侧边栏的 **Agent 插件**（**安装**），就能装上 Open Artifacts 自带的插件（和你的命令行或 Desktop 同一个版本，不下载任何东西）：

```bash
open-artifacts agents install workbuddy
```

它替你运行 WorkBuddy 自己的命令行，也就是应用里自带的那个（`/Applications/WorkBuddy AI.app/Contents/Resources/app.asar.unpacked/cli/bin/codebuddy`，带上 `CODEBUDDY_FORCE_LITE_WB_BUNDLE=1` 和 `CODEBUDDY_CONFIG_DIR=~/.workbuddy-ai`）：先对它在 `<主目录>/agent-plugins/` 里维护的文件夹运行 `plugin marketplace add`，再运行 `plugin install open-artifacts@open-artifacts --scope user`。WorkBuddy 要处于登录状态：没登录时，命令会停下并说明原因（`app_signed_out`）。装好后在 WorkBuddy 里新建一个任务。`open-artifacts agents list` 会显示装的是哪个版本、要不要更新。只用应用里自带的命令行：PATH 上的 `codebuddy` 是 CodeBuddy Code 本身，它有自己的文件夹。

`open-artifacts agents guide workbuddy`（Desktop：**查看步骤**）会打印用 Open Artifacts 自带的插件手动安装的步骤：在 WorkBuddy 里把 `<主目录>/agent-plugins` 添加为插件市场，再从中安装 **Open Artifacts**（`open-artifacts agents prepare workbuddy`，Desktop：**准备文件夹**，会先把插件组装到那里）；在 macOS 上，它还会打印上面那两条 WorkBuddy 命令行的命令，供你自己运行。在 Windows 和 Linux 上不会去找应用里的命令行，就按这些步骤来。

手动安装，在 WorkBuddy 里：用[预构建插件仓库](https://github.com/openartifactsai/open-artifacts-workbuddy) `openartifactsai/open-artifacts-workbuddy` 添加一个插件市场（WorkBuddy 接受 `owner/repo`、git 地址、ZIP 地址或本地文件夹），再从里面安装 **Open Artifacts**。然后新建一个任务。

连不上 GitHub 时，从 [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases) 下载 `open-artifacts-workbuddy.zip`，解压到一个长期保留的位置，改为把解压出的 `open-artifacts-workbuddy` 文件夹添加为插件市场。WorkBuddy 先读插件市场的 `.codebuddy-plugin/marketplace.json`，再读 `.claude-plugin/` 里的，所以从这个文件夹装上的是这个插件（`workbuddy/`），不是 Claude Code 的那个。

## 升级

先更新 Open Artifacts，再运行 `open-artifacts agents update workbuddy`（或者 Desktop 侧边栏 **Agent 插件** 里的 **升级**；`agents update --all` 会更新所有插件比它旧的应用）。它运行的是 WorkBuddy 的 `plugin update`。然后新建一个任务。`agents uninstall workbuddy` 会把它移除。插件是从别处装的（上面的仓库、ZIP）时，Open Artifacts 要等你同意才会替换：Desktop 会问你，命令行要加 `--replace`。

手动升级：每次发版都会更新仓库，在 WorkBuddy 里更新 `open-artifacts` 插件市场和插件（用应用里自带的命令行，按上面的方式运行：先 `plugin marketplace update open-artifacts`，再 `plugin update open-artifacts@open-artifacts`），然后新建一个任务：插件的改动对新任务生效。按 `agents guide workbuddy` 打印的步骤装的，更新 Open Artifacts 之后再运行一次 `open-artifacts agents prepare workbuddy`，再按同样的方式更新插件。想继续用 ZIP，就把解压目录在原路径换成新版 ZIP 里的，再按同样的方式更新。

## 作品放在哪里

新作品放在任务的工作文件夹里：`artifacts/<slug>`（不另选的话，任务的文件夹是 `~/WorkBuddy AI/<时间戳>/`），归这个任务的会话所有（`workbuddy:<会话 id>`）。在 Git 仓库里，daemon 建这个文件夹时会加上 `artifacts/.gitignore`，作品就不会出现在 `git status` 里（想让 git 跟踪，删掉这个文件即可）。

WorkBuddy 的 `SessionStart` hook 输入里没有文件夹，所以 hook 从 `CODEBUDDY_PROJECT_DIR` 取任务的文件夹。

想放在你自己的 Open Artifacts 文件夹下（`~/OpenArtifacts/<项目>/<slug>`），在你自己的终端运行 `open-artifacts config set artifactsLocation home`。WorkBuddy 是否允许它的 agent 不经确认就往工作文件夹之外写文件，没有实测；不允许时，agent 会交给 daemon 去写。见[设置](../../docs/settings.zh-CN.md)。

## 带来什么

- `.codebuddy-plugin/plugin.json`：清单，带一个设置项 `remote`（见[发布到服务器](#发布到服务器)）。WorkBuddy 依次读 `.codebuddy-plugin/`、`.workbuddy-plugin/`、`.claude-plugin/`；
- `.mcp.json`：MCP 服务器 `open-artifacts`，提供 `Artifact`、`ArtifactData` 和 `ArtifactComments` 工具（stdio，经本地 daemon）。它运行的是 `scripts/open-artifacts.mjs mcp --harness workbuddy`。WorkBuddy 把这些工具作为延迟加载的工具载入，名字是 `mcp__open-artifacts__Artifact` 等；单独用 WorkBuddy 的命令行时，名字是 `mcp__plugin_open_artifacts_open_artifacts__Artifact`；
- `SKILL.md`、`reference/`、`scripts/` 和 `vendor/`：skill，自带 daemon，放在插件根目录；
- `hooks/hooks.json`：`SessionStart`、`UserPromptSubmit` 和 `Stop`。每个都是一整条 shell 命令：`node "${CODEBUDDY_PLUGIN_ROOT}/scripts/open-artifacts.mjs" hook <event> --harness workbuddy`。WorkBuddy 把 hook 的 `command` 交给 shell 运行，不看 `args`，这一点和 Claude Code 不同；
- `assets/icon.png`：图标。

其他插件把 skill 放在 `skills/open-artifacts/`。WorkBuddy 会加载插件 `skills/` 文件夹下所有的 `SKILL.md`，子文件夹里的也算，放在那里时，skill 在 `vendor/artifact-types/` 里带着的各类型 skill 就成了另外九个 skill；agent 选中其中一个（比如 `docs`）时，会直接运行那个类型自己的脚本，绕过 daemon。放在根目录，WorkBuddy 只加载这一个 `SKILL.md`，斜杠菜单里也只有 `open-artifacts`。

## 打开作品

`Artifact {action: "open", url}` 把作品页面的链接交给 WorkBuddy 的 agent（profile 不在电脑的浏览器里打开），agent 会在 WorkBuddy 自己的预览面板里显示这个页面。你也可以在浏览器里打开这个链接。

## 发布到服务器

插件有一个设置项 `remote`：Open Artifacts 服务器的地址（`userConfig.remote`，和 Claude Code 插件一样）。它以 `OPEN_ARTIFACTS_PLUGIN_REMOTE` 传给 daemon，只在没设 `OPEN_ARTIFACTS_REMOTE` 时使用，daemon 下次启动时生效。WorkBuddy 里没看到设置它的地方：它在 `~/.workbuddy-ai/settings.json` 的 `pluginConfigs["open-artifacts@open-artifacts"].options.remote`。不管 WorkBuddy 怎么启动，`~/.agents/open-artifacts/preset.json`（`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`）都有效；也可以自己用 `open-artifacts remote add <name> <https://host>` 关联一个服务器。见[插件 README](../README.md#use-a-server-instead-of-this-computer)。

## 发送给 agent

从页面发出的评论和请求会送到做这件作品的那个任务：

- 随你的下一条消息（`UserPromptSubmit`）；
- 任务下一轮开始时（`SessionStart`，作为附加的上下文）；
- 一轮结束时，让这一轮接着做（`Stop` 返回 `decision: "block"`）。

任务空闲时送不到：没有什么能在那里开始一轮（profile 写的是 `wakesIdle: false`），页面会说明任务下一轮才会收到。WorkBuddy 桌面端不会把插件的 MCP 服务器当作 channel，而且一轮结束 30 秒后就回收任务的运行环境，MCP 服务器也在内（`WORKBUDDY_TURN_END_RECLAIM_MS`）。所以插件的 MCP 服务器那时会停掉，下一轮再启动，`SessionStart` 也在每一轮开始时运行；daemon 一直在运行。这是正常的。

作品页面靠这些 hook 知道任务在不在：任务的 hook 运行过之后显示「空闲」，一轮在做这件作品时显示「工作中」，两小时没有 hook 运行（期间没有新的一轮）才显示「离线」。任务的 hook 一次都还没运行过时，也显示「离线」。

hook 按 Claude Code 的格式回答（`hookSpecificOutput.additionalContext`，`Stop` 上是 `decision: "block"`）：profile 的 hook 方言是 `claude-code`。

hook 和 agent 自己运行的命令里有 `CODEBUDDY_SESSION_ID`，hook 会把会话和任务的文件夹一起登记。WorkBuddy 不给 MCP 服务器任何会话变量，所有任务又都跑在同一个应用进程里（MCP 服务器环境里的 `CODEBUDDY_PROJECT_DIR` 是 `~/WorkBuddy`，不是任务的文件夹）。只有进程或近期的 hook 能唯一确定会话时，daemon 才会把工具调用归给它。多个会话都匹配时，请查看返回的 `root` 确认文件位置。新作品暂时没有归属，评论会等到有会话接手后再送达。

## 向模型提问的页面

插件的 profile 没有 `generate`，所以向模型提问的页面（`use("sample")`）不会提供 WorkBuddy 自己的模型；这样的页面会提供本机找到的其他应用。

## 检查过什么

WorkBuddy AI 5.12.3，macOS，用它自带的命令行（2.181.0），2026-12-08：

- 安装：从发布仓库的目录结构或一个本地文件夹添加插件市场，再从中安装 `open-artifacts@open-artifacts`。应用里自带的命令行（`plugin marketplace add`、`plugin install`、`plugin update`）带上 `CODEBUDDY_FORCE_LITE_WB_BUNDLE=1` 和 `CODEBUDDY_CONFIG_DIR=~/.workbuddy-ai` 运行可以用。插件的改动对新任务生效。
- WorkBuddy 从插件只加载一个 skill，斜杠菜单里只有 `open-artifacts`。选中它并要一件作品时，走的是 daemon；作品放在任务文件夹的 `artifacts/` 里，归 `workbuddy:<会话 id>` 所有。
- 三个 hook 都会运行，`SessionStart` 在每一轮开始时运行，并把会话和任务的文件夹（`CODEBUDDY_PROJECT_DIR`）一起登记。
- MCP 工具可用，是延迟加载的工具（`mcp__open-artifacts__Artifact` 等）。
- 从页面发出的一个请求随下一条消息送到了任务，被标为完成，回复也记录下来了。
- agent 根据链接在 WorkBuddy 的预览面板里显示了页面。
- MCP 服务器在每一轮结束 30 秒后停掉，下一轮再启动；daemon 一直在运行。

没有检查：国内版 WorkBuddy，以及 Windows。
