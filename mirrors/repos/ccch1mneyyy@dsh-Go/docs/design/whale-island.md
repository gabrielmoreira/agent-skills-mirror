# 鲸屿 3D 微缩盒庭（Whale Island）

> 2026-12-07。围绕「设置 › 关于」GitHub Stargazer 收藏仪式打造的千人千面程序化 3D 微缩盒庭架构设计：涵盖 9 维约束程序化 DNA 协议、Cloudflare Durable Object 全球顺序发号与 DNA 查重服务、纯离线 Three.js + CC0 KayKit 渲染内核，以及 Flutter 静态 WebP 缓存与按需 WebView 生命周期。

## 0. 结论

- **关于页零常驻显存，按需进入 360° 盒庭。** 关于页静止时只渲染本地缓存的静态 WebP 预览图或轻量纯 Flutter 微缩收藏卡片（零常驻 WebView / WebGL 开销）；点开 `WhaleIslandStageSheet` 时才拉起 `127.0.0.1` 随机端口 + 单次令牌的本地回环服务托管纯离线单文件 `app/assets/whale_island/index.html`，退出立即调用 `window.__WHALE_API__.dispose()` 并关闭端口。
- **9 维约束程序化 DNA：千人千面且严格零穿模。** `WhaleIslandDNA v1`（`schemaVersion: 1`）由 `6 themes × 4 layouts × 3 windows × 8 whalePalettes × 5 whaleAccessories × 6 accentPalettes × 4 plants × 4 heroProps × 3 moods = 829,440` 种完整组合构成（其中不含初始时段 `defaultMood` 的 8 维空间与物件形态组合为 `276,480` 种）。4 套家具布局均采用预校验插槽坐标，杜绝随机堆砌导致的穿模或悬空。
- **Cloudflare SQLite Durable Object 权威顺序发号与全局查重。** 增量扩展现有 `services/share-worker`（`https://go.chimneys.ai`），新增 `WhaleIslandRegistry`（`v3` SQLite DO 迁移）。服务端仅对经 GitHub `GET /user/starred/ccch1mneyyy/dsh-go` 返回 `204` 实锤的账号按顺序颁发全局递增 `serialNo`（`1, 2, 3, ...`）并在 `attempt = 0..63` 碰撞规避后锁定唯一 `dnaHash`；同一 `github_id` 重复认领绝对幂等（仅刷新改名后的 `github_login`，永不变号、不变房）。
- **先预览种草、零写权限一键点 Star 转化。** 严守零 write scope 隐私底线（复用工坊零权限 GitHub OAuth App，绝不申请 `public_repo` 等仓库写权限）。未点星用户同样可在关于页预览卡片并进入 360° 盒庭自由旋转（底座铭牌为低调磨砂钛灰素体 `NO. ????? · 点亮 Star 领取专属编号`）；点击「一键前往点 Star」跳转 GitHub 后，切回前台自动复验 `204` 并领号（未登录则一步拉起零权限 Device Flow），现场触发墙面星章与底座铭牌的鎏金点亮动效。
- **纯离线资产与 Android / 鸿蒙全端一致。** Three.js 与精选 CC0 1.0 KayKit 家具模型在构建期离线打入单个 HTML（目标体积约 `1.2–1.8 MB`，零外网 CDN 请求）；Android 与鸿蒙共用同一套 Flutter UI、`WhaleIslandServer` 与 `webview_flutter` 协议，无平台专属 hack。
- **完全兼容既有彩蛋与勋章体系。** 向后兼容扩展 `StargazerRecord`，保留「设置 › 关于」10 连击作者行触发的深海藏品匣彩蛋与 `EasterEggBadgeId.wireId`（见 [companion-social.md](companion-social.md) 与 `app/lib/state/star_prompt.dart`）。

---

## 1. 全局架构总览

