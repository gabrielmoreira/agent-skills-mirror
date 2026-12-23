# 网关盲中继（`dsh-go-relay/1`）

当手机与电脑不在同一局域网时，中继服务替双方牵线并盲转发加密字节流。中继不参与配对、不掌握设备身份密钥、也看不到任何明文：端到端的 `Noise_IK_25519_ChaChaPoly_SHA256` 握手、会话令牌和业务流（见 [桌面版](desktop.md)）全部装在二进制 WebSocket 帧里穿透。

实现位于 `services/gateway-relay/`：

- **Node 22 / Docker（自建）**：`services/gateway-relay/`，纯 Node 22 ESM，零第三方依赖，可离线运行并直接打成 `node:22-alpine` 镜像。
- **Cloudflare Workers + Durable Objects（无服务器免费层）**：`services/gateway-relay/cloudflare/`，零依赖纯 ESM + Web Crypto + WebSocket Hibernation API，与 Node 实现逐字节共享 `dsh-go-relay/1` 协议。

## 标识与路由

- **`keyHash`**：`base64urlNoPad(SHA256(hostPublicKey32Bytes))`，固定 43 个 URL 安全字符（`^[A-Za-z0-9_-]{43}$`）。中继按 `keyHash` 索引在线主机，不持久化公钥或设备表。
- **`BASE_PATH`**：可选子路径前缀（默认 `/`）。反向代理挂在子路径（例如 `/relay`）时，所有端点统一位于 `<base>` 之下。

| 方法 | 路径 | 用途 |
|---|---|---|
| `GET` | `<base>/healthz` | 健康检查，返回 `200` + `{"ok":true,"protocol":"dsh-go-relay/1"}`（`cache-control: no-store`） |
| `WS` | `<base>/v1/host?id=<keyHash>` | 主机控制长连接：注册、心跳、接收来电通知 |
| `WS` | `<base>/v1/dial?id=<keyHash>` | 拨号端数据连接：发起呼叫并等待主机接入 |
| `WS` | `<base>/v1/attach?id=<keyHash>` | 主机数据连接：持一次性票据与拨号端配对 |

## 线协议

文本控制帧均为 UTF-8 JSON 对象；数据透传阶段仅允许二进制帧（`opcode 0x02`）。

### 1. 主机注册（`/v1/host?id=<keyHash>`）

通过 X25519 临时挑战-响应证明调用方确实持有 `publicKey` 对应的私钥，防止第三方冒名顶替在线主机：

1. **主机 → 中继**：
   `{"type":"register","v":1,"publicKey":"<32B base64url>","auth?":"<可选令牌>"}`
   - 中继校验 `v === 1`、`publicKey` 解码后恰为 32 字节（且与 `?id` 一致，如携带）；若服务端配置了 `RELAY_TOKEN`，常量时间校验 `auth`。任一不符回 `{"type":"error","code":"unauthorized","message":"..."}` 并以 `4001` 关闭。
2. **中继 → 主机**：
   中继生成 32 字节随机 `nonce` 与一次性 X25519 密钥对，先对主机公钥做 X25519 协商并拒绝全零（低阶点）结果，再发送：
   `{"type":"challenge","nonce":"<32B base64url>","serverPublicKey":"<32B base64url>"}`
3. **主机 → 中继**：
   主机计算 `shared = X25519(hostPriv, serverPub)`（拒绝全零）与
   `proof = base64urlNoPad(HMAC-SHA256(shared, "dsh-go-relay/1:register:" + nonce + ":" + publicKey))`，发送：
   `{"type":"prove","proof":"<32B base64url>"}`
4. **中继 → 主机**：
   - 常量时间校验 `proof`；失败回 `{"type":"error","code":"auth-failed","message":"..."}` 并以 `4001` 关闭。
   - 成功则登记为该 `keyHash` 的在线控制连接：若已有旧连接，先切换映射再用 `4003`（`replaced`）关闭旧连接；随后回复 `{"type":"registered","v":1,"heartbeatMs":25000,"iceServers?":[...]}`（仅当服务端配置了 STUN/TURN 时携带 `iceServers`）。
5. **心跳**：
   中继每 `heartbeatMs` 发送 `{"type":"ping","t":<ms>}`；主机回 `{"type":"pong","t":<ms>}`（主机主动发 `ping` 时中继亦回 `pong`）。连续错过 2 个周期未收到回应，中继关闭连接（`4008`）并立即向等待该主机接入的拨号端返回超时。

### 2. 拨号与接入（`/v1/dial` + `/v1/attach`）

