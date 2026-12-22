# Gemini 应用里的 Open Artifacts

[English](README.md)

macOS 上的 Gemini 应用能连 MCP 服务器，但没有插件、hooks，也没有文件工具。把 Open Artifacts 加成一个本地 MCP
服务器后，Gemini 就能把幻灯片、设计稿、白板、表格、数据看板、文档、网页和动画做成作品，作品的文件经 `Artifact`
工具写入。（Antigravity 是另一个应用，有自己的[插件](../antigravity/README.md)。）

## 接入

[Open Artifacts Desktop](../../README.zh-CN.md) 和命令行都可以安装、升级和卸载这个连接器。
如果想自己在 Gemini 里添加，按[用 npx](#用-npx) 的步骤操作，需要 Node.js 22.18 或更新版本。

### 用 Open Artifacts Desktop 或命令行

1. 先打开一次 Gemini，让它创建本地连接器数据库。
2. 在 Desktop 里打开 **Agent 插件**，在 **Gemini** 那一行点 **安装**。如果旧版已复制启动器，但 Gemini 里没有连接器，
   点 **修复**。本地 MCP 服务器需要权限来加载自身文件、写入作品。请核对权限请求。
   只有在你信任 Open Artifacts，允许它读取、写入和执行这台 Mac 上的文件并访问网络时，才点 **允许完全访问**。
3. 退出并重新打开 Gemini，在 **Customize → Connectors → Custom apps** 下查找 **Open Artifacts**。

用命令行安装时，运行 `open-artifacts agents install gemini`。如果之前没有装完整，运行 `open-artifacts agents repair gemini`。
看到 `needs_approval` 时，核对请求的权限。如果同意，在同一条命令后加上 `--approve` 和它打印的指纹，再运行一次。
然后按第 3 步重新打开 Gemini。

Open Artifacts 把启动器放在主文件夹下的 `gemini/open-artifacts/`，并在 Gemini 里登记 `/bin/sh …/mcp.sh`。
这个脚本用 Node.js 22.18 或更新版本运行本机最新的 Open Artifacts 运行时。没有合适的 Node.js 时，
它会使用 Desktop 自己的可执行文件。Desktop 会检查启动器、连接器的命令和权限，以及登记的三个工具。

如果安装失败，查看 Gemini 那一行的提示。用命令行的 `--json` 参数可以看到下面的错误码。

- **还没创建连接器数据库**（`gemini_store_missing`）。在 Gemini 里打开 **Customize → Connectors**，然后重试。
- **无法访问数据库**（`gemini_store_unavailable`）。退出 Gemini 后重试。Open Artifacts 不会替换无法读取或格式不兼容的数据库。
- **路径里有空格**（`gemini_path_spaces`）。Gemini 会按空格拆分命令。如果 Open Artifacts 主文件夹的路径里有空白字符，
  可以按下面的步骤用 npx 手动添加连接器，无需移动作品库。

### 用 npx

#### 1. 拿到要填给 Gemini 的命令

Gemini 启动服务器时用的不是你终端里的 `PATH`，按名字既找不到 `npx` 也找不到 `node`：只写
`npx @openartifactsai/cli …` 会报 `env: node: No such file or directory`。下面这条命令开头的
`/usr/bin/env PATH=…` 就是告诉它 Node 在哪里。用 Homebrew 或 nodejs.org 的安装包装的 Node，直接照抄这一行：

```text
/usr/bin/env PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin npx -y @openartifactsai/cli@latest mcp --harness gemini
```

用 nvm 等版本管理器的话，Node 在别的文件夹里。下面这条会打印出适合你的那一行：

```bash
echo "/usr/bin/env PATH=$(dirname "$(node -p process.execPath)"):/usr/bin:/bin npx -y @openartifactsai/cli@latest mcp --harness gemini"
```

这个文件夹属于某一个 Node 版本。删掉那个版本后，要重新打印一次，并更新连接器。

想确认命令没错，可以把它粘到终端里回车：正确的话它什么都不输出，停在那里等输入，按 Control-C 结束。第一次启动
会下载这个包，所以要联网，也会慢一点。

#### 2. 在 Gemini 里添加

1. 在 Gemini 左侧栏点 **Customize**，再打开 **Connectors**。
2. 点 **+ Custom**，会弹出 **Connect to an MCP server** 对话框。
3. 保持选中 **Local MCP**。**Cloud MCP** 要填一个公网地址，不是给你 Mac 上的服务器用的。
4. 按下表填写：

   | 栏位 | 填什么 |
   | --- | --- |
   | Name | `Open Artifacts` |
   | Description | 随便写，比如 `Make slide decks, docs, dashboards, whiteboards and pages as live local artifacts` |
   | Command | 第 1 步的整行命令 |
   | Allow full file access | 勾选 |

   **Allow full file access** 一定要勾。不勾的话，Gemini 会把服务器放进沙盒里运行，服务器读写不了它要用的文件，
   也写不了作品。
5. 点 **Next**。Gemini 会先把服务器启动一次，检查能不能用。
6. 在下一页勾选 **I understand and accept the security and privacy risks of connecting this custom app.**，再点
   **Connect**。

之后 Connectors 的 **Custom apps** 里就能看到 Open Artifacts。Gemini 只在对话用到它时才启动服务器。

### 连不上的时候

- 点 **Next** 后提示 **Couldn't start server**：先确认勾了 **Allow full file access**，再点一次 **Next**。不勾的话，
  **View logs** 里会看到 `Cannot find module …` 这类错误。
- **View logs** 里是 `env: node: No such file or directory`：`PATH=` 那段里没有 Node 所在的文件夹。按第 1 步重新
  打印一行。
- 其他错误：按第 1 步的方法在终端里试一下这一行。

### 改用自己安装的版本

想固定用某个版本的话，就自己装命令行，把 `node` 和 `open-artifacts` 的完整路径填给 Gemini：

```bash
npm install -g @openartifactsai/cli
echo "$(which node) $(which open-artifacts) mcp --harness gemini"
```

把第二条命令输出的那一行填进 **Command**，比如
`/opt/homebrew/bin/node /opt/homebrew/bin/open-artifacts mcp --harness gemini`。如果这一行里有 `not found`，说明没装上。

装了 [Antigravity 插件](../antigravity/README.md)的话，也可以用它那一份，`open-artifacts agents update antigravity`
会让它保持最新。下面这条打印出对应的命令：

```bash
echo "$(which node) $HOME/.gemini/config/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness gemini"
```

## 使用

在对话里 @ **Open Artifacts**（对话会切到 Task 模式），说要做什么，比如「做一份 5 页的……幻灯片」「一个番茄钟
页面」。每次调用工具前 Gemini 都会问一次。选 **Allow once**，下次还会问；选 **Always allow**，这个工具以后就不再问。
Gemini 写入内容后，页面会在浏览器里打开，回复里也有它的链接。

新作品放在你的 Open Artifacts 文件夹 `~/OpenArtifacts/artifacts/<slug>`。Gemini 在临时文件夹里启动服务器，
那里不算项目文件夹（[设置](../../docs/settings.zh-CN.md)）。

## 评论和「发给 agent」

Gemini 没有 hooks，外面也没有办法让 Gemini 开始一轮对话。在页面上评论并点 **Send** 之后，回到 Gemini 的对话里说
**「看评论」**。Open Artifacts 把 Gemini 应用的所有对话算作同一个会话，所以哪个对话都能找到这个作品
（`Artifact {action: "list"}`），并读到你发来的内容。还没处理的消息也会跟着 Gemini 下一次调用 Open Artifacts 的结果
一起回来。`gemini` profile 的规则会让 Gemini 每次给你页面时都提醒你这一点。

## 升级或卸载

- **用 Desktop 或命令行安装的**，点 **升级**（`open-artifacts agents update gemini`）会替换启动器文件夹，
  保留连接器的命令和已有的完整文件访问权限。要同时移除连接器和文件夹，在 Gemini 那一行选 **⋯ → 卸载** 并确认，
  或运行 `open-artifacts agents uninstall gemini`。Open Artifacts 只移除命令与这个启动器完全匹配的连接器。
  使用 `npx` 或其他路径的连接器会保留。
- **手动添加的**，用 `@latest` 时，npx 会在 Gemini 每次启动服务器时查找最新版本。
  全局安装的版本用 `npm install -g @openartifactsai/cli@latest` 升级。
  用 Antigravity 那一份时，运行 `open-artifacts agents update antigravity`。
  要移除手动添加的连接器，请在 Gemini 的 **Customize → Connectors** 里操作。

改动后，退出并重新打开 Gemini。作品仍保留在作品库中。

## 测过什么

Gemini 1.159.4（macOS，2026-12-20），用的是 0.32.1 的 runtime，没有带 `--harness`。勾选全盘访问后，连接器在
`/private/tmp` 里启动，列出了三个工具。在 Task 模式下，Gemini 用 `Artifact {action: "publish", url, files}` 写入
`index.html`，做出了一个网页作品（番茄钟），页面能正常使用。不勾全盘访问时服务器起不来。`gemini` profile 和
聊天应用共用一个会话这两项是这次测试之后加的。之后按 Gemini 启动服务器的方式，对源码重放了一遍（在 `/private/tmp`、用图形界面
的 `PATH`、没有会话变量、两个对话即两个进程）：`initialize` 里带上了规则，作品放进 Open Artifacts 文件夹、归 `gemini:app`，
第二个对话把它列为自己的，从页面发出的请求跟着第二个对话的第一次调用回来。

npx 那一行也按同样的方式重放过
（按空格拆开，不经过 shell）：npm 缓存里已经有包时，`initialize` 0.5 秒就有回应，缓存是空的时候 1.5 秒；只写
`npx …` 则报 `env: node: No such file or directory`。这条 npx 命令还没有在应用里实际跑过。
我们还分别用 Homebrew 的 Node.js 和 Open Artifacts Desktop 自带的可执行文件（Electron 45，作为 Node 运行），
测试了安装好的 `mcp.sh`。两次都回应了 `initialize`。

我们还在 macOS 上用 Gemini 1.159.4 实测了 Desktop 的**卸载**和**安装**。每次操作后都退出并重新打开 Gemini，
在 **Customize → Connectors** 搜索 `open`。卸载后该条目消失。授权并安装后，**Custom apps** 里出现了
**Open Artifacts**，详情中列出了 `Artifact`、`ArtifactData` 和 `ArtifactComments`，调用权限均为 **Always ask**。
连接器登记的命令用 0.33.1 运行时成功响应了 `initialize` 和 `tools/list`。
