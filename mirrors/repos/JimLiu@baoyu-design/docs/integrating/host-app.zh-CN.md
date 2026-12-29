# 把 Open Artifacts 做进你的产品

[English](host-app.md)

读完后，你的产品可以把 Open Artifacts 当成自己的一部分来提供：只开放你要的类型，自己的模板第一次启动就在，安装在你自己的页面里完成，Agent 需要模板时通过你的应用来问用户。用户不需要打开我们的首页，也不需要终端。

这里讲的都只适用于有**自己的 Open Artifacts 主目录**（你应用数据里的一个文件夹）的应用。加入用户共用作品库（`~/.agents/open-artifacts`）的应用，和用户的其他 Agent 应用共用同一份，那里提供什么由用户决定，`host` 在那里会被拒绝。

[`examples/host-app`](../../examples/host-app/README.md) 是一个把这些全做了一遍的小应用。

## 声明你的产品提供什么

```js
const oa = await createHarness({
  harness: 'my-app',
  home: join(app.getPath('userData'), 'open-artifacts'),   // 你自己的，绝不是共用的那个
  runtime,
  host: {
    title: 'My App',
    types: { builtins: ['docs', 'slides'], thirdParty: 'templates', local: false },
    marketplaces: { default: [{ name: 'my-app', source: templatesFolder }], userAdded: false },
    preinstall: ['meeting-brief@my-app'],
    places: { templates: 'the Templates page of My App' },
    onInstallRequest: (request) => showInstallCard(request),
  },
  wake,
});
```

kit 在启动 daemon 之前，把它写进主目录的 `host.json`。daemon、它的页面、命令行和 Agent 工具都按这个文件来，谁也改不了它。你的应用改了声明后，下一次 `createHarness` 时 kit 会换掉正在运行的 daemon。daemon 由你自己管时不会换：设了 `autoStart: false`，或者 daemon 跑在你自己的进程里，kit 会一直回答 `unsupported`，直到你重启它。

