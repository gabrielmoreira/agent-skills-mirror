# 在当前 Agent 的侧栏交付画布

`present --dir P --host codex|claude-code|workbuddy|doubao|generic` 输出 `popost-editor-handoff.v1` 并保存 `editor-handoff.json`。图文交付必须包含画布：由 Agent 主动打开，确认加载，并在最终回复里写出 `open.url` 链接。同步成功时地址指向 Popost 网页工作台（`transport: web-http`）。使用本地画布时，命令启动或复用本机服务并返回回环地址（`transport: loopback-http`）。宿主拿到 `open.url` 后打开侧栏。宿主运行在远端时，访问回环地址需要使用该宿主的端口转发能力。

## Codex

读取 `hostAction`，调用实际可用的 `mcp__codex_app__open_in_codex`：

```json
{"target":{"type":"browser","url":"<返回的 url>"},"placement":"right"}
```

工具名若在宿主中带不同命名空间，按描述发现对应工具。随后用内嵌浏览器读取当前页，确认六类证据中适用者：当前作品文字/图片、画布、图层或文本入口、保存入口、页序、无持续加载遮罩。工具返回成功仅证明侧栏打开，不能替代画布已加载的核实。

## WorkBuddy

WorkBuddy 会在一次普通命令调用结束后切断它启动的进程对工程的访问：进程仍在监听，但页面返回 `{"ok":false,"error":"execution attempt 不存在或已关闭"}`。因此编辑器服务必须是 WorkBuddy 的后台任务（调用结束后继续运行的那种）：

1. 运行 `popost present --dir P --host workbuddy`。还没有可用服务时，它返回 `ok:false`、`code: START_SERVICE` 和 `startService.command`，不会自己启动一个随后失效的服务。
2. 用 WorkBuddy 的后台任务能力运行 `startService.command`（`popost serve --dir P --port 0 …`），等它输出 `{"ok":true,"listening":…}`。
3. 再运行同一条 `present`：它找到这个服务（`reusedService: true`）并给出 `open.url`。
4. 单独调用一次预览工具，只传 `open.url`，把画布打开在侧栏；PNG、ZIP 等文件放在另一次调用里，先交文件、最后打开画布，侧栏停在画布上。同一次调用混合网址和文件时，侧栏会停在文件卡片上。
5. 读取侧栏页面，确认画布、作品文字/图片和编辑入口已加载；看到上面的报错说明服务不是后台任务，回到第 1 步。

## Claude Code、豆包工作及其他宿主

交付前必须先搜索当前宿主的可用工具（按 browser、preview、panel、artifact、open URL 等能力描述发现），不能因工具名字与 Codex 不同就直接交付浏览器链接。发现工具后实际调用并读取页面确认加载；若工具是延迟加载的，先完成工具发现。它们共用同一套交付协议；不为每家复制编辑器，也不猜测不存在的私有 API。查找当前环境提供的“打开 URL 到预览/侧栏/内嵌浏览器”工具并传 `open.url`，优先 `open.preferredPlacement`。接入方可以只读取以下字段：

```json
{
  "schema":"popost-editor-handoff.v1",
  "url":"http://127.0.0.1:<实际端口>/editor.html",
  "transport":"loopback-http",
  "projectId":"<作品标识>",
  "open":{"kind":"web-url","url":"<同一地址>","preferredPlacement":"side-panel"},
  "requiresHostAction":true,
  "opened":false
}
```

`host` 是路由提示，不代表已检测到该产品的工具。纯 CLI 或不提供侧栏能力的宿主无法由 skill 强行增加侧栏；说明这一具体限制并给可点击链接与工程。不要把外部浏览器启动冒充内嵌，也不要为了嵌入而公开托管作品、放宽网络绑定或修改宿主安全设置。

## 云端保存（保存到 popost.ai 账号）

`present --cloud auto|off`（默认 `auto`）控制交付和云端保存。`present` 返回的 `transport` 表示打开哪种画布，`cloud` 描述云端结果。

