# Open Artifacts for Pi

[English](README.md)

让 [Pi](https://pi.dev) 做幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统：每件作品是一个文件夹，在同一个本地页面里查看、编辑和评论。输入 `/open-artifacts slides 为这个仓库做一份 6 页的路演稿`（或 `design …`、`whiteboard …`、`sheets …`、`data …`、`docs …`、`motion …`、`page …`）。

这是一个 Pi 包（`pi-open-artifacts`），里面只有一个扩展。它基于 `@openartifactsai/harness-kit`，是 Harness API 上的完整适配器（L3），并自带 Open Artifacts 运行时（`@openartifactsai/cli`）。

## 安装

`open-artifacts agents list` 会显示 Pi 里有没有这个插件、是哪个版本（Desktop：侧边栏的 **Agent 插件**）。`open-artifacts agents install pi`（Desktop：**安装**）运行 `pi install npm:pi-open-artifacts@<版本>`，版本固定为这个 Open Artifacts 的版本（Pi 自己从 npm 下载）；Open Artifacts 更新后，`agents update pi`（Desktop：**升级**）用新版本再运行一次；`agents uninstall pi` 运行 `pi remove npm:pi-open-artifacts`。之后在 Pi 里运行 `/reload` 或开一个新会话。`open-artifacts agents guide pi` 会打印同样的步骤。

需要 Pi（已用 1.6.1 测试）和 Pi 要求的 Node.js 22.19 及以上。

```bash
pi install npm:pi-open-artifacts
```

在本仓库的源码目录里，先运行 `npm ci`、`npm run build` 和 `node scripts/build-skill.mjs`（构建扩展要启动的运行时），再：

```bash
pi install ./plugins/pi
```

只想试一次、不安装，用 `pi -e ./plugins/pi`。升级用 `pi update --extensions`；`agents install` 装的、固定了版本的包，改用 `open-artifacts agents update pi` 升级。

## 从 `pi-open-artifact` 换过来

0.22 及以前这个包叫 `pi-open-artifact`，命令是 `/open-artifact`。换之前它照常能用，`pi update --extensions` 还会给它最后一次更新，0.23.0（见[Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)）。`open-artifacts agents migrate pi`（Desktop：**迁移**）会先装上新的，再删掉旧的。手动换装，之后开一个新的 Pi 会话：

```bash
pi remove npm:pi-open-artifact
pi install npm:pi-open-artifacts
```

## 给 Pi 带来什么

| 部分 | 作用 |
| --- | --- |
| 工具 `Artifact`、`ArtifactData`、`ArtifactComments` | 以 daemon 自己的参数 schema 注册为 Pi 工具。每次调用都带上 Pi 的会话，做出的作品归这个会话。daemon 返回错误时调用失败，错误文本保留 daemon 说的全部内容（冲突时包括文件的当前内容）。按 Esc 停止等待；除此之外调用不设超时。 |
| 页面上的评论和请求 | 立刻送到拥有该作品的会话。你本人的话作为用户消息：Pi 空闲时开始新一轮，正在工作时插入当前这一轮。协作者的评论或系统消息（后台任务的结果）作为 `open-artifacts` 自定义消息交给模型，不会被当作你说的话；Pi 空闲时同样会被唤醒。会话关闭期间发来的消息，在你重新打开它（`pi --resume`）时送达。 |
| 系统提示词 | 常驻的 Open Artifacts 提示词，作为 Pi 系统提示词里单独的 `<open_artifacts>` 一节；会话拿到工具之前是一段短的（[见下](#会话什么时候拿到工具)）。没有作品工具的运行（`--tools`、`--exclude-tools`）不带这一节；只有其中几个工具时，只讲有的那几个。 |
| Skill `open-artifacts` | 按 Pi 的方式渲染（原生工具、页面在电脑的浏览器里打开），写到 `~/.agents/open-artifacts/skills/pi/`，启动时交给 Pi。它只写怎样开始，其余由工具给出。用 `/skill:open-artifacts` 加载。 |
| 命令 `/open-artifacts <类型或模板> <要做什么>` | 带着你的要求运行这个 skill，并把已安装的类型和模板作为补全，类型在前。 |
| 会话状态 | Pi 工作时为 `running`，结束后为 `idle`，页面据此显示 agent 是否在忙。Pi 自己的 `write` 和 `edit` 工具改动的文件会上报（`agent.wrote`），打开着的页面立刻跟上。 |

Pi 没有自己的页面视图：`Artifact {action: "open"}` 在电脑的浏览器里打开页面，agent 也会把 `view_url` 给你。

## 会话什么时候拿到工具

三个工具和它们的说明约 20,000 个字符，每次请求都要带。所以会话开始时只带约 1,000 个字符：Open Artifacts 是什么、什么时候该做成作品，以及一个小工具 `open_artifacts`，模型调用它就能拿到其余的。`/open-artifacts`、`/skill:open-artifacts`、`open-artifacts://` 地址，以及页面发来的评论和请求，不用这次调用，在同一次请求里就带上它们。会话拿到以后一直保留，`pi --continue`、`/resume` 和 `/fork` 之后也在。模型自己调用时多一次请求，说明放在这次调用的结果里：Pi 每一轮只拼一次系统提示词。会话中途才拿到工具时，不支持中途加工具的模型会把已经缓存的内容重读一次。

要让每个会话一开始就有这些工具，并带上完整的说明（约 28,800 个字符），在启动 Pi 的环境里设置 `OPEN_ARTIFACTS_LOADING=always`；你自己的扩展调用 `openArtifacts()` 时，传 `loading: 'always'`（[全部插件](../README.md#when-a-session-gets-the-tools)）。`--tools` 点名了作品工具，或者用了 `--exclude-tools open_artifacts` 时，也是一开始就有。

## 向模型提问的页面

页面可以向模型要一段文字（`sample`）。你为页面选 Pi 作为模型来源时，Pi 用当前会话的模型、用 Pi 已有的密钥或登录来回答，不用另外设置。页面要用模型之前都会先问你，Shell 里能看到每个作品用了多少。Pi 的密钥或登录缺失、被拒时，页面会提示你重新登录 Pi；页面的文字超出模型的上下文时，页面也会说明。

请求直接发给模型，不经过会话：不进入对话记录，Pi 也不为它运行自己的任何工具（页面的工具在页面里运行）。限制：

- 只有一个模型：会话正在用的那个（用 `/model` 换）。没有单独的快速模型或最强模型；页面要它们时，用的仍是会话的模型。
- 只有在 Pi 连上 Open Artifacts 时会话的模型能读图片，才接收图片。
- 没有 `ctx.modelRegistry` 的旧版 Pi 不提供这项功能。

## 它怎样启动 daemon

从不做作品的 Pi 会话什么也不启动。会话开始时如果已有 daemon 在运行，会话就连上并 attach，评论能送到它。否则，第一次调用 Open Artifacts 工具时，启动这台电脑上最新的兼容运行时（本包的 `@openartifactsai/cli` 是其中之一）并连接。重连后会话会再次 attach。`/new`、`/resume`、`/fork` 和 `/reload` 会关闭旧会话的连接，新会话自己建立连接。

daemon 里 Pi 的 profile 是 `packages/daemon/harnesses/pi.json`（harness 名 `pi`）。Pi 执行的 shell 命令带有 `PI_CODING_AGENT` 和 `PI_SESSION_ID`，所以 agent 运行的 `open-artifacts` 命令会被识别为 Pi 的，属于本人的命令（发布、站点）在那里会拒绝运行。

设置 `PI_OPEN_ARTIFACTS_DEBUG=1`，扩展会把它做的事写到 stderr。要检查一个正在运行的会话，运行 `open-artifacts doctor --harness pi --session <id>`（会话 id 见 Pi 的 `/session`）。

## 构建和测试

不需要构建：Pi 直接加载 `src/index.ts`。Pi 的 API 在 `src/pi.ts` 里声明，所以这个包不依赖 Pi 的任何副本。

```bash
node --test plugins/pi/test/*.test.ts   # 用假的 Pi 和 kit 的假 daemon 测试（包含在 npm test 里）
npm run e2e -- --only pi --no-browser   # 真实的 pi、真实的 daemon，加一个脚本化的本地模型
```

e2e 测试需要 `PATH` 上有 `pi`；它使用临时的 Pi agent 目录，不会读取你自己的 Pi 设置和登录信息。见 [e2e/README.md](../../e2e/README.md)。
