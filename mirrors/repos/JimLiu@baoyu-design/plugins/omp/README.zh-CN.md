# Open Artifacts for OMP

[English](README.md)

让 [OMP](https://omp.sh) 做幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统：每件作品是一个文件夹，在同一个本地页面里查看、编辑和评论。输入 `/open-artifacts slides 为这个仓库做一份 6 页的路演稿`（或 `design …`、`whiteboard …`、`sheets …`、`data …`、`docs …`、`motion …`、`page …`）。

这是一个 OMP 包（`omp-open-artifacts`），里面只有一个扩展。它基于 `@openartifactsai/harness-kit`，是 Harness API 上的完整适配器（L3），并自带 Open Artifacts 运行时（`@openartifactsai/cli`）。

## 安装

`open-artifacts agents list` 会显示 OMP 里有没有这个插件、是哪个版本（Desktop：侧边栏的 **Agent 插件**）。`open-artifacts agents install omp`（Desktop：**安装**）运行 `omp plugin install omp-open-artifacts@<版本>`，版本固定为这个 Open Artifacts 的版本（OMP 自己从 npm 下载）；Open Artifacts 更新后，`agents update omp`（Desktop：**升级**）用新版本再运行一次；`agents uninstall omp` 运行 `omp plugin uninstall omp-open-artifacts`。之后开一个新的 OMP 会话。`open-artifacts agents guide omp` 会打印同样的步骤。OMP 是按 `~/.omp` 文件夹找到的，插件按那里的包文件识别；这些识别方式和上面的命令都没有在真实的 OMP 上验证过（是从 OMP 的源码读出来的）。

需要 OMP（已用 19.2.1 测试）和 OMP 要求的 Bun 1.4.4 及以上。

```bash
omp plugin install npm:omp-open-artifacts
```

然后开一个新的 OMP 会话。

在本仓库的源码目录里，先运行 `npm ci`、`npm run build` 和 `node scripts/build-skill.mjs`（构建扩展要启动的运行时），再：

```bash
omp plugin install ./plugins/omp
```

只想试一次、不安装，用 `omp -e ./plugins/omp`。升级用 `omp plugin upgrade`。

## 从 `omp-open-artifact` 换过来

0.22 及以前这个包叫 `omp-open-artifact`，命令是 `/open-artifact`。换之前它照常能用，`omp plugin upgrade` 还会给它最后一次更新，0.23.0（见[Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)）。`open-artifacts agents migrate omp`（Desktop：**迁移**）会先装上新的，再删掉旧的。手动换装，之后开一个新的 OMP 会话：

```bash
omp plugin uninstall omp-open-artifact
omp plugin install npm:omp-open-artifacts
```

## 给 OMP 带来什么

| 部分 | 作用 |
| --- | --- |
| 工具 `Artifact`、`ArtifactData`、`ArtifactComments` | 以 daemon 自己的参数 schema 注册为 OMP 工具，并设为 `essential`，让它们留在顶层工具列表里。每次调用都带上 OMP 的会话，做出的作品归这个会话。daemon 返回错误时调用失败，错误文本保留 daemon 说的全部内容（冲突时包括文件的当前内容）。按 Esc 停止等待；除此之外调用不设超时。 |
| 页面上的评论和请求 | 立刻送到拥有该作品的会话。你本人的话作为用户消息：OMP 空闲时开始新一轮，正在工作时插入当前这一轮。协作者的评论或系统消息（后台任务的结果）作为 `open-artifacts` 自定义消息交给模型，不会被当作你说的话；OMP 空闲时同样会被唤醒。会话关闭期间发来的消息，在你重新打开它（`omp --resume`）时送达。 |
| 系统提示词 | 常驻的 Open Artifacts 提示词，在 `before_agent_start` 时加进 OMP 发给模型的系统提示词；会话拿到工具之前是一段短的（[见下](#会话什么时候拿到工具)）。没有作品工具的会话不加；只有其中几个工具时，只讲有的那几个。 |
| Skill `open-artifacts` | 按 OMP 的方式渲染（原生工具、页面在电脑的浏览器里打开），写到本包的 `skills/` 文件夹——OMP 会扫描扩展包的这一目录；安装后的副本在 daemon 连上后再按已安装的类型重写（源码目录里保留仓库中的文件）。它只写怎样开始，其余由工具给出。用 `/skill:open-artifacts` 加载。 |
| 命令 `/open-artifacts <类型或模板> <要做什么>` | 把 skill 和你的要求作为一条用户消息发出去，并把已安装的类型和模板作为补全，类型在前。OMP 发送消息时不会展开 `/skill:`，所以命令自己带上 skill 文本。 |
| 会话状态 | OMP 工作时为 `running`，结束后为 `idle`，页面据此显示 agent 是否在忙。一轮中暂时的停顿（OMP 的 `willContinue`）仍然是 `running`。OMP 自己的 `write` 和 `edit` 工具改动的文件会上报（`agent.wrote`），打开着的页面立刻跟上。 |

OMP 没有自己的页面视图：`Artifact {action: "open"}` 在电脑的浏览器里打开页面，agent 也会把 `view_url` 给你。

## 会话什么时候拿到工具

三个工具和它们的说明约 20,000 个字符，每次请求都要带。所以会话开始时只带约 1,000 个字符：Open Artifacts 是什么、什么时候该做成作品，以及一个小工具 `open_artifacts`，模型调用它就能拿到其余的。`/open-artifacts`、`open-artifacts://` 地址，以及页面发来的评论和请求，不用这次调用，在同一次请求里就带上它们。会话拿到以后一直保留，`/resume` 和 `/fork` 之后也在：扩展在会话里记一条模型看不到的 `open-artifacts.tools`。`/new` 之后重新从不带工具开始。模型自己调用时多一次请求，说明放在这次调用的结果里。会话中途才拿到工具时，不支持中途加工具的模型会把已经缓存的内容重读一次。

要让每个会话一开始就有这些工具，并带上完整的说明（约 28,800 个字符），在启动 OMP 的环境里设置 `OPEN_ARTIFACTS_LOADING=always`；你自己的扩展调用 `openArtifacts()` 时，传 `loading: 'always'`（[全部插件](../README.md#when-a-session-gets-the-tools)）。工具列表点名了作品工具时（`--tools`、某个 agent 自己的列表），以及 OMP 的扩展不能在会话中途加工具时，也是一开始就有。

## 向模型提问的页面

页面可以向模型要一段文字（`sample`）。你为页面选 OMP 作为模型来源时，OMP 用它自己的模型、用它已有的密钥或登录来回答，不用另外设置。页面要用模型之前都会先问你，Shell 里能看到每个作品用了多少。OMP 的密钥或登录缺失、被拒时，页面会提示你重新登录 OMP；页面的文字超出模型的上下文时，页面也会说明。

请求直接发给模型，不经过会话：不进入对话记录，不在服务商那边续接对话，OMP 也不为它运行自己的任何工具（页面的工具在页面里运行）。页面的快速档用你的 `smol` 角色，最强档用 `slow` 角色，默认档用 `default` 角色（没有时用会话的模型）；"你正在用的模型"就是会话的模型。限制：

- 提供哪些档，取决于 OMP 连上 Open Artifacts 时你的设置里配了哪些角色。
- 只有那时会话的模型能读图片，才接收图片；某个角色的模型读不了图片时会拒绝。
- 没有 `ctx.models` 和 `ctx.modelRegistry` 的 OMP 不提供这项功能。

## 作品放在哪里

新作品放在你自己的 Open Artifacts 文件夹里，一个项目一个文件夹：`~/OpenArtifacts/<项目>/<slug>`。OMP 允许它的 agent 写这里，仓库保持干净。想放回项目里（`<会话所在文件夹>/artifacts/<slug>`），在终端运行 `open-artifacts config set artifactsLocation workspace`，只对当前项目生效加 `--local`。见 [设置](../../docs/settings.zh-CN.md)。

## 它怎样启动 daemon

从不做作品的 OMP 会话什么也不启动。会话开始时如果已有 daemon 在运行，会话就连上并 attach，评论能送到它。否则，第一次调用 Open Artifacts 工具时，启动这台电脑上最新的兼容运行时（本包的 `@openartifactsai/cli` 是其中之一）并连接。重连后会话会再次 attach。`/new`、`/resume` 和 `/fork` 会原地更换会话 id：扩展在同一条连接上 detach 旧会话、attach 新会话。`/reload` 不换会话。

daemon 里 OMP 的 profile 是 `packages/daemon/harnesses/omp.json`（harness 名 `omp`）。OMP 的 bash 工具命令带有 `OMP_BASH_SESSION`（会话 id），所以 agent 通过 bash 工具运行的 `open-artifacts` 命令会被识别为 OMP 的，属于本人的命令（发布、站点）在那里会拒绝运行。OMP 的 `eval` `sh()` 不带这个变量：在那里运行的命令不会被识别为 OMP 的。

设置 `OMP_OPEN_ARTIFACTS_DEBUG=1`，扩展会把它做的事写到 stderr。要检查一个正在运行的会话，运行 `open-artifacts doctor --harness omp --session <id>`（会话 id 见 OMP bash 工具命令里的 `OMP_BASH_SESSION`）。

## 构建和测试

不需要构建：OMP 直接加载 `src/index.ts`。OMP 的 API 在 `src/omp.ts` 里声明，所以这个包不依赖 OMP 的任何副本。

```bash
node --test plugins/omp/test/*.test.ts   # 用假的 OMP 和 kit 的假 daemon 测试（包含在 npm test 里）
```

测试覆盖了与 Pi 适配器的四处差异：系统提示词从 `before_agent_start` 返回；skill 写到 OMP 扫描扩展包的位置；`/open-artifacts` 自己发送 skill 文本；用 `agent_end`（而不是 `agent_settled`）表示会话空闲。

安装后的副本在 daemon 连上后会把 `skills/open-artifacts/SKILL.md` 按已安装的类型重写。从本仓库的源码目录运行时，
扩展不会改这个被 git 跟踪的文件（列出的 skill 不含已安装的类型）；它由 `node scripts/build-skill.mjs` 生成。
