# 连接你的电脑和 Agent

[English](connecting-agents.md)

要在私有网络里的另一台设备上打开原来的作品库，可以用[内置 HTTPS 入口](settings.zh-CN.md#通过-https-打开自己的作品库)。无需部署站点，Agent 仍通过本机回环接口连接。

**做完以后**，你电脑上的 Open Artifacts 连上了一个站点，你发布的作品有了一个网址，电脑关机也能打开；如果你愿意，新建的
作品还会自动发布。没法在本地运行 Open Artifacts 的 Agent，可以通过远程 MCP 使用站点。

**开始之前**你需要一个运行中的站点（[hosting.zh-CN.md](hosting.zh-CN.md)）、站点上的一个账号（owner key，或者别人为你
配置好的登录方式），以及在你的 Agent 应用里装好的 Open Artifacts（见主 [README](../README.zh-CN.md)）。

> **如果你是替人操作的 Agent**
>
> - 这些要问，不要猜：连哪个站点、给它起什么名字；新建的作品要不要自动发布；仪表盘的数据能不能放到站点上（查询结果会
>   被所有能打开它的人看到）。
> - 在站点上批准这台电脑或远程 MCP 客户端需要本人操作。本机 Agent 需要[完整访问](settings.zh-CN.md#agent-权限)和用户明确要求，
>   才能开启自动发布、选择默认站点或通过 `share --data` 发送仪表盘的实时数据。
> - 不要打印密钥：Link 令牌（`oa_rt_…`）和 OAuth 令牌。令牌放在权限 600 的 `preset.json` 里；告诉人路径。
> - 每一步确认后再做下一步。同一步失败两次就停下来报告。

**用词。** “连接站点”在命令行里是 `remote add`：一个 **remote** 就是这台电脑连接的一个站点，用你起的短名字称呼（`work`、
`home`）。这个连接在代码和日志里叫 **Link**。你电脑上的 Open Artifacts 就是 **daemon**。

**站点。**你连接的站点是作品可以分享到的**站点**之一（见[分享](sharing.zh-CN.md#站点)）：同一份列表里有本网络、官方分享服务和你添加的站点。本指南里这些命令的新写法是：`open-artifacts site add <url> --name <name>` 对应 `remote add <name> <url>`，`site list | status | remove | default` 对应 `remote list | status | remove | default`，`share <id> --site <name> --sync live` 对应 `publish <id>`，`share <id> --stop --site <name>` 对应 `unpublish <id>`，`config set sharing.autoShare auto|manual` 对应 `remote auto on|off`。两种写法都能用，做的是同一件事；用哪种添加的站点，在 `remote list` 和 `site list` 里都有。下面的步骤用的是旧写法，它们的输出是实际运行过的。

**命令。** 下文的 `open-artifacts` 是每个插件和 skill 都带的命令行工具。怎么运行它，看你在哪里：

| 在哪里 | 运行 | 检查过 |
| --- | --- | --- |
| 装了 Open Artifacts 插件或 skill 的 Agent 应用所在的电脑 | `node <skill folder>/scripts/open-artifacts.mjs`，`<skill folder>` 是装好的 `open-artifacts` skill（比如解压后的 `open-artifacts-codex/` 下的 `codex/skills/open-artifacts`） | 运行过（从仓库里，见下一行） |
| 这个仓库的克隆 | `node skills/open-artifacts/scripts/open-artifacts.mjs`。它运行的是 `skills/open-artifacts/vendor/`；`npm run build` **不会**重建这个文件夹，所以拉取新代码后要运行 `node scripts/build-skill.mjs`（没有 `vendor/` 时它直接从源码运行 daemon） | 运行过 |
| 任何装了 Node 22.18 或更高版本的地方 | `npm install -g @openartifactsai/cli`，然后用 `open-artifacts` | 没有运行（这个包在 npm 上：`npm view @openartifactsai/cli bin` 回答 `{ 'open-artifacts': 'scripts/open-artifacts.mjs' }`） |

设个别名能少打字：`alias open-artifacts='node /path/to/skills/open-artifacts/scripts/open-artifacts.mjs'`。

**一台电脑的 Open Artifacts 都放在一个文件夹里**，即 `OPEN_ARTIFACTS_HOME`（默认 `~/.agents/open-artifacts`）：设置、站点、
它认识的作品，还有日志 `<OPEN_ARTIFACTS_HOME>/logs/daemon.log`。这个文件夹没有 daemon 在运行时，任何 `open-artifacts` 命令都
会启动一个，端口取自它的 `settings.json`（`serverPort`，默认 4800，被占用时用下一个空闲端口）。daemon 启动时日志里有
`daemon <version> listening at …`，自己停下时有 `daemon <version> stopped (<原因>)`：`SIGTERM`（`open-artifacts daemon stop`
发的就是它）、`SIGINT`、`SIGHUP`、`idle`，或 `leaving for runtime <version>`。日志结尾没有这一行，说明那个 daemon 是被
强行结束的。`open-artifacts daemon status` 显示这个文件夹的 daemon：`running`，以及在它运行着但没有及时回答（正忙，或被挂起）
时的 `answering: false`。`daemon stop` 不会停掉这样的 daemon，而是报错并给出它的进程号。想**不碰你自己的 Open Artifacts** 试一个站点，就在第一条命令之前，给这次试用单独的文件夹和端口：

```bash
export OPEN_ARTIFACTS_HOME=/tmp/oa-try
mkdir -p $OPEN_ARTIFACTS_HOME
echo '{"serverPort": 4978}' > $OPEN_ARTIFACTS_HOME/settings.json
```

（`OPEN_ARTIFACTS_PORT=4978` 在一个 shell 里有同样效果。）也可以自己启动 daemon，让它在单独的终端里一直运行：

```bash
open-artifacts daemon run --port 4978
```

**预期：** `open-artifacts daemon at http://127.0.0.1:4978`

> **注意。** 换了新的 `OPEN_ARTIFACTS_HOME` 却没给它自己的端口，第一条命令会在 4800 上再启动一个 daemon，而 4800 正是你自己
> 的 daemon 用的端口：如果那时你的 daemon 恰好停着，试用的 daemon 就占了这个端口，你的 Agent 应用下次启动的 daemon 只能用
> 4801，它们之前给出的页面地址就打不开了。

**运行了什么。** 下面的命令行步骤，除了本地副本的那些（`sync`、`pull`），都在写这篇指南时对同一台电脑上的一个站点运行过（`http://127.0.0.1:4977`，作品在
`127-0-0-1.nip.io` 上），用的是上面那样单独的 `OPEN_ARTIFACTS_HOME` 和 4978 端口；**预期：**里的内容抄自那次运行，只是把
站点地址写成了 `https://artifacts.example.com`。各个应用的说明来自 `plugins/README.md`，那里写了每个应用是怎么检查的。
远程 MCP 是用 curl 充当客户端运行的。

## 把电脑连接到站点

### 1. 添加站点

```bash
open-artifacts remote add work https://artifacts.example.com
```

**预期**（浏览器打开批准页面）：

```
Opened https://artifacts.example.com/link/device?user_code=HRHX-MHGN in your browser: check that it shows the code HRHX-MHGN, then approve.
Waiting for the approval...
```

命令会一直等，直到代码被批准、被拒绝或过期（几分钟）。在没有浏览器的电脑上（服务器、SSH 会话），或者想在另一台设备上
批准，加 `--no-browser`：

```bash
open-artifacts remote add work https://artifacts.example.com --no-browser
```

**预期：**

```
Open https://artifacts.example.com/link/device?user_code=GXKR-DLVC in a browser where you are signed in to the site, check that it shows the code GXKR-DLVC, then approve.
Waiting for the approval...
```

浏览器没能打开时，也输出这一行。

### 2. 批准（由人来做）

页面上写着（带你自己的代码）：

> **Link a computer**：Open Artifacts daemon 请求关联到你的账号，自称 open-artifacts 0.16.1，代码 HRHX-MHGN，你当前以
> Owner 身份登录。关联后，它可以把作品发布到这个站点，读取和修改你在这里拥有的作品，并收到发给你的 Agent 的评论和请求。
> 它还可以更改谁能打开你在这里拥有的作品：分享给别人、打开或关闭分享链接，以及在站点允许时设为公开。
> 页面提醒：只批准你自己发起的代码。

（站点界面是英文的，上面是大意。）核对代码一致，然后点 **Approve**。终端随后输出：

```
Linked work (https://artifacts.example.com) as Owner.
```

（`Owner` 是 owner key 账号的名字；其他账号显示自己的名字或邮箱。）

**关联后这台电脑能做什么。** 它发布、同步、取消发布你在站点上拥有的作品，并收到发给你的 Agent 的评论和请求。它会告诉站点每个作品
现在归哪个 Agent、那个 Agent 是否在听（只有 Agent 的名字，没有会话的 id 和标题）。你在站点的作品页面上问 Agent 的话，回答也会发到站点，显示在那里 Ask 面板的问题下面，只有你自己看得到，保留七天。Agent 没在听时，站点上的作品页面会给你（所有者）
两个按钮：在这台电脑上打开那个会话，或在它的应用里新开一个（应用支持哪个就有哪个），消息由你自己发出；给 daemon 设
`OPEN_ARTIFACTS_APP_LINKS=off` 就不提供。它还可以读取和修改这些作品的分享设置（分享给了谁、通用访问权限、各角色的分享链接和
通过链接加入的访客、导出和请 Agent 的设置），这样你电脑上的分享面板不用打开站点就能管理一个已发布的
作品。这些修改走站点自己的规则：站点的限制（`OA_LINK_MAX_ROLE`、`OA_PUBLIC_ACCESS`）、
插件的 `share.change` guard，以及审计日志（日志里写明是哪台电脑改的）。它永远管不了别人拥有的作品，哪怕那个作品分享给了你。
站点提供这项能力之前就关联的电脑，其他功能照常，但不能改分享，要等它重新连接站点、你再批准一次之后才行（在那之前站点回答
`scope_missing`）。预先生成的令牌（下面的 `link-token`）也不带这项权限。

拥有 `share` 权限的已连接电脑首次发布单件作品时，会使用本人设置的[默认文件夹](library.zh-CN.md#在站点上的文件夹)，
并继承共享权限。发送整个文件夹、替换已有作品时跳过此步骤。未发送 `useDefaultFolder=1` 的旧客户端仍放在顶层。

通过 `link.share` 或 `link.folder.share` 更改登录群组的角色时，保留站点返回的完整成员 ID，包括登录方的标识
（例如 `group:plugin:teams:design` 或 `group:oidc:corp:design`）。组名可以包含冒号、斜杠或中文。
站点分享面板可以选择自己所属的组。已连接的电脑会收到现有授权，看不到你所属的其他组。

实时同步的作品可以只对自己开放。面板里能看见继承的权限，不代表可以管理上级文件夹。首次选择凭链接分享时，电脑只请求开启所选角色的链接，默认是查看者。发出更高权限的邀请前，请单独核对角色。

**完全不用浏览器（仅限测试）。** 批准就是一次普通的表单提交，所以手里有这个人会话 cookie 的脚本也能批准代码。写这篇指南
的那次运行就是这样批准的，用的是站点启动时打印的 owner key；这只用来测试你自己运行的站点，绝不能用来替别人批准：

```bash
# 仅限测试：用 owner key 登录（会话存进 cookie 文件），再批准代码。
curl -s -o /dev/null -c jar -H 'Origin: https://artifacts.example.com' \
  --data-urlencode "key=$OWNER_KEY" https://artifacts.example.com/auth/owner-key
curl -s -b jar -H 'Origin: https://artifacts.example.com' \
  --data 'user_code=GXKR-DLVC&decision=approve' https://artifacts.example.com/link/device
```

第二条回答 200，页面上写着 “Open Artifacts daemon is linked.”；还在等待的 `remote add` 随后输出
`Linked work (…) as Owner.`（`decision=deny` 是拒绝。）`Origin` 头可以不带（没有浏览器 `Sec-Fetch-Site` 头的客户端，站点
看的就是它）；写成别的源会被拒绝，返回 403 `Cross-site requests may not change anything here.`

**检查：**

```bash
open-artifacts remote status
```

**预期：**

```
work (https://artifacts.example.com): signed in as Owner, connected
  nothing published
```

**失败时：**

- `a host must use https (http only on this computer or a private network: …)`：地址是公网名字上的 `http://`。改用 https。
  在你信任的网络里，可以加 `--insecure-http`。
- 对 `nip.io` 地址，它会输出 `Warning: … uses plain http …` 并继续；在内网里这是正常的。
- 代码过期了：重新运行 `remote add`，并在几分钟内批准。

在任意作品的分享面板里也能做同样的事：**发布到网上 > 连接一个站点…**。

登录信息保存在 `<OPEN_ARTIFACTS_HOME>/remotes.json`（权限 600）。daemon 把它对站点做的事写进
`<OPEN_ARTIFACTS_HOME>/logs/daemon.log`；做完上面几步后，里面有：

```
audit: connecting the site work (https://artifacts.example.com), asked by the open-artifacts command line, route remotes.add
link: signed in to work (https://artifacts.example.com) as Owner
```

站点管理员[结束你的会话](hosting.zh-CN.md#成员会话)或插件对你的账号调用 [`endSessions`](plugins.zh-CN.md#从外部目录移除用户) 时，
站点也会撤销已连接电脑和 MCP 客户端的令牌。要继续使用，请重新登录并连接这些设备和客户端。

**移除站点：**

```bash
open-artifacts remote remove work
```

**预期：** `Removed the site work: this computer no longer publishes or syncs there.`（加 `--json` 输出同样内容的 JSON。）
如果新作品原本自动发布到这个站点，下一行会说自动发布已经关掉：

```
Automatic publishing went to that site, so it is now off: new artifacts stay on this computer until you publish them. After connecting a site, turn it back on with open-artifacts remote auto on.
```

站点上还有已发布的作品时会被拒绝，状态码 1：

```
open-artifacts: 1 artifact is published to work: art_0mwrwt1jtf8c269e185698c2e.
  Unpublish it first (open-artifacts unpublish <id>), or pass --force to keep it local only.
```

登录了某个站点的电脑，也可以凭页面地址安装发布在那里的类型：`open-artifacts types install https://artifacts.example.com/t/<id>`
以你的身份通过那个远端取得安装包，`types update <id>` 会再从那里读取。没有地址完全相同的远端时，就从站点的公开地址下载，
只有允许公开访问的站点上的 `link` 类型才会回应（见[网站上类型的页面](custom-types.zh-CN.md#网站上类型的页面)）。

## 发布作品

### 第一个作品：一个文件夹

`publish` 接受一个装着已知类型作品的文件夹（有 `.artifact.json`，或者某个类型自己的文件，比如白板的
`db/board/meta.json`），不管这台电脑认不认识它。新的文件夹会先被加进来，再发布，命令行会多输出一行：

```bash
open-artifacts publish ./team-board
```

**预期：**

```
Added /path/to/team-board as open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e (whiteboard, "Whiteboard element test").
Published to work: https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
A copy stays on this computer, at http://127.0.0.1:4978/a/art_0mwrwt1jtf8c269e185698c2e: go on working there. It syncs by itself, or with open-artifacts sync art_0mwrwt1jtf8c269e185698c2e.
```

在站点上编辑的作品没有最后一行（见[下文](#在站点上编辑实时)）；站点需要更新才支持 Docs 和 Sheets 的副本时，它们就是这样。

标题用内容里声明的标题（文档或白板的名字），没有的话用文件夹名，站点也会让标题跟着内容走。看不出类型的文件夹会被拒绝，
提示 `No artifact in <folder>.`，修复建议里给出带 `type_url` 的 `adopt` 调用。

这台电脑已经有的作品，用它的 id 发布：`open-artifacts publish art_0mwrnigw79b6e26beae1fac85` 回答
`Published to work: https://artifacts.example.com/a/art_0mwrnigw79b6e26beae1fac85`。`--remote <name>` 指定默认站点以外的
站点。在分享面板里：**发布到网上 > 发布**。Agent 发布作品需要单独的站点授权，或[允许分享或完整访问](settings.zh-CN.md#agent-权限)。

**检查：** `open-artifacts remote status` 列出了它：

```
work (https://artifacts.example.com): signed in as Owner, connected
  art_0mwrwt1jtf8c269e185698c2e  "Whiteboard element test"  https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
    in sync (2026-11-22T14:05:36.037Z)
```

`daemon.log` 里有 `link: published art_0mwrwt1jtf8c269e185698c2e to work (https://artifacts.example.com/a/…)`。

### 你电脑上的副本

发布会把作品放到站点上，同时在你的电脑上留下一份完整的**本地副本**：文件、评论、数据和版本历史都在。你和 Agent 继续在这份
副本里工作，不需要连着站点。副本会不时**同步**：电脑上的改动送到站点，别人在站点上的改动取回来，两边对同一个作品的改动会合并。

- **两个地址。** 你电脑上的 `/a/<id>` 打开你的副本。要发给别人的是站点上的地址（`https://…/a/<id>`）。在 Agent 拿到的结果里，
  前者是 `view_url`，后者是 `cloud.view_url`。
- **站点上的评论和请求**在下一次同步时送到你的 Agent，它在 Ask 面板里的回答，再下一次同步后出现在站点上。你在副本里写的评论，下一次同步后出现在站点上。
- **Docs 和 Sheets** 和其他作品一样有副本，同步取回的内容直接出现在打开的页面上，不用刷新。前提是站点支持：站点需要更新时，
  它们在站点上编辑（见[在站点上编辑](#在站点上编辑实时)）。站点后来更新了，它们也留在那里，直到你另作选择。在这台电脑开始保留
  本地副本之前发布的作品，以及[用令牌登录](#提前配置电脑)的电脑发布的作品也是这样。
- **版本历史**跟着副本走，只有文档的标签页是两边各有一份：每次同步会把取回的内容记成一个版本。
- **截图和导出**由 Agent 在你的电脑上、用这份副本完成。
- **分享需要站点。** 谁能打开作品由站点决定。你电脑上的分享面板通过站点读取和修改，所以只有站点连得上时才能用。
- 没人改动的副本不会给站点带来任何请求。

### 什么时候同步

默认自动进行，你也可以关掉：

- 你打开作品，或者 Agent 开始处理它时：daemon 问站点有没有新东西，每个站点 15 秒内最多问一次（在这之内又打开作品，会等时间到了再问）；
- Agent 的一轮结束时、你关掉作品的最后一个页面时，或者最后一次改动两分钟后，以先到的为准；
- daemon 启动时，如果有还没送出的改动；
- 每隔若干分钟，如果你这样设置：`open-artifacts config set sharing.syncEvery 30`（5 到 1440；默认 0，表示关闭）。别人常在
  站点上给你的 Agent 留言、而你很少在这台电脑上打开作品时，可以用它。

运行 `open-artifacts config set sharing.sync manual` 之后，只有你要求时才同步：在分享面板里，或者用命令：

```bash
open-artifacts sync
```

它会同步所有本地副本，有东西要送出或取回的各输出一行，最后说有多少个已经是最新的：

```
art_0mwrwt1jtf8c269e185698c2e "Team board": Sent 1 file to work.
3 other local copies are up to date.
```

`open-artifacts sync <id>` 只同步一个作品，`--json` 以 JSON 输出全部结果。也可以让 Agent 同步，效果一样
（`Artifact {action: "sync", url}`）。

一次同步要么全部完成，要么什么都没发生：站点上的人不会看到一半的结果。站点没有回应时，改动留在你的副本里，daemon 会再试，
先是 30 秒后，最后是每 30 分钟一次。站点回答说收不下某个文档或表格时（所有者在那里锁定了它、它对站点来说太大，或者站点退回了
不支持它们的版本），副本会写明原因，保留你的改动；你再改动或要求同步时会再试，另外每 30 分钟试一次。`open-artifacts remote status` 说明每个作品的情况：`in sync`、
`2 changes waiting for the next sync`、`sync failed (…): …`，或者在等你选择。细节在 `daemon.log` 里。

如果 daemon 无法替换文件夹里的某个文件（`EPERM`、`EACCES`），会保留原文件，稍后再试。请检查应用能否写入那个文件，再运行
`open-artifacts sync <id>`。

### 两边改了同一处时

改的是不同的文件、幻灯片、元素或字段时，两边的改动会合并。文档里的文字也会合并，两边写在同一段里也一样（两边把同一处文字换成不同的说法时除外）；
表格的单元格、行和格式同样如此。同一张幻灯片、画板、页面或预览两边都改过时，只要改的是不同的元素、文字或样式，而且能确定各自属于哪里，
也会合并；拿不准时，会就整张幻灯片或整个文件来问你。两边在里面改得越多，越可能要问：各改一两处，大多能合；各改十来处，就很少能合了。
你和站点上的人把同一处改成了不同的样子，或者一边删掉了另一边改过的东西时，同步会停下来问你。哪一边都不会自动胜出；
每一处都有了答案之前，这个作品不会送出任何内容。期间你可以继续编辑它，
其他作品照常同步。

```bash
open-artifacts sync art_0mwrwt1jtf8c269e185698c2e
```

```
art_0mwrwt1jtf8c269e185698c2e "Launch plan": Nothing was sent to work: 1 file changed on both sides in a way that cannot be joined without a choice.
  slides/title.html (Title): changed here and on work
    take this computer's: --mine slides/title.html   the site's: --site slides/title.html
    to compare: base _agent/conflicts/slides/title.html/base, local _agent/conflicts/slides/title.html/local, site _agent/conflicts/slides/title.html/site
  Answer all of them: open-artifacts sync art_0mwrwt1jtf8c269e185698c2e --mine <path>   (the files are in /path/to/launch-plan)
```

- `--mine <path>` 用你电脑上的版本，`--site <path>` 用站点上的版本，`--both <path>`（有这个选项时）把两份都留下，成为两项。
  在一条命令里给每个路径一个答案。路径 `all` 回答剩下的全部：`--site slides/title.html --mine all`。还有东西在等时，命令的
  退出码是 1。
- 想自己合并，就读那三个版本（`base` 是两边上一次相同时的内容），在作品文件夹里把文件写成你要的样子，再用 `--mine` 回答。
  Agent 会收到冲突的通知，可以替你做；如果某个选择会丢掉别人写的内容，它会先问你。
- 作品的页面上也有同样的选择。

在文档或表格里，一处冲突是一个位置：两边都改写了同一处文字的段落，一边删掉、另一边又写过的段落，两边都改过的名字，
两边都填过的单元格。它的路径里有 `#`，
命令会显示两边在那里各是什么：

```
art_0mwrwt1jtf8c269e185698c2e "Budget": Nothing was sent to work: 2 places changed on both sides in a way that cannot be joined without a choice.
  sheet/edits.jsonl#sht_k3.0/row_k3.1/col_k3.1 (Costs!B2): changed here and on work; both changed value
    here: 1300
    on work: 1400
    take this computer's: --mine "sheet/edits.jsonl#sht_k3.0/row_k3.1/col_k3.1"   the site's: --site "sheet/edits.jsonl#sht_k3.0/row_k3.1/col_k3.1"
    to compare: base _agent/conflicts/sheet/edits.jsonl/base, local _agent/conflicts/sheet/edits.jsonl/local, site _agent/conflicts/sheet/edits.jsonl/site
  …
```

单元格很多时（例如两边都往同样的行里粘贴过），按它们占的区域显示（`Costs!A2:C40`），一个区域一个答案。冲突很多时，命令只打印前
20 处。用文件的路径（`sheet/edits.jsonl`）可以回答这个文件里的每一处；给某一处的答案，优先于给它所在区域、文件或 `all` 的答案。
想自己合并某一处，就在页面上改文档或表格，或者让 Agent 改，再用 `--mine` 回答。它们的文件不能直接编辑。

### 在站点上编辑（实时）

想和别人同时编辑一个作品，就在站点上编辑：每处改动大家立刻都能看到。

```bash
open-artifacts sync art_0mwrwt1jtf8c269e185698c2e --live
open-artifacts sync art_0mwrwt1jtf8c269e185698c2e --local
```

- `--live` 先同步一次，之后作品都在站点的地址打开：你电脑上的 `/a/<id>` 会跳过去。Agent 在文件夹里写的文件几秒内就到站点，
  别人在站点上的改动也会回到文件夹。两边在同一时刻改了同一个文件时，留下站点的版本，你的版本保存在文件夹的
  `_agent/conflicts/` 里，并通知 Agent。
- 最后一个页面关闭、最后一次改动过去 30 分钟后，它会自动变回本地副本。`--local` 立即变回去，站点页面标题菜单里的**在本机副本上改**也可以
  （[详细说明](sharing.zh-CN.md#你电脑上的本机副本)）。在那之前守护进程会一直运行。
- 如果别人会在站点上按 [Data](types/data.zh-CN.md) 仪表盘的**刷新**，用 `--live` 更合适：查询在你的电脑上运行，本地副本要到下一次
  同步才知道有人按过。
- 站点连不上时，你电脑上的 `/a/<id>` 显示文件夹现在的内容，改动先等着。这期间在 Doc 或 Sheet 里输入的内容无法送过去：站点恢复后，
  它的版本会回到文件夹，你输入的内容保存在 `_agent/conflicts/`，需要时可以让 Agent 重新做一遍这些修改。
- 对实时的作品，daemon 在这些时候问站点：文件夹里有改动、站点通知文件有变化、与站点的连接断开后恢复，另外每 10 分钟问一次，
  以防漏掉通知。如果网络不允许事件流通过，则每 30 秒问一次。

### 第二台电脑

你在一台电脑上发布的作品，可以在另一台电脑上也有一份副本。用同一个账号把第二台电脑连接到站点（见[上文](#把电脑连接到站点)），
再把作品的地址交给 `pull`：

```bash
open-artifacts pull https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
```

```
Copied to this computer: open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e
It opens at http://127.0.0.1:4800/a/art_0mwrwt1jtf8c269e185698c2e
```

两份副本各自和站点同步。给作品 Agent 的评论和请求，会送到每一台有副本的电脑上的 Agent。

### 别人分享给你的作品

站点上别人的作品，只要分享给了你，也可以把它的地址交给 `pull`：

```bash
open-artifacts pull https://artifacts.example.com/a/art_0mwrwt1jtf8c269e185698c2e
```

```
Copied to this computer: open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e
It opens at http://127.0.0.1:4800/a/art_0mwrwt1jtf8c269e185698c2e
It is Ada's artifact, which you may edit: this copy syncs with it.
```

在作品库里用**从链接导入…**，或者让 Agent 导入这个地址，结果一样。在站点的作品库页面上，作品菜单里的**在你的电脑上保留一份副本**
会复制要粘贴的地址。得到什么样的副本，取决于你当时的角色：

- **编辑者。**得到会同步的副本，和你自己作品的副本一样。几个人的副本和站点上的页面可以同时改：改的地方不同会自动合到一起，改了同一处，
  就在后同步的那台电脑上成为一处[冲突](#两边改了同一处时)。
- **评论者或查看者。**得到一个内容相同、属于你自己的作品，和站点没有联系，结果里会说明。所有者不允许查看者下载时，查看者得不到副本。

和别人的作品同步的副本，要知道这些：

- **是谁的。**副本页面上的状态、作品库里的卡片和 Agent 得到的结果里，都写着所有者的名字。
- **只有所有者能做的事。**发布和取消发布、分享、在站点上改名、决定网页能用哪些能力、发布数据看板的数据。你的电脑会拒绝这些操作，并写明
  所有者是谁、作品在站点上的地址。你在这里改的标题，只有把标题存在文件里的类型才会送到站点。要和别人一起实时编辑，请打开它在站点上的页面。
- **脚本受限运行。**别人会继续往里面写内容，所以网页、设计和设计系统在你的电脑上只能访问自己的文件（设计和设计系统的编辑器还会加载
  Google Fonts），网页也用不了模型、连接器、摄像头和麦克风。页面上方有一行提示。副本还在同步时不能解除；站点上的页面能用站点允许的能力。
- **不会发送的内容。**站点上只有所有者能改的文件会留在你的电脑上，同步结果会列出它们。
- **评论。**你在副本里写的评论，下次同步后出现在站点上，用的是你在那里的名字。别人的评论不会变。从副本发出的请求交给你自己的 Agent；
  要找所有者的 Agent，请用站点上的页面。
- **角色被降为评论者或查看者时。**站点上的改动仍会同步到副本（所有者不允许查看者下载时，查看者收不到），你的改动不再发送，留在你的电脑上。
  副本会写明这一点，等你又成为编辑者时再发送。
- **作品不再分享给你，或被删除时。**下次同步时，副本变成你电脑上的普通作品，里面的内容都在。它的页面会说明一次，`sync` 命令和 Agent 的
  会话里也会说明。原来受限运行的仍然受限，直到你在它的页面上解除。之后它不会自己再连上站点。如果作品又分享给了你，先从作品库里删掉这份副本和它的文件夹，再用 `pull` 取回。

站点要支持这项功能。需要更新的站点会直接说明，你的电脑上不会多出任何东西。

### 留在这台电脑上的内容

副本就是作品文件夹里的普通文件，站点收不回去：

- 取消发布，或者作品在站点上被删除后，文件夹还在，成为只属于这台电脑的作品。[别人的作品](#别人分享给你的作品)的副本也一样：
  收回一个人的权限只会停止同步，他已经有的内容收不回来。
- 站点让这台电脑退出登录后（[会话被终止](hosting.zh-CN.md#成员会话)、账号被关闭、用 `--force` 移除站点），同步停止。
  在那之前已经在这台电脑上的内容，仍然可以打开和复制。
- 不能留在电脑上的内容，请只在站点上编辑：打开站点的地址，Agent 用[远程 MCP](#远程-mcp)。

为了比较两边，daemon 还在 `<OPEN_ARTIFACTS_HOME>/replicas/<id>/` 里保存上一次同步时的内容，只有你的系统用户能读。取消发布或
删除作品时会一起删掉。

### 取消发布

```bash
open-artifacts unpublish art_0mwrwt1jtf8c269e185698c2e
```

**预期：** `Unpublished open-artifacts://artifact/art_0mwrwt1jtf8c269e185698c2e; it opens at http://127.0.0.1:4978/a/art_0mwrwt1jtf8c269e185698c2e again.`
取消之前会先同步一次，所以文件夹里有站点上的最新改动。两边改了同一处时，这次同步会等你选择，在那之前作品仍是已发布的。之后站点上
那份进入站点的回收站，网址失效。文件夹保留。以后还可以再发布。

### Agent 会话里的命令

命令行通过 Agent 应用设置的变量识别会话。默认的保护模式下由用户自己分享和管理。在 [Agent 权限](settings.zh-CN.md#agent-权限)
中选择 `sharing` 可以委托分享和发布实时作品，`full` 还允许使用管理命令。变量列表来自 `packages/daemon/src/agent-session.ts`。

| 变量 | 由谁设置 |
| --- | --- |
| `CLAUDECODE`、`CLAUDE_CODE_SESSION_ID` | Claude Code |
| `CODEX_THREAD_ID` | Codex |
| `ANTIGRAVITY_AGENT`、`ANTIGRAVITY_CONVERSATION_ID` | Antigravity |
| `GROK_AGENT`、`GROK_SESSION_ID` | Grok Build |
| `CODEBUDDY_SESSION_ID` | WorkBuddy |
| `HERMES_AGENT`、`HERMES_SESSION_KEY` | Hermes Agent |
| `PI_CODING_AGENT`、`PI_SESSION_ID` | Pi |
| `OMP_BASH_SESSION` | OMP |
| `OPENCODE_SESSION_ID` | OpenCode |
| `DOUBAO_OFFICE_AGENT_NAME`、`MCP_VM_CONVERSATION_ID` | 豆包工作 |
| `SAND_LOCAL_EXEC_GENERATION`，或命令前的 `--harness grok-bot` | Grok Bot |
| `KIMI_CODE_SESSION_ID` | Kimi Work |
| 每个 Agent 应用配置的 `markers` 和 `sessionEnv` | `<OPEN_ARTIFACTS_HOME>/harnesses/*.json` 里的配置，以及 Open Artifacts 自带的配置（自带的没有比上面更多的变量） |

`remote status`、`remote list`、`daemon …` 和 Agent 自己的工具不受影响。在这里只设了 `CLAUDE_CODE_SESSION_ID` 时运行过：

```
open-artifacts: This requires Full access in Settings → Access & limits → Agent permissions.
Turning automatic publishing on or off is the person's decision, and this command runs inside an agent session (claude-code: CLAUDE_CODE_SESSION_ID is set), so it was not done.
Ask the person to switch it in an artifact’s Share panel, or to run `open-artifacts remote auto on` in their own terminal.
```

设了 `CODEX_THREAD_ID` 时：

```
open-artifacts: This requires Allow sharing or Full access in Settings → Access & limits → Agent permissions.
Taking an artifact off its site is the person's decision, and this command runs inside an agent session (codex: CODEX_THREAD_ID is set), so it was not done.
Ask the person to unpublish it from the artifact’s Share panel, or to run `open-artifacts unpublish art_0mwrwt1jtf8c269e185698c2e` in their own terminal.
```

命令以状态 1 结束。Agent 应把最后一行转告用户，方便他们打开分享面板或在自己的终端里运行那条命令，然后
等着。不要取消那个变量、不要改 `settings.json`、也不要直接调用 daemon 的接口来绕过它。人说做好了之后，用
`open-artifacts remote status` 检查（在 Agent 会话里可以运行）。

`agentMayPublish`（见下文）只对那一个站点放行 `publish` 和 `unpublish`（以及对实时分享的 `share <id> --site <site>` 和它的 `--stop`）；修改邀请或转换分享方式需要允许分享或完整访问。这是护栏，不是锁：Agent 以
这个人自己的系统用户运行。每次发布、取消发布、数据确认和站点变更，daemon 都会连同是谁要求的一起记进日志
（`asked by the open-artifacts command line, route …`）。

**没有终端时，仪表盘上去不带数据行。** 对带实时查询的仪表盘，`publish` 会在终端里问 “This publishes the rows from your
connectors to everyone the dashboard is shared with. Publish the data too? [y/N]”。没有终端可问时（脚本、CI、输出被管道
接走），以及在 Agent 会话里时，它都只发布页面、不带数据行，并说：

```
Its live data was not published: the page there shows no figures until the person publishes the data, from the dashboard's Share panel ("Publish its data") or with `open-artifacts publish art_…` in their own terminal, which asks.
```

Agent 使用 `publish` 时不会附带尚未确认的实时数据。拥有完整访问权限且用户明确要求发布数据时，可以用
`open-artifacts share <id> --site <site> --sync live --data --yes`。

### 给已发布的作品改名

本地副本直接在电脑上改名，下一次同步后站点上就是新名字。作品在站点上的名字只有所有者能改：别人作品的副本，在这里改的名字只在这里用。

在站点上编辑的作品，在电脑上点**重命名**，会请站点保存新名字，再同步回电脑。站点离线时请先重新连接。如果站点运行的旧版本还不支持通过 Link 改名，请在站点上打开作品改名。

## 默认站点和自动发布

- **默认站点**是 `publish` 和分享面板在没有指定时用的站点。你还没选过时，第一个添加的站点就是默认站点；只有一个站点时，永远是它。它在设置里是 `sharing.defaultSite`（旧的 `cloud.default` 仍然会被读取）；`site default <site>` 是下面这条命令的新写法，`site default --clear` 表示你不想选。

  ```bash
  open-artifacts remote default work
  ```

  **预期：** `The default remote is work.`（`remote default --clear` 清掉这个选择；只有一个站点时，它仍然是默认站点。）

- **自动发布新建的作品**：打开之后**新建**的每个作品，都会在后台发布到默认站点。Agent 的工具调用会立刻返回；发布完成后，
  `Artifact read` 用 `cloud.view_url` 给出网址。失败会自动重试，并显示在 `remote status` 和分享面板里。之前建的作品、以及你取消发布过的
  作品，都不会动。

  ```bash
  open-artifacts remote auto on
  ```

  **预期：** `New artifacts are now published to work by themselves (artifacts made before are left as they are).`
  `remote auto off` 回答 `New artifacts are published only when you publish them.`

  分享面板里有同样的开关 **自动发布新建的作品**，连了不止一个站点时还有 **默认站点** 选择框。具备完整访问权限的 Agent 可以通过本机命令行更改这两项。
  这个开关在设置里是 `sharing.autoShare`（`auto` 或 `manual`）；旧的 `cloud.publish` 仍然会被读取，`config set sharing.autoShare auto` 和 `remote auto on` 做的是同一件事。

- **允许 Agent 发布。** 默认情况下，`Artifact {action: "share", url, cloud: "<site>"}` 会被拒绝，提示
  “Only the person publishes an artifact to the cloud”。人可以在 `<OPEN_ARTIFACTS_HOME>/settings.json` 里为某一个站点允许：
  `{"sharing": {"sites": {"work": {"agentMayPublish": true}}}}`（用户在自己的终端里运行 `open-artifacts site <site> --agent-may-publish on` 会写入它）；旧的 `{"remotes": {"work": {"agentMayPublish": true}}}` 仍然会被读取。在这里没有运行。

## 提前配置电脑

给团队、统一管理的笔记本或 CI 机器用时，可以在安装时就把站点交给 daemon。它在启动时读取一次这些设置：

| 环境变量（也是 `preset.json` 的键） | 含义 |
| --- | --- |
| `OPEN_ARTIFACTS_REMOTE` | 站点地址。只添加一次，作为默认站点。 |
| `OPEN_ARTIFACTS_REMOTE_NAME` | 它的短名字。默认取主机名的第一段（`oa.example.com` 得到 `oa`）。 |
| `OPEN_ARTIFACTS_REMOTE_TOKEN` | 一个 Link 令牌：不用浏览器批准，直接登录一次。没有它时，daemon 发起一次批准，把链接显示在 `remote status`、分享面板和 Agent 下一次工具调用的结果里。 |
| `OPEN_ARTIFACTS_PUBLISH` | `auto`（自动发布新建的作品）或 `manual`。 |
| `OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP` | `1`：即使地址不是内网的，也允许这个地址用 http。 |
| `OPEN_ARTIFACTS_DEFAULT_SITE` | 默认站点的名字（`official` 或某个站点的名字）：你还没选过时作为 `sharing.defaultSite`。 |
| `OPEN_ARTIFACTS_OFFICIAL_SITE` | `0`、`false`、`no` 或 `off`：这台电脑根本不提供官方站点，它处于关闭状态且不能被打开，适合作品只能发到自己站点的团队。 |
| `OPEN_ARTIFACTS_PLUGIN_REMOTE` | 由插件自己的设置填写（Claude Code、Cursor）；只在没设 `OPEN_ARTIFACTS_REMOTE` 时使用。 |

`<OPEN_ARTIFACTS_HOME>/preset.json` 接受同样的键，给不传递环境变量的应用用：

```json
{
  "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com",
  "OPEN_ARTIFACTS_REMOTE_NAME": "work",
  "OPEN_ARTIFACTS_REMOTE_TOKEN": "oa_rt_…",
  "OPEN_ARTIFACTS_PUBLISH": "auto"
}
```

位置：macOS 和 Linux 上是 `~/.agents/open-artifacts/preset.json`，Windows 上是
`%USERPROFILE%\.agents\open-artifacts\preset.json`。里面有令牌时，让它只有你能读：

```bash
chmod 600 ~/.agents/open-artifacts/preset.json
```

（别人也能读、又含令牌的 `preset.json` 仍然会被使用，同时在 `daemon.log` 里留一条警告。）

**谁优先**，从高到低：人自己设置的（`settings.json`、`remotes.json`、命令行、分享面板），然后是环境变量，然后是
`preset.json`，最后是默认值。预设只添加一次站点：人删掉的站点不会被加回来，用过的令牌不会再发送。地址、名字和令牌是
一组：`preset.json` 里的令牌不会和环境变量里的地址配对。仍然写成 `${…}` 的值（应用没有替换）当作没设。已经在运行的
daemon 保留它启动时的设置：运行 `open-artifacts daemon stop`，下一次工具调用会重新启动它（或者在你自己的终端里运行 `open-artifacts daemon restart`）。

用令牌登录的电脑上，新作品在站点上是**实时**的，不是[本地副本](#你电脑上的副本)：没有人在这台电脑上批准过登录，大家是在
站点上打开它做的作品，Agent 的工具给出的也是站点上的地址。`open-artifacts sync <id> --local` 可以把一个作品改成本地副本。
没有令牌时要由人批准这台电脑，新作品和别处一样，从本地副本开始。

预设只管站点。作品在电脑上放哪，以及项目可以自带的设置文件，见[设置，以及作品存在哪里](settings.zh-CN.md)。

### 生成 Link 令牌

在 **Node 站点**上，在服务器上，用和站点相同的环境（这样它输出的地址才对）：

```bash
node packages/host/src/node/main.ts link-token --user ada@example.com --label "Ada laptop"
```

**预期：**

```
A Link token for ada@example.com (agt_WYqw6wWyaEWampMsO1X_xg) on the site at https://artifacts.example.com. It is shown this once; set it on the computer as
  OPEN_ARTIFACTS_REMOTE=https://artifacts.example.com
  OPEN_ARTIFACTS_REMOTE_TOKEN=oa_rt_…
It is good for one sign-in within 90 days. Revoke it: open-artifacts-host link-token --revoke agt_WYqw6wWyaEWampMsO1X_xg
```

用 Docker 时：`docker compose exec host node packages/host/src/node/main.ts link-token --user …`（在这里没有运行）。如果
运行时没有站点的 `OA_APP_ORIGIN`，它会输出 `http://localhost:4900`，并警告这只是默认地址。要用大家实际打开的地址。

Node 和 Cloudflare 站点都把你指定的邮箱视为已验证。令牌发给已验证该邮箱的账号。若该账号被禁用，站点会拒绝签发。
若只有未验证的账号使用该邮箱，站点会把邮箱移到独立的新账号。若没有人使用该邮箱，站点会创建账号。

撤销：`link-token --revoke agt_…` 回答 `Revoked agt_…: the computer that used it is signed out.`

在 **Cloudflare 站点**上，用管理 API（[hosting-cloudflare.zh-CN.md](hosting-cloudflare.zh-CN.md#cloudflare-上的-link-令牌)）。

### 检查预设

在这里用环境变量的形式运行过：一个新的 `OPEN_ARTIFACTS_HOME`，它的 `settings.json` 给了单独的端口，令牌是上面
`link-token` 打印的。第一条命令带着这些变量启动 daemon：

```bash
OPEN_ARTIFACTS_REMOTE=https://artifacts.example.com \
OPEN_ARTIFACTS_REMOTE_NAME=work \
OPEN_ARTIFACTS_REMOTE_TOKEN=oa_rt_… \
OPEN_ARTIFACTS_PUBLISH=auto \
open-artifacts remote status
```

**预期：**

```
work (https://artifacts.example.com): signed in as ada@example.com, connected
  nothing published

New artifacts are published automatically to work.
```

`<OPEN_ARTIFACTS_HOME>/logs/daemon.log` 显示：

```
link: added the preset remote work (https://artifacts.example.com)
link: signed in to work (https://artifacts.example.com) with the preset token as ada@example.com
```

Agent 建了一个作品之后（这里是对一个白板文件夹调用 `Artifact {action: "adopt"}`），一秒之内：

```
link: published art_0mwrwucojb833c54804e959cb to work (https://artifacts.example.com/a/art_0mwrwucojb833c54804e959cb)
link: published art_0mwrwucojb833c54804e959cb to work by itself
```

如果设变量时 daemon 已经在运行，它不会读到这些变量：运行 `open-artifacts daemon stop`，再运行一次命令。`preset.json` 里
同样的键也按同样方式读取（`packages/daemon/src/preset.ts`）；这种形式在这一版指南里没有运行。

## 各个 Agent 应用

一台电脑上的所有应用共用一个 daemon，所以**最先启动它的应用决定它的环境**。各个应用传递的东西不一样（来自
`plugins/README.md`，那里记录了每个应用是怎么检查的）：

| 应用 | 指向站点 | 自动发布 | 检查情况 |
| --- | --- | --- | --- |
| Claude Code | 插件的 **Open Artifacts server** 设置（启用插件时会问）；或者启动 `claude` 的环境里的 `OPEN_ARTIFACTS_REMOTE`；或者 `preset.json` | 在同样的地方设 `OPEN_ARTIFACTS_PUBLISH=auto`，或者在 `preset.json` 里；或者 `remote auto on`、分享面板 | 用探针服务器运行过 |
| Codex | **只能用 `preset.json`。** Codex 启动 MCP 服务器时只传一小串固定的变量，你 shell 里的变量永远到不了 | `preset.json` 里写 `"OPEN_ARTIFACTS_PUBLISH": "auto"`；或者命令行、分享面板 | 读了 Codex 的源码；没有运行 |
| Cursor | 团队管理员在 Cursor 控制台设置 **Open Artifacts server**（`OPEN_ARTIFACTS_SERVER`）；或者启动 Cursor 的环境里的 `OPEN_ARTIFACTS_REMOTE`；或者 `preset.json` | 同 Claude Code | 用探针跑过 cursor-agent；控制台设置和 Cursor 应用本身没试 |
| GitHub Copilot CLI | 启动 `copilot` 的环境里的 `OPEN_ARTIFACTS_REMOTE`，或者 `preset.json` | 同 Claude Code | 用探针运行过；VS Code 的 agent 模式没试 |
| Antigravity | `preset.json` | `preset.json`、命令行或分享面板 | 读了文档；没有运行 |
| Grok Build | 启动 `grok` 的环境里的 `OPEN_ARTIFACTS_REMOTE`，或者 `preset.json` | 同 Claude Code | 用探针运行过 |
| WorkBuddy | 插件的 `remote` 设置项，WorkBuddy 里没有设置它的地方（在 `~/.workbuddy-ai/settings.json` 的 `pluginConfigs["open-artifacts@open-artifacts"].options.remote`）；或者 `preset.json` | `preset.json`、命令行或分享面板 | 从应用的文件里查到设置存放的位置；没有端到端运行过 |
| 豆包工作 | **只能用 `preset.json`。** 插件没有设置项，它的 Agent 运行命令的环境你也设不了 | `preset.json`、命令行或分享面板 | 读了代码；没有运行 |
| Grok Bot | 在你电脑上运行的命令**只能用 `preset.json`**。Bot 也可以不用你的电脑，把站点的[远程 MCP](#远程-mcp) 添加为自定义连接器 | `preset.json`、命令行或分享面板 | 读了代码；没有运行 |
| Kimi Work | `preset.json`。Kimi Work 没有插件设置，所以插件没有 `remote` 设置项 | `preset.json`、命令行或分享面板 | 读了 Kimi Work 的代码；没有运行 |
| MiniMax Code | `preset.json`。插件没有设置项；给 MiniMax Code 设的变量能到它的 MCP 服务器，到不了它的 hook，而 daemon 可能先由 hook 启动 | `preset.json`、命令行或分享面板 | 读了 MiniMax Code 的代码；没有运行 |
| Trae | `preset.json`。插件没有设置项 | `preset.json`、命令行或分享面板 | 读了 Trae 的代码；没有运行 |
| DeepSeek Harness | 它运行时的环境，或者 `preset.json` | 同 Claude Code | 读了插件代码；没有运行 |
| 网页版 ChatGPT | `open-artifacts chatgpt` 的环境，或者 `preset.json` | 同 Claude Code | 读了代码；没有运行 |
| Gemini 应用 | **只能用 `preset.json`**。它的连接器只填一条命令，没有地方设变量；从 Dock 打开的应用也读不到你 shell 里的变量 | `preset.json`、CLI 或分享面板 | 看了应用的连接器表单；没有运行 |
| 任何带 skill 的 Agent | Agent 运行 `open-artifacts` 时的环境，或者 `preset.json` | 同 Claude Code | 读了代码；没有运行 |

从 Dock 或开始菜单打开的应用看不到你 shell 配置文件里的变量：用 `preset.json`。拿不准时，`preset.json` 对所有应用都有效。

## 远程 MCP

所有者可以在「分享」中允许编辑者把评论发给助手。助手离线时，Page 可将请求排队，等助手领取。只保存评论不会创建请求。

没法在自己电脑上运行 Open Artifacts 的 Agent（托管的 Agent、手机应用）可以直接用站点上的 `<应用源>/mcp`（基于 streamable
HTTP 的 MCP）。它以批准它的那个人的身份、带着那个人的角色行事。

1. 在 MCP 客户端里添加服务器，地址填 `https://artifacts.example.com/mcp`。其余的客户端会自己找到：未认证的调用回 401，带着

   ```
   www-authenticate: Bearer resource_metadata="https://artifacts.example.com/.well-known/oauth-protected-resource/mcp", scope="artifacts.read artifacts.write comments share.read"
   ```

   元数据里写明了授权服务器（`/oauth/authorize`、`/oauth/token`、`/oauth/register`、`/oauth/revoke`；OAuth 2.1 加 PKCE）。
   客户端可以自己注册，可以用 Client ID Metadata Document（一个 https 的 client id），也可以由站点管理员写进
   `OA_OAUTH_CLIENTS`。客户端要回到的地址必须是它登记过的。客户端本机上的 `http` 地址（`127.0.0.1`、`[::1]` 或
   `localhost`）可以换端口，因为这类客户端每次登录都开一个新端口；主机、路径和查询仍要一致。
2. 人在需要时登录站点，然后看到授权页面（英文界面，大意如下）：

   > **Connect an app**：Test MCP client 请求以你的身份在这个站点上使用 Open Artifacts。它运行在 127.0.0.1:9，授权后会把
   > 你送回那里。这个应用是自己注册的，名字未经验证。它将能够：查看你在这里能打开的作品并读取文件；新建作品、修改你能
   > 编辑的作品；读取和回复评论，收到发给你的 Agent 的评论和请求；查看你的作品是怎么分享的。

   **Allow** 把客户端送回去，带一个代码，客户端用它换取令牌（有效期 3600 秒，由客户端刷新）。
   每次刷新都换一个新的 refresh token。被换掉的那个在一分钟内还能拿到同样的新令牌，所以同时刷新两次、或者没收到回应后重试，
   应用都不会断开；过了一分钟再用，应用会被断开。
3. 工具有 `Artifact`、`ArtifactComments`、`ArtifactData` 和 `ShowArtifact`。

**检查：** 让 Agent 列出你的作品（`Artifact {action: "list"}`）；它会显示作品和你的角色。

在这里用 curl 当客户端运行过：注册、授权、令牌、`initialize`（服务器 `open-artifacts 0.16.1`）、工具列表、`list` 和
`snapshot`。没有用真实的 Agent 应用运行过；各个应用添加带 OAuth 的 MCP 服务器的方式不同（比如“自定义连接器”或
`mcp add --transport http`），见应用自己的文档。

能做和不能做的：站点上不生成图片。`Artifact {action: "call", name: "snapshot"}` 返回一个 5 分钟内有效的只读页面地址
（`page_url`，1440×900），给能自己打开页面的客户端用。对幻灯片可以带 `args: {slide}`（第几页，从 1 数，或幻灯片 id），地址会直接打开到那一页。不论用户是什么角色，那里的页面都是只读的：在上面做什么都不会保存，没有人
看得到 Agent 在场，别的网站也不能嵌入它。

`page` 作品和发布到站点的类型也有这种地址。它们的 `snapshot` 接受 `width`、`height` 和 `scheme`（`light` 或 `dark`），并原样
返回，作为打开窗口时该用的设置；点击、滚动和等待由 Agent 在自己的浏览器里做。页面按查看者看到的样子显示，人员里只有所有者的
名字，页面向模型、连接器或 Agent 提出的请求都会被拒绝。五分钟一到，它的两个主机都停用
（[页面类作品](hosting.zh-CN.md#页面类作品)）；再要一次就得到新地址。

在能显示 MCP Apps 的应用里，`ShowArtifact {url}` 会在对话里放一张卡片：作品的页面、**打开**和**发送评论**（发一条消息，请 Agent
阅读评论）。不论用户是什么角色，这个页面都是只读的，地址 30 分钟内有效，需要时卡片会再要一个新的。幻灯片、数据看板和动画可以
在卡片里翻页；其他类型显示为一张图，点它就打开作品。`page` 作品、站点上没有安装的类型，以及不让卡片嵌入其他网站页面的应用，
只显示标题和按钮。只有这种地址能被任意网站嵌入，请像对待页面本身一样对待它。它放在工具结果的 `_meta` 里交给卡片，应用不会给
模型看；每发出一个，站点的审计日志都会记一条（`mcp.snapshot_link`，`card: true`）。

导出和 PDF 需要某个人的浏览器或一台连接着的电脑。
`Artifact {action: "call", name: "media"}` 会以 `unsupported` 拒绝：媒体在电脑上或某个人的浏览器里生成
（[用模型或连接器的页面](#用模型或连接器的页面)）。浏览器里的客户端
必须从应用源，或 `OA_MCP_ORIGINS` 里列出的源发起调用。通过 `OA_FRAME_ANCESTORS` 允许[门户嵌入作品](hosting.zh-CN.md#在门户中嵌入作品)
不会授予 MCP 访问权。OAuth 授权和电脑批准仍在框架外完成。

新建时省略 `library_folder`，站点会使用本人保存的默认文件夹并继承共享权限。指定
`library_folder: "top"` 会留在顶层。显式指定文件夹时仍须符合原来的限制，不能改变访问范围。

查询作品库文件夹时，`list` 给出每个作品的 `library_folder`（路径只由这个人
看得到的文件夹组成），`scope: "folders"` 的 `list` 列出这个人的文件夹，`move` 把他自己的一件作品放进文件夹或移回最上层
（创建时也接受 `library_folder`）。移进或移出分享给别人的文件夹会改变谁能打开作品，所以会被拒绝（`not_granted`），由这个人
在站点上用**移动到**来做（[站点上的文件夹](library.zh-CN.md#在站点上的文件夹)）。agent 不会在那里新建、重命名、删除或分享文件夹。

内置类型的说明里提到 `reference/` 下的文件时，用该类型的 `type_url` 读取。例如，读取 Design 的画布指南可以调用
`Artifact {action: "read", type_url: "open-artifacts://type/design", path: "reference/canvas.md"}`。

在站点的 MCP 服务上调用 `Artifact {action: "list", scope: "types"}`，可以查看 Agent 能在本站使用的内置类型。
[只有一个域名](hosting.zh-CN.md#只有一个域名)时，列表里没有 `page` 和已发布的类型。站点管理员可以在
**设置 → 类型**查看本站的内置编辑器。Node 站点若自定义了 `OA_TYPES_DIR`，Agent 能用的类型可能比管理员看到的少。

在运行页面的站点上，列表和 `quickstart` 还会显示这个人能看到的已发布类型。
每个类型都带 `source: "site"`、`published_by`、`version` 和 `third_party_notice`。用它的 `type_url` 调用 `publish`
就能创建该类型的作品。返回的指令在提示之后附上类型的 `SKILL.md`。已下架的类型会被拒绝（对发布者返回
`not_granted`，对其他人显示类型不存在）。站点的 MCP 工具不能发布、修改或取消发布类型。
请在自己的电脑上[发布类型包](custom-types.zh-CN.md#发布到网站)。发布者或站点管理员可以在
[类型的页面](custom-types.zh-CN.md#网站上类型的页面)上管理它。

发给 Agent 的评论和请求，会在远程 MCP 客户端下一次点名这个作品的工具调用里送到，或在 `ArtifactComments {action: "wait"}` 里。
客户端取得所有者授予的 `comments` 权限后，调用 `wait` 时省略 `url` 就能等这个账号所有作品的反馈，包括这个连接从未读过的作品。
收到结果或超时后再次调用即可。`wait` 会领取返回的消息，已连接的电脑不会再收到同一条消息。

站点运营者设了 `OA_MCP_EVENTS`（Beta）时，用 MCP 修订版 `2026-07-28` 和 Events 扩展通信的客户端，可以改为让它们以
`artifact.feedback` 事件推过来：通过 `events/poll`、`events/stream`，或者在站点提供 `webhook` 时，签名后 POST 到一个 URL。
一个连接收到它读过或写过的作品上的反馈，只收一次。详见 [MCP 事件](integrating/mcp-events.zh-CN.md)。

如果你运营站点，只想知道何时有人把评论发给 Agent，可以用[站点插件](plugins.zh-CN.md#事件)监听 `agent.comments_queued`。
消息仍留给所有者已连接的电脑或 MCP 客户端领取。

页面还可以暂存请求，留给用户确认。这类请求会跳过[站点插件的投递钩子](plugins.zh-CN.md#钩子)，远程客户端仍可能通过
`wait` 或事件收到。正文提示请求已暂存时，先向用户确认，再执行。

## 带标注的评论

有人在站点上发的带标注评论，Agent 读到的几行和在电脑上一样（见[评论编号和标注](integrating/wake.zh-CN.md#评论编号和标注n、annotation-和-picture)）：
`Comment: #n`、`Where:`、用文字写出的标注（`Marks (N)`）和 `Picture:`。图片能不能打开，取决于 Agent 怎么连到站点：

- **通过关联的电脑**：`Picture:` 是那台电脑上副本里的一个 PNG，`<文件夹>/_comments/<消息 id>/marked.png`。daemon 先同步作品，
  再通知 Agent，所以 Agent 用自己的文件工具去打开时，文件已经在了。
- **通过站点的远程 MCP**：`Picture:`（以及 `artifact.feedback` 事件里的 `picture`）是作品文件夹下的路径
  `_comments/<消息 id>/marked.png`，因为站点在 Agent 的电脑上没有文件夹。`ArtifactComments read` 给的也是这个路径；
  对它做 `Artifact read`，回答是二进制文件，不显示内容。这样的 Agent 只能依据文字写出的标注；用户和其他人在页面上能看到图片。

## 仪表盘和它的数据

数据仪表盘的实时查询通过**连接器**运行，而连接器只在所有者的电脑上。站点从不运行它们。所以，对已发布的仪表盘，所有者的
电脑运行查询，把结果放到站点上，那边的页面显示结果，并注明 **数据截至 <时间>，来自 <所有者> 的电脑**。

- **谁来决定。** 你在分享面板里自己发布仪表盘时，它的数据也一起发布；在你自己终端里运行 `open-artifacts publish` 会先问
  （[见上文](#发布作品)），没有终端时不带数据行。在你按发布之前，分享面板会说明：“发布这个仪表盘也会发布它的数据：这台电脑运行它的实时查询，把结果放到站点上，能打开它的人都看得到。”自动发布
  或 Agent 发布的仪表盘**不带**数据上去；这时分享面板显示“它的实时数据还没上站点：在你发布数据之前，那边的页面没有数字。”
  和一个 **发布它的数据** 按钮。只有人能按它。
- **什么时候刷新。** 发布的时候；有人在站点页面上按 **刷新** 的时候（所有者，或者所有者允许编辑者使用 Agent 时的编辑者）；
  以及电脑连接期间按定时器刷新，默认每 6 小时一次。你的电脑关机时请求的刷新，会等它回来再执行；作品是[本地副本](#你电脑上的副本)时，等到下一次同步。
- **为什么只是每 6 小时。** 每次刷新都要对你的数据源跑一遍所有已发布仪表盘的所有实时查询，而大多数数据仓库按查询计费；
  你的电脑也可能在睡眠。需要更新的数字时按刷新。想改定时器，在 `<OPEN_ARTIFACTS_HOME>/settings.json` 里设分钟数，比如
  `{"cloud": {"dataRefresh": 60}}`；`0` 关掉定时器（发布和刷新照常可用）。
- **让某个查询留在本地。** 在 `source` 旁边写了 `"snapshot": false` 的数据集永远不会离开你的电脑；站点上的读者在它的位置
  看到 “Live data isn't available in this view.”。
- **大小。** 单个查询的结果超过 256 KB 会失败并指出是哪个，绝不会被截断；在查询里先聚合。
- **不会重放的东西。** 站点只重放按仪表盘保存的筛选条件取得的结果。读者自己改的筛选不会重新运行；加载器自己的
  `call(...)` 不会重放（给它单独建一个数据集）。
- **失败时。** 刷新失败会保留上一次的结果；所有者能看到原因（“上次刷新失败：…”）。
- **撤回。** 取消发布会从站点上删掉这些结果。（daemon 也可以只撤回数据的确认，通过它的 `artifacts.data` API 传
  `publish: false`；分享面板暂时没有对应的按钮。）

在这里没有运行：写这篇指南时没有发布过带实时连接器的仪表盘。上面的行为读自 `packages/daemon/src/data-refresh.ts`、分享
面板和数据编辑器；仓库里的 `e2e/host-data.test.mjs` 和 `e2e/cloudflare-data.test.mjs` 覆盖了这些。

## 用模型或连接器的页面

页面发布到站点后，能力声明会一起带过去，但在站点上能用到的和你的电脑上不一样：

- **`sample`** 用的是**每个看的人自己的 key**：在同一个授权对话框里添加，存在他的浏览器里，由浏览器直接调用接口。你的
  key、你的 Agent 应用和你允许过的东西都留在你的电脑上；看的人要自己再允许一次这个页面。站点的运营者可以关掉这项功能
  （`OA_SAMPLE=off`），这时页面的调用会被拒绝，页面应当显示用不了模型。见
  [调用模型的页面和编辑器](hosting.zh-CN.md#调用模型的页面和编辑器)。
- 站点**不提供 `mcp`**：每次调用都以 `server_not_connected` 拒绝。和 Data 仪表盘不同，页面的连接器结果不会在你的电脑上
  取好再放到站点上。
- **`media`** 只为作品的所有者和编辑者生成，用的是**他们自己的 key**（在首页的**设置 → 模型**里添加，存在他们的浏览器里），
  或者站点的自有来源（主机插件）生成的那几种。其他人调用时以 `not_granted` 拒绝。生成的文件存为作品的上传文件，和有人在
  站点上传的文件一样。站点运营者可以关闭看的人自己的媒体 key（`OA_MEDIA=off`），它和 `OA_SAMPLE` 分开设置。见
  [生成媒体的页面和编辑器](hosting.zh-CN.md#生成媒体的页面和编辑器)。
- **你的 Agent 在你的电脑上生成媒体。** 用 Link 发布的作品，`Artifact {action: "call", name: "media"}` 在你的电脑上用你的
  来源运行；文件和生成记录随下一次同步到达站点。通过站点的远程 MCP 调用会以 `unsupported` 拒绝，并附上这个办法。

## 限制

- 截图、PDF 和视频都在电脑上生成：你的电脑（Agent 用那里的副本），或者某个人的浏览器。从不在站点上。
- 站点上仪表盘的数字，只新到所有者电脑最后一次刷新的时候。
- 一个作品同一时间只属于一个站点：要发布到别处，先取消发布。
- 站点每次推送最多接收 100 MiB（Node），Cloudflare 上是 32 MiB。
- 别人已经用同一个 id 发布过的作品，再发布会被拒绝；复制一份，发布那份副本。
