# DSH Go 官方插件市场（dsh-go-market）

本仓库是 [DSH Go](https://github.com/ccch1mneyyy/dsh-Go) 官方插件市场目录（`ccch1mneyyy/dsh-go-market`），只维护**锁定精确版本**的插件清单与可复现的静态检查结果，不托管或执行插件代码。

发布产物由 GitHub Pages（`https://ccch1mneyyy.github.io/dsh-go-market/`）构建，并由 Worker 同步至：

- **格式 1 索引**：`https://dl.chimneys.ai/market/index.json`（备用 `https://go.chimneys.ai/market/index.json`）
- **DSH Go sidecar（schema 1）**：`https://dl.chimneys.ai/market/dsh-go.json`（备用 `https://go.chimneys.ai/market/dsh-go.json`）
- **结构化静态扫描证据**：`https://ccch1mneyyy.github.io/dsh-go-market/audit.json`
- **插件分享页**：`https://go.chimneys.ai/p/<encodeURIComponent(包名)>`

---

## 快速投稿与升级

1. **先发布 npm 包**：向 npm 公开 registry 发布一个带 **OSI 开源许可证**的 DSH bundle（`package.json` 的 `dsh.bundle.patch` 指向包内存在的单个补丁文件或有序文件数组）。市场只接受精确 SemVer 版本（如 `1.2.3`），不接受 `latest`、范围或 Git 地址。
2. **新增或修改单个清单文件**：Fork 本仓库，在 `plugins/` 下新增一个 JSON：
   - 非 scoped 包：`plugins/<包名>.json`（如 `plugins/dsh-context.json`）
   - scoped 包：`plugins/@scope__name.json`（`/` 替换为双下划线 `__`，如 `plugins/@someone__dsh-weather.json`）
3. **本地单文件预检（推荐）**：安装依赖后只检自己修改的那一条，无需全量扫描整个目录：
   ```sh
   npm ci --ignore-scripts
   node scripts/check.mjs plugins/@someone__dsh-weather.json
   # 或 npm run check -- plugins/@someone__dsh-weather.json
   ```
4. **提交 PR 到 `main`**：每次 PR 仅新增或修改**一个** `plugins/*.json`。升级版本直接修改同一文件的 `version`，不要追加历史版本。
5. **自动检查与自动合并**：`Check market submission` 在可信 base 上拉取精确 npm tarball 并完成全量校验，通过后自动 squash 合并，无需人工审批。风险特征（如 `network`、`shell`）不会阻止上架，但会如实写入 App 展示。

### 最小与完整条目示例

```json
{
  "name": "@someone/dsh-weather",
  "version": "1.2.0",
  "title": { "zh": "天气", "en": "Weather" },
  "summary": { "zh": "查看实时天气与未来预报", "en": "Check live weather and forecasts" },
  "category": "search",
  "tags": ["web-search", "android"],
  "keywords": ["天气", "预报", "weather"],
  "screenshots": [],
  "homepage": "https://github.com/someone/dsh-weather"
}
```

### 字段规范（`schema/plugin.schema.json`）

| 字段 | 必填 | 类型与限制 | 说明 |
|---|---|---|---|
| `name` | 是 | npm 包名（≤214 字符） | 与 npm 包名和 `plugins/` 文件名严格一致 |
| `version` | 是 | 精确 SemVer（≤128 字符） | 必须在 npm 已发布；不含 `^` / `~` / `latest` |
| `title` | 是 | 多语言对象（必含 `en`，推荐附 `zh`） | 语言键须全小写（如 `zh`、`en`），非空 ≤1000 字符 |
| `summary` | 是 | 多语言对象（必含 `en`，推荐附 `zh`） | 简要说明插件核心功能与适用环境 |
| `category` | 是 | 单选枚举（10 选 1） | 主分类，见下表 |
| `tags` | 否（推荐） | 字符串数组（1–4 项，去重） | 二级受控标签（18 选 0–4），决定市场页标签筛选 |
| `keywords` | 否 | 字符串数组（最多 8 项，每项 1–40 字符，去重） | 补充搜索别名/中英文关键词 |
| `screenshots` | 否 | HTTPS URL 数组（最多 4 张，去重） | 仅允许 `https://` 且无凭据 |
| `homepage` | 否 | HTTPS URL（≤2048 字符） | 项目主页或仓库地址 |

> **禁止提交的字段**：`tier`、`risk`、`integrity`、`dshGo`、`platforms` 或任何审核结论。官方身份仅由维护者控制的 `policy.json.officialPackages` 决定；历史封禁版本在 `policy.json.blockedVersions` 管理。

---

## 分类与标签规范（`schema/taxonomy.json`）

分类与标签定义同时写入格式 1 `index.json` 的 `metadata.categories` 与 `metadata.labels`（中英双语），供 App 与所有兼容客户端筛选展示。

### 一级分类（`category`，单选必填）

| ID | 中文名 | English | 边界与典型示例 |
|---|---|---|---|
| `usage` | 用量与费用 | Usage & Cost | Token 统计、API 余额、订阅额度、费用账单、峰谷价、速度计与状态条监控 |
| `memory` | 记忆与上下文 | Memory & Context | 长期记忆、跨会话记忆、历史召回、上下文监控、窗口调节与压缩/折页 |
| `models` | 模型与渠道 | Models & Providers | 模型供应商接入、账号池/Key 池、本地模型（Ollama）、局域网模型共享与渠道修复 |
| `media` | 媒体与语音 | Media & Voice | 文生图/改图、图片理解（Vision）、视频生成、语音朗读（TTS）与语音识别（ASR） |
| `search` | 搜索与知识 | Search & Knowledge | 联网搜索、网页抓取、学术文献核查、知识库与信息核验 |
| `productivity` | 效率与写作 | Productivity & Writing | 预设与提示词板、文体润色、回复建议、文档排版、科研/教材/任务工作台与行程助手 |
| `communication` | 消息与互联 | Messaging & Bridges | 飞书/微信/QQ 等 IM 机器人渠道、跨端互联、SSH 远程工作区、局域网同步与通话桥接 |
| `tools` | 系统与开发工具 | Dev & System Tools | MCP 管理、ADB/Root 手机增强、浏览器桥接、工作区文件、会话导入/迁移、IDE 与开发调试工具 |
| `fun` | 游戏与趣味 | Games & Fun | 二游助手/日历/云游戏日常、文字/侧栏小游戏、桌面宠物 |
| `other` | 其他 | Other | 确实无法归入上述 9 类的插件（优先选择具体分类） |

### 二级受控标签（`tags`，可选多选，建议 1–4 个）

| ID | 中文名 | English | 适用场景 |
|---|---|---|---|
| `quota` | 余额与额度 | Quota & Balance | 查余额、订阅额度、积分签到、费用统计 |
| `context` | 上下文管理 | Context | 上下文占用监控、窗口调节、压缩折页 |
| `long-memory` | 长期记忆 | Long-term Memory | 跨会话持久记忆、历史检索召回 |
| `provider` | 模型渠道 | Model Provider | 模型网关、供应商适配、账号/Key 池、本地模型 |
| `web-search` | 联网搜索 | Web Search | 联网检索、网页抓取、浏览器自动化 |
| `image` | 图像与视觉 | Image & Vision | 生图、修图/图层编辑、图片理解/OCR |
| `video` | 视频 | Video | 视频生成或处理 |
| `voice` | 语音 | Voice & TTS | TTS 语音朗读、ASR 语音识别、语音通话 |
| `mcp` | MCP | MCP | MCP 管理台、诊断或通过 MCP 暴露核心能力 |
| `preset` | 预设与提示词 | Presets & Prompts | 预设面板、系统提示词、文体/回复建议 |
| `import` | 导入与迁移 | Import & Migration | 聊天记录导入、从其他客户端迁移会话 |
| `im` | 即时通讯 | IM & Chatbots | 飞书、微信、QQ 等消息平台机器人 |
| `remote` | 远程与跨端 | Remote & Sync | 手机-电脑互联、SSH、局域网同步、外网隧道 |
| `android` | 手机增强 | Android & Mobile | 面向 Android / DSH Go 手机原生体验或设备能力 |
| `desktop` | 桌面端 | Desktop | 面向 Windows/macOS/Linux 桌面或 DSH Web 端 |
| `dev` | 开发与调试 | Dev & Debug | IDE、构建打包、逆向、诊断、权限与开发脚手架 |
| `research` | 科研与文档 | Research & Docs | 文献核验、科研工作台、教材/Word 排版、题库知识库 |
| `game` | 游戏与二游 | Games & Gacha | 游戏查询、卡池日历、日常脚本、小游戏与桌宠 |

---

## 合并后多久在 App 可见？

PR 合并到 `main` 后需经过以下链路，通常 **10–20 分钟**内可在线上看到：

1. **自动合并（即时）**：`Check market submission` 通过后由 `GITHUB_TOKEN` 自动 squash 合并（GitHub 规定 `GITHUB_TOKEN` 的合并不会直接触发 `push` 工作流）。
2. **GitHub Pages 发布（≤10 分钟）**：`Publish market` 工作流每 **10 分钟**定时扫描并重新在线构建部署到 GitHub Pages（维护者也可手动 `workflow_dispatch` 立即发布）。
3. **Worker / CDN 同步（≤10 分钟）**：`dl.chimneys.ai/market/` 与 `go.chimneys.ai/market/` 的定时同步及缓存 TTL 均为 **10 分钟**。
4. **App 本地缓存（下拉刷新立即生效）**：DSH Go 对官方目录默认缓存 **6 小时**（带 ETag 304 协商）；在插件市场页**下拉刷新**即可立即拉取最新目录。

---

## 本地检查与构建命令

需要 Node.js 22 或更新版本：

```sh
npm ci --ignore-scripts
npm test                                    # 离线单测（含真实 npm tarball 夹具与目录全量校验）
node scripts/check.mjs plugins/<文件>.json   # 在线预检单个插件条目（推荐投稿前运行）
npm run check                               # 在线全量扫描 plugins/ 目录，报告写 reports/
npm run build                               # 重新在线全量扫描并生成 dist/{index,dsh-go,audit}.json
npm run watch                               # 查询 dist-tags.latest 并检查新版，输出 reports/updates.json
```

`check` 和 `build` 均可附目录参数（例如 `node scripts/check.mjs candidates`）；`check` 另支持直接传单个 `.json` 文件路径。

构建绝不消费提交者提供的扫描结果，始终重新下载 tarball、核对 npm SHA-512（对网络抖动/429/5xx 最多自动重试 2 次；packument 上限 25 MiB）、读取包内实际 `package.json` 与文件，再查询 npm 安全公告；不会执行包内脚本，也不解压到宿主路径。生成器直接调用锁文件固定的 `@deepseek-ai/dsh-plugin-market-index@0.2.1-rc.2` 的 `parseMarketIndex` 校验输出。

---

## 检查规则、风险标记与常见拒稿排障

### 常见拒稿错误码

| 错误码 / 现象 | 常见原因 | 排查与修复 |
|---|---|---|
| `filename-mismatch` | 文件名与 `name` 不一致 | 非 scoped 用 `<name>.json`；scoped 把 `/` 换成 `__`（`@scope__name.json`） |
| `schema:*` | 缺必填字段、语言键非小写、分类/标签不在枚举中或超出数量上限 | 对照字段表与 10 分类 / 18 标签表；语言键用 `zh` / `en` 而非 `zh-CN` |
| `version-not-exact` | `version` 写了 `^1.0.0`、`latest` 或非标准 SemVer | 改为 npm 上的精确版本号（如 `1.0.0`） |
| `version-not-found` | npm 尚未同步或包为私有包 | 用 `npm view <name>@<version> dist.integrity` 确认已公开发布 |
| `license-not-osi` | `package.json` 缺 `license`、非 OSI 许可或带 exception 表达式 | 使用 MIT / Apache-2.0 等 SPDX OSI 开源协议并重新发包 |
| `not-dsh-bundle` | 缺少 `dsh.bundle.patch` 或其指向的补丁文件不在 tarball 中 | 检查 `package.json` 的 `dsh.bundle.patch`（字符串或非空有序数组）及 `files` 打包列表 |
| `package-too-large` | tarball 压缩或展开体积超过 50 MiB，或 packument 超过 25 MiB | 排除无关大文件/构建缓存后重新发包 |
| `tier-forbidden` | 条目 JSON 里填写了 `tier` | 删除 `tier` 及所有审核字段 |
| `high-advisory` | npm 安全公告中该精确版本命中 `high` / `critical` | 升级修复版本后重新提交 |
| `unsafe-tarball` / `integrity-mismatch` | 压缩包存在符号链接、路径穿越、大小写冲突或 SHA-512 不符 | 使用标准 `npm pack` / `npm publish` 重新打包 |
| 放行但标 `not-adapted` | 未声明有效 `package.json.dshGo`（v1），或仅声明空 `contributes` 且无实现 | 按下方「原生适配声明」补齐有效插槽或 `dsh-go/view` / `dsh-go/media` |

### 风险标记边界

- **放行并标记**：安装生命周期脚本 / 原生二进制（`high`），子进程 / 文件写入 / 大型压缩混淆源码（`medium`），网络 / 未声明并静态通过原生协议（`low`）。风险等级取最高值，每项最多记录 12 个文件路径写入 `audit.json`。
- **启发式扫描声明**：**自动检查发现的特征不代表插件有恶意**；反之，动态导入/间接调用可能漏检，npm bulk advisory 仅查询该精确包版本，**不解析依赖树**。`integrity` 证明扫描时 npm 给出的 tarball 哈希，宿主实际安装时仍受当前引擎安装接口限制。

---

## 原生适配声明与鸿蒙静态兼容性

### 原生适配声明（`package.json.dshGo`）

复用 DSH Go 已有协议 v1（Schema 见 `vendor/native-schema/`）：

```json
{ "dshGo": { "v": 1, "minApp": "1.0.3", "contributes": {} } }
```

检查器通过 SDK manifest JSON Schema 后，要求至少存在一项有效贡献插槽（支持 `composer.actions`、`message.actions`、`composer.strip`、`panels`、`composer.tools`、`session.actions`、`turn.note`，且跨插槽 `id` 全局唯一），或源码包含 `dsh-go/view` / `dsh-go/media`。仅写空 `contributes: {}` 且无实现时仍标记为 `not-adapted`。

### 鸿蒙兼容性（静态）

检查器从实际包字节生成 `platforms.ohos`，写入 `dsh-go.json` 每个插件条目以及格式 1 索引的 `metadata.platforms.ohos`（作者的 `plugins/*.json` 不接受自填该字段）。报告静态筛查原生模块、子进程、Wasm、命令入口与安装脚本，结果分 `usable` / `partial` / `unavailable`（均标记 `deviceValidated: false`），不代表真机运行证明。详见 [鸿蒙扫描说明](docs/ohos-compatibility.md)。

---

## 维护与发布架构

- 默认分支 `main` 启用严格分支保护、auto-merge 与 squash，要求来自 GitHub Actions 的 `market/catalog` 状态检查。由于 `GITHUB_TOKEN` 无法读取仓库分支保护规则，`check.yml` 校验仓库允许 auto-merge、PR 目标为 `main` 且 head 未变更；分支保护由仓库设置持续强制执行。
- 单条插件 PR 通过 `pull_request_target` 运行可信 base 的代码，按固定 `base...head` SHA 读取唯一常规 JSON blob，绝不 checkout 或执行 PR 代码；涉及脚本/策略/多文件的维护性 PR 不走自动合并，需维护者审查后合并。
- 每日 `watch.yml` 扫描 `dist-tags.latest`，为通过检查的新版开单文件升级 PR 并 dispatch `check.yml`。
- 暂未收录的候选条目放在 `candidates/`，不参与正式索引生成；待满足全部检查条件后再移入 `plugins/`。
