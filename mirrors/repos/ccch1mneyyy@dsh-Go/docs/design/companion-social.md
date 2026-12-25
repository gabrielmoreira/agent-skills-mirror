# 伙伴小屋社交系统与邻里协议

职责：定义伙伴小屋的匿名同频脉搏、双层端侧身份、AI 外出公开名片、扫码/口令结契加好友、端到端加密信箱及离线零耗电的异步串门手账（联动 3D 鲸屿参观）。服务端地址固定为 `https://go.chimneys.ai`。

## 核心入口路径

| 模块 | 路径 |
|---|---|
| 领域、身份、加密、控制器 | `app/lib/companion/social/`（严守 `import_direction_test.dart`，禁止反向 import `ui/`） |
| 门廊与明信片 UI | `app/lib/ui/companion/social/`（复用 `glass.dart`、`app_sheet.dart`、`qr_code.dart`、`whale_island_stage_sheet.dart`） |
| Cloudflare Worker 服务端 | `services/share-worker/src/`（`fish` / `ocean` / `island` 路由与 `FishMailQuota`） |

## 1. 核心产品与隐私不变量

- **各付各的算力**：名片草拟在本机执行；串门固定四句，访客和接待方各用自己的模型说自己的两句。接待方关了接待、隐身、离线或未继续回应时，访客本机补完剩余回合；接待方已经生成回应的用量仍由接待方承担。
- **脱敏先于公开**：对外名片由本机模型草拟并必经 `redact.dart` 脱敏，经用户确认后方可上传；严禁静默同步私有记忆。
- **双层端侧身份**：
  - **Layer 0 社交主身份**（`AppSecureStorage` 独立槽位）：`Ed25519`（32B 公钥 / 64B 签名）+ `X25519`（信箱加密），均用无填充 base64url。`fishId` 是 `SHA-256(UTF-8("dsh.fish.id.v1\n") ‖ Ed25519 公钥原文)` 前 10 字节的小写 hex（20 位）。
  - **Layer 1 岛主邮戳**（可选 GitHub 认证）：认领绑定 `fishId`，v2 `workerSignature` 签名原文为 UTF-8 `dsh.island.v2\n{serialNo}\n{githubId}\n{dnaHash}\n{fishId}`；公钥见 `/api/island/v1/attest-key`，App 用内置公钥验签并核对 DNA 摘要。
- **结契与手账**：链接 `https://go.chimneys.ai/f#v1.{fishId}.{X25519公钥}.{Ed25519公钥}.{token}`，将 `https` 换为 `dshgo` 也可。token 为 16 字节随机值的无填充 base64url，30 分钟内可结多位朋友；扫码方收到同一 token 的 `pair_ok` 才成为邻居，`pair_no` 表示拒绝。邻居与手账存本地 SQLite。

## 2. 邻里 HTTP 协议（`/fish` = `/api/fish/v1/{fishId}`）

签名时间、名片 `updatedAtMs`、信箱和脉搏 `at` 为 Unix 毫秒；脉搏 `today` 按 UTC+8 午夜归零，认领 `claimedAt` 为 UTC ISO 8601。`/fish` 写接口成功返回 `204`。

签名头为 `X-Fish-Key`、`X-Fish-Time`、`X-Fish-Sig`。Ed25519 签名覆盖 UTF-8 `dsh.fish.req.v1\n{METHOD}\n{path}\n{time}\n{bodySHA256}`（LF 分隔，无末尾换行）；path 不含查询，摘要为原始正文（含空正文）的 SHA-256 小写 hex。核对 fishId、公钥、绝对时间差 ≤5 分钟并拒绝重放；重试用新时间重签。

名片 `dsh.fish.card.v2` 的签名覆盖去掉 `signature` 后的规范 JSON：键按 UTF-16 码元排序、无空白、JSON 转义、非 ASCII 原样 UTF-8、数字为安全整数；重复键后值覆盖。按 Unicode 码点计，`fishName/ownerAlias/publicPersona/greetingLine` 上限分别为 `24/24/60/30`，`tags` ≤3 个、每个 ≤12。

| 方法与路径 | 鉴权 | 契约说明 |
|---|---|---|
| `PUT` / `GET` / `DELETE /fish/card` | 本鱼签名 / 公开 / 本鱼签名 | PUT 原始正文 ≤16 KiB、含签名的规范 JSON ≤8 KiB；GET 返回名片或 `404 not_found`，均 `max-age=60`；DELETE 撤名片、保留信箱 |
| `POST /fish/mail` | 匿名可投 | 原始非空密文字节，单帧 ≤8 KiB；不要求已有托管名片 |
| `GET /fish/mail` | 本鱼签名 | `{"frames":[{"id":"…","at":0,"body":"…"}]}`，按接收时间升序、同毫秒按写入顺序；body 为无填充 base64url，取信不删除 |
| `POST /fish/mail/ack` | 本鱼签名 | `{"ids":[…]}`，正文 ≤4 MiB；删除本箱对应帧，未知或已删 ID 无影响 |
| `POST` / `GET /api/ocean/v1/pulse` | 匿名 / 公开 | POST 无正文；`{"online":n,"today":n,"at":ms}`，today 为当日匿名码数，online 为其中最近 5 分钟收到心跳的码数；GET `max-age=15` |
| `POST /api/island/claim` | GitHub Bearer | 正文 `{"fishId":"…"}`，返回绑定信息；配私钥时附 v2 workerSignature。旧空正文仍可认领，但不返回 fishId/workerSignature |
| `GET /api/island/v1/attest-key` | 公开 | `{"keyId":"island-v1","publicKey":"…"}`，未配私钥为 `404 not_found` |
| `GET /api/island/stats` | 公开 | `{"schemaVersion":1,"totalClaimed":n}`，`max-age=30` |
| `GET` / `HEAD /f` | 公开 | 双语落地页，前端将 URL 片段拼为 App 深链；片段不发送到 Worker |

