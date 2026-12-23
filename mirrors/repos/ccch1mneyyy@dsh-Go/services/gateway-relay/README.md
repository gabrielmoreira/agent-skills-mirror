# dsh-Go Gateway Relay (`dsh-go-relay/1`)

Zero-knowledge blind WebSocket relay for dsh-Go gateways. Pure Node 22 ESM with zero external dependencies.

Full protocol and Cloudflare Worker Durable Object mapping: [`docs/design/gateway-relay.md`](../../docs/design/gateway-relay.md).

## Quick Start (Node 22+)

```bash
node bin/dsh-go-relay.js
# or with options / env:
RELAY_TOKEN=your-secret BASE_PATH=/relay PORT=8787 node bin/dsh-go-relay.js
```

Verify health:

```bash
curl -s http://127.0.0.1:8787/healthz
# {"ok":true,"protocol":"dsh-go-relay/1"}
```

## Docker / Docker Compose

```bash
docker build -t dsh-go-gateway-relay .
docker run --rm -p 8787:8787 -e RELAY_TOKEN=your-secret dsh-go-gateway-relay
```

Or with Compose:

```bash
RELAY_TOKEN=your-secret docker compose up -d
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `HOST` | `0.0.0.0` | Listen address |
| `PORT` | `8787` | Listen port |
| `BASE_PATH` | `/` | Optional subpath prefix when mounted behind a reverse proxy (e.g. `/relay`) |
| `RELAY_TOKEN` | _(unset)_ | Optional shared secret required in `register` and `dial` messages (`auth`) |
| `HEARTBEAT_MS` | `25000` | Server-to-host control heartbeat interval in milliseconds |
| `MAX_STREAMS_PER_HOST` | `64` | Pending + active stream cap per host `keyHash` |
| `MAX_TOTAL_STREAMS` | `1024` | Global pending + active stream cap |
| `STUN_URLS` | _(unset)_ | Optional comma-separated STUN URLs (`stun:` / `stuns:`) included in `registered` and `ready` `iceServers` |
| `TURN_URLS` | _(unset)_ | Optional comma-separated TURN URLs (`turn:` / `turns:`), paired with `TURN_SECRET` |
| `TURN_SECRET` | _(unset)_ | Optional coturn `use-auth-secret` static secret used to mint ephemeral HMAC-SHA1 credentials (never sent to clients) |
| `TURN_TTL_SEC` | `3600` | Ephemeral TURN credential lifetime in seconds (positive integer, clamped `60..86400`) |

## Reverse Proxy Example (Nginx)

Terminate TLS at your reverse proxy (`wss://`), forward WebSocket upgrades, disable buffering, and keep long-lived timeouts:

```nginx
location /relay/ {
    proxy_pass http://127.0.0.1:8787/relay/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_buffering off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}
```

(Set `BASE_PATH=/relay` on the relay, or strip `/relay` in the proxy and leave `BASE_PATH=/`.)

## Cloudflare Workers + Durable Objects

A zero-dependency Cloudflare Workers + Durable Objects implementation (compatible with the Cloudflare Free plan via SQLite-backed DOs and WebSocket Hibernation) lives in [`cloudflare/`](./cloudflare/README.md).

## Tests

```bash
npm test
```
