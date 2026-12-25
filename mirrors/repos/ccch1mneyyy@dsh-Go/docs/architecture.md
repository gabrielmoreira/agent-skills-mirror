# dsh-Go 架构与代码地图

> 源码与测试是唯一事实源；本文与源码冲突时以源码为准。本文仅记录跨端通用结构，不写易过期的数量统计或私有环境假设。

## 给 AI Agent 的读图与改码导航协议

1. **10 秒定位垂线**：改任何功能先查 **§3 功能垂线矩阵**，直接命中 `UI 入口 → State/逻辑 → Client/Bridge/原生/云端 → 契约/生成脚本 → 最小验证命令`，只读目标垂线的真实源码与单测，不翻无关历史文档。
2. **源码优先、写短写直**：确定边界与状态归属看 **§2**；遇跨端差异看 **§0 三端对照**；需细节契约再按 **§5** 读对应活文档。不要假设某通道三端均已注册，也不要把 `app/lib/ui_config/` 解析过的字段当成已接线。**写码拒绝把已有大文件继续塞肥（新职责按模块自然拆小），拒绝过度防御性编程与脑补需求外的严苛条件/范围校验**。
3. **跨层联动必查清单**：
   - **新页面 / 设置项**：页面放 `app/lib/ui/` 对应域目录并用 `AppPage`（`app/lib/ui/shell/page_frame.dart`）；跨页状态放 `app/lib/state/`；入口至少接一处：`app/lib/ui/shell/home_shell.dart`（抽屉 `_openDestination`）/ `app/lib/ui/settings/index/spots.dart` + `app/lib/ui/settings/index/settings_pages.dart` / `app/lib/ui/features/feature_catalog.dart`；可深链则补 `app/lib/links/page_links.dart`（必要时在 `app/lib/main.dart` 注册）。
   - **新平台通道（`dsh/*`）**：同步核对 Android `DshFlutterEngine.kt`、iOS `DshPlugin.swift` + `tooling/ios/CHANNEL_COVERAGE.md`、OHOS `EntryAbility.ets`，并跑 `python3 -B tooling/ios/test-channel-contract.py`。
   - **改协议 / Bridge / 补丁 / 文案 / 指南**：按 **§4** 执行双端对齐与对应生成链；绝不手改生成物。
4. **完工反哺与护栏**：跑通 §3 对应最小验证；若改动顶层目录、核心入口、通道归属或新增/合并 `docs/design/` 文档，同步更新本文对应行，并运行 `python3 tooling/check_docs_hygiene.py`。

## 0. 一页全景

```mermaid
flowchart TB
    subgraph Shared["Flutter 共享层 (app/lib + packages/)"]
        Entry["启动与三模式外壳: main.dart -> app.dart -> RootGate -> ModeHome/ModeLaunch (工作 / 伙伴 / 酒馆)"]
        UI["界面层: app/lib/ui/ (按功能域分目录) · app/lib/ui/fx/ 着色器动效 · app/lib/ui/theme/ 设计系统"]
        Domain["状态与领域层: state/ · companion/ · tavern/ · plugins/ · speech/ · whale_island/ · ui_config/"]
        Pkgs["纯 Dart 包: dsh_client (RPC/Mux/Transcript) · dsh_remote (SSH/Relay/WebRTC/Noise) · dsh_tavern · dartssh2"]
        Entry --> UI --> Domain --> Pkgs
    end

    subgraph Channels["平台通道边界 (dsh/* MethodChannel / EventChannel，按平台能力降级)"]
        Ch["runtime · phone · speech/voice · companion* · files/media · notify · pet_overlay · islands · links/share · update · guest/ohos*"]
    end

    subgraph Hosts["三端原生宿主"]
        Android["Android (Kotlin, app/android/): DshFlutterEngine + MainActivity · PRoot/direct/tawcroot · 无障碍/Shizuku/ADB · APK 自更新"]
        iOS["iOS (Swift, app/ios/): AppDelegate + DshPlugin + EngineChannel · 同进程 NodeMobile · 可选 iSH · CoreDevice/XCTest · WidgetKit"]
        OHOS["HarmonyOS (ArkTS, app/ohos/): EntryAbility + libdsh_host.so · 同进程 Node --jitless · 虚拟进程/TinyEMU · 系统操作 · Form 卡片"]
    end

    subgraph Runtime["DSH 引擎运行时 (本机 127.0.0.1 或远程 Host)"]
        DSH["上游 DSH 引擎 (runtime/locks) + runtime/patches/ (series + pins.json targetSets)"]
        Bridge["dsh-go-bridge (/dsh-go/v1/*): 插件协议 · 配置 · 安全删会话 · 伙伴 · 语音 · 用量"]
        Media["dsh-media (runtime/media/dsh-media/): 捆绑媒体生成插件"]
        DSH --- Bridge
        DSH --- Media
    end

    subgraph Cloud["云端与外部生态"]
        Worker["Cloudflare Worker (services/share-worker/): 托管分享 · 下载/Beta · 市场/工坊 · 伴侣盲信箱/海洋脉冲 · 鲸屿认领 · 统计"]
        Eco["Remote Relay/TURN · 插件市场 (market/) · 官网 (site/) · Discourse 论坛 (infra/forum/)"]
    end

    Domain <--> Ch
    Ch <--> Android
    Ch <--> iOS
    Ch <--> OHOS
    Android -->|启动独立进程| Runtime
    iOS -->|同进程 NodeMobile| Runtime
    OHOS -->|同进程 N-API Node| Runtime
    Pkgs <-->|"HTTP+WS /api/* & /dsh-go/v1/* (直连 / SSH / Noise 隧道)"| Runtime
    Domain <-->|HTTPS| Worker
    Pkgs <-->|信令与中继| Eco
```

### 三端原生架构对照

| 维度 | Android（Kotlin） | iOS（Swift / SPM） | HarmonyOS（ArkTS / oh-flutter） |
|---|---|---|---|
| **宿主入口** | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/DshFlutterEngine.kt`（单例引擎与插件注册）+ `MainActivity.kt` | `app/ios/Runner/AppDelegate.swift` + `app/ios/Runner/DshPlugin.swift` | `app/ohos/entry/src/main/ets/entryability/EntryAbility.ets` |
| **本机引擎** | PRoot / direct / tawcroot 运行 Ubuntu rootfs + Node（`runtime/build-runtime.sh`） | 同进程 NodeMobile（`--jitless`）+ `tooling/ios/specialize-runtime.py`；可选 `DshGuest.framework`（iSH Linux） | 同进程 N-API `libdsh_host.so` → `libnode.so`（`--jitless`）+ `runtime/ohos/process/` 虚拟进程；可选 TinyEMU Linux |
| **手机操控** | `PhoneGuest.kt` 注入 MCP → `PhoneCore`/`SafetyGate` → `a11y/`（无障碍+OCR）/ `background/`（Shizuku/ADB）/ `shell/` | `runtime/ios/phone/` → `IOSPhoneBridge`/`IOSPhoneTaskConsent` → CoreDevice / 签名 `PhoneRunner/`（XCTest）；内置浏览器与系统工具 | `app/ohos/entry/src/main/ets/phone/` 系统操作（应用/系统页/提醒/剪贴板），无跨 App 读屏与悬浮窗 |
| **系统外设与更新** | 悬浮桌宠、桌面小组件、通知监听、常驻保活、APK 自更新（`dsh/update`） | WidgetKit 伙伴卡/灵动岛、可选宠物 PiP、Siri 快捷指令；无 APK 式自更新 | `CompanionFormAbility` 桌面卡片、HMS 分享、系统流式字幕；Dart AOT 由 macOS Actions 编译，Linux 打 HAP |
| **权威参考** | `app/android/app/build.gradle.kts` | [`app/ios/README.md`](../app/ios/README.md)、[`tooling/ios/CHANNEL_COVERAGE.md`](../tooling/ios/CHANNEL_COVERAGE.md) | [`app/ohos/README.md`](../app/ohos/README.md)、[`docs/design/harmonyos/README.md`](design/harmonyos/README.md) |

> 工具链版本以事实源为准：Flutter/Node/Gradle 见 `.github/workflows/ci.yml`，Dart SDK 见 `app/pubspec.yaml`，Riverpod 全手写 `Notifier`/`AsyncNotifier`（无 codegen），OHOS Node 版本见 `runtime/ohos/node-version.json`，上游 DSH 版本见 `runtime/build-runtime.sh` 与 `runtime/locks/`。

## 1. 仓库顶层地图

| 路径 | 职责 | 关键入口 |
|---|---|---|
| `app/lib/` | Flutter 共享界面、状态与业务领域（Dart） | `app/lib/main.dart`、`app/lib/app.dart`、`app/lib/ui/`、`app/lib/state/` |
| `app/android/` | Android Kotlin 原生宿主、PRoot/引擎管理、手机操控、自更新 | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/DshFlutterEngine.kt`、`app/android/app/build.gradle.kts` |
| `app/ios/` | iOS Swift 宿主（SPM）、同进程 NodeMobile、PhoneRunner、WidgetKit | `app/ios/Runner/AppDelegate.swift`、`app/ios/Runner/DshPlugin.swift`、`app/ios/Runner/EngineChannel.swift` |
| `app/ohos/` | 鸿蒙 ArkTS 宿主工程、C++ N-API 宿主与桌面卡片（Android 不读） | `app/ohos/entry/src/main/ets/entryability/EntryAbility.ets`、`app/ohos/entry/src/main/cpp/` |
| `app/windows/` | Windows（x64）桌面端 Win32 原生宿主（托盘、防火墙提权、剪贴板附件、文件拖拽、安装器桥） | `app/windows/runner/main.cpp`、`app/windows/runner/windows_installer.cpp` |
| `app/macos/` | macOS（13+）桌面端 AppKit 原生宿主（红绿灯位置、菜单栏、剪贴板附件、文件拖拽、登录项、提示音、WKWebView 补齐、换新版本） | `app/macos/Runner/MainFlutterWindow.swift`、`app/macos/Runner/DesktopChannel.swift` |
| `app/linux/` | Linux（x64）桌面端 GTK3 原生宿主（窗口尺寸与主题底色、圆角图标、`--minimized` 静默启动、原生资产与插件打包） | `app/linux/CMakeLists.txt`、`app/linux/runner/my_application.cc` |
| `packages/dsh_client/` | 纯 Dart DSH Web API 客户端（连接/RPC/mux/事件/各域 API/Transcript） | `packages/dsh_client/lib/dsh_client.dart` |
| `packages/dsh_remote/` | 远程传输栈（账号、Relay WS、WebRTC、Noise IK、`RemoteTunnelCarrier`、备份、远程 WebUI） | `packages/dsh_remote/lib/dsh_remote.dart` |
| `packages/dsh_tavern/` | SillyTavern 兼容纯 Dart 酒馆引擎（角色卡/世界书/宏/正则；AGPL 上游见 `THIRD_PARTY_NOTICES.md`） | `packages/dsh_tavern/lib/dsh_tavern.dart` |
| `packages/dartssh2/` | vendored SSH 客户端与压缩补丁 | `packages/dartssh2/VENDORED.md` |
| `runtime/` | DSH 运行时构建、锁定依赖、直启/引导、tawcroot、补丁测试 | `runtime/build-runtime.sh`、`runtime/lib/rtbuild.py`、`runtime/locks/`、`runtime/tawcroot/` |
| `runtime/patches/` | 上游 DSH 补丁链（唯一应用顺序 + 双哈希锁 + 平台集合） | `runtime/patches/series`、`runtime/patches/pins.json` |
| `runtime/bridge/dsh-go-bridge/` | App ↔ 引擎 HTTP/WS 桥（`/dsh-go/v1/*`）与预设注入 | `runtime/bridge/dsh-go-bridge/lib/index.js`、`runtime/bridge/dsh-go-bridge/cordis.patch.yml` |
| `runtime/agent-host/` | 独立外部 agent 进程；自己的端口、鉴权和 `~/.dsh-go/agents` 数据目录，DSH 为可选对端 | `runtime/agent-host/bin/dsh-go-agents.js`、`runtime/agent-host/lib/server.js`、`runtime/agent-host/lib/service/`（安装、守护、自启）、`runtime/agent-host/lib/agents/` |
| `runtime/media/dsh-media/` | 捆绑的 Cordis 媒体生成插件（图/视频模型目录与适配器） | `runtime/media/dsh-media/package.json`、`runtime/media/dsh-media/data/models.json` |
| `runtime/ios/` | iOS 特化运行时（NodeHost C++、手机/浏览器/系统工具、可选 iSH guest、ImageIO 适配） | `runtime/ios/host/`、`runtime/ios/phone/`、`runtime/ios/guest/` |
| `runtime/ohos/` | 鸿蒙专属本机运行时（Node 宿主、虚拟进程、生命周期、组成器、TinyEMU Linux）；本机 profile 准备限主线程 CLI，iOS 特化移除该启动入口 | `runtime/ohos/README.md`、`runtime/ohos/package/compose-runtime.py`、`runtime/ohos/preload.mjs`、`runtime/ohos/local-web-preload.mjs` |
| `sdk/plugin-kit/` | 原生插件作者 SDK（schema、校验器、视图解析 JS 孪生、测试宿主、技能真源） | `sdk/plugin-kit/bin/check.mjs`、`sdk/plugin-kit/schema/` |
| `examples/plugins/` | 原生插件示例包与 `e2e/` 宿主端到端测试 | `examples/plugins/e2e/host-e2e.mjs` |
| `services/share-worker/` | Cloudflare Worker：托管分享、下载/Beta、市场/工坊、伴侣盲信箱/海洋脉冲、鲸屿认领、统计 | `services/share-worker/src/index.ts`、`services/share-worker/README.md` |
| `services/gateway-relay/` | 独立零知识网关盲中继服务（`dsh-go-relay/1`，零依赖，可选 STUN/TURN 临时凭据）：Node 22/Docker 版与 Cloudflare Workers + Durable Objects（`cloudflare/`，免费层 SQLite DO + WebSocket Hibernation） | `services/gateway-relay/bin/dsh-go-relay.js`、`services/gateway-relay/src/hub.js`、`services/gateway-relay/src/ice.js`、`services/gateway-relay/cloudflare/src/worker.js`、`services/gateway-relay/cloudflare/src/relay-do.js` |
| `market/` | 官方插件市场目录源码、Schema 审核与索引构建 | `market/scripts/check.mjs`、`market/schema/plugin.schema.json` |
| `site/` | 官网与托管分享页静态站 | `site/home/`、`site/share/` |
| `infra/forum/` | Discourse 社区部署配置与主题 | `infra/forum/containers/app.yml` |
| `tooling/` | 跨端打包、热重载、发布、三端门禁、鲸屿 3D 构建、文档检查与手机评测工具 | `tooling/build-apk.sh`、`tooling/build-desktop.ps1`、`tooling/build-desktop-linux.sh`、`tooling/dev-run.sh`、`tooling/ios/`、`tooling/ohos/`、`tooling/whale-island/` |
| `docs/` | 架构地图（本文）、设计规范、用户指南、插件/宠物/Live2D 指南、发版说明 | `docs/architecture.md`、`docs/release.md`（详见 §5） |
| `.github/workflows/` | 通用 CI、三端与桌面构建、发布与门禁工作流 | `.github/workflows/ci.yml`、`.github/workflows/desktop-linux.yml`、`.github/workflows/desktop-macos.yml`、`.github/workflows/pr-gate.yml` |
| `.agents/skills/` | 内部流程技能（`pr` / `review` / `audit` / `bug` / `vuln-check` / `flutter-motion`） | `.agents/skills/review/SKILL.md` |