| 字段 | 不写时 | 含义 |
| --- | --- | --- |
| `title` | harness 名 | 用户和 Agent 看到的应用名字。 |
| `types.builtins` | 全部 | 你提供的内置类型：`slides`、`design`、`design-system`、`whiteboard`、`sheets`、`data`、`docs`、`motion`、`page`。 |
| `types.thirdParty` | `all` | 别人做的东西：`all` 全部；`templates` 只要模板（自带页面的类型不要）；`scriptless` 只要[起始文件不带代码的模板](#不带代码的模板)；`none` 都不要。对你自己的市场同样有效。 |
| `types.local` | `true` | 电脑上文件夹里的类型：主目录的 `artifact-types`、项目的 `.agents/artifact-types`，以及 `types new`。 |
| `marketplaces.default` | 官方市场 | 一开始就有的市场，按这个顺序显示。`[]` 表示一个也没有。 |
| `marketplaces.userAdded` | `true` | 用户能不能再加别的市场，能不能从文件或网址安装模板。 |
| `marketplaces.sameSourceOnly` | `false` | 市场是不是只提供它自己文件夹里的东西（[见下文](#只从市场本身取)）。 |
| `preinstall` | 无 | 默认市场里要自动装好的条目（`<模板>@<市场>`）。 |
| `places` | 无 | 在别处由我们首页完成的事，在你的应用里到哪里做：`library`、`templates`、`marketplaces`、`settings`、`sharing`。 |

不写的字段不改变任何行为，所以以后的版本增加类型或字段时，没提到它的应用照旧。想保持现状的应用，把 `builtins` 列出来。

**写错了就不启动。** 字段拼错、类型不存在、用了共用主目录，或者主目录的 `host.json` 写的是另一个应用，`createHarness` 都会抛出 `invalid_host`。`host.json` 读不懂时 daemon 不启动。看不懂的限制绝不会当成“没有限制”。出于同样的理由，kit 不使用不认识这个文件的旧运行时：它回答 `unsupported`，解决办法是附带更新的 `@openartifactsai/cli`。

有两个文件夹会挪进主目录，所以你的应用不碰用户自己的东西：类型来自 `<home>/artifact-types`（不是 `~/.agents/artifact-types`），没有指定位置的作品放在 `<home>/workspace`（不是 `~/OpenArtifacts`）。

### 限制怎么起作用

列出、安装、新建、导入和打开都问同一个地方，所以绕不过其中任何一个。

- 你不提供的类型，不出现在 Agent 的说明、工具和目录里。技能正文和描述、常驻提示词、工具定义、`quickstart` 的步骤都按你提供的内置类型写；daemon 给的是这样，没有 daemon 应答时 kit 自己给的（`installSkill`、`tools()`）也是这样，你不用自己删改。Agent 硬要用，会被拒绝并得到原因：“My App does not offer page artifacts.”
- 给人看的列表里会标出来，不会藏起来：条目上的 `blocked` 写着原因。
- `builtins` 限制的是提供什么，不是应用里带了什么。想让安装包里也不带某些类型，就用 [`open-artifacts runtime pack`](runtime.zh-CN.md#只带你提供的类型) 生成要发布的运行时。里面没有的类型，按你不提供的类型处理，原因会写明：“My App was packaged without motion artifacts.”
- 有几种 base 的模板只保留你提供的那几种，一种都不剩才拒绝。一个作品只用一种 base，去掉的那些只是不再可选：列表、预览、表单和 agent 都看不到它们，也看不到用它们的开头提示；模板更新时多出一种，照样能更新。以模板自己的文件为准，不以市场的列表为准：安装和更新时都会重新读一遍。
- 加限制之前做的作品留在作品库里。打开时会说明为什么打不开；文件不动，取消限制后又能打开。

### 不带代码的模板

`thirdParty: 'scriptless'` 看的是模板的起始文件，也就是新作品一开始就有的那些文件：

- 没有起始文件的模板不算带代码，`motion` 和 `page` 的模板也一样。Agent 能做哪几种作品，由 `builtins` 决定。
- `motion` 和 `page` 的起始文件，不管内容是什么都算代码，图片、字体等素材除外。其他类型里，脚本文件、标记里的脚本或框架、事件处理属性、`javascript:` 地址都算代码，认不出种类的文件也算。`design` 起始文件里的画板带有脚本，所以这样的模板会被拒绝。
- 只看你提供的那几种类型的起始文件。一个模板能做 `docs` 和 `page`，它的 page 起始文件里有脚本：应用不提供 `page` 时，这个模板照样可以用来做 docs；应用也提供 `page` 时，整个模板都会被拒绝。

市场的列表最多只知道模板有哪些文件名。代码写在文件内容里的模板，要到预览或安装时才会被拒绝。

## 你自己的市场

市场是一个带 `marketplace.json` 的文件夹或 GitHub 仓库（[格式](../custom-types.zh-CN.md#市场)）。`source` 可以是 `owner/repo[/path][#ref]`、`https://` 地址，或者文件夹的绝对路径。

- **放在应用里的文件夹，离线也能用。** 打包的 Electron 应用要把它放在 asar 外面（`extraResources`）：daemon 是另一个进程，只读普通文件。
- **显示你的名字。** “官方”两个字和旁边的标志只属于 Open Artifacts 的市场。你的市场显示它自己的标题。`open-artifacts` 这个名字是保留的。
- **它的安装不进我们的公开计数。**
- **也可以同时列出我们的**：`{ name: 'open-artifacts' }`，不写 `source`。只有它的模板标为官方。
- **用户和 Agent 都删不掉它。** 你的应用的下一个版本可以不再列它；从它装的模板会留下。
- **`agentInstall: true`** 让 Agent 在工作需要时直接安装它的模板，不问用户。默认是 false。整个 `marketplaces` 都不写时，保留官方市场，并且这一项是开的，和别处一样。

### 只从市场本身取

市场的列表可以写放在别处的模板：另一个 GitHub 仓库的文件夹，或者某个网址上的包。没有 `marketplace.lock.json` 时，光是读列表就会访问那些地方。如果你的应用向用户保证只有一个来源，就设 `sameSourceOnly: true`。这样，对这个主目录里的每个市场：

- 只提供用相对路径写的条目（`"source": "./types/brief"`）。其他的会被拒绝并说明原因，它们的任何东西都不会去取：清单、图片、安装包都不取。
- 回答要跳转到别的源时，不跟过去。对 GitHub 上的市场，它的来源是 GitHub 的 API、原始文件，以及 API 拒绝回答时 `github.com` 上这个仓库的分支列表。
- 不去查官方市场的公开安装次数，因为那来自我们的网站。也不读我们网站上的官方列表副本；没有这个限制时，第一次读取而 GitHub 没有给出列表，就会读它。

已经安装的会留下。这个限制只管市场：要连用户给的文件和网址也不许安装，另设 `userAdded: false`。

### 预装的模板

`preinstall` 里的每一项在 daemon 启动时装一次。用户卸载了的，不会再装回来。拿不到的，daemon 运行期间每五分钟再试一次。来自文件夹市场的模板跟着那个文件夹走：你的应用新版本带来更新的文件后，下次启动时已安装的模板也变成新版本。

## 在你自己的页面里管理模板

`oa.templates` 能做“模板”页能做的事，不需要我们的任何页面：

| 函数 | 作用 |
| --- | --- |
| `marketplaces()` | 这个主目录里的市场，以及能不能再加（`mayAdd`） |
| `entries(marketplace, { refresh? })`、`search(query)` | 市场里有什么；你不提供的带 `blocked` |
| `picture(address)` | 条目的一张图，以 `data:` 地址给出 |
| `preview(entry)` | 模板是什么、能做什么、有哪些文件和校验值；不安装 |
| `install(entry, { sha256?, as? })` | 安装 `<模板>@<市场>`；带 `sha256` 时，装的正是预览过的那一份 |
| `installed()`、`previewUpdate(id)`、`update(id)`、`uninstall(id)` | 已经有的，以及它们的更新 |
| `form(template, { language? })` | 开始表单：文字、字段和初始状态 |
| `create({ template, state, title?, folder? })` | 用填好的表单做出作品，并给出让 Agent 接手的提示词 |
| `previewMarketplace(source)`、`addMarketplace(source)`、`refreshMarketplaces(name?)`、`removeMarketplace(name)` | 管理市场 |
| `requests()`、`answer(id, 'install' \| 'decline')` | Agent 在等的模板（[见下文](#agent-需要模板时)） |

```js
const { state, view } = await oa.templates.form('meeting-brief');      // view.fields、view.prompts、view.bases
state.values.topic = 'Thursday: the budget';                           // 用户填的内容，以字段 id 为键
const made = await oa.templates.create({ template: 'meeting-brief', state });
startChat(made.prompt);                                                // 会话接手这件作品，开始工作
showArtifact(made.viewUrl);
```

- **这些函数是承诺。** 字段和函数只增不减。背后的 HTTP 路由没有这个承诺，所以请调用函数，不要直接调路由。
- **它们代表用户的操作。** `install` 不会再问任何人。在用户点击时调用，或者作为你产品自己的决定来调用，绝不要当作工具交给 Agent。
- **文字是发布者写的。** 名字、简介和标签按纯文本显示，不要当 HTML。
- 自己画表单时，可以用我们表单的逻辑，都在 `@openartifactsai/protocol` 里：`startFormLayout(view)` 说明哪些放前面、哪些放进更多选项；用户填写时，`selectStartPrompt` 和 `startFormProblems` 保证状态正确。

### 在框架里用我们的“模板”页

不想自己写页面时，把我们的放进框架，不带首页的其他部分：

```js
import { embedLibrary } from '@openartifactsai/harness-kit/embed';

embedLibrary(iframe, { url, view: 'templates', harness: 'my-app', onOpenArtifact, onMessage });
```

传 `template: '<slug>@<marketplace>'` 时直接打开那个模板。它用市场自己的标题显示你的市场，去掉你的应用不提供的操作（添加市场、制作模板），其余和[作品库页面](embedding.zh-CN.md#作品库页面)一样：传 `language` 让它用你应用的语言显示。`embedLibrary` 的选项和 `oa.templates` 一样，只增不减。

## Agent 需要模板时

Agent 可能需要一个还没安装的模板：用户点了名，或者它最适合这件工作。

1. **它的市场设了 `agentInstall: true`**：直接装好，Agent 接着做。
2. **你给了 `onInstallRequest`**：Agent 被告知你的应用正在问用户，然后结束这一回合。你的回调收到这个请求：

   ```js
   { id: 'ins_…', entry: 'status-report@my-app', name: 'Status report', summary: '…', base: ['docs'],
     marketplace: 'my-app', official: false, at: '2026-12-26T09:00:00.000Z', sessions: [{ session: 'chat-1', workspace: '…' }] }
   ```

   可以直接返回 `'install'` 或 `'decline'`；也可以什么都不返回，等用户点了再调 `oa.templates.answer(request.id, …)`。之后，每个在等的会话都会通过 `wake` 收到一条消息，Agent 接着做：用这个模板，或者不用。
3. **两样都没有**：Agent 告诉用户在你应用的哪里安装模板（`places.templates`），或者说你的应用没有这个地方。

不管有几个会话在等，一个模板只有一个请求。请求存在磁盘上，直到有了答复；重启后会用同一个 `id` 再来一次，所以第二天才答复也有效。市场不在了，或者市场里不再有这个模板，请求就此结束。用户用别的办法装上了这个模板，就算答应了。被拒绝后，同一个会话两分钟内不会再问。答复来自你的应用自己的连接。Agent 没有做这件事的工具，在 Agent 的会话里运行 `open-artifacts harness --stdio` 也拿不到这个能力。有一处由用户决定：在这个主目录的设置里把 `agentAccess` 设为 `full`，Agent 就能像用户一样用命令行安装模板；你的应用不提供的东西仍然装不了。

告知结果的消息，原因是 `task`，不是 `owner`：把它作为通知交给 Agent（[唤醒](wake.zh-CN.md)）。`wake` 应当能让空闲的会话开始新的一轮，否则 Agent 要等用户写了话才继续。

## Agent 对用户说什么

在别处，我们的文字会让用户去首页或终端。在你的主目录里不会。`places` 里的地点写成能接在英文 “in” 后面的词：`places: { templates: 'the Templates page of My App' }` 会变成 “The person can install it in the Templates page of My App.”。没写的地点，Agent 会被告知你的应用不提供。

## 你的应用运行别的 Agent 应用时

你的应用可能会启动 Claude Code、Codex、Pi 或别的 Agent 应用来当自己的 Agent，而用户可能给那个应用装了它自己的 Open Artifacts 插件。插件的工具会和你的工具并排出现，做出的作品会进用户自己的作品库，而不是你的主目录。启动 Agent 时在环境变量里加上 **`OPEN_ARTIFACTS_PLUGIN=off`**，插件就不参与这个会话。什么都不会写到磁盘上，用户自己的会话里插件照常。

```js
import { PLUGIN_SWITCH } from '@openartifactsai/harness-kit';

spawn('pi', args, { env: { ...process.env, [PLUGIN_SWITCH]: 'off' } });
```

关掉后，插件的 MCP 服务器会正常应答，但一个工具也不给；它的 hook 和监听命令什么都不说；在应用内部运行的插件什么都不注册；它们都不会启动 daemon。插件的 skill 可能还在 Agent 的列表里，它给出的命令会被拒绝，错误码是 `plugin_off`，并说明应该用你的工具。

| Agent 应用 | 这个开关 |
| --- | --- |
| Claude Code、Copilot CLI、Cursor、Grok Build | 写在启动应用的环境变量里，就能传到插件的 MCP 服务器 |
| Pi、Oh My Pi、OpenCode、Hermes、ZCode、DeepSeek Harness | 插件在应用内部运行，读的是应用自己的环境变量。这个应用早已在运行的网关或服务，仍是启动时的设置 |
| MiniMax Code | 工具会消失；它的 hook 拿不到这个变量，所以还在等的评论仍可能显示 |
| Codex | **到不了它的 MCP 服务器**：Codex 启动它时只给很少几个变量。请用 Codex 自己的设置（`-c`）在这次运行里关掉插件 |
| Antigravity、Devin、Kimi Work、Trae、WorkBuddy | 应用会不会把环境变量传下去没有文档，也没有试过 |

- Agent 再启动的 Agent 会继承这个开关，这是应该的：那仍然是你的会话。
- 它不影响你自己的连接（`createHarness`、`open-artifacts harness --stdio`），也不影响你附带的运行时。如果你自己把我们的 MCP 服务器（`open-artifacts mcp`）给了 Agent，在那个服务器自己的 `env` 里写 `OPEN_ARTIFACTS_PLUGIN=on`。
- 用户单独安装的 skill（不带插件）和 `PATH` 上的 `open-artifacts` 仍然可用。
- 比这个开关更早的插件不认识它。所以也要在 Agent 的说明里写清楚哪些是你的工具。

## 不用 JavaScript 时

启动 daemon 之前自己写好 `<home>/host.json`，字段一样，再加两个：

```json
{
  "schema": 1,
  "harness": "my-app",
  "title": "My App",
  "types": { "builtins": ["docs", "slides"], "thirdParty": "templates", "local": false },
  "marketplaces": { "default": [{ "name": "my-app", "source": "/Applications/My App.app/Contents/Resources/templates" }], "userAdded": false },
  "preinstall": ["meeting-brief@my-app"],
  "places": { "templates": "the Templates page of My App" }
}
```

- 运行 `open-artifacts daemon start` 和 `open-artifacts harness --stdio` 时，把 `OPEN_ARTIFACTS_HOME` 设成这个主目录。
- `daemon.json` 里的 `host` 是 daemon 启动时那份文件的 SHA-256。它和你的文件不一致时，重启 daemon。没有这一项，说明运行时太旧：不要用它。
- 要接收安装请求，声明 `caps.installs`，并处理 [`install.request`](../spec/harness-api.zh-CN.md#installrequest)。
- 你的程序可以不用我们的页面安装：`open-artifacts types install <模板>@<市场> --yes`。不加 `--yes` 时它会在终端里问。

## 它做不到什么

- 不能用在用户共用的主目录里；两个应用也不能共用一个这样的主目录。
- 不支持需要登录的市场。
- 作品里注明用了哪个模板和 Open Artifacts 的那一行，没有字段可以去掉。
- 它说的是你的产品提供什么，不是防着用户的墙：电脑是用户的，他们可以改这个文件，也可以另外运行一份。防范模板代码的措施见[安全](security.zh-CN.md#类型包)。

## 另见

- [运行时与更新](runtime.zh-CN.md)：附带运行时、只带你提供的类型，以及随应用一起停止它
- [在你的界面里显示页面](embedding.zh-CN.md)：显示一件作品
- [测试](testing.zh-CN.md)：假 daemon 和 `doctor`
