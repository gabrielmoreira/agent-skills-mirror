# 调试、指定设备发布与上架构建

签名分发模式（`--distribution`）与 Flutter 编译模式（`--debug`/`--release`）是两个独立维度：`--distribution debug` 默认仍编 Flutter release（仅显式 `--debug` 切调试引擎）。`device` 模式不接受 Flutter debug 构建。

## 构建命令

```sh
# 调试 Profile（可含临时 ACL 授权）
tooling/ohos/build-hap.sh --distribution debug
# AGC 指定设备发布（发布证书 + 指定设备 Profile）
tooling/ohos/build-hap.sh --release --distribution device
# 上架模式（自动剥离受限权限与 taskKeeping，再用上架 Profile 签名）
tooling/ohos/build-hap.sh --release --distribution store
```

- 不传 `--distribution` 时产出未签名 HAP（使用 `store` 权限集）。显式指定模式时，仅在 `sign-app` 与 `verify-app` 均成功后输出 `app/build/hap/dsh-go-<distribution>-signed.hap`。
- Linux 端由 `check-arkts.sh --full` 打包，支持同样的 `--distribution` 参数：

```sh
tooling/ohos/check-arkts.sh --sdk <SDK> --full --aot <dir> --native <dir> --runtime <zip> --node-headers <dir> --distribution device
```

> 声明了受限权限的 HAP 必须匹配包含对应 ACL 的 Profile 才能安装；尚未获批 ACL 时改用 `--distribution store`（或不传），粘贴与长期后台退回无权限行为。

## 签名材料（严禁入库或回显）

所有材料存放在仓库外；GitHub Actions 从 Secrets 写入 runner 临时目录后传路径，不要在脚本中打印或开启 `set -x`。

| 环境变量 | 说明 |
|---|---|
| `DSH_OHOS_SIGN_KEYSTORE` | `.p12`/`.jks` 密钥库路径 |
| `DSH_OHOS_SIGN_CERTIFICATE` | 应用签名证书路径 |
| `DSH_OHOS_SIGN_PROFILE` | 已签名 `.p7b` Profile 路径 |
| `DSH_OHOS_SIGN_KEY_ALIAS` | 密钥别名 |
| `DSH_OHOS_SIGN_KEY_PASSWORD` | 密钥原始密码（非 DevEco 加密串） |
| `DSH_OHOS_SIGN_STORE_PASSWORD` | 密钥库原始密码 |
| `DSH_OHOS_SIGN_TOOL` | HarmonyOS SDK 的 `hap-sign-tool.jar` 路径 |
| `JAVA_HOME` | 匹配签名工具的 JDK（验证基线为 JDK 17） |

同时沿用 `FLUTTER_OHOS`、`DSH_OHOS_NATIVE_LIBS`、`DSH_NODE_HEADERS`、`DSH_OHOS_RUNTIME`。工程内 `build-profile` 的 `signingConfigs` 保持为空，签名由辅助程序在仓库外 `0700` 临时目录以 `0600` 参数文件调用 `sign-app -mode localSign` / `verify-app`（SHA256withECDSA，API 26），结束后自动清理临时文件且不回显密钥/UDID。

## 权限裁剪对照

构建脚本仅在本次打包期间临时修改 OHOS 模块权限声明，无论成败均恢复原文件，不改动 Android 工程。

| 能力 | `debug` / `device`（非上架） | `store`（上架） |
|---|---|---|
| 长时后台 AI 回合 | 添加 `KEEP_BACKGROUND_RUNNING`、`KEEP_BACKGROUND_RUNNING_SYSTEM` 与 `EntryAbility` `taskKeeping` | 移除受限权限与 `taskKeeping`，退回短时后台任务 |
| 剪贴板读取 | 添加 `READ_PASTEBOARD`（`inuse` 声明） | 移除权限，走无权限/安全控件路径 |
| 分享 / 语音 / PDF / 实况窗 | 保留既有实现 | 按市场审核与 HMS 权益逐项核查不可用回退 |
| 系统硬限制（exec/JIT/跨 App 读屏/全局悬浮窗） | 同样受系统限制 | 同样受系统限制 |
