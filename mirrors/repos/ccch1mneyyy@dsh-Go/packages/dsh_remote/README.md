# dsh_remote

Pure-Dart client for [ds-harness-remote](https://github.com/liguobao/ds-harness-remote) (李国宝, MIT). It reaches a remote Host's DSH Harness API through the Server Relay, or directly over a WebRTC DataChannel (LAN / P2P / TURN) when the app supplies a WebRTC stack, end-to-end encrypted with `Noise_IK_25519_ChaChaPoly_SHA256` either way. The result is an ordinary `DshClient` from `package:dsh_client`, so chat, watch, approvals, models and keys work exactly as they do with the local engine.

Protocol coverage: Noise IK (`fixtures/crypto/v1/noise-ik.json`), control/negotiation (`fixtures/protocol/v1`), per-Host gateway discovery, Relay transport (Control WS & `transport.relay.attach`), WebRTC direct/LAN/TURN (`WebRtcTransport` via app-supplied `peerConnector` with automatic Relay fallback), chunked transfers, file receipts and binary workspace transfers, conversation snapshots, the per-session attention inbox (`attention.inbox.v1`), remote DSH Web, and QR device pairing v1.

## Quick start (Flutter app)

```yaml
dependencies:
  dsh_remote: {path: ../packages/dsh_remote}   # re-exports package:dsh_client
```

```dart
import 'package:dsh_remote/dsh_remote.dart';

// 1. Secrets go through your SecretStore (flutter_secure_storage).
class SecureStore implements SecretStore {
  final s = const FlutterSecureStorage();
  @override Future<String?> read(String k) => s.read(key: k);
  @override Future<void> write(String k, String v) => s.write(key: k, value: v);
  @override Future<void> delete(String k) => s.delete(key: k);
}

final account = RemoteAccount(
  secrets: SecureStore(),
  serverUrl: 'https://dsh.r2049.cn',   // default; any self-hosted origin works
  deviceName: 'Pixel 9 · DSH App',      // shown in the account's device list
  platform: 'dsh-app-android',
  clientVersion: appVersion,
);

// 2. Sign in (once; tokens persist and refresh themselves).
if (await account.currentUser() == null) {
  final login = await account.startLogin();          // QR / browser sign-in
  await launchUrl(login.loginUrl);                   // Custom Tab or browser
  final user = await login.result;                   // polls every 2 s
  // Self-hosted Server: await account.loginWithPassword(email, password);
}

// 3. Hosts.
final hosts = await account.listHosts();             // online, versions, fingerprint, trust

// 4. Connect: a ready DshClient (same API as local).
final client = await account.connectHost(
  hosts.firstWhere((h) => h.online),
  onState: (s) => ui.showConnection(s),              // connecting/connected/reconnecting/failed/closed
  confirmNewHost: (h) => ui.confirmFingerprint(h.name, h.fingerprint!),  // optional first-use prompt
);
final sessions = await client.listSessions();
client.watch(sessions.first.sessionId).listen(transcript.apply);
await client.prompt(sessionId, 'hi');
await client.close();                                // or account.logout()
```

## API surface

### `RemoteAccount`: one account on one Server

| Member | Notes |
|---|---|
| `RemoteAccount({required SecretStore secrets, Object? serverUrl, deviceName, platform, clientVersion, ...})` | `serverUrl` defaults to `https://dsh.r2049.cn`. It is normalized to an origin, and plain HTTP is accepted only for loopback or private hosts. Storage is partitioned by origin |
| `RemotePeerConnector? peerConnector` (settable), `onDirectFallback`, `directTimeout = 8 s` | The WebRTC stack for the direct path; `null` (the default) keeps every connection on the Relay exactly as before. Read at each (re)connect. The package has no WebRTC of its own: the app implements `RemotePeerConnection` (flutter_webrtc). `onDirectFallback` reports why a direct attempt fell back |
| `bool compactHistory` (settable, default `false`) | Captured per new `connectHost` client, then reconfigured on each authenticated reconnect when the Host declares `remote.history.compact.v1`. Changing it never changes an existing client's history mode or live streams; losing compact support on an existing compact client fails with terminal `HISTORY_MODE_CHANGED` rather than mixing cached formats |
| `Future<RemoteUser?> currentUser()` | Restores stored credentials. Returns `null` when signed out or when the refresh token has expired. `RemoteUser.provider` is the provider the device signed in with (`github`, `zhihu`, `password`, ...), or `null` for credentials stored before it was recorded |
| `Future<List<OAuthProvider>> loginProviders()` | Server-defined QR-capable providers (`github`, `google`, `zhihu`, ...). Empty on a self-hosted Server |
| `Future<RemoteLogin> startLogin({String? providerId})` | QR / browser sign-in that needs **no app URL scheme**. Fields: `loginUrl` (open it), `expiresAt`, `providerId`, `result` (a `Future<RemoteUser>`) and `cancel()`. Keep `result` alive while the Custom Tab is open; polling resumes when the app returns to the foreground. The one-time web token is used once to register this device and is never stored |
| `Future<RemoteUser> loginWithPassword(email, password)` | Self-hosted Server, or invited accounts on the hosted one |
| `Future<void> logout({bool revokeDevice = true})` | Closes the connection and revokes the device on the Server (best effort). Deletes the tokens, and also the identity when revoked. Host pins are kept |
| `Future<void> refresh()` / `Future<String> accessToken({forceRefresh})` | Refresh is normally automatic (60 s before expiry) and single-flight, because refresh tokens rotate and reusing an old one revokes the whole family |
| `Future<List<RemoteHost>> listHosts()` | Fetches every Host's descriptor in parallel to report the identity key and trust |
| `Future<RemoteHost?> resolveHost(hostId)` | Checks membership in the authorized directory and fetches only the selected Host's descriptor and presence. Returns null when absent |
| `Future<bool> supportsPairing()`, `resolvePairing(scan)`, `claimPairing(offer, {deepseekUserId})` | Device pairing v1 (scan the computer's QR, see below) |
| `Future<void> forgetHost(hostId)` | Drops a pin. Use it after the user confirms a legitimate Host reinstall |
| `Future<DshClient> connectHost(host, {onState, confirmNewHost, muxOptions, timeout = 30 s, tracer})` | See below |
| `Stream<RemoteConnectionState> connectionStates`, `connectionState`, `activeClient` | Follow whichever connection is currently active |
| `Future<void> close()` | Closes the active connection and the HTTP client |

`RemoteHost` fields: `id`, `name` (untrusted, escape it in the UI), `platform`, `online`, `harnessVersion` (DSH on the Host), `pluginVersion` (ds-harness-remote), `lastSeenAt`, `identityKey`, `fingerprint` (`ABCD EF01 2345`), `pinnedIdentityKey`, and `trust` (`pinned | unpinned | keyChanged | unknown`).

### `connectHost`

It returns once the first `$events` generation is ready. It throws `RemoteConnectException(failure)` in three cases: immediately for terminal failures, immediately for `HOST_OFFLINE`, and otherwise after `timeout`. Opening a connection does this:

1. Fetches the Host descriptor and checks the **pin**. The first connect pins the key, after `confirmNewHost` returns true when that callback is given; otherwise trust is on first use. A changed key always fails closed with `PEER_IDENTITY_MISMATCH`, before any socket is opened. Login, device and pin checks, and refresh stay on the account Server. HTTP 429 means rate limiting even when a response body suggests revocation; it must not rotate the device identity.
2. Discover the Host gateway on the account Server (`GET /api/v1/routing/hosts/{hostId}`). For standard and Pro, use the authenticated API origin and exact matching Control URL, not a hostname derived from a lane or node ID. A legacy standard route without endpoints and a missing discovery API retain the configured Server. An explicit missing device, offline Host, permission error or busy gateway is not a legacy response. Keep Control, its recovery and connection-specific TURN credentials on the selected gateway.

   Control WebSocket: `hello` → `connect.request` → `connect.accepted`. A refused token is refreshed and retried once. When `connect.accepted` carries a Relay assignment (Server and Host both on `transport.relay.attach`), the client opens the node's data WebSocket, sends `relay.attach` with the one-time ticket, waits for `relay.ready` and announces `transport.selected`. Ciphertext and the node's heartbeats then use that socket; the handshake stays on the Control socket. Without an assignment (self-hosted `apps/server`, Hosts before 0.6.0) everything stays on the Control socket.

   **Direct path** (with `peerConnector`): a direct-only ICE attempt comes first. A subsequent TURN-only attempt uses a new Control tunnel and relay-only ICE. If the last DataChannel never opened, Relay can use the same tunnel; if it opened before failing, Relay needs a new one. The negotiated WebRTC timeout is capped at 15 s. The client announces `transport.selected` before starting Noise, once, on the final path.
3. Noise IK as initiator. The Host's static key must equal the pin, and the prologue binds the connection and both device ids.
4. `harness.transport.describe`. The Host must declare `harness.remote.v3` (DSH 0.2.x Session V3). Older or ApiProxy-only Hosts fail with `HARNESS_VERSION_INCOMPATIBLE`. Messages start at 4 MiB. Only `remote.secure.16m.v1` and a matching `remote.secure.negotiate` response enable 16 MiB for this Noise session.
5. When `remote.history.compact.v1` is present, await encrypted `remote.history.configure({compact: compactHistory})` and verify its exact echo before exposing the session or opening streams. Unsupported Hosts receive no configuration RPC. The Host summarizes historical tool details only; live events, approvals and original records are unchanged. The first successfully negotiated mode stays fixed for one `DshClient` (including automatic reconnects), avoiding mixed full/compact transcript caches: an initially unsupported Host stays full even if it later gains the capability, while losing compact support ends a compact client with terminal `HISTORY_MODE_CHANGED`. Changing the preference or recovering from that error requires a new client and transcript. Wire reference: [upstream protocol §17](https://github.com/liguobao/ds-harness-remote/blob/479b94341c0d0de63846f21d0fcca26997d158d1/docs/protocol.md#17-capability).

Cache a successful route for five minutes per Server, account, client device and Host; reads do not renew it. The exact Control close `1013 / rediscover gateway` takes priority over lease recovery: discard the route and establish fresh Noise without counting the migration as a direct-path failure. Retryable setup failures also invalidate a cached route, even without a close hint.

A confirmed lease lets the client reconnect Control while an independent Relay socket or WebRTC DataChannel is still alive, without replacing Noise, RPCs or `$events`. Loss of the data plane or rejected recovery causes the mux to open a new tunnel and resync streams. A missing business RPC does not expire Control; the watchdog uses the negotiated heartbeat. Mutations with unknown outcomes are not replayed.

`session.networkDiagnostics` and `session.inspectNetwork()` expose selected-path timings and optional `peerNetwork` metadata (local/remote `RemoteIpVersion`, `RemoteIceProtocol`). Only the current selected candidate pair is used; missing/mDNS addresses remain unknown. No IP address, SDP, URL or credential is retained in these snapshots. ICE metadata does not describe the Control WebSocket or a Relay node's IP family. IPv6 private HTTP origins accept loopback, ULA (`fc00::/7`) and link-local (`fe80::/10`) literals; public IPv6 origins still require HTTPS. Address validation does not guarantee link-local routing or interface scope support.

### Connection state

```dart
enum RemoteConnectionPhase { connecting, connected, reconnecting, failed, closed }
class RemoteConnectionState { phase; hostId; RemoteFailure? failure; String? transport /* 'lan' | 'p2p' | 'turn' | 'relay' */; DateTime? at; }
class RemoteFailure { code; message; retryable; }
```

You can read it from `onState`, `account.connectionStates`, `client.remoteStates` or `client.remoteCarrier!.state`. The `DshClient` itself still reports `DshConnectionState`, and `watch()` still emits `ConnectionStateEvent`. Terminal remote failures map to `DshConnectionState.unauthorized`.

| `failure.code` | Kind | Suggested UI |
|---|---|---|
| `HOST_OFFLINE` | retrying | "Host offline" |
| `CONNECTION_FAILED`, `SECURE_CHANNEL_FAILED`, `RPC_TIMEOUT`, `TOKEN_EXPIRED`, `RATE_LIMITED` | retrying | "Reconnecting…" |
| `ACCOUNT_AUTH_REQUIRED` | terminal | Sign in again |
| `PEER_IDENTITY_MISMATCH` | terminal | Warn: the key changed; offer `forgetHost` only after explicit confirmation |
| `HOST_NOT_TRUSTED` | terminal | First-use confirmation declined |
| `CONNECTION_REPLACED` | terminal | "Used on another device"; offer to take over |
| `CONNECTION_REJECTED`, `MEMBERSHIP_REQUIRED`, `DEVICE_NOT_FOUND`, `DEVICE_REVOKED` | terminal | Host refused this phone / removed from the account |
| `HARNESS_VERSION_INCOMPATIBLE` | terminal | Update DSH (0.2.x) or the plugin on the Host |

A terminal failure **sticks**: the client stops reconnecting, so it never fights another device for the connection. After the user has fixed the cause, call `client.remoteCarrier!.reconnect()`.

### Differences from the local engine (same `DshClient` API)

| | Local `dsh web` | Remote tunnel |
|---|---|---|
| Endpoints | everything | `harnessRemoteAllowlist` separates unary calls and streams. Local eligibility does not imply support by the connected Host. Folder creation also requires `canCreateDirectory: true` from the current listing |
| Uplink stream items | yes | **no**: `MuxStream.supportsUplink == false` and `send()` throws `UnsupportedError` |
| Size | 300 MiB HTTP body | Calls above 2 MiB start on `harness.remote.transfer.*` (512 KiB chunks, 288 MiB maximum). Only explicit read operations can retry once on Host `RESPONSE_TOO_LARGE` with transfer support. Writes and unknown operations never replay |
| Binary results | multipart (rejected) | `workspaceFiles/readBytes`, `officeToPdf/render` return `data` as a base64 string |
| Tunnel failures | HTTP 401/403/404 | Host refusals (`RPC_TIMEOUT`, `RATE_LIMITED`, `TERMINAL_DISABLED`, ...) become `DshRemoteException` with `details.remote = true`. A lost connection or a local deadline becomes `DshTransportException`, meaning the outcome is unknown, so don't blindly retry mutations |
| Streams | unlimited | 16 per connection (Host limit) |
| `client.connection` | `DshConnection` | throws `StateError`; use `client.remoteCarrier` |

### Optional Host features

`listSessions()` still returns all sessions. `listSessionsFor` uses the top-level `archivedFilter` only on compatible Hosts, including through transfer. Without session events, Go refreshes visible foreground lists while connected. Plain `/compact` uses `remote.compaction.async.v1` where available. Persist the request before submitting; recover an accepted request without an operation ID for at most 120 seconds using the same ID. Once assigned, only observe or explicitly cancel the operation.

`speech/transcribe` defaults to 180 seconds plus transfer time for long recordings. An explicit deadline bounds the whole audio transfer. `speech/follow` is a stream, not a unary call. In Go, the user selects the connected Host explicitly in voice settings. Automatic phone recognition and switching Hosts do not grant permission to send audio to a new recognizer.

### Workspace file transfers

For a prompt, `tryStagePromptFile` can obtain a `fileUploads/upload` receipt bound to the receiving session. Only use a nonempty receipt in that session. Select a workspace upload before dispatch for files above 30 MiB or when the envelope needs unavailable transfer support. Only positive evidence of a missing endpoint permits switching paths afterwards; lost replies and missing receipts do not.

`client.uploadWorkspaceFile(sessionId, bytes, name: 'notes.md')` uses the top-level `workspace.upload.open/chunk/commit/abort` RPCs on one authenticated connection. Include the returned `path` in prompt text. Workspace uploads do not yield a `fileReceiptId`.

When the live Host advertises both `workspace.upload.v1` and [`workspace.upload.binary.v1`](https://github.com/liguobao/ds-harness-remote/blob/c93c528861d6384cb2c82fd13c2ba1764b202f5c/docs/protocol.md#L1872-L1888), the client negotiates binary chunks of up to 256 KiB and sends up to four at once. Each acknowledgement frees one slot. The optional `onProgress` callback counts acknowledged bytes for that file. Wait for the returned future before using the published path. Older Hosts keep sequential Base64 chunks of up to 64 KiB. In both cases the Host selects the chunk size. The client checks every acknowledgement before committing and never replays an interrupted upload in a different format.

There is no extra client-side 20 MiB cap. The carrier enforces the protocol's absolute **1 GiB** ceiling; the app retains its normal **200 MiB** attachment budget. The Host remains authoritative for its version/path-specific limits (20 MiB by default, up to 100 MiB for eligible Relay/TURN connections and 1 GiB for verified LAN/P2P), writable session workspaces, safe basenames and collision-safe publication. Failed transfers are aborted best-effort; no mutation is automatically replayed after a timeout or reconnect. A timed-out commit may already have published the file.

`workspace.read.binary.v1` and `workspace.download.binary.v1` are independent. `readFile` streams raw chunks to its consumer with backpressure; only `workspace.download.chunk.1m.v1` enables 1 MiB download chunks. Older Hosts and explicit ranges retain windowed reads.

Protocol reference: [ds-harness-remote `7487b22b`](https://github.com/liguobao/ds-harness-remote/blob/7487b22b1412ff49baa55489b19bf40c1897e850/docs/protocol.md), MIT.

### Conversation snapshots

`RemoteSessionTransfer(client.remoteCarrier!.session!)` binds session backup and restore to one live Noise connection. Check `canExport` and `canImport` independently (`session.transfer.export.v1` / `session.transfer.import.v1`). `openExport` accepts a session or workspace scope, `readSession` returns verified opaque gzip bytes, and `closeExport` releases the handle. Only one session (up to 8 MiB compressed) is buffered at a time; no plaintext temporary file is needed.

`restore` validates the saved length and SHA-256, uploads sequential chunks and awaits `beforeCommit` so the caller can durably record the target device, batch and request IDs. Cancellation or failure before commit aborts the handle. An unknown commit outcome raises `SessionImportOutcomeUnknownException`: retain the pending record and query `status` with the original device identity after reconnecting. `null` means unknown or expired, not permission to retry. A false `workspaceAttached` still means history was restored; show the returned conversation ID instead of importing again. Mutations are never replayed automatically. When commit or status reports `SESSION_TRANSFER_WRITE_FAILED` with `details.sessionId`, keep it separately as `partialSessionId` alongside the pending identity. It is neither a completed import nor permission to start over.

The app encrypts snapshots and its catalog in private storage, with the key in platform secret storage. Copies use backup-to-phone followed by switching hosts and restoring, because one client device can connect to only one Host. Attachments and workspace source files are not transferred. See the [upstream session-transfer protocol](https://github.com/liguobao/ds-harness-remote/blob/main/docs/protocol.md#跨机器会话传输).

### Remote DSH Web

`RemoteDshWeb(session)` uses the current live `dsh.web.v1` capability. `open()` returns a validated HTTPS tunnel root and operation-local grant; `takeExchangePage()` consumes the grant exactly once into a self-submitting form that the WebView loads at `exchangeBase` (same origin as the tunnel), so the POST to `/__remote/session` carries the tunnel's origin: a native POST (Android `postUrl`, iOS URLRequest) can send an opaque `Origin: null` that the Worker refuses. The same WebView then takes the session cookie and follows the 303 to `/`. Never put the grant into URLs, logs or persistent storage. Refresh uses a plain root GET, not the original POST.

`close()` stays on the original Noise session, serialized before a following open even across API instances. A failed or uncertain exchange is not replayed: obtain a new grant after closing. Trust the HTTPS root (including its port) assigned by `dsh.web.open` on the current authenticated Noise session, independently of the Control gateway. An explicit `trustedTunnelDomains` can narrow this. The WebView keeps the same scheme, host and effective port. `dshWebClockSkew` tolerates a phone clock up to 60 seconds ahead; the Worker enforces actual expiry. The form exchange, cookies, redirects and streaming still require real-device validation.

### Device pairing (scan the computer's code)

Upstream `docs/device-pairing-v1.md` and `docs/dsh-go-pairing-integration.md`, the phone side:

1. `parsePairingScan(text)` strictly parses the short code `https://<server>/pair#v1.<ticket>` (or the legacy JSON code) without opening it. Show `scan.origin` before sending anything there.
2. `resolvePairing(scan)` checks login discovery (`capabilities.devicePairing == dsh-pairing-v1`, plus `devicePairingQr == fragment-ticket-v1` for the short code) and resolves the ticket. Read-only on the Server. A code for another Server fails with `PAIRING_SERVER_MISMATCH` and its `origin`.
3. After the person confirmed the computer (name and the full `PairingDevice.fingerprint`), `claimPairing` claims with this device identity and returns `RemotePairing.verificationCode` (8 digits). The person types it into the computer; the phone never confirms for it.
4. `RemotePairing.result` completes once this phone's credentials are stored and the Host key is pinned; then `listHosts` / `connectHost` as usual. It fails with `PAIRING_CODE_REJECTED` (one attempt), `PAIRING_EXPIRED`, `PAIRING_CANCELLED`, `PAIRING_ACCOUNT_CONFLICT` (signed in to another account: those credentials are kept), `PAIRING_IDENTITY_MISMATCH`, or a Server code.

The claim, `mobile/status` and `mobile/cancel` POSTs carry `X-DSH-Pairing-Proof` over the exact JSON text sent; `resolve` sends only the ticket, without a proof (`pairingProof`, checked against the upstream fixed vectors in `test/fixtures/pairing/proof_v1.json`). A lost claim response is recovered by resending the same bytes. Polling (2.5 s) backs off on 429/503 and pauses with `RemotePairing.paused`. `deepseekUserId` is optional unverified metadata, never credentials.

## Security model

- The device identity (X25519) and tokens live only in `SecretStore`, under keys `dsh_remote.v1.<sha256(origin)[:24]>.{identity,credentials,pins}`. Passwords and web tokens are never stored or logged, and tracers redact tokens, Relay tickets and ciphertext. A Relay ticket is sent only on the node's data socket, never on the Control socket.
- Noise IK authenticates both sides against keys distributed by the Server. **E2EE does not protect against a malicious Server on first contact**: the first pin trusts the Server's descriptor, and the fingerprint is only 48 bits. Pins fail closed afterwards. Upstream Hosts auto-trust any client of the same account, so an account takeover equals Host access. There is no rekey yet (upstream roadmap).
- Replay protection: the Relay `counter` must equal the next Noise receive nonce. Duplicates, reorders, forgeries, bad fragments and unknown message types close the channel.

## Architecture

```
RemoteAccount ─ RemoteServerApi (REST /api/v1)
      │ connectHost
      ▼
RemoteTunnelCarrier (DshCarrier) ── DshClient / DshRpc / DshMux (package:dsh_client)
      │ RemoteHostSession per connection
      ▼
RemoteRpcClient (rpc.request/response/error, events, 128 pending, deadlines)
      ▼
SecureChannel (Noise IK initiator, DSHF fragments, ordered sends, fail closed)
      ▼
SecureHandshakeTransport ◀── RelayTransport (Control WS: hello, connect, handshake, ping/pong, signaling;
                         │    relay on the Control WS, or on the Relay node data WS when assigned)
                         ◀── WebRtcTransport (LAN / P2P / TURN: ciphertext on the DataChannel "dsh",
                                              signaling and handshake on RelayTransport's Control WS)
                                  ▼
                              RemotePeerConnection (implemented by the app over flutter_webrtc)
```

Nothing above `SecureHandshakeTransport` knows which path a connection took.

Performance: crypto is pure Dart (`cryptography` 2.9 ChaCha20-Poly1305 and X25519, `crypto` SHA-256/HMAC) and runs synchronously on the calling isolate. A desktop JIT runs it at about 55 MB/s, so a 4 MiB message costs about 75 ms each way. Chat traffic is negligible. Large image transfers on low-end phones may be worth moving to an isolate later.

## Tests

```bash
dart test                      # Noise vectors, protocol conformance, DSHF, RTCH, fake Server+Host(+WebRTC) carrier tests
tool/e2e/run_e2e.sh            # real stack, isolated temp HOME/DSH_HOME, loopback only, no prompts
```

`tool/e2e/run_e2e.sh` builds a self-hosted Server from `UPSTREAM` (default `../../.refs/ds-harness-remote-upstream`). It needs Node 22 or newer, npm, pnpm, access to the npm registry and Dart. The script installs `ds-harness-remote@0.6.13` in a temporary web profile, configures it to use the local Server, and disables Terminal, Codex, Cursor and ACP. Set `DSH_BIN` to choose the Host launcher. Set `PLUGIN_VERSION` for another release or `PLUGIN_SPEC` to use a packed tarball.

The script provisions a test account and starts `dsh web`. `test/live_remote_test.dart` then exercises session creation, updates, archiving, follow events, model and permission changes, provider keys, file transfers, reconnect and token rotation. No model prompts are sent.

- `RELAY_ATTACH=1` mounts a local Relay node on the temporary Server. Both sides must attach, answer a ping and exchange frames. Use a Host plugin and upstream protocol with Relay attachment support (0.6.0 or newer).
- `WEBRTC=1` enables the Server's native signaling. For older relay-only checkouts, the script applies `tool/e2e/patch-webrtc.mjs` to its temporary copy. The Dart VM still connects through the Relay.
- `WEBRTC=1 SERVE=1` keeps the stack running for `tool/e2e/p2p_emulator.sh`. The probe uses `flutter_webrtc` on Android and checks the actual transport on both peers. The Host normally installs `@roamhq/wrtc`. To exercise its bundled werift fallback, set `PLUGIN_OPTIONAL=0` with a pnpm version that supports omitting optional dependencies.

`bin/remote_probe.dart` is an interactive CLI: `--server`, `--email` (password in `DSH_REMOTE_PASSWORD`) or QR sign-in, `--state` file, `--create-session --cwd`, `--watch-seconds`, `--reconnect-test`, `--trace`. It never sends prompts.

Not covered live: TURN, WAN/NAT traversal, direct-failure Relay fallback, approvals and questions over `$events` (they need a model prompt; the fake-Host test covers them), the hosted `dsh.r2049.cn` QR flow (needs a real account; it matches the upstream Android and plugin code and runs against the fake Server), and physical-device behavior.

## License and attribution

Protocol, framing, validation and connection logic are ported from ds-harness-remote, Copyright (c) 2026 DSH Remote contributors, MIT. The full text is in [LICENSE-ds-harness-remote](LICENSE-ds-harness-remote), and each ported file names its upstream source. The Noise state machine is our own implementation, with the author's agreement, and is verified against the upstream golden vectors. Fixtures under `test/fixtures` are copied from upstream.

The optional Flutter app adapter bundles native WebRTC dependencies even when the direct-path preference is off. Attribution and bundled upstream notices are tracked in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) and `app/assets/licenses/webrtc-150.7871.04.md`.
