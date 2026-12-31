---
# dsh-go:managed — the dsh-go app keeps this skill up to date; delete this line to keep your own edits.
name: dsh-go-plugin
description: 给 dsh-go 手机 App 写一个本地小插件，在**手机原生界面**里出现：输入框上方的胶囊、回复长按菜单里的操作、状态条、原生面板、工具结果卡片，还能朗读、开口即停、显示字幕；写完用自带的检查器检查，装进当前主机。用户要给 dsh-go App 加需要逻辑或数据的东西时先加载它，比如「输入框上面加个按钮，把剪贴板译成英文」「长按消息加个『存到笔记』」「输入框上方显示今天用了多少」「做个面板看我的待办」「这个工具的结果画成卡片」「加个按钮把回复读出来」。只用于 dsh-go 手机原生界面；用户要改 Harness 网页版 / 桌面端，或明确说的是网页插件时，用官方 cordis-plugin-development 技能，不要用本技能的目录和安装方式。Write a small local DSH plugin that shows up natively in the dsh-go phone app; for Harness Web UI / desktop plugins use the official skill instead.
whenToUse: The user wants to add something of their own to the dsh-go phone app (手机 App / 原生界面) that needs logic or data. For fixed buttons, layout, theme or hiding things use the dsh-go-ui skill (ui.json) instead. For the Harness Web UI / desktop, use the official cordis-plugin-development skill — different directory and install entry.
---

# 给 dsh-go 写一个本地小插件

插件是一个放在主机上的 npm 包目录：`package.json` 里的 `dshGo` 清单声明 App 里出现什么，`lib/index.js` 在引擎里处理点按、推数据。App 只画声明和 JSON 视图，不执行插件代码。

## 和官方技能的分工（先判断界面载体）

这个技能只负责 **dsh-go 手机 App 的原生界面**。创造模式里还会加载官方的 `cordis-plugin-development`，它负责 **Harness Web UI / 桌面端**的插件。本技能的模板同样是带 `dsh.bundle.patch` 的 npm 组合包；原生界面使用 `dshGo` 清单和 `ctx.dshGo`，无需网页 `dsh.client`。**先确定界面载体，再按对应技能的目录和安装流程操作**：

| 用户要的 | 用哪个 | 目录 / 安装 |
|---|---|---|
| 手机 App 里加胶囊、菜单项、状态条、原生面板、工具结果卡片、朗读 / 字幕 | 本技能 | `$DSH_HOME/dsh-go/plugins/<name>/`，`dsh plugin --profile web add <目录>` |
| 改 dsh-go App 自己的样子（顶栏按钮、主题、隐藏元素） | `dsh-go-ui`（ui.json） | `$DSH_HOME/dsh-go/ui.json` |
| Harness Web UI / 桌面端插件、装饰、槽位、页面，以及 MCP 等引擎扩展 | 官方 `cordis-plugin-development` | 工作区建包 + `plugin_manager` → `install_bundle` |
| Agent 预设、Cordis 组合 | 官方组合类技能 | 官方流程 |

- 用户没点名界面载体时：在本 App 里默认目标是 dsh-go 手机原生界面（`AGENTS.md` 也这么写）；但如果用户明确要网页版 / 桌面端，就按官方技能走。
- 本技能把原生插件放在 `$DSH_HOME/dsh-go/plugins/` 下，保留模板的 `dsh.bundle.patch` 和包内 `cordis.patch.yml`，用 `dsh plugin --profile web add` 安装；不要手写 profile 的 package.json / cordis.patch.yml。网页插件按官方技能在工作区建包并走 `install_bundle`；不要混用这两种开发流程的目录和安装方式。
- 同一个「加个按钮」两边都能做时：在 dsh-go 里先做原生版本；用户还要网页版，再让官方技能另做一份。

## 先判断用哪个

