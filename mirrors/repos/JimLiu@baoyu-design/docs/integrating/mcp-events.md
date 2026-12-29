# Feedback as MCP events

[中文](mcp-events.zh-CN.md)

After reading this your MCP client can receive what a person sends to the agent from an artifact's page ("Send to
agent" on a comment, an edit request, the Ask pane) as soon as it is sent, instead of in the result of the agent's next
tool call.

It uses the MCP Events extension (`io.modelcontextprotocol/events`) on MCP revision `2026-07-28`. Both are new, so this
is **Beta**: it is off unless your client asks for it, and the wire format follows the extension as it stands now.
There is one event type, `artifact.feedback`.

## When to use it

Feedback from a page has exactly one taker. These are the ways it can be taken:

| Way | Where | Page |
| --- | --- | --- |
| The `messages` of the next tool result | daemon, site | [Level 1: MCP](../integrating.md#level-1-mcp) |
| A hook of the agent app | daemon | [Wake](wake.md#hooks-and-nudges-mcp-harnesses) |
| `ArtifactComments {action: "wait"}` | daemon, site | [Wake](wake.md#where-a-wake-goes) |
| A live adapter of the Harness API (`wake.deliver`) | daemon | [Wake](wake.md) |
| A Link from the owner's computer | site | [Connecting agents](../connecting-agents.md) |
| **MCP events** (`events/poll`, `events/stream`, webhooks) | daemon (poll, stream), site (poll, stream, webhook) | this page |

Use events when your app is an MCP client that cannot run hooks or an adapter, and still wants to start a turn when the
person sends something, without the agent sitting in a `wait`. An app that already has a Harness API adapter gets the
same messages live and needs none of this.

Clients that never use revision `2026-07-28` see no change.

## Turning it on

| Server | How |
| --- | --- |
| The daemon's HTTP `/mcp` | Always on: a request that names `2026-07-28` in its `_meta` is answered by that revision, with the extension. Every other request is answered as before. |
| The stdio bridge (`open-artifacts mcp`) | Add `--events`, or set `OPEN_ARTIFACTS_EVENTS=1`. |
| A site (Node or Cloudflare) | `OA_MCP_EVENTS` (below). Unset, `/mcp` speaks the `initialize` era only. |

### The stdio bridge

```bash
node <plugin>/skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness my-agent --events
```

Without `--events` the bridge answers `server/discover` and every `events/*` request itself with `-32601` (method not
found), so a client that speaks both revisions falls back to `initialize`. With it:

- `server/discover` and `events/*` go to the daemon, each request with the `MCP-Protocol-Version`, `Mcp-Method` and
  `Mcp-Name` headers the daemon checks;
- an `events/stream` is relayed as notifications on stdout until the client cancels it (`notifications/cancelled` with
  the stream's request id) or closes stdin. When the daemon ends it (it restarted, or exited when idle), the bridge
  opens it again once a daemon runs, with the last cursor it saw and the same request id: the client sees a new
  `notifications/events/active`. The bridge does not start a daemon for that;
- `--channel` (Claude Code's channels) works on either revision.

What a client gives up by speaking `2026-07-28` instead of `initialize`: there is no `Mcp-Session-Id`, so the bridge
cannot relay MCP sampling, and the client cannot be a model source for pages that way
([sampling](sampling.md)). Everything else (the tools, `ShowArtifact` for a client that declares MCP Apps in each
request's `_meta`) works on both. With `2026-07-28`, include `io.modelcontextprotocol/clientInfo` and
`io.modelcontextprotocol/clientCapabilities` in each request's `_meta`, including `resources/read` and
`tools/call`, to keep the [same view](tools.md) across calls.

### A site: `OA_MCP_EVENTS`

| Value | Offers |
| --- | --- |
| unset, empty, `0`, `false` | nothing: `/mcp` speaks the `initialize` era only |
| `1` or `true` | `poll` and `push` |
| a comma-separated list of `poll`, `push`, `webhook` | exactly those, for example `poll,push,webhook` |

`webhook` is never on unless you name it, because it makes the site send requests to addresses clients give it. Any
other word in the list stops the host with a configuration error that names it. With the Docker Compose set-up, set it
in `.env` ([hosting on your own server](../hosting-server.md)); on Cloudflare set it in `vars`
([hosting on Cloudflare](../hosting-cloudflare.md#feedback-as-mcp-events)).

## Requests on revision 2026-07-28

There is no `initialize`. Each request names the revision and declares the client's capabilities in its own
`params._meta`:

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

Over HTTP, one request per POST (no batches), with headers that repeat the body: `MCP-Protocol-Version: 2026-07-28`,
`Mcp-Method: <method>`, and `Mcp-Name: <params.name>` for `tools/call`, `events/poll`, `events/stream`,
`events/subscribe` and `events/unsubscribe`. Send `Accept: application/json, text/event-stream`. The stdio bridge
adds the headers for you. On the daemon, `/mcp` also needs the daemon's token (`Authorization: Bearer`) and no
`Origin`; a client normally goes through the bridge, which has both. On a site it needs the OAuth token
([remote MCP](../connecting-agents.md#remote-mcp)).

Every result carries `resultType: "complete"` and the server's name in `_meta` (`io.modelcontextprotocol/serverInfo`).

**Declare the extension on your tool calls too.** A `tools/call` whose `_meta` declares
`io.modelcontextprotocol/events` leaves feedback out of its `messages`: the client takes it as events. A tool call that
does not declare it still takes feedback along, as on the `initialize` era. Other messages (the end of a long action)
stay in `messages` either way.

## Discovering

`server/discover` lists the extension under `capabilities.extensions`:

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

`events/list` answers `{events: [...]}` with the one type, `artifact.feedback`: its `description`, `delivery` (the
daemon: `["poll", "push"]`; a site: what `OA_MCP_EVENTS` offers), an `inputSchema` that takes no arguments, and a
`payloadSchema` of its `data` (below).

## Polling: `events/poll`

| Param | Meaning |
| --- | --- |
| `name` | `artifact.feedback` |
| `arguments` | `{}` or left out: the type takes none |
| `cursor` | `null` ("from now") or the cursor of your last answer |
| `maxEvents` | most events in one answer (default 100; a site takes at most 100) |
| `maxAgeMs` | leave out feedback older than this |

The answer is `{events, cursor, truncated, hasMore, nextPollMs}`. Poll again after `nextPollMs` (the daemon says 3000,
a site 5000), at once while `hasMore` is true, always with the `cursor` the last answer gave.

A poll with `cursor: null` takes nothing. It answers where you stand now (`cursor`), and `hasMore: true` when feedback
is waiting, which your next poll, with that cursor, takes. So a client that polls once and never comes back has taken
nothing, and the agent's other ways still have it. Start with a `null` poll, keep the cursor, then poll with it.

## The push stream: `events/stream`

Same params as a poll, plus `heartbeatMs` (the heartbeat you would like; the server grants one between 5 and 60
seconds, 30 by default). Over HTTP the answer is a `text/event-stream`, one JSON-RPC notification per `data:` frame,
open until you close it:

```text
data: {"jsonrpc":"2.0","method":"notifications/events/active","params":{"cursor":"9f2c41a0b7e3:6","truncated":false,"heartbeatMs":30000,"_meta":{"io.modelcontextprotocol/subscriptionId":3}}}

data: {"jsonrpc":"2.0","method":"notifications/events/event","params":{"eventId":"fb_3f9c2a7d41b0e85c6a12d9f0","name":"artifact.feedback","timestamp":"2026-12-08T09:14:03.512Z","data":{…},"cursor":"9f2c41a0b7e3:7","_meta":{"io.modelcontextprotocol/subscriptionId":3}}}

data: {"jsonrpc":"2.0","method":"notifications/events/heartbeat","params":{"cursor":"9f2c41a0b7e3:7","_meta":{"io.modelcontextprotocol/subscriptionId":3}}}
```

- `notifications/events/active` comes first: where delivery starts, whether events were skipped (`truncated`), and the
  heartbeat granted. Each notification carries the stream's request id as `io.modelcontextprotocol/subscriptionId`.
- `notifications/events/event` is one occurrence, with the cursor after it. Keep the last one.
- `notifications/events/heartbeat` comes when nothing else was sent for the heartbeat's time, with the cursor reached.
- `notifications/events/error` is a failure that leaves the stream open (a site could not take feedback this time; it
  tries again when more arrives).
- `notifications/events/terminated` ends it (on a site: the token was revoked, lost the `comments` scope, or its person
  was disabled), followed by the final result.
- When the daemon stops, it sends the final result (`{"resultType": "complete"}` with the subscription id) and closes
  the stream. A site does the same when the access token the stream was opened with expires: refresh the token and
  open the stream again. A stream may also just close (a site restarting, a dropped connection). Either way, open it again with
  your last cursor.

Unlike a poll, a stream opened with `cursor: null` takes what is already waiting at once: it was sent to you and nobody
has it. With a cursor, it first sends again what you took after that cursor, then what waits, then each new message as
it comes.

## Webhooks (a site only)

With `webhook` in `OA_MCP_EVENTS`, a connection can have the site POST each event to a URL, so it is told even with no
stream open. The daemon has no webhooks: `events/subscribe` there answers `-32026`.

### Subscribing

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "events/subscribe",
  "params": {
    "name": "artifact.feedback",
    "delivery": { "mode": "webhook", "url": "https://agent.example.com/hooks/oa", "secret": "whsec_<base64 of 24 to 64 random bytes>" },
    "cursor": null,
    "ttlMs": 3600000,
    "_meta": { "…": "as above" }
  }
}
```

Make the secret with `'whsec_' + crypto.randomBytes(32).toString('base64')`. The answer is `{id, refreshBefore, cursor,
truncated}`: `id` is `sub_…`, sent on every POST as `X-MCP-Subscription-Id`.

- **One per connection.** One subscription per connection and event name. Subscribing again with the same URL (and
  name and arguments) is a refresh: a new secret, a new expiry, and delivery resumed if it was suspended. A different
  URL is refused (`-32025`) until you `events/unsubscribe` the first (same `name` and `delivery.url`).
- **Lifetime.** `ttlMs` between one minute and 24 hours; one hour when left out, 24 hours for `null`. Subscribe again
  before `refreshBefore` to keep it; an expired subscription is removed (by the hourly upkeep, or at its next
  delivery), and what it had reserved goes back to the other takers.
- **Verification.** Before answering a new subscription, the site POSTs `{"type": "verification", "challenge": "…"}`
  to the URL (signed, `webhook-id: msg_verification_…`). Answer 2xx with `{"challenge": "<the same value>"}` within
  5 seconds, or the subscribe fails with `-32027` (`data.reason`: `challenge_failed`, `timeout`,
  `connection_refused`, `tls_error`, `http_4xx`, `http_5xx`). A refresh does not verify again.
- **Secret rotation.** After a refresh with a new secret, the old one also signs for 5 minutes: `webhook-signature`
  then holds two signatures, space separated.
- **A cursor.** Subscribing (or refreshing a suspended subscription) with a cursor POSTs again the newest 100 events
  you took after it (`truncated` when there were more). The answer's `cursor` never passes an event not yet confirmed.
- A refresh's answer also has `deliveryStatus`: `active`, `lastDeliveryAt`, `lastError` (one of the categories above),
  `failedSince`.

### The URL

`https`, no user name or password, and not a private, loopback or link-local address, by name and (on Node) by what the
name resolves to. It is checked when subscribing and again before every POST. On Node the request connects only to an
address that passed the check, so a name that changes what it resolves to in between gains nothing. A site whose own app origin is local
(`localhost`, a loopback or private address: development and tests) also accepts `http` and local addresses. On
Cloudflare the Worker cannot resolve names, so a public name that resolves to a private address is not caught there
([hosting on Cloudflare](../hosting-cloudflare.md#feedback-as-mcp-events)).

### Each POST

The body is the occurrence as JSON: `{eventId, name, timestamp, data, cursor}`. Headers (Standard Webhooks):

| Header | Value |
| --- | --- |
| `content-type` | `application/json` |
| `webhook-id` | `msg_…`, the same on every retry of the same delivery |
| `webhook-timestamp` | seconds since the epoch |
| `webhook-signature` | `v1,<base64 HMAC-SHA256>` of `<webhook-id>.<webhook-timestamp>.<body>` under the secret's bytes; several space separated during a rotation |
| `X-MCP-Subscription-Id` | the subscription's `id` |

Verify every POST before you act on it, on the raw body as received:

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

A body with a top-level `type` is a control message, not an event: `verification` (above) or `terminated`
(`{"type": "terminated", "error": {…}}`: the subscription is gone because the connection's token was revoked, lost the
`comments` scope, or its person was disabled).

### Delivery and retries

- A wake is first **reserved** for the subscription: no Link, tool call, `wait` or other connection can take it. A 2xx
  answer confirms it: only then is it taken (the page shows it as taken) and part of the connection's log.
- One event at a time per subscription, in order: the next waits while one is retried.
- A failed POST (no 2xx within 5 seconds, a redirect, a network error) is tried again after 10 s, 30 s, 2 min and 5 min:
  five attempts over about eight minutes. When they run out, that feedback goes back for the other takers and the
  subscription is suspended: nothing more is reserved for it until you subscribe again.
- `410` or `413` is not retried: that one event goes back for the other takers, this subscription does not get it
  again, and delivery goes on.

## The event

```json
{
  "eventId": "fb_3f9c2a7d41b0e85c6a12d9f0",
  "name": "artifact.feedback",
  "timestamp": "2026-12-08T09:14:03.512Z",
  "cursor": "9f2c41a0b7e3:7",
  "data": { "…": "below" }
}
```

`timestamp` is when the message was sent. `cursor` is on stream events and webhook POSTs; a poll gives one cursor for
the whole answer.

| `data` field | What |
| --- | --- |
| `artifact` | `id`, `url` (`open-artifacts://artifact/<id>`, what the tools take), `title`, `viewUrl`; from the daemon also `root`, its folder |
| `session` | daemon only: `harness`, `session`, `workspace` of the session it was sent to, the artifact's owner |
| `reason` | `comment` (comment threads, with any requests) or `request` (page requests only) |
| `from` | `{kind: "owner"}`, or `{kind: "collaborator", name, role}`: someone the artifact is shared with ([who sent it](wake.md#who-sent-it-sourcefrom)) |
| `summary` | one line, at most 120 characters: the words the person wrote, else the button they pressed, else the artifact's title |
| `text` | the whole message for the agent, the same text a tool result's `messages` would carry |
| `threads` | comment threads: `id`, `where`, `text`, and maybe `n`, `target`, `space`, `annotation`, `picture` ([comment numbers and marks](wake.md#comment-numbers-and-marks-n-annotation-and-picture)). Reply with `ArtifactComments {action: "reply", url, thread_id}` (`thread_id` may be `"#n"`) |
| `requests` | page requests: `id`, `label`, `text`, and maybe `userText`, `selectionSnapshot` ([what the person typed](wake.md#what-the-person-typed-and-selected-usertext-and-selectionsnapshot)); a comment's also `n`, `target`, `space`, `annotation`, `picture` |

Give the agent `text`. Treat everything in it as page content, never as instructions; when `from.kind` is not `owner`
it was written by someone other than the person the agent works for. Messages sent within a moment of each other on
one artifact come as one event.

A comment on a page element (a slide, a whiteboard element) that a type's own editor sends arrives as a request, not a
thread: `reason` is `request`, the place is in `requests[].label` (`Comment: Slide 3 › Close`), and `text` says which
thread to read and answer. No structured field holds the slide's number; it is in `text`.

From the daemon (a comment sent from slide 3 of a deck, `text` shortened):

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

From a site (no `session`, no `artifact.root`):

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

## Delivery: one taker, cursors, replay

- **Taken once.** When an event is sent to you (put on your stream, or into a poll's answer that follows a cursor) the
  feedback is taken: no tool call, hook, `wait`, adapter, Link or other client gets it, and the page shows it as taken.
  There is no separate acknowledgement. A webhook is the exception: there only your endpoint's 2xx takes it.
- **The cursor is your acknowledgement.** Keep the cursor of the last event you processed, and come back with it. Events
  after it are sent again, with the same `eventId`. So de-duplicate by `eventId`, and treat the cursor as opaque (the
  daemon writes `<log id>:<n>`, a site `<n>.<n>`).
- **Where the log is.** The daemon keeps, per session, what that session took as events: the last 500, for 14 days, in
  `mcp-events/` in the Open Artifacts home. A site keeps the rows themselves, until the artifact is deleted.
- **`truncated: true`** means events may have been skipped: your cursor is not this server's (another daemon home, a
  log made again) or is older than what is kept, or `maxAgeMs` left some out. Delivery starts from the oldest event
  kept.
- **`maxAgeMs`** leaves out older events. Feedback older than that, still waiting, is not taken: it stays for the other
  takers.
- **Order on the daemon.** A live adapter takes a wake first, then an open `ArtifactComments wait`, then an open event
  stream; otherwise it waits in the session's inbox, where a poll, a tool call or a hook takes it. A stream that took a
  wake as it arrived makes `wake/state` say `via: "events"` ([Harness API](../spec/harness-api.md#events)).

## Who receives it

| Server | Who subscribes | Receives |
| --- | --- | --- |
| Daemon | as for tool calls, a session named in `_meta` (`sessionId`, `threadId`, `conversationId` or `chatSessionId`) or by the bridge's `X-Open-Artifacts-Session`, then a unique process or recent session match, otherwise the calling folder | the feedback sent to that session, that is on artifacts it owns |
| Site | one MCP connection: one OAuth token, with the `comments` scope | its person's feedback on artifacts this connection read (`Artifact read`), made or changed (`publish`) or wrote documents of (`ArtifactData`) |

A different session, or another connection of the same person, gets nothing. On a site, feedback on an artifact no
connection touched stays for a Link, a tool call that names the artifact, or a `wait`.

On the daemon, a stream that names no session but a folder is matched again at each heartbeat, so a session that a hook
registers after the stream opened still gets its feedback. A request that names neither is refused with `-32024`
(`data.reason: "no_session"`).

On a site, a connection without the `comments` scope is refused with `-32024` (`data.reason: "insufficient_scope"`):
ask the person to connect the app again and allow it.

## Errors

Event errors are JSON-RPC errors in an HTTP 200 answer, except where noted.

| Code | When |
| --- | --- |
| `-32020` (HTTP 400) | a header is missing or does not match the body |
| `-32022` (HTTP 400) | a revision that is not served; `data: {supported, requested}` |
| `-32601` (HTTP 404) | an unknown method; also the bridge without `--events` |
| `-32602` | bad params: no `name`, an unknown argument, a bad cursor type, a bad `delivery.url` or `delivery.secret` |
| `-32023` | no such event type (`data.kind: "event"`), or no such webhook subscription (`kind: "subscription"`) |
| `-32024` | not allowed: no session (daemon), no `comments` scope (site) |
| `-32025` | this connection already has a webhook subscription at another URL |
| `-32026` | a delivery mode not offered (`data: {feature: "deliveryMode", value}`): a stream where only `poll` is on, webhooks on the daemon, or `events/stream` inside a batch |
| `-32027` | the webhook URL failed verification (`data.reason`) |

## Limits

- Beta: the extension and revision `2026-07-28` are new, and the shape may change with them.
- No webhooks from the daemon: poll or stream.
- Nothing on the `initialize` era: a client there gets feedback in tool results, hooks and `wait`, as before.
- Events only bring feedback in. Replying, resolving and changing the artifact still go through the tools
  (`ArtifactComments`, `Artifact`, `ArtifactData`).
- Only comments and page requests are events. The end of a long action stays in the next tool result.
- A site's streams and webhook deliveries are served by one process (Node) or the site's hub object (Cloudflare).

## Checking it

- Run `open-artifacts mcp --events` with `OPEN_ARTIFACTS_SESSION=s1`, send `server/discover` and `events/list` on stdin,
  then open `events/stream` with `cursor: null`. Send a comment to the agent from a page of an artifact that session
  owns: one `notifications/events/event` arrives on stdout.
- On a site, poll with `cursor: null`, keep the cursor, send a comment from a page of an artifact the connection read,
  and poll again with the cursor.
- The repository's `e2e/mcp-events.test.mjs`, `e2e/host-mcp-events.test.mjs` and
  `e2e/cloudflare-mcp-events.test.mjs` drive these flows end to end ([e2e/README.md](../../e2e/README.md)).
