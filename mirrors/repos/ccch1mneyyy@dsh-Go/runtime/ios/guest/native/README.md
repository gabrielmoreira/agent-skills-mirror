# runtime/ios/guest/native

iOS 可选 Linux 客体的 C 后端与 Node-API 8 桥接（`DshGuest.framework` 持有唯一 iSH 内核，`DshGuestBridge.framework` 提供 N-API addon；两者均随 App 嵌入签名，严禁从数据目录加载）。对外 C 合同见 `guest_backend.h`，构建入口见 [../../../../tooling/ios/ish/README.md](../../../../tooling/ios/ish/README.md)。

## 加载与信任边界

- 宿主用 `process.dlopen(module, frameworks + '/DshGuestBridge.framework/DshGuestBridge')` 加载固定 framework（不走 `require()` 猜测），且仅在用户已安装 Linux 后加载。
- 本层不做权限审批；调用方须先取得工具批准票据，由可信宿主传入 `root`（含 `data/` 与 `meta.db` 的 fakefs 容器，非 `data/` 本身）、`protectedPaths`（首次初始化后不可缩减/替换）与 `workspace`/`temporary`（不交叠）。宿主环境不自动继承；内核拒绝 guest `mount`/`umount`。

## JavaScript 合同

- `start(request, callback) -> BigInt`：同步返回正任务 ID。`request` 必填 `root`、`protectedPaths`、`argv`、`env`（白名单 `KEY=value`）、`cwd`（规范化 `/workspace` 或其子目录）、`workspace`、`temporary`、`readOnly`（显式布尔）；拒绝 NUL 与超限字节数。
- 回调事件：
  - `{type: 'started', id}`：原生任务就绪，之后才写 stdin。
  - `{type: 'stdout' | 'stderr', id, end, data}`：每流最多 1 个未确认块（≤ 64 KiB），消费者落盘/处理成功后精确调 `ack(id, stream, end)`（stdout=1, stderr=2）；失败调 `abandon(id)`，严禁伪造 ACK。
  - `{type: 'exit', id, exitCode, error, abandoned, resourcesSettled}`：`error` 为宿主 errno（0 表无桥错）；`resourcesSettled: false` 视为原生清理失败。
- 控制接口（全非阻塞，同步错抛 `ERR_IOS_GUEST_NATIVE`）：`stdinWrite(id, Buffer)`（≤ 64 KiB，EAGAIN 让出重试）、`stdinClose(id)`、`cancel(id)`（TERM，200 ms 后 KILL）、`kill(id)`、`abandon(id)`、`status()`（`cold | ready | running | quarantined`）。

## 单内核与 Environment 收尾不变量

- 一个 App 进程仅有一个内核与 PID 1 supervisor，单 Environment 至多 1 个活跃任务（并发 start 报 `EBUSY`）。
- 取消或放弃后 native coordinator 最多等待 2 秒收尾；超时则内核永久 `quarantined` 至 App 重启。
- Environment cleanup 不 join、不等 ACK/guest，通过独立引用计数 Owner 与 `RTLD_NOLOAD` 自保引用防止 Worker 卸载后原生线程访问已卸载映像。
