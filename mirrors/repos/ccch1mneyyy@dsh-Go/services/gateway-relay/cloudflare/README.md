# dsh-Go Gateway Relay — Cloudflare Workers + Durable Objects

Zero-dependency `dsh-go-relay/1` blind WebSocket relay running on **Cloudflare Workers + SQLite-backed Durable Objects (WebSocket Hibernation API)** — compatible with the **Cloudflare Workers Free plan** (`new_sqlite_classes`).

零依赖 `dsh-go-relay/1` 盲中继的 Cloudflare Workers + Durable Objects 实现，采用 SQLite 迁移（`new_sqlite_classes`）与 WebSocket Hibernation API，可直接部署在 Cloudflare 免费套餐上。

完整协议规范见 [`docs/design/gateway-relay.md`](../../../docs/design/gateway-relay.md)。

## 一键部署 / Quick Deploy

```bash
cd services/gateway-relay/cloudflare

# 1. Deploy Worker + RelayRoom Durable Object (prompts Cloudflare login on first run)
npx wrangler deploy

# 2. (Recommended) Set a private RELAY_TOKEN so only your own devices can use this relay
npx wrangler secret put RELAY_TOKEN
```

Verify health / 验证健康检查：

```bash
curl -s https://<your-worker>.workers.dev/healthz
# {"ok":true,"protocol":"dsh-go-relay/1"}
```

> **提示 / Tip**: `*.workers.dev` 在部分网络环境下可能不稳定，建议在 Cloudflare Dashboard 中为该 Worker 绑定自定义域名（Custom Domain），并在 dsh-Go 桌面端与手机端填入 `https://<your-custom-domain>`。

## 可选配置 / Optional Configuration

在 [`wrangler.toml`](./wrangler.toml) 的 `[vars]` 中配置非敏感变量，敏感密钥通过 `wrangler secret put` 注入：

| Variable | Type | Default | Description |
|---|---|---|---|
| `BASE_PATH` | var | `/` | Optional subpath prefix when mounted under a shared domain (e.g. `/relay`) |
| `RELAY_TOKEN` | **secret** | _(unset)_ | Optional shared secret checked on `/v1/host` and `/v1/dial` (`npx wrangler secret put RELAY_TOKEN`) |
| `HEARTBEAT_MS` | var | `25000` | Server-to-host control heartbeat interval (ms) driven by DO `alarm()` |
| `MAX_STREAMS_PER_HOST` | var | `64` | Pending + active stream cap per host `keyHash` |
| `STUN_URLS` | var | _(unset)_ | Optional comma-separated STUN URLs (`stun:` / `stuns:`) |
| `TURN_URLS` | var | _(unset)_ | Optional comma-separated TURN URLs (`turn:` / `turns:`) |
| `TURN_SECRET` | **secret** | _(unset)_ | Optional coturn `use-auth-secret` static secret (`npx wrangler secret put TURN_SECRET`, never sent to clients) |
| `TURN_TTL_SEC` | var | `3600` | Ephemeral TURN credential TTL in seconds (clamped `60..86400`) |

## 本地测试与开发 / Local Tests & Dev

```bash
# Run pure Node 22 unit & Durable Object hibernation tests (zero dependencies)
npm test

# Local Cloudflare dev server (requires wrangler)
npx wrangler dev
```
