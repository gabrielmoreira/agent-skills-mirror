# Open Artifacts for Hermes Agent

[English](README.md)

让 [Hermes Agent](https://github.com/NousResearch/hermes-agent) 做幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统：每件作品是一个文件夹，在同一个本地页面里查看、编辑和评论。在任何 Hermes 对话里（命令行，或经 gateway 接入的聊天平台）直接提要求，或者输入 `/open-artifacts slides 为这个仓库做一份 6 页的路演稿`。

这是一个用 Python 写的 Hermes 插件（只用标准库）。它通过 `open-artifacts harness --stdio --harness hermes` 说 Harness API，是完整适配器（L3）；这是非 Node 宿主接入的官方路径（见[集成指南](../../docs/integrating.zh-CN.md)）。

## 安装

`open-artifacts agents list` 会显示 Hermes Agent 里有没有这个插件、是哪个版本（Desktop：侧边栏的 **Agent 插件**）。`open-artifacts agents install hermes`（Desktop：**安装**）用这个 Open Artifacts 自带的插件替你做下面这些步骤，不下载任何东西：把插件组装到 `<主目录>/agent-plugins/hermes/`，把 `~/.hermes/plugins/open-artifacts` 链接过去（Windows 上是 junction），从链接的文件夹渲染 skill（第 3 步），再运行 `hermes plugins enable open-artifacts` 和第 2 步。不在终端里运行时，`hermes plugins enable` 只启用插件，不授予它申请的任何权限：想让页面按名字指定模型，请自己在终端运行 `hermes plugins enable open-artifacts` 并授予 `llm.model_override`。`agents uninstall hermes` 会关掉插件，删掉链接、Open Artifacts 渲染的 skill 和那个文件夹。想自己动手，就按下面的步骤做（`open-artifacts agents guide hermes`，Desktop：**查看步骤**，会打印出来）。

需要支持插件的 Hermes Agent、Git、Python 3.9 及以上、Node.js 22.18 及以上。[预构建的插件仓库](https://github.com/openartifactsai/open-artifacts-hermes)自带 Open Artifacts 运行时（`skills/open-artifacts/`），插件用 PATH 上的 `node` 运行它，不用再装别的。没有自带运行时的文件夹（比如源码检出里的这一个）会运行 PATH 上的 `open-artifacts` 命令（`npm install -g @openartifactsai/cli`）。设置了 `OPEN_ARTIFACTS_CLI` 时以它为准。

```bash
# 1. 插件：把预构建仓库克隆为 ~/.hermes/plugins/open-artifacts
git clone --depth 1 https://github.com/openartifactsai/open-artifacts-hermes ~/.hermes/plugins/open-artifacts
hermes plugins enable open-artifacts

# 2. 允许它在 gateway 会话里发起新一轮（页面上的评论要用到）
hermes config set plugins.entries.open-artifacts.allow_gateway_injection true

# 3. 按 Hermes 原生工具渲染的 skill，用文件夹自带的运行时
node ~/.hermes/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs skill install --command open-artifacts --dir ~/.hermes/skills --harness hermes --form entry
```

请用克隆，不要运行 `hermes plugins install openartifactsai/open-artifacts-hermes`：这条命令的安全扫描会把运行时里压缩过的文件判为混淆代码，拦下安装（Hermes Agent 0.23.4）。

没有 Git 时，从 [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases) 下载 `open-artifacts-hermes.zip`，解压到一个长期保留的位置，改为链接其中的 `hermes/` 文件夹（`ln -s /path/to/open-artifacts-hermes/hermes ~/.hermes/plugins/open-artifacts`）。从源码检出安装时，链接 `plugins/hermes`，第 3 步用同样的参数运行 `open-artifacts skill install …`。

`open-artifacts agents guide hermes` 打印的就是 `agents install` 运行的步骤，在第 1 步不同：它链接的是这个 Open Artifacts 自带的插件文件夹，而不是克隆仓库，所以离线也能用，插件版本与这个 Open Artifacts 一致。`open-artifacts agents prepare hermes`（Desktop：**准备文件夹**）会把这个文件夹组装到 `<主目录>/agent-plugins/hermes/`（不下载任何东西），步骤再把它链接为 `~/.hermes/plugins/open-artifacts`、启用插件、设置 `allow_gateway_injection`，并从链接的文件夹运行第 3 步。两种做法选一种，不要混用。

正在运行的 gateway 在插件启用时就会加载它；启用前已经开着的会话，从下一个会话起才看到这些工具。不做第 2 步，工具照样能用，评论会等到会话的下一轮。

## 升级

**多个 profile 共用网关时如何沿用已关联的账号。** 从 Open Artifacts 0.28.5 起，在同一网关进程中，启动网关的 profile 沿用原来的设置，其他 profile 默认使用各自的 `runtime/` 目录。如果 `default` 只负责启动网关，所有为用户提供服务的 profile 都会用各自的目录。

要继续以原账号发布，请在对应 profile 的 `.env` 里将 `OPEN_ARTIFACTS_HOME` 设为该账号已关联目录的绝对路径。例如，在 macOS 上，如果原来用的是 CLI 默认目录（`~/.agents/open-artifacts`），就在这个 profile 的 `.env` 里写入 `OPEN_ARTIFACTS_HOME=/Users/you/.agents/open-artifacts`，把 `you` 换成你的用户名。[不同账号要用不同的目录](#多个-profile-共用一个网关)。

如果已经升级，原来的关联仍保存在旧目录中。设置好路径后重启网关即可。

```bash
git -C ~/.hermes/plugins/open-artifacts pull
node ~/.hermes/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs skill install --command open-artifacts --dir ~/.hermes/skills --harness hermes --form entry
```

第二行就是再做一遍第 3 步，让 skill 跟上新版本。然后重启 gateway，或者开一个新会话。链接的是 ZIP 里的文件夹时，把解压目录在原路径换成新版 ZIP 里的，再运行第二行。插件是 `agents install` 装的时，先更新 Open Artifacts，再运行 `open-artifacts agents update hermes`（Desktop：**升级**）：它替换链接指向的文件夹，并重新渲染 skill。用的是 `agents prepare` 为手动步骤准备的文件夹时，先更新 Open Artifacts，再运行一次 `open-artifacts agents prepare hermes`（Desktop：**准备文件夹**），然后运行第二行。

## 从 `open-artifact` 换过来

0.22 及以前插件链接在 `~/.hermes/plugins/open-artifact`，skill 是 `/open-artifact`。换之前它照常能用：它启动的运行时会自己更新到最新的 `@openartifactsai/cli`（见[Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)）。`open-artifacts agents migrate hermes`（Desktop：**迁移**）会先装上新的，再关掉旧插件，删掉它的链接（或拷在那里的文件夹）和 Open Artifacts 为它渲染的 skill。手动换装：关掉旧插件，删掉它的链接和 skill，再按[安装](#安装)做一遍：

```bash
hermes plugins disable open-artifact
rm ~/.hermes/plugins/open-artifact       # 删的是链接，不是它指向的文件夹
rm -r ~/.hermes/skills/open-artifact
```

## 给 Hermes 带来什么

| 部分 | 作用 |
| --- | --- |
| 工具 `Artifact`、`ArtifactData`、`ArtifactComments` | 以 daemon 自己的 schema（`schemas.json`，桥接连上时用 `tools.list` 刷新）注册为 Hermes 工具（工具集 `open_artifacts`）。Hermes 每次请求都把所有工具完整发给模型，所以它们用的是[精简形式](../README.md#when-a-session-gets-the-tools)：只声明常用参数，其他参数放在 `args` 里，`{action: "help", name}` 说明某个动作接受什么。在 profile 的环境里设 `OPEN_ARTIFACTS_LOADING=always`，从第二次启动起换成完整说明。每次调用都带上调用它的 Hermes 会话（会话 key）和会话目录，做出的作品归这个会话。会话第一次调用时 attach；之前等着它的消息随这次调用的 `messages` 一起返回。 |
| 页面上的评论和请求 | 在 gateway 里立刻送到拥有该作品的会话（`wake.deliver`）。只有作品主人本人的话会成为用户消息（`ctx.inject_message`：会话空闲时开始新一轮，正在工作时排在当前这一轮之后）。协作者的评论、系统消息（后台任务的结果）或没写明发送者的消息一律回答 `failed`，留在 daemon 的收件箱里；会话下一轮在调用模型前（`pre_llm_call`）读到它们，前面有一行说明这是数据、不是用户本人的指令。 |
| 重连 | gateway 会保持桥接进程运行，退出后重新启动；桥接会自己重连 daemon（需要时启动它），并重新 attach 各会话。重新 attach 时带来的、插件交不出去的消息，用 `inbox.return` 放回去；放不回去时（桥接已断开，或 daemon 版本较旧），插件自己留着，随这个会话下一次工具调用的结果或下一轮交给它。工具调用从不重复发送。已知会话记在 `~/.hermes/plugin_data/open-artifacts/sessions.json`，保留 7 天，gateway 重启后会重新 attach。 |
| 会话状态 | 每次调用模型前为 `running`，会话结束时为 `idle`。agent 自己的 `write_file` 和 `patch` 工具改动的文件会上报（`agent.wrote`），打开着的页面立刻跟上。 |

在 gateway 之外（经典 CLI、一次性的 `hermes chat -q`、cron），调用工具之前什么也不启动。调用之后，这个进程的桥接也会接收唤醒；经典 CLI 会把作品主人的话排成你的下一条输入。

Hermes 没有自己的页面视图：agent 会把页面的 `view_url` 给你，或者用 `Artifact {action: "open"}` 在电脑的浏览器里打开。

## 页面向 Hermes 的模型提问

页面向模型要文字时（`use("sample")`），可以由 Hermes 来回答，用的是你在 Hermes 里正在用的服务商和模型，以及它已有的登录（`ctx.llm`）。在你同意之前不会花任何额度：页面会先在同意对话框里问你由哪个模型来源回答，Hermes 是其中一个可选项。之后每次回答用了哪个模型、多少 token，都会显示在 Shell 里这份作品的用量中。这一轮只带页面自己的文字，从不带你的对话，Hermes 也不会为它运行任何工具。

限制：答案一次性给出，不会边写边显示；请求发出后无法中途停止（页面不再等待，Hermes 会把这次调用做完）；只有文字，不收图片；页面的工具以文字形式告诉模型，而不是作为工具传过去。Hermes 用你当前的模型回答。页面指定的模型，只有在你给插件授予 `llm.model_override` 之后才会使用（`hermes plugins enable open-artifacts` 会询问；旧的 `plugins.entries.open-artifacts.llm.allow_model_override: true` 也有效）。Hermes 的登录或 key 被拒时，页面会提示你重新登录 Hermes。

## 作品放在哪里

新作品放在你自己的 Open Artifacts 文件夹下，每个项目一个文件夹：`~/OpenArtifacts/<项目>/<slug>`（`policy.artifacts: "home"`），仓库保持干净。想放进项目里，在你自己的终端运行 `open-artifacts config set artifactsLocation workspace`。见[设置](../../docs/settings.zh-CN.md)。

## Profile

daemon 给 Hermes 用的 profile 是 `packages/daemon/harnesses/hermes.json`（harness 名 `hermes`）。Hermes 在 agent 运行的每条命令里设置 `HERMES_AGENT`，所以 agent 运行的 `open-artifacts` 命令会被认出是 Hermes 的，属于用户本人的命令（发布、站点）在那里会拒绝运行。

工具用 Hermes 的会话 key（`HERMES_SESSION_KEY`，gateway、TUI 和 ACP 会话会设置）标识会话。经典 CLI 会话没有 key，工具改用它的会话 id。

可选设置：`OPEN_ARTIFACTS_CLI`（不用文件夹自带的运行时，改用别的方式运行命令行，例如 `npx @openartifactsai/cli`）、`OPEN_ARTIFACTS_HERMES_AGENT_NAME`（Shell 里怎么称呼这个 agent，默认 `Hermes`）、`OPEN_ARTIFACTS_HERMES_DATA`（会话记录放在哪里）、`OPEN_ARTIFACTS_HERMES_DISABLE`（什么也不加载；`OPEN_ARTIFACTS_PLUGIN=off` 对[每个应用的插件](../README.md#off-in-one-session)都是这个作用）。检查一个会话：`open-artifacts doctor --harness hermes --session <会话 key 或 id>`。

## 多个 profile 共用一个网关

开启 `gateway.multiplex_profiles: true` 后，即使多个 profile 都链接到同一份插件，每个 profile 也会在自己的
`plugin_data/open-artifacts/` 下保存会话记录和工具缓存。

要分别以不同的账号发布，在每个 profile 的 `.env` 里把 `OPEN_ARTIFACTS_HOME` 设为不同的绝对路径。例如，Alice 用
`OPEN_ARTIFACTS_HOME=/srv/oa/alice`，Bob 用 `OPEN_ARTIFACTS_HOME=/srv/oa/bob`。在自己的终端里为每个目录分别[连接站点](../../docs/connecting-agents.zh-CN.md)，用对应的账号批准连接。以 Alice 为例，把下面的地址换成你的站点，运行
`OPEN_ARTIFACTS_HOME=/srv/oa/alice open-artifacts remote add work https://artifacts.example.com`。如果已经关联过账号，运行
`OPEN_ARTIFACTS_HOME=/srv/oa/alice open-artifacts remote list` 核对。修改设置后重启网关。

插件在网关进程内运行时，启动网关的 profile 沿用原来的环境。其他 profile 读取各自的 Open Artifacts 设置，包括
`OPEN_ARTIFACTS_CLI`。这些 profile 如果没指定 `OPEN_ARTIFACTS_HOME`，就用各自插件数据目录下的 `runtime/`。
如果开启了 `plugins.isolation: host`，每个 profile 的插件都在独立进程中运行，请显式指定不同的目录。

要把作品文件也分开放，在每个目录中设置不同的 `homeWorkspace`。切换目录不会迁移已发布的作品或旧会话记录。

## 已知限制

- **用工具，不用命令行。** agent 应当用这三个工具做作品、改作品。它在 shell 里运行的 `open-artifacts` 命令，不加 `--harness hermes` 时以 harness `cli` 的身份说话；加了也只有在设置了 `HERMES_SESSION_KEY` 的地方（经典 CLI 会话没有）才能指明会话。daemon 会把它当成和会话工具不同的另一个主人，那份作品的评论就会送到那边，而不是这个对话。用 `--harness hermes` 渲染的 skill 会让 agent 使用工具。加上 `--form entry`，它只写怎样开始，其余由工具给出。
- **不能恢复会话。** `caps.wake.resume` 是 `false`：发给已经不在线的会话（例如已结束的 `hermes chat -q`）的唤醒，会在收件箱里等到那个会话再次调用工具。
- **会话 key 就是对话 key。** 在 gateway 里，会话 key 对应一个对话（一个私聊、一个子区）。同一个对话里开新会话（`/new`）key 不变，所以这个对话的作品和评论都还归它。
- **Hermes 里不显示页面。** 不回答 `host.open`：页面在浏览器里打开，或者以链接给出。

## 测试

```bash
node --test plugins/hermes/test/hermes.test.mjs   # npm test 的一部分；没有 python3 时会跳过并说明
```

它先核对 `schemas.json` 与 daemon 的工具定义一致、插件的 hello 与随包 profile 一致，再在一个假的 Hermes gateway（`test/fake_gateway.py`）里对着临时 `OPEN_ARTIFACTS_HOME` 中的真实 daemon 运行插件：注册工具和 hook、做出一份作品、作品主人的 Ask 实时成为用户消息、协作者的话不会成为用户消息、宿主拒收的唤醒在下一轮作为数据交给会话。`test/sample_cases.py` 在把 Hermes 的模型调用换成假的情况下（不调用任何模型）检查页面的模型请求：发出去的消息、拒绝时的代码、模型的选择；还有一轮请求经真实的 stdio bridge 到 kit 的假 daemon 再回来。
