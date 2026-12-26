# Azure Container Apps 上的站点

[English](hosting-azure.md)

**做完以后**，你会在 [Azure Container Apps](https://learn.microsoft.com/azure/container-apps/) 上有一个 Open Artifacts
站点，除了设置没有别的要照看：没有虚拟机，也没有不能丢的磁盘。账号、分享和标题放在 Azure Database for PostgreSQL，作品放在
Azure Blob Storage，两边都能恢复到之前的某个时刻。站点用托管标识登录这两个服务，所以根本不存在它们的密码或密钥。

**写指南时运行了什么。** 用 `Dockerfile` 构建的镜像，在按模板默认配置（1 vCPU、2 GiB）限制的容器里运行，连的是 Postgres 17 和
Azurite（微软的 Blob Storage 模拟器），两边都走 TLS，用托管标识替身发的令牌登录；用新容器接替正在运行的旧容器；在有人编辑白板时
杀掉一个容器并删掉它的磁盘，再由另一个接着跑。**没有在 Azure 上运行过，也没有经过 Cloudflare：** 模板只对照微软的参考文档
核对过，从没编译或部署过。需要这两者的步骤都标了**未运行**。

**开始之前**你需要：

- 一个 Azure 订阅，你能在里面创建资源和分配角色（Owner，或 Contributor 加 User Access Administrator），以及已登录的
  [`az` 命令](https://learn.microsoft.com/cli/azure/install-azure-cli)；
- **两个属于不同可注册域名的名字**，比如应用用 `artifacts.example.com`，作品用 `example.net`
  （[原因](hosting.zh-CN.md#两个源)）；
- 前面有个东西，把第二个域名下的所有名字都转给站点：见下一节；
- 本仓库的一份克隆。没有现成的镜像，由镜像仓库来构建。

> **如果你是替人操作的 Agent**
>
> - 这些要问，不要猜：订阅、资源组和区域；两个名字；前面放什么；谁可以注册、谁是管理员；用哪些登录方式。
> - 只有人能做：接受费用；创建隧道和它的令牌；添加 DNS 记录；用 owner key 登录。
> - 不要打印密钥。`signingKeys`、`ownerKey` 和 `tunnelToken` 从文件或密钥库读取，不要从对话里取。
> - 在 Azure 上创建或删除任何东西之前先问。同一步失败两次就停下来报告。

## 前面放什么

每个作品都有自己的主机名（`art-….example.net`），所以站点需要一个**通配名字**。Container Apps 的自定义域名是逐个绑定的：
它的文档没有提到通配域名，遇到不认识的名字就回答 404。所以要由别的东西来接请求：

| | 做法 | 要知道的 |
| --- | --- | --- |
| **Cloudflare Tunnel** | 第二个容器（`cloudflared`）主动连到 Cloudflare，请求从这条连接进来。应用在 Azure 上没有公网地址。模板会设置好。 | 两个域名都要在 Cloudflare 上。免费版和 Pro 版单次上传最多 100 MB。 |
| **你自己的反向代理** | [Azure Application Gateway v2](https://learn.microsoft.com/azure/container-apps/waf-app-gateway)，配通配监听器和通配证书；或你在用的任何代理。它把请求发到应用的 Azure 地址。 | 网关按小时计费。Container Apps 会在 240 秒后结束一个请求，事件流也一样；页面和电脑会自己重连。代理要满足的条件[见下文](#用你自己的反向代理)。 |

没有列 Azure Front Door：首页和已连接的电脑会一直开着事件流，而微软的文档没有说它支持转发这种流。

## 步骤

### 1. 构建镜像

```bash
az group create --name open-artifacts --location westeurope
```

```bash
az acr create --resource-group open-artifacts --name <registry> --sku Basic --role-assignment-mode rbac
```

在克隆的根目录运行，标签里写上版本号：

```bash
az acr build --registry <registry> --image open-artifacts-host:0.37.1 --file Dockerfile .
```

**未运行。** 镜像仓库的名字在整个 Azure 里唯一，只能用字母和数字。用免费额度的订阅不能在镜像仓库里构建，改用 Docker 构建后
推送。

### 2. 创建隧道

用自己的代理时跳过这一步。

在 Cloudflare 控制台的 **Networking → Tunnels** 创建一条隧道，复制它的令牌。给它加两条 **published application** 路由，
服务都填 `http://localhost:4900`：

| Subdomain | Domain |
| --- | --- |
| `artifacts` | `example.com` |
| `*` | `example.net` |

然后看 `example.net` 的 DNS 记录。没有 `*` 的话手工加一条：开启代理的 `CNAME`，从 `*` 指向
`<隧道 id>.cfargotunnel.com`。

两条路由的设置里，把空闲连接的过期时间（`keepAliveTimeout`）改成 4 秒：站点会在 5 秒后关闭空闲连接，恰好这时发来的请求会失败。
HTTP Host 头留空：站点靠请求里的名字判断该回答什么。Cloudflare 的免费证书只覆盖一级名字（`*.example.net`），
不覆盖两级（`*.oa.example.net`）。**未运行。**

### 3. 创建站点

运行两次，生成签名密钥和 owner key 两个密钥，存进你放密码的地方。以后恢复站点时要用同一个签名密钥。

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

在克隆的旁边（不要放在里面）写一个 `site.bicepparam`，填上你的值：

```bicep
using 'open-artifacts/deploy/azure/open-artifacts-host.bicep'

param registry = '<registry>'
param image = 'open-artifacts-host:0.37.1'
param appHost = 'artifacts.example.com'
param contentHost = '{id}.example.net'
// 密钥从 shell 里来，不写进这个文件。
param signingKeys = readEnvironmentVariable('SITE_SIGNING_KEY')
param ownerKey = readEnvironmentVariable('SITE_OWNER_KEY')
param tunnelToken = readEnvironmentVariable('SITE_TUNNEL_TOKEN')
param settings = [
  { name: 'OA_OWNERS', value: 'you@example.com' }
  { name: 'OA_SIGNUP', value: 'domain:example.com' }
]
```

在 shell 里设好这三个变量，然后部署：

```bash
az deployment group create --resource-group open-artifacts --parameters site.bicepparam
```

**未运行。** 数据库花的时间最长。第一次如果拉不到镜像，再部署一次：新角色可能要几分钟才生效
（[其他失败情况](../deploy/azure/README.md#when-a-deployment-fails)，英文）。`settings` 可以放站点的任何非密钥设置
（[完整列表](../packages/host/README.md#settings)）；登录服务写在 `auth` 里，它按密钥保存
（[写法](hosting-server.zh-CN.md#登录方式)，[Microsoft Entra ID 的写法](#用-microsoft-entra-id-登录)）。
[`deploy/azure/README.md`](../deploy/azure/README.md)（英文）列出了会创建什么，以及所有参数。

### 4. 登录

```bash
curl https://artifacts.example.com/__open-artifacts/health
```

**预期：** `{"openArtifacts":1,"version":"…"}`。如果还带着 `"standby":true`，说明它还在等另一个站点进程结束。然后打开
`https://artifacts.example.com/auth/sign-in`，用 owner key 登录。

没有回答的话，看日志：

```bash
az containerapp logs show --resource-group open-artifacts --name open-artifacts --container host --tail 50
```

有 `Active on postgres://…` 一行，说明数据库让它进去了。站点访问不到存储时会说明原因并退出；Azure 让新角色生效可能要几分钟，
这期间容器会一直被重新启动。

发布一个作品并打开它，就能看出通配名字通不通。然后[连接你的电脑](connecting-agents.zh-CN.md)。

## 用 Microsoft Entra ID 登录

团队可以用微软的工作账号登录。先要知道一点：**Entra ID 不会告诉站点某个邮箱已经验证过**，而站点只认已验证的邮箱。所以用
Entra ID 登录时：

| | |
| --- | --- |
| 谁能有账号 | `OA_SIGNUP` 必须是 `open`。能进来的只有**你的目录**里的账号（包括目录里的来宾），因为下面的应用只为这一个目录注册。`domain:…` 和 `owners-only` 会拒绝所有人，`invite` 只放行已被分享过内容的群组的成员。 |
| 管理员 | `OA_OWNERS` 对他们不起作用。管理员是持有 owner key 的人。 |
| 分享 | 用链接和群组。在分享面板里，大家从自己所属的群组里选。分享给邮箱或域名的内容，谁也收不到。 |

如果团队需要按邮箱分享，请用 Google 或 GitHub 登录，它们会说明邮箱已验证。

1. 注册应用。命令会打印它的 id，即 `<appId>`：

   ```bash
   az ad app create --display-name "Open Artifacts" --sign-in-audience AzureADMyOrg --web-redirect-uris https://artifacts.example.com/auth/oidc:entra/callback --query appId --output tsv
   ```

2. 想按群组分享，就让登录带上群组：

   ```bash
   az ad app update --id <appId> --set groupMembershipClaims=SecurityGroup
   ```

   带来的是对象 id，不是名字，分享面板里显示的也是 id；在分享 API 里写作 `group:oidc:entra:<object id>`。一个人所在的群组超过
   200 个时，一个也不会带来。
3. 生成密钥。它的有效期是一年，生成新的会让之前的失效。这样写不会把它显示在屏幕上：

   ```bash
   SITE_ENTRA_SECRET=$(az ad app credential reset --id <appId> --query password --output tsv)
   ```

4. 在同一个 shell 里把登录方式放进变量。租户 id 用 `az account show --query tenantId --output tsv` 查看：

   ```bash
   export SITE_AUTH='[{"kind":"owner-key"},{"kind":"oidc","id":"entra","name":"Microsoft","issuer":"https://login.microsoftonline.com/<tenant id>/v2.0","clientId":"<appId>","clientSecret":"'"$SITE_ENTRA_SECRET"'"}]'
   ```

5. 在 `site.bicepparam` 里加上 `param auth = readEnvironmentVariable('SITE_AUTH')`；在 `settings` 里把 `OA_SIGNUP` 改成
   `open`，再加上 `{ name: 'OA_SHARE_PEOPLE', value: 'group' }`，这样就不会有人去按邮箱分享。然后重新部署，
   [第 3 步](#3-创建站点)的变量也要设好。

issuer 里要写租户 id。`common` 和 `organizations` 代表任何目录的账号，和 `open` 放在一起不是你想要的。**没有用真正的 Entra ID
运行过**：站点怎么处理这样的登录，是用替身试的。

## 用你自己的反向代理

不要填 `tunnelToken`，把代理的地址（Azure 看到的那个）写进 `proxyAddresses`
（`param proxyAddresses = ['203.0.113.10/32']`）。只有这些地址能进来，因为站点会相信代理说的“请求的是哪个名字”。代理要做到：

- 接收 `artifacts.example.com` 和 `*.example.net`，并有它们的证书；
- 把所有请求发到部署输出的 `proxyTarget`，**Host 就用这个名字**，把浏览器请求的名字放进 `X-Forwarded-Host`，并覆盖客户端自己
  带来的值；
- 设置 `X-Forwarded-Proto: https`，放行 WebSocket，不缓冲 `text/event-stream`。

在 Application Gateway 上，对应的是：一个通配监听器；一个用后端主机名覆盖 Host 的后端设置；一条写 `X-Forwarded-Host` 的重写
规则；关闭响应缓冲；请求超时设成几分钟。**未运行。**

## 部署新版本

用新标签构建镜像，改掉 `site.bicepparam` 里的 `image`，再部署一次。

Azure 会先启动新容器，再停旧容器，而同一时间只能有一个站点进程在工作。所以新的先等着，并报告自己是健康的；Azure 停掉旧的；旧的
把还没保存的保存好，然后放手；新的接手。这期间到达新容器的请求最多等一分钟。打开着的页面会自己重连。

**副本数保持为 1。** 第二个副本不会分担负载，只会等第一个结束。

## 备份和恢复

模板为数据库和作品都打开了时间点恢复，可以回到 14 天内的任意时刻（`backupDays`）。

要把整个站点退回某个时刻，先停掉它，两边用**同一个时刻**。**未运行。**

1. 停掉站点。第一条命令显示正在运行的修订版的名字：

   ```bash
   az containerapp revision list --resource-group open-artifacts --name open-artifacts --output table
   ```

   ```bash
   az containerapp revision deactivate --resource-group open-artifacts --revision <revision>
   ```

2. 原地恢复作品：

   ```bash
   az storage blob restore --resource-group open-artifacts --account-name <storageAccount> --time-to-restore 2026-12-24T08:00:00Z --blob-range artifacts artifacts-0
   ```

3. 恢复数据库。Azure 会据此新建一台服务器：

   ```bash
   az postgres flexible-server restore --resource-group open-artifacts --name <newServer> --source-server <server> --restore-time 2026-12-24T08:00:00Z
   ```

   新服务器没有防火墙规则。加上允许 Azure 访问的那条：

   ```bash
   az postgres flexible-server firewall-rule create --resource-group open-artifacts --server-name <newServer> --name azure --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
   ```

   在门户的 **Authentication** 里确认 Microsoft Entra 登录是打开的，并且标识 `open-artifacts` 是管理员：微软没有说明恢复会不会
   保留这些。
4. 在 `site.bicepparam` 里加上 `param databaseHost = '<newServer>.postgres.database.azure.com'`，再部署一次。这会启动一个新的
   站点进程。

被人永久删除的作品也是这样找回来：文件来自存储，记录来自数据库。请在真正需要之前先试一次恢复：清理规则已经清掉的旧版本，恢复时
会怎么处理，微软没有说明，尽管在可恢复的天数内它们仍作为已删除数据保留着。

`deploy/backup.sh` 是给把一切都放在数据目录里的站点用的，在这里没有用处。

## 把原来用数据目录的站点搬过来

作品会自己搬：用原来的数据目录加上 `OA_ARTIFACTS_URL` 启动一次站点（在 Azure 之外还要 `OA_ARTIFACTS_KEY`），等日志出现
`The artifact folders on this disk are in the store.`。没有把 SQLite 目录库搬到 Postgres 的工具，所以账号、分享和链接搬不过来：
换了新数据库的站点是空的，大家要从自己的电脑重新发布。

## 删掉整个站点

下面的命令会删除资源组里的一切：站点、数据库、作品、它们的备份，以及存放镜像的仓库。**无法撤销**，所以想留的内容先留一份；
大家可以在页面上导出自己的作品。先看看组里有什么：

```bash
az resource list --resource-group open-artifacts --output table
```

```bash
az group delete --name open-artifacts
```

再删掉不在这个资源组里的东西：Cloudflare 上的隧道和两条 DNS 记录；如果注册过应用，还有应用注册
（`az ad app delete --id <appId>`）。**未运行。**

## 要知道的

- **崩溃会丢多少。** 已连接的电脑或 Agent 发来的内容，先存好才回答“已保存”（存储没有响应时，Agent 的操作最多等 10 秒就会回答）。人在页面上做的修改，大约一秒后存好。容器没有预警就
  被杀掉时，可能丢掉这一秒；一直在变的大作品最多可能丢 15 秒。
- **数据库端口**是 5432。PgBouncer（6432）会把连接轮流给别人用，站点的锁也会跟着给出去：不要用它。
- **数据库因维护重启**时，站点进程会退出，再由 Azure 启动。站点停多久，大致取决于数据库停多久；重启前最后
  一秒左右在页面上做的修改可能会丢。
- **费用**是全天候的：容器（不会缩到零）、数据库、镜像仓库、日志，以及少量存储。
- **不支持多个站点进程同时工作**，也还不支持 S3。
