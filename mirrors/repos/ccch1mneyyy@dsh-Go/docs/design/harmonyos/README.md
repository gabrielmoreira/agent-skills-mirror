# 鸿蒙本机运行时总览

HarmonyOS 版与 Android 版共享同一套 Flutter/Dart 界面与协议；宿主为 ArkTS（`app/ohos/`），本机引擎以同进程 Node 24.22.1（`--jitless`）运行（`runtime/ohos/`），手机操控替换为系统操作（`app/ohos/entry/src/main/ets/phone/`），并支持可选 Linux 环境（TinyEMU 客体，`runtime/ohos/linux/`）。用户侧差异见 `docs/guide/harmony/`。

## 架构全景

```mermaid
flowchart TD
  Flutter["Flutter 协议与共享界面"] --> Ark["ArkTS 宿主与 MethodChannel"]
  Flutter --> Remote["远程主机（SSH / Relay / WebRTC）"]
  Ark --> Installer["单归档 runtime.zip 逐文件核验安装"]
  Installer --> Tree["应用私有运行时树"]
  Ark --> Lazy["NativeHost 首次按需动态加载"]
  Lazy --> Host["libdsh_host.so（Ark N-API）"]
  Host -->|"C ABI dsh_node_start / stop"| Node["libnode.so（独立引擎线程）"]
  Tree --> Node
  Node --> Services["DSH / 虚拟进程 / Publication / Lifecycle / Capabilities"]
  Services -->|"loopback 鉴权 HTTP / WS"| Flutter
```

- **构建与门禁**：构建安装步骤见 [`app/ohos/README.md`](../../../app/ohos/README.md)；严格 ArkTS 编译用 `tooling/ohos/check-arkts.sh`；全量门禁用 `tooling/ohos/run-gates.sh`（[`GATES.zh.md`](../../../tooling/ohos/GATES.zh.md)）。
- **引擎补丁原则**：`runtime/patches/series` 为唯一顺序，`pins.json` 的 `targetSets.ohos` 在 Android 公共链后叠加 `ohos-*` 覆盖片；不得改变 Android 的运行时字节与行为。
- **能力边界**：鸿蒙版不提供无障碍手机操控、App 外悬浮桌宠/悬浮条、通知栏直接审批、App 内自更新与本机 pnpm 插件安装（可启停随包插件，或连接电脑管理）。

## 文档导航（本目录全量索引）

| 文档 | 内容 |
|---|---|
| [runtime-architecture.md](runtime-architecture.md) | 进程内 Node 宿主契约、N-API 符号隔离、HAP 原生库与单归档 `runtime.zip`、固定目录布局、托管技能安装、能力清单（`/dsh-go/v1/runtime-capabilities`）、前后台生命周期恢复与插件安装拒绝 |
| [platform-channels.md](platform-channels.md) | 全部 ArkTS MethodChannel / EventChannel 契约：网络、应用与深链、文件/相册/PDF/附件/WebView 文件选择、原生插件文件与媒体、通知、HMS 分享、性能与诊断、键盘几何、视频播放、图片快捷方式与伙伴桌面卡片 |
| [voice-and-speech.md](voice-and-speech.md) | 语音听写与录音（`dsh/voice`）、朗读与通话 PCM 播放（`dsh/speech`）、通话采集与能量判停、系统离线实时字幕（`dsh/streaming_asr`） |
| [speech-pcm.md](speech-pcm.md) | 朗读原生 PCM 后端底层契约（`runtime/tests/ohos/pcm-stream-native.py` 校验输入，保持原样） |
| [first-device.md](first-device.md) | 从 Linux 签名、旁加载 HAP 到鸿蒙设备与动效/日志采集实操指南 |
| [distribution-builds.md](distribution-builds.md) | 调试、指定设备发布（`device`）与上架构建（`store`）的签名材料与受限权限裁剪 |
| [device-validation.md](device-validation.md) | 真机验证清单、构建门与放行记录格式 |