| 用户要的 | 做法 |
|---|---|
| 固定文字的按钮、顶栏按钮、隐藏元素、主题 | 不写插件，用 dsh-go-ui 技能改 ui.json |
| 按钮要读剪贴板 / 输入框 / 某条回复，或要算点什么 | 本技能：`composer.actions` / `message.actions` + `on(id)` |
| 一直看得到的一行数字 | 本技能：`composer.strip` + `strip(id)` |
| 一整页信息 | 本技能：`panels` + `panel(id)` |
| 不常用但要顺手的工具 | 本技能：`composer.tools`（加号面板，要较新的 App） |
| 对整段对话做事：导出、归档 | 本技能：`session.actions`（右侧栏「信息」，要较新的 App） |
| 每轮一眼看到的数字 | 本技能：`turn.note` + `turnNote(id)`（回合脚注，要较新的 App） |
| 某个工具的结果画成卡片 | 本技能：工具 `output.presentationMeta` 返回 `{ "dsh-go/view": 视图 }`，不需要清单 |
| 把回复读出来、开口就停、跟读字幕 | 本技能：`capabilities` + `media` / `micro` / `overlays`（见下文「声音与字幕」） |

胶囊、菜单、状态条、面板需要主机安装兼容的 dsh-go 桥接，且 App 能访问桥的 HTTP 路由；实时流另需 WebSocket 路由可达。手机本机引擎随运行时提供桥（`/etc/dsh-app/runtime.json` 存在就是）；SSH 需远端已有兼容桥。未装桥或没有桥通道的主机只有工具卡；Relay 当前只有随对话记录显示的工具卡。

## 宿主版本

模板的 `engines.dsh` 同时声明旧 0.2.x 和 `>=0.3.0-alpha.1 <0.4.0-0`。先运行 `dsh --version` 确认目标；只用本技能的原生 `ctx.dshGo` 接口无需改协议版本。若还要控制引擎 Agent / 会话，0.3 用官方 `ctx.agents` 与 `SessionData` 类型，不照抄旧 `agentLoop` 工厂或 projection 私有状态；这些能力不由本技能的测试宿主模拟，须按目标宿主验证。网页设置的 `settings.plugins.tab` 已删除，网页扩展按官方技能使用 `settings.section`。不要因为 `--load` 通过就声称整个宿主兼容。

## 步骤

1. **建目录**（放在 `$DSH_HOME/dsh-go/plugins/` 下，引擎重置时会保留；`DSH_HOME` 默认 `~/.dsh`）：
   ```sh
   P="${DSH_HOME:-$HOME/.dsh}/dsh-go/plugins/local-quote"
   mkdir -p "$(dirname "$P")" && cp -r "${DSH_HOME:-$HOME/.dsh}/skills/dsh-go-plugin/template" "$P"
   ```
2. **改名**：`package.json` 的 `name`、`cordis.patch.yml` 的 `name`、`lib/index.js` 的 `name` 三处一致，用 `local-` 开头，小写字母、数字和 `-`。
3. **写清单**（`package.json` → `dshGo`，见下表），只声明用得到的；`wants` 只要真读的内容。
4. **写处理**（`lib/index.js`）：一律写在 `ctx.inject(['dshGo'], (ctx) => { … })` 里。
5. **自查**，改到没有「错误」为止：
   ```sh
   node "${DSH_HOME:-$HOME/.dsh}/skills/dsh-go-plugin/kit/bin/check.mjs" "$P" --load
   ```
   `--load` 会在隔离环境里加载你的代码：查处理函数在不在、视图函数画出来的视图 App 能不能画。
   `--json` 给机器读；`--lang zh` 指定语言；`--budget toolCard|panel|strip` 按工具卡、面板或状态条检查视图预算；`--app <版本>` 按目标 App 版本判断 `minApp`（不写时按 999.0.0 判断，`minApp` 不会被拦截，检查目标版本时必须写出）；面板位置等较新字段不按版本检查。
6. **安装**（装上即生效，不用重启）：
   ```sh
   dsh plugin --profile web add "$P"
   ```
   手机本机引擎用的 profile 是 `web`。装的是指向这个目录的链接：目录不能删。
7. **改代码之后**：清单（`package.json`）改了会自动重读；`lib/` 里的代码改了，要用户在 App 的「引擎」页重启引擎才生效。
8. **告诉用户**改了什么、在哪看：胶囊在输入框上方；菜单项在长按助手消息的菜单里，按插件分组；状态条在输入框上方；面板在对话详情页「插件」页签或「全部功能」。第一次点按要读剪贴板 / 输入框 / 消息的按钮时，App 会问用户一次。

