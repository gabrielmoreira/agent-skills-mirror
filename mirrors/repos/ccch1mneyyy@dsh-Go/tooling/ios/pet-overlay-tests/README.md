# tooling/ios/pet-overlay-tests

iOS 宠物画中画（PiP）原生实现（`app/ios/Runner/PetOverlay/`）的 `MethodChannel('dsh/pet_overlay')` 合同与契约验证。与 `app/lib/pets/overlay_channel.dart` 对齐。

## 核心行为与不变量

- **默认关闭与独立授权**：首次启用与 `alwaysShow` 均为独立前台原生确认；手机操控改用系统持续任务，不再要求开启 PiP 或选定宠物。
- **状态单一事实源**：Dart `PetState` 为唯一状态源，原生仅按 `pack.json` 渲染 `state`/`tier`/`packId`/`size`/`quiet`/`reduceMotion`/`bubble.text`/`target`，不从 phone 请求推演 mood，不展示 `ask`/`detail`/正文，也不在 PiP 内批准任何操作。
- **可见源与任务生命周期**：
  - 默认仅在已认证手机任务期间准备临时 160×106 pt 可见源（safe area 右上、顶栏下方），任务结束立即关闭 PiP 并释放音频配置（无 Android 5 分钟延迟）。
  - 主线可通过 `attachSource(to:)` 将同一源嵌入状态卡；无任务且无可见宿主时手动启动返回 `false` 并派生 `errorCode=overlay_source_missing`（不污染 `lastError`）。
  - 区分 `usable`（开关/资产就绪）与 `keepingAlive`（当前实际 PiP、音频所有权及 protected-data 生效状态）。
- **系统控件与暂停恢复**：仅用标准 AVKit PiP 控件（系统「还原到 App」回到前台，不画假停止按钮）；系统暂停键仅暂停当前 `taskId` 准入，回前台后原生框提供「保持暂停 / 继续 / 停止任务」并校验对话框身份与 `taskId`。
- **音频与后台边界**：使用 AVKit sample-buffer PiP + `UIBackgroundModes = audio`（无静音音频循环、不占麦克风），与 [../companion-voice/README.md](../companion-voice/README.md) 共享音频协调器；电话中断、锁屏、会话抢占或 PiP 失败立即撤销 `keepingAlive`。

画中画只在显示层可接收新帧时取用像素缓冲。UIKit 直接在缓冲区的 BGRA 行上绘制，沿用每行实际字节数和左上角坐标。模拟器采集脚本检查四角颜色与方向、行距、同尺寸缓冲池复用、旧帧占用时的隔离、尺寸切换和绘制异常后的上下文恢复。实际耗电需在设备上测量。

## 契约验证

```sh
bash tooling/ios/pet-overlay-tests/contract.sh
# 需安装 Pillow
python3 tooling/ios/pet-overlay-tests/audit-assets.py --output "$(mktemp -d)"
```
