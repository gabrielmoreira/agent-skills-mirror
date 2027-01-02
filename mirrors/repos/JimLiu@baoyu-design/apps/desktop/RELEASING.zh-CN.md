# 桌面应用发布：macOS 签名与 Windows

[English](RELEASING.md)

Open Artifacts Desktop 的 macOS Apple Silicon 正式包使用 Developer ID 签名、Hardened Runtime、Apple 公证和
staple 票据，交付 ZIP 与同样签名、公证、staple 的 DMG；Windows x64 版交付安装程序和免安装 ZIP，暂未做代码签名
（见 [Windows](#windows)）。固定 Bundle ID 为 `dev.openartifact.desktop`。
桌面应用、lockfile 与包内 runtime 共用版本号。正式签名版从 GitHub 检查桌面更新，runtime 的更新另行处理。
用户在自己 Mac 上创建的作品应用仍使用本地临时签名。

## 签名材料

需要 **Developer ID Application** 证书及匹配的私钥，导出为密码保护的 `.p12`，包含 Developer ID 中间证书。
Apple Developer 网站下载的 `.cer` 只有公共证书，不能单独签名。加密 `.p12` 与私钥备份放在仓库外，密码单独
保存在钥匙串或密码管理器中。把备份导入临时钥匙串并实际签署可执行文件，验证它确实可恢复。

本机配置将加密材料保存在 `~/.open-artifacts-release/signing/`，清单记录证书、Team ID 及密码在钥匙串中的
service/account。还需另存一份安全备份，才能在另一台 Mac 恢复。私钥、`.p12`、`.p8`、密码、钥匙串数据库
不能提交到 git，也不能作为发布附件或 Actions artifacts 上传。改名为 Open Artifacts 之前做的配置可以继续用
`~/.open-artifact-release/` 目录和 `open-artifact-notary` profile：没有代码按名字读这个目录，profile 名由
`OA_NOTARY_PROFILE` 指定。

查看公开的签名身份：

```bash
security find-identity -v -p codesigning
```

公证凭据可用 Apple 账户加 **App 专用密码**，或团队的 App Store Connect API key。
Apple 账户的日常登录密码不能用于公证。以交互方式配置本机 profile：

```bash
xcrun notarytool store-credentials open-artifacts-notary \
  --apple-id '<Apple 账户>' --team-id '<TEAM_ID>'
xcrun notarytool history --keychain-profile open-artifacts-notary
```

团队 API key 则改用 `--key /安全路径/AuthKey_<KEY_ID>.p8 --key-id <KEY_ID> --issuer <ISSUER_ID>`。
不要把密码写进粘贴到聊天或日志中的命令。

## GitHub 配置

在仓库创建 **`macos-release`** Environment，只允许 `main` 分支与 `desktop-v*` tags，配置：

| 名称 | 类型 | 内容 |
| --- | --- | --- |
| `OA_MAC_CERTIFICATE_BASE64` | Secret | 加密 `.p12` 的 Base64 |
| `OA_MAC_CERTIFICATE_PASSWORD` | Secret | `.p12` 密码 |
| `OA_MAC_SIGNING_SHA1` | Variable | 证书完整 SHA-1，40 位大写 hex |
| `OA_APPLE_TEAM_ID` | Variable | 10 位 Apple Team ID |
| `OA_NOTARY_APPLE_ID` | Secret | 用于公证的 Apple 账户 |
| `OA_NOTARY_APP_PASSWORD` | Secret | 该账户的 App 专用密码 |

也可以用 `OA_NOTARY_API_KEY_BASE64`、`OA_NOTARY_KEY_ID`、`OA_NOTARY_ISSUER_ID`（团队 API key）替代两个
Apple 账户 Secret。只配置一种公证方式。Secrets 仅传入凭据准备步骤：证书导入临时钥匙串，实际签名并运行探针，
核对完整指纹与 Apple 访问权限，然后建立临时 `open-artifacts-notary` profile。钥匙串密码每次随机生成。
独立的 `always()` 步骤在成功或失败时恢复搜索列表，清理临时凭据。

先在 `main` 上手动运行 **Desktop release** 工作流的 `mode=validate`，只验证凭据，不打包或发布。
工作流进入 `main` 后可运行：

```bash
gh workflow run desktop-release.yml --ref main -f mode=validate
gh workflow run desktop-release.yml --ref main -f mode=package
```

所有模式都由 `plan` 先校验 tag 输入，检出后确认提交在 `origin/main` 上，再执行仓库代码、访问签名凭据。
所有任务都检出同一提交。`package` 和 `publish` 模式下，两个平台的开发版测试与打包并行。
macOS 启动器测试会重写内置运行时，因此单独使用一台 runner。每台 runner 内的测试文件仍串行执行。
只有 macOS 打包任务会在类型检查通过后导入签名凭据。候选包可能先生成，必须等三项测试任务和两个平台的
打包任务都通过才能发布。

`package` 构建并测试 runtime 与桌面应用，签名、公证 App 和 DMG，给[代码包](#代码包)签名，只上传 ZIP、DMG、代码包 ZIP、
三份 `.sha256`、`release.json`、`open-artifacts-updates-darwin-arm64.json` 和
`open-artifacts-desktop-darwin-arm64.json`，以及给 Open Artifact 0.19.x 用的更新文件
（`Open-Artifact-<VERSION>-darwin-arm64.zip` 和 `desktop-updates-darwin-arm64.json`，见[下文](#从-open-artifact-019x-升级)）
到 `open-artifacts-desktop-macos-arm64` Actions artifact，保留 14 天；同时 Windows job 构建并测试 Windows 候选包，
上传为 `open-artifacts-desktop-windows-x64`（见 [Windows](#windows)）。不创建 GitHub Release。
开发版测试使用原生 arm64 `macos-15` 和 `windows-latest`。生成的 WASM 已提交，无需重编 Rust/WASM。

## 隔离的签名 Mac

只有 macOS 签名打包任务可使用本机。在已配置的 Apple 芯片 Mac 上，先将发布提交推到 main，
再另开终端，使用该提交的完整 SHA 启动已安装的脚本。

```bash
caffeinate -i node "$HOME/.open-artifacts-release/runner/arm.mjs" "$(git rev-parse HEAD)"
```

保持终端开启。出现 `READY` 后，三分钟内一起推送两个发布 tag。只做演练时，用
`gh workflow run desktop-release.yml --ref main -f mode=package` 代替推送 tag。
只验证签名凭据时使用 `mode=validate`。每次启动只接一个任务。给启动命令附加 `--probe`
可单独检查虚拟机启动、注册和销毁，不接签名任务。

本机没有就绪、超时、提交不匹配、补发的历史代码与当前工作流提交不同，或保护任务不可用时，
GitHub 自动使用 `macos-15`。如果选中本机后掉线，签名任务连续 90 秒无人接单，
**Mac signing fallback** 会取消首次尝试，在同一次运行内重试中断的任务。其他尚未完成的检查也可能重跑。
重试均使用 GitHub 托管机器。任务一旦已被接手，失败时需先排查原因再重试。
签名、公证、安装包测试和发布前的所有检查保持不变。

宿主机运行检出目录之外、经过审查的 `scripts/mac-runner/arm.mjs` 副本。
宿主机的 `gh` 需要管理仓库 Runner 和变量的权限，这些凭据仅在宿主机使用。
脚本从关机的 Lume 模板 `oa-sign-base` 克隆独立的 NAT 虚拟机，核对 SSH 主机密钥、图形会话、
防火墙和命令行工具后，注册仅有一个随机标签的一次性 Runner。公开的 `OA_MAC_SIGNER`
变量只含提交、时间和标签。虚拟机里的普通用户 `signer` 无宿主机共享目录、剪贴板、音频或 VNC。
由 root 持有的脚本会在任务开始前核对工作流、任务名、引用、提交和运行次数。Apple 凭据仍由
`macos-release` 环境提供。

执行后确认终端打印了 `Destroyed`。如果宿主机意外断电，下次运行前检查是否有残留的 `oa-sign-*`
注册和副本。只移除对应任务的注册和虚拟机，保留关机的 `oa-sign-base` 模板。
下次启动会清除过期的就绪记录。及时更新模板和 Runner，重建前先看[模板配置清单](../../scripts/mac-runner/README.zh-CN.md)。

## 发布

桌面版有变化时，Open Artifacts 的发布才带上它。要发布的内容都提交之后，先问一句：

```bash
node scripts/desktop-changed.mjs          # 给脚本用时加 --json
```

它用本机已安装的依赖，把最新 `desktop-v*` tag 的应用和 `HEAD` 的应用各构建一遍，比较后给出一个结论。只看已提交的内容，
约十秒。

| 它说 | 原因 | 怎么做 |
| --- | --- | --- |
| Release Desktop with this version（`release`） | 代码以外的部分变了（Electron、引导代码、签名、`Info.plist`、图标）；或应用自己的代码变了（`apps/desktop`、`packages/library-page`、`packages/harness-kit`、`packages/ui`、打进包里的 npm 依赖）；或 `scripts/release-marks.json` 的 `minDesktop` 指定了还没发布的桌面版 | 两个 tag 一起推 |
| No Desktop release is needed, but look at the list（`optional`） | 只有和 runtime 共用的代码变了，或只有打包脚本变了 | 应用本身需要列出的某项改动就推两个 tag，否则只推 runtime 的 |
| No Desktop release（`none`） | 应用没有变化 | 只推 runtime 的 tag |

不发桌面版时，最新的桌面版保持原来的版本号，从 npm 得到新的 runtime；官网自己查找最新的 `desktop-v*` Release，继续提供
那一版下载。仓库里的版本号仍然只有一个，桌面端的 `package.json` 也一样。`node scripts/desktop-compat.mjs` 检查这样做
行不行：它用当前检出的 runtime 启动最新桌面版的代码；应用声明了更早的 `minRuntime` 时，再用那一版 runtime 启动当前代码。
Check (Windows) 在每个 PR 和每次推送 main 时都会运行它，npm 发布要等这项检查通过。

要发桌面版时，`desktop-v<版本>` tag 打在 runtime 的 `v<版本>` 同一个提交上，两个 tag 一起推送（见 `AGENTS.md` 的
Releasing）。没有任何流程会替你打桌面 tag。

1. 在仓库根目录运行 `node scripts/bump-version.mjs <版本>`，桌面端 `package.json` / `package-lock.json` 会随
   runtime 和其他包一起升级版本。写好对应的 `CHANGELOG.md`
   条目，运行 `node scripts/changelog.mjs --check <版本>`。
2. 将已验证的提交推送到 `main`，立即推送该提交上的两个标签（`git push --atomic origin vx.y.z desktop-vx.y.z`）。
   两端构建与 CI 并行。
   只接受不带前导零的稳定版本。tag 版本必须匹配应用、lockfile 与 runtime，提交必须在 `origin/main` 上。
3. tag 自动触发 **Desktop release** 的 `publish` 模式。也可手动发布一个已有的桌面 tag：

```bash
gh workflow run desktop-release.yml --ref main -f mode=publish -f tag=desktop-v<VERSION>
```

重试 0.27.0 的 Windows 检查时，使用上面的手动命令。工作流会确认 `e49bfe2e8f` 已在 main 上，
且只改动了 `test/lib/editing.ts` 和 `test/settings.test.ts`。Windows 使用这两处修复运行完整的
开发版测试，随后在测试目录中还原文件。打包前必须确保工作区干净，打包版测试全部使用原标签中的文件。

重试 0.28.0 的 macOS 检查时，也使用上面的手动命令。工作流会确认固定的启动等待超时测试修复已在
main 上，且只改动了 `test/dev-runner.test.ts`。只有启动器测试使用这项修复，打包任务始终使用原标签。

补发 0.31.1 时，在 main 上使用上面的手动命令。两个平台的类型检查都用 `55c7f809` 补齐
`design-systems.default` 的响应类型声明。工作流会校验该提交，并在打包前从标签还原
`src/library.ts`。开发版测试单独检出原标签。

两种入口都从 tag 构建、执行桌面检查，先给 App 公证并 staple 再归档；解开 ZIP 复验签名、证书指纹、票据与
Gatekeeper；单独给 DMG 签名、公证、staple；测试正式签名的桌面包和作品应用。
URL scheme 声明仍由现有的 `OA_DESKTOP_URL_SCHEME=1` 打包选项显式启用；启用后声明 `open-artifacts`，
以及给改名前写下的链接用的 `open-artifact`。

独立 publisher 不接触 Apple Secrets。它核对 macOS 候选包的源码、签名身份和文件摘要，以及 Windows 候选包的
源码和文件摘要。它先检查已有附件，再批量上传缺少的文件，下载并验证全部草稿附件后才发布。发布后再匿名
下载校验，最多同时下载四个文件。每个阶段都使用新目录，逐个比对 SHA-256。
已公开的 Release 不能再加附件，所以 Windows 构建失败也会拦住 macOS 的发布：修好后重新发布这个 tag（或用新版本）。
桌面版发布不改变 GitHub 既有 Latest。两端都要求同一提交通过 main 的两项推送检查并完成 npm 打包。
只有桌面版需要等待桌面候选包通过测试。在原运行中重试失败的 CI，再分别重试失败的发布任务。
保留原标签，代码需要修改时使用新版本。手动重试 0.40.5 及更早版本时沿用原有检查。

既有附件不可变：失败后只重跑 **publish job**，复用同一次构建的 artifact。同名文件字节不一致会拒绝继续，
部分上传的草稿也一样。需要重新构建不同内容时，使用新的版本/tag。
`release.json` 记录源码提交、签名身份、Apple submission ID 与 SHA-256；`release-win32-x64.json` 记录 Windows
包的源码提交与 SHA-256。

## 代码包

多数桌面版只改了应用的代码，在 166 MB 的 ZIP 里约占 1 MB。所以每个 macOS Release 还单独带上这份代码，已装的应用从下次启动起，
在自己的包以外加载它：

| 文件 | 内容 |
| --- | --- |
| `Open-Artifacts-<VERSION>-darwin-arm64-code.zip` | `Open Artifacts Code.bundle`，用应用的 Developer ID 签名：与 `app.asar` 里相同的 `out/`（不含引导代码），加一份写明 `version`、`shell`、`minRuntime` 的 `package.json`。 |
| `open-artifacts-desktop-darwin-arm64.json` | 应用读取的清单（`src/desktop-manifest.ts`）：`version`、`shell`、`codeId`、`minRuntime`、`importantSince`，以及整包 ZIP 和代码包 ZIP 的文件名、大小和 SHA-256。 |

0.43.4 及更早的应用不认识这两个文件，继续读 `open-artifacts-updates-darwin-arm64.json`，下载整包；0.19.x 也照旧读它自己的
清单。

**两个标识。** `shell` 是应用代码以外所有东西的摘要：Electron 版本、引导代码、对代码包签名的要求、打包方式、`Info.plist`
附加项、entitlements 和图标。代码包只在 `shell` 相同的应用里运行，所以这些东西一变，用户自然收到整包，不需要谁来判断。
`codeId` 是去掉版本号和更新说明后的代码摘要。两者都由 `scripts/build-code-pack.ts` 算出，记在 `release.json` 里。

**启动。** 打包后的应用从 `out/boot.mjs`（`src/boot.ts`）进入。它运行自带的代码，或者 `<userData>/code/` 里的代码包：条件是
版本更新、`shell` 相同，并且按应用 `package.json` 里的要求通过 `codesign --verify --strict`，即 Apple 的 Developer ID
证书链、我们的 Team ID 和这个 bundle 的标识。每次启动都检查，选了什么在应用日志里有一行 `[boot]`：

- 签名后被改动过的代码包会被删掉，下次更新可以再下载。
- 加载时抛错的代码包记为坏的，应用用自带代码重新启动。
- 三次启动都没能正常打开的代码包记为坏的。记为坏的版本改为下载整包。
- 只是把参数交给已在运行的应用的那次启动，不计入次数。

Windows、开发版和装成应用的作品不使用代码包。改动 `src/boot.ts` 或 `src/code-state.ts` 会改变 `shell`，所以这两个文件要尽量小。

**签名。** `package:release` 用应用的签名身份给代码包签名，并加安全时间戳，证书过期后仍然有效。随后它把 ZIP 重新解开，读出
刚构建的应用里的 `package.json`，用应用自己的检查来验证：代码包必须被接受，多加一个字节就必须被拒绝。有任何不符就停止打包。
不涉及其他密钥或 Secret。代码包不做公证：Gatekeeper 检查的是即将运行的程序和带隔离标记的文件，而代码包由已在运行的应用写入
（不带这个标记），并当作数据读取。

`npm run package` 也会在 `dist/code/` 生成代码包，用临时签名，对应的应用只要求 bundle 标识一致。正式版不可能带着这种要求：
`package:release` 在应用里发现它就会停止，带 `desktopUpdates` 的应用在要求不以 Apple 开头时也不接受任何代码包。

**由维护者设置的。** `scripts/release-marks.json` 的 `importantSince`：早于它的应用会立即收到更新提示。
`apps/desktop/package.json` 的 `minRuntime`（默认没有）：这份代码能配合的最早 runtime，不写就是本次发布的版本。只有
`desktop-compat.mjs` 用更早的版本验证通过，才写上那个版本。

**顺序。** `release.ts` 最后才根据将要发布的文件写清单，发布任务再重新算一遍做比较。所有文件先上传到草稿，下载核对后才公开，
所以不会有人读到一份指向不存在文件的清单。

## Windows

两个 Windows 任务都运行在 `windows-latest` 上，无需任何 Secret。各自将屏幕设为 1920x1080，以便放下应用的
1280x820 窗口，然后分别构建 runtime。开发版测试任务运行 `npm test`。`build-windows` 依次执行
`npm run typecheck`、`npm run package:release` 和 `npm run test:packaged`。`scripts/package.ts` 在 Windows 上打 x64 包，图标是
`scripts/placeholder-icon.ts` 画的 `.ico`；加 `--release` 时由 `scripts/windows-distribution.ts` 生成：

| 文件 | 说明 |
| --- | --- |
| `Open-Artifacts-<VERSION>-win32-x64-setup.exe` | Squirrel.Windows 安装程序（`electron-winstaller`）：为当前用户安装，不需要管理员权限，装到 `%LOCALAPPDATA%\OpenArtifacts\app-<VERSION>\`，创建开始菜单和桌面快捷方式，装完启动应用，并出现在“已安装的应用”里，可从那里卸载。 |
| `Open-Artifacts-<VERSION>-win32-x64.zip` | 同一个应用的免安装版：解开是一个 `Open Artifacts` 文件夹，运行其中的 `Open Artifacts.exe`。用 Windows 自带的 `tar.exe` 打包，在 Squirrel 往打包目录里放 `Squirrel.exe` 之前完成。 |
| `*.sha256`、`release-win32-x64.json` | 校验和，以及版本、源码提交、`signed: false` 和两个文件 SHA-256 的记录。 |

Setup.exe 会用 `--squirrel-install`、`--squirrel-updated`、`--squirrel-uninstall` 或 `--squirrel-obsolete` 启动一次应用；
`src/squirrel.ts` 在其他一切开始之前处理（让 Squirrel 的 `Update.exe` 创建或删除快捷方式），然后退出。
在已安装的旧版本上运行新版本的安装程序，会原地更新。

两个文件暂未做代码签名，所以第一次启动前 SmartScreen 会询问（点 **更多信息**，再点 **仍要运行**），Release 说明里也会写明。
Windows 版不检查更新（`app-update.ts` 只用于 macOS），把作品装成应用也只支持 macOS。在 Windows 电脑上，
`npm run package` 只生成文件夹，`npm run package:release`（源码已提交、工作区干净）生成安装程序和 ZIP，不需要任何凭据。

## 桌面应用自动更新

正式打包在签名包的元数据中写入 `desktopUpdates: true`。已装的应用从 Release 附件里的静态文件了解新版本；publisher 核对这些
文件与它们指向的包一致，并将其纳入全部上传和公开下载校验。不需要维护分支上的可变清单、搭建更新服务器或修改 GitHub Latest：

- `open-artifacts-desktop-darwin-arm64.json`：[代码包](#代码包)一节的清单，给 0.43.4 之后的应用。应用把最新的桌面版和 npm 上
  最新的 runtime 合成一次更新，只下载变化的部分：runtime、代码包或整包。什么时候检查、怎么提示、各部分的先后和怎样完成更新，
  见 [README](README.md#desktop-application-updates)（英文）。
- `open-artifacts-updates-darwin-arm64.json`：最终公证 ZIP 的 Squirrel JSON 清单（版本、GitHub 地址、字节数、SHA-256），
  给 0.43.4 及更早的应用，它们总是下载整包。

整包都经过 Electron 原生 macOS 更新器：应用下载 ZIP，核对大小和 SHA-256；带随机凭据路径的本机回环端点只把已验证的 ZIP 交过去，
更新器再次校验完整性和代码签名，通过后才报告就绪。开发版、本地临时签名包、不支持的平台和测试模式都不检查或安装。没有更新器的
旧版需要手动下载一次已支持更新器的新版本。更新器无需 GitHub token 或新增签名密钥。

[2026-11-25 的真实签名演练](https://github.com/JimLiu/open-artifact-update-drill-20261125-a1cd84/blob/main/verification.json)
验证了匿名 GitHub 下载、实际字节进度、取消与半截文件清理、错误 SHA-256 和损坏代码签名的拒绝、未保存内容确认时
取消安装、恢复待保存内容、原生重启安装以及文档保留。安装后的字节、签名、staple 票据与 Gatekeeper 校验均匹配
已公证目标。演练使用独立仓库、Bundle ID 和配置目录，版本仅供测试，与正式发布分开；测试模式仍不能检查或安装更新。

### 从 Open Artifact 0.19.x 升级

改名前发布的桌面应用（Open Artifact 0.19.x）到 `JimLiu/open-artifact` 的 Release 里找
`desktop-updates-darwin-arm64.json` 和 `Open-Artifact-<VERSION>-darwin-arm64.zip`，而且只认 ZIP 地址为
`https://github.com/JimLiu/open-artifact/releases/download/desktop-v<VERSION>/Open-Artifact-<VERSION>-darwin-arm64.zip`
的清单。为了让它们继续能更新：

- 每个 Release 另带一份同一个签名 ZIP 的旧名副本，以及指向上述地址的旧清单（`writeUpdateFeed` 生成；
  `validateCandidate` 和 publisher 都对照签名 ZIP 核对）。之后的应用都不读这份旧清单，互不干扰。
- 仓库转到 `openartifactsai/open-artifacts` 之后，GitHub 会把旧仓库的 API 和下载地址转到新仓库。**不要再建名为
  `JimLiu/open-artifact` 的仓库**（也不要 fork 成这个名字）：转发会因此失效，所有 0.19.x 应用都找不到更新了。
- ZIP 里是同一个签名应用（Bundle ID `dev.openartifact.desktop`、同一 Team ID），原生更新器把它当作已装应用的更新。

0.19.x 的用户会经历：

1. 应用像以前一样发现新版本（启动后、每 6 小时，或“检查应用更新”），带进度下载，在“重启并更新”或退出时安装。
   新版替换旧版所在的位置：包的文件名仍是 `/Applications/Open Artifact.app`，里面已是 Open Artifacts。
   手动改包名没有问题。如果改用新 DMG 安装，`Open Artifacts.app` 会放在旧包旁边，旧包之后可以删掉。
2. 新版第一次启动时，在任何东西打开它之前，把 `~/Library/Application Support/Open Artifact` 改名为
   `Open Artifacts`，并在旧路径留一个链接，给旧副本和 0.19.x 构建的作品应用用：窗口、设置（`settings.json`，
   含更新偏好）和登录状态都保留。如果还有旧副本在用那个目录，这次启动会像第二次启动那样把参数交给它，
   改名留到它不在时再做；改名失败就继续用旧目录，下次启动再试。
3. 登录状态和站点数据照样能读：改名前的会话目录继续用钥匙串项“Open Artifact Safe Storage”（记在它的
   `safe-storage.json` 里），各分区目录换成新名字。
4. 装成应用的作品留在 `~/Applications/Open Artifact Apps`，照常能用，也在那里重建和卸载。新装的放进
   `~/Applications/Open Artifacts Apps`，旧目录空了以后删掉。
5. 以前写下的 `open-artifact://artifact/<id>` 链接照样打开对应作品。

兼容代码在 `src/legacy.ts`。以后关掉这座桥（`LEGACY_UPDATE_BRIDGE`），0.19.x 应用就要分两步：先更新到最后一个
还带旧文件的 Release，再从那里往后更新。

用新名字发第一个版本之前，照上面的演练做一次：签名的 0.19.x 应用经转移后的仓库更新到候选版本，重启后检查
登录状态、设置和一个装成应用的作品。单元测试拿 0.19.2 自己的清单校验代码检查发布文件，但覆盖不到原生更新器、
钥匙串和 GitHub 的转发。

## 本机打包与检查

先在仓库根构建 runtime：

```bash
npm run build
node scripts/build-skill.mjs
cd apps/desktop
npm run setup
npm run package                  # 本地临时签名 .app（Windows 上为 x64 文件夹）；无需公证凭据
npm run test:release             # 发布验证单测，不访问 Apple
```

正式打包时设置 `OA_MAC_SIGNING_SHA1`、`OA_APPLE_TEAM_ID`、`OA_NOTARY_PROFILE`，可选 `OA_MAC_KEYCHAIN`
指定保存身份与 profile 的独立钥匙串。先提交源码（正式打包要求干净工作区），再顺序运行
`npm run package:release`、`npm run test:packaged`。
公开文件在 `dist/release/`；公证失败时，结果和拒绝日志留在 `dist/notary-*/`。
缺少凭据、公证拒绝或签名/Gatekeeper 检查失败都会阻止发布，不回退到临时签名。

参考：[Electron 签名](https://www.electronjs.org/docs/latest/tutorial/code-signing)、
[Apple App 专用密码](https://support.apple.com/102654)、
[GitHub macOS runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)。
