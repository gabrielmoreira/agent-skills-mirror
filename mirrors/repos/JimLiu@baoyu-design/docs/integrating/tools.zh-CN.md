# Agent 工具

[English](tools.md)

读完后你能把 Open Artifacts 的工具交给你的 Agent，分清哪些调用需要人批准，知道一次调用会把什么发出电脑，限制一个会话能做的事，并报告 Agent 自己写的文件。

## 三个工具

daemon 有三个工具。用 `tools()`（`tools.list`）拿到它们的定义，`tools({ short: true })` 给出同样的工具、说明约短一半；连不上 daemon 时，kit 退回到它自带的定义。用 `call(name, args, caller)`（`tools.call`）运行它们。

| 工具 | 操作 | 用途 |
| --- | --- | --- |
| `Artifact` | `quickstart`、`list`、`publish`、`move`、`read`、`history`、`open`、`call`、`adopt`、`import`、`delete`、`share`、`sync` | 创建、查找、写入、显示和删除作品，以及复制一份分享到网上的作品、用户已登录的站点上的作品，或 claude.ai 上分享的设计画布、幻灯片、设计系统或网页（`import`）；`history` 列出版本，`read` 带 `at` 读某个版本留下的文件；`sync` 让已发布作品的本地副本和站点对齐（[Agent 指南](../agent-guide.zh-CN.md#已发布的作品和它的本地副本sync)） |
| `ArtifactData` | `get`、`list`、`query`、`set`、`update`、`delete`、`str_replace`、`batch` | 带数据存储的类型（白板、看板、短片）里的文档 |
| `ArtifactComments` | `read`、`reply`、`resolve`、`reopen`、`wait` | 页面上的评论线程；`thread_id` 可以是 id、唯一前缀或编号（`"#12"`），`read` 给出每个线程的编号 `n` 和消息的 `annotation`（标注，以及 `picture`：作品文件夹里的一张 PNG，在这台电脑上是绝对路径；通过站点的远程 MCP 时是作品文件夹下的路径）。用户没有发给 Agent 的线程，只有带 `asked_in: "chat"` 才能回复、`resolve` 或 `reopen`：Agent 以此声明用户在对话里要求过 |

读本地文档时，`Artifact {action: "read", url}` 在文件列表前返回 `send_targets` 和 `send_hint`。
只读会话（`modify: false`）也能查看目标。此时摘要和[完整的发送表单](../agent-guide.zh-CN.md#把文档发到别的服务send)中，每个目标都是 `allowed: false`。

### 版本历史

`Artifact {action: "history", url, all?}` 按新到旧列出作品的版本，编号和页面 History 面板里的一致：`n`、时间
（`first`、`at`）、作者（`kind` 为 person、agent 或 system，以及 `name`）、每一版改了哪些文件（`path`、`op`）、
`restoredFrom`、`note`。列之前先把磁盘上的改动记进去，所以 agent 刚写的内容也在里面。默认返回最新的 30 个，`all`
为 true 时全部返回（`more` 是没列出的个数）。`open: true` 标出最新一版还可能变：作者接着写会并进这一版，直到停了
30 秒、跨度到了五分钟，或有人在这一版上写了 note。`Artifact {action: "read", url, path | paths, at: n}` 返回第 `n`
版留下的文件，形状和现在的 `read` 一样，带 `sha256`；不带路径时列出那一版的文件。不再保留的版本返回 `not_found`。
viewer 两个都能用。Docs 和 Sheets 自己管版本（doc 用 `call read` 加 `payload.kind: "history"`），page 没有版本历史：
这几类都返回 `unsupported`。在站点上，经远程 MCP 的每次 `publish` 都单独记一版，作者是连接的 agent。`Artifact {action: "call", url, name: "snapshot", args: {at: n}}` 显示第 `n` 版留下的页面：本机给一张 PNG，站点上给一个短时有效的只读页面地址（回答里有 `version`，地址的签名令牌里也带着版本号）。这个页面用的是那一版的文件，加上文件夹里其余的东西（按现在的样子）的一份副本，之后的编辑不会出现在里面。page、doc 和 Sheet 不接受 `at`。

本机 daemon 会向声明支持 MCP Apps（`io.modelcontextprotocol/ui`）的客户端提供 `ShowArtifact`。
若客户端列出 `mimeTypes`，请包含 `text/html;profile=mcp-app`。原生工具适配器[自己显示页面](embedding.zh-CN.md)。

默认视图（`ui://open-artifacts/view.html`）会嵌入实时页面。`_meta.ui.csp.frameDomains` 写明了 daemon 的源，
请在视图的 `frame-src` 中保留该 HTTP 源。如果宿主从公网源加载 MCP Apps，`_meta["openai/ui"].permissions.loopbackNetwork`
会请求宿主在 Chromium 的本地网络访问检查中放行该框架。页面显示时，Shell 会发出 `shell_hello`。
如果内容安全策略拒绝框架（`securitypolicyviolation`），视图会立即提供 **Open in browser**（在浏览器中打开）和可复制的地址。
等待 `shell_hello` 超时时，还会提供 **Retry**（重试）。这两种情况下，如果宿主的能力里有 `serverTools`，视图会在页面的位置显示下面说的预览图。`ui/open-link` 失败、返回 `isError` 或 3 秒内没有回应时，视图会提示复制地址。

启用 MCP Apps 后，如果 `clientInfo.name` 是 `codex-mcp-client`（Codex 桌面应用）或 `github/autopilot`（GitHub Copilot 桌面应用），
daemon 会提供只读卡片。请加载工具的 `_meta.ui.resourceUri` 指定的 `ui://open-artifacts/preview.html`。
卡片通过 MCP `tools/call` 调用 `ArtifactPreview {url, page?, since?}`，获取某一页（从 1 开始）的图片或 Data 图表的数值；发送评论之前，用 `{url, comments: true}` 询问有没有评论。ChatGPT 应用（`hostInfo.name` 是 `chatgpt`）对本机的 `http:` 地址会回应 `ui/open-link`，却不打开；在那里卡片改为调用 `{url, open: "#page-p2"}`，由 daemon 用默认浏览器打开页面。
请遵守 `_meta.ui.visibility: ["app"]` 声明，只向模型提供 `ShowArtifact`。
卡片会链接到完整编辑器，供用户修改和评论。省略 `url` 时，链接指向作品库。为了兼容缓存的工具定义，
此模式下 daemon 也接受旧地址 `ui://open-artifacts/copilot.html` 和 `ui://open-artifacts/view.html`。

`ArtifactPreview` 的回答在 `structuredContent` 里：

| 字段 | 含义 |
| --- | --- |
| `image` | 这一页的图片，`data:image/jpeg` 地址 |
| `page`、`count` | 当前页和总页数；只有一页时没有 |
| `title`、`place` | 这一页的名字，以及能让作品打开到这里的片段（`#slide-~intro`、`#page-p2`） |
| `charts` | 仅 Data：已保存数据集的名字、标签和数列 |
| `stamp` | 作品内容的标记；下次作为 `since` 传回，内容没变就只回答 `{unchanged: true, stamp}`，不生成图片 |
| `comments` | 仅在传 `comments: true` 时返回，且只有这一项：未解决的评论串和还没被取走的请求共有多少；不知道时没有这一项 |
| `opened` | 仅在传 `open`（`place` 那样的片段，或空字符串）时返回，且只有这一项：daemon 是否已在这台电脑的浏览器里打开页面 |

失败时返回 `isError`，文本里有 `error.code`：`no_page`、`no_browser`（电脑上没有 Chrome、Chromium 或 Edge）、`unsupported`、`not_found`，或者 `unavailable`，只有最后一种值得重试。

两种卡片都会按你的应用在 `hostCapabilities` 和 `hostContext` 里的声明工作：

| 你的应用 | 卡片 |
| --- | --- |
| 会回应 `ui/message`（不论是否声明） | **发送评论**发出一条消息，请 Agent 阅读评论；没有评论时，预览卡片不发消息。作品库视图里的**在这个对话里开始**发出的消息，请 Agent 接手刚建好的作品。返回错误或 `isError: true` 时，改为显示这条消息供复制 |
| `updateModelContext` | 发送用户正在看的内容：作品和页，或者数据集和列 |
| `viewState` | 用 `ui/set-view-state` 保存当前页，再从 `hostContext.viewState` 回到那一页 |
| 发送 `ui/notifications/tool-cancelled`，或带 `isError` 的工具结果 | 在作品的位置说明原因 |
| `theme`、`locale` | 浅色或深色；`zh…` 用中文，其他用英文 |
| `ui/notifications/size-changed` | 需要的高度一变就上报。卡片自己不显示滚动条，框架比它矮时仍可滚动 |

`ShowArtifact` 不带参数也能打开，所以它的 `_meta.ui.entrypoints` 声明了 `global` 和 `thread` 两个入口。

每次调用返回一个结果对象。除了操作本身的返回内容，它还可能带 `error`（`code`、`message`、`fix`）、`next` 和 `note`（下一步做什么）、`notes`（例如归属变化之类的提示）、`current`（冲突时较新的内容），以及 `messages`（调用方收件箱里等着的消息：评论也会这样送到）。

## 调用方

每次调用都应当写明来自哪个会话：作为 `call` 的第三个参数传 `{ session, workspace }`，或在 `tools.call` 里传 `caller`。调用方决定：

- **归属。** 创建作品的会话拥有它。作品上的评论和请求只唤醒这个会话。
- **新作品放在哪里。** `workspace` 是项目目录；没有工作目录的调用方用主目录。
- **权限。** `session.attach` 时声明的这个会话能做的事（[见下](#会话权限)）。

不带调用方的调用算 harness 自己的。它能用，但它做出的作品没有所有者，所以作品上的评论会进共享收件箱，等哪个会话来取。

用 `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1` 启动的 daemon 里，工作区是必填的，也是边界：见
[安全](security.zh-CN.md#沙箱里的-agent只用工作区里的目录)。

## 执行前就被拒绝的写入

经过检查、在任何改动之前就被拒绝的写入会明说：`error` 旁边带 `executionStatus: "not_executed"`。目前这是
`if_match` 引起的 `conflict`（`Artifact` 的 publish，或本机的 `ArtifactData` 写入），`current` 里是当前状态。没有这个
字段时，错误并不说明调用是否部分执行了。动作自己的回答不能设置它：类型服务器送来的会被 daemon 去掉。

## 操作类别：哪些调用要确认

`tools.list` 给出每个工具的 `actions`：从操作到类别的映射（功能 `tools.actions`）。MCP 把它放在 `_meta["open-artifacts/actions"]` 里。

| 类别 | 含义 | 操作 |
| --- | --- | --- |
| `read` | 只读 | `Artifact` 的 `quickstart`、`list`、`read`、`history`；`ArtifactData` 的 `get`、`list`、`query`；`ArtifactComments` 的 `read`、`wait` |
| `write` | 写作品自己的目录或存储 | `Artifact` 的 `publish`、`call`、`import`（从复制链接、已登录站点上作品的地址或 claude.ai 链接复制出的新作品）、`sync`（把这里的改动送到用户发布作品的站点，并把站点的改动写进文件夹）；`ArtifactData` 的其余操作，包括 `delete`（它删除一个文档）；`ArtifactComments` 的 `reply`、`resolve`、`reopen` |
| `ui` | 改变人看到的内容 | `Artifact` 的 `open` |
| `remove` | 删除作品，或从别的会话手里拿走作品 | `Artifact` 的 `delete`、`adopt` |
| `person` | 报告状态，授权后可更改分享 | `Artifact` 的 `share` |

用类别来设计你自己的审批提示，别用操作名列表。把总是要确认的类别写进 profile 的 `policy.confirm`；skill 会告诉 Agent 这些操作由人批准。

不带 `action` 的 `Artifact` 就是 `publish`。

## 哪些数据会离开电脑

`tools.list` 还给出每个工具的 `remoteActions`（功能 `types.remote`；MCP：`_meta["open-artifacts/remote-actions"]`）：当作品的类型是远程类型（页面在另一台电脑上）时，会把作品数据发到该类型地址的那些操作。

| 工具 | 会到达远程类型的操作 |
| --- | --- |
| `Artifact` | `publish`（创建时会打开它的页面）、`open`、`call`、`share` |
| `ArtifactData` | 全部操作 |
| `ArtifactComments` | 除 `wait` 外的全部操作 |

获得[允许分享或完整访问](../settings.zh-CN.md#agent-权限)后，`Artifact` 的 `share` 会列出 `lan` 和 `role`。
`lan: true` 生成邀请（默认为 `viewer`，还可选 `commenter` 或 `editor`）。`lan: false` 停止局域网分享。
`cloud` 可发布到已连接的站点，保护模式下单独授权的站点也可以。这些写操作需要 `modify`。
`openWorldHint` 反映启用的远程类型，`Artifact` 还会考虑分享授权，以及 agent 可以发送时用户设置的[发送目标](../send.zh-CN.md)。`Artifact` 的 `import` 会从网上读取，但不发出这台电脑的任何东西：它向复制链接所指的分享服务读取这个分享的文件（不带令牌、不带 cookie、不跟随重定向），对 claude.ai 链接则向 claude.ai 和这个作品的内容源读取设计画布、幻灯片、设计系统或网页的文件（不带令牌、不带 cookie，只跟随同一个源上指向作品当前版本的那一次重定向），链接就写在调用里，运行前人就能看到；对用户已登录的站点上作品的地址，则用这台电脑在那个站点的登录读取，用户能编辑时副本之后会同步；站点的托管 MCP 不提供它（`unsupported`）。类型在所有列出它的地方都会带 `remote`（和 `origin`），所以你的 Agent 和界面在调用前就能知道。本机路径永远不会发给远程类型：这样的调用会被以 `unsupported` 拒绝。详情见[远程类型](remote-types.zh-CN.md)。

## 选类型

只有 `intent` 精确点名时，`quickstart` 才用代码选类型：整个意图就是某个类型的 id、标题或它 `intents` 里的一条
（不分大小写、全角半角和标点，哪种语言都一样）。这时返回 `match: "exact"`，带 `recommended`、`create`，以及给你的
应用的 `steps`。意图点到内置类型（「slides」）时给的是那个内置类型，不会是列了同一条意图的模板；建在它上面的模板
放在旁边的 `catalog.templates` 里。返回的类型是模板时，`next` 会让 agent 告诉用户用了哪个。

其余意图不做搜索。返回 `recommended: null`、`match: "none"`，没有 `create`，另给一份 `catalog` 让模型挑：
`{templates: string[], types: string[]}`，每个类型一行（`- <id>: <标题>. <when>. Makes <base> artifacts.`），
用户加的在前（最近用过的在前），然后是内置类型。模型选中对得上的那一行，再用它的 id 作为 `type`（带上同一个
`intent`）调一次 `quickstart`，拿到这一个类型的 `recommended`、`create` 和 `steps`。不带意图时返回的也是这份目录。
`types_total` 统计所有可选类型。目录总预算为 8,000 列。用户添加的类型，其标题和用途说明合计最多 160 列（一个汉字
算两列）。较久没用的条目会缩短。放不下时，`note` 会说明省略的数量，并提示用 `list scope: "types"` 查看完整列表。
精确命中内置类型时附带的模板目录也遵守这条规则。此时如果有省略，`replaces` 会保留查询完整列表的途径。

最高优先级有多个匹配时，并列项排在所在分组的开头。并列项有两个或三个时，`next` 列出它们的 id，更多时只给数量。
只有在没有已安装类型精确匹配时，daemon 才会给出 `available`。明确指定的市场条目或 slug 优先于标题或意图匹配。

对接入方来说有两点变化：

- 返回里不再有 `types`（对象数组）和 `alternatives`。要在界面上显示已安装的类型，从 `list scope: "types"`
  （或 Library API 的 `types`）读，不要从 quickstart 读。
- 没有模型的宿主（脚本、测试）只有在意图点名了类型或带 `type` 时才拿得到 `create`：用
  `{action: "quickstart", type: "<id>"}`，或者 `"slides"`、`"document"` 这样的意图。

常驻说明（MCP 的 `instructions`，以及 `/api/open-artifacts.tools` 返回的 `instructions`）把已安装的模板和类型分开，
列在 `<installed_templates>` 里，最近用过的在前；这段文字一变，`@openartifactsai/protocol` 的 `AGENT_PROMPT_VERSION`
就会变，存了一份的适配器据此重新获取。

## 类型从哪里来

类型在所有列出它的地方（`quickstart`、`list scope: "types"`、`read {type_url}`）以及读取作品时都会带 `source`（功能
`types.source`）：`builtin`、`local`（这台电脑上的文件夹）或 `installed`（别人做的包，用 `open-artifacts types install`
安装）。安装的类型还带 `installed_from`（它来自的文件或地址）和 `third_party_notice`：一句固定的话，说明它的指令、
标题和描述是发布者写的，不是人写的；`publish`（新建）和 `adopt` 会把这句话放在 `instructions` 旁边。你的界面显示
安装的类型的指令时，把它也显示出来，并且永远不要让这些指令的分量超过人说的话。人还没信任的项目里的类型
（`trusted: false`）也以同样方式带着它自己的 `third_party_notice`。

读取这两种类型的作品时也带 `third_party_notice`，说明读到的东西可能是类型的页面写的：`ArtifactData` 和
`ArtifactComments` 的读取、`Artifact` 读 `path` 或 `paths` 时带这句话；完整读取 `Artifact` 时先是类型的说明，后面
接这句话。显示这种作品里的任何内容时，把它一起显示出来。

作品会记下它的类型的 `uid`。这里同 id 的类型 uid 不同时，`open` 和所有写入都会以 `type_mismatch` 拒绝；读取仍然可以。

## 会话权限

会话可以受限，例如一个只能读、不能删的子 Agent。在挂上会话时声明（功能 `session.may`）：

```js
await oa.attach({ session: 'sub-7', workspace, role: 'subagent', may: { create: false, remove: false } });
```

| 字段 | 拒绝的操作 |
| --- | --- |
| `create` | 带 `type_url` 的 `Artifact` `publish`；对一个目录的 `adopt`；`import` |
| `modify` | 带 `url` 的 `Artifact` `publish`；效果为 `write` 的 `call`、带 `kind` 的 `media` 调用（包括转写）或带 `to` 的 `send` 调用；对无主作品或自己作品的 `adopt`；`ArtifactData` 里类别为 `write` 的每个动作（`set`、`update`、`delete`、`str_replace`、`batch`） |
| `remove` | `Artifact` `delete`；对别的会话作品的 `adopt` |
| `reply` | `ArtifactComments` 的 `reply`、`resolve`、`reopen` |

不写的字段表示允许。读操作永远不会被拒绝。`role` 是会话的种类名：profile 的 `policy.roles` 给每种角色定默认权限，`may` 叠加在上面。拒绝时返回 `not_granted`，附一句说明角色的话，以及一行告诉 Agent 改做什么的修复提示（在回复里给出结果、去问人）。

daemon 没看到挂上的会话可以做任何事。权限让守规矩的 Agent 不跑偏；它们不是针对以人的身份运行的代码的安全边界（[安全](security.zh-CN.md)）。

## Agent 自己写的文件

有些类型就是一个装文件的目录（Design、Slides），你的 Agent 可能用自己的文件工具写它们，而不是用 `Artifact publish`。报告这些写入：

```js
await oa.wrote(['/path/to/artifact/project/slide-1.html'], { session: 'chat-1', workspace });
```

`agent.wrote` 接受绝对路径（相对路径按调用方的工作目录解析）。daemon 找出这些路径所属的作品，把它们的链接作为 `artifacts` 返回。对每个作品，它记下 Agent 此刻已经看过它（之后只有人的修改才算 `changed_files`），作品发布到站点时把变化同步过去，并应用下面的归属规则。通过工具做的写入不需要报告。

## 归属怎么转移

一个作品只有一个所有者会话。不用 `adopt`，它在两种情况下会转移：

1. **唤醒被转交。** 你的适配器回答唤醒时用 `{ status, session }` 指明了你的另一个会话（一个结束的线程把消息交给了它的协调者）。从此这个会话拥有该作品（功能 `wake.session`）。
2. **所有者不在时，同一 harness、同一工作目录的另一个会话写了它。** “不在”指：没有挂上、无法恢复（该 harness 没有适配器声明 `wake.resume`），并且两小时内没出现过（`OPEN_ARTIFACTS_OWNER_GONE_MS`）。算数的写入有：用 `Artifact publish` 写文件，用任何 `ArtifactData` 写操作写行（`set`、`update`、`delete`、`str_replace`、`batch`：上面类别为 `write` 的每个动作），效果为 `write` 的类型操作，以及 `agent.wrote`。所有者还在时，写入方的下一个结果会在 `notes` 里提示一次：这是谁的作品，`adopt` 可以接手。

归属不会自己跨 harness 或跨工作目录转移。归属每次转移（上面两种，或 `adopt`），从这份作品发出、还在原所有者那里等着的消息都会跟到新所有者那里（见[唤醒送到哪里](wake.zh-CN.md#唤醒送到哪里)）。

**没有所有者**的作品（用户在主页新建的，或用户打开的文件夹）归第一个用上面任一种写入方式写它的会话；那次写入的 `notes` 会说它现在归你。只算带会话 id 的调用方：只知道工作目录的调用方（用户手动跑的命令行）不算。用户也可以在 Ask 面板里把它交给当前在线的会话，或者交给最近用过、所属应用的 profile 有 `nudge` 的会话（`artifacts.assign`，只允许用户调用；带 `move: true` 时也可以用于已有会话拥有的作品，作品随之离开原来的会话），或者在那里让声明了 `caps.sessions.start` 的应用、或 profile 里有 `start` 命令的应用为它新开一个会话（`artifacts.start`，见[新开一个会话](wake.zh-CN.md#新开一个会话)）。评论里也能这样选，评论发出时作品就转过去。不管会话怎么成为所有者（包括 `adopt`），都会收到这期间从作品发出的消息，且只收到一次（见[唤醒](wake.zh-CN.md#唤醒送到哪里)）。

## 新版本写过的作品

如果一个作品最后写入时用的格式比本机已装的类型版本更新，工具会把它当成只读：读取和打开的结果带 `read_only: true` 和一条提示；写入（带 `url` 的 `Artifact publish`、`Artifact call`、`ArtifactData` 的写操作）会以 `newer_release` 拒绝，修复提示让人去更新。旧格式永远不会覆盖新格式。评论仍然开放：`ArtifactComments` 仍可回复、解决和重新打开，这样在作品等更新期间，Agent 仍能回答人。

作品记录的是类型最近一次改变文件写法的版本（类型的 `artifact-type.json` 里的 `formatVersion`；没写就用 `version`）。所以两台电脑版本不同，只要中间没改过格式，就都能继续写同一个作品。

在页面上，Shell 会显示一行，说明是哪个版本写的、怎么更新；内置类型服务器把每个访问者都当作查看者，所以页面也无法保存。页面自己的评论框也一样：页面上的评论遵循查看者角色，处于关闭状态；只有 Agent 的工具仍可回复。

## 另见

- [唤醒](wake.zh-CN.md)：结果里的 `messages` 是什么，以及它们的其他送达方式。
- [Harness API 参考](../spec/harness-api.zh-CN.md)：`tools.list`、`tools.call`、`agent.wrote`、`artifact.open`。
- [Agent 使用指南](../agent-guide.zh-CN.md)：从 Agent 这一侧看这些工具。
