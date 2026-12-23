# runtime/ohos

HarmonyOS 同进程 Node 24.22.1（`--jitless`）引擎运行时组件。整体架构见 [docs/architecture.md](../../docs/architecture.md) 与 [docs/design/harmonyos/README.md](../../docs/design/harmonyos/README.md)，工程与 HAP 构建见 [app/ohos/README.md](../../app/ohos/README.md)，单入口门禁见 [tooling/ohos/GATES.zh.md](../../tooling/ohos/GATES.zh.md)。

## 唯一启动入口

宿主通过 `dsh_node_start` 启动锁定 DSH 主入口，并仅传入单一 `--import /绝对路径/runtime/ohos/preload.mjs`（拒绝非空 `NODE_OPTIONS`）。`preload.mjs` 按固定顺序完成初始化：

1. **small-icu `Intl.Segmenter` 保护**：加载 `intl-segmenter.mjs`；当 `process.config.variables.icu_small` 为真或原生 `Intl.Segmenter` 缺失/抛错时安装纯 JS 回退（正常模式、安全模式与继承 `--import` 的 Worker 均覆盖；full-ICU 保持原生不变）。
2. **进程边界**：在 `process.platform === 'openharmony'` 时封锁 `child_process`（抛 `ERR_OHOS_NO_SPAWN`），捕获 `DSH_GO_OHOS_LINUX_DIRECTORY`、`DSH_GO_OHOS_NATIVE_LIBRARY_DIR` 与目录授权 `files/process-authority.mjs`。
3. **网络基础层**：等待 `net/dsh-preload.mjs` 建立基于 `node:http(s)` 的安全 dispatcher（见 [net/README.md](net/README.md)）。
4. **原子发布接缝**：加载 `publication/` 持久账本与防覆盖发布服务。

所有生产分支只认真实 `process.platform === 'openharmony'` 或测试专用 preload 设置的 `Symbol.for('dsh.go.ohos.sim') === true`，不读取旧环境变量开关。Worker 继承 `--import` 时跳过主引擎独占服务。

## 目录总览

| 目录 / 文件 | 职责与详细说明 |
|---|---|
| `preload.mjs` | 唯一产品启动预加载入口 |
| `node/` | 鸿蒙专用 `libnode.so` 交叉构建（见 [node/BUILD.md](node/BUILD.md)）与内置 Undici 7.30.1 `FormData` 307/308 重定向重放补丁（`patch-undici.mjs`，构建时用 `Blob` 保留已选 boundary） |
| `net/` | 无 WASM 依赖的 HTTP/HTTPS 传输与代理策略（见 [net/README.md](net/README.md)） |
| `process/` | 虚拟 shell（just-bash）、rg（re2js）、受限 Git（isomorphic-git）、Node 脚本 Worker、命令路由与授权目录（见 [process/README.md](process/README.md)） |
| `linux/` | 可选 App 内 TinyEMU RISC-V Linux 客体与 `/dsh-go/v1/linux` 控制合同（见 [linux/README.md](linux/README.md) 与 [linux/native/README.md](linux/native/README.md)） |
| `python/` | 原生 CPython 3.14.7 子解释器接线与构建（见 [python/README.md](python/README.md)） |
| `image/` | SDK 26 图片编解码 Node 插件构建配方（见 [image/BUILD.zh.md](image/BUILD.zh.md) 与 [image/SOURCES.md](image/SOURCES.md)） |
| `package/` | 运行时输入准备（`prepare-inputs.py`）与受校验运行时包组装（`compose-runtime.py`） |
| `licenses/` | 锁定 91 包闭包第三方许可文本与校验器（见 [licenses/README.md](licenses/README.md)） |
| `host/`、`publication/`、`capabilities/`、`lifecycle/`、`native/` | 下述宿主核心接缝与交叉构建脚本 |

## 核心接缝速查

### 1. 原子独占发布与崩溃熔断（`host/`、`publication/`）
- 附件与会话写入遵循协议 1 不覆盖发布：先尝试硬链接，受限时在同目录以 `open('wx')` 写入独占临时文件、`fsync` 后 `rename`。
- `publication/` 维护持久账本：临时路径在 `open('wx')` 前登记，文件身份与随机标记在首字节写入前确认，收尾后注销；异常崩溃触发熔断标记（`disabled-after-crash`），避免重放污染已有文件。

### 2. 运行时能力查询（`capabilities/`）
- Cordis 插件提供鉴权接口 `GET /dsh-go/v1/runtime-capabilities`（复用 `connection.requestRejection(req)`，无匿名读取，返回 `Cache-Control: no-store`，非 GET 返回 405）。
- 每次实时读取各服务状态（不缓存、不触发探测或安装），返回 `v: 1`、`bootId`、`platform`/`arch`/`nodeVersion`、`publication.atomic`、`shell`/`processSpawn`/`nodeScripts`/`python`、`wasm`、`plugins.marketInstall`、`storage.sessionLock`、`background` 等字段。

### 3. 工具边界、逻辑暂停与恢复（`lifecycle/`）
- 在 OHOS Cordis profile 中位于 subprocess 与 sessions 之后装配，配合 `pins.json` 中 `ohos` 目标补丁接入 AgentLoop、deadline 与 spill 路径。
- 每个工具调用以 `(sessionId, callSeq)` 为主键落盘状态机：`prepared` → `dispatch`（追加并 `fsync`）→ `returned` → `outcome`（保存单次生成的消息投影）→ `committed` → `reconciled`。冷启动或前后台恢复时按序对账，未结算调用保留未知事实，不静默重跑或伪造成功。默认日志目录为 `DSH_HOME/ohos-lifecycle`。

### 4. 原生扩展交叉构建与 N-API 隔离（`native/`）
- **N-API 隔离铁律**：Node 插件属于 Node V8 环境，**必须** force-include `runtime/ohos/node/napi-rename.h` 并链接 `libnode.so` 导出的 `dsh_napi_*`（入口 `napi_register_module_v1` 保持原名），严禁导入 ArkTS `libace_napi.z.so` 的裸 `napi_*`。所有构建产物经 `host/napi_isolation.py` 校验，且仅随签名 HAP 分发。
- `native/build-hap-libs.py`：汇总准备 HAP 所需基础原生库。
- `native/build-flock.py`：从锁定 `@deepseek-ai/node-addon-system@0.1.2` 的 `src/flock.c` 交叉构建 `system.node`（不移植 Landlock）。
- `native/loader/build-loader.py`：从锁定 `deepseek-ai/dsh-node-addon-require-builtin@0.1.9`（`source-pins.json`，`NARB_PRODUCT=1`）构建 `require-builtin` 平台包，依赖 `libnode.so` 导出的 6 个 V8/Realm 符号。
