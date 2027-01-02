# 运行时与更新

[English](runtime.md)

读完后你能在应用里附带 Open Artifacts，知道多个应用各带一份时由哪一份启动 daemon，并选择它怎么更新。

## 运行时是什么

运行时就是 npm 包 `@openartifactsai/cli` 的内容：`scripts/open-artifacts.mjs`（命令行和 daemon），以及 `vendor/` 里的 Shell、类型服务器和内置类型。每个 Open Artifacts 主目录（`~/.agents/open-artifacts`，或 `OPEN_ARTIFACTS_HOME`）只运行一个 daemon，电脑上所有应用共用。

## 附带一份

把运行时目录随应用一起发布，连接时指明它：

```js
const oa = await createHarness({
  harness: 'my-agent',
  runtime: { dir: '/Applications/MyAgent.app/Contents/Resources/open-artifacts', version: '0.16.1', update: 'prompt' },
});
```

`hello` 会把它登记到 daemon（记在 `<home>/runtimes.json`），daemon 会把宿主带来的最新运行时复制到共享目录 `<home>/runtime/<version>/`，这样卸载你的应用不会让电脑退回到旧的 daemon。已登记但目录已不存在的运行时会被跳过。

完整的包在磁盘上约 114 MB，压缩后 39 MB（2026 年 12 月）。有自己主目录的应用可以[只带它提供的类型](#只带你提供的类型)。

示例用 [`examples/harness-node/harness.mjs`](../../examples/harness-node/harness.mjs) 里的 `hostRuntime()` 找到自己附带的运行时：已安装的 `@openartifactsai/cli` 包，在本仓库里则是构建好的 skill，并读出它的版本。设置了 `OPEN_ARTIFACTS_DAEMON_BIN` 时它什么都不返回；找不到运行时时它抛出错误。

不传 `runtime` 时，kit 在其他应用登记的运行时和共享运行时中选择。`OPEN_ARTIFACTS_DAEMON_BIN`（一个 `open-artifacts` 入口文件）会跳过选择。没有可启动的东西时，它抛出 `no_daemon`，修复提示是：`Set OPEN_ARTIFACTS_DAEMON_BIN to the open-artifacts entry, or pass bin (createHarness: runtime.dir).`

## 只带你提供的类型

[把 Open Artifacts 做进自己产品](host-app.zh-CN.md)的应用，如果只提供一部分内置类型，可以不把其余的打进安装包。在应用的构建里，用 npm 包生成要发布的目录：

```bash
npx @openartifactsai/cli runtime pack resources/open-artifacts --types docs,slides
```

你列出的是要放进去的类型，所以以后版本新增的类型，在你写上名字之前不会进来。命令会说明它做了什么：有哪些类型、哪些是因为列出的类型要用到才一起放进去的（`slides`、`design`、`data`、`motion` 会用到 `design-system`）、留下了哪些、多大。

| 类型 | 磁盘上 | 压缩后 |
| --- | --- | --- |
| 全部九种 | 114 MB | 39 MB |
| 除 `motion` 外全部 | 97 MB | 32 MB |
| `docs`、`slides`（带上 `design-system`） | 52 MB | 17 MB |
| `docs` | 34 MB | 12 MB |

（2026 年 12 月，用 `tar` 加 gzip 测得。）以后要加类型时，只写新的，目录里已有的会保留：

```bash
npx @openartifactsai/cli runtime pack resources/open-artifacts --add sheets
```

`--from <folder>` 指定从另一个目录取运行时，不用命令自己所在的那份。`--json` 打印 `{ dir, version, types, added, left, files, bytes, sourceBytes }`。目标目录必须是新的、空的，或由这个命令生成的；最后一种会被整个替换。构建脚本是 JavaScript 时，用 kit 做同样的事：

```js
import { packRuntime } from '@openartifactsai/harness-kit';

packRuntime({ from: 'node_modules/@openartifactsai/cli', to: 'resources/open-artifacts', types: ['docs', 'slides'] });
```

**应用的用户看到什么。** 这个目录和别的运行时一样用：作为 `runtime.dir` 传入。它的 `vendor/runtime.json` 写明有哪些类型。

- 智能体和模板列表里只有这些类型。`types.builtins` 可以提供得更少，但不能提供目录里没有的类型；它列了而目录里没有的，会写进 `<home>/logs/daemon.log`。
- 其他类型的作品仍留在作品库里。打开时会说明「My App was packaged without motion artifacts.」，它的文件不受影响，当时也不会下载任何东西。
- 应用的下一个版本带了更多类型时，kit 会换掉正在运行的 daemon，Open Artifacts 的版本没变也会换，那些作品就能打开了。已经包含你全部类型的 daemon 会继续运行，所以类型变少的版本要等 daemon 下次启动才生效。

**它只用于你自己的主目录。** 只有部分类型的目录不会在用户各个智能体应用共用的主目录里启动，否则会让那些应用失去其余的类型：它的 daemon 会停下并说明原因，也不会被登记或复制到那里。在你的主目录里，它的副本放在 `<home>/runtime/<version>+types.<hash>/`，两份不同的类型清单不会共用一个目录。

**更新会带来完整的包。** 从 npm 更新时装的是全部类型。想一直只保留你选的，就把运行时声明为 `update: 'bundled'`，随应用一起更新。

## 哪一份会启动

没有 daemon 在运行时，kit 会在你自己的、已登记的和共享的运行时中，启动 Harness API 版本与你兼容的**最新**一份；人设置了版本锁定时（`open-artifacts runtime pin ^0.14`），只在锁定范围内选。版本相同时优先你自己的。正在运行的 daemon 比你自己的运行时旧时，会被替换。

声明为 `update: 'bundled'` 的运行时，由你应用的包管理器原地替换（比如 `node_modules` 下的插件），所以它不会在原处运行：kit 启动的是它在 `<home>/runtime/<version>/` 里的副本，没有副本时先拷一份（不带它里面的 `node_modules`，先写到旁边再改名放好）。daemon 从你的目录运行，或者它在那里启动了类型服务器，那个目录就没法被替换：Windows 上，正被某个进程当作工作目录的文件夹不能重命名，包管理器的下一次更新会做到一半失败。副本拷不成时，kit 在原处启动你的运行时，并把原因写进 `<home>/logs/daemon.out`。不用 `runtime` 而用 `daemon.own` 时，设 `own.copy: true` 也是一样；`daemon.bin` 指定的入口总是按原样启动。

kit 以 `<你的 Node 或 Electron> <runtime>/scripts/open-artifacts.mjs daemon run` 的方式、在后台、带 `ELECTRON_RUN_AS_NODE=1` 启动它，所以 Electron 应用不需要另外的 Node。它的输出写到 `<home>/logs/daemon.out`；启动失败时抛出 `daemon_failed`，写明这个文件。关掉了 `RunAsNode` fuse 的 Electron 应用要自己启动它（[见下文](#关掉-runasnode-fuse-的-electron-应用)）。

主目录里有 `host.json` 时（[把 Open Artifacts 做进你的产品](host-app.zh-CN.md)），daemon 还必须是用这个文件启动的：用旧文件启动的会被换掉；不认识这个文件的旧运行时不会被使用。

## 应用退出时

kit 启动的 daemon 会比你的应用活得久：别的应用和打开着的页面可能还在用它，没有任何连接满 30 分钟后它才自己退出。但它跑在你的可执行文件上，它的类型服务器也是。Windows 上，正被进程运行的文件不能替换，所以只要它们还在，原地替换应用的更新程序就会失败。这时设 `daemon.endWithApp`：

```js
const oa = await createHarness({
  harness: 'my-agent',
  runtime: { dir: runtimeDir, version: '0.40.5' },
  daemon: { endWithApp: process.platform === 'win32' },
});
```

daemon 会盯着调用 kit 的那个进程。它一消失（正常退出、崩溃或被结束，退出时不需要运行任何代码），daemon 就停下类型服务器并退出，大约在一秒之内，并在 `<home>/logs/daemon.log` 里写下 `daemon <version> stopped (the app that started it, pid <pid>, has quit)`。它不等正在进行的工作。daemon 切换到更新的运行时后，盯着的仍是同一个进程。

当时连着的别的应用会重新连接，开着 `autoStart`（默认）的会用它自己的可执行文件启动一个 daemon；一个都没有时，打开着的页面会停止工作，直到有应用再启动 daemon。只有你的应用启动的 daemon 才和它绑定：已经在运行的 daemon 照常使用。默认是 `false`。比这个选项更旧的运行时会忽略它。

kit 把进程号作为 `OPEN_ARTIFACTS_APP_PID` 放进 daemon 的环境变量，你自己的 `daemon.spawn` 收到的 `env` 里也有。每个版本装进各自目录的安装程序（Squirrel.Windows）不需要这个选项。

## 关掉 RunAsNode fuse 的 Electron 应用

`RunAsNode` fuse 关掉后，Electron 应用不能用 `ELECTRON_RUN_AS_NODE=1` 运行脚本，kit 自己的启动方式会失败。这时把 `daemon.spawn` 交给 kit，用 [`utilityProcess.fork`](https://www.electronjs.org/docs/latest/api/utility-process) 启动 daemon：

```js
const { utilityProcess } = require('electron');
const { createWriteStream } = require('node:fs');

const oa = await createHarness({
  harness: 'my-agent',
  runtime: { dir: runtimeDir, version: '0.16.1' },
  daemon: {
    spawn: ({ bin, args, env, logFile }) => {
      const child = utilityProcess.fork(bin, args, {
        env: { ...env, OPEN_ARTIFACTS_NODE_CHILDREN: 'threads' },
        stdio: 'pipe',
        serviceName: 'Open Artifacts',
      });
      const log = createWriteStream(logFile, { flags: 'a' });
      child.stdout?.pipe(log);
      child.stderr?.pipe(log);
      return child; // 可选：这一份结束时，kit 立刻去试下一份运行时
    },
  },
});
```

kit 交给 `spawn` 的是入口文件（`bin`）、`['daemon', 'run']`、带 `OPEN_ARTIFACTS_HOME` 且不带 `ELECTRON_RUN_AS_NODE` 的环境变量，以及日志文件（`<home>/logs/daemon.out`，所在目录已建好）。选择运行时、等待 daemon、检查版本、一份启动不了就试下一份，这些仍由 kit 做；启动时抛出的错误会写进 `daemon_failed` 的消息。返回进程（任何有 `once('exit')` 的对象）可以让 kit 在它结束时立刻往下走；不返回时 kit 一直等到超时。不传 `spawn` 时行为不变。

在 utility process 里，`process.argv` 是 `[<Electron Helper>, <bin>, ...args]`，和 Node 的形状相同，所以 daemon 不需要包装脚本就能读到参数（在 Electron 42、44 和 45 上验证过）。

**应用退出时先让 daemon 停下。** Electron 会随应用结束 utility process，而且不发 daemon 能处理的信号：`daemon.json` 和 `daemon.lock` 留在 home 里，类型服务器做到哪儿就断在哪儿，`daemon.log` 里也没有任何记录。所以退出前先请 daemon 停止，并在有限的时间内等它结束：

```js
let daemon = null; // 在 `spawn` 里：daemon = child; child.once('exit', () => { daemon = null; });
let leaving = false;

app.on('before-quit', (event) => {
  if (leaving || !daemon) return; // 这个应用没有 fork daemon：别的应用的 daemon 已经在运行
  leaving = true;
  event.preventDefault();
  const timer = setTimeout(() => app.quit(), 8000); // daemon 最多等它的类型服务器 6 秒
  daemon.once('exit', () => {
    clearTimeout(timer);
    app.quit();
  });
  daemon.kill(); // 在 macOS 和 Linux 上是 SIGTERM
});
```

收到 `SIGTERM` 后，daemon 通过类型服务器自己的处理函数让它们停止并等它们结束，删除 `daemon.json` 和 `daemon.lock`，并在 `<home>/logs/daemon.log` 里写下 `daemon <version> stopped (SIGTERM)`；通常几毫秒内就结束，类型服务器收尾慢时最多 6 秒。只停止你的应用自己 fork 的 daemon：别的应用的 daemon 已经在运行时，`spawn` 根本不会被调用，也就没有要停的东西。在 Windows 上 `kill()` 会立刻结束进程，和直接退出一样。留下的文件会被下一个启动的 daemon 替换，`daemon.lock` 里写的进程号现在属于另一个程序时也一样：只有那个进程在 `daemon.json` 写的端口上监听（在那里回答的是别的 home 的 daemon 时不算），或者还没写出自己的 `daemon.json`、正在启动的一分钟之内，锁才算被占着。几个应用同时启动 daemon 时（它们共用的那个 daemon 结束后就会这样），只有一个拿到锁；其余的进程会退出，`ensureDaemon` 会等到正在运行的那个 daemon，并返回它。[`examples/harness-electron`](../../examples/harness-electron/src/daemon-spawn.mjs) 就是这样做的（`stopDaemonUtilityProcess`；在 macOS 的 Electron 42 上分别验证过有、没有这一步的情况）。

**类型服务器。** daemon 以子进程方式、用它自己的可执行文件启动内置类型的服务器。daemon 运行在 Electron 进程里时，这个可执行文件是 Electron helper 或你的应用，不能当作 Node 启动，所以 daemon 改为在自己进程的 worker thread 里运行它们。它根据自己是怎样运行的来决定，不启动任何东西：

- daemon 环境里的 `OPEN_ARTIFACTS_NODE_CHILDREN=process|threads` 优先（上面的示例在传给 `fork` 的 `env` 里设为 `threads`，明确说出来）；
- 在普通 Node 下用子进程；
- 在以 Node 方式运行的 Electron 下（`ELECTRON_RUN_AS_NODE` 生效，没有 `process.type`）用子进程；
- 在 Electron 进程里（设置了 `process.type`，比如 utility process）用 thread。fuse 打开、在 utility process 里启动 daemon、又想要子进程的应用，设置 `OPEN_ARTIFACTS_NODE_CHILDREN=process`。

环境里有没有 `ELECTRON_RUN_AS_NODE` 不起决定作用：关了 fuse 的应用可能设了它，但它不生效。

`open-artifacts doctor` 会显示这个选择（“Type server processes”），`GET /__open-artifacts/health` 以 `nodeChildren` 返回它，daemon 日志里也会写一次。服务器命令不是 `node` 的第三方类型仍以子进程运行。

thread 模式的限制：

- 类型服务器和 daemon 共用内存：没有内存隔离，一个服务器内存耗尽会连带 daemon。每个 thread 各自加载 WebAssembly，所以 daemon 比单个进程占用更多内存。
- daemon 随你的应用结束，因为 utility process 不会比应用活得更久；退出前先请它停止（见上文），否则它的状态文件会留下。下一个连接的应用会再启动它。
- 需要用更新的运行时替换正在运行的 daemon 时，daemon 会停下，把启动交给你应用里的 kit，由它在下次连接时启动；daemon 不会去启动你应用的另一个副本。
- 停止时会请服务器结束（运行它的 `SIGTERM` 处理函数）；到时没有结束的会被强制终止，它的 `exit` 处理函数不会运行。
- thread 里的服务器自己启动的进程（比如连接器的 stdio MCP 服务器）由该服务器的 `exit` 处理函数停止。服务器被强制终止或 daemon 进程意外死掉时，这个处理函数不会运行：这些进程收不到信号，要等它们的 stdin 关闭才结束，stdio MCP 服务器就是这样做的。
- 服务器里的 `process.cwd()` 返回它的类型目录，但操作系统的工作目录仍是 daemon 的，所以直接交给原生代码的相对路径会相对 daemon 的目录解析。

## 更新

| 策略 | daemon 的做法 |
| --- | --- |
| `prompt`（默认） | 首次打开首页时检查一次，并在后台每天最多检查一次注册表，同时通知已订阅的适配器（`runtime/update` 事件）；在有人同意之前什么都不下载 |
| `auto` | 还会在后台下载（检查发现新版本或切换到 `auto` 时立即开始） |
| `bundled` | 从不检查；只用这台电脑上已有的运行时 |

生效的策略按以下顺序，第一个匹配的为准：

1. **机器。** `OPEN_ARTIFACTS_RUNTIME_UPDATE=off`，或一个内容为 `{"runtimeUpdate": "off"}` 的机器策略文件（`$OPEN_ARTIFACTS_MACHINE_POLICY`，否则 `/Library/Application Support/Open Artifacts/policy.json`、`/etc/open-artifacts/policy.json`、`%ProgramData%\Open Artifacts\policy.json`；这个文件不存在时，读 0.23 之前放在 `Open Artifact` 或 `/etc/open-artifact/` 下的那个），会关闭检查和更新。
2. **人。** `settings.json` 的 `runtime.update`，可在首页版本号弹窗 / **设置 → 关于**里切换，或用 `open-artifacts runtime policy auto|prompt|bundled` 设置（`default` 删除它）。
3. **适配器。** 已登记运行时里最保守的 `update`；说 `bundled` 的适配器弃权，除非所有适配器都说 `bundled`。
4. `prompt`。

不带参数的 `open-artifacts runtime policy` 打印生效的策略及其来源。

### 在你的应用里同意更新

```js
oa.on('event', (event) => {
  if (event.type === 'runtime/update' && event.available) offerUpdate(event.available);
});
// when the person agrees:
const { installed, pending, message } = await oa.runtime.update();   // or update('0.16.1')
const status = await oa.runtime.status();
```

`oa.runtime.status()` 的回答和 `open-artifacts runtime status --json` 打印的一样：正在运行的版本、将会启动的那份、这里的每个运行时、策略及其来源、版本锁定、注册表、上次检查结果和待切换的版本。`oa.runtime.update(version?)` 安装最新的兼容运行时，或指定版本；人选了 `bundled` 或机器关闭了更新时，它会以 `not_granted` 拒绝。daemon 没列出功能 `runtime.update` 时，两者都抛出 `unsupported`（修复提示：`Update the Open Artifacts runtime this computer runs.`）。

想告诉用户他同意的是什么，可以读状态里的这几项。不适用或不知道时就没有这一项；更早的 daemon 一项也不给：

| 字段 | |
| --- | --- |
| `check.size` | 在这台电脑上更新到 `check.available` 大约要下载多少字节 |
| `check.important` | `true`：这里的运行时都比某个版本旧，而谁都不该停在那个版本之前（修了安全问题，或会丢数据） |
| `check.requires.desktop` | 能配合 `check.available` 的最旧的 Open Artifacts Desktop |
| `download` | daemon 正在下载更新时才有，不管是谁要求的：`version`，以及 `received` 和 `total` 字节数（注册表还没说总数时 `total` 是 `null`）。更新完成或失败后就没有了 |

要显示进度，就每秒左右再调用一次 `status()`。下面说的小下载改成下载完整的包时，`received` 会从 0 重新开始。同时要求两次更新，只会安装一次，两边得到同一个回答。

### 更新会下载什么

- **改动的部分**，约 1 MB：这里有新版本之前五个发布版中的某一个时，下载 `@openartifactsai/cli-delta` 的 `<新版本>-from.<旧版本>` 这一版，和那个旧文件夹一起拼出新的运行时，旧文件夹保持原样。只要是那个版本的文件夹都可以，你的应用带的那份也行，除非它[打包时只带了一部分类型](#只带你提供的类型)。
- **完整的包**，约 40 MB：其他情况都下载它，包括没有对应的差分包、Node 读不了它（早于 22.19 和 24.6），以及差分包有任何不对的地方。这都在同一次更新里完成，原因写在 `<home>/logs/daemon.log`。
- **新版本的媒体 provider 包**：这台电脑用过它，或这里某个运行时带着它时，会一起下载（[媒体来源](media.zh-CN.md)）。下载失败不影响更新，第一次用到时再下载。

### 更新怎么校验

- 来源是 npm 注册表上的 `@openartifactsai/cli`：`$OPEN_ARTIFACTS_REGISTRY`，否则 `settings.json` 的 `runtime.registry`，否则通常的 npm 配置（`$npm_config_registry`、用户的 `.npmrc`，再是 `$NPM_CONFIG_GLOBALCONFIG` 指向的全局 npmrc：替 Agent 运行 npm 的应用可能在那里设了镜像），否则 `registry.npmjs.org`。只有回环地址上的注册表可以用明文 `http`。
- 检查时不发送凭据、cookie，也不发送任何关于人或其作品的信息。它选择最新的、非预发布、未弃用、在锁定范围内、能在这个 Node 上运行、并且兼容最近见过的每个适配器的 Harness API 的版本。
- 压缩包的 sha512 必须与注册表的 `dist.integrity` 一致，否则拒绝。注册表的来源证明（provenance attestation）会被记录并由 `runtime status` 显示，**但不做校验**。
- 用差分包拼出来的运行时，每个文件都必须和发布的一样。注册表里新版本的元数据带着一个摘要（`openArtifacts.content`），它覆盖包里每个文件的路径、可执行位和 sha256。写任何文件之前，先拿差分包列出的内容和它核对，再拿每个文件和列表核对。所以不需要信任差分包，也不需要信任旧文件夹。
- 压缩包最大 256 MiB，解压后最大 1 GiB。
- `<home>/runtime` 里的旧版本，不管是下载安装的还是从应用复制来的，都会在 daemon 启动一分钟后清理，之后每小时再看一次。几个应用共用的主目录保留最新的三份；你自己的主目录（有 [`host.json`](host-app.zh-CN.md)）只保留 daemon 正在运行的那一版。正在运行的、更新的和用户锁定的版本始终保留。Windows 上还在使用的文件夹留到下次再删，你的应用不用自己清理。
- daemon 在空闲时（没有打开的页面，没有正在运行的工具调用或长操作）、人点击**立即重启切换**（`POST /api/open-artifacts.runtime.restart`，仅限本人触发），或在下次启动时切换到新运行时。更新记录写到 `<home>/logs/daemon.log`。

## 匿名统计

daemon 会统计官方模板的安装次数，并每天统计一次几个使用计数；开始之前会先告诉用户，用户可以随时关掉。具体内容见
[匿名统计](../statistics.zh-CN.md)。如果想为你的用户关掉它，启动 daemon 时在环境里设置 `OPEN_ARTIFACTS_STATISTICS=off`
（kit 和 stdio 桥会把你的环境传过去）。这样就不计数、不发送、也不读取，不显示提示，设置 → 匿名统计里会写明是环境变量关掉的。

daemon 沿用它启动时的环境，而且由电脑上的所有应用共用。所以这只管得到你的应用启动的 daemon，或者它自己的 daemon
（`OPEN_ARTIFACTS_HOME`）；其他应用启动的那个，由用户自己的选择决定。不要替用户改 `statistics` 设置；除非你的界面真的给用户
看过这条提示，否则不要调用 `statistics.notice`。[站点](../hosting.zh-CN.md)从不计数，也不发送。

## 会下载运行时的启动器

带不了运行时的插件（豆包工作的：它的插件只能带 skill，最大 16 MB；MiniMax Code 的：它不加载超过 1024 个文件或名字超出纯 ASCII 的插件）改带一个启动器，即 skill 里的 `scripts/open-artifacts.mjs`：由 `packages/daemon/src/light-launcher.ts` 和插件自己的设置打包而成（`plugins/doubao/src/`、`plugins/minimax/src/`），MiniMax Code 的 MCP 服务器和 hook 也运行它。每次调用时，它运行这里版本最高的运行时（登记过的或共享的），版本不低于插件的版本（插件的 SKILL.md 是这个版本渲染的），Harness API 版本也要满足它自己的，并且在锁定范围内。一个都没有时，它下载正好是插件版本的那一份，从不跟最新版，而且总是下载完整的包，用的是和更新相同的代码（`packages/daemon/src/runtime-download.ts`：npm 配置、sha512 校验、压缩包读取器、先解到临时文件夹再改名成 `<home>/runtime/<version>/`）。它先用 npm 配置里的注册表，那里没有这个版本时再用 `registry.npmjs.org`；设了 `$OPEN_ARTIFACTS_REGISTRY` 或 `runtime.registry` 时只用它。

这次下载在保护模式下也允许。这是人安装插件时就选定的运行时，只是晚一点取。它从不改锁定范围和更新策略。机器关掉了更新，或者锁定范围把插件的版本和所有更新的版本都排除在外时，它不下载，命令会说明怎么手动安装运行时。`node "<skill>/scripts/open-artifacts.mjs" runtime-path` 以 JSON 打印它的选择，不下载、不启动任何东西。

`hook` 从不下载：应用只给 hook 几秒钟（MiniMax Code 10 秒后就停掉它），所以这里没有运行时时，启动器立刻以 0 退出，什么也不说。等别的调用（MCP 服务器第一次启动，在 MiniMax Code 里有 10 分钟）把运行时下载好之后，会话由它的下一个 hook 登记。

## 命令

| 命令 | 作用 |
| --- | --- |
| `open-artifacts runtime status [--json] [--check]` | 这里的运行时、将会启动的那份，以及上次检查的结果：可用的版本、大约要下载多少、是否重要、是否需要更新的 Desktop；`--check` 立即查询注册表 |
| `open-artifacts runtime update [--version <x.y.z>]` | 安装最新的兼容运行时，或指定版本 |
| `open-artifacts runtime pin <range> \| --clear` | 把运行时限制在一个版本范围内 |
| `open-artifacts runtime policy [auto\|prompt\|bundled\|default] [--json]` | 打印或设置人的策略 |
| `open-artifacts runtime pack <folder> --types <type,…> [--from <folder>] [--json]` | 生成[只带这些内置类型](#只带你提供的类型)的运行时目录，放进应用的安装包；把 `--types` 换成 `--add <type,…>`，就在已有的那份上增加 |
| `open-artifacts daemon restart` | 停下正在运行的 daemon，等它的进程退出，再启动一个（没有在运行的就只是启动） |

在 Agent 会话里，`update`、`pin`、更改 `policy` 和 `daemon restart` 需要[完整访问](../settings.zh-CN.md#agent-权限)。

在你的应用里，`harness.daemon.restart()` 替人做同样的事（一个“重启”按钮），并连接到新的 daemon；kit 的 `restartDaemon(options)` 是不带连接的版本。只有能回答健康检查的 daemon 才会被停下，而且它的回答里写着自己的进程，所以只是复用了旧 pid 的进程永远不会收到信号。正在运行但没有及时回答的 daemon（正忙，或被挂起）也不会被动到：调用以 `daemon_failed` 失败，消息里写着它的 pid；`findDaemon(home)` 能区分这样的 daemon（`answers: false`）和没有 daemon（`null`）。每个打开的页面和已连接的应用都会重新连接，kit 会把你的顶层视图认领回来；只有 `onViewEnded` 告诉你某个视图结束了，才需要重新打开它（`oa.view(url)`）。

`harness.daemon.stop()` 是人点的“停止”：用同样的办法停下 daemon，等它的进程退出；此后你的 harness 不会自己再把它启动起来：不重连，本来会去连接的调用直接以 `disconnected` 失败，而不是启动一个 daemon。`on('state')` 收到的是 `stopped`（掉线是 `disconnected`，kit 会自己重连），`harness.connected` 为假，`harness.daemon.stopped` 为真，服务面板据此显示“已停止”而不是“正在重连”。`harness.daemon.start()` 启动一个（`autoStart: false` 时也启动）并连上，重新挂上你的会话；`harness.daemon.restart()` 和 `harness.ready()` 也会结束停止状态。kit 的 `stopDaemon(options)` 是不带连接的版本。

daemon 是共用的，停止只在没有别人要用它时才停得住：别的应用的 kit 会自己重连，开着 `autoStart`（默认）时会在它的重连间隔内把 daemon 再启动起来（实测：重连间隔 200 毫秒时不到半秒），任何一次运行的 `open-artifacts` 命令行、MCP 桥或 hook 也一样。`stop()` 返回 `{ stopped, others }`：`others` 列出 daemon 当时连着的别的应用的连接（`connection`、`harness`、`title`、`polling`、`sessions`，不含你自己的），读不到时为 `null`，这样你可以告诉用户这些应用可能会把它再启动。即使别的应用已经启动了 daemon，你的 harness 也保持停止状态；`readDaemon(home)` 告诉你有没有在运行的，`start()` 会连上它而不另起一个。

## 新版本写过的作品

两个应用可能带着不同的运行时，人可能在旧运行时上打开一个被新版本类型写过的作品。这时工具会把它当作只读（[Agent 工具](tools.zh-CN.md#新版本写过的作品)）。

## 单文件可执行程序

对于既没有 Node 也没有 Electron 的应用，`open-artifacts-<platform>-<arch>`（Windows 上是 `.exe`）就是内含运行时的 Node。它的命令行和 `open-artifacts` 相同，所以你的应用随附它，运行 `open-artifacts-darwin-arm64 harness --stdio --harness my-agent` 即可（[非 JavaScript 应用](non-node.zh-CN.md)）。

第一次使用时，它把运行时解压到共享目录 `<home>/runtime/<version>/`，像更新一样按 sha512 校验，然后从那里运行。这个目录是普通的共享运行时：电脑上更新的运行时仍可能被选中启动，由这个可执行程序的 Node 运行。它启动的 daemon 和类型服务器也运行在这个可执行程序上，所以电脑上不需要 `node`。

daemon 交给 Agent 的命令（skill 文本和工具回答里的）以这个可执行程序的路径开头，而不是 `node`，路径有空格或 shell 特殊字符时加引号（在 Windows 上因为有反斜杠，总是加引号）；`open-artifacts doctor` 显示 `Node.js <version> (inside the single-file executable <path>)`。有两个限制：

- 在 PowerShell 里，带引号的程序路径必须用 `&` 调用（`& "C:\Program Files\My Agent\open-artifacts-win32-x64.exe" …`）。daemon 的文本不会加 `&`，所以在 PowerShell 里运行这类命令的 Agent 得自己加。
- 这个可执行程序只在 macOS arm64 上构建和测试过。其他平台用同一个脚本构建，但没有测试过。

它还没有发布：请在你要发布的每个平台上自己构建。

```text
npm run build
node scripts/build-skill.mjs
node scripts/build.mjs --only sea      # dist/sea/open-artifacts-<platform>-<arch>
```

构建它的 Node 就是它里面的 Node：nodejs.org 的官方构建，Node 25.5 或更高版本（用 `--node <path>` 或 `OPEN_ARTIFACTS_SEA_NODE` 指定）。不带单文件可执行程序支持构建的 Node（例如 Homebrew 的）不能用。在 macOS 上，结果是临时签名（ad hoc）的；发布前请用你自己的身份签名。
