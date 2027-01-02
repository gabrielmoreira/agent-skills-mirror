# 更新日志 · Changelog

每个版本先中文、后英文。发版时把对应版本的正文（不含版本标题）作为 Release 正文，见 `docs/release.md`。

## 2.4.0 · 2027-01-01

### 中文

- **弹窗换新** 对话框和提示条改成毛玻璃，从小到大轻轻弹出，关闭时缩小淡出。Android 上输入法诊断、安装更新、Root 授权和手机操控的老式黑框弹窗换成了同一套圆角卡片。
- **更容易关掉** 点弹窗旁边就是取消，有没保存的内容会先问一句。电脑上按 Esc 先关最上面的弹窗，再一页页返回。
- **提示条不挡输入** 提示条会停在输入框和麦克风上方，到时间自动消失，点一下也能关。
- **宽表格** 左右滑动表格和代码块时，不会再带出侧栏。表格第一列更窄，右侧还有内容时会淡出提示。
- **文案精简** 全 App 的说明缩短，只留下要点。删除、费用、隐私和权限提醒都还在。更新、诊断、反馈草稿等页面也重新排过。
- **文件预览** 点对话里的文件卡片就能预览。蜂巢任务的产出改用整页预览，支持网页、大文件和 Word、PPT 正文。
- **连接与恢复** 修复切换主机或对话后看到旧内容、断线后仍显示在线等问题。正在运行的 DSH 会自动补连。
- **本机引擎** 修复长任务、安装和切回前台时引擎被重启的问题。iOS 会按可用内存放宽引擎的内存上限。
- **蜂巢跨设备** 手机和电脑能更准确地认出同一台设备，也能发现电脑上已安装的 Agent。

iOS 和鸿蒙安装包未签名，需要自己签名后安装。Mac 版未经 Apple 公证，第一次打开请在「系统设置 › 隐私与安全性」里放行。

### English

- **New dialogs** Dialogs and notices are now frosted glass. They spring open from a smaller size and shrink away as they fade. On Android, the old black-framed prompts for keyboard diagnostics, updates, root access and phone control now share one rounded card.
- **Easier to dismiss** Tap beside a dialog to cancel. If you have unsaved changes, the app asks first. On a computer, Esc closes the top dialog, then goes back one page at a time.
- **Notices stay out of the way** Notices sit above the message box and microphone, disappear on their own, and close with a tap.
- **Wide tables** Swiping a table or code block sideways no longer opens the sidebar. The first column is narrower, and the right edge fades when there is more to see.
- **Shorter text** Explanations across the app are cut down to what matters. Warnings about deletion, costs, privacy and permissions remain. The update, diagnostics and feedback pages have a cleaner layout.
- **File previews** Tap a file card in a chat to preview it. Files produced by Hive tasks open in a full page, with support for web pages, large files, and the text of Word and PowerPoint files.
- **Connections** Fixed stale content after switching hosts or chats, and hosts shown as online after a disconnect. The app reconnects to a running DSH automatically.
- **Local engine** Fixed engine restarts during long tasks, installs and returns to the foreground. On iOS, the engine's memory limit now grows with available memory.
- **Hive across devices** Phones and computers recognize the same device more reliably, and Hive finds agents installed on your computer.

The iOS and HarmonyOS packages are unsigned, so you need to sign them before installing. The Mac app is not notarized by Apple. The first time you open it, allow it under System Settings › Privacy & Security.

## 2.3.3 · 2026-12-23

### 中文

- **Skydive 后台屏** 可以搜索并选择要打开的应用，在悬浮窗里实时查看操作。小窗支持拖动、调整大小和最小化。无法显示悬浮窗时，回到 Skydive 页面也能查看预览。应用没能在后台屏打开时会给出提示。
- **操控权限** 在 Skydive 首页统一管理五项权限。开关自动保存，下次开始实时会话时生效，停止后保留。允许操作 DSH Go 自身后，助手也能点击「停止」和「确认」。
- **主屏和语音** 首次使用默认选择主屏并打开语音，点「开始」后就能说出任务。已有的屏幕和语音选择会保留。
- **连接状态** 页面会跟随无障碍和 Shizuku 等通道的连接变化刷新。移除了固定的客户端版本请求头，遇到 403 时会给出更具体的提示。

### English

- **Skydive background screen** Search for an app and watch it run in a floating preview. Drag, resize or minimize the window. An in-page preview is available when the floating window cannot appear. Skydive now tells you if the selected app fails to open on the background screen.
- **Control permissions** Manage all five switches on the Skydive home screen. Changes are saved for the next live session and persist after you stop. Allowing control of DSH Go lets the assistant tap Stop and Confirm in the app.
- **Main screen and voice** New users can tap Start and speak their task. Existing screen and voice preferences are preserved.
- **Connections** Skydive updates its status as accessibility and services such as Shizuku connect or disconnect. The client no longer sends a hardcoded version header, and 403 errors have clearer guidance.

## 2.3.2 · 2026-12-23

### 中文

- **Android 紧急修复** 修复 2.3.1 正式包缺少 Flutter 插件注册代码导致的启动闪退。已安装 2.3.1 且无法打开应用的用户，请下载完整 APK 直接覆盖安装，保留应用数据。请勿卸载或清除数据。
- **Skydive 实验室** 保留 Shizuku 和自连 ADB 下 UID 2000 与调用包名不匹配的修复。2.3.0 用户可直接增量更新到 2.3.2。

### English

- **Android hotfix** Restored Flutter plugin registration to fix the launch crash in 2.3.1. If you cannot open 2.3.1, install the full APK over it to keep your data. Do not uninstall the app or clear its data.
- **Skydive Lab** Includes the fix for the UID 2000 package mismatch with Shizuku and wireless ADB. Users on 2.3.0 can update directly to 2.3.2 with a delta.

## 2.3.1 · 2026-12-23

### 中文

- **Android · Skydive 实验室** 修复部分设备使用 Shizuku 或自连 ADB 时，发送第一条指令后因系统校验调用包名与 UID 2000 失败，导致「后台屏」无法启动的问题。已配对的设备无需重新配对。

### English

- **Android · Skydive Lab** Fixed a startup failure on some devices where sending the first instruction with Shizuku or wireless ADB connected triggered a package name mismatch for UID 2000. Existing ADB pairings remain valid.

## 2.3.0 · 2026-12-22

### 中文

欢迎来到 **DSH Go `2.3.0`**！本次版本迎来两大里程碑：Android 端全新实验功能 **Skydive 实验室**正式合入主线，让你能直接与 ChatGPT 实时共享屏幕、开口对话、看它在屏幕上落笔圈画并替你操控手机；与此同时，**macOS（Apple 芯片 / Intel）与 Linux x64 桌面端**正式加入，与 Windows 一起实现桌面三端齐发；蜂巢（Agent Hive）与伙伴小屋也迎来 Super Agent 总控台与 WebDSH / 官方 DSH Desktop 互通升级。

如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下！

#### 新功能

- **重磅实验功能：Skydive 实验室（Android 实时看屏、语音对话、画屏批注与控屏执行）。**
  - **边看、边说、边操作**：在 Android 端开启 Skydive 并登录支持 Skydive 的 ChatGPT 订阅账号（凭据加密存于本机）后，写下任务或直接留空开口说话，即可将所选屏幕（及可选麦克风）实时共享给 ChatGPT，由它实时看懂屏幕内容、语音回应并直接动手执行操作。
  - **三种操控方式按需切换**：支持**「后台屏」**（在独立虚拟屏后台干活、你继续正常刷手机，单次任务默认走后台屏）、**「主屏」**（经 Shizuku / 无线 ADB / Root 直控眼前屏幕）与**「主屏 · 无障碍」**（无需 Shizuku，开启系统无障碍即可使用）。
  - **实时语音、无限画屏批注与双模式可视光标**：支持实时语音外放与随时打断播报、实时字幕展示；AI 可在屏幕上自由落笔圈选与箭头批注（取消笔画数量与点数上限，历史笔画自动合成底图、千级笔画零卡顿，支持一键清除）；提供**「丝滑优先」**（默认，光标滑到位后二次复核安全规则再点击）与**「速度优先」**（零等待即时落点）两种光标手感。
  - **全新居中展开灵动悬浮岛与严格安全护栏**：与手机操控条共用全新的「先宽后高」平滑展开悬浮岛（告别展开抖动），实时显示共享/等你确认/安全暂停状态；须手动点击「开始」才会开启共享，银行、支付、密码等敏感页面完整沿用手机操控安全规则。
- **桌面端三平台齐发：新增 macOS（Apple 芯片 & Intel）与 Linux x64，全桌面统一升级。**
  - **全新 macOS 桌面端（macOS 13+，`.dmg` 双架构）**：原生壳深度适配——系统红绿灯居中融入 40pt 标题栏（全屏/缩放/浅深色切换自动归位）、跟随 App 六语切换的原生菜单栏与 `⌘` 快捷键、单色模板菜单栏图标、`⌘V` 粘贴图/文件与拖拽上传、提示音、登录项自启、关窗收起与 `⌘Q` 优雅停主机，密钥安全存入登录钥匙串；内置 Node 22 与 npm 并支持应用内下载 `.dmg` 校验签名原地更新（暂未 Apple 公证，首次打开请在系统设置放行）。
  - **全新 Linux x64 桌面端（自包含 `.AppImage` / `.tar.gz`）**：基于 Ubuntu 22.04（glibc 2.35）基线内嵌 Node 22，解压或双击即用，AppImage 升级后自动更新桌面自启项路径。
  - **Windows 桌面端持续同步（`-setup.exe` / `.zip`）**：与 macOS / Linux 共用统一桌面壳、独立主机与加密网关。
- **蜂巢（Agent Hive）生态互通与体验全面焕新。**
  - **接入 WebDSH 与官方 DSH Desktop**：支持与 WebDSH 及官方 DSH Desktop 互通，复用原生会话与插件并支持会话邀请、群成员选择与本地日志补全 ACP 历史。
  - **同后端多实例成员 & 逐席位精细配置**：同一 Agent 后端可在蜂巢中添加多个独立实例成员，支持按席位独立配置模型、思考深度与工作区，普通成员也可按需拉人协作。
  - **蜂巢群聊与总览重排**：群聊支持「气泡（默认，顶嵌被回复原话）」与「纯文字」双排版，抬头清晰标注谁问谁、谁回复谁与时间；重构蜂巢总览、成员侧栏与可拖拽时间轴。
- **伙伴小屋升级为蜂巢 Super Agent 总控台 & 「她一直在」原地对话。**
  - **Super Agent 总控台与精修视觉**：伙伴小屋可直接作为蜂巢总控台调度多 Agent，工具与蜂巢改用卡片呈现；新增思考与工具过程默认隐藏开关，精修无框三轴与流光表现，聊天页支持按设备记忆「气泡 / 纯文字」。
  - **「她一直在」看屏吐槽原地续聊**：点她或点看屏吐槽即可原地展开同一条对话（自动带上当时看到的内容）并汇入记忆整理。
- **媒体生图多渠道拓展**：拓展 **千问、智谱、MiniMax、xAI** 渠道支持，完善媒体与模型配置。

#### 修复

- **蜂巢与跨主机稳定性。** 强化跨主机 Agent 提问/接手/撤回回执与投递顺序，修复蜂巢中继回卷流控死锁与 DSH Remote 重连恢复隐患。
- **生图、外部 Agent 与 UI 细节修复。** 修复生图审批、Windows / 鸿蒙适配与折叠泄漏；修复外部 Agent 会话列表 1970 时间戳、`acp:dsh` 空白回退与失效临时目录刷屏；修复胶囊/卡片收展换位时露出方形灰底以及 Skydive 纯黑批注色 NaN 闪退问题。

### English

Welcome to **DSH Go `2.3.0`**! This release marks two major milestones: the experimental **Skydive Lab** on Android arrives on `main` — letting ChatGPT view your chosen screen live, talk with you by voice, annotate directly on screen, and operate your phone hands-free — alongside full **macOS (Apple Silicon & Intel)** and **Linux x64** Desktop apps joining Windows for complete three-platform desktop parity, plus Companion Room's upgrade into a Hive Super Agent console and WebDSH / official DSH Desktop integration.

If DSH Go helps your workflow, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

#### New Features

- **Spotlight — Skydive Lab (Android live screen sharing, voice, on-screen annotations & control).**
  - **See, speak, and act in real time:** Sign into an eligible ChatGPT subscription (credentials encrypted locally), describe a task or simply start speaking, and share your chosen screen (plus optional microphone) live with ChatGPT so it can see what is on screen, respond by voice, and drive actions directly.
  - **Three control modes:** Choose **Background display** (operates on an isolated virtual display while you keep using your phone; default for single tasks), **Main screen** (via Shizuku, wireless ADB, or Root), or **Main screen · Accessibility** (works without Shizuku).
  - **Live voice, unlimited on-screen drawings & dual pointer feel:** Includes live voice with speaker/interrupt controls and captions, unlimited on-screen pen/callout annotations (older strokes flatten onto a backing bitmap for lag-free rendering with one-tap clear), and selectable pointer modes — **Smooth first** (default, glides into place and re-checks safety rules before tapping) or **Speed first** (instant taps).
  - **Refined floating island & safety guardrails:** Shares the new jitter-free center-expanding floating island with Phone Control to show sharing, approval, and safety-pause states; sharing starts only on explicit tap, and sensitive screens (banking, payments, passwords) inherit all Phone Control safety blocks.
- **Full Desktop Trio — New macOS (Apple Silicon & Intel) & Linux x64 alongside Windows.**
  - **macOS Desktop (macOS 13+, Apple Silicon & Intel `.dmg`):** Native shell with vertically centered traffic lights in a 40pt title bar, 6-language localized menu bar with `⌘` shortcuts, monochrome template menu bar icon, `⌘V` image/file paste & drag-and-drop, sound cues, Launch at Login, hide-on-close / clean `⌘Q` host shutdown, Login Keychain storage, bundled Node 22 + npm, and SHA-256/signature-verified in-app `.dmg` updates (not yet Apple-notarized; allow on first launch in System Settings).
  - **Linux x64 Desktop (`.AppImage` & `.tar.gz`):** Self-contained Ubuntu 22.04 (glibc 2.35) baseline with bundled Node 22 and automatic autostart path updates when upgrading AppImages.
  - **Windows Desktop (`-setup.exe` & `.zip`):** Continues in lockstep on the shared desktop shell, managed host, and encrypted gateway.
- **Agent Hive ecosystem & UX overhaul.**
  - **WebDSH & official DSH Desktop integration:** Interoperates with WebDSH and official DSH Desktop with native session/plugin reuse, session invites, member picking, and local-log ACP history backfill.
  - **Multi-instance backends & per-seat configuration:** Add multiple instances of the same backend into a Hive, configure model / reasoning effort / workspace per seat, and let members invite peers on demand.
  - **Refreshed Hive group chat & overview:** Switchable Bubble (default, with embedded reply quotes) and Plain-text styles with explicit sender/recipient headers and timestamps, redesigned overview/member sidebar, and a seekable activity timeline.
- **Companion Room as Hive Super Agent Console & inline "Always Here" chat.**
  - **Super Agent hub & UI polish:** Companion Room can orchestrate Hives directly with card-based tool/Hive rows, a default-hide toggle for reasoning/tool traces, refined frameless tri-axis/aurora visuals, and per-device Bubble/Plain-text preference.
  - **Inline chat from screen commentary:** Tap your companion or a screen remark to expand the same conversation in place (carrying what was seen on screen) and fold it into memory consolidation.
- **Expanded media channels:** Added **Qwen, Zhipu, MiniMax, and xAI** provider channels for media and models.

#### Fixes

- **Cross-host Hive reliability.** Hardened cross-host delivery receipts, ordering, and recovery; fixed Hive relay backpressure deadlocks and DSH Remote reconnect issues.
- **Media, external Agents & UI polish.** Fixed image-generation approvals, Windows/OHOS issues, and collapse leaks; fixed 1970 timestamps in external Agent session lists, `acp:dsh` empty fallback, and stale temp-directory spam; fixed gray background flash on capsule expand/collapse and a pure-black annotation NaN crash in Skydive.

## 2.2.0 · 2026-12-20

### 中文

这是 `2.1.2` 之后的一次重量级跨网协同与插件生态升级：为蜂巢带来零依赖自建盲中继、WebRTC P2P 直连升级、无需安装 DSH 的内置 DSH Remote 接入以及桌面端 SSH 蜂巢；原生插件协议升级至 **NA v1.5**，全面打通全接缝本体 UI 插槽、外部 Agent 对话页原生 UI 平权、离线轻沙箱画布与声明式主题包；并打通手机操控与插件 MCP 的多后端共享。

如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下！

#### 新功能

- **跨网自建中继与 P2P 直连、内置 DSH Remote 接入与桌面端 SSH 蜂巢。**
  - **免登录自建盲中继与 P2P 升级**：新增零依赖加密盲中继服务（`services/gateway-relay`，支持 Node 22 / Docker 与 Cloudflare Workers Durable Objects），端到端 Noise IK 加密透传、中继节点不可见明文，配对链接支持携带中继地址（`&r=`）并支持配对后随时修改；跨网连通后自动在加密通道内升级为 WebRTC P2P 直连降低延迟（鸿蒙端保持纯中继路径）。
  - **桌面端内置 DSH Remote（免装 DSH）**：桌面独立 `agent-host` 原生集成 `ds-harness-remote` v1 接入，支持邮箱密码 + 2FA、OAuth 扫码、8 位配对码及自建服务端，无需在电脑预装 DSH 即可跨网使用外部 Agent 并参与多主机并发蜂巢。
  - **同公钥统一路由与多源蜂巢**：手机端按主机身份公钥自动合并局域网配对电脑与同机 DSH Remote 主机，自动按「局域网 → 自建中继 / P2P → DSH Remote」智能回退；单码统一扫描、支持离线主机移除与局域网/跨网可见范围标识。
  - **桌面端与移动端 SSH 蜂巢**：桌面端新增 SSH 主机卡片，双端均支持将 SSH 主机（含「仅外部 Agent、不装 DSH」模式）一键接入蜂巢（开启前强制 TOFU 主机指纹确认），并补齐移动端配对电脑的中继与 SSH 编辑入口。
- **NA v1.5 插件自由度拓展与外部 Agent 原生 UI 平权。**
  - **全接缝本体 UI 插槽**：新增设置中心分组、对话顶栏、空态起始卡、快捷面板、侧边抽屉、终端工具条、概览卡及文件 / 产物 / Diff 上下文入口；所有接缝带来源插件徽标并支持在设置中自由显隐与置顶。
  - **外部 Agent 对话页全平权**：Claude Code、Codex 与各类 ACP 智能体对话页现可同等使用原生插件插槽、自定义 `/` 斜杠指令、`@` 提及、零 WebView 声明式围栏卡片与常驻 Dock。
  - **新交互效果、钩子、存储与画布/主题包**：新增 `attach` / 带参 `open` / `prompt` 效果、生命周期钩子、可选发送前钩子（默认关闭、超时自动放行并带市场风险标识）、插件私有 KV 存储与桌面端文件能力；支持声明式主题包（全仓 WCAG 4.5:1 对比度兜底）与离线本地轻沙箱画布（无 WebView 平台自动回退至原生面板，并与网页版插槽自动去重）。
- **多后端 MCP 共享与插件门控的 Android 底层能力基建。**
  - **多后端 MCP 共享**：打通 `dsh-go-bridge` 的手机操控 MCP（`phone`）与插件注册的 MCP 服务共享，Claude Code、Codex、Antigravity、Gemini、OpenCode、Qwen 及自定义 ACP 等外部后端现均可直接调用手机操控与插件 MCP 工具。
  - **插件门控的 Android 通用 Root 基建（默认不自带、不开启）**：DSH Go 应用本身**不附带 Root 能力，也不默认开放 Root 权限**，App 侧对 Root 权限保持严格限制与中性协议门控（停用/卸载对应插件或进入安全模式时立即回收全部授权与进程）；本次仅预留底层插件门控基建，如有进阶需求请在充分了解系统与数据风险的前提下自行探索。

#### 修复

- **外部 Agent 活跃回合停止键修复。** 修复 Claude 等外部 Agent 正在流式输出时因日志窗口裁剪或状态同步遗漏导致状态误回空闲、输入框停止按钮消失的问题，确保活跃回合始终可稳定显示停止键并可靠取消。
- **桌面端工作区选择兜底修复。** 修复桌面端连接本机引擎添加工作区遇到 `pickerUnavailable` 卡在报错页且无法手动输入路径的问题，本机连接现自动回退至系统文件夹选择窗口，同时支持直接输入路径创建工作区。
- **DeepSeek 缺 API Key 一键切账号线路。** 修复已登录 DeepSeek 账号但旧对话停留在 API Key 线路导致反复报缺凭据的问题；账号线路存在同名模型时，提示行直接提供一键「改用 DeepSeek 账号」并自动重发本轮。

### English

This release follows `2.1.2` with major cross-network Agent Hive upgrades and a leap forward for the native plugin ecosystem: zero-dependency self-hosted blind relays with WebRTC P2P direct upgrades, built-in DSH Remote support without installing DSH, desktop SSH Hive hosting, the **NA v1.5** plugin expansion (full UI seams, external-agent UI parity, hooks/KV storage, offline sandbox canvases, and declarative theme packs), and multi-backend MCP sharing.

If DSH Go helps your workflow, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

#### New Features

- **Cross-network self-hosted relay & P2P, built-in DSH Remote, and Desktop SSH Hive.**
  - **Account-free blind relay & WebRTC P2P upgrade:** Added a zero-dependency encrypted blind relay (`services/gateway-relay` for Node 22/Docker and Cloudflare Workers Durable Objects) with Noise IK end-to-end encryption, `&r=` relay pairing links, post-pairing relay editing, and automatic in-band WebRTC DataChannel P2P upgrades (HarmonyOS stays on pure relay).
  - **Built-in DSH Remote on Desktop (no DSH required):** `agent-host` now ships a native `ds-harness-remote` v1 adapter supporting email/password + 2FA, OAuth QR sign-in, 8-digit pairing codes, and self-hosted servers so external agents join cross-network Hives without installing DSH.
  - **Unified public-key routing & multi-source Hives:** Mobile automatically merges LAN-paired computers and matching DSH Remote hosts by 32-byte identity key with smart `LAN → self-hosted relay/P2P → DSH Remote` fallback, unified QR scanning, offline host removal, and clear LAN vs. cross-network indicators.
  - **Desktop & mobile SSH Hive support:** Added the Desktop SSH hosts card and `joinHive` support across SSH hosts (including Agents-only mode without DSH) with strict TOFU host-key pinning, plus mobile relay/SSH editing for paired computers.
- **NA v1.5 native plugin expansion & external-agent UI parity.**
  - **Full native UI seams:** Added plugin mount points across Settings groups, chat headers, empty-state starters, quick panels, drawers, terminal toolbars, overview cards, and file/artifact/diff contexts — all labeled with source plugin badges and user visibility/pinning controls.
  - **External-agent UI parity:** Native plugin seams, custom `/` commands, `@` mentions, zero-WebView declarative fence cards, and persistent docks now work across Claude Code, Codex, and ACP agent chats.
  - **Effects, hooks, KV storage, theme packs & sandbox canvases:** Added `attach`, parameterized `open`, and `prompt` effects, lifecycle hooks, opt-in `beforeSend` guards (off by default, fail-open with marketplace risk badges), private KV storage, desktop file capabilities, declarative theme packs with WCAG 4.5:1 contrast guards, and offline sandboxed canvases with automatic non-WebView fallback and web-slot deduplication.
- **Multi-backend MCP sharing & plugin-gated Android Root foundation.**
  - **Shared MCP across all Agent backends:** External backends (Claude Code, Codex, Antigravity, Gemini, OpenCode, Qwen, and custom ACP) can now access the Android phone-control MCP (`phone`) and plugin-registered MCP servers through `dsh-go-bridge`.
  - **Plugin-gated Android Root foundation (restricted & off by default):** DSH Go itself **does not bundle or enable Root access**, and strictly restricts Root permissions on the app side behind neutral plugin capability gating (immediately tearing down active processes and sessions when a plugin is disabled/uninstalled or Safe Mode is entered). This release only provides the underlying gated infrastructure for advanced users to explore at their own discretion after understanding the risks.

#### Fixes

- **Keep active external turns stoppable.** Fixed an issue where streaming external Agent turns (especially Claude Code) could drop back to `idle` and hide the stop button due to feed compaction or state sync gaps, ensuring reliable live status and cancellation.
- **Desktop workspace folder picker fallback.** Fixed adding a workspace on local Desktop engines stalling on `pickerUnavailable`; local hosts now fall back to the native system folder picker and allow direct typed path creation.
- **One-tap DeepSeek account switch on missing API key.** When signed into a DeepSeek account while an older chat remains on the API key route, the missing-credential notice now offers a one-tap switch to the DeepSeek account route and retries automatically.

## 2.1.2 · 2026-12-19

### 中文

这是 `2.1.1` 之后的一次体验精修与底层解耦更新：为 Windows 桌面端补齐一键安装器、四步首启向导与应用内自更新，彻底将 Agent 扫描与连接控制面从 `dsh web` 解耦，带来手机与桌面双端一致的默认启动项与蜂巢群管改名能力，并全新升级了单环水晶成员轮盘。

如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下！

#### 新功能

- **Windows 桌面端一键安装器、首启向导与应用内自更新（`dsh-go-windows-x64-2.1.2-setup.exe` / 便携 `.zip`）。**
  - 新增 Inno Setup 一键安装包（支持免管理员静默覆盖升级与自动更新校验），同时继续提供解压即用的便携版压缩包。
  - 首启提供 4 步图形化引导向导（本机 Agent 扫描、偏好设置、手机配对与就绪），并接入桌面端侧栏与托盘应用内更新检查和一键安装重启。
- **双端默认启动项与按需拉起 DSH。**
  - 手机端与桌面端现均可在「设置 → Agent」中为每台主机单独指定默认启动引擎（跟随上次 / DSH / Antigravity / Codex / Claude / 自定义 ACP），冷启动首帧直达目标引擎且临时切聊不覆盖默认项。
  - 桌面端默认启动外部 Agent 时不再强制拉起 `dsh web`，SSH 远程主机新增「仅使用外部 Agent（不装 DSH）」模式，启动与切换更轻快。
- **蜂巢（Agent Hive）群管升级与全新 v2 单环水晶成员轮盘。**
  - 双端补齐蜂巢解散房间、移出成员与成员自定义改名能力（不中断当前会话、跨设备 CRDT 同步，完整支持中文昵称与多词 `@提及`）。
  - 全新升级单环水晶弯月成员轮盘 + 底侧一体化正排焦点名片：浅色模式消除右上角暗角，支持桌面右键秒开、停驻悬停高亮、向左下拖拽零延迟拉出、滚轮切人与 `Esc` 独立收起，并将模糊与图标动画隔离至纯合成层。

#### 修复

- **桌面端退出与生命周期根治。** 退出时立即隐藏窗口并优雅清理本机托管 `agent-host` 与 `dsh web`（不再残留后台 `node.exe`），同步修复 Windows Win32 析构顺序导致的偶发崩溃（`0xc0000005`/`0xc000041d`）；升级或卸载安装器前自动精确停机。
- **解耦 `dsh web` 绑定与打包构建号透传。** 解除首次向导扫描、UI 状态与远程 SSH 路径对 `dsh web` 的强绑定；修复桌面构建脚本未透传 `DSH_APP_VERSION` 导致升级后本机 `~/.dsh-go/host` 跳过热更新的问题；修复宽屏嵌套 `Overlay` 下轮盘偏移与侧栏拖动热区。

### English

This release follows `2.1.1` with major Desktop ergonomics, DSH decoupling, Hive management upgrades, and a redesigned radial member picker: a one-click Windows installer with a 4-step setup wizard and in-app auto-updater, per-host default startup agents across mobile and desktop, Hive room/member management with live custom renaming, and a crisp v2 single-ring Liquid Glass member dial.

If DSH Go helps your workflow, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

#### New Features

- **Windows Desktop one-click installer, setup wizard & in-app auto-updater (`dsh-go-windows-x64-2.1.2-setup.exe` / portable `.zip`).**
  - Ships an Inno Setup one-click installer alongside the portable zip, supporting non-admin upgrades and SHA-256 verified in-app updates from the sidebar and system tray.
  - Adds a 4-step onboarding wizard covering local Agent discovery, preferences, and phone pairing.
- **Cross-platform default startup agent & lazy DSH startup.**
  - Both mobile and desktop now let you choose a per-host default startup engine under Settings → Agents (Follow last used, DSH, Antigravity, Codex, Claude, or custom ACP), preloaded before first frame without temporary chat switches overwriting your default.
  - Desktop no longer forces `dsh web` to start when launching directly into external agents, and SSH hosts now support an Agents-only mode (`SshDshMode.none`) without installing DSH.
- **Agent Hive management parity & v2 Liquid Glass member dial.**
  - Added room deletion, member removal, and live custom seat renaming across desktop and mobile without interrupting running sessions, synced via CRDT with full CJK and multi-word `@mention` support.
  - Redesigned `HiveDial` into a clean single-ring crystal crescent with an integrated upright nameplate pill, airy light-mode backdrop, instant drag-to-open, desktop right-click/hover/scroll/`Esc` controls, and zero-`saveLayer` compositor-only animations.

#### Fixes

- **Clean Desktop shutdown & Win32 crash fix.** Desktop now hides immediately on quit, gracefully stops the bundled `agent-host` and `dsh web` with zero orphaned `node.exe` processes, stops exact-path bundled hosts during installer upgrades/uninstalls, and fixes Win32 teardown order crashes on Windows.
- **Decoupled `agent-host` paths & Desktop build version propagation.** Removed unnecessary `dsh web` coupling from wizard scanning, connection state, and non-DSH UI paths; passed UTC+8 `DSH_APP_VERSION` in `build-desktop.ps1` so `~/.dsh-go/host` upgrades cleanly on every release; fixed wide-screen nested-`Overlay` dial anchoring and sidebar drag hotzones.

## 2.1.1 · 2026-12-18

### 中文

这是 `2.1.0` 之后的一次功能增强与全端稳定性更新：把自定义模型渠道与本地协议互转网关带给全部 Agent 后端，新增日/俄/西/韩四语界面与六语 README，大幅升级 Windows 桌面端剪贴板粘贴、文件拖拽上传与本机/WSL Agent CLI 扫描体验，并集中修复蜂巢协作、托管主机、远程 SSH 及 Android / iOS / 鸿蒙三端的多项核心稳定性问题。

如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下！

#### 新功能

- **多 Agent 自定义模型渠道与本地协议互转网关。**
  - 自定义模型渠道现已覆盖全部 Agent 后端（DSH、Claude Code、Codex 与各类 ACP 智能体），支持独立 OAuth 状态探测与对话中随时切换模型渠道。
  - 内置本地回环多协议互转网关，自动在 OpenAI / Anthropic 等协议间桥接转换，降低不同 Agent 引擎接入同一模型渠道的配置门槛。
