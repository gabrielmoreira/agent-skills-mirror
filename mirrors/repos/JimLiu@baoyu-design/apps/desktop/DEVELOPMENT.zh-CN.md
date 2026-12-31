# Desktop TypeScript 开发

[English](DEVELOPMENT.md)

桌面应用单独管理依赖和锁文件，不属于根目录的 npm workspace；根目录的类型检查和单元测试不会覆盖它。
开发需要 Node.js 22.18 或更新版本。

日常开发直接在仓库根目录运行：

```bash
npm run desktop
```

`scripts/dev-desktop.mjs` 会安装缺失的工作区／Desktop 依赖和 Electron 二进制，然后每次都执行根目录构建、
skill 构建和 Desktop 构建再启动。daemon 固定使用本次源码构建的 runtime，即使已安装其他同版本或更高版本的
runtime 也不会替换它：开发配置目录的 `runtime.pin` 跟随当前源码版本，本次运行禁用 runtime 下载。

- React 组件使用 Vite + React Fast Refresh 热更新，在支持的情况下保留状态；CSS 原地更新。共享 UI 和 library
  页面源码也包含在内。Vite 只监听 `127.0.0.1`，从 5173 开始尝试可用端口。
- daemon、Shell、编辑器、类型文件及其他 runtime 输入修改后，在应用继续运行的情况下重新构建 runtime：应用停掉
  开发 daemon，复制新构建的 runtime，再把 daemon 启动起来（版本号相同的源码修改也会生效）；打开的标签页重新加载，
  有未保存内容的标签页保持原样。这类修改从不重启应用，所以你在别的应用里工作时，改代码不会把 Desktop 弹到前台。
  有标签页还有未保存内容时，新 runtime 先等着（不弹任何询问）：保存后再改一次，或输入 `r`。
- 主进程、preload、独立通知／状态页和主进程使用的 library 依赖（包括 Desktop 编译进来的 harness-kit 和 protocol
  源码）修改后不会自动生效，因为重启会把应用弹到前台：启动器会提示，在它的终端里输入 `r`（或 `rs`、`restart`）
  回车，才重新构建 Desktop 并重启 Electron，同时放入等着的 runtime。重启沿用现有的未保存内容退出确认。
- 默认持久化配置目录为 `<仓库>/.desktop-dev/`（已加入 gitignore），daemon 端口为 4890。可用
  `npm run desktop -- --home /tmp/oa-desktop --port 4891` 覆盖。拒绝使用默认 home 和端口 4800。
  同一配置目录只能由一个启动器管理。其他应用参数（如 `--open <id>`）会转发给 Electron。
  新作品放在这个配置自己的 Open Artifacts 文件夹 `<配置目录>-workspace/artifacts/`，不会放进你的 `~/OpenArtifacts`。
  你的 agent 用的是另一个 daemon（默认 home 的），所以从这里复制的接管提示到不了它们：agent 会说找不到这个作品。
  要让 agent 来做作品，请用 `--shared-home`。
- `npm run desktop -- --shared-home` 改用你自己的作品库：默认 home `~/.agents/open-artifacts`，以及各个 agent
  应用共用的 daemon（默认端口 4800），首页因此会列出它们做过的全部作品。应用直接使用正在运行的那个 daemon：
  不会用本次源码的 runtime 替换它，不会停止它，也不会写入 `runtime.pin`；没有 daemon 在运行时，按 agent 应用
  的方式，从它们登记过的 runtime 中启动一个。本次源码的 runtime 只在启动时为应用构建一次，不会登记到这个 home；
  之后的 runtime 改动什么都不重新构建，因为它们进不了共享 daemon，要试 runtime 改动请去掉 `--shared-home`。
  但 `packages/daemon/` 下的改动仍会重新构建这份 runtime 并复制进来（共享 daemon 不动），因为 Desktop 自己会运行它的命令行（Agent 插件、运行时状态）。Electron 的目录放在
  `~/.agents/open-artifacts/desktop/`。与之同时指定其他 `--home` 或使用测试模式会被拒绝。
- 构建失败时保留运行中的应用，下次保存后重试。重启沿用现有的未保存内容退出确认；取消后应用继续运行，
  保存后再输入 `r` 即可重试。关闭 Desktop 或按 Ctrl+C 会停止监听、Vite 和开发 daemon（共享 home 的 daemon 继续运行），保留配置与作品。