## 2. 六条核心数据流与事实源

### 2.1 启动链、三模式外壳与平台通道分组

```text
app/lib/main.dart (帧探针 -> 并行加载语言/LaunchController/LocalPaths -> Feel.load -> 注册许可与 tavernPageLink -> 唯一 ProviderScope)
  -> app/lib/app.dart (唯一 MaterialApp; _themesFor 缓存 7 键; 首帧后预热 DistortionWave/MetalShader)
  -> app/lib/ui/shell/root_gate.dart (initialOnboardingStep() 单一判据: 本机并行解压 / 远程主机 / 酒馆零运行时)
  -> app/lib/ui/web/mode_home.dart + app/lib/ui/modes/mode_switch.dart (ModeLaunch 三模式: 工作 / 伙伴 / 酒馆)
       ├─ 工作默认首页: HomeShell (ChatScreen + SessionsDrawer + QuickPanel + SystemEntryHost/LinkHost) 或 WebHome (官方 Web)
       └─ 伙伴 / 酒馆: 通过 DistortionWaveRoute 推在首页之上，返回总是落回工作首页
```

- 路由为分散式（页面自行 `Navigator.of(context).push`，转场走 `app/lib/ui/theme/page_transitions.dart`），仅深链（`app/lib/links/page_links.dart`）、设置索引（`app/lib/ui/settings/index/spots.dart`）和功能目录（`app/lib/ui/features/feature_catalog.dart`）有集中表。
- **平台通道按域分组**（完整覆盖与未实现降级见 `tooling/ios/CHANNEL_COVERAGE.md` 和 `app/ohos/README.md`）：
  - **核心跨端**：`dsh/runtime`（+ `/events`）、`dsh/app`、`dsh/files`、`dsh/media`、`dsh/native-files`、`dsh/native-media`（+ `/events`）、`dsh/notify`（+ `/actions`、`/taps`）、`dsh/links`、`dsh/share`、`dsh/shortcuts`、`dsh/launch`、`dsh/launch_clip`、`dsh/launcher_icon`、`dsh/islands`、`dsh/performance`（+ `/events`）、`dsh/diagnostics`、`dsh/usage`、`dsh/voice`（+ `/events`）、`dsh/speech`、`dsh/companion_voice`、`dsh/companion_widget`。
  - **Android 专有/特权**：`dsh/phone`（+ `/events`、`/preview`、`/operator`、`/trace`）、`dsh/update`、`dsh/root`（+ `/events`，插件门控 Root：门控状态、审批策略与 UID 0 PTY）、`dsh/pet_overlay`（iOS 仅支持 PiP 子集）、`dsh/dynamic_color`、`dsh/companion`、`dsh/companion/always_on`、`dsh/companion_embeddings`、`dsh/companion_maps`、`dsh/companion_reminders`、`dsh/companion_screen/state`、`dsh/feel`（iOS 亦有）、`dsh/media_video`（OHOS 亦有）、`dsh/picture_shortcut`（OHOS 亦有）、`dsh/web-files`（OHOS 亦有），以及 `io.github.ccch1mneyyy.dsh_app/remote_background`。
  - **iOS 专有**：`dsh/guest`（+ `/events`）、`dsh/phone_link`（+ `/events`）、`dsh/startup`（以及 `dsh/phone` 子集）。
  - **HarmonyOS 专有**：`dsh/attachment-files`、`dsh/authorized-workspaces`、`dsh/paste`、`dsh/secrets`、`dsh/streaming_asr`。

### 2.2 统一连接装配与对话事件流

```mermaid
flowchart LR
    Host["hosts_state.dart (ActiveHostController)"] --> Conn["connection_state.dart (_connectionForHost)"]
    Conn -->|本机| Local["127.0.0.1 token -> cookie (DshHttpCarrier)"]
    Conn -->|SSH| SSH["dartssh2 本地转发 (DshHttpCarrier)"]
    Conn -->|Relay| Relay["dsh_remote: Relay WS + WebRTC + Noise IK (RemoteTunnelCarrier)"]
    Local & SSH & Relay --> Carrier["统一 DshCarrier -> DshClient"]
    Carrier -->|POST /api/session/prompt| RPC["DshRpc (unary)"]
    Carrier -->|WS /api/remote.mux $events| Mux["DshMux -> watch() -> ChatTranscript -> ChatState -> ChatRowsCache"]
```

DeepSeek 对话导入由 `packages/dsh_client/lib/src/deepseek_import_api.dart` 提供：`deepSeekImportLimits()` 探测 `deepseekChatImport/limits`，只有精确接口缺失或不支持 HTTP 流的承载返回 null。账户导入和已知长度归档上传通过现有 `DshHttpCarrier`（本机、SSH）访问 `/api/deepseek-chat-import/account` 与 `/api/deepseek-chat-import/archive`，按 NDJSON 解析进度及终末结果；普通 HTTP/权限/业务错误原样暴露。

`RemoteTunnelCarrier` 尚无这两条 HTTP 流式通路，limits 返回 null，强行导入返回 unsupported。取消订阅撤销本次上传来源和响应读取，不回滚 Host 已写成的 Session，也不自动重试导入。

### 2.3 六条贯穿主线与不可破契约

1. **对话流**：UI → `app/lib/state/chat_state.dart`（`autoDispose.family(sessionId)`）→ `DshClient.prompt`（`POST /api/session/prompt`）；下行由引擎 `$events` 经 `DshMux`（首帧必为 `ready`）→ `DshClient.watch()` → `ChatTranscript.apply()` → `ChatState` → `ChatList` + `ChatRowsCache`。
   - 失败回合继续：`session/control` → 共享 `SessionControlHub` → `SessionPanelsController` → `ChatState.conversationContinuation`；control 变化不重启 follow，延迟的 follow 快照不覆盖实时资格。`DshClient.continueConversation` 经 `conversation_continuation_api.dart` 发送空 `session/prompt`，主机复核队列与可继续性，拒绝仍保留原错误。
   - *不变量*：业务错误走 HTTP 200 + `result.ok:false`（区分 `DshRemoteException` 与管道故障 `DshCarrierRefusedException`）；每世代先快照、durable 事件 `seq` 严格连续；审批/提问经 `$events/result` 应答并按 `eventId` 去重，发送结果未知重发复用 `requestId`。**流式性能红线**：`ChatScreen.build` 仅 watch 单个 `select` 元组，全量 `ChatState` 仅在 `ChatList.build` watch；`ChatRowsCache` 仅 draft 变化不清 `_built`；抽屉滑动时聊天不得重建。
2. **原生插件流**：宿主插件按 `sdk/plugin-kit` 契约注册 → `runtime/bridge/dsh-go-bridge/lib/index.js` 暴露 `/dsh-go/v1/{capabilities,inventory,occupancy,contributions,views,invoke,assets,stream,media,files,plugin-config}`（统一错误 `{error:{code,message}}`，未知路由 404 `route-not-found` 作为旧桥降级判据）→ `app/lib/plugins/native/` 与 `app/lib/plugins/seams/`（`cordis` / `dsh_ui_panel` / `pet` / `schema_config` 适配器 + `seat_planner`）→ 渲染于 `app/lib/ui/chat/dsh_ui/` 及 `app/lib/ui/plugins/`（含 `islands/` WebView 沙箱）。
   - *`ui.json` 现状*：`app/lib/ui_config/` 解析完整，当前主要消费点为 `theme.mode`、`composer.quickActions`、`hide.pluginCapsule`、`plugins.seats`（改 parser 前先搜 provider 消费者；`app/assets/skills/dsh-go-ui/schema.json` 须与 `app/lib/ui_config/ui_config_schema.dart` 同步）。
