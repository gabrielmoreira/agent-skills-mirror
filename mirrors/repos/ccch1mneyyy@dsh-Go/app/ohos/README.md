# HarmonyOS 工程

用 [oh-flutter](https://atomgit.com/oh-flutter/flutter_flutter) 3.47.9-ohos 构建，最低 API 26（模板的 `compatibleSdkVersion`，也是这一版 Flutter 引擎的要求）。安卓不读这个目录。

```sh
FLUTTER_OHOS=/path/to/flutter-ohos/bin/flutter \
DSH_OHOS_NATIVE_LIBS=/path/to/hap-libs/arm64-v8a \
DSH_NODE_HEADERS=/path/to/node-v24.22.1/src \
DSH_OHOS_RUNTIME=/path/to/dsh-runtime-rawfile.zip \
  tooling/ohos/build-hap.sh
```

`DSH_OHOS_NATIVE_LIBS` 是 `runtime/ohos/native/build-hap-libs.py` 的输出（见 `runtime/ohos/node/BUILD.md`），只在本次构建放进 `entry/libs/arm64-v8a`，缺少必需库时构建失败。

完整包从 `DSH_OHOS_RUNTIME` 传输包提取 `dsh-runtime/runtime.zip`。构建后会核对 HAP 里的原始字节、Stored 存储方式和运行时清单。脚本向 oh-flutter 传 `--no-codesign`，仅在指定 `--distribution` 时另行签名。

只调试界面与 ArkTS 时，运行 `FLUTTER_OHOS=/path/to/flutter-ohos/bin/flutter tooling/ohos/build-hap.sh --skeleton`。不需要上述三个原生输入，产物为 `app/build/hap/dsh-go-skeleton-unsigned.hap`。该调试包不含本机引擎，需要调试签名时加 `--distribution debug`。

## 现状

- 测试包从 2026-11-06 起在 HBN-AL00（HarmonyOS 7.0.0.111）上旁加载安装运行，本机引擎、远程主机、语音、通话都在用；还没有上架应用市场。各通道的协议和尚待真机确认的边界在 `docs/design/harmonyos/`，总览是那里的 `README.md`。
- 和 Android 的差别按功能处理：能做的直接用同一套界面，做不到的由 `androidSystemFeaturesProvider` 隐藏，用户能看到的差别写在 `docs/guide/harmony/`。没有手机操控（换成系统操作）、App 外的宠物和悬浮条、无障碍。
- 仓库里的权限是联网、读网络状态、振动、麦克风、持久文件授权（`FILE_ACCESS_PERSIST`）及远程连接可选静音模式所用的普通后台权限（`KEEP_BACKGROUND_RUNNING`）。文件走系统选择器，不申请 `READ_MEDIA`。读剪贴板（`READ_PASTEBOARD`）和本机任务保活（`KEEP_BACKGROUND_RUNNING_SYSTEM`）是受限权限，只在 debug/device 签名的包里由 `tooling/ohos/hap-distribution.py` 加上，应用市场版本没有。
- 远程连接默认使用系统短时任务。开启静音实验后，退后台时额外尝试音频长时任务，只写全零 PCM；系统可能通知、拒绝或中止，不保证延长后台时间，也不重试当前后台周期。
- 图标是 1024px 分层图，来自 `app/assets/brand/tile.svg`；三个备用图标和两个快捷方式图标由 `tooling/ohos/make-launcher-icons.py` 生成。
- 长按桌面图标有新对话和语音输入。最近对话发不到桌面，公开的 `shortcutManager` 没有发布接口。语音输入只在系统说明是桌面快捷方式拉起时才开麦克风，其他应用带同样参数只会开新对话。
- 设置 › 主题可以换桌面图标（`bundleManager.setAlternateIcon`），也可以把自己的图片做成桌面快捷方式（AppGallery Kit，见 `docs/design/harmonyos/platform-channels.md`，真机表现待确认）。
- 伙伴小屋有一张 2×4 的桌面卡片（`CompanionFormAbility`、`ets/widget/pages/CompanionCard.ets`），点开回到小屋；卡片只在 App 运行时更新。
- 冷启动有启动动画（`dsh/launch`），设置 › 主题可以换自定义启动画面。系统启动页的图标不能跟着备用图标换，所以系统启动页上总是默认图标。

## 安装包包含的可选组件

公开 HAP 工作流（`.github/workflows/ohos-hap.yml`）默认带图片编解码器 `libdsh_image_codec.so`，不含本机 Linux 和原生 Python 库。维护者可[显式选择可信来源包并复用其中的 Linux 组件](../../tooling/ohos/README.md)。缺少安装清单或原生库时，Linux 设置页首次打开就会显示 `ERR_OHOS_LINUX_ASSETS_UNAVAILABLE`，可直接进入远程主机管理，或换用带组件的安装包。重新签名、重启或删除 Linux 数据都补不齐缺失的文件。

- 本机 Linux 需要两份构建输入。给 `runtime/ohos/native/build-hap-libs.py` 传 `--tinyemu-source` 生成 `libdsh_linux.so`，再给 `runtime/ohos/package/compose-runtime.py` 传 `--linux-assets`，指向 `tooling/ohos/build-linux-assets.py` 产出的六项安装资产。使用 `tooling/ohos/ci/package-hap.sh` 时将同一资产目录设为 `DSH_OHOS_LINUX_ASSETS`。构建后检查 `audit-hap.py` 的 `linuxAssets` 报告，只有原生库也无法安装。
- 原生 Python 需配套 `libdsh_python.so`、`libpython3.14.so` 和 `compose-runtime.py --python-bundle` 的标准库。可执行的命令与受信任代码边界见 [原生 Python 说明](../../runtime/ohos/python/README.md)。
- 本机图片附件使用原生编解码器。若相册 JPEG 开头依次是 Exif 和 JFIF，兼容层把副本中的 JFIF 移到 Exif 前，保留方向信息供原生解码器处理。已确认不透明的图片优先压成 JPEG。JPEG 编码器明确失败或输出容器扫描不通过时，尝试用同一帧生成 WebP。两种输出都要经过容器检查和解码验证。

## 测试包

在 Linux 上打测试包时，可从仓库的 macOS 构建任务取得 Dart AOT 产物。

1. 推到 `ohos/**`（或 `claude/harmonyos-ohos`），`.github/workflows/ohos-compile.yml` 编出 `ohos-aot-<sha>`（`arm64-v8a/`、`flutter_assets/`）。
2. 本机准备原生库（`runtime/ohos/native/build-hap-libs.py`，见 `runtime/ohos/node/BUILD.md`）和运行时（`runtime/ohos/package/compose-runtime.py`，输出 `dsh-runtime-rawfile.zip`）。
3. `check-arkts.sh --full --hms-stubs --aot … --native … --runtime … --node-headers …` 打出未签名 HAP，并用 `audit-hap.py` 逐项核对。
4. `tooling/ohos/device.sh install <hap>` 用仓库外的签名材料（默认 `~/keys/dsh-ohos`，AGC 调试证书和 profile）签名并装到连着的手机；`device.sh log` 取日志。第一次在新手机上装见 `docs/design/harmonyos/first-device.md`。

伙伴包不在仓库里。要让测试包带上它，用 `tooling/ohos/bundle-companion-pack.py --aot <ohos-aot-sha> --pack <zip> --out <dir>` 把它加进 Dart 产物，再把 `--out` 交给第 3 步的 `--aot`（见 `docs/design/companion.md`）。

## 依赖

插件的鸿蒙实现在 `pubspec_overrides.ohos.yaml`，按 tag 锁定，只在构建 HAP 时生效。`material_ui`、`cupertino_ui`、`xterm`、`gpt_markdown` 没有鸿蒙 fork，它们的 `switch (defaultTargetPlatform)` 因为多出 `TargetPlatform.ohos` 而编不过，构建时由 `tooling/ohos/vendor_platform_switches.py` 复制到 `.vendor` 并让 `ohos` 走 android 分支。框架里长按振动、长按拖选的放大镜、滚动时工具栏淡出直接读 `defaultTargetPlatform`，`ThemeData.platform` 改不到，由 `tooling/ohos/patch_framework.py` 在 SDK 里改这几处分支（Dart 由 Actions 编译，所以要走那边才生效）。`flutter_webrtc` 没有鸿蒙实现，远程连接会自动退回中继。`share_plus`、`connectivity_plus` 没有可用的公开 fork，由 ArkTS 侧实现它们的通道（`HmsSharePlugin.ets`、`ConnectivityPlugin.ets`）。

## 宿主

下面按仓库固定的 `3.47.9-ohos-1.0.0` 区分调试包与 AOT 发布包。Windows 一栏依据 [Windows 11 x64 构建记录](https://github.com/ccch1mneyyy/dsh-Go/issues/731)，没有在 Windows 上跑过的步骤单独标出。

| 步骤 | Linux | macOS arm64 | Windows x64 |
|---|---|---|---|
| `flutter create` / `pub get` / `analyze` / `test` | 官方 Dart 缺少 `Abi.ohos*`，使用 `fluttertpc_dart_native` 前需处理对应引用 | 可以 | 未逐项验证 |
| 未签名 debug HAP | 可复用已有 Dart 产物组包，见上方测试包流程 | 可用 oh-flutter 构建 | DevEco Studio 26.0.0.821 下，`flutter build hap --debug --no-codesign` 已生成 `entry-default-unsigned.hap` |
| release AOT | 仓库流程复用 macOS 生成的 AOT 产物 | [CI 编译任务](../../.github/workflows/ohos-compile.yml)使用此环境 | 上述实测中 `gen_snapshot.exe` 与前端的 Dart 版本不匹配 |
| 签名和真机调试 | 可用仓库的设备脚本 | 可以 | 上述记录仅验证未签名调试包 |

遇到 `Invalid kernel binary format version` 时，核对对应构建模式下的 `gen_snapshot` 和 Dart 前端版本。该 Windows 环境的生成器使用 Dart 3.12.2（kernel 130），前端使用 3.13.3（kernel 138）。需要匹配版本且支持 OHOS 目标的生成器。换成标准 Flutter 的同版本工具仍可能缺少 OHOS 目标。

可使用 DevEco Studio 自带的 `hvigor`、`ohpm` 和 HarmonyOS SDK，也可使用匹配的 Command Line Tools。真机安装需要匹配应用和设备的签名材料。仅有公开的 OpenHarmony SDK 可以编译原生库，无法完成面向华为手机的完整签名安装流程。

## ArkTS 检查

```sh
JAVA_HOME=/path/to/jdk tooling/ohos/check-arkts.sh --sdk /path/to/ohos-sdk/linux
```

真编译，不是类型擦除：公开源的 hvigor 6.26.9 → restool → ets-loader 严格 ArkTS → es2abc → 未签名 HAP，不用登录，下载一次后可以断网跑。它在临时副本上工作，诊断按文件写进 `<work>/diagnostics.txt`，有错误或有文件没进字节码就退出 1；警告默认不算失败，`--werror` 才算。`--with-forks` 把 `pubspec_overrides.ohos.yaml` 的七个 fork 一起编。

`--full` 再往前一步，打出除签名外完整的 HAP：Dart 产物来自 Actions 的 `ohos-aot-<sha>`，原生库来自 `build-hap-libs.py`，运行时来自 `compose-runtime.py`，`libdsh_host.so` 由 hvigor 走 `entry/src/main/cpp/CMakeLists.txt` 现编。之后 `tooling/ohos/audit-hap.py` 把 HAP 里的每个库、每个运行时文件和输入逐一核对。

```sh
JAVA_HOME=/path/to/jdk tooling/ohos/check-arkts.sh --sdk /path/to/ohos-sdk/linux --full \
  --aot /path/to/ohos-aot-sha --native /path/to/hap-libs/arm64-v8a \
  --runtime /path/to/dsh-runtime-rawfile.zip --node-headers /path/to/node-v24.22.1/src
```

- 这个 HAP 的 `compileSdkType` 是 OpenHarmony。加上签名就能装到华为手机上运行（上面的测试包就是这样来的），但上架应用市场要用 Command Line Tools 走 HarmonyOS 分支重打。
- 构建 HAP 时由 `build-profile.json5` 开启 `useNormalizedOHMUrl`。hvigor 同时生成 `pkgContextInfo.json` 和规范化的入口记录，`check-arkts.sh` 在解包后检查两者。调试证书需要其他包名时，请先改源码的 `AppScope/app.json5` 再重新构建，手改成品的 `module.json` 不会更新编译产物。
- 用 `tooling/ohos/build-hap.sh` 或 CI 编译 Dart 时会传 `--dart-define=DSH_OHOS_BUILD=true`，避免把报告 Linux 的鸿蒙引擎当作桌面应用，凭据走 `dsh/secrets`。
- `entry/build-profile.json5` 的 `ignoreResourcePattern` 不能删：restool 默认丢掉所有以点开头的文件，运行时清单里有 180 个，缺一个安装就失败。
- 用的是 OpenHarmony 分支，公开 SDK 只有这个。HMS 才有的 API 靠 `--hms-stubs` 的非官方声明编过调用方；设备上用的是系统自带的真 HMS，每项能力以真机结果为准，真 HMS SDK 没在这里编过。
- 不带 `--full` 的 HAP 不能运行：没有原生库，没有 Dart 产物。
- 工具不查的东西：权限名、分层图标的键名和图片内容；`entry` 下与 `AppScope` 同名的资源会被遮蔽，改坏了也不报。依赖里的部分类型错误会被降成警告。
