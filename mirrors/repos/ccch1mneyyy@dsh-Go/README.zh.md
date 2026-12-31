<p align="center">
  <a href="README.md">English</a> · <b>简体中文</b> · <a href="README.ja.md">日本語</a> · <a href="README.ru.md">Русский</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-zh-dark.webp">
    <img src="docs/assets/hero-zh-light.webp" alt="DSH Go：你的 AI Agent，手机和电脑一起用" width="100%">
  </picture>
</p>

<p align="center">
  基于 DeepSeek Harness 的社区客户端，也支持接入其他编码 Agent，覆盖 <b>Android · iOS · 鸿蒙 · Windows · macOS · Linux</b>（<a href="docs/guide/README.md">使用指南</a> · <a href="docs/architecture.md">架构地图</a>）。
</p>

<p align="center">
  <a href="https://github.com/ccch1mneyyy/dsh-go/releases/latest"><img alt="Android 8+" src="https://img.shields.io/badge/Android-8%2B-4B67B4?style=flat-square&logo=android&logoColor=white&labelColor=2B3245"></a>
  <a href="app/ios/README.md"><img alt="iOS 15+" src="https://img.shields.io/badge/iOS-15%2B-4B67B4?style=flat-square&logo=apple&logoColor=white&labelColor=2B3245"></a>
  <a href="app/ohos/README.md"><img alt="HarmonyOS 7+" src="https://img.shields.io/badge/HarmonyOS-7%2B-4B67B4?style=flat-square&labelColor=2B3245"></a>
  <a href="docs/design/desktop.md"><img alt="Windows x64" src="https://img.shields.io/badge/Windows-x64-4B67B4?style=flat-square&logo=windows&logoColor=white&labelColor=2B3245"></a>
  <a href="docs/design/desktop.md"><img alt="macOS 13+" src="https://img.shields.io/badge/macOS-13%2B-4B67B4?style=flat-square&logo=apple&logoColor=white&labelColor=2B3245"></a>
  <a href="docs/design/desktop.md"><img alt="Linux x64" src="https://img.shields.io/badge/Linux-x64-4B67B4?style=flat-square&logo=linux&logoColor=white&labelColor=2B3245"></a>
  <a href="LICENSE"><img alt="许可证 AGPL-3.0" src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF%E8%AF%81-AGPL--3.0-4B67B4?style=flat-square&labelColor=2B3245"></a>
  <a href="https://forum.chimneys.ai"><img alt="论坛" src="https://img.shields.io/badge/%E8%AE%BA%E5%9D%9B-forum.chimneys.ai-4B67B4?style=flat-square&labelColor=2B3245"></a>
  <a href="https://qm.qq.com/q/OEy2RqZnqY"><img alt="QQ 群 1132118290" src="https://img.shields.io/badge/QQ%20%E7%BE%A4-1132118290-4B67B4?style=flat-square&logo=tencentqq&logoColor=white&labelColor=2B3245"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/319451"><img src="https://trendshift.io/api/badge/trendshift/repositories/319451/daily" alt="DSH Go：Trendshift 全语言日榜第一（2026-10-30）" width="240" height="53"></a>
</p>

<a id="download"></a>
<p align="center">
  <a href="https://github.com/ccch1mneyyy/dsh-go/releases/latest"><img alt="从 GitHub Releases 下载" src="https://img.shields.io/badge/GitHub%20Releases-%E4%B8%8B%E8%BD%BD%E5%AE%89%E8%A3%85%E5%8C%85-4B67B4?style=for-the-badge&logo=github&logoColor=white&labelColor=2B3245"></a>&emsp;<a href="https://go.chimneys.ai/download"><img alt="从官网下载" src="https://img.shields.io/badge/go.chimneys.ai-%E5%AE%98%E7%BD%91%E4%B8%8B%E8%BD%BD-4B67B4?style=for-the-badge&labelColor=2B3245"></a>&emsp;<a href="https://github.com/ccch1mneyyy/dsh-go/stargazers"><img alt="GitHub Star 数" src="https://img.shields.io/github/stars/ccch1mneyyy/dsh-go?style=for-the-badge&logo=github&label=Star&color=4B67B4&labelColor=2B3245"></a>
</p>

<p align="center">
  <sub>Android arm64 APK（支持应用内更新） · iOS 未签名 IPA · 鸿蒙 未签名 HAP · Windows x64 安装包与便携包 · macOS dmg（Apple 芯片与 Intel） · Linux x64 一键运行 AppImage 与 tar.gz。</sub>
</p>

<br>

<h3 align="center">DSH 和其他 Agent，一个 App 全用上</h3>

