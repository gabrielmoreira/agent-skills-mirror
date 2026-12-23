# OHOS 单入口门禁

统一运行 HarmonyOS 离线完整门禁矩阵（不修改调用者源码、Android pristine 或 prepared 输入）：

```sh
bash tooling/ohos/run-gates.sh --config ../gate-inputs.json --out ../gate-run-001
```

配置模板见 `tooling/ohos/gate-inputs.example.json`（路径相对配置文件解析）；`--out` 必须是不存在于源码树外的新目录。入口默认以 `CI=true --suppress-analytics --no-version-check` 运行 Flutter，并将候选树隔离复制到独立 `flutter-source` 与 native/Android 对照树中执行。

## 结果合同

- 产物：每组保存原始 `stdout`/`stderr`/`argv`/`cwd`/时间/退出码；实时写 `progress.json`，最终输出 `summary.json`、`SUMMARY.md`、`plan.json` 与 `coverage.json`（核对两个 OHOS 测试目录无遗漏 `.test.mjs`/`.test.py`）。
- 状态定义：
  - `PASS`：退出码 0 且零 `skip`/`todo`（含 Flutter JSON reporter `testDone.skipped` 与受控 TAP 检查）。
  - `FAIL`：命令失败、超时或完整性/源码不变校验失败。
  - `INCOMPLETE`：退出 0 但存在 `skip`/`todo` 或桥接清单未全覆。
  - `BLOCKED_NOT_RUN`：必需输入/环境缺失或前置组失败。
- 硬规则：任何非 `PASS`、源码树出现意外修改、存在未映射测试或受保护树含 symlink 均导致总退出非 0；清除父环境继承的测试覆盖变量；`gate-coverage.json` 登记由外层脚本间接调用的测试。
- CI 中运行的是入口合同自测（`tooling/ohos/tests/run-gates.test.py`），不等价于携带完整本机输入的全量矩阵；合包与发布前须运行上述完整命令。

## 必需输入准备（`gate-inputs.json`）

先用官方准备器在仓库外新目录生成 OHOS 组成输入；DSH、Node 和 npm 版本取 `runtime/ohos/package/composition.json`（完整缓存时可加 `--offline`）：

```sh
python3 -I -B runtime/ohos/package/prepare-inputs.py \
  --target ohos --node "$GATE_NODE" --npm "$GATE_NPM" \
  --cache "$GATE_NPM_CACHE" --out "$GATE_PREPARED"
```

| 配置键 | 说明 |
|---|---|
| `node_root` / `fetch_node` | composition 指定 Node 的完整发行目录（含 `include/node`）；`fetch_node` 为已编入 Undici 修复的专用 Node |
| `cxx` / `cc` | 本机 C++20/C 编译器，及 Python 3、Git、OpenSSL/zlib 开发库、`pdfinfo`/`pdftoppm` |
| `prepared` | 上述 `prepare-inputs.py` 产出的 OHOS 输入目录 |
| `android_pristine` / `android_baseline` | composition 指定 DSH 锁的未补丁完整前缀（保留 optional）与同一版本、同一公共补丁链的基线源码，用于校验平台改动不改变 Android 字节 |
| `pnpm_prefix` / `typescript_prefix` / `esbuild_prefix` | 锁定版本的独立 `npm ci` 前缀（含 `esbuild@0.27.3` 与 ETS 转译适配器） |
| `native_library_dir` / `ohos_headers` / `node_source` | Linux 夹具库（`libdsh_flock.so`、`libdsh_require_builtin.so`，禁入 HAP）、公开 OHOS NDK 头与官方 Node 源码 `src/node_version.h` + `deps/undici` |
| `lifecycle_before_route` / `image_size` / `market_modules` | 生命周期前像文件、图片尺寸依赖与 `market/` 独立 `node_modules` |
| `dart` / `flutter` / `app_fonts` / `secure_fork` / `picker_fork` | Linux Dart/Flutter SDK、应用字体（`DSH_TEST_FONT_DIR`）与可选固定 fork 覆盖 |
| `webview_original` / `fork_roots` / `path_provider_source` / `embedding_har` | WebView 原包、fork 根映射、固定源码及上游 Flutter 嵌入 HAR |
| `sdk` / `java_home` / `sdk_cache` / `sdk_resources` | OpenHarmony API 26 SDK、JDK 17、固定 hvigor/embedding 缓存与缺失编译资源 PNG |

环境须允许本机端口、子进程、编译及 procfs/降 UID 负控；缺少权限或接口时对应组标 `BLOCKED_NOT_RUN`。

## 引擎输入与公开接口

DSH 和 Node 版本统一读取 `runtime/ohos/package/composition.json`。历史配方对照仍可读取旧锁；现行 Android 对照显式传入当前 composition，并要求两棵源码树使用相同的公共补丁链。不能把旧版配方的固定输入流当成新版基线。

