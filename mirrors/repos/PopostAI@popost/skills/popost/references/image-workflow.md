# Image-post production and command reference

Read this for image-post creation, replication and editing, after selecting the operation in SKILL.md. Video and save-only tasks use their own routes. Installation, service choice and spending authorization follow [onboarding.md](onboarding.md); a new production command is not a new consent request when valid authorization already covers it.

完成用户要发布的一篇图文作品，并交付可继续编辑的本地工程。先建立清楚的内容关系和视觉方向，再组织素材与排版。单图有明确焦点，多图有连贯节奏；对照实际渲染修正后交付。

把“爆款”落实为清楚的受众、可信的钩子、有用的内容、翻页理由、兑现和合适的 CTA，不承诺流量结果。准备内容前读 [社媒传播与多页计划](social-series.md)，并在构图、素材、排版和审核阶段持续消费这份计划。`<skill>` 是 SKILL.md 所在目录，`P` 是作品工程目录。

## 共同制作流程

1. **读输入。** 用户的图先看一张总览：宿主已把它们合成一张编号总览图的直接用，否则 `sheet --files` 拼一张；只有核对细节（小字、商品细节）时才单独打开某张。辨别目标参考、内容素材、身份图和风格图。记录受众、目标、平台、语言、画幅与必须保留的事实。平台设计起点见 [platform-adaptation.md](platform-adaptation.md)，语言由受众和市场决定。
2. **组织整篇内容。** 建工程并按内容建页，写 `series-plan.json`（字段形状见 `<skill>/assets/series-plan.example.json`）：封面 hook、承诺、逐页信息增量、翻页理由、最终兑现、可选 CTA 和全组视觉方向。用户要求的页数优先；不固定套“封面—卡片—CTA”。`plan` 校验并保存，详见 [social-series.md](social-series.md)。计划定好后，用一份 spec、一次 `popost setup` 建好工程（页、参考图、字体、计划、素材任务的 prepare 与报价，见“工程命令”），不要逐条跑 `init`、`page add`、`reference`、`font install`、`plan`、`image prepare`、`image quote`。
3. **确定参考。** For original work, recommend one internal composition reference when useful, list its fee and obtain authorization before generation. It can be skipped when the user declines generation, existing material is sufficient, or the task is a local edit; set concept.enabled=false with a reason. 多页也只调用模型一次、输出一张图片、`count=1`：这张联系表包含全部页面的构图、主视觉和文案层级。先用 `series prompt` 生成整组提示词（按页面比例和页数选栅格，如三页 9:16 排一行三格），再走 `image prepare --purpose composition`：画幅和参考图（工程里登记的 layout、identity 参考）自动带出，不用手写。不能为封面和内页分别追加概念图。复刻直接使用目标图，不新生成概念图。
4. **读图后统一设计。** 在 `design.md` 写全组规则与各页差异：最终文案、信息层级、图像关系、字体、色彩角色、网格、留白和层序。概念图只是观察依据，文案事实以用户资料和计划为准。读 [design-system.md](design-system.md)。
5. **确定素材架构。** 连续场景、独立图槽、原生图形排版、透明主体、拼贴，按构图选；不默认整张背景，也不为可编辑而拆坏共同光线或物理接触。多素材先写 `asset-plan.json`，读 [asset-architecture.md](asset-architecture.md)。
6. **制作并导入素材。** 需要摄影、插画、材质时使用真实模型能力；文字、表格、图表与简单结构由 HTML/CSS/可控矢量承担。生成前读 [imagery.md](imagery.md) 与 [providers.md](providers.md)。正式素材的生成不计入“一次内部构图参考”额度，仍需相应费用授权。互不依赖的素材全部 prepare 后一起报价、一起运行（`image quote --all`、`image run --all-quoted --confirm`，同时生成），不要逐个来；`setup` 已经替你 prepare 并报价。计划与费用已有有效授权后用 `image run ... --no-wait` 发出（几张图一起：`--quote-id q1,q2` 或 `--all-quoted`），它立即返回（退出码 4，`pending`，已扣费），随即去写页面 HTML：图在生成，页面同时在写；第一次 `render` 之前再运行同一条 `image run`（不带 `--no-wait` 时等图到）或 `image status --id ID`（看一眼）取图，不会重复发送或扣费。只有手上就这一张图要等、没有别的事可做时，才不带 `--no-wait` 直接等。图的扩展名要等图到了才知道（不透明图是 `.jpg`，带透明通道的是 `.png`，其他 provider 可能不同）：等任务结束后 `ls assets/` 核对文件名，把猜错扩展名的页面改对，再做第一次 `render`。用户给的商品照带着不合设计的背景时，先读 [imagery.md](imagery.md) 的商品照规则，不要用 CSS 去遮背景。
7. **完成活字 HTML。** 每页的 HTML 一次写完整，不先写骨架再逐块补。每页一个 `.post`/`.page`，固定画幅；每个独立可移动语义单元有唯一 `data-layer-id`，文字叶子用 `data-slot`。坐标以页面 HTML 为权威，工程 JSON 不复制运行时布局。图片与字体用工程内相对路径；已装字体由每页 `<head>` 里的 `<link rel="stylesheet" href="../css/<角色>.css">` 引入，这些 link 由 CLI 维护（`setup`、`font install`、`render` 都会补上，输出里的 `fontLinks.linked` / `fontLinksRestored` 列出补了哪几页）：不要自己写或改字体 `<link>`，整页重写后漏了也会在下一次 `render` 或 `font install` 时补回。字体规则见 [fonts.md](fonts.md)。改页面时整页重写（用写文件工具，保留 `<head>`），不要对压成一行的 HTML 连环 `sed -i`，一处 `sed` 写错就破坏整页；想知道页面哪里错了，运行 `popost page check --dir P`（或直接看 `render` 输出里的 `problems`），不要用 `sed -n`、`tail`、`od`、`cat -A` 去一段段读文件，每一次读都是一整轮模型调用；要读多个文件，合成一条命令。公共字库与两端编辑器菜单都由 `<skill>/assets/fonts/palette.json` 驱动，必须从库中选用并安装实际字体；按内容检查字形覆盖。
8. **看图和检查。** `render` 之后用 `sheet --dir P --compare` 一张图看完整篇：每页一格并标页 id，多页即整组缩略图，复刻时参考排在上一行、成品在下一行。只有要核对细节（小字、商品还原、手机阅读尺度）时，才单独打开某一页 PNG。打开的每张图都会留在对话里，让之后的每一步更慢，所以先看总览，再按需看单页。按 [quality-review.md](quality-review.md) 修正并记录逐页与整组审核。技术检查证明工程可运行，实际看图判断信息、审美与还原效果。
9. **交付编辑器。** 运行 `present --dir P --host <当前宿主>`，实际调用宿主工具把返回的 `open.url` 打开在聊天旁的侧栏。Codex 使用返回的 `open_in_codex` 操作，其他 Agent 见 [宿主侧栏与交付协议](host-editor.md)。已连接账号且账号的云端同步开关打开时，上一步的 `export --final` 已经把作品同步到「我的资产 → 我的项目」（输出里的 `cloud.state` 是 `saved`，`cloud.webUrl` 是云端项目；`failed` 时照常交付本地成果并转述原因；`paused` 表示用户在 popost.ai「连接与 API Key」关掉了云端同步，告诉用户一次可以到 `cloud.manageUrl` 打开，不要另想办法上传）。`transport=web-http` 时，作品已同步到所连接账号的「我的资产 → 我的项目」，直接打开网页版画布。遇到登录页时，请用户使用所连接的 Popost 账号登录，登录后继续进入作品。`transport=loopback-http` 时，打开本地画布：`cloud.mode=anonymous` 时告诉用户可以用右上角的「保存到云端」连接账号，连接后作品自动同步，按钮显示「已打开云端同步」；`cloud.mode=paused` 时右上角显示「云端同步已关闭」，不同步。有 `cloud.error` 时说明为什么打开了本地画布；遇到网页版本冲突，保留各自的改动，等待用户选择。不要在聊天里索要 Key。确认作品、文字/图片和编辑入口已加载，再告诉用户画布已打开，并交付 PNG 与完整工程。画布是图文交付的一部分，不是可选项：由你主动在侧栏打开（不要让用户自己去找），最终回复里必须写出画布的可点击链接（`open.url`），和 PNG、工程 ZIP 一起交付；页面显示报错或 JSON（如 `{"ok":false,…}`）不算画布已打开，先按 [host-editor.md](host-editor.md) 排查再交付。编辑器升级或集成变更时验证编辑、保存、重开、下载与 ZIP 恢复。内部参考、提示、审核资料留在制作工程，不额外交付 Replay、图层展开展示或 PPTX。

