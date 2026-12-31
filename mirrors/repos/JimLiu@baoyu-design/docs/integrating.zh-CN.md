# 把 Open Artifacts 接入 Agent 产品

[English](integrating.md)

这份指南写给发布 Agent 产品的工程师：桌面应用（Electron、Tauri）、IDE 扩展、命令行 Agent，或者带本地助手的网页应用，用不用 JavaScript 都行。读完后你能让三件事跑起来：

1. 你的 Agent 用 Open Artifacts 的工具做作品（幻灯片、设计、文档、表格、看板、白板、短片）；
2. 作品的页面显示在你的界面里；
3. 人在这些页面上写的东西（评论、**Ask**、页面请求）回到正确的 Agent 会话。

下面每一层停下来都是一个能用的状态。每一层都写明要写什么、人看到什么、怎么检查。

本机各个应用共用作品库的 [Agent 权限](settings.zh-CN.md#agent-权限)。受托操作仍要保留会话身份，重新连接时刷新缓存的提示和工具定义。
[可选的 HTTPS 入口](settings.zh-CN.md#通过-https-打开自己的作品库)供用户自己的浏览器使用，适配器仍走本机回环连接。

## 组成部分

```text
 your app ─────────── your adapter ──────── harness kit ─── WebSocket /__harness ───▶ daemon (one per computer)
 (chat, sessions,     (the code you write:   (@openartifactsai/       JSON-RPC 2.0          │  tools, library, wake,
  tool registry, UI)   sessions, tools,       harness-kit, or the                        │  type servers
                       wakes, pages)          stdio bridge)                              ▼
                                                                               Shell page  /a/<id>
 your UI ◀── iframe or top-level view ──────────────────────────────────────── (title bar, comments, share,
                                                                                export, "Ask") around the page
```

- **daemon**（`open-artifacts daemon`）每台电脑、每个 Open Artifacts 主目录（`~/.agents/open-artifacts`，或 `$OPEN_ARTIFACTS_HOME`）只跑一个。作品库、三个 Agent 工具、类型服务器、给各个 Agent 会话的收件箱都归它管。电脑上所有 Agent 应用共用它。
- **Shell** 是 daemon 的页面，地址是 `http://127.0.0.1:<port>/a/<id>`。它把作品的编辑器放进框架，画出标题栏、评论、分享和导出，并和嵌入它的一方通信。标题出现时，编辑器可能还在[等待能力授权](spec/embed.zh-CN.md#作品页面--shell初始视图与保存)。
- **你的适配器**（adapter）是你写的代码。它以你的 harness 身份（一个名字，比如 `my-agent`）连到 daemon，告诉 daemon 有哪些会话，把工具交给你的 Agent，接收唤醒，显示页面。
- **kit**（`@openartifactsai/harness-kit`，Node 22.18+ 或 Electron 自带的 Node）替 JavaScript 适配器处理连接：找到或启动 daemon、断线重连（用户在你的应用里停掉 daemon 之后不重连：[重启和停止](integrating/runtime.zh-CN.md#命令)）、重新挂上会话，并封装每个调用。用其他语言写的程序改为运行 `open-artifacts harness --stdio`（[非 JavaScript 应用](integrating/non-node.zh-CN.md)）。

## 选一个层级

| 层级 | 你要写什么 | 人看到什么 | 评论怎么回来 |
| --- | --- | --- | --- |
| 0. Skill + 命令行 | 复制 skill；Agent 在 shell 里运行 `open-artifacts …` | 聊天里的一个页面链接 | 在 Agent 下一次调用的结果里，或者它运行 `open-artifacts wait` 时 |
| 1. MCP | 一条 MCP 服务器配置（应用有 hooks 的话再加 hooks） | 一个链接，或你应用里的浏览器 | 在下一次工具结果里；有 hooks 时在会话开始、下一条消息、回合结束时；用 MCP 事件（Beta）时一发出就到 |
| 2. kit | 一个适配器：会话、原生工具、`wake` 回调 | 一个链接 | 立刻送到拥有该作品的会话 |
| 3. 页面放进你的界面 | `open` 回调和嵌入方式 | 聊天旁边的页面 | 同上，另外 **Ask** 会新建或打开你的会话 |
| 4. 作品库 | 根据作品事件生成卡片或列表 | 消息下面的卡片，或你自己的作品列表 | 同上 |

已有的集成分布在这些层级：Claude Code、Codex、Cursor、Copilot、Antigravity、Grok Build、ZCode、Devin、WorkBuddy、Kimi Work、MiniMax Code 和 Trae 是带 hooks 的第 1 层；DeepSeek Harness（`plugins/dsh`）、Pi（`plugins/pi`）、OMP（`plugins/omp`）和 OpenCode（`plugins/opencode`）是基于 kit 的完整适配器；Hermes Agent（`plugins/hermes`）是通过 `open-artifacts harness --stdio` 接入的 Python 完整适配器；豆包工作（`plugins/doubao`）是第 0 层，一个靠启动器运行命令行的 skill；Grok Bot（`plugins/grok-bot`）也是第 0 层，它的 Agent 在另一台电脑上工作，用 npx 在人的电脑上运行命令行。[`plugins/README.md`](../plugins/README.md) 列出了它们。

## 第 0 层：skill 和命令行

只要 Agent 能读 skill 文件、能运行命令，就能用 Open Artifacts。把 skill 写进应用的 skill 目录，放在你希望人输入的命令名下：

```bash
open-artifacts skill install --command open-artifacts --dir ~/.my-agent/skills
```

这会写出 `~/.my-agent/skills/open-artifacts/SKILL.md`；加上 `--harness my-agent` 时按你的 harness 渲染（它的 Agent 名字、命令、规则）。只有内容变了才会重写（文件里有一个 `etag`）；那里已有一个不是 Open Artifacts 写的 `SKILL.md` 时不会动它，除非加 `--force`。`open-artifacts skill render` 打印同样的内容但不写文件。

然后 Agent 从命令行调用工具，每次一个 JSON 参数：

```bash
open-artifacts artifact '{"action":"quickstart"}'
open-artifacts comments '{"action":"wait"}'
```

`open-artifacts` 是 `@openartifactsai/cli` 包；在插件里是 `node <plugin>/skills/open-artifacts/scripts/open-artifacts.mjs`。没有 daemon 在跑时它会启动一个。

如果你的应用的插件只能带 skill，大小限制又放不下运行时，可以像豆包工作的插件（`plugins/doubao`）那样带一个轻量 skill：按你的 harness 渲染的 SKILL.md，加上 `scripts/open-artifacts.mjs`，一个约 90 KB 的启动器。它运行电脑上不低于 skill 版本的最新运行时，第一次没有时下载正好这个版本的 `@openartifactsai/cli`（[运行时与更新](integrating/runtime.zh-CN.md#会下载运行时的启动器)），再带着 `OPEN_ARTIFACTS_HARNESS=<你的 harness>` 和 `OPEN_ARTIFACTS_PLUGIN_DIR=<skill 文件夹>` 运行它。它的 profile 写 `entry: "cli"`（[profile 参考](spec/profile.zh-CN.md)）。命令行永远不把插件或 skill 自己的文件夹当工作区：从那里运行时，做出来的作品放进用户的 Open Artifacts 文件夹。

Agent 不在人的电脑上运行的应用，那里没有启动器可写。给它的 profile 设 [`cli`](spec/profile.zh-CN.md#cli)，渲染出的 skill 和 `quickstart` 就给出这条命令行，Grok Bot 就是这样做的。命令前面的 `--harness <name>` 和 `--session-env <VAR>` 说明是哪个应用、哪个会话。

- **人看到什么：** Agent 回复作品的 `view_url`，人在浏览器里打开。
- **评论怎么回来：** 在 Agent 下一次工具结果的 `messages` 里，或者它运行 `open-artifacts wait` 时。
- **检查：** `open-artifacts doctor` 报告主目录、daemon、运行时和已安装的类型都正常。

## 第 1 层：MCP

如果你的 Agent 支持 MCP 服务器，加一个通过 stdio 运行桥接的服务器：

```bash
node <plugin>/skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness my-agent
```

`--harness` 指明你的 harness，这样它发出的调用会对应到你的 profile（Agent 名字、会话）。Agent 会拿到 `Artifact`、`ArtifactData` 和 `ArtifactComments`；客户端能显示 MCP Apps 时还有 `ShowArtifact`。
默认视图会嵌入实时页面，你的应用不让嵌入时改为显示页面的图片。Codex 和 GitHub Copilot 桌面应用会显示[只读预览](integrating/tools.zh-CN.md)。两者的图片都来自 `ArtifactPreview`，这个工具仅供卡片调用。

会话 id 来自 profile 的 `sessionEnv`。如果你的应用在它打开的每个终端里都设置这个变量，连人自己运行的命令也有（比如 Orca 的 `ORCA_PANE_KEY`），它就不能当 `sessionEnv`，因为 `sessionEnv` 会把命令标记为 agent 的；改在命令行上指明：`mcp --harness my-agent --session-env MY_PANE_ID`。

多个会话共用一个 MCP 服务器时，在每次调用的 `params._meta` 里用 `sessionId`、`threadId`、`conversationId` 或 `chatSessionId` 传会话 ID，和 hook 登记的 ID 保持一致。知道工作区的绝对路径时，一并传入 `workspace`。如果进程在会话的工作目录之外启动，用 `--no-workspace` 或 `OPEN_ARTIFACTS_NO_WORKSPACE=1` 让桥省略进程自己的目录。

进程在没人在里面干活的文件夹里启动时，这两样都不用：桥从不把磁盘根目录、临时文件夹或 Windows 自己的文件夹当工作区（放在这些文件夹里面的项目照样算）。桌面聊天应用就在这些地方启动 MCP 服务器，比如 Gemini 应用在 `/private/tmp`。这样的桥如果也报不出会话 ID，而你的 profile 是 `L1`、没有 `sessionEnv` 也没有 `hookDialect`，它就报会话 `app`。于是这个应用的所有对话是同一个会话：一个对话做的作品在下一个对话里也算 `mine`，评论等着这个会话。`gemini` profile 就是这样。

没有 ID 时，daemon 先找只属于一个会话的进程，再找这个应用近期唯一匹配的会话。给了工作区就只在其中查找。共用的父进程和 hook 的先后顺序都不能区分会话。若仍有多个候选，新作品暂时没有归属，评论等会话接手后再送达。有工作区时照常按工作区选目录，没有时默认放在用户的 Open Artifacts 文件夹。受限的 daemon 要求提供工作区。如果请求与桥指定的工作区冲突，就会拒绝创建作品。

带不了运行时、但能带 MCP 服务器和 hook 的插件，可以让两者都经过第 0 层的轻量启动器运行，MiniMax Code 的插件就是这样（`plugins/minimax`：skill 原样不动，`scripts/open-artifacts.mjs` 由 `packages/daemon/src/light-launcher.ts` 打包而成）。启动器遇到 `hook` 从不下载，因为应用只给 hook 几秒钟：电脑上没有运行时时，hook 什么也不做，由 MCP 服务器第一次启动时下载。

只用 MCP 的 Agent 在下一次工具结果的 `messages` 里收到评论。如果应用有 hooks，在 hooks 里运行 `open-artifacts hook <event> --harness my-agent`，评论就会在会话开始、人发下一条消息、回合结束时送到。hook 从 stdin 读你应用的 hook 输入，并按你应用的格式回答；用哪种格式由 profile 的 `hookDialect` 决定（`claude-code`、`cursor`、`copilot`、`antigravity`、`grok`、`kimi`，或你自己的映射，见 [Profile 参考](spec/profile.zh-CN.md)）。

如果你应用的 MCP 客户端接收 Claude Code 的 channel 通知（`notifications/claude/channel`），并在收到时开始一轮，就给桥加上 `--channel`：有评论在等这个会话时，它发一条一行的通知，只说是哪件作品（从不带评论内容），agent 再用 `ArtifactComments` 读取。这样不用 `nudge` 也能唤醒空闲的会话。

没有 hooks 的 MCP 客户端，也可以让评论一发出就推给它（Beta）：桥加上 `--events`，用 MCP 修订版 `2026-07-28` 和 Events 扩展通信，
评论就以 `artifact.feedback` 事件（`events/poll` 或 `events/stream`）送到，不再夹在工具结果里。详见 [MCP 事件](integrating/mcp-events.zh-CN.md)。

用一个 profile 告诉 daemon 你的 harness 是什么。把它放在插件里，由人（或在人自己的终端里运行的安装程序）添加：

```bash
open-artifacts harness add my-agent.json
open-artifacts harness list
```

- **人看到什么：** 一个链接；如果 Agent 在应用内置浏览器里打开 `view_url`，就是那个浏览器。profile 里写了 `"open": "browser"` 时，Agent 要显示页面，daemon 会打开电脑的浏览器（人打开了“agent 做的作品在这个 App 里打开”时，则交给 Open Artifacts Desktop：`opened_in: "desktop"`）。浏览器打不开（没有屏幕，比如在服务器上，或者设了 `OPEN_ARTIFACTS_BROWSER=orca`）而这里有 Orca 的命令行时，页面会成为包含会话文件夹的 Orca 工作区里的一个标签页：`opened_in: "orca"`。
- **检查：** `open-artifacts doctor --harness my-agent` 报告 profile；应用运行起来后，也会报告它的连接。

## 第 2 层：kit —— 原生工具、会话、唤醒

这一层你的应用保持一条实时连接。页面仍然通过链接打开，但评论一发出就送到拥有该作品的会话。下面的代码来自 [`examples/harness-node`](../examples/harness-node)，仓库的测试会让它连真实 daemon 跑一遍。

### 连接

来自 [`examples/harness-node/harness.mjs`](../examples/harness-node/harness.mjs)：

```js
export function connectHarness({ name = 'example-node', agentName = 'Example', wake, runtime = hostRuntime(), ...options } = {}) {
  return createHarness({
    harness: name,
    agentName,
    ...(runtime ? { runtime } : {}),
    commands: ['open-artifacts'],
    caps: { wake: { resume: true }, tools: 'native', library: 'own' },
    wake,
    ...options,
  });
}
export function callerOf(session) {
  return { session: session.id, workspace: session.workspace };
}
```

`createHarness` 通过 Open Artifacts 主目录里的 `daemon.json` 找到正在运行的 daemon，或者启动一个。启动需要运行时：传入 `runtime: { dir, version }`（你的应用附带的 `@openartifactsai/cli` 目录），或设置 `OPEN_ARTIFACTS_DAEMON_BIN`。两者都没有、电脑上也没有登记过的运行时，它会报 `no_daemon`（[运行时](integrating/runtime.zh-CN.md)）。

示例用同一个文件里的 `hostRuntime()` 告诉 kit 它附带的是哪个运行时：

```js
export function hostRuntime(folders = runtimeFolders()) {
  for (const dir of folders) {
    const version = runtimeInfo(dir)?.version;
    if (version) return { dir, version };
  }
  if (process.env.OPEN_ARTIFACTS_DAEMON_BIN) return undefined;
  throw new Error('No Open Artifacts runtime: install @openartifactsai/cli (npm install @openartifactsai/cli), or in this repository build it (npm run build, then node scripts/build-plugins.mjs).');
}
```

`runtimeFolders()` 列出已安装的 `@openartifactsai/cli` 包，在本仓库里还有构建好的 `skills/open-artifacts`；`runtimeInfo`（来自 kit）读出一个目录的版本。你的应用返回它自己包里的那个目录。

`caps` 告诉 daemon 你的适配器能做什么。只有传了 `wake` 回调，kit 才会声明 `wake`；只有传了 `open` 回调，才会声明 `open`。所以你没法声明自己处理不了的能力。

### 挂上会话

会话是你的 Agent 的一次对话。会话开始时挂上（attach），回合开始和结束时设置状态，会话关闭时卸下（detach）。来自 [`examples/harness-node/main.mjs`](../examples/harness-node/main.mjs)：

```js
await oa.attach({ ...callerOf(agent), title: agent.title, status: 'running' });
// …
await oa.status(callerOf(agent), 'idle');
```

`session` 是你给它的 id，`workspace` 是它工作的项目目录。会话处于 `running` 时，这一回合正在处理的 artifact（对它调用过工具、创建、打开或写过它，或收下了它的唤醒）从那一刻起，页面和 Shell 顶栏都显示 Agent 正在工作（空画布显示这一句，不再提示添加内容）；它拥有的其他 artifact 页面保持原样。回合结束时把它设回 `idle`。重连后 kit 会重新挂上每个会话。会话不在时收件箱里攒下的消息，挂上时会交给你的 `wake` 回调。

### 注册工具

把 daemon 的工具注册到 Agent 自己的工具表里，每次调用都带上会话作为调用方。来自 [`examples/harness-node/tools.mjs`](../examples/harness-node/tools.mjs)：

```js
export async function registerTools(oa, agent) {
  const definitions = await oa.tools();
  for (const tool of definitions) {
    agent.register(tool.name, {
      description: tool.description,
      inputSchema: tool.inputSchema,
      run: (args) => oa.call(tool.name, args, callerOf(agent)),
    });
  }
  return definitions.map((tool) => tool.name);
}
export function reportWrites(oa, agent, paths) {
  return oa.wrote(paths, callerOf(agent));
}
```

调用方决定了哪个会话拥有作品，评论也就回到那个会话。Agent 用自己的文件工具往作品目录里写文件时，用 `wrote`（`agent.wrote`）报告：daemon 会记下这些是 Agent 写的，不会再把它们当成人的修改报回来。[Agent 工具](integrating/tools.zh-CN.md) 讲操作类别、哪些数据会离开电脑、会话权限。

### 接收唤醒

人在页面上发送评论或使用 **Ask** 时，daemon 会在拥有该作品的会话的适配器上调用 `wake.deliver`。来自 [`examples/harness-node/wakes.mjs`](../examples/harness-node/wakes.mjs)：

```js
export function routeOf(params) {
  return params.source?.from?.kind === 'owner' ? 'turn' : 'notice';
}
export function wakeHandler(sessions, { onWake = () => undefined } = {}) {
  return (params) => {
    const agent = params.session ? sessions.get(params.session) : null;
    if (!agent) return 'failed';
    const route = routeOf(params);
    agent.add(route === 'turn' ? 'user' : 'notice', params.text);
    onWake(params, route, agent);
    return 'delivered';
  };
}
```

只有所有者的话才变成用户回合。作品分享对象写的评论、后台任务完成的通知，都是 Agent 在下一回合看到的提示。接不住时回答 `failed`：daemon 会把消息留在收件箱里。[唤醒](integrating/wake.zh-CN.md) 解释每种回答，以及为什么要这样分流。

用户在主页新建的作品没有可以唤醒的会话。传入 `startSession` 后，它的页面会提供在你的应用里开“新会话”，即使你的应用当时一个会话都没挂上：kit 会声明 `caps.sessions.start`，你的回调负责新开一个会话，并把 `text` 作为它的第一条消息（[新开一个会话](integrating/wake.zh-CN.md#新开一个会话)）：

```js
startSession: async ({ text, artifact }) => {
  const session = await myApp.newSession({ title: artifact.title, firstMessage: text });
  return { session: session.id }; // daemon 会把它设为作品的所有者
},
```

再传入 `sessionModels`，用户就能先挑模型和它的推理强度；它们作为 `model` 和 `effort` 传给 `startSession`（[让用户挑模型](integrating/wake.zh-CN.md#让用户挑模型)）。

### 检查

```bash
node examples/harness-node/main.mjs --workspace /tmp/demo --once
```

它会打印 `connected`、`tools`、`skill`、`published`、`opened` 和 `ready <url>`。打开页面（`open-artifacts open <url>` 会打印地址），写一条评论并点 **Send to agent**：会出现 `wake turn comment from owner on "…"` 这一行。在第二个终端里，`open-artifacts doctor --harness example-node` 会显示适配器已连接（在 `main.mjs` 不带 `--once` 运行时执行）。

## 第 3 层：把页面放进你的界面

只需要在内部门户中展示已发布的作品时，见[在门户中嵌入作品](hosting.zh-CN.md#在门户中嵌入作品)。下面两种方式使用本机 daemon。

数据看板可用 `#traffic` 这样的片段标记图表。在外层 iframe 中用带卡片片段的地址打开看板时，它会以只读方式展示卡片。
需要完整编辑器时，先用不带片段的地址加载，再调用 `goto(hash)`。[嵌入指南](integrating/embedding.zh-CN.md) 也介绍了白板的新卡片如何根据实时页面的内容调整尺寸。

传入 `open` 回调，并说明嵌入方式。之后 daemon 会调用 `host.open`，而不是把链接交给 Agent，由你的应用显示 Shell 页面。

| 方式 | 加载什么 | 消息怎么走 | 适用于 |
| --- | --- | --- | --- |
| 框架 | 在你页面的 `<iframe>` 里加载 `viewUrl` | 你的页面和 Shell 之间用 `postMessage` | 你的界面是从自己的源提供的网页 |
| 顶层视图 | 在 webview、标签页或窗口里加载 `embedUrl`（带一次性视图票据） | 经过 daemon：`shell.event` 到你的适配器，`shellCommand` 回去 | Electron、Tauri、IDE webview，或任何没有父框架的视图 |

顶层视图的写法，来自 [`examples/harness-electron/src/pane.mjs`](../examples/harness-electron/src/pane.mjs)（这个示例没有在 Electron 里跑过，见[已知限制](integrating/limits.zh-CN.md)）：

```js
const embed = embedArtifact(this.transport(request.view), {
  url: request.embedUrl,
  harness: 'electron-example',
  agentName: this.agentName,
  toolbar: false,
  theme: themeOf(),
  // …
  capture: async () => (await view.webContents.capturePage()).toJPEG(70),
  saveThumbnail: (jpeg, artifact) => this.oa.saveThumbnail(artifact, jpeg),
});
```

三条规则决定这样做是否安全：

- **只加载 daemon 列出的源。** `embedOrigins()` 列出它们，`embed/origins` 事件会更新它们。绝不要放行“整个回环地址”。[`examples/harness-node/allowlist.mjs`](../examples/harness-node/allowlist.mjs) 就是这么做的。
- **框架方式要声明你自己的源。** `embed: { origins: ['https://app.example.com'], mode: 'frame' }`。对未声明的宿主，Shell 不给提示文本、不给评论文本、不给外链、不报告保存的文件、不显示目的地。从 `file://` 加载的页面源是 `null`，永远无法声明：请用自定义协议提供界面，或改用顶层视图。
- **远程类型的页面先问。** 页面在另一台电脑上的类型会带着 `remote` 到来；kit 会先问你的 `allowRemote` 再显示（`embed.remote: 'ask'`，默认），或者永不显示（`deny`）。`allow` 只给面板本来就是通用浏览器的宿主用（[远程类型](integrating/remote-types.zh-CN.md)）。

页面会告诉你人在哪里（`onPlace`）、选中了什么（`context()`，功能 `view.context`），并请你新建或打开会话（`onNewSession`、`onOpenSession`）。它也会说自己的保存状态（`onSaved`），这样关闭会丢失工作的视图前你的应用可以先问人；你的应用有标签页时，`switcher: true` 隐藏 Shell 自己的作品切换。`home: true` 让 Shell 顶栏最前面多一个回到你的作品库的首页按钮（它调用 `onClose`），代替关闭按钮；给了 `onOpenBrowser`，标题菜单里的“在浏览器中打开”会把地址交给你，在电脑的浏览器里打开，适合自己不开标签页的视图。要显示人在你的应用里挑的作品、没有 Agent 发起时，调用 `oa.view(url)`（功能 `view.open`）。[在你的界面里显示页面](integrating/embedding.zh-CN.md) 有完整列表和 webview 检查清单；[Embed 参考](spec/embed.zh-CN.md) 列出每条消息。

按作品保存 `onPlace` 给出的位置片段。把完整片段传给 `goto`，就能保留嵌入的 Motion 影片所选的版本和观看模式。片段为空时，清除这份作品保存的位置。

- **人看到什么：** 页面在聊天旁边打开；**Ask** 进入你的会话；作品库里出现缩略图。
- **检查：** 你的 `open` 回调接下页面时，`main.mjs` 打印 `opened in-host`；你的视图只加载允许列表里的源。

## 第 4 层：作品库

你的应用可以用自己的方式展示人的作品。三种选择，用 `caps.library` 声明：

- `home`：用 `embedLibrary` 嵌入 daemon 的首页，只显示你的 harness 或某个工作目录的作品。旁边有对话时，`onMessage` 让模板就在那个对话里开始。
- `cards`：在创建或修改了作品的那条消息下面放一张卡片。
- `own`：你自己的列表，根据作品事件维护。

`cards` 还会改变 Agent 得到的说明：它只说作品的标题，不给页面地址（那是这台电脑上的地址，而且会变），因为点卡片就能打开。没有窗口能显示页面时，`Artifact open` 回答作品已经做好、从卡片打开。除此之外，这个值只是声明：daemon 记下它并显示出来（日志、`GET /api/open-artifacts.harnesses`、`doctor --session`）。你的应用没有列出作品的地方时就不写 `library`；没有表示这种情况的值，写不写作品事件和首页都一样工作。

来自 [`examples/harness-node/artifacts.mjs`](../examples/harness-node/artifacts.mjs)，每个作品和会话一张卡片，以 `open-artifacts://` 链接为键：

```js
export function cardOf(report, language = 'en') {
  if (report.change === 'removed') return null;
  const { artifact } = report;
  const madeWith = artifact.template && templateNameIn(artifact.template, language);
  return { url: artifact.url, title: artifact.title, type: artifact.type, madeWith, thumbnail: artifact.thumbnail, updatedAt: artifact.updatedAt };
}
```

`artifact.typeTitle` 是类型的英文名；`artifact.template` 是制作时用的模板，没有就是 `null`。套件里的 `templateNameIn(template, language)` 按你的应用正在用的语言给出模板名（模板提供了这种语言时），卡片就能写「播客精华」而不是「Doc」。旧版 daemon 不发其他语言的名字，这时得到的是模板自己的名字。

`on('artifact')` 报告作品库里每个 `created`、`updated` 或 `removed` 的作品，以及谁改的、改了哪些文件。只有当你的 harness 的某个会话拥有它时，`session` 和 `workspace` 才有值；`removed` 报告不带会话，所以要按链接找卡片：同一个文件里的 `followArtifacts` 会把它从每个会话里删掉。用 `open-artifacts://artifact/<id>` 链接作键：daemon 换端口重启后页面地址会变，`viewUrl(url)` 给出当前地址。一直开着的页面在重启后会自己恢复，顶层视图由 kit 认领回来；认领不回来的才需要一张新票据（`onViewEnded`，见[在你的界面里显示页面](integrating/embedding.zh-CN.md#顶层视图)）。

## 可选：作为你产品的一部分来提供

有自己的 Open Artifacts 主目录的应用，可以用 `createHarness` 的 `host` 一次说清产品提供什么：哪些类型、谁做的模板、自己的市场、一开始就装好什么，以及用户在应用的哪里做各种事。之后用 `oa.templates` 在自己的页面里列出、安装模板并开始制作；Agent 需要模板时，由 `host.onInstallRequest` 来问用户。见[把 Open Artifacts 做进你的产品](integrating/host-app.zh-CN.md)和 [`examples/host-app`](../examples/host-app/README.md)。

## 可选：替页面调用模型

页面可以向模型要一段文字，由用户选谁来回答。给 `createHarness` 传 `sample`，你的应用就成了可选的一项：它用自己的模型和额度回答每一轮，授权、次数上限、缓存和工具的多轮循环仍由 daemon 负责。

```js
const oa = await createHarness({
  harness: 'my-agent',
  wake,
  sample: {
    caps: { stream: true },
    run: async (round, { onText, signal }) => myModel.answer(round, { onText, signal }),   // → { text, stop, model?, usage? }
  },
});
```

这一轮不是拥有该作品的会话里的回合：没有历史，没有会话的工具，`session` 只供参考。[替页面调用模型](integrating/sampling.zh-CN.md)讲了一轮的内容、流式输出、取消、拒绝和测试。

## 可选：把你的应用的 MCP 服务器借给页面

页面可以调用 MCP 服务器的工具。除了这台电脑的连接器（`connectors.json`），它还可以用 `host:<名字>` 指明你的应用的某个服务器。给 `createHarness` 传 `mcp` 就能把它们借出去：你列出服务器和工具、执行每次调用，页面的声明、用户的许可、对可能改动数据的调用的确认和计数仍由 daemon 负责。

```js
const oa = await createHarness({
  harness: 'my-agent',
  wake,
  mcp: {
    listTools: async ({ server }) => ({ servers: await myApp.mcpServers(server) }),   // [{ server, tools, authStatus? }]
    callTool: async ({ server, tool, arguments: args }, { signal }) => myApp.mcpClient(server).callTool({ name: tool, arguments: args }, { signal }),
  },
});
```

[把你的应用的连接器借给页面](integrating/connectors.zh-CN.md)讲了检查的顺序、拒绝、取消和测试。

## 可选：用你应用的模型为作品生成媒体

作品可以请求语音、文字稿、图片、配乐、音效和视频。给 `createHarness` 传 `media`，你能做哪类就写哪一项，你的应用就成了用户能在设置 → 模型里选的来源。
它也回答它自己的会话做的作品，排在用户给这一类选的来源前面（除非用户让这一类总是用自己的来源）。来源选择、次数上限、文件和用量都由守护进程负责；你的
`run(request, { inputs, outDir, onProgress, signal })` 只做出一次调用要的东西。

```js
const oa = await createHarness({
  harness: 'my-agent',
  wake,
  media: { image: { caps: { aspects: ['1:1', '16:9'] }, run: async (request, { outDir }) => myModel.draw(request, outDir) } },
});
```

[用你应用自己的模型生成媒体](integrating/media-adapter.zh-CN.md)讲了来源的选择顺序、文件（同一台电脑上用路径，否则用一次性地址）、
拒绝和测试。如果你的 agent 是用自己的工具做某一类（应用里自带的生图工具），就在档案里写明 `agentMedia: ["image"]`
（见[档案](spec/profile.zh-CN.md#agentmedia)）：说明里就会让它先用这个工具。

## 命令与 skill

人通过输入命令来要一个作品。默认是 `/open-artifacts <类型或模板> <要做什么>`；你的应用可以用自己的命令名，写在 `commands`（`createHarness({ commands: ['artifact'] })`）或 profile 里。

- `installSkill({ dir, agentName, tools, opens })` 写出按你的 harness 渲染的 skill，和 `skill install` 一样，并在运行时更新改变它之后重写。见 [`examples/harness-node/skill.mjs`](../examples/harness-node/skill.mjs)。
- `form` 决定 Agent 动手前要读多少。`full`（默认）是整份 skill，约 26,000 个字符。`entry` 不超过 4,000 个字符：只讲你的 Agent 怎样调用工具，并让它去调用 `quickstart`；步骤由 `quickstart` 的结果带来，之后只会读到它要做的那一种类型的说明。**你的 Agent 有工具时**（`tools: "mcp"` 或 `"native"`），用 `form: "entry"`，并把 `skill.prompt` 放进它的系统提示词：这段短文字讲什么时候该做作品、产出放在哪里、怎样处理评论。你有些会话的工具更少时（机器人、限制了工具的子 Agent），先用 `@openartifactsai/protocol` 的 `sessionPrompt(skill.prompt, (name) => <这个会话有没有这个工具>)` 过一遍：三个工具都没有的会话得到空文本，其余的不会提到会话没有的工具。你的应用能给运行中的会话加工具时，会话开始可以不带它们：先给 `onDemandPrompt(skill.prompt, "<你的一个小工具>")` 和这个小工具，等它被调用，或者来了一条需要作品工具的消息（`needsArtifactTools(text)`），再加上三个工具和 `skill.prompt`。`ENTRY_TOOL_DEFINITION` 和 `entryToolAnswer` 就是[我们自己的插件](../plugins/README.md#when-a-session-gets-the-tools)用的那个小工具。Agent 只有命令行时仍用 `full`。`form` 可以传给 `renderSkill`、`installSkill`、`localSkill`、`keepSkillInstalled` 或 `skill.get`；命令行上是 `skill render --form entry`。
- `opens` 说明页面怎样到达人面前，因此决定 skill 里“展示给人”那一步怎么写。`installSkill`、`renderSkill`、`localSkill` 和 `keepSkillInstalled` 都接受它：

  | `opens` | skill 告诉 Agent | 适用于 |
  | --- | --- | --- |
  | `host` | 第一次写入后你的应用自己显示页面；用 `open: "never"` 创建时，调用 `Artifact open`，由应用显示 | 你传了 `open` 回调（`caps.open`） |
  | `agent-browser` | 在它自己的浏览器面板或标签页里打开 `view_url` | 你的 Agent 有浏览器工具，而你自己不显示页面 |
  | `system` | 第一次写入后页面在电脑的浏览器里打开；否则用 `Artifact open` 在那里打开 | 人看的是电脑的浏览器 |
  | `link` | 什么都不会自己打开；把 `view_url` 作为链接给人 | 以上都不是 |

  不传时，daemon 的渲染（`skill.get`）在你的 caps 有 `open`（来自 `hello` 或 profile）时用 `host`，否则用一段通用说明：Agent 有内置浏览器就用它，否则用 `Artifact open` 在电脑的浏览器里打开。`Harness.installSkill` 对 kit 自己的渲染（daemon 没连上或没有 `skill.get` 时使用）也这样做：你给 `createHarness` 传了 `open` 回调时，它传 `opens: 'host'`。你自己传的 `opens` 总是优先。独立的辅助函数（`installSkill(client, …)`、`renderSkill`、`localSkill`）不知道你的回调，要自己传 `opens`。
- `commands()`（`commands.list`）为命令菜单给出每个已安装类型或模板的一项：要插入的文本、标题、说明和起始提示。请按给出的顺序显示：先是内置类型，然后是其他类型，最后是模板。模板带 `base`，即它做的是哪些内置类型（`["slides"]`）：在标题旁边注明，免得被当成那个类型。`text` 要原样插入：来自市场的模板在里面用条目名（`/artifact translate@open-artifacts `），`type` 则是它在这台电脑上的 id。
- skill 和 `quickstart` 读同一组选项：你的命令、Agent 名字、Agent 怎么调用工具、页面怎么打开、你的规则、要人确认的操作类别。

harness 的规则分两种。`rules` 是文本（最多 4000 个字符），daemon 把它放在 skill 最前面，并说明它优先于后面的说明；它不改变任何权限。`policy` 是 daemon 会照着执行的数据：`offer`（只在被要求时做作品，还是主动提议）、`reuse`（`quickstart` 去哪里找可复用的作品）、`artifacts`（新作品默认放哪：`home` 是人的 Open Artifacts 文件夹，`workspace` 是工作区；你的应用不让 Agent 往工作文件夹之外写时写 `workspace`，见[设置](settings.zh-CN.md)）、`roles`（每种会话能做什么）和 `confirm`（每次都要人批准的操作类别）。单个会话的权限写在 `attach({ may, role })` 里，daemon 列出 `session.may` 时会强制执行（[Agent 工具](integrating/tools.zh-CN.md)）。

## Profile

daemon 通过 profile 认识每个 harness：标题、Agent 名字、层级、怎么连到 daemon、标记变量和会话变量、hook 格式等。profile 有三个来源：

| 来源 | 位置 | 谁写 | 优先于 |
| --- | --- | --- | --- |
| `user` | `<home>/harnesses/<name>.json` | 人，用 `open-artifacts harness add` | 所有其他来源 |
| `adapter` | 同一个文件，`"source": "adapter"` | 你的适配器，在 `hello` 里（`profile`） | 随附的 profile，逐字段覆盖 |
| `shipped` | 运行时里的 `packages/daemon/harnesses/<name>.json` | Open Artifacts 的发布版本 | 默认值 |

适配器几乎可以报告关于自己的一切，但永远不能设置 `nudge`、`start`、`mcp`、`skillsDir`、`sessionWorkspace`、`sessionInfo`、`source` 或 `name`：`nudge`、`start`、`sessionWorkspace` 和 `sessionInfo` 会让 daemon 运行程序或读取文件，所以只有随 Open Artifacts 发布的文件或人自己添加的文件才能写它们。报告的 profile 永远不会覆盖人自己的文件。[Profile 参考](spec/profile.zh-CN.md) 列出每个字段。

没有适配器的应用，也能作为“新会话”提供给没有会话拥有的作品：它 profile 里的 `start` 写明 daemon 用哪条命令行去新开会话（[Profile 参考](spec/profile.zh-CN.md#start)）。

把应用给人看的名字写在 profile 的 `title` 里；用 kit 时，`createHarness({ profile: { title: 'My App' } })` 会在 `hello` 里报告它。Shell 在所有给人看 harness 名字的地方都用它：提问面板（“消息会发给做这个作品的 My App 会话”）、打开会话的按钮和菜单项，以及首页上的所有者标记。没有标题时，Shell 原样显示你的 harness 名字。

## 改名前的名字

0.22 及以前产品叫 Open Artifact：`@open-artifact/harness-kit`、子协议 `open-artifact-harness`、`/api/open-artifact.*` 路由、`X-Open-Artifact-*` 请求头、`open-artifact://` 链接，以及键为 `openArtifact` 的消息。请写新名字。基于 0.22 写的适配器、宿主页面或类型服务，接新版 daemon 照样能用：daemon 和 Shell 仍然认旧名字，对只讲旧名字的一方也用旧名字发。各方保留了什么，见[改名前的名字](spec/harness-api.zh-CN.md#改名前的名字)和 [Embed 参考](spec/embed.zh-CN.md#通道)。

## 上线前检查

- [ ] harness 名字符合 `^[a-z0-9][a-z0-9._-]{0,40}$`，并且在 `hello`、profile 和 `--harness` 里一致。
- [ ] 每次工具调用都带上会话作为调用方；Agent 自己写的文件用 `wrote` 报告。
- [ ] `wake` 回调按 `source.from.kind` 分流：只有 `owner` 变成用户回合。
- [ ] 接不住消息时 `wake` 回答 `failed`，让 daemon 保留它。
- [ ] 会话挂上时带 `workspace`，设置 `running`/`idle`，关闭时卸下。
- [ ] 视图只加载 `embedOrigins()`，跟随 `embed/origins`，页面拿不到应用的权限。
- [ ] 框架宿主的源写在 `embed.origins` 里；不从 `file://` 加载任何东西。
- [ ] 远程类型的页面经过 `allowRemote`，或者 `embed.remote` 是 `deny`。
- [ ] 按名字检查功能（`harness.features.includes('view.context')`），不按版本号。
- [ ] 发布到站点、修改远程站点、添加 profile、更新运行时，都留给人来做。
- [ ] 测试里让适配器连假 daemon 跑，并且对着运行中的应用，`open-artifacts doctor --harness <name> --session <id>` 通过（[测试](integrating/testing.zh-CN.md#一致性检查)）。
- [ ] 读过[安全](integrating/security.zh-CN.md)和[已知限制](integrating/limits.zh-CN.md)。

## 延伸阅读

| 主题 | 页面 |
| --- | --- |
| 三个工具、操作类别、会话权限、归属 | [integrating/tools.zh-CN.md](integrating/tools.zh-CN.md) |
| 唤醒的路由、回答、恢复、新开会话、nudge | [integrating/wake.zh-CN.md](integrating/wake.zh-CN.md) |
| 把反馈作为事件推给 MCP 客户端（轮询、流，站点上还有 webhook） | [integrating/mcp-events.zh-CN.md](integrating/mcp-events.zh-CN.md) |
| 框架、顶层视图、源、缩略图、主题 | [integrating/embedding.zh-CN.md](integrating/embedding.zh-CN.md) |
| 页面在另一台电脑上的类型 | [integrating/remote-types.zh-CN.md](integrating/remote-types.zh-CN.md) |
| 哪个运行时会启动、更新、锁定版本 | [integrating/runtime.zh-CN.md](integrating/runtime.zh-CN.md) |
| 作为你自己产品的一部分来提供：类型、自己的市场、在你的页面里安装 | [integrating/host-app.zh-CN.md](integrating/host-app.zh-CN.md) |
| 用你应用的模型替页面调用模型 | [integrating/sampling.zh-CN.md](integrating/sampling.zh-CN.md) |
| 自己写程序为作品生成语音、转写、图片、配乐、音效或视频（媒体来源） | [integrating/media.zh-CN.md](integrating/media.zh-CN.md) |
| 用一份对应方式把 MCP 服务器的一个工具当作媒体来源 | [integrating/media.zh-CN.md#连接器里的工具](integrating/media.zh-CN.md#连接器里的工具) |
| 自己写程序接收发送的文档：wiki、邮件服务、放文章的文件夹（发送目标） | [integrating/send-program.zh-CN.md](integrating/send-program.zh-CN.md) |
| 给自己的博客或网站加一个接口，接收文档连同图片和视频（Micropub） | [integrating/blog-endpoint.zh-CN.md](integrating/blog-endpoint.zh-CN.md) |
| 用你应用自己的模型为作品生成语音、转写、图片、配乐、音效或视频 | [integrating/media-adapter.zh-CN.md](integrating/media-adapter.zh-CN.md) |
| 把你应用的 MCP 服务器借给页面 | [integrating/connectors.zh-CN.md](integrating/connectors.zh-CN.md) |
| 不用 JavaScript 写的适配器 | [integrating/non-node.zh-CN.md](integrating/non-node.zh-CN.md) |
| 信任边界汇总 | [integrating/security.zh-CN.md](integrating/security.zh-CN.md) |
| 假 daemon、`doctor`、CI | [integrating/testing.zh-CN.md](integrating/testing.zh-CN.md) |
| 目前还不能用的部分 | [integrating/limits.zh-CN.md](integrating/limits.zh-CN.md) |
| Harness API 的每个方法、事件和错误 | [spec/harness-api.zh-CN.md](spec/harness-api.zh-CN.md) |
| 宿主与 Shell 之间的每条消息 | [spec/embed.zh-CN.md](spec/embed.zh-CN.md) |
| profile 的每个字段 | [spec/profile.zh-CN.md](spec/profile.zh-CN.md) |
| 可运行的示例 | [examples/README.md](../examples/README.md) |
| 终端 Agent 基于 kit 的完整适配器（Pi、OMP、OpenCode） | [plugins/pi](../plugins/pi/README.zh-CN.md)、[plugins/omp](../plugins/omp/README.zh-CN.md)、[plugins/opencode](../plugins/opencode/README.zh-CN.md) |
| 经 `harness --stdio` 接入的 Python 完整适配器（Hermes Agent） | [plugins/hermes](../plugins/hermes/README.zh-CN.md) |
