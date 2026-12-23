# runtime/ohos/python

HarmonyOS 原生同进程 CPython 3.14.7 宿主接线与交叉构建入口（正式实现为 `host.c`、`host.mjs`、`host-worker.mjs`、`platform.py`、`loader.mjs`）。

## 产品语义与安全边界

- **执行模型**：单引擎唯一 `PythonHost` lane。主解释器仅初始化一次（不随作业 `Py_Finalize`）；每作业在固定 Node Worker 线程内以 `Py_NewInterpreterFromConfig`（shared GIL，禁用子解释器内线程/fork/exec）独立执行后 `Py_EndInterpreter`。宿主与 Worker 以 `RTLD_NOW | RTLD_GLOBAL` 打开可信 addon 以暴露公共 Python ABI。
- **支持范围**：`python`/`python3` 的 `-c CODE [args...]` 与工作区脚本文件；独立作业 `argv`/`env`/`cwd`、常见路径入口与相对路径 SQLite、stdlib import、显式 CA 与系统证书目录（首次初始化前固定设 C 环境 `SSL_CERT_DIR=/etc/security/certificates`）HTTPS、UTF-8/二进制输出、Python trace 协作取消。
- **非强隔离沙箱（重要）**：`createPythonRuntimeBackend.capabilities` 明确声明 `{ confinement: 'none', trustedOnly: true }`。Python/C 扩展与宿主同进程，路径代理仅防误用、存在 TOCTOU 且不能拦截直接 posix/ctypes；带有 `spec.policy`（`read-only` / `workspace-write`）的调用必报 `ERR_OHOS_PYTHON_CONFINEMENT` 并由路由器拒绝或改交 App Linux，严禁清掉 policy 后转发原生 Python。
- **明确限制**：
  - 不支持 `stdin`（非空写入或 `input()` 报 `ERR_OHOS_PYTHON_STDIN`）、`pip`/`-m`（报 `ERR_OHOS_PYTHON_ARGUMENTS` 提示使用 Linux）、`subprocess`/`os.fork`/`exec`/`system`（报 `ERR_OHOS_PYTHON_PROCESS`）、`link`/`symlink`/裸 `fd`/SQLite URI 及只读工作区下非 memory SQLite。
  - 输出总量硬限 16 MiB（超限 `ERR_OHOS_PYTHON_OUTPUT_LIMIT`），流式合并按 16 KiB / ~10 ms 发送。
  - `dispose()` 封闭准入、协作取消活动作业并等 collector 封口与 Worker 真实 `exit`；主解释器保持 quarantine，同进程不可重建。

## 接入入口

```js
import { loadPythonRuntime } from './python/loader.mjs';
const python = loadPythonRuntime({
  runtimeRoot, workspaceRoots, temporaryRoot, readOnly,
  createCollector: (mode, label) => new OutputCollector(mode.maxBytes, label,
    mode.spill && { maxBytes: mode.spill.maxBytes, dir: temporaryRoot, onFailure }),
});
const handle = python.spawn(spec);
```

## 交叉构建与打包（CPython 3.14.7 / OHOS arm64）

固定版本组合：CPython 3.14.7 + 静态编入 OpenSSL 3.5.9、libffi 3.8.0、SQLite amalgamation 3.54.1（`3540100`）；仅允许动态依赖系统 `libc.so` 与无版本 `libz.so`。必需内置模块：`_ssl`、`_hashlib`、`_sqlite3`、`_ctypes`、`zlib`（`NEEDED` 不得含动态 libssl/libcrypto/libffi/libsqlite3 或 `libz.so.1`，`SONAME` 必须为 `libpython3.14.so`，无 `RPATH`/`RUNPATH`）。

1. **构建 `libpython3.14.so`**（Linux x86_64 宿主，使用 OpenHarmony SDK `aarch64-unknown-linux-ohos-clang`）：
   - 依次以 `-O2 -fPIC` 静态编译 OpenSSL（`linux-aarch64 no-shared --openssldir=/etc/ssl`）、libffi（`--disable-shared --enable-static`）和 SQLite amalgamation（`-DSQLITE_THREADSAFE=1 -DSQLITE_OMIT_LOAD_EXTENSION=1 -DSQLITE_ENABLE_FTS5 -DSQLITE_ENABLE_MATH_FUNCTIONS`）。
   - 配置 CPython：`MODULE_BUILDTYPE=static`、`--host=aarch64-linux-musl`、`--with-build-python=python3.14 --enable-shared --without-ensurepip --disable-test-modules --without-static-libpython --prefix=/dshpy --with-openssl="$PREFIX" --with-openssl-rpath=no` 及 `ac_cv_file__dev_ptmx=no ac_cv_file__dev_ptc=no ac_cv_buggy_getaddrinfo=no ac_cv_header_libintl_h=no ac_cv_header_linux_qrtr_h=no`，以 `make INSTSONAME=libpython3.14.so` 构建并保留匹配的 `pyconfig.h`。
2. **构建 Node 桥与验证 ELF/N-API 隔离**（强制 force-include `napi-rename.h` 仅链接 `dsh_napi_*`）：

```sh
python3 runtime/ohos/python/build-host.py \
  --sdk-native "$OHOS_SDK/native" \
  --python-source "$SRC/Python-3.14.7" --python-build "$BUILD/python" \
  --libnode "$NATIVE/libnode.so" --node-headers "$NODE_SOURCE/src" \
  --output "$BUILD/python-host"
```

3. **打包 stdlib zip、CA 与许可**（必须使用精确 `python3.14` 宿主，许可目录含 `CPython.txt`/`OpenSSL.txt`/`libffi.txt`/`SQLite.txt`/`zlib.txt`/`CA.txt`）：

```sh
python3.14 runtime/ohos/python/prepare-bundle.py \
  --stdlib "$SRC/Python-3.14.7/Lib" \
  --sysconfig "$BUILD/python/build/lib.linux-aarch64-3.14/_sysconfigdata__linux_aarch64-linux-ohos.py" \
  --version 3.14.7 --ca-bundle "$VERIFIED_CA_PEM" --licenses "$VERIFIED_LICENSES" \
  --output "$BUILD/python-bundle"
```

4. **纳入运行时与 HAP**：`compose-runtime.py` 追加 `--python-bundle "$BUILD/python-bundle"`，并将 `libdsh_python.so` 与 `libpython3.14.so` 放入 `DSH_OHOS_NATIVE_LIBS`（`build-hap.sh` 与 `audit-hap.py` 要求双库与 runtime manifest 成对存在）。

## 定向验证

```sh
"$HOST_PYTHON" -I -B runtime/tests/ohos/python-native.py \
  --production --node-headers "$NODE_HEADERS" --output "$NEW_TEST_OUTPUT"
```