## 保持效果的提速方式

- 先读本次模式所需参考；内容研究与本地输入检查可并行，依赖结果的设计/修改顺序执行。不要为了“提速”跳过真实读参考、看图或内容核实。
- 一次写好内容计划和 `design.md`，用 `design --note` 记实际观察也可；完整自写的设计文档不要求特定列表符号。关闭概念图时允许 `imageCount=0`，并写原因；复刻直接复用目标图。
- 多页用 `render --page all`：变化页共用一个浏览器，输出的 `rendered` 是这次渲染的页，`unchanged` 是沿用回执的页。只要渲染其中几页就写列表 `--page p1,p3,p5`（同样一个浏览器）；不要用 shell 循环逐页 `render --page pN`，那是每页一次浏览器启动。未变化页按 HTML、尺寸、CSS、字体、图片和 PNG 哈希复用；任何依赖变化都会失效。`--force` 仅在明确需要刷新渲染时使用，刷新后重新看图。
- 审核后把每页的修改收齐，一页只重写或编辑一次，再用一次 `render --page all` 渲染全部改过的页、一次 `sheet` 复看；改一处渲染一次，每次都多一轮模型调用。互不依赖的命令（几个 `image` 任务、几次渲染）并成一条命令或一个批次，不要一个个来。
- 审核后直接 `export --page all --final` 与 `package`；最终导出复用已审核的原始 PNG 字节，不为打包再次截图。不要重复 build/render/review，除非内容、素材或布局发生变化或检查失败。
- 用 `present` 一次完成服务启动、可达性校验和宿主交付信息，不轮询猜端口。`present` 返回 `code: START_SERVICE`（WorkBuddy）时，按 `next` 把 `startService.command` 作为宿主后台任务启动，再运行同一条 `present`。侧栏加载失败先检查 `/api/editor-info` 与明确报错，不反复重开空白页。