- 已连接账号（API Key 或 `popost auth login` 的设备连接）且账号的「云端同步」开关打开时，完成的作品会自动同步到「我的资产 → 我的项目」，不管有没有打开过编辑器：`export --final` 在导出完成后同步一次，输出里的 `cloud` 是 `{state:"saved", webUrl}`、`{state:"failed", error}`、`{state:"paused", manageUrl}` 或 `{state:"conflict", webUrl, next}`；同步失败不影响导出和退出码（`export --final --cloud off` 不同步）。`conflict` 表示作品在上次同步后在网页端被修改过，网页版本被保留、这次没有上传：要不要覆盖由用户决定，不由你决定。告诉用户网页端有修改（给出 `webUrl`），问是否用这次的版本替换网页端的修改；用户选择覆盖后才运行 `next` 里的命令（`popost cloud push --dir <工程> --force`），否则两边都不动。在你打开的编辑器里继续修改，保存后 3 秒也会自动同步。
- 「云端同步」开关在 popost.ai 的「连接与 API Key」页面，按账号生效，默认打开。关闭后 Skill 什么都不同步：`present` 打开本地画布，`cloud.mode` 是 `paused`，右上角显示「云端同步已关闭」，点击打开 `cloud.manageUrl`（悬停提示「如需开启请到平台「连接与 API Key」处设置打开」）；`popost cloud push` 返回 `CLOUD_SYNC_OFF`。这是用户的选择：告诉用户一次在哪里打开，不要换别的方式上传。
- 已连接且开关打开的用户会在「我的资产 → 我的项目」看到同步后的作品。复刻作品带有本地排版参考时，`open.url` 保留本地画布以展示复刻对比，`cloud.webUrl` 仍可查看已同步资产；其他作品直接打开 `open.url`。如果侧栏出现登录页，用户用 Key 所属的账号登录后会回到这个作品。网页编辑保存在该账号的项目中。
- 没有连接账号时，打开本地画布。`cloud.mode` 是 `anonymous`。右上角「保存到云端」的悬停提示为「在popost网页端管理你的所有资产」。点击后先保存当前编辑，再发起完整的账号连接（和 `popost auth login` 同一套设备授权，同一个待确认请求）：由本机的 `popost` 服务在系统浏览器里打开 popost.ai 的授权页（`/workspace/device?code=…`，已带上设备码；和 `popost auth login` 一样，不在 Agent 侧栏里打开），按钮旁显示设备码和「复制链接」；服务打不开浏览器时显示可复制的授权链接，没有这项能力的宿主仍由编辑器自己开一个新窗口。用户登录并点允许后，连接保存到本机（`popost auth login` 用的同一个位置），账号的云端同步开关被打开，作品开始同步，按钮变为「已打开云端同步」（悬停提示「如需取消请到平台「连接与 API Key」处设置关闭」），旁边的「打开」进入云端项目。用户拒绝或设备码过期时按钮会说明，点「重试」重新发起。没有可持久保存的用户目录的宿主，或设置了 `POPOST_API_KEY` 环境变量时，按钮会说明这里不能连接账号。
- Key 校验或同步失败时，打开本地画布。`cloud.error` 提供失败原因。默认通过本地画布的「保存到云端」重新连接账号并同步。网页上有更新且本地也有新改动时，先确认要保留哪一版。只有用户明确选择覆盖网页修改时，才运行 `popost cloud push --dir P --force`。
- 默认保留右上角「保存到云端 / 同步」入口，使用 `--cloud auto`。本地 Agent、内嵌侧栏、未连接账号或云同步失败都不是关闭该入口的理由；失败时使用默认本地回退和账号连接。只有用户明确要求关闭云保存时才使用 `--cloud off`，它会隐藏云同步入口，只打开本地画布。`serve` 是显式启动本地服务的命令，默认按已连接的账号同步，没有账号时由按钮连接；`--cloud login` 让服务先不使用已有的 Key，直到用户从按钮连接了账号。

同一个 `projectId` 在同一个账号下复用云端项目。网页修改后再次打开时，已在同一账号同步过、且本地导出内容未变的作品会直接打开网页版本。网页保存会更新云端项目；本地工程和离线导出仍基于本地文件。不要在聊天里向用户索要 Key、自己拼接授权地址或转发任何凭证；设备码可以告诉用户，它只用于核对。`.popost-editor/cloud.json` 仅记录同步结果、账号标识的哈希、内容指纹及上传索引，不进入工程 ZIP。网页版 Agent 沙箱使用宿主自带的画布。从按钮连接账号需要本机能保存连接（桌面环境）；远程宿主用配置 Key 的方式打开和同步项目。

## 付费导出项（图文画布和视频 Studio）

