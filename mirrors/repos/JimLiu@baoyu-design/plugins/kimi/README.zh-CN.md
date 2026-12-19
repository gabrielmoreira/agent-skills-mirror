# Open Artifacts for Kimi Work

[English](README.md)

给 Kimi Work 用：Kimi Work 是月之暗面的桌面 agent 应用（`Kimi.app`）。幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统，每件作品是一个文件夹，在同一个本地页面里查看、编辑和评论：`/open-artifacts slides …`、`design …`、`whiteboard …`、`sheets …`、`data …`、`docs …`、`motion …` 或 `page …`。Kimi Work 用它自带的 Node.js 运行这个插件。

按 Kimi Work 3.2.31（macOS）写成，依据是它的代码、它自带的命令行和它的插件检查。还没有在运行中的应用里检查过：见[检查过什么](#检查过什么)。Windows 没有看过。

## 安装

在 macOS 上，一条命令，或者 Open Artifacts Desktop 侧边栏的 **Agent 插件**（**安装**），就能登记 Open Artifacts 自带的插件（和你的命令行或 Desktop 同一个版本，不下载任何东西）：

```bash
open-artifacts agents install kimi
```

它先把插件组装到自己维护的文件夹 `<主目录>/agent-plugins/kimi`，再运行 Kimi Work 自己的命令行，也就是应用里自带的那个，把这个文件夹登记到 Kimi Work 的个人插件：

```bash
DAIMON_BUNDLE_NODE_BIN=/Applications/Kimi.app/Contents/Resources/resources/runtime/node \
  /Applications/Kimi.app/Contents/Resources/resources/daimon-bundle/bin/kimi-daimon \
  kimi-plugin register-personal <主目录>/agent-plugins/kimi --share-dir <共享目录> --json
```

`DAIMON_BUNDLE_NODE_BIN` 指向应用自带的 Node.js，这个命令行要靠它运行。`<共享目录>` 是 Kimi Work 的共享目录：`~/Library/Application Support/kimi-desktop/daimon-share`，或者 Kimi Work 的 `daimon-storage.json` 里写的那个，设了 `KIMI_SHARE_DIR` 时就用它。登记不需要登录，Kimi Work 也不必开着。

登记不等于安装。登记之后，在 Kimi Work 里打开「插件」→「个人」，安装 **Open Artifacts**（＋）；不用重启，对话里就能用。在你点之前，`open-artifacts agents list` 显示的是登记的版本，并附一条提示说明还没安装。只用应用里自带的命令行：PATH 上的 `kimi` 是 Kimi Code 自己的命令行，它有自己的文件夹。`OPEN_ARTIFACTS_KIMI_BIN` 可以指向另一个 `kimi-daimon`。

Kimi Work 已经装了一个从别处（不是从个人插件）装的、名叫 `open-artifacts` 的插件时，它不让同名的插件登记：先在「插件」→「已安装」里卸载那个，再运行一次命令；命令会说明原因（`kimi_installed_elsewhere`）。**Open Artifacts** 在个人插件里是从另一个文件夹登记的时，Open Artifacts 要等你同意才会改成登记自己的文件夹：Desktop 会问你，命令行要加 `--replace`。

`open-artifacts agents guide kimi`（Desktop：**查看步骤**）会打印手动安装的步骤：组装文件夹（`open-artifacts agents prepare kimi`，Desktop：**准备文件夹**），运行上面的命令，再到「插件」→「个人」里安装。在其他系统上，不知道 Kimi Work 把文件放在哪里，Open Artifacts 不去找它。

Kimi Work 没有插件仓库：Kimi Work 不会检查从 GitHub 装的插件有没有更新，建了仓库也换不来更新。插件也在 [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases) 的 `open-artifacts-kimi.zip` 里（其中的 `kimi/` 文件夹）：解压到一个长期保留的位置，再用上面的命令登记那个文件夹。

## 升级

先更新 Open Artifacts，再运行 `open-artifacts agents update kimi`（或者 Desktop 侧边栏 **Agent 插件** 里的 **升级**；`agents update --all` 会更新所有插件比它旧的应用）。它按新版本重新组装文件夹，再登记一次。Kimi Work 每次列出插件时都会读文件夹里的版本，所以这时它会提示有更新：在「插件」→「个人」里点 **Open Artifacts** 的「更新」。有对话正在运行时，Kimi Work 会推迟到对话结束再更新。在你点之前，`agents list` 显示的是新版本，并附一条提示说明 Kimi Work 用的还是旧版本。

没有卸载命令：Kimi Work 没有可以运行的卸载命令。在「插件」→「个人」里卸载 **Open Artifacts**，再点「删除」把它从列表里去掉（文件夹会留着）；`agents guide kimi` 也是这么说的。

## 作品放在哪里

新作品放在对话的工作文件夹里：`artifacts/<slug>`，归这个对话的会话所有（`kimi:<会话 id>`）。Kimi Work 的 hook 会告诉它这个文件夹（hook 输入里的 `cwd`）；Kimi Work 把对话的工作文件夹放在哪里，没有实测。在 Git 仓库里，daemon 建这个文件夹时会加上 `artifacts/.gitignore`，作品就不会出现在 `git status` 里（想让 git 跟踪，删掉这个文件即可）。

Kimi Work 在插件的文件夹里启动插件的 MCP 服务器；服务器从不把那个文件夹当作工作目录。

想放在你自己的 Open Artifacts 文件夹下（`~/OpenArtifacts/<项目>/<slug>`），在你自己的终端运行 `open-artifacts config set artifactsLocation home`。见[设置](../../docs/settings.zh-CN.md)。

## 带来什么

- `kimi.plugin.json`：清单，Kimi Work 只读插件的这一个文件（不读 `.claude-plugin/`、`.mcp.json` 和 `hooks/hooks.json`）。它写明：
  - MCP 服务器 `open-artifacts`，提供 `Artifact`、`ArtifactData` 和 `ArtifactComments` 工具（stdio，经本地 daemon）。它在插件的文件夹里运行 `node ./scripts/open-artifacts.mjs mcp --harness kimi`；Kimi Work 用自己的 Node.js 运行 `node`，也不展开插件清单里的任何 `${…}` 变量；
  - hook `SessionStart`、`UserPromptSubmit` 和 `Stop`。每个都是一整条 shell 命令：`node scripts/open-artifacts.mjs hook <event> --harness kimi`。Kimi Work 在插件的文件夹里通过 shell 运行插件的 hook，所以路径不需要变量；
  - `interface`：Kimi Work 插件页面上显示的名称、说明、分类和示例提问；
- `locales/zh-CN.json`：这些文字的中文；
- `SKILL.md`、`reference/`、`scripts/` 和 `vendor/`：skill，自带 daemon，放在插件根目录。清单里不写 `skills`，Kimi Work 就把根目录的 `SKILL.md` 当作插件唯一的 skill，`vendor/artifact-types/` 里的各类型 skill 不会被单独加载成 skill；
- `icon.png`：图标。Kimi Work 的个人插件从插件根目录读它（不超过 256 KiB）。

## 打开作品

`Artifact {action: "open", url}` 把作品页面的链接交给 Kimi Work 的 agent（profile 不在电脑的浏览器里打开），agent 可以在 Kimi Work 的内置浏览器里打开它。你也可以在浏览器里打开这个链接。

## 发布到服务器

Kimi Work 没有插件设置，所以插件没有 `remote` 设置项。不管 Kimi Work 怎么启动，`~/.agents/open-artifacts/preset.json`（`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`）都有效；也可以自己用 `open-artifacts remote add <name> <https://host>` 关联一个服务器。见[插件 README](../README.md#use-a-server-instead-of-this-computer)。

## 发送给 agent

从页面发出的评论和请求会送到做这件作品的那个对话：

- 随你的下一条消息（`UserPromptSubmit`）；
- 会话开始时（`SessionStart`，作为附加的上下文）；
- 一轮结束时，让这一轮接着做（`Stop`）。

对话空闲时送不到：没有什么能在那里开始一轮（profile 写的是 `wakesIdle: false`），页面会说明对话下一轮才会收到。

hook 按 `kimi` hook 方言回答：`SessionStart` 和 `UserPromptSubmit` 用 `hookSpecificOutput.additionalContext`，和 Claude Code 一样；`Stop` 返回 `hookSpecificOutput.permissionDecision: "deny"`，消息放在 `permissionDecisionReason` 里（Kimi Work 不认 `decision: "block"`），Kimi Work 把它作为一条消息发给 agent，这一轮就接着做。Kimi Work 一轮只续一次：续出来的那一轮再跑 `Stop` 时（输入里是 `stop_hook_active: true`），它的回答会被忽略，所以那次 `Stop` 不取消息，消息留到你的下一条消息。agent 最后的回复在 `Stop` 输入的 `response_text` 里。

hook 拿得到会话（`session_id`）和它的文件夹（`cwd`），并把会话和文件夹一起登记。agent 自己运行的 shell 命令里有 `KIMI_CODE_SESSION_ID`（还有 `KIMI_CODE_WORKSPACE_ID`），所以它运行的命令归这个会话。Kimi Work 不给 MCP 服务器会话变量。只有进程或近期的 hook 能唯一确定会话时，daemon 才会把工具调用归给它。多个会话都匹配时，请查看返回的 `root` 确认文件位置。新作品暂时没有归属，评论会等到有会话接手后再送达。

## 向模型提问的页面

插件的 profile 没有 `generate`，所以向模型提问的页面（`use("sample")`）不会提供 Kimi 自己的模型；这样的页面会提供本机找到的其他应用。

## 检查过什么

还没有在运行中的应用里检查。2026-12-08，Kimi Work 3.2.31，macOS：

- 读了它的代码（`daimon-bundle/app/daimon/dist/kimi-code-v2/kernel-bundle.mjs`），核对上面各节说的：清单、根目录的 skill、MCP 服务器的文件夹和 Node.js、hook 的文件夹、输入和回答，以及 agent 运行 shell 命令时的会话变量。
- 构建出的插件通过了 Kimi Work 自带的 plugin-builder skill 的检查（`validate_plugin.py`），有一条提醒：带 hook 的插件登记前应先给用户看。
- 应用里自带的命令行把构建出的插件登记到了一个临时的共享目录（不是 Kimi Work 自己的）：`"ok": true`，未安装，skill 是 `open-artifacts`，MCP 服务器是 `open-artifacts`，三个 hook 事件都在。
- 2026-12-09，登录 Kimi Work 3.2.31 后，`open-artifacts agents install kimi` 把 Open Artifacts 管理的文件夹登记到了 Kimi Work 自己的个人插件市场（`daimon/plugin-market/personal/open-artifacts.json`：skill、MCP 服务器、三个 hook 事件，以及 `locales/zh-CN.json` 里的中文名称和说明）。

还要在应用里检查（先登录）：

1. 在「插件」→「个人」里点 ＋ 能装上 **Open Artifacts**。
2. 新建一个对话，能用到这个 skill；让它做一份幻灯片时走的是 daemon：MCP 工具可用，作品落在对话工作文件夹的 `artifacts/` 里，归 `kimi:<会话 id>` 所有。记下那个文件夹在哪里。
3. 三个 hook 都会运行：`SessionStart` 登记会话；从页面发出的评论随下一条消息送到；一轮结束时 `Stop` 让它接着做。
4. agent 在 Kimi Work 的内置浏览器里打开 `view_url`。
5. 更新 Open Artifacts 后运行 `open-artifacts agents update kimi`：「个人」里出现「更新」，点了之后 Kimi Work 用的是新版本。
