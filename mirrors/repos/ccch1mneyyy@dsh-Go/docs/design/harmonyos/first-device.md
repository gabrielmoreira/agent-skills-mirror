# 第一次上真机

从 Linux 将 HAP 签名并旁加载到鸿蒙手机或平板（无需 Mac 或 DevEco Studio）。完整真机验收项见 [device-validation.md](device-validation.md)，发布与上架签名见 [distribution-builds.md](distribution-builds.md)。

## 准备

| 项 | 要求 |
|---|---|
| 设备 | HarmonyOS 7.0（API 26）或更新（当前 oh-flutter 引擎硬要求；在 `设置 > 关于本机` 查看） |
| 账号 | 华为开发者账号（实名后调试证书有效期 180 天，未实名 14 天，均不可续期） |
| 工具 | OpenHarmony SDK 与 JDK 17（见 `tooling/ohos/check-arkts.sh`，含 `hdc` 与 `hap-sign-tool`） |
| 包 | `tooling/ohos/check-arkts.sh --full` 打出的未签名 HAP（首次不带 `--distribution`） |

## 安装步骤

1. **打开调试**：`设置 > 关于` 连点软件版本 7 次 → `开发者选项` 开启 USB 调试，连接电脑并点允许。
2. **查看设备与 UDID**：

   ```bash
   tooling/ohos/device.sh info
   ```

3. **生成密钥**（仅首次；产物在仓库外 `~/keys/dsh-ohos/`，严禁入库或外发）：

   ```bash
   tooling/ohos/device.sh keygen
   ```

4. **在 AppGallery Connect（AGC）申请调试证书与 Profile**：
   1. 创建 HarmonyOS 应用，包名 `ccchimneyyy.dsh.go`；
   2. 登记设备 UDID；
   3. 上传 `debug.csr` 下载调试证书存为 `~/keys/dsh-ohos/debug.cer`；
   4. 申请调试 Profile（勾选设备）下载存为 `~/keys/dsh-ohos/debug.p7b`。

   > **受限权限提示**：声明了受限权限（`READ_PASTEBOARD`、`KEEP_BACKGROUND_RUNNING_SYSTEM`）或代理提醒（`PUBLISH_AGENT_REMINDER`）的 HAP，必须使用具备对应 ACL 的 Profile 才能安装。首次上机建议先用无受限权限的默认包跑通基础启动，再申请 ACL 换 `--distribution debug` 包测试粘贴、长期后台与提醒。

5. **签名并安装**：

   ```bash
   tooling/ohos/device.sh install entry-default-unsigned.hap
   ```

6. **采集日志**（外发前先人工检查脱敏）：

   ```bash
   tooling/ohos/device.sh log 120
   ```

## 上机顺序检查

按顺序逐项确认，前项未过不测后项：

| # | 检查项 | 失败排查方向 |
|---|---|---|
| 1 | 能否安装 | 核对签名、包名与 Profile 中的 UDID（已在 HBN-AL00 / HarmonyOS 7.0 验证可旁加载） |
| 2 | 冷启动首屏 | 闪退优先排查 `libnode.so` / `libc++_shared.so` 原生库加载 |
| 3 | 远程主机聊天 | 不触碰本机引擎，独立确认 Flutter/网络层正常 |
| 4 | API Key 持久化 | 重启后仍在，确认 HUKS 与凭据存储 |
| 5 | 本机引擎首轮对话 | 解包耗时、Node 启动与首轮收发 |
| 6 | 前后台切换恢复 | 回复中切后台再回前台，核对暂停提示与续传 |
| 7 | 交互手感 | 转场、键盘、振动、边缘返回、中文输入法 |
| 8 | HMS 能力 | 分享、语音、PDF、扫码、图片快捷方式（依赖真实 HMS SDK） |

平板还需检查：WebView 多进程渲染崩溃恢复与宽屏三栏布局。

## 动效与高刷排查

在开发者选项开启「显示刷新频率」，另开终端采集动效日志（不含对话内容）：

```bash
tooling/ohos/device.sh motion 300
```

在「设置 → 性能」将刷新率设为「自动」，先开日志再启动 App，确认出现 `LTPO enabled`：

| 操作 | 预期刷新率 | 预期日志 |
|---|---|---|
| 快滑列表 / 升起 Sheet / 页面转场 / 键盘升降 | 120（停手约 0.8s 回落） | `DshFrameRate` `start: active` → `stop: inactive`（键盘另有 `DshKeyboard`） |
| 流式输出（不碰屏 >3s） | 保持 120 | 不出现 `stop` |
| 光标闪烁静止 | 非 120 | 键盘停稳后无新 `start` |
| 切后台或锁屏 | — | 立即 `stop: background`，之后无 `nativeLTPODispatchHighFrameRate`（否则存在定时器泄漏） |

- 若动效与模糊中途关闭，先核对「设置 → 性能」页脚（是否触发温控 `stop: thermal`，需连续降温 30s 恢复），再检查诊断包 `performance` 节。
- 顺手核查：帧缓存开关切换、键盘 `willShow`/`willHide` 实际曲线与时长、二级页左边缘右滑归属、首次水波着色器首帧卡顿。

## 卸载清理

```bash
hdc uninstall ccchimneyyy.dsh.go
```