## 一张内部参考的具体边界

- 单图是一幅概念；多图是一张按页序排列的全组联系表。使用模型可用的大尺寸，保留每页完整边界、页号、主文案和层级。页数多时参考负责方向，精确正文仍从计划排入 HTML。
- 唯一 composition job 保存在 `production/jobs/composition.json`。未 quote 前可重新 `image prepare` 覆盖；quote 或运行之后不覆盖，已有结果直接复用；局部修改、页面扩展或检查失败不自动新增概念生成。只有用户明确要求重新探索方向并覆盖额外费用时才另建新方向工程。
- 内部参考可含文字，保存到 `reference/`，不裁成正式背景、不将其像素放进成品。标题和正文重新排为 HTML；真实照片里的包装印字属于照片内容。
- 用户关闭参考、只改小处，或无模型而本地素材与排版足够完成任务时，可在计划 `concept.enabled=false` 并写具体原因。关键摄影/插画缺失时说明能力缺口，不用无关几何或空图槽冒充。

## Image services and scene Skills

Apply the shared account/service/fee policy in [onboarding.md](onboarding.md). Image generation recommends the official channel unless the user has chosen a custom service or host tool. Select a supported model from private configuration or the live platform catalogue; do not hard-code a model name. See [providers.md](providers.md) for real image execution, quotes, receipts and recovery. For a selected image service use `settings --channel custom`; for an available Agent image tool use `--channel host`, actually invoke it and import its real output through `image complete`. Neither an arbitrary key nor an imported image proves remote capability.