本地画布导出面板里的付费项是 1× 以上的分辨率和 SVG / PSD / PDF；视频 Studio 导出里是 1080p 以上的分辨率（现在是 4K）。它们带一个锁的标记，由编辑器自己处理，不需要 Agent 介入：

- 账号已连接且是付费套餐：没有锁，直接选。
- 账号已连接、免费套餐：点付费项后在原位出现「该功能为付费权益」和「查看套餐」。点击后由本机的 `popost` 服务在**系统浏览器**里打开套餐页（`<站点>/<语言>/pricing`），不在 Agent 侧栏里打开，因为侧栏里用户没有登录。服务打不开浏览器时（远程主机、无桌面），原位显示可复制的链接。用户付款后回到编辑器，不用刷新：窗口重新获得焦点时，以及提示打开期间每隔几秒，编辑器会重新确认套餐，然后解锁并自动选中用户刚才点的那一项。
- 账号未连接：提示先连接账号，「连接账号」发起和右上角「保存到云端」同一套设备授权（同一个待确认请求，授权页同样由本机服务在系统浏览器里打开，原位显示设备码和可复制的链接）。用户允许后自动继续：付费套餐直接选中，免费套餐转为上面的套餐提示。
- 整个过程中导出面板保持打开，已选的页面、格式、分辨率、文件名都不变。

Agent 该怎么说、怎么做：告诉用户「点一下带锁的选项，按提示连接账号或查看套餐，页面会在你的浏览器里打开」。**不要**用侧栏、内置浏览器或浏览器自动化工具打开套餐页或授权页，不要自己拼这些地址，也不要替用户判断套餐；用户问「我付费了为什么还锁着」时，让他点一下带锁的选项或切回编辑器窗口，编辑器会重新确认。`--cloud off` 时编辑器里不能连接账号，提示会改为让用户运行 `popost auth login`。

服务接口（本机回环，写操作校验来源）：`GET /api/export-options?lang=zh|en[&fresh=1]` 返回 `{ state: "unknown"|"free"|"paid", connected, premium, verified, tier?, pricingUrl, canOpenExternal, canConnect }`（`premium`、`verified` 是旧字段，保留）；`POST /api/open-pricing {lang}` 让服务打开套餐页并返回 `{ opened, url }`，地址只由服务按已配置的站点和语言生成，请求里的任何地址都不会被打开；`POST /api/cloud/start`（Studio 是 `/api/studio/cloud/start`）带 `open: true` 时由服务打开授权页并返回 `opened`。套餐读自 `GET /me`（`plan.premiumExport`；旧服务端没有这个字段时，档位不是 `free` 即视为包含），每个凭证缓存几分钟，`fresh=1` 重新读取（最多每 2 秒一次）。

## 编辑器兼容与恢复

本地画布通过同源 HTTP `/_preview/<临时标识>.html` 加载，不依赖 Blob iframe 导航。临时预览只保存在服务内存中，限制数量和有效期；保留 CSP、来源校验和原始文稿脚本隔离。窄侧栏默认收起图层面板，工具按需覆盖展开，作品尺寸不变。

`GET /api/editor-info` 用于验证作品身份、版本和编辑能力；其中 `version` 是画布编辑器版本（当前 4.1.3，与 `packages/canvas-editor/src/version.ts` 同步，不是 Skill 版本），版本不一致的旧服务视为失效。`/_editor/` 提供的静态文件来自 `<skill>/assets/canvas/`。服务状态位于 `.popost-editor/`，ZIP 不携带进程信息或本机地址。恢复 ZIP 用 `popost unpack --file project.popost.zip --dir 新目录`，再 `popost present --dir 新目录 --host <宿主>` 获得同一交付协议。同一工程的失效旧服务不会被当成另一个作品复用。

### Local canvas tools

The installed Skill uses the same editing canvas and export panel as the web workbench. Export selected pages as PNG, JPG, SVG, PSD, HTML, or PDF, with a file name and resolution of your choice. Standard PNG, JPG and HTML export runs locally. Premium formats and higher resolutions carry a lock until the connected account is on a paid plan; clicking one connects the account or opens the plans in the system browser, as described in 「付费导出项」 above. The CLI `export --final` still uses the reviewed PNGs.

For side-by-side comparison, register the original post images as layout references in page order (`reference --role layout` or `setup.references`). If you assign a reference to a page ID, it follows that page when reordered. Images that are only product, style or concept inputs are not used as comparison pages. The local asset tab reads images from the current project.
