# 发布到公网：边缘公网托管、WebApp 改造与按需接入认证

自有域名托管与 Cloudflare 自定义正式地址需要 CLI 1.0.40 或更新版本；开始这两项操作前按主技能的安装指引核对当前 CLI。


按[托管与分享方式](../SKILL.md#选择托管与分享方式)确定需要公网部署，或维护已有公网应用时，执行下列**确认托管方式 → 适配与构建 → 发布并验证所选入口**全链路工作流。

## 托管模式说明

| 模式 | 适用场景 | 小程序入口 |
| --- | --- | --- |
| `tiana_site`（默认） | 标准 Tiana 托管（浏览器、管理后台、微信小程序） | 支持 |
| `cloudflare` | 发布到当前空间已连接的 Cloudflare Pages 账号 | 不支持 |
| `self_hosted` | 国内边缘节点；先用成员或受邀空间可访问的预览入口测试，正式上线绑定自有已备案域名 | 不支持 |

已有应用更新沿用当前模式。新建应用仅指定“公网发布”时，请用户先选择自有域名托管或 Cloudflare Pages。两种方式的前后端代码相同。

- 切换到任一公网模式后，微信小程序侧会隐藏该应用和以其为来源的模板。
- 业务页面仍然由 `tiana web publish WEB_ID --dir DIST_DIR` 发布至 Tiana 存储；日常前端改版无需再次调用公网托管 API，刷新页面即生效。

### Site App vs 公网 App 对照禁区表

凡要求“部署到公网 / 边缘公网托管”，严格按右两列实现，**禁止混用左侧 `tiana_site` 站内规范**（未明确要求公网发布时，默认走 `tiana_site` 站内托管，即使当前空间已连接公网托管账号也不要擅自切换为 `cloudflare`）：

| 维度 | Site App（`tiana_site`） | 公网 App（`--mode cloudflare` 正确写法） | 公网托管禁区（严禁使用） |
| --- | --- | --- | --- |
| 入口 HTML | `references/index.html` 宿主壳 | 标准浏览器根目录 `index.html`（含完整 `<head>` / `<div id="root">` / script） | 禁套用 `references/index.html` |
| 前端打包模式 | `csr-apps.md` Vite 库模式 + `export function mount()` | 标准 Vite SPA / 静态站点打包（正常挂载 `#root`/`#app`） | 禁用 `build.lib` 库模式或依赖宿主调用 `mount()` |
| 调用后端接口 | `backend-apps.md` 的 `context.functions.fetch` / `window.tiana.*` | 默认（推荐）：按第 4 节直连 `https://<fn-ep>` + 单实例 Token（带 Tiana 登录开 `--auth-token-export` 传 `X-App-Session`，公开页面按业务需要直接访问）<br>备选（需要同源 Cookie / 带登录态 WebSocket 或用户明确要求走边缘代理）：同源 `fetch('/api/...')` + `--proxy-route /api=FN_ID`（**不剥离 `/api` 前缀**） | 禁用 `context.functions.fetch`、`window.tiana.*` 或假设前缀被剥离；直连禁传 `credentials: 'include'` |
| 前端登录与登出 | `./_tiana/session` / `window.tiana.*` | `GET /_tiana/auth/me`、`GET /_tiana/auth/login?next=...`、`POST /_tiana/auth/logout`（自动写入 `__Host-app_session` Cookie） | 禁用 `./_tiana/session` 或手写控制台登录跳转 |
| 后端用户鉴权 | `function.CallerFromRequest(r)` / `caller.IsAppOwner()` | 启用内置 Tiana 登录时：请求内 `function.ReadConfig()` 读 `TIANA_WEB_ID`（**短 `data.id`，不含 `web-` 前缀**）+ `sdk-go/tianaauth` 离线验签；不启用内置登录时无需配置 | 禁用 `function.CallerFromRequest(r)`、`web-` 前缀 `instance_id` 或只在 `main()` 缓存配置 |
| 直连 SQLite（无 Function） | `window.tiana.connection()` | 同源 `POST /_tiana/db/v3/pipeline`（边缘 Secret 注入 `TIANA_DB_TOKEN`） | 禁把 SQLite Token 写入前端源码或只依赖 `window.tiana.connection()` |

---

## 第一步：WebApp 公网适配与按需认证改造

准备把已有（或新建）的 WebApp 部署到公网时，先核对以下四项改造（含后端 Function 时默认按第 4 项函数直连接入），不要原封不动直接上公网：

### 1. 静态 / SPA 入口改造
- 确认构建产物是独立静态目录（根目录必须有真实 `index.html`），资源引用使用相对路径或标准绝对路径，路由推荐 Hash 路由或标准 History SPA 路由（边缘入口对无扩展名路径自动 fallback 到 `/index.html`）。
- 清除对 Tiana Console/Site 专属内置登录态、小程序桥或仅空间内部可见 API 的强依赖。

### 2. 数据与接口层选择（不强制改 Function）
- **纯静态/无状态页面**：无需后端 Function，也无需 SQLite 代理。
- **原本直连 SQLite 的轻量应用（无需后端 Function 改造）**：边缘入口会自动为当前 WebApp 绑定的 SQLite 实例（`database_instance_id`）挂载同源代理 **`/_tiana/db`**（Endpoint Token 保存在边缘 Secret `TIANA_DB_TOKEN`，严禁将数据库凭据写进前端源码）：
  - 前端直接向同源 `POST /_tiana/db/v3/pipeline` 发送标准 Hrana v3 JSON 请求即可；
  - 执行 `tiana web hosting set WEB_ID --mode cloudflare` 或 `tiana web hosting entry WEB_ID` 时会自动刷新绑定数据库代理配置，无需额外新建 Function。
  - **边界提示**：直连代理 `/_tiana/db` 面向全站点共享同一套数据库凭据，不包含按用户行级隔离或写入权限校验。
  - **最小 `/_tiana/db/v3/pipeline` 请求示例**（Hrana v3 JSON；注意 `integer` 绑定值的 `value` 为十进制字符串）：
    ```json
    POST /_tiana/db/v3/pipeline
    Content-Type: application/json

    {
      "requests": [
        {
          "type": "execute",
          "stmt": {
            "sql": "SELECT id, title FROM items WHERE id = ?",
            "args": [{ "type": "integer", "value": "1" }]
          }
        },
        { "type": "close" }
      ]
    }
    ```
- **需要用户数据隔离、服务端写鉴权或私有业务逻辑的应用**：严禁依赖直连代理承担多租户隔离，应使用 `tiana-function` 创建并发布 Go 后端服务（在后端通过 `tianaauth` + `tiana-sqlite` 校验身份后读写 SQLite）；**默认建议按下方第 4 节采用浏览器直连 Function Endpoint，不配置 `--proxy-route`**（`tiana web functions set` 可选绑定便于控制台关联展示）。仅当需要同源 Cookie 透传、带登录态 WebSocket 或用户明确要求走边缘代理时，才将 Function 绑定到 WebApp、把前端请求改为同源 `/api/...` 并通过 `tiana web hosting entry WEB_ID --proxy-route /api=FUNCTION_ID` 配置反代。

### 3. 按需接入内置 Tiana 登录（Built-In Tiana Login）

内置 Tiana 登录在部署到公网托管模式时**默认开启**（`tiana_login_enabled = true`），按业务需要选择是否接入登录校验，避免全站强加登录门禁或全站裸奔写接口：
- **公开只读展示站点 / 无需区分用户的公共工具**：前端不调用 `/_tiana/auth/login`、后端不启用 `tianaauth.RequireUser` 即可保持公开访问。
- **需要用户身份、个人数据隔离、后台管理或受限写操作**：直接使用默认开启的内置登录，按下面前后端约定接入：

#### 前端接入（标准浏览器 `fetch`，同源 zero-config）
边缘入口在同源下挂有内置认证接口：
- `GET /__tiana_runtime.json`：返回 `{ web_id, mgr_base_url, tiana_login_enabled, auth_token_export, auth_endpoints }`，据此判断是否开启登录与登录入口。
- `GET /_tiana/auth/me`：返回 `200 JSON`，未登录为 `{ "logged_in": false }`，已登录为 `{ "logged_in": true, "principal_id": "...", "exp": 173... }`。
- `GET /_tiana/auth/login?next=<path>`：整页跳转发起 PKCE 登录确认（`/oauth/cf-web-consent`）；回调后在当前站点公网域名下种下 `HttpOnly; Secure; SameSite=Lax` 的 Host-Only Cookie `__Host-app_session`。
- `POST /_tiana/auth/logout`：退出登录并清理会话 Cookie。
- **默认函数直连模式**下，按下方「4. 函数直连模式（不走边缘代理）」开启 `--auth-token-export`，通过 `GET /_tiana/auth/token` 取回 compact token 并放入 `Authorization` 之外的 `X-App-Session` 请求头；仅在改用边缘同源代理（`--proxy-route /api=FUNCTION_ID`）时，调用同源 `/api/...` 由浏览器**自动携带 `__Host-app_session` Cookie**。

#### 后端 Go Function 验签（`github.com/tianacloud/sdk-go/tianaauth`）
- 在 Function 参数配置中写入明文参数 `TIANA_WEB_ID`，值**必须是 `web create` 返回的短 `data.id`（例如 `g5o4ufp3iwde`，不含 `web-` 前缀）**；**严禁填写 `instance_id`（`web-xxx`）**，否则 `tianaauth` 会因 `web_id` 不匹配返回 `401`。
- Function 运行时请在 HTTP handler / middleware **每次请求内**通过 `function.ReadConfig()` + `params.Get("TIANA_WEB_ID")` 读取该参数（不要只在 `main()` 启动时读取一次并缓存，这样参数更新无需重新编译即可生效；也不要用 `os.Getenv("TIANA_WEB_ID")`），再使用 `tianaauth.RequireUser(webID, mux)` 或 `tianaauth.New` + `Middleware` 离线验证签名、过期与 `web_id` 归属，并从 `tianaauth.PrincipalID(r.Context())` / `tianaauth.FromContext(r.Context())` 读取已认证 `principal_id` 作为数据归属键。具体代码见 `tiana-function` 的 `go-backend.md`。

### 4. 函数直连模式（不走边缘代理）

> **默认推荐 vs 备选边缘代理**：公网应用调用 Go Function 时，**默认建议采用本节的函数直连模式**（不走边缘代理、不配置 `--proxy-route`）。仅当需要同源 Cookie 透传、带登录态 WebSocket，或用户明确要求**「走边缘代理」「同源反代」**时，才改用边缘同源代理（`--proxy-route /api=FN_ID`）。

#### 共同前置要求（带登录与不带登录共用）
1. **签发单实例 Function Token**（Gateway 入口准入）：
   ```sh
   tiana token create FUNCTION_INSTANCE_ID --name "cf-direct-WEB_ID" --json
   ```
   **严禁**使用租户 Token 或 Group Token。Gateway 校验 `Authorization: Bearer <FUNCTION_TOKEN>` 后会剥离该请求头，不产生用户身份。（与数据库 Token、第三方密钥或租户/Group Token 等绝对禁止进入前端的后端私有凭据不同，该单实例 Function Token 仅作为前端访问此 Function 的公开入口凭据、不含用户身份，在函数直连模式下写入前端代码与 Git 是预期行为。）
2. **核对 Function CORS**：新建 Function 默认允许 `origins: ["*"]`、`headers: ["*"]`（Gateway 预检自动回显 `authorization`、`x-app-session`、`content-type`）。若手动收紧过 CORS，必须放行站点实际访问的 Origin（正式域名或自有域名托管的预览地址）、所需 HTTP 方法及 `Authorization`（接入内置 Tiana 登录时还必须包含 `X-App-Session`）。
3. **前端禁用跨域 Cookie**：直连请求统一设置 `credentials: 'omit'`。
4. **安全与路径边界**：直连绕过边缘前缀过滤，外部可访问该 Function 的任意路径——所有受保护路由必须在 Function 内显式鉴权，不要留未鉴权的内部路由；后端同样禁止调用 `function.CallerFromRequest(r)`。

#### 分支 A：函数直连 + 支持内置 Tiana 登录（需要登录态 / 按用户隔离数据）
- **边缘入口配置**（清空代理路由并启用会话令牌导出）：
  ```sh
  tiana web hosting entry WEB_ID --clear-proxy-routes --auth-token-export --json
  ```
- **前端写法**：`/_tiana/auth/me`、`/_tiana/auth/login?next=...`、`POST /_tiana/auth/logout` 保持同源调用；调用 Function 前先向同源 `GET /_tiana/auth/token` 取回 Ed25519 会话令牌并**仅缓存在页面内存中**（按 `exp` 提前 30 秒刷新，登出或收到 `401` 时清空缓存并重新引导登录），直连 Function 时同时带上 `Authorization` 与 `X-App-Session`：
  ```javascript
  const FUNCTION_BASE_URL = "https://<fn-endpoint>.ep.tianacloud.com";
  const FUNCTION_TOKEN = "<tiana token create 返回的单个 Function Token>";

  let sessionToken = "";
  let sessionExp = 0;

  function clearSessionToken() {
    sessionToken = "";
    sessionExp = 0;
  }

  async function getSessionToken(forceRefresh = false) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (!forceRefresh && sessionToken && sessionExp > nowSec + 30) {
      return sessionToken;
    }
    const res = await fetch("/_tiana/auth/token", { credentials: "same-origin" });
    if (res.status === 401) {
      clearSessionToken();
      location.assign("/_tiana/auth/login?next=" + encodeURIComponent(location.pathname + location.search));
      throw new Error("未登录或会话已失效");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) {
      throw new Error(data.error || "获取会话令牌失败");
    }
    sessionToken = data.token;
    sessionExp = typeof data.exp === "number" ? data.exp : nowSec + 300;
    return sessionToken;
  }

  async function callFunction(path, options = {}) {
    const appSession = await getSessionToken();
    const headers = {
      Authorization: "Bearer " + FUNCTION_TOKEN,
      "X-App-Session": appSession,
      ...(options.headers || {}),
    };
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(FUNCTION_BASE_URL + path, {
      credentials: "omit",
      ...options,
      headers,
    });
    if (res.status === 401) {
      clearSessionToken();
      location.assign("/_tiana/auth/login?next=" + encodeURIComponent(location.pathname + location.search));
      throw new Error("登录已失效，请重新登录");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "请求失败");
    return data;
  }

  async function logout() {
    clearSessionToken();
    await fetch("/_tiana/auth/logout", { method: "POST", credentials: "same-origin" });
    location.reload();
  }
  ```
- **Go 后端**：与边缘代理模式完全相同——配置短 `TIANA_WEB_ID`（不含 `web-` 前缀），每次请求内 `function.ReadConfig()` + `tianaauth.RequireUser(webID, mux)`。`tianaauth` 会自动识别 `X-App-Session` Header 并离线验签，无需改写后端代码。
- **边界提示**：开启 `--auth-token-export` 后 7 天令牌对前端 JS 可读，需防范页面 XSS；浏览器原生 `WebSocket` 无法在握手头附带 `X-App-Session`，带登录态的 WebSocket 建议仅对 `/ws` 保留 `--proxy-route /ws=FUNCTION_ID` 或改用首帧业务鉴权。

#### 分支 B：函数直连 + 应用不使用内置 Tiana 登录（公开免登录或业务自建登录）
- **边缘入口配置**（清空代理路由并关闭浏览器会话令牌导出）：
  ```sh
  tiana web hosting entry WEB_ID --clear-proxy-routes --auth-token-export=false --json
  ```
- **前端写法**：不调用 `/_tiana/auth/*` 接口，直接用 `credentials: 'omit'` 请求 Function Endpoint 并携带 `Authorization: Bearer <FUNCTION_TOKEN>`（若业务采用自建账号/JWT，再附加自定义业务头并确保 Function CORS 放行）：
  ```javascript
  const FUNCTION_BASE_URL = "https://<fn-endpoint>.ep.tianacloud.com";
  const FUNCTION_TOKEN = "<tiana token create 返回的单个 Function Token>";

  async function callPublicFunction(path, options = {}) {
    const headers = {
      Authorization: "Bearer " + FUNCTION_TOKEN,
      ...(options.headers || {}),
    };
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(FUNCTION_BASE_URL + path, {
      credentials: "omit",
      ...options,
      headers,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "请求失败");
    return data;
  }
  ```
- **Go 后端**：无需配置 `TIANA_WEB_ID`，也不要挂 `tianaauth.RequireUser`（公开接口直接处理请求；自建登录则在 Go 业务层自行校验业务请求头）。

---

## 第二步：准备所选托管方式

**自有域名托管**使用平台节点，直接进入构建发布，无需连接 Cloudflare。取得 `self_hosted.preview_url` 后，请应用成员或受邀空间内有分享名额的用户打开预览，验证静态页面、Function 和登录。将 `proxy_eip` 交给域名管理者配置已备案域名的 A 记录。绑定命令和状态查询如下：

```sh
tiana web hosting entry WEB_ID --domain DOMAIN --json
tiana web hosting status WEB_ID --json
```

分别检查 `dns_matched` 和 `tls_ready`。两项就绪后用浏览器访问 `production_url`。需要解绑时执行 `hosting entry WEB_ID --clear-domain`，恢复使用预览地址，原 EIP 保留。

**Cloudflare Pages** 仅此方式需要 Cloudflare 授权。用户已经在 Pages 绑定自定义域名时，执行 `tiana web hosting entry WEB_ID --domain DOMAIN --json` 登记正式地址；该操作不会重新部署 Pages。

公网托管账号连接归属于当前 Tiana 空间（同空间多个 WebApp 复用，可在 Console「空间管理 → 托管配置」（`/console/spaces?tab=cloudflare`）或 WebApp 详情页「分享 → 公网部署」（`/console/web/{web_id}?tab=templates`）管理）。Agent 执行发布前后需主动检查并引导连接，不要在遇到未绑定错误时直接退出：

1. 先检查绑定状态：
   ```sh
   tiana cf status --json
   ```
2. 若 `connected: false` 或 `needs_reauth: true`（或后续执行 `tiana web hosting set ... --mode cloudflare --json` 返回 **退出码 `3` 且错误码 `CF_NOT_CONNECTED`**）：
   - `tiana web hosting set WEB_ID --mode cloudflare --json` 会**自动发起 CLI OAuth 交接事务**并返回：
     - `data.handoff_url`（浏览器授权链接）
     - `data.tx_id`（交接事务 ID）
   - 若尚未进入部署阶段、需要提前发起绑定，可执行 `tiana cf connect --start --no-open --json` 获取同样结构；
   - **把 `handoff_url` 直接展示给用户**，请用户在浏览器中打开并登录托管服务账号完成 OAuth 授权（如果用户还没有对应账号，直接引导用户在跳转后的授权页免费注册并同意授权；如包含多个 Account，网页会提示勾选其中一个）；
   - 用户回复授权完成后，轮询确认终态：
     ```sh
     tiana cf connect --tx-id TX_ID --json
     ```
     确认 `status == "bound"`（退出码 `0`）后继续执行部署；若仍为 `pending` 或 `needs_selection`（退出码 `3`），提示用户完成页面最后一步确认后重试查询。
3. 也可随时管理连接：
   ```sh
   tiana cf disconnect --json
   ```

---

## 第三步：构建、发布并部署公网托管入口

以下命令中的 HOSTING_MODE 替换为已选的 self_hosted 或 cloudflare。仅更新已有应用的静态内容时，发布后验证当前入口即可。

### 路径 A：带后端 Function — 函数直连模式（默认推荐）

```sh
# 1. 创建（若尚未创建），签发单实例 Function Token，将 FUNCTION_BASE_URL 与该 Token 写入前端并构建 DIST_DIR
tiana web create "我的站点" --json
tiana token create FUNCTION_INSTANCE_ID --name "cf-direct-WEB_ID" --json

# 2. 发布构建目录（tiana web functions set 为可选绑定，便于控制台关联展示）
tiana web publish WEB_ID --dir DIST_DIR --json
tiana web status WEB_ID --json   # 确认已运行且存在可服务的 index.html

# 3. 启用 / 部署公网托管入口（未连托管账号时交互模式自动打开浏览器并等完成后续接，--json 模式按第二步返回 tx_id）
tiana web hosting set WEB_ID --mode HOSTING_MODE --json

# 4. 安装 / 更新边缘入口（不传 --proxy-route）
# - 支持内置 Tiana 登录：
tiana web hosting entry WEB_ID --clear-proxy-routes --auth-token-export --json
# - 应用不使用内置 Tiana 登录（公开免登录或业务自建登录）：
tiana web hosting entry WEB_ID --clear-proxy-routes --auth-token-export=false --json
```

### 路径 B：纯静态 / `/_tiana/db`，或按需启用边缘反代 Function（备选）

```sh
# 1. 创建（若尚未创建）并发布构建目录 DIST_DIR（确保包含 index.html）
# - 纯静态 / 仅边缘反代 Function（Web 不直连 SQLite）：
tiana web create "我的站点" --json
# - 新建直连 SQLite 的公网应用（传 --database-instance-id 时服务端要求同步指定 .js/.mjs --entry，
#   并在 Vite/构建配置中保留 assets/app.js 产物与 index.html 共存）：
tiana web create "我的站点" --entry assets/app.js --database-instance-id SQLITE_ID --json

tiana web publish WEB_ID --dir DIST_DIR --json
tiana web status WEB_ID --json   # 确认已运行且存在可服务的 index.html

# 2. 若选择边缘反代 Function：必须先在 WebApp 上绑定 Function（tiana web functions get/set）

# 3. 启用 / 部署公网托管入口
tiana web hosting set WEB_ID --mode HOSTING_MODE --json

# 4. 仅当按需或用户明确要求边缘反代 Function 时：安装 / 更新边缘反代入口
tiana web hosting entry WEB_ID \
  --proxy-route /api=FUNCTION_INSTANCE_ID \
  --json
```

常用补充命令：

```sh
# 清空已有反代路由（改为纯静态托管，保留内置登录）
tiana web hosting entry WEB_ID --clear-proxy-routes --json
```

说明：
- `--proxy-route PREFIX=FUNCTION_ID` 可重复传入（如同时传 `/api=fn_1`、`/api/ai=fn_2`，按路径段最长前缀匹配）；省略该参数时保留已有路由配置。
- 安装或更新入口成功后，自有域名托管尚未绑定域名时交付受门禁保护的 `preview_url` 与 EIP，已有正式入口时交付 `production_url`，并完成真实访问验收：
  - **函数直连模式（默认）**：检查 `/__tiana_runtime.json` 中 `auth_token_export` / `tiana_login_enabled` 与预期一致、`/api/...` 不再由边缘代理转发、Function 端 `OPTIONS` 预检返回 `204`（含 `Access-Control-Allow-Origin` 与 `authorization`/`x-app-session`），开启 Tiana 登录时直连无 `X-App-Session` 返回 `401`（带 CORS 头）；
  - **边缘反代模式（备选）**：静态首页返回 `200`、反代 API 正常响应、开启登录时匿名访问受保护 API 返回 `401` 而登录后正常。