卸载：`dsh plugin --profile web remove local-quote`，再删目录。

## 清单（`package.json` → `dshGo`）

```json
{
  "v": 1,
  "title": { "zh": "引用", "en": "Quote" },
  "icon": "bolt",
  "wants": ["clipboard"],
  "contributes": {
    "composer.actions": [
      { "id": "summarize", "label": "总结", "effect": { "type": "insert", "text": "总结上面的对话，列三条要点。" } },
      { "id": "paste-quote", "label": { "zh": "引用剪贴板", "en": "Quote clip" }, "icon": "document" }
    ],
    "message.actions": [{ "id": "save", "label": "存进笔记", "icon": "note" }],
    "composer.strip":   [{ "id": "today", "icon": "chart", "panel": "stats" }],
    "panels":           [{ "id": "stats", "title": "统计", "icon": "chart", "placement": ["session.tab", "features"] }]
  }
}
```

| 插槽 | 每插件 | 文字上限 | 字段 | 点按 |
|---|---|---|---|---|
| `composer.actions` | 2 | `label` 10 字 | `id` `label` `icon?` `effect?` | 有 `effect`：App 直接执行，不写代码；否则调 `on(id)` |
| `message.actions` | 2 | `label` 12 字 | 同上 | 同上 |
| `composer.strip` | 1 | 60 字 | `id` `icon?` `text?` `segments?` `shape?` `progress?` `tone?` `panel?` | `panel` → 打开该面板；否则 `on(id)` |
| `panels` | 4 | `title` 16 字 | `id` `title` `icon?` `placement?` `presentation?` `view?` | 视图里的按钮 / 行 / 选项 → `actions` |
| `composer.tools` | 2 | `label` 8 字 | `id` `label` `icon?` `effect?` `panel?` `requires?` | `panel` / `effect` App 直接执行（两者只写一个）；否则 `on(id)` |
| `session.actions` | 2 | `label` 12 字 | `id` `label` `icon?` `effect?` `requires?` | 同胶囊 |
| `turn.note` | 1 | 每段 16 字 | `id` | 不能点；`turnNote(id, (scope, emit) => …)` 里 `emit({ 回合序号: { text, tone? } })` |

App 另有全局上限：输入框上方胶囊合计 8 个、加号面板工具合计 8 个、回合尾注同时 2 个、note feed 8 条；超过的不显示。面板按钮 pending 状态的 label 不超过 16 字。

- 状态条可在清单或实时数据里写 `segments: [{text:"余额 ¥10"}, {text:"22:30", tone:"warn"}]`。2–3 段共享 60 字，默认两端对齐，中段居中。每段可选 `align`（`left`、`center`、`right`）和 `tone`。实时数据用纯字符串。另写 `text` 兼容旧版。
- `composer.strip` 默认是胶囊。在清单中写 `{"id":"today","shape":"ring","text":"¥0.66","tone":"good","progress":0.62,"panel":"usage"}` 可显示小圆环。实时数据同时发送 `text` 和 `progress`（0–1），未给进度时沿用初值，未设初值时画整圈。旧版仍显示文字。
- 状态条指向的面板需要在清单里配置 `view` 文件，或用 `ctx.dshGo.panel(id, …)` 注册视图。面板尚未就绪时，状态文字仍可显示，点按交给已注册的 `on(id)` 处理。
- `title`、`label`、`text` 写字符串或 `{ "zh": "…", "en": "…" }`；中英文都不能超上限。插件名 `title` ≤ 24 字。
- `id`：字母数字开头，字母数字和 `_ . -`，≤ 40 字；**整个插件内不能重复**（跨插槽也算）。
- `wants`：`clipboard`、`draft`（输入框文字）只给胶囊、`composer.tools` 和 `composer.commands`；`message`（被长按的回复正文）只给菜单项。
- `placement`：`session.tab`（对话详情页，scope 带 sessionId，缺省）、`features`（全部功能）、`chat.panel`（聊天页输入框上方「插件」胶囊打开的弹层，scope 带 sessionId）、`plugin`（插件自己入口里的面板，较新 App）。可写一个字符串或数组；老 App 不认识的值会忽略，只放在 `plugin` 的面板退回 `session.tab`。
- `presentation`：`page`（推整页，缺省）或 `sheet`（弹层）；较新 App 才认，老 App 忽略，仍按页打开。
- 视图函数按 `caps.components` 判断可绘制组件，按 `caps.surfaces` 判断贡献能力（例如 `hasSurface(caps, 'panels')`）。`chat.panel` 是清单中的 `placement` 值，`caps.surfaces` 不用于探测它；`plugin` 位置的协商与回退沿用上文规则。
- 静态 `effect` 只能用 `insert` `command` `open` `link` `toast` `copy`。
- `icon`：bolt star sparkle heart flag bookmark pin bell clock alarm calendar todo note document folder search code terminal globe chart lightbulb book puzzle robot chat mail translate image camera mic link summary wrench bug travel school home play refresh archive team wallet palette coin money speaker read copy quote share edit write save paste add remove delete clear fork regenerate reply select-text qr download downloads external info warning check done success error question pending running tip list table panel sidebar menu more expand collapse file folder-open workspace storage pdf zip slides article text diff gallery audio music video video-file play-video pause stop replay generate-image generate-video diagram plugin bot agent skill model tool workflow goal plan job automation command trajectory web web-search browser history time today timezone schedule repeat reminder user account group chats mention invite announcement reaction poll notification send community forum feedback wechat qq telegram discord phone computer cloud server power restart retry theme color text-size pet featured badge favorite settings

