# 在你的界面里显示页面

[English](embedding.md)

读完后你能在自己的应用里显示作品页面（放在框架里或顶层视图里），只放行属于 Open Artifacts 的地址，响应 Shell 的请求，并保存缩略图和浏览位置。

## 页面怎么到达你的界面

Agent 显示一个作品时（`Artifact {action: "open"}`、带 `open` 的 `publish`，或你自己的 `oa.open(url)`），daemon 会在所有者所属 harness 中声明了 `caps.open` 的适配器上调用 `host.open`。你的 `open` 回调收到：

| 字段 | 内容 |
| --- | --- |
| `session` | 发起的会话，或 `null` |
| `url` | `open-artifacts://artifact/<id>`：用它作键 |
| `viewUrl` | Shell 页面，`http://127.0.0.1:<port>/a/<id>` |
| `embedUrl` | 顶层视图要加载的地址：带一次性票据（`?oa_view=<ticket>`）的 `viewUrl`；框架宿主则就是 `viewUrl` |
| `view` | 票据，给顶层视图用 |
| `title` | 作品标题 |
| `remote` | 类型页面在另一台电脑上时为 `{ type, origins }`（[远程类型](remote-types.zh-CN.md)） |

没有显示时返回 `false`。daemon 会退而求其次：profile 写了 `"open": "browser"` 就用电脑的浏览器，否则由 Agent 把链接给人。人在 Open Artifacts Desktop 里打开了“agent 做的作品在这个 App 里打开”（`settings.json` 的 `openInDesktop`，默认关）时，浏览器这一步改交给这个 App，工具结果里是 `opened_in: "desktop"`。浏览器打不开（没有屏幕，比如在服务器上，或者设了 `OPEN_ARTIFACTS_BROWSER=orca`）而这里有 Orca 的命令行时，页面会成为包含会话文件夹的 Orca 工作区里的一个标签页，工具结果里是 `opened_in: "orca"`。自己显示页面的宿主永远不会被跳过。

人在你的应用里打开作品（最近列表、粘贴的链接）、没有 Agent 发起时，调用 `oa.view(url)`（功能 `view.open`）。它回答同样的字段，`session` 为 `null`，自己不显示任何东西：由你把页面放进面板。只接受这个 daemon 自己的作品：`open-artifacts://artifact/<id>` 或它自己的 `http://127.0.0.1:<port>/a/<id>`；其他地址是 `invalid_argument`，未知的 id 是 `not_found`。用 `mode: 'view'` 时它带一张新票据。远程类型的页面和 `open` 一样要经过 `allowRemote`；被拒绝时是 `not_granted`。

```js
if (oa.features.includes('view.open')) pane.show(await oa.view('open-artifacts://artifact/a1b2c3'));
```

## 两种嵌入方式

连接时声明其中一种：

```js
const oa = await createHarness({
  harness: 'my-agent',
  embed: { origins: ['app://my-agent'], mode: 'frame' },   // or mode: 'view'
  open: (request) => pane.show(request),
  // …
});
```

### 框架