场景 skill 定义内容组织、版式、字体、配色和素材机制。读取后形成当前工程的设计约束；用户明确指定的场景不能静默替换。参考与场景可各司其职，确有冲突才询问。详见 [scene-templates.md](scene-templates.md)。

## 工程命令

命令只有一种写法：`popost <command> …`（`P` 是工程目录）。`popost` 不在 PATH 时，把前缀换成 `node <skill>/dist/cli.js`；仓库检出里 `dist/` 是构建产物、不提交，先在仓库根目录执行 `npm ci && npm run build:skill`。

First run `popost --version`. Reuse an installed package; for a supplied test/archive distribution, use its pinned companion CLI and installation instructions. A docs-only Skill needs the matching executable: explain it, then install the selected available release (public npm distribution: `npm install -g popost`). Never silently replace a supplied test build with `@latest`. The repository uses `npm ci && npm run build:skill`. For missing or revoked access, use browser login on the selected site. `auth status` is local only. `account` verifies access without spending credits. Developer keys can be configured in host secret settings.

```text
popost setup --dir P --spec setup.json   # 一次建好工程：init、页、settings、参考图、字体、计划、素材任务的 prepare 与 quote；字段见下，--help 有完整说明
popost image info --file a.png b.jpg   # 图片格式、像素尺寸、是否带透明通道、字节数；不要用 identify、file、python、node -e 去探测
popost image edit --file F --out G [--crop x,y,w,h|百分比] [--rotate 90] [--flip h|v] [--width N] [--height N] [--fit cover|contain] [--scale 3] [--grid]   # 对已有图片裁切、放大看细节、改尺寸、旋转、转格式（含 SVG→PNG），出新文件、不改原图；只在页面里露出一部分时用 HTML 视窗裁切。定裁切框先用 --grid 看原图坐标线再裁原图，不目测、不在放大图上二次裁。用途见 references/imagery.md
popost init --dir P --brief "要求" --mode original|strict --width 1080 --height 1440
popost page add --dir P --id p2 --width 1080 --height 1440
popost page check --dir P [--page all|p1,p3]   # 不开浏览器，一次列出页面 HTML 的问题和修法：<style> 没闭合、丢了 `<` 的标签文字、字体 link 缺失、引用了不存在的文件、data-layer-id 重复；`render` 也会先跑这一步
popost settings --dir P --channel official|host|custom --model MODEL --platform xiaohongshu|douyin|tiktok|instagram|x --language zh-CN
popost plan --dir P --file plan.json
popost series prompt --dir P
popost reference --dir P --file a.png b.png --role layout|style|identity|content
popost design --dir P --note "实际观察"
popost image prepare --dir P --purpose composition --prompt-file P/reference/composition-prompt.md [--aspect W:H] [--ref layout|identity|style|content|all|文件]   # --ref 可重复
popost image prepare --dir P --purpose material --id hero --prompt-file F --aspect 9:16
popost image status --dir P [--id ID]   # 任务正在生成时看一眼：生成好了就落图（退出码 0），还在生成是退出码 4
popost image quote --dir P [--id a,b,c | --all] [--config PRIVATE_CONFIG]
popost image run --dir P --quote-id Q --confirm [--no-wait] [--idempotency-key 原键] [--config PRIVATE_CONFIG]   # 任何任务通用：quote id 对应哪个任务就运行哪个，不用 --id；--no-wait 发出即返回（退出码 4，pending）
popost image run --dir P --quote-id Q1,Q2,Q3 --confirm [--no-wait] [--concurrency 4]   # 或 --all-quoted：同时生成，逐任务出结果，任一失败则退出码非 0；再运行一次取回正在生成的图
popost image complete --dir P [--id ID] --file RESULT --tool ACTUAL_TOOL --note "真实读图观察"
popost account   # Verify the account and read balance/purchase page; never charges
popost pricing [--config PRIVATE_CONFIG]   # Read the dynamic link tariff and balance; never creates a task
popost link quote [--config PRIVATE_CONFIG]   # Same read-only tariff query; image fees are separate
popost inspiration quote [--config PRIVATE_CONFIG]   # Read the live link import tariff and balance; no charge
popost inspiration add URL --confirm --max-credits N [--note "备注"] [--timeout 900] [--dry-run]   # Parse and save a supported post directly to this account's My Inspirations
popost inspiration status TASK_ID [--timeout 900]   # Resume an existing save task; no new charge
popost inspiration import --file bundle.json [--note "收藏理由"] [--dry-run]
popost link parse URL --confirm --max-credits N [--note "备注"] [--out DIR] [--timeout 900] [--no-download] [--no-video] [--dry-run]   # popost.ai 解析帖子链接（用平台积分）；图片和 postbundle.json 存到 inputs/link-<任务 id 前 8 位>/
popost link status TASK_ID [--out DIR] [--no-download]   # parse 超时或被打断后继续等待并下载；不新建任务、不扣积分
popost template search --query "关键词" [--platform tiktok] [--category shoes] [--limit 5]   # 检索随 Skill 附带的 Skill 模板；只列候选，不选定
popost template-profile --dir P --file scene-profile.json
popost font list
popost font install --dir P --roles latin-inter,editorial-serif   # 英文文案
popost font install --dir P --roles cjk-sans,cjk-serif   # 含中文的文案
# cjk-* 角色只用于含中文的文案；英文文案装它们，导出时每页都会带一份很大的中文 CSS
# --roles 只收 palette.json（<skill>/assets/fonts/）里的角色 ID，`popost font list` 列出全部，没有 latin-sans、en-sans 这类泛称。中文：cjk-sans, cjk-serif, cjk-calligraphy, cjk-display, cjk-sans-tc, cjk-serif-tc, cjk-wenkai, cjk-wenkai-tc, cjk-rounded, cjk-title, cjk-brush, cjk-cursive
# 英文：editorial-serif, luxury-serif, clean-sans, geometric-sans, condensed-sans, experimental-display, latin-inter, latin-inter-tight, latin-roboto, latin-open-sans, latin-montserrat, latin-lexend, latin-manrope, latin-dm-sans, latin-poppins, latin-be-vietnam-pro, latin-oswald, latin-anton, latin-bebas-neue, latin-playfair-display, latin-lora, latin-libre-baskerville, latin-cormorant-garamond, latin-source-serif-4, latin-jetbrains-mono, latin-ibm-plex-mono, latin-caveat, latin-pacifico, latin-dancing-script
popost render --dir P --page all   # 或 --page p1,p3（一个浏览器渲染列表里的页）；只重渲变化的页，输出 rendered / unchanged；先补回漏掉的字体 link（fontLinksRestored），并报告页面问题（problems）
popost sheet --dir P [--page p1,p3] [--compare] [--out sheet.jpg]
popost sheet --files a.png b.png [--labels "x,y"] --out sheet.jpg   # 超过 40 张时一次分成几张：sheet.jpg、sheet-2.jpg …（输出 sheets）
popost review --dir P --page p1 --note "实际检查与改进结果"
popost review --dir P --page series --note "钩子、递进、兑现、CTA 与整组视觉检查"
popost build --dir P
popost export --dir P --page all --final
popost package --dir P
popost unpack --file project.popost.zip --dir NEW_DIRECTORY
popost serve --dir P [--port 8765]
popost present --dir P --host codex|claude-code|workbuddy|doubao|generic|web   # 省略 --host 即 auto
popost cloud push --dir P [--force]   # 需要已连接账号：把工程同步到用户的 popost.ai 账号并输出 webUrl；网页端改过时需确认后 --force 覆盖；账号关了云端同步时返回 CLOUD_SYNC_OFF（export --final 会自动同步，通常不需要手动运行）
```

