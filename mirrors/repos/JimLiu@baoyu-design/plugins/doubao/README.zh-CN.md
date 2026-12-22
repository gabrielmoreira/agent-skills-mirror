# Open Artifacts for Doubao Work

[English](README.md)

给豆包工作（Doubao Work，字节跳动的桌面 agent 应用）用，在「本地电脑」任务里。让豆包做幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统：每件作品是本机的一个文件夹，在同一个本地页面里查看、修改、评论和导出。豆包工作使用自带的 Node.js。直接上传 `open-artifacts-doubao.zip`，无需解压。这个小包（0.30.0 约 63 KiB）包含 skill 和启动器。电脑上缺少兼容运行时，启动器才会在首次使用时下载（0.30.0 下载量为 39.3 MB，解压后为 112.9 MB）。

## 安装

`open-artifacts agents list` 会显示这台电脑上有没有豆包工作、它装的插件是哪个版本（Desktop：侧边栏的 **Agent 插件**）。版本从豆包工作在任务开始时从插件里复制过去的 skill 里读：`…/DoubaoWork/<profile>/.doubaowork/agent_mode/workspace/.user_skills/open-artifacts/SKILL.md`（macOS 上在 `~/Library/Application Support/` 下面）。`agents list` 只在 macOS 上找豆包工作：在别的系统上它把文件放在哪里还不知道。

### 一条命令

```bash
open-artifacts agents install doubao
```

或者在 Open Artifacts Desktop 里（侧边栏的 **Agent 插件**）点豆包工作那一行的 **安装**。电脑上没有 Open Artifacts 的话，用 npx 运行：

```bash
npx -y @openartifactsai/cli@latest agents install doubao
```

如果你的 npm 用的是镜像（比如 npmmirror），而镜像还没同步到最新版本，加上 `--registry=https://registry.npmjs.org`：`npx -y --registry=https://registry.npmjs.org @openartifactsai/cli@latest agents install doubao`。

它通过豆包的开发者命令行 `dbx`（`@doubao-dev/cli`）把插件上传成个人插件：用 `PATH` 里的 `dbx`；没有的话，用 Node.js 22.13.0 或更高版本运行 `npx -y @doubao-dev/cli@1`（`OPEN_ARTIFACTS_DBX_BIN` 可以指定别的 dbx）。两样都没有时，`agents list` 会说找不到这个命令行，并给出手动的步骤。

1. **登录。** 第一次运行时，命令会停下来，给出豆包登录页的链接（`https://open.doubao.com/…`）和一串验证码。打开链接，确认页面上显示的是同一串验证码，同意授权，然后在 10 分钟内再运行一次这条命令（Desktop：那一行会显示验证码和 **打开登录页**，同意后再点一次 **安装**）。完成登录要用的东西存在一个只有你能读的文件里，`<主目录>/agent-plugins/.doubao-sign-in.json`，下一次运行时不管成不成功都会删掉，也从不打印出来。dbx 自己的登录信息放在 `~/.dbx/`，Open Artifacts 从不读它。
2. **找到插件。** 它列出你的个人插件（`dbx list --source personal --type plugin`），留下名字是 **Open Artifacts** 的，逐个拉下来，检查 `plugin.json` 里的名字是不是 `open-artifacts`，这样上传会替换掉这个插件，而不是再多加一个。同名但不是这个插件的，不去动它。
3. **上传。** 它在一个临时文件夹里上传这个 Open Artifacts 自带的插件（`dbx upload`），用完就删，然后用 `dbx status` 确认豆包那边已经是刚上传的版本。豆包不收这个插件时，命令会转述豆包打印的原因。
4. **新建一个「本地电脑」任务。** 豆包工作在任务开始时才加载插件。在那之前，`agents list` 显示的是已上传的版本，并注明下一个任务开始时才会加载。

上传会记在 `<主目录>/agent-plugins/installs.json` 里（豆包给它的资源 ID 和版本）。

这是个人插件，只有你自己看得到。它显示在 设置 →「插件·技能·连接器」→「插件」→ 个人 下面，名字是 **Open Artifacts**，已启用。豆包工作会给个人上传的插件另编一个版本号（1.0.0，然后 1.0.1……），不显示 ZIP 里的版本；真正的版本 `agents list` 会从 skill 里读出来。

Open Artifacts 不替你移除它：在「插件 · 技能」的「插件」里打开「管理」。

### 让豆包工作自己装

