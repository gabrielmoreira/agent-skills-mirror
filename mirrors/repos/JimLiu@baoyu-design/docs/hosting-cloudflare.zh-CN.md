# Cloudflare 上的站点

[English](hosting-cloudflare.md)

**做完以后**，你会有一个运行在 Cloudflare 上的 Open Artifacts 站点：应用在
`https://open-artifacts.<your-subdomain>.workers.dev`，每个作品在 `https://art-….example.com`，不需要自己维护服务器。
你的 Agent 发布到这里；别人登录后打开分享给自己的作品。想用 GitHub Actions 而不是在自己的电脑上部署，见
[用 GitHub Actions 部署](#用-github-actions-部署)。

**开始之前**你需要：

- 一个 Cloudflare 账号，并且有权限在上面添加 Workers、D1 和 DNS 记录；
- **一个没有别的用途的 zone（托管在 Cloudflare 上的域名）**，给作品用，比如 `example.com`。它下面的每个主机名都会
  交给这个 Worker；
- 你的电脑上装好 Node 22.18 或更高版本和 git，用来构建和部署；
- 如果选 Workers Paid，需要一个付款方式（见[费用](#费用)）。

它是什么：一个 Worker。目录库（账号、会话、分享、Link）放在一个 D1 数据库里；每个作品住在自己的 Durable Object 里（一个
自带 SQLite 存储的小服务器）；另有一个 Durable Object，也就是站点中枢（site hub），负责实时事件。静态文件（各个编辑器、
Shell）是 Worker 的 assets。

> **如果你是替人操作的 Agent**
>
> - 这些要问，不要猜：用哪个 Cloudflare 账号（一次登录可能能访问好几个）；哪个 zone 给作品用、上面有没有别的东西；应用留在
>   `workers.dev` 上，还是放到同一个 zone 上（[只有一个域名](#只有一个域名)：更弱，由这个人决定）；Worker 和数据库的名字；谁可以注册；作品能不能设为公开；仪表盘的数据能不能发布；用 Workers Free 还是 Paid。
> - 只有人能做：运行 `wrangler login`（要在浏览器里登录）；如果你的令牌不能写 DNS，添加通配 DNS 记录；用 owner key 打开
>   登录页；批准电脑；选择付费套餐。
> - 不要打印密钥。把 `OA_SIGNING_KEYS` 和 `OA_OWNER_KEY` 生成到权限 600 的文件里，再用管道交给 `wrangler secret put`；
>   告诉人 owner key 文件的路径。
> - 运行 `d1 create`、`deploy`、`delete` 或任何收费的操作之前先问。不要部署 `wrangler.rooms.jsonc`（那是一个谁都能进的
>   测试 Worker）。
> - 每一步确认后再做下一步。同一步失败两次就停下来报告。

**写指南时运行了什么。** 在本地运行过：构建、`wrangler deploy --dry-run`、`wrangler dev` 下的 Worker（健康检查、登录、
管理 API、缺少密钥时的报错），以及文中引用的所有配置消息。在 Cloudflare 上：**2026-11-22 用一个真实账号**按这些步骤做过
（一个 zone，应用在 `workers.dev` 上），下文标“2026-11-22 看到”的事实来自那次部署。和 Cloudflare 交互的命令没有为写这篇
指南再运行一次，所以没有引用它们的确切输出；其中的名字都是占位符（`<your-subdomain>`、`example.com`、`<account-id>`、
`<database-id>`）。在那次部署上和别的地方都没有试过的：`wrangler rollback`、`d1 export`、升级（在站点上部署更新的
版本）、Cloudflare Access、Workers Free、费用、删除，以及应用用 Custom Domain 的单 zone 布局（[只有一个域名](#只有一个域名)，
只在 `wrangler dev` 下运行过）。

## 用 GitHub Actions 部署

这个项目把下面的步骤自动化了：
[open-artifacts-cloudflare-deploy](https://github.com/openartifactsai/open-artifacts-cloudflare-deploy)，一个模板仓库，
它的 workflow 调用 [deploy kit](https://github.com/openartifactsai/open-artifacts-deploy-kit)。你的仓库里放一个
`deployment.yaml`（版本 tag、域名、设置）；它的 Deploy workflow 构建这个版本，并用 Pulumi 创建同样的布局：D1 数据库、
Worker、通配 DNS 记录和路由、cron 触发器。

1. 创建一个 [Pulumi Cloud](https://app.pulumi.com/signup) 账号，用来保存部署状态，免费套餐就够了。
2. 在模板仓库上点 **Use this template**，创建你的仓库。可以选私有（private）仓库。
3. 在 `deployment.yaml` 里把 `domains.content` 设成你那个没有别的用途的 zone。应用默认留在 `workers.dev`；也可以把
   `domains.app` 设成同一账号另一个 zone 上的主机名，它会成为一个 Custom Domain。
4. 添加仓库的 Variables（Cloudflare 账号 ID、Pulumi stack 名）和 Secrets（一个 Cloudflare API 令牌、一个 Pulumi
   Cloud 令牌、`OA_SIGNING_KEYS`、`OA_OWNER_KEY`，以及可选的 `OA_AUTH`）。
5. 运行 *Actions > Deploy*，勾选 **initialize_stack**。

细节和令牌需要的权限见模板的 README。和手工步骤的区别：

- 改动之前，计划检查会拒绝一切删除或替换；数据库和 Worker 受保护。每次部署后跑一次冒烟测试。
- 它只创建：apex 下面已经有记录的 zone、同名的 Worker 或数据库都会被拒绝，所以它不会接管按本指南手工部署的站点。
- 不支持[只有一个域名](#只有一个域名)。

## 布局

| | 地址 | 怎么到达 |
| --- | --- | --- |
| 应用源 | `https://open-artifacts.<your-subdomain>.workers.dev` | Worker 自己的 `workers.dev` 地址。 |
| 内容源 | `https://{id}.example.com` | 一条把 `*.example.com/*` 交给 Worker 的通配**路由**，加一条开启代理的通配 DNS 记录。 |

为什么这样布局：两个源必须属于不同的可注册域名（[hosting.zh-CN.md](hosting.zh-CN.md#两个源)），而大多数人只有一个域名。
`workers.dev` 和 `example.com` 是不同的站点，所以一个 zone 就够了。Cloudflare 免费的 Universal SSL 覆盖一级名字，比如
`art-….example.com`；`{id}.content.example.com` 这种更深的名字需要付费证书。

如果你有第二个 zone，应用也可以改用那里的自定义域名（`artifacts.example.net`），同时设 `"workers_dev": false`。这种方式
在这里和 2026-11-22 都没有运行过。只有这一个 zone、又不想用 `workers.dev` 的话，见[只有一个域名](#只有一个域名)。

## 步骤

### 1. 构建

在代码仓库的根目录：

```bash
git clone https://github.com/openartifactsai/open-artifacts.git && cd open-artifacts
```

```bash
npm ci && npm run build
```

```bash
cd deploy/cloudflare && npm ci && npm run build
```

**预期**（最后几行；在这里运行过）：

```
build: dist/site/worker.js 4.2 MB from 458 files; built-ins left to workerd: ./sheets.wasm node:buffer …
build: dist/rooms/worker.js 3.4 MB from 386 files; …
build: host plugins from plugins.mjs
build: sheets.wasm 7.8 MB; 8 types (data, design, design-system, docs, motion, sheets, slides, whiteboard); version 0.16.1
```

`deploy/cloudflare` 有自己的 `package.json`（wrangler 4.166.0、esbuild），不属于根目录的安装。

**检查：**

```bash
./node_modules/.bin/wrangler --version
```

输出 `4.166.0`。

**失败时：** 必须先运行根目录的 `npm run build`（Worker 里带着各个编辑器和 Shell）。

### 2. 登录 Cloudflare，选定账号

```bash
./node_modules/.bin/wrangler login
```

由人在浏览器里批准。然后：

```bash
./node_modules/.bin/wrangler whoami
```

**预期：** 邮箱，以及这次登录能访问的账号列表和它们的 id。

如果有不止一个账号，wrangler 在脚本里没法自己选（它会停下来问，或者直接失败）。问人用哪个，然后：

```bash
export CLOUDFLARE_ACCOUNT_ID=<account-id>
```

在这个终端里后面的命令都保持这个设置。2026-11-22 看到：那次登录有两个账号，需要设 `CLOUDFLARE_ACCOUNT_ID`。

**没有浏览器时**（CI，或者 agent 在一台没人能批准 `wrangler login` 的机器上）：wrangler 改用账号 API 令牌，从
`CLOUDFLARE_API_TOKEN` 读取，同时要设 `CLOUDFLARE_ACCOUNT_ID`。令牌由人在控制台创建（**Account API tokens > Create
Token**，从 **Edit Cloudflare Workers** 模板开始），存在权限 600 的文件或 CI 的密钥存储里，绝不放进仓库。按 Cloudflare
的 “Authorization” 文档（2026-11-22 读过）：第一次创建 Worker 需要 Workers 的 **Admin** 角色（之后的部署对这个 Worker
有 **Editor** 就够）；路由和 Custom Domain 需要这个 zone 上的 *Zone > Workers Routes > Write*；`d1 create`、`d1 list`
和 `d1 export` 需要账号上的 D1 权限（Workers 角色不包括 D1）；第 8 步的通配记录需要这个 zone 的 DNS 写权限。
**没有运行过：** 本指南只用 `wrangler login` 走过，到底哪一组权限刚好够用没有验证。

### 3. 创建 D1 数据库

先问：这会在账号上创建资源。

```bash
./node_modules/.bin/wrangler d1 create open-artifacts
```

**预期：** 一条成功消息，和一段带新 `database_id` 的配置片段。2026-11-22 看到：片段里的绑定名是 `open_artifacts`。
**Worker 要的绑定名是 `DB`。** 只把 `database_id` 抄到下一步，不要粘贴整段片段。

名字也要对上：第 4 步里的 `database_name` 必须是这里创建时用的名字（`open-artifacts`），本指南后面的 `d1` 命令（`d1 export`、
`d1 delete`）也用这个名字指代数据库。如果你换了名字，三处都要改。

**检查：**

```bash
./node_modules/.bin/wrangler d1 list
```

列出 `open-artifacts`。

在这里没有运行（需要账号）。

### 4. 写你自己的配置文件

要允许[可信内部门户](hosting.zh-CN.md#在门户中嵌入作品)嵌入作品，在 `vars` 中加入 `"OA_FRAME_ANCESTORS": "https://portal.example.com"`。
省略此项时禁止嵌入。需要登录时，给应用选一个与门户同站的域名。`workers.dev` 上的应用与 `example.com` 上的门户跨站。

你的账号 id、数据库 id 和域名不应该放进仓库里的 `wrangler.jsonc`。把它复制成 `wrangler.local.jsonc`（这个名字在
`deploy/cloudflare/.gitignore` 里，git 永远看不到它）：

```bash
cp wrangler.jsonc wrangler.local.jsonc
```

然后在 `wrangler.local.jsonc` 里改下面这些部分，其余保持不变：

```jsonc
{
  "name": "open-artifacts",
  "account_id": "<account-id>",
  // ... main、compatibility_date、flags、assets、durable_objects、migrations、triggers：不变 ...
  "d1_databases": [{ "binding": "DB", "database_name": "open-artifacts", "database_id": "<database-id>" }],
  "workers_dev": true,
  "routes": [{ "pattern": "*.example.com/*", "zone_name": "example.com" }],
  "vars": {
    "OA_APP_ORIGIN": "https://open-artifacts.<your-subdomain>.workers.dev",
    "OA_CONTENT_ORIGIN": "https://{id}.example.com"
  }
}
```

你现在可能还不知道 `<your-subdomain>`：第一次部署后才会显示（第 6 步）。先留着占位符。

其他设置（`OA_SIGNUP`、`OA_OWNERS`、`OA_ACCOUNT_LINKING`、`OA_PUBLIC_ACCESS`、`OA_GUESTS`、`OA_SHARE_PEOPLE`、`OA_LINK_MAX_ROLE`、`OA_TRASH_DAYS`……）放在 `vars` 里，含义和
Node 版相同（[hosting-server.zh-CN.md](hosting-server.zh-CN.md#先决定)）。`OA_AUTH` 里有客户端密钥：把它设成 secret
（第 7 步），不要放在 `vars` 里。`OA_AUTH=[]`（只通过插件登录）不需要 `OA_OWNER_KEY`，但 `OA_PLUGINS` 里要有一个提供
`auth.signIn` 或 `auth.authenticate` 的插件：没有的话，每个请求都回答 `Open Artifacts is not configured: OA_AUTH: …`
（[hosting.zh-CN.md](hosting.zh-CN.md#角色和分享)）。Cloudflare 上不接受 `OA_ALLOW_HTTP`。

**检查：**

```bash
./node_modules/.bin/wrangler deploy --dry-run -c wrangler.local.jsonc --outdir "$(mktemp -d)"
```

**预期**（在这里用仓库里的文件运行过，即同一条命令写 `-c wrangler.jsonc`；你的会显示你自己的数据库和源）：

```
Attaching additional modules:
│ sheets.wasm      │ compiled-wasm │ 7995.03 KiB │
✨ Read 291 files from the assets directory …/deploy/cloudflare/dist/assets
Total Upload: 12321.77 KiB / gzip: 3886.45 KiB
Your Worker has access to the following bindings:
env.ROOMS (ArtifactObject)                                        Durable Object
env.HUB (SiteHubObject)                                           Durable Object
env.DB (open-artifacts)                                            D1 Database
env.ASSETS                                                        Assets
env.OA_APP_ORIGIN ("http://localhost:8787")                       Environment Variable
env.OA_CONTENT_ORIGIN ("http://{id}.content.localhost:8787")      Environment Variable

--dry-run: exiting now.
```

只有一个附加模块（`sheets.wasm`），绑定名是 `env.DB`。什么都不会上传。

**失败时：** JSON 错误会指出是哪一行；看到 `env.open_artifacts` 而不是 `env.DB`，说明粘贴了第 3 步的片段。

### 5. 确认 zone 没有别的用途

路由 `*.example.com/*` 会把这个 zone 下的**每个**主机名都交给 Worker。问人这个 zone 上有没有别的服务。有的话，给作品的
名字加一个后缀（[zone 上还有别的服务](#zone-上还有别的服务)），或者换一个 zone，或者在控制台（**Workers Routes**）里给
那个主机名加一条不指定 Worker 的路由；越具体的路由优先。2026-11-22 看到：那个 zone 没有别的用途。

### 6. 第一次部署

先问。

```bash
./node_modules/.bin/wrangler deploy -c wrangler.local.jsonc
```

**预期：** 上传（大约 12 MiB，和 dry run 说的一样；2026-11-22 看到启动耗时 43 ms）、绑定列表、路由 `*.example.com/*`，以及 Worker 的地址
`https://open-artifacts.<your-subdomain>.workers.dev`。Durable Object 的类由这次部署里的 `v1` 迁移创建。记下这个地址。

为什么要部署两次：`workers.dev` 地址要第一次部署后才知道，而 secret（下一步）只能在 Worker 存在之后设置（两点都是
2026-11-22 看到的）。secret 设好（第 7 步）之前，Worker 对每个请求（包括 `/__open-artifacts/health`）都回 500，并说明
缺的第一样东西。一个 secret 都没有时（在这里用 `wrangler dev` 运行过）：

```
Open Artifacts is not configured: OA_SIGNING_KEYS: is required: one or more random secrets of at least 32 characters, comma-separated (the first signs).
```

有签名密钥、没有 owner key 时：

```
Open Artifacts is not configured: OA_OWNER_KEY: is required while the owner-key sign-in is on (OA_AUTH lists owner-key, the default): a Worker cannot print a generated key. Set a random secret of at least 24 characters with `wrangler secret put OA_OWNER_KEY` (locally: in .dev.vars).
```

现在把真实地址填进 `wrangler.local.jsonc` 的 `OA_APP_ORIGIN`。

### 7. 设置 secret

把它们生成到只有你能读的文件里，再用管道传进去。不会打印任何东西。

```bash
umask 077 && mkdir -p ~/.config/open-artifacts
```

```bash
openssl rand -base64 48 | tr -d '\n' > ~/.config/open-artifacts/signing-key.txt
```

```bash
openssl rand -base64 32 | tr -d '\n=+/' > ~/.config/open-artifacts/owner-key.txt
```

```bash
./node_modules/.bin/wrangler secret put OA_SIGNING_KEYS -c wrangler.local.jsonc < ~/.config/open-artifacts/signing-key.txt
```

```bash
./node_modules/.bin/wrangler secret put OA_OWNER_KEY -c wrangler.local.jsonc < ~/.config/open-artifacts/owner-key.txt
```

**检查：**

```bash
./node_modules/.bin/wrangler secret list -c wrangler.local.jsonc
```

列出 `OA_SIGNING_KEYS` 和 `OA_OWNER_KEY`（只有名字）。

**失败时：** 提示 Worker 不存在，说明第 6 步没有完成。签名密钥至少 32 个字符，owner key 至少 24 个。`openssl` 命令在这里
运行过；`secret put` 在 2026-11-22 用过。

保留 `owner-key.txt`：所有者靠它登录。把路径告诉人。

### 8. 添加通配 DNS 记录

在这个 zone 上加一条记录，让每个名字都解析到 Cloudflare。这个地址永远不会被真正访问，因为路由会先应答：

| 类型 | 名称 | 内容 | 代理 |
| --- | --- | --- | --- |
| `AAAA` | `*` | `100::` | 已代理（橙色云朵） |

如果你的 wrangler 登录或 API 令牌对这个 zone 只有读权限（2026-11-22 看到：`zone (read)`，不能写 DNS），由人在控制台添加：
**DNS > Records > Add record**。

**检查：**

```bash
dig +short anything.example.com
```

**预期：** Cloudflare 的地址（不是 `100::`）。

### 9. 第二次部署

```bash
./node_modules/.bin/wrangler deploy -c wrangler.local.jsonc
```

**检查：**

```bash
curl -s https://open-artifacts.<your-subdomain>.workers.dev/__open-artifacts/health
```

**预期：** `{"openArtifacts":1,"version":"0.16.1"}`。另外：

| 请求 | 应答 |
| --- | --- |
| `https://open-artifacts.<your-subdomain>.workers.dev/` | 303，跳到 `/auth/sign-in?return_to=%2F` |
| 不是作品的名字，比如 `https://www.example.com/` 或 `https://art-test.example.com/`（`test` 不是作品 id） | 421，`www.example.com is not this site's app host nor an artifact's: Open Artifacts does not answer it.` |
| 格式正确、但后面没有作品的名字，`https://art-0000000000.example.com/` | 404，`Not found.` |
| 以上任何名字上的 `/__open-artifacts/health` | 200 |

表里的应答是在这里用 `wrangler dev` 看到的（应用 `http://localhost:8797`，作品 `http://{id}.content.localhost:8797`：
`www.localhost:8797` 和 `art-test.content.localhost:8797` 回 421，`art-0000000000.content.localhost:8797` 回 404）。
2026-11-22 的部署上看到了 health 和 303；对其他名字回 421 是之后才加的，没有在 Cloudflare 上看到过。目录库的表在第一个
请求时创建，没有单独的迁移步骤。

**失败时：** 500 加 `Open Artifacts is not configured: …` 会指出是哪个设置。内容主机名解析不了：回到第 8 步。内容主机名
证书报错：名字在 zone 下面不止一级。

### 10. 用 owner 身份登录

由人打开 `https://open-artifacts.<your-subdomain>.workers.dev/auth/sign-in`，输入 `owner-key.txt` 里的 owner key（或者打开
同一个地址，末尾加上 `#key=<owner key>`）。用它登录的人就是站点管理员。

**站点的日志。** Worker 不写日志文件。`./node_modules/.bin/wrangler tail -c wrangler.local.jsonc` 在运行期间实时显示每个
请求和 Worker 记下的内容（出错的插件、配置错误）；控制台里 Worker 的 **Logs** 也有同样的内容。**没有运行过：** 这里和
2026-11-22 都没用过。审计日志（谁做了什么，以及每条 `plugin.failed`）在目录库里：已登录的站点管理员在
`/api/open-artifacts.admin.audit` 读取（[plugins.zh-CN.md](plugins.zh-CN.md#查看正在运行什么)）。

### 11. 连接你的电脑

按 [connecting-agents.zh-CN.md](connecting-agents.zh-CN.md#把电脑连接到站点) 操作，地址填 `workers.dev` 那个。想不经过
浏览器批准就配置好一台电脑，用下面的管理 API。2026-11-22 看到：通过浏览器批准完成 `remote add`、`publish`、页面外框来自
`art-….example.com`、本地改动大约 4 秒后出现在打开的页面上、分享链接、访客加入，以及从页面的 Ask 面板发出的请求到达
电脑。

**Agent 权限。** 默认的保护模式下，你可以[按站点授权](connecting-agents.zh-CN.md#默认站点和自动发布)（`agentMayPublish`）。
也可以选择[允许分享或完整访问](settings.zh-CN.md#agent-权限)，让 Agent 按你的要求发布到已连接的站点。
用 `remote add` 添加站点需要完整访问权限。你仍需在浏览器中批准这台电脑。

没有终端时（脚本、CI、管道）运行
`publish`，仪表盘上去时**不带数据行**，因为它要问的那个问题需要有人回答：

```
Its live data was not published: the page there shows no figures until the person publishes the data, from the dashboard's Share panel ("Publish its data") or with `open-artifacts publish art_…` in their own terminal, which asks.
```

## 只有一个域名

应用用同一个 zone 上的 **Custom Domain** `https://app.example.com`，作品用通配路由 `https://{id}.example.com`，再加上
`OA_CONTENT_SAME_SITE=true`。这样就不用 `workers.dev` 地址了，但作品放到了应用自己的域名上，会更弱：先和对方一起读
[只有一个域名](hosting.zh-CN.md#只有一个域名)。由对方决定。

**只在 `wrangler dev` 下运行过**（见下）。没有部署过：Cloudflare 在真实 zone 上怎么分配这两者，来自 Cloudflare 的文档，
不是亲眼看到的。

请求怎么到达 Worker，依据 Cloudflare 的 “Routes” 页面（Workers > Configuration > Routing，2026-11-22 读）：路由和
Custom Domain 可以指向同一个主机名，这时 “Routes … take precedence if configured on the same hostname”；多条路由之间，
最具体的模式胜出；路由模式里不能在一段名字中间放通配符（`art-*.example.com` 无效），所以模式是 `*.example.com/*`，它匹配
所有子域名。因此到 `app.example.com` 的请求会经路由运行 Worker。那是同一个 Worker，所以结果不变；Custom Domain 的作用是
提供 DNS 记录和证书。Universal SSL 覆盖 `app.example.com` 和 `art-….example.com`（zone 下一级）。

这种布局默认不运行 [Page 作品](#page-作品)。在下面的 `vars` 里加上 `"OA_SAME_SITE_PAGES": "true"` 可以打开；先和对方一起读
[一个域名上的页面类作品](hosting.zh-CN.md#一个域名上的页面类作品)，同样由对方决定。

在 `wrangler.local.jsonc` 里，代替第 4 步的值：

```jsonc
"workers_dev": false,
"routes": [
  { "pattern": "app.example.com", "custom_domain": true },
  { "pattern": "*.example.com/*", "zone_name": "example.com" }
],
"vars": {
  "OA_APP_ORIGIN": "https://app.example.com",
  "OA_CONTENT_ORIGIN": "https://{id}.example.com",
  "OA_CONTENT_SAME_SITE": "true"
}
```

再加上第 8 步的 `AAAA * 100::` 记录。应用的地址在第一次部署前就知道，所以部署之后没有占位符要替换；其他步骤不变。

这个 zone 的其他名字也会到达 Worker，这种模式下它回答 421（`www.example.com … is not this site's app host nor an
artifact's`）。`/_open-artifacts/` 下的静态文件在任何经路由的名字上都会返回（它们是公开的）。想在这个 zone 上保留别的服务，
给它自己的 DNS 记录，并在后台（**Workers Routes**）为那个主机名加一条不指向任何 Worker 的路由：这样的路由会把这些请求从
通配路由里拿走。

**预期**：在 `wrangler dev` 下，设 `OA_APP_ORIGIN=http://app.oa.localhost:<port>`、
`OA_CONTENT_ORIGIN=http://{id}.oa.localhost:<port>` 和 `OA_CONTENT_SAME_SITE=true`（在这里运行过）：

| 请求 | 回答 |
| --- | --- |
| `app.oa.localhost/` | 303 到 `/auth/sign-in?return_to=%2F`，带 `Cross-Origin-Resource-Policy: same-origin` 和 `Origin-Agent-Cluster: ?1` |
| `app.oa.localhost/api/open-artifacts.auth.me`，`oa_session` 发了两次 | 200，未登录，10 行删除副本的 `Set-Cookie` |
| `art-….oa.localhost/_open-artifacts/support.js` | 200，`Origin-Agent-Cluster: ?1` |
| `www.oa.localhost/` | 421 |
| `www.oa.localhost/__open-artifacts/health` | 200 |

**检查**，部署之后：

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://www.example.com/
```

**预期：** `421`（如果 `www` 上没有别的服务）。

**如果失败：** 500 `Open Artifacts is not configured: OA_CONTENT_ORIGIN: must be a different site … With only one domain,
OA_CONTENT_SAME_SITE=true allows it …` 说明 `vars` 里少了这个变量。`app.example.com` 上出现 421，说明 `OA_APP_ORIGIN`
和它不完全一致。应用上出现证书错误：Custom Domain 没有加上（`wrangler deploy` 会按 `routes` 加上它）。

## zone 上还有别的服务

zone 上还有别的东西（挂在 Custom Domain 上的博客、有自己 DNS 记录的网站）时，路由 `*.example.com/*` 也会接走它们的请求，
Worker 回答 421。这样每个名字都要一条不指定 Worker 的路由，以后新加的服务在加上之前都是坏的。换个做法：让每个作品的名字
以固定后缀结尾，只路由这些名字：

```jsonc
"routes": [{ "pattern": "*-oa.example.com/*", "zone_name": "example.com" }],
"vars": {
  "OA_APP_ORIGIN": "https://open-artifacts.<your-subdomain>.workers.dev",
  "OA_CONTENT_ORIGIN": "https://{id}-oa.example.com"
}
```

- 作品在 `art-<id>-oa.example.com` 上，page 作品的页面在 `art-<id>--<24 个字符>-oa.example.com` 上。两者都在 zone 下
  一级，Universal SSL 覆盖它们，和 `{id}.example.com` 一样。
- 后缀以短横线开头，后面是字母和数字（`-oa`、`-art`、`-oa-2`），最多 8 个字符：page 主机名那一段已经占了 DNS 一段最多
  63 个字符里的 55 个。更长的启动时会被拒绝。
- 第 8 步的 `AAAA * 100::` 记录仍然要加：DNS 通配符只代表整段。有自己记录的名字照旧，只有以 `-oa.example.com` 结尾的
  名字会到 Worker。
- 路由里的 `*` 匹配任意字符，包括点，所以 `x.y-oa.example.com` 这样更深的名字也会到 Worker；它回答 421，和其他既不是
  应用也不是作品的名字一样。
- page 作品的内层外壳允许嵌入 `https://*.example.com`（CSP 的 `*` 不能和别的字符共用一段）。内层外壳是站点自己的代码，
  应用在任何地方都拒绝被嵌入。
- 用[只有一个域名](#只有一个域名)时，应用的 Custom Domain `app.example.com` 不再匹配这条路由，直接由 Custom Domain 回答。

**没有在真实 zone 上运行过。** 依据 Cloudflare 的 “Routes” 页面（2026-11-30 读）：路由的主机名可以以 `*` 开头，它匹配
任意个任意字符；示例是 `*example.com` 和 `*.example.com`，所以 `*-oa.example.com` 这样的写法是从这条规则推出来的，不是
亲眼看到的。在 Node 站点上用 Chrome（`e2e/host-content-suffix.test.mjs`，`http://{id}-oa.content.localhost:<port>`）
上传的 page 作品能运行。

**检查**，部署之后：从应用里能打开作品，zone 上别的服务照旧回答。

## Cloudflare 上的 Link 令牌

Worker 旁边没有能操作目录库的命令行，所以 `open-artifacts-host link-token` 在这里是应用源上的一个 API，给已登录的站点
管理员用。它和 Node 命令采用相同的[邮箱验证规则](connecting-agents.zh-CN.md#生成-link-令牌)。登录后在站点页面的浏览器控制台里：

```js
await (await fetch('/api/open-artifacts.admin.link-tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ user: 'ada@example.com', label: 'Ada laptop' }) })).json();
```

**预期**（在这里用 `wrangler dev` 运行过，略去令牌）：

```
{"id":"agt_SUJBbO8G2k5wMbl-zfD1Dw","user":"ada@example.com","remote":"http://localhost:8787","token":"<shown once>"}
```

把 `remote` 作为 `OPEN_ARTIFACTS_REMOTE`、`token` 作为 `OPEN_ARTIFACTS_REMOTE_TOKEN` 交给那台电脑
（[预设](connecting-agents.zh-CN.md#提前配置电脑)）。撤销：

```js
await (await fetch('/api/open-artifacts.admin.link-tokens.revoke', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'agt_…' }) })).json();
```

**预期：** `{"revoked":"agt_…"}`（在这里运行过）。没有登录会话时 API 回 401
`{"code":"unauthorized","message":"Sign in first.",…}`；它也拒绝 Bearer 令牌和来自其他站点的请求。

## 登录方式和 Cloudflare Access

登录方式和 Node 版一样（[hosting-server.zh-CN.md](hosting-server.zh-CN.md#登录方式)），回调地址在应用源上：OIDC 服务填
`https://open-artifacts.<your-subdomain>.workers.dev/auth/oidc:<id>/callback`，GitHub 填 `.../auth/github/callback`。`OA_AUTH` 里有客户端密钥，用
`wrangler secret put OA_AUTH` 设置。在这里跑过：`wrangler dev` 下对 127.0.0.1 上的签发方完成一次 OIDC 登录
（`e2e/cloudflare-sign-in.test.mjs`）。在一个 Cloudflare 账号上跑过（2026-12-08）：对一个测试签发方完成 OIDC 登录；
Google 登录的第一步（读取 Google 的 discovery 文档）；GitHub 换 token 的请求（用的是编造的客户端，GitHub 拒绝了）。没有用
真实的 Google 或 GitHub 应用跑过。签发方本身是同一账号 `workers.dev` 上的 Worker 时，站点连不上它（Cloudflare 回
404），除非站点的 `compatibility_flags` 加上 `global_fetch_strictly_public`。

**Cloudflare Access** 也可以负责登录：在 `OA_AUTH` 里写
`{"kind":"cloudflare-access","teamDomain":"https://<team>.cloudflareaccess.com","aud":"<application AUD tag>"}`。站点在
每个请求上检查 `Cf-Access-Jwt-Assertion`（签名、签发者、受众、过期时间）。程序用自己的令牌调用的路径必须**绕过** Access：
`/api/open-artifacts.link.*`、`/mcp`、`/.well-known/oauth-*`、`/oauth/token`、`/oauth/register`、`/oauth/revoke`；内容
主机名不需要 Access 应用。完整的表格和两种布局见 `deploy/cloudflare/README.md`（“Cloudflare Access” 一节，英文）。
站点拒绝的断言不会让任何人登录，原因写进 Worker 的日志（Workers Logs、`wrangler tail`）：
`cloudflare access: assertion refused (…)`，同一类原因在 Worker 的每个 isolate 里 10 分钟内只写一行；`keys: …` 表示 Worker 拿不到团队的密钥。
**没有对真实的 Access 应用运行过**，在这里和 2026-11-22 都没有：跑过令牌校验的单元测试，以及 `wrangler dev` 下一个被拒的
断言和它的日志行（`e2e/cloudflare-sign-in.test.mjs`）；在一个 Cloudflare 账号上（2026-12-08）用一个不存在的团队域名跑过：
取密钥的请求回 404，拒绝原因出现在 `wrangler tail` 里。

## 费用

没有用实际账单核对过。下面来自 2026-11-22 读到的 Cloudflare 价格页面（美元；以页面为准）：

- **Workers Paid，每月最低 5 美元**，是实际可用的套餐：包含 1000 万次请求和 3000 万 CPU 毫秒。Workers Free 每个请求只允许
  10 毫秒 CPU，打开和导入作品经常会超过。
- **Durable Objects：** 按对象在内存里的时间计费。一个作品的对象在它最后一个页面关闭大约一分钟后离开内存
  （`OA_ROOM_IDLE_CLOSE_MS`，默认 60000）。**什么会让 room 保持唤醒：** 只有打开着这个作品的标签页，没有别的；而且大多数标签页连这也做不到：页面的 WebSocket
  可以休眠，所有页面都空闲时，对象大约 10 秒后就离开内存，页面保持连接期间不按时长计费（见[打开的页面和权限变化](#打开的页面和权限变化)）。唯一的轮询：发布的类型的作品有页面打开时，它的对象每 30 秒从 D1
  读一次这个类型的目录行（见[发布的类型](#发布的类型)），每次一个 D1 查询。
- **站点中枢**（整个站点共用的一个 Durable Object）**也会休眠，没有哪种用法必须靠长连接让它保持唤醒。** 连接着的电脑和打开的
  标签页用的是可休眠的 WebSocket：最后一次变化大约 10 秒后，中枢就离开内存，到下一次变化之前不按时长计费。远程 MCP 客户端每次
  调用只发一个请求，反馈随工具结果返回。**只有打开着的事件流会让中枢保持唤醒：**
  - MCP 客户端的 `events/stream`：只有你打开了 `OA_MCP_EVENTS` 并包含 `push`，站点才会提供（Beta，默认关闭，见
    [把反馈作为 MCP 事件送达](#把反馈作为-mcp-事件送达)）；
  - 站点支持 WebSocket 之前的旧版电脑端或标签页：站点更新之后，**每一台**连接着的电脑都要更新 Open Artifacts，开着的标签页要
    刷新，只要还有一台旧版电脑，中枢就不会休眠；
  - 网络不让 WebSocket 通过的电脑或标签页。

  一条流整月不断，大约用掉 33.5 万 GB-s（每天约 1.1 万），什么都没发生时也一样。这是中枢用量的上限，不是平常的用量：流再多也不会
  增加。它没有超过 Workers Paid 每月包含的 40 万 GB-s，但这 40 万由整个账号共用。这是在 `wrangler dev` 下看到的，没有用账单核对过。
- **D1：** 按读写的行数计费。本地计数：首页 1 次查询，作品列表 8 次查询，和列表长短无关。每次查询都是到数据库的一次往返；
  多数请求把能同时做的查询一起发出，所以打开一个作品要等 3 次往返（最近 2 秒内没查过它的权限时是 5 次，通过分享链接进来的人
  这时是 6 次；作品在文件夹里时，除所有者外都是 6 次）。这些是用会话 cookie 登录的人打开内置类型作品时数的。
  隔一段时间同步一次的电脑，没有新变化时每次同步是 3 次查询，不会唤醒中枢，也不会唤醒作品的对象。评论、上传、文档和表格的
  改动会为这些电脑各记一次很小的写入，有人在编辑时每个作品最多每 5 秒一次。

## 打开的页面和权限变化

**对象休眠时页面保持连接。** 页面的事件连接是一个 WebSocket，对象用 Cloudflare 的 WebSocket Hibernation API 接受它。
大约 10 秒没有动静，平台可以把对象移出内存，同时保持这些 socket 打开；下一次写入、请求或权限变化会把它重新启动。每个
socket 带一个小附件（哪个页面、谁的会话、什么角色、在线状态），所以对象能用同样的身份重新接管每个 socket，并在发出任何
内容之前先对照目录库核对。之后页面看到的是：新连接开始时的那几条消息（agent 的状态、谁在这里，数据库还会有一条
`resync`），然后照常收到变化。超过 8 KiB 的在线状态不会跨休眠保留（页面下一次变化时会重新发送）。
休眠之后，文档页面的下一次写入会先换一个新的写入会话；休眠之前接受或拒绝的修改，在服务器上不能再撤回。地址超过 4 KiB
的页面打不开它的连接（414）。

下面这些仍会像以前一样让对象留在内存里：打开着的事件流（WebSocket 用不了时的后备方式），以及发布的类型的作品（它每 30 秒
检查一次自己的类型）。电子表格的对象也会休眠，但页面会叫醒它：正在看的标签页每 30 秒问一次有没有漏掉修改，后台的标签页大约
每 5 分钟问一次，每次对象会在内存里停留大约 10 秒。

**权限变化几秒内到达打开的页面。** 分享、链接或授权变化时（作品的，或作品库文件夹的；文件夹的变化会波及其中所有东西，不管有多少作品；
移动或删除文件夹、把作品移到别的文件夹也算），Worker 只调用一次站点中枢就返回。中枢记着哪些 room
有页面打开，在自己的存储里放一个队列；它的 alarm 每次刷新 40 个 room，同时最多 8 个。刷新会关闭每个权限或角色变了的
连接；仍有权限的页面会用新角色重新连接。没有回应的 room 会在 1、2、4、8 秒之后再试，之后每 15 秒一次，大约一分钟后放弃并记日志；
超过 10 秒没有回应的 room 按没有回应算。如果连中枢本身都调不通，Worker 会在一秒后再试一次，
然后记一条警告，写明涉及多少个作品。

不管队列怎样，有两道检查始终成立：页面的每次写入都会对照目录库重新检查（结果最多缓存 2 秒），所以被移除权限的人在那之后
无法写入；运行中的 room 如果 30 秒内没有重新读过作品的权限，会在处理下一个请求之前读一次，并关闭失去权限的连接。第二道
检查只在有请求到达 room 时才运行，而且只看得到作品分享设置的变化或它被移进废纸篓：插件的 `authz.role` 收回的角色，只有
刷新才会发现，和以前一样。

不需要配置：不增加绑定、cron 触发器或迁移。中枢的表在第一次用到时在它自己的存储里建好。

## 把反馈作为 MCP 事件送达

远程 MCP 客户端可以让人发给 Agent 的评论和请求以 `artifact.feedback` 事件推给它（Beta），不用等下一次工具结果
（[MCP 事件](integrating/mcp-events.zh-CN.md)）。默认关闭，在 `vars` 里打开：

```jsonc
"vars": {
  // ...
  "OA_MCP_EVENTS": "1"          // poll and push; or a list, e.g. "poll,push,webhook"
}
```

`webhook` 只有点名才会开：开了以后，站点会往客户端给的 URL POST 事件。`poll`、`push`、`webhook` 以外的词是配置错误，错误里会
说出是哪个词。

**费用。** 只要有客户端开着 `events/stream`，站点中枢就一直留在内存里并按时长计费，每月最多约 33.5 万 GB-s（见[费用](#费用)）。
想让中枢能休眠，就不要包含 `push`：设成 `"poll"` 或 `"poll,webhook"`。

各部分在哪里跑：

- `events/poll` 和 `events/subscribe` 由 Worker 回答，数据来自 D1。
- `events/stream` 由 Worker（按它的 `Mcp-Method` 请求头）交给站点中枢的 Durable Object；中枢听着 `outbox` 事件，有反馈来时才去
  取这个连接的反馈，从不靠定时器。中枢被驱逐或重新部署会关掉这些流；客户端带着游标重新打开。
- webhook 的 POST 由中枢发：新的唤醒或新的订阅会设好它的 alarm，一次 alarm 最多发 10 个 POST，剩下的和下一次重试再设 alarm。
  每小时的 cron 删掉过期的订阅，并为所有人跑一次投递。投递的状态在 D1 里，中枢被驱逐也不会丢东西。

**安全。** webhook URL 必须是 `https`，主机名是私有、回环或链路本地地址的会被拒绝。Worker 没法解析域名，所以一个解析到私有地址的
公网域名在这里拦不住（Node 主机会查域名解析出的地址）。能接受这一点再打开 `webhook`。

在这里跑过：`wrangler dev` 下、`OA_MCP_EVENTS=poll,push,webhook` 的 `e2e/cloudflare-mcp-events.test.mjs`（经过中枢的流、一次
轮询，以及中枢 alarm 发出的一个签名 webhook POST）。没有在部署好的站点上跑过。

## 限制

| | Cloudflare | Node |
| --- | --- | --- |
| 上传（`.zip`） | 32 MiB | 100 MiB |
| 每个作品 ZIP 的条目数（含目录） | 20,000 | 65,535 |
| 一次 Link 推送 | 32 MiB，单个文件最大 16 MiB | 100 MiB，单个文件最大 64 MiB |
| 从电脑同步来的文档或表格 | 以内存放得下为限，见下文 | 100 MiB，单个文件最大 64 MiB |
| 每个作品的存储 | 10 GB（Paid），1 GB（Free） | 磁盘大小 |
| 目录库 | D1：10 GB（Paid），500 MB（Free） | 磁盘大小 |
| 发布的类型的包（`.zip`） | 16 MiB | 包的上限（解开后 64 MiB） |

**从电脑同步来的文档和表格。** 每个作品的对象一共只有 128 MB 内存。电脑发来合并好的文档或表格时，对象先估算放进作品要用多少内存，
超过 80 MB 就以 `too_large`（413）拒绝。这时什么都不写入，两边的作品都保持原样。表格看的是一共写过多少单元格，不是文件大小：
短文字和数字大约 10 万个单元格，公式大约 5 万个，每次只改一个单元格的编辑大约 1.8 万次。文档看的是改动过的标签页里的文字，
不看表格结构和空格。Node 站点没有这个限制。这些数字是在 Node 和 `wrangler dev` 下测的，不是在 Cloudflare 上。

文档整体没有上限：改动太多、一次放不下时，电脑会分几次发送，每一次之后站点上都是一份完整的文档。站点会在 `hello` 的
`limits.storeMemoryBytes` 里说明一次能收多少；旧站点不会说，电脑就在整份被拒绝以后再分次发送。剩下的限制只针对单个标签页
（大约 40 万个字符）和一份文档的全部图（合计大约 8 MB）。标签页太大时，电脑会说出是哪一个，拆成两个就能同步。表格只有一个文件，
总是整份发送。

## Page 作品

`page` 作品（Agent 写的自由 HTML 页面，见 [Page](types/page.zh-CN.md)）在 Worker 上的运行方式和 Node 站点一样（见
[页面类作品](hosting.zh-CN.md#页面类作品)）：作品的内容主机提供内层外壳（`art-<id>.example.com/page/<页面令牌>/`），每个人在
自己的页面主机 `art-<id>--<24 个字符>.example.com` 上看到页面，这个主机只提供页面的文件。两者都在作品的 Durable Object 里
运行，和它的文件、数据库在一起。

- **路由和 DNS 不用改。** 页面主机只是内容源通配符下的又一个名字：路由 `*.example.com/*`（或 `*-oa.example.com/*`，
  见[zone 上还有别的服务](#zone-上还有别的服务)）把它送到 Worker，第 8 步的 `AAAA * 100::` 记录解析它，Universal SSL 也覆盖它（它在 zone 下一级）。内容源更深（`{id}.content.example.com`）时，页面
  主机一样深，需要同样的付费证书。
- Worker 把页面主机的请求不带 cookie 地交给作品的对象，对象按这个人当前的权限检查 `--` 后面的部分：这个人失去权限，或者
  所有人被登出时，它就失效。
- **`OA_PAGE_NETWORK`**（`vars` 里的一项）：`self`（默认），页面只能访问自己的源；`https`，还能访问任意 https 源。其他值会
  让站点报配置错误，并写出这个变量名。
- **`OA_PAGE_CDN_ORIGINS`**（`vars` 里的一项）：用逗号分隔的 https 源，页面只能从这些源加载脚本、样式表和字体（CDN），
  不能做别的，和 Node 一样（见 [Page 作品](hosting.zh-CN.md#页面类作品)）。带路径、通配符或 http 会让站点报配置错误，并写出
  这个变量名。
- **`OA_SAMPLE`** 和 **`OA_SAMPLE_ENDPOINTS`**（`vars` 里的项）：页面的 `sample` 和编辑器里用模型的功能用看的人自己的 key，
  和 Node 一样（`viewer-key`，默认，或 `off`；endpoint 列表只能是 https 源）。见
  [调用模型的页面和编辑器](hosting.zh-CN.md#调用模型的页面和编辑器)。其他值会让站点报配置错误，并写出这个变量名。
- **`OA_MEDIA`** 和 **`OA_MEDIA_ENDPOINTS`**（`vars` 里的项）：页面的 `media` 和编辑器里生成媒体的功能用看的人自己的 key，
  和 Node 一样（`viewer-key`，默认，或 `off`；列表只能是 https 源）。打包在 `plugins.mjs` 里、带 `media` 的插件是站点的自有
  来源，和 Node 一样。见[生成媒体的页面和编辑器](hosting.zh-CN.md#生成媒体的页面和编辑器)。其他值会让站点报配置错误，并写出
  这个变量名。
- **只有一个域名**（`OA_CONTENT_SAME_SITE=true`）：站点不运行页面，除非用 `vars` 里的 `OA_SAME_SITE_PAGES=true` 打开并承担
  风险，见[一个域名上的页面类作品](hosting.zh-CN.md#一个域名上的页面类作品)。关闭时，`link.hello` 不带 `features.pages`，
  发布页面会以 `unsupported` 被拒绝，页面主机会像不认识的名字一样得到 421。开和关两种情况都在 `wrangler dev` 下运行过。
- **Agent 要的页面快照地址**（[远程 MCP](connecting-agents.zh-CN.md#远程-mcp) 的 `Artifact call snapshot`）和 Node 站点
  一样：5 分钟内有效的只读视图，用它自己的页面主机，到时间一起停用。打开着的时候，对象最多在这段时间里保持唤醒。
- 框架自己的脚本作为 Worker 静态资源存在 `/_open-artifacts/frame/<hash>/`，每次构建都换新路径。对象在每个 isolate 里从那里
  读一次，再自己提供给页面，不缓存，和 Node 站点一样。
- 打开的页面和它的对象之间有一条 WebSocket；页面开着但空闲时，对象可以休眠，和其他作品的对象一样（见[费用](#费用)）；
  最后一个关掉后大约一分钟对象关闭（`OA_ROOM_IDLE_CLOSE_MS`）。

**这里只在 `wrangler dev` 下运行过**（`e2e/cloudflare-page.test.mjs`，页面主机在 `*.content.localhost` 上）：从电脑发布一个
页面，所有者打开它；另一个人用 viewer 链接加入，之后被改成 commenter；页面上的写入回到电脑上的文件夹，本地的修改出现在打开
的页面上；`link.hello` 带 `features.pages`；通过远程 MCP 改的能力声明回到电脑上的
`.artifact.json`；上传的 page zip。没有部署过。

## 发布的类型

站点保存人们发布给它的类型（`open-artifacts types publish`，见[发布到网站](custom-types.zh-CN.md#发布到网站)），并运行用这些类型做的
作品，和 Node 站点一样（见[发布的类型](hosting.zh-CN.md#发布的类型)）：对包做同样的检查（一个文件夹、普通文件、单个文件和文件数
的上限、字面量声明、没有 `entry`、不是页面类型），id 归谁的规则相同，作品通过 Link 导入或上传进来时的拒绝也相同
（`type_missing`、`type_mismatch`，已下架类型的新作品是 `not_granted`）。导出、复制、回收站和标题（清单里的 `titleFrom`）和
其他作品一样可用；站点 MCP 上的 Agent 会被告知这个类型的文字来自它的发布者。

- **`OA_TYPES_PUBLISH`**（`vars` 里的一项）：`admins`（默认）、`members` 或 `off`，和 Node 一样；其他值会让站点报配置错误，
  并写出这个变量名。只有一个域名（`OA_CONTENT_SAME_SITE=true`）时总是 `off`，和
  `OA_SAME_SITE_PAGES` 无关。`link.hello` 带 `features.types` 和
  `typesPublish`，电脑在发送包之前就知道。
- **保存在哪里：只在 D1 里。** 不需要也不使用对象存储。目录行在 `types` 表里，和 Node 一样。发布的包本身在
  `type_package_chunks` 里，每行存包的 768 KiB（base64 文本 1 MiB，大约是 D1 每行 2,000,000 字节上限的一半），`type_packages`
  里有一行头信息（sha256、大小、块数、是否完整）。这两张表在第一次发布时建立，不需要迁移步骤。新版本先在它自己的版本号下完整
  写入并标记为完整，目录行才切到它，之后再删除旧版本的行：发布中途失败时，站点继续提供上一个版本，下一次重试会替换掉留下的
  部分。D1 Time Travel 和目录库的其余部分一起恢复它们。
- **每个包 16 MiB**（`.zip` 文件）。更大的包会以 `too_large`（413）被拒绝，消息写明这个上限，并说明 Node 站点能收更大的，
  而且在整个请求体读进来之前就拒绝。包里面的上限和 Node 站点一样：最多 2000 个文件，单个文件 16 MiB，解开后共 64 MiB。
- [只有一个域名](#只有一个域名)时，只有管理员能看到**设置 → 类型**。这里列出 Worker 构建时包含的内置编辑器，
  没有类型页面链接或发布操作。
- 作品有自己的域名时，**已发布的类型**和 [Node 站点](custom-types.zh-CN.md#网站上类型的页面)上的一样。
  每个类型在 `/t/<id>` 有自己的页面（发布者、
  当作文字显示的 SKILL.md、安装命令，以及谁能看到它，发布者或站点管理员可以在这里改），首页的设置里有类型，应用 API 有站点类型的
  路由（`/api/open-artifacts.types`、`.type`、`.types.package`、`.types.update`、`.types.unpublish`）。谁能看到一个类型，规则和
  Node 站点相同：`private` 对别人的回答和不存在的 id 一样，`site` 列给每个成员，`link` 给任何有地址的人看（站点允许公开访问时，
  未登录也可以，但名字是邮箱地址的发布者不显示名字）；未登录时，其余情况都会被送去登录。站点 MCP 列出这个人可以列出的发布的
  类型（附上它们的文字来自发布者的提示），用它们做作品，并拒绝已下架的类型。新作品的文件夹由它的对象建立：`.artifact.json`
  里只有 `type`、`id`、`title`、`release: null`、`typeUid` 和 `typeSource`（`<应用源>/t/<id>`），和 Node 站点写的标记一样。
- **SKILL.md 保存在哪里。** 在 `type_skills` 表里（`uid`、`version`、`skill`），和包的表一样在第一次用到时建立：清单的 `skill`
  指定的文件（否则是 `SKILL.md`），最多 256 KiB，和把这个版本标记为完整的写入在同一批里，并随版本的行一起删除。类型的页面和
  MCP 新建作品只读这一行。对于建表前保存的版本，查不到这一行的请求会各自从包里读取。只要有一个请求保存了文本，后来的请求就直接读这一行。
- **下载要花多少。** 包的路由（`GET /api/open-artifacts.types.package?id=`，也就是没有这个站点远端的电脑上
  `types install https://<站点>/t/<id>` 取的地址，以及未登录的人对 `link` 类型可以取的地址）以流的方式发出包：`HEAD` 只用头信息
  那一行回答（大小，不读任何块）；`GET` 在发送响应体的同时每次 D1 查询读 4 块（3 MiB），边发边算哈希，最后一块要等 sha256 和
  目录里的一致才发出，所以行对不上的包会以错误结束，而不是发出一个完整但错误的文件。长度作为 `Content-Length` 发出（一个
  `FixedLengthStream`）。16 MiB 的包：6 次读块的查询，未登录时一共 9 条 D1 语句（`HEAD` 是 3 条），远低于 Free 上每次 Worker 调用
  50 次 D1 查询的上限（Paid 是 1000 次）；在 Node 里，它占住的内存最多大约 3 MiB，先把包拼起来再发则大约 34 MiB（不做垃圾回收时
  分别分配大约 50 MiB 和 120 MiB）。Cloudflare 不限制响应体的大小，还在发送响应体的 Worker 会一直保持活动。已登录的电脑下载
  （经它的远端 `types install`，即 Link 的 `types.archive`）仍然会把包拼起来，和对象第一次复制时一样。
- **作品的对象怎么读它们。** 这个类型的作品第一次打开时，它的对象从 D1 读一次包，再检查 sha256 和包本身，把 `index.html`、
  `artifact-type.json` 和 `artifact-type/` 下的文件复制到自己的 SQLite 里（每行最多 1 MiB），以指纹 `<uid>@<version>:<sha>`
  为键。之后从这里提供类型的文件，`no-cache` 加一个随版本变化的 ETag；对象下次启动不必再读 D1。复制新版本时删除上一个版本的
  副本。
- **新版本多快到达打开着的页面。** 发布会通知站点中枢，中枢通知每个打开着这个类型的作品对象，对象复制新版本、换上新的
  Content-Security-Policy，并让打开的页面重新加载框架（数据保留）。在 `wrangler dev` 下，`types publish` 返回后大约 0.1 秒，
  打开的页面就显示了新版本。如果对象登记之后中枢离开过内存（这时它不再记得哪些对象运行哪个类型），有打开页面的对象仍然每
  30 秒检查一次目录行，距上次检查超过 2 秒的任何请求也会再检查一次：**最坏大约 30 秒**，再加上复制的时间。别处新打开的页面在
  5 秒内看到新版本（Worker isolate 记住一个类型的行的时间）。
- **下架和删除。** 有作品在用的类型被 `types unpublish` 时只是下架：它们的对象继续运行它，打开的页面不会重新加载，新作品会被
  拒绝。没有作品在用的类型被取消发布时会被删除：还打开着它的对象会关闭它（页面的连接断开），之后它的任何东西都打不开，它在
  D1 里的行被删除。
- **类型能做什么**：服务器上什么都不运行。它的页面在每个人的页面主机上的沙箱框架里运行，Content-Security-Policy 来自清单里的
  `openArtifacts.network` 列表（`OA_PAGE_NETWORK` 不会放宽它）。
- **CPU 和内存，在本地用 Node 测的（不是在 Cloudflare 上）：** 一个由 16 个不可压缩文件组成的 16 MiB 包，检查大约用 10 毫秒
  CPU；保存（每个文件解压一次做检查，再分 6 批、每批 4 行写入 D1）大约 50 毫秒，多用大约 16 MiB 内存；整个读回（对象第一次复制、
  Link 的 `types.archive`）大约 30 毫秒，峰值大约 53 MiB；对象第一次复制大约 40 毫秒。一个解开后有 64 MiB 的小包，保存用了大约 190 毫秒。这远在 Workers Paid（默认 30 秒
  CPU）和每个 isolate 128 MB 之内，但**超过了 Workers Free 每个请求 10 毫秒的上限**：在 Free 上，除了很小的类型，发布类型和它的
  作品第一次打开都可能因为 CPU 被中止。
- **作品库里的名字。** 在 Worker isolate 读到类型的行之前，作品库可能显示发布的类型的 id 而不是名字（站点 MCP 每次调用都会重新
  读这些行）。

**这里只在 `wrangler dev` 下运行过**（`e2e/cloudflare-types.test.mjs`，用合成的类型 `e2e/fixtures/site-type/team-poll`）：从电脑
发布一个类型，发布它的一个作品，由所有者和一个用 viewer 链接加入的人打开；1.1.0 版到达两个打开着的页面，旧版本的行离开 D1；
在作品还在用时取消发布它；然后是第二个类型的页面，分别给它的发布者、按每种可见范围给第二个账号、给未登录的人看；设置 → 类型（从 `/#types` 打开）；
它 4 MiB 的包带着长度以流的方式发出（`HEAD` 和 `GET`）；站点 MCP 列出它并附上提示，用它做出能打开的作品，拒绝已下架的类型；
以及从没有远端的第二个主目录 `types install <站点>/t/<id>`。没有部署过。

## 这里不支持的

- `open-artifacts-host` 命令：`link-token` 由上面的管理 API 代替；备份用 D1 Time Travel 加上每个作品的导出。
- 构建之后新加的内置类型：它们是构建进去的；要加一个就重新构建并部署。个人自己的类型则发布到运行中的站点（见[发布的类型](#发布的类型)）。
- 在站点上生成图片和 PDF：和所有站点一样，在各人自己的电脑上生成。
- 仪表盘的实时连接器：它的数字来自所有者的电脑，截至最后一次刷新（默认每 6 小时），并且要所有者确认数据可以发布之后才有。
- `OA_ALLOW_HTTP`，以及除 `wrangler dev` 下的 `localhost` 之外的任何 http。
- [只有一个域名](#只有一个域名)模式下的已发布类型。Page 作品在这个模式下默认关闭，用 `OA_SAME_SITE_PAGES=true` 打开。

## 更新

```bash
git pull && npm ci && npm run build && cd deploy/cloudflare && npm ci && npm run build
```

```bash
./node_modules/.bin/wrangler deploy -c wrangler.local.jsonc
```

部署后首次使用 D1 目录库时，Worker 会检查是否需要迁移。并发请求各自检查，每项迁移和对应的版本记录在同一事务中提交。
每个隔离实例只记住哪些数据库绑定已检查成功。即使某个请求中断，后续请求也无需等待它的数据库操作。

部署会重启每个对象，所以打开的页面会重连一次，和每次部署一样。只改了代码的部署可以用 `wrangler rollback` 撤回。升级和回滚都没有运行过，在这里和 2026-11-22 的部署上都没有。

回滚不会改动目录库，它保持新版本留下的样子。0.38.0 之前的版本不给自己做的修改编号，而作品库里的图和电脑上的本地副本都靠这个编号发现变化。下次再部署新版本时，站点会给这期间编辑过、新建的和移到回收站的作品补上编号，图和本地副本随后就会跟上。这期间从回收站恢复的、换了所有者的作品，要到下一次修改时才会被发现。

## 导出和备份

- 目录库：D1 Time Travel 可以恢复到最近 30 天（Paid）或 7 天（Free）里的任意一分钟。想自己留一份：
  `./node_modules/.bin/wrangler d1 export open-artifacts --remote --output=catalog.sql -c wrangler.local.jsonc`。
  没有运行过，在这里和 2026-11-22 的部署上都没有。
- 作品：没有覆盖整个账号的 Durable Object 存储导出。每个作品的所有者在 Shell 里下载它（导出里的“整个文件夹（.zip）”）；
  连接着的电脑上的工作副本就是一份完整副本。恢复时在首页上传那个 zip，或者重新发布。

## 全部删除

先问；这会永久删除站点上的所有作品。在这里和 2026-11-22 都没有运行（那次部署保留着）。

```bash
./node_modules/.bin/wrangler delete -c wrangler.local.jsonc
```

```bash
./node_modules/.bin/wrangler d1 delete open-artifacts
```

然后由人删掉 zone 上的 `AAAA *` 记录，你再删掉 `~/.config/open-artifacts/` 里的密钥文件。

## 先在本地试一下

不需要账号（在这里运行过）：

```bash
cp .dev.vars.example .dev.vars
```

在 `.dev.vars` 里设置 `OA_SIGNING_KEYS` 和 `OA_OWNER_KEY`（这个文件被 git 忽略），然后：

```bash
PORT=8797 PERSIST_TO=/tmp/oa-cf-state npm run dev -- --ip 127.0.0.1
```

`npm run dev` 运行的是 `dev.sh`：它**每次都会重新构建 Worker**（`node build.mjs`，几秒钟；根目录的 `npm run build` 不会
重跑，改了编辑器或 Shell 要自己先构建根目录），然后启动 `wrangler dev`：应用在 `http://localhost:$PORT`（默认 8787），作品在
`http://{id}.content.localhost:$PORT`，状态存在 `PERSIST_TO`（默认 `./.state`）。`--` 后面的参数都交给 `wrangler dev`。
想把 secret 放在 `.dev.vars` 以外的地方，给一个同样是 `NAME=value` 行的文件：

```bash
PORT=8797 PERSIST_TO=/tmp/oa-cf-state npm run dev -- --ip 127.0.0.1 --env-file ~/.config/open-artifacts/dev.env
```

**预期：** `Using secrets defined in …/dev.env`（或 `.dev.vars`）、绑定列表，然后是
`[wrangler:info] Ready on http://127.0.0.1:8797`（两种写法都在这里运行过）。
`curl -s http://localhost:8797/__open-artifacts/health` 回 `{"openArtifacts":1,"version":"0.16.1"}`；在
`http://localhost:8797/auth/sign-in` 用 owner key 登录。作品在 `http://{id}.content.localhost:8797`。用 Ctrl-C 停止；删掉
`PERSIST_TO` 指向的文件夹就能从头开始。

**失败时：** 每个请求（包括 health）都回 500 `Open Artifacts is not configured: OA_SIGNING_KEYS: is required …`，说明
wrangler 没读到 secret：`deploy/cloudflare` 里没有 `.dev.vars`，或者 `--env-file` 路径写错了。用 `curl` 带一个不可能是
名字的 Host（`-H 'Host: a b'`）会得到 `wrangler dev` 自己回的 500 `Internal Server Error`，请求根本到不了 Worker；在
Cloudflare 上这种请求到不了 Worker，在 Node 上会得到 400。
