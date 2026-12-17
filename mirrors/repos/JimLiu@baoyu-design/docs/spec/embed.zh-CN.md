# Embed 参考

[English](embed.md)

本页列出作品的 Shell（或首页）与显示它的应用之间的消息，以及 `@openartifactsai/harness-kit/embed` 的 API。类型在 `packages/protocol/src/shell.ts`（`HostToShell`、`ShellToHost`、`HomeToHost`）。要知道怎么用它们，读[在你的界面里显示页面](../integrating/embedding.zh-CN.md)。

## 通道

[展示站点作品的门户](../hosting.zh-CN.md#在门户中嵌入作品)不使用下面两种通道。框架在每次加载和标题改变时
向门户的源（不是 `*`）发送 `shell_hello`，其中 `artifact` 是作品在站点上的地址。此外不发别的消息，也不处理 `host_hello` 或 `goto`。

| 方式 | 消息怎么传递 |
| --- | --- |
| 框架 | 在你的页面和 Shell 的 iframe 之间用 `window.postMessage`。Shell 把 `shell_hello` 发给 `*`；之后的每条消息都只发给宿主的源。 |
| 顶层视图 | 经由 daemon。以 `?oa_view=<ticket>` 加载的 Shell 认领票据；它说的话以 `shell.event` 到达你的适配器；你用 `shell.command` 回答。源无法声明的宿主（`file://` 页面）可以在自己的 iframe 里加载带票据的地址：这个 Shell 同样经由 daemon 通信，不向父框架打招呼，也不听父框架的消息。 |

每条消息都是一个对象，用键 `openArtifacts` 给出它的名字。宿主协议版本：`1`（`HOST_PROTOCOL`）。文本字段截断到 8000 个字符（`MAX_HOST_TEXT`）。

改名前（0.22 及以前）这个键是 `openArtifact`。Shell、首页和 kit 发消息时两个键都带，收到只有 `openArtifact` 的消息也当作有 `openArtifacts` 来读，所以用旧版 kit 的宿主和新版 Shell（或反过来）仍能互相听懂。请写 `openArtifacts`；改名前的 Shell 也可能把作品写成 `open-artifact://artifact/<id>`。

## 宿主 → Shell

| 消息 | 字段 | |
| --- | --- | --- |
| `host_hello` | `caps`（`sessions?`、`toolbar?`、`artifacts?`、`switcher?`、`home?`、`browser?`）、`agentName?`、`harness?`、`protocol?`、`theme?`（`scheme`、`accent?`）、`destinations?`（`id`、`label`；最多 8 个）、`library?`（`harness?`、`workspace?`）、`sidebar?`（`true` 显示，`false` 收起） | 对 `shell_hello` 或 `home_hello` 的回答；主题变化（不带 `accent` 的主题会收回之前主题设的 accent）或你的侧栏打开、收起时再发一次 |
| `goto` | `hash` | 显示这个位置；Shell 用 `place` 回答 |

`caps.sessions`：你能新建和打开会话。`caps.toolbar`：你画自己的工具栏，所以 Shell 隐藏它的关闭按钮。`caps.switcher`：你的应用自己列出和切换作品，所以 Shell 的标题菜单里没有“Switch artifact”（连同“All artifacts”）。`caps.home`：你的应用有可以回去的首页（它的作品库），所以 Shell 顶栏的标题左边多一个首页按钮，右边不再有关闭按钮；首页按钮发送 `close`，和关闭按钮一样（离开会丢失工作时先问人）。有 `caps.toolbar` 时它被忽略。`caps.browser`：你在电脑的浏览器里打开页面，你的视图自己不开标签页，所以标题菜单用“在浏览器中打开”（Open in browser）代替“在新标签页打开”（Open in new tab），选它发送 `open_browser`。`caps.artifacts`（仅首页）：点击作品发送 `open_artifact`，而不是跳转。`library`（仅首页）：只列出该 harness 的作品（按所属会话的 harness），或该目录的作品：所属会话在这个目录里工作，作品的文件夹在它之下，或者作品是为包含这个目录、或位于这个目录之内的项目创建的（所以放在用户 Open Artifacts 文件夹里的作品，仍然列在它的项目下）。

## Shell → 宿主

| 消息 | 字段 | 仅限已声明宿主 |
| --- | --- | --- |
| `shell_hello` | `version`、`protocol`、`artifact`、`id`、`title`、`type` | |
| `shell_ready` | `artifact` | |
| `new_session` | `prompt`、`artifact` | 对未声明宿主 `prompt` 为空 |
| `open_session` | `session`（或 `null`）、`harness` | |
| `close` | — | |
| `place` | `artifact`、`hash` | |
| `comment_summon` | `text` | 对未声明宿主 `text` 为空 |
| `open_external` | `url`（只限 `http(s)`） | 是 |
| `open_browser` | `url`（只限 `http(s)`） | 否：设了 `caps.browser` 的宿主都会收到 |
| `sidebar` | `show`（`true` 或 `false`） | 否；只发给 `host_hello` 里带了 `sidebar` 的宿主 |
| `saved_file` | `path`（绝对路径） | 是 |
| `saved` | `state`（`saved`、`saving`、`unsaved`、`reconnecting`、`readonly` 或 `null`）、`leaveLosesWork` | |
| `model_use` | `artifact`、`source`、`running`、`calls`、`tokens`（或 `null`）、`approx` | 是 |
| `model_notice` | `artifact`、`source`、`scope`（`type` 或 `all`） | 是 |

`place` 在 `shell_ready` 之后、位置每次变化时、以及作为对 `goto` 的回答发送。位置是各类型自己的片段：一页幻灯片（`#slide-…`）、文档里的一个标题、表格的一个工作表（`#page=…`）、白板上的一个元素（`#element=…`），页面则是它当前显示的视图的 `#名字`（字母、数字和 `._~-`；不能是 `#comment-…`，也不能是 Shell 自己用的 `#sidebar`、`#settings`、`#customize`、`#upgrade`、`#downloads`）。`saved` 在 `host_hello` 之后、页面的保存状态或 `leaveLosesWork` 每次变化时发送；页面还没报告、或正在加载另一个页面时 `state` 是 `null`。`leaveLosesWork: true` 表示现在关闭会丢失工作：关闭视图前先问人。旧版 Shell 不发 `saved`。

Data 使用 `#<id>`，id 包含 1 到 128 个 ASCII 字母、数字或 `._~-` 中的字符。保留上述 Shell 片段和 `#comment-` 前缀。
`#view-inline` 和 `#view-pieces` 专供内嵌展示。外层 iframe 用卡片片段打开 Data 时，Shell 在编辑器地址中加上
`dashboard_view=part`。普通浏览器标签页和已经加载的完整编辑器用片段在看板中定位。

Motion 可接收 `#page-<id>`、`#version-<id>`、`#watch` 和 `#t2.5` 这样的时刻。页面和版本链接还能带观看模式或时刻，例如 `#version-vnight1-watch-t3`。页面链接会打开组里的一个版本。影片通过 `place` 报告当前版本和观看模式。链接里的时刻只用于本次定位。回到原版并显示编辑工具时，`hash` 为空字符串，宿主应清除旧位置。

`open_browser` 来自标题菜单里的“在浏览器中打开”（有 `caps.browser` 时才有）：在电脑的浏览器里打开 `url`。`url` 是 Shell 自己的地址，带上页面显示的位置（最后一次 `place`，没有就用地址自己的片段），去掉视图票据 `oa_view`。和 `open_external` 不同，未声明宿主也会收到它：它只带着你框入的地址，以及 `place` 本来就告诉你的位置。

`model_use` 和 `model_notice` 只在 Shell 顶栏隐藏时发送（`?toolbar=0`、内嵌视图；只声明 `caps.toolbar` 不会隐藏它），这时顶栏上的 AI 标记和它的提示显示不出来。页面的一次模型调用开始和结束时各发一条 `model_use`：`source` 是模型来源的名字，`running` 是正在进行的调用数，`calls` 和 `tokens` 是这个作品今天的调用数和 token 数（来源没报告 token 时 `tokens` 是 `null`），其中有估算的 token 数时 `approx: true`。页面没问就开始用模型时发 `model_notice`，因为它的类型的许可（`scope: 'type'`）或「以后都允许」（`'all'`）放行了它；顶栏本会用「管理」和「这个页面不允许」提示这件事。用你自己的方式显示它，要更改时把人带到 Shell 页面（它的「AI 模型」面板）。顶栏隐藏又没有已声明宿主时，Shell 改为在页面顶部显示这条提示。

## 首页 → 宿主

| 消息 | 字段 |
| --- | --- |
| `home_hello` | —（加载时发给 `*`） |
| `home_ready` | — |
| `open_artifact` | `url`、`id`、`title`、`type` |
| `open_session`、`new_session` | 与 Shell 发的相同 |

## 作品页面 → Shell：初始视图与保存

页面通过 `@openartifactsai/runtime` 的 `connectShell()` 连接调用 `report(...)`，发送 `ChromeReport`（chrome 协议 1）。这些报告在作品页面与 Shell 之间传递，与上面的宿主消息分开。

- `peers` 和 `following` 说明在场的人及当前跟随对象。`leading` 存在时，成员菜单可发送 `{cmd: "lead", on: true}` 邀请大家跟随，`false` 取消邀请。`{cmd: "follow", key}` 用成员键选择对象，用 `null` 停止。
- `shareNotice` 带有 `tone: "warning"`、`text` 和可选的 `action: {id, label}`。点击操作后，Shell 关闭分享面板并发送 `{cmd: "share_notice", action: id}`。只接受 `publish` 和 `sources`。页面重新检查权限和当前状态。
- `comments.annotate: true` 表示评论模式除了选位置，还提供标注工具（画笔、框、椭圆、箭头、线、编号步骤、文字）。Shell 这时把按钮叫作“Comment or mark”，并可能发送 `{cmd: "comments_mode", on: true, tool}`，`tool` 是 `pick`、`pen`、`rect`、`ellipse`、`arrow`、`line`、`step`、`text` 之一（`ANNOTATE_TOOLS`）；没有报告它的页面收不到 `tool`。

- `ready: false` 让 Shell 在初始视图上保留加载遮罩。在框架加载前发送，视图恢复后再发送 `ready: true`。省略 `ready` 也会显示页面。文档一旦显示，后续的 `false` 报告不能再次遮住它；即使页面始终没有就绪，Shell 也会在 `CHROME_READY_TIMEOUT_MS`（10 秒）后移除遮罩。
- `saved: 'saving'` 包括仍在等待防抖写入的编辑。Shell 只在持续 500 毫秒后显示“Saving…”。保存失败才使用 `saved: 'unsaved'`；没有保存状态可报告时省略 `saved`。
- `shellArtifactId()` 和 `ShellConnection.artifactId` 读取框架页面 URL 中稳定的 `open_artifacts_id`；不在 Shell 内或没有 id 时返回 `null`。用它作为页面记忆状态的键，避免使用每次刷新都会更换令牌的云端页面路径；它不是授权凭据。

## 谁是已声明宿主

Shell 读取 `GET /api/open-artifacts.embed`（`hosts`：已连接适配器在 `caps.open.origins` 里声明的源），并判断发送 `host_hello` 的源：

| 判定 | 条件 | 效果 |
| --- | --- | --- |
| declared（已声明） | 某个已连接适配器声明了这个源，或 Shell 运行在用票据打开的视图里（顶层或框架内） | 全部可用 |
| refused（拒绝） | 适配器声明了源，但不是这个 | `host_hello` 被忽略；这个源在读不到列表时建立的宿主会被去掉 |
| undeclared（未声明） | 没有适配器声明任何源，或还没有读到过列表 | `prompt` 和 `text` 为空；没有 `open_external`、`saved_file` 和目的地 |

每次 `host_hello` 都会重新读列表。读到过一次之后，再读失败就按上次读到的列表判断，所以 daemon 慢的时候换主题，已声明的宿主仍然是已声明。两个 hello 同时在等结果时，以后一个的结果为准。

## 视图票据

| 规则 | 值 |
| --- | --- |
| URL 参数 | `oa_view` |
| 使用 | 一次，由签发它的连接使用 |
| 未认领则过期 | 2 分钟 |
| 重新加载的 Shell 可回来的时限 | 30 秒 |
| Shell 连接前排队的命令 | 32 条 |
| 每个适配器连接的视图数 | 64 个 |
| `shell.event` 的顺序 | 与 Shell 说出的顺序一致：一次发一条，daemon 收下上一条后才发下一条 |

适配器连接结束时票据随之结束。

## `embedArtifact(target, options)`

`target` 是一个 iframe（框架方式）或一个传输对象 `{ send(command), onEvent(listener) }`（用票据打开的视图，你的 iframe 显示它时也一样）。

| 选项 | |
| --- | --- |
| `url` | `viewUrl`（框架）或 `embed_url`（视图）；与 iframe 当前的 `src` 不同时设为它 |
| `agentName`、`harness`、`toolbar`、`switcher`、`home`、`theme`、`destinations`、`sidebar` | `host_hello` 里说的内容 |
| `onReady(info)` | `info`：`artifact`、`id`、`title`、`type`、`version`、`protocol` |
| `onOpenSession({ session, harness, artifact })` | 设置 `caps.sessions` |
| `onNewSession({ prompt, artifact })` | 设置 `caps.sessions` |
| `onCommentSent({ text })` | |
| `onPlace({ artifact, hash })` | |
| `onClose()` | `close` 消息（有 `home` 时首页按钮发送它） |
| `onOpenExternal(url)` | 默认：`window.open` |
| `onOpenBrowser(url)` | 设置 `caps.browser`；`open_browser` 消息 |
| `onSidebar(show)` | `sidebar` 消息；只在设了 `sidebar` 时 |
| `onSavedFile(path)` | |
| `onSaved({ state, leaveLosesWork })` | `saved` 消息 |
| `onModelUse({ artifact, source, running, calls, tokens, approx })` | `model_use` 消息（顶栏隐藏、已声明宿主） |
| `onModelNotice({ artifact, source, scope })` | `model_notice` 消息（顶栏隐藏、已声明宿主） |
| `capture()`、`saveThumbnail(jpeg, artifact)` | 缩略图：就绪 2 秒后一次，之后位置变化时最多每分钟一次 |
| `onError(error)` | 某个回调或缩略图失败 |
| `window` | 监听的窗口 |

返回 `{ artifact, place, ready, saved, goto(hash), setTheme(theme), setSidebar(shown), url(), destroy() }`。侧栏状态变了时，`setSidebar` 再发一次 `host_hello`。`url()` 是带最后位置、不带票据的 Shell 地址。

## `embedLibrary(iframe, options)`

选项：`url`、`harness`、`workspace`、`agentName`、`theme`、`onOpenArtifact(artifact)`（设置 `caps.artifacts`）、`onOpenSession({ session, harness })`、`onNewSession({ prompt, artifact })`、`onReady()`、`onError`、`window`。返回 `{ setTheme(theme), destroy() }`。

## 快照视图

给自己挂载 Shell 的 `App`、向任何持有链接的人展示只读快照的页面（[做法](../integrating/embedding.zh-CN.md#给持有链接者看的只读快照)）。启动数据的部分在 `packages/protocol/src/library.ts`；操作的部分在 `packages/shell/src/shell/snapshot.ts`。

`ShellBoot.snapshot`（`ShellSnapshot`）：存在时，顶栏是快照视图，Shell 把启动数据当作 `typeServer: { role: 'viewer' }`。

| 字段 | |
| --- | --- |
| `brand?` | `{ label, href, logoUrl? }`：左边的首页链接，一个与顶栏按钮同样大小的图标（同一标签页打开）。没有 `logoUrl`：显示房子图标。`label` 是它的无障碍名称和悬停提示，不显示在旁边。`href` 和 `logoUrl` 必须是 `https:`/`http:` 地址或本源上的路径，`label` 1–120 个字符；否则不显示这个链接 |
| `updatedAt?` | ISO 8601：标题菜单的第一行“更新于 27 分钟前”（不是菜单项，不获得焦点），完整日期和时间作为提示；解析不了的时间不显示 |

`setSnapshotActions({ main?, menu? })` 设置顶栏在启动数据之外提供的内容；再调一次会把两者都换掉（正在运行的操作不再跟踪，按钮回到空闲）。不是快照视图时不起作用。

| 字段 | |
| --- | --- |
| `main?` | `{ label, icon, run({ progress }) }`，或 `null`：主操作。`run` 可以返回 promise；运行期间按钮处于忙碌状态（`aria-busy`，显示“处理中…”或最后一次 `progress(text)`），再按不起作用；结束后回到空闲，抛错或 reject 时进入失败状态（显示错误信息，没有则显示“没有成功，再试一次”），再按一次会重新运行 |
| `menu?` | 点标题打开的菜单里、更新时间那一行下面的行，按顺序：`{ label, icon?, href }`（一个 `<a>`，`target="_blank"`，`rel="noopener noreferrer nofollow"`；地址不安全的行会被去掉）、`{ label, icon?, run() }`，或 `{ separator: true }`（只保留在两行之间的）。既没有行也没有 `updatedAt` 时，标题是纯文本 |

顶栏从左到右：首页链接、标题、“只读”（淡色文字，窄屏上只留给读屏软件），右边是主操作。标题是带下拉箭头的按钮，在下方打开菜单，与标题左端对齐；Escape 关闭菜单并把焦点还给标题，方向键在各行之间移动。

供测试用的数据属性：`header[data-shell-snapshot]`、`a[data-shell-snapshot-brand]`、`[data-shell-title]`（标题按钮，没有菜单时是纯文本；它的文字就是标题）、`button[data-shell-snapshot-menu]`（同一个按钮）、`time[data-shell-snapshot-updated]`（在打开的菜单里）、`[data-shell-snapshot-readonly]`、`[data-shell-snapshot-main="idle|busy|failed"]`。

## 页面保存的详情

给自己挂载 Shell 的 `App`、用类型服务器启动数据的页面（[做法](../integrating/embedding.zh-CN.md#在类型服务器自己的-shell-里编辑详情)），在 `packages/shell/src/shell/details-host.ts`。`setDetailsHost(host)` 告诉 Shell 页面怎么保存作品的详情；再调用一次就替换掉之前设的，`null` 去掉详情卡。对背后有作品库的 Shell 不起作用。

| 字段 | |
| --- | --- |
| `thumbnail?` | 一开始显示的缩略图：`<img>` 能加载的地址，没有就是 `null` |
| `thumbnailPicked?` | 这张缩略图是在编辑详情里选的（会显示“使用原图”） |
| `rename?(title)` | 保存新标题（去掉首尾空白，1–200 个字符）。没有：编辑详情里没有标题。文档的标题总是由它的页面改，页面没存上的改名也算保存失败 |
| `pickThumbnail?(picture)` | 保存选好的缩略图（1200×630 的 JPEG `data:` URL），或者用 `null` 回到页面自己的那张；返回 `{ thumbnail, thumbnailPicked }`，即现在显示的。没有：编辑详情里没有缩略图，标题菜单里也没有“编辑缩略图” |
| `viewPicture?({ width, height, hash? })` | 当前视图按这个尺寸（CSS 像素）和位置拍的 PNG：“使用当前视图”。没有：不提供 |

回调抛错或 reject 就是保存失败：编辑详情会提示并保持打开，给它的内容不会显示出来。除前两个字段外什么都没给时，没有详情卡。

## 远程页面

`remotePolicyOf`、`remoteGate` 以及类型 `RemotePagePolicy`、`AllowRemote` 从 kit 的主入口导出，给自己把关远程页面的应用用（[远程类型](../integrating/remote-types.zh-CN.md#显示远程页面)）。
