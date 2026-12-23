# tooling/ios/phone-self-runner

iOS 端上 CoreDevice 与 XCTest 共用的单实例 Rust 原生组件（同源 Remote Pairing、RSD 隧道、DDI 个性化挂载与有限 HID/截图），C ABI 定义见 [include/dsh_phone_self_runner.h](include/dsh_phone_self_runner.h)，Swift/UI 合同见 [../phone-control/UI-CONTRACT.md](../phone-control/UI-CONTRACT.md)。

## 两条路线与边界

- **CoreDevice（默认）**：PNG 截图（直接 capture 或同隧道 DVT）、应用列表与启动、有界 HID 触摸/键盘/粘贴。
- **XCTest（可选增强）**：需 iOS 17+、开发者模式、RP 配对记录、LocalDevVPN 回环（`10.7.0.1`）与已签名安装的 PhoneRunner；若系统弹出 **Enable UI Automation**，须用户在手机锁屏亲自输入密码，绝不传给 App 或日志。
- 本库不自行选路、不跨路线重试，也不构成终端权限 UI（授权由 Swift 宿主控制）。

## 构建、许可与验证

Rust 工具链钉死于 [rust-toolchain.toml](rust-toolchain.toml)（1.99.1）。`prepare_upstream.py` 校验上游归档、补丁（`idevice-rsd-xctest.patch`）与 `.upstream` 树指纹，不匹配时拒绝覆盖并给出手动备份指引。

```sh
# 离线静态库、Rust 单测、C ABI smoke 与许可清单检查
bash tooling/ios/build-phone-self-runner.sh --check

# Mac + Xcode 构建 device/simulator 静态库至 app/ios/PhoneSelfRunnerNative/
bash tooling/ios/build-phone-self-runner.sh

# 可选：离线校验 8 份固定 DDI 文件（不挂载、不连设备）
(cd tooling/ios/phone-self-runner && DSH_TEST_DDI_CACHE=/abs/catalog \
  cargo test --locked real_pinned_catalog_files_pass_independent_native_validation -- --ignored)
```

- **第三方许可产物**：构建通过 `cargo metadata --locked` + `notice-supplements.json`（引用 [notice-texts/](notice-texts/) 4 份补充文件，**不可删**）生成 `LICENSE.idevice.txt`、`SOURCE.json`、`THIRD_PARTY_CRATES.json`、`NOTICES.txt`，由 `embed-phone-self-runner-notices.sh` 与 `check-archive.sh` 核验字节身份。

## 核心 C ABI 与配对内存合同

- `dsh_phone_core_build_identity()`：返回只读版本标记（`dsh-phone-core:1;idevice=…`），不触碰 I/O 或配对材料。
- **配对输入与生命周期**：支持内存字节 `dsh_phone_{core,xctest}_start_bytes`（优先，原生零落盘，避免 Swift base64 复制）与兼容旧路径 `pairingBase64` / `pairingFile`（≤ 64 KiB 解码，仅接受 `public_key`/`private_key`/`identifier`/可选 `alt_irk`，校验 Ed25519 密钥对）。原生自有缓冲区与类型化 plist 字段在释放时 `zeroize`，单次校验单次消费。
- **同步准入与 Rust Unwind 防护**：所有 `dsh_phone_{xctest,core}_{start,start_bytes,request,stop,cancel}` 入口包在 `catch_unwind` 内防止跨 FFI panic；启动时先建 worker 再发布全局句柄，请求先入无回调占位再提交，接收端关闭时安全回收许可。同步返回码 `0` 仅表受理（`1–8` 对应非法输入/忙/过期句柄/未就绪/停止中/faulted/超限/内部错误）。
- **事件与结果**：配置 ≤ 96 KiB、请求 ≤ 16 KiB；回调在 worker 线程持借用缓冲区（JSON ≤ 8 KiB、PNG ≤ 16 MiB、apps ≤ 1 MiB）。事件类型：`0` 阶段进度、`1` 就绪、`2` 已停且清理确认、`3` 失败且清理确认、`4` 清理未确认（owner 永久 poisoned 至 App 重启）、`5` DDI 字节进度。

## 帧绑定、资源预算与上游补丁不变量

- **显式准备与帧时钟**：Swift 确认后先调私有 `prepareInput`，随后 `screenshot` 绑定 `nativeFrameId` UUID；输入动作须消费最新帧且帧龄 ≤ 30 秒（使用含睡眠的 `mach_continuous_time` / Linux `CLOCK_BOOTTIME`，禁用 `CLOCK_UPTIME_RAW`），前后核对 SpringBoard 方向。
- **输入限制**：触摸/滑动归一化坐标 `[0,1]` 仅允许 portrait（`orientation == 1`，否则报 `ERR_PHONE_TOUCH_ORIENTATION_UNVERIFIED`）；ASCII 限 `0x20..0x7e`（1–1024 B，禁 LF/TAB）；`paste` 只发 Command+V 不读剪贴板；`replace: true` 先发 Command+A 并立即置 `mayHaveActed`（失败后不重试）。
- **RemoteXPC 与 HTTP/2 预算**（`idevice-rsd-xctest.patch`）：单条控制消息体 ≤ 16 MiB、通道缓冲 ≤ 16 MiB + 24 B header；XPC 对象深度 ≤ 64、对象总数 ≤ 65,536、字符串/Data 总字节 ≤ 16 MiB；同时消费双控制通道防死锁。
- **有界 TSS 个性化请求**：Personalized/Cryptex DDI 统一走 `https://gs.apple.com/TSS/controller?action=2`（`ring`/rustls + webpki 证书与主机名校验），全链路总超时 30 秒，HTTP 响应 ≤ 1 MiB（头 ≤ 16 KiB），单次发送不跟随重定向。