`setup` 的 spec 是一份 JSON（路径相对 spec 文件；新工程目录不要放 spec）：

```json
{ "brief": "要求", "mode": "original", "width": 1080, "height": 1920, "pages": 3,
  "settings": { "platform": "tiktok", "language": "en" },
  "references": [{ "file": "inputs/ref-1.jpg", "role": "layout", "page": "p1" }, { "file": "inputs/product.jpg", "role": "identity" }],
  "fonts": ["latin-inter-tight"], "plan": "series-plan.json",
  "images": [{ "id": "scene-bed", "promptFile": "prompts/scene-bed.md", "aspect": "9:16", "ref": "identity" }] }
```

整份 spec 先校验，所有问题一次报出且不改动任何东西；通过后按 init、settings、页、参考图、字体、计划、素材任务、报价的顺序执行，遇错即停并说明停在哪一步。改好后原样再跑一遍，已完成的步骤会跳过（已 quote 的任务不会被替换）。`setup` 只报价、不生成、不扣费；输出的 `quotes`、`totalCredits` 和 `next` 说明下一步：先核对计划和费用是否在已有授权内，未覆盖时取得授权，再 `image run --all-quoted --confirm`。composition 任务的提示词来自 `series prompt`，所以它在 `setup` 之后照旧 `series prompt` + `image prepare --purpose composition`，或写进 `images`（`purpose` 为 `composition`，不写 `id`）后原样再跑一遍 `setup`；composition 任务只有原创工程有，复刻（strict）工程直接用登记的参考图，spec 里不写它。