3. **手机操控流**：引擎发出 MCP 工具调用 → 三端分叉执行并按任务所有者结算，**失败结果不自动跨路线重放**：
   - Android：`PhoneGuest.kt` 写入 `/opt/dsh-app/phone/{relay.cjs,phone.patch.yml}` 挂载 MCP → `McpServer`/`PhonePlugin`（`dsh/phone`）→ `PhoneCore`/`PhoneTasks` → **`SafetyGate`（最终审批门）** → `a11y/`（无障碍+OCR+浮层）/ `background/`（Shizuku/ADB 虚拟屏）/ `shell/`。诊断预设按 `/opt/dsh` 中实际安装的包选择原生工具注册器或旧执行器，升级与回退均保留禁用继承工具、完整 persona 和不注入运行时上下文的约束。
   - iOS：`runtime/ios/phone/`（+ `browser/`、`system/`）→ `IOSPhoneBridge`/`IOSPhoneRunner` + `IOSPhoneTaskConsent`（首次前台授权最长 30 分钟；离屏尝试 iOS 26 `ContinuedRun`）→ CoreDevice 或签名独立 `PhoneRunner/`（XCTest）。
   - HarmonyOS：`app/ohos/entry/src/main/ets/phone/` 系统操作（应用/系统页/提醒/剪贴板），无跨 App 读屏。
   - Android caller 扩展按运行时 manifest 的 `dsh-mcp-client.diff`（兼容旧 caller 补丁名）启用，再与 MCP 服务端协商。工具批次捕获 Agent/turn，PTC 嵌套调用保留父目标和取消信号；仅未确认的 run-end 请求可重试，已接纳工具调用不重放。对应 `runtime/tests/phone-caller-context.test.mjs`、`runtime/tests/phone-caller-batch.mjs`。
4. **伙伴 / 门廊社交 / 鲸屿流**：`app/lib/ui/companion/` + `app/lib/ui/whale_island/` → `app/lib/state/companion_agent_state.dart` + `app/lib/companion/`（代理、记忆/本地 ONNX 向量、通知留意、常驻、提醒、地图、屏幕观察、`social/` 门廊串门）+ `app/lib/whale_island/`（3D 盒庭离线本地服务）↔ Bridge `/dsh-go/v1/companion/*`（状态/事件/记忆/召回/signals/tasks/prompt-context/restore-model/phone-memory/screen-lines/usage/session-tools/auxiliary/lookup）↔ `services/share-worker`（`/api/fish/v1/*` 盲信箱、`/f` 配对页、`/api/ocean/v1/pulse` 海洋脉冲、`/api/island/*` 鲸屿认领）↔ 三端桌面卡片/小组件。
5. **多主机与远程传输流**：`app/lib/state/hosts_state.dart` + `app/lib/state/connection_state.dart` 统一收口到 `activeConnectionProvider`。登录、设备身份与刷新留在账号主站；`RemoteAccount` 校验 Host 后按目标发现网关，控制 WS 和 TURN 凭据走同一入口。精确迁移提示先于旧租约恢复，旧站仍可使用主站。
   - **隧道调用**：`packages/dsh_remote/lib/src/carrier/remote_endpoints.dart` 分开一次调用、订阅与允许重读的端点。只有明确只读请求在 Host 响应超限后可重读；附件先选会话回执或工作区路径，结果未知不切路重传。大消息按 Noise 会话协商，文件二进制读、下载和 1 MiB 分块分别判断能力。
   - **会话**：`listSessions()` 保留全量；`app/lib/state/session_list_refresh.dart` 在缺事件时仅前台可见且就绪的列表补读。`app/lib/state/chat_compaction.dart` 以原请求 ID 恢复普通 `/compact`，取得操作 ID 后只查状态或主动取消。
   - **备份与网页**：`RemoteSessionTransfer` 通过 `session.transfer.*` 导入，`app/lib/remote/session_backup/backup_store.dart` 加密保存成功或待核对的部分结果。`RemoteDshWeb` 使用当前 Noise 的 `dsh.web.open` 分配的 HTTPS 根地址，`app/lib/ui/remote/remote_web/` 按协议、主机与端口同源换票和导航；票据禁入 URL、日志或持久化。
   - **已登录设备**：`packages/dsh_client/lib/src/device_hub_api.dart` 通过 `deviceHub/list`、`deviceHub/requestLogout` 与 `deviceHub/presence` 读取设备、请求各凭据签发者注销和订阅在线状态；同一 API 经 HTTP 或 `RemoteTunnelCarrier` 传输。端点缺失或远程隧道明确返回 `METHOD_NOT_ALLOWED` 时隐藏设备能力，本机/直连的同码错误以及权限、临时错误保持可见；注销不乐观删除行，未知结果及响应过大均不自动重放。取消订阅直接关闭本次逻辑流，重连由调用方决定。
6. **语音 / 媒体 & 本地引擎生命周期**：
   - 语音：`app/lib/ui/speech/` + `app/lib/ui/chat/voice/` → `app/lib/speech/` + `app/lib/voice/` + `app/lib/state/streaming_asr_state.dart` ↔ 原生 `dsh/voice`、`dsh/speech`（OHOS 另有 `dsh/streaming_asr`）与 Bridge `/dsh-go/v1/speech/{tts,asr}`。
   - 媒体生成：`runtime/media/dsh-media/` ↔ `app/lib/state/media_generation.dart`。
   - **本地引擎唯一事实源在原生层**（Android `RuntimeController.kt` / iOS `EngineChannel.swift` / OHOS `RuntimeController.ets`）；Dart `app/lib/runtime/runtime_state.dart` 仅镜像 `dsh/runtime/events`。Android 分层升级由 `RuntimeInstaller.kt` + `EngineUpgrade.kt`（`ENGINE_PATHS` 须与 `runtime/lib/rtbuild.py` 一致）事务替换引擎层并保留用户 `/root`。
   - Android 本机启动的 `dsh` shim 与 Direct 主进程 preload 在 CLI 读 profile 前共用 `runtime/boot/local-web.mjs`，仅向 profile 末尾补入缺失的官方执行主机套件；本机 overlay 的 bridge row 同时启用 `appExecHosts`。普通 web profile 保留已有套件顺序和其他字段；安全模式仍由官方初始化器重建隔离的救援 profile，再执行同一追加步骤。启动准备不受 boot cache 开关影响。
   - **后台作业与终端**：作业所有者销毁并移除记录时，`follow` 以最后终态投影结束；取消观察者只结束订阅。后台终端发送的一次成功取消只向发送操作转发一次，同步抛错仍允许重试；终端就绪等待按单调时钟计时。回归入口为 `runtime/tests/job-follow-removal.test.mjs`、`runtime/tests/terminal-job-cancel-live.test.mjs` 和 `runtime/tests/terminal-readiness-clock.test.mjs`。
   - 鸿蒙 `runtime/ohos/lifecycle/` 持有工具结果的私有日志；冷恢复经 `recovery-format.mjs` 复用官方 Session 格式转换投影旧结果。调用身份、原结果 SHA 和已提交哈希仍由原日志校验，投影不改写私有原件，也不重放工具。

### 2.4 引擎桥路由家族（`/dsh-go/v1/*`）

> 统一分派入口在 `runtime/bridge/dsh-go-bridge/lib/index.js`（同时声明 `CAPABILITIES`）；完整字段与错误码契约见 [`docs/design/bridge-contract.md`](design/bridge-contract.md)。

