# iOS 工程

Flutter 3.47.7，Xcode 26（CI 用 26.6；本地 Mac 在线时改用其一次性虚拟机里的 26.5，见 `.github/workflows/local-mac.yml`，发布 IPA 始终用 26.6），最低 iOS 15。依赖走 Swift Package Manager（无 CocoaPods `Podfile`）。原生通道覆盖核对见 [tooling/ios/CHANNEL_COVERAGE.md](../../tooling/ios/CHANNEL_COVERAGE.md)，手机操控契约见 [tooling/ios/phone-control/UI-CONTRACT.md](../../tooling/ios/phone-control/UI-CONTRACT.md)。

## 在 Mac 上编译

需要本机引擎时先准备一次（需 Python 3.11+ 与网络，产物写入被忽略的 `app/ios/Engine/`；跳过也能编，但仅可连远程主机）：

```sh
tooling/ios/prepare-engine.sh
cd app && flutter pub get && open ios/Runner.xcworkspace
```

- **签名与 App Group**：在 Xcode 中为 `Runner` 与 `ShareExtension` 选择同一 Team（自动签名会自动注册 App Group）。免费 Personal Team（7 天有效期、最多 3 台设备、无推送）若无法注册 App Group，可临时移除 `ShareExtension` 与两份 `.entitlements`。
- **修改 Bundle ID**：需同步修改三处——两个 target 的 `PRODUCT_BUNDLE_IDENTIFIER`、两份 `.entitlements` 的 App Group、`ShareExtension/ShareInbox.swift` 的 `group`（扩展 ID 须以主应用 ID 开头）。
- **真机与无签名编译**：

```sh
flutter run --release -d <设备>
flutter build ios --simulator --debug
flutter build ios --release --no-codesign
```

## 引擎 Framework 与 iSH 客体布局

- **Node Addon Framework**：`build-engine-native.sh` 将两份 addon 输出为 `DshFlock.framework/DshFlock` 与 `DshRequireBuiltin.framework/DshRequireBuiltin`，连同 `DshNodeHost.framework` 嵌入 `Frameworks/`。`embed-engine.sh` 会核对预准备 ZIP 的布局，旧布局或缺件直接失败并要求重跑 `prepare-engine.sh`；`CODE_SIGNING_ALLOWED=NO` 产出的未签名 framework 安装前须完整重签。
- **iSH 可选 Linux（`DshGuest.framework`）**：由 `tooling/ios/build-ish.sh <iphoneos|iphonesimulator> <out>` 从固定 `OpenMinis/ish-arm64` 构建（首次需 `brew install llvm lld meson ninja` 并将 LLVM/lld 放进 `PATH`，详情见 [tooling/ios/ish/README.md](../../tooling/ios/ish/README.md)）。缓存在 `Engine/build/<sdk>/guest`，按输入与工具链 SHA-256 命中；Archive 拒绝 framework 外的裸原生代码。

### 可选 Linux 的 Shell 契约

- 未安装 Linux 时由 `just-bash` + 引擎 Node Worker 处理命令；已安装且接入可信原生 owner 后，普通脚本整段交给 iSH（`/bin/sh` Alpine ash，`git`/`rg`/`jq` 等按客体实际安装为准），缺包或故障直接报错、不静默回退虚拟后端。
- 仅 `/workspace` 与私有 `/tmp` 挂载宿主目录，`danger-full-access` 也不能突破 iOS 沙箱；静态明确的 `node script.mjs` 仍走引擎 Node Worker，混用 guest 命令或动态执行的脚本直接拒绝。
- iOS 客体默认设置 `PIP_NO_CACHE_DIR=1`。pip 的 HTTP 缓存会对 `/tmp` 的下载临时文件使用共享映射，绑定挂载只支持私有映射。禁用缓存可避开下载结束时的 `OSError(95)`，代价是再次安装可能重复下载。要复用依赖，可先用 `pip download -d wheels` 下载到工作区，后续安装时加 `--no-index --find-links wheels`。如已配置支持共享映射的临时目录，可在客体内执行 `unset PIP_NO_CACHE_DIR` 恢复缓存。

离线回归检查（不启动 iSH）：

```sh
npm ci --ignore-scripts --prefix runtime/ohos/process
python3 runtime/ohos/process/build-just-bash.py
node --test tooling/ios/guest-tests/route.test.mjs runtime/tests/ios-guest-policy.test.mjs
python3 tooling/ios/tests/guest-admission.test.py -v
```

## 当前平台架构与限制

