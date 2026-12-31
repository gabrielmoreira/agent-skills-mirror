# Open Artifacts for Trae

[English](README.md)

给 Trae 用：Trae 是字节跳动的 AI IDE（`Trae.app`，国际版）。幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统，每件作品是一个文件夹，在同一个本地页面里查看、编辑和评论：`/open-artifacts slides …`、`design …`、`whiteboard …`、`sheets …`、`data …`、`docs …`、`motion …` 或 `page …`。PATH 上要有 Node.js 22.18+：Trae 用它在 PATH 上找到的 `node` 运行插件的 MCP 服务器和 hook。

Trae 没有公开它的插件格式。这个插件按 macOS 上的 Trae 3.6.38 写成，依据是应用实际会加载什么，以及它的代码：见[检查过什么](#检查过什么)，那里也写了哪些没检查过。Trae 文档里的 [Trae 插件](https://docs.trae.ai/plugin/what-is-trae-plugin)是另一回事：那是字节跳动给 VS Code 和 JetBrains 系列 IDE 做的扩展，本插件不管它。

## 安装

一条命令，或者 Open Artifacts Desktop 侧边栏的 **Agent 插件**（**安装**），就能装上 Open Artifacts 自带的插件（和你的命令行或 Desktop 同一个版本，不下载任何东西）：

```bash
open-artifacts agents install trae
```

电脑上还没有 Open Artifacts 时，用 npx 运行：`npx -y @openartifactsai/cli@latest agents install trae`。

它做两件事，Trae 不必开着：

1. 把插件文件夹复制到 `~/.trae/plugins/local/open-artifacts/current`，并在里面写上 `.open-artifacts-install.json`（谁装的、哪个版本、什么时候）。
2. 往 `~/.trae/hooks.json` 里加三个 [hook](#hook)。这是 Trae 对所有项目生效的 hook 文件；Trae 不接受插件自带的 hook，所以只能写在这里。文件里你自己的 hook 原样保留。文件不是 Trae 能读的 JSON 时绝不会写它：命令以 `trae_hooks_unreadable` 停下，什么都不改。

然后退出 Trae 再打开，或者开一个新窗口：Trae 在打开窗口时查找插件。

### 在 Trae 的哪里能看到它

它是 Trae 的插件，带一个 skill 和一个 MCP 服务器，不过 Trae 只显示它的组成部分：

| Trae 里的位置 | 显示 |
| --- | --- |
| 对话框的 **+ → Skills** | skill `open-artifacts` |
| **Marketplace → Manage → MCP** | 服务器 `open-artifacts` |
| **Marketplace → Manage** 的 **Plugins** 和 **Skills**，以及对话框的 **+ → Plugins** | 看不到它 |

最后一行是 Trae 定的：这几个列表只收你的账号从 Trae 市场添加的插件，本机插件的清单怎么写都不影响。我们没有找到向这个市场提交插件的入口。

`open-artifacts agents list` 显示装的是哪个版本、要不要升级。缺了 hook（`trae-hooks-missing`，**修复**会补上），或者 Trae 里还有另一份 Open Artifacts（`trae-other-copy`），它也会提示。Trae 会加载 `~/.trae/plugins/` 下每个市场文件夹，同一个插件有几个版本时用最新的，所以请删掉另一份。

### 手动安装

Trae 没有插件仓库。从 [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases) 下载 `open-artifacts-trae.zip`，解压后把其中的 `trae/` 文件夹复制成 `~/.trae/plugins/local/open-artifacts/current`（Windows 上是 `%USERPROFILE%\.trae\…`）。最后一层文件夹不能少：直接放在 `open-artifacts/` 里的插件，Trae 不加载。在源码仓库里，`node scripts/build-plugins.mjs` 会写出同样的文件夹 `dist/plugins/trae/`。

再把 hook 加进 `~/.trae/hooks.json`。文件不存在就用下面的内容新建；已经有了，就把每一项加进对应事件的列表：

```json
{
  "version": 1,
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$HOME/.trae/plugins/local/open-artifacts/current/skills/open-artifacts/scripts/open-artifacts.mjs\" hook SessionStart --harness trae",
            "timeout": 30
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$HOME/.trae/plugins/local/open-artifacts/current/skills/open-artifacts/scripts/open-artifacts.mjs\" hook UserPromptSubmit --harness trae",
            "timeout": 30
          }
        ]
      }
    ],
    "Stop": [
      {
        "loop_limit": 10,
        "hooks": [
          {
            "type": "command",
            "command": "node \"$HOME/.trae/plugins/local/open-artifacts/current/skills/open-artifacts/scripts/open-artifacts.mjs\" hook Stop --harness trae",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
```

手动复制的那份，要等你同意，`agents install trae` 才会替换它（Desktop 会问你，终端里要加 `--replace`）。

### 国内版

`Trae CN.app` 的数据在 `~/.trae-cn`。`agents install trae` 不会找它，也没有人在那里试过这个插件。如果它加载插件的方式和国际版一样，按上面的手动步骤，把文件夹和三条命令里的 `.trae` 都换成 `.trae-cn` 就行。

## 升级和卸载

先更新 Open Artifacts，再运行 `open-artifacts agents update trae`（或者 Desktop 侧边栏 **Agent 插件** 里的 **升级**；`agents update --all` 会更新所有插件比它旧的应用），然后开一个新窗口。文件夹的路径不变，所以 hook 也不用改。手动安装的，用新 ZIP 里的 `trae/` 文件夹整个替换 `current`。

`open-artifacts agents uninstall trae`（Desktop：**卸载**，会先问你）删掉这个文件夹，并从 `~/.trae/hooks.json` 里去掉那三个 hook；文件里只有它们时，文件也删掉。

## 带来什么

| 部分 | 文件 | 作用 |
|---|---|---|
| 清单 | `.trae-plugin/plugin.json` | 名字、版本、说明、图标，以及下面两个路径 |
| MCP 服务器 | `.mcp.json` | 服务器 `open-artifacts`，提供 `Artifact`、`ArtifactData`、`ArtifactComments` 和 `ShowArtifact` 工具：`node ./skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness trae --no-workspace`（stdio，经本地 daemon） |
| Skill `open-artifacts` | `skills/open-artifacts/` | skill，讲怎样用工具开始做作品，`vendor/` 里是运行时和编辑器 |
| 图标 | `assets/icon.png` | |

Trae 给每个窗口启动一个 MCP 服务器，工作目录是插件的文件夹，所以服务器不报自己的文件夹（`--no-workspace`）。在参数里写 `${workspaceFolder}` 能拿到窗口的文件夹，但窗口没打开文件夹时，Trae 不会启动用了它的服务器。

## 作品放在哪里

新作品放在对话的文件夹里：`artifacts/<slug>`，归这个对话所有（`trae:<会话 id>`）。Trae 每次调用工具都会报是哪个对话（`chatSessionId`），而 hook 已经告诉 daemon 这个对话在哪个文件夹里工作。没有 hook，或者窗口没打开文件夹时，新作品放到 `~/OpenArtifacts/artifacts/<slug>`。想让所有作品都放在那里，在页面的设置里打开，或者在你的终端里运行 `open-artifacts config set artifactsLocation home`（见[设置](../../docs/settings.zh-CN.md)）。

Agent 用链接给出页面，在你的浏览器里打开。

## 发送给 Agent

Trae 没法为一条评论自己开始新的一轮。你从页面发送的内容会这样到达拥有这件作品的对话：

- Agent 正在工作时，随它下一次 Open Artifacts 调用的结果一起到；
- 一轮结束时：`Stop` hook 让 agent 带着它继续（最多连续 10 次，即 hook 的 `loop_limit`）；
- 对话空闲时，随你的下一条消息，或者在对话重新打开时到。

### Hook

| 事件 | 作用 |
|---|---|
| `SessionStart` | 登记对话和它的文件夹，并交出在等它的消息 |
| `UserPromptSubmit` | 随你的消息交出在等的消息 |
| `Stop` | 交出 agent 工作期间到达的消息，让它继续 |

它们按 `claude-code` 这种 hook 方言回答，Trae 认这种格式。

## 限制

- **两份 hook。** Trae 还能导入 Claude Code 和 Codex 的插件和 hook（它设置里 **Load Settings** 下的开关）。如果那边也装了 Open Artifacts，开关又开着，Trae 可能连那个应用的 hook 和服务器一起运行，它们会以那个应用的名义说话。关掉开关，或者两边只留一个。
- **Agent 权限。** Trae 的 agent 运行的命令都带着 `TRAE_CHAT_SESSION_ID`，所以 [agent 不能做的事](../../docs/settings.zh-CN.md#agent-权限)在那里同样会被拒绝：比如 `agents install`，要由你在自己的终端里运行。
- **分享服务器。** 插件没有设置项：在 `preset.json` 里指定服务器（见[连接 Agent](../../docs/connecting-agents.zh-CN.md)）。
- **会调用模型的页面**（`use("sample")`）只有在 Trae 的 MCP 客户端声明支持 sampling 时，才能选 Trae 自己的模型。

## 出问题时

- `open-artifacts agents list` 会说明装了什么、hook 在不在、有没有另一份。
- 看不到工具：开一个新窗口，在 **Marketplace → Manage → MCP** 里找 `open-artifacts`，并确认终端里 `node --version` 是 22.18 或更高。
- 收不到评论：运行 `open-artifacts agents repair trae`。
- 在项目文件夹里运行 `open-artifacts doctor --harness trae`，会说明作品放在哪里，并检查 daemon。

## 检查过什么

2026-12-22，macOS 上的 Trae 3.6.38（国际版，已登录）：

- 打开窗口时，Trae 从 `~/.trae/plugins/local/open-artifacts/current` 加载了构建好的插件，几秒内启动了它的 MCP 服务器；打开了文件夹的窗口和没打开文件夹的窗口都是这样。它列出了工具，**Manage → MCP** 里显示服务器已连接。只装了这个插件时，对话框的 **+ → Skills** 菜单里有 `open-artifacts`。
- 试过直接放在 `open-artifacts/` 里的插件、把服务器写在清单里的插件，以及窗口没打开文件夹时用了 `${workspaceFolder}` 的服务器：前两种不加载，后一种不启动。
- `agents` 端到端测试在假的 Trae 里安装、升级、卸载它，再按 `hooks.json` 里的命令运行 `SessionStart` hook，按 `.mcp.json` 启动 MCP 服务器，输入照 Trae 代码里的样子给：作品落在对话的文件夹里。单元测试覆盖插件的文件、hook 的回答，以及你自己的 hook 文件会怎样。

下面这些是从 Trae 的代码里读到的，还没有在对话里见过：

- 工具调用里的 `chatSessionId`、hook 输入里的 `session_id` 和 `TRAE_CHAT_SESSION_ID` 是同一个 id。如果不是，作品会放到 `~/OpenArtifacts`，评论要等这个对话下一次调用工具；
- Trae 会运行 `~/.trae/hooks.json` 里的 hook，并在 `Stop` 之后继续；
- `ShowArtifact` 在对话里显示的卡片。

没试过：Windows（项目的 CI 除外）、Linux 和国内版。