不认识的图标会画成默认图标，不报错。不要用锁、钥匙、盾牌这类图标表达安全/私密：App 不保证这些语义，容易误导。
- `minApp`：可选，最低 App 版本（如 `"1.0.16"`）。App 版本低于它时原生部分不显示，并提示用户更新 App。
- `assets`：可选，包内已有的图片目录，例如 `"assets": "assets"`。把图片放在包内 `assets/icons/a.png`，视图用 `src: "asset:icons/a.png"` 引用；`asset:` 后的路径相对于这个目录。
- `capabilities`：可选能力清单。`files` 表示要用系统选择器选文件/图片（见下文「选择文件与图片」），`host-root` 表示可由显式点按移交 App 原生宿主 Root 界面（见下文「宿主 Root 与外部 Agent MCP」）；旧 App、旧桥不协商时普通面板仍能打开。

## 处理（`ctx.dshGo`）

```js
export const name = 'local-quote'
export function apply(ctx) {
  ctx.inject(['dshGo'], (ctx) => {
    // 胶囊 / 菜单项 / 状态条的点按：(scope, event) → 效果
    ctx.dshGo.on('paste-quote', (scope, event) => scope.clipboard ? { insert: `> ${scope.clipboard}` } : { toast: '剪贴板里没有文字' })

    // 状态条：推 { text?, segments?, icon?, tone? }；返回取消函数
    ctx.dshGo.strip('today', (scope, emit, caps) => {
      const tick = () => emit({ text: caps.locale.startsWith('en') ? `Today ${count()}` : `今日 ${count()}` })
      tick()
      const timer = setInterval(tick, 60_000)
      return () => clearInterval(timer)
    })

    // 面板：视图（结构）+ 数据（推完整对象，桥接算差量）+ 视图里点按的处理
    ctx.dshGo.panel('stats', {
      view: (scope, caps) => ({ type: 'stack', children: [
        { type: 'metric', label: '今日', value: { $: 'data.today' } },
        { type: 'actions', items: [{ label: '清零', action: 'reset' }] },
      ] }),
      data: (scope, emit, caps) => { emit({ today: count() }); return () => {} },
      actions: { reset: (scope, event) => ({ toast: '已清零', patch: { today: 0 } }) },
    })
  })
}
```

| 参数 | 内容 |
|---|---|
| `scope` | `{ sessionId?, turnId?, messageId?, callId? }`；点按时另有声明过的 `clipboard` / `draft` / `message` |
| `event` | `{ surface, id, action?, value?, locale }`；面板点按：`action` 是视图里的动作 id，`value` 是 args（`options` → `{ value }`，`confirm` → `{ confirmed }`） |
| `caps` | 视图函数：`{ protocol, app, locale, surfaces, components }`；数据函数：`{ protocol, locale }` |