1. **拨号端 → 中继**（`/v1/dial?id=<keyHash>`）：
   `{"type":"dial","v":1,"target":"<keyHash>","auth?":"<可选令牌>"}`
   - 校验 `RELAY_TOKEN`（不符回 `unauthorized` / `4001`）与 `target` 格式（若带 `?id` 须一致）。
   - 主机不在线：回 `{"type":"error","code":"host-offline","message":"host is offline"}`，关 `4004`。
   - 超出待配对+活跃流配额（默认每主机 `64`、全局 `1024`）：回 `{"type":"error","code":"busy","message":"host is busy"}`，关 `4029`。
   - 在线且未超限：生成随机 `streamId`（16B base64url）与一次性 `ticket`（32B base64url，TTL 20 秒），经主机控制连接下发 `{"type":"incoming","streamId":"...","ticket":"..."}`。
   - 若 20 秒内主机未接入，或主机控制连接断开，中继向拨号端回 `{"type":"error","code":"timeout","message":"host did not answer"}` 并关 `4008`。
2. **主机 → 中继**（`/v1/attach?id=<keyHash>`）：
   `{"type":"attach","v":1,"streamId":"...","ticket":"..."}`
   - 该端点不重复校验 `RELAY_TOKEN`，凭一次性 256 位 `ticket` 鉴权。
   - 核验 `{keyHash, streamId, ticket}` 匹配且未过期，通过后**立即删除票据**（重放必拒）。无效回 `{"type":"error","code":"invalid-ticket","message":"..."}`，关 `4001`。
   - 有效则配对 `{dialerWs, hostDataWs}`，向两端同时发送 `{"type":"ready","streamId":"...","iceServers?":[...]}`（若配置了 STUN/TURN，每次配对均按当前时间新签发 `iceServers`；未配置时省略该字段以保持完全向后兼容）。

### 3. 可选 ICE / STUN / TURN 凭据下发

中继支持通过可选配置向两端提供 WebRTC P2P 打洞所需的 `iceServers`，且**绝不暴露静态密钥**：

- **配置项**：
  - `STUN_URLS`：逗号分隔的 STUN URL（仅接受 `^stuns?:` 协议头）。
  - `TURN_URLS`：逗号分隔的 TURN URL（仅接受 `^turns?:` 协议头）。
  - `TURN_SECRET`：coturn REST 认证（`use-auth-secret`）静态密钥，仅存于服务端环境变量或 Cloudflare Worker Secret，**永不下发给客户端、永不写入日志**。
  - `TURN_TTL_SEC`：临时凭据有效期（正整数秒，默认 `3600`，钳制在 `60..86400`）。
- **凭据生成（coturn 标准格式）**：
  - 配置了 `STUN_URLS` 时追加 `{ "urls": [...] }`。
  - 同时配置了 `TURN_URLS` 与 `TURN_SECRET` 时按流现签：
    - `expiry = floor(nowMs / 1000) + ttlSec`
    - `username = "${expiry}:${safeSubject}"`（`safeSubject` 取 `keyHash` 前 12 位安全字符）
    - `credential = base64(HMAC-SHA1(TURN_SECRET, username))`（标准 RFC 4648 Base64）
    - 追加 `{ "urls": [...], "username": "...", "credential": "..." }`。
  - 两者均未有效配置时返回空数组，线协议中**完全省略 `iceServers` 字段**。
- **下发位置**：
  - `registered` 帧（主机注册完成时）与 `ready` 帧（每条隧道配对完成时同时下发给 Host attach WS 与 Dialer WS，逐流新签）。

### 4. 二进制透传与背压

收到 `ready` 后，两条数据 WebSocket 进入盲透传状态：

- 仅原样转发二进制帧（`opcode 0x02`），不解析载荷内容；若收到文本帧以 `1003` 关闭发送方、`1000` 关闭对端。
- 单帧上限 **128 KiB**（`131072` 字节，足以容纳完整的 Noise 帧与流控分片）；超限以 `1009` 关闭发送方、`1000` 关闭对端。
- 背压阈值 **2 MiB**：若对端 socket 写缓冲 `writableLength > 2 MiB`，以 `4009` 关闭慢端、`1000` 关闭对端，避免慢连接拖垮中继内存。
- 任意一侧关闭，中继立即以 `1000` 关闭另一侧并回收流配额。

### 5. 错误与关闭码

| 关闭码 | 错误 `code` | 含义 |
|---|---|---|
| `1000` | — | 正常结束 / 对端已关闭 |
| `1001` | — | 中继优雅停机 |
| `1003` | — | 进入透传后收到非二进制帧 |
| `1009` | — | 单帧超过 128 KiB |
| `4000` | `bad-request` | 非法 JSON、协议字段或状态顺序错误 |
| `4001` | `unauthorized` / `auth-failed` / `invalid-ticket` | 令牌、挑战签名或一次性票据校验失败 |
| `4003` | — | 同一主机建立新控制连接，旧连接被替换（`replaced`） |
| `4004` | `host-offline` | 目标主机未在线 |
| `4008` | `timeout` | 握手、心跳或主机接入超时 |
| `4009` | — | 对端读太慢触发 2 MiB 背压断流 |
| `4029` | `busy` | 超出单主机或全局并发流上限 |