<p align="center">
  手机上直接用原生界面和 DSH 聊，也能随时切到电脑上的 Claude Code、Codex、Antigravity、Gemini CLI、OpenCode、Qwen Code、Goose、Pi 以及自定义 ACP。<br>
  在<b>模型渠道</b>里填一次 API Key，就能共享给兼容的各个后端；电脑没装 DSH 也没关系，SSH 连上去就能跑独立 Agent 主机。
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-agents-zh-dark.webp">
    <img src="docs/assets/f-agents-zh-light.webp" width="100%" alt="五部手机扇形展示原生界面：Pi、Codex、DSH 对话、Claude Code、Antigravity">
  </picture>
</p>

<br>

<h3 align="center">蜂巢</h3>

<p align="center">
  把手机、Windows、Mac 和 Linux 主机上的 Agent 放在同一张图里，没有固定主从，大家平起平坐互相传话。<br>
  拉个房间就能<b>分工做</b>（共享任务看板、自动认领推进）或者<b>各想各的</b>（各自作答再汇总），每个席位单独管权限，需要拍板的命令统一收口到<b>等你决定</b>。
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-hive-zh-dark.webp">
    <img src="docs/assets/f-hive-zh-light.webp" width="100%" alt="跨设备蜂巢地图、多 Agent 协作群与任务看板、集中审批">
  </picture>
</p>

<br>

<h3 align="center">伙伴小屋、门廊和鲸屿</h3>

<p align="center">
  全屏 Live2D 空间，记忆留在手机本地。平时闲聊，干活时也能直接让她帮你在蜂巢里拉人处理，做完再叫你。<br>
  去<b>门廊</b>串门收发手账明信片、领一座自己的 3D <b>鲸屿</b>；用不上的功能随时在<b>精简模式</b>里关掉就行。
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-companion-zh-dark.webp">
    <img src="docs/assets/f-companion-zh-light.webp" width="100%" alt="门廊明信片、Live2D 伙伴小屋与蜂巢任务卡、3D 鲸屿盒庭">
  </picture>
</p>

<br>

<h3 align="center">主题配色和桌宠</h3>

<p align="center">
  六套主题色、壁纸取色、四款桌面图标和三种图标风格。Deepy 和鲸娘干活时敲代码、做完翻跟头、闲下来打盹，打开「App 外显示」还能跟你到桌面。
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/f-theme-zh-dark.webp">
    <img src="docs/assets/f-theme-zh-light.webp" width="100%" alt="主题设置、配色与功能图标风格">
  </picture>
</p>

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/pet-deepy-typing-zh-dark.gif"><img src="docs/assets/pet-deepy-typing-zh-light.gif" width="144" alt="Deepy 敲代码"></picture> <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/pet-deepy-happy-zh-dark.gif"><img src="docs/assets/pet-deepy-happy-zh-light.gif" width="144" alt="Deepy 完成"></picture> <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/pet-girl-typing-zh-dark.gif"><img src="docs/assets/pet-girl-typing-zh-light.gif" width="144" alt="鲸娘 敲代码"></picture> <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/pet-girl-happy-zh-dark.gif"><img src="docs/assets/pet-girl-happy-zh-light.gif" width="144" alt="鲸娘 完成"></picture>
  <br><sub>互动动画：<a href="https://github.com/wp3171216237">淡定吃糖</a></sub>
</p>

<br>

## 还有这些功能