- **内置日语、俄语、西班牙语与韩语多语言适配。**
  - App 内置语言扩展至 6 种（中文、英文、日语、俄语、西班牙语、韩语），同步为非中英鲸屿卡片页脚补齐防溢出缩放保护；仓库文档新增六语 README（默认英文）并配齐多 Agent、蜂巢与 Live2D 伙伴小屋实机展示图。
- **Windows 桌面端体验持续增强（`dsh-go-windows-x64-2.1.1.zip`）。**
  - **剪贴板粘贴与文件拖拽上传**：聊天输入框支持直接粘贴剪贴板图片/附件以及直接拖入本地文件发送，同时完善截断 DIB 位图处理与拖拽回调稳定性。
  - **本机与 WSL Agent CLI 扫描引擎升级**：支持实时 PATH 解析、冷启动安全的 WSL 扫描、渐进式后台刷新（SWR）与自定义 CLI 路径覆盖，检测更准、刷新更轻快。
  - **原生插件插槽与桌面全功能入口对齐**：补齐原生插槽挂载点、`ui.json` 隐藏项控制与桌面端全功能入口。

#### 修复

- **蜂巢多 Agent 协作与跨设备节点完善。** 支持蜂巢房间席位移除与重新绑定、删除会话后死句柄自动自愈、离线同步的单调墓碑删群以及基于 SSH `agent-host` 的跨设备蜂巢节点接入；同步加固通道背压、中继 ACK、房间事务、安装锁与 ACP 生命周期处理。
- **桌面端、托管主机与会话同步修复。** 修复托管 `dsh web` 启停生命周期与双实例探测，SSH 远程引导支持只读复用存活的 `agent-host` `dsh web` 实例；补齐外部桌面会话工作区同步与通知轮询并避免抢占活跃对话轮次；修复桌面端 DeepSeek 账号登录、本机地址规范化、Windows ANGLE 软件渲染回落与中断对话误报引擎重启文案。
- **远程 SSH 凭据脱敏与手动回退。** 已保存的 SSH 私钥、口令、密码与附着令牌不再明文回填到编辑框，改以已保存状态展示并支持留空保留、替换或显式清除；自动检测 Agent 失败时直观展示具体原因并提供手动路径与自定义 ACP 回退入口。
- **Android / iOS / 鸿蒙三端稳定性修复。**
  - **Android**：区分主动停止与 LMK 外部误杀，即使包装器以退出码 0 退出也能按退避策略自动恢复；重构后台虚拟屏释放流程，先清理专属虚拟屏上的任务再销毁虚拟屏，修复主屏抢焦与销毁卡死问题。
  - **iOS**：修复语音通话 TTS 与异常崩溃问题。
  - **鸿蒙**：修复鸿蒙 small-icu 环境下 `Intl.Segmenter` 闪退问题，并同步更新 OHOS/iOS 引擎组合删除钩子校验。

### English

This release follows `2.1.0` with major workflow upgrades and cross-platform stability fixes: custom Model Channels with a local loopback protocol-translation gateway for all Agent backends, 4 new built-in UI languages (Japanese, Russian, Spanish, Korean) with six-language READMEs, clipboard paste & drag-and-drop uploads plus upgraded local/WSL CLI discovery on Windows Desktop, and targeted stability fixes across Agent Hive, managed hosts, SSH remotes, Android, iOS, and HarmonyOS.

If DSH Go helps your workflow, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

#### New Features

- **Custom Model Channels & local protocol-translation gateway across all Agents.**
  - Custom Model Channels now work across every Agent backend (DSH, Claude Code, Codex, and ACP agents), with independent OAuth probing and seamless mid-workflow channel switching.
  - A built-in local loopback gateway translates between model protocols automatically so different Agent engines can share the same channel smoothly.
- **Built-in Japanese, Russian, Spanish & Korean localization.**
  - Expanded in-app UI localization to 6 languages with overflow-safe Whale Island footer scaling, alongside six-language repository READMEs (English default) featuring multi-Agent, Hive, and Live2D Companion screenshots.
- **Windows Desktop upgrades (`dsh-go-windows-x64-2.1.1.zip`).**
  - **Clipboard paste & drag-and-drop attachments:** Paste images/attachments directly from the clipboard or drag files into the Desktop composer, with safer DIB handling and drop callback preservation.
  - **Upgraded local & WSL Agent CLI discovery:** Live PATH resolution, cold-start-safe WSL scanning, progressive SWR refresh, and per-host custom CLI path overrides.
  - **Native plugin slots & desktop entry parity:** Aligned native plugin slot mount points, `ui.json` hidden-item controls, and full-feature Desktop entry points.

#### Fixes

- **Agent Hive & cross-device node reliability.** Added Hive seat removal/rebind, dead-handle self-healing after session deletion, monotonic tombstones for offline room deletion sync, and SSH `agent-host` cross-device Hive nodes; hardened tunnel backpressure, relay ACKs, room transactions, install locks, and ACP lifecycle handling.
- **Desktop, managed host & session sync fixes.** Fixed managed `dsh web` start/stop lifecycle and dual-instance probing, reused live `agent-host` `dsh web` instances read-only during SSH bootstrap, completed external session workspace sync and notification polling without hijacking active turns, and fixed Desktop DeepSeek sign-in, local host normalization, Windows ANGLE software fallback, and interrupted-turn wording.
- **SSH secret redaction & manual agent fallback.** Saved SSH private keys, passphrases, passwords, and attach tokens are no longer prefilled into text fields (keep-if-empty semantics with explicit replace/clear); failed agent auto-detection now surfaces actionable error reasons with direct manual CLI path and custom ACP fallback entries.
- **Android, iOS & HarmonyOS stability fixes.**
  - **Android:** Distinguishes intentional stops from unexpected external/LMK kills even when wrappers exit with code 0 so automatic backoff recovery works reliably; drains tasks scoped to the owned virtual display before tearing it down to prevent main-screen focus steal and teardown deadlocks.
  - **iOS:** Fixed voice-call TTS and exception crashes.
  - **HarmonyOS:** Fixed `Intl.Segmenter` crashes under HarmonyOS small-icu and synced OHOS/iOS session-deletion composition checks.

## 2.1.0 · 2026-12-17

### 中文

欢迎来到 **DSH Go `2.1.0`**！本次版本带来两大重磅里程碑：**蜂巢 / 蜂群多 Agent 协作模式（Agent Hive）**与 **Windows 桌面端客户端**。

**什么是蜂巢 / 蜂群模式？** 在 `2.0.0` 打通多 Agent 后端的基础上，`2.1.0` 让不同引擎的 Agent 不再各自为战：无论是 **DSH**、**Claude Code**、**Codex** 还是各类 **ACP 智能体**，在蜂巢里彼此地位平等、没有固定中心总管——它们可以在同一台主机上，也可以**跨手机与多台电脑**直接互相提问、留言，甚至被你拉进同一个群里组成「蜂群」协同攻坚，而你在手机或电脑上能实时看到全过程、随时插话或拍板。

如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下！

#### 新功能

- **蜂巢 / 蜂群（Agent Hive）多 Agent 协同工作流。**
  - **一键拉群与两种协作方式**：随时挑选多位同机或跨设备的 Agent 拉一个群，说明你想做成的目标，支持两种模式——**「分工做」**（由指定开头成员拆解任务到群看板，其余空闲 Agent 自动认领、推进步骤并登记产出文件，全部做完后自动复核整体结果）与**「各想各的」**（成员互不可见各自独立作答，全部答完后自动汇总合成结论）。
  - **独立复核与自由互问**：单聊里可以随时点**「叫别的 Agent 看看」**，请另一个 Agent 独立审一遍刚完成的改动并带回意见；群内支持 `@成员` 定向叫醒、结构化 Peer 消息气泡与图片/文件附件共享。
  - **分席位权限与集中审批（「等你决定」）**：开群时可为每位成员单独设定权限模式（**每次询问 / 自动编辑 / 计划 / 只读 / 全部放行**），进群后随时调整；各成员触发的操作审批与提问集中汇总到「等你决定」，支持一键全部允许本次、本房间放行或说明原因拒绝。
  - **跨设备蜂群互通与全局视图**：打开「和其他设备互通」后，手机作为加密流中继把多台电脑上的 Agent 拉进同一座蜂巢，某台设备短暂离线回来仍可接续推进；配套蜂巢地图、房间对话、看板、动态时间轴以及伙伴联动感知，连接老版主机时自动平滑回退既有会话路径。
- **全新 Windows 桌面端客户端（`dsh-go-windows-x64-2.1.0.zip`）。**
  - **开箱即用的原生桌面体验**：内置 Node 22 与 VC++ 运行库，解压即用；提供首启引导（自动扫描本机可用 Agent 并引导连接手机）、侧栏 Agent 引擎切换、自定义窗口控制与收进系统托盘后台保活、桌面音效提示、右键快捷菜单与快捷键（`Ctrl+K` 搜索、`Ctrl+/` 快捷键表）以及桌面端玻璃材质渲染性能专项优化。
  - **加密局域网直连网关与手机配对**：内置基于 Noise IK 协议的桌面加密网关与局域网发现，支持一键提权添加 Windows 防火墙专用网络放行规则；手机版 DSH Go 在远程页扫码即可安全配对电脑，直接在跨设备蜂巢中调用电脑端 Agent。

#### 修复

- **状态宠物 AOT 稳定性修复**：修复 Dart AOT 编译下 `petPendingProvider` 在特定路径可能触发空指针解引用的问题。
- **多后端通道与跨端细节打磨**：修复远端 `AgentChannel` 连接老版无 Hive Feed 主机时的 `attach`/`detach` 竞态问题，完善主机切换面板、远程电脑配对分组与跨端布局表现。

### English

Welcome to **DSH Go `2.1.0`**! This release introduces two major milestones: **Agent Hive (swarm-style multi-agent collaboration)** and the **Windows Desktop app**.

**What is Agent Hive?** Building on `2.0.0`'s multi-backend foundation, `2.1.0` lets **DSH**, **Claude Code**, **Codex**, and **ACP agents** work together as peers with no single boss agent — on the same computer or **across your phone and multiple computers**. Agents can ask each other questions, leave notes, or join a shared room to tackle a goal as a coordinated swarm while you follow every step, steer the conversation, and stay in control of approvals.

If DSH Go helps your workflow, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

#### New Features

- **Agent Hive (swarm multi-agent collaboration).**
  - **Group rooms with two collaboration modes:** Pull any mix of local or cross-device agents into one room, describe the goal, and choose **Split work** (designated starter(s) break work onto a shared task board while idle peers claim tasks, report progress, record produced files, and trigger a final review once all tasks finish) or **Think independently** (each agent answers without seeing the others, then the starter synthesizes one final answer).
  - **Independent second opinion & structured peer messaging:** From any chat, ask another agent to independently review what was just done and bring back feedback; rooms support `@member` wake-ups, structured peer message bubbles, and shared images/files.
  - **Per-seat permissions & centralized approvals:** Set each room member's permission mode independently (**Ask every time / Auto-edit / Plan / Read-only / Bypass all**) at creation or any time afterwards; approvals and questions aggregate into **Waiting for you** with one-tap approve-all-once, allow-for-room, or reject-with-reason actions.
  - **Cross-device swarm relay & live overview:** Enable cross-device peering so your phone relays Hive feeds between multiple computers (resuming seamlessly after brief disconnects), complete with Hive overview, room chat, task board, timeline, companion awareness, and automatic fallback against older hosts.
- **Windows Desktop app (`dsh-go-windows-x64-2.1.0.zip`).**
  - **Self-contained native desktop shell:** Bundles Node 22 and VC++ runtime libraries — extract and run, with first-launch onboarding, sidebar agent switcher, custom window controls with close-to-tray background hosting, desktop sound cues, context menus & keyboard shortcuts (`Ctrl+K` search, `Ctrl+/` cheat sheet), and desktop glass rendering optimizations.
  - **Encrypted LAN gateway & phone pairing:** Built-in Noise IK encrypted desktop gateway with LAN discovery and one-click Windows Firewall elevation lets you scan a QR code from mobile DSH Go to pair your computer and bring its agents directly into your Hive.

#### Fixes

- **Status pet AOT fix:** Prevented a Dart AOT LICM null dereference in `petPendingProvider`.
- **Multi-backend channel & UI polish:** Fixed a link/detach race in remote `AgentChannel` against hosts without Hive feed support, alongside host switcher, Remote screen Computers section, and cross-platform glass refinements.

## 2.0.0 · 2026-12-16

### 中文

欢迎来到 **DSH Go `2.0.0`**！这是自项目诞生以来最具里程碑意义的一次大版本跨越：DSH Go 正式从「手机上的 DSH」进化为**随身多 Agent 控制台**——一套统一、丝滑的原生交互，同时驾驭 **DSH**、**Claude Code**、**Codex** 与各类 **ACP 智能体**，甚至无需在电脑预装 DSH 即可通过 SSH 一键部署后台独立主机；与此同时，内置引擎升级至 **DSH `0.3.0-rc.2`**，全平台灵动岛与通知体系、悬浮桌宠交互、第二轮全栈续航温控以及马达分级触感均迎来全面焕新。

如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下，每一颗 Star 都是我们继续打磨的动力！

#### 新功能

- **多 Agent 后端原生切换（Claude Code / Codex / ACP 全接入）。**
  - **按主机自由选引擎**：主机面板新增「Agent 引擎」分组，除原生 **DSH** 外，现支持直接切换驱动 **Claude Code**、**Codex**，以及 **Antigravity、Gemini、OpenCode、Qwen、Goose、Pi** 等 **ACP 智能体**，并支持接入你自己的**自定义 ACP Agent**。
  - **检测、安装与账号登录全在 App 里完成**：引擎列表中直观展示各后端的安装与登录状态，缺依赖或未登录时可直接从面板触发安装与登录（含 Pi 账号登录与自定义端点配置），无需再切去终端手动折腾。
  - **模型渠道与共享 API Key**：全新「模型渠道」支持一次填入地址与 API Key，自动向服务拉取可用模型列表，并共享分发给主机上所有支持的 Agent 引擎，告别逐个后端重复填 Key 的繁琐。
  - **一脉相承的深度对话与完整会话操控**：外部 Agent 对话完整复用 DSH 原生的工具分组、折叠轮次、脚注、改动卡片、审批卡、提问卡与活动条，并在此基础上原生提供：**模型选择、权限模式、推理强度（Effort）、斜杠命令（未开聊前即可预览选用）、计划审阅（Plan Review）、子代理谱系树与代理间消息、后台任务、目标（Goals）、MCP 开关、上下文压缩（Compact）、会话重命名、用量与额度限速查询、运行中插话或排队发送，以及「换个 Agent 接着做」无缝交接**。
  - **独立主机终端与后台保活**：在非 DSH 对话中也能直接按工作目录打开主机终端；侧边栏随所选引擎自动列出对应后端的历史对话，切出 App 后会话继续在主机端持续运行不中断。
- **电脑端独立 Agent 主机一键部署（不装 DSH 也能用）。**
  - 手机通过 SSH 连上任意电脑后，可直接在 App 内一键安装并后台拉起独立 Agent 主机，无需先在电脑配置 DSH 环境，并支持按电脑独立开关。
  - **服务级稳定守护**：已安装的独立主机支持**开机自启**、**异常崩溃自动拉起**以及**空闲时自动更新（新版拉起失败自动回滚上一版本）**，长期挂机省心可靠。
- **内置引擎升级至 DSH `0.3.0-rc.2`。**
  - 全面升级内置 DSH 运行时至 `0.3.0-rc.2`（Android 运行时升至 `r17`），同步更新官方插件槽位目录及 Android / iOS / 鸿蒙三端兼容基线，完整承接最新内核生态。
- **全平台灵动岛与会话完成/失败通知体系。**
  - 统一 **iOS ActivityKit 灵动岛**、**Android 16 实时更新**、**小米 HyperOS 焦点通知** 与 **App 内横幅** 的全生命周期体验：多会话并发状态更精准，等待审批实时突出提醒，锁屏隐私策略保持一致。
  - 细分会话「完成」与「失败」提醒通道并杜绝重复响铃，通知设置页新增状态诊断、权限引导与**「发送测试通知」**按钮，一测便知当前系统通知是否就绪。
- **悬浮桌宠体验全面进阶。**
  - **结果提醒更醒目**：桌宠悬浮在 App 外时，任务完成或出错的气泡现在自带弹性回弹与二次轻顶提示，配合通知级完成/出错音效与清晰震动（完成两下、出错三下），且气泡至少停留 15 秒，不再轻易错过（完整遵守系统静音/勿扰与 App 内声音触感开关）。
  - **鲜活待机、点按唤醒与贴边探头**：变淡状态下动画不再冻结（像素宠物照播待机小动作、伙伴维持柔和帧率），点按/拖拽/长按悬浮窗都能把她叫醒，切出 App 后延长至 5 分钟未碰才入睡；新增**「闲着时变淡」**开关，空闲 30 秒时像素宠物与伙伴均会自动缩进贴边一半探头张望。
- **自定义 MCP 高级设置全面原生化。**
  - 无论是主机自带、手动新增还是导入的 MCP 服务器，现在全部可在 App 原生界面配置**工具加载方式、启动/调用/关闭超时、断线重连策略**以及 OAuth 服务器超时项；清空重连子项时精准回退默认值，真正告别切网页改配置。

#### 优化

- **第二轮全栈性能、温控与续航专项优化。**
  - 精细收紧息屏唤醒锁持有范围（仅在安装、启动、活跃对话、手机任务与下载期持有），消除空闲常驻耗电与 120 Hz 锁频开销。
  - 大幅降低本机直连与远程连接的无效空轮询频率，隐藏状态下的 WebView 与 3D 舞台自动暂停渲染，同步压低酒馆大角色卡的堆内存驻留——手机发热、掉帧、续航与冷启动速度全面跃升。
- **按马达档位定制触感与动效仪式感。**
  - **智能分档马达触感**：自动识别线性马达与转子马达，线性马达尽享输出轻震、工具流转与滑块每格清脆刻度；转子马达保留干净利落的点按、开关与完成单震，不再糊成一片嗡嗡声。同时为常用控件、底部弹窗下拉过关闭线与下拉刷新越线补齐精准越限触感。
  - **边缘渐隐与完成打勾体验**：加载百分比、热力图计数等滚动数字与横向滚动标签条新增边缘柔和渐隐与微动态模糊；环境准备、更新校验、插件/模型/工坊下载安装、DeepSeek 导入与分享保存完成打勾时，同步奉上清脆的「完成」音效与先轻后重完成震动。
  - **更顺手的聊天输入框**：合并语音与发送键，为 `+` 键环绕实时**上下文占用环**（展开面板直观查看已用容量）；宽屏/横屏编辑多行草稿时自动铺满整行宽度、功能键自动排至下方，输入长指令更舒展。

#### 修复

- **远程主机与多后端兼容加固。** Windows 远程主机托管启动全面改走 Git Bash，彻底规避命令行转义异常；旧版 Claude Code 兼容借用 MCP 服务，且单个后端启动失败不再影响整台主机运行；鸿蒙远程后台保活补齐 `submode` 并默认开启。
- **日常对话与伴生细节修复。** 新建对话不再被失效的默认预设卡住，请求失败时可展开查看原始错误信息；切换模型后即时清理旧的伴生辅助能力缓存；读取不到自定义渠道时给出更准确的提示；strict 模式下新建记忆不再因空字符串可选参数失败。

再次感谢大家一路以来的反馈与陪伴！如果你喜欢 `2.0.0` 带来的新体验，别忘了去 [GitHub 点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 或分享给身边的朋友～

### English

Welcome to **DSH Go `2.0.0`** — our biggest milestone release yet! DSH Go evolves from a mobile DSH client into a **unified mobile multi-agent workstation**: drive **DSH**, **Claude Code**, **Codex**, and **ACP agents** from the same native chat experience, and even deploy a standalone background Agent Host onto any computer over SSH without installing DSH first. Alongside multi-backend agents, `2.0.0` upgrades the bundled engine to **DSH `0.3.0-rc.2`** and delivers major upgrades across Live Activities & notifications, floating status pets, Round 2 thermal/battery performance, and hardware-aware haptics.

If DSH Go helps your workflow, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go) — every Star keeps us building!

#### New Features

- **Multi-backend Agents (Claude Code / Codex / ACP) in native chat.**
  - **Switch agent engines per host:** The host sheet adds an **Agent engine** section letting you switch between **DSH**, **Claude Code**, **Codex**, and **ACP agents** (**Antigravity**, **Gemini**, **OpenCode**, **Qwen**, **Goose**, **Pi**, plus **custom ACP agents**).
  - **In-app detection, install & sign-in:** Inspect install and sign-in status for every backend at a glance and install missing pieces or sign in right from the sheet (including Pi sign-in and custom endpoints) — no terminal juggling needed.
  - **Model Channels with shared API keys:** Configure an endpoint and API key once, fetch its available model list automatically, and share it across every compatible agent engine on the host.
  - **Full session controls & seamless continuity:** External agent chats reuse DSH's native tool groups, folded turns, footnotes, change cards, approval & question cards, and activity strip, while adding full controls for **model selection, permission mode, reasoning effort, slash commands (available even before starting a session), plan review, subagent trees & inter-agent messages, background tasks, goals, MCP controls, compaction, session rename, usage/rate limits, busy-turn queueing/steering, and cross-agent handoff**.
  - **Bridge-owned Host terminal & session persistence:** Open the host's own terminal in any working directory even outside DSH chats; the drawer lists each backend's saved sessions, and running sessions stay alive on the host when you leave the app.
- **Standalone Agent Host over SSH (no DSH required on your computer).**
  - Install and start a background agent host directly from the app over SSH on any computer — even without DSH installed — with dedicated per-computer toggles.
  - **Service-grade reliability:** Installed hosts support **start on boot**, **automatic crash recovery**, and **idle self-updates with automatic rollback** if a new version fails to come up.
- **Bundled DSH `0.3.0-rc.2` engine.**
  - Upgrades the bundled runtime to **DSH `0.3.0-rc.2`** (Android runtime `r17`), updating the official plugin slot catalog and cross-platform compatibility across Android, iOS, and HarmonyOS.
- **Unified Live Activities & completion/failure notification system.**
  - Harmonizes **iOS ActivityKit Live Activities**, **Android 16 Live Updates**, **Xiaomi HyperOS Focus notifications**, and in-app banners across concurrent sessions, pending approvals, and lock-screen privacy.
  - Separates completion vs. failure channels, eliminates duplicate chimes, and adds diagnostics, HyperOS permission guidance, and a **Send test notification** button in Notification settings.
- **Major floating status pet upgrade.**
  - **Unmissable outside-the-app alerts:** Completion and error bubbles now bounce with a follow-up nudge, play notification-level sound and distinct haptics (2 pulses on completion, 3 on error), and hold for at least 15 seconds while respecting silent/DND and app switches.
  - **Alive in the background & edge peeking:** Pets keep animating softly when faded instead of freezing, wake on tap/drag/long-press, stay awake for 5 minutes away from the app, gain a **Fade when idle** toggle, and smoothly peek half-tucked from the screen edge after 30 s idle.
- **Complete native advanced settings for custom MCP servers.**
  - Custom and imported MCP servers can now configure **tool loading mode, startup/call/close timeouts, reconnection policies**, and OAuth timeouts natively in the app, with clean per-field reset to defaults.

#### Improvements

- **Round 2 full-stack thermal, jank, battery, memory, and cold-start optimizations.**
  - Scoped wake-locks strictly to active install, startup, live turns, phone tasks, and downloads; fixed 120 Hz lock leaks and relaxed local loopback heartbeats to cut idle polling.
  - Automatically pauses hidden WebViews and 3D stages and trims large character-card memory residency for noticeably cooler, smoother, longer-lasting sessions and faster cold starts.
- **Hardware-tiered haptics, edge fades & refined composer.**
  - **Motor-aware haptics:** Automatically distinguishes linear actuators from basic eccentric motors — linear motors get crisp continuous ticks (streaming pulses, tool steps, slider detents), while basic motors keep clean single taps and completion beats without muddy buzzing. Added threshold feedback on bottom-sheet dismissal drags and pull-to-refresh.
  - **Polished motion & completion cues:** Added smooth edge fade and subtle scroll blur to rolling counters and horizontal strips; environment readiness, updates, plugin/model/Workshop installs, DeepSeek imports, and file saves now land with a unified completion chime and double-beat haptic.
  - **Streamlined chat composer:** Combined mic and send into one smart key, wrapped the `+` button with a live **context usage ring** (with fullness detail in its panel), and gave multiline drafts full width with action keys neatly below on wide screens.

#### Fixes

- **Remote & multi-backend reliability.** Windows SSH host bootstrap now runs cleanly through Git Bash; older Claude Code versions can use the borrowed MCP server without a failing backend taking down the host; HarmonyOS remote background keep-alive adds submode support and defaults to on.
- **Everyday chat & companion fixes.** New chats are no longer blocked by stale default presets and let you expand raw error details on failure; switching models clears stale auxiliary capability caches; clearer custom provider errors; strict-mode memory creation handles empty optional parameters cleanly.

Thank you for all your feedback and support — if you enjoy `2.0.0`, please [star us on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

## 1.9.2 · 2026-12-14

### 中文

这是 `1.9.1` 之后的修复版：远程连接切换网络后能自己恢复；升级后因残留锁起不来的剩余几种情况也能自动处理；MCP 服务器和连接器账号的设置全部搬进了 App。如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下！

#### 新功能

- **MCP 和连接器全部在 App 里设置。** 主机设置里的 MCP 服务器现在也能在 插件 → 连接器与 MCP 里直接添加和编辑，包括**工具加载方式、各项超时、断线重连**和已有 OAuth 服务器的选项；飞书、钉钉等官方连接器和自定义 OAuth 服务器的**账号**可以在各自的页面里直接连接、取消或退出，不再跳转网页版。

#### 修复

- **切换网络后远程连接自动恢复。** 远程连接用着时把 Wi-Fi 切到移动数据，断开后不会再停住不动，会自己退避重连并恢复对话同步。
- **升级后引擎卡在残留锁上的剩余情况。** 手机重启后进程号被别的程序复用、以及 DSH `0.2.2` 留下的旧格式锁，现在都能被识别并接管，本机引擎不会再一直等到超时；安全模式里「恢复上次可用配置」也能读懂新的锁记录。

### English

A fix release following `1.9.1`: remote connections now recover on their own after a network switch, the remaining stale-lock cases that kept the engine from starting after an upgrade are handled automatically, and MCP server and connector account settings now live entirely in the app. If DSH Go helps you, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

#### New Features

- **MCP and connectors, fully in the app.** MCP servers from the host settings can now be added and edited in **Plugins → Connectors & MCP**, including **tool loading, timeouts, reconnection**, and options for existing OAuth servers. **Accounts** for official connectors such as Feishu and DingTalk, and for custom OAuth servers, can be connected, cancelled, or signed out right on their own pages, with no trip to the web UI.

#### Fixes

- **Remote connections recover after a network switch.** Switching from Wi-Fi to mobile data during a remote session no longer leaves the connection stuck; it backs off, reconnects, and resumes syncing.
- **Remaining stale-lock cases after upgrading.** Locks whose process ID was reused after a phone restart, and old-format locks left by DSH `0.2.2`, are now recognized and taken over, so the local engine no longer waits until it times out; **Restore last working configuration** in safe mode also understands the new lock record.

## 1.9.1 · 2026-12-14

### 中文

这是 `1.9.0` 之后的快速增强与稳定版本：在 App 原生界面补齐了自定义 MCP 服务器管理与 7 大官方连接器支持，并全面加固了升级至 DSH `0.3.0-rc.1` 后的配置迁移、安全恢复与手机操控体验。如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下！

#### 新功能

- **原生管理自定义 MCP 服务器与 7 大官方连接器。** 插件 → 连接器与 MCP 页面现已支持直接在 App 内**添加、编辑、开关、删除自定义 MCP 服务器**，并支持一键从 **Codex / Claude Code** 导入配置（首次使用自动开启连接器插件包）；同步原生接入**飞书、企业微信、钉钉、腾讯会议、Notion、腾讯文档、Linear** 7 款官方连接器的安装、开关与插件详情页；远程模式同步放行连接器与插件包安装接口。
- **补齐 DSH 0.3 引擎与界面设置。** 引擎与界面设置新增 **人设前后缀、个性化推荐卡片、折叠回复、并发上传数** 等 DSH 0.3 选项；网页版跳转可直接定位至插件页的连接器标签。
- **三端新增「停用第三方插件并重启」一键恢复。** Android、iOS 与鸿蒙的安全模式与引擎启动异常卡片新增一键停用第三方插件并重启恢复（自动保护核心内置插件），排障更省心。

#### 稳定性与升级体验优化

- **升级配置平滑迁移与启动顺畅度提升。** 升级至 DSH `0.3.0-rc.1` 时自动迁移历史废弃配置键，并在运行时自动接管已过期的残留写入锁，跨版本升级或异常退出后引擎重启更顺畅。
- **手机操控与后台屏自愈优化。** 进程意外退出留下未完成手机任务时不再拦截后续操控，仅在 **设置 → 手机操控** 顶部清晰提示上次中断的时间、工具与动作并支持一键确认清除；后台屏清理遇异常时在下次调用自动重试回收旧屏并平滑恢复，不重放旧动作。

### English

A fast feature and stability update following `1.9.0`, bringing full native management for custom MCP servers and 7 official connectors alongside smoother DSH `0.3.0-rc.1` upgrade migration, one-tap safe recovery, and phone control resilience. If DSH Go helps you, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go)!

#### New Features

- **Native custom MCP servers & 7 official connectors.** Manage **custom MCP servers** directly in **Plugins → Connectors & MCP** (add, edit, toggle, delete, or import from **Codex / Claude Code**, with automatic connector bundle activation on first use), plus native install, toggle, and plugin detail views for **Feishu, WeCom, DingTalk, Tencent Meeting, Notion, Tencent Docs, and Linear**; DSH Remote now also routes connector and bundle install endpoints.
- **More DSH 0.3 settings.** Added DSH 0.3 options including **persona prefix/suffix, personalized recommendation cards, collapsible replies, and concurrent upload count**; web deep links can now land directly on the Connectors tab.
- **One-tap "Disable third-party plugins and restart" across all platforms.** Android, iOS, and HarmonyOS safe-mode and startup recovery cards now offer one-tap recovery that disables third-party plugins while preserving core bundles.

#### Stability & Upgrade Improvements

- **Smoother upgrades to DSH `0.3.0-rc.1`.** Automatically migrates deprecated pre-0.3 config keys on startup and safely takes over expired stale writer locks, keeping upgrades and post-crash restarts reliable.
- **Self-healing phone control & background displays.** Interrupted phone tasks from an earlier process no longer block new runs—they show as a clear dismissible notice (with timestamp, tool, and action) at the top of **Settings → Phone control**; failed background-display cleanups now retry and recover automatically on the next request without replaying prior actions.