## 部署

### Node 22 / Docker（自建）

`services/gateway-relay/` 直接运行或容器部署：

```bash
cd services/gateway-relay
RELAY_TOKEN=<随机密钥> BASE_PATH=/relay PORT=8787 node bin/dsh-go-relay.js
# 或：
RELAY_TOKEN=<随机密钥> docker compose up -d
```

环境变量：`HOST`（默认 `0.0.0.0`）、`PORT`（默认 `8787`）、`BASE_PATH`（默认 `/`）、`RELAY_TOKEN`（可选）、`HEARTBEAT_MS`（默认 `25000`）、`MAX_STREAMS_PER_HOST`（默认 `64`）、`MAX_TOTAL_STREAMS`（默认 `1024`）、`STUN_URLS`（可选）、`TURN_URLS`（可选）、`TURN_SECRET`（可选）、`TURN_TTL_SEC`（默认 `3600`，钳制 `60..86400`）。

公网部署务必置于反代（Nginx / Caddy / Cloudflare Tunnel）之后终止 TLS，对外仅暴露 `wss://`：开启 WebSocket `Upgrade` 透传、关闭 `proxy_buffering`，并调大读写空闲超时（大于 `heartbeatMs` 的数倍）。

### Cloudflare Workers + Durable Objects（免费套餐部署）

`services/gateway-relay/cloudflare/` 提供零依赖、可直接一键部署到 Cloudflare Workers Free 套餐的完整实现（详见 [`services/gateway-relay/cloudflare/README.md`](../../services/gateway-relay/cloudflare/README.md)）：

```bash
cd services/gateway-relay/cloudflare
npx wrangler deploy
npx wrangler secret put RELAY_TOKEN   # 推荐：私有化中继
npx wrangler secret put TURN_SECRET   # 可选：搭配 wrangler.toml 中 TURN_URLS 使用
```

架构与运行时映射：

1. **Worker 入口分流（`src/worker.js`）**：
   - 支持可选 `BASE_PATH`；`GET`/`HEAD <base>/healthz` 直接在边缘返回 `200 {"ok":true,"protocol":"dsh-go-relay/1"}`（`cache-control: no-store`）。
   - `/v1/host`、`/v1/dial`、`/v1/attach` 校验 WebSocket 升级（非升级返回 `426`）与 `?id=<keyHash>`（43 位 base64url，非法返回 `400`），随后按 `env.RELAY_ROOM.get(env.RELAY_ROOM.idFromName(id))` 路由至对应主机的 `RelayRoom` Durable Object。
2. **每主机 Durable Object 与 Hibernation API（`src/relay-do.js`）**：
   - `wrangler.toml` 使用 `[[migrations]]` + `new_sqlite_classes = ["RelayRoom"]`，满足 Cloudflare Workers Free 套餐对 SQLite Durable Objects 的要求。
   - 所有 WebSocket 通过 `ctx.acceptWebSocket(server, [role])` 接入，并将注册状态、票据、心跳与隧道配对元数据序列化在 `ws.serializeAttachment(...)` 上；空闲主机休眠不消耗计费时长，唤醒后可无缝继续透传二进制帧。
   - 单实例 `alarm()` 统一驱动 15 秒握手超时、20 秒一次性票据过期与 25 秒主机心跳（连错 2 次以 `4008` 断开并取消待接拨号）。
   - 一次性票据在 `await constantTimeEqual` 后二次核验并同步切换状态，杜绝并发重放竞争；数据透传热路径零 `await`，严格保持二进制帧序与 128 KiB 帧上限（`1009` / `1000`）。
3. **纯 Web Crypto 实现（`src/crypto.js`）**：
   - 全量使用 `crypto.subtle`（X25519 PKCS8/SPKI DER 包装 + 全零共享密钥拒绝、SHA-256 `keyHash`、HMAC-SHA256 `computeProof`、SHA-256 摘要常量时间比对、HMAC-SHA1 coturn `buildIceServers`），零 `node:*` 依赖，在 Cloudflare Workers 与 Node 22 单测中均可原生运行。

## 安全边界

- **零知识**：中继不参与 Noise IK 握手，无法读取或篡改端到端密文，也不知晓设备配对口令或主机 HTTP 令牌。
- **最小暴露**：`/healthz` 不返回在线主机数或 `keyHash`；`RELAY_TOKEN` 与 `TURN_SECRET` 均不写入日志、`TURN_SECRET` 永不下发给客户端，仅按需签发短效 HMAC-SHA1 TURN 凭据。
- **传输加密**：生产环境必须使用 `wss://`；客户端仅对回环与私网地址放行明文 `ws://`。
