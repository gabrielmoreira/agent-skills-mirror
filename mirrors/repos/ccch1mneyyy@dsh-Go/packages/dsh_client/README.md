# dsh_client

Pure-Dart client for the DeepSeek Harness `dsh web` API (current engine pin: DSH 0.3.0-rc.2; baseline capture fixtures in `test/fixtures/`).

## Layers

| Layer | Role |
|---|---|
| `DshCarrier` | Pluggable transport: unary calls plus links that multiplex logical streams |
| `DshHttpCarrier` (default) | `DshConnection` (launch-token login, cookie, `Host` override, no `Origin`), `POST /api/<endpoint>`, `/api/remote.mux` WebSocket |
| `DshRpc` | `call(endpoint, args)` → `{ok, value \| error}` |
| `DshMux` | `$events` ready handshake, generations, reconnect backoff, stream reopen/resync, pending approvals |
| `DshClient` | App API: `connect`, `listSessions`, `createSession`, `watch`, `prompt`, `cancel`, `history`, `respondApproval`, `answerQuestion`, `listModels`, `setModel`, `setProviderKey`, `archiveSession`, `watchWorkspaces`, `hostEvents`, `renameSession`, `setPermissionPreset`, `executeCommand`, `close`, ... |
| `ChatTranscript` | Optional reducer from events to chat items |

## Carriers

```dart
// Local engine (unchanged):
final local = await DshClient.connect(launchUrl: 'dsh web: http://127.0.0.1:3080/?token=…');

// Any other carrier, e.g. the encrypted remote tunnel from package:dsh_remote:
final client = await DshClient.connectCarrier(myCarrier);   // or DshClient.withCarrier(myCarrier)
```

A carrier implements:

- `call(endpoint, args)`: returns `RpcOk` / `RpcError` for Host outcomes and throws for carrier failures.
- `openLink(options)`: returns a `DshMuxLink`. The link delivers `{type: item|end|error, streamId, ...}` frames for streams opened with `open(streamId, endpoint, {args})`, implements `cancel(streamId)`, and reports its own death once through `onLost`.

`DshMux` does everything above a single link, so a new carrier gets reconnects, generations and `watch()` resync for free.

Carriers can also narrow the surface:

- `supportsUplink`: when false, `MuxStream.send` throws `UnsupportedError`.
- `allowsEndpoint` and `DshClient.supportsEndpoint` report local routing only. An older Host can still reject a method. For optional features use `client.isOptionalEndpointAbsent(error, endpoint)`, not a blanket catch for `METHOD_NOT_ALLOWED`.
- `DshCarrierRefusedException(code)`: a carrier throws it from `openLink` when only user action can help. The mux stops in `DshConnectionState.unauthorized` (like HTTP 401/403) until `mux.reconnect()`.

`listSessions()` includes archived rows and subagents. `listSessionsFor` requests a single partition if the carrier and Host can filter it; otherwise it returns the full inventory. Do not replace an all-session cache with a single partition.

`tryStagePromptFile` returns a session-bound receipt or `null` when it is safe to use a workspace path instead. A missing reply is an error, not a fallback signal. `readFile` can consume a binary download incrementally; existing carriers keep the previous HTTP and windowed reads.

`DshClient.connection` is only available on the HTTP carrier; it throws `StateError` otherwise.

## Tests

```bash
dart test -x live                                   # fixtures, transcript, fake HTTP Host, in-memory carrier
DSH_LIVE_URL='<dsh web launch URL>' dart test test/live_test.dart   # real dsh web, no prompts
dart run bin/probe.dart --url '<launch url>' --list-only
```
