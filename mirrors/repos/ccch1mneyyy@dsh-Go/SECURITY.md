# 安全问题报告

[English](SECURITY.en.md)

请不要在公开 Issue、评论或 PR 中提交漏洞利用细节、密钥、私钥、真实用户数据或完整诊断包。

## 如何私密报告

打开仓库的 [Security Advisories](https://github.com/ccch1mneyyy/dsh-go/security/advisories) 页面：

- 如果有 **Report a vulnerability**，使用该入口发送私密报告。
- 如果没有该入口，请先开一个只询问“如何私密联系维护者”的 Issue，等待私密联系方式。不要在该 Issue 中描述漏洞细节、附上复现数据或公布受影响的部署地址。

`SECURITY.md` 文件本身不会启用 GitHub 的私密漏洞报告功能。报告前请确认进入的是私密报告表单。

## 报告中包含什么

- App 版本、构建号、相关引擎或插件版本；源码问题注明提交。
- Android 版本、ABI，以及本机、SSH 或 DSH Remote 连接方式。
- 问题影响、触发条件和最小复现步骤。
- 使用虚构内容、测试账号或合成夹具的复现材料，以及必要的脱敏日志。
- 已验证和未验证的范围；若已检查其他版本，写明结果。

不需要提供真实 API Key、SSH 私钥、登录令牌或能访问私人对话的分享链接。如果自己的凭据已经泄漏，应先到对应服务撤销或更换。

## 范围与测试边界

可报告 App、Dart 通信包、内置桥接、运行时补丁及本仓库配套服务中的安全问题，例如凭据暴露、越权文件访问、审批绕过、未授权手机操作或分享访问控制问题。第三方依赖的问题请同时注明组件和固定版本。

只在自己的设备、账号、数据和获授权的环境中复现。不要为验证问题访问他人的内容、执行破坏性操作或影响线上服务。本政策不授予测试第三方服务的权限。

本机引擎可以执行工具和加载插件；“在手机上运行”不代表模型请求不离开设备。权限、模型数据和使用统计说明见[用户指南](docs/guide/README.md)。

## 受管凭据和额外费用

在随应用提供的 DSH 引擎里，[桥接插件](runtime/bridge/dsh-go-bridge/lib/tool-access.js)会拒绝内置文件工具直接访问当前本地凭据文件。已配置的供应商仍可通过凭据服务鉴权。这项检查只覆盖工具明确指定的本地文件，无法隔离通用命令、目录递归搜索、第三方插件或外部 Agent。

文件和命令权限不代表同意付费。引擎提示模型在额外调用收费接口前先说明服务商、模型、数量和预计费用，价格未知时也要说明并征得同意。[媒体工具](runtime/media/dsh-media/src/index.js)由主机单独确认，列出生成数量以及适用的时长、尺寸或质量。本地预算预留不保证服务商的扣费上限。其他调用仍受对应工具和服务商的控制。建议在服务商侧设置可用模型和消费限额。

## Android 权限、脚本和更新

- **设备控制**。可在[手机操控指南](docs/guide/zh/04-phone-control.md)查看每项授权。开启手机操控且持有 `WRITE_SECURE_SETTINGS` 时，[`A11yKeeper`](app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/phone/a11y/A11yKeeper.kt) 会尝试把缺失的服务加回启用列表，包括你在系统里手动移除之后。要停止自动恢复，先关掉 App 内的手机操控总开关，再关闭系统服务并撤销相应授权。Shizuku、通知使用权和投屏各有单独的授权。读屏结果和授权给[伙伴](docs/guide/zh/19-companion.md)的通知内容可能随请求发给所选模型。
- **酒馆脚本**。[`isSPresetBootstrap`](packages/dsh_tavern/lib/src/spreset/config.dart) 把两种已知的 `regex_bind/inject.js` 地址统一为包含 `jnai2d9kgnbs6xzx5c.com` 的文本，计算完整引导脚本的摘要。此步骤只比较文本，不发请求。[默认原生模式](packages/dsh_tavern/lib/src/engine_script_library.dart)会跳过匹配的引导脚本。外部模式或改写过的脚本不适用这一规则。允许脚本及联网时，导入的内容能在酒馆网页里运行并访问网络。摘要不验证远端返回的代码。只导入可信内容，必要时在[酒馆安全设置](docs/guide/zh/13-tavern.md)禁用脚本及联网。
- **网络和更新**。[`dsh-market-pro.com` 和 `api.dshfind.com`](app/lib/state/plugins/plugin_market.dart) 提供第三方插件目录，默认选择前者。[`go.chimneys.ai` 和 `dl.chimneys.ai`](app/lib/update/update_config.dart) 用于发布和更新，公开构建可能回退到 `ghfast.top` 或 `gh-proxy.com` 等 GitHub 下载代理。[下载器](app/lib/update/downloader.dart)校验文件 SHA-256，[安装器](app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/update/ApkInstaller.kt)对照已安装应用检查包名和签名。首次安装请独立核实来源和签名，遇到系统安全警告请先暂停安装。
- **本机引擎与构建**。本机 Linux 环境需要从应用私有目录执行程序，因此 [Android 构建](app/android/app/build.gradle.kts)保留 `targetSdk = 28`。[Android 10](https://developer.android.com/about/versions/10/behavior-changes-10) 对目标 API 29 及以上应用限制这种执行方式。`--remote-only` 省去运行时资源，仍须核对 APK 的实际权限声明。独立的 `--remote-chat` 构建还移除手机操控、录屏、通知读取、悬浮窗及安装 APK 等声明。它保留远程主机访问、相机和麦克风等能力，与完整版共享部分实现。使用者仍须核实所连主机和授予的权限。可按[构建说明](CONTRIBUTING.md)核对同一标签的[依赖锁](runtime/locks/)、[补丁](runtime/patches/series)和[发布校验文件](docs/release.md)。

## 处理与披露

在私密渠道中沟通复现、影响和修复验证，再与维护者协调公开时间。报告请注明受影响版本；此处不设固定响应时限、修复期限、赏金或长期版本支持承诺。
