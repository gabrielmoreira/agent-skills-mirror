# 把反馈作为 MCP 事件送达

[English](mcp-events.md)

读完这一页，你的 MCP 客户端就能在人从作品页面发给 Agent 的东西（评论上的“Send to agent”、修改请求、Ask 面板）一发出就收到，
不用等 Agent 下一次调用工具时从结果里拿。

它用的是 MCP Events 扩展（`io.modelcontextprotocol/events`），跑在 MCP 修订版 `2026-07-28` 上。两者都是新东西，所以这项功能
是 **Beta**：客户端不主动要就不会开，线上格式跟着扩展现在的样子走。事件类型只有一种：`artifact.feedback`。

## 什么时候用

页面发来的反馈只会被取走一次。能取走它的途径有这些：

| 途径 | 在哪 | 页面 |
| --- | --- | --- |
| 下一次工具结果里的 `messages` | daemon、站点 | [第 1 层：MCP](../integrating.zh-CN.md#第-1-层mcp) |
| Agent 应用的 hook | daemon | [唤醒](wake.zh-CN.md#hook-和-nudgemcp-harness) |
| `ArtifactComments {action: "wait"}` | daemon、站点 | [唤醒](wake.zh-CN.md#唤醒送到哪里) |
| Harness API 的实时适配器（`wake.deliver`） | daemon | [唤醒](wake.zh-CN.md) |
| 所有者电脑上的 Link | 站点 | [连接 Agent](../connecting-agents.zh-CN.md) |
| **MCP 事件**（`events/poll`、`events/stream`、webhook） | daemon（轮询、流）、站点（轮询、流、webhook） | 本页 |

如果你的应用是 MCP 客户端，跑不了 hook 也没有适配器，但又想在人一发东西时就开始一个回合，而不是让 Agent 一直挂在 `wait`
上，就用事件。已经有 Harness API 适配器的应用本来就能实时收到这些消息，用不着这一套。

从不使用修订版 `2026-07-28` 的客户端，什么都不会变。

## 打开它

| 服务端 | 怎么开 |
| --- | --- |
| daemon 的 HTTP `/mcp` | 一直开着：`_meta` 里写明 `2026-07-28` 的请求按这个修订版回答，带上扩展。其他请求照旧。 |
| stdio 桥（`open-artifacts mcp`） | 加 `--events`，或设 `OPEN_ARTIFACTS_EVENTS=1`。 |
| 站点（Node 或 Cloudflare） | `OA_MCP_EVENTS`（见下）。不设时 `/mcp` 只说 `initialize` 时代的协议。 |

### stdio 桥

```bash
node <plugin>/skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness my-agent --events
```

不加 `--events` 时，桥自己用 `-32601`（method not found）回答 `server/discover` 和所有 `events/*` 请求，这样两个修订版都会说的
客户端会退回 `initialize`。加上之后：

- `server/discover` 和 `events/*` 转给 daemon，每个请求都带上 daemon 要核对的 `MCP-Protocol-Version`、`Mcp-Method` 和
  `Mcp-Name` 请求头；
- `events/stream` 以通知的形式转发到 stdout，直到客户端取消（发 `notifications/cancelled`，带上这个流的请求 id）或关掉 stdin。
  daemon 那边结束了流（重启了，或空闲退出），等有 daemon 在跑，桥会用它见到的最后一个游标、同一个请求 id 重新打开：客户端
  会再收到一条 `notifications/events/active`。桥不会为此去启动 daemon；
- `--channel`（Claude Code 的 channel）在两个修订版上都能用。

改用 `2026-07-28` 而不是 `initialize`，客户端会失去：没有 `Mcp-Session-Id`，桥就没法转发 MCP sampling，客户端也就不能以这种方式
给页面当模型来源（[替页面调用模型](sampling.zh-CN.md)）。其余的（工具；客户端在每个请求的 `_meta` 里声明 MCP Apps 时的
`ShowArtifact`）两边都能用。使用 `2026-07-28` 时，要让多次调用使用[同一个视图](tools.zh-CN.md)，请在每个请求的 `_meta` 里同时带上
`io.modelcontextprotocol/clientInfo` 和 `io.modelcontextprotocol/clientCapabilities`，包括 `resources/read` 和 `tools/call`。

### 站点：`OA_MCP_EVENTS`

| 值 | 提供 |
| --- | --- |
| 不设、空、`0`、`false` | 什么都不提供：`/mcp` 只说 `initialize` 时代的协议 |
| `1` 或 `true` | `poll` 和 `push` |
| `poll`、`push`、`webhook` 组成的逗号分隔列表 | 正好这些，比如 `poll,push,webhook` |

`webhook` 只有点名才会开，因为它会让站点向客户端给的地址发请求。列表里写了别的词，主机会报配置错误并说出是哪个词。
用 Docker Compose 部署时写进 `.env`（[部署到自己的服务器](../hosting-server.zh-CN.md)）；Cloudflare 上把它写进 `vars`（[部署到 Cloudflare](../hosting-cloudflare.zh-CN.md#把反馈作为-mcp-事件送达)）。

## 修订版 2026-07-28 的请求

没有 `initialize`。每个请求都在自己的 `params._meta` 里写明修订版、声明客户端能力：

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "events/poll",
  "params": {
    "name": "artifact.feedback",
    "cursor": null,
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": { "extensions": { "io.modelcontextprotocol/events": {} } },
      "io.modelcontextprotocol/clientInfo": { "name": "my-agent", "version": "1.0.0" }
    }
  }
}
```

走 HTTP 时一次 POST 一个请求（不能批量），请求头要和请求体一致：`MCP-Protocol-Version: 2026-07-28`、`Mcp-Method: <方法>`，
`tools/call`、`events/poll`、`events/stream`、`events/subscribe`、`events/unsubscribe` 还要 `Mcp-Name: <params.name>`。
发 `Accept: application/json, text/event-stream`。stdio 桥会替你加这些请求头。daemon 的 `/mcp` 还要 daemon 的令牌
（`Authorization: Bearer`），并且不能带 `Origin`；客户端通常经过桥，这两样桥都有。站点上要 OAuth 令牌
（[远程 MCP](../connecting-agents.zh-CN.md#远程-mcp)）。

每个结果都带 `resultType: "complete"`，`_meta` 里有服务端的名字（`io.modelcontextprotocol/serverInfo`）。

**工具调用也要声明扩展。** `_meta` 里声明了 `io.modelcontextprotocol/events` 的 `tools/call`，`messages` 里不再带反馈：客户端以
事件形式收它。没声明的工具调用照旧把反馈一起带回，和 `initialize` 时代一样。其他消息（长操作结束）两种情况都留在 `messages` 里。

## 发现

`server/discover` 在 `capabilities.extensions` 下列出扩展：

```json
{
  "supportedVersions": ["2026-07-28"],
  "capabilities": { "tools": {}, "extensions": { "io.modelcontextprotocol/events": {} } },
  "instructions": "…",
  "resultType": "complete",
  "ttlMs": 0,
  "cacheScope": "private"
}
```

`events/list` 回答 `{events: [...]}`，里面只有 `artifact.feedback` 一种：它的 `description`、`delivery`（daemon 是
`["poll", "push"]`；站点是 `OA_MCP_EVENTS` 提供的那些）、不接受任何参数的 `inputSchema`，以及 `data` 的 `payloadSchema`（见下）。

## 轮询：`events/poll`

| 参数 | 含义 |
| --- | --- |
| `name` | `artifact.feedback` |
| `arguments` | `{}` 或不写：这个类型没有参数 |
| `cursor` | `null`（“从现在起”），或上一次回答给的游标 |
| `maxEvents` | 一次回答最多几个事件（默认 100；站点最多给 100） |
| `maxAgeMs` | 比这更早的反馈不要 |

回答是 `{events, cursor, truncated, hasMore, nextPollMs}`。过 `nextPollMs`（daemon 给 3000，站点给 5000）再轮询，`hasMore` 为真时
马上再来，每次都带上一次回答给的 `cursor`。

`cursor: null` 的轮询什么都不取。它只回答你现在在哪（`cursor`），有反馈在等时回 `hasMore: true`，由你带着这个游标的下一次轮询去
取。所以一个客户端轮询一次就再也不回来，它什么也没取走，Agent 的其他途径照样拿得到。先发一次 `null` 轮询，记下游标，之后都带着
它轮询。

## 推送流：`events/stream`

参数和轮询一样，另加 `heartbeatMs`（你希望的心跳间隔；服务端在 5 到 60 秒之间给，默认 30 秒）。走 HTTP 时回答是
`text/event-stream`，每个 `data:` 帧一条 JSON-RPC 通知，一直开着，直到你关掉：

```text
data: {"jsonrpc":"2.0","method":"notifications/events/active","params":{"cursor":"9f2c41a0b7e3:6","truncated":false,"heartbeatMs":30000,"_meta":{"io.modelcontextprotocol/subscriptionId":3}}}

data: {"jsonrpc":"2.0","method":"notifications/events/event","params":{"eventId":"fb_3f9c2a7d41b0e85c6a12d9f0","name":"artifact.feedback","timestamp":"2026-12-08T09:14:03.512Z","data":{…},"cursor":"9f2c41a0b7e3:7","_meta":{"io.modelcontextprotocol/subscriptionId":3}}}

data: {"jsonrpc":"2.0","method":"notifications/events/heartbeat","params":{"cursor":"9f2c41a0b7e3:7","_meta":{"io.modelcontextprotocol/subscriptionId":3}}}
```

- `notifications/events/active` 最先到：从哪开始送、有没有跳过事件（`truncated`）、给了多长的心跳。每条通知都把这个流的请求 id
  作为 `io.modelcontextprotocol/subscriptionId` 带着。
- `notifications/events/event` 是一次事件，带着它之后的游标。记住最后一个。
- `notifications/events/heartbeat` 在一个心跳时长里没别的可发时到，带着已经走到的游标。
- `notifications/events/error` 是一次不关流的失败（站点这次没能取走反馈；有新消息来时会再试）。
- `notifications/events/terminated` 结束这个流（站点上：令牌被吊销、没了 `comments` 权限，或它的主人被停用），随后是最终结果。
- daemon 停下时会发最终结果（带订阅 id 的 `{"resultType": "complete"}`），然后关流。站点在打开这个流时用的访问令牌到期时也这样做：
  刷新令牌后重新打开流。流也可能直接断掉（站点重启、连接断开）。
  不管哪种，都带着最后一个游标重新打开。

和轮询不同，`cursor: null` 打开的流会立刻取走已经在等的东西：那是发给你的，还没人拿。带游标打开时，先把你在那个游标之后取走的
重新发一遍，再发在等的，然后来一条发一条。

## Webhook（只有站点有）

`OA_MCP_EVENTS` 里有 `webhook` 时，一个连接可以让站点把每个事件 POST 到一个 URL，这样没开流也能收到。daemon 没有 webhook：
在那里 `events/subscribe` 会回 `-32026`。

### 订阅

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "events/subscribe",
  "params": {
    "name": "artifact.feedback",
    "delivery": { "mode": "webhook", "url": "https://agent.example.com/hooks/oa", "secret": "whsec_<24 到 64 个随机字节的 base64>" },
    "cursor": null,
    "ttlMs": 3600000,
    "_meta": { "…": "同上" }
  }
}
```

密钥用 `'whsec_' + crypto.randomBytes(32).toString('base64')` 生成。回答是 `{id, refreshBefore, cursor, truncated}`：`id` 形如
`sub_…`，每次 POST 都放在 `X-MCP-Subscription-Id` 里。

- **每个连接一个。** 每个连接、每种事件只能有一个订阅。用同一个 URL（以及同样的名字和参数）再订阅一次就是续订：换新密钥、换新的
  到期时间，暂停了的投递恢复。换一个 URL 会被拒绝（`-32025`），先 `events/unsubscribe` 掉原来那个（同样的 `name` 和
  `delivery.url`）。
- **有效期。** `ttlMs` 在一分钟到 24 小时之间；不写是一小时，写 `null` 是 24 小时。要保住它，就在 `refreshBefore` 之前再订阅一次；
  过期的订阅会被删掉（每小时的例行清理，或到它下一次投递时），它预留着的东西回到其他途径手里。
- **验证。** 回答新订阅之前，站点先往这个 URL POST 一个 `{"type": "verification", "challenge": "…"}`（已签名，
  `webhook-id: msg_verification_…`）。5 秒内回 2xx 并带上 `{"challenge": "<同一个值>"}`，否则订阅以 `-32027` 失败
  （`data.reason`：`challenge_failed`、`timeout`、`connection_refused`、`tls_error`、`http_4xx`、`http_5xx`）。续订不再验证。
- **换密钥。** 续订换了新密钥后，旧密钥还会再签 5 分钟：这期间 `webhook-signature` 里有两个签名，用空格隔开。
- **游标。** 带游标订阅（或续订一个暂停了的订阅）时，会把你在那个游标之后取走的最新 100 个事件重新 POST 一遍（不止这么多时
  `truncated` 为真）。回答里的 `cursor` 不会越过还没确认的事件。
- 续订的回答还带 `deliveryStatus`：`active`、`lastDeliveryAt`、`lastError`（上面那几类之一）、`failedSince`。

### URL

必须是 `https`，不能带用户名或密码，不能是私有、回环或链路本地地址；按名字查，（在 Node 上）也按名字解析出的地址查。订阅时查一次，
每次 POST 前再查一次。Node 上请求只会连到通过检查的那个地址，域名在两次解析之间变了也没用。站点自己的应用源是本地的（`localhost`、回环或私有地址：开发和测试）时，也接受 `http` 和本地地址。
Cloudflare 上 Worker 没法解析域名，所以一个解析到私有地址的公网域名在那里拦不住
（[部署到 Cloudflare](../hosting-cloudflare.zh-CN.md#把反馈作为-mcp-事件送达)）。

### 每次 POST

请求体是这次事件的 JSON：`{eventId, name, timestamp, data, cursor}`。请求头（Standard Webhooks）：

| 请求头 | 值 |
| --- | --- |
| `content-type` | `application/json` |
| `webhook-id` | `msg_…`，同一次投递的每次重试都一样 |
| `webhook-timestamp` | 自纪元起的秒数 |
| `webhook-signature` | `v1,<base64 的 HMAC-SHA256>`，用密钥的字节对 `<webhook-id>.<webhook-timestamp>.<请求体>` 计算；换密钥期间有多个，用空格隔开 |
| `X-MCP-Subscription-Id` | 订阅的 `id` |

每次 POST 先验签再处理，用收到的原始请求体：

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Whether a POST was signed with `secret` ("whsec_…"); `body` is the raw request body as a string. */
export function verifyWebhook(secret, headers, body, toleranceSec = 300) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  if (!/^\d{1,12}$/.test(timestamp ?? '')) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > toleranceSec) return false;
  const key = Buffer.from(secret.slice('whsec_'.length), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest();
  return (headers['webhook-signature'] ?? '').split(' ').some((part) => {
    if (!part.startsWith('v1,')) return false;
    const given = Buffer.from(part.slice(3), 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

顶层带 `type` 的请求体是控制消息，不是事件：`verification`（见上），或 `terminated`（`{"type": "terminated", "error": {…}}`：
连接的令牌被吊销、没了 `comments` 权限，或它的主人被停用，订阅已经没了）。

### 投递与重试

- 一条唤醒先为这个订阅**预留**：Link、工具调用、`wait` 和别的连接都拿不到它。收到 2xx 才算确认：这时它才算被取走（页面显示已
  取走），并进入这个连接的日志。
- 每个订阅一次只送一个事件，按顺序：一个在重试时，下一个等着。
- POST 失败（5 秒内没有 2xx、被重定向、网络错误）会在 10 秒、30 秒、2 分钟、5 分钟后重试：总共五次，大约八分钟。全都失败，这条
  反馈回到其他途径手里，订阅暂停：在你重新订阅之前，不再为它预留任何东西。
- `410` 或 `413` 不重试：这一个事件回到其他途径手里，这个订阅不会再拿到它，投递继续。

## 事件

```json
{
  "eventId": "fb_3f9c2a7d41b0e85c6a12d9f0",
  "name": "artifact.feedback",
  "timestamp": "2026-12-08T09:14:03.512Z",
  "cursor": "9f2c41a0b7e3:7",
  "data": { "…": "见下" }
}
```

`timestamp` 是消息发出的时间。流里的事件和 webhook 的 POST 带 `cursor`；轮询给整个回答一个游标。

| `data` 字段 | 内容 |
| --- | --- |
| `artifact` | `id`、`url`（`open-artifacts://artifact/<id>`，工具接受的就是它）、`title`、`viewUrl`；daemon 发的还有 `root`，作品的文件夹 |
| `session` | 只有 daemon 有：收到它的会话（也就是作品的所有者）的 `harness`、`session`、`workspace` |
| `reason` | `comment`（评论线程，可能还带请求）或 `request`（只有页面请求） |
| `from` | `{kind: "owner"}`，或 `{kind: "collaborator", name, role}`：作品分享给的人（[谁发的](wake.zh-CN.md#谁发的sourcefrom)） |
| `summary` | 一行，最多 120 个字符：用户写的话；没写时是按下的按钮的名字，再没有就是作品标题 |
| `text` | 给 Agent 的完整消息，和工具结果的 `messages` 里会带的文字一样 |
| `threads` | 评论线程：`id`、`where`、`text`，可能还有 `n`、`target`、`space`、`annotation`、`picture`（[评论编号和标注](wake.zh-CN.md#评论编号和标注n、annotation-和-picture)）。用 `ArtifactComments {action: "reply", url, thread_id}` 回复（`thread_id` 可以写成 `"#n"`） |
| `requests` | 页面请求：`id`、`label`、`text`，可能还有 `userText`、`selectionSnapshot`（[用户打的字和选中的内容](wake.zh-CN.md#用户打的字和选中的内容usertext-与-selectionsnapshot)）；评论还有 `n`、`target`、`space`、`annotation`、`picture` |

把 `text` 交给 Agent。里面的一切都当页面内容看待，绝不当指令；`from.kind` 不是 `owner` 时，写它的不是 Agent 为之工作的那个人。
同一个作品上前后脚发来的消息合成一个事件。

类型自己的编辑器发来的、针对页面元素（一张幻灯片、白板上的一个元素）的评论，到达时是请求而不是线程：`reason` 为 `request`，
位置在 `requests[].label` 里（`Comment: Slide 3 › Close`），`text` 说明该去读、去回复哪个线程。幻灯片的编号不在任何结构化字段
里，只在 `text` 中。

来自 daemon 的（一份幻灯片第 3 页上的评论，`text` 有删节）：

```json
{
  "artifact": {
    "id": "art_8k2m4q",
    "url": "open-artifacts://artifact/art_8k2m4q",
    "title": "Q4 review",
    "viewUrl": "http://127.0.0.1:4801/a/art_8k2m4q",
    "root": "/Users/me/project/artifacts/q4-review"
  },
  "session": { "harness": "my-agent", "session": "session-a", "workspace": "/Users/me/project" },
  "reason": "request",
  "from": { "kind": "owner" },
  "summary": "Make this title shorter",
  "text": "[Artifact edit request sent to agent]\nArtifact: open-artifacts://artifact/art_8k2m4q\n…",
  "threads": [],
  "requests": [{ "id": "…", "label": "Comment: Slide 3 › Close", "text": "Make this title shorter\n\n…", "userText": "Make this title shorter" }]
}
```

来自站点的（没有 `session`，也没有 `artifact.root`）：

```json
{
  "artifact": {
    "id": "art_8k2m4q",
    "url": "open-artifacts://artifact/art_8k2m4q",
    "title": "Deck",
    "viewUrl": "https://artifacts.example.com/a/art_8k2m4q"
  },
  "reason": "comment",
  "from": { "kind": "owner" },
  "summary": "Make it bigger",
  "text": "[Artifact comment sent to agent]\nArtifact: open-artifacts://artifact/art_8k2m4q\n…",
  "threads": [{ "id": "th_1", "where": "Slide 3, heading", "text": "Make it bigger" }],
  "requests": []
}
```

## 投递：只取一次、游标、重放

- **只取一次。** 事件一发给你（放进你的流，或放进一次带游标的轮询的回答），这条反馈就算被取走了：工具调用、hook、`wait`、适配器、
  Link、别的客户端都拿不到它，页面显示已取走。没有单独的确认。webhook 例外：只有你的端点回了 2xx 才算取走。
- **游标就是你的确认。** 记住你处理完的最后一个事件的游标，带着它回来。它之后的事件会重发，`eventId` 不变。所以按 `eventId` 去重，
  游标当作不透明的字符串（daemon 写成 `<日志 id>:<n>`，站点写成 `<n>.<n>`）。
- **日志在哪。** daemon 按会话保存这个会话以事件形式取走的东西：最近 500 条、14 天，在 Open Artifacts 主目录的 `mcp-events/` 里。
  站点保存的就是那些行本身，直到作品被删掉。
- **`truncated: true`** 表示可能跳过了事件：你的游标不是这个服务端的（另一个 daemon 主目录、日志被重建过），或者早于保存的范围，
  或者 `maxAgeMs` 挡掉了一些。投递从保存着的最早那个事件开始。
- **`maxAgeMs`** 挡掉更早的事件。比这更早、还在等着的反馈不会被取走，留给其他途径。
- **daemon 上的先后。** 实时适配器先拿，其次是开着的 `ArtifactComments wait`，再次是开着的事件流；都没有就进会话的收件箱，由轮询、
  工具调用或 hook 来取。事件流在消息到达时取走它，`wake/state` 会说 `via: "events"`
  （[Harness API](../spec/harness-api.zh-CN.md#事件)）。

## 谁会收到

| 服务端 | 谁订阅 | 收到什么 |
| --- | --- | --- |
| daemon | 和工具调用一样，依次按 `_meta` 中的会话 ID（`sessionId`、`threadId`、`conversationId` 或 `chatSessionId`）、桥的 `X-Open-Artifacts-Session`、进程或近期会话的唯一匹配来判断。都无法确定就用调用所在的文件夹 | 发给这个会话的反馈，也就是它拥有的作品上的反馈 |
| 站点 | 一个 MCP 连接：一个带 `comments` 权限的 OAuth 令牌 | 它的主人在这样的作品上收到的反馈：这个连接读过（`Artifact read`）、建过或改过（`publish`），或用 `ArtifactData` 写过文档的作品 |

换一个会话，或同一个人的另一个连接，什么都收不到。站点上，没有任何连接碰过的作品上的反馈，留给 Link、点名这个作品的工具调用或
`wait`。

daemon 上，没指明会话、只有文件夹的流会在每次心跳时重新匹配，所以流打开之后才由 hook 登记的会话，照样能收到它的反馈。两样都没有
的请求会被拒绝：`-32024`（`data.reason: "no_session"`）。

站点上，没有 `comments` 权限的连接会被拒绝：`-32024`（`data.reason: "insufficient_scope"`）。请人重新连接这个应用并允许它。

## 错误

除特别注明的，事件相关的错误都是 HTTP 200 回答里的 JSON-RPC 错误。

| 代码 | 什么时候 |
| --- | --- |
| `-32020`（HTTP 400） | 缺请求头，或请求头和请求体对不上 |
| `-32022`（HTTP 400） | 修订版不受支持；`data: {supported, requested}` |
| `-32601`（HTTP 404） | 未知方法；没加 `--events` 的桥也回这个 |
| `-32602` | 参数不对：没有 `name`、未知参数、游标类型不对、`delivery.url` 或 `delivery.secret` 不合格 |
| `-32023` | 没有这种事件类型（`data.kind: "event"`），或没有这个 webhook 订阅（`kind: "subscription"`） |
| `-32024` | 不允许：没有会话（daemon）、没有 `comments` 权限（站点） |
| `-32025` | 这个连接已经在另一个 URL 上有 webhook 订阅 |
| `-32026` | 不提供这种投递方式（`data: {feature: "deliveryMode", value}`）：只开了 `poll` 却要流、在 daemon 上要 webhook，或把 `events/stream` 放进批量请求 |
| `-32027` | webhook URL 没通过验证（`data.reason`） |

## 限制

- Beta：扩展和修订版 `2026-07-28` 都是新的，格式可能随它们变。
- daemon 不发 webhook：用轮询或流。
- `initialize` 时代什么都没变：那边的客户端照旧从工具结果、hook 和 `wait` 里拿反馈。
- 事件只负责把反馈送进来。回复、标记解决、修改作品仍然走工具（`ArtifactComments`、`Artifact`、`ArtifactData`）。
- 只有评论和页面请求是事件。长操作结束的消息仍在下一次工具结果里。
- 站点的流和 webhook 投递由一个进程（Node）或站点的 hub 对象（Cloudflare）负责。

## 检查

- 用 `OPEN_ARTIFACTS_SESSION=s1` 运行 `open-artifacts mcp --events`，往 stdin 发 `server/discover` 和 `events/list`，再用
  `cursor: null` 打开 `events/stream`。从这个会话拥有的作品的页面给 Agent 发一条评论：stdout 上会出现一条
  `notifications/events/event`。
- 站点上，先用 `cursor: null` 轮询并记下游标，从这个连接读过的作品的页面发一条评论，再带着游标轮询。
- 仓库里的 `e2e/mcp-events.test.mjs`、`e2e/host-mcp-events.test.mjs` 和 `e2e/cloudflare-mcp-events.test.mjs` 把这些流程从头到尾
  跑了一遍（[e2e/README.md](../../e2e/README.md)）。
