# Open Artifacts 的 Grok Bot 插件

[English](README.md)

适用于 Grok Bot，也就是 xAI 那个让 Bot 在云端电脑上干活的应用。（Grok Build，即 `grok` 命令行，是另一个应用，有
[它自己的插件](../grok/README.md)。）幻灯片、设计画布、白板、电子表格、数据看板、文档、动画短片和设计系统，都存成文件夹，
在本地的一个页面里查看、编辑、评论和导出。

这个插件只有一个 skill。它让 Bot 通过 Grok Bot 对你电脑的访问权限，**在你自己的电脑上**运行 Open Artifacts，所以作品留在你的
文件夹里，页面在你的浏览器里打开。`open-artifacts-grok-bot.zip`（约 35 KB）里就是这个 skill；运行时在 Bot 第一次使用时从 npm
下载（约 40 MB）。

已在 macOS 版 Grok Bot 1.10.0 里实际试过，见[测过什么](#测过什么)。

## 需要什么

- 存放作品的那台电脑上装有 Grok Bot 桌面应用，已登录并且开着。
- 那台电脑上有 Node.js 22.18 或更新版本，并且在登录 shell 的 `PATH` 里。
- 比 0.34.0 更新的 Open Artifacts 版本：skill 的命令行用到了 0.34.0 还没有的选项。

## 安装

Grok Bot 没有上传 skill 的页面，所以由 Bot 拿到插件的 ZIP，把里面的 skill 存成私有 skill。你所有的 Bot 共用你的私有 skill。

### 用 Open Artifacts Desktop

1. 打开侧边栏的 **Agent 插件**，在 Grok Bot 那一行点 **安装或升级**。Desktop 会写出它自带的 ZIP（不下载任何东西），再打开
   Grok Bot，把一条消息交给你的主 Bot（primary Bot）。
2. Grok Bot 询问要不要填入来自链接的消息时，点 **Confirm**，再把消息发出去。
3. 批准复制：Bot 从你的电脑复制 ZIP，把 `skills/open-artifacts` 文件夹一字不差地存成名为 `open-artifacts` 的私有 skill，再读
   回来核对，并告诉你版本。
4. 允许 Bot 在你的电脑上运行命令：在它询问时允许，或者到 **Settings → Computer → Your computer → Execution on this
   computer** 里设置。选 **Ask every time**，每条命令、每次复制文件都要你批准，做一件作品要批准好几次；选 **Always
   allow**，你的 Bot 就能在这台电脑上运行任何命令，不只是 Open Artifacts 的。

Desktop 只负责把消息交过去，看不到之后的结果。如果 Grok Bot 里没有出现消息，说明你还没有主 Bot，或者消息框里有没发出的草稿：点那一行
下面的 **复制这条消息**，发给任意一个 Bot 就行。

### 用命令行

```bash
open-artifacts agents prepare grok-bot
open-artifacts agents guide grok-bot
```

第一条把 ZIP 写到 `<home>/agent-plugins/grok-bot/open-artifacts-grok-bot.zip`；第二条打印同样的消息，里面写着这个路径。把它发给任意
一个 Bot，再从第 3 步接着做。

### 自己附上 ZIP

Bot 只能从你的主目录里复制文件，链接指向外面的也不行。如果你的 Open Artifacts home 在别处，或者复制不成功，就自己把 ZIP 交给它：

1. 拿到 `open-artifacts-grok-bot.zip`：从 [GitHub Release](https://github.com/openartifactsai/open-artifacts/releases) 的
   **Assets** 下载；或者运行 `open-artifacts agents prepare grok-bot`；或者在 Desktop 里打开那一行 ⋯ 菜单的 **查看步骤**，再点
   **下载 ZIP 包**。
2. 在 Grok Bot 里打开和任意一个 Bot 的对话，把 ZIP 附到消息里，不用解压。
3. 附上 `open-artifacts agents guide grok-bot` 打印的、用于附件的那段话一起发送（Desktop：**复制提示词**），再从上面的第 4 步接着做。

### 装好之后

如果某个 Bot 不认识这个 skill，就为它打开：**Connect apps** → 标题旁的已连接数量 → **Private skills**。

`open-artifacts agents list` 会显示这台电脑上有没有 Grok Bot。私有 skill 存在你的账号里，不在这台电脑的文件里，所以它没法显示
Bot 有没有这个 skill、是哪个版本。`agents install` 和 `agents update --all` 对 Grok Bot 不起作用。

## 使用

让任意一个 Bot 来做：「用 Open Artifacts 做一份 6 页的路演幻灯片」。Bot 在它自己的电脑上写好文件，复制到你的电脑，检查作品，
再把链接给你。链接（`http://127.0.0.1:…`）只能在你的电脑上打开，手机上打不开。

如果 Bot 说某条命令被中断或未获批准，而你并没有看到授权框，回一句「继续」就行：同一条命令，Grok Bot 在一轮里不会问第二次。

在页面上评论并点发送之后，回到对话里说「看评论」。页面上的任何操作都没法让 Bot 开始新的一轮，所以你发的内容会一直等到那时，或者等到
Bot 在这个对话里下一次运行 Open Artifacts 命令。

## 升级

更新 Open Artifacts 之后，照样再做一次：在 Desktop 里点 **安装或升级**，或者运行 `agents prepare grok-bot` 再发那条消息，Bot 会替换
原来的 skill。skill 里写的是命令行的确切版本，所以没有替换的 skill 会一直运行
它生成时的那个版本。

## 卸载

在 Grok Bot 里打开 **Connect apps**，点标题旁的已连接数量，在 **Private skills** 下打开 `open-artifacts`，再点
**Delete skill**。你的所有 Bot 都会失去这个 skill。（Desktop 那一行 ⋯ 菜单里的 **怎么卸载** 显示的就是这几步：Desktop 没法替你删除。）作品和 Open Artifacts 本身仍留在你的电脑上。

## 包含什么

| 部分 | 文件 | 作用 |
|---|---|---|
| 清单 | `plugin.json` | 名字 `open-artifacts` 和版本 |
| Skill `open-artifacts` | `skills/open-artifacts/SKILL.md` | 怎样选类型、创建、填写、检查和展示作品；按 Grok Bot 渲染（只有命令行），写明在哪里运行、命令运行不了时怎么办 |
| | `skills/open-artifacts/reference/new-template.md` | 用一句话做模板的指南 |
| | `skills/open-artifacts/reference/new-type.md` | 自己做作品类型的指南 |

再加上 `LICENSE` 和 `NOTICE`，一共六个文件。里面没有启动器、hook、MCP 服务器，也没有运行时。

## 怎样运行

Bot 在你电脑的 shell 里运行这一条命令行：

```bash
npx -y @openartifactsai/cli@<version> --harness grok-bot --session-env CURSOR_CONVERSATION_ID artifact '{"action":"list","scope":"types"}'
```

- `<version>` 是生成这个 skill 的版本。npx 只下载一次，放进 npm 的缓存，之后从那里运行。
- `--harness grok-bot` 说明命令来自哪个应用。`--session-env` 指明哪个变量里是对话的 ID，这样作品归做它的那个对话。没有这个变量时
  作品照样能做，只是没有归属。
- 命令行里写了应用名，所以它算 agent 的命令：只有你能做的事（关联站点、安装插件、信任项目）会被拒绝，除非你在
  [Agent 权限](../../docs/settings.zh-CN.md#agent-权限)里允许。
- 较长的 JSON 放进文件（`--file <路径>`），因为命令太长、没法完整显示给你批准时，Grok Bot 不会运行它。

## 作品放在哪里

Grok Bot 在你的主目录里启动命令，所以新作品放在 Open Artifacts 文件夹里与主目录同名的文件夹：`~/OpenArtifacts/<主目录名>/<slug>`。
让 Bot 在某个项目文件夹里工作，作品就放在 `~/OpenArtifacts/<project>/<slug>`。见[设置](../../docs/settings.zh-CN.md)。

## 不用自己的电脑

Bot 也可以不用你的电脑，直接用你托管的站点：把 `https://<你的站点>/mcp` 添加为 **Remote HTTPS** 类型的自定义连接器。作品就在站点上，
链接在任何设备上都能打开。见[远程 MCP](../../docs/connecting-agents.zh-CN.md#远程-mcp)。这个用法没有在 Grok Bot 里试过。

## Profile

`packages/daemon/harnesses/grok-bot.json`：L1，`entry: "cli"`，`cli`（上面那条命令行，skill 和 `quickstart` 给出的就是它），
`markers: ["SAND_LOCAL_EXEC_GENERATION"]`，`wake: ["inbox"]` 加 `wakesIdle: false`，`open: "browser"`，`caps.tools: "cli"`。
它没有 `sessionEnv`：Cursor 也会设置 `CURSOR_CONVERSATION_ID`，这个变量说明不了命令来自哪个应用，所以改在命令行里指明。它也没有
`policy.artifacts`。它的 `rules` 让 Bot 把每条命令都放在你的电脑上运行、少发命令、在两台电脑之间复制文件，并请你回来说「看评论」。

## 测过什么

在 macOS 版 Grok Bot 1.10.0 里实际试过：新建了一个专用的 Bot，命令设为每次询问。当时还没有哪个版本带这些选项，所以命令行运行的是本仓库
的构建，从本机的 npm 注册表安装。

- **保存 skill。** 用附件里的 ZIP 试过，也用 Bot 按路径从这台电脑复制过去的 ZIP 试过。Grok Bot 自己的保存会改动文件开头的
  front matter；Bot 读回核对时发现了，用原文件覆盖回去，再核对时和 ZIP 里的一致。
- **链接。** 用 Desktop 生成的中文消息打开 `grokbot://app/v1/prompt?text=…`，会弹出一个询问框「Add message for Grok Bot?」，有 **Cancel**
  和 **Confirm** 两个按钮。点 **Confirm** 之后，整条消息填进主 Bot 的消息框；点发送之前，什么都不会发出去。这次的链接是从命令行打开的，不是点
  Desktop 的按钮。
- **用这条消息替换 skill。** Bot 只询问了一次，框里只有那个 ZIP 的路径，它放在主目录下的隐藏文件夹里（`~/.agents/open-artifacts/`）；然后 Bot
  替换了原有的 `open-artifacts` skill，并报出版本，前后大约两分钟。它说读回的三个文件和 ZIP 里的逐字节一致。这期间，同一个 Bot 的另一个任务
  一直在等批准，没有影响。刚替换完时，Grok Bot 自己的 skill 页面显示的还是旧内容。
- **做一份幻灯片。** 命令在主目录里启动，`PATH` 里有 `node`；`CURSOR_CONVERSATION_ID` 和 `SAND_LOCAL_EXEC_GENERATION` 都能传到
  命令里；同一个对话里先后两条消息的 ID 相同；启动 daemon 的命令结束后，daemon 继续运行；页面在浏览器里打开。
- **从页面发请求。** 用 **Ask Grok Bot** 发出，说「看评论」之后 Bot 读到并改好，打开着的页面不用刷新就显示了改动。
- **复制文件。** Bot 的复制工具能访问主目录，访问不了 `/private/tmp` 下的文件夹。
- **批准。** 有两次，一个任务的第二条命令返回「未获批准」，而没有看到授权框。回「继续」之后重新询问，就能接着做。原因不明。

不运行 Grok Bot 时测过的：ZIP 和对它的检查、skill 的文本和 profile（`packages/daemon/test/grok-bot-package.test.ts`），写在命令前面
的选项（`packages/daemon/test/leading-harness.test.ts`）；以及端到端套件 `grok-bot`：由 shell 在主目录里运行 skill 自己写的命令行，用真实
的 npx 和一个假的 npm 注册表，检查下载、命令结束后仍在运行的 daemon、作品的文件夹和归属，以及被拒绝的操作。

只在应用的代码里读过、没有实际试过的：链接指到主目录之外的文件，Bot 复制不了；没有主 Bot，或者消息框里有草稿时，链接不会带出消息；链接超过 2,048 个字符，或者消息超过 1,000 个字符、
带有换行时会被直接丢弃，所以 Desktop 不会生成这样的链接。

没有测：在真应用里点 Desktop 的 **安装或升级** 按钮、用已发布的版本运行这个 skill、把站点添加为连接器；以及 Windows，它的 shell 会去掉 skill 的 JSON 里的引号。
