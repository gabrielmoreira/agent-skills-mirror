# runtime/ohos/net

HarmonyOS 无 WebAssembly 环境（Node 24.22.1 `--jitless`）下的 HTTP/HTTPS 传输与代理基础层。

## 原理与核心约定

- **绕开 llhttp WASM**：Node 24.22.1 内置 Undici 7.30.1 的默认客户端依赖 llhttp WASM，在无 JIT/WASM 下不可用；`dispatcher.mjs` 兼容内置 Undici 7 legacy 与锁定外部 Undici 8.11.2 Dispatcher 回调契约，底层交由 Node 内建 `node:http` / `node:https` 解析，`fetch.mjs` 保留原生 `Request`/`Response`/`Headers`/`FormData` 身份与 web stream 行为，无新增 npm 依赖。
- **平台门控**：`preload.mjs` / `dsh-preload.mjs` 及 `runtime/patches/ohos-network-transport.diff` 仅在真实 `process.platform === 'openharmony'` 或测试 preload 显式设置 `Symbol.for('dsh.go.ohos.sim') === true` 时生效，不读取旧 `DSH_GO_OHOS_SIM` 环境变量，不改变 Android 行为。
- **启动前置顺序**：产品宿主经 `runtime/ohos/preload.mjs` 先等待 `net/dsh-preload.mjs` 解析锁定 Undici 8.11.2 并建立安全全局 dispatcher 基底；若外部 Undici 先被载入则报 `ERR_OHOS_NET_BOOTSTRAP_ORDER`，缺失前置时 DSH 代理安装报 `ERR_OHOS_NET_BOOTSTRAP_REQUIRED`。全局代理卸载时准确恢复先前的 custom/prior dispatcher。
- **代理与直连边界**：
  - 默认仅在 `NODE_USE_ENV_PROXY === '1'` 时采纳环境代理，未设置或为 `0` 时显式传空 `proxyEnv`。
  - 回环目标始终走独立直连池（保留原有 `lookup`/CA/双栈选项）；`close()` / `destroy()` 同步关闭普通池与直连池。
  - `dsh-web-fetch-http` 保留原有公有 IP / NAT64 / 同源重定向校验并传入已验证 `lookup`；`dsh-http-proxy` 保留 `proxyForUrl`/`no_proxy` 与嵌套恢复逻辑，未设代理时也安装直连传输以支持原生 `WebSocket`。
  - 自定义 X.509 SDK 传入的显式 Undici Agent 原样保留，不被默认 dispatcher 覆盖。
- **超时与请求头语义**：默认连接 10s、响应头 300s、正文无进展 300s（背压暂停时停计，resume 后重计）；请求头独立复制并小写归一，拒绝非法/重复 `Content-Length`；只有显式 abort 设置 controller `aborted/reason`，传输错误交 `onResponseError` 保留 `RetryAgent` 重试语义；策略关闭后 `dispatch` 返回 `false` 并异步单次通知 handler。
- **查询参数**：沿用 Undici 的 `query` 序列化，保留数组的重复键与字符串编码；路径已有 `?` / `#` 时拒绝同时传 `query`，不静默丢弃其中一组参数。

## 已知原生规范缺口

1. **FormData 经 307/308 重定向**：未打补丁的官方 Node 24.22.1 会重算 boundary 导致与首跳 `Content-Type` 不匹配；鸿蒙专用 `libnode.so` 构建时通过 `runtime/ohos/node/patch-undici.mjs` 修正（见 `runtime/ohos/node/BUILD.md`）。
2. **正文阶段 falsy abort reason**：Node 24.22.1 原生 Fetch 会将正文读取期间的 `null`/`0`/`false` reason 替换为 `AbortError`。

## 测试命令

```sh
# 核心传输测试（需 Node 24.22.1 与 OpenSSL）
NODE=/path/to/node-v24.22.1/bin/node bash runtime/ohos/net/test.sh

# 严格 O0 仿真模式
NODE=/path/to/node-v24.22.1/bin/node \
OHOS_SIM_PRELOAD="$PWD/runtime/ohos/sim/preload.mjs" \
DSH_GO_OHOS_SIM_PLATFORM=openharmony \
bash runtime/ohos/net/test.sh
```