工作区、图片和网页入口调用源树内 `rtbuild.py` 的实际补丁选择器，按 `series` 顺序解析公共与平台覆盖后的文件身份。完整组成要求选中补丁具备当前版本 pins；局部 provider 输入校核只证明所列模块，不能替代正式 target-report 或 manifest。共享 Python helper、公开 Session fixture 和实际调度实现也进入输入记录。

0.3 的工具执行通过 `dsh-tool-registry-native` 与 `ctx.tools.execute()`；工具列表使用 `getAll()`。真实 SessionData/SessionStore 提供会话数据，Agent 由 `ctx.agents.create()` 创建。网页工具按 Agent 路由判断可用性，因此转换测试使用真实 Agent 和本机 HTTP 服务；懒加载、转换失败后的恢复与结果缓存仍是独立断言。

`gate-coverage.json` 标明仅供历史对照的入口。它们可保留旧包名和版本；现行矩阵不会据此宣称历史命令在新版完整通过。

HMR 的 plain/jitless 组调用核心 `runtime/tests/client-hmr-idle.test.mjs` 与 `client-hmr-closed-response.test.mjs`，使用 `DSH_TEST_PREFIX` 指定的实际目标前缀，覆盖 0.3 `pluginEvents.follow` 的闲置轮询、取消、迭代器退出和卸载。`runtime/tests/support/client-hmr-fixture.mjs` 随冻结源码记录指纹并列入组输入，不作为独立测试根执行；原 OH SSE 入口仅保留历史对照。

## 覆盖矩阵

| 组族 | 覆盖内容 |
|---|---|
| `target/Android` | Android/OHOS 补丁目标隔离、三目标树逐字节对照、重复 apply/错误 target 拒绝、Android 两 ABI 配方对照 |
| 组成 | `compose-runtime.py`、manifest/archive/import 审计与组成 payload 过程矩阵 |
| Host | `Host::Start` 预检、profile、strict 回合、bridge/MCP 路由 |
| 网络 | `runtime/ohos/net` 矩阵、真实安装引擎的 jitless bootstrap、内置与外置 Undici Fetch/FormData/Abort |
| `process/Git/rg` | 虚拟 Shell、受限 Git、虚拟 rg oracle、标量比较、Linux 客体/9P/TinyEMU 门禁（`tooling/ohos/research/`） |
| `publication/lifecycle` | 原生锁与不覆盖发布、熔断、工具边界对账与崩溃/冻结恢复 |
| 删除/调度/上传 | 组成生成的 core/route、目录同步负控与独立前缀消费者 |
| ArkTS 通道 | 文件/媒体/PDF/语音/HMS 分享/链接/通知/运行时/剪贴板/WebView/islands 通道与静态 Dart 桥接审计、HAR 修补核验 |
| Dart/Flutter | `diagnostics`/`performance`、`secrets`/`attachments`、`share_hosted` 测试与相关数据层 `analyze` |
| native 协议 & SDK | Android/OHOS `run-native-tests` 与严格 `check-arkts.sh --hms-stubs`（HMS 恒标 `UNCOMPILED_HMS`） |

门禁仅证明 Linux 控制链、真实 Dart 消费者与公开 SDK 静态编译；真机权限、HUKS、官方 HMS、OHOS AOT 与完整签名 HAP 仍须在真机验收。

## 模拟范围与真机验收清单

| 环境 | 实际操作 | 需要保存的结果 |
|---|---|---|
| OHOS 授权目录 | 系统选择目录后读取、写入、移动；操作中撤销权限，再重新授权 | 返回内容和错误、原文件是否保持完整、租约/FD 是否释放、重新授权后能否继续 |
| OHOS 重启与存储 | 创建并更新会话，强制结束应用，再启动并打开旧会话；发布附件时重复同一过程 | 会话与附件可读性、临时文件和锁清理、已提交内容是否保留；与正常退出对照 |
| OHOS 图像 SDK | 发送含方向信息、透明通道、超限尺寸及异常格式的图片；转换中取消后重试 | 实际像素方向/尺寸、输出格式、上限错误、取消后的缓存与 native 资源状态 |
| OHOS 网络 | 使用设备实际网络访问流式响应，切换网络、断线、取消并重连；覆盖 TLS 和代理 | 错误分类、取消原因、旧连接回收、后续请求能否成功；Linux loopback 不替代该结果 |
| OHOS HMS 与签名 HAP | 使用正式 SDK 构建并安装签名包，完成登录、通知、分享及权限交互 | 实际编译/安装日志与回调；HMS stub 编译继续标为 `UNCOMPILED_HMS` |
| iOS NodeMobile / iSH | 在设备启动 jitless 引擎，执行虚拟 shell 与 iSH 通道，保存附件并触发退出/重开 | NodeMobile 实际版本、无子进程路径、ImageIO 像素结果、HOME 内同步范围及后台恢复行为 |

Linux 原生夹具只提供其声明的边界：本机文件锁、显式 SDK doubles 或发布系统调用观察。缺少正式库、设备或完整公共补丁目录时，保留对应 `NOT_RUN`/`BLOCKED_NOT_RUN`，并记录缺失输入；已有局部通过项不替代这些结果。