**返回的效果**（一次 ≤ 4 个，点按后 3 秒内返回才执行）：

| 写法 | 作用 |
|---|---|
| `{ insert: '…' }` | 放进输入框（≤ 2000 字），**绝不自动发送** |
| `{ replace: '…' }` 或 `effects.replace(text)` | 改写整份草稿（1–2000 字，不能全是空白），保留附件，由用户发送 |
| `{ toast: '…' }` | 一行提示（≤ 40 字） |
| `{ copy: '…' }` | 复制（≤ 8000 字） |
| `{ link: 'https://…' }` | 用户确认后浏览器打开，只收 https |
| `{ open: 'panel:stats' }` / `{ open: '页面 id' }` | 打开本插件面板或 App 页面 |
| `{ command: 'compact' }` | 在当前对话执行斜杠命令 |
| `{ refresh: true }` / `{ patch: { today: 0 } }` | 重取来源面板的视图 / 合并数据；需要本次调用带有默认面板来源 |
| `{ type: 'refresh', id: 'stats' }` / `{ refresh: 'stats' }` | 重取本插件声明的 `stats` 面板视图 |
| `{ type: 'patch', id: 'stats', data: { today: 0 } }` | 合并数据到本插件声明的 `stats` 面板 |
| 多个键写在一个对象里 | 按顺序都执行，例如 `{ copy: md, toast: '已复制' }` |

面板 `actions` 有默认面板来源，胶囊 / 菜单的 `on(id)` 没有，需显式指定目标。简写只展开顶层效果键：`{ patch: X }` 把整个 `X` 当作数据，不会把里面的 `id` 当面板目标；指定目标时用上表的完整 `type` 写法。

改写或翻译输入框内容时，在插件的 `wants` 中声明 `draft`，给入口加 `requires: ["draft.replace"]`。处理函数收到 `scope.draft` 后才可返回 `replace`，例如 `scope.draft ? effects.replace(rewrite(scope.draft)) : { toast: '请先输入要改写的文字' }`。用户换了对话、继续编辑或草稿过长只传了前缀时，App 保留原文。静态按钮不能改写草稿。

**慢活（调模型、联网）用延后效果**：先回 `pending`，App 显示等待；结果 ≤ 60 秒到，可用 `insert` `replace` `copy` `toast` `patch`；每插件同时最多 2 个；`signal` 在取消 / 超时 / 断开时触发，收到就停。

```js
ctx.dshGo.on('translate', (scope) => ({
  pending: { label: '正在翻译', timeoutMs: 60_000 },
  result: async (signal) => ({ insert: await translate(scope.clipboard, signal) }),
}))
```

## 视图（面板、工具卡）

一棵 JSON 组件树。任何值都可以写绑定 `{ "$": "data.a.b" }`，从推来的数据里取，取不到显示「—」；工具卡没有数据，直接写值。

**先选视图版本**：根节点不写 `v` 或写 `v: 1` 时使用 v1 组件和原样式；需要新增控件、结构组件或有界样式时，在根节点写 `v: 2`。清单的 `dshGo.v` 仍为 `1`，与视图版本分开。

**聊天卡片和插件面板**共用部分组件。`plot`、`quiz`、`timer`、`countdown` 和 `checklist` 只能写在聊天 `dsh-ui` 交互卡中。插件面板可使用 `actions`、`image`，以及 v2 的 `avatar`、`emptyState` 和 `gallery`。面板里的 `options` 和 `confirm` 调用插件动作。完整差异见 `docs/plugins/components.md`。

下表只列 v1 的基础组件。v2 的完整组件与字段见自带的 `kit/schema/view.schema.json`；App 仓库的 `docs/plugins/components.md`、`styles.md`、`inputs.md` 说明新增组件、样式和表单。不要因为组件不在下表就拒绝 v2。兼容旧 App 时按 `caps.components` / SDK 的 `adaptView` 降级，文字保留 `text` 等基础字段。

