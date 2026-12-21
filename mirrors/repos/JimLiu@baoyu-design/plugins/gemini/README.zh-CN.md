# Gemini 应用里的 Open Artifacts

[English](README.md)

macOS 上的 Gemini 应用能连 MCP 服务器，但没有插件、hooks，也没有文件工具。把 Open Artifacts 加成一个本地 MCP
服务器后，Gemini 就能把幻灯片、设计稿、白板、表格、数据看板、文档、网页和动画做成作品，作品的文件经 `Artifact`
工具写入。（Antigravity 是另一个应用，有自己的[插件](../antigravity/README.md)。）

## 接入

有两种方式。装了 [Open Artifacts Desktop](../../README.zh-CN.md) 或命令行的话，让 Open Artifacts 来安装，它会负责保持更新。
否则就给 Gemini 填一条 `npx` 命令，除了 Node.js 22.18 或更新的版本，不用再装别的。

### 用 Open Artifacts Desktop 或命令行

1. 在 Open Artifacts Desktop 里打开 **Agent 插件**，在 **Gemini** 上点 **安装**。也可以运行：

   ```bash
   open-artifacts agents install gemini
   ```

   它会在 Open Artifacts 的主文件夹里放一个小文件夹（`~/.agents/open-artifacts/gemini/open-artifacts/`）。里面的
   `mcp.sh` 运行这台电脑上最新的 Open Artifacts 运行时：有 Node.js 22.18 或更新版本时用它，没有就用 Open Artifacts
   Desktop 自己的可执行文件，所以只装了 Desktop 的电脑也不需要 Node.js。
2. 按[下面第 2 步](#2-在-gemini-里添加)在 Gemini 里添加。**Command** 填页面上 **查看步骤** 里给出的那一行（或者
   `open-artifacts agents guide gemini` 打印出的那一行）。用户名是 alex 的话，就是：

   ```text
   /bin/sh /Users/alex/.agents/open-artifacts/gemini/open-artifacts/mcp.sh
   ```

之后这个页面会显示 Gemini 有没有在运行它、用的是哪条命令、有没有全盘访问权限。**升级**（或**全部更新**）会替换这个
文件夹，Gemini 里的命令不用改。这个页面从不改 Gemini 自己的设置：添加和删除连接器都在 Gemini 里做。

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
   | Command | 第 1 步的整行命令，或者上面 `mcp.sh` 那一行 |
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

## 升级

用 Open Artifacts 安装的：Open Artifacts Desktop 的 **升级**（或 `open-artifacts agents update gemini`）会替换那个文件夹，
而里面的启动器总是运行这台电脑上最新的运行时，所以更新 Desktop 就够了。之后退出并重新打开 Gemini。用的是 npx 那一行的话，`@latest` 会让 npx 在 Gemini 每次启动服务器时去查最新版本，所以退出并重新打开 Gemini 就行。
用的是自己安装的版本，就运行 `npm install -g @openartifactsai/cli@latest`（用 Antigravity 那一份的话，运行
`open-artifacts agents update antigravity`），然后退出并重新打开 Gemini。

## 测过什么

Gemini 1.159.4（macOS，2026-12-20），用的是 0.32.1 的 runtime，没有带 `--harness`。勾选全盘访问后，连接器在
`/private/tmp` 里启动，列出了三个工具。在 Task 模式下，Gemini 用 `Artifact {action: "publish", url, files}` 写入
`index.html`，做出了一个网页作品（番茄钟），页面能正常使用。不勾全盘访问时服务器起不来。`gemini` profile 和
聊天应用共用一个会话这两项是这次测试之后加的。之后按 Gemini 启动服务器的方式，对源码重放了一遍（在 `/private/tmp`、用图形界面
的 `PATH`、没有会话变量、两个对话即两个进程）：`initialize` 里带上了规则，作品放进 Open Artifacts 文件夹、归 `gemini:app`，
第二个对话把它列为自己的，从页面发出的请求跟着第二个对话的第一次调用回来。还没有在应用里实际跑过。npx 那一行也按同样的方式重放过
（按空格拆开，不经过 shell）：npm 缓存里已经有包时，`initialize` 0.5 秒就有回应，缓存是空的时候 1.5 秒；只写
`npx …` 则报 `env: node: No such file or directory`。这一行也还没有在应用里实际跑过。
`open-artifacts agents install gemini` 放好的文件夹也按同样的方式重放过：它的 `mcp.sh` 分别用 Homebrew 的 Node.js、
以及一个 Open Artifacts Desktop 构建的可执行文件（Electron 45，当作 Node 运行）启动了启动器，两次都回应了
`initialize`。`agents list` 读到了这台 Mac 上 Gemini 的存储，并说出了它的连接器运行的是哪条命令。