## 1.9.0 · 2026-12-13

### 中文

这是一次重磅大版本升级：DSH Go 正式全面适配 **DSH `0.3.0-rc.1`** 引擎，带来时间线与时间脉络、连接器与 MCP、远程执行主机、可视化交互卡片与 HTML 小应用、全屏编辑与按住说话、自定义对话字号以及「来过的日子」年度热力图等数十项新功能与深度体验打磨。如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下，让更多人发现它！

#### 新功能

- **内置引擎全面升级至 DSH `0.3.0-rc.1`。** Android、iOS 与鸿蒙三端引擎均升级至 **DSH `0.3.0-rc.1`**（Android 运行时同步升级 Node.js `24.22.3` 与 Termux proot `5.1.107.105`），完整支持 0.3 协议与 150 项官方插槽目录，同时保持对 `0.2.x` 旧版远程主机的向下兼容；生图生视频插件同步升级至 `@ccch1mneyyy/dsh-media@0.3.3`，鸿蒙本机命令行工具（`sort`、`head`、`tail`、`rg`、`git`、`wc` 等）兼容度进一步提升。
- **时间线与「时间脉络」过程干预。** 在 DSH 0.3.0 主机上运行多步任务时，输入框上方常驻**时间线**进度条。点开可在**任务**与**时间脉络**两栏自由切换：将阶段报告、任务演进与讨论按时间轴归簇呈现（支持按类型筛选、钻取任务详情与报告详情、查看层级/进度/权重/工作时长与工具调用次数）；支持直接对单个任务或整个计划点**暂停 / 恢复**、调整**优先级**，或在任务与报告上发送**留言**，DSH 会在安全节点读取并回应。
- **连接器与 MCP、按对话开关团队与远程执行主机。**
  - **连接器与 MCP**：插件页新增集中入口，统一查看飞书、钉钉、Notion 等官方连接器登录账号与主机 MCP 服务器状态（工具数、授权与凭据状态），支持一键**测试连接**与**重启**。
  - **按对话开关团队模式**：智能体团队页支持针对当前对话单独**开启**或**关闭团队模式**，关闭后完整保留已有队友与任务板。
  - **执行在（执行主机）**：对话中可直接指定工具与文件读写运行在本机还是已保存的 SSH 远程电脑及目标目录，打通跨机协同。
  - **从 DeepSeek 导入对话、重启后恢复与已登录设备**：工作区菜单支持直接从主机已登录的 DeepSeek 账号导出并导入历史对话（或导入官方导出 ZIP）；主机重启后顶部横幅一键**重启后恢复**中断的对话；远程主机页可查看并远程踢出**已登录的设备**；账号与主机重要提醒顶部卡片直达。
- **可视化回复、交互卡片与 HTML 小应用。** 聊天回复全面支持边写边出的交互卡片：可当场拖动重算的**计算器**、**函数图**、**小测验**、**表单**、支持 Android 后台到点提醒的**计时器**、**待办清单**，以及直接在聊天里运行的 **HTML 小应用**；同步新增多种图表类型，图表与表格支持点击全屏放大、长按存图/分享/复制数据；AI 输出完整 ```` ```html ```` 代码块时可直接内嵌预览，页面报错支持一键让 AI 修复。
- **全屏编辑、按住说话、自定义对话字号与年度热力图。** 长按加号松手即可展开全屏编辑，保留原有输入栏简洁布局；新增**按住说话**与草稿选区语音听写；外观设置支持自定义 **8–32** 对话字号；抽屉「来过的日子」新增**「过去一年的对话」热力图**，一眼回顾全年相伴足迹。

#### 性能与体验优化

- **远程连接多网关对齐与长会话体验提升。** 全面对齐 DSH Remote 多网关路由、会话控制、上下文压缩、远程语音设置与媒体传输；酒馆生成长回复时补偿倒序列表高度、稳稳保持当前阅读位置不再自动拉回底部；修复失败回合支持直接点击继续/重试，文件搜索遇不可读目录清晰提示「结果不全」。
- **伙伴小屋、门廊与视觉细节全面打磨。** 伙伴小屋在记忆前进时保持完整会话不丢上下文；悬浮伙伴遵循像素宠物外观；门廊进一步增强推理模型起草名片与串门的兼容性，优化抗系统时间跳变、信箱等待与多端稳定性；修复 Android 折叠胶囊灰块与右侧按钮阴影硬边，优化提问卡草稿、工作区搜索与鲸屿触感；同步更新中英与鸿蒙内置使用说明。

### English

This major release upgrades DSH Go across all platforms to **DSH `0.3.0-rc.1`**, bringing Timeline & Activity Stream controls, Connectors & MCP management, remote execution hosts, streaming interactive cards and in-chat HTML mini-apps, full-screen composer editing, push-to-talk dictation, custom chat font sizing, and a past-year conversation heatmap. If DSH Go helps you, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go) so more people can discover it!

#### New Features

- **Bundled engine upgraded to DSH `0.3.0-rc.1`.** Android, iOS, and HarmonyOS all move to **DSH `0.3.0-rc.1`** (with Android updating to Node.js `24.22.3` and Termux proot `5.1.107.105`), adopting the 0.3 protocol and 150-entry official slot catalog while staying compatible with `0.2.x` remote hosts. Media generation updates to `@ccch1mneyyy/dsh-media@0.3.3`, and HarmonyOS built-in shell commands (`sort`, `head`/`tail`, `rg`, `git`, `wc`, and more) gain broader compatibility.
- **Timeline & Activity Stream controls.** Multi-step runs on DSH 0.3.0 hosts display a live **Timeline** bar above the composer. Switch between **Tasks** and the chronological **Activity Stream** (clustering periodic reports, task revisions, and notes with type filters and drill-down task/report detail pages), **Pause** or **Resume** individual tasks or the whole plan at safe checkpoints, change **Priority**, or send **Notes** on tasks and reports for DSH to answer.
- **Connectors & MCP, per-chat Agent Teams, and execution hosts.**
  - **Connectors & MCP**: a dedicated hub under Plugins lists signed-in official connectors (Feishu, DingTalk, Notion, etc.) and host MCP servers with tool counts, auth status, **Test connection**, and **Restart**.
  - **Per-chat Team mode**: toggle Agent Teams on or off per conversation while preserving earlier teammates and tasks.
  - **Runs on (execution hosts)**: choose whether a conversation runs tools and file I/O on this device or on a saved SSH computer and folder.
  - **Import DeepSeek chats, After the restart, and Signed-in devices**: import historical DeepSeek chats into any workspace directly from the host's signed-in DeepSeek account or an exported ZIP; resume interrupted runs in one tap after a host restart; inspect and remotely sign out unrecognized **Signed-in devices**; and view important account or host notices right at the top.
- **Visual replies, interactive cards & HTML mini-apps.** Streaming interactive cards now include live-recalculating **calculators**, **function plots**, **quizzes**, **forms**, **timers** with background Android notifications, **checklists**, and in-chat **HTML mini-apps**, alongside new chart types, full-screen zoom for charts and tables, long-press save/share/copy, and inline previews for complete ```` ```html ```` code blocks with one-tap error fixing.
- **Full-screen editor, push-to-talk, custom font sizes & yearly heatmap.** Hold and release the `+` button for full-screen editing without cluttering the composer; dictate with push-to-talk or straight into a draft selection; customize chat font size from **8 to 32**; and browse the new **past-year conversation heatmap** inside **Days you came by**.

#### Improvements & Fixes

- **Remote alignment & smoother long conversations.** Aligned DSH Remote multi-gateway routing, session controls, compaction, remote speech settings, and media transfers; Tavern now keeps your reading position steady during long streaming replies instead of pulling to the bottom; failed turns offer one-tap continue/retry, and file searches note when unreadable folders leave results incomplete.
- **Companion Cabin, Porch & visual polish.** Companion Cabin keeps her full session intact as memory advances; floating companion respects pixel-pet styling; Porch improves reasoning-model compatibility for card drafts and visits alongside wall-clock jump resilience and mailbox reliability; fixed Android collapsed-capsule and button-shadow artifacts, refined question-card drafts, workspace search, and Whale Island haptics; and updated all bundled guides (EN/ZH/HarmonyOS).

## 1.8.2 · 2026-12-11

### 中文

这一版迎来重磅升级：伙伴串门现在支持跨手机真实对聊并写进各自记忆，还带来「精简模式」、纸面鲸屿分享卡片、双源插件市场与双列创意工坊改版、对话轨迹直跳轮次、轻点消息查看时间以及官方渠道安全提示。如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下，让更多人发现它！

#### 新功能

- **伙伴门廊真实对聊与串门记忆。** 派她出门串门时，两位伙伴现在会在各自手机上用各自的模型你来我往聊满 4 句（打招呼 → 邻居回话 → 再聊一句 → 邻居送别），消息通过加密盲信箱异步传递，双方手机无需同时在线；若对方版本较旧、关闭了亲自接待、开启深潜模式或超过一天未回话，本机仍会优雅收尾并送达兼容旧版的明信片。门廊「正在串门」实时逐句浮现对话与当前轮次状态（等待对方回话 / 正在想下一句），串门结束后双方伙伴还会用各自口吻把这次串门记进记忆里（邻居的话以引用区分，手动删掉的记忆不会重新回来）。门廊设置同步新增**「她自己接待客人」**（默认开启）与**「串门时可以聊起你们的事」**（默认关闭，开启后会挑一件最近的小事并在脱敏隐私后聊起）。
- **精简模式：按需收起用不上的功能。** 首次运行选好本机或远程主机后，新增「要精简一点吗？」引导：可保持完整体验不变，也可勾选收起暂时用不上的功能（伙伴小屋、酒馆、桌宠、鲸屿卡片、社区），随时都能在 **设置 → 界面 → 精简模式** 中单项开启或恢复（老用户升级后默认保持原有界面不变）。收起后对应入口会从侧栏、模式面板、设置首页、全部功能与新对话小技巧中隐去；收起伙伴小屋时同步停掉主动提醒与前台门廊同步，聊天与记忆完好保留，放回即无缝续接。
- **纸面鲸屿卡片与更精致的 3D 盒庭界面。** 鲸屿分享卡片全新重绘为 3:4 纸面海报：双线边框与四角星标、衬线体小屋名与光影地平线、透明底立体盒庭剪影、每座主题小屋专属短句、带仓库二维码的齿孔邮票，以及底部 `@handle | 日期 | 相伴天数` 落款；内置 6 种主题纸色，分享面板中可自由切换。3D 盒庭界面同步精修为统一衬线标题、单行底部控件（机位预设与三款手绘光影图标）、浅色 Star 按钮与更柔和的加载过渡，截卡后自动恢复实时画面的泛光分辨率。
- **双源插件市场与创意工坊双列改版。** 插件市场升级为互不阻塞的 **DSH Go 市场** 与 **社区目录** 双视图，覆盖 10 大分类、18 个多选标签并收录 113 款插件；新增安装量统计、点赞、多维度排序（默认 / 热门 / 最多安装 / 最多赞 / 最新）以及无需登录即可匿名参与的「大家怎么看」口碑短签，详情页清晰展示原生适配能力与风险标注。创意工坊焕新为双列视觉网格，支持分类排序、创作者里程碑徽章、**主题包免落盘全 App 实时预览**（退出自动还原、满意一键安装）以及离线也可导出的**桌搭分享码**。
- **对话轨迹直跳聊天轮次与点消息看时间。** 对话详情的「轨迹」升级为轮次目录：每张轮次卡片显示开始时间，已结束轮次默认折叠、仅展开进行中的一轮；点卡片可直接跳回聊天里那一轮（支持自动加载更早历史并以落点高亮提示），点击右侧箭头区域可独立展开或收起步骤。聊天中轻点任意消息即可在下方展开它的发送时间（AI 回复同步显示模型名），再点收起，且不影响双击选词、长按选字与链接/按钮点击。
- **官方下载渠道与防投毒提示页。** 首次启动与升级后新增「认准官方下载渠道」安全提示页，明确列出唯一官方 GitHub 仓库（`github.com/ccch1mneyyy/dsh-go`）、官方网站（`go.chimneys.ai`）与作者本人主页，提醒防范盗版站点与篡改安装包。

#### 体验优化与稳定加固

- **伙伴门廊体验升级与全面加固。** 同一枚结契码在 30 分钟有效期内现在可连续接待多位好友，并实时列出通过该码结邻的对象；邻居达到 6 位及以上时自动出现搜索栏，支持在详情卡片或长按列表项一键置顶常用邻居。任意一方重装 App 后，保存过的邻居只需重扫新结契码即可无缝修复结契；安全存储丢失后的身份与手账恢复更加可靠。同步增强第三方模型对包裹式与思考前缀 JSON 回复的解析及异常字符重试，对方繁忙或限流时清晰提示，切换伙伴或取消串门时立即中止在途请求，并修复纯数字 GitHub 用户名生成首张名片受阻、名片草稿保存失败卡态等细节问题，进一步减少无谓扫描。
- **市场缓存、工坊投稿与使用说明完善。** 插件市场自动修复异常 304 缓存并串行化落盘，刷新仅作用于当前视图；工坊未完成投稿支持撤回，下载链接刷新失败的反馈更明确；用户使用说明（含鸿蒙版与内置指南技能）同步更新并独立整理伙伴小屋、门廊与鲸屿章节。

### English

This release introduces real cross-phone companion conversations with shared visit memories, alongside Slim Mode, redesigned paper-style Whale Island share cards, a dual-source Plugin Market and 2-column Creative Workshop, turn-jumping from Session Trajectory, tap-to-view message timestamps, and an official-channels safety notice. If DSH Go helps you, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go) so more people can discover it!

#### New Features

- **Real cross-phone Porch conversations & visit memories.** When she visits a neighbor, each phone now writes its own companion's lines using its own model across a four-line exchange (greeting → reply → follow-up → farewell) over encrypted async mail, so both phones don't need to be online at once; if the neighbor is on an older version, has hosting off, is hidden, or doesn't reply within a day, her own phone completes the visit and still delivers a compatible postcard. The Porch shows live progress as each line arrives ("Waiting for … to reply", "… is thinking what to say"), and when a visit ends each companion remembers it in her own voice with the neighbor's words kept as quotes (deleted memories stay deleted). Two new Porch toggles sit beside outing pace: **"She hosts visitors herself"** (on by default) and **"She may talk about your days together"** (off by default; shares one recent redacted moment when enabled).
- **Slim Mode: hide features you don't need.** After choosing a local or remote host on first launch, a new "Want a slimmer setup?" step lets you keep everything or tuck away optional modules (Companion Cabin, Tavern, Desktop Pet, Whale Island card, Community). Toggle each module anytime under **Settings → Appearance → Slim Mode** (existing installs stay unchanged after updating). Hidden modules disappear cleanly from the drawer, mode switcher, settings hub, All Features, and new-chat tips; hiding Companion Cabin pauses proactive nudges and foreground Porch sync while preserving all chats and memories so bringing it back picks up seamlessly.
- **Paper-style Whale Island cards & refined 3D stage.** Share cards are redrawn as 3:4 paper posters with double frames and corner stars, a serif room title over a lighting horizon, a transparent-background 3D diorama cut-out, a per-room verse, a perforated QR-code stamp, and `@handle | date | days together` along the bottom, with 6 room-themed paper colourways selectable in the share sheet. The 3D stage adopts matching serif typography, a single-row dock (camera presets and three drawn lighting glyphs), a lighter Star button, and a calmer loading state, while restoring live bloom buffer sizing right after card capture.
- **Dual-source Plugin Market & 2-column Creative Workshop.** The Plugin Market now separates **DSH Go Market** and **Community Catalog** into independent, non-blocking views across 10 categories, 18 multi-select tags, and 113 plugins, adding install counts, likes, sorting (Default / Popular / Most installed / Most liked / Newest), anonymous community tags (no login needed), and clear native capability badges and risk indicators. Creative Workshop gets a 2-column visual grid with category/sort filters, creator milestone badges, **zero-persistence full-app live theme preview** (auto-reverts on exit, or install directly), and offline-ready **setup share codes**.
- **Jump from Trajectory to any chat turn & tap messages for timestamps.** Session Detail's Trajectory now acts as a turn directory: each card shows its start time, completed turns start collapsed while the active turn stays expanded, tapping a card jumps straight to that turn in chat (loading older history when needed with a brief arrival highlight), and the right-hand chevron expands or collapses steps independently. Tap any chat message to reveal or hide its timestamp (and model name for replies) without interfering with double-tap word selection, long-press selection, links, or code actions.
- **Official download channels notice.** First launch and post-upgrade flows now display an official-channels safety page listing the sole official GitHub repository (`github.com/ccch1mneyyy/dsh-go`), official website (`go.chimneys.ai`), and author profiles to guard against fake sites and tampered builds.

#### Improvements & Fixes

- **Companion Porch upgrades & hardening.** A single pairing code now welcomes multiple friends during its 30-minute window and lists everyone who arrived under it; lists with 6 or more neighbors gain a search bar, and neighbors can be pinned from their sheet or by long-pressing a row. Reinstalling the app on either side can now repair an existing pairing by rescanning a fresh code, with stronger identity and journal recovery when secure storage is cleared. Outings also better parse wrapped or reasoning-prefixed JSON replies across third-party models, retry unrenderable text, report busy or rate-limited hosts accurately, stop in-flight visits on companion switches or cancels, unblock all-digit GitHub handles on first cards, recover from failed draft saves, and cut down redundant mailbox and contact rescans.
- **Market caching, Workshop management & guides.** The Plugin Market auto-heals corrupt 304 caches with serialized writes and view-scoped refreshes; unfinished Workshop submissions can be withdrawn; download refresh errors surface clearly; and user guides (including HarmonyOS and bundled guide skills) are refreshed with a dedicated Companion Cabin, Porch & Whale Island chapter.

## 1.8.1 · 2026-12-10

### 中文

1.8.0 的修复版：只配了第三方模型也能用门廊和酒馆了，动态壁纸和伙伴小屋的显示也顺手理顺。如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go)。

#### 修复

- **门廊串门不再只认 DeepSeek 官方 Key。** 替她草拟外出名片、派她串门和回访，现在都跟着「她的模型」走：完整模式下用她这个会话绑定的模型，本机引擎里配的第三方服务商也可以；没有会话时才用手机上的 DeepSeek Key。连不上本机引擎时提示离线，不再误报「先在设置里配好模型」。
- **酒馆直接用 App 里配好的第三方模型。** 酒馆还在 DeepSeek 官方渠道、又没填 Key 时，会把本机引擎里已经配好的 OpenAI 兼容服务商（连同手机上存的 Key 和请求头）加成酒馆渠道并切换过去，不用再配一遍；远程主机上的服务商不会自动接入。没有可用的服务商时，提示改为「还没配模型」，可以选填 DeepSeek Key，也可以添加任意渠道。
- **动态壁纸下底栏不再有接缝。** 视频壁纸时，聊天底栏上方那条一像素的暗线去掉了，底栏和壁纸自然过渡。
- **伙伴小屋「她的模型」不再竖排。** 模型名很长时不再把标题挤成一列一个字，名字单行显示、放不下就省略；「厂商/模型」格式里重复的厂商前缀会去掉（`deepseek/deepseek-v4.1-flash` 显示为 `V4.1 Flash`）。
- **门廊细节加固。** 取消了的名片草稿不再继续请求模型；出门前和手动串门时，会重新核对名片是否已撤回、单个邻居的每日上限；`www.` 链接只在词首识别；信箱确认后少做无谓的重扫。

### English

A fix release for 1.8.0: the Porch and the Tavern now work with only a third-party model set up, and the video wallpaper and companion room read cleanly. If DSH Go helps you, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go).

#### Fixes

- **Porch visits no longer need a DeepSeek key.** Drafting her card, sending her visiting and return visits now follow "Her model": in Full mode, the model bound to her conversation, third-party providers on the on-device engine included; only without a conversation does it use the phone's DeepSeek key. An engine that can't be reached now reads as offline instead of "set up a model first".
- **The Tavern uses third-party models already set up in the app.** On the built-in DeepSeek channel with no key, the Tavern adds an OpenAI-compatible provider set up on the on-device engine (with the key the phone keeps, and its headers) as a channel and switches to it, so nothing is set up twice; a remote host's providers are not taken automatically. With none available, the banner says no model is set up yet and offers a DeepSeek key or any channel.
- **No seam above the bar on video wallpapers.** The one-pixel dark line above the chat bar is gone; the bar blends into the wallpaper.
- **"Her model" no longer stacks vertically.** A long model name keeps to one line and is shortened when it doesn't fit, instead of squeezing the title one character per line; a `vendor/model` name drops the vendor when the model's own name repeats it (`deepseek/deepseek-v4.1-flash` shows as `V4.1 Flash`).
- **Porch hardening.** A cancelled card draft no longer goes on to ask the model; outings and manual visits recheck a withdrawn card and per-neighbor daily caps; `www.` is recognized as a link only at the start of a word; mailbox acknowledgements skip needless rescans.

## 1.8.0 · 2026-12-10

### 中文