```json
{"v":2,"type":"stack","accent":"teal","children":[
  {"type":"text","text":"示例","style":{"size":"title","weight":"bold"}},
  {"type":"emptyState","title":"暂时没有内容"}
]}
```

| 组件 | 字段 |
|---|---|
| `stack` / `row` | `children`（row 窄屏自动折行）；根节点可带 `title` |
| `text` | `text`，`tone?: muted` |
| `metric` | `label` `value` `tone?: good\|warn\|bad\|info` `caption?` |
| `chart` | `kind: bar\|hbar\|line\|donut` `categories` `series: [{ name?, values }]` `unit?` `caption?` |
| `compare` | `items: [{ title, badge?, rows: [[名称, 值]] }]`（2–4 项） |
| `steps` | `items: [{ label, status: done\|current\|todo\|failed, detail? }]` |
| `callout` | `text` `tone?: info\|good\|warn\|bad` |
| `list` | `items: [{ title, subtitle?, trailing?, icon?, tone?, action? }]`（≤ 50） |
| `keyValue` | `items: [[名称, 值], …]` 或 `[{ label, value, tone? }]` 或 `{ 名称: 值 }`（≤ 24） |
| `progress` | `value` `max?`（缺省 100）`label?` `caption?` `tone?` |
| `table` | `columns: [文字 \| { label, align? }]`（≤ 8）`rows: [[…]]`（≤ 50） |
| `actions` | `items: [{ label, action, icon?, style?: primary\|plain }]`（≤ 4，至多一个 primary） |
| `options` | `id` `options: [{ label, value? }]` `multi?` `selected?` |
| `confirm` | `id` `confirmLabel?` `cancelLabel?` |
| `image` | `src`：`asset:icons/a.png`（清单 `assets` 目录内的 png / jpg / jpeg / webp / gif）或 `data:image/png;base64,…`（也支持 jpeg / jpg / webp / gif；完整字符串 ≤ 65536 字符）；`alt?` `aspect?` |

`action` 写动作 id 字符串，或 `{ "id": "open", "args": { … } }`（args ≤ 1 KiB）。上限：面板 32 KiB / 120 个组件 / 8 层；工具卡 8 KiB / 40 个 / 6 层，第 0 期不能点。

工具卡：

```js
presentationMeta: (args, value) => {
  try {   // 抛错或返回 undefined / NaN 会让整次工具调用失败
    const text = JSON.stringify({ type: 'stack', title: `${value.city} · 今天`, children: [{ type: 'metric', label: '气温', value: `${value.temp}°` }] })
    return text.length < 8000 ? { 'dsh-go/view': JSON.parse(text) } : {}
  } catch { return {} }
},
```

## 选择文件与图片（NA v1.3，可选）

插件可以在用户点按后打开系统选择器；选中的内容送到当前主机，插件通过一次性句柄读字节，不会拿到手机文件路径。

- 清单加 `"capabilities": ["files"]`；触发选择的按钮加 `"requires": ["files"]`；面板里的选择按钮只在 `caps.features?.includes('files')` 时显示，否则显示普通说明文字。
- 效果：`effects.pickFile('selected', { maxFiles: 2 })` 或 `effects.pickImage(...)`；不用 SDK 时返回 `{ type: 'pickFile', action: 'selected', maxFiles: 2 }`。`maxFiles` 默认 1，只收 1–4。
- 回调在同一个面板的 `actions[action]`，或回落到 `ctx.dshGo.on(贡献 id, handler)`；`event.value` 是 `{ status: 'selected', files: [{ handle, name, bytes, mediaType, access }] }`、`cancelled` 或 `error`。
- 在回调内用 `ctx.dshGo.readPickedFile(handle)` 取字节（独立副本）。句柄只在这一个待处理回调内有效：回调结束、超时、卸载或断线后就读不到；不要保存句柄，也不要拿 `name` 拼路径。
- 在 App 已支持原生面板且可达兼容桥时，未协商 `files` 仍可显示不依赖文件选择的面板。DSH Remote 中转当前没有原生桥通道，原生面板不可用。`dshGo.v` 仍是 `1`，不要填 `1.3`。
- 发起选择的调用必须来自用户手势（`userGesture`），不能在后台自行触发。