- **本机或远程都能跑**：移动端内置 DSH `0.3.0-rc.2` 引擎，覆盖 Android（Ubuntu）、iOS（NodeMobile + 可选 Alpine Linux）和鸿蒙（Node + 可选 Linux）；Windows / macOS / Linux 桌面端自带 Node 22 与加密局域网网关，也随时可经 SSH 或 [DSHarness Remote](https://github.com/liguobao/ds-harness-remote) 切到远程电脑。
- **原生聊天体验**：干活中途随时插话或排队，同一个会话在原生界面和官方网页版之间一键互切，支持流式交互卡片、HTML 小应用、语音输入和实时语音通话。
- **插件、连接器和 MCP**：内置插件市场，支持飞书、企业微信、钉钉、Notion、Linear 等连接器，也提供自定义 MCP 服务器的原生配置（可从 Codex / Claude Code 导入）。
- **手机操控**：按需开启本机辅助操作（Android 无障碍 / Shizuku、iOS CoreDevice / XCTest、鸿蒙系统操作），密码、支付等敏感界面默认拦截交还本人。
- **分享、酒馆和六国语言**：支持分享卡、端到端加密对话回放链接、内置 SillyTavern 兼容**酒馆**，界面原生支持 English、简体中文、日本語、Русский、한국어 和 Español。

## 安装

- **Android（8.0+）**：在 [GitHub Releases](https://github.com/ccch1mneyyy/dsh-go/releases/latest) 或[官网下载页](https://go.chimneys.ai/download)下 `arm64` APK（支持应用内更新）。系统须支持 `arm64-v8a`，仅支持 `armeabi-v7a` 的 32 位系统无法安装此包。
  - 如果安装器显示 `PackageInfo is null`，先确认系统为 Android 8.0 及以上且支持 `arm64-v8a`。核对下载文件与发布页 APK 的大小，下载不完整时请重新下载。仍失败时，请附上手机型号、系统版本、APK 文件名和错误截图。排查前无需卸载旧版，以免丢失本机数据。
- **iOS（15.0+）**：在 Releases 下 `*-ios-unsigned.ipa` 自签安装，或按 [app/ios/README.md](app/ios/README.md) 自己编。
- **鸿蒙（7.0 / API 26+）**：在 Releases 下 `*-ohos-unsigned.hap` 签名旁加载（[首次上机指南](docs/design/harmonyos/first-device.md) · [app/ohos/README.md](app/ohos/README.md)）。
- **Windows（x64）**：在 Releases 下 `dsh-go-windows-x64-*.zip`，解压就能跑（自带 Node 22 和 VC++ 运行库，手机扫码即可局域网配对）。
- **macOS（13 及以上）**：下载 `dsh-go-macos-arm64-*.dmg`（Apple 芯片）或 `dsh-go-macos-x64-*.dmg`（Intel），把 DSH Go 拖进「应用程序」。安装包没有经过 Apple 公证：第一次打开被拦后，到「系统设置 › 隐私与安全性」点**仍要打开**。自带 Node 22 与 npm，支持应用内更新。
- **Linux（x64）**：下载单文件一键运行包 `dsh-go-linux-x64-*.AppImage`（赋予可执行权限后双击或直接运行，自带 Node 22 与托盘/密钥运行库，无需 `libfuse2`）；或解压 `dsh-go-linux-x64-*.tar.gz` 运行 `./dsh_go`（可选 `./install-linux.sh` 安装应用菜单启动器与图标）。
- **NixOS / Nix（x86_64 Linux）** 启用 flakes 后，在仓库根目录执行 `nix run .#dsh-go` 即可运行，也可用 `nix profile add .#dsh-go` 安装启动器和桌面菜单入口。Flake 封装的是固定的 [Linux 2.3.0 发行包](https://github.com/ccch1mneyyy/dsh-Go/releases/tag/v2.3.0)，不会编译当前工作区的改动。

  要试用其他 AppImage（包括用 `tooling/build-desktop-linux.sh --format appimage --out dist` 自行构建的包），可参考 [NixOS AppImage 指南](https://wiki.nixos.org/wiki/AppImage)，把示例路径换成实际文件路径。

  ```sh
  nix-shell -p appimage-run
  appimage-run ./dist/dsh-go-linux-x64-VERSION.AppImage
  ```

首次打开可以选**本机运行**、**连远程主机**或**只用酒馆**，后两种不用装本机环境。

<details>
<summary><b>从源码构建</b></summary>
<br>

- **Android**（Linux x86_64，前置依赖看 [CONTRIBUTING.md](CONTRIBUTING.md)）：

```bash
git clone https://github.com/ccch1mneyyy/dsh-go.git && cd dsh-go
bash tooling/setup-toolchain.sh && source tooling/env.sh
bash runtime/build-runtime.sh arm64-v8a
bash tooling/build-apk.sh -f arm64 --no-companion
```

在 x86_64 Android 设备上，可先构建仅连接远程主机的 APK。下面两个兼容选项都可以单独省略。

```bash
bash tooling/build-apk.sh --debug -f x64 --remote-only --no-companion -- \
  --dart-define=DSH_WIDE_LANDSCAPE=true --dart-define=DSH_X64_SKIA=true
```

`DSH_WIDE_LANDSCAPE` 让高度不足 480 逻辑像素的短宽屏也按宽度分栏。遇到 Vulkan 花屏时，`DSH_X64_SKIA` 可让 x64 构建切换到 Skia。当前 Flutter 引擎已将关闭 Impeller 的方式标为弃用，升级 Flutter 后请在目标设备上复测。需要本机引擎时，先运行 `bash runtime/build-runtime.sh x86_64`，再去掉 `--remote-only`。

只用远程聊天时，可运行 `bash tooling/build-apk.sh --debug --remote-chat --no-companion` 构建独立安装的 **DSH Go Chat**。它省去本机引擎、手机操控、悬浮窗、通知读取和应用内安装，保留远程连接、通知、相机和语音。升级和权限范围见[构建说明](docs/release.md)。

- **iOS**（macOS + Xcode）：先跑 `tooling/ios/prepare-engine.sh`，再到 `app/` 下构建（[app/ios/README.md](app/ios/README.md)）。
- **鸿蒙**：见 [app/ohos/README.md](app/ohos/README.md) 和[首次上机指南](docs/design/harmonyos/first-device.md)。
- **Windows 桌面端**：见 `tooling/build-desktop.ps1` 和 [docs/design/desktop.md](docs/design/desktop.md)。
- **macOS 桌面端**：装好 Flutter 3.47.7 与 Xcode 后运行 `tooling/build-desktop-macos.sh --out dist`，每种芯片各出一个 `.dmg`（详见 [docs/design/desktop.md](docs/design/desktop.md)）。
- **Linux 桌面端（x64）**：按 [CONTRIBUTING.md](CONTRIBUTING.md) 安装 GTK3 等构建依赖后运行 `tooling/build-desktop-linux.sh --out dist`，直接运行 `dsh-go-linux-x64-*.AppImage`（或解压 `.tar.gz` 运行 `./dsh_go`；详见 [docs/design/desktop.md](docs/design/desktop.md)）。

</details>

<details>
<summary><b>常见问题</b></summary>
<br>

- **是 DeepSeek 官方出的吗？收费吗？** 不是。DSH Go 是免费开源的社区客户端，基于 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 开发；模型请求直连你自己配的提供方，按提供方计费。
- **一定要装本机引擎吗？** 不用。可以直接通过 SSH、DSH Remote 或 Windows / macOS / Linux 桌面端局域网网关连电脑；电脑没装 DSH 也能经 SSH 直接部署独立 Agent 主机。
- **用不上伙伴小屋、酒馆或桌宠怎么办？** 去 **设置 › 界面 › 精简模式** 按项关掉就行，本地数据和记忆不会丢，想用再开。
- **隐私和统计怎么处理？** 模型请求只发给你自己配的提供方。匿名聚合统计可以在 **设置 › 隐私与分享** 随时关掉（鸿蒙默认关闭不上报），绝不含对话、提示词、密钥或文件。更多看[常见问题](docs/guide/zh/11-faq.md)。

</details>

## 隐私与风险提示

AI 回答和工具执行可能会出错，也可能被外部网页或文件里的内容误导；命令和手机操控都会动到真实文件和账号。请在有支付或重要数据的设备上保留默认拦截（[手机操控指南](docs/guide/zh/04-phone-control.md)），分享前先看预览，重要资料记得备份。软件按「现状」提供，无担保条款见 [LICENSE](LICENSE) 第 15–17 条。

## 社区与参与贡献

目前暂不收外部 PR，有 bug 或建议欢迎去 [Issues](https://github.com/ccch1mneyyy/dsh-go/issues) 提（[CONTRIBUTING.md](CONTRIBUTING.md)）。写插件可以看[插件教程](docs/plugins/README.md)和 [SDK](sdk/plugin-kit/README.md)；安全问题请按 [SECURITY.md](SECURITY.md) 私密报告。

<a id="community"></a>

- **论坛**：[forum.chimneys.ai](https://forum.chimneys.ai) · **QQ 群**：`1132118290`（[点此加群](https://qm.qq.com/q/OEy2RqZnqY)） · **微信群**：扫下方二维码（每周更新）
- **姊妹项目**：**[DSH-TUI](https://tui.chimneys.ai/)**（[GitHub](https://github.com/ccch1mneyyy/dsh-TUI)）—— 同一作者的 DeepSeek Harness 终端界面。

<p align="center">
  <a href="https://qm.qq.com/q/OEy2RqZnqY"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/qr-qq-zh-dark.webp"><img src="docs/assets/qr-qq-zh-light.webp" width="260" alt="QQ 群 DSH-Go！！，群号 1132118290"></picture></a>&emsp;&emsp;<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/qr-wechat-zh-dark.webp"><img src="docs/assets/qr-wechat-zh-light.webp" width="260" alt="微信群 DSHGo 2群"></picture>
</p>

## 授权与致谢

- **代码许可**：主体采用 [AGPL-3.0](LICENSE)，`sdk/` 和 `examples/` 采用 **MIT**，第三方声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- **品牌与素材**：DSH Go 名称、标识及 Deepy / 鲸娘形象不在 AGPL 授权范围内，发修改版请换用自己的名称和素材（[ASSETS.md](ASSETS.md)）。
- **衍生发布**：欢迎 fork 学习或自用；若要发布衍生产品，请提前通过 [Issues](https://github.com/ccch1mneyyy/dsh-go/issues) 或[社区](#community)联系原作者 [ccch1mneyyy](https://github.com/ccch1mneyyy) 并标注本仓库。
- **致谢**：[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)、[DSH-TUI](https://github.com/ccch1mneyyy/dsh-TUI)、[ds-harness-remote](https://github.com/liguobao/ds-harness-remote)。

<p align="center"><sub>DSH Go 是社区开发的非官方客户端，与 DeepSeek 没有关联，也不代表 DeepSeek。</sub></p>
