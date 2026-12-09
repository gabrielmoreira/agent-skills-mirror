# Answering pages' model calls

[中文](sampling.zh-CN.md)

An artifact page can ask a model for text (the page capability `sample`). The person, never the page, picks which
model source answers: a key they saved in the model settings, or an agent app that is connected. After reading this your
app can be that source: it answers with its own model and its own quota, one model round at a time.

Your app does only the round. The daemon keeps everything else: the person's consent, the hourly limit, the answer
cache, the framing around the page's prompt, and the loop of page tool rounds. It hands you one round, you answer it,
and it decides whether another round follows.

## It is not your agent answering

A round is a fresh model call. It is not a turn of the session that owns the artifact:

- it has no conversation history: the turns in the round are the page's, nothing else;
- it has none of the session's tools: the only tools are the page's own, listed in the round, and with them you answer
  tool calls for the daemon to run in the page, never run them yourself;
- `session` and `workspace` in the round are for reference only (your logs, which account pays). Do not put the round
  into that session's transcript, and do not answer it as that session's agent.

## Add it with the kit

Pass `sample` to `createHarness`. `caps` is what `hello` declares as `caps.sample`; `run` answers one round.

```js
import { createHarness } from '@openartifactsai/harness-kit';

const oa = await createHarness({
  harness: 'my-agent',
  wake,
  sample: {
    caps: { tiers: ['default', 'quick'], stream: true },
    async run(round, { onText, signal }) {
      const reply = await myModel.stream({ system: round.system, turns: round.turns, maxTokens: round.maxOutputTokens, signal });
      let text = '';
      for await (const delta of reply) {
        text += delta;
        onText(delta);
      }
      return { text, stop: 'end', model: reply.model, usage: reply.usage };
    },
  },
});
```

Without `sample` the kit declares no `caps.sample`, and a `sample.create` that comes anyway is refused as an unknown
method (`method_not_found`), like any other.

### `caps`

| Field | Means |
| --- | --- |
| `tiers` | the model families you have a model for (`quick`, `default`, `complex`); left out, all three. A tier you do not list answers with `default`, and the page is told so |
| `images` | you take images on the final user turn |
| `tools` | you take `tools` and answer `toolCalls`; without it the daemon describes the page's tools in the text and reads the calls from your answer |
| `stream` | you send text while you write it (`onText`); without it the kit drops what `onText` gets |
| `inherit` | you can answer `tier: 'inherit'` with the model the session uses |

### The round

`run` gets `sample.create`'s params:

| Field | |
| --- | --- |
| `id` | the round's id |
| `session?`, `workspace?` | the session that owns the artifact, for reference only |
| `artifactId`, `artifact` | the artifact and its title |
| `system` | the system prompt: the daemon's framing around the page's prompt. Send it as your model's system prompt |
| `turns` | `{ role: 'user', content, images? }`, `{ role: 'assistant', content, toolCalls? }`, `{ role: 'tool', results }`; it starts and ends with a user turn, or ends with tool results |
| `tier` | `quick`, `default`, `complex` or `inherit` |
| `model?` | a model the page named and the person allowed |
| `effort?` | `low`, `medium` or `high` |
| `maxOutputTokens` | the output cap of this round |
| `tools?` | the page's tools (`name`, `description`, `inputSchema?`), only when you declared `caps.tools` |
| `lastRound?` | the last round: answer, call no tool. Tool calls you answer anyway are not run: your text ends the call |

### The answer

`run` resolves with `{ text, stop, toolCalls?, model?, usage? }`:

| Field | |
| --- | --- |
| `text` | the whole text of this round |
| `stop` | `end` (an answer), `length` (the output cap), `tools` (it called page tools, in `toolCalls`), `refusal` (the model declined) |
| `toolCalls?` | `{ id, name, input }` for each call, with `stop: 'tools'` |
| `model?` | your app's own name for the model that answered; usage shows it as it is |
| `usage?` | `{ input, output }` tokens, when your model reports them |

The kit checks that `text` is a string and `stop` one of the four; anything else answers a failed round.

### Streaming

Call `onText(delta)` with each piece as it is written: the delta, not the text so far. The kit sends each as a
`sample.delta` notification with the round's id, in order, before the answer. Empty pieces are dropped, and so is
everything once the round ended or was cancelled. Joined, the deltas should be the answer's `text`.

### Cancelling

`signal` aborts when the daemon cancels the round (`sample.cancel`: the page went away, the person stopped it, the round
took too long) and when the connection drops. Pass it to your model call so it stops spending tokens. After a cancel the
kit sends nothing more for the round: no deltas and no answer, whatever `run` does next.

The daemon waits `SAMPLE_ROUND_TIMEOUT_MS` (295 seconds) for a round, then cancels it.

### Refusing

Throw an error whose `code` says why, and the kit answers a JSON-RPC error with that `data.code`:

| `code` | When |
| --- | --- |
| `rate_limited` | your model or your account is rate limited right now |
| `unavailable` | your app cannot answer now (signed out, no model, offline) |
| `not_granted` | your app's own rules do not let it answer for this page |
| `session_expired` | your app's own sign-in or key was rejected (the person is told to sign in to your app) |
| `prompt_too_large` | the round does not fit your model's context |

Anything else you throw answers `data.code: "error"`, a failed round. The page sees its own error codes, never yours.

