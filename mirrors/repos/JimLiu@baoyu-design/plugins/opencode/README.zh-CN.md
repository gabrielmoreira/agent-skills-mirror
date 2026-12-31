# Open Artifacts for OpenCode

[English](README.md)

让 [OpenCode](https://opencode.ai) 做出幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统：每个都是一个文件夹，在同一个本地页面里打开，你可以查看、编辑和评论。输入 `/open-artifacts slides 给这个仓库做一份 6 页的路演稿`（或 `design …`、`whiteboard …`、`sheets …`、`data …`、`docs …`、`motion …`、`page …`）。

这是一个 OpenCode 插件（`opencode-open-artifacts`）。它基于 `@openartifactsai/harness-kit`，是 Harness API 上的完整适配器（L3），并自带 Open Artifacts 运行时（`@openartifactsai/cli`）。

需要 OpenCode 2。已在 2.5.1 和 2.6.6 验证原生工具可用。OpenCode 1 使用另一套插件 API。OpenCode 2 的开发版（`0.0.0-dev-…`）按有没有 `opencode plugin add` 命令来识别。

## OpenCode Desktop

在 macOS、Windows 或 Linux 的 **Desktop 2.6.4 及以上版本**中，启用内置浏览器，并按提示为插件授权。插件通过 `server-rpc` 向本地 OpenCode 服务获取页面地址，通过 `embeds` 在聊天旁打开页面。插件文件变动后，Desktop 可能会再次请求授权。

在本地会话里，agent 首次写入后，作品会在侧边浏览器里打开。要查看所有作品，在命令面板或侧边栏的 **+** 菜单中选择 **Open Artifacts 作品库**。

使用 Desktop 2.6.0–2.6.3 时，请升级 Desktop 以使用这些窗口功能。若要在 **Desktop 2.5.1** 上保留这些功能，请把全局 `opencode.json` 或 `opencode.jsonc` 中已有的插件条目改为 `opencode-open-artifacts@0.33.1`（对象形式的条目只改 `package`）。固定版本期间请跳过 `agents update opencode`，以免替换该条目。

如果作品没有在聊天旁打开，可以请 agent 发出作品的 `view_url`（HTTP 链接）。启用内置浏览器后，在会话中右键点击链接，选择 **Open in OpenCode's browser**。要打开作品库，在浏览器里访问同一地址，只保留协议、主机和端口，例如 `http://127.0.0.1:4800/`。端口以你的链接为准。

## 安装

`open-artifacts agents list` 会显示 OpenCode 里有没有这个插件、是哪个版本（Desktop：侧边栏的 **Agent 插件**）。`open-artifacts agents install opencode`（Desktop：**安装**）运行 `opencode plugin add opencode-open-artifacts@<版本>`，版本固定为这个 Open Artifacts 的版本（OpenCode 自己从 npm 下载）。Open Artifacts 更新后，`agents update opencode`（Desktop：**升级**）把旧版本的条目从 OpenCode 的 `plugins` 里拿掉，再加上新版本；`agents uninstall opencode` 运行 `opencode plugin remove`。正在运行的 OpenCode 会自己读到改过的配置，之后的新会话就有这个插件。`open-artifacts agents guide opencode` 会打印同样的步骤。

手动安装：

```bash
opencode plugin add opencode-open-artifacts@<版本>
```

在本仓库的源码目录里，先运行 `npm ci`、`npm run build` 和 `node scripts/build-skill.mjs`（构建插件要启动的运行时），再把这个文件夹的绝对路径写进 OpenCode 的 `opencode.json`（`~/.config/opencode/opencode.json`，或 `$XDG_CONFIG_HOME/opencode/`，或 `$OPENCODE_CONFIG_DIR`）的 `plugins`：

```json
{ "plugins": ["/path/to/open-artifact/plugins/opencode"] }
```

OpenCode 用自带的 Bun 直接运行服务端插件的 TypeScript。Desktop 通过同一个包的 `./gui-experimental` 导出加载窗口插件。

## 在 OpenCode Desktop 中启用预览卡片（可选）

要在聊天中显示只读卡片，请在 OpenCode Desktop 的实验性设置中启用 **MCP Apps**，并为插件设置 `options.preview`。也可以在全局 `opencode.json` 或 `opencode.jsonc` 里同时设置两项。把原有插件条目从字符串改成对象，`package` 填原来完整的包名和版本号或本地路径，保留其他插件和设置。

```json
{
  "experimental": { "mcp_apps": true },
  "plugins": [
    { "package": "opencode-open-artifacts@<版本>", "options": { "preview": true } }
  ]
}
```

新开一个会话，让 OpenCode 预览一份幻灯片。插件会注册名为 `open_artifacts` 的本地 MCP 服务。打开 MCP Apps 后，模型除了三个原生工具，还能调用 `open_artifacts_ShowArtifact`。卡片通过 `ArtifactPreview` 加载作品各页的图片和已保存的 Data 表格图表。你可以在聊天里翻页、切换指标，要编辑或评论时打开完整页面。OpenCode 不接收卡片发来的消息，所以点**发送评论**时，卡片会显示这条消息，由你复制到聊天里。

如果在 2.6.6 里看到服务已连接却显示 `tools=0`，先检查项目实际生效的设置。在 macOS 或 Linux 的项目目录里运行 `opencode api experimental.flag.get --param directory="$PWD"`。若 `data.mcp_apps` 为 `false`，请检查项目配置里的 `experimental`。即使它只设了其他选项，也会整块覆盖全局设置。在项目已有的 `experimental` 里加上 `"mcp_apps": true`，检查 `OPENCODE_FLAGS` 是否含有 `-mcp_apps`，然后新开一个会话。预览服务可以独立于窗口插件运行。

已有同名的 `open_artifacts` MCP 服务时，插件会保留原配置。移除 `options.preview` 即可停止注册这个额外的服务。要在升级时保留插件设置，可只改 `package` 里的版本号。如果使用 `agents update opencode` 或修复安装，请在插件条目被替换后重新添加选项。

## 给 OpenCode 带来什么

| 部分 | 作用 |
| --- | --- |
| 工具 `Artifact`、`ArtifactData`、`ArtifactComments` | 以 daemon 自己的参数 schema 直接交给模型（不放进 OpenCode 的 Code Mode；插件的工具默认放在那里）。每次调用都带上 OpenCode 的会话和它的文件夹，做出的作品归这个会话。daemon 返回错误时调用失败，错误文本保留 daemon 说的全部内容（冲突时包括文件的当前内容）。停止这一轮就停止等待；除此之外调用不设超时。 |
| 页面上的评论和请求 | 立刻送到拥有该作品的会话，经由它所在的 OpenCode 进程和项目。你本人的话作为用户消息：会话空闲时开始新一轮，正在工作时插入当前这一轮。协作者的评论或系统消息（后台任务的结果）作为标着 "Open Artifacts" 的合成消息交给模型，不会被当作你说的话；会话空闲时同样会被唤醒。OpenCode 关着时发给会话的消息，在会话再次 attach 时送达。 |
| 系统提示词 | 常驻的 Open Artifacts 提示词，作为 `<open_artifacts>` 一段，放在 agent 每一轮系统提示词的末尾（不加到标题、摘要和压缩里）；会话拿到工具之前是一段短的（[见下](#会话什么时候拿到工具)）。`permissions` 不让用作品工具的 agent 不带这一段；只能用其中几个时，只讲能用的那几个。 |
| Skill `open-artifacts` | 按 OpenCode 的方式渲染（原生工具、页面在电脑的浏览器里打开），写到 `~/.agents/open-artifacts/skills/opencode/`，作为 `open-artifacts` skill 提供；别的应用为命令行装在 `~/.agents/skills` 或 `~/.claude/skills` 里的同名 skill 会被它取代。它只写怎样开始，其余由工具给出。连上 daemon 后按已安装的类型重新渲染。 |
| 命令 `/open-artifacts <类型或模板> <要做什么>` | 把你的要求连同这个 skill 一起发出，模型拿到它的说明。 |
| 会话状态 | 会话工作时为 `running`，结束后为 `idle`，页面据此显示 agent 是否在忙；会话改名后页面上也是新标题，会话归档或删除后就 detach。OpenCode 自己的 `write`、`edit` 和 `patch` 工具改动的文件会上报（`agent.wrote`），打开着的页面立刻跟上。 |
| 向模型提问的页面（`sample`） | 你允许页面使用 OpenCode 后，它的调用由 OpenCode 的 `generate.text` 回答，不进任何会话：用 OpenCode 的默认模型；页面要"你在用的模型"时，用做出这个作品的会话所用的模型；页面要的思考强度，在该模型有同名 variant 时作为它的 variant。OpenCode 在这里只收一条消息，所以页面的说明和各轮对话合成一条，每段标明角色；页面的工具也在这段文字里描述。只有文字：不收图片，回答一次整段到达。OpenCode 在这里不收输出上限，也不返回 token 用量。停止调用就停止这次请求。 |
| OpenCode Desktop 2.6.4 及以上版本里的页面 | agent 首次写入或调用 `Artifact {action: "open"}` 后，Desktop 会切到对应的本地会话标签页，在侧边浏览器里显示作品。聊天中指向本机 Open Artifacts 页面的链接也在那里打开。**Open Artifacts 作品库** 会按需启动 Open Artifacts。在首页、没有会话时，作品库在系统浏览器里打开。 |
| 从页面开新会话 | 作品页面上的 "New session in OpenCode" 在存放该作品的项目里开一个会话，用你选的模型：OpenCode 里能调用工具的聊天模型，模型的 variant 作为思考强度，起初选中 OpenCode 的默认模型。 |

agent 也会把作品的 `view_url` 给你。命令行和终端界面使用系统浏览器。窗口插件不可用或未获授权、窗口太窄、侧边浏览器已关闭或会话在其他服务器上时，Desktop 也会用系统浏览器打开作品。如果最近有窗口连接，插件最多等 8 秒，让显示该会话标签页的窗口应答。

## 会话什么时候拿到工具

三个工具和它们的说明约 20,000 个字符，每次请求都要带。所以会话开始时只带约 1,000 个字符：Open Artifacts 是什么、什么时候该做成作品，以及一个小工具 `open_artifacts`，模型调用它就能拿到其余的。`/open-artifacts`、`open-artifacts` skill、`open-artifacts://` 地址、页面发来的评论和请求，以及从页面开的新会话，不用这次调用，在同一次请求里就带上它们。会话拿到以后一直保留，fork 出来的会话也有。模型自己调用时多一次请求。会话中途才拿到工具时，模型会把已经缓存的内容重读一次。

要让每个会话一开始就有这些工具，并带上完整的说明（约 29,000 个字符），把插件的 `loading` 选项设为 `always`，或在启动 OpenCode 的环境里设置 `OPEN_ARTIFACTS_LOADING=always`（[全部插件](../README.md#when-a-session-gets-the-tools)）：

```json
{ "plugins": [{ "package": "opencode-open-artifacts@<version>", "options": { "loading": "always" } }] }
```

`permissions` 不让用 `open_artifacts`、但允许作品工具的 agent，也是一开始就有。

## 作品放在哪里

新作品放在你自己的 Open Artifacts 文件夹下，每个项目一个文件夹：`~/OpenArtifacts/<项目>/<slug>`，仓库保持干净。OpenCode 2 的 agent 往项目外写文件时不会询问（它的默认策略允许 `external_directory`）。如果你自己在 `opencode.jsonc` 的 `permissions` 里让 `external_directory` 询问，在你的规则之后加上这一条（最后一条匹配的规则生效）：

```jsonc
{ "action": "external_directory", "resource": "~/OpenArtifacts/*", "effect": "allow" }
```

想放在项目里（`<会话所在文件夹>/artifacts/<slug>`），在终端运行 `open-artifacts config set artifactsLocation workspace`，只对一个项目生效加 `--local`。见[设置](../../docs/settings.zh-CN.md)。

## 它怎样启动 daemon

插件加载时如果已有 daemon 在运行，就连上它，评论能送到会话。否则，默认在第一次调用 Open Artifacts 工具时启动这台电脑上最新的兼容运行时（本包的 `@openartifactsai/cli` 是其中之一）并连接。启用 `options.preview` 后，OpenCode 加载项目时连接额外的 MCP 服务就可能启动 daemon。OpenCode 每打开一个项目就加载一次插件，都在同一个进程里，共用一个 Harness API 连接，每个会话的调用和评论都经由它自己项目的那一份。

OpenCode 的可执行文件是用 Bun 构建的，所以 daemon 用 Node.js 22.18 及以上启动，按这个顺序找：`OPEN_ARTIFACTS_NODE`（指向 `node` 的路径）、`PATH` 上的 `node`、登录 shell 找到的那个（`$SHELL -ilc 'command -v node'`，Windows 上不找），然后是常见位置（Homebrew、`/usr/local/bin`、`/usr/bin`、Volta、nvm 里最新的版本、mise 和 asdf 的 shim；Windows 上是 Program Files 和 nvm for Windows）。一个都找不到时，调用失败，并提示安装 Node.js 或设置 `OPEN_ARTIFACTS_NODE`。daemon 的输出写到 Open Artifacts 主目录的 `logs/daemon.out`。

daemon 里 OpenCode 的 profile 是 `packages/daemon/harnesses/opencode.json`（harness 名 `opencode`）。OpenCode 执行的 shell 命令带有 `OPENCODE_SESSION_ID`，所以 agent 运行的 `open-artifacts` 命令会被识别为那个会话的，属于本人的命令（发布、站点）在那里会拒绝运行。

设置 `OPENCODE_OPEN_ARTIFACTS_DEBUG=1`，插件会把它做的事写到 OpenCode 的 stderr（`opencode serve` 的输出）。要检查一个正在运行的会话，运行 `open-artifacts doctor --harness opencode --session <id>`（`ses_…` 那个 id；agent 的 shell 里 `OPENCODE_SESSION_ID` 就是它）。

## 构建和测试

OpenCode 直接加载 `src/index.ts`。Desktop 读取 `gui/plugin.toml`（即 `./gui-experimental` 导出，契约版本 1.22），运行 `gui/init.js`，从 `gui/locales/{en,zh}.json` 加载翻译。npm 包原样分发这些文件。服务端 API 类型在 `src/opencode.ts` 里，服务端和窗口插件共用的 RPC 定义在 `src/gui-rpc.ts` 里。

```bash
npm run build -- --only opencode              # 校验 Desktop 插件文件（属于 npm run build）
node --test plugins/opencode/test/*.test.ts   # 用假的 OpenCode、假的 Desktop 窗口和 kit 的假 daemon 测试（属于 npm test）
npm run e2e -- --only opencode --no-browser   # 在真的 OpenCode 2 里测试（装了才跑；不运行 OpenCode Desktop 本身）
```