修改依赖、Vite 配置或启动脚本后，请重新运行命令；依赖有变化时，按需在根目录或 `apps/desktop` 运行 `npm ci`。
修改 Rust 源码仍需先运行 `node scripts/build-wasm.mjs`，生成的 WASM 会触发监听。作品编辑器与 Shell 通过
重新构建 runtime 并重新加载标签页来更新，不使用 React Fast Refresh。

手动构建和运行 Desktop 检查时，先从仓库根目录构建运行时，再安装和检查桌面应用：

```bash
npm run build
node scripts/build-skill.mjs
cd apps/desktop
npm run setup
npm run check
```

- `npm run typecheck` 检查全部 TypeScript 源码：主进程、三个沙箱 preload、React 页面、独立通知与状态页面、
  构建与打包脚本、测试辅助代码、开发版测试和打包版测试。
- `npm test` 重新构建应用，先并行运行非 Electron 单元测试，再依次运行 Electron 开发版测试。每个 Electron 测试使用独立的配置目录和端口。
- `npm run test:unit` 只并行运行快速的非 Electron 单元测试（不启动 Electron）。
- `npm run test:electron` 重新构建应用并只依次运行 Electron 开发版测试。
- `npm run check` 先运行严格类型检查，再运行 `npm test`。
- `npm run package` 构建并签名本地 macOS 应用（Windows 上生成未签名的 x64 文件夹）；打包完成后运行 `npm run test:packaged`。
- `npm run package:release` 生成 Developer ID 签名、公证的 ZIP / DMG（Windows 上生成未签名的安装程序和免安装 ZIP）；`npm run test:release` 无需 Apple 凭据即可
  检查发布验证逻辑。见[签名与 GitHub Actions 发布](RELEASING.zh-CN.md)。

Sheets 测试等网格就绪、公式栏无遮挡后，在编辑器框架内点击公式栏，确认焦点后才输入文字。
在 Windows 隐藏窗口中，Sheets、智能体协作和未保存标签页测试只在等待编辑器绘制时模拟前台焦点，输入前恢复正常焦点。
双标签页测试等待每个文档在前台显示预期文字，再保持选中第二个标签页，分别检查两页内容。
未保存标签页测试会等 Shell 和可编辑的 Docs 段落都就绪。导航测试在关闭标签页时一并断开未完成的 HTTP 连接。
每个离线场景在重开应用时沿用自己的配置目录，结束时停止守护进程并检查残留进程。
Windows 命令若报 `ERR_NO_BUFFER_SPACE`，测试会在清理前记录各 TCP 状态的连接数。CDP 超时错误会保留调用处的堆栈。

在 Windows 上可以构建和运行（`npm run desktop`，或者 `npm run build` 之后 `electron .`），`npm run typecheck` 和
`npm test` 也都能通过。Windows 看不到别的进程的环境变量，结束一个进程时也不会带走它的子进程，所以在那里测试工具
（`test/lib/env.ts`）用 PowerShell（`Win32_Process`，带命令行）列出进程，把命令行里写着测试配置目录的进程，加上这个配置
的 `daemon.json` 里记的守护进程和它下面的所有进程，算作这个测试的，用 `taskkill /T /F` 停掉那个守护进程，再等到它从
进程列表里消失（Windows 先给结束的进程设上退出码，过一会儿才放开它的文件和端口）。测试启动的进程还会把配置里的目录当作
`USERPROFILE`、`TEMP` 和 `TMP`。有些测试按 Windows 的方式来做：窗口的可用宽度取它页面的宽度（系统边框占掉了 1280 的
一部分），agent 应用靠 HOME 里的文件夹找到（那里没有 `.app`），带链接启动时参数放在 `--` 之后（Electron 在那里不接受
链接后面还跟着别的参数的启动）。Windows 做不到的会被略过，每个都写明原因：把作品安装成应用（要用 macOS 的 `plutil` 和
`xattr`，还要把包改名到一个空文件夹上）和它的菜单项、守护进程环境里的代理变量、用 `chmod` 让文件夹不可写、从未显示的
窗口里页面自己退出全屏，以及启动器的测试（`dev-runner`）：在那里第一个应用启动的守护进程会继承这个应用的 DevTools
套接字，所以输入 `r` 后重启的应用没法在同一个 `--devtools-port` 上监听。打包（`npm run package`、`package:release`）和 `npm run test:packaged` 在 Windows 上也能运行（x64），只是那里不跑把作品装成应用的打包版测试。低于 22.18 的 Node.js 运行不了 `.ts` 脚本。从 `apps/desktop/resources/runtime` 启动的守护进程会一直打开里面的文件，而 Windows 删不掉
有文件被打开的文件夹：如果它是你自己 `electron .` 启动的（应用退出后它还在运行），`npm run build` 和 `npm test` 会在删掉
那个文件夹的一部分之后报 `EPERM` 失败。先用 `open-artifacts daemon stop` 停掉它（`OPEN_ARTIFACTS_HOME` 设为它的
home）。`npm run desktop` 在复制重新构建的 runtime 之前会自己停掉它的开发守护进程。

