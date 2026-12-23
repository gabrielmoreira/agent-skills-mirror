# 鸿蒙真机验证清单与放行条件

Linux 单测、公开 SDK 严格 ArkTS 编译、`--hms-stubs` 占位编译、完整未签名 HAP 与真机运行属于不同验证层；**不可用低层通过替代真机结论**。上机步骤见 [first-device.md](first-device.md)，全量离线门禁见 [`tooling/ohos/GATES.zh.md`](../../../tooling/ohos/GATES.zh.md)。

## 1. 必记输入身份（每次验收固定）

| 记录项 | 必填内容 |
|---|---|
| 源码与产物 | 完整 commit SHA、最终签名 HAP SHA-256、是否真实 `--full` 构建 |
| 工具链与 SDK | OpenHarmony / HarmonyOS SDK、Flutter OHOS、Node 与编译器版本 |
| 运行时与原生库 | `runtime.zip` / `manifest.json` / `runtimeVersion`、`libnode`/`libdsh_host`/`libdsh_flock`/`libdsh_require_builtin`/`libsqlite3` 的 SHA 与 ELF 审计 |
| 设备与环境 | 机型、ABI、OH API 与系统版本、Profile/ACL 权限配置、冷/热缓存状态 |

外发日志须人工脱敏，禁止包含启动凭证、API Key、用户对话与原始音频。

## 2. 上设备前构建门

- **B01 原生库与 ELF 审计**：runner 编入 `libnode.so`，符号隔离与 addon 入口正确，无 RUNPATH，无数据目录 ELF。
- **B02 严格 ArkTS 与真实 HMS SDK**：公开 SDK 严格编译 0 errors；上架/HMS 验收必须使用正式 HMS SDK（`--hms-stubs` 仅校验调用方签名）。
- **B03 完整 `--full` 打包与审计**：真实 Dart AOT、目标 native 库、唯一 Stored `runtime.zip` 进入 HAP 且 `audit-hap.py` 通过。
- **B04 运行时安装与严格回合**：`runtime.zip` → 安装器 → `Host::Start` → 严格五工具/两审批通过。
- **B05 Android 对照**：`pins.json` 的 Android 目标链与字节输入未被 OHOS 改动污染。

## 3. 真机验证矩阵

### 3.1 安装、启动、退出与库装载（R01–R08）

- **R01 懒加载隔离**：仅连远程主机并查 `guestRoot`/`getStatus` 时不加载 `libnode.so`。
- **R02 首次安装与增量升级**：从单一 Stored `runtime.zip` 逐文件校验安装；单文件变更升级时未变文件不重写；坏包/ELF 夹带/必需入口缺失明确拒绝且无 FD/inflater 泄漏。
- **R03 中断续装与失败重试**：安装中断后 `installing` 状态阻止半成品启动，续装可恢复；单次失败后可显式重试，不缓存永久失败 Promise。
- **R04 启动与重启**：默认工作区正常启动与首轮对话；一进程一次 `consumed` 稳定；`stop()` 等终态；`reopenApp` 仅重启当前 Ability 且正确回传前台/重复错误。
- **R05 进程内退出**：脚本正常退出、`process.exit`、未捕获异常返回 Ark 而不崩溃 App（记录 native abort 不可恢复边界）。
- **R06 原生库与日志**：`bundleCodeDir/nativeLibraryPath` 正确加载全部固定 `.so`；长行/中文尾/旧 engine detach 有界且打码。

### 3.2 文件系统、发布原子性与虚拟进程（F01–F06）

- **F01 安全打开**：中文/特殊名、父目录换链、叶 symlink、FIFO 均由 `openat/O_NOFOLLOW` 拦截，不逃逸授权根。
- **F02 托管技能事务**：`installManagedSkill` 校验 owner/token/generation；取消与失败不留半套技能。
- **F03 原子发布与熔断**：记录真实设备 `renameat2` / 挂载 / 崩溃熔断状态与系统版本绑定；不盲探未知 seccomp。
- **F04 虚拟进程与 Worker**：`just-bash`、纯 JS 搜索、`isomorphic-git`、专用 Worker `node <script>`（含并发私有 cwd、取消、FD 归属清理与 stdout/stderr 背压）。

### 3.3 前后台、网络与恢复（L01–L05）

- **L01 前后台与双暂停隔离**：多 Ability 交替与旧回调迟到不覆写新前台；手动 `pause` 与后台观察互不覆盖；`/dsh-go/v1/lifecycle` 走固定 loopback 与单调 `revision`。
- **L02 冻结与副作用恢复**：已 `dispatch` 无结果保持 `result-unknown`，不自动重放副作用；已确认暂停时段扣减活动预算，凭据期限仍按墙钟。
- **L03 真实网络**：手机 DNS/TLS/系统 CA/IPv4/IPv6、FormData 重放与响应体取消在目标 `libnode` 上实测通过。

### 3.4 平台通道与 HMS 专项（C01–C12 / H01–H06）

- **C01–C05 文件与媒体**：`dsh/files` 打开/保存/相册、`dsh/links` 冷热外来文件复制、`dsh/web-files` 单/多选与取消隔离、`dsh/native-files` 预算分块读与 FD 释放、`dsh/media_video` 播放与封面。
- **C06–C10 通知、网络与诊断**：`connectivity` 切换、`dsh/notify` 锁屏安全文本/HMAC 点击/串行取消、`dsh/performance` 内存与八级温控、`dsh/diagnostics` 脱敏磁盘日志与键盘几何、`dsh/native-media` 与 `VoiceMicLease` 音频互斥、输入法粘贴与选区保护。
- **H01–H06 HMS 专项**（须完成正式 HMS SDK 构建）：ShareKit 发出/接收（`completed` vs `dismiss` 与缓存归属）、Core Speech Kit 听写/录音/实时字幕与 `dsh/speech` 朗读通话（电平/路由/打断）、PDFKit 多页与损坏文件回退、Scan Kit 扫码、AppGallery 图片快捷方式与伙伴桌面卡片。

## 4. 验收记录格式

```text
案例：<ID> / <场景>
输入：<commit SHA>；<HAP SHA>；<runtimeVersion>；<机型与系统版本>
方式：真机实测 / 测试构建边界注入
观察：<返回值 / 文件与资源状态 / 关键日志>
结果：PASS_SCOPED / BLOCKED / NOT_RUN_DEVICE
限界：<未覆盖的系统行为>
```