```text
┌──────────────────────── 构建期离线打包（tooling/whale-island/）────────────────────────┐
│  pack_kaykit.mjs (CC0 1.0 KayKit .gltf) + build.mjs (Three.js + src/*)                │
│         │                                                                             │
│         ├─► app/assets/whale_island/index.html          （~1.2–1.8 MB 纯离线单文件）    │
│         └─► app/assets/licenses/kaykit-furniture-bits.txt（CC0 1.0 上游许可全文）       │
└───────────────────────────────────────┬───────────────────────────────────────────────┘
                                        │ 随 APK / HAP 资产打包
┌─────────────────────── Flutter App（Android / 鸿蒙共用一套 Dart）───────────────────────┐
│                                                                                       │
│  AboutPage                                                                            │
│   └─ StargazerPlaqueCard ── 优先读 ──► WhaleIslandPreviewCache（静态 WebP，零 WebGL）   │
│        │ 点击「进入 360° 鲸屿」                                                         │
│        ▼                                                                              │
│  WhaleIslandStageSheet                                                                │
│   ├─ WhaleIslandServer（127.0.0.1:<随机端口>/<随机令牌>/index.html）                    │
│   ├─ WebViewController                                                                │
│   │    ── runJavaScript: window.__WHALE_API__.applyConfig / setMood /                 │
│   │                      captureWebP / playStarUnlockFx / dispose                     │
│   │    ◄── JS Channel WhaleIslandBridge: ready / preview / event                      │
│   │        (whale_pet / letter_open / star_unlocked ──► 触觉反馈 + WebP 缓存落盘)       │
│   └─ EasterEggController / StargazerVerifyController                                  │
│        └─ WhaleIslandClient ── HTTPS Bearer <zero-scope GitHub token> ──┐             │
└─────────────────────────────────────────────────────────────────────────┼─────────────┘
                                                                          ▼
┌───────────────────── Cloudflare services/share-worker（go.chimneys.ai）───────────────┐
│  POST /api/island/claim   ──► GitHub API (/user + /user/starred/... == 204)           │
│                                └─► WhaleIslandRegistry (SQLite DO, 单实例原子事务)      │
│                                     • islands (serial_no AUTOINCREMENT, github_id     │
│                                       UNIQUE, dna_hash UNIQUE, dna_json, claimed_at)  │
│                                     • meta (dna_salt: 32-byte random hex)             │
│  GET  /api/island/stats   ──► 公开只读 { schemaVersion: 1, totalClaimed }（无 PII）    │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. 9 维约束程序化 DNA 协议（`WhaleIslandDNA v1`）

### 2.1 三端字节级统一枚举表

以下 9 组枚举的名称、书写顺序与 JSON 键名在三个实现端必须**字节级一致**：
- 3D 渲染引擎：`tooling/whale-island/src/dna.js`
- Cloudflare 服务端：`services/share-worker/src/whale-island-dna.ts`
- Flutter 客户端：`app/lib/whale_island/whale_island_dna.dart`

总组合空间：`6 × 4 × 3 × 8 × 5 × 6 × 4 × 4 × 3 = 829,440`（其中前 8 维决定小屋建筑、摆放、小鲸鱼形象、配色与收藏物件，共 `276,480` 种静态形态；第 9 维 `defaultMood` 决定首次推门进入时的默认光影时段，`× 3`）。

| # | JSON 键名 | 取值数 | 完整枚举（严格保序） | 视觉 / 空间职责与零穿模约束 |
|---|---|---|---|---|
| 1 | `theme` | 6 | `cream_studio`、`midnight_galaxy`、`forest_letter`、`sunset_amber`、`deepsea_cabin`、`sakura_loft` | 整体建筑风格：墙面材质、地板拼花、木作色温、窗外远景及底座珍稀金属铭牌配色联动（古董拉丝黄铜 / 星空黑曜钛金 / 玫瑰金 / 香槟铂金） |
| 2 | `layout` | 4 | `classic_studio`、`window_desk`、`cozy_loft`、`collector_gallery` | 真实家具空间排布：4 套独立手校插槽坐标表，每件 KayKit 家具与定制道具经包围盒间距校验，保证零重叠、零穿墙、零悬空 |
| 3 | `windowStyle` | 3 | `arched_french`、`porthole_brass`、`bay_lattice` | 真实挖空建筑窗型：法式拱窗、黄铜舷窗、格栅飘窗；内嵌对应窗框、窗台与窗外景深层 |
| 4 | `whalePalette` | 8 | `deepy_royal`、`sakura_mochi`、`matcha_mint`、`taro_lavender`、`honey_butter`、`glacier_cyan`、`midnight_ink`、`peach_sunset` | 哑光麻薯毛绒小鲸鱼配色：统一保留原版白肚、腮红、绣线闭眼与呼吸膨胀的虹彩睡眠泡泡（对齐 `app/assets/pets/deepy-whale/sleeping.png`） |
| 5 | `whaleAccessory` | 5 | `starry_cap`、`gold_crown`、`beret_artist`、`sprout_leaf`、`sleep_mask` | 小鲸鱼头顶睡眠 / 潮流配饰：挂接在鲸鱼头部专属骨骼锚点上，随呼吸与弹跳同步运动，正面零穿洞 |
| 6 | `accentPalette` | 6 | `terracotta_oat`、`emerald_brass`、`nordic_cobalt`、`dusty_rose`、`mustard_walnut`、`sage_linen` | 织物与点缀色盘：动态重染 CC0 KayKit 沙发/扶手椅/地毯/抱枕贴图，并同步驱动毯子、台灯罩、黑胶封套与咖啡杯釉色 |
| 7 | `plantStyle` | 4 | `monstera`、`fiddle_cactus`、`olive_tree`、`bonsai_pine` | 精雕绿植（龟背竹 / 琴叶仙人掌 / 橄榄树 / 造型松盆景），按布局绿植插槽放置，禁止球体凑数 |
| 8 | `heroProp` | 4 | `vinyl_turntable`、`brass_telescope`、`ship_bottle`、`retro_arcade` | 角落主题收藏摆件（黑胶唱机 / 黄铜望远镜 / 瓶中帆船 / 复古街机），落在各布局预留的独立展示槽位 |
| 9 | `defaultMood` | 3 | `night`、`sunset`、`morning` | 首次进入默认光影时段（深夜 / 落日 / 清晨）；用户可在 360° 视检内随时切换三时段 |

### 2.2 规范化 DNA 载荷与认领响应契约

协议版本固定字段为 `schemaVersion: 1`。认领接口与客户端持久化共用以下顶层字段名（严禁擅自改名或增删必填键）：

```json
{
  "schemaVersion": 1,
  "serialNo": 42,
  "githubId": 123456,
  "handle": "octocat",
  "dnaHash": "9f86d081884c7d659a2feaa0c55ad015",
  "dna": {
    "schemaVersion": 1,
    "theme": "cream_studio",
    "layout": "classic_studio",
    "windowStyle": "arched_french",
    "whalePalette": "deepy_royal",
    "whaleAccessory": "starry_cap",
    "accentPalette": "terracotta_oat",
    "plantStyle": "monstera",
    "heroProp": "vinyl_turntable",
    "defaultMood": "night"
  },
  "claimedAt": "2026-12-07T10:00:00.000Z",
  "totalClaimed": 42
}
```

### 2.3 本地预览 DNA 与服务端权威 DNA 的边界

- **未认领 / 离线预览**：`app/lib/whale_island/whale_island_dna.dart` 提供纯 Dart 确定性派生（FNV / SHA-256 种子映射到上述 9 组枚举），使未点 Star 或离线状态也能展示稳定一致的小屋预览。每个人只看自己的那一间，360° 视检里不提供浏览他人小屋的入口。
- **已认领权威锁定**：用户完成 GitHub `204` 核验并经 `POST /api/island/claim` 领号后，以服务端返回的 `serialNo`、`dna` 与 `dnaHash` 为唯一权威并写入本地 `StargazerRecord`，之后无论重装或换机，只要同一 `githubId` 重新认领均还原同一顺号与同一间屋子。

---

## 3. Cloudflare `WhaleIslandRegistry` 顺序发号与 DNA 查重协议

### 3.1 承载服务与 Wrangler 迁移

直接挂接在现有 `services/share-worker`（自定义域名 `go.chimneys.ai`），不新建独立后端域名或服务器：

- `services/share-worker/wrangler.jsonc` 新增 Durable Object 绑定：
  - `binding`: `WHALE_ISLAND_REGISTRY`
  - `class_name`: `WhaleIslandRegistry`
- 在 `migrations` 数组追加 `v3` SQLite 类迁移（完整保留既有 `v1` `BetaGuard` 与 `v2` `StatsSalt`，不破坏线上状态）：
  ```jsonc
  { "tag": "v3", "new_sqlite_classes": ["WhaleIslandRegistry"] }
  ```
- `services/share-worker/src/env.ts` 增加可选绑定 `WHALE_ISLAND_REGISTRY?: DurableObjectNamespace`，`src/index.ts` 导出 `WhaleIslandRegistry` 并分发 `/api/island/*` 路由。

### 3.2 SQLite Schema（单全局 DO 实例强一致事务）

所有发号与 DNA 查重收敛至同一个全局命名 DO 实例（如 `idFromName('global')`），利用 Cloudflare SQLite DO 单线程串行事务天然保证 `serial_no` 严格递增无间隙竞争、`dna_hash` 全局不撞车：

```sql
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS islands (
  serial_no    INTEGER PRIMARY KEY AUTOINCREMENT,
  github_id    INTEGER UNIQUE NOT NULL,
  github_login TEXT NOT NULL,
  dna_hash     TEXT UNIQUE NOT NULL,
  dna_json     TEXT NOT NULL,
  claimed_at   TEXT NOT NULL
);
```

- **服务端盐初始化**：首次访问时若 `meta` 缺少 `dna_salt`，立即用 `crypto.getRandomValues(new Uint8Array(32))` 生成 32 字节随机十六进制盐并持久化至 `meta`。该盐永不对客户端暴露，防止外部提前离线枚举或撞库预测他人的房型。
- **确定性 DNA 派生（`deriveWhaleIslandDna`）**：
  - `services/share-worker/src/whale-island-dna.ts` 导出纯函数 `deriveWhaleIslandDna(githubId: number, saltHex: string, attempt = 0)`，使用 Web Crypto `HMAC-SHA256` 将 `(githubId, saltHex, attempt)` 确定性映射到 9 维索引，并通过 `computeWhaleIslandDnaHash`（`SHA-256`）基于规范化 DNA 字段计算稳定 `dnaHash`。
  - 新用户认领时按 `attempt = 0..63` 顺次派生并查询 `islands.dna_hash` 是否已占用；找到首个无碰撞组合后在同一事务内原子 `INSERT` 获得 `serial_no`（64 次均碰撞时回滚不跳号并返回 `503 dna_exhausted`）。

### 3.3 HTTP 接口契约

#### `POST /api/island/claim`（认领 / 查询自己的专属鲸屿）

1. **鉴权提取**：读取请求头 `Authorization: Bearer <token>`。缺失、空串或格式非法时直接返回 `401 { "error": "unauthorized" }`。
   - **安全铁律**：严禁在 `console.log` / `console.error`、错误响应体或 SQLite 中记录、回显、持久化用户的 GitHub Token。
2. **GitHub 上游实时核验**（支持在测试中注入 fetcher 替代网络请求）：
   - `GET https://api.github.com/user` → 获取不可变数字 `id`（`githubId`）与当前 `login`（`handle`）；
   - `GET https://api.github.com/user/starred/ccch1mneyyy/dsh-go` → 核验真实点星状态：

| GitHub 上游返回 | Worker HTTP 状态码 | 响应 JSON | 含义 |
|---|---|---|---|
| 缺少/非法 `Bearer` 头，或 GitHub 返回 `401` | `401` | `{ "error": "unauthorized" }` | Token 无效或已失效，客户端标记重登 |
| `/user/starred/...` 返回 `404` | `403` | `{ "error": "not_starred" }` | 账号尚未给 `ccch1mneyyy/dsh-go` 点 Star |
| 其他非 `204` 状态码、网络异常或响应畸形 | `502` | `{ "error": "github_upstream_error" }` | GitHub 上游暂不可用，稍后重试 |
| DO 绑定缺失或 64 次碰撞探测耗尽 | `503` | `{ "error": "registry_unavailable" \| "dna_exhausted" }` | 服务未配置注册表或尝试耗尽（不跳号） |
| `/user/starred/...` 返回 `204` | `200` | 见 §2.2 完整 JSON | 核验通过，返回权威顺号与 DNA |

3. **DO 原子幂等写入**：
   - 若 `github_id` 已在 `islands` 中：若 `github_login` 发生变化则仅 `UPDATE islands SET github_login = ? WHERE github_id = ?`，原样返回既有 `serialNo`、`dna`、`dnaHash`、`claimedAt` 与当前 `totalClaimed`。
   - 若 `github_id` 不存在：执行 `attempt = 0..63` 碰撞规避并 `INSERT`，返回 `200` JSON。

#### `GET /api/island/stats`（公开只读统计）

- 无需鉴权、不含任何 PII，返回：
  ```json
  { "schemaVersion": 1, "totalClaimed": 42 }
  ```

---

## 4. 3D 盒庭引擎、双态铭牌与移动端自适应渲染

### 4.1 纯离线单文件构建与工艺要素

`tooling/whale-island/` 使用 `pack_kaykit.mjs` + `build.mjs` 将 Three.js、`three/addons` 后处理组件与精选 CC0 1.0 KayKit `.gltf` 家具离线编译进单文件 `app/assets/whale_island/index.html`（体积控制在约 `1.2–1.8 MB`，运行期零外网请求）。

小屋保留以下核心工艺与情绪价值细节：
- **建筑与光影**：双层倒角博物馆木底座、外墙 360° 剖面（暖光壁灯、动态编号门牌、花箱）、3 种真实挖空建筑窗型、清晨/落日/深夜三套完整灯光与后处理参数（克制 `UnrealBloomPass`，清晨不泛白）。
- **个性化真实记忆物件**：
  - 木质翻页台历动态渲染真实 `daysTogether`（≥ 1 天）与当前日期；
  - 拍立得麻绳回忆墙写入用户 `@handle` 与 `NO. xxxxx` 顺号；
  - 茶几红火漆欢迎信可点击拆开，信纸正文动态融入 `@handle`、全球唯一第 `N` 号鲸屿、同行天数、小屋主题名与小鲸鱼毛色/配饰名；
  - 防眩光双屏 DSH-Go 终端（副屏 `Deepy 对话屏`）与点击小鲸鱼的暖心陪伴语随本地时段（深夜 / 清晨 / 午后 / 傍晚）动态切换；
  - 带专直射灯的 3D 多面体 GitHub Star 鎏金星章暗盒、热气心形拿铁与曲奇、萤火虫生态瓶与垂坠绿萝。
- **撸鲸连击互动**：单击触发 Q 弹轻跳、腮红加深、飘粉金爱心与暖心台词；连续轻撸 3 次触发开心星尘爱心雨、睡眠泡泡化作星光散开与特别台词，并经 `WhaleIslandBridge` 向宿主发送 `{ type: 'event', name: 'whale_pet', combo }`。

### 4.2 收藏级双态金属铭牌

| 状态 | 底座正面金属铭牌材质与工艺 | 铭牌刻字与动效 |
|---|---|---|
| **未点 Star 素体（`starLit: false`）** | 低调磨砂钛灰素体，保留斜切倒角外框与 4 颗微型铆钉，小屋主体仍全细节可旋转 | `NO. ????? · 点亮 Star 领取专属编号` |
| **已点 Star 鎏金（`starLit: true`）** | 按 `theme` 联动珍稀金属饰面（古董拉丝黄铜 / 玫瑰金 / 星空黑曜钛金 / 香槟铂金），配斜切倒角外框、4 颗微型铆钉、3D 微缩五角星徽章与斜向拉丝扫光 | `NO. 00042 · 第 42 号鲸屿` + `@handle · ★ VERIFIED STARGAZER · N DAYS`；调用 `playStarUnlockFx()` 时播放墙面星章点亮、铭牌柔光扫过、暖金星尘升起与小鲸鱼庆贺弹跳 |

### 4.3 移动端性能自适应与内存回收

通过 `quality: 'auto' | 'high' | 'balanced'` 自动适配手机 WebView 与桌面浏览器：
- **像素比与阴影**：移动端封顶 `pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)`，阴影贴图 `1024`（桌面端 `2048`）；
- **渲染管线**：单遍物理透明（禁止高开销 `transmission`）；移动端按需启用轻量化单遍渲染或 2x MSAA，桌面端使用 4x MSAA WebGL2 `EffectComposer`；
- **动态帧率节流**：画面静止无拖拽时节流至 `30fps` 降发热，手势拖拽或播放解锁动效时立刻切回满帧 `60fps`；
- **彻底显存释放**：`applyConfig()` 切换整屋及关闭页面调用 `dispose()` 时，递归释放全部 `BufferGeometry`、`Material`、`Texture`、`RenderTarget` 与 WebGL 上下文，杜绝反复开关导致显存上涨。

### 4.4 统一 JS ↔ Flutter 桥接协议

- **宿主调用渲染器（`window.__WHALE_API__`）**：
  - `ready`: `boolean`
  - `applyConfig({ serialNo, handle, daysTogether, starLit, dna, mood, quality? })`
  - `setMood(mood)` / `setCamera(preset)` / `setHudVisible(bool)` / `randomizePreview()` / `playStarUnlockFx()` / `captureWebP(w, h, cam?)` / `renderAt(t, dt)` / `dispose()`
  - 页面自带的 HUD（顶部编号条 + 底部按钮条）默认不显示，只有在浏览器里单独打开 `index.html` 时才由 `boot.js` 打开；App 以 `?embed=1` 加载，自己画标题行与底部分段控件，页面 HUD 不会闪现在手机状态栏上。
  - `captureWebP` 的第三个参数指定取景机位（App 传 `overview`）：缓存预览图因此总是拍到屋内，不会定格在用户恰好转到的外墙上。
  - 第三个参数传 `'cutout'` 时拍的是鲸屿卡片用的透明底整屋：按目标像素单独渲染一帧（不是从屏幕画布裁），以全览角度把整座盒庭连底座框进画面，去掉屋外光斑与底座光晕、保留接触阴影，四边各羽化 6% 免得阴影在纸上留下硬边；换尺寸、渲染、还原都在同一个任务里完成，屏幕上看不到中间帧。
- **渲染器通知宿主（`window.WhaleIslandBridge?.postMessage(json)`）**：
  - `{ type: 'ready' }`：WebGL 舞台初始化完毕，可接收首次 `applyConfig`
  - `{ type: 'preview', dataUrl | base64, mimeType, width, height }`：`captureWebP` 输出的静态预览载荷
  - `{ type: 'event', name: 'whale_pet' | 'letter_open' | 'star_unlocked', combo? }`：交互事件，供 Flutter 触发触觉反馈与状态同步

---

## 5. Flutter 静态 WebP 缓存、按需 WebView 生命周期与双端一致性

### 5.1 静态 WebP 缓存（关于页零 WebGL 常驻）

- `app/lib/whale_island/whale_island_preview_cache.dart` 在应用缓存目录下按组合键 `(dnaHash, serialNo, starLit)` 持久化静态 WebP/PNG 预览图。
- `AboutPage` 顶部的 `StargazerPlaqueCard` 展示规则：
  1. 若命中当前状态的本地缓存图 → 入口行本身不放图：和设置里其他行一样是「圆形色块图标 + 标题 + 一行状态 + 箭头」（已领号时状态行是 `第 42 号鲸屿 · 进入 360° 盒庭`）；缓存的 3D 静态 WebP 只用在点 Star 弹窗的预览卡上；
  2. 若用户尚未打开过 3D 视检（缓存未命中）→ 渲染轻量纯 Flutter 微缩收藏卡片与温柔微文案，配「进入 360° 鲸屿」入口；
  3. 整个关于页静止期间**绝不创建 WebView，零 GPU/WebGL 常驻占用**。

### 5.2 按需 WebView 与回环服务生命周期

`app/lib/whale_island/whale_island_server.dart` 复用 `app/lib/companion/companion_server.dart` 已验证的安全范式：绑定 `127.0.0.1` 随机端口 + 每次启动 `Random.secure()` 生成 24 字节随机路径令牌，仅响应 `GET`/`HEAD`，附加 `X-Content-Type-Options: nosniff` 与 `Cache-Control: no-store`，WebView 拒绝非本回环地址导航与任何设备权限请求。

完整生命周期闭环：

| 阶段 | 触发方 | 动作 | 失败 / 异常出口 |
|---|---|---|---|
| **1. 打开视检** | 用户点击 `StargazerPlaqueCard` | 启动 `WhaleIslandServer` → 挂载 `WhaleIslandStageSheet` 中的 `WebViewController` 加载 `http://127.0.0.1:<port>/<token>/index.html` | 回环启动或资产加载失败时明确展示可关闭的错误态，不白屏卡死 |
| **2. 握手下发** | 收到 `WhaleIslandBridge` `type: 'ready'` | 调用 `window.__WHALE_API__.applyConfig(...)` 透传 `serialNo`、`handle`、`daysTogether`、`starLit`、`dna`、`mood` | 未认领时以确定性本地预览 `dna` + `starLit: false` 下发 |
| **3. 首帧截缓存** | 首帧就绪 | 异步触发 `captureWebP(640, 460, 'overview')` 写入 `WhaleIslandPreviewCache` | 截帧失败仅记录并回退纯 Flutter 卡片，不阻断 3D 交互 |
| **4. 触觉联动** | 收到 `WhaleIslandBridge` `type: 'event'` | `whale_pet` → `lightImpact`；`letter_open` → `selectionClick`；`star_unlocked` → 柔和领号庆贺节奏振动 | 遵循系统触觉/动效开关 |
| **5. 退出销毁** | 关闭 Sheet / `dispose()` | 先执行 `window.__WHALE_API__.dispose()` 清理显存 → 卸载 WebView → `await server.close()` 释放端口 | 幂等关停，重复调用安全无泄漏 |

### 5.3 未点 Star → 一键转化 → 自动核验发号闭环

1. **零写权限原则**：继续复用创意工坊零 scope 的 GitHub Device Flow（`WORKSHOP_GITHUB_CLIENT_ID`），绝不请求 `public_repo` 等仓库写权限。
2. **主入口引导**：关于页 `StargazerPlaqueCard` 与 360° 鲸屿弹窗内对未点星用户展示克制主按钮「★ 一键前往点 Star，领取我的专属鲸屿」，通过 `starLinkOpenerProvider` 直接打开 `https://github.com/ccch1mneyyy/dsh-go`。
3. **返回前台自动闭环**：
   - **已登录工坊 GitHub 账号**：监听 `AppLifecycleState.resumed` 自动静默复验 `204` 并调用 `WhaleIslandClient.claim()` 领取全球唯一顺号与 DNA；若此时停留在 360° 盒庭，立即 `applyConfig(...)` + `playStarUnlockFx()` 现场点亮星章与铭牌。
   - **未登录 GitHub 账号**：引导一步完成零权限 Device Flow（一键复制短码并直达 GitHub 验证页），授权成功后自动串行执行 `204` 核验与 `claim()` 发号。
4. **可恢复错误处理**：
   - `WhaleIslandClient`（`app/lib/whale_island/whale_island_client.dart`）将接口错误映射为清晰枚举：`unauthorized`、`notStarred`、`networkError`，不静默吞错、不死循环重试。
   - 若 GitHub `204` 核验已成功但 `go.chimneys.ai` 暂时不可达，本地明确保留已验证 Star 状态（不丢失用户点星认证），同时展示可手动触发的「同步鲸屿编号」恢复入口。

### 5.4 Android 与鸿蒙（OHOS）一致性

- **前端优先、一套代码**：严格遵守 `AGENTS.md` 鸿蒙准则。`StargazerPlaqueCard`、`WhaleIslandStageSheet`、`WhaleIslandPreviewCache`、`WhaleIslandServer`（`dart:io` `HttpServer`）与 `webview_flutter` 均走跨平台 Dart/Flutter 实现，**不使用** Android 专属原生通道，**不将**鲸屿入口挂在 `androidSystemFeaturesProvider` 下隐藏。
- **资产随包一致**：`app/pubspec.yaml` 统一声明 `assets/whale_island/` 与 `assets/licenses/kaykit-furniture-bits.txt`，Android APK 与鸿蒙 HAP 的 `flutter_assets` 携带同一份纯离线 `index.html` 与许可文件，且不触碰或改变 Android 运行时字节。
- **真机验证边界**：桌面无头 Chrome 2x 截图与 Flutter 单元测试可验证几何穿模、DNA 契约与状态机，但 WebGL2 真实帧率、温控表现、`captureWebP` 延迟与鸿蒙系统 WebView 兼容性必须在 Android 与鸿蒙真机上分别验证后方可结论。

---

### 5.5 鲸屿卡片（分享图）

`app/lib/ui/whale_island/whale_island_poster.dart`：3:4 纸面卡片，固定 360×480 画板，3 倍导出 1080×1440 PNG。

- **版式**：双线框 + 四角星；页眉「第 N 号鲸屿 —— 鲸尾 —— 房间英文名」（英文界面互换中英）；衬线房间名作标题；地平线上画拍摄时段（落日半轮、清晨整日、深夜弯月）；透明底小屋立在纸上；右下邮票里是仓库二维码（`https://github.com/ccch1mneyyy/dsh-go`，M 级，模块约 1.5pt，导出后约 4.5px）；左下一句房间短句；底部「@handle | 日期 | 同行 N 天」。
- **配色**：六种纸色对应六个房间主题，默认用自己房间的，弹窗里可换。暗色纸上邮票仍是浅色纸，二维码始终深色印在浅底上。
- **字体**：标题、短句、落款用 Noto Serif SC 子集，英文名与英文短句用 Cormorant Garamond 斜体子集（共约 145 KB，`app/tool/make_whale_island_fonts.py` 生成，改卡片文案后重跑）；子集外的字由系统衬线字体补上。
- **兜底图**：实时透明截图拿不到时用 `app/assets/whale_island/cutouts/<theme>.webp`（每主题一张，720×590）。

---

## 6. 接线清单与验证命令

### 6.1 模块文件清单

| 切片 | 路径 | 职责 |
|---|---|---|
| **3D 盒庭引擎（`room-engine`）** | `tooling/whale-island/`（`package.json`、`pack_kaykit.mjs`、`build.mjs`、`verify_render.mjs`、`src/{dna,materials,architecture,whale_and_props,layouts,main,boot}.js`） | 9 维约束程序化 3D 场景源码、CC0 KayKit 模型打包脚本、离线单文件构建与无头 Chrome 2x 批量实拍脚本 |
| | `app/assets/whale_island/index.html` | 生产级纯离线单文件 3D 盒庭（内嵌 Three.js + Postprocessing + KayKit 家具） |
| | `app/assets/licenses/kaykit-furniture-bits.txt` | `KayKit: Furniture Bits (1.0)` 上游原始 `LICENSE.txt` 全文 |
| **顺序发号后端（`worker-registry`）** | `services/share-worker/src/whale-island-dna.ts` | 9 维统一枚举与 `deriveWhaleIslandDna(githubId, saltHex, attempt)` 确定性派生 / `dnaHash` 计算 |
| | `services/share-worker/src/whale-island.ts` | `WhaleIslandRegistry` SQLite DO、`POST /api/island/claim` 与 `GET /api/island/stats` |
| | `services/share-worker/src/{index,env}.ts`、`services/share-worker/wrangler.jsonc`（复用 `routes.ts` 既有 `GITHUB_REPO`） | 绑定 `WHALE_ISLAND_REGISTRY`、`v3` SQLite 迁移与路由接线 |
| | `services/share-worker/test/whale-island.test.ts` | 顺序发号、改名幂等、DNA 碰撞探测、401/403/502 与 stats 单测 |
| **Flutter 接线与 UI（`app-ui`）** | `app/lib/whale_island/whale_island_dna.dart` | 纯 Dart `WhaleIslandDna` 模型、9 组统一枚举、本地确定性预览与中英文特征标签 |
| | `app/lib/whale_island/whale_island_client.dart` | `POST /api/island/claim` 强类型 HTTP 客户端与错误码映射 |
| | `app/lib/whale_island/whale_island_server.dart` | `127.0.0.1` 随机端口 + 单次令牌 loopback 静态服务 |
| | `app/lib/whale_island/whale_island_preview_cache.dart` | 按 `(dnaHash, serialNo, starLit)` 键控的本地静态 WebP/PNG 缓存 |
| | `app/lib/whale_island/whale_island_stage_sheet.dart` | 360° 交互式盒庭弹窗、JS 桥接、触觉反馈与显存销毁 |
| | `app/lib/state/easter_egg_state.dart` | 向后兼容扩展 `StargazerRecord`（`serialNo`、`githubId`、`islandDna`、`dnaHash`）并与 `204` 核验串联领号 |
| | `app/lib/ui/settings/stargazer_plaque.dart`、`app/lib/ui/settings/about_page.dart` | 关于页鲸屿微缩盒庭卡片、未点星一键点 Star 转化闭环；保留 10 连击彩蛋 |
| | `app/pubspec.yaml`、`app/lib/l10n/parts/hub_{zh,en}.arb` | 资产登记与双语文案（须运行 `l10n_merge.py` 生成产物） |
| | `app/test/whale_island/` | DNA 契约、客户端错误码、回环服务、缓存与 Widget 测试 |
| **文档与第三方合规（`docs-notices`）** | `THIRD_PARTY_NOTICES.md` | 登记 `KayKit: Furniture Bits (1.0)`（CC0 1.0）与 `Three.js`（MIT）署名与许可边界 |
| | `docs/design/whale-island.md` | 本架构与协议设计文档 |

> **合并与许可页跟进说明**：合并全部切片后，如将 `KayKit: Furniture Bits (1.0)` 与 `Three.js` 一并纳入 App 内「设置 › 开源许可」页展示，需同步更新 `app/lib/ui/common/third_party_licenses.dart` 及 `app/test/settings/third_party_licenses_test.dart` 并核对 `app/assets/licenses/kaykit-furniture-bits.txt` 资产加载。

### 6.2 验证命令

```bash
# 1. Cloudflare Worker 顺序发号与 DNA 查重测试
(cd services/share-worker && npm test)

# 2. 界面双语文案生成检查
python3 app/tool/l10n_merge.py --check

# 3. Flutter 静态分析与鲸屿 / 彩蛋 / 许可测试
(cd app && flutter analyze && flutter test test/whale_island/ test/settings/easter_egg_state_test.dart test/settings/third_party_licenses_test.dart)

# 4. 3D 引擎离线构建与无头 Chrome 2x 实拍验证（在 tooling/whale-island/ 下）
node tooling/whale-island/build.mjs
node tooling/whale-island/verify_render.mjs
```