`image status/quote/complete` 不带 `--id` 时只指 composition 任务（仅原创工程有）；素材任务（复刻工程只有素材任务）要写 `--id 任务名`，quote 可写 `--id a,b,c` 或 `--all`。`image run --quote-id` 由 quote 找到它的任务，composition 和素材任务都不用 `--id`。`init` 只是未完成骨架。`series prompt` 只写提示词，不生成（`--aspect W:H` 按模型支持的画幅重排栅格）；`image prepare` 只建任务，从未 quote 的任务可重新 prepare 覆盖。`image run` 提交后结果不确定（ambiguous，常见于等待超时）时不自动重提：先核查，确需重试就重新 `image quote`，再 `image run` 新 quote——会沿用原幂等键，平台不重复扣费（`--idempotency-key` 只能是那把原键）。图已生成但没落到工程（错误写着「已生成…已计费…结果落地失败」，常见于下载超时）不是生成失败：不要重新 prepare/quote/run，那会再扣一次费；隔一会儿用 `popost provider cli download --task-id <错误里的 taskId> --out-dir P/assets/<目录> --task-dir P/production/tasks --quote-dir P/production/quotes` 取回。仍取不回就先做不依赖这张图的部分，最后如实告诉用户哪张图没取到。`sheet` 把渲染好的页（`--compare` 时上一行是 `reference --role layout` 登记的参考，标 `ref 1`…）或任意图片拼成一张 JPEG，宽不超过 2048；页缺渲染或渲染过期会提示先 `render`。`render/export` 默认允许预览，`export --final` 要求 `readyToDeliver=true`。`present` 省略 `--host` 时按 `auto`：宿主自带编辑器就交给它，否则按 Key 配置和同步结果交付网页或本地画布（环境里有 `CODEX_THREAD_ID` 按 codex，其余按 generic）；`web` 只用于 popost.ai 网页工作台这类自己显示工程的宿主，别处会报错。编辑器中的图片下载是当前编辑版本，人工修改后旧视觉审核会失效。新接口与旧 v2 工程兼容；清单说明见 [project-manifest.md](project-manifest.md)。
