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
| `host_hello` | `caps`（`sessions?`、`toolbar?`、`artifacts?`、`message?`、`switcher?`、`home?`、`browser?`）、`agentName?`、`harness?`、`protocol?`、`theme?`（`scheme`、`accent?`）、`destinations?`（`id`、`label`；最多 8 个）、`library?`（`harness?`、`workspace?`）、`sidebar?`（`true` 显示，`false` 收起）、`shown?`（你把视图收起来但仍让它保持加载时为 `false`）、`language?`（BCP 47 语言标签；不是语言标签的会被去掉） | 对 `shell_hello` 或 `home_hello` 的回答；主题变化（不带 `accent` 的主题会收回之前主题设的 accent）、你的侧栏打开或收起、你把视图收起来或重新显示、用户切换应用语言时再发一次 |
| `goto` | `hash` | 显示这个位置；Shell 用 `place` 回答。作品还在加载时发的会先存着，能跳过去时再执行（以最后一个为准；0.40.3 及更早的 Shell 会丢掉） |

`caps.sessions`：你能新建和打开会话。`caps.toolbar`：你画自己的工具栏，所以 Shell 隐藏它的关闭按钮。`caps.message`（只对首页，和 `artifacts` 一起用）：页面开在一个对话旁边，你会把消息放进这个对话；这时开始表单只提供**在这个对话里开始**，不列别的 agent。`caps.switcher`：你的应用自己列出和切换作品，所以 Shell 的标题菜单里没有“Switch artifact”（连同“All artifacts”）。`caps.home`：你的应用有可以回去的首页（它的作品库），所以 Shell 顶栏的标题左边多一个首页按钮，右边不再有关闭按钮；首页按钮发送 `close`，和关闭按钮一样（离开会丢失工作时先问人）。有 `caps.toolbar` 时它被忽略。`caps.browser`：你在电脑的浏览器里打开页面，你的视图自己不开标签页，所以标题菜单用“在浏览器中打开”（Open in browser）代替“在新标签页打开”（Open in new tab），选它发送 `open_browser`。`caps.artifacts`（仅首页）：点击作品发送 `open_artifact`，而不是跳转。`library`（仅首页）：只列出该 harness 的作品（按所属会话的 harness），或该目录的作品：所属会话在这个目录里工作，作品的文件夹在它之下，或者作品是为包含这个目录、或位于这个目录之内的项目创建的（所以放在用户 Open Artifacts 文件夹里的作品，仍然列在它的项目下）。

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

`place` 在 `shell_ready` 之后、位置每次变化时、以及作为对 `goto` 的回答发送。位置是各类型自己的片段：一页幻灯片（`#slide-…`）、文档里的一个标题、表格的一个工作表（`#page=…`）、白板上的一个元素（`#element=…`）、设计画布的一个页面、正在运行的一屏或预览（`#page=…`、`#play-…`、`#preview-…`），页面则是它当前显示的视图的 `#名字`（字母、数字和 `._~-`；不能是 `#comment-…`，也不能是 Shell 自己用的 `#sidebar`、`#settings`、`#customize`、`#upgrade`、`#downloads`）。`goto` 会打开页面里把这个 id 的元素藏起来的面板（收起的 `<details>`、没选中的标签页、页面自己的按钮切换的视图）。没有元素用这个 id 时，用名字里以 `-` 连接的词去找页面的一部分：导航里的按钮、标签页、标题或某一节（标题“Open orders”对应 `#open-orders`）；自己按片段画出视图的页面不受影响。`saved` 在 `host_hello` 之后、页面的保存状态或 `leaveLosesWork` 每次变化时发送；页面还没报告、或正在加载另一个页面时 `state` 是 `null`。`leaveLosesWork: true` 表示现在关闭会丢失工作：关闭视图前先问人。旧版 Shell 不发 `saved`。

