# runtime/ohos/process

HarmonyOS 无外部子进程环境下的虚拟进程、搜索、受限 Git、Node 脚本 Worker、命令路由与目录授权后端。

## 架构与接入

- 在 OHOS Cordis profile 中以 `ohos-subprocess`（`index.mjs`）和 `ohos-sandbox`（`sandbox.mjs`）提供 `subprocess` / `sandbox` 服务，**保留原 `dsh-bash-sandbox`、`dsh-sandbox-policy`、`dsh-user-approval` 与 `tool-bash`**，审批与策略边界不变。
- **双 FIFO 队列**：直接 `rg` 独占搜索槽，其余虚拟命令共享执行槽（写任务串行，长 `bash` 不阻塞直接搜索；`bash` 内嵌 `rg` 走执行槽）。
- **权限票据与隔离边界**：
  - `sandbox.confine()` 签发随机单次 argv 票据并留在宿主 Map 中；`workspaceRoots` 与 `temporaryRoot` 仅来自可信宿主配置并经 `realpath` 规范化（拒绝 `/`）。
  - 虚拟 FS 检查与宿主操作间非原子（`sandbox.enforcement: 'partial'`），且 JS 路径重定位不能约束原生 addon，因此**不构成完整 OS 沙箱**。
  - `preload.mjs` 在 `openharmony` 平台封锁全局 `child_process`（`ERR_OHOS_NO_SPAWN`）；专属 Node 脚本 Worker 仍抛 `ERR_OHOS_CHILD_PROCESS_UNAVAILABLE`。

## 子能力范围

| 能力 | 实现与边界 |
|---|---|
| **虚拟 Shell** | 独立 `worker_threads` 运行私有变换后的 `just-bash@3.6.0`（`build-just-bash.py`），禁用内建 python/js；按外层语句分段输出（复合语句/管道内缓冲），仅支持批量 stdin、无 PTY；单文件与解释器输出上限 64 MiB，Worker JS 堆上限 256 MiB |
| **虚拟 rg** | 供 `dsh-tool-fs-search` 与工作区文件搜索使用：基于 `re2js@1.3.3` 私有构建（`build-rg-regex.mjs`，许可见 [regex-src/NOTICE.md](regex-src/NOTICE.md)），支持 Unicode 16 `\w/\d/\s/\b`；具名方向词边界 `\b{start/end/start-half/end-half}` 与 `\<`/`\>` 明确报 regex parse error，保留普通边界及计数；Rust 字符类嵌套与交集/差集/对称差集语法明确返回 regex parse error，不按字面量静默搜索；支持有序正向/负向字节 glob、本地 `.gitignore`/`.rgignore`、Git worktree/子模块普通 `.git` 文件边界；glob 语法失败保留引擎的 `SEARCH_INVALID_PATTERN` 分类；JSON 逐行模式拒绝只能消费 LF 的正则原子，保留 `\s` 等仍能匹配其他字符的类；显式输入的已识别 I/O 错误保留其它命中并返回 exit 2，全坏显式输入不回退搜索当前目录；单文件不支持的编码/显式二进制/超长行只撤回该文件，保留其它命中并返回 exit 2 及文件诊断，全局输出与匹配数预算仍整体拒绝；JSON 搜索保留单次文件读取与 4 MiB 单行预算，`--files` 支持 NUL 分隔、`/` 路径分隔、按路径或修改时间排序，文件扫描错误保留已有结果并返回 exit 2 |
| **受限 Git** | 基于 `isomorphic-git@1.44.9` + `diff@8.0.4`，支持 `init`、`status`、`add`、`commit`、`log`、`diff`/`diff-tree`、`branch`、`checkout`、`clone`（HTTP/HTTPS 走 OHOS `createFetch`）及工作区快照 plumbing；不支持 SSH、push/pull/fetch/merge/rebase 与 hooks；未知子命令返回 127 |
| **Node Worker 与命令路由** | `CommandRouter` 为已登记插件 profile 的 `child_process.spawn('node', ...)` / `execFile` 及 stdio MCP Node 服务提供独立 Worker lane（支持流式 stdio 与背压；拒绝 fork/IPC/PTY/同步 API）；外部后端槽位仅由可信应用 owner 注入（已接入 `linux` 槽，转发 `gh`/`python3`/`pip`/`linux` 命令，见 [../linux/README.md](../linux/README.md)；原生 Python 声明 `confinement: 'none'`，带 policy 调用必拒） |
| **系统选择器授权目录（`files/`）** | `preload.mjs` 通过 `libdsh_workspace_grants.so` + `RTLD_NOLOAD` 绑定主进程 `libdsh_host.so` 目录租约，逻辑根固定为完整 `/workspaces/<UUID>`（不支持子目录范围 `ERR_WORKSPACE_SCOPE_UNSUPPORTED`，无 `prepare` 报 `ERR_WORKSPACE_CONFINEMENT_REQUIRED`）；每次实际启动才消费单用 native 票据，Linux guest / Node Worker / owned-git 明确拒绝目录租约 |

## 构建与测试

Worker 启动前需先生成私有构建产物（不入库）：

```sh
npm ci --prefix runtime/ohos/process --ignore-scripts --omit=optional
node runtime/ohos/process/build-rg-regex.mjs /path/to/esbuild-0.27.3-prefix
python3 runtime/ohos/process/build-just-bash.py
```

定向测试：

```sh
NODE=/path/to/node-v24.22.1/bin/node \
OHOS_TEST_PROCESS_PREFIX=/path/to/patched-ohos-dsh-prefix \
OHOS_TEST_BASE_PREFIX=/path/to/unpatched-dsh-prefix \
OHOS_SIM_PRELOAD="$PWD/runtime/ohos/sim/preload.mjs" \
OHOS_ESBUILD_PREFIX=/path/to/esbuild-0.27.3-prefix \
bash runtime/ohos/process/test.sh
```