| 路由家族 | 桥接实现入口 | 客户端 / App 消费入口 |
|---|---|---|
| `/capabilities` `/inventory` `/occupancy` | `runtime/bridge/dsh-go-bridge/lib/index.js` | `packages/dsh_client/lib/src/dsh_go_api.dart`、`packages/dsh_client/lib/src/client_inventory_api.dart` |
| `/contributions` `/views` `/invoke` `/assets` `/mentions/query` `/fence/render` `/hooks/{before-send,event}` `/attachments` `/canvas` `/storage` + WS `/stream` `/media` `/files` | `runtime/bridge/dsh-go-bridge/lib/native/{routes,core,manifest,surfaces-v15,themes,hooks-runtime,storage,attachment-runtime,prompt-runtime,canvas-route}.js` | `app/lib/plugins/native/native_state.dart`、`app/lib/state/plugins_state.dart` |
| `/plugin-config`（及子路径） | `runtime/bridge/dsh-go-bridge/lib/plugin-config.js` | `packages/dsh_client/lib/src/plugin_config_api.dart`、`app/lib/state/plugin_config/plugin_config_state.dart` |
| `/sessions/deletion` `/sessions/delete` | `runtime/bridge/dsh-go-bridge/lib/session-deletion.js` | `packages/dsh_client/lib/src/session_deletion_api.dart`、`app/lib/state/session_deletion_state.dart` |
| `/speech` `/speech/tts` `/speech/asr` | `runtime/bridge/dsh-go-bridge/lib/speech.js` | `packages/dsh_client/lib/src/speech_api.dart`、`app/lib/speech/` |
| `/exec-hosts` + WS `/exec-hosts/channel`（本机 owner + loopback） | `runtime/bridge/dsh-go-bridge/lib/exec-hosts/routes.js`、`provider.js`、`subprocess.js` | `app/lib/remote/exec_host_bridge.dart`、`app/lib/state/exec_host_bridge_state.dart`；业务操作沿用上游 `execHostOption/*` |
| `/agent-backends`、`/agent-backends/sessions`、`/agent-backends/image` + WS `/agent-backends/channel`（owner） | `runtime/bridge/dsh-go-bridge/lib/agents/routes.js`、`hub.js`、`agent-install.js`、`package-install.js`、`claude-sdk.js`、`login.js`、`image-input.js`、`session-cost.js`、`dsh-ask.js` | `packages/dsh_client/lib/src/agent_backends_api.dart`（带类型的主机登录、自定义 ACP、安装结果/进度及可空费用；主机操作模型 `agent_host_ops.dart`）、`app/lib/state/agent_backend_state.dart`；会话跑着时 `cancel` 要带所见回合 `{instanceId,turnToken}`（来自 `attach` 和事件信封），过期目标记 skipped 不调后端，回执为 unknown/failed 时客户端 `cancel` 抛错；后端确认且该回合 `turn.end` 到达前拒收新输入，同号回合重叠的歧义保持到会话关闭；`install` 按后端独立安装 Claude SDK、Codex、Pi 或受支持 Linux 的 agy，进度以 `install-progress` 推送并按 `requestId` 对应请求，见 [安装契约](design/bridge-contract.md#外部-agent-安装)，`auth` 查登录状态或启动后端自带的登录流程（Claude 要在主机上 `claude login`）；`submit` 可带图片；后端负回执未带 `dropped:true` 时结算为 `submission-unknown`，保留暂存图片且不重发，见 [桥契约](design/bridge-contract.md#外部-agent-图片)；`cost` 为当前 live instance 最近接纳的完整会话费用报告，独立于日志裁剪，见 [费用口径](design/bridge-contract.md#外部-agent-会话费用)；桥的 hub 开会话时直接借出 stdio MCP 服务 `dsh`（工具 `ask_dsh`），独立 agent-host 则读 DSH 发布的 `ask.json` 后借出同一服务，都经桥的回环端点运行普通 DSH 会话，审批在 DSH Go 里做；测试 `runtime/tests/agent-host-*.test.mjs`、`agent-host-claude-install.test.mjs`、`packages/dsh_client/test/agent_cancel_test.dart`、`packages/dsh_client/test/agent_backend_ops_test.dart` |
| `/companion`（记忆/召回/signals/tasks/prompt-context/screen-lines/usage/session-tools/auxiliary/lookup） | `runtime/bridge/dsh-go-bridge/lib/companion/routes.js`、`runtime/bridge/dsh-go-bridge/lib/companion/task-routes.js` | `packages/dsh_client/lib/src/companion_api.dart`、`app/lib/companion/` |
| `/usage/collect`（POST，仅 loopback） | `runtime/bridge/dsh-go-bridge/lib/usage.js` | `app/lib/usage/usage_stats.dart` |

`runtime/agent-host/` 提供独立的 `dsh-go-agents serve` 入口，直接持有 AgentHub；连接关闭解除观察，会话是否回收由主机的空闲策略决定。服务仅监听指定 host，启动输出登录 URL，HTTP/WS 使用自己的 cookie 或 Bearer 鉴权；WS 只接受同源或无 Origin 请求。手机本机的 hub 挂在桥里，电脑上的是这个独立主机，同一台机器上只有一种（见 [独立 Agent 主机](design/agent-host.md)）。App 经 SSH 安装并直连它：`app/lib/remote/ssh/agent_host_package.dart`（随 App 带的程序文件，`runtime/agent-host` 本身就是资源包）、`agent_host_link.dart`（查找、安装、启动、转发）、`app/lib/state/agent_host_state.dart`（开关、自动更新）、`app/lib/ui/remote/agent_host_card.dart`；接上后 `DshClient.agentHost` 让所有外部 Agent 请求改走它。回归见 `runtime/tests/agent-host-service.test.mjs`、`agent-host-instance.test.mjs` 和 `app/test/remote/agent_host_*_test.dart`。

桥的主机终端由 `runtime/bridge/dsh-go-bridge/lib/terminals/{mount,engine,host-manager,remote}.js` 独立持有，经公开 `subprocess.spawnTerminal` 创建 PTY，DSH 会话终端路径保持原有配额。Host 池只读当前 terminalController 的公开有效配置，共用上限数值和空闲回收规则；`hostTerminal/*` 的 follow 与有序 write/resize 由桥注册，协议见 [主机终端](design/bridge-contract.md#主机终端)。HTTP 能力数组按可用性追加 `host-terminal`，Relay 通过 `hostTerminal/capabilities` 查当前状态。BrowserTerminal、TerminalRetention 和 shell 解析在运行时经 `profileContext.installAnchor` 从本机引擎的 `@deepseek-ai/dsh-api-terminal-controller/src/*` 加载（`terminals/engine.js`），桥里不带引擎代码；加载不到就不报能力。回归入口为 `runtime/tests/bridge-host-terminal-*.test.mjs`、`bridge-http-errors.test.mjs` 和 `agent-host-service.test.mjs`；实际 Relay allowlist 由部署方放行。

外部 agent 的 live 列表提供 `startedAt`、`lastActive`（毫秒时间戳）与 `clients`（观察者数）；`startedAt` 是本次 live 实例的创建时间。`close-all {backend?}` 关闭调用时匹配的所有 live，包括忙会话，等待这些实例的清理后返回 `{closed:n}`；单个 `close {key}` 保持原行为。完整语义见 [桥契约](design/bridge-contract.md#外部-agent-会话状态与批量关闭)，回归见 `runtime/tests/agent-host-session-controls.test.mjs`。

外部 agent 会话目录的 WS `sessions` 命令可用 `cached:true` 先取最近成功值，再由原通道接收后台刷新结果；缓存归 hub，通知归请求通道，旧值回包先于刷新推送。HTTP 与 Remote 保持现读；范围、失效与关闭规则见 [目录缓存契约](design/bridge-contract.md#外部-agent-会话目录缓存)。两个入口的 hub、命令校验和 WS 处理保持同一语义；回归见 `runtime/tests/agent-host-catalog-cache.test.mjs` 与 `agent-host-catalog-lifecycle.test.mjs`。

独立主机的 `acp:dsh` 会话先由 `lib/agents/catalog-filter.js` 读取投影缓存。缺失的标题和时间、预览及 ACP 恢复时未回放的历史由 `lib/agents/dsh-history.js` 只读本机 DSH v4 日志补齐，见 `runtime/tests/agent-host-dsh-history.test.mjs`。托管 Web 的探测与复用见 `runtime/agent-host/lib/dsh.js` 和 `runtime/tests/agent-host-dsh.test.mjs`。

外部 agent 的资源默认值在 hub 构造时按宿主启动标记选择：`DSH_GO_RUNTIME_ROOT`（Android）或 `DSH_GO_OHOS_NATIVE_LIBRARY_DIR`（OHOS/iOS）非空时，最多 2 个会话、空闲阈值 10 分钟；电脑仍为 4 个、30 分钟。owner 可通过 `settings` 读取和保存 `idleMinutes` / `maxLive`，数据由两份 `agents/session-settings.js` 存在各自 host 的数据目录，保存成功后应用；新开会话先读取保存的限制，调低 `maxLive` 不直接关闭已有忙会话，见 [资源设置契约](design/bridge-contract.md#外部-agent-资源设置)。手机 ACP 后端的检测等待上限为 45 秒，其他检测仍为 20 秒；这是主机等待上限，超时不表示已终止后端探测。非零阈值每 60 秒检查，仅处理无观察者且 idle/disposed 的会话；0 在空闲且无人观察时立即关闭，包括第一次 attach 前的空档。满了再开新会话时先关最久没动的空闲会话，旧实例清理完才复用容量。此策略依据实际承载 hub 的宿主，与观察者 App 的平台无关；回归见 `runtime/tests/agent-host-settings.test.mjs`、`runtime/tests/agent-host-limits.test.mjs`、`runtime/tests/agent-host-phone-defaults.test.mjs`。

`ask_dsh` 的 MCP 配置在外部 agent 打开时提供；首次打开的调用标识绑定到公开 hub key，同一 Hub 中关闭后恢复继续使用它，host 重启不保留此映射。同一 Hub 会话的稳定 MCP key 上的调用依次执行，默认续用该 key 上次用过的 DSH 会话，显式 `session_id` 会成为之后的默认。DSH 会话有运行中的回合、排队或待审批的输入时，新问题返回 busy，空 prompt 可以继续等。单次默认等 150 秒，到点正常返回 `still-running`，DSH 继续执行；同 key、同会话的空 prompt 沿未完成问题的原游标续等，用本次 wait 游标限定终态检查，取得终态后清记录。agent 真正放弃调用时撤回本次排队的输入，找不到该排队项则取消会话。工具请求带 `_meta.progressToken` 时每 30 秒发一次 MCP progress（只是等待计数）。审批仍由普通 DSH 会话处理，用宿主默认预设和策略。

插件配置的准入失败由 WebServer 原生鉴权决定。仅当 `/dsh-go/v1/plugin-config` 或其子路径被原生鉴权拒绝为 503 时，响应提供 `host-unavailable` 业务错误，让客户端与 App 保持“主机暂不可用”的分类；HEAD 保留响应头而不发送正文。`x-dsh-go-guard: reject` 仅兼容现有诊断探针，不参与准入。401/403、其他路径、业务 handler 自己返回的 503 及 upgrade 响应保持各自语义；服务恢复后由下一请求重新执行原生鉴权。

OpenAI 官方登录（`openai-siwc`）由 `app/assets/engine/auth/siwc/provider.mjs` 直接调用 Responses。会话与授权共同决定 `prompt_cache_key` 和 `session-id`。历史中的指令和新增工具按原位置发送，移除或改写工具时由 DSH 重建声明。回归见 `app/tool/engine_auth/siwc-provider.test.mjs`。

外部 Agent 的本地网关在 OpenAI Chat 和 Responses 的同协议转发及互转中传递缓存亲和标识。渠道未预设会话头时，网关将标识写入 `session-id` 和 `x-session-id`。同协议转发保留原请求体，可直接用作请求头的原有 `prompt_cache_key` 会复用。仅提供会话头或跨协议转换时按渠道派生标识，互转到官方端点时还会填入 `prompt_cache_key`。网关统计的输入总量包含缓存读取和写入，转换 Anthropic 用量时单独拆分，未报告的缓存数保持缺失。回归见 `runtime/tests/agent-host-gateway-server.test.mjs` 与 `runtime/tests/agent-host-gateway-translate.test.mjs`。

## 3. 按功能找文件 & 改法速查矩阵

| 功能垂线 | UI 入口 | State / 核心逻辑 | Client / Bridge / 原生 / 云端 | 关键契约 / 生成脚本 | 最小验证命令 |
|---|---|---|---|---|---|
| **外壳、三模式与深链** | `app/lib/ui/shell/root_gate.dart`、`app/lib/ui/shell/home_shell.dart`、`app/lib/ui/modes/mode_switch.dart`、`app/lib/ui/features/feature_catalog.dart`、`app/lib/ui/settings/slim_mode_section.dart`、`app/lib/ui/onboarding/slim_step.dart` | `app/lib/main.dart`、`app/lib/app.dart`、`app/lib/state/app_mode_state.dart`、`app/lib/state/ui_mode_state.dart`、`app/lib/state/slim_mode_state.dart`、`app/lib/links/page_links.dart`、`app/lib/ui_config/` | `dsh/app`、`dsh/links`、`dsh/shortcuts` | 新页用 `AppPage`；守 `app/test/arch/import_direction_test.dart` 与 `app/test/ui_config/schema_sync_test.dart` | `(cd app && flutter test test/arch/ test/ui_config/schema_sync_test.dart)` |
| **对话页与流式渲染** | `app/lib/ui/chat/chat_screen.dart`、`app/lib/ui/chat/chat_list.dart`、`app/lib/ui/chat/chat_rows.dart`、`app/lib/ui/chat/chat_rows_cache.dart`、`app/lib/ui/chat/render/` | `app/lib/state/chat_state.dart`、`app/lib/state/reply_versions_state.dart`、`app/lib/state/cot_translation_state.dart` | `packages/dsh_client/lib/src/session_api.dart`、`packages/dsh_client/lib/src/messages_api.dart`、`packages/dsh_client/lib/src/transcript.dart`、`packages/dsh_client/lib/src/mux.dart` | 守 §2.3 流式性能契约；改行模型必跑 chat 行缓存与几何回归 | `(cd app && flutter test test/chat/chat_rows_test.dart test/chat/chat_rows_cache_test.dart test/chat/stream_geometry_test.dart)` |
| **会话列表、搜索与安全删除** | `app/lib/ui/shell/sessions_drawer.dart`、`app/lib/ui/shell/session_search_page.dart`、`app/lib/ui/session/`、`app/lib/ui/replay/` | `app/lib/state/sessions_state.dart`、`app/lib/state/session_deletion_state.dart`、`app/lib/state/session_export.dart`、`app/lib/state/session_search.dart` | `packages/dsh_client/lib/src/session_deletion_api.dart`、`runtime/bridge/dsh-go-bridge/lib/session-deletion.js`、`runtime/patches/dsh-session-persistence-jsonl.diff` | 删除前必先读 `/sessions/deletion` `supported:true`；各包删除接缝须与 `runtime/session-deletion/core.mjs` 一起安装 | `node --test runtime/tests/*deletion*.test.mjs` + `(cd packages/dsh_client && dart test)` |
| **冷会话标题与投影刷新** | `app/lib/ui/shell/sessions_drawer.dart` | `runtime/patches/dsh-api-session-controller.diff`、`runtime/patches/dsh-session-projection-cache.diff` | `runtime/patches/dsh-storage-domain.diff`、`runtime/patches/dsh-storage-json.diff` | 按记录刷新外部 checkpoint；缺失时只读 JSONL；继承删除读写围栏 | `DSH_PREFIX=<engine-prefix> node --test runtime/tests/title-projection-refresh.test.mjs`；`node runtime/tests/title-cache-stat-regression.mjs <engine-prefix>` |
| **工具声明的历史查询与校验** | 引擎请求组装 | `runtime/patches/dsh-session-store.diff` | SessionData 状态与 Session surface | 多个 tool-addition 共用当前消息内索引；历史 header、首错顺序及删除准入保持 | `DSH_PREFIX=<engine-prefix> node --test runtime/tests/developer-header-cost.test.mjs runtime/tests/tool-history-lookup.test.mjs` |
| **模型、供应商与引擎配置** | `app/lib/ui/providers/providers_page.dart`、`app/lib/ui/engine_settings/`、`app/lib/ui/settings/index/spots.dart`、`app/lib/ui/access/`、`app/lib/ui/account/`、`app/lib/ui/plugins/connectors_page.dart` + `app/lib/ui/plugins/mcp/`（自定义 MCP 服务器）+ `app/lib/ui/plugins/official_connectors.dart`（官方连接器）+ `app/lib/ui/plugins/connector_accounts.dart`（连接器账号）+ `app/lib/ui/plugins/mcp/mcp_host_server_form_page.dart`（主机设置里的 MCP 服务器）+ `app/lib/ui/plugins/mcp/mcp_server_advanced_page.dart`（自定义服务器的高级项，经 bridge 的 `mcp-server-*` 行例外） | `app/lib/state/providers_state.dart`、`app/lib/state/models_state.dart`、`app/lib/state/engine_settings_state.dart`、`app/lib/state/settings_state.dart`、`app/lib/state/provider_keys.dart`、`app/lib/state/custom_mcp_state.dart`、`app/lib/state/mcp_host_servers_state.dart` | `packages/dsh_client/lib/src/providers_api.dart`、`packages/dsh_client/lib/src/engine_settings_api.dart`、`runtime/provider-discovery/`、`packages/dsh_client/lib/src/connectors_api.dart`、`packages/dsh_client/lib/src/custom_mcp_api.dart`、`packages/dsh_client/lib/src/mcp_servers_api.dart`、`packages/dsh_client/lib/src/account_notifications_api.dart` | 发现请求头补丁由 `runtime/provider-discovery/generate.py --prefix <npm前缀> --output <目录>` 以发布包为原像按包生成；密钥只走安全存储；设置标题与入口单一源在 `spots.dart` + `app/lib/ui/settings/index/settings_pages.dart` | `DSH_PREFIX=<已打补丁前缀> node --test runtime/tests/provider-discovery-headers.test.mjs` + `(cd app && flutter test test/settings/ test/providers/)`；`(cd packages/dsh_client && dart test test/mcp_management_api_test.dart)` + `(cd app && flutter test test/plugins/connectors_mcp_test.dart)`；`(cd packages/dsh_client && dart test test/account_notifications_api_test.dart)` |
| **技能目录与变更通知** | `app/lib/ui/features/skills_page.dart`、`app/lib/ui/chat/slash_palette.dart` | `app/lib/state/features_state.dart`、`app/lib/state/commands_state.dart` | `packages/dsh_client/lib/src/features_api.dart`、`runtime/patches/dsh-api-remotes.diff` | Host 转发已有的无参数 `skills/change`，SDK 以 `UnknownHostEvent` 保留；消费者按自己的会话重新读取 `skills/list` | `DSH_TEST_PREFIX=<engine-prefix> node --test runtime/tests/skill-catalog-remote-change.test.mjs` |
| **计划模式与待决恢复** | 上游 `/plan` 命令、`exit_plan_mode` 工具 | `runtime/patches/dsh-plan-mode.diff` | 上游 PlanModeController、JSONL SessionData 与 projection cache | 只恢复成功命令的待决选择；失败命令保留此前选择，取消后不复活；提议步骤的策略、状态与工具保持一致 | `DSH_PREFIX=/path/to/isolated/0.3-prefix node --test runtime/tests/plan-pending-restore.test.mjs runtime/tests/plan-failed-command-pending.test.mjs` |
| **输入投递、去重与恢复** | 上游 Session Remote 的 prompt / fork | `runtime/patches/dsh-agent-loop.diff`、`runtime/patches/dsh-api-session-controller.diff` | 原生 receipt、SessionData / JSONL 与 AgentLoop claim | 首次入队即确认接收；失败后保留未入模输入，同 ID 重试只确认；fork 的父输入不占子会话请求 ID | `DSH_PREFIX=/path/to/isolated/0.3-prefix node --test runtime/tests/input-receipts-native.test.mjs` |
| **外部 Agent 交接包** | 客户端确认后自行提交 | `runtime/bridge/dsh-go-bridge/lib/agents/handoff.js` | `runtime/bridge/dsh-go-bridge/lib/agents/hub.js`、`routes.js` | [桥契约](design/bridge-contract.md#外部-agent-交接包)：只读保留日志，有结构出处，不自动执行 | `node --test runtime/tests/agent-host-handoff.test.mjs` |
| **外部 Agent 清单与指令文件** | `app/lib/ui/remote/agent_inventory_pages.dart`、`agent_instruction_file_page.dart` | `runtime/agent-host/lib/agents/instruction-files.js`（与 bridge 同份） | 两份 `agents/hub.js`、`commands.js`；清单来自 bundled dsh-TUI 的 `inventory(session)` | [桥契约](design/bridge-contract.md#外部-agent-清单与指令文件)：逐 live 最近成功清单授权路径，临时写后 rename | `node --test runtime/tests/agent-host-inventory.test.mjs` |
| **外部 Agent 诊断日志** | 后端 debug / warn / stderr 和 SDK 安装输出 | `runtime/bridge/dsh-go-bridge/lib/agents/diagnostics.js` | `runtime/bridge/dsh-go-bridge/lib/agents/hub.js`、`claude-sdk.js` | 只在日志入口清理已知凭据格式与 URL 路径/查询，事件原文不改 | `node --test runtime/tests/agent-host-diagnostics.test.mjs runtime/tests/agent-host-claude-install.test.mjs` |
| **自定义 ACP 后端** | owner Agent channel；已有后端列表 | `runtime/bridge/dsh-go-bridge/lib/agents/custom-acp.js` | `runtime/bridge/dsh-go-bridge/lib/agents/hub.js`、`routes.js` | [桥契约](design/bridge-contract.md#自定义-acp-后端)：持久化命令与 argv，删配置不关闭已运行会话 | `node --test runtime/tests/agent-host-custom.test.mjs` |
| **外部 Agent API Key** | `app/lib/ui/remote/agent_api_keys_page.dart`、`agent_api_key_form_page.dart`（Key 列表与添加/编辑）、`agent_sign_in_page.dart`（登录方式） | `runtime/bridge/dsh-go-bridge/lib/agents/api-keys.js`（与 `runtime/agent-host/lib/agents/` 同份） | `runtime/bridge/dsh-go-bridge/lib/agents/hub.js`、`commands.js`；Claude/Codex 使用 dsh-TUI 渠道，agy 使用独立 metadata 和启动环境；共用 DSH 凭据库 | [桥契约](design/bridge-contract.md#外部-agent-api-key)：Key 只回末四位，新进程生效；`keyId:null` 解除主机覆盖，agy 保留父 `GEMINI_API_KEY` | `node --test runtime/tests/agent-host-api-keys.test.mjs runtime/tests/agent-host-agy-api-keys.test.mjs`；`(cd packages/dsh_client && dart test test/agent_backend_ops_test.dart)` |
| **外部 Agent 模型渠道** | `app/lib/ui/remote/model_channels_page.dart`、`model_channel_page.dart`、`app/lib/ui/remote/channels/`（一等官方 OAuth 行、渠道表单、快速切换弹层 `agent_channel_sheet.dart`、`agent_route_chip.dart`）及侧栏/聊天 `/channel`/模型弹窗入口 | `app/lib/state/model_channels_state.dart`、`model_channel_presets.dart`、`agent_channel_switch.dart`；`runtime/bridge/dsh-go-bridge/lib/agents/channels.js`、`gateway.js`、`gateway-translate.js`、`acp-env.js`、`oauth-detect.js`（均与 `runtime/agent-host/lib/agents/` 逐字节同份） | `packages/dsh_client/lib/src/agent_backends_channels_api.dart`、`agent_host_ops.dart`；`api-keys.js`、`login.js`、`hub.js`、`commands.js`；登记 `model-channels.json` 与 `<dataRoot>/channel-homes/` 隔离目录，Key 在 DSH 凭据库 | [桥契约](design/bridge-contract.md#外部-agent-模型渠道)：覆盖 Claude/Codex/agy/Pi/Gemini/OpenCode/Qwen/Custom ACP；直连与 `127.0.0.1` 四协议互转网关并存，独立探测本机 OAuth 且不覆写 OAuth 凭据，首字节前 Failover | `node --test runtime/tests/agent-host-gateway-translate.test.mjs runtime/tests/agent-host-gateway-server.test.mjs runtime/tests/agent-host-all-backends-channels.test.mjs runtime/tests/agent-host-channels.test.mjs runtime/tests/bridge-package.test.mjs runtime/tests/agent-permissions-hive.test.mjs`；`(cd packages/dsh_client && dart test test/agent_backend_ops_test.dart)`；`(cd app && flutter test test/remote/model_channels_ui_test.dart)` |
| **失败回合继续接口** | 界面读取 `ChatState.conversationContinuation` 或 `SessionPanels.conversationContinuation` | `app/lib/state/chat_state.dart`、`app/lib/state/session_detail_state.dart`、`app/lib/state/session_control_stream.dart` | `packages/dsh_client/lib/src/conversation_continuation_api.dart`、`packages/dsh_client/lib/src/models.dart` | baseline 缺键清除；delta 缺键保留；control cut 失效清资格；不以旧 follow 快照覆盖实时值 | `(cd packages/dsh_client && dart test test/conversation_continuation_test.dart)`；`(cd app && flutter test test/chat/conversation_continuation_state_test.dart)` |
| **本地引擎与三端生命周期** | `app/lib/ui/engine/engine_screen.dart`、`app/lib/ui/onboarding/`、`app/lib/ui/safe_mode/` | `app/lib/runtime/runtime_state.dart`、`app/lib/runtime/runtime_bridge.dart`、`app/lib/runtime/local_paths.dart`、`app/lib/state/engine_control.dart`、`app/lib/state/android_features.dart` | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/runtime/` + `runtime/build-runtime.sh`；`app/ios/Runner/EngineChannel.swift` + `runtime/ios/`；`app/ohos/entry/src/main/ets/runtime/` + `runtime/ohos/` | 新补丁必入 `runtime/patches/pins.json` `targetSets`；OHOS 不得改 Android 字节；生命周期身份不匹配后的显式放弃由已观察事件前缀见证跨冷启保留，不映射旧调用或重放工具 | `python3 -I runtime/tests/test_patch_dsh.py`；OHOS `tooling/ohos/check-arkts.sh` / `tooling/ohos/run-gates.sh`；iOS `python3 -B tooling/ios/test-channel-contract.py` |
| **重启恢复决定** | 恢复提示入口接入 | Host 全局恢复报告 | `packages/dsh_client/lib/src/session_auto_resume_api.dart` | `sessionAutoResume/watch` 全量视图，`decide` 接收会话决定与旧运行回执；不重放决定 | `(cd packages/dsh_client && dart test test/session_auto_resume_api_test.dart)` |
| **蜂巢：Agent 互通、群和看板** | `app/lib/ui/hive/`（蜂巢页、群页、看板、拉群）、`app/lib/ui/chat/widgets/peer_message.dart`（对话里的来往）、`app/lib/ui/remote/agents_page.dart` 与功能页的入口 | `app/lib/state/hive_state.dart`、`packages/dsh_client/lib/src/hive/`、`hive_watch.dart`、`peer_message.dart` | `runtime/bridge/dsh-go-bridge/lib/hive/`、`lib/agents/` 下的 `peers.js`、`neighbours.js`、`peer-bodies.js`、`rooms.js`、`room-sync.js`、`room-view.js`、`peer-tools.js`、`peer-server.js`、`dsh-peer.js`（与 `runtime/agent-host/lib/` 同份）。独立主机由 `lib/web-hive.js` 经本机 WebSocket 连接 WebDSH 和官方 Desktop 的 `lib/web-hive-plugin.js`，`lib/desktop-hive.js` 管理 Desktop 的插件配置，请求与取消见 `lib/web-hive-link.js` | [设计](design/agent-hive.md)：五种帧、提问与撤回回执、长正文按需读取、群记录同步和任务板增量 | `node --test runtime/tests/hive-*.test.mjs runtime/tests/room-conformance.test.mjs runtime/tests/agent-peers.test.mjs runtime/tests/agent-rooms.test.mjs runtime/tests/agent-neighbours.test.mjs runtime/tests/agent-room-members.test.mjs runtime/tests/agent-host-web-hive.test.mjs runtime/tests/agent-host-desktop-hive.test.mjs`；`(cd app && flutter test test/hive)` |
| **外部 Agent 后端与 Relay** | `app/lib/ui/remote/agent_backend_section.dart`、`app/lib/ui/remote/agent_settings_page.dart`（Agent 设置；`agent_inventory_pages.dart`、`agent_instruction_file_page.dart` 看 MCP/技能/子代理、改指令文件）、`app/lib/ui/chat/agent_chat_screen.dart`（`agent/` 下模型、权限模式、用量弹层与 `agent_commands.dart` 指令面板）、`app/lib/ui/session/agent_conversation_panel.dart`（对话详情：页、半屏或侧栏） | `app/lib/state/agent_backend_state.dart`、`app/lib/state/agent_settings_state.dart`（新对话默认值按主机+Agent 存本机，开新会话时套用）、`packages/dsh_client/lib/src/agent_transcript.dart` | `packages/dsh_client/lib/src/agent_backends_api.dart`、`packages/dsh_client/lib/src/agent_backends_remote.dart`；`packages/dsh_remote/lib/src/carrier/remote_endpoints.dart`；`runtime/bridge/dsh-go-bridge/lib/agents/` | `docs/design/bridge-contract.md`；[选择性后端检测](design/bridge-contract.md#外部-agent-后端检测) 的 `list.only` 只探测点名后端，其余沿用上次结果，从未检测的行带 `unknown:true`；正式 call/watch/image 端点，外部 Host allowlist 仍是部署依赖，输入不自动重发；会话级 `inventory`、`instruction-file`、`instruction-file-save` 带 `{key}`，旧主机回 `unknown-op`/`unsupported` 时界面只提示更新主机 | `node --test runtime/tests/agent-host-backends.test.mjs runtime/tests/bridge-agent-remote.test.mjs`；真实引擎 `DSH_PREFIX` + `runtime/tests/bridge-agent-remote-engine.test.mjs`；`(cd packages/dsh_remote && dart test test/agent_backends_endpoints_test.dart)` |
| **远程主机、备份与远程 WebUI** | `app/lib/ui/remote/remote_screen.dart`、`app/lib/ui/remote/host_switcher.dart`、`app/lib/ui/remote/pairing_page.dart`、`app/lib/desktop/ui/devices_page.dart`、`app/lib/desktop/ui/relay_card.dart`、`app/lib/desktop/ui/remote_account_card.dart`、`app/lib/desktop/ui/ssh_hosts_card.dart`、`app/lib/ui/remote/session_backup_page.dart`、`app/lib/ui/remote/remote_web/`、`app/lib/ui/web/dsh_web_launcher.dart` | `app/lib/state/hosts_state.dart`、`app/lib/state/computers_state.dart`、`app/lib/state/unified_hosts.dart`、`app/lib/state/connection_state.dart`、`app/lib/remote/computer/unified_computer_link.dart`、`app/lib/state/session_backup_state.dart`、`app/lib/state/remote_web_state.dart`、`app/lib/remote/` | `packages/dsh_remote/`、`packages/dsh_client/lib/src/remote_account_api.dart`、`packages/dartssh2/`、`runtime/agent-host/lib/gateway/`、`runtime/agent-host/lib/remote/`、`services/gateway-relay/`（含 `cloudflare/`）、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/remote/`、`app/ohos/entry/src/main/ets/plugins/RemoteBackgroundPlugin.ets` | 新增远程端点先核 `harnessRemoteAllowlist`；访问票据与中继令牌禁落盘明文配置/禁进 URL；同密钥合并与回落自动信任仅限相同 32B `identityKey` 且不绕过 `keyChanged`；网关中继契约见 `docs/design/gateway-relay.md` | `(cd services/gateway-relay && npm test)` + `(cd services/gateway-relay/cloudflare && npm test)` + `(cd packages/dsh_remote && dart test)` + `(cd app && flutter test test/remote/ test/remote_web/ test/desktop/)` |
| **手机操控与系统操作** | `app/lib/ui/phone/phone_control_screen.dart`、`app/lib/ui/phone/system_actions_page.dart`、`app/lib/ui/phone/dnd_mode_page.dart` | `app/lib/state/phone_state.dart`、`app/lib/state/phone_skills_state.dart`、`app/lib/state/phone_operator_state.dart`、`app/lib/phone/` | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/phone/`；`app/ios/Runner/IOSPhoneRunner.swift` + `app/ios/PhoneRunner/` + `runtime/ios/phone/`；`app/ohos/entry/src/main/ets/phone/` | 必须过 `SafetyGate`/任务授权；桌面单测不可替代真机 | `(cd app && flutter test test/phone/)` + `(cd app/android && gradle :app:testArm64DebugUnitTest)` + 真机验收 |
| **插件门控 Root（Android）** | `app/lib/ui/root/root_settings_sheet.dart`、`app/lib/ui/terminal/terminal_open.dart`（`openRootTerminal`）、`app/lib/ui/plugins/native/native_taps.dart`（`hostRoot` 效果）、`android_shell_page.dart` / `update_sheet.dart` 的 Root 分支 | `app/lib/state/root_state.dart`（仅本机引擎插件解锁，不跟 `activeHostProvider`）、`app/lib/root/`（`dsh/root` 通道、`NativeRootTerminalBackend`） | Android 原生 `root` 包：`RootPlugin.kt`、`RootAccessGate.kt`、`RootPtyManager.kt` | 原生门控为唯一真源；未装 `host-root` 插件时零入口；放宽/启用均过 `RiskLevel.high`；iOS/OHOS 不移植 | `(cd app && flutter test test/root/ test/terminal/ test/phone/ test/update/ test/plugins/native/)` + 真机验收 |
| **Skydive 实时控屏（Android）** | `app/lib/ui/phone/skydive/skydive_lab_page.dart` | `app/lib/state/skydive_state.dart`、`app/lib/state/phone_operator_state.dart`、`app/lib/phone/skydive/` | `dsh/phone/skydive` 与 `dsh/phone/skydive/events` → `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/phone/skydive/`、`background/SkydiveStreamSession.kt` | 自检和启动共用 `SkydiveHandshakeClient`，握手用 `User-Agent` 标明应用版本和 Android 平台。实时会话默认选主屏并开启语音，保留已保存的屏幕和语音设置。可留空任务后点开始，获麦克风授权后接入。首页「操控权限」的五项开关即时保存，实时会话启动时读取 liveGrants 和原有的 allowSettings，结束不重置。空闲时与手机操控页共用连接状态订阅，跟踪无障碍和特权通道的连接变化。单次任务只接收文字，不继承 liveGrants。后台任务限定虚拟屏，单次任务按 requestId 取消。实时后台屏通过 launchableApps 选首个应用，核对目标屏前台包后再连接。SkydivePreview 复用 H.264 流，优先在手机操控的 OverlayScreen 悬浮窗显示，关闭悬浮或无权限时回退到页内纹理。telemetry 传 previewFloating、previewTextureId 和 previewFailed，最小化、暂停、重连和停止时释放解码器。`SkydiveUiAssist` 复用 `a11y/TreeCapture` 和 `ScreenFormat`，按同屏同应用异步定位，虚拟屏不回退到主屏。仅随文字指令附带匹配控件提示。回报与最后动作分开，断线不判成功，恢复视频须新关键帧。前台指针通过 setPointerEnabled 实时切换，与标注、手机操控 EdgeBeam 共用穿透层。 | `(cd app && flutter test test/phone/skydive_channel_test.dart test/phone/skydive_lab_page_test.dart)` + Android 单测与真机 |
| **原生插件协议、座位与市场** | `app/lib/ui/plugins/plugins_screen.dart`、`app/lib/ui/plugins/market_tab.dart`、`app/lib/ui/plugins/engagement_widgets.dart`、`app/lib/ui/plugins/islands/`、`app/lib/ui/plugins/seats/`、`app/lib/ui/chat/dsh_ui/dsh_ui.dart`、`app/lib/ui/cordis/` | `app/lib/state/plugins_state.dart`、`app/lib/state/plugins/`、`app/lib/state/market_stats.dart`、`app/lib/state/plugin_config/`、`app/lib/plugins/native/`、`app/lib/plugins/seams/`（`nativeCoveredSlots` 去重） | `runtime/bridge/dsh-go-bridge/lib/native/`、`runtime/bridge/dsh-go-bridge/lib/plugin-config.js`、`sdk/plugin-kit/`、`market/`（`vendor/native-schema/` 与 SDK 逐字节同步）、`services/share-worker/src/market.ts` | 改 SDK/桥/视图后跑 §4 完整生成链；`sdk/plugin-kit` 同步 `app/assets/skills/dsh-go-plugin/` 与 `market/vendor/native-schema/` | `(cd sdk/plugin-kit && npm test)` + `node --test runtime/tests/*native*.test.mjs` + `(cd market && npm test)` + `(cd app && flutter test test/plugins/seams/)` |
| **伙伴小屋、记忆、通知与小组件** | `app/lib/ui/companion/companion_page.dart`、`app/lib/ui/companion/companion_memory_page.dart`、`app/lib/ui/companion/companion_notices_page.dart`、`app/lib/ui/companion/companion_tasks_page.dart` | `app/lib/state/companion_agent_state.dart`、`app/lib/companion/` | `packages/dsh_client/lib/src/companion_api.dart`、`runtime/bridge/dsh-go-bridge/lib/companion/`、`runtime/bridge/dsh-go-bridge/cordis.patch.yml`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/companion/`、`app/ios/CompanionWidget/`、`app/ohos/entry/src/main/ets/companion/` | `cordis.patch.yml` `# --- shared rows ---` 缩进与切分标记禁动；iOS 小组件仅读专用 Keychain 快照 | `node --test runtime/tests/*companion*.test.mjs` + `(cd app && flutter test test/companion/)` |
| **伙伴门廊社交与鲸屿 3D** | `app/lib/ui/companion/social/porch_page.dart`、`app/lib/ui/whale_island/whale_island_poster.dart` | `app/lib/companion/social/`、`app/lib/whale_island/`、`app/lib/links/social_invite_links.dart` | `services/share-worker/src/blind-mailbox.ts`、`services/share-worker/src/ocean-pulse.ts`、`services/share-worker/src/whale-island.ts`、`tooling/whale-island/` | 盲信箱/端到端签名不泄露主机凭据；[取信限流与空箱清理](design/companion-social.md)；鲸屿字体由 `app/tool/make_whale_island_fonts.py` 生成 | `(cd services/share-worker && npm test)` + `(cd app && flutter test test/companion/ test/whale_island/)` |
| **酒馆 Roleplay（Tavern）** | `app/lib/ui/tavern/tavern_home_page.dart`、`app/lib/ui/tavern/tavern_chat_page.dart` | `app/lib/tavern/` | `packages/dsh_tavern/` | 零本机运行时可独立工作；宿主契约见 `packages/dsh_tavern/docs/SPRESET-HOST.md` | `(cd packages/dsh_tavern && dart test)` + `(cd app && flutter test test/tavern/)` |
| **Bot 与定时自动化** | `app/lib/ui/bots/bots_page.dart`、`app/lib/ui/features/schedules_page.dart`、`app/lib/ui/features/schedule_editor/` | `app/lib/state/bots_state.dart`、`app/lib/state/schedule_editor_state.dart` | `packages/dsh_client/lib/src/dsbot_api.dart`、`packages/dsh_client/lib/src/schedule_list_api.dart` | 定时调度鉴权与 RRULE 规则由引擎补丁守卫 | `(cd app && flutter test test/bots/)` + `node --test runtime/tests/*schedule*.test.mjs` |
| **时间线编辑** | 会话页接入 | 会话 `timeline` 投影与代理 admission | `packages/dsh_client/lib/src/timeline_api.dart`、`packages/dsh_client/lib/src/timeline_models.dart` | owner 的 `/timeline/edit` 通道；control 保存与普通 prompt 交付分开，未启用返回 null | `(cd packages/dsh_client && dart test test/timeline_api_test.dart)` |
| **子代理团队、工作区与终端** | `app/lib/ui/agents/team_page.dart`、`app/lib/ui/workspace/workspaces_page.dart`、`app/lib/ui/terminal/terminal_page.dart`、`app/lib/ui/features/jobs_page.dart` | `app/lib/state/agents_state.dart`、`app/lib/state/workspaces_state.dart`、`app/lib/state/workspace_state.dart`、`app/lib/state/terminal_state.dart` | `packages/dsh_client/lib/src/agents_api.dart`、`packages/dsh_client/lib/src/agent_team_api.dart`、`packages/dsh_client/lib/src/workspaces_api.dart`、`packages/dsh_client/lib/src/terminal_api.dart`、`app/ohos/entry/src/main/ets/plugins/AuthorizedWorkspacesPlugin.ets`、`packages/dsh_client/lib/src/exec_hosts_api.dart` | 任务板按根会话读取 `agentTeam`，模式经 `agentTeams/setEnabled` 写入，变化走 `session/control`；Remote 允许开关但不在响应超大后重派；`xterm` 在 OHOS 经 `tooling/ohos/vendor_platform_switches.py` 适配 | `(cd app && flutter test test/agents/ test/terminal/ test/workspace/)`；`(cd packages/dsh_client && dart test test/agent_team_api_test.dart test/agent_team_toggle_test.dart test/exec_hosts_api_test.dart)`；`(cd packages/dsh_remote && dart test test/agent_team_endpoints_test.dart)` |
| **语音输入、实时通话与朗读** | `app/lib/ui/speech/voice_call_page.dart`、`app/lib/ui/chat/voice/` | `app/lib/speech/`、`app/lib/voice/`、`app/lib/state/voice_state.dart`、`app/lib/state/streaming_asr_state.dart` | `packages/dsh_client/lib/src/speech_api.dart`、`runtime/bridge/dsh-go-bridge/lib/speech.js`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/speech/`、`app/ios/Runner/VoiceChannel.swift`、`app/ohos/entry/src/main/ets/plugins/SpeechPlugin.ets` | 核对 `tooling/ios/CHANNEL_COVERAGE.md`；音频焦点由各端原生协调器管理 | `python3 -B tooling/ios/test-channel-contract.py` + `node --test runtime/tests/bridge-speech.test.mjs` + `(cd app && flutter test test/speech/ test/voice/)` |
| **创意工坊、主题包、特效与桌宠** | `app/lib/ui/workshop/workshop_screen.dart`、`app/lib/ui/workshop/workshop_theme_preview_sheet.dart`、`app/lib/ui/pets/pet_settings_page.dart`、`app/lib/ui/fx/`、`app/lib/ui/theme/`、`app/lib/ui/wallpaper/` | `app/lib/workshop/`、`app/lib/state/market_stats.dart`、`app/lib/themes/`、`app/lib/pets/`、`app/lib/feel/`、`app/lib/state/appearance_state.dart` | `services/share-worker/src/workshop.ts`、`services/share-worker/src/pet-market.ts`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/pet/`、`app/ios/Runner/PetOverlay/`、`app/shaders/fx/` | 工坊仅在校验当前目录后复用公开预览（`app/lib/workshop/workshop_preview_cache.dart`）；主题缓存键见 `app/lib/app.dart`；动效遵 `.agents/skills/flutter-motion/SKILL.md`；打包脚本 `app/tool/make_pet_pack.py` | `(cd app && flutter test test/workshop/ test/pets/ test/theme/ test/fx/)` |
| **媒体生成与文件/附件预览** | `app/lib/ui/files/files_page.dart`、`app/lib/ui/chat/widgets/` | `app/lib/state/media_generation.dart`、`app/lib/state/media_catalog.dart`、`app/lib/state/attachments.dart`、`app/lib/media/` | `runtime/media/dsh-media/`、`packages/dsh_client/lib/src/files_api.dart`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/files/`、`app/ios/Runner/DshPlugin.swift`、`app/ohos/entry/src/main/ets/plugins/FilesMediaPlugin.ets` | 媒体目录契约见 `runtime/media/dsh-media/README.md`；iOS 无内置视频纹理预览 | `(cd runtime/media/dsh-media && npm test)` + `(cd app && flutter test test/media/ test/files/)` |
| **分享、论坛与匿名统计** | `app/lib/ui/share/`、`app/lib/ui/share_code/`、`app/lib/ui/share_hosted/`、`app/lib/ui/forum/forum_home_page.dart`、`app/lib/ui/community/` | `app/lib/share_code/conversation_redact.dart`、`app/lib/share_hosted/hosted_client.dart`、`app/lib/forum/`、`app/lib/usage/`、`app/lib/diagnostics/` | `services/share-worker/src/index.ts`、`runtime/bridge/dsh-go-bridge/lib/usage.js`、`infra/forum/` | 导出前必经脱敏打码；托管链接端到端加密（密钥仅在 `#k=`） | `(cd services/share-worker && npm test)` + `(cd app && flutter test test/share/ test/share_code/ test/share_hosted/ test/usage/)` |
| **自更新、打包构建与 CI** | `app/lib/ui/update/update_sheet.dart`、`app/lib/ui/update/update_launch_check.dart`、`app/lib/desktop/ui/first_run.dart`、`app/lib/desktop/ui/desktop_sidebar.dart` | `app/lib/state/update_state.dart`、`app/lib/update/` | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/update/`、`app/windows/runner/windows_installer.cpp`、`app/linux/`、`tooling/build-apk.sh`、`services/share-worker/scripts/publish-release.sh`（验活后 `retain_android.py` 按渠道保留当前和上一版，旧版仅清理 GitHub 归档核验通过的 arm64 APK 和增量包）、`tooling/build-desktop.ps1`、`tooling/build-desktop-linux.sh`、`tooling/build-desktop-macos.sh`、`tooling/desktop/installer.iss`、`tooling/desktop/AppRun`、`tooling/desktop/install-linux.sh`、`tooling/desktop/dsh-go.desktop`、`tooling/dev-run.sh`、`tooling/ios/prepare-engine.sh`、`tooling/ohos/`、`.github/workflows/` | Android `targetSdk=28` + `useLegacyPackaging=true`；Windows 桌面端走 `assets["windows-x64"]` + Inno Setup 静默覆盖重启；macOS 桌面端走 `assets["macos-arm64"]` / `assets["macos-x64"]`，从 `.dmg` 取出新版本原地替换后重开；Linux 桌面端打单文件 AppImage 与便携 `tar.gz`（自带 Node 22.24.0 与非默认插件库，无应用内自更新，`checkable: false`）；iOS 不复用 APK 安装器 | `python3 -m unittest discover -s tooling -p 'test_*.py'` + `(cd app && flutter test test/update/ test/desktop/)` + 看 `CI OK` |
| **多语言文案与用户指南** | 全局 `context.l10n` / `appL10n` | `app/lib/l10n/parts/` → `app/lib/l10n/gen/` | `docs/guide/`（含 `docs/guide/harmony/`）→ `app/assets/skills/dsh-go-guide/` | 内置 6 语（`zh`/`en`/`ja`/`ru`/`es`/`ko`）与三端原生同步，用户指南保持中英（非中文回退英文）；严禁手改生成物 | `python3 app/tool/l10n_merge.py --check && python3 app/tool/guide_sync.py --check` |

插件包管理的引擎侧改动集中在 `runtime/patches/dsh-plugin-manager.diff`。更新在修改 profile 前重新核对已安装版本，并保留锁内的最终 bundle 选择；取消在恢复文件前确认本次启动的进程组已停止，无法确认时保留运行记录并返回失败。

这条垂线的定向验证需要准备好的 `DSH_PREFIX` 和真实 `PNPM_BIN`：`node --expose-internals --test runtime/tests/plugin-update-*.test.mjs` 通过私有 registry 驱动真实包安装与 Loader/HMR；`runtime/tests/plugin-manager-cancel-tree-confirmation/run.py --prefix <runtime> --out <evidence>` 使用真实 Token、Connection、Gateway 与操作服务，但包管理进程是受控测试程序，用于验证取消、恢复和进程组边界。

## 4. 架构护栏、生成链与 CI 分工

### 4.1 六条架构硬护栏

1. **状态单一 Owner 与语言/主题约束**：全局跨页状态一律放在 `app/lib/state/`，UI 仅通过 `ref.read(x.notifier).method()` 修改，不在 `ui/` 新造跨页状态。`appL10n` 非 `InheritedWidget`，widget 内优先用 `context.l10n`，不得在 `initState`/const 中缓存；新增主题维度须同步扩 `app/lib/app.dart` 的 `_themesFor` 缓存键。
2. **`ui/` 依赖方向棘轮**：`app/lib/ui/`（含 `app/lib/desktop/ui/`）可 import 任意目录；**UI 目录以外禁止 import `ui/` 或 `desktop/ui/`**（`app/lib/main.dart` 与 `app/lib/app.dart` 除外）。`app/test/arch/import_direction_test.dart` 维护只减不增的历史白名单，查看当前边运行 `cd app && dart run tool/import_graph.dart --edges`。
3. **生成物禁手改与按序生成链**：严禁手改 `app/lib/l10n/gen/`、`app/assets/skills/`、`sdk/plugin-kit/types/`、`sdk/plugin-kit/lib/bridge/`、`sdk/plugin-kit/lib/messages.json`、`sdk/plugin-kit/test/parity/` 及 `app/tool/make_*.py` 产物。修改输入后运行对应生成器：
   - 界面文案：`app/lib/l10n/parts/`（`*_{zh,en,ja,ru,es,ko}.arb` 同步）→ `python3 app/tool/l10n_merge.py`（校验 `--check`）
   - 用户指南：`docs/guide/`（含 `docs/guide/harmony/`）→ `python3 app/tool/guide_sync.py`（校验 `--check`）
   - 回放查看器：`site/share/` → `python3 app/tool/make_replay_viewer.py`（校验 `--check`）
   - 插件 SDK（按序）：`node sdk/plugin-kit/scripts/gen-types.mjs` → `sync-bridge.mjs` → `sync-messages.mjs` → `gen-parity.mjs` → `gen-controls-parity.mjs` → `sync-skill.mjs`（`(cd sdk/plugin-kit && npm test)` 统一防过期）
4. **三端平台分支与运行时边界**：
   - `androidSystemFeaturesProvider`（`app/lib/state/android_features.dart`）在 iOS 与鸿蒙上均为 `false`；仅鸿蒙分支须判断 `operatingSystemProvider == 'ohos'`，iOS 共用安卓设置项用 `SettingSpot.iosToo`。
   - 鸿蒙改动**不得改变 Android 运行时字节与行为**（门禁 `tooling/ohos/run-gates.sh` 对照主线）；ArkTS 按严格模式写，改 `app/ohos/` 必跑 `tooling/ohos/check-arkts.sh`。
   - 共享 Dart 新增 `MethodChannel` 时须核对三端注册，iOS 侧同步更新 `tooling/ios/CHANNEL_COVERAGE.md` 并跑 `python3 -B tooling/ios/test-channel-contract.py`。
   - 引擎补丁按包收在 `runtime/patches/`、`companion/`、`ohos/`，由 `series` 排序、目录选择目标、`pins.json` 记录前后像；JSONL 删除接缝同时安装 `runtime/session-deletion/core.mjs` 并计入输入指纹。`runtime/bridge/dsh-go-bridge/cordis.patch.yml` 的 `# --- shared rows ---` 是构建切分标记，不可破坏。
   - 引擎补丁走 `runtime/patches/series` + `runtime/patches/pins.json`（必登记 `targetSets`）；会话删除接缝在 `runtime/patches/dsh-session-persistence-jsonl.diff`，与 `runtime/session-deletion/core.mjs` 一起安装、`runtime/bridge/dsh-go-bridge/cordis.patch.yml` 的 `# --- shared rows ---` 是构建切分标记，不可破坏。
   - 执行主机的独立 daemon 内联文件操作与 hunk 实现；维护 `dsh-util-file-operations` / `dsh-fs-patch` 时须同步 `dsh-exec-host` 的 `env.files`，用 `runtime/tests/exec-host-files.test.mjs` 运行真实 daemon/worker。普通远程文件工具发送共享函数源码，既有兼容版本的远端 daemon 仍按上游规则复用。
5. **协议双端对齐与危险操作**：改客户端、Bridge 或插件协议须同时检查对端与旧版本兼容；删除会话、权限、凭据等危险操作以 Host/引擎实际返回为准，失败返回稳定错误码，不静默吞掉；新增 Bridge 路由须同步 `runtime/bridge/dsh-go-bridge/lib/index.js`（分派 + `CAPABILITIES`）、[`docs/design/bridge-contract.md`](design/bridge-contract.md) 与 `packages/dsh_client/`。
6. **真机验证边界与文档防腐烂**：
   - 手机操控、PRoot/直接启动、APK 自更新、iOS 后台持续运行/XCTest/iSH、鸿蒙 HMS/后台/语音/卡片均须真机验证，桌面测试与 CI 不可替代。
   - **补丁不再单建维护合同**：新增或修改 `runtime/patches/` 补丁只维护 `.diff` + `runtime/patches/pins.json` + 对应 `runtime/tests/` 回归测试（在测试顶部简注不变量）与 commit/PR 描述，不再为单个补丁新建维护文档。

### 4.2 CI 工作流分工（`.github/workflows/`）

| 分组 | 工作流 | 职责 |
|---|---|---|
| **通用 CI 与准入** | `ci.yml`、`pr-gate.yml`、`goldens.yml` | PR 按路径筛选 / `main` 全量验证（含文档卫生门禁，看 `CI OK`）、自动关闭外部 PR、手动渲染 golden |
| **Android 运行时与发布** | `runtime.yml`、`tawcroot-compat.yml`、`release-apk.yml`、`phone-delay-benchmark.yml` | rootfs 运行时构建、tawcroot 兼容检查、手动发版 APK、手机操控延迟基准 |
| **iOS 验证** | `ios-compile.yml`、`ios-guest.yml`、`ios-ui-tour.yml` | 模拟器/未签名 IPA 与嵌入式引擎回归、iSH guest 策略与构建、iOS UI 巡检 |
| **HarmonyOS 构建** | `ohos-compile.yml`、`ohos-hap.yml`、`ohos-release-dispatch.yml` | macOS 编译 Dart AOT 产物（监听 `main`/`ohos/**` 等）、公开未签名 HAP 组装、发版派发 |
| **macOS 桌面端构建** | `desktop-macos.yml` | macos-26 上打两种芯片的 `.dmg`，安装 Apple 芯片那份并走查（主机启动、红绿灯、全屏、关窗与退出），截图存产物；推 `macos/**` 分支也会触发 |
| **桌面端构建** | `desktop-linux.yml` | Ubuntu 22.04（glibc 2.35 基线）构建与验收 Linux x64 单文件 AppImage 与便携 `tar.gz`（含 Node 22.24.0、随包插件库、`AppRun`、`dsh-go.desktop`、`install-linux.sh`） |

> 完整本地验证命令见 [`CONTRIBUTING.md`](../CONTRIBUTING.md)。

## 5. 权威活文档索引

> 本节统一登记仓库长期维护的活文档。**`docs/design/` 根目录下的全部一级设计规范均在此登记**；鸿蒙专题规范统一登记在 [`docs/design/harmonyos/README.md`](design/harmonyos/README.md)。

### 5.1 工程、平台、运维与维护参考
- [`CONTRIBUTING.md`](../CONTRIBUTING.md) · [`docs/release.md`](release.md) · [`docs/changelog.md`](changelog.md) — 贡献与验证、发版流程、版本变更记录
- [`docs/i18n.md`](i18n.md)（[`i18n.en.md`](i18n.en.md)）— 界面文案与静态/增量国际化流程
- [`app/ios/README.md`](../app/ios/README.md) · [`tooling/ios/CHANNEL_COVERAGE.md`](../tooling/ios/CHANNEL_COVERAGE.md) · [`tooling/ios/phone-control/UI-CONTRACT.md`](../tooling/ios/phone-control/UI-CONTRACT.md) · [`tooling/ios/phone-self-runner/README.md`](../tooling/ios/phone-self-runner/README.md) — iOS 工程、通道覆盖与手机操控自运行器
- [`app/ohos/README.md`](../app/ohos/README.md) · [`runtime/ohos/README.md`](../runtime/ohos/README.md) · [`tooling/ohos/README.md`](../tooling/ohos/README.md) · [`tooling/ohos/GATES.zh.md`](../tooling/ohos/GATES.zh.md) — 鸿蒙工程、运行时与全量门禁
- [`docs/maintenance/provider-quirks.md`](maintenance/provider-quirks.md) · [`docs/maintenance/runtime-invariants.md`](maintenance/runtime-invariants.md) · [`docs/maintenance/dsh022-saved-preset-migration.md`](maintenance/dsh022-saved-preset-migration.md) — 上游模型兼容怪癖、跨层运行时不变量与历史预设迁移
- [`docs/testing/device-probes.md`](testing/device-probes.md) · [`docs/phone-eval/README.md`](phone-eval/README.md) — 真机探针说明与手机操控评测基准
- [`docs/forum/deploy.md`](forum/deploy.md) · [`docs/ops/workshop-deploy.md`](ops/workshop-deploy.md) · [`services/share-worker/README.md`](../services/share-worker/README.md) · [`services/share-worker/docs/workshop-api.md`](../services/share-worker/docs/workshop-api.md) — 论坛、工坊与 Worker 运维部署

### 5.2 对外用户与生态作者指南
- [`docs/guide/README.md`](guide/README.md) · [`docs/guide/harmony/README.md`](guide/harmony/README.md) — App 双语用户指南（常规版与鸿蒙版，内置教学技能真源）
- [`docs/plugins/README.md`](plugins/README.md) · [`sdk/plugin-kit/README.md`](../sdk/plugin-kit/README.md) · [`market/README.md`](../market/README.md) — 插件作者教程、SDK 手册与插件市场
- [`docs/pets/README.md`](pets/README.md) · [`docs/live2d/README.md`](live2d/README.md) — 宠物包与 Live2D 伙伴素材作者指南
- [`packages/dsh_client/README.md`](../packages/dsh_client/README.md) · [`packages/dsh_remote/README.md`](../packages/dsh_remote/README.md) · [`packages/dsh_tavern/README.md`](../packages/dsh_tavern/README.md) · [`runtime/media/dsh-media/README.md`](../runtime/media/dsh-media/README.md) — 核心包与捆绑插件入口

### 5.3 设计与协议规范登记表（`docs/design/` 全量登记）
- **桥接与原生插件**：
  - [`docs/design/bridge-contract.md`](design/bridge-contract.md) — Bridge `/dsh-go/v1/*` HTTP/WS 协议契约
  - [`docs/design/multi-backend-agents.md`](design/multi-backend-agents.md) — 外部 Agent 的主机所有权、事件顺序、输入与取消、ask_dsh
  - [`docs/design/native-plugins-protocol.md`](design/native-plugins-protocol.md) — 原生插件协议 v1（清单/调用/流/媒体/文件/钩子/存储/主题/画布）
  - [`docs/design/native-plugins-views.md`](design/native-plugins-views.md) — 声明式插件视图 DSL、组件与预算规格
  - [`docs/design/dsh-ui-live-cards.md`](design/dsh-ui-live-cards.md) — 模型交互卡（dsh-ui v2）：本地重算、公式、函数图、题目、表单、计时器与清单
  - [`docs/design/dsh-ui-rich-replies.md`](design/dsh-ui-rich-replies.md) — 可视化回复：流式出卡、散点/雷达/仪表/热力/堆叠图、全屏放大、HTML 小应用（dsh-app）
  - [`docs/design/plugin-seams.md`](design/plugin-seams.md) — 原生插件座位规划、Web 岛屿与插件市场集成
  - [`docs/design/plugin-config.md`](design/plugin-config.md) — 插件配置 Schema 读写与安全字段编辑
- **手机操控与跨端**：
  - [`docs/design/phone-control.md`](design/phone-control.md) — 手机操控安全门、浮层、特权背景屏与技能录放
  - [`docs/design/phone-runtime.md`](design/phone-runtime.md) — 手机操控运行时契约（含 Kotlin 单测解析的可执行 JSON 示例）
  - [`docs/design/desktop.md`](design/desktop.md) — Windows / macOS / Linux 桌面版架构、独立主机、Noise 网关配对、防火墙、GTK3 宿主与宽屏界面
  - [`docs/design/gateway-relay.md`](design/gateway-relay.md) — 桌面网关零知识盲中继（`dsh-go-relay/1`）线协议、可选 STUN/TURN 临时凭据、Docker 与 Cloudflare Workers DO 免费层部署
  - [`docs/design/harmonyos/README.md`](design/harmonyos/README.md) — 鸿蒙宿主、运行时、平台通道与语音专题总索引
- **伙伴、社交、酒馆与桌宠**：
  - [`docs/design/companion.md`](design/companion.md) — 伙伴小屋、记忆、通知留意、常驻与适配契约
  - [`docs/design/companion-social.md`](design/companion-social.md) — 伙伴门廊社交、盲信箱与串门协议
  - [`docs/design/whale-island.md`](design/whale-island.md) — 鲸屿 3D 盒庭与认领机制
  - [`docs/design/roleplay.md`](design/roleplay.md) — 酒馆 Roleplay 兼容、代理与界面规格
  - [`docs/design/pets.md`](design/pets.md) — 桌宠精灵包格式、动作与悬浮交互
- **语音、媒体、外观与动效**：
  - [`docs/design/voice-speech.md`](design/voice-speech.md) — 语音输入、实时通话、TTS/ASR 与流式字幕
  - [`docs/design/media-generation.md`](design/media-generation.md) — 媒体生成模型目录、协议头与预算规格
  - [`docs/design/theme-packs.md`](design/theme-packs.md) — 主题包、字体与外观扩展规格
  - [`docs/design/libraries-fx.md`](design/libraries-fx.md) · [`docs/design/polish-guide.md`](design/polish-guide.md) — 着色器特效库与界面动效/打磨规范
- **分享、工坊、更新与统计**：
  - [`docs/design/sharing.md`](design/sharing.md) — 分享码脱敏导出与端到端加密托管链接
  - [`docs/design/workshop.md`](design/workshop.md) — 创意工坊客户端与 Worker 接口设计
  - [`docs/design/delta-update.md`](design/delta-update.md) — Android 增量更新包与自更新安装校验
  - [`docs/design/usage-metrics.md`](design/usage-metrics.md) — 匿名使用统计日账本与 Worker 上报报表