还有一条消息由 harness kit 发出，不来自 Shell：`view_ended`（没有字段）。连接断开后，适配器重新连上时，kit 为那次连接打开、又没能认领回来的每个视图在 `on('shell')` 上发一条（见[视图票据](#视图票据)）。

Data 使用 `#<id>`，id 包含 1 到 128 个 ASCII 字母、数字或 `._~-` 中的字符。保留上述 Shell 片段和 `#comment-` 前缀。
`#view-inline` 和 `#view-pieces` 专供内嵌展示。外层 iframe 用卡片片段打开 Data 时，Shell 在编辑器地址中加上
`dashboard_view=part`。普通浏览器标签页和已经加载的完整编辑器用片段在看板中定位。

Design 接收 `#page=<id>` 和 `#page-<id>`（画布的一个页面）、`#artboard-<name>` 和 `#play-<name>`（一块画板，名字和编辑器
自己的链接一致）。显示画布时报告 `#page=<id>`，在 Prototype 视图里运行某一屏时报告 `#play-<name>`。外层 iframe 用
`#artboard-<name>` 或 `#play-<name>` 打开 Design 时，Shell 隐藏顶栏，并在编辑器地址中加上 `design_view=part`：编辑器只显示
这一块画板，只读。可交互画板会运行并报告 `#play-<name>`，跟着它的链接切到的那一屏；其他画板报告 `#artboard-<name>`。
在这里 `goto` 到另一块画板就切过去，`goto` 到页面或画布上没有的画板则不动，并再发一次当前位置。
`#preview-<name>` 要的是同一种视图，在不在外层 iframe 里都一样（Shell 在任何层级都隐藏顶栏并加上 `design_view=part`），
显示哪一块画板都报告 `#preview-<name>`。普通浏览器标签页和已经加载的完整编辑器用这些片段在画布中定位；在那里
`#preview-<name>` 和 `#play-<name>` 一样运行这块画板。

Motion 可接收 `#page-<id>`、`#version-<id>`、`#watch` 和 `#t2.5` 这样的时刻。页面和版本链接还能带观看模式或时刻，例如 `#version-vnight1-watch-t3`。页面链接会打开组里的一个版本。影片通过 `place` 报告当前版本和观看模式。链接里的时刻只用于本次定位。回到原版并显示编辑工具时，`hash` 为空字符串，宿主应清除旧位置。

`open_browser` 来自标题菜单里的“在浏览器中打开”（有 `caps.browser` 时才有）：在电脑的浏览器里打开 `url`。`url` 是 Shell 自己的地址，带上页面显示的位置（最后一次 `place`，没有就用地址自己的片段），去掉视图票据 `oa_view`。和 `open_external` 不同，未声明宿主也会收到它：它只带着你框入的地址，以及 `place` 本来就告诉你的位置。

`model_use` 和 `model_notice` 只在 Shell 顶栏隐藏时发送（`?toolbar=0`、内嵌视图；只声明 `caps.toolbar` 不会隐藏它），这时顶栏上的 AI 标记和它的提示显示不出来。页面的一次模型调用开始和结束时各发一条 `model_use`：`source` 是模型来源的名字，`running` 是正在进行的调用数，`calls` 和 `tokens` 是这个作品今天的调用数和 token 数（来源没报告 token 时 `tokens` 是 `null`），其中有估算的 token 数时 `approx: true`。页面没问就开始用模型时发 `model_notice`，因为它的类型的许可（`scope: 'type'`）或「以后都允许」（`'all'`）放行了它；顶栏本会用「管理」和「这个页面不允许」提示这件事。用你自己的方式显示它，要更改时把人带到 Shell 页面（它的「AI 模型」面板）。顶栏隐藏又没有已声明宿主时，Shell 改为在页面顶部显示这条提示。

## 首页 → 宿主

| 消息 | 字段 |
| --- | --- |
| `home_hello` | —（加载时发给 `*`） |
| `home_ready` | — |
| `open_artifact` | `url`、`id`、`title`、`type`、`message?`（只在有 `caps.message` 时，最多 8,000 个字符，`MAX_HOST_TEXT`：用户点了**在这个对话里开始**；显示作品，并以用户的名义把这段话放进对话） |
| `open_session`、`new_session` | 与 Shell 发的相同 |

## 作品页面 → Shell：初始视图与保存

使用 `@openartifactsai/runtime` 的编辑器可以同时申请多项能力。1.5 秒内一项答复都没收到时，编辑器会回退到本地提供方。页面线程上的长任务（同站点的 Shell 与页面共用这个线程）在这段等待里最多算 0.3 秒。
只要收到一条 `cap_grant`（包括拒绝），就能确认 Shell 在处理申请。每项 `use()` 从调用时起默认最多等 10 秒，等各自的答复。
某项被拒绝或超时后，本次页面加载期间再次申请该项仍会得到 `null`。

页面通过 `@openartifactsai/runtime` 的 `connectShell()` 连接调用 `report(...)`，发送 `ChromeReport`（chrome 协议 1）。这些报告在作品页面与 Shell 之间传递，与上面的宿主消息分开。

- `peers` 和 `following` 说明在场的人及当前跟随对象。`leading` 存在时，成员菜单可发送 `{cmd: "lead", on: true}` 邀请大家跟随，`false` 取消邀请。`{cmd: "follow", key}` 用成员键选择对象，用 `null` 停止。
- `shareNotice` 带有 `tone: "warning"`、`text` 和可选的 `action: {id, label}`。点击操作后，Shell 关闭分享面板并发送 `{cmd: "share_notice", action: id}`。只接受 `publish` 和 `sources`。页面重新检查权限和当前状态。
- `comments.annotate: true` 表示评论模式除了选位置，还提供标注工具（画笔、框、椭圆、箭头、线、编号步骤、文字）。Shell 这时把按钮叫作“Comment or mark”，并可能发送 `{cmd: "comments_mode", on: true, tool}`，`tool` 是 `pick`、`pen`、`rect`、`ellipse`、`arrow`、`line`、`step`、`text` 之一（`ANNOTATE_TOOLS`）；没有报告它的页面收不到 `tool`。

- `ready: false` 让 Shell 在初始视图上保留加载遮罩。在框架加载前发送，视图恢复后再发送 `ready: true`。省略 `ready` 也会显示页面。文档一旦显示，后续的 `false` 报告不能再次遮住它；即使页面始终没有就绪，Shell 也会在 `CHROME_READY_TIMEOUT_MS`（10 秒）后移除遮罩。
- `saved: 'saving'` 包括仍在等待防抖写入的编辑。Shell 只在持续 500 毫秒后显示“Saving…”。保存失败才使用 `saved: 'unsaved'`；没有保存状态可报告时省略 `saved`。
- `shellArtifactId()` 和 `ShellConnection.artifactId` 读取框架页面 URL 中稳定的 `open_artifacts_id`；不在 Shell 内或没有 id 时返回 `null`。用它作为页面记忆状态的键，避免使用每次刷新都会更换令牌的云端页面路径；它不是授权凭据。

## 页面里嵌入的作品（`open_artifacts_embed=1`）

在本机上，页面作品可以在自己的某个元素里显示另一件作品（`use('embed')`，见页面类型的 `capabilities.md`）。页面的运行时在元素的封闭 shadow root 里框住那件作品的 Shell：`/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1`（页面要求只读时加 `open_artifacts_card=read`，打开首页以外的页面时加 `path`，`open_artifacts_host=<id>` 是嵌入它的作品的 id，页面用 `embed.host()` 读到，最后带上那部分的片段或路由）。这个 Shell 和框住它的页面之间有四条自己的消息：

| 消息 | 方向 | 字段 | |
| --- | --- | --- | --- |
| `embed_input` | 页面 → Shell | `input`（不超过 256 KB 的 JSON，`MAX_EMBED_INPUT_BYTES`；或 `null`） | 每次 `shell_hello` 之后，以及输入改变时 |
| `embed_size` | Shell → 页面 | `height`（像素，最多 `MAX_EMBED_HEIGHT`，`null` 表示用嵌入自己的高度）。页面总是和给它的框一样高时，`null` 旁边带 `fills: true`。高度为数值时可附带 `tall`。`shape` 是内容的高宽比，须大于零。`across` 是左右留白之和，`room` 是可用高度，均以框宽为单位。三个字段都须是有限数，否则忽略整条提示。 | 被嵌页面报告时 |
| `embed_emit` | Shell → 页面 | `data`（不超过 64 KB 的 JSON，`MAX_EMBED_EMIT_BYTES`） | 被嵌页面发出时 |
| `embed_part` | Shell → 页面 | `found`（布尔） | 地址指的那部分不在时发 `false`，回来时发 `true` |

- 只有地址带 `open_artifacts_embed=1`、没有视图票据的 Shell 才收 `embed_input`，而且只收父窗口发来的。这条消息的源就是 `embed_size` 和 `embed_emit` 发往的源。收到 `embed_input` 之前，Shell 保留最近的高度和最先的 32 条消息。
- Shell 把 `embed_input` 转给自己的页面框（页面框每次载入后再发一次），并把页面的 `embed_size` 和 `embed_emit` 往上转。只有页面作品的内层 Shell 读 `embed_input`，并以 `embed.input()` 交给页面。
- 嵌入它的页面是未声明宿主：它用只带 `theme` 的 `host_hello` 回答 `shell_hello`，由类型做成的作品因此跟随页面的明暗（页面作品保持自己的配色）。适配器声明了源时，它会被拒绝，嵌入保持访问者的明暗。
- 嵌入中的 Shell 不给页面白板端口，它的页面也不能再嵌入（`nested`）。
- `embed_part` 由地址里带了某一部分（`#artboard-…`、`#play-…`、`#page-…`、`#slide-…`）的编辑器发出：设计、白板、动画和幻灯片；显示在嵌入或卡片里的页面也会发，说的是它的 `#name`。编辑器在内容载入后才判断；那部分连续缺了一秒、且没有人正在里面打字或拖动时才报缺失，一回来就发 `found: true`。页面框载入新文档视为已找到。嵌入它的页面保留框架但不显示，改为一行说明和 Open。本机画布上的实时卡片（`open_artifacts_card=read` 或 `edit`）从它框住的 Shell 收到同一条消息。
- 实时卡片的 Shell 还会向父窗口发 `embed_escape`（没有字段）：在页面里按了 Escape，而页面没有用它（不是在输入框里按的，没有被阻止，也没有关掉或改变任何东西）。白板收到后把键盘拿回到卡片上。嵌在页面里的页面，它的 Shell 不发这条。
- 实时卡片里的页面用不上的其他输入，白板也可以接过去，见[下文](#白板上的实时卡片)。
- 有 `open_artifacts_card=read` 时，页面作品的内层 Shell 给自己的请求加上 `card=read`：服务端把它当作只能查看的访问者，保存、数据写入和评论都会被拒绝。

### 白板上的实时卡片

白板、设计画布或幻灯片把作品显示成实时卡片（`open_artifacts_card`）时，会说明自己接收哪些输入；页面用不上的这类输入，由卡片的 Shell 交上去。校验函数：`cardTakesOf`、`cardKeyOf`、`cardGestureOf`。

| 消息 | 方向 | 字段 | |
| --- | --- | --- | --- |
| `card_ready` | Shell → 白板 | 无 | Shell 启动时；白板用 `card_takes` 回答 |
| `card_takes` | 白板 → Shell | `takes`：`keys`、`wheel`、`zoom`、`drag`，要的写 `true`，不要的不写 | 收到 `card_ready` 后，以及改变时 |
| `card_key` | Shell → 白板 | `key`：方向键、`PageUp`、`PageDown` 或 `' '` | 页面没有用这个键 |
| `card_gesture` | Shell → 白板 | `gesture`：`kind` 为 `wheel`（`x`、`y`、`dx`、`dy`）、`zoom`（`x`、`y`、`dy`）、`drag-start`（`x`、`y`、`screenX`、`screenY`）、`drag-move`、`drag-end` 或 `drag-cancel`（`screenX`、`screenY`） | 页面在那里没有可滚动、缩放或拖动的东西 |

- `x` 和 `y` 是在卡片宽高里的比例，0 到 1。拖动开始之后只给屏幕上的位置，因为卡片会跟着动。
- 下面几种情况算页面用了按键：在输入框里打字；焦点处的控件或可滚动的区域会响应它；监听函数阻止了它，或者改变了页面。指针下面还有东西能往那个方向滚动，滚轮就算页面用了。从控件、文字或可拖动、可编辑的内容上开始的拖动归页面。
- 白板只收卡片自己的窗口和源发来的消息；Shell 只收父窗口发来的 `card_takes`。

### 在站点上

在 Open Artifacts 站点上，页面框不住另一件作品的 Shell：页面的框架在内容域名上，而应用的 `/a/<id>` 只允许应用自己框住。所以由页面自己的 Shell 把被嵌的 Shell 画在页面上方、元素所在的位置，页面的内层 Shell 告诉它画在哪里。页面只拿到一个键（`{overlay: key}`），拿不到另一件作品的 id、标题或地址。校验函数：`embedOverlayOf`、`embedEventOf`、`embedRectOf`。

| 消息 | 方向 | 字段 | |
| --- | --- | --- | --- |
| `embed_frame` | 内层 Shell → Shell | `key`（`EMBED_KEY`）、`id`、`type`、`title`、`part`（`''` 或一个片段）、可选的 `path`、`editable`、`scheme`（`light` \| `dark`）、`input` | 页面显示一个嵌入时，以及它的明暗或输入改变时 |
| `embed_place` | 内层 Shell → Shell | `key`、`rect`（元素在内层 Shell 视口里的框，像素）、`clip`（其中露出来的部分，或 `null`）、`inert`（页面处于评论模式） | 其中任何一项改变时；页面框移动或改变大小时，每个键都再发一次 |
| `embed_drop` | 内层 Shell → Shell | `key`，或 `null` 表示全部 | 页面移除一个嵌入时；页面框载入另一个文档时发 `null` |
| `embed_event` | Shell → 内层 Shell | `key`、`event`：`hello`、`size`（`height`、`fills`）、`emit`（`data`）、`part`（`found`）、`refused`（`reason`）、`scroll`（`dx`、`dy`） | 键是页面持有的，就转给页面 |

- 只有站点的 Shell 画叠加框，而且只听自己内容框发来的消息。最多 `MAX_EMBEDS`（12）个，再多的拒绝（`too_many`；页面的运行时会让一个不在视口里的给它让位），嵌入自己所在的作品拒绝（`self`），自己就是嵌入时一概拒绝（`nested`），收不下的 `embed_frame` 也拒绝（`bad_call`）。
- 叠加框的地址由 Shell 自己拼：自己源上的 `/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1`，`editable` 为 false 时加 `open_artifacts_card=read`，再加 `path` 和写明嵌入方作品的 `open_artifacts_host`，`part` 作为片段。站点对这个请求回 `frame-ancestors 'self'`（以及门户），并像任何 `/a/<id>` 一样检查访问者的权限。
- 两个 Shell 同源，它们之间走本机那套消息：`shell_hello`、`embed_size`、`embed_emit`、`embed_part` 向上，`host_hello`（只带主题）和 `embed_input` 向下。被嵌的 Shell 只在父窗口与自己同源时打开这条通道，并发往 `location.origin`。外层 Shell 只收那个叠加框的窗口和源发来的消息。
- 叠加框有自己的页脚（类型、标题、Open）。只有露出的部分至少 160 × 120 像素、且 500 毫秒内没有移动时，它才接收指针；在此之前，上面有一层挡板吞掉点击。评论模式（`inert`）下，所有按压都穿过它落到页面上。内层 Shell 自己的界面盖在页面上时（评论模式、评论列表、卡片或输入框、问题卡片），它把每个位置都以 `clip: null` 发出，叠加框就不会挡住这些界面。
- 在叠加框上滚动滚轮或触摸滚动，会以 `scroll`（`dx`、`dy`）回到页面，页面的运行时把元素最近的可滚动祖先（或整个文档）滚动同样的距离。
- 用户的焦点到过的叠加框，收到 `embed_drop` 后还会留 5 秒，看不见也点不到，让最后输入的内容来得及保存。
- 框架核心用访问者自己的权限解析链接：访问者打不开的作品是 `not_found`，页面的分享链接不会把被嵌的作品也给访客（访客本来就打得开的除外）。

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
| `view.resume` 之后 Shell 可回来的时限 | 2 分钟 |
| Shell 连接前排队的命令 | 32 条 |
| 每个适配器连接的视图数 | 64 个 |
| `shell.event` 的顺序 | 与 Shell 说出的顺序一致：一次发一条，daemon 收下上一条后才发下一条 |

适配器连接结束时票据随之结束，除非 harness 把视图认领回来。连接断开或 daemon 重新启动时，视图里的 Shell 仍在屏幕上，会一直询问，直到可以回来。适配器重新连上后，用视图、它的 `embed_url` 和当初 `host.open` 给的会话（有的话）调用 `view.resume`。daemon 从票据本身就能判断，它是不是为这个作品和会话发给这个 harness 的；是的话，视图就接到新的连接上，里面的 Shell 会重新发 `shell_hello`，然后是 `shell_ready`、位置和 `saved`。票据来自 daemon 的另一个版本或另一个端口、没有 Shell 用过它、或作品已经不在时，回答 `not_found`。这样的视图就结束了：它说的话到不了适配器，`shell.command` 回答 `not_found`。用 `view.open` 打开一个新的。

harness kit 会自动认领它听到过消息的每个视图；其余的，以及 daemon 拒绝的，发 `view_ended`（`embedArtifact` 的 `onViewEnded`）。用 [stdio 桥](../integrating/non-node.zh-CN.md) 的程序在 `bridge.state` 变为 `connected` 后自己调用 `view.resume`。

## 服务重新启动之后

同一个版本的服务重新启动后，Shell 里页面的地址不变。一直开着的页面接着用：内置编辑器会把服务停着时做的修改补存上，什么都不用重新加载。（页面自己的脚本在这期间发出的调用已经失败，脚本当时就得到了通知。）

服务更新之后、类型的文件变了之后，或主目录的 `home-key.json` 不在了，地址会变。一直开着的 Shell 会发现这件事（daemon 的事件流重新打开，或页面的服务器说没有这个页面），并重新要一次地址：

- 没有未保存的内容：页面直接在新地址打开，Shell 不重新加载。全屏中的页面等退出全屏后再打开。
- 有没保存的修改：页面保持原样，顶部用一行字说明，并提供**重新加载**（文档用自己的横幅说明，重新加载后修改还在）。
- 服务换了版本：整个 Shell 重新加载；用票据打开的视图除外。

daemon 换了端口时，框架里的旧 Shell 没法自己恢复：`on('state')` 变为 `connected` 后，重新加载 `viewUrl(url)`。

## `embedArtifact(target, options)`

`target` 是一个 iframe（框架方式）或一个传输对象 `{ send(command), onEvent(listener) }`（用票据打开的视图，你的 iframe 显示它时也一样）。

| 选项 | |
| --- | --- |
| `url` | `viewUrl`（框架）或 `embed_url`（视图）；与 iframe 当前的 `src` 不同时设为它 |
| `agentName`、`harness`、`toolbar`、`switcher`、`home`、`theme`、`destinations`、`sidebar`、`shown`、`language` | `host_hello` 里说的内容；在 iframe 里，`language` 还会写到地址上（`lang`） |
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
| `onViewEnded({ artifact, place, unsaved })` | `view_ended`；只在用传输对象时，一次：该要一个新视图了。认领回来的视图不会触发它，而是再次 `ready`（`onReady`） |
| `onModelUse({ artifact, source, running, calls, tokens, approx })` | `model_use` 消息（顶栏隐藏、已声明宿主） |
| `onModelNotice({ artifact, source, scope })` | `model_notice` 消息（顶栏隐藏、已声明宿主） |
| `capture()`、`saveThumbnail(jpeg, artifact)` | 缩略图：就绪 2 秒后一次，之后位置变化时最多每分钟一次；守护进程留下第一张拍到作品内容的 |
| `onError(error)` | 某个回调或缩略图失败 |
| `window` | 监听的窗口 |

返回 `{ artifact, place, ready, saved, goto(hash), setTheme(theme), setSidebar(shown), setShown(shown), setLanguage(language), url(), destroy() }`。说的内容变了时，`setSidebar`、`setShown` 和 `setLanguage` 再发一次 `host_hello`。`url()` 是带最后位置、不带票据和应用语言的 Shell 地址。

## `embedLibrary(iframe, options)`

选项：`url`、`view`（`templates`：只显示“模板”，地址是 `?view=templates#templates`）、`template`（配合它：直接打开 `<slug>@<marketplace>`）、`harness`、`workspace`、`agentName`、`theme`、`language`、`onOpenArtifact(artifact)`（设置 `caps.artifacts`）、`onOpenSession({ session, harness })`、`onNewSession({ prompt, artifact })`、`onReady()`、`onError`、`window`。返回 `{ setTheme(theme), setLanguage(language), destroy() }`。

## `withLanguage(url, language)`

把地址上的 `lang` 设成这种语言（已有的会被换掉），用于自己加载地址的视图。地址无法解析，或给的不是语言标签时，原样返回。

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

给自己挂载 Shell 的 `App`、用类型服务器启动数据的页面（[做法](../integrating/embedding.zh-CN.md#在类型服务器自己的-shell-里编辑详情)），在 `packages/shell/src/shell/details-host.ts`。`setDetailsHost(host)` 告诉 Shell 页面怎么保存作品的详情；再调用一次就替换掉之前设的，`null` 去掉“设置”页上的详情。对背后有作品库的 Shell 不起作用。

| 字段 | |
| --- | --- |
| `thumbnail?` | 一开始显示的缩略图：`<img>` 能加载的地址，没有就是 `null` |
| `thumbnailPicked?` | 这张缩略图是在“编辑缩略图”里选的（会显示“用回原图”） |
| `rename?(title)` | 保存新标题（去掉首尾空白，1–200 个字符）。没有：标题旁没有“编辑”。文档的标题总是由它的页面改，页面没存上的改名也算保存失败 |
| `pickThumbnail?(picture)` | 保存选好的缩略图（1200×630 的 JPEG `data:` URL），或者用 `null` 回到页面自己的那张；返回 `{ thumbnail, thumbnailPicked }`，即现在显示的。没有：“设置”页上没有缩略图，标题菜单里也没有“编辑缩略图” |
| `viewPicture?({ width, height, hash? })` | 当前视图按这个尺寸（CSS 像素）和位置拍的 PNG：“截取当前画面”。没有：不提供 |

回调抛错或 reject 就是保存失败：页面会提示，并留着已经输入或选好的内容，给它的内容不会显示出来。除前两个字段外什么都没给时，分享面板没有“设置”页。

## 远程页面

`remotePolicyOf`、`remoteGate` 以及类型 `RemotePagePolicy`、`AllowRemote` 从 kit 的主入口导出，给自己把关远程页面的应用用（[远程类型](../integrating/remote-types.zh-CN.md#显示远程页面)）。