## 宿主 Root 与外部 Agent MCP（NA v1.4，可选）

- 清单加 `"capabilities": ["host-root"]`，依赖该能力的按钮加 `"requires": ["host-root"]`；未安装或未协商时 App 不露出相关入口。
- 效果：`effects.hostRoot('authorize' | 'terminal' | 'settings')`（即 `{ type: 'hostRoot', op }`），只在显式点按（`userGesture: true`）的即时 invoke 结果中有效，静态 `effect`、延后结果与文件选择回调一律禁止，额外字段会被剥离。
- 共享 stdio MCP 给外部 Agent 后端：在 `ctx.inject(['dshGo'], ...)` 中调用 `ctx.dshGo.mcpServer(id, { name, args, command?, capability?, available? })`。`args[0]` 必须解析为包目录内的真实文件，`command` 只能省略或为 `process.execPath`，禁止保留名（`phone` / `peers` / `dsh` / `ask_dsh` / `dsh-go`），**严禁传 `env`**，且一律强制 `trusted: false`；生命周期随插件卸载/停用/重载自动注销。

## 扩展插槽、多后端、钩子、存储、主题与离线画布（NA v1.5，可选）

`dshGo.v` 仍为 `1`，全部新能力按协商自动降级，老版 App 忽略未知表面与能力。

- **新增声明式插槽**：
  - 设置与导航：`settings.items`（受控分组 `ai|appearance|general|phone|host|plugins`，控件 `toggle|select|action|panel`，配合 `ctx.dshGo.settings(dataFn)`）、`chat.header.actions`（必填 `icon`，≤ 1）、`emptyState.starters`（≤ 2）、`quickPanel.entries`（≤ 2）、`drawer.shortcuts`（≤ 1）、`drawer.sessionBadge`（≤ 1，配合 `ctx.dshGo.sessionBadge(id, dataFn)`）、`overview.cards`（≤ 1，≤ 16 KiB，配合 `ctx.dshGo.overviewCard`）。
  - 工作台与输入：`files.actions` / `artifacts.actions`（可按 `extensions` 过滤）、`diff.actions`（可配合 `wants: ["diff"]`）、`terminal.toolbar`、`composer.commands`（自定义 `/cmd`，避开内置保留名）、`composer.mentions`（自定义 `@prefix`，配合 `ctx.dshGo.mention(id, fn)`）、`message.fences`（自定义代码块围栏渲染为 v2 视图，配合 `ctx.dshGo.fence(id, fn)`）、`composer.docks`（可折叠停靠视图，≤ 12 KiB，配合 `ctx.dshGo.dock`）。
- **多后端过滤**：所有交互插槽均支持可选 `backends`（如 `["dsh"]`、`["external"]`、`["*"]` 或 `["claude"]` 等具体后端 id 数组）；省略时默认仅在 `dsh` 后端显示。
- **扩展 Effects**：
  - `effects.open(page, params)`：白名单页面支持结构化 `params`（`terminal` 含 `cwd`/`initialInput` 且禁换行/控制符；`session` 必填 `sessionId`，可选 `messageId` 或正整数 `turn`，两者互斥；`session-detail`、`files`/`artifacts`、`settings`、`panel:<id>`、`canvas:<id>`），需协商 `open-params`。
    在支持回合定位的主机和 App 上，面板行可用 `effects.open('session', { sessionId, turn: 3 })` 跳到当前主机该对话的第 3 轮。兼容旧版时只传 `sessionId`。
  - `effects.attach(src, name, mediaType?)`：需声明 `"attach"` 能力，挂入待发送附件（`asset:<path>` 或 `ctx.dshGo.stageAttachment({ name, body, mediaType })` 生成的一次性 `stage:<token>`），绝不自动发送。
  - `effects.prompt({ action, title, fields, description?, submitLabel? })`：需显式点按且协商 `prompt`，收集 1–3 个字段（`text|number|toggle|select`）后通过带 `promptId` 的 `invoke` 续调，禁止嵌套弹层。