`tsconfig.json` 包含 `vite.config.ts`，继承仓库的严格类型配置，并开启 `erasableSyntaxOnly`。Node 直接运行 `.ts` 脚本和测试，
源码导入使用 `.ts` / `.tsx`。Esbuild 将主入口生成为 `out/main.mjs`，沙箱 preload 生成为 `out/*.cjs`，
页面脚本生成为浏览器 `.js`；Electron 只加载这些构建产物。`out/`、`resources/` 和 `dist/` 均为生成目录，
不参与类型检查。

`src/contracts.ts` 统一定义 `window.desktop`、`window.artifactApp`、`window.notice` 及 IPC 请求与响应的类型。
`src/ipc.ts` 检查主进程处理器的签名并验证调用来源；`src/ipc-client.ts` 将 Electron 无类型的请求传输限制在
一个适配器内。页面的全局对象声明位于 `renderer/globals.d.ts`。`src/installed-app-types.ts` 定义安装日志、
原生操作以及通过状态字段区分的安装状态。测试中的 CDP 命令和事件使用 `devtools-protocol` 的协议映射类型。

桌面应用更新由 `src/app-update.ts`（状态与调度）、`app-update-feed.ts`（GitHub 桌面 tag 和静态 Squirrel 清单）
以及 `app-update-electron.ts`（Chromium 网络与原生更新器）实现。`desktop.updates` bridge 提供 `get()`、
`onChange()`、`do(check|download|cancel|install|checking|auto-download|notes, on?)`；修改偏好的 action 必须传布尔值。
应用设置中 `appAutoCheck` 默认 true、`appAutoDownload` 默认 false，独立于 runtime 更新。publisher 核对清单与
公证 ZIP 一致。开发版、临时签名包和测试模式都不能检查或安装；测试向状态控制器注入依赖、使用虚拟时钟，并覆盖
真实 Electron bridge 的禁用行为。重启安装复用现有的未保存内容退出确认。

`app-update-download.ts` 将远程 ZIP 流式写入私有临时缓存，按实际写入字节计进度（最多每 100ms 推送一次），
校验大小与 SHA-256，再在 127.0.0.1 上通过每次下载独立的随机凭据路径提供清单和 ZIP，供原生更新器验签、就位。
取消下载会删除半截文件；交接／退出清理会关闭连接并删除临时缓存。侧边栏按钮只在已知有新版本时出现，点击打开
`AppUpdateDialog`；关闭更新窗可让下载继续。取消操作仅在远程传输阶段提供，不中断原生就位。

更新视图里，`release` 是已知的最新版本，`staged` 是原生更新器已经就位的版本；就绪之后又发现或正在下载更新的版本时，
两者不同。适配层在把 ZIP 交给原生更新器之前调用 `handoff()`，因为 Squirrel 会先删掉之前就位的版本再校验新的：从这时起到
`update-downloaded` 为止 `staged` 为空。能不能安装看 `staged`，不看 `phase`。

扩展应用时，应在这些契约中补充具体字段和状态分支。保留 IPC 参数、磁盘文件和子进程数据的运行时校验；
`unknown` 用于这些输入边界及泛型辅助函数。不要使用 `any`、通用动态类型别名或 TypeScript 忽略注释替代业务模型。
