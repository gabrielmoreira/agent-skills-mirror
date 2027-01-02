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
| **系统外设与更新** | 悬浮桌宠、桌面小组件、通知监听、常驻保活、APK 自更新（`dsh/update`） | WidgetKit 伙伴卡/灵动岛、可选宠物 PiP、Siri 快捷指令；无 APK 式自更新 | `CompanionFormAbility` 桌面卡片、HMS 分享、系统流式字幕；Dart AOT 由 macOS Actions 编译，Linux 打 HAP。本地 `tooling/ohos/build-hap.sh` 校验运行时归档，`--skeleton` 仅调试界面与 ArkTS |
| **权威参考** | `app/android/app/build.gradle.kts` | [`app/ios/README.md`](../app/ios/README.md)、[`tooling/ios/CHANNEL_COVERAGE.md`](../tooling/ios/CHANNEL_COVERAGE.md) | [`app/ohos/README.md`](../app/ohos/README.md)、[`docs/design/harmonyos/README.md`](design/harmonyos/README.md) |

> 工具链版本以事实源为准：Flutter/Node/Gradle 见 `.github/workflows/ci.yml`，Dart SDK 见 `app/pubspec.yaml`，Riverpod 全手写 `Notifier`/`AsyncNotifier`（无 codegen），OHOS Node 版本见 `runtime/ohos/node-version.json`，上游 DSH 版本见 `runtime/build-runtime.sh` 与 `runtime/locks/`。

## 1. 仓库顶层地图

| 路径 | 职责 | 关键入口 |
|---|---|---|
| `app/lib/` | Flutter 共享界面、状态与业务领域（Dart） | `app/lib/main.dart`、`app/lib/app.dart`、`app/lib/ui/`、`app/lib/state/` |
| `app/android/` | Android Kotlin 原生宿主、PRoot/引擎管理、手机操控、自更新 | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/DshFlutterEngine.kt`、`app/android/app/build.gradle.kts` |
| `app/ios/` | iOS Swift 宿主（SPM）、同进程 NodeMobile、PhoneRunner、WidgetKit | `app/ios/Runner/AppDelegate.swift`、`app/ios/Runner/DshPlugin.swift`、`app/ios/Runner/AppLocalizer.swift`、`app/ios/Runner/EngineChannel.swift` |
| `app/ohos/` | 鸿蒙 ArkTS 宿主工程、C++ N-API 宿主与桌面卡片（Android 不读） | `app/ohos/entry/src/main/ets/entryability/EntryAbility.ets`、`app/ohos/entry/src/main/cpp/` |
| `app/windows/` | Windows（x64）桌面端 Win32 原生宿主（托盘、防火墙提权、剪贴板附件、文件拖拽、安装器桥、WebView2） | `app/windows/runner/main.cpp`、`app/windows/runner/windows_installer.cpp`、`app/windows/runner/windows_dsh_web.cpp` |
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
app/lib/main.dart (帧探针 -> preloadFirstFrame 并行加载语言/LaunchController/LocalPaths/后端 -> Feel.load -> 注册许可与 tavernPageLink -> 唯一 ProviderScope)
  -> app/lib/app.dart (唯一 MaterialApp; _themesFor 缓存 7 键; 首帧后预热 DistortionWave/MetalShader)
  -> app/lib/ui/shell/root_gate.dart (initialOnboardingStep() 单一判据: 本机并行解压 / 远程主机 / 酒馆零运行时)
  -> app/lib/ui/web/mode_home.dart + app/lib/ui/modes/mode_switch.dart (ModeLaunch 三模式: 工作 / 伙伴 / 酒馆)
       ├─ 工作默认首页: HomeShell (ChatScreen + SessionsDrawer + QuickPanel + SystemEntryHost/LinkHost) 或 WebHome (官方 Web)
       └─ 伙伴 / 酒馆: 通过 DistortionWaveRoute 推在首页之上，返回总是落回工作首页
```

- 路由为分散式（页面自行 `Navigator.of(context).push`，转场走 `app/lib/ui/theme/page_transitions.dart`），仅深链（`app/lib/links/page_links.dart`）、设置索引（`app/lib/ui/settings/index/spots.dart`）和功能目录（`app/lib/ui/features/feature_catalog.dart`）有集中表。
- 原生对话由 `app/lib/ui/shell/system_entry_host.dart` 接收 `dshgo://ask?q=…`，只将文本送入当前草稿。目的对话由 App 决定，链接不能指定会话、调用语音或发送消息。
- HAP 以构建标识 `DSH_OHOS_BUILD` 和 `appOperatingSystem` 识别鸿蒙。iOS、鸿蒙的首帧并行预载共用 `StartupTrace.step` 的单项时限，启动页超时后丢弃迟到的遮罩。只有 iOS 上报 `dsh/startup`。鸿蒙本机和 SSH 连接在当前 isolate 读取列表。其他平台的 SSH 连接仅将 `session/list` 交给后台 isolate，通过原有的本地端口转发读取，保留主机地址与会话身份。
- Android 的 `dsh/phone.finishTask` 只在自动返回对话时给 `dsh/shortcuts` 的 `chat` 事件附上 `phoneReturn: true`。Flutter 在入口路由和任务回执到达时复核通话状态，保留刚开始的通话。用户点通知、悬浮条或桌面快捷方式仍按原入口打开。
- Android 的 `dsh/app.setTaskScreenOn` 由当前可见、执行回合中的原生聊天页按需调用。性能设置默认关闭此项。MainActivity 只释放自己设置的视图常亮请求，保留通话的窗口标记。
- `dsh/app` 的 `recentsPreviewHidden` 仅 Android 13 及以上支持，按 Activity 保存最近任务预览开关。Android 的 `recentsTaskHidden` 独立控制主任务卡片，重建 Activity 时按需恢复，不停止前台服务。应用设置文件由 `app_settings_backup.dart` 选择可迁移项，SSH 地址默认排除，不还原凭据、主机信任或命令。
- **平台通道按域分组**（完整覆盖与未实现降级见 `tooling/ios/CHANNEL_COVERAGE.md` 和 `app/ohos/README.md`）：
  - **核心跨端**：`dsh/runtime`（+ `/events`）、`dsh/app`、`dsh/files`、`dsh/media`、`dsh/media_video`、`dsh/native-files`、`dsh/native-media`（+ `/events`）、`dsh/notify`（+ `/actions`、`/taps`）、`dsh/links`、`dsh/share`、`dsh/shortcuts`、`dsh/launch`、`dsh/launch_clip`、`dsh/launcher_icon`、`dsh/islands`、`dsh/performance`（+ `/events`）、`dsh/diagnostics`、`dsh/usage`、`dsh/voice`（+ `/events`）、`dsh/speech`、`dsh/companion_voice`、`dsh/companion_widget`。
  - 内置 DSH Web 的同源 `/api/session.export` 会话树下载由原生导出页确认。原生侧从下载地址提取会话 ID，导出时核对当前连接，沿用 Host 的 ZIP 接口。`dsh/files` 的 `saveToDownloads` 在传入 `chooseLocation: true` 时让用户选择保存位置，再将缓存中的 ZIP 复制过去。取消返回 `cancelled`，写入完成后才清理源文件。未传时沿用 Android 下载目录、iOS 应用文稿目录和鸿蒙系统选点。网页上传仍走文件选择回调。
  - Android 原生会话导出页可直接存入下载目录，也可用同一文件通道另选位置。分享或打开保存窗口前会复核当前页面和主机连接。
  - 内置 DSH Web 每次加载完成后由 `app/lib/ui/web/web_view_page.dart` 注入 `app/assets/web/dsh_web_sidebar.js`。官方插件加载指示器在前台连续 30 秒没有进度时，`DshAppSidebar` 只传回 `pluginBootSlow` 标记，页面继续加载，由用户选择是否重试。
  - **Android 专有/特权**：`dsh/phone`（+ `/events`、`/preview`、`/operator`、`/trace`）、`dsh/update`、`dsh/root`（+ `/events`，插件门控 Root：门控状态、审批策略与 UID 0 PTY）、`dsh/pet_overlay`（iOS 仅支持 PiP 子集）、`dsh/dynamic_color`、`dsh/companion`、`dsh/companion/always_on`、`dsh/companion_embeddings`、`dsh/companion_maps`、`dsh/companion_reminders`、`dsh/companion_screen/state`、`dsh/feel`（iOS 亦有）、`dsh/picture_shortcut`（OHOS 亦有）、`dsh/web-files`（OHOS 亦有），以及 `io.github.ccch1mneyyy.dsh_app/remote_background`。
  - **Android 选中文字**经 `ShareActivity` 接收 `ACTION_PROCESS_TEXT`，只取 `EXTRA_PROCESS_TEXT`，沿用 `dsh/share` 的待发送文字草稿，不改来源应用的选区。网页模式由 `DshWebLink` 等待打开页面的脚本就绪，再按顺序传入目标和草稿。`dsh_web_open.js` 返回的 `DshAppCompose` 回执按 `requestId` 分别确认每次粘贴。
  - Android 的 `dsh/runtime.backupHome` 仅在 Ubuntu 维护模式下可用。默认导出 `/root`，传入 `dshOnly: true` 则只从 `/root/.dsh` 遍历，链接池已删除时跳过失效的模拟硬链接。经用户确认后由系统选择 ZIP 目的地。Android `HomeBackup` 和 `SafHomeArchive` 复用共享目录的维护代次、停机状态和文件访问规则，按文件流式导出，返回保存及跳过数量。取消返回空值。iOS 和鸿蒙不提供这个入口。
  - **Android 文件拖放**沿用 `dsh/share`。收到 `ACTION_DROP` 时，`SharePlugin` 先向 Dart 查询 `dropTarget`，把当前可见原生对话的草稿键跟随复制结果送回 `share`。普通系统分享不带草稿键。Android 的 `ACTION_SEND` 可将字符串参数 `io.github.ccch1mneyyy.dsh_app.extra.SESSION_ID` 作为 `sessionHint` 传给 Dart。启用分享目标选择时，它只在当前主机的会话列表中按 ID 预筛选，用户点选后才写入草稿。
  - **桌面原生通道** `dsh/desktop` 在 Windows 上由 `app/windows/runner/flutter_window.cpp` 接收 `openDshWeb` 与 `closeDshWeb`。仅本机引擎向 InPrivate WebView2 传入当前环回端口、内存会话 Cookie 和页面目标。切换主机或断开连接时关闭窗口。`app/windows/runner/webview2.cmake` 固定 SDK 版本及摘要，运行时使用系统 WebView2。
  - **iOS 专有**：`dsh/guest`（+ `/events`）、`dsh/phone_link`（+ `/events`）、`dsh/startup`（以及 `dsh/phone` 子集）。
  - **HarmonyOS 专有**：`dsh/attachment-files`（酒馆按文档导入时传 `maxImageBytes=0` 保留 PNG 元数据。整库恢复用 `pickArchive` 单选 ZIP，沿用分块复制和回调结束释放临时文件的流程，独立于附件大小限制）、`dsh/authorized-workspaces`、`dsh/paste`、`dsh/secrets`、`dsh/streaming_asr`。

桌面窗口的隐藏和最小化状态由 `app/lib/desktop/window.dart` 的 `withTickerMode` 传给 Flutter 组件树。窗口再次显示时，`agent_chat_screen.dart` 对当前休眠的 Agent 对话只读取历史预览。失焦不暂停动画。

Android 的 `dsh/diagnostics.info` 可在 `device.display` 中附带刷新率设置 `refreshMode`、系统当前报告值 `reportedHz`、同分辨率最高值 `maxHz`、最近请求值 `requestedHz` 和该请求释放前系统报告的 `beforeReleaseHz`（单位 Hz）。窗口按动效开始、空闲和前后台切换采样，未请求或尚未释放时相应值为空。这些值不代表 Flutter 实测绘制帧率。

`dsh/diagnostics` 的 `appErrors` 最多持久化六个源码位置。分离调试符号的发布包仅记录 `virt` 对应的模块内偏移 `aot:0x…`，舍弃绝对地址、进程信息和堆栈中的设备路径。例如，遇到 `aot:0x72b19` 时，使用该版本、该架构的符号文件运行 `llvm-symbolizer --obj=app.symbols 0x72b19`。

