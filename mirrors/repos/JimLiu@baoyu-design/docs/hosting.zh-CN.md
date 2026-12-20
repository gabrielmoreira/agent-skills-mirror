# 把作品放到站点上

[English](hosting.md)

Open Artifacts 在你自己的电脑上生成作品：幻灯片、文档、表格、仪表盘、白板、设计稿、动效。**站点**是一台服务器，它给这些
作品一个**网址**，你的电脑关机也能打开。别人在站点上登录，打开分享给自己的作品，一起编辑、评论。你的 Agent 把作品
**发布**到站点，之后还是在你的电脑上继续改。

这一篇讲站点怎么工作，帮你选在哪里运行。具体步骤见文末链接的各篇指南。

> **如果你是替人操作的 Agent**
>
> - 这些要问，不要猜：域名；用哪个云账号；谁可以注册；作品能不能设为公开；仪表盘的数据能不能发布。
> - **只有一个域名**（`OA_CONTENT_SAME_SITE=true`）由这个人来决定，不由你决定。先建议用第二个名字（第二个域名、内网里的
>   `nip.io`、Cloudflare 上的 `workers.dev`）。确实没有的话，把[它削弱了什么](#只有一个域名)给对方看，对方同意了再打开。
> - 只有人能做：添加 DNS 记录、用 owner key 登录、批准这台电脑、付费或选择付费套餐。
> - 不要打印任何密钥（签名密钥、owner key、Link 令牌、OAuth 密钥），只说明它存在哪里。
> - 创建或删除云资源、或做任何要花钱的事之前，先问。
> - 每一步先用 **检查：** 里的命令确认，再做下一步。同一步失败两次就停下，报告你运行了什么、看到了什么。

## 用词对照

产品界面和代码对同一样东西用的词不一样。这些指南用界面上的说法。

| 指南里的说法 | 代码和日志里的说法 | 是什么 |
| --- | --- | --- |
| 站点 | host | 服务器：Node 版（`packages/host`）或 Cloudflare 版（`packages/host-cloudflare`）。 |
| 网址 | view URL、`/a/<id>` | 作品在站点上打开的地址。 |
| 连接站点 | `remote add` | 把你电脑上的 Open Artifacts 关联到一个站点。 |
| 发布 / 取消发布 | Link `import` / `unpublish` | 把作品放上站点，或者撤下来。 |
| 你电脑上的 Open Artifacts | daemon | Agent 应用启动的本地程序，每个作品对应一个文件夹。 |
| room | artifact object、room | 一个作品在站点上的实时副本（在 Cloudflare 上是一个 Durable Object）。 |

## 各部分怎么配合

```
 Agent 应用（Claude Code、Codex、Cursor……）
        |  MCP 工具
        v
 你电脑上的 Open Artifacts  ----- 发布，之后双向同步 ----->  站点
 （daemon，每个作品一个文件夹）  <---- 评论、请求、改动 ---  （应用源 + 内容源）
                                                              ^
                                        浏览器里的人 ---------+
                                        远程 MCP 客户端 ------+
```

- Agent 在你的电脑上创建和修改作品，和没有站点时一样。
- **发布**把作品复制到站点。从此你电脑上的文件夹就是**工作副本**：你的改动推送到站点，别人在站点上的改动回到文件夹。
  两边冲突时以站点为准，你的版本保存在文件夹的 `_agent/conflicts/` 里。
- 别人在站点上发给 Agent 的评论和请求，会送到你电脑上的 Open Artifacts，再交给你的 Agent。你的电脑关机时，它们在站点
  上等着。[站点插件](plugins.zh-CN.md#钩子)可以在请求到达你的电脑前接手投递。暂存的请求和单独带有评论线程列表的消息
  会跳过插件的投递钩子。插件可以订阅 [`agent.comments_queued`](plugins.zh-CN.md#事件)，评论进入所有者的发件箱时
  会收到通知，消息仍留给 Agent 领取。
- **取消发布**把站点上那份移到站点的回收站。你电脑上的文件夹保留，并带上站点上的最新改动。回收站保留
  `OA_TRASH_DAYS` 天（默认 30 天；`0` 表示一直保留，直到所有者永久删除），首页的**设置 → 回收站**会写明保留多久。首页顶上的
  **上传**（或者把 `.zip` 拖到首页上）接收不超过站点上限的 `.zip`（Node 上 100 MiB，Cloudflare 上 32 MiB），更大的文件在发送前就会被拒绝。
  重新打包导出的作品时，保留作品文件夹作为 ZIP 里唯一的顶层目录。站点会跳过零字节的目录条目，只创建存放文件所需的目录。
  在有权添加作品的[作品库文件夹](library.zh-CN.md#在站点上的文件夹)里上传，作品会放进该文件夹。移动会改变访问范围时，站点会先请你确认。作品所有者也可以在标题菜单里选**移到回收站**。
- 首页就是[作品库页面](library.zh-CN.md)，标题是站点的名字（插件给的品牌名，其次是 `OA_SITE_NAME`，都没有就是“Open Artifacts”），上传旁边是你的账号（没登录时是
  **登录**），站点的链接在窗口底部。它的**作品**标签以卡片（或列表：**网格视图** / **列表视图**）列出你的作品和别人分享给你的作品。搜索按钮按标题找作品，
  **排序和筛选**可以排序（最近打开，在站点上就是最近一次改动；最近修改；创建时间；名称），也可以按类型、日期、共享情况和**已固定**缩小范围；**清除筛选**
  把它们都找回来。搜索和筛选只在当前页面有效，不会保存。卡片的菜单（**更多操作**）有**固定**、**重命名**（编辑者和所有者）、
  **复制地址**、**分享…**、**移动到**和**移到回收站**（所有者）：移到回收站会先确认，可以在提示里或**设置 → 回收站**里撤销。**新建**里有**新建文件夹**：
  页面把作品分到文件夹里（[在站点上的文件夹](library.zh-CN.md#在站点上的文件夹)），用**移动到**把作品放进文件夹。
- 从卡片给作品[改名](library.zh-CN.md#给作品改名)时，编辑权限和作品内相同。文档锁定时，即使是所有者也要先解锁。
- 没法在本地运行 Open Artifacts 的 Agent，可以通过**远程 MCP**（站点上的 `/mcp`）直接使用站点。设了 `OA_MCP_EVENTS`（Beta）时，
  这样的客户端还能让发给它的评论以 MCP 事件推过来（[MCP 事件](integrating/mcp-events.zh-CN.md)）。

## 两个源

站点在两个源（origin）上提供服务：

| | 例子 | 提供什么 | Cookie |
| --- | --- | --- | --- |
| **应用源**（`OA_APP_ORIGIN`） | `https://artifacts.example.com` | 登录、首页、Shell（每个作品外面那层框）、分享、API、`/mcp` | 登录会话的 cookie |
| **内容源**（`OA_CONTENT_ORIGIN`） | `https://{id}.oa-content.example.net` | 每个作品自己的页面，一个作品一个主机名 | 没有；网址里带一个短期有效的页面令牌 |

为什么要分开：作品的页面是人或 Agent 写的 HTML，它绝不能读到登录 cookie，否则就能冒充打开它的人。所以：

- 内容源必须是和应用**不同的可注册域名**（`example.net` 对 `example.com`，光换个子域名不行）。不满足时站点拒绝启动。
- `{id}` 必须在内容主机名第一段的开头。它是作品 id 把 `_` 换成 `-`，所以 `art_0mwr…` 在
  `art-0mwr….oa-content.example.net` 上。因此内容源需要一个**通配**的 DNS 名字。`{id}` 后面在同一段里可以跟一个固定后缀，
  以短横线开头、由字母和数字组成，最多 8 个字符：`https://{id}-oa.example.com` 让 `art_0mwr…` 在
  `art-0mwr…-oa.example.com` 上。它是给和别的服务共用的 Cloudflare zone 用的
  （[zone 上还有别的服务](hosting-cloudflare.zh-CN.md#zone-上还有别的服务)）；别的场合用整段更简单。

**哪个名字回答什么。** 不管哪种布局（两个域名、一个域名、内网、Node 还是 Cloudflare），站点都看请求发往的名字（它的
`Host`，大小写不论，带不带默认端口都一样），然后：

- 应用和它的所有路由（登录、页面、API、`/mcp`、`/link/…`、`/plugins/…`）只在应用源自己的主机名和端口上回答，和
  `OA_APP_ORIGIN` 里写的完全一样；
- 作品页面只在那个作品自己的内容主机名上回答；
- 其他到达站点的名字（同一域名下的其他名字比如 `www.example.com`、不带前缀的内容域名、应用用名字时服务器的 IP 地址、
  应用是 `127.0.0.1` 时的 `localhost`、末尾带点的名字）一律回答 **421** 和一行文字
  `<name> is not this site's app host nor an artifact's: Open Artifacts does not answer it.`：没有页面、没有 cookie、没有
  跳转、没有表单，GET 和写请求都一样；
- 没有可用 `Host` 的请求（缺了，或者不是主机名）回答 **400** `The request has no valid Host header.`

健康检查（`/__open-artifacts/health`）是唯一的例外：它在任何名字上都回答，这样负载均衡或容器检查可以按地址探测服务器。
在代理后面时，只有 Node 上设了 `OA_TRUST_PROXY=1`，站点才按 `X-Forwarded-Host` 判断；否则看代理发来的 `Host`，所以代理
必须把原来的名字传过来。

"可注册域名"怎么判断：取名字的最后两段（`example.com`）；`nip.io`、`sslip.io` 和 `home.arpa` 取三段
（`192-168-1-20.nip.io`）；IP 地址自成一个站点。所以在内网里，`oa.lan` 和 `oa-content.lan` 是两个站点，而 `nas.lan` 和
`{id}.nas.lan` 是同一个，会被拒绝。

只有一个域名的人，先考虑再用一个属于不同站点的名字：第二个域名、内网里的 `nip.io` 名字，或者在 Cloudflare 上用
`workers.dev` 地址作为应用源。确实只有一个时，站点也可以把两个源放在同一个域名上，但会在下一节列出的几个方面变弱：
[只有一个域名](#只有一个域名)。

## 只有一个域名

`OA_CONTENT_SAME_SITE=true` 允许内容源和应用源在同一个可注册域名上：

| | 应用源 | 内容源 |
| --- | --- | --- |
| 服务器 | `https://app.example.com` | `https://{id}.example.com` |
| 内网 | `http://nas.lan:4900` | `http://{id}.nas.lan:4900` |
| Cloudflare，一个 zone | `https://app.example.com`（Custom Domain） | `https://{id}.example.com`（路由） |

不打开这个设置时，这样的一对会被拒绝，提示里会点名这个设置：

```
open-artifacts-host: OA_CONTENT_ORIGIN: must be a different site from OA_APP_ORIGIN (http://nas.lan:4977), so that artifact pages cannot reach the session cookie: use another registrable domain. With only one domain, OA_CONTENT_SAME_SITE=true allows it, at a cost: read "One domain for both" in docs/hosting.md first.
```

打开之后，主机名仍然要分开。应用的主机名不能是内容主机名，也不能在某个内容主机名下面：`art-app.nas.lan` 当应用会被
拒绝，因为每个 `art-…` 开头的名字都属于作品。（内容主机名在应用主机名下面，比如 `art-….nas.lan` 和 `nas.lan`，是允许
的。）同一域名下的其他名字，比如 `www.example.com`，和所有布局一样，得到[两个源](#两个源)里说的 421。

具体怎么设置见各篇指南：[内网](hosting-lan.zh-CN.md#只有一个域名)、[服务器](hosting-server.zh-CN.md#只有一个域名)、
[Cloudflare](hosting-cloudflare.zh-CN.md#只有一个域名)。

站点管理员可以在**设置 → 类型**查看本站能打开的内置类型。这个只读列表显示每种类型的名称和 ID，
即使站点还没有作品也能查看。其他成员在这个模式下看不到「类型」。

这个模式对所有人停用[页面类作品](#页面类作品)和[发布的类型](#发布的类型)，管理员也一样。设置
`OA_TYPES_PUBLISH=admins` 或通过 `OA_FRAME_ANCESTORS` [允许门户嵌入作品](#在门户中嵌入作品)都不会解除限制。

要查 Agent 能在本站使用哪些内置类型，让它通过[站点远程 MCP](connecting-agents.zh-CN.md#远程-mcp) 调用
`Artifact {action: "list", scope: "types"}`。要运行页面类作品或发布的类型，请让内容源和应用源使用不同的
可注册域名，并取消设置 `OA_CONTENT_SAME_SITE`。需要登录后在门户中查看作品时，门户和应用仍应同站。

### 它削弱了什么，站点做了什么

两个源分属两个站点时，浏览器知道的每一条路都把作品页面（人或 Agent 写的 HTML）和应用隔开。放在同一个站点上，浏览器就把
两者当成邻居。逐条来看：

- **作品页面发出的请求会带上应用的 cookie。** 登录 cookie 是 `SameSite=Lax`，而“同站”说的正是这种情况，所以
  `art-….example.com` 上的页面向 `app.example.com` 发请求时，会带上这个人的登录会话。站点的做法：应用源上的每个写操作
  （所有不是 GET、HEAD、OPTIONS 的路由，以及 MCP 登录授权）只要来自浏览器，就必须来自应用自己的页面：`Sec-Fetch-Site`
  必须是 `same-origin`，`same-site` 的请求和 `cross-site` 一样被拒绝（403 `not_granted`）；`none`（在地址栏里输入的）
  只有不带 cookie 时才放行，所以用不上登录会话。不发 `Sec-Fetch-Site` 的客户端（Link daemon、curl、老浏览器）看 `Origin`：
  没有或者等于应用源就放行，其他值（包括 `null`）一律拒绝；这样的客户端凭自己的凭据行事（Bearer 令牌，或者它自己持有的
  会话 cookie），用不上浏览器里的。以前会改东西的 GET，现在只在“访问
  这个页面”时才生效：打开分享链接，只有顶层访问、并且不是从邻居主机来的，才会加入，否则显示一个带 **Open it** 按钮的页面；
  登录的开始和回调拒绝图片、fetch 和 frame。其余 GET 不会改出别人能察觉的东西（打开作品会启动它的 room，但不授予任何权限）。
  站点的测试会遍历路由表里的每个写路由来检查这一点。站点插件自己的 GET 路由由插件负责。
- **作品页面想读应用的回答。** 同站不等于同源，浏览器仍然不给，除非应用允许，而应用不允许：对内容主机没有 CORS；应用的每个
  回答都带 `Cross-Origin-Resource-Policy: same-origin`，所以对应用发 `<img>`、`<script>` 或 no-cors `fetch` 什么也拿不到
  （请求仍然会发出去，所以写操作必须像上面那样拒绝）。应用页面默认不能被嵌入（`frame-ancestors 'none'`、
  `X-Frame-Options: DENY`）。管理员可以允许[可信门户](#在门户中嵌入作品)嵌入单件作品；[嵌入其他作品的页面](#嵌入其他作品的页面)
  由应用自己框住作品。内容主机不能作为可信门户。
  Shell 和首页带 `Cross-Origin-Opener-Policy: same-origin-allow-popups`，所以打开它们的、或被
  它们打开的作品窗口拿不到它们的句柄。登录页和 MCP 授权页不带：网页版 MCP 客户端会在弹窗里打开它们并等待。两个源都发送
  `Origin-Agent-Cluster: ?1`，所以谁也不能用 `document.domain` 把自己放宽成对方。**这两个头只在 https（和 `localhost`
  名字）上起作用**：在其他纯 http 源上浏览器两个都忽略（Chrome 会在控制台里说一句），所以纯 http 的内网站点不发它们。这时，
  打开 Shell 的作品窗口、或被 Shell 打开的作品窗口，仍然拿着 Shell 的句柄：读不了 Shell，但可以把它导航到别的地址（比如一个
  仿冒的登录页），或者数它有几个 frame。作品页面还可以把 `document.domain` 设成共同的域名；应用的页面从不这样设，所以它也因此
  拿不到应用页面的任何东西。
- **Cookie 投掷：作品页面给整个域名设 cookie。** 任何主机都可以设置 `Domain=example.com` 的 cookie，浏览器随后也会把它发给
  应用。在 https 上，应用的 cookie 是 `__Host-oa_session`、`__Host-oa_flow` 和 `__Host-oa_guest_…`：浏览器不允许别的主机
  设置或替换 `__Host-` cookie，应用也不读别的名字，所以投进来的 `oa_session` 会被忽略。在 http（内网）上这些名字没有前缀，
  站点自己防：一个请求里同一个 cookie 名出现两次时，所有副本都不认，结束它们指向的会话，按未登录回答，删掉这些副本（在本主机、
  每一级父域名和请求的每一级路径上），在审计日志里写 `auth.duplicate_cookie`，并在日志里写一行：
  `refused duplicate cookies (oa_session) on /…: another host of this domain set them`。两种顺序（投进来的副本在前或在后）
  都覆盖。
- **同一域名下其他应用的 cookie。** 内容路径在作品的服务端代码看到之前去掉 `Cookie` 头，并去掉作品服务端回答里的
  `Set-Cookie`，Node 和 Cloudflare 都这样。但浏览器仍然让作品页面里的脚本看到 `example.com` 下所有不是 `HttpOnly` 的
  cookie，也能在那里设置新的：把作品放在一个还有其他应用的域名上，就要接受这一点。
- **两者共用一个浏览器进程。** 浏览器按站点隔离页面；同一个站点上，作品页面和 Shell 可能在同一个进程里，于是页面里的推测执行
  攻击可能读到 Shell 的内存。`Origin-Agent-Cluster: ?1` 请浏览器把每个源分开；是否因此用不同进程，由浏览器决定。在纯 http
  上（`localhost` 除外）浏览器忽略它，作品页面和 Shell 就在同一个 agent cluster 里，也就是同一个进程里。Shell 在
  脚本可读的内存里有：这个人的名字和邮箱、带短期页面令牌的作品页面地址，以及“分享”面板打开时显示的分享链接地址。登录 cookie
  是 `HttpOnly`，从不进入脚本。
- **仿冒页面和密码管理器。** `art-….example.com` 上的作品页面可以画一个登录页的仿品，域名和真的一样。按域名填充的密码管理器
  可能在那里提供 owner key 或密码。站点阻止不了：告诉大家只在应用主机名上登录，并把密码管理器里的条目设为只匹配那个确切的
  主机名（1Password：“Only fill on this exact host”；Bitwarden：URI 匹配选 “Host”）。

| 威胁 | 站点做了什么 | https 上还剩什么 | http（内网）上还剩什么 |
| --- | --- | --- | --- |
| 作品页面带着登录会话发写请求 | 拒绝所有不是 `same-origin` 的写；加入链接和登录的 GET 只在顶层访问时生效 | 目前未知 | 目前未知 |
| 作品页面读应用的回答 | 没有 CORS；CORP `same-origin`；禁止嵌入；Shell 和首页的 COOP 与 OAC `?1` 只在 https 上 | 目前未知 | 没有 COOP 和 OAC（浏览器在 http 上忽略它们）：打开了 Shell 或被 Shell 打开的页面能把那个窗口导航到别的地址；仍然什么也读不到 |
| 向应用投掷 cookie | `__Host-` cookie；重复 cookie 防护兜底 | 页面可以塞满这个域名的 cookie 罐，让浏览器丢掉应用的 cookie：这个人被登出（麻烦，但不是接管） | **未登录**的浏览器会把投进来的 `oa_session` 当成自己的：它就以页面植入的那个会话（攻击者的）登录，这个人在那里写的东西归了攻击者。两步投掷（先塞满 cookie 罐挤掉真的，再植入一个）对已登录的浏览器也能做到。防护只能发现重复。 |
| 同一域名下其他应用的 cookie | 内容路径去掉 `Cookie` 和 `Set-Cookie` | 作品页面的脚本能读、能设这个域名下不是 `HttpOnly` 的 cookie | 同左 |
| 共用浏览器进程 | OAC `?1`（只在 https 上）；HttpOnly 的会话 | 在按站点一个进程的浏览器里，推测执行攻击可能读到 Shell 的内存 | 作品页面和 Shell 总在同一个进程里（http 上没有 OAC），所以在所有浏览器里都有同样的风险 |
| 仿冒登录页、自动填充 | 无能为力 | 人可能被骗；密码管理器按域名匹配 | 同左 |

所以：在 https 上，一个域名的代价除了仿冒风险和同域名的其他应用，没有多少。在 http 上代价更大：一个人在未登录时打开了恶意
作品，可能不知不觉登进了别人的账号。在内网里，尽量用两个名字：作品用 `nip.io`，只要 DNS 能用就行
（[hosting-lan.zh-CN.md](hosting-lan.zh-CN.md#选名字)）。

**签名密钥。** 应用源在本机或内网上的 Node 站点会自己生成签名密钥（`keys.json`），两种模式都一样。同站模式不改变这一点：
密钥签的是页面地址和分享链接，邻居主机读不到。

## 在门户中嵌入作品

站点默认禁止嵌入。要在内部门户的业务页面旁显示作品，给站点设置下面的环境变量，再重启站点。
使用 Cloudflare 时，把它写入 Worker 的 `vars` 并重新部署。

```dotenv
OA_FRAME_ANCESTORS=https://portal.example.com
```

**信任范围是整个源。** 名单里每个源下的所有页面都能嵌入访问者有权打开的任意作品，也会得知框架里作品的 id、标题和类型。如果门户允许用户自行发布网页，
请给嵌入功能使用单独的可信源。访问者保留原有角色。编辑者仍能编辑，评论者仍能评论，所有者仍能分享或删除。
这个设置不会授予作品访问权。

先在单独的标签页中登录，有邀请时先接受邀请。门户用作品的常规地址 `/a/<id>` 加载作品，在旁边保留一个链接，
方便需要登录或前往完整站点的人使用。

```html
<iframe title="团队白板" src="https://artifacts.example.com/a/art_0123456789" width="100%" height="640"></iframe>
<a href="https://artifacts.example.com/a/art_0123456789" target="_blank" rel="noopener">在新标签页中打开</a>
```

- 多个源用逗号分隔。写完整的 HTTPS 源，使用非默认端口时带上端口。末尾可带 `/`。本地测试可用 HTTP 访问
  `localhost`、`*.localhost` 和 `127.0.0.1`。不能写路径、通配符、内容主机或页面主机。任一项无效，站点会报错并
  指出 `OA_FRAME_ANCESTORS`。留空即可恢复禁止嵌入。
- 让门户和应用像例子里那样**同站**。即使已经在顶层窗口登录，浏览器也不会在跨站 iframe 请求里带上
  `SameSite=Lax` 会话 Cookie。作品内容继续用独立域名。`OA_CONTENT_SAME_SITE` 与门户嵌入无关。
- 只有单件作品页面和所需内容能这样加载。作品库、文件夹、登录、通过分享链接加入、OAuth 授权和电脑批准仍在框架外打开。
  作品库和登录的入口会打开新标签页，iframe 设了 `sandbox` 时要加 `allow-popups allow-popups-to-escape-sandbox`。框架里没有关闭按钮。
  门户不会获得 API 权限，也不能控制页面。[本机嵌入协议](integrating/embedding.zh-CN.md)使用本机视图地址。
- 即使响应是 200，框架也可能空白。用浏览器检查应用页和编辑器两层的 `frame-ancestors`。所有外层页面的源都要获准。
  反向代理额外加的限制也可能拦截嵌入。站点给老浏览器保留 `X-Frame-Options: DENY`，执行 `frame-ancestors` 的
  浏览器以这条指令为准。

### 跟上框架里的作品

**切换作品**会在框架内换成另一件作品。页面会告诉门户当前是哪一件，门户自己的标题和地址就能跟着变。每次加载作品
（包括浏览器后退和前进）都发一次 `shell_hello`，标题改了再发一次。消息只发给名单里正在嵌入它的那个源。

```js
const frame = document.querySelector('iframe');
addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow || event.origin !== 'https://artifacts.example.com') return;
  if (event.data?.openArtifacts !== 'shell_hello') return;
  const { id, title, type, artifact } = event.data; // artifact：作品在站点上的地址
  document.title = title;
  history.replaceState(history.state, '', '/boards/' + id); // 门户自己给它的地址
});
```

切换时浏览器历史里已经多了一步，所以用 `replaceState`。不要重设 iframe 的 `src`，否则作品会加载两次。
站点不接收门户发来的消息，发 `host_hello` 不起作用。

### 在门户中列出一个文件夹

如果集成方已经能以登录访客的身份调用作品库 API，可请求
`GET /api/open-artifacts.artifacts?folder=fld_0123456789`。把示例 ID 换成文件夹地址 `/f/<id>` 里的 ID。
返回的 `artifacts` 数组只包含访客在这个文件夹和各级子文件夹中能打开的作品。空文件夹返回空数组。
省略 `folder` 时仍返回常规列表。

文件夹不存在或无权访问都返回 404。ID 为空、格式错误、重复传入或与 `trashed=1` 同用时返回 400。
门户应提示错误，避免去掉筛选参数后重试。筛选只缩小本次返回的范围，既不授予权限，也不限制访客的其他请求。
嵌入白名单不会允许跨源读取 API。无法调用 API 的门户可以在新标签页打开 `/f/<id>?list`。

## 页面类作品

`page` 作品（Agent 写的自由 HTML 页面，带它声明的能力）在站点（Node 或 Cloudflare）上运行时，每个人多用一个主机名，仍在内容源的通配符下：

| | 例子 | 提供什么 |
| --- | --- | --- |
| 作品的内容主机 | `art-0mwr….oa-content.example.net/page/<页面令牌>/` | 内层外壳：页面外的那层框，以及所有写入都要经过的 API |
| 页面主机 | `art-0mwr…--k3vq…7x.oa-content.example.net` | 这个人看到的页面和它的文件，只读 |

- `--` 后面是 24 个字符，由站点签名密钥对作品、人和站点 epoch 算出。它不是页面令牌，也绝不会被当作页面令牌。只要这个人
  还有权限，它就不变，所以页面的源（以及浏览器为它存的东西）在刷新和重启后都还在；这个人失去权限，或者所有人被登出
  （新的 epoch）时，它就失效。
- **DNS** 不用改：内容源的通配符已经覆盖页面主机。
- **证书：页面类作品需要内容域名的通配符证书**（`*.oa-content.example.net`）。公开证书机构签发的每张证书都会写进证书透明度
  （Certificate Transparency）日志，任何人都能查。为某个页面主机单独签的证书会公开这个主机名，也就公开了有人在什么时候打开
  过这个页面。所以按需签发的询问端点（`/tls-ask`）默认拒绝页面主机，只对应用主机和内容主机回答可以。
  **`OA_PAGE_HOST_ON_DEMAND_TLS=true`** 让它对仍有权限的人的页面主机也回答可以；只在不在意这些日志的地方用（私有证书机构、
  测试站点）。启动输出里的 `tls-ask:` 一行会写明当前是哪种模式。
- **`OA_PAGE_NETWORK`**：`self`（默认），页面只能访问自己的源；`https`，还能访问任意 https 源，这时 `network.origins()`
  返回 `["https:"]`。
- **`OA_PAGE_CDN_ORIGINS`**：用逗号分隔的 https 源，页面可以从这些源加载脚本、样式表和字体，给从 CDN 导入库的页面用
  （`OA_PAGE_CDN_ORIGINS=https://cdn.jsdelivr.net,https://cdnjs.cloudflare.com`）。只放行加载：页面仍然不能对它们
  `fetch`、嵌入框架或提交表单，`network.origins()` 也不列出它们。只写源，不带路径、通配符，不能是 http。不设置（默认）时
  不额外放行。只作用于内置的 page 类型，已发布的类型仍按它清单里的列表。启动输出的 `pages:` 一行会列出它们。
- **只有一个域名**（`OA_CONTENT_SAME_SITE=true`）：站点不运行页面，发布页面会被拒绝，启动输出会写 `pages: off`。Cloudflare
  站点也运行页面（见 [Page 作品](hosting-cloudflare.zh-CN.md#page-作品)）。

每个角色在页面上能做什么、哪些内容和发布它的电脑同步：见 [站点上的 Page](types/page.zh-CN.md#在站点上)。

### 嵌入其他作品的页面

页面用 `embed` 在自己的某个元素里实时显示同一站点的另一件作品（见[站点上的 Page](types/page.zh-CN.md#在站点上)）。页面跑在
内容主机上，不能框住应用，所以由这件作品的 Shell 在页面上方、元素所在的位置画出被嵌入的作品：应用源上
`/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1` 的一个框。

- **应用只为嵌入框住自己。** 只有当 `/a/<id>` 显示的就是这件作品（200）并且地址带 `open_artifacts_embed=1` 时，回答才带
  `frame-ancestors 'self'`（Shell 在[门户](#在门户中嵌入作品)里时，后面再加上门户的源）。其他回答，包括普通的 `/a/<id>`，
  策略不变。应用源上没有用户写的内容，所以只有站点自己的 Shell 能框住它。作品的 Shell 页面可以框住应用（`frame-src`
  加上 `'self'`）。不需要配置。
- **按每个访问者自己的权限。** 站点以正在看页面的人的身份查找被嵌入的作品，那个框也是带着他的会话的一次普通访问：他打不开的
  作品被拒绝（`not_found`），元素显示它自己的文字。页面的分享链接不会连带分享它嵌入的作品：凭链接进来的访客只看得到自己打得开的那些（比如公开的作品）。
- **只读**（`editable: false`）用 `open_artifacts_card=read` 加载 Shell：page 作品的服务端会把这个框当作只能查看的访问者。
- **防点击劫持**：Shell 给这个框画上自己的页脚（类型、标题、**打开**），框至少 160 × 120 px，只有露出这么大、并且在原地
  停留半秒后才接受点击。页面不能在它上面画东西。页面的评论打开时，Shell 把它藏起来。
- 页面只知道嵌入是否在运行：拿不到被嵌入作品的标题，从框里也只收到那件作品的页面主动发出的内容。

## 调用模型的页面和编辑器

声明了 `sample` 的页面，以及编辑器里用模型的功能（Sheets 的 **Suggest tools**），在站点上（Node 或 Cloudflare）用的是**看的人自己
的 key**。站点自己没有 key，不用登录模型服务商，也不会列出 Agent 应用。

- 第一次调用会弹出和电脑上一样的授权对话框。看的人在那里添加模型来源，也可以在首页的**设置 → 模型**里添加：endpoint、API
  key 和要用的模型。key 存在这个浏览器里，按应用源和登录的账号分开（没登录的人记在 `anon` 下）。勾选**只在这个标签页用，不保存**，
  key 只留在标签页的内存里，刷新就没了。**忘掉**会把它删掉。退出登录会先从这个浏览器里删掉这个账号的 key，再通知站点；允许过什么、
  用量记录都还在。改一个已存的来源时，只有类型和 endpoint 的源都没变，key 才会保留；改了其中任何一个，都要重新填 key。
- 只有在看的人自己在站点上拥有的作品里，才能把页面允许给“所有 Page 作品”或“所有作品”。别人的作品里，对话框只提供“这个页面”，
  之前更宽的允许在那里也不算数。
- 浏览器从不跟随 endpoint 的重定向：被重定向的调用或连接测试以 `upstream_error` 失败，并请对方填最终地址。key 被拒时用固定的
  说明，key（或它的一段）从不出现在任何消息里。
- key 在浏览器里由站点自己的代码经手，任何让人填 key 的网页都是这样：看的人只应该在信任的站点上填，也可以勾**只在这个标签页用**、
  用设了额度上限的 key 来少担风险。表单里有这句提示。
- 浏览器自己调用 endpoint，从应用源上的 Shell 发出。key 不会到页面、内层 shell 或站点的服务器。所以**endpoint 必须允许来自
  站点应用源的调用（CORS）**。很多服务商的 API 不允许；常见做法是用一个允许的网关（比如 OpenAI 兼容的代理）。表单里的“测试
  连接”会说明浏览器连不上。https 站点上，endpoint 要是 https（或 `localhost`）；公网站点调用看的人自己网络里的地址，浏览器
  也可能拦下，除非 endpoint 允许。
- 允许、限额、AI 标记和它的用量面板和电脑上一样，按浏览器和账号分别记。
- **`OA_SAMPLE`**：`viewer-key`（默认）或 `off`。`off` 时首页的设置里没有模型，也不弹对话框；页面的调用以 `tools_unavailable`
  拒绝，编辑器也不提供用模型的功能。启动输出里的 `models:` 一行会写明。
- **`OA_SAMPLE_ENDPOINTS`**：看的人只能用这些 endpoint，用逗号分隔的源（`https://api.openai.com,https://gateway.example.com`）。
  不设就是任意 https endpoint。应用源的 `connect-src` 放行这个列表（或 `https:`）；页面自己的源从不放宽。
- 站点的服务器从不调用模型：类型在服务端的 `sample` 在站点上会被拒绝。
- 站点不提供连接器：页面的 `use("mcp")` 仍会拿到它的命名空间，但每次调用都以 `server_not_connected` 拒绝。连接器只在
  所有者自己的电脑上。

## 发布的类型

运行页面的 **Node** 站点也会保存人们发布给它的类型（`open-artifacts types publish`，见
[发布到网站](custom-types.zh-CN.md#发布到网站)），并运行用它们做的作品。

- **`OA_TYPES_PUBLISH`** 控制谁能发布类型包。可选 `admins`（默认，站点管理员）、`members`（任何有账号的人）
  或 `off`（谁都不行）。在支持页面的站点上，即使设为 `off`，已发布的类型也照常运行，成员仍能创建页面类作品。
  Node 启动时会在 `types:` 一行写明生效的设置和保存位置。[只有一个域名](#只有一个域名)时，这项设置始终为 `off`，
  Node 会输出 `pages: off`，省略 `types:` 一行。
- **保存在哪里**：`<OA_DATA_DIR>/types/<uid>/<version>/`，里面是发布时的包（`package.oatype`）和解开的文件（`files/`，
  普通的 `0644` 文件）；每个类型只留一个版本，新版本会替换旧版本的文件夹。类型目录（id、uid、版本、发布者、可见性、sha256）
  在站点数据库的 `types` 表里。备份时和数据文件夹的其他内容一起备份。
- **类型在站点上能做什么**：服务器上什么都不运行。保存任何东西之前，包会按 `types install` 的方式检查（一个文件夹、普通文件、
  没有 `..` 和链接、大小限制、字面量声明），而且只收页面能原样提供的类型：没有 `entry`、不是页面类型。它的页面在作品的
  页面主机上、在沙盒框架里运行，Content-Security-Policy 由清单的 `openArtifacts.network` 列表生成（`OA_PAGE_NETWORK` 不会
  放宽它）。站点不会像对页面作品那样替它打开指向别的网站的链接，访客会看到 “This link can't be opened here.”。站点上的
  agent 会被告知：类型里的文字出自它的发布者。
- **管理员需要知道的**：管理员可以为任何人的类型发布新版本，也可以取消发布。还有作品在用的类型取消发布时只会下架（作品照常
  打开）；没有作品再用时才会删除。一个 id 归第一个占用它的 `uid`；内置类型的 id 永远不会被占用。每次发布和取消发布都记入审计
  日志（`type.publish`、`type.unpublish`），改变谁能看到也会记入（`type.visibility`）；插件可以用 `type.publish` 守卫
  拒绝一次发布（见[插件](plugins.zh-CN.md)）。
- **类型页面**：每个类型在 `/t/<id>` 有一个页面，首页的设置里有 **类型**（见
  [网站上类型的页面](custom-types.zh-CN.md#网站上类型的页面)）。页面和背后的接口（`/api/open-artifacts.types`、`.type`、
  `.types.package`、`.types.update`、`.types.unpublish`）只把类型显示给能下载它的人，对其他人的回答和不存在的 id 一样。
  没登录的人只有在 `OA_PUBLIC_ACCESS=true` 时才能看到 `link` 类型。发布者或管理员可以在页面上改变谁能看到它或取消发布；
  让更多人看到需要 `OA_TYPES_PUBLISH` 此刻允许发布的人。电脑凭页面地址安装
  （`open-artifacts types install https://<站点>/t/<id>`）。
- **站点上的 agent**：站点的 MCP 在内置类型旁边列出这个人能列出的已发布类型，标明出自发布者（`third_party_notice`），
  并能用它们做作品；已下架的类型不能再做新作品，MCP 的工具都不能发布、修改或取消发布类型。
- Cloudflare 站点也保存发布的类型，存在 D1 里，每个包最多 16 MiB（见 [Cloudflare 上发布的类型](hosting-cloudflare.zh-CN.md#发布的类型)）。
  站点运行页面时，已发布的类型各有自己的页面，也会出现在设置和站点 MCP 里。下载时，包从 D1 以流的方式发出。

## 角色和分享

作品库和分享面板都会计入从各级文件夹继承的有效权限。面板把这部分和直接授权分开列出，隐藏当前用户无权查看的文件夹详情。普通作品地址和文件夹地址不会授予权限。邀请只对它指向的对象生效，文件夹邀请包括其中各层的内容。

所有者可以在「分享」的**设置**页（面板标题行的齿轮）中允许编辑者向助手发消息（**编辑者可以向 … 提需求**），也可以禁止查看者下载和导出（**查看者可以下载和导出**）。已打开的页面会跟随设置更新，断线重连后也会重新读取权限。评论者仍可评论和导出。在八种专用编辑器中，只有所有者和编辑者可以删除评论。在 Page 中，评论者可管理自己发起的讨论、删除自己的留言。查看者无法访问 Page 的讨论。

**带标注的评论。** 作品页面提供标注时，站点上能评论的人（所有者、编辑者和评论者）写评论时可以像在自己电脑上一样在作品上画，
Shell 的按钮显示「评论与标记」。评论发出时拍下的图片由站点和作品放在一起（`_comments/<消息 id>/marked.png` 和一张缩略图），
在线程和评论列表里显示，并和作品的其他文件一起同步到关联的电脑。查看者和没有登录的访客没有标注工具，站点也不接收他们的标注。
Agent 读到的带标注评论是什么样，见[连接电脑和 Agent](connecting-agents.zh-CN.md#带标注的评论)。

- 每个作品有一个**所有者**。所有者和站点管理员在站点的“分享”面板里决定谁能打开。所有者也可以在自己电脑上的“分享”面板里
  做这件事，经由关联到站点的那台电脑（`link.share`）：只限自己拥有的作品，受和站点上一样的限制、插件 guard 和审计日志约束，
  而且要在提供这项能力的站点上批准过那台电脑才行（批准页会写明这台电脑可以更改分享）。之前关联的电脑要重新连接才有这项权限。
  站点的 MCP 工具不能更改分享。
- 每个人有一个角色：**编辑者**、**评论者**或**查看者**。角色可以给一个邮箱、整个邮箱域名，或一个登录方提供的群组。
  用作品或文件夹的分享 API 时，在 `members` 里给 `group:` 加上完整的群组标识，例如
  `{"group:oidc:corp:design":"viewer"}` 或 `{"group:plugin:teams:design":"editor"}`。其他登录方的同名群组不会获得权限。
  管理分享的人也可以在分享面板选择自己所属的组。群组名称和登录方分开显示。组名可包含斜杠、冒号和中文，
  例如 `group:oidc:corp:/design` 和 `group:plugin:teams:role:设计`。
- **能点名分享给谁**（`OA_SHARE_PEOPLE`，默认 `email,domain,group`）：作品能按名字分享给哪几类人，用逗号分隔，取值
  `email`（一个人，按邮箱或按他在这个站点上的账号）、`domain`（邮箱已验证、属于某个域名的所有人）、`group`（登录方提供的群组）。
  在还没人验证某个地址时分享给它，这份分享就一直按地址算：谁验证了这个地址就得到这个角色，改这个成员改的也是这份分享（已经有人验证过的地址，会直接分享给他的账号）。
  留空或写 `none`：谁也不能点名，只能用链接和公开访问分享。账号来自公共登录方（Google、GitHub）的站点应该设
  `OA_SHARE_PEOPLE=email`，免得有人分享给“gmail.com 的所有人”。关掉的那类人不会出现在发现文档和 `link.hello` 里，每一种分享途径
  （站点的分享面板、关联电脑的 `link.share`）都会拒绝它，并给出一句用户看得到的话。之前已经做出的这类分享会保留，仍列出、
  可以移除，但在关掉期间不给任何人任何权限（重新打开后恢复作用），也不能改成别的角色。写了别的词是配置错误，错误会指明这个设置。
- 一般访问权限分三种：**受限**、**知道链接的任何人**（链接带一个角色；没有账号的人以具名访客身份加入）、**公开**（站点
  允许时，知道网址的人都能查看）。
- **访客**（`OA_GUESTS`，默认开启）：设 `OA_GUESTS=false` 后，链接只对登录了的人有效。没有登录的人打开链接
  会被带去登录，登录后回到这条链接；没有人能填个名字就加入。之前加入的访客不再有任何权限：他们仍列在分享面板里，标为不可用，
  可以移除，但不能再给角色。公开访问仍由 `OA_PUBLIC_ACCESS` 决定：两个都关掉时，站点上没有任何东西对没登录的人开放。
- **站点管理员**是 `OA_OWNERS` 里的邮箱，加上用 **owner key** 登录的人。owner key 是给运行站点的人用的一个秘密登录地址。
  `OA_OWNERS` 为空时，第一个创建的账号也是管理员。
- **谁可以注册**（`OA_SIGNUP`）：`invite`（默认：有作品分享给他的人）、`owners-only`、`domain:<域名>` 或 `open`。
- **文件夹**也能分享：每个人的作品库文件夹（首页上的文件夹，地址是 `/f/<id>`）在**分享**对话框里分享，和作品的一样：同样的角色（**查看者**、**评论者**、**编辑者**）、
  邮箱、域名和按角色的链接，共享文件夹里的东西都跟着它。文件夹的链接（`/s/<令牌>`）把已登录的人带到文件夹页面；`OA_GUESTS`
  开着时，没有会话的人填一个名字加入，成为这个文件夹的访客（每个文件夹一个 cookie），对里面所有东西有这条链接的角色，但没有自己的
  作品库；设了 `OA_GUESTS=false` 时，他要先登录。文件夹不能公开。文件夹可以有简介和主页：有主页时 `/f/<id>` 在阅读视图里打开它
  （`/f/<id>/<作品 id>`：和 `/a/` 一样的作品，旁边是服务器写出的文件夹目录树，不需要脚本），`/f/<id>?list` 打开列表。已连接的电脑
  可以通过 Link API（`link.folders`，需要 `share` 权限范围）把它作品库里的一个文件夹放到站点上。`OA_SHARE_PEOPLE` 对文件夹和对作品一样：关掉的那类人会被拒绝
  （"This site does not let folders be shared with …"），之前已经做出的这类文件夹分享仍列出，但不给任何权限，对文件夹本身和
  其中的任何东西都是。见[在站点上的文件夹](library.zh-CN.md#在站点上的文件夹)。
- **怎么登录**（`OA_AUTH`）：默认是 owner key，还可以用 OIDC、GitHub、Cloudflare Access 和[插件](plugins.zh-CN.md)。
  `OA_AUTH=[]` 关掉所有内置登录方式，owner key 也在内（这时不需要 `OA_OWNER_KEY`，它的路由也不存在）：人们只能通过插件的
  登录按钮（`auth.signIn`）登录，或由插件认出（`auth.authenticate`）。设了 `OA_AUTH=[]` 却没有一个运行中的插件做这两件事之一，
  站点就谁也进不去，所以它拒绝启动（在 Cloudflare 上每个请求都回答 "Open Artifacts is not configured: OA_AUTH: …"）。
- **只有一种登录方式时直接跳过去。** 站点恰好只有一种登录方式、并且它要把人送到别处（一个 OIDC 或 GitHub 提供方，或者一个插件的
  按钮）时，登录页直接跳到那里，登录完回到这人原本要去的地方。`/auth/sign-in?choose=1` 仍然显示登录页。登录失败时落在登录页上，
  写明原因并给一个“再试一次”按钮，不会再自动跳一轮。
- **按邮箱关联账号**（`OA_ACCOUNT_LINKING`）。默认（`email`）时，只有新身份和已有账号都验证过同一个邮箱，且账号未被禁用，
  站点才会关联两者。若只有新身份验证过该邮箱，站点先检查 `OA_SIGNUP`。允许注册时，站点会把邮箱移到独立的新账号，
  并记录 `user.email_moved`。原账号保留自己的登录方式、角色和作品。若已验证该邮箱的账号被禁用，站点会拒绝这次
  按邮箱登录的请求，也不会绑定新身份。
  如果登录服务可能把邮箱重新分配给其他人，可以设为 `off`。此时只按提供方和 subject 查找账号，同一个人用两种方式登录会得到两个账号。
  邮箱归最近一次验证它的人，仍按邮箱发出的分享、邀请和 `OA_OWNERS` 授予的管理员身份都跟着邮箱走。
  切换设置会保留已有的身份关联和已授予的管理员权限。

### 按群组推荐默认文件夹

把文件夹分享给登录群组，角色选**编辑者**。从地址中复制文件夹 ID，给站点设置 JSON 格式的
`OA_GROUP_FOLDERS`。下面的配置分别给两个组推荐文件夹。

```sh
OA_GROUP_FOLDERS='{"plugin:teams:design":"fld_0123456789","oidc:corp:/sales":"fld_9876543210"}'
```

键是登录时保存的群组标识，省去分享 API 成员 ID 开头的 `group:`。站点须允许群组分享，文件夹或其上级有对这个组的有效授权，
本人也有权向其中添加作品。映射本身不授予权限。只匹配一个文件夹时，**设置 → 默认文件夹**会预选它，匹配多个时由本人选择。
只有本人保存后才影响[新作品](library.zh-CN.md#在站点上的文件夹)。要停用，选择**作品库顶层**并保存。
修改映射不会影响已保存的设置或已有作品。

### 成员会话

站点管理员可以让普通成员在所有设备上退出登录。在站点首页打开**设置 → 成员会话**，输入完整邮箱地址或用户 ID。
核对姓名、邮箱（如有）和用户 ID 后再确认。管理员不能对自己或其他管理员执行这项操作。

站点会结束该账号的全部浏览器会话，撤销其 Link 和 MCP 令牌，并分别显示数量。账号仍然有效，符合登录条件的成员可以再次登录。
结束会话不会改变成员在已打开作品中的角色。

如果只从外部目录移除用户，`auth.signIn` 创建的会话仍可续期。参见[插件如何处理目录通知、新登录和已打开的页面](plugins.zh-CN.md#从外部目录移除用户)。

已登录的站点管理员也可以通过 API 完成这两步。

| 请求 | JSON 请求体 | 结果 |
| --- | --- | --- |
| `POST /api/open-artifacts.admin.users.lookup` | `{"user":"alex@example.com"}`，也可以在 `user` 中传入完整用户 ID | 精确匹配后返回 `{id, name, email, emailVerified}`。邮箱可以是 `null`。 |
| `POST /api/open-artifacts.admin.sessions.revoke` | `{"userId":"usr_…"}`，只接受核对过的用户 ID，不能用邮箱 | 返回 `{sessions, tokens}`，并写入 `user.sessions_ended` 审计记录。 |

## 客户端看到的你的站点

用户按地址把你的站点添加到 Open Artifacts。还没登录时，他们的电脑先到应用源上的 `GET /.well-known/open-artifacts` 问站点提供什么，分享面板按回答显示。主机根据自己的设置生成这份回答，不用手写：

| 回答里说的 | 来自 |
| --- | --- |
| 站点的名字 | `OA_SITE_NAME`（最多 80 个字符；默认：应用源的主机名，如 `artifacts.example.com`） |
| 站点的图片 | `OA_SITE_ICON`，一个 `https` 地址（默认：没有） |
| 用户在哪里管理自己分享的东西 | 站点的主页 |
| 提供实时作品，以及 Link API 在哪里 | `OA_APP_ORIGIN` |
| `restricted`、`link`，以及（没关闭时的）`public` | `OA_PUBLIC_ACCESS` |
| 链接只对登录了的人有效（`guests: false`） | `OA_GUESTS=false` |
| 链接能给的角色，到最高的那个为止 | `OA_LINK_MAX_ROLE` |
| 按邮箱、邮箱域名或登录群组分享（`people`） | `OA_SHARE_PEOPLE`（默认三者都有；一个都没有时不写 `people`，客户端理解为不能点名分享） |
| 作品库文件夹可以分享，以及每人最多有多少个（`folders`；文件夹链接需要登录时带 `sign_in: true`） | 始终开启；`sign_in` 来自 `OA_GUESTS=false` |

它不提快照：你托管的站点只提供实时作品。你自己的登录方式（`OA_AUTH`、插件）和谁可以注册（`OA_SIGNUP`）决定谁能用这个站点，它们不在这份文档里。

同样的名字和图片也用在站点自己的网页上，浏览器标签一看就是你的站点：

- **名字**（插件给的品牌名优先，其次是 `OA_SITE_NAME`）：首页以它为标题；登录、关联电脑、分享、出错这些页面和类型的页面，
  在自己的标题后面加上它（“登录 · Acme Artifacts”）。作品页仍用作品的标题，没有标题的作品显示站点的名字。Shell 顶栏只显示插件给的品牌。
  两个都没设时，每个页面保留自己的标题。
- **图片**（`OA_SITE_ICON`）：应用源上的每个页面都把它声明为标签页图标，`/favicon.ico` 重定向到它。没设时页面不声明图标，
  `/favicon.ico` 回 404。

两者都不改变作品自己在内容源上的页面。

文档是公开的，不需要登录。应用源回答它，内容主机从不回答。查看：

```sh
curl https://artifacts.example.com/.well-known/open-artifacts
```

两点要知道。在私有网络里用明文 `http` 的站点（`http://nas.lan:4900`）没有这份文档，因为客户端在那里只接受 `https`；它按旧办法被读成"有所有选项的 Open Artifacts 主机"。设置改了之后，已经认识这个站点的电脑要过一阵才会看到，不是马上。

想对不同账号说不同的话（只有付费套餐才有实时分享、给出升级页面），用插件的 [`capabilities` 钩子](plugins.zh-CN.md#已连接电脑的分享面板显示什么capabilities)；这份文档的完整参考是[站点发现](spec/site-discovery.zh-CN.md)。

## 站点不做的事

- **从不运行浏览器。** 作品的图片、PDF、视频都在某个人自己的电脑上生成：人在自己的浏览器里导出（文档的 PDF 走浏览器的
  打印对话框），连接了电脑的 Agent 在那台电脑上、用工作副本截图和导出。只用远程 MCP 的 Agent 拿到的不是图片，而是一个
  短期有效的只读页面地址。
- **从不运行连接器。** 数据仪表盘的实时查询在所有者的电脑上运行。所有者发布仪表盘、并确认数据一起发布后，所有者的电脑
  运行这些查询，把结果放到站点上，那边的页面显示“数据截至 <时间>，来自 <所有者> 的电脑”。见
  [连接你的电脑和 Agent](connecting-agents.zh-CN.md#仪表盘和它的数据)。
- 没有内网分享（由分享和链接代替），不会空闲退出，不能按服务器磁盘上的路径上传文件。

## 选哪一种站点

| | 内网 | 带域名的自有服务器 | Cloudflare |
| --- | --- | --- | --- |
| 指南 | [hosting-lan.zh-CN.md](hosting-lan.zh-CN.md) | [hosting-server.zh-CN.md](hosting-server.zh-CN.md) | [hosting-cloudflare.zh-CN.md](hosting-cloudflare.zh-CN.md) |
| 谁能访问 | 同一网络里的电脑 | 互联网上的任何人 | 互联网上的任何人 |
| 需要 | 一台常开的电脑（NAS、迷你主机、闲置的 Mac）；Node 22.18 或更高，或者 Docker | 一台有公网地址的服务器（VPS、EC2）和 Docker；两个你能管理的域名（或者一个，[更弱](#只有一个域名)）；80 和 443 端口 | 一个 Cloudflare 账号，上面有一个给作品用的 zone（域名）；部署用的电脑上装 Node 22.18 或更高 |
| 名字 | 不需要：`http://192.168.1.20:4900` 配 `nip.io`，或者内网通配 DNS（只用一个名字，`nas.lan` 和 `{id}.nas.lan`，[更弱](#只有一个域名)） | 一个应用主机名，加第二个可注册域名上的通配；或者都放在一个域名上，[更弱](#只有一个域名) | 应用用 `workers.dev` 地址，作品用你 zone 上的通配路由；或者应用用同一个 zone 上的 Custom Domain，[更弱](#只有一个域名) |
| HTTPS | 没有，走 http（仅限内网） | 有，Caddy 自动申请证书 | 有，用 Cloudflare 的 |
| 费用 | 电费 | 服务器和域名 | 实际可用的是 Workers Paid（每月最低 5 美元），超出部分按量计费 |
| 备份 | `deploy/backup.sh` | `deploy/backup.sh`，AWS 上每天自动 | 目录库用 D1 Time Travel；作品各自导出 zip |
| 做不到 | 网络外的人访问；加密传输 | 在一个域名上，没法把两个源隔得和两个域名时一样开 | `open-artifacts-host` 命令（`link-token` 由管理 API 代替）；超过 32 MiB 的上传；构建之后新加的类型 |
| 写指南时运行过 | 是，在一台电脑上用 `127-0-0-1.nip.io`（不是真实内网） | 不用 Docker 的站点，运行过；Docker、Caddy、AWS 没有 | 本地 `wrangler dev` 运行过；2026-11-22 做过一次真实部署 |

然后连接你的电脑和 Agent：[connecting-agents.zh-CN.md](connecting-agents.zh-CN.md)。

## 可能遇到的毛边

- 已发布作品在你电脑上的地址（本地的 `/a/<id>`），站点连得上时会跳到站点；连不上时，打开的是本地的工作副本，你的改动先
  存在电脑上，等站点恢复再发送。所以同一个地址在不同网络状况下会显示两个不同的页面。
- 在 Cloudflare 上，经过测试的布局是：作品用一个 zone，应用用 `workers.dev` 地址。应用主机名和作品放在同一个 zone，
  除非设置 `OA_CONTENT_SAME_SITE=true`，否则会被拒绝；这种布局只在 `wrangler dev` 下运行过，没有在真实 zone 上运行过。
- 站点上仪表盘的数字，取决于所有者电脑最后一次刷新的时间（默认每 6 小时一次，或者有人点了刷新）。