- **生命周期钩子与私有存储**：
  - 只读异步事件：声明 `"hooks"`，通过 `ctx.dshGo.onEvent('session.opened' | 'turn.completed' | 'agent.toolDone' | 'app.foreground', fn)` 订阅，失败隔离计入熔断。
  - 发送前拦截：声明 `"before-send"` 并经用户显式授权后，通过 `ctx.dshGo.onBeforeSend(fn)` 返回 `{ allow, modifiedText?, warning?, confirmPrompt? }`；300 ms 硬超时 fail-open，禁止将普通文本改写为 `/` 斜杠命令。
  - 私有轻量 KV：`ctx.dshGo.storage` 提供全局与 `.session(sessionId)` 两级 `get/set/delete/list/clear`（单插件 1 MiB 配额，物理隔离于 `plugin-config`，卸载/删会话自动清理）。
- **声明式主题与离线画布**：
  - `contributes.themes`（≤ 2）：零代码纯 Token 主题包（`extends`、`seed`、`light`/`dark` 48 色键、`surface`、`bubble`），无需 JS 与资源文件。
  - `contributes.canvases`（≤ 2）：需声明 `"canvas"` 能力，指定包内静态子目录 `root` 与 `.html` `entry`（≤ 50 文件、单文件 ≤ 2 MiB、总计 ≤ 4 MiB，禁外链网络与 `eval`，建议配 `fallbackPanel` 供不支持画布的客户端降级），可用 `ctx.dshGo.canvas(id, { data, actions })` 互通数据与动作。
  - 在入口 HTML 中通过 `<script src="startup.js"></script>` 加载包内脚本。脚本先用 `window.dshCanvas.onInit(render)` 接收初始数据，再调用 `window.dshCanvas.ready()` 报告就绪。页面加载完成后有 5 秒握手时间。把 `invoke(actionId, payload)` 放到用户点按后的回调里。启动时调用会收到 `gesture-required`，这时宿主动作不会执行。

## 声音与字幕（v1.2，可选）

清单加 `"capabilities": ["audio", "voice", "micro", "overlay"]`（用哪几样写哪几样），`contributes` 加 `media: [{ id }]`、`micro: [{ id }]`、`overlays: [{ id, channel }]`（各 ≤ 2，id 和其他贡献不重复）；要用声音的按钮加 `"requires": ["audio"]`。

```js
ctx.dshGo.on('read', (scope) => [   // 同一 instance：App 当作一个会话
  { type: 'audio', op: 'play', instance: 'reading', src: 'media:speech', key: 'k1' },
  { type: 'voice', op: 'start', instance: 'reading' },
  { type: 'overlay', op: 'show', instance: 'reading', id: 'subtitle' },
])
ctx.dshGo.media('speech', async (scope, { key, signal }) => ({ body: wavBuffer, contentType: 'audio/wav' }))   // 整段，≤ 16 MiB，30 秒内
ctx.dshGo.micro('caption', { data: (scope, emit) => { emit({ text: '读到这里', progress: 0.3 }); return () => {} } })   // 只能 { text ≤ 240 字, progress 0–1 }
ctx.dshGo.onCapability((scope, { event }) => {})   // audio.ended / voice.speechStart / …；返回值不执行
```

慢的事（TTS）放在 `media` 里，不放在 `on` 里。App 负责：开口时先停播再通知、问用户能不能听、只在前台、声音结束后自动停听关字幕。没有 TTS 时可以像 `examples/plugins/dsh-go-example-readaloud` 那样合成占位音。

## 规矩

- v1 保留原样式；v2 可用文档列出的颜色、语义字号、字重、spans 和容器样式。不要写任意 CSS、字体文件、尺寸、透明度、渐变或动画参数；实际几何、可读色和内容边界仍由 App 决定。
- 文案短、全角标点；报错像人话（「剪贴板里没有文字」），不写英文异常。
- 不在视图、清单、代码里放密钥和令牌；读到的剪贴板 / 消息只用于这一次点按。
- 不在没有点按时做有副作用的事；`insert` 和 `replace` 永远不发送。
- 按所选视图版本的 schema 和组件目录写字段，用自带检查器验证；不要编造未支持的字段。完整说明在 App 仓库的 `docs/plugins/`。
