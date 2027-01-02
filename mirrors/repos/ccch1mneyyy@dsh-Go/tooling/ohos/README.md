# tooling/ohos

HarmonyOS 严格 ArkTS 检查、HAP 打包审计、依赖修补与全量门禁工具集。单入口门禁操作见 [GATES.zh.md](GATES.zh.md)，工程总览见 [app/ohos/README.md](../../app/ohos/README.md)。

## 主要工具

- `check-arkts.sh` / `build-hap.sh` / `audit-hap.py` / `device.sh`：严格 ArkTS 编译、HAP 组装、ELF/运行时逐项审计与真机签名安装。
- `run-gates.sh` / `run-gates.py`：OHOS 单入口离线门禁（详见 [GATES.zh.md](GATES.zh.md)）。
- `make-launcher-icons.py`、`bundle-companion-pack.py`、`build-linux-assets.py`、`vendor_platform_switches.py`、`patch_framework.py`：图标、伙伴包、Linux 资产与 Flutter 框架平台分支准备器。

## CI 发版打包（`ci/`）

- 公共仓 Release 后，`.github/workflows/ohos-release-dispatch.yml` 将已入 `main` 的完整 commit SHA 派发至私有构建仓 `ccch1mneyyy/dsh-go-ohos-build`（配置 `harmony-hap.yml` 与细粒度 Secret `OHOS_BUILD_DISPATCH_TOKEN`）。
- 私有仓取用公共仓 `ohos-compile.yml` 为同一提交编译的 Dart AOT，在服务器（标签 `dsh-go-server`）上执行 `ci/package-hap.sh`（调用 `check-arkts.sh --full --hms-stubs` 与 `audit-hap.py`）产出未签名旁加载 HAP `dsh-go-ohos-<sha>-unsigned-hap`。服务器不可用时，手动运行并勾选 `backup_runner` 改用备用机（标签 `harmony,dsh-go-ohos-build`）；签名与真机安装仍在维护者主机完成（见 [docs/design/harmonyos/first-device.md](../../docs/design/harmonyos/first-device.md)）。
- Linux runner 需安装 JDK、CMake、Ninja、OpenHarmony API 26 SDK 并配置 `OHOS_SDK`、`DSH_OHOS_NATIVE_LIBS`、`DSH_NODE_HEADERS`。**官方发版脚本硬性要求** `DSH_OHOS_NATIVE_LIBS` 中存在 `libdsh_image_codec.so`（配方见 [runtime/ohos/image/BUILD.zh.md](../../runtime/ohos/image/BUILD.zh.md)），缺失直接失败。
- 打包本机 Linux 时，在 `DSH_OHOS_NATIVE_LIBS` 放入 `libdsh_linux.so`，并设置 `DSH_OHOS_LINUX_ASSETS` 指向[构建产出的六项安装资产](../../runtime/ohos/linux/README.md)。CI 只提供其中一项会失败，完整包还会检查 HAP 审计报告中的 `linuxAssets`。两者都未提供时，构建日志明确标注不含本机 Linux。
- 手动运行公共仓 `ohos-hap.yml` 时，默认仍用固定的 v1.7.0 原生库，不含本机 Linux。要复用同仓可信 Release 的整组原生库（含图片编解码器），同时填写 `native_hap_version`（去掉 `v`）和 `native_hap_sha256`（`dsh-go-<版本>-ohos-unsigned.hap` 的小写 SHA-256）。先确认该包与当前 Node 和 SDK 配套。
- 只有来源包已含完整 Linux 组件时才勾选 `include_linux`。工作流校验整包摘要，提取 `libdsh_linux.so`，从嵌套的 `runtime.zip` 校验并复制六个固定文件，再用当前提交重新组装运行时。首次制作含 Linux 的包仍需按上面的本地构建流程提供两份输入。
- API 26 的 HMS 声明只在临时 SDK 副本中注册为 `@hms` 扩展。打包前检查反汇编中的 `@hms:` 模块请求。声明和字节码检查不代表真机功能验证。

## 上游依赖固定修补（`fork-fixes/` 与 `embedding-fixes/`）

- **`fork-fixes/`（`prepare-forks.py`）**：由 `check-arkts.sh` 与 `build-hap.sh` 离线调用，核对固定上游树指纹后修补 `webview_flutter_ohos`（`v4.13.1-ohos-1.0.2`）：
  1. `onSslErrorEventReceive` 默认改为 `handleCancel()`（不再无条件放行证书错误）；
  2. 新 WebView 默认及未知值 `mixedMode` 改为 `None`（`2`）；
  3. 暴露 `darkMode`（`@State` 跟随，不设 `forceDarkAccess`）与 `onRenderExited` 回调供 `IslandsPlugin.ets` 使用。
- **`embedding-fixes/`（`prepare-pasteboard.py`）**：按 `pasteboard-settlement.json`（含锁定哈希的 [LICENSE.flutter_har_zip.md](embedding-fixes/LICENSE.flutter_har_zip.md)）对固定上游 Flutter 嵌入层 HAR 应用三项离线差分：输入法粘贴 helper Promise 结算、触感预置效果与平台通道剪贴板查询结算。

## 非官方 HMS 最小声明（`hms-stubs/`）

- 仅用于公开 OpenHarmony SDK 下运行 `check-arkts.sh --hms-stubs` 静态编译调用方（覆盖 Share、Speech/TTS、PDF、Scan Kit 与 AppGallery Kit `productViewManager`）。
- 准备脚本在私有工作副本展开声明，绝不改写原 SDK 且拒绝覆盖原 SDK 已有同名声明。编译 0 错误仅记为 `UNCOMPILED_HMS`，不代表官方 HMS SDK 编译或真机行为。定向测试：`python3 tooling/ohos/tests/prepare-hms-sdk.test.py`。
