# tooling/ios/phone

iOS `mcp__phone__*` 工具插件（`runtime/ios/phone/plugin.mjs` + 原生 `IOSPhoneBridge`，由 `embed-engine.sh` 独立打入引擎）的目录校验与测试入口。详见 [../phone-control/UI-CONTRACT.md](../phone-control/UI-CONTRACT.md) 与 [../phone-self-runner/README.md](../phone-self-runner/README.md)。

## 能力与目录差异

- 默认经 CoreDevice 提供读屏（OCR，非无障碍树）与启动应用；无 HID/显示能力时拒绝输入，不自动切换或重放不确定动作；XCTest 需单独启用；每次调用均需独立原生前台批准。
- `runtime/ios/phone/catalog.json`（固定 SHA-256 由 `check-catalog.py` 校验）保留与 Android 共用的 13 个工具 schema，剔除 5 个 Android 专属工具（`android_shell`、`diagnostics`、`calendar_list`、`run`、`task`），并通过 `descriptions.mjs` 提供 iOS 专属描述（缺描述则注册失败，`background: true` 不支持）。
- 系统动作仅覆盖日历编辑、拨号确认、短信草稿、系统分享、Apple Maps 目的地导航与 DSH Go 设置页；不支持闹钟/计时器、GCJ-02 坐标或后台读取剪贴板。

## 验证命令

```sh
python3 tooling/ios/phone/check-catalog.py --repo .  # 需 PATH 含 kotlinc 与 java
node --test runtime/ios/phone/bridge.test.mjs runtime/tests/ios-phone-descriptions.test.mjs
python3 tooling/ios/engine-smoke/test-engine-background.py  # macOS Foundation
bash tooling/ios/pet-overlay-tests/contract.sh
```