`dsh/diagnostics` 的 `processExits` 在 Dart 端按时间升序排列，摘要显示最近三条。Android 11 起用可选布尔字段 `mainProcess` 标记主进程，不传进程名、退出描述或跟踪文件。缺少该字段时进程归属未知。Dart 依据 Android [ApplicationExitInfo](https://developer.android.com/reference/android/app/ApplicationExitInfo#getReason()) 为已知的 `reason` 编号标注 `reasonName`，保留原始编号与 `status`。该记录与引擎子进程的退出码分开解释。

酒馆卡片管理页 `tavern_card_storage_page.dart` 也能从全局诊断进入。`characterStorage()` 只读摘要、文件名和体积，删除仍按角色库的原始文本快照和组聊约束执行。备份与恢复共用原有酒馆入口。

### 2.2 统一连接装配与对话事件流

```mermaid
flowchart LR
    Host["hosts_state.dart (ActiveHostController)"] --> Conn["connection_state.dart (_connectionForHost)"]
    Conn -->|本机| Local["127.0.0.1 token -> cookie (DshHttpCarrier)"]
    Conn -->|SSH| SSH["dartssh2 本地转发 (DshHttpCarrier)"]
    Conn -->|Relay| Relay["dsh_remote: Relay WS + WebRTC + Noise IK (RemoteTunnelCarrier)"]
    Conn -->|DSH Web 直连| Direct["HTTPS / WSS (DshHttpCarrier)"]
    Local & SSH & Relay & Direct --> Carrier["统一 DshCarrier -> DshClient"]
    Carrier -->|POST /api/session/prompt| RPC["DshRpc (unary)"]
    Carrier -->|WS /api/remote.mux $events| Mux["DshMux -> watch() -> ChatTranscript -> ChatState -> ChatRowsCache"]
```

每条 SSH 连接由 `remote/ssh/isolated_ssh_transport.dart` 的独立 isolate 持有网络套接字、协议处理和通道。主 isolate 保留主机密钥确认、重连和稳定的本地监听端口。隧道与命令输出按订阅转发字节流，标准输入等待写入回执。连接退出时释放挂起的调用和流。

SSH 与 Remote 首次连接在发布进度前就登记进行中的请求，重复打开共用一次连接。SSH 隧道已关闭时，迟到的 DSH 登录结果不能发布为已连接。Remote 重连期间再次选择同一主机，继续沿用仍在恢复的客户端和订阅。

Hive 列举主机和介绍配对电脑时沿用主机列表的身份匹配规则。已选中的 Remote 主机和配对电脑公钥一致时，共用当前连接，避免在网关 ID 到达前又拨一次。同名但公钥不同的设备仍各自连接。

同一个 `SecretStore`、同一服务器作用域内，多个 Remote 后端从同一登录记录恢复时共用令牌轮换。新登录提交后，旧登录的刷新和注销不能覆盖新凭据。共享状态使用弱引用，冷启动仍从存储恢复。

Remote 的长历史快照在所有分块解码且流标识校验通过后即可显示。清理回执只约束同一条流的后续事件，不再延迟首帧，也不阻塞其他流。

远程中继断开时，若传输层提供 WebSocket 关闭状态，网络详情和连接诊断会保留数字 `closeCode`。连接历史按状态码区分相邻事件，不记录服务端关闭原文。重试仍由原有错误分类决定。

SSH 连接按主机 ID 和连接参数持有。打开保留开关后，`ssh_retention.dart` 只为已握手的连接保留引用。主机列表读取状态快照，不触发连接。更换连接参数后清空原快照。应用进入后台五分钟后释放额外引用，`DshClient` 记录同一客户端的文件读写，最后一笔传输结束时才释放。主动停止托管 DSH 时先退出连接恢复流程，使用现有 SSH 在远端核对应用的 PID 记录、启动命令和进程归属。已有 DSH 与 agent-host 复用实例不提供此操作。停止后，Hive 等订阅方释放旧客户端。同一配置在本次应用运行中需重新选择主机才能连回，停止期间的选择会等远端操作结束。

当前主机卡片和远程插件共用 `RemoteDshRestart`。操作发起时记录活动主机、SSH 连接和端点，确认后再次核对。重启通过 `sshStoppedProvider` 暂停所有订阅方，保留活动主机和对话。确认原进程退出且仍是同一连接配置后，恢复常规 SSH 启动流程。目标变更或停止失败时只允许手动恢复。外部实例提供手动重启说明。

Windows 启动器退出后，`remote_bootstrap.dart` 通过与 agent-host 共用的回环登录探测验证启动日志中的令牌。只有启动命令相同才会复用已验证的监听端口。此时没有可确认的 PID，端点不标记为托管，启动前也会再次检查是否有实例正在服务。

直连主机由 `direct_hosts_state.dart` 和 `remote/direct/` 管理。地址固定到主机 ID 和挂载路径，允许 HTTPS 或本机回环 HTTP。登录令牌只参与一次 `DshConnection.login`，配置列表保存 ID、名称、地址和离线副本使用的重新登录序号。会话 Cookie 及其完整地址仅写入 `SecretStore`。重开时使用已保存的会话，失效后提示重新登录。`DirectHostLink` 跟随 `DshMux` 的心跳与重连，非本机连接不会同步本机 API Key。直连仅提供原生 DSH 会话，不开放 SSH、AgentHost、WebView 或插件岛的启动凭据。

联网搜索通过 `web/listProviders` 获取当前主机的搜索及抓取服务，收到 `web/providers-changed` 后刷新。两项选择分别写入 `web` 命名空间，旧主机可继续使用双字段开关。

DeepSeek 对话导入由 `packages/dsh_client/lib/src/deepseek_import_api.dart` 提供：`deepSeekImportLimits()` 探测 `deepseekChatImport/limits`，只有精确接口缺失或不支持 HTTP 流的承载返回 null。账户导入和已知长度归档上传通过现有 `DshHttpCarrier`（本机、SSH）访问 `/api/deepseek-chat-import/account` 与 `/api/deepseek-chat-import/archive`，按 NDJSON 解析进度及终末结果；普通 HTTP/权限/业务错误原样暴露。

`RemoteTunnelCarrier` 尚无这两条 HTTP 流式通路，limits 返回 null，强行导入返回 unsupported。取消订阅撤销本次上传来源和响应读取，不回滚 Host 已写成的 Session，也不自动重试导入。

### 2.3 六条贯穿主线与不可破契约

1. **对话流**：UI → `app/lib/state/chat_state.dart`（`autoDispose.family(sessionId)`）→ `DshClient.prompt`（`POST /api/session/prompt`）；下行由引擎 `$events` 经 `DshMux`（首帧必为 `ready`）→ `DshClient.watch()` → `ChatTranscript.apply()` → `ChatState` → `ChatList` + `ChatRowsCache`。
   - Remote 分块传输时，`MuxTransferLink` 在每块校验后上报实际字节数。启用 `includeSyncEvents` 的 `DshClient.watch` 用 `SessionSyncEvent` 将进度绑定到当前订阅和快照。重复同步等待本次下载，`cancelSync` 释放当前订阅与传输，不发送中断回答的指令。取消后重试需要重新下载。
   - 从子代理快照识别父子关系后，`setModelResult` 使用 `subagents/selectModelByUser`，目标是 `childSessionId`。它不改默认模型，失败不降级为父对话操作，结果不确定时需重新读取子对话状态。
   - 多端已读进度由 `session_read_state.dart` 订阅已有连接的 `sessionStatus/follow`。各主机及连接世代独立接收基线，`sessionStatus/mark` 只确认前台页面已展示的完成轮次。仅首次打开时清除已有手动提醒，重连不算再次打开。主机进程重启、旧版协议及没有共享记录的条目沿用本地时间判断。抽屉预览不激活对话。
   - 失败回合继续：`session/control` → 共享 `SessionControlHub` → `SessionPanelsController` → `ChatState.conversationContinuation`；control 变化不重启 follow，延迟的 follow 快照不覆盖实时资格。`DshClient.continueConversation` 经 `conversation_continuation_api.dart` 发送空 `session/prompt`，主机复核队列与可继续性，拒绝仍保留原错误。
   - *不变量*：业务错误走 HTTP 200 + `result.ok:false`（区分 `DshRemoteException` 与管道故障 `DshCarrierRefusedException`）；每世代先快照、durable 事件 `seq` 严格连续；审批/提问经 `$events/result` 应答并按 `eventId` 去重，发送结果未知重发复用 `requestId`。**流式性能红线**：`ChatScreen.build` 仅 watch 单个 `select` 元组，全量 `ChatState` 仅在 `ChatList.build` watch；`ChatRowsCache` 仅 draft 变化不清 `_built`；抽屉滑动时聊天不得重建。
   - `packages/dsh_client/lib/src/session_api.dart` 的历史页只属于发起请求的连接。重连后可以立即订阅新快照，旧页迟到不再推进进度。分叉首次落盘由 `runtime/patches/dsh-session-persistence-jsonl.diff` 按完整事件分帧，单条大事件不拆分，文件同步后再发布。
   - DSH Remote 的传输偏好由 `app/lib/remote/relay/dsh_remote_backend.dart` 在连接时应用。可选 `cellularRelay` 仅对蜂窝网络使用服务器中继，Wi-Fi、以太网及网络未知时沿用选定的连接方式。切换偏好不会中断正在使用的连接。网络详情可展开直连协商步骤。首次发出和收到 host 类型 ICE 候选时只记录时间，不写入地址或 SDP。回退到 TURN 或 Relay 后保留本次直连的记录，候选出现本身不代表网络可达。
   - OpenAI 兼容渠道可在表单指定 system 角色。`packages/dsh_client/lib/src/providers_api.dart` 只设置 `compat.supportsDeveloperRole=false`，恢复自动时只移除此字段，保留主机其他兼容项。
2. **原生插件流**：宿主插件按 `sdk/plugin-kit` 契约注册 → `runtime/bridge/dsh-go-bridge/lib/index.js` 暴露 `/dsh-go/v1/{capabilities,inventory,occupancy,contributions,views,invoke,assets,stream,media,files,plugin-config}`（统一错误 `{error:{code,message}}`，未知路由 404 `route-not-found` 作为旧桥降级判据）→ `app/lib/plugins/native/` 与 `app/lib/plugins/seams/`（`cordis` / `dsh_ui_panel` / `pet` / `schema_config` 适配器 + `seat_planner`）→ 渲染于 `app/lib/ui/chat/dsh_ui/` 及 `app/lib/ui/plugins/`（含 `islands/` WebView 沙箱）。插件状态条可通过 `composer.strip` 的 `shape: "ring"` 选择圆环，进度随数据流更新，旧客户端继续显示文字。聊天工具卡由 `app/lib/ui/chat/tool_view.dart` 读取。没有 `dsh-go/view` 时，`app/lib/ui/chat/dsh_ui/intelligent_ui_card.dart` 可把 Intelligent UI 的静态 `ui_render` 或 `ui_compose` 快照转换为只读原生卡，无需加载插件脚本。 状态条 `composer.strip` 的 `segments` 由桥接统一清洗，`DshGoStrip` 与 `app/lib/ui/plugins/native/composer_strip.dart` 负责原生单行排版，保留旧版 `text`。
   - `app/lib/plugins/seams/seat_preferences.dart` 按主机和插件保存对话中的网页入口显隐，不停用主机插件，也不影响独立的原生入口。安装成功后 `installed_plugins.dart` 重新读取主机列表。市场缓存与来源配对，缓存损坏时重新获取索引。
   - `app/lib/state/engine_settings/schema_sections.dart` 统一判断条件可见性。插件可以给同级渠道和模型字段添加选择器，原生页保留手填，写入方式见 [插件配置](design/plugin-config.md)。
   - `app/lib/state/token_prices.dart` 按主机类型、主机 ID、渠道和模型保存本地估算单价。只在可确定单一来源的用量上套用单价。模型列表的隐藏偏好也按主机和渠道保存，搜索仍保留恢复入口。
   - `app/lib/ui/settings/app_storage_section.dart` 通过 `dsh/diagnostics` 的 `appStorage` 在 Android 按需读取本应用 UID 的存储用量。缓存是数据的一部分，页面不重复累加，也不将此查询加入诊断导出。 可选的 `openDeletedBytes` 只统计同一 UID 在应用数据分区内仍打开、已删除的普通文件，按 inode 去重后估算实际占用。后台线程读取文件描述符元数据，不读取文件名或内容。
   - *`ui.json` 现状*：`app/lib/ui_config/` 解析完整，当前主要消费点为 `theme.mode`、`composer.quickActions`、`hide.pluginCapsule`、`hide.companionRow`（仅隐藏会话侧栏的小屋入口）、`plugins.seats`、`density`（原生 DSH 对话消息间距）（改 parser 前先搜 provider 消费者；`app/assets/skills/dsh-go-ui/schema.json` 须与 `app/lib/ui_config/ui_config_schema.dart` 同步）。支持项说明维护在 `docs/ui-skill/SKILL.md`，通过 `app/tool/guide_sync.py` 同步到 `dsh-go-ui`，保留同目录的校验器、示例和清单。
3. **手机操控流**：引擎发出 MCP 工具调用 → 三端分叉执行并按任务所有者结算，**失败结果不自动跨路线重放**：
   - Android：`PhoneGuest.kt` 写入 `/opt/dsh-app/phone/{relay.cjs,phone.patch.yml}` 挂载 MCP → `McpServer`/`PhonePlugin`（`dsh/phone`）→ `PhoneCore`/`PhoneTasks` → **`SafetyGate`（最终审批门）** → `a11y/`（无障碍+OCR+浮层）/ `background/`（Shizuku/ADB 虚拟屏）/ `shell/`。`dsh/phone` 的 `status` 通过可选字段 `confirmMode` 提供已配置的屏幕确认方式。诊断只采集 `ask`、`task` 或 `always`，不读取应用名单，也不表示某次操作已获授权。诊断预设按 `/opt/dsh` 中实际安装的包选择原生工具注册器或旧执行器，升级与回退均保留禁用继承工具、完整 persona 和不注入运行时上下文的约束。
   - Android 后台屏的 `background.viewport` 继续使用 v1，`device: true` 和 `deviceLandscape: true` 分别表示可选择 `device`（跟随主屏）和 `deviceLandscape`（按主屏比例横屏）。新建屏幕时，横屏需特权端探测返回 `viewportVersion=1`，跟随主屏还需 `deviceViewportVersion=1`，按主屏比例横屏再检查同一次探测的 `deviceLandscapeViewportVersion=1`。特权端只在创建时采样默认显示器的像素和密度，按既有短边 1080 和长宽比 3 的预算调整。横屏比例预设将长边作为宽度，密度不受转向影响。固定预设、运行中的后台屏及自检屏不读取主屏尺寸。设置页通过 Flutter 当前显示器尺寸估算预览，不传递自选尺寸或改变已有屏幕。
   - Android 的 `A11yKeeper` 在手机操控已开启、用户未暂停、授予 `WRITE_SECURE_SETTINGS` 且本服务缺失时，重新读取并追加自己的条目，保留系统总开关和其他服务。`dsh/phone` 状态中的可选字段 `a11yKeeper.userId` 为当前 Android 用户编号，与授权命令一致。写入后回读当前用户的启用列表，确认服务已列出才等待系统绑定。已列出但未连接时，首次观察后的 10 秒内，主屏任务可等待系统绑定，单次最多等待 3 秒。之后请用户从设置页手动重开。暂停期间撤销授权，仍可手动解除暂停并进入系统设置。
   - Android 设置页分开显示无障碍开关与服务连接。输入接收探针只展示校验过的失败阶段、异常类别和耗时。后台屏预览绑定打开时的任务，收到保护状态或流结束时释放画面。`background.preview.hd` 为可选设置，`setBackgroundPreviewHd` 只调整清晰度。应用内预览可请求 540 × 1200，未开启或仅悬浮窗可见时请求 360 × 800。横屏交换宽高，单帧超过 128 KiB 时高清回退标清，共用原有的每秒 5 帧上限和可见性检查。手机操控页只提供已开启预览且明确占有后台屏的任务入口。`dsh/phone/preview` 对不可用画面补充可选的 `reason`，仅传递 `blackFrame`、`frameTooLarge`、`captureFailed`，不附带像素。后台屏状态读取失败时允许单独重试。Android Shell 与后台屏在插件工作线程上向 Shizuku 发起显式授权申请，提交失败时立即回执，提交成功仍以独立的权限状态为准。两者分别持有各自的 `ShizukuServiceWait`，区分绑定未派发、服务未应答、断开和主动取消。Android Shell 通过 `shizukuBindTimeout` 报告等待用户服务超时，此时命令尚未启动。读屏测试结果仅在请求页面仍在前台且总开关开启时展示。操作记录按最近一次读取请求更新，区分读取失败和空列表。
   - iOS：`runtime/ios/phone/`（+ `browser/`、`system/`）→ `IOSPhoneBridge`/`IOSPhoneRunner` + `IOSPhoneTaskConsent`（首次前台授权最长 30 分钟；离屏尝试 iOS 26 `ContinuedRun`）→ CoreDevice 或签名独立 `PhoneRunner/`（XCTest）。空闲时 `/claim` 最多等 2 秒，有动作就唤醒客户端按最新前后台状态领取。执行中仍每 500 毫秒查一次 `/status`。
   - HarmonyOS：`app/ohos/entry/src/main/ets/phone/` 系统操作（应用/系统页/提醒/剪贴板），无跨 App 读屏。
   - Android caller 扩展按运行时 manifest 的 `dsh-mcp-client.diff`（兼容旧 caller 补丁名）启用，再与 MCP 服务端协商。工具批次捕获 Agent/turn，PTC 嵌套调用保留父目标和取消信号；仅未确认的 run-end 请求可重试，已接纳工具调用不重放。对应 `runtime/tests/phone-caller-context.test.mjs`、`runtime/tests/phone-caller-batch.mjs`。
4. **伙伴 / 门廊社交 / 鲸屿流**：`app/lib/ui/companion/` + `app/lib/ui/whale_island/` → `app/lib/state/companion_agent_state.dart` + `app/lib/companion/`（代理、记忆/本地 ONNX 向量、通知留意、常驻、提醒、地图、屏幕观察、`social/` 门廊串门）+ `app/lib/whale_island/`（3D 盒庭离线本地服务）↔ Bridge `/dsh-go/v1/companion/*`（状态/事件/记忆/召回/signals/tasks/prompt-context/restore-model/phone-memory/screen-lines/usage/session-tools/auxiliary/lookup）↔ `services/share-worker`（`/api/fish/v1/*` 盲信箱、`/f` 配对页、`/api/ocean/v1/pulse` 海洋脉冲、`/api/island/*` 鲸屿认领）↔ 三端桌面卡片/小组件。
5. **多主机与远程传输流**：`app/lib/state/hosts_state.dart` + `app/lib/state/connection_state.dart` 统一收口到 `activeConnectionProvider`。登录、设备身份与刷新留在账号主站；`RemoteAccount` 校验 Host 后按目标发现网关，控制 WS 和 TURN 凭据走同一入口。精确迁移提示先于旧租约恢复，旧站仍可使用主站。
   - **隧道调用**：`packages/dsh_remote/lib/src/carrier/remote_endpoints.dart` 分开一次调用、订阅与允许重读的端点。只有明确只读请求在 Host 响应超限后可重读；附件先选会话回执或工作区路径，结果未知不切路重传。大消息按 Noise 会话协商，文件二进制读、下载和 1 MiB 分块分别判断能力。
   - `packages/dsh_client/lib/src/workspace_location.dart` 按会话投影解析执行主机和绝对路径。工作区读取与订阅沿用旧版 `path`，主机为 0.4.0-rc.1 及以上或明确拒绝旧参数并要求 `location` 时改用新格式。只记住当前连接的参数格式，分块读取时沿用同一文件位置。
   - **会话**：`listSessions()` 保留全量，同一就绪连接上相同筛选的并发读取共用一次请求；历史分页按主机版本使用 `session/events`（0.3.0-rc.3 起）或 `session/page`，只在明确缺少端点时切换。读取会话或订阅历史遇到主机确认的日志损坏时，返回 `session/corrupt` 并保留原记录。当前引擎不支持日志格式或日志要求的特性时，返回 `session/format-unsupported`。两者均停止自动重试。`app/lib/state/session_list_refresh.dart` 在缺事件时仅前台可见且就绪的列表补读。`app/lib/state/chat_compaction.dart` 以原请求 ID 恢复普通 `/compact`，取得操作 ID 后只查状态或主动取消。
   - **备份与网页**：`RemoteSessionTransfer` 通过 `session.transfer.*` 导入，`app/lib/remote/session_backup/backup_store.dart` 加密保存成功或待核对的部分结果。用户选择单条远程 DSH 对话后，`offline_history.dart` 通过 `session/projections` 和历史分页按主机、工作区、会话及已存序号手动更新加密文本副本。`offline_chat_page.dart` 只读取本地提问与回复，不请求附件或启动会话。`RemoteDshWeb` 使用当前 Noise 的 `dsh.web.open` 分配的 HTTPS 根地址，`app/lib/ui/remote/remote_web/` 按协议、主机与端口同源换票和导航；票据禁入 URL、日志或持久化。
   - **已登录设备**：`packages/dsh_client/lib/src/device_hub_api.dart` 通过 `deviceHub/list`、`deviceHub/requestLogout` 与 `deviceHub/presence` 读取设备、请求各凭据签发者注销和订阅在线状态；同一 API 经 HTTP 或 `RemoteTunnelCarrier` 传输。端点缺失或远程隧道明确返回 `METHOD_NOT_ALLOWED` 时隐藏设备能力，本机/直连的同码错误以及权限、临时错误保持可见；注销不乐观删除行，未知结果及响应过大均不自动重放。取消订阅直接关闭本次逻辑流，重连由调用方决定。
6. **语音 / 媒体 & 本地引擎生命周期**：
   - 语音：`app/lib/ui/speech/` + `app/lib/ui/chat/voice/` → `app/lib/speech/` + `app/lib/voice/` + `app/lib/state/streaming_asr_state.dart` ↔ 原生 `dsh/voice`、`dsh/speech`（OHOS 另有 `dsh/streaming_asr`）与 Bridge `/dsh-go/v1/speech/{tts,asr}`。Android 在诊断页经同一通道的 `checkMicrophone` 和 `cancelMicrophoneCheck` 短时检测采样率及信号状态，不传递音频。
   - 媒体生成：`runtime/media/dsh-media/` ↔ `app/lib/state/media_generation.dart`。
   - Android 可选构建 `tooling/build-apk.sh --remote-only` 令 Gradle 同时移除两种 ABI 的本机运行时和启动辅助库。`RuntimeController` 通过 `dsh/runtime` 的 `remoteOnly: true` 表明构建方式，原版缺清单仍报告错误。`RootGate` 遇到没有活动远程主机的精简包显示主机列表，保留原引导进度和本机数据。更新渠道仍提供完整版，未设置偏好时默认不自动检查。
   - `--remote-chat` 额外传入 `DSH_REMOTE_CHAT=true`。Gradle 为两种 ABI 叠加 `src/remoteChat/AndroidManifest.xml` 并追加 `.chat` 包名后缀，`DshFlutterEngine` 跳过设备控制和安装插件。Dart 的 `androidSystemFeaturesProvider` 隐藏对应入口，WebRTC 按操作系统单独判断。
   - **本地引擎唯一事实源在原生层**（Android `RuntimeController.kt` / iOS `EngineChannel.swift` / OHOS `RuntimeController.ets`）；Dart `app/lib/runtime/runtime_state.dart` 仅镜像 `dsh/runtime/events`。Android 诊断页用 `dsh/runtime.setStartupTimeoutMinutes` 传入 `minutes`，`getStatus` 和诊断信息返回 `startupTimeoutMinutes`。启动时选用 3、5 或 10 分钟等待连接信息，后续端口等待独立计时。Android 诊断页通过 `dsh/runtime.setGuestDns` 的 `servers` 传递最多三个 IPv4 或 IPv6 地址的原始字节，空列表恢复跟随网络。`getStatus.guestDns` 返回手动地址列表，旧端缺少此字段时隐藏入口。原生工作线程在启动或修改设置时原子替换引擎 DNS 配置，网络回调执行时先检查当前设置。Android 分层升级由 `RuntimeInstaller.kt` + `EngineUpgrade.kt`（`ENGINE_PATHS` 须与 `runtime/lib/rtbuild.py` 一致）事务替换引擎层并保留用户 `/root`。
   - Android 的 `LaunchStart` 在后台并行准备设备特征和引擎安装状态，回到主线程后再核对停止请求与启动条件。`DshProcess` 在实际创建进程时记录耗时。若仍在启动，`RuntimeController` 此时发布一次已有的 `launchSpawned` 状态。界面等待当前进程报告就绪，旧启动失败记录不会触发就绪提示。等待引擎启动信号超时时，`SafePolicy` 不把应用主动结束子进程产生的退出码作为 tawcroot 故障依据，独立的启动器或崩溃证据仍按原分类处理。Android 运行时清单中的 `launch.shimSha256` 来自 `runtime/lib/rtbuild.py` 打包的脚本。PRoot 和 tawcroot 启动前，`EngineShim.kt` 仅为内容仍匹配该摘要的原始 `/usr/local/bin/dsh` 恢复丢失的所有者执行位。旧 Direct 配置保留同路径绑定时，`TawcrootLaunch.kt` 只在客体创建绑定点的上级目录，供 Node 逐级解析原生模块路径。
   - Android 的 PRoot 在 Linux 3.18、4.4 上使用标准跟踪。其他内核若当前 PRoot 在就绪前向标准错误输出 `handle_tracee_event` 的 `IS_IN_SYSENTER` 断言并异常退出，同一运行时版本、ABI 和内核版本的后续 PRoot 启动也使用标准跟踪。此选择只影响 PRoot 自身，不修改 Android 系统策略，不触发额外重启。
   - 默认自动启动本机引擎时，Android 的 `PerformancePolicy` 先检查远端恢复偏好，`RootGate` 待活动主机恢复后再决定是否启动。用户明确设置的开关优先，切到远程主机不会停止已运行的引擎。若当前进程记录了同版 tawcroot 退出并切回兼容模式，`dsh/runtime` 的 `tawcFallbackExitCode` 提供当时的退出码。
   - Android 的 `RuntimeInstaller` 按字节检查安装空间。空间不足时在原有启动错误中返回 `runtime_storage_insufficient:<所需 MiB>,<可用 MiB>`，前者向上取整，后者向下取整。`engine_status.dart` 按应用语言提示。
   - Android 的 `PerformancePolicy` 在本机引擎启动时读取 `performance.engine_heap_cap`。手动档只可下调基于设备内存的 V8 老生代预算，保留显式 `NODE_OPTIONS` 与清单内已指定的堆上限。
   - Android 的 `dsh/diagnostics.appProcessMemory` 在诊断页与手动 ZIP 导出时采样。本机引擎运行时，`RuntimeProcessOwnership` 按 UID 和运行时目录确认归属，在同一份进程快照中用启动脚本的 PID 区分主引擎与其他进程，按系统页大小换算可选的 `engineRssKb` 和 `helpersRssKb`。只返回 KiB 数值，自动报告不采集。性能页释放引擎复用本机停止确认。
   - 本机引擎页的代理保存在设备偏好 `engine.network_proxy`。`PerformancePolicy` 仅在 Android 普通启动时为本次引擎进程补入大小写两套 `HTTP_PROXY`、`HTTPS_PROXY`，保留显式传入值和 `NO_PROXY`。不修改引擎目录中的 `.env` 或远程主机。
   - Android 默认允许本机引擎在最近任务卡片被移除后继续运行。用户在引擎页开启「划掉任务时停止本机引擎」后，`DshService.onTaskRemoved` 调用 `RuntimeController`，由 `RuntimeServiceRecovery` 撤销本次启动的恢复信息，并用当前代次和所有者校验停止请求。普通切后台和锁屏不触发此设置。Android 引擎页也可在 `starting` 阶段确认停止，沿用现有 `stop` 调用撤销恢复计划，不发起下一次启动。
   - Android 本机启动的 `dsh` shim 与 Direct 主进程 preload 在 CLI 读 profile 前共用 `runtime/boot/local-web.mjs`，仅向 profile 末尾补入缺失的官方执行主机套件；本机 overlay 的 bridge row 同时启用 `appExecHosts`。普通 web profile 保留已有套件顺序和其他字段；安全模式仍由官方初始化器重建隔离的救援 profile，再执行同一追加步骤。启动准备不受 boot cache 开关影响。Android 安全模式的 `SafeMode.kt` 在救援配置上禁用依赖插件管理服务的预设，默认选用 Minimal。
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
| `session/list`、`session/projections` 中的 `dshGoCompanionPhoneOwnership`（可选布尔值，只表示可否接管，不传手机记忆归属详情） | `runtime/bridge/dsh-go-bridge/lib/companion/phone-ownership.js` | `app/lib/ui/companion/companion_session_bind_sheet.dart` |
| `/companion`（记忆/召回/signals/tasks/prompt-context/screen-lines/usage/session-tools/auxiliary/lookup） | `runtime/bridge/dsh-go-bridge/lib/companion/routes.js`、`runtime/bridge/dsh-go-bridge/lib/companion/task-routes.js` | `packages/dsh_client/lib/src/companion_api.dart`、`app/lib/companion/` |
| `/usage/collect`（POST，仅 loopback） | `runtime/bridge/dsh-go-bridge/lib/usage.js` | `app/lib/usage/usage_stats.dart` |

`runtime/agent-host/` 提供独立的 `dsh-go-agents serve` 入口，直接持有 AgentHub；连接关闭解除观察，会话是否回收由主机的空闲策略决定。服务仅监听指定 host，启动输出登录 URL，HTTP/WS 使用自己的 cookie 或 Bearer 鉴权；WS 只接受同源或无 Origin 请求。手机本机的 hub 挂在桥里，电脑上的是这个独立主机，同一台机器上只有一种（见 [独立 Agent 主机](design/agent-host.md)）。App 经 SSH 安装并直连它：`app/lib/remote/ssh/agent_host_package.dart`（随 App 带的程序文件，`runtime/agent-host` 本身就是资源包）、`agent_host_link.dart`（查找、安装、启动、转发）、`app/lib/state/agent_host_state.dart`（开关、自动更新）、`app/lib/ui/remote/agent_host_card.dart`；接上后 `DshClient.agentHost` 让所有外部 Agent 请求改走它。回归见 `runtime/tests/agent-host-service.test.mjs`、`agent-host-instance.test.mjs` 和 `app/test/remote/agent_host_*_test.dart`。

独立主机与桥在加载外部助手目录时把 MiniMax Code 追加到内置 ACP 预设。检测、命令路径覆盖和安装后验证沿用主机流程，运行命令为 `mcode acp`。自定义条目保持独立。ACP 本地别名按设备上的主机、SSH 目标和后端区分，只覆盖抽屉和会话内标题，不写入主机目录、转录或分享内容。

桥的主机终端由 `runtime/bridge/dsh-go-bridge/lib/terminals/{mount,engine,host-manager,remote}.js` 独立持有，经公开 `subprocess.spawnTerminal` 创建 PTY，DSH 会话终端路径保持原有配额。Host 池只读当前 terminalController 的公开有效配置，共用上限数值和空闲回收规则；`hostTerminal/*` 的 follow 与有序 write/resize 由桥注册，协议见 [主机终端](design/bridge-contract.md#主机终端)。HTTP 能力数组按可用性追加 `host-terminal`，Relay 通过 `hostTerminal/capabilities` 查当前状态。BrowserTerminal、TerminalRetention 和 shell 解析在运行时经 `profileContext.installAnchor` 从本机引擎的 `@deepseek-ai/dsh-api-terminal-controller/src/*` 加载（`terminals/engine.js`），桥里不带引擎代码；加载不到就不报能力。回归入口为 `runtime/tests/bridge-host-terminal-*.test.mjs`、`bridge-http-errors.test.mjs` 和 `agent-host-service.test.mjs`；实际 Relay allowlist 由部署方放行。

外部 agent 的 live 列表提供 `startedAt`、`lastActive`（毫秒时间戳）与 `clients`（观察者数）；`startedAt` 是本次 live 实例的创建时间。`close-all {backend?}` 关闭调用时匹配的所有 live，包括忙会话，等待这些实例的清理后返回 `{closed:n}`；单个 `close {key}` 保持原行为。完整语义见 [桥契约](design/bridge-contract.md#外部-agent-会话状态与批量关闭)，回归见 `runtime/tests/agent-host-session-controls.test.mjs`。

`AgentChannel` 按会话键、feed 地址与 `instanceId` 复用历史。已经结束或被替换的进程会释放旧订阅。最多缓存最近离开的四个会话历史，活动订阅不占用这个额度。首批历史包含关闭事件、订阅目标消失或旧版 Remote watch 返回 `not-live` 时，统一走 `agent-backends/not-live` 的历史预览分支。主动退出后到达的 attach 响应不能重新建立订阅。

外部 Agent 的 `model-menu` 命令通过现有会话通道按 `backend` 读取主机的 `agent-menus.json`。清单只有模型、模式和思考深度的候选项。主机按启动时的命令路径和当前渠道区分清单，不同步当前选择、授权、会话指令或草稿。不带 `discover` 时只返回记住的清单，新对话的选择面板仅在本机尚无记录时这样查询，没有可用清单时用户仍可主动启动空会话读取。带 `discover: true` 时主机没有清单就自己去问（`agents/model-discovery.js`），不向模型发消息，也不触发登录。`backend` 写成 `codex@主机` 时转问蜂巢里的另一台设备。各后端的做法和错误码见 [桥契约](design/bridge-contract.md#外部-agent-可选项清单)，回归见 `runtime/tests/agent-host-model-discovery.test.mjs`。

蜂巢里给任一设备上的 Agent 选模型、思考深度和权限模式，用 `app/lib/state/hive_model_menu.dart`：直连设备走它自己的连接，只经别的主机可达的设备由那台主机按 `agent@node` 转问，都带 `discover: true`。设备离线或版本太旧时给空值，登录、安装、超时等失败带稳定错误码；蜂巢状态刷新不会重问，只有连接方式变化、切换渠道或用户手动刷新才会。回归见 `app/test/hive/hive_model_menu_test.dart`。

外部 Agent 的活跃会话用 `workspaceFiles: true` 声明文件浏览能力。App 通过原通道发送 `workspace-file`，只读列目录、搜文件名、读元数据、文本或分片字节。Hub 依据 `key` 与 `instanceId` 选取当前进程，工作目录完全取自主机。请求路径和解析符号链接后的路径均须在目录内，隐藏文件和常见凭据不参与；例外是 App 自己传到 `.dsh-go/uploads/` 的文件，可按路径逐个读取，供消息里的文件卡片打开。App 按主机、对话与实例隔离文件浏览器、预览、分享和保存，切换后旧请求失效。详见 `agents/workspace-files.js` 和 `app/lib/state/agent_workspace.dart`。

外部 agent 会话目录的 WS `sessions` 命令可用 `cached:true` 先取最近成功值，再由原通道接收后台刷新结果；缓存归 hub，通知归请求通道，旧值回包先于刷新推送。HTTP 与 Remote 保持现读；范围、失效与关闭规则见 [目录缓存契约](design/bridge-contract.md#外部-agent-会话目录缓存)。两个入口的 hub、命令校验和 WS 处理保持同一语义；回归见 `runtime/tests/agent-host-catalog-cache.test.mjs` 与 `agent-host-catalog-lifecycle.test.mjs`。

两份外部 Agent 后端由 `node runtime/lib/vendor-agent-backends.mjs --tui <dsh-TUI 检出目录>` 同时生成，加 `--check` 核对版本。脚本对临时副本应用 `runtime/lib/agent-backends.patch`，保留上游检出目录不变。ACP 目录查询优先借用同一后端目录、可执行版本和启动环境的活跃连接，冷启动与分页合计最多 45 秒。回归见 `runtime/tests/agent-host-catalog-lifecycle.test.mjs` 和 `runtime/tests/agent-host-vendored.test.mjs`。

Codex 自定义渠道在新建或恢复会话时由两份 `lib/agents/codex-models.js` 读取渠道 `/models` 或手填的 `DSH_GO_CODEX_MODEL_WINDOWS`（可在渠道高级配置中逐模型编辑输入上限），在当前 CLI 的内置目录上补充缺失模型。子进程的 `CODEX_HOME` 或用户目录下已有 `model_catalog_json` 时优先使用用户配置。`channel-use` 的可选字段 `catalogRestartRequired` 表示网关已切换，但运行中的 Codex 须重启才能重新加载目录。目录按内容写入 Host 数据目录，在启动参数中传给 app-server。对应验证见 `runtime/tests/agent-host-codex-models.test.mjs`。

Antigravity 网关渠道的 `activeChannel.fallbackModel` 是首选渠道未匹配模型时的默认值。显式默认槽位优先，跨协议转换才默认使用渠道第一个模型。该字段只用于解释模型菜单，不重写 ACP 选项 ID，也不代表故障转移后的实际用量。

Agent 切换模型的 `model` 响应可以携带 `effort`，其中 `current` 和 `levels` 取自切换后的后端。只有主机声明 `sessionFork` 时，才可在空闲时通过 `AgentChannel.forkSession(key)` 调用 `session-fork`。同一连接上同一对话的并发点击共用一次请求，返回 `backendId` 与 `sessionId`，当前窗口仍留在原对话。旧版的 `fork` 字段只说明后端能力。

Codex 目录声明归档能力时，AgentHub 公布 `canArchiveSessions`。Dart 的 `AgentChannel.archiveSession` 经 `session-archive` 传入 backend、sessionId 及可选 cwd，两份 `lib/agents/commands.js` 共用同一语义。Hub 将归档与打开会话串行处理，拒绝仍在挂载的会话，调用目录的 `thread/archive` 后清除各个 cwd 下的历史缓存。

独立主机和内置桥接仅对自己安装的 Claude SDK 公布 `canRemoveComponent`。确认卸载时，`AgentChannel.removeComponent` 发送 `remove-component`。主机复用会话启动队列，确认没有该后端的活动会话、登录或安装任务，仅清理私有安装目录内的 `node_modules`，重置模块和扫描缓存。登录配置、外部 CLI、历史目录和全局安装包不在卸载范围内。

Claude 目录同时提供查询和删除时，主机通过 `canDeleteSessions` 公布删除能力。Dart 的 `AgentChannel.deleteSession` 通过独立的 `session-delete` 发送后端、会话 ID 和项目目录。两份主机均复用打开会话的队列，拒绝仍挂载的会话，通过目录核对 ID 和路径后才调用 SDK 的 `deleteSession`。确认后清除各目录缓存。归档和删除能力互不推断。仅本机隐藏的 ID 单独按主机、SSH 目标和后端保存在偏好中，不改动主机上的目录。

独立主机的 `acp:dsh` 会话先由 `lib/agents/catalog-filter.js` 读取投影缓存。缺失的标题和时间、预览及 ACP 恢复时未回放的历史由 `lib/agents/dsh-history.js` 只读本机 DSH v4 日志补齐，见 `runtime/tests/agent-host-dsh-history.test.mjs`。托管 Web 的探测与复用见 `runtime/agent-host/lib/dsh.js` 和 `runtime/tests/agent-host-dsh.test.mjs`。

外部 agent 的资源默认值在 hub 构造时按宿主启动标记选择：`DSH_GO_RUNTIME_ROOT`（Android）或 `DSH_GO_OHOS_NATIVE_LIBRARY_DIR`（OHOS/iOS）非空时，最多 2 个会话、空闲阈值 10 分钟；电脑仍为 4 个、30 分钟。owner 可通过 `settings` 读取和保存 `idleMinutes` / `maxLive`，数据由两份 `agents/session-settings.js` 存在各自 host 的数据目录，保存成功后应用；新开会话先读取保存的限制，调低 `maxLive` 不直接关闭已有忙会话，见 [资源设置契约](design/bridge-contract.md#外部-agent-资源设置)。手机 ACP 后端的检测等待上限为 45 秒，其他检测仍为 20 秒；这是主机等待上限，超时不表示已终止后端探测。非零阈值每 60 秒检查，仅处理无观察者且 idle/disposed 的会话；0 在空闲且无人观察时立即关闭，包括第一次 attach 前的空档。满了再开新会话时先关最久没动的空闲会话，旧实例清理完才复用容量。此策略依据实际承载 hub 的宿主，与观察者 App 的平台无关；回归见 `runtime/tests/agent-host-settings.test.mjs`、`runtime/tests/agent-host-limits.test.mjs`、`runtime/tests/agent-host-phone-defaults.test.mjs`。

`ask_dsh` 的 MCP 配置在外部 agent 打开时提供；首次打开的调用标识绑定到公开 hub key，同一 Hub 中关闭后恢复继续使用它，host 重启不保留此映射。同一 Hub 会话的稳定 MCP key 上的调用依次执行，默认续用该 key 上次用过的 DSH 会话，显式 `session_id` 会成为之后的默认。DSH 会话有运行中的回合、排队或待审批的输入时，新问题返回 busy，空 prompt 可以继续等。单次默认等 150 秒，到点正常返回 `still-running`，DSH 继续执行；同 key、同会话的空 prompt 沿未完成问题的原游标续等，用本次 wait 游标限定终态检查，取得终态后清记录。agent 真正放弃调用时撤回本次排队的输入，找不到该排队项则取消会话。工具请求带 `_meta.progressToken` 时每 30 秒发一次 MCP progress（只是等待计数）。审批仍由普通 DSH 会话处理，用宿主默认预设和策略。

插件配置的准入失败由 WebServer 原生鉴权决定。仅当 `/dsh-go/v1/plugin-config` 或其子路径被原生鉴权拒绝为 503 时，响应提供 `host-unavailable` 业务错误，让客户端与 App 保持“主机暂不可用”的分类；HEAD 保留响应头而不发送正文。`x-dsh-go-guard: reject` 仅兼容现有诊断探针，不参与准入。401/403、其他路径、业务 handler 自己返回的 503 及 upgrade 响应保持各自语义；服务恢复后由下一请求重新执行原生鉴权。

OpenAI 官方登录（`openai-siwc`）由 `app/assets/engine/auth/siwc/provider.mjs` 直接调用 Responses。会话与授权共同决定 `prompt_cache_key` 和 `session-id`。历史中的指令和新增工具按原位置发送，移除或改写工具时由 DSH 重建声明。回归见 `app/tool/engine_auth/siwc-provider.test.mjs`。

外部 Agent 的本地网关在 OpenAI Chat 和 Responses 的同协议转发及互转中传递缓存亲和标识。渠道未预设会话头时，网关将标识写入 `session-id` 和 `x-session-id`。同协议转发保留原请求体，可直接用作请求头的原有 `prompt_cache_key` 会复用。仅提供会话头或跨协议转换时按渠道派生标识，互转到官方端点时还会填入 `prompt_cache_key`。网关统计的输入总量包含缓存读取和写入，转换 Anthropic 用量时单独拆分，未报告的缓存数保持缺失。回归见 `runtime/tests/agent-host-gateway-server.test.mjs` 与 `runtime/tests/agent-host-gateway-translate.test.mjs`。

外部 Codex 恢复对话时，若服务端提供历史文件路径，按文件大小选择完整记录或原生摘要。达到单帧预算一半、压缩格式或已知文件无法读取时使用摘要，并提示可能省略工具输出。首屏、旧页预取和断线补页保持原有 20 轮与游标顺序，接收上限仍为 96 MiB。调用方已指定工作目录时，查询路径与读取配置并行。回归见 `runtime/tests/agent-host-codex-history.test.mjs`。

网关转换 Responses 请求时，合并 `tools` 与输入里的 `additional_tools`，用本次请求的别名表还原命名空间和自定义调用。流式自定义输入在 JSON 参数完整后才发送解包文本。普通文本不会转成工具调用。向 DeepSeek Chat 转发工具历史时，若只有异构协议的签名，`reasoning_content` 留空，不转发签名。

Gemini 工具调用签名通过 `lib/agents/gateway.js` 和 `gateway-translate.js` 透传。兼容旧客户端的进程内记录按后端、渠道、端点、模型及已有会话标识隔离，按工具名和调用 ID 找回。进程重启后不合成缺失签名。

问卷由 `packages/dsh_client/lib/src/session_api.dart` 与 `app/lib/state/chat_state.dart` 联合处理。回答属于发出请求的连接和问题。`TOOL_OUTCOME_UNKNOWN` 或限时工具仅返回同一调用的 `pending: true` 时，在当前对话内保留可编辑的待发副本，不会重新提交旧问卷。

Android `dsh/notify.openSettings` 接受 `phoneConfirmation`，应用通知已开时直达手机操控确认渠道，总开关关闭时打开应用通知设置。

`dsh/pet_overlay.push` 的可选 `hideDetails` 随通知隐私设置更新。开启后 Dart 仅发送对话气泡的状态和跳转信息，Android 同步撤下仍在展示的旧回复。
Android `dsh/pet_overlay.push` 的可选 `autoTuck` 控制空闲 30 秒后自动收边。旧端不传时默认开启，关闭后仍保留手动甩到边缘、轻点和气泡唤出。
Android `dsh/pet_overlay.askTarget` 可用 `screenshot: true` 查询外部 Agent 目标。返回带 `screenshot` 和 `preferFresh` 的 offer 时，悬浮窗展示目标与预览，用户点击发送后 `ask` 才携带 `screenshot` 字节。无外部目标时沿用原生截图草稿入口。外部会话沿用 `ext:<backend>:<session>` 和独立的 host 字段，气泡、通知及实时活动据此打开同一会话。提醒只观察已选会话的实时事件，恢复的历史不会补发完成提醒。
Android `dsh/pet_overlay` 的 `setTapAsk` 和 `setAppShortcuts` 只写入本机浮窗偏好。应用快捷方式复用 `dsh/phone/skydive.launchableApps`，仅打开选择页时枚举桌面应用。菜单按包名解析启动入口，不携带对话参数。

鸿蒙的 `dsh/notify` 通道在 `live` 方法上接收可选 `petPng`。普通工作和等待通知在系统支持时展示图片，系统实况窗能力单独报告。Android 宠物页和通知设置共用 `notifyPrefsProvider` 的实时活动开关。

## 3. 按功能找文件 & 改法速查矩阵

| 功能垂线 | UI 入口 | State / 核心逻辑 | Client / Bridge / 原生 / 云端 | 关键契约 / 生成脚本 | 最小验证命令 |
|---|---|---|---|---|---|
| **外壳、三模式与深链** | `app/lib/ui/shell/root_gate.dart`、`app/lib/ui/shell/home_shell.dart`、`app/lib/ui/modes/mode_switch.dart`、`app/lib/ui/features/feature_catalog.dart`、`app/lib/ui/settings/slim_mode_section.dart`、`app/lib/ui/onboarding/slim_step.dart`、`app/lib/ui/features/all_features_page.dart` | `app/lib/main.dart`、`app/lib/app.dart`、`app/lib/state/app_mode_state.dart`、`app/lib/state/ui_mode_state.dart`、`app/lib/state/slim_mode_state.dart`、`app/lib/links/page_links.dart`、`app/lib/ui_config/` | `dsh/app`、`dsh/links`、`dsh/shortcuts` | 新页用 `AppPage`；守 `app/test/arch/import_direction_test.dart` 与 `app/test/ui_config/schema_sync_test.dart`。功能分组用 `HostDisplayOrder` 按主机保存置顶与折叠，标识与翻译分离 | `(cd app && flutter test test/arch/ test/ui_config/schema_sync_test.dart)` |
| **对话页与流式渲染** | `app/lib/ui/chat/chat_screen.dart`、`app/lib/ui/chat/chat_list.dart`、`app/lib/ui/chat/chat_rows.dart`、`app/lib/ui/chat/chat_rows_cache.dart`、`app/lib/ui/chat/render/`（桌面链接悬停见 `markdown_link_hover.dart`）、`app/lib/ui/chat/widgets/approval_card.dart` | `app/lib/state/chat_state.dart`、`app/lib/state/reply_versions_state.dart`、`app/lib/state/cot_translation_state.dart` | `packages/dsh_client/lib/src/session_api.dart`、`packages/dsh_client/lib/src/messages_api.dart`、`packages/dsh_client/lib/src/transcript.dart`、`packages/dsh_client/lib/src/mux.dart` | 守 §2.3 流式性能契约；改行模型必跑 chat 行缓存与几何回归。上一条提问的跳转只访问已加载的回合，待确认时让出操作区 | `(cd app && flutter test test/chat/chat_rows_test.dart test/chat/chat_rows_cache_test.dart test/chat/stream_geometry_test.dart)` |
| **会话列表、搜索与安全删除** | `app/lib/ui/shell/sessions_drawer.dart`、`app/lib/ui/workspace/workspace_switcher.dart`、`app/lib/ui/shell/session_search_page.dart`、`app/lib/ui/session/`、`app/lib/ui/replay/`、`app/lib/ui/shell/drawer/session_swipe.dart` | `app/lib/state/sessions_state.dart`、`app/lib/state/drawer_view_state.dart`（按工作区归属或目录分组）、`app/lib/state/session_deletion_state.dart`、`app/lib/state/session_export.dart`、`app/lib/state/session_search.dart` | `packages/dsh_client/lib/src/session_deletion_api.dart`、`runtime/bridge/dsh-go-bridge/lib/session-deletion.js`、`runtime/patches/dsh-session-persistence-jsonl.diff` | 删除前必先读 `/sessions/deletion` `supported:true`；各包删除接缝须与 `runtime/session-deletion/core.mjs` 一起安装。Android 的侧栏与可选工具使用不同的 SQLite 服务标识，后者由 `runtime/patches/dsh-experimental-session-search.diff` 绑定同一搜索索引 | `node --test runtime/tests/*deletion*.test.mjs` + `(cd packages/dsh_client && dart test)` |
| **工作区与对话整理** | `app/lib/ui/workspace/workspace_switcher.dart`、`ungrouped_chats.dart` | `app/lib/state/drawer_view_state.dart`、`drawer_workspace_filing.dart` | `workspaces_state.dart`、`sessions_state.dart` | 未分组按主机登记的 sessionIds 计算，空会话只在此入口补入。文件夹关联只在本机按主机保存，记录已见成员以尊重手动移出。 | `app/test/workspace/`、`app/test/drawer/` |
| **DS Bot 头像** | `app/lib/ui/bots/bot_avatar.dart` | `app/lib/ui/bots/bot_character.dart` | `packages/dsh_client/lib/src/dsbot_api.dart` | 先用照片，再按角色或 ID 绘制。更新上游角色时，用 `python3 app/tool/generate_bot_shapes.py /path/to/ds-bot/src/shared/characters.js` 生成 `bot_shapes.g.dart`。 | `app/test/bots/bot_avatar_decode_test.dart` |
| **DS Bot 单聊** | `app/lib/ui/bots/bot_chat_page.dart` | `app/lib/state/bots_state.dart` | `packages/dsh_client/lib/src/dsbot_api.dart` | `send-images` 开放图片，`stage-file` 与 `send-files` 同时可用时开放文件。附件分开取得引用后由同一条 `send` 提交。单聊与群聊按发送请求 ID 区分相同内容的消息。旧主机未回传 ID 时，仅用新出现的消息按内容匹配。支持 `stage-upload-chunks` 的主机由 `dsbot_upload.dart` 分块上传大附件，按 `imageLimits` 返回的批量及分类限制选取。 | `app/test/bots/bot_images_test.dart` |
| **冷会话标题与投影刷新** | `app/lib/ui/shell/sessions_drawer.dart` | `runtime/patches/dsh-api-session-controller.diff`、`runtime/patches/dsh-session-projection-cache.diff` | `runtime/patches/dsh-storage-domain.diff`、`runtime/patches/dsh-storage-json.diff` | 未指定预设的普通冷历史通过独立 Session 改名，写入标准标题事件并释放写句柄，无需启动 Agent。按记录刷新外部 checkpoint，缺失时只读 JSONL，保留删除读写围栏。同一缓存的重叠写按快照顺序提交，迟到的旧写不能覆盖新标题 | `DSH_PREFIX=<engine-prefix> node --test runtime/tests/title-projection-refresh.test.mjs`；`node runtime/tests/title-cache-stat-regression.mjs <engine-prefix>` |
| **工具声明的历史查询与校验** | 引擎请求组装 | `runtime/patches/dsh-session-store.diff` | SessionData 状态与 Session surface | 多个 tool-addition 共用当前消息内索引；历史 header、首错顺序及删除准入保持 | `DSH_PREFIX=<engine-prefix> node --test runtime/tests/developer-header-cost.test.mjs runtime/tests/tool-history-lookup.test.mjs` |
| **模型、供应商与引擎配置** | `app/lib/ui/providers/providers_page.dart`、`app/lib/ui/providers/provider_form_page.dart`（同 ID 模型的字段更新见 `provider_model_refresh.dart`）、`app/lib/ui/engine_settings/`、`app/lib/ui/settings/index/spots.dart`、`app/lib/ui/access/`、`app/lib/ui/account/`、`app/lib/ui/plugins/connectors_page.dart` + `app/lib/ui/plugins/mcp/`（自定义 MCP 服务器）+ `app/lib/ui/plugins/official_connectors.dart`（官方连接器）+ `app/lib/ui/plugins/connector_accounts.dart`（连接器账号）+ `app/lib/ui/plugins/mcp/mcp_host_server_form_page.dart`（主机设置里的 MCP 服务器）+ `app/lib/ui/plugins/mcp/mcp_server_advanced_page.dart`（自定义服务器的高级项，经 bridge 的 `mcp-server-*` 行例外） | `app/lib/state/providers_state.dart`、`app/lib/state/models_state.dart`、`app/lib/state/engine_settings_state.dart`、`app/lib/state/settings_state.dart`、`app/lib/state/provider_keys.dart`、`app/lib/state/custom_mcp_state.dart`、`app/lib/state/mcp_host_servers_state.dart` | `packages/dsh_client/lib/src/providers_api.dart`、`packages/dsh_client/lib/src/engine_settings_api.dart`、`runtime/provider-discovery/`、`packages/dsh_client/lib/src/connectors_api.dart`、`packages/dsh_client/lib/src/custom_mcp_api.dart`、`packages/dsh_client/lib/src/mcp_servers_api.dart`、`packages/dsh_client/lib/src/account_notifications_api.dart` | 发现请求头补丁由 `runtime/provider-discovery/generate.py --prefix <npm前缀> --output <目录>` 以发布包为原像按包生成；密钥只走安全存储；设置标题与入口单一源在 `spots.dart` + `app/lib/ui/settings/index/settings_pages.dart`。用量页与余额提示按当前主机和渠道选取账本，账号与 API Key 只共享提醒阈值 | `DSH_PREFIX=<已打补丁前缀> node --test runtime/tests/provider-discovery-headers.test.mjs` + `(cd app && flutter test test/settings/ test/providers/)`；`(cd packages/dsh_client && dart test test/mcp_management_api_test.dart)` + `(cd app && flutter test test/plugins/connectors_mcp_test.dart)`；`(cd packages/dsh_client && dart test test/account_notifications_api_test.dart)` |
| **账号授权和网页入口** | `app/lib/ui/providers/subscription_sheet.dart`、`app/lib/ui/web/web_view_page.dart` | `app/lib/ui/web/web_navigation.dart`、`app/lib/ui/plugins/mcp/mcp_playwright.dart` | `app/assets/engine/auth/siwc/oauth.mjs`、`app/assets/engine/auth/bridge.mjs` | 官方授权回调后撤下旧链接，换发链接由用户打开。侧栏网页可选应用内浏览器，不接入 DSH 页面通道。Playwright 配置草稿只写回原主机 | `node --test app/tool/engine_auth/*.test.mjs`、`cd app && flutter test test/providers/subscriptions_test.dart test/plugins/connectors_mcp_test.dart test/web/web_renderer_test.dart` |
| **受管凭据与工具费用** | 账号与供应商设置 | `runtime/bridge/dsh-go-bridge/lib/tool-access.js` | `tools.guard`、`systemPrompt.context`、`runtime/media/dsh-media/src/index.js` | 按本地凭据服务的实际文件拒绝内置文件工具直接访问。额外付费请求需用户确认，媒体工具另有主机审批。此检查不隔离通用命令 | `DSH_PREFIX=<engine-prefix> node --test runtime/tests/tool-access.test.mjs` |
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
| **本地引擎与三端生命周期** | `app/lib/ui/engine/engine_screen.dart`、`app/lib/ui/onboarding/`、`app/lib/ui/safe_mode/` | `app/lib/runtime/runtime_state.dart`、`app/lib/runtime/runtime_bridge.dart`、`app/lib/runtime/local_paths.dart`、`app/lib/state/engine_control.dart`、`app/lib/state/android_features.dart` | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/runtime/` + `runtime/build-runtime.sh`；`app/ios/Runner/EngineChannel.swift` + `runtime/ios/`；`app/ohos/entry/src/main/ets/runtime/` + `runtime/ohos/` | 新补丁必入 `runtime/patches/pins.json` `targetSets`；OHOS 不得改 Android 字节；生命周期身份不匹配后的显式放弃由已观察事件前缀见证跨冷启保留，不映射旧调用或重放工具。Android 升级区分旧进程仍在与未能确认退出，引擎页检查应用更新复用 `UpdateCheckTile` | `python3 -I runtime/tests/test_patch_dsh.py`；OHOS `tooling/ohos/check-arkts.sh` / `tooling/ohos/run-gates.sh`；iOS `python3 -B tooling/ios/test-channel-contract.py` |
| **Android 内存与手动停机** | `app/lib/ui/settings/performance_page.dart`、`app/lib/ui/settings/diagnostics_page.dart` | `app/lib/diagnostics/diagnostics_channel.dart` | `RuntimeController.kt`、`RuntimeProcessOwnership.kt` | 按需采样当前引擎与归属明确的子进程 RSS，按系统页大小换算。共享页可能重复计入。堆上限下次启动生效，释放内存沿用停机确认 | `cd app && flutter test test/diagnostics/app_process_memory_test.dart test/settings/index/index_sync_test.dart` |
| **重启恢复决定** | 恢复提示入口接入 | Host 全局恢复报告 | `packages/dsh_client/lib/src/session_auto_resume_api.dart` | `sessionAutoResume/watch` 全量视图，`decide` 接收会话决定与旧运行回执；不重放决定 | `(cd packages/dsh_client && dart test test/session_auto_resume_api_test.dart)` |
| **蜂巢：Agent 互通、群和看板** | `app/lib/ui/hive/`（蜂巢页、群页、看板、拉群）、`app/lib/ui/chat/widgets/peer_message.dart`（对话里的来往）、`app/lib/ui/remote/agents_page.dart` 与功能页的入口 | `app/lib/state/hive_state.dart`、`packages/dsh_client/lib/src/hive/`、`hive_watch.dart`、`peer_message.dart` | `runtime/bridge/dsh-go-bridge/lib/hive/`、`lib/agents/` 下的 `peers.js`、`neighbours.js`、`peer-bodies.js`、`rooms.js`、`room-sync.js`、`room-view.js`、`peer-tools.js`、`peer-server.js`、`dsh-peer.js`（与 `runtime/agent-host/lib/` 同份）。独立主机由 `lib/web-hive.js` 经本机 WebSocket 连接 WebDSH 和官方 Desktop 的 `lib/web-hive-plugin.js`，`lib/desktop-hive.js` 管理 Desktop 的插件配置，请求与取消见 `lib/web-hive-link.js` | [设计](design/agent-hive.md)：五种帧、提问与撤回回执、长正文按需读取、群记录同步、成员默认设置与任务板增量。Remote 直连邻居协商 `dsh.go.hive.room-text.v1` 后，`room_composer.dart` 经 `remote_account_api.dart` 与 `runtime/agent-host/lib/remote/` 将群文字发到原隧道 | `node --test runtime/tests/hive-*.test.mjs runtime/tests/room-conformance.test.mjs runtime/tests/agent-peers.test.mjs runtime/tests/agent-rooms.test.mjs runtime/tests/agent-neighbours.test.mjs runtime/tests/agent-room-members.test.mjs runtime/tests/agent-host-web-hive.test.mjs runtime/tests/agent-host-desktop-hive.test.mjs`；`(cd app && flutter test test/hive)` |
| **外部 Agent 后端与 Relay** | `app/lib/ui/remote/agent_backend_section.dart`、`app/lib/ui/remote/agent_settings_page.dart`（Agent 设置；`agent_inventory_pages.dart`、`agent_instruction_file_page.dart` 看 MCP/技能/子代理、改指令文件）、`app/lib/ui/chat/agent_chat_screen.dart`（`agent/` 下模型、权限模式、用量弹层与 `agent_commands.dart` 指令面板）、`app/lib/ui/session/agent_conversation_panel.dart`（对话详情：页、半屏或侧栏） | `app/lib/state/agent_backend_state.dart`、`app/lib/state/agent_settings_state.dart`（新对话默认值按主机+Agent 存本机，开新会话时套用）、`packages/dsh_client/lib/src/agent_transcript.dart` | `packages/dsh_client/lib/src/agent_backends_api.dart`、`packages/dsh_client/lib/src/agent_backends_remote.dart`；`packages/dsh_remote/lib/src/carrier/remote_endpoints.dart`；`runtime/bridge/dsh-go-bridge/lib/agents/` | `docs/design/bridge-contract.md`；[选择性后端检测](design/bridge-contract.md#外部-agent-后端检测) 的 `list.only` 只探测点名后端，其余沿用上次结果，从未检测的行带 `unknown:true`；正式 call/watch/image 端点，外部 Host allowlist 仍是部署依赖，输入不自动重发；会话级 `inventory`、`instruction-file`、`instruction-file-save` 带 `{key}`，旧主机回 `unknown-op`/`unsupported` 时界面只提示更新主机 | `node --test runtime/tests/agent-host-backends.test.mjs runtime/tests/bridge-agent-remote.test.mjs`；真实引擎 `DSH_PREFIX` + `runtime/tests/bridge-agent-remote-engine.test.mjs`；`(cd packages/dsh_remote && dart test test/agent_backends_endpoints_test.dart)` |
| **远程主机、备份与远程 WebUI** | `app/lib/ui/remote/remote_screen.dart`、`app/lib/ui/remote/host_switcher.dart`、`app/lib/ui/remote/pairing_page.dart`、`app/lib/desktop/ui/devices_page.dart`、`app/lib/desktop/ui/relay_card.dart`、`app/lib/desktop/ui/remote_account_card.dart`、`app/lib/desktop/ui/ssh_hosts_card.dart`、`app/lib/ui/remote/session_backup_page.dart`、`app/lib/ui/remote/remote_web/`、`app/lib/ui/web/dsh_web_launcher.dart`、`app/lib/ui/shell/drawer/remote_attention.dart`、`app/lib/ui/remote/host_removal.dart` | `app/lib/state/hosts_state.dart`、`app/lib/state/computers_state.dart`、`app/lib/state/unified_hosts.dart`、`app/lib/state/connection_state.dart`、`app/lib/desktop/host_sign_in.dart`（桌面 App 跟随主机登录）、`app/lib/remote/computer/unified_computer_link.dart`、`app/lib/state/session_backup_state.dart`、`app/lib/state/remote_web_state.dart`、`app/lib/state/remote_attention_state.dart`、`app/lib/remote/` | `packages/dsh_remote/`、`packages/dsh_client/lib/src/remote_account_api.dart`、`packages/dartssh2/`、`runtime/agent-host/lib/gateway/`、`runtime/agent-host/lib/remote/`、`services/gateway-relay/`（含 `cloudflare/`）、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/remote/`、`app/ohos/entry/src/main/ets/plugins/RemoteBackgroundPlugin.ets` | 收件箱按当前隧道的 `attention.inbox.v1` 共享订阅，已读回执不参与审批。新增远程端点先核 `harnessRemoteAllowlist`；访问票据与中继令牌禁落盘明文配置/禁进 URL；同密钥合并与回落自动信任仅限相同 32B `identityKey` 且不绕过 `keyChanged`；网关中继契约见 `docs/design/gateway-relay.md`。配对列表和对应令牌在同一写队列更新。LAN 与 P2P 共用一次 ICE，跳过 TURN 时直连失败回退 Relay。网页遇到 401 时只按原启动地址做一次登录恢复 | `(cd services/gateway-relay && npm test)` + `(cd services/gateway-relay/cloudflare && npm test)` + `(cd packages/dsh_remote && dart test)` + `(cd app && flutter test test/remote/ test/remote_web/ test/desktop/)` |
| **离线阅读副本** | `app/lib/ui/remote/session_backup_page.dart`、`app/lib/ui/remote/offline_chat_page.dart` | `app/lib/state/session_backup_state.dart` | `app/lib/remote/session_backup/offline_history.dart` | 用户选定会话后按来源、工作区和会话保存加密文字副本。重连后增量读取，换账号时隔离。删除本地副本不删除主机会话 | `cd app && flutter test test/remote/offline_history_test.dart` |
| **手机操控与系统操作** | `app/lib/ui/chat/widgets/phone_accessibility_banner.dart`、`app/lib/ui/phone/phone_control_screen.dart`、`app/lib/ui/phone/system_actions_page.dart`、`app/lib/ui/phone/dnd_mode_page.dart` | `app/lib/state/phone_state.dart`、`app/lib/state/phone_skills_state.dart`、`app/lib/state/phone_operator_state.dart`、`app/lib/phone/` | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/phone/`；`app/ios/Runner/IOSPhoneRunner.swift` + `app/ios/PhoneRunner/` + `runtime/ios/phone/`；`app/ohos/entry/src/main/ets/phone/` | 必须过 `SafetyGate`/任务授权。Android 的 `dsh/phone/events` 推送 `accessibilityRequired` 时，当前可写的本机对话按 `sessionId` 匹配并复查服务状态。仅在用户点击后打开系统设置，不重试工具。桌面单测不可替代真机 | `(cd app && flutter test test/phone/)` + `(cd app/android && gradle :app:testArm64DebugUnitTest)` + 真机验收 |
| **插件门控 Root（Android）** | `app/lib/ui/root/root_settings_sheet.dart`、`app/lib/ui/terminal/terminal_open.dart`（`openRootTerminal`）、`app/lib/ui/plugins/native/native_taps.dart`（`hostRoot` 效果）、`android_shell_page.dart` / `update_sheet.dart` 的 Root 分支 | `app/lib/state/root_state.dart`（仅本机引擎插件解锁，不跟 `activeHostProvider`）、`app/lib/root/`（`dsh/root` 通道、`NativeRootTerminalBackend`） | Android 原生 `root` 包：`RootPlugin.kt`、`RootAccessGate.kt`、`RootPtyManager.kt` | 原生门控为唯一真源；未装 `host-root` 插件时零入口；放宽/启用均过 `RiskLevel.high`；iOS/OHOS 不移植 | `(cd app && flutter test test/root/ test/terminal/ test/phone/ test/update/ test/plugins/native/)` + 真机验收 |
| **Skydive 实时控屏（Android）** | `app/lib/ui/phone/skydive/skydive_lab_page.dart` | `app/lib/state/skydive_state.dart`、`app/lib/state/phone_operator_state.dart`、`app/lib/phone/skydive/` | `dsh/phone/skydive` 与 `dsh/phone/skydive/events` → `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/phone/skydive/`、`background/SkydiveStreamSession.kt` | 自检和启动共用 `SkydiveHandshakeClient`，握手用 `User-Agent` 标明应用版本和 Android 平台。实时会话默认选主屏并开启语音，保留已保存的屏幕和语音设置。可留空任务后点开始，获麦克风授权后接入。默认使用 ChatGPT。可在实时服务中确认可信的 HTTPS 兼容端点。`skydive_gateway.dart` 将地址、独立密钥、模型和启用状态一起加密保存。自检、实时会话和单次任务共用选择，兼容端点只接收独立密钥。ChatGPT 的操控权限即时保存，切换服务清空当前授权，自定义服务上的临时授权不写回 ChatGPT。空闲时与手机操控页共用连接状态订阅，跟踪无障碍和特权通道的连接变化。单次任务只接收文字，不继承 liveGrants。后台任务限定虚拟屏，单次任务按 requestId 取消。实时后台屏通过 launchableApps 选首个应用，核对目标屏前台包后再连接。SkydivePreview 复用 H.264 流，优先在手机操控的 OverlayScreen 悬浮窗显示，关闭悬浮或无权限时回退到页内纹理。telemetry 传 previewFloating、previewTextureId 和 previewFailed，最小化、暂停、重连和停止时释放解码器。`SkydiveUiAssist` 复用 `a11y/TreeCapture` 和 `ScreenFormat`，按同屏同应用异步定位，虚拟屏不回退到主屏。仅随文字指令附带匹配控件提示。回报与最后动作分开，断线不判成功，恢复视频须新关键帧。前台指针通过 setPointerEnabled 实时切换，与标注、手机操控 EdgeBeam 共用穿透层。 | `(cd app && flutter test test/phone/skydive_channel_test.dart test/phone/skydive_lab_page_test.dart)` + Android 单测与真机 |
| **原生插件协议、座位与市场** | `app/lib/ui/plugins/plugins_screen.dart`、`app/lib/ui/plugins/market_tab.dart`、`app/lib/ui/plugins/engagement_widgets.dart`、`app/lib/ui/plugins/islands/`、`app/lib/ui/plugins/seats/`、`app/lib/ui/chat/dsh_ui/dsh_ui.dart`、`app/lib/ui/cordis/` | `app/lib/state/plugins_state.dart`、`app/lib/state/plugins/`、`app/lib/state/market_stats.dart`、`app/lib/state/plugin_config/`、`app/lib/plugins/native/`、`app/lib/plugins/seams/`（`nativeCoveredSlots` 去重） | `runtime/bridge/dsh-go-bridge/lib/native/`、`runtime/bridge/dsh-go-bridge/lib/plugin-config.js`、`sdk/plugin-kit/`、`market/`（`vendor/native-schema/` 与 SDK 逐字节同步）、`services/share-worker/src/market.ts` | 改 SDK/桥/视图后跑 §4 完整生成链；`sdk/plugin-kit` 同步 `app/assets/skills/dsh-go-plugin/` 与 `market/vendor/native-schema/` | `(cd sdk/plugin-kit && npm test)` + `node --test runtime/tests/*native*.test.mjs` + `(cd market && npm test)` + `(cd app && flutter test test/plugins/seams/)` |
| **伙伴小屋、记忆、通知与小组件** | `app/lib/ui/companion/companion_page.dart`、`app/lib/ui/companion/companion_memory_page.dart`、`app/lib/ui/companion/companion_notices_page.dart`、`app/lib/ui/companion/companion_tasks_page.dart` | `app/lib/state/companion_agent_state.dart`、`app/lib/companion/` | `packages/dsh_client/lib/src/companion_api.dart`、`runtime/bridge/dsh-go-bridge/lib/companion/`、`runtime/bridge/dsh-go-bridge/cordis.patch.yml`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/companion/`、`app/ios/CompanionWidget/`、`app/ohos/entry/src/main/ets/companion/` | `cordis.patch.yml` `# --- shared rows ---` 缩进与切分标记禁动；iOS 小组件仅读专用 Keychain 快照；Android 看屏 `dsh/phone` 的 `companionScreenState.accessibility_capture_os` 标识系统支持无障碍截图（API 30+，旧端缺省保留入口），连接可用后释放旧录屏。旧系统仅可经本次明确授权的录屏读取文字 | `node --test runtime/tests/*companion*.test.mjs` + `(cd app && flutter test test/companion/)` |
| **小屋打开已有主机会话** | `app/lib/ui/companion/companion_session_bind_sheet.dart`、`app/lib/ui/companion/companion_host_chat.dart` | `app/lib/state/chat_state.dart`、`app/lib/speech/call/chat_call.dart` | 原主机的会话与预设 | 保持手机小屋独立。切换主机、连接或预设后终止向旧会话投递，保留小屋原有记忆和绑定 | `cd app && flutter test test/companion/companion_host_chat_test.dart test/speech/chat_call_test.dart` |
| **桌宠截图与外部会话通知** | `app/lib/pets/pet_overlay_actions.dart`、`app/lib/pets/pet_signals.dart` | `app/lib/state/agent_activity_state.dart`、`app/lib/state/notify_state.dart` | Android 桌宠与外部 Agent 当前连接 | 截图确认后才投递，回复提醒跟随已连接的会话和通知隐私设置。iOS 桌宠截图程序与正式应用共用 `AppLocalizer.swift` | `cd app && flutter test test/notify/agent_activity_test.dart test/agents/agent_permissions_state_test.dart` |
| **伙伴门廊社交与鲸屿 3D** | `app/lib/ui/companion/social/porch_page.dart`、`app/lib/ui/whale_island/whale_island_poster.dart` | `app/lib/companion/social/`、`app/lib/whale_island/`、`app/lib/links/social_invite_links.dart` | `services/share-worker/src/blind-mailbox.ts`、`services/share-worker/src/ocean-pulse.ts`、`services/share-worker/src/whale-island.ts`、`tooling/whale-island/` | 盲信箱/端到端签名不泄露主机凭据；[取信限流与空箱清理](design/companion-social.md)；鲸屿字体由 `app/tool/make_whale_island_fonts.py` 生成 | `(cd services/share-worker && npm test)` + `(cd app && flutter test test/companion/ test/whale_island/)` |
| **酒馆 Roleplay（Tavern）** | `app/lib/ui/tavern/tavern_home_page.dart`、`app/lib/ui/tavern/tavern_chat_page.dart` | `app/lib/tavern/` | `packages/dsh_tavern/` | 零本机运行时可独立工作。`store/chat_store.dart` 在后台只读分支预览，`store/inspection_store.dart` 负责按对话保留最近两次请求详情。全局设置 `limitInspectionPrompts` 仅影响开启后的新请求，显式清理与备份共用空闲检查。`characterStorage()` 只读取角色目录大小和派生索引。备份、DeepSeek 历史与 Live2D 经 `tavern_archive.dart` 共用可寻址的本地 ZIP。打开对话时，状态与导演面板按选中节点读取状态和回执，跳过导入原文。模型列表和对话共享 `TavernModelClient.apiRoot`。兼容渠道的 `TavernModelConfig.reasoningEffort` 默认沿用预设与服务商参数，由 `prepareModelRequestBody` 适配，DeepSeek 保留独立的思考开关。宿主契约见 `packages/dsh_tavern/docs/SPRESET-HOST.md`。候选思考和正文分开编辑，分支备份保留思考。替换或移除 Live2D 素材前先关闭正在使用它的读取器 | `(cd packages/dsh_tavern && dart test)` + `(cd app && flutter test test/tavern/)` |
| **Bot 与定时自动化** | `app/lib/ui/bots/bots_page.dart`、`app/lib/ui/features/schedules_page.dart`、`app/lib/ui/features/schedule_editor/` | `app/lib/state/bots_state.dart`、`app/lib/state/schedule_editor_state.dart` | `packages/dsh_client/lib/src/dsbot_api.dart`、`packages/dsh_client/lib/src/schedule_list_api.dart` | 定时调度鉴权与 RRULE 规则由引擎补丁守卫 | `(cd app && flutter test test/bots/)` + `node --test runtime/tests/*schedule*.test.mjs` |
| **时间线编辑** | 会话页接入 | 会话 `timeline` 投影与代理 admission | `packages/dsh_client/lib/src/timeline_api.dart`、`packages/dsh_client/lib/src/timeline_models.dart` | owner 的 `/timeline/edit` 通道；control 保存与普通 prompt 交付分开，未启用返回 null | `(cd packages/dsh_client && dart test test/timeline_api_test.dart)` |
| **子代理团队、工作区与终端** | `app/lib/ui/agents/team_page.dart`、`app/lib/ui/workspace/workspaces_page.dart`、`app/lib/ui/terminal/terminal_page.dart`、`app/lib/ui/features/jobs_page.dart` | `app/lib/state/agents_state.dart`、`app/lib/state/workspaces_state.dart`、`app/lib/state/workspace_state.dart`、`app/lib/state/terminal_state.dart` | `packages/dsh_client/lib/src/agents_api.dart`、`packages/dsh_client/lib/src/agent_team_api.dart`、`packages/dsh_client/lib/src/workspaces_api.dart`、`packages/dsh_client/lib/src/terminal_api.dart`、`app/ohos/entry/src/main/ets/plugins/AuthorizedWorkspacesPlugin.ets`、`packages/dsh_client/lib/src/exec_hosts_api.dart` | 任务板按根会话读取 `agentTeam`，模式经 `agentTeams/setEnabled` 写入，变化走 `session/control`；Remote 允许开关但不在响应超大后重派；`xterm` 在 OHOS 经 `tooling/ohos/vendor_platform_switches.py` 适配。建目录复用目录选择器的写权限，Remote 的 `workspace.upload.v1` 只写工作区根目录，选完文件复核连接身份 | `(cd app && flutter test test/agents/ test/terminal/ test/workspace/)`；`(cd packages/dsh_client && dart test test/agent_team_api_test.dart test/agent_team_toggle_test.dart test/exec_hosts_api_test.dart)`；`(cd packages/dsh_remote && dart test test/agent_team_endpoints_test.dart)` |
| **语音输入、实时通话与朗读** | `app/lib/ui/speech/voice_call_page.dart`、`app/lib/ui/chat/voice/` | `app/lib/speech/`、`app/lib/voice/`、`app/lib/state/voice_state.dart`、`app/lib/state/streaming_asr_state.dart` | `packages/dsh_client/lib/src/speech_api.dart`、`runtime/bridge/dsh-go-bridge/lib/speech.js`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/speech/`、`app/ios/Runner/VoiceChannel.swift`、`app/ohos/entry/src/main/ets/plugins/SpeechPlugin.ets` | 核对 `tooling/ios/CHANNEL_COVERAGE.md`；音频焦点由各端原生协调器管理。Android 接通时优先耳机，用户可手动切换外放。通话可最小化或在记录页打字，切换主机结束通话并解绑原订阅 | `python3 -B tooling/ios/test-channel-contract.py` + `node --test runtime/tests/bridge-speech.test.mjs` + `(cd app && flutter test test/speech/ test/voice/)` |
| **创意工坊、主题包、特效与桌宠** | `app/lib/ui/workshop/workshop_screen.dart`、`app/lib/ui/workshop/workshop_theme_preview_sheet.dart`、`app/lib/ui/pets/pet_settings_page.dart`、`app/lib/ui/fx/`、`app/lib/ui/theme/`、`app/lib/ui/wallpaper/` | `app/lib/workshop/`、`app/lib/state/market_stats.dart`、`app/lib/themes/`、`app/lib/pets/`、`app/lib/feel/`、`app/lib/state/appearance_state.dart` | `services/share-worker/src/workshop.ts`、`services/share-worker/src/pet-market.ts`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/pet/`、`app/ios/Runner/PetOverlay/`、`app/shaders/fx/` | 工坊仅在校验当前目录后复用公开预览（`app/lib/workshop/workshop_preview_cache.dart`）；主题缓存键见 `app/lib/app.dart`；动效遵 `.agents/skills/flutter-motion/SKILL.md`；打包脚本 `app/tool/make_pet_pack.py`。Android 桌宠气泡的 `askTarget` 可携带 `host` 和 `sessionId`，追问仍交由原主机对话处理 | `(cd app && flutter test test/workshop/ test/pets/ test/theme/ test/fx/)` |
| **媒体生成与文件/附件预览** | `app/lib/ui/files/files_page.dart`、`app/lib/ui/chat/widgets/` | `app/lib/state/media_generation.dart`、`app/lib/state/media_catalog.dart`、`app/lib/state/attachments.dart`、`app/lib/media/` | `runtime/media/dsh-media/`、`packages/dsh_client/lib/src/files_api.dart`、`app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/files/`、`app/ios/Runner/DshPlugin.swift`、`app/ohos/entry/src/main/ets/plugins/FilesMediaPlugin.ets` | 媒体目录契约见 `runtime/media/dsh-media/README.md`；iOS 通过 `app/ios/Runner/MediaVideoChannel.swift` 播放已落地的音视频附件，视频帧使用 Flutter 纹理。iOS 只在点粘贴时经 `dsh/files` 的 `pasteImage` 读取图片。Android 拍照回传见 `files/CameraCapture.kt`，鸿蒙编解码错误经 `dsh-attachment-local.diff` 保留类型 | `(cd runtime/media/dsh-media && npm test)` + `(cd app && flutter test test/media/ test/files/)` |
| **分享、论坛与匿名统计** | `app/lib/ui/share/`、`app/lib/ui/share_code/`、`app/lib/ui/share_hosted/`、`app/lib/ui/forum/forum_home_page.dart`、`app/lib/ui/community/` | `app/lib/share_code/conversation_redact.dart`、`app/lib/share_hosted/hosted_client.dart`、`app/lib/forum/`、`app/lib/usage/`、`app/lib/diagnostics/` | `services/share-worker/src/index.ts`、`runtime/bridge/dsh-go-bridge/lib/usage.js`、`infra/forum/` | 导出前必经脱敏打码；托管链接端到端加密（密钥仅在 `#k=`） | `(cd services/share-worker && npm test)` + `(cd app && flutter test test/share/ test/share_code/ test/share_hosted/ test/usage/)` |
| **自更新、打包构建与 CI** | `app/lib/ui/update/update_sheet.dart`、`app/lib/ui/update/update_launch_check.dart`、`app/lib/desktop/ui/first_run.dart`、`app/lib/desktop/ui/desktop_sidebar.dart` | `app/lib/state/update_state.dart`、`app/lib/update/` | `app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/update/`、`app/windows/runner/windows_installer.cpp`、`app/linux/`、`tooling/build-apk.sh`、`tooling/release_assets.py`（从实际 APK 提取运行时版本写入更新清单）、`services/share-worker/scripts/publish-release.sh`（验活后 `retain_android.py` 按渠道保留当前和上一版，旧版仅清理 GitHub 归档核验通过的 arm64 APK 和增量包）、`tooling/build-desktop.ps1`、`tooling/build-desktop-linux.sh`、`tooling/build-desktop-macos.sh`、`tooling/desktop/installer.iss`、`tooling/desktop/AppRun`、`tooling/desktop/install-linux.sh`、`tooling/desktop/dsh-go.desktop`、`tooling/dev-run.sh`、`tooling/ios/prepare-engine.sh`、`tooling/ohos/`、`.github/workflows/` | Android `targetSdk=28` + `useLegacyPackaging=true`；Windows 桌面端走 `assets["windows-x64"]` + Inno Setup 静默覆盖重启；macOS 桌面端走 `assets["macos-arm64"]` / `assets["macos-x64"]`，从 `.dmg` 取出新版本原地替换后重开；Linux 桌面端打单文件 AppImage 与便携 `tar.gz`（自带 Node 22.24.0 与非默认插件库，无应用内自更新，`checkable: false`）；iOS 不复用 APK 安装器 | `python3 -m unittest discover -s tooling -p 'test_*.py'` + `(cd app && flutter test test/update/ test/desktop/)` + 看 `CI OK` |
| **多语言文案与用户指南** | 全局 `context.l10n` / `appL10n` | `app/lib/l10n/parts/` → `app/lib/l10n/gen/` | `docs/guide/`（含 `docs/guide/harmony/`）→ `app/assets/skills/dsh-go-guide/` | 内置 6 语（`zh`/`en`/`ja`/`ru`/`es`/`ko`）与三端原生同步，用户指南保持中英（非中文回退英文）；严禁手改生成物 | `python3 app/tool/l10n_merge.py --check && python3 app/tool/guide_sync.py --check` |

插件包管理的引擎侧改动集中在 `runtime/patches/dsh-plugin-manager.diff`。更新在修改 profile 前重新核对已安装版本，并保留锁内的最终 bundle 选择；取消在恢复文件前确认本次启动的进程组已停止，无法确认时保留运行记录并返回失败。只读的 `list_plugins` 与 `list_bundles` 等待响应时可中止，写操作仍等待事务结束。对应测试在 `runtime/tests/plugin-manager-tool-abort.test.mjs`。

这条垂线的定向验证需要准备好的 `DSH_PREFIX` 和真实 `PNPM_BIN`：`node --expose-internals --test runtime/tests/plugin-update-*.test.mjs` 通过私有 registry 驱动真实包安装与 Loader/HMR；`runtime/tests/plugin-manager-cancel-tree-confirmation/run.py --prefix <runtime> --out <evidence>` 使用真实 Token、Connection、Gateway 与操作服务，但包管理进程是受控测试程序，用于验证取消、恢复和进程组边界。

## 4. 架构护栏、生成链与 CI 分工

### 4.1 六条架构硬护栏

1. **状态单一 Owner 与语言/主题约束**：全局跨页状态一律放在 `app/lib/state/`，UI 仅通过 `ref.read(x.notifier).method()` 修改，不在 `ui/` 新造跨页状态。`appL10n` 非 `InheritedWidget`，widget 内优先用 `context.l10n`，不得在 `initState`/const 中缓存；新增主题维度须同步扩 `app/lib/app.dart` 的 `_themesFor` 缓存键。
2. **`ui/` 依赖方向棘轮**：`app/lib/ui/`（含 `app/lib/desktop/ui/`）可 import 任意目录；**UI 目录以外禁止 import `ui/` 或 `desktop/ui/`**（`app/lib/main.dart` 与 `app/lib/app.dart` 除外）。`app/test/arch/import_direction_test.dart` 维护只减不增的历史白名单，查看当前边运行 `cd app && dart run tool/import_graph.dart --edges`。
3. **生成物禁手改与按序生成链**：严禁手改 `app/lib/l10n/gen/`、`app/assets/skills/`、`sdk/plugin-kit/types/`、`sdk/plugin-kit/lib/bridge/`、`sdk/plugin-kit/lib/messages.json`、`sdk/plugin-kit/test/parity/` 及 `app/tool/make_*.py` 产物。修改输入后运行对应生成器：
   - 界面文案：`app/lib/l10n/parts/`（`*_{zh,en,ja,ru,es,ko}.arb` 同步）→ `python3 app/tool/l10n_merge.py`（校验 `--check`）
   - 用户指南：`docs/guide/`（含 `docs/guide/harmony/`）→ `python3 app/tool/guide_sync.py`（校验 `--check`）
   - 回放查看器：`site/share/` → `python3 app/tool/make_replay_viewer.py`（校验 `--check`）
   - 伙伴素材包留在发版机。Android 由 `tooling/companion_pack.py place` 在构建前放入，iOS 用同一工具的 `ipa` 命令在签名前补入，和鸿蒙 `tooling/ohos/bundle-companion-pack.py` 共用署名和 Flutter 清单处理。见[发版流程](release.md)。
   - 插件 SDK（按序）：`node sdk/plugin-kit/scripts/gen-types.mjs` → `sync-bridge.mjs` → `sync-messages.mjs` → `gen-parity.mjs` → `gen-controls-parity.mjs` → `sync-skill.mjs`（`(cd sdk/plugin-kit && npm test)` 统一防过期）
4. **三端平台分支与运行时边界**：
   - `androidSystemFeaturesProvider`（`app/lib/state/android_features.dart`）在 iOS 与鸿蒙上均为 `false`；仅鸿蒙分支须判断 `operatingSystemProvider == 'ohos'`，iOS 共用安卓设置项用 `SettingSpot.iosToo`。
   - 鸿蒙改动**不得改变 Android 运行时字节与行为**（门禁 `tooling/ohos/run-gates.sh` 对照主线）；ArkTS 按严格模式写，改 `app/ohos/` 必跑 `tooling/ohos/check-arkts.sh`。使用公开 SDK 的 `--hms-stubs` 编译还会反汇编 HAP 的 `modules.abc`，核对 HMS Kit 引用实际绑定到系统模块。
   - 共享 Dart 新增 `MethodChannel` 时须核对三端注册，iOS 侧同步更新 `tooling/ios/CHANNEL_COVERAGE.md` 并跑 `python3 -B tooling/ios/test-channel-contract.py`。
   - 引擎补丁按包收在 `runtime/patches/`、`companion/`、`ohos/`，由 `series` 排序、目录选择目标、`pins.json` 记录前后像；JSONL 删除接缝同时安装 `runtime/session-deletion/core.mjs` 并计入输入指纹。`runtime/bridge/dsh-go-bridge/cordis.patch.yml` 的 `# --- shared rows ---` 是构建切分标记，不可破坏。
   - Android 的 `rtbuild.py` 在裁剪桌面依赖时同步更新 `dsh-web-app/cua.patch.yml`。鸿蒙的 `runtime/ohos/plugins/archive.mjs` 按规范化后的安装路径识别内容相同的重复文件，同名异内容仍报错。
   - 引擎补丁走 `runtime/patches/series` + `runtime/patches/pins.json`（必登记 `targetSets`）；会话删除接缝在 `runtime/patches/dsh-session-persistence-jsonl.diff`，与 `runtime/session-deletion/core.mjs` 一起安装、`runtime/bridge/dsh-go-bridge/cordis.patch.yml` 的 `# --- shared rows ---` 是构建切分标记，不可破坏。
   - `runtime/bridge/dsh-go-bridge/lib/session-deletion.js` 对关联定时任务、单独删除子代理和活跃目标的拒绝保留原错误码，另以 `error.details.blocker` 返回 `schedule`、`subagent` 或 `goal`。旧客户端仍可按错误码处理。桥接层在成功删除冷会话后为主会话和随附子会话补发 `api-session/removed`，热会话沿用引擎通知。修改桥接文件时同时核对鸿蒙组成器的文件摘要。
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
| **本地 Mac 执行机** | `local-mac.yml` | 本地 Mac 在线时把 iOS、Flutter 慢套件、Dart、Android 等任务交给其一次性虚拟机；15 分钟没报到即自动改用 GitHub 执行机 |
| **Linux 服务器执行机** | `linux-box.yml` | 为桌面、鸿蒙打包、运行时和 golden 工作流预留服务器空位（Ubuntu 24.04 / 22.04 容器、Windows 虚拟机）；没有空位或连不上时立即改用 GitHub 执行机。`ci.yml` 自行预留 |
| **HarmonyOS 构建** | `ohos-compile.yml`、`ohos-hap.yml`、`ohos-release-dispatch.yml` | macOS 编译 Dart AOT（与本地构建同传 `DSH_OHOS_BUILD=true`），组装公开未签名 HAP。手动构建可指定同仓可信版本与包摘要，选择复用完整 Linux 组件。校验 `pkgContextInfo.json` 与标准化 OHMUrl 字节码记录，发版派发 |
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
