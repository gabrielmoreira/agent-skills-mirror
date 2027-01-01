# 站点发现：站点告诉连接它的电脑什么

[English](site-discovery.md)

用户按地址把一个站点添加到 Open Artifacts。还没有人登录时，电脑先问站点它提供什么（快照还是实时作品、可以把权限给哪些人、有哪些角色），再按回答画分享面板：站点说什么就显示什么，别的一概不显示，所以站点开始提供新东西时，客户端不用跟着更新。本页是这份回答的参考，写给用自己的域名、登录和权限运行站点的人。Open Artifacts 主机（Node 和 Cloudflare）按自己的设置给出这份回答（[托管](../hosting.zh-CN.md#客户端看到的你的站点)）；用别的软件做同样的站点时，照本页写这份文档。类型和检查在 `packages/protocol/src/sites.ts`（`SiteDiscovery`、`readSiteDiscovery`、`buildSiteDiscovery`）；本页和那个文件有出入时，以文件为准。

## 请求

```
GET https://artifacts.example.com/.well-known/open-artifacts
```

- **公开。**不需要登录，客户端不带 cookie，站点也不设 cookie。对所有人回答一样。
- **任何源都能读：**`access-control-allow-origin: *`，浏览器里的页面也能读。
- **`application/json`，最多 64 KiB**（`SITE_DISCOVERY_MAX_BYTES`）。
- **不跟随跳转。**文档就在站点自己的源上的这个地址，否则就没有：客户端不会跟随它的跳转。
- **在站点自己的源上**（人们在浏览器里打开的那个），不在存放作品内容的主机上。
- Open Artifacts 主机回答 `GET` 和 `HEAD`（其他方法回答 `405`），并带 `cache-control: public, max-age=300`。客户端会把文档保留一阵、隔一段时间再读，所以改了设置，要过一会儿才会显示出来。

## 文档

```json
{
  "open_artifacts": 1,
  "site": {
    "name": "Acme Artifacts",
    "icon": "https://artifacts.example.com/icon.png",
    "account_url": "https://artifacts.example.com/"
  },
  "live": {
    "protocol": 1,
    "api": "https://artifacts.example.com/api/open-artifacts.link.",
    "access": ["restricted", "link", "public"],
    "roles": ["viewer", "commenter", "editor"],
    "people": ["email", "domain", "group"],
    "folders": { "max": 1000 }
  }
}
```

| 字段 | 含义 |
| --- | --- |
| `open_artifacts` | 必填：本文档的版本，`1`。别的数字会被拒绝。 |
| `site.name` | 用户在站点列表和分享面板卡片上看到的名字。最多 80 个字符；控制字符换成空格。没有时用站点的主机名。 |
| `site.icon` | 站点的图片。`https` 地址，在哪个主机上都可以。 |
| `site.account_url` | 用户管理自己在这里分享了什么的地方：站点自己的源上的地址。Open Artifacts 主机给的是它的主页。 |
| `site.terms_url`、`site.privacy_url` | 可选，`https` 地址，在哪个主机上都可以。 |
| `snapshot` | 走分享服务协议的快照：见[分享到网上](share-service.zh-CN.md)。没有或为 `null`：站点不提供。自己部署的 Open Artifacts 站点不提供快照。 |
| `live` | 走 Link 协议的实时作品：站点上的那份是原件，人们在上面评论、一起编辑，用户电脑上的文件夹是工作副本。没有或为 `null`：不提供。 |
| `upcoming` | 站点说将会提供的选项，写法同下面 `upgrade`。面板把它们显示为"即将开放"，而不是"这个站点不提供"。 |
| `auth.device` | 一次设备批准同时让一台电脑登录两个协议，用于两种都提供的站点：站点自己的源上的地址。 |

两个都不提供（既没有 `snapshot` 也没有 `live`）的文档会被拒绝。不认识的值会被丢掉而不是拒绝：客户端不认识的角色或访问级别，直接略过。

### `snapshot` 和 `live` 说什么

两者是同样字段的对象：

| 字段 | 含义 |
| --- | --- |
| `protocol` | 协议版本，从 1 起的整数。`live` 指 Link 协议（`link.hello` 里的 `openArtifacts: 1`）。必填。 |
| `api` | 协议的地址：`live` 是 Link API 的前缀，即站点的源后面接 `/api/open-artifacts.link.`（后面再接路由名）；`snapshot` 是分享服务的 API 根。在站点自己的源上，或它的主机名的子域名上（见“地址”）。必填。 |
| `access` | 作品可以有的一般访问级别：`restricted`（只有点名的人）、`link`（有链接的人，按链接给的角色）、`public`（知道地址的人都能查看）。至少一个。 |
| `roles` | 链接可以给的角色：`viewer`、`commenter`、`editor`。至少一个。Open Artifacts 主机列出到 `OA_LINK_MAX_ROLE` 为止的角色；逐个点名的人在那里仍然可以是任何角色。 |
| `people` | 可以按名字分享给哪几类人：`email`、`domain`、`group`。没有或为空：不能。Open Artifacts 主机列出 `OA_SHARE_PEOPLE` 允许的那几类（默认三类都有），一类都不允许时不写 `people`。 |
| `copy` | 仅 `snapshot`：所有者可以让人做副本。 |
| `expires` | 仅 `snapshot`：链接可以在所有者选定的时间后自动失效（[自动到期](share-service.zh-CN.md#自动到期)）。`max`：最长多少秒，至少 3600（没有：3650 天）。只写 `true` 等同于 `{}`。没有：站点不会让链接自动失效，界面上也没有这一项。 |
| `guests` | 仅 `live`：`false` 表示链接只对登录了这个站点的人有效，没有人能填个名字就进来。没有：链接也让访客进来。面板这时写“登录后凭链接”。 |
| `folders` | 可以在这里分享作品库文件夹。`max`：一个账号在这里最多能有多少个文件夹（没有：不设上限）。`sign_in: true`：文件夹的链接只对登录了这个站点的人有效；没有时，`snapshot` 让知道链接的任何人进来，`live` 按它的 `guests`。只写 `true` 等同于 `{}`。没有：这里不能分享文件夹。对 `live`，站点还会在 `link.hello` 里声明 `features.folders`，并接受 Link API 的文件夹调用。Open Artifacts 主机给出 `{"max": 1000}`，设了 `OA_GUESTS=false` 时带 `sign_in: true`。 |

文档只说有哪些选项、各到什么程度。大小上限、类型这些细节，仍然由各协议自己的调用回答（`GET /api/v1/meta`、`link.hello`），这里不重复。

### 地址

文档里的每个地址都必须：

- 是 `https`（只有本机，即 `localhost` 之类，在开发时可以用明文 `http`），且不带用户名和密码；
- `live.api`、`snapshot.api`、`site.account_url`、`auth.device` 和 `upgrade.url`：**是站点自己的**：在读这份文档的那个源上，或者，对 `https` 的站点，在这个源的主机名的 `https` 子域名上（`example.com` 的站点可以把实时作品放在 `app.example.com`；反过来不行，兄弟主机也不行）。把 API 或账号页写在别处的文档不会被使用。开发时在本机运行的站点（`http://localhost:4900`），它的另一个端口或子域名（`http://app.localhost:4901`）也算它自己的；
- `site.icon`、`site.terms_url` 和 `site.privacy_url`：任何源都可以。

在私有网络里用明文 `http` 运行的站点（`http://nas.lan:4900`）给不出客户端接受的文档。Open Artifacts 主机在那里回答 `404`，等同于没有文档（见下一节）。

## 没有文档的站点

没有文档的站点，客户端照样能用，所以这一页之前的服务端什么都不用做。客户端依次问：

- `GET <站点>/api/v1/meta`：有回答就是分享服务：快照、链接访问、viewer 角色、允许副本；
- `GET <站点>/__open-artifacts/health`：`openArtifacts: 1` 就是 Open Artifacts 主机：实时作品、所有访问级别、所有角色、所有类型的人。

这两种都是猜的，所以提供得少的站点应该发布这份文档。通不过上面检查的文档不会被使用。

## 对登录账号说什么

站点可以对不同账号提供不同的东西（没有实时分享的套餐、等待审批的账号）。登录之后，站点用 `capabilities` 说明：快照放在 `GET /api/v1/me` 里，实时作品放在 `link.hello` 里（`LinkHello.capabilities`）。它的形状是 `SiteAccountCaps`：

```json
{
  "live": null,
  "upgrade": {
    "live": true,
    "roles": ["commenter", "editor"],
    "people": true,
    "url": "https://artifacts.example.com/upgrade"
  }
}
```

- `snapshot` 和 `live`：这个账号有什么。出现的键**替换**文档里的 `snapshot` 或 `live`（形状同上，不含 `protocol` 和 `api`）；`null` 表示这个账号没有；没写的键保持文档里的。客户端读不懂的值，等于没写。
- `GET /api/v1/me` 里的 `live` 还可以带 `protocol` 和 `api`，和文档里的 `live` 一样，按同一条规则检查（站点自己的源或它主机名的子域名，见"地址"）。只对部分账号提供实时作品的站点，不在公开文档里写 `live`，而在这里说明实时作品在哪里：这个账号在一台电脑上以快照方式登录期间，电脑在这个地址登录 Link，并把它当作这个站点的地址。这次登录是 Link 自己的登录，有它自己的批准，和文档里的 `live.api` 一样：快照的令牌从不发到那里。它属于这个账号：账号退出后不再使用，同一台电脑上登录的另一个账号也不会继承它。文档自己的 `live.api` 优先于它。不符合规则的地址会被忽略，`capabilities` 的其余部分照常生效。检查函数是 `@openartifactsai/protocol` 里的 `accountLiveApi(capabilities, siteUrl)`。
- 读得懂这个地址的客户端会说明这一点：它在 `GET /api/v1/me` 上带请求头 `X-Open-Artifacts-Features: account-live`（`@openartifactsai/protocol` 里的 `CLIENT_FEATURES_HEADER` 和 `ACCOUNT_LIVE_FEATURE`）。值是逗号分隔的标记列表，服务端忽略它不认识的标记。不带这个请求头的客户端会从账号的 capabilities 里取 `live`，却到站点自己的地址（或文档里的地址）去找 Link，那里没有回应。所以只对部分账号提供实时作品、不在文档里写 `live` 的站点，应当只在请求写了 `account-live` 时，才在账号的 capabilities 里放 `live`（带 `protocol` 和 `api`）；对没写的请求，按没有实时作品的账号回答，这样的客户端就只提供快照。这个请求头只说明客户端读得懂什么：它不授予任何权限，谁能得到 `live` 仍由站点根据登录的账号决定。
- `upgrade`：升级后这个账号会有什么，以及去哪里升级。它可以写 `live: true`（整个实时分享）、`roles`、`access`、`people: true`（按名字分享）和 `url`：站点自己的源上的 `https` 地址。面板在这些选项上标"付费功能"，并给出"升级"链接，在用户的浏览器里打开。客户端不显示价格、不经手付款，也不知道套餐。

`capabilities` 只是告诉面板。**站点仍然在做事的那个调用上决定账号能做什么**（`link.publish`、`share.change` 等被拒绝时，用户会看到一句话），因为客户端可能是旧的，也可能是脚本。站点说得比允许的少，面板就少给几个选项；说得比允许的多，用户会看到站点自己的拒绝。

在 Open Artifacts 主机上，由[插件](../plugins.zh-CN.md#已连接电脑的分享面板显示什么capabilities)的 `capabilities` 钩子给出 `link.hello` 里的这个回答。主机会把它限制在自己的设置之内：插件的 `live` 不能在 `OA_GUESTS=false` 时提供访客，也不能提供 `OA_SHARE_PEOPLE` 没有列出的那类人（这些类别会从它的 `people` 里去掉）。

## `link.hello` 里的站点名字

`link.hello` 还可以带 `site: {name}`（`LinkHello.site`）：和文档里的 `site.name` 是同一个名字，这样通过 Link 连接的电脑也能称呼一个不给文档的站点（如上文所说，在私有网络里用明文 `http` 的站点）；有文档时用文档里的名字。客户端把它截成一行、最多 80 个字符；没有它时，用站点的地址称呼这个站点。Open Artifacts 主机发送 `OA_SITE_NAME`，没设时发送应用源的主机名。

## 检查一个站点

`@openartifactsai/protocol` 里的 `readSiteDiscovery(document, siteUrl)` 就是客户端做的检查：它返回客户端会保存的文档，或者拒绝的原因。用 JavaScript 写的服务端可以用 `buildSiteDiscovery(origin, {...})` 生成自己的文档，它做同样的检查，遇到客户端会拒绝的内容就抛错，不会发布出去。想看一个站点的回答：

```sh
curl -i https://artifacts.example.com/.well-known/open-artifacts
```