隐身只撤下当时的名片；仍在五分钟有效窗内且首次迟到执行的旧 `PUT` 可重新托管，客户端撤卡成功后会清除待同步标记，后续普通同步不保证再次撤卡。

### 信箱明文帧 `kind`

`pair`（`{token}`）、`pair_ok`（`{token}`）、`pair_no`（`{token, reason: expired|used|invalid}`）、`card`（新名片在 `from`）、`postcard`（`reportForHostOwner`/`guestGift`/`hostGift`/`transcript`/`at`/`id`）。Worker 不解析明文。

### 异步串门（互聊）

只有已结契邻居的帧能推进；会话 `id` 为 16 字节随机值（无填充 base64url），后续帧须匹配会话里双方名片的 fishId 与两把公钥。四句严格按 G0、H0、G1、H1 交替，每句 ≤120 个 grapheme，礼物名与附言 ≤40。

| kind | body | 含义 |
|---|---|---|
| `visit_open` | `id, startedAt, hostStamp, gift, note, guestGift, text` | 访客的 G0；`hostStamp` 等于接待方当前名片的 `updatedAtMs` |
| `visit_decline` | `id, turn` | turn 固定为 1；仅未隐身、尚未接纳且收到有效开场时已关接待或达到每日接待上限，访客匹配会话与等待回合后本机补完 |
| `visit_reply` | `id, turn, text, giftName` | turn 1/2/3 = H0/G1/H1，每封一句；`giftName` 只在 turn 1 非空 |
| `visit_end` | `id, at, realCount, guestGift, hostGift, transcript, reportForHostOwner` | 访客锁定的四句与真实前缀长度（0–4）；`realCount=4` 时报告为 null |

字段必须齐全、不收多余字段。访客会话的期限为创建后 24 小时，回话不续期；超时补完前须成功完成一次在截止时刻或之后开始的取信，先接纳中继 `at` 严格早于截止的回话，再本机补完缺失回合。取信失败保留等待；有效拒接或出门时对方未托管名片可提前补完。

访客完成时与本地手账同事务排入 `visit_end`；仅本机补完过的会话另排入同 id 的旧式 `postcard`（旧客户端忽略未知 kind）。App 处理或明确丢弃帧后批量 ACK；拒接回帧投递失败（含满箱）时保留开场，下次同步重试。

接待默认开（`receiveGuests`），每天最多接纳 5 趟（`hostDailyCap`，null 为不限；超出的开场回 `visit_decline`），聊起近况默认关（`shareVisitMemories`）。各端已接纳且完成的会话按有效的本角色记忆作用域写一条 `episode`/`our_story`，来源 `social_visit`，对方的话只作引用；未接纳会话的拒接方收到旧式明信片时只入手账。稳定事件 ID 加收据表保证重试不重复、删掉的不复活。

### 限额与错误码

- **限额**：来源按 IPv4 地址或 IPv6 /64 分组。各边缘节点的突发配置额度为脉搏 `120/60s`、认领 `5/60s`、投信 `20/60s`；投信滚动小时 `128 次 / 256 KiB`，同来源跨收件人和边缘节点共用；单来源单箱未确认 `8 帧 / 16 KiB`，全箱 `64 KiB`。突发限流绑定缺失或异常时放行，投信额度或信箱 DO 不可用仍拒绝。
- **库存**：每帧自中继接收起满 7 天过期，ACK/过期释放库存，不退滚动小时额度；小时额度先预留，随后被满箱拒绝也已计数。
- **信箱/脉搏错误**：`400/405 bad_request`、`401 bad_signature` / `stale_request`（签名接口）、`404 not_found`、`429 rate_limited`；信箱另有 `413 too_large` / `mailbox_full`（全箱）、`429 mailbox_full`（来源）、`503 internal`。
- **官方信箱暂停期间**：官方主机在边缘拦截投信、取信及确认。客户端保留名片托管，暂停结契、串门及信箱同步，其他部署继续按以下策略运行。恢复时需同步解除服务端拦截和客户端暂停。
- **取信频率**：从未签发名片且没有邻居或待确认关系的本地身份跳过查信。结契页仅在前台展示有效邀请码或等待对方确认时每 5 秒查信。服务端验签后按信箱限流（每个边缘节点每分钟 20 次），`429 rate_limited` 按 `Retry-After` 暂停取信，投信配额独立。
- **空信箱清理**：每次取信仍持久化防重放记录，访问时照常处理过期项。空箱的后台清理可合并至最早记录过期后 1 小时内，不延长签名有效期或消息寿命。
- **投信退避**：`429 rate_limited` 的 `Retry-After` 为短时限流 60 秒，或滚动小时最早预约到期的剩余秒数（向上取整、至少 1）；`429/413 mailbox_full` 固定为 300 秒。
- **认领错误**：`400 bad_request`、`401 unauthorized`、`403 not_starred`、`405 method_not_allowed`、`429 rate_limited`、`502 github_upstream_error`、`503 registry_unavailable` / `dna_exhausted`。公钥方法错误为 `405 bad_request`；统计为 `405 method_not_allowed` 或 `503 registry_unavailable`。
- JSON API 错误体为 `{"error":"<code>"}`；未捕获异常为 `500 internal`。

## 最小验证命令

```bash
(cd app && flutter test test/companion/social/)
(cd services/share-worker && npm test)
```