`open-artifacts agents guide doubao`（Desktop：**查看步骤**，那一行的按钮是 **安装** 或 **升级** 时它在 **⋯** 菜单里；再点 **复制提示词**）会给出一段提示词，贴进一个「本地电脑」任务。豆包的 agent 会用这台电脑上的 Open Artifacts 运行安装命令，要登录时把链接和验证码发给你，装好后提醒你新建一个任务（插件已是最新、没有要上传的，就告诉你一声）。在豆包工作的任务里，它的 agent 能运行的 `agents` 命令只有 `agents install doubao` 和 `agents update doubao`。

### 手动安装

1. 拿到插件 `open-artifacts-doubao.zip`：从 [GitHub Release](https://github.com/openartifactsai/open-artifacts/releases) 的 **Assets** 下载；或者运行 `open-artifacts agents prepare doubao`，它把这个 Open Artifacts 自带的插件写到 `<主目录>/agent-plugins/doubao/open-artifacts-doubao.zip`，不下载任何东西。在 Desktop 里，**查看步骤** 对话框里的 **下载 ZIP 包** 会在需要时先生成它，再存到「下载」文件夹，文件名是 `open-artifacts-doubao-<版本>.zip`，并在访达里显示出来。在源码检出里，`node scripts/build-plugins.mjs` 会生成 `dist/plugins/open-artifacts-doubao.zip`。
2. 在豆包工作里打开侧边栏的「插件 · 技能」，切到「插件」标签，点右上角的「+ 添加」，选「上传插件」，再选这个 ZIP。

下一个任务开始时，豆包会把 skill 复制到它的 `.user_skills/` 文件夹。

## 怎么用

1. 新建一个在「本地电脑」上运行的任务。豆包工作的云端沙箱里没有 Open Artifacts 守护进程，也访问不到 `127.0.0.1` 上的页面。
2. 在要求里点名 Open Artifacts：「用 Open Artifacts 做一份 6 页的路演幻灯片」。只说「做一份幻灯片」的话，豆包会用它自带的 PPT 技能。也可以在「技能」里选 Open Artifacts，或者在输入框里输入 `/` 再选它。
3. agent 写好作品、检查过，在浏览器里打开，并在回复里给出链接。

## 升级

更新 Open Artifacts 之后，运行 `open-artifacts agents update doubao`（或者再运行一次 `install`；Desktop：**升级**）：它把新插件上传到同一个插件上，dbx 要求时先重新登录。提示词在豆包任务里做的也是这件事。手动的话，照同样的步骤上传新的 ZIP。新插件第一次运行时会下载它自己的版本，除非电脑上已经有不低于这个版本的运行时。

## 插件里有什么

| 部分 | 文件 | 作用 |
|---|---|---|
| 清单 | `plugin.json` | 名字 `open-artifacts`，以及 `extensions["com.doubao"]`：豆包工作显示的名字、说明（中英文）和图标 |
| 图标 | `com.doubao/assets/plugin-icon.png` | 512×512 |
| Skill `open-artifacts` | `skills/open-artifacts/SKILL.md` | 怎么选类型、新建、写内容、检查和展示作品，按豆包渲染（只用命令行），front matter 按豆包工作的要求写（`name`、不超过 300 字的 `description`、`metadata`） |
| | `skills/open-artifacts/reference/new-template.md` | 用一句话做模板的指南 |
| | `skills/open-artifacts/reference/new-type.md` | 自己做作品类型的指南 |
| 启动器 | `skills/open-artifacts/scripts/open-artifacts.mjs` | 约 90 KB，只用 Node 内置模块：找到或下载运行时，再运行它 |

另外还有 `LICENSE` 和 `NOTICE`：一共八个文件，ZIP 约 80 KB。里面没有 hooks、没有 MCP 服务器，也不带运行时。豆包工作的个人插件不收 hooks，会丢掉 CLI 连接器（`com.doubao/cli.json`），MCP 只收远程 HTTPS 服务器，插件也不能超过 16 MB，运行时放不进去。

## 图片

豆包工作自带生成图片的工具，随应用提供（它的档案里的 [`agentMedia`](../../docs/spec/profile.zh-CN.md#agentmedia)）。所以作品的
说明会让它的 agent 先用这个工具，不另外花你的钱，再用 `upload` 把文件存进来（`provenance: {kind: "image", app: true}`）；
在设置 → 模型里设置的图片来源做应用的工具做不到的（参考图、透明背景），或者你在那里选了**总用这里的来源**时，所有图片都由它来做
（见[媒体](../../docs/settings.zh-CN.md#媒体声音图片和视频)）。

## 怎么运行

agent 用 skill 文件夹的完整路径运行启动器，路径要加引号，因为豆包工作把 skill 放在 `Application Support` 下面：

```bash
node "<skill>/scripts/open-artifacts.mjs" artifact '{"action":"list","scope":"types"}'
```

启动器做这几件事：

1. 在这台电脑上挑版本最高的运行时：登记在 `<主目录>/runtimes.json` 里的（Open Artifacts Desktop 和别的应用会登记自己的），或者在 `<主目录>/runtime/<版本>/` 里的；版本不低于插件的版本，Harness API 版本也要对得上，并且在你的 `runtime.pin` 范围内。`<主目录>` 是 `~/.agents/open-artifacts`（或 `$OPEN_ARTIFACTS_HOME`）。
2. 一个都没有时，下载插件对应的那个版本的 `@openartifactsai/cli`，不是最新版。先用 npm 配置的 registry（豆包工作里是它的镜像 npmmirror），那里还没有这个版本时换 `https://registry.npmjs.org/`；设了 `OPEN_ARTIFACTS_REGISTRY` 或 `settings.json` 的 `runtime.registry` 时只用它。下载不带任何凭据。sha512 和 registry 给的对不上就不装；对得上就解到一个临时文件夹，再改名成 `<主目录>/runtime/<版本>/`。下载中途断了不留半截文件，下一条命令会重新下载。下载进度写在 stderr 上，agent 看得到。
3. 用同样的参数运行那个运行时的 `scripts/open-artifacts.mjs`，harness 是 `doubao`（`OPEN_ARTIFACTS_HARNESS`，已经设了别的就用它），`OPEN_ARTIFACTS_PLUGIN_DIR` 设为 skill 文件夹，退出码原样传回。豆包工作自己的凭据（名字以 `DOUBAO_` 开头、含 `TOKEN`、`KEY` 或 `SECRET` 的环境变量）会从运行时的环境里去掉，它们的值从来不读。

`open-artifacts runtime update` 在 agent 会话里会被拒绝。启动器只下载插件构建时对应的那个版本，这是你装插件时就选定了的；它从不改 pin。这台电脑关掉了运行时下载（`OPEN_ARTIFACTS_RUNTIME_UPDATE=off`，或机器策略文件里写了 `"runtimeUpdate": "off"`）时，或者你的 pin 把插件的版本和所有更新的版本都排除在外时，它不下载，命令停下并说明要你在自己的终端里做什么：装 Open Artifacts Desktop，或者运行 `npm install -g @openartifactsai/cli@<版本>`，再运行 `open-artifacts daemon restart`；pin 的问题用 `open-artifacts runtime pin --clear`。

`hook` 命令从不下载：应用只给 hook 几秒钟（MiniMax Code 10 秒后就停掉它），所以电脑上没有运行时时，它立刻结束，什么也不说。豆包工作不运行个人插件的 hook；这条规则来自这个插件和 [MiniMax Code 的插件](../minimax/README.zh-CN.md)共用的启动器（`packages/daemon/src/light-launcher.ts`）。

想看会用哪个运行时，又不下载、不启动任何东西：

```bash
node "<skill>/scripts/open-artifacts.mjs" runtime-path
```

它打印 JSON：运行时的文件夹、入口、版本和来源，插件要求的版本，主目录，pin；没有合适的运行时时，还有第一次调用会从哪里下载（或者为什么不会下载）。

## 作品放在哪里

新作品放在任务自己的文件夹 `~/DoubaoWork/chats/<日期>/<slug>` 里：`artifacts/<slug>`。每个豆包任务是一个会话（`MCP_VM_CONVERSATION_ID`，同一个任务的几轮里不变），所以作品归做它的那个任务。

想统一放到自己的 Open Artifacts 文件夹（`~/OpenArtifacts/<项目>/<slug>`），在终端里运行 `open-artifacts config set artifactsLocation home`。豆包工作的 agent 往任务文件夹之外写文件时会不会先问你，还没有测过；写不了的话，agent 会让守护进程代写文件。见[设置](../../docs/settings.zh-CN.md)。

skill 自己的文件夹永远不会被当成工作区：从那里运行的命令，作品会放进你的 Open Artifacts 文件夹。

## 打开作品

页面用电脑上的浏览器打开。agent 会在回复里给出链接（`view_url`）。

## 发给豆包

豆包工作不能从外部唤醒，个人插件也没有 hooks。所以你在页面上点「发给 Doubao」（或者在评论里用 `@` 点名 Doubao，或者在提问面板里提要求）之后，页面会说评论在等着；agent 每次给你链接时也会这样提醒。回到做这个作品的任务，说一句「看评论」：agent 会读评论、改作品、再检查一遍，然后在讨论串里回复并标为已解决。agent 在这个任务里下一次运行 Open Artifacts 命令时，评论也会跟着结果一起来。

## 发布到服务器

插件没有这项设置。把站点写进 `~/.agents/open-artifacts/preset.json`（`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`），或者自己用 `open-artifacts remote add <名字> <https://主机>` 连上一个。见[插件说明](../README.md#use-a-server-instead-of-this-computer)。

## Profile

`packages/daemon/harnesses/doubao.json`：级别 L1，`entry: "cli"`（agent 通过命令行连到守护进程），`sessionEnv: "MCP_VM_CONVERSATION_ID"`，`markers: ["DOUBAO_OFFICE_AGENT_NAME"]`（豆包的 agent 运行的每条命令里都有它，所以只能由你本人运行的命令，比如 `runtime update`，在那里会被拒绝），`wake: ["inbox"]` 加 `wakesIdle: false`，`open: "browser"`，`caps.tools: "cli"`，`policy.artifacts: "workspace"`。它的 `rules` 告诉 agent：页面上发出的东西没法开启新的一轮，所以每次给出 `view_url` 时，都要告诉你发完之后回到这个任务说「看评论」，然后用 `comments '{"action":"read",…}'` 读发来的内容；不在后台跑 `wait`，因为豆包工作没法在它结束时通知 agent。profile 没有 `generate`，所以向模型提问的页面（`use("sample")`）不会把豆包的模型列为可选。

## 验证过什么

在 macOS 上的豆包工作 2.40.3 里，把这个插件上传为个人插件，在「本地电脑」任务里用：点名要求后，agent 做了一份幻灯片（文件写在任务文件夹的 `artifacts/` 里），跑了检查并打开页面，回复里有链接。从页面提问面板发出的要求在等着；说「看评论」后，agent 读到它，改了幻灯片，再检查一遍，在讨论串里回复并标为已解决。电脑上没有运行时时，第一次调用从 `registry.npmjs.org` 下载了约 26 MB，用了 4 秒。按现在 profile 里的 rules，agent 做好一份文档、在回复里给出链接时，最后提醒了回到任务说「看评论」。

在这之前用一个测试插件实测过：上传时 hooks 被拒，`com.doubao/cli.json` 被丢掉，skill 文件夹被复制到 `.user_skills/<skill>/`，脚本的可执行位保留。「本地电脑」任务里 agent 的 shell 在任务文件夹里运行，`PATH` 最前面是豆包自带的 Node.js 22 和 npm（registry 设成了 npmmirror），能写主目录、能访问 `127.0.0.1`、命令结束后后台进程还在，环境里有 `DOUBAO_OFFICE_AGENT_NAME` 和 `MCP_VM_CONVERSATION_ID`。

ZIP 的各条规则、启动器（选运行时、registry 的顺序、sha512 对不上、两个下载同时进行、机器策略、运行时拿到的环境）和 profile 都有单元测试（`plugins/doubao/test/`、`packages/daemon/test/doubao-package.test.ts`）。端到端测试 `doubao` 把构建出的 ZIP 解到豆包工作放 skill 的位置，像豆包那样在任务文件夹里运行它，用一个假的 npm registry：第一次调用下载并装好运行时，作品落在任务文件夹里，归 `doubao:<MCP_VM_CONVERSATION_ID>` 所有。

一条命令安装（`agents install doubao`）用一个假的 `dbx` 测过，它记着登录状态、个人插件列表和各自的版本：单元测试（`packages/daemon/test/agent-apps-doubao.test.ts`），以及端到端测试 `agents` 里豆包那一项，那一项还在豆包的会话里运行它，那里只允许 `install doubao` 和 `update doubao`。

还没验证：Windows，网速慢时下载能不能在豆包的一条命令里跑完，以及一条命令安装对真实的豆包开放平台跑一遍。