- **本机引擎**：与鸿蒙共用 `runtime/ohos/` 基础层（同进程 NodeMobile 24.22.1 `--jitless`，首次加载按需启动，解压约 160 MB）；与鸿蒙不同，iOS 支持停止后原地重启（`runtime/ios/host/node_runner.cc`），且通过系统 ImageIO（`runtime/ios/image/ios-sharp.cjs` + `image_binding.cc`）提供本机图片缩放/校验（透明图存 PNG）。
- **堆与 FD 边界**：V8 老生代初始上限 256 MiB。主引擎逼近上限时，若 iOS 报告当前 App 仍可分配至少 256 MiB，则增加 128 MiB，最多到 2048 MiB。回收后用量足够低时 V8 恢复初始上限。Worker 不随主堆扩容。无法再扩时以退出码 70 停止引擎。因 NodeMobile fd 跟踪哈希不匹配，主线程与 Worker 关闭 fd 跟踪（已打开原始 fd 随 App 退出释放）。
- **后台与通知**：退后台后系统很快暂停引擎，前台连续两次无法连接本地服务才重启，响应超时仅重试；iOS 26+ 支持 `BGContinuedProcessingTask` 延长运行中回合。未接 APNs，通知仅在 App 运行时送达。
- **宠物 PiP、小组件与实时活动**：App 外宠物走系统画中画（[tooling/ios/pet-overlay-tests/README.md](../../tooling/ios/pet-overlay-tests/README.md)）；`CompanionWidget` 扩展提供桌面小组件与锁屏/灵动岛实时活动（iOS 16.2+），经专用共享 Keychain 组传递只读快照（与凭据/配对隔离）。
- **音视频附件**：通过 `dsh/media_video` 用 AVPlayer 播放已落地的本地文件，支持系统解码器可读的格式。离开前台暂停，退出预览关闭播放器并归还纹理，原文件仍归附件缓存管理。
- **工具能力**：
  - `mcp__phone__*`（13 项共用目录，[tooling/ios/phone/README.md](../../tooling/ios/phone/README.md)）：默认本机 CoreDevice（查询/启动应用 + OCR 读屏），XCTest 为可选增强（[tooling/ios/phone-self-runner/README.md](../../tooling/ios/phone-self-runner/README.md)）；首次 30 分钟任务授权 + 逐次原生前台确认，敏感输入交还用户。
  - `mcp__browser__*`：独立 `WKWebView` 与 content world，按站点首次批准，拒绝填充密码/支付框。
  - `mcp__system__*`：提醒事项、联系人、选图、定位与图片 OCR，仅前台且逐次确认。
  - Siri/快捷指令（iOS 16+）：唤起并聚焦输入框，不自动发送。
- **平台差异**：不提供 `dsh/native-media` 语音、`dsh/dynamic_color`、`dsh/picture_shortcut`、Android 悬浮窗与 APK 应用内更新；设备内存 < 3.5 GiB 划为低档（其余中档，不用 `high`）；凭据存本机 Keychain（不随备份迁移，重装清除）；分享扩展通过响应链唤起主应用（失败留收件箱待下次打开送达）。

## 本地核对闪退记录

在仓库根目录运行 `python3 tooling/ios/engine-smoke/crash-notes.py --file "报告.ips"`，可查看触发异常的线程、前 24 帧及对应镜像的 UUID 和相对偏移。定位 Flutter 发布版堆栈时，应先核对同一构建的符号文件和镜像 UUID。仅凭重复的 `kDartSnapshotText` 无法确定具体的 Dart 调用。

命令只在本地读文件。分享前请检查摘要中的进程名、符号和源文件名，避免公开原始报告中的设备信息。

## 真机验收清单

| 场景 | 验证要点 |
|---|---|
| 首次引导与权限 | 全新安装仅提示通知与语音权限；拒通知后设置页可跳转系统设置 |
| 附件预览 | 本地和远程视频首帧、竖屏方向、进度与倍速；音频遇录音或来电暂停，退出后恢复录音；损坏文件可重试或另存 |
| 远程与语音 | 远程主机流式对话、局域网权限提示、中英文系统听写及来电打断恢复 |
| 快捷操作与分享 | 长按图标（含冷启动）、Safari 分享文字、HEIC 转 JPEG、一次分享 20 个文件及超限处理、`.dshgo` 与 `dshgo://` 深链、相册保存与 PDF/文件预览 |
| 重装与凭据 | 卸载重装后不残留旧登录态 |
| 本机引擎 | 安装断点续传、写/搜/bash 审批回合、原地重启、退后台恢复与中途强杀后「结果未知」横幅、大像素/透明图处理、重置保留技能与卸载回收空间 |
| 系统工具与操控 | Siri、内置浏览器站点批准与密码拦截、提醒/联系人/定位/OCR 逐次确认、CoreDevice 连续读屏与 XCTest 增强点击及返回主 App |
| 外观与适配 | 深色启动屏无闪白、中英文切换、4 款桌面图标切换与插件小窗主题跟随 |