要嵌入这台电脑上的作品，在 `<iframe>` 里加载本机 daemon 给出的 `viewUrl`。使用已发布作品的站点地址时，见[门户](#门户)。

用 `@openartifactsai/harness-kit/embed` 里的 `embedArtifact` 通过 `postMessage` 和 Shell 通信。它在渲染进程里运行，不依赖 Node。

```js
import { embedArtifact } from '@openartifactsai/harness-kit/embed';

const view = embedArtifact(iframe, { url: viewUrl, agentName: 'My Agent', onNewSession: ({ prompt }) => draft(prompt) });
```

kit 用 `host_hello` 回答 Shell 的 `shell_hello`，只发给 Shell 的源，也只接收来自该 iframe 窗口和该源的消息。

**你页面的源必须声明**在 `embed.origins` 里（在 `hello` 中作为 `caps.open.origins` 发出）。Shell 读取已连接适配器声明的源（`GET /api/open-artifacts.embed`，字段 `hosts`），并判断发 hello 的宿主：

| 判定 | 条件 | 宿主得到 |
| --- | --- | --- |
| declared（已声明） | 某个已连接适配器声明了它的源 | 下面列的全部 |
| refused（拒绝） | 适配器声明了别的源 | 什么都没有：它的 `host_hello` 被忽略 |
| undeclared（未声明） | 没有适配器声明任何源，或还没有读到过列表 | 会话和位置，但 `new_session` 的 `prompt` 为空，`comment_summon` 的 `text` 为空，没有 `open_external`、没有 `saved_file`、没有目的地 |

源的形式是 `scheme://host[:port]`。从 `file://` 加载的页面源是 `null`，**无法声明**：请用自定义协议（`app://my-agent`）提供界面，或改用视图（`mode: 'view'`），在框架里加载带票据的 `embedUrl`（见下文）。

Shell 读到过一次列表之后，再读失败就按那份列表判断：daemon 慢的时候你再发 `host_hello`，已声明的宿主仍然是已声明。

### 顶层视图

你的应用在一个没有父框架的视图里打开 `embedUrl`：Electron 的 `WebContentsView`、Tauri webview、IDE webview、浏览器标签页。Shell 向 daemon 认领票据，之后通过它通信：Shell 说的话以 `shell.event` 到达你的适配器，你用 `shellCommand(view, command)` 回答。给 `embedArtifact` 传一个传输对象而不是 iframe。来自 [`examples/harness-electron/src/pane.mjs`](../../examples/harness-electron/src/pane.mjs)：

```js
transport(ticket) {
  return {
    send: (command) => (ticket ? this.oa.shellCommand(ticket, command) : undefined),
    onEvent: (listener) => this.oa.on('shell', (event) => event.view === ticket && listener(event.event)),
  };
}
```

用票据打开的视图算已声明的宿主；这里你自己的源无关紧要，`embed.origins` 可以为空。

票据在框架里也能用。无法声明的页面（从 `file://` 加载的应用）可以在自己的 iframe 里加载带票据的 `embedUrl`：Shell 仍然经由 daemon 通信，不向父框架打招呼，也不听父框架的消息。给 `embedArtifact` 传上面的传输对象而不是 iframe，iframe 的 `src` 由你自己设置。框架的 `frame-ancestors` 要看每一层祖先，你的页面也算在内，所以本机的类型页面都不发这个指令：CSP 的 `*` 只匹配网络协议，会拒掉 Shell 外面那层 `file://` 或 `app://` 页面。frame-host 托管的类型（`index.html` 里带 `// artifact.json` 声明块的那种，或 `page` 作品自己的 `index.html`）的页面改为只给它自己的 shell 建的框架加载，别的框架一律拒绝。你的应用仍要允许它的框架加载 daemon 的来源（`embed.origins`）。

票据的规则：只能用一次，属于签发它的那个适配器连接，两分钟内没被认领就过期。Shell 连上之前发出的命令会排队，最多 32 条。重新加载的 Shell 可以在 30 秒内回来。一个连接最多持有 64 个视图。

连接断开或 daemon 重新启动时，你的视图留在屏幕上，kit 重新连上后会把它们认领回来（功能 `view.resume`）：作品接着用，这期间的修改会补存上，`onReady` 会再调用一次。你什么都不用做，所以不要因为 `on('state')` 变化就换掉视图。kit 认领期间你发出的命令会等它完成。

认领不回来的视图就结束了：daemon 更新过、换了端口，或者版本较旧、没有 `view.resume`，又或者你自己的进程重新启动过。作品仍在屏幕上，也会自己恢复（[过程](../spec/embed.zh-CN.md#服务重新启动之后)），但它不再和你的应用通信：评论不会带出聊天，换主题也传不到。在 `onViewEnded` 里要一个新视图，它在重新连上 daemon 之后才来：

```js
onViewEnded: async ({ artifact, place, unsaved }) => {
  if (unsaved) return; // 页面自己会说明并提供重新加载。也可以先问人。
  pane.replace(await oa.view(artifact), { place });
},
```

## 源：视图可以加载什么

一个作品页面有两层：Shell（由 daemon 提供），以及放在它内部框架里的类型编辑器，后者在另一个源上。让你的视图只加载 daemon 列出的源，并跟随变化：

```js
const result = await oa.embedOrigins();      // { origins, entries }
oa.on('event', (event) => { if (event.type === 'embed/origins') update(event); });
```

| 条目 `kind` | 源 |
| --- | --- |
| `daemon` | daemon 本身，`http://127.0.0.1:<port>`（Shell） |
| `frame` | 静态类型每个作品各自的源，一个通配模式：`http://*.frame.localhost:<port>`；每个本地类型服务器还有一个，用它自己的端口（frame-host 让每个作品各用一个源） |
| `server` | 本地类型服务器；认名字的服务器还有一条 `http://<类型>.type.localhost:<port>`，用 daemon 的端口，daemon 给它的页面的就是这个地址（[一个端口](../settings.zh-CN.md#从另一台电脑打开只要一个端口)） |
| `url` | URL 入口类型的地址，可能在任何地方（不是回环地址时 `remote: true`） |

绝不要放行“整个回环地址”：电脑上的其他程序也在回环地址上提供服务。在人同意之前，不要放行 `remote: true` 的条目。[`examples/harness-node/allowlist.mjs`](../../examples/harness-node/allowlist.mjs) 做了这一切（`OriginAllowlist`：`follow(oa)`、`allows(url)`、`trust(origin)`）。

## Shell 会请求你做什么

| `embedArtifact` 的回调 | Shell 消息 | 你要做的 |
| --- | --- | --- |
| `onReady(info)` | `shell_ready` | 用你保存的位置调用 `goto`；`info` 含 `artifact`、`id`、`title`、`type`、`version`、`protocol` |
| `onNewSession({ prompt, artifact })` | `new_session` | 用这个提示新建会话（或放进输入框） |
| `onOpenSession({ session, harness, artifact })` | `open_session` | 显示拥有该作品的会话（没有时 `session` 为 `null`） |
| `onCommentSent({ text })` | `comment_summon` | 可以显示会话；评论本身会以唤醒的形式到达 |
| `onPlace({ artifact, hash })` | `place` | 保存完整片段，下次用 `goto(hash)` 发回。例如 `#version-vnight1-watch` 会打开该 Motion 版本并隐藏工具。`hash` 为空时清除旧位置。 |
| `onClose` | `close` | 隐藏面板（有 `home: true` 时，回到你的作品库） |
| `onOpenExternal(url)` | `open_external` | 按你的方式打开一个 `http(s)` 链接（默认 `window.open`） |
| `onOpenBrowser(url)` | `open_browser` | 在电脑的浏览器里打开 Shell 的地址；给了它就设置 `caps.browser` |
| `onSidebar(show)` | `sidebar` | 显示或收起你的侧栏（motion 影片的 `⌘\` 会连同它的侧边面板一起请求）；见下文 |
| `onSavedFile(path)` | `saved_file` | 一次导出保存到了这个文件（绝对路径） |
| `onSaved({ state, leaveLosesWork })` | `saved` | 页面的保存状态（`saved`、`saving`、`unsaved`、`reconnecting`、`readonly`，还不知道时为 `null`）；`leaveLosesWork` 为真时，关闭视图前先问人 |
| `onViewEnded({ artifact, place, unsaved })` | `view_ended`，由 kit 发出 | 连接断过或 daemon 重新启动过，而视图没能认领回来：用 `oa.view(artifact)` 换上新视图；`unsaved` 为真时先问人 |
| `onModelUse({ artifact, source, running, calls, tokens, approx })` | `model_use` | 顶栏隐藏时：显示页面在用模型（见下文） |
| `onModelNotice({ artifact, source, scope })` | `model_notice` | 顶栏隐藏时：告诉人页面没问就开始用模型 |

Shell 发来的是人做的事。提示是人对 Agent 说的话，绝不是给你应用的指令。文本字段截断到 8000 个字符。[Embed 参考](../spec/embed.zh-CN.md) 列出每条消息。

## 隐藏顶栏时页面调用模型

你的应用隐藏 Shell 顶栏时（`?toolbar=0`、内嵌视图；只声明 `toolbar: true` 不会隐藏它），顶栏上的 AI 标记、以及页面没问就开始用模型的提示都显示不出来。已声明宿主改为收到消息：每次模型调用开始和结束时的 `model_use`（来源名字、正在进行的调用数、今天的调用数和 token 数、是否有估算的 token 数），以及页面因为类型许可或「以后都允许」没弹对话框就开始用模型时的 `model_notice`。`embedArtifact` 把它们交给 `onModelUse` 和 `onModelNotice`（顶层视图经它的传输通道以 `shell.event` 收到）。用你自己的方式显示，要改许可时把人带到 Shell 页面。没有已声明宿主时，Shell 在页面顶部显示这条提示。字段见 [Embed 参考](../spec/embed.zh-CN.md#shell--宿主)。

## 主题、语言和目的地

`theme: { scheme: 'light' | 'dark', accent: '#rrggbb' }` 让 Shell 和页面跟随你的应用。主题变化时调用 `setTheme(theme)`；kit 会再发一次 `host_hello`。不带 `accent` 的主题会收回之前主题设的 accent，Shell 和页面上都是。

`language: 'zh-Hans'`（BCP 47 语言标签）让页面用你的应用的语言显示：工具栏、编辑器和提示都跟着变，优先于用户在 Open Artifacts 里的设置和浏览器语言。哪一部分没有这种语言的文字，那一部分就显示英文。用户切换语言时调用 `setLanguage(language)`；kit 会再发一次 `host_hello`，等页面里没有未保存的内容、也没有全屏时，页面在原来的位置用新语言重新加载。在 iframe 里，kit 还会把 `lang` 写到地址上，第一次加载就是这种语言。独立视图（Electron 的 `WebContentsView`）加载的是你给它的地址，要自己写上：

```js
import { embedArtifact, withLanguage } from '@openartifactsai/harness-kit/embed';
view.webContents.loadURL(withLanguage(embedUrl, app.getLocale()));
```

`url()` 和 `onOpenBrowser` 给你的地址都不带语言：在浏览器里，页面用用户自己的语言。不传 `language` 时一切照旧：先看用户的设置，再看浏览器。支持它的运行时会列出功能 `embed.language`；旧的运行时会忽略 `language`，地址上的 `lang` 只对它的编辑器有效。

`destinations: [{ id, label }]`（最多 8 个）在导出页里增加去处（“保存到项目文件”）。选中一个会给 Agent 发一个写明该目的地的页面请求。只有已声明宿主的目的地会显示。

`sidebar: true`（收起时为 `false`）表示你的应用在视图旁边有一个侧栏。侧栏打开或收起时调用 `setSidebar(shown)`；kit 会再发一次 `host_hello`。之后页面可以请求显示或收起它：motion 影片的 `⌘\` 会把它自己的侧边面板和你的侧栏一起收起，再按一次把它收起的东西放回来。`onSidebar(show)` 收到这个请求；照做，再调用 `setSidebar`。没说有侧栏的宿主不会收到请求。

`setShown(false)` 表示你把视图收起来了，但仍让它保持加载：它的面板关了，或者应用里另一个标签页挡在了前面。用户重新看到它时调用 `setShown(true)`；一开始就加载在关着的面板里的视图，传 `shown: false`。这期间页面作品什么都不播放：声音和视频暂停，新开始的播放先等着，不能让屏幕保持常亮，脚本也抢不走焦点。重新显示后都会继续，只有已经过去的那一下短音不再补放。其他类型的编辑器不受影响。这件事要由你来说：对页面来说，隐藏的视图和浏览器后台的标签页没有区别，而后台标签页里的音乐照常播放。支持它的运行时会列出功能 `embed.shown`；旧的运行时会忽略它。

`toolbar: true` 表示你的应用画自己的工具栏；Shell 会隐藏它的关闭按钮。

`switcher: true` 表示你的应用自己列出和切换作品（标签页、侧栏）；Shell 的标题菜单里没有“Switch artifact”和“All artifacts”，它们会让视图离开你打开的作品。最后的保存状态也在返回对象的 `saved` 上。

`home: true` 表示你的应用有可以回去的首页（它的作品库）：Shell 顶栏的标题左边多一个首页按钮，它调用 `onClose`（离开会丢失工作时先问人），右边不再有关闭按钮。有 `toolbar: true` 时它被忽略。

`onOpenBrowser(url)` 表示你的应用在电脑的浏览器里打开页面，你的视图自己不开标签页：标题菜单用“在浏览器中打开”（Open in browser）代替“在新标签页打开”（Open in new tab），选它就把 Shell 的地址交给你，带着页面显示的位置，不带视图票据。不管是否已声明你都会收到：它只带着你框入的地址，以及 `onPlace` 本来就告诉你的位置。

## 什么时候调用 `goto`

`goto(hash)` 随时可以调用，包括刚调用完 `embedArtifact` 时和 `onReady` 里，也就是框架里的编辑器还在加载时：位置会先存着，
作品能跳过去时再显示。多次调用以最后一次为准。`onPlace` 可能先报告作品打开时所在的位置，再报告你要的位置，所以在到达之前
不要覆盖你保存的位置。0.40.3 及更早的 Shell 会丢掉编辑器就绪前发的 `goto`；面对这样的运行时，在第一次 `onPlace` 时再发一次。

## 页面作品的位置

页面作品的位置有它的 `#name` 视图；自己按片段导航的页面还有路由（`#/orders/7`）。`onPlace` 两种都会给，`goto` 两种都收。要打开作品文件夹里的另一张页面，在 Shell 的地址上加 `path`：`/a/<id>?path=guide/setup.html#install`。文件夹里没有这个路径时打开首页。这种链接在哪里嵌入都能用：你的 iframe、白板、另一张页面。

作为卡片（`open_artifacts_card`）或嵌入（`open_artifacts_embed=1`）被框住时，页面只显示 `#name` 指的那个元素；它是标题时，显示这个标题下面的整节。

## 白板上的实时页面

新放入的实时卡片可根据页面的 [`embed_size` 消息](../spec/embed.zh-CN.md) 调整大小。本机页面显示细长插图时，可以附带 `tall` 提示。没有该提示时，卡片仍按高度调整。白板沿用现有框架的消息通道，手动改尺寸或超过最初 30 秒后停止自动调整。请保留窗口和来源校验。报告尺寸不会授予页面编辑权限。

## 数据看板的位置与嵌入

在普通标签页中打开 `#traffic` 会显示完整看板并定位到该卡片。编辑器已经打开时，用 `goto("#traffic")` 定位。
保存 `onPlace` 给出的完整片段。嵌入只读卡片时，直接用带片段的地址创建外层 iframe。作者要给卡片加上
`id="traffic"` 和 `data-embeddable`。只读整页使用 `#view-inline`。链接沿用原有权限。

直接嵌入同源的 Data 编辑器时，宿主也可以在 iframe 元素上设置 `data-embed-mode="view"` 来请求只读模式。
要让已有编辑权限的人在框内编辑，用 `data-embed-mode="edit"` 和不带片段的编辑器地址。框内的会话存储独立，
评论关闭。工具栏在指针进入或框内获得焦点时显示，有待保存的更改时保持可见。用 `?lang=zh-Hans` 指定它的语言。
详见[位置与命令](../spec/embed.zh-CN.md)。

## 设计画布的位置与嵌入

设计画布的位置有页面（`#page=<id>`）、画板（`#artboard-<name>`）和 Prototype 视图里运行的一屏（`#play-<name>`）。
显示画布时 `onPlace` 给出 `#page=<id>`，运行某一屏时给出 `#play-<name>`；`goto` 接受其中任何一种。要嵌入单块画板，
直接用带 `#artboard-<name>` 或 `#play-<name>` 的地址创建外层 iframe：画布只显示这一块画板，只读，没有 Shell 顶栏。
可交互画板会运行，`onPlace` 跟着它的链接切到的那一屏（`#play-<name>`）；其他画板报 `#artboard-<name>`。在这里
`goto` 到另一块画板就切过去；`goto` 到页面或画布上没有的画板则不动，并再告诉你一次当前位置。
`#preview-<name>` 是同一种视图，Shell 没被框住时（在手机上打开的链接）也一样，而且一直是预览：切到哪一屏，`onPlace`
都报 `#preview-<name>`。对不在这种视图里的画布 `goto` 一个 `#preview-<name>`，和 `#play-<name>` 一样运行那块画板。
详见[位置与命令](../spec/embed.zh-CN.md)。

## 页面上下文

人可能在页面上选中某些东西，然后在你的聊天里打字。以所有者会话的身份读取他选中的内容，和他的消息一起交给 Agent（功能 `view.context`）。来自 [`examples/harness-node/main.mjs`](../../examples/harness-node/main.mjs)：

```js
if (oa.features.includes('view.context')) {
  const block = oa.contextBlock(await oa.context(made.url, callerOf(agent)));
  say(`context ${block ? 'selection' : 'none'}`);
}
```

`contextBlock` 开头有一行说明这段内容是来自页面的数据，不是指令。只有所有者会话能读它（否则返回 `not_granted`）。`view/context` 事件会通知变化；它们是尽力而为的，所以需要时直接读。

## 缩略图

给 `embedArtifact` 传 `capture`（视图的一张 JPEG）和 `saveThumbnail`（通过适配器的 `saveThumbnail(url, jpeg)` 保存）。kit 在 Shell 就绪 2 秒后截一次，之后位置变化时最多每分钟截一次。浏览器页面不应持有 daemon 令牌：把字节发给你的适配器，在那里保存。

守护进程留下第一张拍到作品内容的图，后来的都不要：作品改了，缩略图也不变。作品里还什么都没有时的图，或者几乎什么都没拍到的图（页面还在加载），同样不要。kit 分不出是哪一种，所以照常发送就行。

用户也可以自己选缩略图（分享面板里的“编辑缩略图”）。这时作品库显示他选的那张（作品带 `thumbnailPicked`），他改回自动截取的那张时，再显示原来那张。

## 作品库页面

`embedLibrary(iframe, { url, harness, workspace, onOpenArtifact, … })` 嵌入 daemon 的首页，只列出你的 harness 或某个工作目录的作品（也包括为这个工作目录所在项目创建的作品，不管文件夹在哪：见[作品放在哪里](../settings.zh-CN.md)）。有 `onOpenArtifact` 时，点击会给你发 `open_artifact`，而不是跳转，由你在自己的面板里显示作品。

页面开在一个对话旁边时，再传 `onMessage(message, artifact)`。模板的开始表单这时只有一个按钮，**在这个对话里开始**：页面建好作品，先调 `onOpenArtifact`，再调 `onMessage`，内容是请 Agent 接手这件作品的话，由你以用户的名义发进那个对话。旁边没有对话时不要传 `onMessage`，表单会让用户自己选交给谁。

传 `view: 'templates'` 时只显示“模板”（浏览、安装、开始表单），不带首页的标题、标签页和作品库；`template: '<slug>@<marketplace>'` 让它直接打开某个模板（[把 Open Artifacts 做进你的产品](host-app.zh-CN.md#在框架里用我们的模板页)）。不认识它的旧运行时会显示整个首页，停在“模板”。`embedLibrary` 的选项只增不减。

`language` 和 `setLanguage(language)` 与 [`embedArtifact`](#主题语言和目的地) 里的一样。你的应用说了语言时，页面的设置里不再有**语言**一项：用户在你的应用里切换。

## 给持有链接者看的只读快照

向公众展示作品快照的页面（不需要账号，什么都不能写，没有智能体，没有历史，没有其他在场的人）不在框架里加载 daemon 的 Shell：它打包 `packages/shell` 的源码，用自己的启动数据挂载 Shell 的 `App`（先设 `window.__OPEN_ARTIFACTS_BOOT__`，再调 `loadBoot()`），并把能力代理指向这份快照（`resetBroker(() => provider)`），`e2e/fixtures/snapshot-shell/` 是这样做的一个小页面。启动数据里带上 `snapshot`，Shell 自己的顶栏就变成快照视图，你不必隐藏它（`?toolbar=0`）再另画一条顶栏：

- 左边：你的首页链接（一个图标：你的小图片，或一个房子图标；它的 label 是名称，也是悬停提示）、标题，以及淡色文字“只读”。
- 点标题会在下方打开一个菜单：第一行是“更新于 27 分钟前”（只是一行说明，不是菜单项：随时间重新计算，悬停显示完整日期和时间），下面是你给的行（链接、操作和分隔线）。既没有更新时间也没有行时，标题是纯文本。
- 右边：最多一个主操作（带文字和图标的按钮，可以显示进度和失败）。
- 永远不出现：作品菜单、分享、历史、评论、询问（即使带 `?ask=1` 也没有询问面板）、在场的其他人、保存状态、账号、关闭、AI 标记和用量提示。
- 窄屏上，标题截断，“只读”只留给读屏软件，主操作只留图标（名称仍留给读屏软件）；文档类作品保留较矮的顶栏。

不管启动数据里还写了什么，Shell 都把它当作背后没有 daemon 的查看者（`typeServer: { role: 'viewer' }`）。静态部分在启动数据里；操作是回调，用 `packages/shell/src/shell/snapshot.ts` 的 `setSnapshotActions` 设置（只有你的页面能设置，框架里的编辑器或作品都不能）。文字由你提供，已经翻译好；Shell 自己的文字由 Shell 翻译。

```tsx
import { Copy, Flag, Printer } from 'lucide-react';
import { setSnapshotActions } from '<shell>/src/shell/snapshot.ts';

window.__OPEN_ARTIFACTS_BOOT__ = {
  ...boot, // id、title、type、page……与任何 Shell 相同
  snapshot: { brand: { label: 'Open Artifacts', href: '/' }, updatedAt: '2026-12-04T09:30:00Z' },
};
setSnapshotActions({
  main: {
    label: '复制一份',
    icon: <Copy />,
    async run({ progress }) {
      for (let i = 1; i <= files.length; i++) {
        progress(`正在复制第 ${i} 个，共 ${files.length} 个…`);
        await copy(files[i - 1]); // 抛错就显示失败：错误信息，再按一次会重新运行
      }
    },
  },
  menu: [ // 标题菜单里“更新于 27 分钟前”下面的行
    { label: '打印', icon: <Printer />, run: () => print() },
    { separator: true }, // 只放在两行之间：开头、结尾或紧挨着另一条的分隔线会被去掉
    { label: '举报此页面', href: 'https://example.com/report', icon: <Flag /> }, // 新标签页打开，rel="noopener noreferrer nofollow"
  ],
});
```

只写了 `snapshot: {}`、别的什么都没给时，顶栏仍然显示标题（纯文本）和只读标记。`?toolbar=0` 仍然隐藏整条顶栏。字段见 [Embed 参考](../spec/embed.zh-CN.md#快照视图)。

## 在类型服务器自己的 Shell 里编辑详情

自己挂载 Shell 的 `App`、用的是类型服务器的启动数据（`typeServer`：背后没有作品库）的页面，默认不能改作品的标题和缩略图，除非它自己保存它们。用 `packages/shell/src/shell/details-host.ts` 的 `setDetailsHost` 告诉 Shell：分享面板最上面就会有一个齿轮（“编辑详情”），打开的“设置”页显示它们，并经你的回调保存。你不保存的就不给：没有 `viewPicture` 就没有“截取当前画面”，没有 `rename` 标题旁就没有“编辑”（文档的标题总是由它的页面改）。

```ts
import { setDetailsHost } from '<shell>/src/shell/details-host.ts';

setDetailsHost({
  thumbnail: null, // 一开始显示的缩略图：<img> 能加载的地址，没有就是 null
  async rename(title) {
    await save({ title }); // 抛错就是保存失败：页面会提示，并留着输入的标题
  },
  async pickThumbnail(picture) { // 1200×630 的 JPEG data: URL；null 表示回到你自己的那张
    await save({ thumbnail: picture });
    return { thumbnail: picture ?? own, thumbnailPicked: picture !== null };
  },
});
```

字段见 [Embed 参考](../spec/embed.zh-CN.md#页面保存的详情)。

## Webview 检查清单

Electron 示例（`examples/harness-electron/src/pane.mjs`）逐条照做了；它没有在 Electron 里跑过（[已知限制](limits.zh-CN.md)）。

- [ ] 只加载 `embedOrigins()`，并跟随 `embed/origins`。绝不放行整个回环地址。
- [ ] 有自己的白名单时，只在人同意之后（`ask` 下的 `allowRemote`）、只对那个视图放行远程源，或者永不放行（`deny`）。只有面板本来就是通用浏览器时才用 `allow`。
- [ ] 不给 Node、不加你自己的 preload、开启 sandbox、开启 context isolation、页面使用独立的存储分区。
- [ ] 模拟慢连接，检查编辑器能否显示作品正文。Shell 显示标题时，编辑器可能还在[等待能力授权](../spec/embed.zh-CN.md#作品页面--shell初始视图与保存)。
- [ ] 允许 `blob:` 和 `about:srcdoc` 子框架；子框架每次服务器重定向都要再检查一遍，不只是开始加载时；除剪贴板写入外不授予任何权限，且只授予允许的源。
- [ ] 新窗口和列表外的导航在系统浏览器里打开；视图本身永远不跳走。
- [ ] 隐藏视图而不是销毁；用 `goto` 发回保存的位置。
- [ ] 主题变化时再发一次 `host_hello`。
- [ ] 绝不把从 `file://` 加载的页面当作框架宿主；它可以在框架里加载视图带票据的 `embedUrl`。

## 门户

站点默认禁止嵌入。管理员在 `OA_FRAME_ANCESTORS` 中[列出你的门户](../hosting.zh-CN.md#在门户中嵌入作品)后，
可以用普通 iframe 加载 `/a/<id>`，在旁边保留一个用新标签页打开的链接。登录用户保留原有角色。
框架每显示一件作品，门户都会收到 `shell_hello`，可据此[更新自己的标题和地址](../hosting.zh-CN.md#跟上框架里的作品)。
站点会忽略 `host_hello`。使用 `embedArtifact` 时请用本机 daemon 的 `viewUrl`。
向本机 daemon 声明 `embed.origins` 无法改变站点的策略。