### Several rounds at once

Rounds of different calls, and of different artifacts, run at the same time: each has its own `id`, `onText` and
`signal`. A round whose `id` is already running is refused `invalid_argument`.

## Test it

The kit's fake daemon plays the daemon's side: `fake.sample(params)` sends `sample.create` and collects its deltas.

```js
import { startFakeDaemon } from '@openartifactsai/harness-kit/testing';

const fake = await startFakeDaemon();
const oa = await createHarness({ harness: 'my-agent', home: fake.home, autoStart: false, sample });
const round = fake.sample({ turns: [{ role: 'user', content: 'Say hello' }] });
assert.equal((await round.result).stop, 'end');
round.deltas;                                   // the sample.delta texts, in order

const slow = fake.sample();
slow.cancel();                                  // sends sample.cancel; slow.result rejects with code 'cancelled'
slow.answers;                                   // 0: nothing answered after the cancel
```

A round that fails rejects `round.result` with the error's `code` (`rate_limited`, …). `fake.sampleDeltas` keeps every
delta of every round.

[`examples/harness-node/sample.mjs`](../../examples/harness-node/sample.mjs) is a complete `run`: it forwards each round
to an OpenAI-compatible endpoint named by `HARNESS_NODE_MODEL_URL`, `HARNESS_NODE_MODEL` and `HARNESS_NODE_MODEL_KEY`,
and its test runs it against the fake daemon and a local stand-in for the endpoint.

## Without the kit

On the WebSocket the round is one call and two notifications ([reference](../spec/harness-api.md#samplecreate)). Declare
`caps.sample` in `hello`, then:

```text
daemon  → {"jsonrpc":"2.0","id":"d7","method":"sample.create","params":{"id":"r1","artifactId":"a1","artifact":"Quiz","system":"…","turns":[{"role":"user","content":"Hi"}],"tier":"default","maxOutputTokens":16000}}
adapter → {"jsonrpc":"2.0","method":"sample.delta","params":{"id":"r1","text":"Hel"}}
adapter → {"jsonrpc":"2.0","method":"sample.delta","params":{"id":"r1","text":"lo"}}
adapter → {"jsonrpc":"2.0","id":"d7","result":{"text":"Hello","stop":"end","model":"my-model","usage":{"input":12,"output":2}}}
```

A cancel is `{"jsonrpc":"2.0","method":"sample.cancel","params":{"id":"r1"}}`, after which you send nothing for `r1`. A
refusal is `{"jsonrpc":"2.0","id":"d7","error":{"code":-32000,"message":"…","data":{"code":"rate_limited","message":"…"}}}`.

Over the stdio bridge (`open-artifacts harness --stdio`) the messages are the same: declare `caps.sample` in your
`hello`, answer `sample.create`, send `sample.delta` notifications, and stop on `sample.cancel`.

A stdio host can answer a round whole: send no `sample.delta`, return only `text` and `stop: "end"`, and declare no
`tools` in `caps.sample`, so rounds carry no tool list (the daemon describes the page's tools in the round's text
and reads any call from the answer). A host that cannot stop a round may ignore `sample.cancel`:
the bridge stops waiting for that round and passes on nothing the host sends for it later.

## Other ways your app can answer

The daemon lists each agent app once as a model source, by the best way it has now, in this order:

1. **The adapter** (`sample.create`, above): streaming, page tools, cancel, usage.
2. **MCP sampling**: an MCP client that declares `sampling` in `initialize` is sent `sampling/createMessage`. The
   daemon gives such a client its own `Mcp-Session-Id`; the client opens `GET /mcp` with it (`Accept:
   text/event-stream`), the daemon writes its requests there, and the client POSTs its answers with the same session
   id. `open-artifacts mcp` does this for the stdio client it bridges. The round's turns become `messages`, its system
   text `systemPrompt`, its tier `modelPreferences` (hints and priorities), with `includeContext: "none"`. There is no
   streaming (the answer arrives in one piece), the usage counts calls only unless the client reports tokens, and the
   page's tools are sent as tool blocks only when the client declared `sampling.tools` (the daemon asks for them in
   text otherwise). Stopping a round sends `notifications/cancelled`; a client that refuses the request is
   `not_granted`. A permission records which client answered (the profile and its `clientInfo.name`); when another
   client answers for the same app later, the person is asked again, and the dialog names it.
3. **The command line**: a profile's `generate` names a program the daemon runs once per round, with its tools turned
   off (`isolation: "no-tools"`) or, for an app whose tools cannot all be turned off, read-only (`"read-only"`)
   ([profile](../spec/profile.md)). It is listed only when that program is on this computer. The person is told that
   it uses their plan with that app, and for a `read-only` one, that the program can still read files on this computer
   while it writes. A `read-only` source can be allowed for one artifact at a time only (never for a type or for all
   pages), and the dialog never picks it first while another source can answer. The shipped profiles of Claude Code
   and GitHub Copilot are `no-tools`; those of Cursor and Codex are `read-only`. When the program fails, the page hears
   only the code and fixed words (for example `upstream_error` and "Codex failed to answer."); the program's
   own words go to the daemon log and to the usage record's detail, never to the page.

`open-artifacts doctor --harness <name>` says which way your app answers by, or why it cannot. It only looks; it never
runs a model.