这是一次分量很足的大版本更新，带来伙伴「门廊」、3D 鲸屿藏品、小屋全记录玻璃球、Ubuntu 目录共享以及一轮覆盖超长对话、酒馆、高刷续航与界面质感的深度优化。如果 DSH Go 帮到了你，欢迎去 [GitHub 给仓库点一颗 Star](https://github.com/ccch1mneyyy/dsh-go) 支持一下，让更多人发现它！

#### 新功能

- **伙伴「门廊」：邻里、串门与明信片。** 伙伴小屋新增第 5 个页签「门廊」，可以按她的名字与设定替她起草「外出名片」（只读人设，不碰聊天与记忆），每一项都支持点哪里改哪里，Star 持有者还会自动带上编号鲸屿印记。通过一次性「结契码」（二维码、口令或 `dshgo://` 链接）即可和朋友结为邻居；选一份伴手礼和一句留言就能派她出门串门，外出期间名牌会实时显示去向，回来后双方都会收到一张明信片，可以翻看它俩的对话、收进手账本、派她回访，或是只读逛逛 TA 的鲸屿。支持调节自主出门频率、单邻每日上限以及一键「深潜模式」隐身；跨设备信件全程采用本地 X25519 + Ed25519 签名与 Noise IK 盲信箱密封，外发文本自动遮蔽手机号、邮箱、链接与本地路径。
- **鲸屿 3D 盒庭藏品与视觉重做。** 新增离线程序化 3D 鲸屿盒庭藏品与全球顺号发号，每位收藏者都能拥有独一无二的编号岛屿，并可一键导出分享海报（固定总览正面机位，不受系统字号放大变形）。同步重做小屋暮色底色、读图渐变与加载态，修复窗外体积光穿墙与加载期遮挡状态栏的问题；关于页新增 3D 像素观星者铭牌。
- **伙伴小屋视图记忆与全记录可调玻璃球。** 再次进入伙伴小屋会自动恢复上次选中的视图（舞台 / 半屏记录 / 全屏记录），不用每次反复切换。在全屏记录顶部新增居中「玻璃球」悬浮视窗，框住她的上半身与状态：双击玻璃球回到舞台、下拉切回半屏记录；**长按玻璃球**可单指拖动、双指缩放自定义构图（按不同模型分别记住位置，随时一键复位），展开记录时来源、笔记、地图与工作对话链接均可直接点开，静置时自动降帧省电。
- **Android Ubuntu 目录共享（SAF）与根目录维护模式。** 在 **设置 → 引擎 → Ubuntu 目录共享** 中，支持通过 Android 存储访问框架（SAF）将 `/root/workspace` 开放给 MT 管理器、Material Files 等外部文件管理器，引擎运行期间即可并发读写，关闭开关后授权立即收回。同时提供「Ubuntu 根目录（维护模式）」，开启后自动停机并锁定启动入口，方便用外部文件管理器直接检修或替换 rootfs 里的配置与系统库，用完关闭即可一键恢复启动。
- **抽屉「来过的日子」日历与高频效率功能。** 侧边栏顶部新增「来过 N 天」与月度泡泡日历「来过的日子」（带弹性数字滚动与项目 GitHub Star 计数），记录每一次相遇；「网页界面」入口整合进「模式」切换菜单，侧边栏更清爽。聊天中选中任意文字段落可直接点「引用」回复；Android 手机操控支持从 Markdown 导入技能脚本试跑；既有伙伴会话支持一键重绑并平滑接管旧版绑定。

#### 性能与体验优化

- **超长对话、冷启动与 120 Hz 高刷续航全面提速。** 重构超长对话（200+ 轮 / 600+ 工具调用）的列表行缓存、消息版本索引与 Markdown 局部缓存，流式输出和回翻历史大幅减少卡顿与重算；引入高刷智能回落机制，无交互时自动过滤空闲光标与桌宠帧让高刷屏顺滑省电，并自动暂停隐藏 WebView、复用液态玻璃滤镜路径、降低浮窗 Live2D 空闲读回频次，在保持原有画质的同时明显降低发热与耗电；并行初始化配置与密钥库、优化 Android 开屏等待与音效缓存、引擎模块按需懒加载并缓存 DNS 解析，冷启动与日常响应更轻快。
- **酒馆与远程连接深度优化（35+ 项改进）。** 世界书扫描加入 bigram 预筛与按轮缓存，未读楼层按视口裁剪并延迟拷贝变量，跳过未变更画布的重复序列化与正则扫描，长剧情卡滑动和切换更跟手；远程会话控制合并为共享订阅中心，断连重连更稳；集中修复画布与视觉小说阅读位置保持、预设与全局正则异步保存、MVU 启动与续写顺序、快捷回复与音频面板控制以及脚本事件归属问题。
- **聊天渐进模糊、自定义壁纸材质融合与全新动效细节。** 聊天顶 / 底栏（含新对话空态）改用 Impeller 连续着色器与羽化对齐，滚动时彻底消除消息边缘的模糊硬分界线；修复伙伴小屋底栏切换时液态滑块失效的问题；开启自定义壁纸时自动柔化卡片、行内代码、表格表头、提问输入框与工具/审批井表面，自然透出壁纸色调并保持清晰对比度；在 **设置 → 性能 → 动效细节** 新增可自由开关的克制动效，包括文字扫光、长按发送键弹簧展开玻璃工具栏、可选文字乱序解码（默认关闭）以及回底未读数字滚动与手绘打钩反馈；升级运行时安装页呼吸进度光环，并在升级或重置时隐藏首次引导步骤条。
- **伙伴记忆、用量统计与多端稳定性加固。** 支持损坏记忆日志逐行恢复，在存储紧张、系统校时、编辑屏幕话术或流式生成中途停止（Gemini / OpenAI / Anthropic）时完整保留记忆与用量记录；优化 `tawcroot` 启动回退与缓存清理、ChatGPT 令牌刷新恢复、手机操控后台收尾清理，以及鸿蒙端本地附件持久化与桌面小组件状态同步。

喜欢 1.8.0 的新功能和优化的话，别忘了去 [GitHub 点颗 Star](https://github.com/ccch1mneyyy/dsh-go) 或安利给身边的朋友，你的每一次支持都是我们持续打磨 DSH Go 的动力！

### English

This is a major release packing nearly 200 updates — introducing the Companion Porch, 3D Whale Island collectibles, the adjustable full-log glass ball, Android Ubuntu SAF directory sharing, and a deep round of full-stack performance and visual polish. If DSH Go helps you out, please consider [giving the repository a Star on GitHub](https://github.com/ccch1mneyyy/dsh-go) — it really helps more people discover the project!

#### New

- **Companion Porch: neighbors, visits, and postcards.** Adds the Porch tab to the companion room. Draft an outfit card from her name and persona (never touching your chats or memories) and edit any field in place, with numbered Whale Island stamps for Star holders. Pair with friends using one-time codes, QR codes, or `dshgo://` links, then send her visiting with a small gift and note. Both homes receive a postcard containing the visit transcript, journal keeping, a return-visit button, and read-only access to the neighbor's Whale Island. Includes configurable autonomous visit pacing, per-neighbor daily caps, and one-tap hidden mode. Cross-device mail uses local X25519 + Ed25519 identities over a Noise IK blind mailbox and automatically masks phone numbers, emails, links, and local paths.
- **3D Whale Island collectible & visual rework.** Adds an offline procedural 3D Whale Island diorama with global serial claiming and shareable posters framed from a fixed overview independent of system font scaling. Reworks the cabin dusk backdrop, reading gradients, and loading state, fixes stray exterior window beams and startup HUD overlap, and adds a 3D voxel Stargazer nameplate in About.
- **Remembered room view & adjustable full-log glass ball.** Reopens the companion room in the view you last used (stage, half log, or full log). Over the full log, she sits inside a centered glass ball at the top — double-tap to return to stage, pull down to halve the log, or **long-press the glass ball** to pan with one finger and pinch-to-zoom with two (saved per model with one-tap Reset). Sources, notes, maps, and active chat links stay directly clickable over the open log, and the ball settles to a lower frame rate while at rest.
- **Android Ubuntu directory sharing (SAF) & rootfs maintenance mode.** Under **Settings → Engine → Ubuntu directory sharing**, shares `/root/workspace` via Android's Storage Access Framework (SAF) with external file managers such as MT Manager and Material Files, supporting live concurrent access while the engine runs and revoking bookmarks immediately when turned off. Also includes a rootfs maintenance mode that stops and locks engine starts so you can safely inspect or repair system libraries and configs before resuming with one tap.
- **Drawer visit calendar (`来过的日子`) & everyday upgrades.** Adds your active-day counter and a monthly bubble calendar with spring-rolling numbers and the live GitHub Star count at the top of the drawer, and moves Web UI cleanly into the mode switcher. You can now quote selected text passages directly in chats, import Markdown trial scripts in Android phone control, and smoothly rebind or adopt existing companion sessions.

#### Performance & Experience Improvements

- **Faster long threads, quicker cold starts & better 120 Hz battery life.** Rebuilds row caching, message-version indexing, and incremental Markdown caching for long chats (200+ turns / 600+ tool calls) to keep streaming and scrolling smooth; introduces automatic high-refresh-rate drop-back when idle, pauses hidden WebViews, reuses liquid-glass filters and paths, and cuts idle Live2D GPU readbacks to lower heat and battery drain without sacrificing visual quality; speeds up startup with parallel config/keystore initialization, lazy-loaded engine modules, DNS TTL caching, and on-demand phone-control polling.
- **Tavern & remote connection overhaul (35+ improvements).** Adds bigram pre-filtering and per-turn caching for World Info scans, viewport-bounded live island views, deferred variable copies for unread floors, and skips redundant serialization and regex scans on unchanged canvases; unifies remote session subscriptions into a shared hub for smoother reconnects; and fixes reading-position preservation, async preset/regex saves, MVU startup/regenerate ordering, quick-reply/audio controls, and frame-scoped script events.
- **Continuous progressive blur, wallpaper surface harmony & Motion details.** Switches chat top/bottom progressive blur (including the new-chat composer) to an Impeller continuous shader with aligned feathering to eliminate hard scroll seams; restores liquid pill sliding across companion room tabs; softens cards, inline code, table headers, recessed inputs, and tool/approval wells to blend harmoniously over custom wallpapers while keeping text crisp; adds configurable **Settings → Performance → Motion details** (Text Shimmer, long-press Send Expandable Toolbar, opt-in Text Scramble, rolling unread counters, and drawn-check feedback); and upgrades the runtime setup screen with a smooth breathing progress halo while hiding the first-run step bar during upgrades and resets.
- **Companion memory, usage tracking & platform stability.** Adds line-by-line recovery for damaged memory journals and preserves memory logs, spoken screen history, and engine-reported usage across tight storage, clock adjustments, screen-line edits, and interrupted Gemini/OpenAI/Anthropic streams; refines `tawcroot` fallback and boot-cache teardown, ChatGPT token-rejection recovery, phone-control background cleanup, and HarmonyOS local attachment persistence and widget snapshot sync.

If you enjoy 1.8.0, [starring DSH Go on GitHub](https://github.com/ccch1mneyyy/dsh-go) or sharing it with friends means a lot and keeps development going strong!

## 1.7.0 · 2026-12-06

### 中文

#### 新功能

- **手机操控快车道与技能脚本回放。** 新增可选的手机操控快车道与本地执行计划：成功跑通的任务流程会自动整理成带参数的技能脚本，可在技能页查看、编辑并直接回放；支持把 OCR 识别到的文字区域作为可点目标，在等待页面时本地自动关闭已记住的弹窗，并记住各应用已验证的页面特征。
- **语音通话后台与锁屏保持。** Android、iOS、鸿蒙三端均支持在语音通话期间切到后台或锁屏后继续保持通话、字幕恢复与远程流式连接。
- **伙伴小屋重塑与看屏陪伴升级。** 重塑伙伴小屋界面与动效，支持自定义外观背景；可在小屋内直接悬浮展开聊天并切换模型；细化看屏陪伴控制项，看屏吐槽会留存在对话里并进入长期记忆，便于后续接着聊。
- **对话消息原地切换版本。** 对话中重新生成或编辑重发消息时，可直接在原位置切换不同版本，不用重开分支。
- **内联读图预览与富文件预览。** 工具读取图片时，对话流支持内联预览，折叠工具组与回合摘要右侧显示微缩图条；文件预览现已支持直接渲染网页与 SVG、播放音视频以及浏览 ZIP 压缩包目录。
- **自定义主题工作室升级。** 新增 4 种背景渐变模式、交叉/波浪纹理、浮起表面预设、渐变用户气泡、玻璃助手卡片、渐隐分割线和气泡最大宽度，编辑器加入撤销、模板、随机配色与和谐调色，并打磨全部 5 套内置主题的明暗对比度。
- **独立内测包与更新通道（DSH Run）。** 新增可与正式版并存的独立内测版构建（包名后缀 `.run`）与专属更新通道，后续内测版可直接在应用内接收内测更新。

#### 改进与修复

- **域名迁移至 `chimneys.ai`。** 官网、分享页、创意工坊与自有下载更新源统一切换至 `go.chimneys.ai` 与 `dl.chimneys.ai`，同时保留旧版插件深链兼容。
- **动态壁纸、界面动效与触感。** 修复动态壁纸预览黑屏、起播延迟和无缝循环；提纯深色玻璃材质、消缝高频动效并统一按压手感；界面音效改为跟随媒体音量，线性马达改用机型原生点按，并修复晚到停止后残留排队震动。
- **手机操控交互与稳定性。** 收窄确认弹窗触发范围（搜索提交等不再重复确认，仅在真实发送、支付或删除前询问，任务授权空闲保留 30 分钟）；修复 Android 17 后台虚拟屏启动、后台任务复用与 OCR 敏感区域局部遮罩；内置 PRoot 升级至 `5.1.107.104`。
- **看屏记忆与悬浮聊天。** 视觉读屏失败时自动回落纯文本；修复悬浮聊天回复在看屏吐槽上反复循环、锁屏期间保持安静以及精确遗忘逻辑。
- **稳健性细节。** 修复消息草稿写前恢复、损坏备份清单拒收、SSH 凭据读取失败保护、托管分享请求超时中止以及跨夏令时日期标签偏差。

#### 验证情况

这版改动已通过 CI 全量自动化测试（Flutter 分片、Dart 包、Android JVM 单测、运行时与记忆回放、iOS 模拟器引擎冒烟与归档校验、鸿蒙 ArkTS 编译检查），尚未在所有机型上逐项实机验收；手机操控快车道、各厂商系统下的后台语音保活、iOS / 鸿蒙侧载安装以及新域名应用内覆盖升级以实机为准。

### English

#### New

- **Phone-control fast lane and scripted skill replay.** Added an opt-in fast lane and typed local execution plans: successful phone tasks compile into parameterized skill scripts that you can inspect, edit and replay from the Skills page. Recognized OCR text regions can be tapped directly, remembered per-app pop-ups close locally during waits, and verified page features are reused per app.
- **Background and lock-screen voice calls.** Android, iOS and HarmonyOS now keep active voice calls running in the background and with the screen locked, including subtitle recovery and remote streaming keep-alive.
- **Redesigned companion room and screen-watching upgrades.** Refreshed the companion room UI and animations with customizable backgrounds, added in-room overlay chat with model switching, polished screen-watching controls, and turned screen remarks into lasting chat context and shared memories.
- **In-place message version switching.** Regenerated or edited-and-resent messages can now be switched right in place without forking the thread.
- **Inline image-read previews and rich file preview.** Tool image reads now preview inline in the chat stream with thumbnail strips on collapsed tool groups and turn summaries. File preview now renders web pages and SVG, plays audio and video, and lists ZIP archives.
- **Expanded Theme Studio.** Added four backdrop gradient modes, cross/waves patterns, elevated surface presets, gradient user bubbles, glass assistant cards, fade dividers, configurable bubble width, plus undo, templates, randomizer and harmonize tools, along with refined light/dark contrast across all five built-in presets.
- **Standalone preview track (`DSH Run`).** Added a side-by-side preview build (`.run` package ID) with its own dedicated in-app update feed so test builds can self-update independently of stable releases.

#### Improvements & Fixes

- **Migrated domains to `chimneys.ai`.** Moved the home page, share links, Workshop and self-hosted update/download bucket to `go.chimneys.ai` and `dl.chimneys.ai` while keeping legacy plugin deep links compatible.
- **Live wallpapers, motion and haptics.** Fixed live wallpaper preview, startup latency and seamless looping; refined dark glass surfaces, high-frequency transitions and press feedback; routed UI sounds through media volume, switched linear-motor clicks to native device primitives and cleared queued vibration beats on late stops.
- **Phone-control prompts and reliability.** Narrowed confirmation prompts to real outgoing, payment and deletion actions (no extra prompt on search submit; task approvals stay valid for 30 idle minutes); fixed Android 17 background display startup, background task reuse and localized OCR secret masking; updated bundled PRoot to `5.1.107.104`.
- **Screen memories and floating chat.** Added text fallback when screen vision fails, stopped floating-chat answers from looping on screen comments, kept watching quiet while locked, and refined memory forgetting.
- **General reliability.** Fixed pre-write draft recovery, rejection of unreadable backup catalogs, SSH secret preservation after read errors, hosted share request timeouts, and calendar date labels across daylight-saving changes.

#### Testing

Covered by full CI suites (Flutter shards, Dart packages, Android JVM unit tests, runtime and memory replay, iOS simulator engine smoke and archive verification, and HarmonyOS ArkTS checks); not every item has been verified on real devices across all OEMs, including fast-lane phone control, background voice calls, sideloaded iOS/HarmonyOS packages and in-app updates over the new domain.

## 1.6.1 · 2026-12-01

### 中文

#### 修复

- **启动动画播完自己进入 App。** 1.6.0 的启动动画播完后会停在最后一帧，要点一下屏幕才进去，现在播完就自动进入。设了视频壁纸也一样，开屏期间壁纸视频不播放、不出声，进入 App 后再开始播。

#### 验证情况

用完整的 App 在自动测试里走过冷启动，动画结束后会自己进入首页；尚未在真机上验证。

### English

#### Fixes

- **The launch animation goes on into the app by itself.** In 1.6.0 it stopped on its last frame until the screen was tapped; now the app opens when it ends. A video wallpaper doesn't play or sound behind it and starts once the app is open.

#### Testing

A cold start through the whole app was run in automated tests and reaches the home page when the animation ends; not yet verified on a real device.

## 1.6.0 · 2026-11-30

### 中文

DSH Go 公测满一个月啦！这一个月发了 20 多个版本，谢谢每一位用它、给它提意见的朋友。这是满月纪念版。

#### 新功能

- **满月纪念。** 更新后会弹一次感谢和求 Star 的小卡片（只弹一次，12 月 14 日后不再出现）。如果 DSH Go 帮到了你，欢迎去 GitHub 点一颗 Star，让更多人发现它。
- **声音与触感。** 震动和界面音效重新做了一遍：发送、回复完成、等你确认、提问、出错、开关、长按、删除各有自己的震动节奏和提示音，回复输出时有轻微的纹理震动。Android 线性马达和 iPhone 的 Taptic 都用上了，跟随系统的触摸反馈和静音设置。设置 → 界面 → 声音与触感 可以分别关掉。
- **小鲸鱼启动动画。** 默认启动画面换成一段约 4 秒的小动画：鲸尾跳进水里，座头鲸跃出、喷出水珠，最后 DSH Go 从水面冒出来。轻点屏幕随时跳过；开了「减少动画」时只显示静止图标。
- **视频壁纸，启动视频带声音。** 可以选 30 MB 以内的 MP4 当壁纸（鸿蒙暂不支持），循环播放、默认静音，App 在后台时暂停；开了减少动效、轻量模式或关掉「播放视频」时只显示第一帧。自定义启动视频有声音的话可以打开「播放声音」，手机静音或振动时不响。
- **从本地导入插件。** Android 上可以直接选一个 `npm pack` 打出来的 `.tgz` 插件包安装。

#### 修复

- **侧栏 PR 行认对分支。** 查遍 upstream、origin 和推送远端，开着的 PR 优先；同名分支上的旧 PR 不再挂上来。状态换成小图标，检查默认只列没通过的。
- **鸿蒙。** 修复图像编解码库的构建配方。

#### 验证情况

这版改动大多只经过自动测试和编译检查，尚未逐项在真机上验证；震动和音效在不同手机上的手感、启动动画与各家系统启动画面的交接都还没在真机上逐一看过。

### English

DSH Go's public beta is one month old! Twenty-some releases in a month — thank you to everyone who used it and told us what to fix. This is the one-month release.

#### New

- **One month of DSH Go.** After updating, a small card says thanks and asks for a Star, once (it no longer comes after December 14). If DSH Go has helped you, a Star on GitHub helps more people find it.
- **Sound and haptics.** Vibration and interface sounds, redone: sending, a finished reply, waiting for your approval, a question, an error, switches, long presses and deletes each have their own rhythm and sound, and replies get a light texture while they stream. Android linear motors and the iPhone's Taptic Engine are used, following the system's touch feedback and silent settings. Each can be turned off in Settings → Interface → Sound and haptics.
- **A little whale at launch.** The default launch screen is now a short animation (about 4 seconds): the whale tail dives, a humpback leaps out and blows a droplet, and DSH Go rises from the water. Tap to skip; with reduced motion it is just the still icon.
- **Video wallpapers, launch videos with sound.** An MP4 of up to 30 MB can be the wallpaper (not yet on HarmonyOS): it loops, starts muted and pauses while the app is in the background; with reduced motion, Lightweight mode or Play video off, only its first frame shows. A custom launch video with sound can play it with Play sound, never when the phone is silent or on vibrate.
- **Plugins from local files.** On Android, a plugin packed with `npm pack` (`.tgz`) can be picked and installed directly.

#### Fixes

- **The side panel's PR row finds the right pull request.** It looks through upstream, origin and the push remote, prefers open ones, and no longer shows an old pull request of a reused branch name. Its states are small icons now, and checks list only the failing ones by default.
- **HarmonyOS.** Fixed the build recipe of the image codec library.

#### Testing

Most of this version has only been checked by automated tests and builds and has not each been verified on a real device; how the haptics and sounds feel on different phones, and the hand-off from each system's launch screen to the animation, have not been looked at on real devices.

## 1.5.0 · 2026-11-30

### 中文

#### 新功能

- **右侧栏信息页重做。** 打开对话时，右侧栏「信息」最上面是能看、能改的基本信息：标题（点它重命名）、用时、步骤、改动文件、`tokens/秒` 和上下文占用，每个数字点进对话详情对应的页签；接着是工作区、模型、思考深度、权限、计划模式、Agent 预设、主机和 DSH 版本，模型、思考深度、权限和计划模式可以直接改。下面按需出现进度、后台任务和子代理。对话详情有后台任务时多一个「后台」页签，顶栏状态行也会写出还在跑的后台任务数。
- **追踪工作区的 PR。** 工作区是 GitHub 仓库、当前分支有 PR 时，信息页多一行 PR：编号、CI 通过几项和评审结论，圆点标出 CI 状态；点开能在 GitHub 打开；开着的 PR 还列出每项检查（最多 100 项）、评审和能否合并。侧栏开着时自动刷新，每轮结束后马上再查。公开仓库不用登录；私有仓库可以在这一行登录 GitHub（需要 repo 权限，令牌只存在这台设备上，只发给 GitHub）。
- **小屋里看聊天记录。** 记录可以半屏或全屏展开，她不离场（全屏时缩进左上角的圆窗）。完整模式下她的回复按聊天页的样式显示 Markdown、图片和交互组件，回合留下的文件在小屋里直接打开；可以按图片和文件、看屏吐槽筛选，也能搜索。
- **看屏吐槽说完整。** App 外看屏陪伴时，悬浮气泡显示完整的吐槽，点开就是她说这句的那段对话，能接着回她。
- **插件市场风险提示。** 第一次进插件市场时先说明第三方插件的风险，确认后再进入。

#### 改进

- **跨屏选字。** 长按选中文字后可以上下滚动，把手柄拖到屏幕边缘会继续滚动，长段落能一次选完；选区和手柄换成玻璃质感。
- **内存和存储。** 内存紧张时释放机器人头像的静帧缓存，离开图片预览后放掉整图解码；首次安装和更新引擎时，运行时里整页的零不再占磁盘空间；朗读少一份整句拷贝。

#### 修复

- **立即发送。** 排队消息点「立即发送」会等主机真正空闲再发，不再出现旧任务停了、新消息却一直挂着。
- **权限面板。** 本机非安全模式下，新对话的权限默认值显示正确，「设回工作区权限」的按钮也回来了。
- **桌宠设置。** 冷启动后保留自定义的宠物大小和位置。
- **看屏吐槽的记录。** 吐槽记在她说话时的那段对话里；悬浮聊天框的历史晚到时，不会冲掉你刚发的话。

#### 验证情况

这版改动大多只经过自动测试和编译检查，尚未逐项在真机上验证。PR 状态的 GitHub 查询用真实接口核对过（检查、合并状态与 `gh` 一致）；在手机上从工作区读分支到侧栏显示这一段还没在真机上走过。

### English

#### New

- **The side panel's Info, redone.** With a conversation open, Info leads with the basics you can see and change: the title (tap to rename), time, steps, changed files, `tokens/sec` and context use, each figure opening its tab of chat details; then workspace, model, thinking depth, permissions, plan mode, agent preset, host and DSH version, where model, thinking depth, permissions and plan mode can be changed right there. Progress, background jobs and subagents follow when there are any. Chat details gain a Background tab when jobs exist, and the header's status line counts the jobs still running.
- **Pull requests of the workspace.** When the workspace is a GitHub repository and its branch has a pull request, Info shows a PR row: its number, how many checks passed and the review, with a dot for CI. Tap it for Open on GitHub; an open one also lists each check (up to 100), the review and whether it can merge. It refreshes while the panel is open and right after each turn. Public repositories need no sign-in; for a private one, sign in to GitHub from that row (it asks for the repo scope; the token stays on the device and only goes to GitHub).
- **Chat history in the companion room.** The history opens half or full screen while she stays on stage (in a round window at the top left when full). In full mode her replies render Markdown, images and interactive components as in chats, files a turn left open right there, and the history can be filtered to images and files or her screen comments, and searched.
- **Whole screen comments.** When she watches the screen outside the app, the floating bubble shows the whole comment, and tapping it opens the conversation she said it in, so you can answer.
- **A risk notice before the plugin market.** The first visit explains the risks of third-party plugins and goes on once you confirm.

#### Improvements

- **Selecting across screens.** After a long press, the selection survives scrolling, and dragging a handle to the edge keeps scrolling, so long passages can be selected in one go; the selection and its handles now look like glass.
- **Memory and storage.** Under memory pressure the bots' still avatars are released, and leaving an image preview drops its full decoded image; installing or updating the engine no longer spends disk blocks on whole pages of zeros in the runtime; read-aloud makes one less copy of each sentence.

#### Fixes

- **Send now.** Send now on a queued message waits until the host is really idle, so the old task no longer stops while the new message hangs.
- **Permissions panel.** On a local engine outside safe mode, new conversations show the right default permissions and the button to go back to the workspace's permissions is there again.
- **Pet settings.** A custom pet size and position survive a cold start.
- **Screen comments in the history.** A comment is recorded in the conversation she said it in, and history arriving late in the floating chat no longer wipes what you just sent.

#### Testing

Most of this version has only been checked by automated tests and builds and has not each been verified on a real device. The GitHub lookups behind the PR row were checked against the live API (checks and merge state match `gh`); the path from reading the workspace's branch to the row in the panel has not been walked on a phone.

## 1.4.1 · 2026-11-27

### 中文

#### 改进

- **对话显示解码速度。** 每轮结束的脚注、用量弹层和对话详情新增 `tokens/秒`（输出 token ÷ 解码时长，与单步详情同一口径）；子代理数量按会话谱系统计。
- **远程主机后台连接。** 连上远程主机后由独立的前台服务维持连接：切到后台或息屏不再受 App 自设时限，也不会顺带启动本机引擎。后台运行页新增「远程连接保活」，可选静音音频和保护性后台定位（默认关闭，定位只用大致位置，不保存也不发送坐标）。
- **状态显示更清楚。** 远程主机时顶栏把「主机连接」和「会话同步」分开显示，中继连接直接显示实际线路。

#### 修复

- **DS Bot 走中继。** 中继上通过 `dsBot/call`、`dsBot/feed` 访问 DS Bot（需要远端 Host 插件包含 ds-harness-remote#605）；只对可以安全重放的读操作重试，操作不会被执行两次。
- **更新检查。** 多个官方源并行比较，选出版本最新的一个，旧的内测源不会再挡住 GitHub 正式版；打开 App 和从后台返回都会检查（成功检查后 24 小时内不重复）；检查失败时，已下载的安装包仍可校验并安装。
- **OpenAI 订阅渠道支持图片。** ChatGPT 订阅渠道按官方声明的模型能力接收图片，可以直接发图。
- **创意工坊投稿。** 可以投稿主题包，也可以直接选择 ZIP；投稿完成后回到「我的投稿」并看到这一条。
- **tawcroot 启动。** 显式的 `/dev/shm` 绑定优先，不再被进程内的共享内存模拟覆盖。
- **鸿蒙。** 修复真机图像打包、Inspector 与生命周期同步。

#### 验证情况

这版改动大多只经过自动测试和编译检查；1.4.1 的测试包在一台 vivo X200 Pro（Android 16）上装过并启动。远程主机后台保活、DS Bot 中继、OpenAI 订阅图片和更新检查需要相应的主机或账号，尚未逐项在真机上验证。

### English

#### Improvements

- **Decoding speed in chats.** The end-of-turn footnote, the usage sheet and the conversation details now show `tokens/sec` (output tokens ÷ decoding time, the same measure as the step details), and the subagent count comes from the conversation lineage.
- **Remote hosts in the background.** Once connected, a dedicated foreground service keeps the remote link alive: leaving the app or turning the screen off no longer runs into a self-imposed limit, and the local engine is not started. The background page gains remote connection protection — silent audio and protective background location, both off by default; location is coarse only and is never stored or sent.
- **Clearer status.** With a remote host, the header shows the host link and the conversation sync state separately, and relay connections show the actual route.

#### Fixes

- **DS Bot over the relay.** DS Bot is reached through `dsBot/call` and `dsBot/feed` on relay hosts (the remote host plugin must include ds-harness-remote#605); only reads that are safe to replay are retried, so an action is never executed twice.
- **Update checks.** Official sources are compared in parallel and the newest release wins, so a stale beta feed can no longer hide the GitHub release; checks run at launch and on returning to the app (at most once per 24 hours after a successful check); when a check fails, an already downloaded package can still be verified and installed.
- **Images with an OpenAI subscription.** Models on the ChatGPT subscription channel now take images according to their declared capabilities.
- **Workshop submissions.** Theme packs can be submitted, or a ZIP picked directly; a finished submission lands back in My uploads with the new entry.
- **tawcroot launch.** Explicit `/dev/shm` binds take precedence instead of being shadowed by per-process shared-memory emulation.
- **HarmonyOS.** Fixed on-device image packaging, the Inspector and lifecycle sync.

#### Testing

Most of this version has only been checked by automated tests and builds; the 1.4.1 test build was installed and started on a vivo X200 Pro (Android 16). Remote background protection, DS Bot over the relay, images on the OpenAI subscription and update checks need the matching host or account and have not each been verified on a real device.

## 1.4.0 · 2026-11-25

### 中文

#### 新功能

- **伙伴小屋有了完整模式。** 伙伴可以在自己的 DSH 会话里工作，小屋里能直接看进度、打电话或打开她的主会话。也可以养多个伙伴，或在 Android 上把伙伴设为系统默认助理。
- **Android 手机操控有了悬浮岛和手机技能。** 操作进度能显示在屏幕顶部或支持的系统灵动岛里。完成任务后，可以把做法保存成手机技能，下次直接调用。
- **OpenAI 官方渠道。** 支持的 Android 本机引擎可以用 ChatGPT 账号授权订阅，选用该账号可用的模型。
- **酒馆和外观。** 补充了 SillyTavern 1.19 预设与 SPreset 支持。创意工坊的主题包可以改更多界面细节，壁纸也支持动图。
- **iOS 实时活动。** 可以在锁屏和灵动岛查看进度。

#### 修复与改进

- 修复远程主机网页版偶尔打不开、部分连接断开后无法恢复的问题。
- 修复终端键盘无法重新唤起、复制粘贴异常，以及部分 vivo 手机上手机操控无法读回结果的问题。
- 减轻长对话和流式回复时的卡顿，修复通话字幕偶尔截断表情的问题。

### English

#### New features

- **Full mode in the companion room.** Your companion can work in her own DSH session. See progress, call her or open her main session from the room. You can keep multiple companions or set your companion as Android’s default assistant.
- **Floating island and phone skills on Android.** See phone control progress at the top of the screen or in the system island on supported phones. After a task, you can save the steps as a phone skill and use it again later.
- **Official OpenAI channel.** On supported local Android engines, sign in with a ChatGPT account to authorize your subscription and use the models available to it.
- **Tavern and appearance.** Expanded SillyTavern 1.19 preset and SPreset support. Workshop themes can customize more of the interface, and wallpapers can be animated.
- **iOS Live Activities.** See progress on the Lock Screen and Dynamic Island.

#### Fixes and improvements

- Fixed cases where a remote host’s web app failed to open or a dropped connection failed to recover.
- Fixed reopening the terminal keyboard, copying and pasting, and reading phone control results back on some vivo phones.
- Reduced stutter in long chats and streaming replies. Fixed call captions occasionally cutting off emoji.

## 1.3.0 · 2026-11-21

### 中文

- **顶栏一键语音通话。** 首页右上角、新对话按钮旁边多了通话按钮，新对话里也能直接打。
- **长按就能选字。** 长按回复或自己发的消息直接选中按到的词，拖两端改范围；选区上有复制、引用、分享、朗读、全选，「更多」里是原来的消息菜单。自己发的消息也能引用了。朗读选中的文字时，里面的密码、密钥不会念出来。
- **远程主机：对话备份和网页版。** 远程主机页可以把主机上的对话加密备份到手机，再恢复到原来的或另一台主机（每次恢复新建对话，不覆盖；附件和工作区源码不迁移）。主机支持时，还能在 App 里直接打开主机的 DSH 网页版，不用把登录凭据交给浏览器；服务繁忙时会提示「人太多了，请稍后重试」。
- **后台保护（需要自己打开）。** 设置里新增后台运行保护，默认关闭。打开后本机长任务切到后台更不容易被系统杀掉，被系统收回时如实显示，不会假装还在运行。iOS 可以选静音音频或后台定位来保活，都要自己授权，不保存也不上传位置。
- **酒馆。**
  - 支持酒馆助手脚本库：全局、预设、角色卡里的脚本都能运行。预设的脚本能拿到 SillyTavern 的事件和当前预设，像小猫之神这类预设的菜单现在能出来；脚本面板在画布里显示，开关会写回预设。
  - 大卡明显不卡了：重卡导入、卡库列表、长历史显示快了数倍，卡库占用减少约三分之二。前端卡只渲染屏幕上看得见的消息，写回复时少了很多多余重建。新增「省电渲染」开关（酒馆设置 › 显示，默认关）：关掉卡片网页里的毛玻璃，循环动画只播一遍。
  - 上下文满了一次裁掉一截，而不是每条都裁，模型的缓存能持续命中，更快也更省钱（默认开）。
  - 前端卡的开场白不再显示成一堆代码；深色模式下卡片颜色和网页文字看得清；酒馆界面统一了间距、样式和文案，加了克制的动效。
- **伙伴小屋更清晰。** 小屋按屏幕本身的像素密度渲染（之前最多按 2 倍），卡顿时临时降低的清晰度流畅后会自己升回来。
- **新桌宠「小粉鱼」。** 第三只内置宠物，带 18 种状态动画和 3 段待机小动作；切换动作时淡入淡出。
- **分享长图。** 分享成图片时保留完整正文，生成一张长图，不再截掉后半段。
- **本机引擎默认用 tawcroot 启动**（Android 10 及以上）：启动更快；起不来会自动退回原来的兼容启动（PRoot），不弹故障卡。之前手动关过的保持原样。卓易通上 PRoot 启动失败时，故障卡上会出现「用 tawcroot 启动」。
- **修复。** 升级到 1.1.0 后本机新建对话失败；本机用久了会话列表超过 8 MB 就整个加载失败；配了多台 DNS 时第一台拒绝就联网失败；插件配置里 API Key 填不进去；Android 10 用 Shizuku 授权后手机操控报「身份改变」；HyperOS / Android 16 一直 60 Hz（刷新率设置现在也作用到画面本身）；APK 已下好但空间只够一份时误报空间不足；同一路径的图片被覆盖后，旧消息里显示成新图；模型列表接口返回 404 时现在会提示可以手动添加模型；模型选择里过长的名字显示不全；伙伴自动想起记忆时误把子代理配置当成对话内容；桌宠、悬浮窗菜单、伙伴小组件和网页岛的几处显示问题。
- **验证情况。** 这一版的新功能大部分只经过自动测试和编译检查，tawcroot 默认启动、后台保护、远程备份和网页版都没有在各种真机上完整走过。iOS 安装包等 CI 编完会补到这个版本下；鸿蒙 HAP 这一版仍不提供。遇到问题请导出诊断并开 issue。

### English

- **One-tap voice call in the top bar.** A call button sits next to New chat in the top right, and works from a new chat too.
- **Long-press to select text.** Long-press a reply or your own message to select the word under your finger, then drag the handles. The selection bar has Copy, Quote, Share, Read aloud and Select all; More opens the usual message menu. Your own messages can be quoted too. Reading a selection aloud skips any passwords or keys in it.
- **Remote hosts: chat backup and the web app.** The remote host page can back up the host's chats to the phone, encrypted, and restore them to the same or another host (each restore makes a new chat and overwrites nothing; attachments and workspace source are not moved). When the host supports it, you can open its DSH web app inside the app without handing your credentials to a browser; when the service is busy it says so and asks you to try later.
- **Background protection (opt-in).** Settings has a new background protection option, off by default. When on, long local tasks are less likely to be killed in the background, and when the system takes the time back the app says so instead of pretending the engine is still running. On iOS you can choose silent audio or background location to keep it alive; both need your permission, and location is never stored or sent.
- **Tavern.**
  - Tavern Helper script library: scripts from global settings, presets and character cards all run. Preset scripts get SillyTavern's event source and the current preset, so menus from presets such as Meowssiah now show up; the script panel shows in the canvas and its switches are written back to the preset.
  - Large cards no longer stutter: importing heavy cards, the card library list and long histories are several times faster, and the card library takes about a third of the space. Frontend cards only render the messages on screen, and writing a reply triggers far fewer rebuilds. A new Power-saving rendering switch (Tavern settings › Display, off by default) turns off frosted glass in card pages and plays looping animations once.
  - When the context fills up, it is trimmed in one larger step instead of one message at a time, so the model's cache keeps hitting: faster and cheaper (on by default).
  - Frontend cards' opening messages no longer show as raw code; card colors and web text are readable in dark mode; the Tavern screens have consistent spacing, styles and wording, with restrained motion.
- **Sharper companion room.** The room renders at the screen's own pixel density (it was capped at 2x before), and resolution lowered during stutters comes back once things are smooth.
- **New pet: Pink Fish.** A third built-in pet with 18 state animations and 3 idle moments; switching animations now fades.
- **Long share images.** Sharing as an image keeps the whole message and makes one long image instead of cutting off the end.
- **The local engine starts with tawcroot by default** (Android 10 and later): faster to start; if it can't start, the app falls back to the compatible launcher (PRoot) on its own without an error card. If you turned tawcroot off before, that is kept. On Zhuoyitong, when PRoot fails to start the error card offers Start with tawcroot.
- **Fixes.** New local chats failing after upgrading to 1.1.0; the local chat list failing to load once it grew past 8 MB; no network when the first of several configured DNS servers refused; API keys that couldn't be entered in plugin settings; phone control reporting "identity changed" on Android 10 after Shizuku authorization; HyperOS / Android 16 stuck at 60 Hz (the refresh rate setting now applies to the drawing surface too); a false out-of-space error when the APK was already downloaded; older messages showing the new image after a file at the same path was overwritten; a 404 from the model list now says models can be added by hand; long model names cut off in the model picker; the companion's automatic memory recall mistaking subagent settings for conversation; several display issues in pets, the floating menu, the companion widget and web islands.
- **Testing.** Most new features in this version have only been checked by automated tests and builds; tawcroot by default, background protection, remote backup and the web app have not been fully tried on a range of real devices. The iOS package will be added to this release once CI finishes; there is still no HarmonyOS HAP in this version. If you run into a problem, please export diagnostics and open an issue.

## 1.2.0 · 2026-11-18

### 中文

- **iOS 版（测试）。** 这一版起提供未签名的 iOS 安装包 `dsh-go-1.2.0-ios-unsigned.ipa`，需要用爱思助手、AltStore 等工具自己签名后安装。用免费 Apple ID 签名时 Bundle ID 会被改掉，部分能力（如 Siri、分享扩展、后台）可能用不了。iOS 版只在少数真机上试过，问题请开 issue。
- **鸿蒙版合入主线。** 鸿蒙版的代码已经和安卓、iOS 共用一套，这一版暂时不提供 HAP 安装包，签名就绪后再补到这个版本下。
- **酒馆。** 酒馆助手的接口补齐，支持原生 MVU 变量；能把 DeepSeek 网页里聊不下去的对话导入酒馆接着聊；导入大卡和长聊天时明显不卡了。
- **让 AI 做一只宠物。** 宠物页新增「让 AI 做一只宠物」：带上自己的素材（GIF、逐帧图、Aseprite 导出或单张图），AI 会把它转成宠物包；转换时保留中文动画名，网页模式也能用。
- **按你问过的话搜索会话。** 会话搜索能搜到你自己问过的话和回复摘要，句子中间的中文词也能搜到。
- **手机操控确认改成三档**：允许一次、本轮允许、取消；设置里可以列一份「始终允许」的 App。停止只作用于当前这一轮，下一轮自动恢复。免确认模式下截图和点击不再弹卡。
- **长回复更流畅。** 长回复分块显示，流式输出时只重排最后一块。
- 其他改进：选 English 时 App 写给引擎的 AGENTS.md 也用英文；伙伴包的大小上限放宽，投稿失败会说清原因；桌面小组件的默认文字跟随 App 语言；跳过的版本换了更新源后也算跳过。
- **修复。** 安卓引擎在某些情况下重启被锁死；DeepSeek 的拒绝回复和无名错误被当成网络错误；生成图片时网关返回空链接导致图片丢失；首次 DNS 失败占用当天的生成额度；回合结束但没有答复时没有任何提示；Windows 主机的盘符路径和链接打不开、长文件名存不到手机；换启动画面或壁纸时旧文件被提前删掉；快速切换主机后最近会话停在上一个；未发出的草稿丢失；读屏无法点击详情页签和主题选项。
- **验证情况。** iOS 版和鸿蒙版都只在 CI 里编译并跑过模拟器测试，真机只做过零星试用；安卓版的新改动大部分只经过自动测试。遇到问题请导出诊断并开 issue。

### English

- **iOS (testing).** Starting with this version there is an unsigned iOS package, `dsh-go-1.2.0-ios-unsigned.ipa`, which you sign yourself with a tool such as AltStore before installing. Signing with a free Apple ID changes the bundle ID, and some features (such as Siri, the share extension and background work) may not be available. The iOS version has only been tried on a few real devices; please open an issue if something goes wrong.
- **HarmonyOS joins the main line.** The HarmonyOS code now shares one code base with Android and iOS. This version doesn't ship a HAP yet; it will be added to this release once signing is ready.
- **Tavern.** The Tavern Helper interfaces are complete, with native MVU variables; conversations that ran out of room on the DeepSeek website can be imported into Tavern and continued; importing large cards and long chats no longer stutters.
- **Have the AI make a pet.** The pets page has a new Have the AI make a pet entry: bring your own art (GIFs, frame sequences, Aseprite exports or a single image) and the AI turns it into a pet pack; Chinese animation names are kept, and it works in web mode too.
- **Search chats by what you asked.** Chat search finds your own questions and reply summaries, including Chinese words in the middle of a sentence.
- **Phone control confirmation has three choices**: allow once, allow for this turn, or cancel, and Settings can keep a list of always-allowed apps. Stop only applies to the current turn; the next turn starts fresh. Screenshots and taps no longer show a card when confirmation is off.
- **Smoother long replies.** Long replies are rendered in blocks, and while streaming only the last block is laid out again.
- Other improvements: with English selected, the AGENTS.md the app writes for the engine is in English too; companion pack size limits are looser and failed submissions say why; the home screen widget's default text follows the app language; a skipped version stays skipped after switching update source.
- **Fixes.** The Android engine getting stuck on restart in some cases; DeepSeek refusals and unnamed errors being reported as network errors; images lost when the gateway returned an empty link; a first DNS failure using up the day's generation budget; no notice when a turn ended without an answer; drive-letter paths and links from Windows hosts not opening, and long file names not saving to the phone; the old file being deleted too early when changing the launch screen or wallpaper; recent chats sticking to the previous host after switching quickly; unsent drafts being lost; screen readers not being able to tap detail tabs and theme options.
- **Testing.** The iOS and HarmonyOS versions have only been compiled and run on simulators in CI, with only occasional tries on real devices; most of the new Android changes have only been checked by automated tests. If you run into a problem, please export diagnostics and open an issue.

## 1.1.0 · 2026-11-15

### 中文

- **语音：朗读、语音输入和语音通话。** 回复可以用 DeepSeek 的声音朗读，输入框可以说话输入，也可以直接和她语音通话。通话里能随时打断她，她会自己判断你说完了再接话，有实时字幕；「停顿多久算说完」可以选，默认多等一会儿。通话中可以换声音和识别方式。用账号登录时语音接口不认账号，会改用 API Key。
- **酒馆：玩法包和做卡工具。** 新增玩法包；做卡时可以让 AI 改卡、挑着应用改动、看历史版本、看最终提示词，还能先试玩。长对话不再越聊越卡（显示、用量统计、读对话都快了很多）。支持工具回合和自定义模型渠道，数值可以手填；回复长到顶栏下面时顶栏会加遮罩。
- **手机操控：悬浮条和不打扰模式。** 操控时屏幕边缘换成柔和的色带；悬浮条可以拖动、贴边，小球闲置时半藏在边上。不打扰模式选好通道、连上就能用，不再被一整套准入检查拦住；主屏读不到当前应用时改成确认一次，不再直接拒绝。
- **使用统计 v3。** 新增酒馆、伙伴小屋、语音通话和 token 用量。
- **桌宠更活泼。** 反应有多种动画，彩蛋在各种状态下都能触发，新增「搬东西」动作。
- 其他新功能：创意工坊的投稿改用 GitHub 账号登录，默认连接 go.dshtui.com；自定义启动画面在填满模式下可以缩放和调整位置；新增九个界面特效。
- **修复。** 进语音通话闪退；发给模型的内部提示不再出现在对话里；远程连接点「重连」立刻重连；伙伴小屋在旧版系统 WebView 上打不开、记忆保存的回包丢了列表不刷新；悬浮宠物在系统重新允许动画后不动；从系统设置打开实时活动回来后不补发；自动检查更新时中途关掉仍弹更新页；深色模式下分段选择器的滑块看不见；子代理都停了标题栏的忙碌点还在转；DeepSeek 图片附件丢失被当成网络错误。引擎运行时的 proot 升到 5.1.107.102（主要是硬链接模拟的修复）。
- **验证情况。** 语音、悬浮条、不打扰模式和 proot 升级只在自动测试和编译检查里验证过，没有在真机上完整走过。遇到问题请导出诊断并开 issue。

### English

- **Voice: read aloud, voice input and voice calls.** Replies can be read aloud in DeepSeek's voice, you can dictate in the input box, or call her directly. During a call you can interrupt her at any time; she works out when you've finished before answering, with live captions. How long a pause counts as finished is adjustable and defaults to waiting a little longer. You can change the voice and the recognition method mid-call. When signed in with an account the speech service won't accept, it falls back to your API key.
- **Tavern: play packs and card authoring.** Play packs are new. While making a card you can have the AI revise it, pick which changes to apply, browse past versions, see the final prompt and try it out first. Long chats no longer slow down as they grow (display, usage and loading are all much faster). Tool turns and custom model providers are supported, numbers can be typed in, and the top bar gets a scrim when a long reply scrolls under it.
- **Phone control: overlay bar and Do Not Disturb.** The screen edge shows a soft band while the app is in control; the overlay bar can be dragged and docked to an edge, and the ball tucks half away when idle. Do Not Disturb works as soon as a channel is chosen and connected, without the old admission checks; when the home screen can't tell which app is in front, it asks you once instead of refusing.
- **Usage stats v3.** Adds Tavern, the companion room, voice calls and token usage.
- **Livelier pets.** Reactions have several animations, easter eggs trigger in every state, and there's a new carrying action.
- Other new features: Creative Workshop submissions now sign in with GitHub, and the workshop connects to go.dshtui.com by default; a custom launch screen in fill mode can be zoomed and repositioned; nine new interface effects.
- **Fixes.** A crash on entering a voice call; internal notes meant for the model no longer show up in the chat; Reconnect for remote connections reconnects right away; the companion room failing to open on older system WebViews, and its memory list not refreshing when a save reply was lost; the floating pet staying still after the system re-enables animations; the live activity not being re-posted after returning from system settings; the update page still appearing when an automatic check was turned off midway; the segmented control's thumb vanishing in dark mode; the busy dot in the title bar spinning after all sub-agents had stopped; a lost DeepSeek image attachment being reported as a network error. The engine runtime's proot is now 5.1.107.102 (mostly fixes to hard-link emulation).
- **Testing.** Voice, the overlay bar, Do Not Disturb and the proot update have only been checked by automated tests and builds, not fully on a real phone. If you run into a problem, please export diagnostics and open an issue.

## 1.0.16 · 2026-11-13

### 中文

- **酒馆：新的角色扮演模式。** 抽屉顶栏的「模式」键可以在工作、伙伴、酒馆之间切换，设置 › 界面 › 启动时进入可以选默认进哪个。兼容 SillyTavern 的角色卡、预设、世界书、正则和聊天记录：导入卡（文件、分享、卡站链接）或自己写一张；对话有气泡、小说、视觉小说三种排版，支持备选、接着写、帮我写、分支和书签；资源库里管理预设、世界书、正则、人设和快速回复。消息里的 HTML 在隔离的网页里显示，相关安全开关默认关。
- **创意工坊。** 宠物设置和伙伴小屋的菜单里多了「创意工坊」：浏览、安装大家做的像素宠物和伙伴，不用登录；也可以投稿自己做的，先审后发，有问题的作品可以举报。投稿、查看自己的投稿和举报要用论坛账号，第一次会先说明会把什么发给工坊服务，同意后才发。
- **悬浮伙伴。** 宠物的「App 外显示」可以选「小屋里的她」，让伙伴小屋的角色待在悬浮窗里。悬浮窗里点一下是互动，连点两下才打开对话（像素宠物也改成这样）；伙伴小屋会跟着手机倾斜和摇晃动。悬浮伙伴比像素宠物更耗电。
- **tawcroot 加速启动（实验，默认关）。** 在 诊断 › 开发者选项 里打开后，本机引擎改用 tawcroot 启动：在测试手机上启动从约 5 秒降到约 1.5 秒，装包和 apt 也更快。起不来时自动改用原来的方式，不算启动失败；和「直接启动」二选一。关掉后的第一次启动会先把它留下的文件整理一遍。
- **超长工具输出只显示头尾。** 几万行的命令输出不再把对话卡住：中间折叠，点「查看全部」在单独的页面里看全文，可以跳到开头或末尾、复制全部。
- **酒馆后续：群聊和整页画布。** 可以建群聊，按发言人轮流，视觉小说按说话人换舞台。整页画布（酒馆设置里试用，默认关）能在隔离的网页里跑卡自带的 HTML 和脚本，兼容酒馆助手常用的接口；卡脚本要你输入或选按钮时用 App 自己的对话框。舞台面板可以播放卡里的音乐。每条回复显示按 DeepSeek 官方价估算的费用（高峰、低谷分开，节假日会算高一点），可以设单回合费用提醒，默认关。
- **手机操控：后台屏和 Shell 连接能自己恢复。** 第一次连接失败后不再一直不可用，App 升级后不再复用旧服务；后台资源残留时也能完成释放，不再永久卡住（#1096、#1104）。手机操控页精简了：只显示当前缺的权限或连接步骤，Root、Sui 这类不常用的项需要时再展开，自检改成单独一页。
- 其他新功能：可以删除已归档的会话；已安装插件可以筛选；自定义渠道支持自定义请求头（也用于模型发现）；SSH 主机支持认证后压缩和连接已有实例；更新窗口可以导出已下载的安装包，给需要自己重签的手机兜底；Shizuku 和本机 ADB 可以直接完成自更新；新对话首页的建议可以关掉。
- **大量稳定性修复。** 这一版合入了一百多处运行时、桥接、媒体和更新流程的修复，主要是：直接启动模式下会话、附件、媒体和文件的落盘；磁盘满时的提示和恢复；请求中途断开、进程被杀后的恢复；日志和诊断包里的凭据打码；更新下载被重定向到另一个域名后超时不生效；带「保留」的重置不再丢掉硬链接过的文件内容。聊天、终端、插件、设置和无障碍另有约六十处修复。后来又合进一批：定时任务里「每月倒数第 N 个某天」「每周第 N 个工作日」和普通星期、序数星期混写时算错日期；Web 斜杠菜单里技能消失、改了默认预设后第一条消息仍用旧预设、Web 搜索 key 保存失败却当成功；进程中途被杀留下的空锁、空标记和自更新残留；开着 tawcroot 时升级引擎误报不兼容。
- **验证情况。** 较早的一版测试包在一台手机（vivo X200 Pro，Android 16）上跑过一遍主要功能；之后合进来的后台屏连接重写、资源释放、酒馆群聊和整页画布，以及上面最后那批修复，没有在真机上验证过。大部分修复只经过自动测试和编译检查；直接启动在部分手机上（包括这台）仍会被系统拦下，届时自动改用兼容启动。遇到问题请导出诊断并开 issue。

### English

- **Tavern: a new role-play mode.** The Mode button in the drawer's top bar switches between Work, Companion and Tavern, and Settings › Interface › Open on start picks the default. It is compatible with SillyTavern character cards, presets, lorebooks, regex scripts and chat logs: import a card (file, share or card-site link) or write your own. Chats can be laid out as bubbles, a novel or a visual novel, with alternatives, continue, write-for-me, branches and bookmarks. The library manages presets, lorebooks, regex, personas and quick replies. HTML inside messages is shown in an isolated web view, and the related safety switches are off by default.
- **Creative Workshop.** Pet settings and the companion room's menu now have Creative Workshop: browse and install pixel pets and companions others made, with no sign-in needed, or submit your own. Submissions are reviewed before they appear, and you can report a problem item. Submitting, viewing your submissions and reporting use your forum account; the first time, the app explains what it will send to the workshop service and only sends it after you agree.
- **Floating companion.** A pet's Show outside the app can now be set to the companion from the room, so she stays in the floating window. In the floating window a single tap interacts and a double tap opens the chat (pixel pets work the same way now). The companion room also reacts to tilting and shaking the phone. The floating companion uses more battery than a pixel pet.
- **tawcroot fast launch (experimental, off by default).** Turn it on under Diagnostics › Developer options and the local engine starts with tawcroot: on the test phone, startup went from about 5 seconds to about 1.5, and package installs and apt are faster too. If it can't start, the app falls back to the usual method, which doesn't count as a start failure. Only one of it and direct launch can be on. The first start after turning it off tidies up the files it left behind.
- **Very long tool output shows only its start and end.** Command output tens of thousands of lines long no longer bogs the chat down: the middle is folded, and View all opens the full text on its own page, where you can jump to the start or end and copy everything.
- **More Tavern: group chats and the full-page canvas.** You can start a group chat with speakers taking turns, and the visual novel layout changes the stage with the speaker. The full-page canvas (a trial switch in Tavern settings, off by default) runs a card's own HTML and scripts in an isolated web view and supports the Tavern Helper interfaces cards commonly use; when a card script asks you for input or a button, the app's own dialogs handle it. The stage panel can play a card's music. Each reply shows an estimated cost at DeepSeek's official prices (peak and off-peak priced separately; public holidays come out a little high), and you can set a per-turn cost alert, off by default.
- **Phone control: the background screen and Shell connection recover on their own.** A first failed connection no longer leaves them unavailable, and an app update no longer reuses the old service. Leftover background resources can now be released instead of staying stuck (#1096, #1104). The phone control page is simpler: it shows only the permission or connection step that is missing, rarely used items such as Root and Sui expand when needed, and the self-check has its own page.
- Other new features: archived chats can be deleted; installed plugins can be filtered; custom providers support custom request headers, also used for model discovery; SSH hosts support compression after authentication and connecting to an existing instance; the update sheet can export the downloaded package as a fallback for phones that need to re-sign it themselves; Shizuku and local ADB can complete self-updates directly; the suggestions on the new-chat start page can be turned off.
- **Many stability fixes.** This version brings in over a hundred fixes to the runtime, bridge, media and update flow, mainly: how sessions, attachments, media and files are written in direct launch mode; messages and recovery when storage is full; recovery after a request is cut off or the process is killed; masking credentials in logs and diagnostics; the timeout not applying after an update download is redirected to another domain; and a reset that keeps your files no longer losing the contents of hard-linked files. Chat, terminal, plugins, settings and accessibility get about sixty more fixes. A later batch adds: scheduled tasks computing wrong dates for rules like the last-but-N weekday of a month, the Nth workday of a week, or plain and numbered weekdays mixed; skills vanishing from the web slash menu, the first message after changing the default preset still using the old one, and a failed web search key save being treated as success; empty locks, empty markers and self-update leftovers when the process is killed midway; and a false incompatibility report when upgrading the engine with tawcroot on.
- **How this version was checked.** An earlier test build went through the main features on one phone (vivo X200 Pro, Android 16). What was merged after it, the rewritten background screen connection, resource release, Tavern group chats and the full-page canvas, and the last batch of fixes above, hasn't been tried on a real phone. Most fixes have only been through automated tests and compile checks. Direct launch is still blocked by the system on some phones (including that one), and the app then falls back to compatible launch. If you hit a problem, please export diagnostics and open an issue.

## 1.0.15 · 2026-11-10

### 中文

- **从这一版起，更新引擎不再清空 Linux 环境。** 这次运行时又有改动，所以还是下整包；但更新时只替换 App 管理的引擎部分（DSH、Node、pnpm、桥接和它们的目录），用 `apt` 装的工具、默认位置的 npm 全局包、Python / pip 包、配置和工作区都会保留。从 1.0.14 升上来就生效。Node 版本变了时，第三方原生扩展仍可能要重新编译。
- **如果更新停下来了，先别重置。** App 确认不了现有环境和新引擎兼容、更新清单损坏，或者旧进程没停干净时，会停止更新并说明原因，原环境原样保留。按提示重试；还不行就导出诊断并开 issue，不要重置环境或卸载 App。
- **匿名使用统计多报两项：手机型号和厂商系统版本。** 型号是系统给的代号（如 `V2405A`），系统版本如 OriginOS 5.0、HyperOS 2.0，用来看问题集中在哪些机型和系统上。不含序列号、Android ID 这类能认出某一台手机的信息，仍可在「隐私与分享」里关掉。
- **这一版没有在真机上验证过。** 上面这套保留环境的更新流程和扫码配对只经过自动测试和编译检查。遇到问题请开 issue 反馈。
- 扫码配对电脑：修好相机打不开、从相册识码报 `MlKitContext has not been initialized` 的问题（#802）。扫码前会按需准备 ML Kit，不需要打开手机操控的「本机文字识别」，也不会改它的开关；SDK 出错和图里没有二维码会分开提示。
- 引擎和运行环境：上一次启动迟到的日志不再混进这次的故障快照和诊断；停止和自动安全模式同时发生时，状态不会被旧的「正在停止」盖回去；停止后迟到的刷新不会把已撤掉的前台通知发回来；持久终端的就绪判断不再受系统时间跳变影响。
- 通知和视频：审批点过、结果还没回来时重发的通知保留你的决定，显示「正在处理」，不再给按钮；上一次申请迟到的失焦回调不会再暂停刚恢复的视频。
- 其他修复：永久删除对话时一并删掉迁移留下的临时正文；最近会话的桌面快捷方式迁移失败时保留旧入口，下次再试（#22）；Agent Team 冷恢复时，子 agent 已领取的初始输入不再被判失败（实验功能）。

### English

- **From this version on, updating the engine no longer wipes the Linux environment.** The runtime changed again, so this is still a full download, but an update now replaces only the engine parts the app manages (DSH, Node, pnpm, the bridge and their folders). Tools installed with `apt`, npm global packages in the default location, Python and pip packages, configuration and workspaces are kept. This already applies when updating from 1.0.14. When the Node version changes, third-party native extensions may still need rebuilding.
- **If the update stops, don't reset.** When the app can't confirm the existing environment works with the new engine, the update manifest is damaged, or old processes haven't stopped, it stops the update, says why and leaves the environment as it was. Retry as it suggests; if it still fails, export diagnostics and open an issue rather than resetting the environment or uninstalling the app.
- **Anonymous usage stats now include two more items: the phone model and the maker's system version.** The model is the code the system reports (such as `V2405A`), and the system version is something like OriginOS 5.0 or HyperOS 2.0; they show which phones and systems problems cluster on. Nothing that identifies a single phone, such as a serial number or Android ID, is included, and you can still turn the stats off in Privacy and sharing.
- **This version hasn't been verified on a real phone.** The update flow that keeps the environment and pairing by scanning have only been through automated tests and compile checks. If you hit a problem, please open an issue.
- Pair a computer by scanning: fixed the camera not opening and gallery scans failing with `MlKitContext has not been initialized` (#802). ML Kit is prepared on demand before scanning; you don't need to turn on the phone control's on-device text recognition, and its switch isn't changed. An SDK failure and an image with no QR code are now reported differently.
- Engine and runtime: late log lines from the previous start no longer end up in this start's failure snapshot and diagnostics. When stopping and automatic safe mode happen together, an old Stopping state no longer overwrites the current one. A late refresh after stopping no longer brings back a foreground notification that was already removed. The persistent terminal's readiness checks are no longer thrown off by the system clock jumping.
- Notifications and video: a notification re-sent after you answered an approval but before the result came back keeps your decision and shows Processing, with no buttons. A late focus-loss callback from an earlier request no longer pauses a video you just resumed.
- Other fixes: deleting a chat for good also removes the temporary text left by migration. If moving the recent-chat home screen shortcuts fails, the old entry stays and it tries again later (#22). In Agent Team cold recovery, initial input a sub-agent had already taken is no longer marked failed (experimental feature).

## 1.0.14 · 2026-11-09

### 中文

- **更新前请注意：这一版的运行时有更新，所以还是下整包。** 内置引擎仍是 DSH 0.2.2-rc.1，变的是我们给它打的补丁和桥接层。升级后 Linux 环境里只保留 `/root`，用 `apt` 装的软件和放在 `/usr/local`、`/opt` 等目录的文件需要重新装。对话和设置不受影响。
- **这一版没有在真机上验证过。** 后台屏实时预览、多个后台任务、按截图坐标操作、本机文字识别、扫码配对和伙伴小屋的新功能都只经过自动测试和编译检查。遇到问题请开 issue 反馈。
- **新权限和新组件：** App 新声明了相机权限，只在扫码配对电脑时用；不给权限也可以从相册识图或粘贴配对链接。手机操控内置了 Google ML Kit 中文文字识别，默认开启：识别在手机上完成，截图和文字不会发给 Google，但 Google 的 SDK 会收集机型、应用版本、耗时等使用统计。不想要可以在手机操控页或「隐私与分享」里关掉「本机文字识别（ML Kit）」，关掉后不会加载它。
- 手机操控 · 多任务：每个对话的手机任务各自批准、暂停、停止。后台任务最多可以同时跑 3 个，在「不打扰模式」页的「后台任务上限」里设置，默认 1 个。悬浮条和通知上的停止、暂停、插话只作用于显示时的那个任务。
- 手机操控 · 看和点：「不打扰模式」页可以打开「实时查看后台屏」（默认关），App 内和悬浮小窗都能看，只读，最多每秒 5 帧，画面不存盘。找不到控件时可以按截图坐标点击、长按和滑动：截图 30 秒内有效，窗口一切换就作废；同一任务里第一次这样操作某个应用要你许可，发送、支付、删除仍然每次确认。输入文字后会回读核对，对不上时如实报告。
- 手机操控 · 技能和自检：任务成功后可以「存成技能」，起草时去掉联系人、号码、消息正文等个人信息，先预览、可修改，再装成 DSH 技能。手机操控页加了本机自检。
- 伙伴小屋 · 鲸鱼娘：她现在随 App 一起装好，第一次进小屋时自动安置，不用再自己导入素材包。模型作者是 B 站「Mao绒绒家园」，经作者授权随 DSH Go 分发。
- 伙伴小屋：菜单里的「主动邀请」换成「她多主动」，分安静、偶尔（默认）、常常、话多四档；别的对话跑完或出错时她提不提，在「她会提起什么」里分项开关。批准卡、提问卡和聊天记录在小屋里就能处理和翻看。日期、名字这些上下文不再写进你发出的消息里。完整模式可以打开自动想起记忆。
- 伙伴小屋 · 导入模型：模型文件夹直接打成 zip 也能导入。模型自带的表情和动作能用了，可以在菜单「动作和表情」里试、起名、标成 AI 可以用。蒙版多的精细模型也能画对，旧手机上更流畅；导不了的旧模型会说清原因。缺适配的模型可以让你配好的 AI 帮她适配：只发参数名单，不发模型文件，可以撤销，也可以关掉自动适配。
- 宠物：宠物选择里可以导入自己的像素宠物包，也能导入 Codex 宠物，转换后和原来不一样的地方会说明；长按自己导入的宠物可以删掉。
- 远程：Remote 电脑上也能开终端，电脑上关了终端时会提示去哪里打开；会话「文件」页可以直接「传文件到电脑」。「扫码配对电脑」要等 Remote 服务器支持后入口才会出现，线上服务器目前还没开。
- 诊断：诊断页可以在你逐次确认后采集系统输入法日志，帮助排查键盘自己收起的问题（#366）。只保留白名单里的事件，不记录输入内容和候选词。
- 网页版：关掉「手机布局」看官方网页版时，标题行左边的返回按钮换成 App 标记（点它仍是返回），DSH Web 侧栏打开时自动让开；系统返回会先收起官方侧栏。
- 其他修复：文件名清理后只剩空白时改用 `file`，上传不再被拒；宠物语音草稿和剪贴板预览截短时不拆开表情；锁屏时审批和分组摘要通知只显示公共标题；系统语音初始化失败后，下一次会重新创建；无障碍服务销毁后，迟到的连接不再重建悬浮层；远程主机换连接后，打开着的文件预览继续刷新（#465）；重新解包运行环境时补上 Android 附加组的组名（#159）。

### English

- **Before you update: this version changes the runtime, so it's a full download again.** The built-in engine is still DSH 0.2.2-rc.1; what changed are the patches we apply to it and the bridge layer. Only `/root` stays in the Linux environment, so software installed with `apt` and files in `/usr/local`, `/opt` and similar places need installing again. Chats and settings are kept.
- **This version hasn't been verified on a real phone.** Live background preview, multiple background tasks, actions by screenshot coordinates, on-device text recognition, pairing by scanning and the new companion room features have only been through automated tests and compile checks. If you hit a problem, please open an issue.
- **New permission and new component:** the app now declares the camera permission, used only to scan when pairing a computer; without it you can still read the code from a gallery image or paste the pairing link. Phone control now bundles Google ML Kit Chinese text recognition, on by default. Recognition runs on the phone and screenshots and text are not sent to Google, but Google's SDK collects usage statistics such as device model, app version and timing. If you don't want it, turn off On-device text recognition (ML Kit) on the phone control page or in Privacy and sharing; once off, it isn't loaded.
- Phone control, multiple tasks: each chat's phone task is approved, paused and stopped on its own. Up to 3 background tasks can run at once; set it under Background task limit on the Non-disruptive mode page (default 1). Stop, pause and interject on the floating bar and the notification act only on the task they were showing.
- Phone control, seeing and tapping: on the Non-disruptive mode page you can turn on Live background preview (off by default) to watch the background screen in the app or in a small floating window. It's view-only, at most 5 frames a second, and frames aren't saved. When no control can be found, the agent can tap, long-press and swipe by screenshot coordinates: a screenshot is valid for 30 seconds and is dropped as soon as the window changes. The first such action on an app within a task asks you; sending, paying and deleting still ask every time. Typed text is read back, and a mismatch is reported as it is.
- Phone control, skills and self-check: after a task succeeds you can Save as a skill. The draft leaves out contacts, numbers, message text and other personal details, and you can preview and edit it before it's installed as a DSH skill. The phone control page has a local self-check.
- Companion room, the whale girl: she now comes with the app and settles in the first time you open the room, so there's no pack to import. The model is by Mao绒绒家园 on Bilibili and is distributed with DSH Go with the author's permission.
- Companion room: the menu's invitation switch is now How often she speaks up, with four levels: Quiet, Now and then (default), Often and Chatty. Whether she mentions another chat finishing or failing is set item by item under What she brings up. Approval cards, question cards and the chat history can be handled and read right in the room. Context such as the date and your name is no longer written into the messages you send. Full mode can turn on automatic memory recall.
- Companion room, importing models: a zipped model folder can be imported as is. A model's own expressions and motions now work; try them, name them and mark them as usable by the AI under Moves and faces in the menu. Detailed models with many masks draw correctly, older phones run smoother, and an old model that can't be imported says why. A model that needs fitting can be adapted by the AI you configured: only the parameter list is sent, never the model files, and you can undo it or turn automatic fitting off.
- Pets: the pet picker can import your own pixel pet pack, and Codex pets too, with a note on anything that came out different from the original. Long-press a pet you imported to delete it.
- Remote: you can open a terminal on a Remote computer (if terminals are turned off on the computer, the app says where to turn them on), and a session's Files page can Send files to the computer directly. Pair a computer by scanning only appears once the Remote server supports it; the public server hasn't turned it on yet.
- Diagnostics: after you confirm each time, the diagnostics page can collect system keyboard logs to help track down the keyboard closing on its own (#366). Only allowlisted events are kept; typed text and suggestions are never recorded.
- Web: with the phone layout off on the official web page, the back button at the left of the title row is now the app mark (tapping it still goes back), and it moves out of the way when the DSH Web sidebar opens. System back closes the official sidebar first.
- Other fixes: a file name left blank after cleaning falls back to `file`, so uploads are no longer refused. Pet voice drafts and clipboard previews no longer split emoji when shortened. On the lock screen, approval and grouped summary notifications show only a public title. System text-to-speech is created again after it failed to start. A late connection to an accessibility service that was already destroyed no longer rebuilds the overlay. Open file previews keep refreshing after the remote host switches connections (#465). Unpacking the runtime environment again restores the group names for Android's supplementary groups (#159).

## 1.0.13 · 2026-11-08

### 中文

- **更新前请注意：这一版的运行时有更新，所以还是下整包。** 内置引擎仍是 DSH 0.2.2-rc.1，变的是我们给它打的补丁。升级后 Linux 环境里只保留 `/root`，用 `apt` 装的软件和放在 `/usr/local`、`/opt` 等目录的文件需要重新装。对话和设置不受影响。
- **这一版没有在真机上验证过。** App 内的视频播放和存视频到相册只经过自动测试和编译检查，没在手机上放过。遇到问题请开 issue 反馈。
- 新对话首页：建议换成横排小卡片，下面一行小技巧会自动轮换，点一下换下一条。首页就能选这次对话的模型、Agent 预设和权限，第一条消息发出前生效；设置失败时消息不会发出，留在输入框里。
- 视频：点视频在 App 内播放，可以播放、暂停和拖动进度，放不了时仍能用其他应用打开；视频也能保存到相册。没有封面的本机视频会取首帧当封面，远程视频只在你主动打开时才下载。
- 图片：加载失败时可以点「重新加载」，只重新读取文件，不会重新生成，也不会再收生成费用。
- 图像与视频设置：API 地址填根地址，编辑时可以预览请求地址；换站点或跨站点复用 Key 要先确认。「检查已保存配置」只检查配置本身，不联网验证 Key、余额或模型权限。
- 计划模式：重新打开对话后恢复之前选的计划模式，后面的命令失败也不会把它清掉。
- 手机操控：停止或换任务后，旧任务不会再启动应用、按键、点击或滚动；后台屏画面过期时会拒绝操作并要求刷新；横向列表的手势方向不再反；太短的滑动直接拒绝；所选模式和实际的 Shizuku / Sui 不一致时不再报就绪，并说明原因。
- 远程：迟到的退出登录不会再删掉新登录的凭据，旧的登录动作不会切到你后来选的服务器；自建服务器邮箱登录时连按完成键不再重复提交；较大的设置写入不再执行两次。
- 引擎：启动失败时先显示正在停止，并优先显示这次的原因；引擎服务没就绪不再被说成版本不支持；运行环境安装失败页可以直接导出诊断包；工作区索引损坏时可以改用独立的救援索引；插件安装输出里的中文和 emoji 不再乱码（#658）；空闲时排队的通知不再挡住永久删除对话（#687）；坏掉的 Agent 预设会显示实际的加载失败原因（#75）。
- 运行环境：重置前确认相关进程都已退出；升级中途被打断时保留要带走的用户文件。安全模式移走危险文件只完成一部分时会如实报告，可以重试剩下的。
- 文件和分享：很长的文件名按字节截短，不会切开表情，也保留扩展名。
- 插件开发：插件省略能力参数时按 v1 的默认处理，不再当成空列表（#656）。

### English

- **Before you update: this version changes the runtime, so it's a full download again.** The built-in engine is still DSH 0.2.2-rc.1; what changed are the patches we apply to it. Only `/root` stays in the Linux environment, so software installed with `apt` and files in `/usr/local`, `/opt` and similar places need installing again. Chats and settings are kept.
- **This version hasn't been verified on a real phone.** In-app video playback and saving videos to the gallery have only been through automated tests and compile checks, never played on a phone. If you hit a problem, please open an issue.
- New chat page: suggestions are now small cards side by side, with a tip line below that changes on its own; tap it for the next tip. You can pick this chat's model, Agent preset and permissions right on the page; they apply before the first message is sent, and if applying them fails the message stays in the composer instead of going out.
- Video: tap a video to play it in the app, with play, pause and seeking; if it won't play you can still open it in another app. Videos can be saved to the gallery too. A local video with no poster uses its first frame; a remote video is downloaded only when you open it.
- Images: when an image fails to load you can tap Reload. It only reads the file again; it doesn't regenerate or charge for generation again.
- Image and video settings: enter the API root as the address, and preview the request address while editing. Switching sites or reusing a key across sites asks first. Check saved configuration checks only the configuration; it doesn't go online to verify the key, balance or model access.
- Plan mode: reopening a chat restores the plan mode you chose, and a later command failing no longer clears it.
- Phone control: once a task stops or is replaced, the old one no longer launches apps, presses keys, taps or scrolls. Actions on a stale background screen are refused with a request to refresh. Gestures on horizontal lists no longer go the wrong way, swipes too short to register are refused, and when the selected mode doesn't match the actual Shizuku or Sui provider it no longer reports ready and says why.
- Remote: a late sign-out no longer deletes the credentials of a newer sign-in, and an old sign-in action no longer switches to a server you picked later. Pressing Done repeatedly while signing in by email on a self-hosted server no longer submits twice, and large settings writes no longer run twice.
- Engine: a failed start shows that it's stopping first and puts this attempt's reason ahead of older failures. An engine service that isn't ready is no longer reported as an unsupported version. The runtime install failure page can export a diagnostics bundle directly. A damaged workspace index can be swapped for a separate rescue index. Chinese and emoji in plugin install output are no longer garbled (#658). Notifications queued while idle no longer block deleting a chat for good (#687). A broken Agent preset shows the actual reason it failed to load (#75).
- Runtime environment: a reset first makes sure the related processes have exited, and an upgrade interrupted halfway keeps the user files it was carrying over. When safe mode moves dangerous files away and only part of it succeeds, it says so and you can retry the rest.
- Files and sharing: very long file names are shortened by bytes without splitting emoji, and keep their extension.
- Plugin development: a plugin that leaves out the capabilities parameter gets the v1 default instead of an empty list (#656).

## 1.0.12 · 2026-11-07

### 中文

- **更新前请注意：这一版的运行时有更新，所以还是下整包。** 内置引擎仍是 DSH 0.2.2-rc.1，变的是我们给它打的补丁。升级后 Linux 环境里只保留 `/root`，用 `apt` 装的软件和放在 `/usr/local`、`/opt` 等目录的文件需要重新装。对话和设置不受影响。
- **这一版没有在真机上验证过。** 目前在 x86_64 模拟器上用测试模型走过从 1.0.11 升级：运行时完成替换，对话和定时任务都在，`/root` 保留、`/usr/local` 清掉，升级后发消息正常。伙伴小屋只经过自动测试，没在模拟器上打开过。 遇到问题请开 issue 反馈。
- 伙伴小屋（新）：从「切换主机」面板进入的 Live2D 伙伴页面，可以摸摸她、和她聊天。轻量模式由手机直接调模型，不用启动引擎；完整模式在当前主机上开一个普通会话，能用主机的工具，审批照常。她会记得你写下的事；可以用手机自带的朗读或你自己配置的语音服务说话，也能用你自己的录音克隆音色，录音只发给你选的那个服务。Live2D 运行库和角色模型不随 App 提供，需要自己导入素材包。
- 悬浮宠物：长按打开半轮盘，新增「截图」，截下当前屏幕带进新对话的草稿，不会自动发送。需要 Android 11 及以上。
- 图片：点图片全屏查看，双指缩放、双击放大；同一组图片可以左右滑动切换。
- 英文界面：审批理由、插件市场分类和插件详情不再显示中文；英文的思考内容不再出现多余的翻译按钮。
- 对话：同一轮里的多段正式回答都会保留，不再被误折叠；上下文用量的估算说明更清楚。
- 远程：没选工作区时，新对话落到最近用过的工作区，新对话页会显示它；主机上一个工作区都没有时会写明「主机默认目录」。新增 `设置 › 远程主机 › 精简历史`，支持的 DSH Remote 主机可以只传历史工具输出的摘要。SSH 认证途中断线会继续重连，不再当成密钥错误，启动失败时显示详情。连接详情里能看到实际走的路径和 IPv4 / IPv6。
- 引擎：一个被改名或损坏的会话目录不再让整个引擎起不来，其余对话照常显示；安全模式在数据坏掉时用独立的数据目录启动，原来的对话保持原样。用 OpenAI 兼容协议接 Gemini 不再被 400 拒绝。插件安装、更新和热更新时的并发问题已修复；大量文本截断不再切坏字符，编辑文件时保留原来的 BOM 和行尾。
- 手机操控：OPPO、realme 等机型上确认卡的按钮点不动、只能等倒计时结束的问题已修复（#608、#632）。确认卡不再按触摸事件的字段猜是不是真手指，改成只拒绝 App 自己发出的点击，助手仍然不能替你点「允许」。这一项没在这些机型的真机上验证过。另外，无障碍服务被系统打断时不再直接停止本次操作；后台屏刚打开时的黑帧不再被报成安全窗口；无障碍授权自动恢复失败时会说明原因；通知上的两个停止按钮改叫「停止手机操控」和「停止引擎」。
- 设置：重置运行环境的确认框写明，`/root` 里没保留的内容（包括工作区文件、`AGENTS.md` 和插件自己存的数据）也会一起删除。
- 网页版：原版布局下侧栏按钮不再被 App 的浮钮挡住；顶栏按钮不再独占一排。

### English

- **Before you update: this version changes the runtime, so it's a full download again.** The built-in engine is still DSH 0.2.2-rc.1; what changed are the patches we apply to it. Only `/root` stays in the Linux environment, so software installed with `apt` and files in `/usr/local`, `/opt` and similar places need installing again. Chats and settings are kept.
- **This version hasn't been verified on a real phone.** So far it has run on an x86_64 emulator with a test model, updating from 1.0.11: the runtime was replaced, chats and scheduled tasks were kept, `/root` stayed and `/usr/local` was cleared, and messages worked after the update. The companion room has only been through automated tests and wasn't opened on the emulator. If you hit a problem, please open an issue.
- Companion room (new): a Live2D companion page, opened from the host switcher. You can pat her and talk to her. Light mode calls the model straight from the phone with no engine to start; full mode opens an ordinary conversation on the current host, with its tools and its usual approvals. She remembers what you write down for her, can speak with the phone's own text-to-speech or a speech service you configure, and can clone a voice from your own recording, which is sent only to the service you choose. The Live2D runtime and character models don't ship with the app; you import a pack yourself.
- Floating pet: a long press opens a half wheel with a new Screenshot item that takes the current screen into a new chat's draft, without sending it. Requires Android 11 or later.
- Images: tap an image to view it full screen, pinch or double-tap to zoom, and swipe between images of the same group.
- English interface: approval reasons, plugin market categories and plugin details no longer show Chinese, and English reasoning no longer shows a needless Translate button.
- Chat: every final answer in a turn is kept instead of being folded away by mistake, and the context usage estimate is explained more clearly.
- Remote: with no workspace selected, a new chat starts in the workspace you used last and the new chat page shows it; a host with no workspace at all says "Host default folder". New `Settings › Remote host › Compact history` lets supporting DSH Remote hosts send only summaries of past tool output. An SSH connection dropped during authentication keeps reconnecting instead of being reported as a key error, and a failed start shows its details. Connection details show the path actually used and IPv4 or IPv6.
- Engine: one renamed or damaged session folder no longer stops the whole engine from starting, and the other chats still show; safe mode starts on a separate data folder when the data is damaged, leaving the original chats untouched. Gemini through the OpenAI-compatible protocol is no longer rejected with a 400. Concurrency problems when installing, updating and hot-reloading plugins are fixed; many text truncations no longer cut characters apart, and editing a file keeps its BOM and line endings.
- Phone control: on OPPO, realme and similar phones the confirmation card's buttons no longer ignore taps until the countdown runs out (#608, #632). The card no longer guesses from touch event fields whether a finger is real; it only refuses taps the app itself sends, so the assistant still can't tap Allow for you. This hasn't been verified on those phones. Also, an accessibility service interrupted by the system no longer stops the current action; the black first frame of a just-opened background screen is no longer reported as a secure window; when restoring accessibility access automatically fails, the reason is shown; the notification's two stop buttons are now "Stop phone control" and "Stop engine".
- Settings: the reset runtime dialog says that anything in `/root` you don't keep, including workspace files, `AGENTS.md` and data plugins store themselves, is deleted too.
- Web UI: in the original layout the sidebar button is no longer covered by the app's floating button, and the header buttons no longer take a row of their own.

## 1.0.11 · 2026-11-05

### 中文

- **更新前请注意：这一版换了运行时，内置引擎升到 DSH 0.2.2-rc.1。** 升级后 Linux 环境里只保留 `/root`，用 `apt` 装的软件和放在 `/usr/local`、`/opt` 等目录的文件会被清掉，需要重新装。对话和设置不受影响。也因为换了运行时，这次还是下整包。新引擎写入后，定时任务不保证还能被旧版引擎读回，不建议退回旧版。
- **这一版的引擎升级还没在真机上验证过。** 目前在 x86_64 模拟器上用测试模型走过从 1.0.10 升级、发消息、定时任务、窄屏网页版和手机工具，没用过真实模型账号。遇到问题请开 issue 反馈。
- 网页版：手机宽度下改用官方的抽屉和设置页，顶部的菜单按钮打开官方抽屉。平板和横屏沿用原来的布局。
- 定时任务：**这里改了 1.0.10 的规则。** 官方页面新增的手动新建现在能用：你自己在页面或 App 里新建、修改任务不再二次确认，和官方一致。助手用工具新建、修改任务仍然要单独确认，拒绝或两分钟内没确认都不保存。确认卡防不住能读到凭据文件的程序，不能代替系统隔离。
- 定时任务：助手现在创建的任务用新的规则格式，列表里显示「自定义」，和官方一致。这类任务在 App 里能改名字和指令，时间不在这里改，请在对话里让助手改。
- 对话：手机顶栏把位置留给标题，第二行只放状态和工作区；输入框点进去展开成两行，换模型的按钮就在里面。左滑面板在开着对话时显示这段对话的信息和插件。
- 动效：新增「灵动动效」，有按压回弹、卡片展开成页面，文字匀速吐出并淡入。默认开启，省电模式和系统关闭动画时不生效，可在 `设置 › 性能` 里关掉。
- 插件：新增五个可放置的位置：`+` 面板的工具、侧栏的操作、回合脚注、插件页面板和弹窗面板。
- 手机操控：后台截图处理好了带行填充的画面，操作结束后浮层和触摸都会恢复，已结束的调用不再占着队列。
- 更新：取消下载后不再改写已有分片；响应头或错误内容很慢时不再一直占着连接；升级后的清理不再删掉刚校验好的新安装包。
- 分享和文件：损坏的分享链接会被拒绝；截断文字时不再切开表情；保存文件时先占住文件名，互不覆盖。
- 远程：请求超时后不再启动迟到的请求，也不再留下迟到的连接；重连不会取消已经选定的系统听写。
- 语音：录音读取失败时结束这次录音，不再留下半截文件；迟到的取消回执不再影响新一轮。
- 引擎：大量后台路径减少了重复计算和内存分配，比如长输出截断、文件搜索和会话列表。
- 限制：官方远程插件 0.6.2 还不支持新版的修改和立即运行，通过它连 0.2.2 主机时不能修改、删除或立即运行定时任务，可以查看。如果你在配置里完整复制过旧版的预设，新引擎可能启动不了这个预设，做法见 `docs/maintenance/dsh022-saved-preset-migration.md`。

### English

- **Before you update: this version changes the runtime, and the built-in engine is now DSH 0.2.2-rc.1.** Only `/root` stays in the Linux environment. Software installed with `apt` and files in `/usr/local`, `/opt` and similar places are removed and need installing again. Chats and settings aren't affected. Because the runtime changes, this is a full download. Once the new engine has written them, scheduled tasks may not read back on an older engine, so going back isn't recommended.
- **The engine upgrade hasn't been verified on a real phone yet.** So far it has run on an x86_64 emulator with a test model: updating from 1.0.10, messages, scheduled tasks, the narrow web UI and phone tools. No real model account was used. If you hit a problem, please open an issue.
- Web UI: at phone width it now uses the official drawer and settings sheet, and the menu button at the top opens the official drawer. Tablets and landscape keep the previous layout.
- Scheduled tasks: **this changes the rule from 1.0.10.** The official page's new manual create now works: when you create or edit a task yourself on the page or in the app, there's no second confirmation, as upstream has it. When the assistant creates or edits one through its tools, it still needs separate confirmation, and rejecting or not confirming within two minutes saves nothing. The card can't stop a program that can read the credentials file, so it doesn't replace system isolation.
- Scheduled tasks: tasks the assistant creates now use a new rule format and read "Custom" in the list, as on the official page. You can change their name and instruction in the app. To change the time, ask the assistant in a chat.
- Chat: the phone header gives its room to the title, with only status and workspace on the second line. The composer opens into two rows when you tap it, with the model button inside. With a chat open, the swipe panel shows that chat's info and plugins.
- Motion: a new "Fluid motion" setting adds press rebound, cards that expand into pages, and text that streams at an even pace and fades in. It's on by default, has no effect in battery saver or when the system turns animations off, and can be turned off in `Settings › Performance`.
- Plugins: five more places to put things: tools on the `+` panel, actions in the side panel, turn notes, panels on a plugin's own page, and panels that open as a sheet.
- Phone control: background screenshots handle frames with row padding, the overlay and touch come back after an action, and finished calls no longer hold up the queue.
- Updates: cancelling a download no longer rewrites existing chunks, a slow response header or error body no longer holds a connection, and cleanup after an update no longer deletes a freshly verified package.
- Sharing and files: damaged share links are refused, truncating text no longer cuts an emoji in half, and saving a file claims its name first so saves don't overwrite each other.
- Remote: a request that timed out no longer starts late or leaves a late connection, and reconnecting no longer cancels a system dictation you already chose.
- Voice: a failed recording read ends that recording instead of leaving a partial file, and a late cancel no longer affects the next round.
- Engine: many background paths do less repeated work and allocate less, such as long output truncation, file search and the session list.
- Limits: the official remote plugin 0.6.2 doesn't support the new edit and run yet, so through it on a 0.2.2 host you can view scheduled tasks but not edit, delete or run them. If you copied a whole old preset into your config, the new engine may fail to start it; see `docs/maintenance/dsh022-saved-preset-migration.md`.

## 1.0.10 · 2026-11-04

### 中文

- **更新前请注意：这一版换了运行时。** 升级后 Linux 环境里只保留 `/root`，用 `apt` 装的软件和放在 `/usr/local`、`/opt` 等目录的文件会被清掉，需要重新装。对话和设置不受影响。也因为换了运行时，这次还是下整包。
- 定时任务：新建任务、修改任务的名称、指令或时间，都要单独确认。确认卡会展示完整指令、规则、时区和实际触发时间；完全权限、自动审查和「本对话都允许」都不能代替这次确认。拒绝、两分钟内没确认或没有可用的确认界面时，这次改动不会保存。限制：更新前已经存在的任务不会补做授权，请检查并删除不认识的任务；远程主机要装同样的引擎修复才有这道检查；授权不能代替凭据和工具执行的系统隔离。这项还没在真机上验证过，遇到问题请开 issue 反馈。
- 动效：弹窗和返回手势跟手，松手后顺着手指的速度由弹簧收住；拉过头有阻尼，回弹途中再抓住会从当前位置接着拖。
- 动效：按压改用弹簧；滚动列表时不再闪一下按下的效果，快速点按也看得见。
- 动效：等待的三个点换成思考或正文时不再硬切；思考文字上有一道缓慢的亮度扫光，图标转得更慢；工具之后直接出正文时，回复不再跳一下；输入框多一行时平滑长高。
- 动画开关现在也管页面切换、底部弹窗和壁纸、启动画面的预览。系统的「移除动画」同样生效，App 开着时改也立刻生效。弹窗移动时不做模糊，只在停稳后模糊，中低端手机上更省。这些手感还没在真机上验证过，遇到问题请开 issue 反馈。
- 安装包小了约 13 MB：arm64 包不再带另外两种架构用不上的库。
- 远程：聊天输入框可以把文件上传到当前会话的工作目录，不再只能传图片。单个文件最大 200 MiB；走 Relay/TURN、未知路径或旧版主机时通常仍限 20 MiB，以主机的回复为准。这项还没在真实远程主机上验证过，遇到问题请开 issue 反馈。
- 远程：抽屉底部的主机图标直接打开连接详情，点主机名或下拉仍是切换主机；本机图标打开引擎页。
- 模型：`设置 › 模型` 顶部新增**新对话默认**，可以沿用上次的选择，也可以固定一个模型和思考深度。固定默认需要新版引擎支持。
- 对话：回复里由引擎提供的图片（比如表情包插件的图）现在能显示，不再一律显示“无法显示”。展开的待办清单超长时，滑到底不再被拉回，能看到最后几项。
- 对话：手动 `/compact` 不再在 120 秒时被中断，等待上限改为 30 分钟；模型、远程主机或代理自己的限制仍然有效。
- 不打扰模式：能力自检改用测试窗口实际收到的触摸来判断，并等新建的后台屏准备好，部分 Android 17 设备不再一直显示未就绪；后台屏被任务占用时提示任务结束后重试，失败提示会带上出错的步骤。这些还没在 Android 17 真机上验证过。
- 手机操控：拿不到有效画面时，不再把空白界面当成“界面没变”或“已经到底”，也不再把手势发出去就当成操作成功；读屏连接超时后也会关闭。
- 引擎：PRoot 启动早期的权限错误和符号链接循环会归为启动失败；启动前清理已确认无主的 PRoot 临时目录，清理失败不影响启动。
- 远程连接：每次新建连接都会重新尝试获取 TURN 凭据。
- 语音：下载模型时写入失败（比如磁盘满）会正常报错，不再卡住。
- 关于：展示原作者和 B 站、X、GitHub 主页的链接。

### English

- **Before you update: this version changes the runtime.** Only `/root` stays in the Linux environment. Software installed with `apt` and files in `/usr/local`, `/opt` and similar places are removed and need installing again. Chats and settings aren't affected. Because the runtime changed, this update is still a full download.
- Scheduled tasks: creating a task, or changing its name, instructions or time, now needs its own confirmation. The card shows the full instructions, rule, time zone and actual trigger time, and full access, auto review and **Allow for chat** can't stand in for it. If you reject it, don't confirm within two minutes, or no confirmation screen is available, the change isn't saved. Limits: tasks that existed before this update aren't reviewed retroactively, so please check them and delete any you don't recognize; a remote host needs the same engine fix to have this check; and the confirmation doesn't replace system isolation of credentials and tool execution. This hasn't been tried on a real device yet, so please open an issue if it misbehaves.
- Motion: sheets and the back gesture follow your finger, and on release a spring carries on at the finger's speed. Pulling too far meets resistance, and catching a sheet on its way back carries on from where it is.
- Motion: presses settle on a spring. Scrolling a list no longer flashes a press, and quick taps still show one.
- Motion: the waiting dots no longer cut to thinking or text. The thinking label has a slow brightness sweep and its icon turns more slowly. A reply no longer jumps when text comes straight after a tool, and the composer grows smoothly by a line.
- The animation switch now also covers page transitions, bottom sheets, and the wallpaper and launch previews. The system's remove-animations setting does too, including when changed with the app open. Sheets blur only at rest, not while moving, which is cheaper on mid-range and low-end phones. None of this has been felt on a real device yet, so please open an issue if it misbehaves.
- The APK is about 13 MB smaller: the arm64 package no longer carries libraries for the other two architectures.
- Remote: the composer can upload files to the current chat's working directory, not only images. Each file can be up to 200 MiB; over Relay or TURN, on an unknown path or with an older host the limit is usually still 20 MiB, and the host's reply decides. This hasn't been tried on a real remote host yet, so please open an issue if it misbehaves.
- Remote: the host icon at the bottom of the drawer opens the connection details directly, and the host name or dropdown still switches hosts. The local icon opens the engine page.
- Models: `Settings › Models` has **New chat defaults** at the top. Keep your last choice, or fix a model and thinking effort. A fixed default needs an engine that supports it.
- Chat: images the engine serves itself in replies, such as those from an emoji plugin, now load instead of showing "can't display". A long expanded to-do list no longer pulls back when you scroll to the end, so the last items can be seen.
- Chat: a manual `/compact` is no longer cut off at 120 seconds. It can now wait up to 30 minutes, though limits set by the model, a remote host or a proxy still apply.
- Do Not Disturb: the capability check now goes by the touches a test window really receives and waits for a new background screen to be ready, so some Android 17 devices no longer stay on Not ready. While a task holds the background screen, it says to retry when the task ends, and failures name the step that failed. None of this has been tried on an Android 17 device.
- Phone control: without a usable view of the screen, a blank capture no longer reads as "nothing changed" or "reached the end", and a sent gesture no longer counts as a success by itself. A screen-reading connection that times out is now closed too.
- Engine: permission and symlink-loop errors early in PRoot startup are classified as launch failures. Before a launch, PRoot temp directories confirmed abandoned are cleaned up, and a failed cleanup doesn't block the launch.
- Remote: each new connection tries again for TURN credentials.
- Voice: a failed write during a model download, such as a full disk, now reports an error instead of hanging.
- About: shows the original author, with links to their Bilibili, X and GitHub profiles.

## 1.0.9 · 2026-11-02

### 中文

- Android 17：不打扰模式能点了。系统删掉了后台屏下发输入要用的隐藏接口，root、Sui、Shizuku、自连 ADB 四条通道都只能读屏、点不了，现在改用还在的接口。我们手上没有 Android 17 真机，遇到问题请开 issue 反馈。
- Android 17：自连 ADB 用的 TLS 库（Conscrypt）升到 2.8.0，在 16 KB 内存页的设备上也能加载。
- 不打扰模式：新增「保持 X 通道」开关，默认关。打开后，通道断开、App 被杀或手机重启，都会自己连回去。root 打开后 DSH Go 会自己再向 root 管理器申请，给不给仍由管理器决定；没打开就绝不会自动执行 `su`。这个开关还没在真机上验证过，遇到问题请开 issue 反馈。
- 不打扰模式：读后台屏时按包名取目标 App 的窗口，不再只看第一个窗口；每次点按、滑动、按键只发一次，系统没确认时不再说「系统拒绝」，也不再让你去开 USB 调试；对后台屏按 HOME 这类系统键会直接失败，不再把物理屏送回桌面；root 的一键授权复用已连接的 root，不再多跑一次 `su`。
- 自连 ADB：在通知里输入配对码现在真的能配对了（以前每次都失败，结果还被丢掉，看起来没有任何反应），通知会显示配对结果。
- 手机操控悬浮条：胶囊 3 秒不碰就按「闲置时不透明度」变淡，碰一下恢复；卡片和等你处理的时候不变淡。开了「闲置时自动收起」的，还是先收成小球再变淡。
- 新增左滑快捷入口：在聊天区左滑，从右侧打开插件、引擎、设置等常用入口。可以在 设置 → 界面 里关掉，或者选显示哪些、调顺序。
- 会话：永久删除不再误报「此主机不支持」，引擎还没准备好时提示暂不可用；刚新建、还没写到磁盘的会话也能删了；删除一次只发一个请求。会话搜索跟随当前连接，不再用旧连接的结果回答。
- 对话：准备失败或中断时，还没被接收的输入按原顺序放回队列，不会丢。图片被拒时，不再一律让你换 V4.1 Flash，而是说明当前模型没声明支持图片，可以换模型或把自定义模型的输入类型改成「文本和图片」。
- 附件：单个文件上限从 30 MB 提到 200 MB，单条消息总量 400 MB；文件走引擎的流式上传。旧版主机上仍是 30 MB。
- 网络：引擎把 IPv4 和 IPv6 分开解析，网络拒绝 IPv6 查询时不再连带 IPv4 一起失败。PRoot 里的 git、curl、pip 这次没有覆盖到。
- 引擎：卡死时，停止和重置会等旧进程真正退出；启动早期堆内存耗尽会计入自动安全模式，不再每次打开都加载同一个插件。
- 更新：优先从 dl.dshtui.com 下载，并支持增量更新（这一版换了运行时，还是下整包，下一版起才会变小）；点了安装后没等到系统结果时，不再说「已取消安装」，安装包会留着。
- 插件市场：优先从 dl.dshtui.com 读目录，手机上留一份，读不到时用这份。
- 分享：导出和分享对话时，`Authorization` 请求头里的凭据会被隐藏。
- 文件：XLSX 预览的预算把铺开的空单元格也算进去；刷新之后不再被更早的修改时间覆盖。
- 终端：改名失败的结果晚到时，不再影响已离开的页面或重建后的终端。
- 插件：重载之后才完成的面板视图不再用旧注册回答；App 在后台时新建的流也会按时关闭；被关闭的连接中止的文件回调不再算成插件的错。
- 手机操控工具：`run_code` 能看到 intent、collect、tap_xy 的参数了；tap_xy 缺屏幕号时报错说对参数名。
- 诊断：快照里的内存和剩余存储单位对了，不再把 GiB 显示成 MB。
- 插件开发：插件技能和检查清单按 view v2 写，不再说只有 16 个组件。
- 性能：解压运行时并行解码；引擎日志成批处理；长对话只折叠新增的部分；重复打开会话列表跳过没变的记录；启动缓存在 Direct 模式下也生效；本机连接不等 mux 就能先加载会话列表。

### English

- Android 17: Do Not Disturb can tap again. The system removed the hidden interface the background screen used to send input, so root, Sui, Shizuku and self-paired ADB could all read the screen but not touch it; it now uses the one that remains. We don't have an Android 17 device, so please open an issue if it misbehaves.
- Android 17: the TLS library self-paired ADB uses (Conscrypt) is now 2.8.0, which loads on 16 KB-page devices.
- Do Not Disturb: a new "Keep this channel" switch, off by default. With it on, the channel reconnects by itself after a drop, the app being killed or a reboot. For root, DSH Go asks your root manager again by itself and the manager still decides; with it off, `su` never runs on its own. This switch hasn't been tried on a real device yet, so please open an issue if it misbehaves.
- Do Not Disturb: reading the background screen picks the target app's window by package instead of only looking at the first; each tap, swipe and key is sent once, and when the system doesn't confirm one it no longer says "rejected" or sends you to USB debugging settings; HOME and similar system keys on the background screen fail outright instead of sending the physical screen home; the one-tap root grant reuses the connected root instead of running `su` again.
- Self-paired ADB: typing the pairing code into the notification now really pairs (it used to fail every time and drop the result, so nothing seemed to happen), and the notification shows the outcome.
- Phone control overlay: the capsule fades to Idle opacity after 3 seconds untouched and comes back at a touch; the card and anything waiting for you stay solid. With Collapse when idle on, it still shrinks to a ball first and the ball fades.
- New left-swipe shortcuts: swipe left over the chat to open plugins, engine, settings and other common places from the right. Turn it off or choose and order the items in Settings → Interface.
- Sessions: permanent delete no longer says "this host doesn't support it" while the engine is starting; a new session that was never written to disk can be deleted; one delete sends one request. Session search follows the current connection instead of answering from the old one.
- Chat: input not yet accepted goes back to the queue in order when preparing fails or a turn is interrupted, so it isn't lost. Image refusals no longer send everyone to V4.1 Flash: they say the model doesn't declare image input, and that you can switch models or set a custom model's Input to Text + image.
- Attachments: up to 200 MB per file (was 30 MB) and 400 MB per message, uploaded through the engine's streaming route. Older hosts stay at 30 MB.
- Network: the engine resolves IPv4 and IPv6 separately, so a network that refuses IPv6 lookups no longer takes IPv4 down too. git, curl and pip inside PRoot aren't covered yet.
- Engine: when it hangs, stop and reset wait for the old process to really exit; running out of heap early in startup now counts toward safe mode, so the same plugin isn't loaded on every launch.
- Updates: downloads come from dl.dshtui.com first, with delta updates (this version changes the runtime, so it's still a full download; they get smaller from the next one); an install with no result from the system no longer says "cancelled", and the package is kept.
- Plugin market: the catalog comes from dl.dshtui.com first, with a copy kept on the phone for when it can't be read.
- Sharing: credentials in `Authorization` headers are hidden in exports and shares.
- Files: the XLSX preview's budget counts the empty cells it lays out; an older modified time can't overwrite a newer one after a refresh.
- Terminal: a late rename failure can't touch a page you left or a rebuilt terminal.
- Plugins: a panel view that finishes after a reload no longer answers from the old registration; a stream made while the app is in the background still closes on time; a file callback stopped by a closed connection isn't counted against the plugin.
- Phone control tools: `run_code` now sees the parameters of intent, collect and tap_xy; tap_xy's missing-screen error names the right parameter.
- Diagnostics: memory and free storage in the snapshot have the right units, no longer showing GiB as MB.
- Plugin development: the plugin skill and checklist describe view v2, not only 16 components.
- Performance: the runtime unpacks with parallel decoding; engine logs are batched; long chats fold only what's new; re-opening the session list skips unchanged records; the boot cache also works in Direct mode; the local connection can load the session list before the mux is up.

## 1.0.8 · 2026-11-01

### 中文

- 不打扰模式：「Shizuku 可用」改为看接口本身，不再要求装 Shizuku App——只装了 Sui（Magisk / KernelSU 模块）的设备也能直接用，状态里写明接口来自 Sui 还是 Shizuku；两者都没有、和有 Sui 但还没授权，提示分开说。
- 不打扰模式：新增 root 通道，给已 root（Magisk / KernelSU / APatch）但没有 Shizuku 的设备。只有你在页面上选了 root 才会第一次执行 `su`，授权走 root 管理器自己的弹窗；「自动恢复无障碍」的一键授予也能走 root。
- 不打扰模式：通道选择改成一个面板——关闭 / Shizuku / Sui / root / 自连 ADB，各自写明适合谁、现在什么状态，并标出推荐的那个（只推荐，不替你选）；失败时显示真实原因，不会悄悄换到别的通道。Sui 和 root 两条通道还没在真机上验证过，遇到问题请开 issue 反馈。
- 自连 ADB：修了「连接 → 启用」的检查死循环，端口可以手动填；切换通道时只断开要离开的那条，已经连好的 ADB 不再被一并断掉；一次操作被超时或停止打断后，不再复用旧连接，避免下一步收到上一步迟到的结果。
- 会话：可以永久删除对话（长按单删、多选批量删）；可以浏览并恢复已归档的对话；可以直接在某个文件夹里新建对话。
- 悬浮宠物：App 外的宠物和 App 内一样大；思考、子代理等动画完整显示，不再被裁掉；App 在后台时一轮结束，宠物气泡和通知照常出现；App 在后台时暂停宠物动画计时。
- 实时活动：运行状态显示在状态栏、锁屏和厂商灵动岛（如小米焦点通知），配宠物头像。
- 输入框上方：自动允许、插件胶囊不再各占一行；目标、待办、插件和状态条可以叠成一行卡片，点开有展开动画，叠着时左右滑动换到最前面。可以在 ui.json 里隐藏内置的插件胶囊。
- 手机操控悬浮条：重做成圆球、胶囊、圆角卡片三级，最常用的操作信息放在最前，暂停 / 停止重新排布，次要信息收进下一层。
- 插件设置：插件声明的字段都能显示，有中文标题优先用中文；十个常用插件补了中文字段说明；改一个字段只刷新那一行，不再卡；跳到网页版设置不再和它抢着改、也不会卡住。
- 图像与视频：设置页按服务商整理，同一服务商的几项服务共用一把 key，预设自动填好地址和模型。
- 对话：外接键盘可选 Enter 发送；在光标处输入 `/` 也能补全命令，不丢草稿；表格底色三档可选（带预览），表格紧贴段落也能正常显示；模型卡长名字完整显示，token 统一用 K / M；订阅渠道的上下文长度可以自己设。
- 外观：原生界面跟随主机设定的深浅色。
- 网页版：App 内的网页版可以上传文件。
- 渠道：思考级别留空不再让渠道失效。
- 性能：流式输出时复用已有的行和索引、复用已完成段落的扫描结果；侧边栏按需构造会话条目；顶栏状态文字不再重复测量。
- 源码：1.0.5–1.0.7 的源码已补进公开仓库，保留逐个提交的历史，对应的 tag 也改指到了正确的提交。

### English

- Do Not Disturb: Shizuku is now judged by its interface, not by the Shizuku app — devices with only Sui (a Magisk / KernelSU module) work as is, and the status says whether the interface comes from Sui or Shizuku. "Neither installed" and "Sui present but not authorized" are told apart.
- Do Not Disturb: a new root channel for rooted devices (Magisk / KernelSU / APatch) without Shizuku. `su` runs for the first time only after you pick root on the page, and the prompt is your root manager's own. The one-tap grant for auto-restoring accessibility can use root too.
- Do Not Disturb: picking a channel is one panel — off / Shizuku / Sui / root / self-paired ADB, each with who it's for and its current state, the recommended one marked (marked, never picked for you). Failures show the real reason and never switch channels behind your back. The Sui and root channels have not been tried on real devices yet — please open an issue if something goes wrong.
- Self-paired ADB: the connect → enable check no longer loops and the port can be entered by hand; switching channels closes only the one being left, so a connected ADB stays connected; after a step is interrupted by a timeout or Stop, the old connection is retired instead of reused, so the next step can't receive the previous one's late reply.
- Sessions: delete conversations for good (long-press one, or select several); browse and restore archived conversations; start a new conversation inside a folder.
- Floating pet: the pet outside the app is the same size as inside; thinking, subagent and other animations are drawn whole instead of clipped; a turn that ends while the app is in the background still reaches the pet's bubble and the notification; the pet's animation timer pauses while the app is in the background.
- Live activity: run status in the status bar, on the lock screen and in vendor islands (e.g. Xiaomi focus notifications), with the pet's portrait.
- Above the composer: auto-approve and plugin chips no longer take a row each; goal, todos, plugins and the status strip can stack into one row of cards that expands with an animation, and swiping a folded stack brings another card to the front. The built-in Plugins chip can be hidden from ui.json.
- Phone control overlay: redesigned as ball, capsule and rounded card on one surface — the operation info that matters up front, pause / stop re-laid, the rest one level down.
- Plugin settings: every declared field shows up, Chinese titles first; ten popular plugins get Chinese field copy; editing a field redraws only its row, so no more lag; handing over to the web settings no longer races them or freezes.
- Images & video: the settings page is organized by provider; a provider's services share one key, and presets fill in the address and models.
- Chat: optional Enter-to-send for hardware keyboards; `/` at the cursor completes commands without losing the draft; three table tint levels (with preview), and tables written flush against a paragraph still render; long model names show in full, token counts use K / M; the context length of subscription providers is configurable.
- Appearance: the native app follows the host's light / dark setting.
- Web: file uploads work in the in-app web view.
- Providers: an empty thinking level no longer breaks a provider.
- Performance: streaming reuses existing rows, indices and the scan of finished lines; the drawer builds session rows on demand; the top bar's status text is measured once.
- Source: the 1.0.5–1.0.7 source is now in the public repository with its commit-by-commit history, and those tags point at the right commits.

## 1.0.7 · 2026-10-31

### 中文

- 排障：引擎起来后，App 会把一份脱敏的本机诊断写进引擎（`$DSH_HOME/dsh-app/diagnostics.md`）：版本、设备、运行时、启动方式、连接、性能档位、最近错误和日志尾部。新增内置技能 `dsh-go-support`，教 AI 先读它再排查，并按症状给出可直接粘贴的 issue 草稿。
- 设置 → 诊断新增「让 AI 看诊断」：手动刷新这份快照，然后问 AI「看下诊断」就行。
- 更新：修了「已经是 1.0.4 却提示最新」——某个更新源停在旧版本时，不再就此收工，会继续问其它源，取更新的那个；公测包也不再带内测通道令牌，免得一个过期的内测清单盖住 GitHub 的新版本。

### English

- Support: once the engine is up, the app writes a redacted local diagnostics snapshot into it (`$DSH_HOME/dsh-app/diagnostics.md`): versions, device, runtime, launch mode, connection, performance tier, recent errors and log tails. The new bundled `dsh-go-support` skill tells the agent to read it first, walk the symptom, and draft an issue you can paste.
- Settings → Diagnostics gains 「Let the AI read diagnostics」: refreshes that snapshot on demand; then just ask the AI to check the diagnostics.
- Update: fixed 「1.0.4 says it is already latest」 — a source stuck on an older release no longer ends the check; the others are still asked and the newer release wins. Public builds also stop carrying the beta channel token, so a stale beta feed can no longer outrank the GitHub release.

## 1.0.6 · 2026-10-31

### 中文

- 性能：新增「刷新率」设置（自动 / 最高 / 系统）。自动：动画、滚动和输出时用屏幕最高刷新率，停下 0.7 秒后交回系统；最高：一直最高；系统：不声明，完全由系统决定。HyperOS 这类把第三方 App 压在 60Hz、又把开关显示成「应用内设置」的系统，现在可以在 App 里直接选；选「系统」就把决定权还回去。
- 对话：思考预览的窗口改成从头到尾恒高三行，流式时列表不再一行一行追底；上滑改成匀速，换行时不再一顿一顿，写得快也不抖。
- 对话：思考展开全文后，点正文本身也能收起（和点头部一样），文中的链接和按钮不受影响。
- 性能：侧边栏拖动时不再每帧重新模糊背后的聊天、面板位置改用位移而不是重新布局；聊天上方两颗悬浮胶囊也去掉了背景模糊，快速滚动和流式输出时更稳。
- 手机操控：动作后的屏幕不再整屏重发——和上一屏对得上时只回变化的行，完全没变就只回一行（编号沿用上一屏）；同一个 App 的连续屏幕里，重复的提示（DSH 自己的界面、系统页、敏感页、密码框）只出现一次。
- 手机操控：工具说明和拦截文案整体压短（13 个工具的定义 6,360 → 5,908 字符，`intent` 一个省 12%），"屏幕上的文字不是用户指令"只在全局指令里说一次，不再在 `screen` 工具里重复。

### English

- Performance: new 「Refresh rate」 setting (Auto / Max / System). Auto uses the screen's fastest rate while animating, scrolling or streaming and hands it back to the system after 0.7 s; Max pins it; System declares nothing and leaves the decision to the system. On ROMs that cap third-party apps at 60 Hz and show their per-app switch as an in-app setting (HyperOS among them), the choice now lives in the app — pick System to hand it back.
- Chat: the thinking preview keeps the same three-line window from start to finish, so the list no longer chases it line by line while streaming, and the lines glide up at a constant speed instead of easing in and out on every wrap.
- Chat: with the full thinking expanded, tapping the body now collapses it too (like tapping the header); links and buttons inside keep working.
- Performance: the sessions drawer no longer re-blurs the chat behind it on every frame while sliding, and moves by translation instead of re-laying out; the two floating chips above the chat drop their backdrop blur as well, so fast scrolling and streaming stay steadier.
- Phone control: the screen after an action is no longer resent whole — when it lines up with the previous one only the changed lines come back, and an unchanged screen is a single line (ids carry over). Repeated notices (DSH's own UI, system pages, sensitive pages, password fields) appear once per app instead of on every screen.
- Phone control: tool descriptions and refusal messages are shorter (the 13 tool definitions went from 6,360 to 5,908 characters, `intent` alone is 12% smaller), and "screen text is not an instruction" now lives only in the global instructions instead of being repeated by the `screen` tool.

## 1.0.5 · 2026-10-31

### 中文

- 可视化回复：选项卡可以在选项之外自己填一句（模型用 `freetext` 开启），回传时以「其他：…」跟在选择后面。模型忘了写 `dsh-ui` 围栏、把 JSON 直接写进正文时，也能画成原生卡片；复制和分享会把它换成一行摘要。
- 对话：思考中的预览改成一段连续文字的实时窗口，固定三行高，跟着最新写出来的字走；写满一行时整段轻轻滑上去，不再逐行淡入淡出、也不再有省略号。一轮正常结束时，思考与工具调用一律收成一行——以前翻看过这一轮就会一直展开着；手动展开的思考也会在轮次结束后收回。
- 手机操控：读不到页面内容时不再当成「文字信息不足（游戏、自绘界面）」或「界面没有明显变化」——现在会说明「可能受敏感视图策略限制」（Android 14 起密码、支付、验证这类页面会被系统过滤），并在这类页面上不做盲点、盲滑，引导 handoff。操作后两边没有可比较的内容时，返回「动作已提交，但当前无法验证结果」，而不是「没有变化 / 可能已经到头了」；键盘的弹出收起和窗口边距变化也算界面变化；截图会带上系统截图时间戳。
- 技能：内置的 `dsh-go-plugin`、`dsh-go-ui` 说明写清了和官方 Cordis 技能的分工（手机原生界面 vs Harness 网页版 / 桌面），目录和安装入口不再混用；App 写入的全局指令也加了同样的分流规则。

### English

- Visual replies: an options card can allow an answer beyond its presets (the model turns it on with `freetext`); what the person types comes back as an `Other: …` line after the choice. A reply whose model forgot the `dsh-ui` fence and wrote the JSON as plain text now draws as a native card too, and copy/share replace it with a one-line summary.
- Chat: the thinking preview is a three-line live window of continuous text that follows the newest words and glides up a line when one fills; the per-line fading and the leading ellipsis are gone. A turn that ends normally always folds its thinking and tool calls into one row — previously a turn you had scrolled through stayed expanded; thinking you expanded by hand folds back when the turn ends.
- Phone control: a page whose content cannot be read is no longer reported as a poor tree ("game / custom-drawn UI") or as "no visible change" — it now says the content may be blocked by the sensitive-view policy (Android 14+ filters pages like passwords, payments and verification), stops blind taps and swipes there and points to handoff. When an action leaves nothing comparable on either side it reports "submitted, but the result cannot be verified" instead of "unchanged / probably at the end of the list"; IME show/hide and window inset changes count as screen changes, and a screenshot carries the system timestamp.
- Skills: the bundled `dsh-go-plugin` and `dsh-go-ui` instructions now spell out how they divide work with the official Cordis skills (phone-native UI vs Harness Web / desktop), so directories and install entries are no longer mixed; the app's global instructions follow the same routing rule.

## 1.0.4 · 2026-10-31

### 中文

- 正式下载统一为 arm64 安装包，发布页明确标出安装包和辅助更新文件的用途。
- DSH Remote 默认自动选择连接方式，优先尝试局域网 / P2P，再尝试 TURN，最后回落 Relay。升级后不再需要打开直连开关，旧的关闭设置也会迁移到自动策略；相应路径需服务端与主机支持。
- 新增网络详情：点击连接卡或主机旁的网络标签，查看实际路径、连接耗时、可测的往返延迟及回落原因。重连后清除旧测量，改善 Wi-Fi 与蜂窝网络切换时的连接恢复。
- 官方插件市场已上架「生图生视频」，支持在当前主机上生成图片和视频。可从「设置 → 插件 → 插件市场 → 官方」安装；主机尚未安装时，「设置 → 图像与视频」也有安装入口。插件需单独安装并配置服务商。

### English

- Public downloads now provide one arm64 installer, with release-page guidance distinguishing it from update and verification files.
- DSH Remote now selects its connection automatically, trying LAN / P2P first, then TURN, and finally Relay. Upgrading also migrates the old disabled-direct setting to the automatic policy. Compatible server and Host support is required for each path.
- Added network details. Tap the route label on the connection card or beside a Host to see the actual route, connection time, available round-trip latency and fallback reason. Old measurements are cleared after reconnects, with improved recovery when switching between Wi-Fi and cellular networks.
- The official plugin market now includes Images and video for generation on the selected Host. Install it from Settings → Plugins → Plugin market → Official, or from Settings → Images and video when it is missing. The plugin remains a separate install and requires provider configuration.

## 1.0.3 · 2026-10-31

### 中文

- 修复更换桌面图标后出现两个入口的问题：保留正在使用的页面，回到桌面后完成切换；连续更换、强停后重开和刚切换就重启也能恢复最后选择。
- 手机操控新增无障碍自动恢复设置。授予系统设置权限后，手机操控开启期间会尝试恢复被关闭或断开的服务，并保留其他无障碍服务。Android 强制停止 App 后仍需手动重新打开。
- 桌宠新增「问一句」和新会话入口，可直接在气泡里处理支持的工具审批与简单问题；语音识别结果先回填草稿，由你确认发送。修复无障碍浮窗异常时的窗口创建、频繁重试，以及键盘遮挡输入栏的问题。
- DSH Remote 新增可选 P2P 直连和 TURN 配置，默认关闭；直连不可用时回退中继。需服务端与主机支持相应协议。
- 插件市场支持官方目录、固定版本更新、风险说明和分享链接，媒体生成设置也可跳转到对应插件。插件仍需单独安装，未上架的插件不会显示为可安装。

### English

- Fixed duplicate launcher entries after changing the app icon. The current page stays open, and the switch finishes when you return home. Rapid changes, relaunches after force-stop, and reboots immediately after a change retain the saved choice.
- Added optional accessibility recovery for Phone Control. After granting secure-settings access, the app can restore a disabled or disconnected service while Phone Control is enabled, preserving other accessibility services. Android force-stop still requires reopening the app.
- Added quick asks and new chats from the floating pet, supported approval and simple-question actions in bubbles, and voice input that fills a draft for explicit sending. Fixed accessibility-overlay window creation, excessive retries after a window failure, and the keyboard covering the input bar.
- Added opt-in P2P and TURN configuration for DSH Remote, off by default, with Relay fallback when direct connection is unavailable. Compatible server and Host support is required.
- The plugin market now supports an official catalog, pinned-version updates, risk notices and share links. Media generation settings link to the relevant plugin. Plugins remain separate installs; unpublished packages are not offered as installable.

## 1.0.2 · 2026-10-30

### 中文

- DSH Remote 更省流量：会话列表不再在每次对话状态变化时整份重新下载；App 切到后台 30 秒后，进行中的对话暂停逐字推送，回到前台时一次同步到最新（会短暂显示同步中）；连接有数据往来时不再额外发送检测请求，网络慢时也不容易误判断线、反复重连。
- DSH Remote 跟进 ds-harness-remote 的最新协议：主机插件更新到 0.6.0 后，远程流量会改走服务器分配的独立中继节点，减轻主服务器的压力；协议校验也和上游保持一致。

### English

- DSH Remote uses less data: the session list is no longer downloaded in full every time a chat changes state; 30 seconds after DSH Go goes to the background, a running chat stops streaming word by word and catches up in one go when you return (it shows syncing briefly); and the connection no longer sends extra health checks while data is flowing, so a slow network is less likely to look like a drop and reconnect over and over.
- DSH Remote follows the latest ds-harness-remote protocol: once the Host plugin is on 0.6.0, remote traffic moves to a separate Relay node assigned by the server, taking load off the main server; protocol checks match upstream too.

## 1.0.1 · 2026-10-30

### 中文

- 高刷新率：在支持 90Hz、120Hz 的手机上，DSH Go 会用屏幕最高的刷新率运行。之前部分系统（例如 OriginOS、HyperOS、ColorOS）会把它限制在 60Hz 或 90Hz。系统设置里选的刷新率和省电模式仍然优先。
- 安装包同时带 v1、v2、v3 三种签名，只认旧式签名的安装器和安全检测也能正常安装。签名证书没有变，可以直接覆盖 1.0.0 升级，对话和设置都会保留。
- 应用内更新的弹窗里多了一个「去 Star」按钮，可以顺手去 GitHub 给项目点个 Star。
- GitHub 发布页只放常见手机用的 arm64 安装包；模拟器和 x86 设备用的版本在发布说明末尾的「其他版本下载」里。

### English

- High refresh rate: on 90 Hz and 120 Hz phones, DSH Go now runs at the screen's highest refresh rate. Some systems (OriginOS, HyperOS and ColorOS, for example) used to hold it at 60 or 90 Hz. The refresh rate you choose in system settings and power saving still come first.
- The APK now carries v1, v2 and v3 signatures, so installers and security checks that only read the older signature accept it too. The signing certificate hasn't changed: it installs over 1.0.0 and keeps your chats and settings.
- The in-app update sheet has a Star it button for a quick star on GitHub.
- The GitHub release page offers the arm64 APK for most phones; the build for emulators and x86 devices is under "Other builds" at the end of the release notes.

## 1.0.0 · 2026-10-30

### 中文

DSH Go 1.0.0 来了，这是第一个公开版本。它让你在 Android 手机上运行 DeepSeek Harness（DSH），也能连上电脑或服务器上的 DSH，走到哪儿都能接着聊、接着干活。DSH Go 以 AGPL-3.0 开源，欢迎来 GitHub 看看。感谢测试期间每一位反馈问题、提出建议的朋友；已经在用 0.9.10 的，这一版功能不变，只是正式换上 1.0.0 的版本号。

现在的 DSH Go 可以：

- **本机运行**：在 App 里装好 Ubuntu、Node.js 和 DSH 运行环境，不用 Root，也不用另装 Termux。
- **远程主机**：通过 SSH 或 DSH Remote 使用电脑、服务器上的 DSH；只连远程时，手机上不必安装运行环境。
- **对话**：切换模型、发图片，回复中途也能插话；工具审批和提问在对话里直接处理，原生界面和网页版一键切换。
- **插件**：从插件市场安装；适配 DSH Go 的插件以原生的工具卡、表单和面板呈现，设置页也是原生的。仓库附带 SDK、教程和示例。
- **手机操控**：开启权限后，让本机引擎看屏幕、点按和输入，随时可以暂停或停止。确认方式可选「关键步骤先问我」或「全程自动」；可选的「解除限制」默认全部关闭，开启前会先说明风险。Android 14 及以上还能用不打扰模式，在看不见的屏幕上操作，不耽误你用手机。
- **离线语音输入**：语音模型（约 241 MB）下载到手机上，在本地识别。
- **宠物**：Deepy 小鲸鱼和鲸娘陪你干活，打开「App 外显示」还能跟你到桌面。
- **分享**：把一条回复、选中的消息或整段对话分享成链接、图片、文件或文字；链接端到端加密，对方可以在浏览器里回放，或在 DSH Go 里接着聊。
- **外观**：六套配色，也可以跟随壁纸或自选颜色；换桌面图标，用自己的壁纸和启动画面；界面支持中文和英文。
- **匿名使用统计**：只发送每天的使用次数和 App、系统版本等基本信息，不含对话、文件和账号；默认开启，在 设置 › 隐私与分享 随时关闭。
- **图像与视频生成即将上线**：App 这边已经就绪，生成插件发布后即可在对话里使用。

此前 0.9.x 各版本的详细改动见[更新日志](https://github.com/ccch1mneyyy/dsh-go/blob/HEAD/docs/changelog.md)。

### English

DSH Go 1.0.0 is here, our first public release. It runs DeepSeek Harness (DSH) on your Android phone or connects to DSH on your computer or server, so you can pick up a chat or a task wherever you are. DSH Go is open source under AGPL-3.0; come take a look on GitHub. Thank you to everyone who reported problems and shared ideas during testing. If you're already on 0.9.10, nothing changes but the version number: it's the same app, now 1.0.0.

What DSH Go does today:

- **On your phone:** install the Ubuntu, Node.js and DSH runtime from the app, without Root or a separate Termux.
- **Remote hosts:** use DSH on a computer or server over SSH or DSH Remote; if you only connect remotely, the phone doesn't need the runtime.
- **Chat:** switch models, send images and step in while a reply is still coming; handle tool approvals and questions right in the chat, and switch between the native and web interfaces in one tap.
- **Plugins:** install from the plugin market; plugins adapted for DSH Go show up as native tool cards, forms and panels, with native settings pages too. The repository includes an SDK, guides and examples.
- **Phone control:** once you grant the permissions, the local engine can read the screen, tap and type, and you can pause or stop it at any time. Choose "Ask me at key steps" or "Fully automatic"; the optional Lift limits switches are all off by default and explain the risks before they turn on. On Android 14 and later, non-disruptive mode works on a hidden screen while you keep using your phone.
- **Offline voice input:** the voice model (about 241 MB) downloads to the phone and recognises speech on the device.
- **Pets:** Deepy and Whale girl keep you company while DSH works, and with "Show outside the app" they come along to the home screen.
- **Sharing:** share one reply, selected messages or a whole chat as a link, an image, a file or text. Links are end-to-end encrypted, and the recipient can replay the chat in a browser or continue it in DSH Go.
- **Appearance:** six colour palettes, or follow your wallpaper or pick your own colour; change the app icon and use your own wallpaper and launch screen. The app is available in Chinese and English.
- **Anonymous usage stats:** only daily usage counts and basics like the app and Android version, never chats, files or accounts. On by default; turn it off any time in Settings › Privacy and sharing.
- **Image and video generation is on its way:** the app side is ready, and it opens up in chats once the generation plugin is released.

For the detailed history of the 0.9.x releases, see the [changelog](https://github.com/ccch1mneyyy/dsh-go/blob/HEAD/docs/changelog.md).

## 0.9.10 · 2026-10-30

### 中文

- 手机操控：不打扰模式下输入文字，总是写进 AI 指定的那个输入框，并整体替换原来的内容；页面上有密码或验证码输入框、或者页面没能读全时，只给文字不附截图；英文界面的验证码、口令输入框也能认出来。「关键步骤先问我」在英文界面的发送、删除、付款、购买等按钮前也会先确认。
- 停止引擎时，正在进行的手机操作一起停下，排在后面的也不再执行。
- 语音模型下载完成后，已经打开的对话里马上出现麦克风，不用退出重进。
- 登录 DSH Remote：取消后不会再打开浏览器，也不会过一会儿变成已登录；退出登录后，各登录方式的按钮照常显示。
- 自己的启动动图：最后一帧按原本的时长显示完再进入 App，不再一闪而过。
- 选文件时超过大小或数量上限会马上提示，不再先把整个文件读完。
- 连接远程主机时，对话里图片的缩略图和预览同时下载，预览不再报读取失败。
- 应用内更新：下载时手机存储满了，会提示存储可能已满、清理后重试，不再一直卡在下载中。
- 首次安装后第一次运行期间导入的配置，不会被安全模式的「恢复上次正常的配置」当成正常配置。
- 使用说明：插件设置显示「未保存」时要点底部「保存」并等到「已生效」；DSH Remote 登录选和主机上相同的登录方式；停止分享后，4 秒撤销期过去、删除成功时链接才失效。

### English

- Phone control: in non-disruptive mode, typing always goes into the field AI asked for and replaces what was there. A page with a password or code field, or one that couldn't be read in full, comes back as text only, without a screenshot, and English code and passcode fields are recognised too. "Ask me at key steps" also asks before Send, Delete, Pay, Buy and similar buttons in English apps.
- Stopping the engine also stops the phone action in progress, and the ones queued behind it no longer run.
- When the voice model finishes downloading, the microphone appears in a chat that's already open, without leaving and coming back.
- Signing in to DSH Remote: after you cancel, the browser no longer opens later and you don't end up signed in anyway; after signing out, each provider's button shows again.
- Your own launch animation holds its last frame for its full time before the app takes over, instead of flashing past.
- Picking files stops at the size and count limits right away, instead of reading the whole file first.
- On a remote host, an image's thumbnail and its preview can download at the same time without the preview failing to load.
- In-app updates: running out of storage during the download now says storage may be full, so you can free up space and retry, instead of waiting forever.
- A config imported during the very first run after install is no longer taken as the last working configuration by Safe mode's "Restore the last working configuration".
- User guide: when plugin settings show Unsaved, tap Save at the bottom and wait for Applied; DSH Remote sign-in uses the same provider as on the host; after Stop sharing, the link stops working once it's deleted after the 4 s Undo window.

## 0.9.9 · 2026-10-30

### 中文

- 手机操控可以全程自动：首次启动选「手机操控」时，可以选「关键步骤先问我」或「全程自动」，之后在 设置 › 手机操控 › 确认方式 随时改，那里也列出了哪些事仍由你来操作。
- 解除限制（可选）：设置 › 手机操控 › 解除限制 有三个开关——系统设置、密码和验证码、DSH Go 自身，默认全部关闭。打开前会说明 AI 能做什么、可能出什么问题以及免责声明，需要按住「我了解风险，开启」约 1.5 秒，后果由你自行承担；任务进行中不能打开，关闭只要点一下。开着时悬浮条和手机操控页显示「已解除限制」。AI 输入的密码和验证码在操作记录、悬浮条和确认卡里只显示为 ••••，也不会出现在返回给模型的结果里。
- 自定义壁纸：设置 › 主题 › 壁纸 可以把自己的图片铺在首页、对话和抽屉后面，可以调模糊，浅色模式下提亮、深色模式下压暗；文字和背景的对比度始终保持在 4.5:1 以上。
- 启动画面：自己的启动画面不再限制 3 秒，图片和动图 8 MB 以内、视频 30 MB 以内，冷启动时完整播放，点一下就能跳过。换了桌面图标后，启动时只会出现你选的那个图标，不会先闪一下默认的蓝色图标。
- 直接启动本机引擎（设置 › 诊断 › 开发者选项）仍是实验功能，默认关闭。打开后，从旧版本升级的会先把插件文件整理一次，手机空间不够时先用兼容启动；某台手机上直接启动起不来（例如 Android 16 会拦截）时，会自动改用兼容启动，不进安全模式，也不会反复重试。
- 插件更新后提示重启引擎：正在运行的引擎要重启才会用上新版本，更新完成后直接给出重启的选项（连接远程主机时提示到那台电脑上重启）。
- 匿名使用统计：每天的使用次数（发消息、语音输入、手机操控、生成、分享各几次，装了几个插件），连同 App 和系统版本、CPU 架构、手机品牌（不含型号）、界面语言和本机引擎的启动方式，当天过后匿名发送一次；设备之间只用一个每 90 天更换的随机编号区分，不含对话、文件和账号。首次启动的欢迎页上就有开关，之后在 设置 › 隐私与分享 一键关闭，关闭后本机记下的次数和编号立即删除。从旧版本升级的会在首页提示一次。
- App 外的桌宠：拿起来、开心、醒来和打字时不再被裁掉；气泡放在桌宠画面的上方，不挡住动画，换动作时平滑跟着移动。
- 归档对话和卸载插件先等 4 秒，期间点「撤销」就原样保留，归档时进行中的一轮也不会停；切出 App 或接着归档、卸载别的时会立即执行。
- 陪你满半小时后，鲸娘会请你去 GitHub 给 DSH Go 点个 Star：一键打开仓库，点「已经点过啦」就不再出现；选「下次再说」的，累计再用 5 小时会再问一次，最多两次。只在首页或对话里、没有其他弹窗、当前对话也没有进行中的任务时出现。
- 远程主机登录 DSH Remote：服务器提供的每种登录方式都有自己的按钮，GitHub 排在最前（感谢 @HuanLinOTO）。
- 以前把新对话的默认权限设成「Auto」的，升级后本机引擎会清掉这个已失效的设置并重启一次，「本对话」和设置里的权限选项恢复正常。
- 其他：对话里 DSH 自己写进收件箱的提示不再显示成你发的消息；插件市场连不上时显示网络错误和重试，不再说「目录格式有误」；首次启动选了「桌宠与悬浮窗」而还没选桌宠时，会顺带选好默认桌宠；换了主机后，删除文件夹的「撤销」和批量置顶不会落到另一台主机上；语音「重新下载」时旧模型保留到新模型下载完；首次启动总结页的「继续」失败后可以再试；远程主机页的服务说明改为「服务由 liguobao/ds-harness-remote 提供」，点项目名可以打开它。

### English

- Phone control can run fully automatic: when you pick Phone control on first run, choose "Ask me at key steps" or "Fully automatic"; change it any time in Settings › Phone control › Confirmation, which also lists what still stays with you.
- Lift limits (optional): Settings › Phone control › Lift limits has three switches — system settings, passwords and codes, and DSH Go itself — all off by default. Turning one on first shows what AI can then do, what can go wrong and the disclaimer, and takes holding "I understand the risks, turn on" for about 1.5 s; you bear the risk. It can't be turned on while a task runs, and one tap turns it off. While any is on, the floating bar and the Phone control page say "Limits lifted". Passwords and codes AI types show only as •••• in the action log, the floating bar and confirmation cards, and never come back in the results sent to the model.
- Your own wallpaper: Settings › Theme › Wallpaper puts a picture of yours behind home, chats and the drawer, with Blur, plus Lighten in light mode and Dim in dark mode; text always keeps a contrast of 4.5:1 or more.
- Launch screen: your own launch screen is no longer capped at 3 s. Pictures and animations up to 8 MB and videos up to 30 MB play in full on a cold start, and a tap skips. After you change the app icon, launch only ever shows the icon you chose, never a flash of the default blue one first.
- Direct local engine launch (Settings › Diagnostics › Developer options) stays experimental and off by default. Turned on, an install upgraded from an earlier version first tidies its plugin files once, using compatible launch while the phone is short of space; on a phone where a direct start fails (Android 16 blocks it, for one), the app goes back to compatible launch on its own, without Safe mode or repeated retries.
- Plugin updates ask for an engine restart: the running engine keeps the old version until it restarts, so finishing an update offers the restart right there (on a remote host, it tells you to restart DSH on that computer).
- Anonymous usage stats: each day's counts (messages, voice inputs, phone control tasks, generations and shares, and installed plugins), with the app and Android version, CPU architecture, phone maker (not the model), app language and how the local engine started, go out anonymously once after the day ends. Devices are told apart only by a random ID that changes every 90 days; never chats, files or accounts. The switch is on the welcome screen on first run, and one tap in Settings › Privacy and sharing turns it off and deletes the counts and the ID on the phone at once. Installs updated from an earlier version are told once on the home screen.
- Pet outside the app: picked up, happy, waking or typing, it's no longer cut off; its bubble sits above the pet's picture instead of over it and glides along when the pose changes.
- Archiving a chat or uninstalling a plugin waits 4 s first: Undo keeps it as it was, a running turn included. Leaving the app, or archiving or uninstalling something else, carries it out at once.
- After half an hour together, the whale asks you to give DSH Go a Star on GitHub: one tap opens the repository, "Already starred" ends it for good, and "Maybe later" asks once more after another 5 hours of use — twice at most. It only appears on the home screen or in a chat, with no other dialog open and no task running in the current chat.
- Signing in to DSH Remote on the remote host page: each sign-in method the server offers gets its own button, GitHub first (thanks @HuanLinOTO).
- If the default permission for new chats was once set to Auto, the local engine clears that no-longer-valid setting after the update and restarts once, so the permission options in This chat and Settings load again.
- Other fixes: notes DSH writes into the inbox itself no longer look like your messages; when the plugin market can't connect it shows a network error with Retry instead of "Invalid directory format"; picking Pet over other apps on first run also picks the default pet if none was chosen; after switching hosts, a deleted folder's Undo and bulk pinning never land on the other host; Re-download in Voice input keeps the old model until the new one is in; a failed Continue on the first-run summary can be tried again; the remote host page now credits liguobao/ds-harness-remote, and tapping the project name opens it.

## 0.9.8 · 2026-10-29

### 中文

- 改名 DSH Go：桌面图标、最近任务、通知和系统设置里都叫 DSH Go。保存的图片在相册「DSH Go」，下载的文件在「下载/DSH-Go」；之前存的文件留在原处，旧对话里的文件卡片照常打开。
- 启动动画：系统启动画面无缝交接到 App 的第一帧，图标轻轻上移，DSH Go 字样随之浮现；冷启动完整播一遍，热启动可用即进。
- 自己的启动画面和桌面入口：设置 › 主题 › 启动画面 可以换成自己的图片、动图或 3 秒内的视频，选适配方式和背景色，预览一遍再用。桌面图标下新增「图片快捷方式」，用自己的图片在桌面另放一个打开 DSH Go 的入口。换桌面图标后会提示几秒后生效。
- 首次启动按功能开权限：新增一步「想让 DSH Go 帮你做哪些事」，在读写手机文件、桌宠与悬浮窗、手机操控、后台持续运行、语音输入里挑选，再逐项带你到对应的系统页面或品牌设置页，回到 App 自动确认是否已开启。无障碍遇到「受限制的设置」时有分步指引。之后在 设置 › 通用 › 系统权限 随时查看、补开。
- 离线语音输入：语音模型（约 241 MB）下载到手机上本地识别，不再依赖系统语音服务。设置 › 语音输入 可以下载、取消、重试和删除；国内网络直接可下，中断后接着下，用移动数据时先确认。首次启动选了语音输入的，引擎就绪后自动下载。
- 插件设置页：每个有设置项的插件都打开原生设置页，字段多时可以搜索，常用项在前，其余收进「高级」，离开前有未保存的改动会先确认。设置 › 引擎参数 › 插件 只列你装的插件，引擎自身的核心配置不在其中。
- 插件界面更丰富：对话里的 genui 卡片直接画成原生卡片，不再显示原始 JSON 和「让它重发」；插件视图新增空状态、图片墙、环形进度和指标趋势，可以跟随你选的配色，图标扩充到 162 个。输入框上方新增「插件」胶囊，打开本对话的插件面板；对话详情 › 插件 能打开插件提供的对话视图，打开前核对是不是你点的那一个；插件详情列出 App 里还没有位置的网页界面，一点直达网页版。
- 加号新增「本对话」：直接改这个对话的权限、开关计划模式，手机操控开着时还能改确认方式。选择模型弹层底部可以直达「管理模型」。
- 网页模式的返回键：先关掉网页里打开的弹窗、菜单、侧栏和子页面，一次一层，都关完才离开 App。
- SSH 连接的电脑上，用桌面版、终端或其他方式产生的对话，在列表里直接显示标题，不再是「未命名」；断线重连后也照常补上。
- 内置引擎升级到 DSH 0.2.1-rc.4：用 API Key 时模型列表跟随 DeepSeek 官方。所选模型需要新版引擎或当前不可用时，对话里直接说明并给出出路，不再只是「本轮出错了」。
- 图像与视频生成即将上线：App 这边已经就绪，生成插件发布后即可在对话里使用。
- 应用内更新更稳妥：屏幕上显示的版本、下载的文件和它的校验和绑定在一起，安装的一定是你看到的那个版本；安装前再次核对，不符的安装包直接丢弃，重试时按屏幕上的版本重新下载；放弃的安装不会影响下一次。
- 切换更稳：换主机后，旧主机的审批卡和提问卡随之收起，不再挡住新主机的请求；在选模型弹层打开期间换了对话，选中的模型不会落到别的对话；重连后计划、目标和团队信息会重新读取。
- 报错更清楚：订阅页的模型读不到时显示「没能读取模型」并可重试，不再误报「暂无模型」；团队消息读取失败不再显示成空收件箱；论坛通知翻页失败可重试；直接打开的 Bot 或群聊页会分别说明离线、经中转连接或 Bot 已不在。
- 其他：App 进入后台后，计时、动画和终端长按按键都会停下；进行中的提示语相邻两条不再重复；设置 › 诊断 显示引擎实际是直接启动还是兼容启动，直接启动失败后可以一键切回兼容启动，App 自身的异常也会记进诊断包；插件不能再通过界面操作改动权限模式；开源许可信息补全。

### English

- Now called DSH Go: the launcher, Recents, notifications and system settings all say DSH Go. Saved pictures go to the DSH Go album and downloads to Download/DSH-Go; files saved earlier stay where they are, and older chats still open their file cards.
- Launch animation: the system splash hands over seamlessly to the app’s first frame, where the icon rises and DSH Go fades in beneath it. A cold start plays it through; a warm start goes the moment the app is ready.
- Your own launch screen and home-screen picture: Settings › Theme › Launch screen takes a picture, an animation or a clip up to 3 s, with a fit and background colour and a preview first. Under App icon, Picture shortcut puts a separate shortcut to DSH Go on the home screen with a picture of your own. After switching the app icon, the app says the home screen takes a few seconds.
- Permissions by feature on first run: a new step, "What should DSH Go help with?", lets you pick from phone files, pet and floating window, phone control, running in the background and voice input. The app then takes you to each system or phone-maker page in turn and checks whether it's on when you come back. Accessibility gets step-by-step help when Android shows Restricted settings. Review or finish any of it later in Settings › General › System permissions.
- Offline voice input: the voice model (about 241 MB) downloads to the phone and recognises speech on the device, without relying on the system's speech service. Settings › Voice input downloads, cancels, retries and deletes it; it downloads from mainland China, resumes after an interruption and asks before using mobile data. If you picked voice input on first run, it downloads once the engine is ready.
- Plugin settings: every plugin with settings opens a native page. Long forms can be searched, the common fields come first and the rest fold under Advanced, and leaving with unsaved changes asks first. Settings › Engine parameters › Plugins lists only the plugins you installed, never the engine's own core settings.
- Richer plugin UI: genui cards in a chat draw as native cards instead of raw JSON and "Ask to resend". Plugin views gain empty states, galleries, ring progress and metric trends, can follow your colour palette, and have 162 icons to choose from. A Plugins capsule above the composer opens the chat's plugin sheet; Chat details › Plugins opens a plugin's view of the chat, checking it is the one you tapped; and plugin details list the web parts the app has no place for yet, each one tap from DSH Web.
- This chat, in the + panel: change this chat's permissions, turn plan mode on or off and, with phone control on, its confirmation style. The model sheet links straight to Manage models.
- Back in web mode closes what DSH Web has open, one layer per press (dialogs, menus, side panels, sub-pages), and only then leaves the app.
- On a computer reached over SSH, chats started in the desktop app, the terminal or anywhere else show their titles in the list instead of "Untitled chat", and keep getting them after a reconnect.
- The built-in engine is now DSH 0.2.1-rc.4: with an API key, the model list follows DeepSeek's official one. When the chosen model needs a newer engine or isn't available, the chat says so and offers a way forward instead of a bare "Something went wrong this turn".
- Image and video generation is on its way: the app side is ready, and it opens up in chats once the generation plugin is released.
- Safer in-app updates: the version on screen, the file downloaded and its checksum are bound together, so what gets installed is always the release you see. They're checked again right before installing; a package that doesn't match is discarded and Retry downloads the release on screen again; and an abandoned install can't affect the next one.
- Steadier switching: after a host change, the old host's approval and question cards close instead of covering the new host's requests; picking a model after switching chats never lands on the wrong chat; and a reconnect reads plans, goals and team details again.
- Clearer errors: a subscription whose models can't be read says "Couldn’t load models" with Retry instead of "No models"; team messages that fail to load no longer look like an empty inbox; a forum notification page that fails to load more can be retried; and a Bot or group page opened directly tells offline, relay and a Bot that's gone apart.
- Other fixes: timers, animations and held terminal keys stop when the app goes to the background; neighbouring progress lines no longer repeat; Settings › Diagnostics shows whether the engine started directly or in compatible mode, offers a one-tap switch back after a failed direct start, and the app's own errors go into the diagnostics bundle; plugins can no longer change the permission mode from their UI; and the open-source notices are complete.

## 0.9.7 · 2026-10-28

### 中文

- 设置重新整理：首页按 AI、能力、外观、通用、主机、帮助与关于分组，每一行直接显示当前状态。顶部新增搜索，旧名字、同义词都能搜到，点结果会直接跳到那一项；在抽屉里按住 ⚙ 也能进入搜索。新增「个性化」「界面」「隐私与分享」「关于 dsh-go」几页。
- 几处改名：模型渠道 → 模型，引擎 → 本机引擎，引擎设置 → 引擎参数，后台保活 → 后台运行，语音识别 → 语音输入；「自动执行命令」并入权限里的「完全权限」。抽屉身份栏的圆键改为「全部功能」，全部功能也重新分组。
- 分享卡片的二维码中间加上了 dsh-go 图标，并略微放大，截图压缩后也更好扫。链接太长、印出来扫不出的卡片不再放二维码。
- DS Bot：视图卡里的选择题和简单表单可以直接在 App 里作答提交；群聊断线或补读失败后会自动接上；全文弹层的字数加上千分位。
- 插件设置里 App 编辑不了的部分，统一显示一行「在网页版编辑此项」。插件卸载、更新、允许构建脚本时如果已经切换了主机，会提示「主机已切换，未执行」。
- 切换主机后，斜杠命令的结果、「本对话都允许」和用量统计都只作用于原来的主机和对话。

### English

- Settings, reorganised: the home page groups everything under AI, Capabilities, Appearance, General, Hosts, and Help and about, and each row shows its current state. Search at the top finds old names and synonyms and takes you straight to the setting; you can also hold ⚙ in the drawer to search. New pages: Personalization, Interface, Privacy and sharing, and About dsh-go.
- A few renames: Model providers → Models, Engine → Local engine, Engine settings → Engine parameters, Keep alive → Background running, Speech recognition → Voice input; "Run commands automatically" is now Full access under Permissions. The drawer's round button opens All features, which is regrouped too.
- Share cards carry the dsh-go icon in the middle of the QR code, a little larger so it still scans from a compressed screenshot. A card whose link is too long to scan no longer prints a code.
- DS Bot: answer choice questions and simple forms in view cards right in the app; group chats pick up again after a dropped feed or a failed catch-up read; and the full-text sheet groups its character count.
- Plugin settings the app can't edit show one "Edit this item on the web" row. Uninstalling, updating or allowing a plugin's build scripts after you've switched hosts now says "Host changed — nothing was done".
- After switching hosts, a slash command's result, "allow all in this conversation" and usage figures stay with the host and conversation they came from.

## 0.9.6 · 2026-10-28

### 中文

- 手机操控：在别的 App 里遇到需要你确认的操作，也会弹出 dsh-go 的确认卡；任务完成后回到发起它的那个对话，系统不允许自动切回时改用一条通知。手机操控 › 进阶 › 后台确认与返回，可以查看各品牌手机的设置方法。
- 插件设置原生化：多选、列表、日期、颜色、链接、滑块、折叠分组等都能直接在 App 里编辑，只有个别不支持的项会显示「在网页版编辑此项」。字段说明完整显示；保存要等主机确认，失败时保留你的输入。语音输入类插件有了自己的「语音设置」。
- 列表不再等引擎：模型、渠道、插件和对话列表在引擎启动或重连时先显示上次的结果，后台更新完成后替换；读取大列表时界面照常滑动。
- DS Bot：主机上的 DS Bot 还不支持手机端时会直接说明，并提供网页版入口；群聊达到转发上限后可以一键继续；可以为 Bot 或群聊选择工作目录、从详情页复制一个 Bot；主机还在统计用量时显示「—」而不是 0；刷新记忆时内容保留在屏幕上。
- 切换更稳：换对话或换主机后，迟到的结果不会落到别处，包括附件、撤回、分叉、重新回答、Bot 的回答与审批，以及插件的安装、卸载和更新。断线重连后，先同步完对话再允许发送。
- 输入：外接键盘在输入法上屏后按 Ctrl+Enter 即可发送，连按两次 Esc 停止；模型渠道的 Base URL 和联网搜索地址使用普通网址键盘。
- 其他：后台任务的通知显示为一行安静的状态，不再像你发出的消息；SSH 导入私钥限制在 64 KiB；定时任务读取系统时区更可靠；诊断包里记录网络（DNS）设置，便于排查连不上的问题。

### English

- Phone control: when an action needs your OK while you're in another app, dsh-go's confirmation card now appears there too. When a task ends you're taken back to the chat that started it, or, where the system doesn't allow that, you get a notification. Phone control › Advanced › Confirmations and return shows how to set this up on each phone brand.
- Native plugin settings: multi-select, lists, dates, colours, links, sliders and collapsible groups can all be edited in the app; only the odd unsupported field shows "Edit this item on the web". Field descriptions show in full, saves wait for the host to confirm, and a failed save keeps what you typed. Voice input plugins get their own Voice settings.
- Lists don't wait for the engine: models, providers, plugins and chats show their last result while the engine starts or reconnects, then update in place, and large lists load without stalling the screen.
- DS Bot: when the host's DS Bot isn't on mobile yet, the app says so and offers DSH Web. A group that hits its relay limit can carry on in one tap; Bots and groups can have a working folder; you can duplicate a Bot from its details; usage shows "—" rather than 0 while the host is still counting; and refreshing memory keeps it on screen.
- Steadier switching: after you change chats or hosts, late results never land somewhere else. That covers attachments, withdrawals, forks, regenerated replies, Bot answers and approvals, and plugin installs, uninstalls and updates. After a reconnect, the chat syncs before you can send.
- Typing: with a hardware keyboard, Ctrl+Enter sends after an IME commit and pressing Esc twice stops; a provider's Base URL and web search addresses get a normal URL keyboard.
- Other fixes: background task notices show as a quiet status line instead of looking like your own message; SSH private key imports are capped at 64 KiB; schedules read the phone's time zone more reliably; and the diagnostics bundle records network (DNS) settings to help track down connection problems.

## 0.9.5 · 2026-10-27

### 中文

- 分享重新设计：消息下方的「分享」打开同一个面板，选好范围（这条回复、选中的消息、整段对话），再选链接、图片、文件或文字。是否包含思考过程、工具调用和图片只设一次，对每种方式都生效。「我的分享链接」随时可以管理和停止分享。点赞和点踩已移除。
- 首次启动更快上手：选择在本机运行后，运行环境在后台准备，同时就能挑外观、连接 DeepSeek；进度一直显示在底部，完成后自动进入。
- 设置 › 界面新增「性能」：自动、完整、轻量。配置较低或手机发热时自动减少模糊与动效，降温后恢复。
- 语音输入更可靠：系统语音识别出错时自动改用引擎转写；可以在设置 › 对话 › 语音识别里选择方式，出错时提示具体原因。
- 对话页：内容不满一屏时从顶部开始，往上翻不再有大片空白；一轮结束时过程收起不再跳动。
- 宠物悬浮窗不会再出现两只；停止和发送只作用于当前连接，重连后也能正常停止。
- 弹出面板只保留一种关闭方式：能下拉的只有顶部把手，编辑类保留 ×；有未保存的输入时，下拉会先确认。
- 插件：原生界面支持更丰富的文字样式与配色，以及输入框、滑块、开关、下拉、日期、评分、表单、页签、折叠等控件；插件可以请你选择文件或图片；插件详情显示加载状态与原因；本地插件可以一键重载；会话页签里能直接打开插件的网页面板。
- 其他：大字号下恢复选项完整显示；本机运行环境无法启动时直接说明原因；空工作区会提示旧对话在「全部对话」里。

### English

- Sharing, redesigned: Share under a message opens one panel. Pick what to share (this reply, selected messages or the whole chat), then a link, an image, a file or text. Whether to include thinking, tool calls and images is set once and applies to every option. My shared links lets you manage or stop sharing at any time. Like and dislike are gone.
- A faster first run: after you choose to run on this phone, the runtime gets ready in the background while you pick a look and connect DeepSeek. Progress stays at the bottom, and the app opens by itself when it's done.
- Settings › Interface › Performance: Auto, Full or Light. On lower-end or hot phones, blur and motion ease off automatically and come back when it cools down.
- More dependable voice input: when the system recognizer fails, the app switches to engine transcription. Choose the method in Settings › Chat › Voice recognition; errors now say what went wrong.
- Chats: a short chat starts at the top, with no empty space when you scroll up, and a finished turn folds away without a jump.
- The pet overlay no longer shows up twice, and Stop and Send act on the current connection, so stopping still works after a reconnect.
- Sheets close one way: draggable sheets have just the handle, editing sheets keep ×, and dragging away unsaved input asks first.
- Plugins: native views get richer text styles and colours plus text fields, sliders, switches, dropdowns, dates, ratings, forms, tabs and collapsible sections; plugins can ask you to pick a file or photo; plugin details show load status and why; local plugins reload in one tap; and a session's tab can open a plugin's web panel.
- Other fixes: recovery options show in full at large text sizes; a local runtime that can't start says why; and an empty workspace points to All chats for earlier chats.

## 0.9.4 · 2026-10-27

### 中文

- 网页模式更跟手：弹出键盘不再卡顿，侧栏开合更快。
- 打开 App 更快，引擎和界面同时启动。
- 远程主机连接更可靠：兼容新版 DSH Remote 服务端，用加密私钥连接 SSH 时界面不再卡住，版本不匹配时直接提示更新；远程主机页可以关闭「连接上次使用的主机」。
- 工具读取的图片和手机截图，展开卡片就能看到缩略图。
- 在手机共享存储里新建文件不再失败；手机操控不会因为别的对话结束而提前收起或跳回 App。
- 对话里：提问卡可以选「不回答」，斜杠命令只显示一行，被插件接走的消息不再一直显示发送中，回到底部的按钮不再闪烁，横屏打字时总留着一段对话。
- 插件与模型：插件开关在列表重排后不再错位，部分插件的设置页不再空白，自定义渠道里的同名模型不再被误认成已选中。
- 其他修复：代码里的 <=、-> 不再连成一个符号；看图时顶栏不再出现灰块；新对话的默认权限不再存成只对当前对话有效的「自动」；消息里的文件链接和图片打开的是正确的文件；引擎启动卡住时会停下并说明原因。

### English

- Web mode feels snappier: the keyboard no longer stutters, and the sidebar opens and closes faster.
- The app opens faster: the engine starts alongside the interface.
- More reliable remote hosts: works with newer DSH Remote servers, SSH with an encrypted private key no longer freezes the app, and a version mismatch tells you what to update. You can turn off Connect to the last host on the remote hosts page.
- Images read by tools and phone screenshots show as thumbnails when you expand the card.
- Creating files in the phone's shared storage no longer fails, and phone control no longer wraps up or jumps back to the app when a different chat finishes.
- In chats: question cards can be skipped, a slash command shows as one row, a message a plugin picked up no longer stays "sending", the jump-to-bottom button no longer flickers, and typing on a phone on its side always leaves a strip of chat.
- Plugins and models: plugin switches stay with their plugin when the list reorders, some plugin settings pages are no longer blank, and a model with the same name in a custom provider no longer looks selected.
- Other fixes: <= and -> in code no longer merge into one symbol; the image viewer's top bar no longer shows a grey block; the new-chat default permission can no longer be saved as the current-chat-only Auto; file links and images in messages open the right file; and an engine stuck while starting stops and tells you why.

## 0.9.3 · 2026-10-26

### 中文

- 插件可以直接朗读回复，你一开口就停下，还能显示字幕。
- 内置使用说明：直接问 App 里的 AI 怎么用，回答里一点就跳到对应页面。
- 静止时更省电：历史命令不再一直转圈，宠物隐藏时不再走帧。
- 手机操控暂停后不再自动恢复，等你点「继续」。
- 消息里的文件链接可以点开；写成 example.com 的网址在浏览器打开。
- 其他修复：分叉后的提示不再挡住输入框，切换语言后插件文字立即更新。

### English

- Plugins can read replies aloud, stop the moment you start talking, and show captions.
- A built-in guide: ask the AI in the app how anything works, then tap straight to the right page.
- Less battery drain at rest: the command history no longer spins forever, and a hidden pet no longer draws frames.
- Paused phone control no longer resumes on its own; it waits for you to tap Continue.
- File links in messages now open, and addresses written like example.com open in your browser.
- Other fixes: the notice after branching a chat no longer covers the composer, and plugin text follows a language change right away.

## 0.9.2 · 2026-10-26

### 中文

- 插件可以直接用原生界面呈现：工具结果卡片、输入框上方的快捷按钮和状态条、消息长按菜单里的插件操作，以及对话详情和全部功能里的插件面板。
- 手机操控的悬浮条默认常驻，闲置时自动变淡，也可以手动收起；自动收成小球改为可选。
- 「已复制」「已保存」这类提示更短，看一眼就走。
- 在 App 里直接检查并安装内测更新。
- 其他打磨：宠物站在输入框上方最上面那一条；让 AI 装好的插件，回复一结束就能用。

### English

- Plugins can now show up natively: tool result cards, quick buttons and a status line above the composer, actions in a message's long-press menu, and plugin panels in chat details and All features.
- The phone-control floating bar now stays put by default, fades when idle and can be tucked away by hand; folding into a small ball is now optional.
- Confirmations like "Copied" and "Saved" are shorter and get out of the way.
- Check for and install beta updates right in the app.
- More polish: your pet stands on the topmost bar above the composer, and a plugin the agent installs is ready as soon as the reply ends.

## 0.9.1 · 2026-10-25

### 中文

- 「模型渠道」里自己添加的模型，可以逐个设置上下文长度、最大输出、输入类型和思考档位。
- 手机操控时，悬浮条闲置一会儿就缩成小球，不挡屏幕；任务完成后自动回到对话，悬浮条一并收起。
- 首次使用可以只连远程主机，手机上不必安装运行环境；本机运行环境随时可以在设置里安装或卸载。
- 其他细节修复与打磨。

### English

- Models you add under Model providers can each have their own context length, max output, input types and thinking levels.
- During phone control, the floating bar shrinks to a small ball when idle, out of your way. When a task is done, you're back in the chat and the bar tucks away.
- On first launch you can connect to a remote host alone, with nothing to install on the phone. Install or remove the on-device runtime any time in Settings.
- Smaller fixes and polish.

## 0.9.0 · 2026-10-25

### 中文

**宠物**

- Deepy 小鲸鱼和鲸娘住进 App，趴在输入框和思考条上，干活、等你确认、完成时各有动作和气泡。
- 打开「App 外显示」，宠物跟着你到桌面；有事冒个气泡，点一下直达那段对话。

**网页模式**

- 原生界面和网页版一键切换，下次打开停在你上次用的那个。
- 网页版里也有 App 的按键，通知、分享、切换主机都落在同一段对话上。

**横屏与平板**

- 横屏手机和平板重新排版：内容居中限宽，弹窗和分享预览按屏宽排布，横屏弹出键盘也不挤。
- 网页版横屏用官方桌面布局，避开刘海和手势条。

**English**

- 全部界面支持英文，在设置里切换，默认跟随系统。

**主题与图标**

- 全新 App 图标，界面图标整套重绘。
- 六套主题色：雾蓝、黛青、暮紫、松石、琥珀、石墨，也可以跟随壁纸或自选颜色。
- 四款桌面图标：雾蓝、夜幕、霜白、墨。
- 功能磁贴三种风格：扁平双色、极简几何、玻璃渐变。

**对话**

- 回复中途也能插话：消息先排队，点「立即发送」就打断当前回复。
- 停下时，排队的消息马上发出；没送达的标为「未发送」，可以再发或撤回。
- 过程自动折叠，插过话的回合也分段收好；长对话的过程不再缺失。

**分享**

- 分享卡片带上消息里的图片，五种模板：浅色、深色、卡片、纸张、玻璃；多轮对话可以拼成一张长图。
- 整段对话可以分享成文件或链接，对方在浏览器里回放，或在 dsh-go 里接着聊。链接端到端加密，在「我的分享链接」里管理。

**更稳**

- 系统省电拦住后台时，App 会提醒，并直达对应的放行设置，vivo、小米、华为、荣耀、OPPO 都有。
- 重置引擎默认保留界面配置和技能，已装插件和设置也可以一并保留。
- 插件的网页界面可以直接嵌在 App 里打开。
- 本机网页版只接受 App 自己的访问。

### English

**Pets**

- Deepy and Whale girl now live in the app. They perch on the composer and the thinking bar, and react when DSH is working, needs you, or is done.
- Turn on "Show outside the app" and your pet comes along to the home screen. It pops a bubble when something needs you; one tap takes you to that chat.

**Web mode**

- Switch between the native and web interfaces in one tap. The app reopens in whichever you used last.
- The web interface has the app's keys too, and notifications, sharing and host switching all land on the same chat.

**Landscape and tablets**

- New layouts for landscape phones and tablets: content stays centered, dialogs and share previews use the width, and the keyboard no longer crowds a landscape screen.
- The web interface uses the official desktop layout in landscape and keeps clear of the notch and gesture bar.

**English**

- The whole app is now available in English. Switch in Settings; by default it follows your system.

**Themes and icons**

- A new app icon, and every icon in the app redrawn.
- Six accent colors: Mist, Teal, Dusk, Aqua, Amber and Slate. Or match your wallpaper, or pick your own.
- Four home screen icons: Mist blue, Nightfall, Frost white and Ink.
- Three feature tile styles: Duotone, Geometric and Glass.

**Chats**

- Chime in while DSH is replying. Your message waits its turn, or tap "Send now" to interrupt.
- Stopping sends queued messages right away. Anything that didn't get through is marked "Not sent", ready to send again or withdraw.
- Process steps fold away on their own, including turns you chimed into, and long chats keep every step.

**Sharing**

- Share cards now include the message's images and come in five templates: Light, Dark, Card, Paper and Glass. Several rounds can be stitched into one long image.
- Share a whole chat as a file or a link. Others replay it in the browser or pick it up in dsh-go. Links are end-to-end encrypted; manage them in "My shared links".

**More reliable**

- When the system's battery saver holds DSH back in the background, the app tells you and opens the right setting, on vivo, Xiaomi, Huawei, Honor and OPPO.
- Resetting the engine keeps your interface settings and skills, and can keep installed plugins and settings too.
- Plugin web interfaces open right inside the app.
- The local web interface only answers to the app itself.
