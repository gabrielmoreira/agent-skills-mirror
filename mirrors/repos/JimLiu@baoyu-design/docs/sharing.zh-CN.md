# 把作品分享到网上

[English](sharing.md)

分享会给一个作品一个链接，**任何拿到链接的人**都能在浏览器里打开：只读，不需要装 Open Artifacts，也不需要账号。作品仍在你的电脑上；分享服务保存一份它的文件副本，并在这个链接上提供，直到你停止分享。

作品可以分享到不止一种地方。官方分享服务保存你发送的那个版本的只读副本（快照）；你自己运行的[站点](hosting.zh-CN.md)则让作品保持实时：大家在上面登录、评论、一起编辑。这两种在 Open Artifacts 里都叫**站点**，用同一份列表和同一个命令 `open-artifacts share` 管理：见[站点](#站点)。

这一篇讲的是单个作品。你电脑上的一整个作品库文件夹也可以分享，作为一个链接，连同里面的一切（`open-artifacts folder share`）：见[从你的电脑分享文件夹](library.zh-CN.md#从你的电脑分享文件夹)。在站点上，还可以在站点首页上从文件夹的共享对话框，把文件夹分享给登录的人，每人一个角色：见[在站点上的文件夹](library.zh-CN.md#在站点上的文件夹)。

可以在作品页面（以及 Desktop）的**分享**按钮里分享，也可以在命令行里分享。两者用同一组 daemon 路由，所以在一处设的东西会在另一处显示。

## 在分享面板里

### 给别人发地址或邀请

- 标题菜单和导出页的**复制作品地址**会保留当前位置，例如幻灯片页码或标题。站点上的作品地址（`/a/<id>`）可以发给已有权限的人。公开作品人人都能用地址打开。复制地址不会开启局域网共享。
- 要请新人加入，打开**分享**。选了**知道链接的任何人**后，**复制查看邀请**会复制这件作品已开启的查看链接（`/s/…`）。本机实时站点卡片收起或展开时都可以复制同一条查看邀请。有些站点还要求登录。要授予评论权或编辑权，点相应角色的链接。查看链接关闭时，查看邀请按钮会隐藏。在本机，只有明确选择**开启局域网共享并复制**才会在复制时开启局域网共享。
- 从文件夹继承的权限单独列出。把作品设为受限或移除直接授权后，文件夹给的权限仍然有效。文件夹邀请会开放整个文件夹，包括子文件夹。协作者可以看到获准查看的信息和可转发的邀请，但不能修改设置。

分享按钮上的标记和作品库的**已分享**筛选都包括继承的有效权限。只有自己能访问的作品也可以实时同步。无法向站点核实时，会提示分享状态待确认。设置里按站点统计已发布的作品，方便移除站点前核对。

### 选择站点

在你自己电脑的 daemon 上，面板为每个站点显示一张卡片，顺序和[站点列表](#站点)一样：这个网络、官方站点，然后是你添加的站点。每张卡片一开始都是收起的，只占一行：站点名、它现在的状态（例如**3 个链接已开启**、**未分享**、**已分享 · 实时**），还没分享的卡片再加一个**分享**按钮。点这一行展开卡片；面板开着时会记住你展开了哪些，关掉面板就忘记。每次打开面板，都会重新读取每个站点（它的名字、它给你的账号提供什么）。在分享面板和**添加站点**预览中，官方站点使用内置的 Open Artifacts 图标，其他站点可以提供自己的图标。

1. **登录。**站点需要这台电脑先登录时，卡片显示**登录**：一个验证码，并在浏览器里打开站点的批准页面。在那里批准这台电脑，卡片会自己继续。两种方式都支持的站点，实时要在站点的实时地址上再批准一次，卡片会说明。
2. **选方式。**两种方式都支持的站点显示**我更新的版本**（你发出一个版本，大家看到的就是这个版本）和**实时**（大家一起评论和编辑；站点上的那份是原件）。你的套餐没有的方式会变灰，说明原因并附**升级**；站点还没开放的写**即将推出**。还没分享的卡片有一行说明它暂时用不了什么（例如**编辑：付费功能 · 升级**）。换一种方式，下面的确认框也跟着换成那种方式的。
3. **分享。**还没分享、这台电脑已登录的卡片，展开它（或点那一行的**分享**）就直接出现确认框，登录完成后也一样：不用再点一次**分享**。点**取消**会收起确认框，留下一句话和**分享…**，需要时再点。确认框说明会发送什么（快照：多少个文件、多大、哪些不发送、是否允许看的人复制；实时：站点保存原件，以及只有登录的人才能用链接打开时会说明），并附站点的条款和隐私政策。站点收不了它时（太大、暂不支持这种类型、超出配额），会说明原因，并且不提供“分享”按钮。
4. **已分享。**站点为这种方式提供的人员、一般访问权限和链接；链接（复制、打开）；快照还有**立即更新**、**自动更新**和**允许复制**；然后是**停止分享**（会先确认）。账号一行显示登录的是谁（两种方式登录的人不同时分别列出），附带“退出登录”和**管理所有分享**。

作品的类型暂时不能分享到网络时，“这个网络”的卡片只有一行，说明原因（“暂时不能分享到网络：Page 只在这台电脑上打开”），没有“分享”按钮。添加人员的输入框只接受站点支持的那几类人：站点只能按邮箱地址分享时，输入框下面会说明，输入整个域名会在发出任何请求之前被拒绝。之前分享给的人如果属于站点现在不再支持的类别（整个域名、群组），会变灰，说明对方已无访问权限，只提供“移出”。站点自己的分享面板（你自己运行的站点，`OA_SHARE_PEOPLE`）也一样。

按邮箱地址添加的人在列表里一直是同一行。有人登录站点并验证了这个地址后，这一行显示他的名字，下面是地址，不再显示为已邀请；在这一行改角色（或**移除访问权限**）改的就是给这个地址的权限，他得到的权限和这一行写的一致。

如果你有权管理分享，且站点允许群组分享，在站点上打开作品或文件夹的**分享**面板，点**从我的群组中选择**。
选中群组并核对登录方，选择角色（默认是**查看者**），再点**添加**。列表只显示你登录时所属的群组。

在已分享的卡片上选另一种方式，就会把分享换成那种方式，之前有一次确认，说明会发生什么（[见下文](#把分享换成另一种方式)）。快照改为实时后仍是一张卡片：实时作品，加上之前的链接和**复制**（它会转到实时作品）。做完但还剩下的事会在卡片下说明；某一步失败时，会说明停在哪一步，以及之前已经完成了哪些步骤。

套餐变了、站点把实时分享设为只读时，卡片会说明，并提供**改回快照**和**升级**。在没有实时功能的套餐上实时分享，会说明需要升级套餐，并附**升级**。这台电脑是在站点允许它修改分享之前批准的，卡片会说**重新登录后才能在这里管理访问权限**，并附一个按钮直接去做。

失败会用一句话说明，并告诉你该怎么做（重新登录、过几分钟再试、删掉大文件）。分享被服务撤下，或者你在另一台电脑上停止了它，它的卡片会说明。分享按钮和首页（作品库页面）会标出已分享的作品。

## 站点

分享是一个统一的模型：作品被分享**到一个站点**，用**某种方式**让内容和你电脑上的文件夹保持同步，并带有一定的**访问权限**。站点就是作品能被分享到的地方。这台电脑只有一份站点列表，顺序固定：

| 站点 | `site` 里的名字 | 是什么 |
| --- | --- | --- |
| 本网络 | `local` | 这台电脑，给同一网络里的人用。没有地址，没有账号，始终开着，不能移除也不能关闭。 |
| 内置站点 | `official` | 官方分享服务，`https://open-artifacts.ai`。可以关闭，不能移除。 |
| 你添加的站点 | 你起的名字 | 任何其他站点，按地址添加：[你自己运行的站点](hosting.zh-CN.md)，或另一个分享服务。按添加的先后排列。 |

```bash
open-artifacts site list          # 每个站点一行；--json 看详情，--fresh 重新读取每个站点
open-artifacts site status [<site>]   # 站点提供什么、你在那里是谁、这台电脑有多少作品发布在那里
```

`site list` 的每一行用制表符分隔：站点名、站点自己的名称、地址、状态、它支持的分享方式（`live`、`snapshot`）、这台电脑登录的账号、这台电脑有多少作品发布在那里，默认站点末尾有 `default`。状态是 `ready`、`signed out`（先让这台电脑登录）、`offline`（连不上；它提供什么按上次所知）、`unsupported`（它有回应，但没有 Open Artifacts 能分享过去的东西），或 `off`（你关闭了它，见[下面](#关闭站点)）。

### 内容怎样保持同步的两种方式

| | 快照（snapshot） | 实时（live） |
| --- | --- | --- |
| 原件 | 你电脑上的文件夹。 | 站点上的副本；文件夹是保持同步的工作副本。 |
| 大家看到的 | 你最后发送的那个版本，直到你再发一次（**立即更新**、`--update` 或[自动更新](#分享)）。 | 作品现在的样子。 |
| 大家能做什么 | 站点给链接的权限：官方站点上是查看，以及在你允许时制作副本。 | 站点的访问级别和角色允许的：评论、一起编辑、被逐个点名。 |
| 哪些站点 | 官方站点和其他分享服务。 | 你运行的站点（Link：见[连接你的电脑和 Agent](connecting-agents.zh-CN.md)），以及你的账号有实时作品时的官方站点。本网络也是实时的：它直接从你的电脑提供原件。 |

站点会说明它支持哪几种。两种都支持时，第一次分享是实时的；`--sync snapshot` 选另一种。一个作品在网上同时最多有一个快照和一个实时分享（在本网络上另有一个）：在同类的第二个站点上再分享会被拒绝，并说明它已在哪个站点上。一个站点上的快照和另一个站点上的实时分享是两份分享，各有各的链接。

### 两种方式都支持的站点

一个站点可以两种都支持，而且各在各的地址：官方站点在自己的地址上收快照，实时作品放在它的发现文档 `live.api` 所写的地方（同一站点的另一个源）；只对部分账号提供实时作品的站点，则在你登录后由你账号的 capabilities 说明在哪里（读不懂这一点的旧版 Open Artifacts 在这样的站点上只提供快照）。它仍然是**一个站点**：`site list` 里一行，分享面板里一张卡片。实时登录是第二次批准，在实时地址上进行：先 `site login official`，再 `site login official --sync live`。`site status official` 会说明每种方式下你是谁，以及实时作品在哪里。

站点提供什么可能取决于你的账号。你在那里的方案没有实时作品、而站点说另一个方案有时，实时分享会显示为**付费功能**，并带一个**升级**链接（站点自己的页面；Open Artifacts 不显示价格，也不收款）。仍然要求实时分享会被拒绝，错误码是 `upgrade_required`：命令打印一句话和升级地址，什么也不发送。这台电脑连上实时之后，站点的 Link 针对你账号所说的，优先于分享服务的说法。

实时分享的链接对站点放进来的人开放。有些站点只让已登录该站点的人通过链接加入：分享面板和 `share --status` 这时会写 **登录后凭链接可打开**（anyone signed in with the link），而不是任何有链接的人；实时分享前的提问也会这么说。

### 站点提供什么

还没人登录之前，这台电脑就会问站点提供什么：支持哪几种分享方式、哪些通用访问级别（`restricted`、`link`、`public`）、链接能给哪些角色（`viewer`、`commenter`、`editor`）、能不能逐个点名、快照能不能被复制。答案是站点的**发现文档**，`GET <site>/.well-known/open-artifacts`；[站点发现](spec/site-discovery.zh-CN.md)是参考文档，写给自己做登录和权限的站点运营者。没有这份文档的站点，会改在各个协议自己的地址上询问（分享服务问 `/api/v1/meta`，你运行的站点问 `/__open-artifacts/health`），官方站点目前就是这样读的。你登录之后，站点还可以针对你的账号多说或少说一些。读到的内容保留一天（在 Open Artifacts 主目录的 `site-offers.json` 里），所以重启或离线启动时仍然知道；`site status` 和 `site list --fresh` 会重新读取。

站点不提供的选择会被拒绝（`unsupported`），并说明站点不提供它，或只对另一种分享方式提供。

### 添加站点、登录

```bash
open-artifacts site add https://artifacts.example.com --name work
open-artifacts site add https://artifacts.example.com --no-browser   # 改为打印地址和验证码
open-artifacts site login official [--sync snapshot|live] [--no-browser]
open-artifacts site logout <site>
```

`site add` 会读取站点提供什么，把它加进列表，并按它支持的协议让这台电脑登录（两种都支持时先走实时）：显示一个验证码，在浏览器里打开站点的批准页（`--no-browser` 改为打印地址），然后等你批准。名字由字母、数字、`-` 和 `_` 组成（最长 32 个字符）；`local` 和 `official` 已被占用；不写 `--name` 时用站点自己的名字生成（叫 Open Artifacts 的站点得到 `open-artifacts`）；站点的名字用不上时（比如没有英文字母或数字）用地址生成（`artifacts.example.com` 得到 `artifacts`）。地址要用 `https`；`http` 只能用于这台电脑或私有网络，其他主机要加 `--insecure-http`（之后 `site status` 会说明它是明文 http）。只支持快照的站点保存为 `sharing.sites.<name>.url`；通过 Link 连接的站点，地址和登录保存在 `remotes.json`。`site login` 登录已在列表里的站点（`site login official` 就是登录分享服务，和 `account login` 一样）；站点两种都支持时，`--sync` 选协议，每种可能各需要登录一次。`site logout` 在本机忘掉登录。

**在 Desktop 里打开站点。** 批准设备码后，这台电脑可以分享和同步作品。Desktop 里的站点标签页需要单独登录。如果登录时要跳转到外部身份服务，Desktop 会在系统浏览器中打开站点的登录页。用浏览器里的账号继续，就能在浏览器中打开站点或作品。Desktop 标签页仍未登录。如果站点提供全程在本站完成的登录方式，可以在标签页里使用它。

### 在 Desktop 里管理站点

在 Open Artifacts Desktop 里，作品库标题栏上服务状态旁边的按钮显示[默认站点](#默认站点)；没有默认站点时显示**只在本机**。名字旁有个小圆点，表示这台电脑在那个站点上没登录，或者连不上它。没有“当前站点”这回事：作品库始终是这台电脑上的，切换只是选择没指定站点时分享发到哪里。

点这个按钮，会按上面的顺序列出所有开着的站点：最上面是**只在本机**（这个网络），然后是每个站点，带地址、**实时协作**或**快照**、这台电脑登录的账号，默认站点打勾。

- **点一个站点**就把它设为默认站点。这台电脑还没登录的站点，会先让你登录（验证码和批准页面，和设置 → 分享里一样），登录后再设为默认。点**只在本机**就清除默认站点。选择站点不会分享任何东西，[自动分享](#自动分享)仍按设置 → 分享里的设置。
- **打开**显示这个站点：提供实时分享的站点在 Desktop 标签页里打开，其他站点在浏览器里打开它的页面。
- **添加站点…**（也可以用**文件 → 添加站点…**）打开和设置 → 分享里同一个对话框：填地址，看站点提供什么，起名，再到浏览器里批准。还没有默认站点时，**设为默认站点**默认是勾上的。**管理站点…**打开设置 → 分享。

**官方站点的实时地址。** 如果你添加的地址是官方站点的实时地址，而这台电脑已经有官方站点，对话框不会再加一个站点，而是提供**登录以使用实时**，登录官方站点的实时分享（已经登录过的，会直接说明）。官方站点的域名下、官方站点还没写明的地址（比如官方站点还没在 `https://app.open-artifacts.ai` 提供实时分享之前的这个地址）会作为单独的站点添加，对话框会说明这一点：等官方站点自己在这个地址提供实时分享后，两者会合成一个站点。

### 分享到站点

```bash
open-artifacts share <id|url> --site <site> [--sync snapshot|live] [--access link|restricted|public]
                    [--role viewer|commenter|editor] [--no-copy] [--with-type] [--data] [--yes]
open-artifacts share <id|url> --update [--site <site>]     # 立刻发新版本（快照），或立刻同步（实时）
open-artifacts share <id|url> --status [--site <site>]     # 作品在每个站点上（或只在那个站点上）的分享情况和可选的方式
open-artifacts share <id|url> --refresh [--site <site>]    # 从站点重新读取
open-artifacts share <id|url> --site <site> --auto on|off | --copy | --no-copy   # 快照的设置
open-artifacts share <id|url> --stop [--site <site>]
open-artifacts share list --site <site> [--json]           # 这台电脑分享在那个站点上的作品
```

`--site` 指定站点；不写就用[默认站点](#默认站点)。第一次分享时，命令会说明将发送什么（快照：发送什么、不发送什么，[见下面](#分享)；实时：站点会保存一份跟随这台电脑的副本，以及它的类型是否要一起发过去），再问 `Share it? [y/N]`；`--yes` 替你回答，没有终端可问时，不加 `--yes` 就什么也不分享。不写的话，`--sync` 是站点支持的第一种方式（实时优先），`--access` 在快照和本网络上是 `link`、在实时分享上是站点自己的默认值，`--role` 是 `viewer`。

首次实时分享指定 `--access link` 时，只开启所选角色的链接，默认是查看者。已有链接保留原设置。要撤回发过的邀请，请在**分享**里关闭或重置对应链接。如果命令没能确认所选邀请，请先到站点核对权限。

`share <id> --status --site <site>` 分开列出实时作品地址和各角色开关，只提供已确认的查看邀请。读 `--json` 时请看 `target.links` 下对应角色的 `on` 和 `url`。其他角色可能已开启，但输出中省略了它们的网址。没有邀请时，`target.url` 可能是普通地址。

| 选项 | 含义 |
| --- | --- |
| `--sync snapshot` / `--sync live` | 内容怎样保持同步（[见上](#内容怎样保持同步的两种方式)）。 |
| `--access`、`--role` | 通用访问级别和本次邀请要授予的角色，受站点设置限制。 |
| `--no-copy` / `--copy` | 快照：看的人能不能复制。快照已分享在那里时，只改这一项。 |
| `--auto on` / `--auto off` | 快照：[自动更新](#分享)。快照已分享在那里时，只改这一项。 |
| `--with-type` | 实时：站点没有这个类型时，把作品的类型一起发过去（非内置类型）。 |
| `--data` | 实时，带实时查询的数据看板：它的数据也一起发出，所有能打开它的人都能看到。只能由你本人决定。 |

`--site local` 分享到本网络，不会提问。`--update`、`--stop`、`--status` 和 `--refresh` 不能和 `--sync`、`--access`、`--role`、`--no-copy`、`--copy`、`--auto`、`--with-type`、`--data` 一起用。`share <id> --status` 按固定顺序列出作品在每个已开启站点上的情况：方式、链接、访问级别和状态（`shared`、`working`，或带原因的 `failed`），没有分享的站点会写出可以怎么分享（或为什么不能）；加 `--site` 时只列那个站点。`--stop` 会结束那里的分享：快照的链接立刻失效，实时分享则变回只在本机。

### 把分享换成另一种方式

在两种都支持的站点上，分享可以换方式而保留链接。这件事由这台电脑来做，前提是你同意：用另一个 `--sync` 运行分享命令。它会说明将发生什么，并问 `Turn it? [y/N]`（`--yes` 替你回答）。

```bash
open-artifacts share <id> --site official --sync live       # 快照变成实时作品
open-artifacts share <id> --site official --sync snapshot   # 再变回来
```

- **快照变实时。** 作品发布到站点：站点上的副本成为原件，文件夹成为工作副本。然后告诉分享服务，快照的链接现在指向实时作品（`live_url`）：打开旧链接的人会到达实时作品。快照的自动更新随之停止。站点上只显示一份分享，即实时的那份，并注明快照链接会跳转到它。早于这项功能的分享服务无法跳转：实时分享照样成立，快照链接继续显示快照，命令会说明这一点（不再需要时停止那个快照）。
- **实时变快照。** 依次：先从站点取回最新内容，作为快照的新版本发出（原来没有快照就新建一个），快照链接不再跳转，最后把实时作品从站点上撤下，连同它在那里的评论和被分享给的人。任何一步失败就停在那里：命令会说明已经做了什么，实时作品保留，快照链接绝不会指向一个已不存在的作品。问题解决后再运行同一条命令即可。
- 停止一个由快照变来的实时分享会两样都停：先停快照链接，再撤下实时作品。
- 站点不再允许你的账号实时分享时（方案变了），什么都不会自动改变。站点把作品设为只读；`share --status` 和分享面板会说明，并提供变回快照（上面的命令）或升级。

### 在这台电脑上决定谁能打开实时分享

谁能打开实时作品由站点决定：它的通用访问级别、链接、被分享给的人。站点允许这台电脑修改时（站点提供这项功能，而且你批准这台电脑时同意了），分享面板会在这里显示并修改它，`share <id> --site <site> --access … --role …` 也会在第一次分享时设置它。在站点提供这项功能之前连上的电脑需要重新连接：面板会显示**重新连接**，命令行是

```bash
open-artifacts site login <site>
```

它会请你再次批准这台电脑（返回 `scope_missing` 也是这个意思）。在你重新连接之前，已发布的东西保持关联、照常同步；谁能打开它请到站点上修改。

### 旧命令仍然可用

站点出现之前的命令仍然可用，行为不变。每个都有新写法：

| 旧写法 | 新写法 |
| --- | --- |
| `open-artifacts account login` / `logout` / `status` | `site login official` / `site logout official` / `site status official` |
| `open-artifacts share <id>`（不带 `--site`） | `share <id> --site <site> --sync snapshot`。旧写法总是做快照：默认站点支持快照时发到默认站点，否则发到官方站点。 |
| `open-artifacts share <id> --update` / `--stop` / `--status` / `--refresh` | 同样加上 `--site <site>` |
| `open-artifacts share <id> --auto on\|off`、`--copy` / `--no-copy` | 同样加上 `--site <site>` |
| `share list [--all]` | 暂无新写法：用旧写法。 |
| `open-artifacts remote add <name> <url>` | `site add <url> --name <name>` |
| `open-artifacts remote list` / `status` / `remove <name>` | `site list` / `site status` / `site remove <site>` |
| `open-artifacts remote default <name>` | `site default <site>` |
| `open-artifacts remote auto on` / `off` | `config set sharing.autoShare auto` / `manual` |
| `open-artifacts publish <id>` | `share <id> --site <site> --sync live` |
| `open-artifacts unpublish <id>` | `share <id> --stop --site <site>` |

旧命令和新命令是同一回事：用 `remote add` 添加的站点会出现在 `site list` 里，用 `publish` 做的分享会出现在 `share <id> --status` 里。旧的设置键见[设置](#设置)。

### 默认站点

**默认站点**是没指定站点时用的那个：`open-artifacts share <id>`，以及[自动分享](#自动分享)。`site default <site>` 选择它，`site default --clear` 表示你要**不设默认站点**（`local` 不能当默认站点）：之后每次分享都要指定站点。你还没选过时，默认站点是安装预设指定的那个（`OPEN_ARTIFACTS_DEFAULT_SITE`），否则在官方站点开着时是官方站点，否则是唯一一个开着的已添加站点。如果一个都没有，`share` 会说 `No site to share to: name one`（用 `--site <site>`）。在 Desktop 里，也可以用[站点切换按钮](#在-desktop-里管理站点)选择。

### 关闭站点

```bash
open-artifacts site disable <site> [--stop-shares]
open-artifacts site enable <site>
```

被关闭的站点（`sharing.sites.<name>.enabled: false`）暂时不再使用：不会再往那里分享新东西，所有要分享到那里的命令都会被拒绝（`site_disabled`）。之前分享在那里的东西**仍然保持分享**，也不会被藏起来：它仍然出现在 `share <id> --status` 和 `share list --site <site>` 里，`share <id> --stop --site <site>` 仍然能停止它。`--stop-shares` 会先停止这台电脑在那里的所有分享，再关闭站点；停不掉的会被点名，站点照样关闭。关闭默认站点会忘掉你的选择，默认站点按你没选过时的规则来定。安装预设把官方站点关掉的电脑（`OPEN_ARTIFACTS_OFFICIAL_SITE=0`）不能在这里把它重新打开。

### 移除站点

`open-artifacts site remove <site>` 把你添加的站点从列表里去掉，让这台电脑退出登录，并忘掉它提供什么。内置站点会被拒绝（要关闭 `official`，用关闭）。这台电脑在上面有快照的站点会被拒绝并点名那些作品：先停止它们。通过 Link 连接、上面还有已发布作品的站点也会被拒绝，除非加 `--force`，这会让它们变回只在本机（和 `remote remove --force` 一样）。[自动分享](#自动分享)开着时移除默认站点，会关掉自动分享，命令会说明这一点：现在成为默认的站点不会在你没决定的情况下开始收到每个新作品。首页的“设置 → 分享”在移除之前和之后也会这样说明。

首页的“设置 → 分享”列出各个站点、它们提供什么，以及这台电脑以谁的身份登录：两种方式都支持的站点，两种方式登录的账号不同时，每种方式各占一行。只登录了其中一种方式时，这一行会提供**登录以使用实时**（或“登录以使用我更新的版本”），这是单独的一次批准，实时要在站点的实时地址上批准。

### 自动分享

把 `sharing.autoShare` 设为 `auto` 后，之后创建的每个作品都会在后台自动分享到默认站点，前提是该站点支持实时分享；在此之前做的作品保持原样。`manual`（默认）只分享你分享的东西。它就是以前的“自动发布新作品”（`remote auto on`）：

```bash
open-artifacts config set sharing.autoShare auto
```

在作品到达之前，作品分享面板上默认站点的卡片会说明它正在自动分享，或者上一次尝试失败了以及原因；之后会自动再试。

## 第一次分享前：登录

```bash
open-artifacts account login            # 在浏览器里打开分享服务，在那里批准这台电脑
open-artifacts account login --no-browser   # 改为打印地址和验证码
open-artifacts account status           # 这台电脑以谁的身份登录（--json 看详情）
open-artifacts account logout           # 在本机忘掉登录，并在服务那边吊销
```

登录按电脑算。服务发的令牌保存在 `~/.agents/open-artifacts/share-accounts.json`（权限 `0600`）；它不会被打印、写进日志，也不会由任何路由返回。服务说它已失效（你在账号里吊销了这台电脑）时，它会被忘掉，`account login` 会重新请求。

`account login`、`logout` 和 `status` 是 `site login official`、`site logout official` 和 `site status official` 的旧写法；其他站点用 `site login <site>`（见[站点](#添加站点登录)）。

## 分享

```bash
open-artifacts share <id|url>
```

第一次分享时，命令先说明会发送什么、哪些不会发送，再问 `Share it? [y/N]`：

- **发送：**导出时会带上的那些文件。其中的上传文件（`_blobs/` 里的图片、视频、数据文件）放在页面请求它们的网页地址 `_blob/<id>` 上，并带上媒体类型；其他文件都放在各自原来的路径上。
- **不发送：**版本历史、评论、agent 的通道（`_agent/`）、所有点开头的文件（`.artifact.json`、`.gitignore` 等），以及网页无法提供的名字（`_share/` 这类保留目录、会落到同一个地址的两个文件）。命令会数出并列出它们。
- 大小会和服务的限额比较；服务不收的类型会在发送任何东西之前被拒绝。比服务所有查看器都新的版本，用它最新的查看器显示，所以新版本发布当天就能分享。

`--yes` 替你回答（在没有终端可以提问的地方，这是唯一的分享方式）。上传会显示进度，命令最后给出链接。

| 选项 | 含义 |
| --- | --- |
| `--no-copy` / `--copy` | 是否允许看的人把它复制到自己的 Open Artifacts（页面上的[复制一份](#复制分享出来的作品)）。 |
| `--auto on` / `--auto off` | 你停止修改作品或它的标题 30 秒后自动更新分享，最多每分钟一次。默认关闭。 |
| `--update` | 现在发送一个新版本。只上传改过的文件，其余的服务会保留。 |
| `--status` | 显示链接、上次更新时间和设置。分享被服务下架时，会重新询问服务，说明原因以及是否已经恢复：已经恢复上线的，会重新算作在原链接分享。 |
| `--refresh` | 从服务重新读取这个分享。 |
| `--stop` | 停止分享：链接立即失效，服务上的副本被删除。 |
| `list [--all] [--json]` | 你在服务上的分享，最新的在前（`--all` 连已停止的也列出）。 |

每次更新都会发送作品当前的标题。给作品改名（编辑详情）也算改动：分享面板会出现“立即更新”；打开自动更新时，新标题会自己发上去，没有文件变化时不产生新版本。如果发送过程中有文件变了，更新会重新开始一次；第二次又变，就以 `conflict` 结束，你再运行一次即可。

打开 `--auto on` 后，daemon 监视这个文件夹和作品的标题，一次只发一个更新。被分享的内容没变时跳过；不管改得多频繁，每个作品每分钟最多开始一次更新；每次失败后等得更久（最长 30 分钟）；服务说更新太频繁（`rate_limited`）时，至少等到它给的 `retry-after` 之后再试，只有连续几次都这样才在状态和分享面板里显示，并说明下次什么时候再试（手动“立即更新”会直接显示这条提示）；遇到等待也解决不了的失败（已退出登录、分享在服务那边被停止、太大、超出配额）就不再重试：`share <id> --status` 会说明原因。daemon 重新启动时，在它停着期间文件或标题有变化的分享会被更新。

### 分享被服务下架时

分享服务可以下架一个链接（比如收到举报之后）。分享面板和 `share <id> --status` 会说明这件事和服务给出的原因；这台电脑会记住它，重启后也不丢，直到这个作品再次被分享。服务会把分享的文件保留一段时间（官方服务是 90 天），所以可以恢复这个分享：

- **恢复时文件还在：** 原来的链接立即重新可用，还是同一个版本。这台电脑下次询问服务时（`share <id> --status`、`share <id> --refresh --site <site>`，或再次分享这个作品），会把这个分享收回来：作品重新算作在原链接分享，原来开着的自动更新重新打开，之后的更新都发到这个分享上。再次分享会给这个分享发一个新版本，链接不变。如果服务上的版本不是这台电脑最后发的那个（另一台电脑更新过），作品会显示为之后有改动。
- **恢复时文件已经没了：** 链接一直不可用，直到你再次分享这个作品（`open-artifacts share <id>`，或面板里的“分享”）。这会把文件发到同一个分享上，原来的链接重新可用。`share <id> --status` 会说明是这种情况；这台电脑没看到分享被下架时也一样（下架和恢复都发生在这边没有询问的时候）：这时作品会显示为不再分享、被下架过、已经恢复。

如果服务没有恢复它，再次分享会得到一个新链接。在别处停止的分享（在服务的网站上或另一台电脑上）再次分享时总是得到新链接。

作品如果在分享到这个服务的快照文件夹里，发现它被下架后，那边的文件夹共享就不再放它（文件夹卡片把它列在**不随文件夹分享**里）。恢复时文件还在、分享被收回后，它会回到这些文件夹里，文件夹立即连同它一起发送，用的还是同一个分享。发送这样的文件夹之前，会先就因此不放的作品询问服务，所以期间已恢复的分享会随文件夹一起发出：没有自己页面的作品，如果文件夹发送时不带它，服务那边的分享就会结束。

### 共享文件夹里的作品

放在已分享到某个站点的作品库文件夹里的作品，会随文件夹分享到那里。它的分享面板和 `share <id> --status --site <site>` 会列出这些文件夹。随文件夹上传的作品**没有自己的页面**：它的地址是在第一个共享文件夹里的那个，它自己的链接答 404。作品库（删除它时提醒这个地址仍能打开）和 agent 的 `delete` 回答给的也是这个地址；`share list` 在链接的位置印 `(in shared folders only)`。

在分享面板里那个站点的卡片上：

- 地址下面有一行**在文件夹「…」里**（那里不止一个共享文件夹放着它时，后面还有**（还有 N 个）**）。在浏览器里的首页上，点它会在作品库里打开那个文件夹；在有自己一套作品切换方式的应用里，它只是文字。
- 快照有一个开关**独立链接**：打开时，它除了在文件夹里，还有自己的链接；关掉时，只能从所在的文件夹打开。实时分享没有这个开关。
- **停止分享**会先问。有自己链接的，可以选**全部停止**（链接失效，并离开那里的文件夹分享）或**留在文件夹里**（只停掉它自己的链接）。只能从文件夹打开的、以及实时分享的，只有**全部停止**，并说明它也会离开那里的文件夹。

把它放进文件夹或拿出来，用作品库的**移动到**：分享面板里没有选文件夹的地方。

```bash
open-artifacts share <id> --own-link on [--site <site>]        # 另外给它一个自己的链接
open-artifacts share <id> --own-link off [--site <site>]       # 回到：只在它的文件夹里
open-artifacts share <id> --stop --keep-in-folders [--site <site>]   # 停掉它自己的链接，仍留在文件夹里
open-artifacts share <id> --stop [--site <site>]               # 彻底停止：此后文件夹都不再放它
```

更新它、自动更新和复制，都和普通分享一样。

## 复制分享出来的作品

分享允许复制时，它的页面上有**复制一份**（英文界面是 Make a copy）。它给出一段简短的提示，让人粘贴到装有 Open Artifacts 的 agent 应用里；提示里带着这个分享的复制链接 `https://openartifacts.net/a/<id>/copy`。agent 用它做出副本（`Artifact {action: "import", source: "<复制链接>"}`），副本会为用户打开。没装 Open Artifacts 的人，也可以在“复制一份”里把文件下载为 `.zip`。

不用 agent，也可以在首页（`open-artifacts open`，也就是 Open Artifacts Desktop 首页标签里的那个作品库页面）做副本：点**从链接导入…**（在作品库顶部的 **+** 菜单里；Desktop 里在标签栏的 **+** 菜单里，还有**文件 > 从链接导入…**），填上复制链接或分享页本身的地址，再点**复制一份**，副本就放进你的 Open Artifacts 文件夹并打开。claude.ai 上分享的设计画布、幻灯片、设计系统或网页的链接也可以填（见[设计](types/design.zh-CN.md#把-claudeai-上的设计搬过来)、[幻灯片](types/slides.zh-CN.md#把-claudeai-上的幻灯片搬过来)、[设计系统](types/design-system.zh-CN.md#把-claudeai-上的设计系统搬过来)、[网页](types/page.zh-CN.md#把-claudeai-上的网页搬过来)）。在页面上（不在任何输入框里）粘贴这样的链接，或者把它拖到页面上，会打开同一个对话框并填好链接；不点“复制一份”就不会复制。副本做不成时，对话框里会说明原因；如果对话框已经关了，就用一条提示说明。副本有内容没带过来时（比如 claude.ai 上已经没有的素材），对话框会在打开副本之前先说明少了什么，点**打开**再打开它。

在[作品库文件夹](library.zh-CN.md)里发起复制，下载期间切到别处也不会改变目标目录。需要共享副本时，作品库会先请你确认。取消移动后，新作品留在最上层。下载期间关掉对话框可以继续浏览，稍后再打开副本。

在命令行里：

```bash
open-artifacts import https://openartifacts.net/a/<id>/copy               # 放进你的 Open Artifacts 文件夹
open-artifacts import https://openartifacts.net/a/<id> --folder ./deck    # 分享页面本身的链接也可以
```

- 副本是这台电脑上的一个新作品，有自己的 id。分享的东西一样都不带过来（没有指回去的链接、没有历史、没有评论），副本也不是分享状态：改它不会改动网上的任何东西。
- 它用分享当前的文件做成，以分享服务提供的为准。每个文件的大小和 sha256 都会和分享的文件清单核对，任何失败（文件对不上、链接不再响应、副本超出大小限制）都不会写下任何东西。
- 这台电脑上得有能打开它的类型：没有那个类型时副本会被拒绝（`type_missing`）。
- 所有者关闭了复制（`copy_not_allowed`）、分享已停止（`not_found`）或分享服务下架了它（`removed`）时，会被拒绝。
- 制作副本不需要账号，也不需要登录。发给服务的只有请求本身：没有令牌，没有 cookie。任何 `https` 的分享服务都可以；只有本机（`localhost`、`127.0.0.1`）可以用 `http`。

`open-artifacts import` 和首页的“从链接导入”还接受 claude.ai 上分享的设计画布、幻灯片、设计系统或网页的链接，这不经过分享服务：见[把 claude.ai 上的设计搬过来](types/design.zh-CN.md#把-claudeai-上的设计搬过来)、[把 claude.ai 上的幻灯片搬过来](types/slides.zh-CN.md#把-claudeai-上的幻灯片搬过来)、[把 claude.ai 上的设计系统搬过来](types/design-system.zh-CN.md#把-claudeai-上的设计系统搬过来)和[把 claude.ai 上的网页搬过来](types/page.zh-CN.md#把-claudeai-上的网页搬过来)。

## 设置

作品分享到哪里记录在你自己的设置文件（`~/.agents/open-artifacts/settings.json`）的 `sharing` 里。项目的设置文件不能设它（`config list` 会把它列为被忽略）：仓库没资格添加站点或打开分享。

| 键 | 默认值 | 含义 |
| --- | --- | --- |
| `sharing.enabled` | `true` | `false` 在这台电脑上关闭分享到网上：不再往任何站点新分享或更新，自动分享也停止，分享面板不再提供它，已分享的仍然有效。你仍然可以停止它（`share <id> --stop` 或面板里的“停止分享”）、查看它（`share list`）和重新读取（`--refresh`）。本网络上的分享不受影响。 |
| `sharing.defaultSite` | 未设置 | 没指定站点时用的站点：站点名，或 `official`。未设置时见[上文](#默认站点)。`""`：不设默认站点，每次分享都要指定站点（`site default --clear`）。 |
| `sharing.autoShare` | `manual` | `auto`：之后创建的每个作品都自动分享到默认站点（[见上](#自动分享)）。`manual`：只分享你分享的东西。 |
| `sharing.sites.<name>.url` | | 只支持快照的站点的地址，或自身地址与 Link 端点不同的 Link 站点的地址。（通过 Link 连接的站点，Link 地址在 `remotes.json` 里；`official` 没有这一项。） |
| `sharing.sites.<name>.enabled` | `true` | `false` 关闭这个站点（[见上](#关闭站点)）。 |
| `sharing.sites.<name>.agentMayPublish` | `false` | `true` 允许 agent 发布到这个站点：它的 `Artifact {action: "share", url, cloud: "<name>"}`，以及[只有你能分享](#只有你能分享)里的命令。默认关闭：只有你能分享。用 `open-artifacts site <name> --agent-may-publish on\|off` 设置。 |
| `sharing.sites.<name>.addedAt` | | 你添加它的时间（ISO），用于站点的固定排序。 |

```bash
open-artifacts config set sharing.enabled false
open-artifacts config set sharing.defaultSite work
open-artifacts config set sharing.autoShare auto
open-artifacts config unset sharing.defaultSite
```

`config set` 接受 `sharing.enabled`、`sharing.defaultSite` 和 `sharing.autoShare`；站点本身用 `open-artifacts site …` 添加和修改，`agentMayPublish` 用 `open-artifacts site <name> --agent-may-publish on|off`（`site list` 里显示为 `agents may share`，`site status` 里也会写）。`config list` 会列出这三个键和每个值的来源。

### 旧键

有站点之前的键仍然会被读取，所以已有的安装、旧版应用和你自己的文件照常工作。新键优先于它取代的旧键；不会改写任何东西：你修改设置时，daemon 写入新键，旧键保持原样。

| 旧键 | 现在 | 怎么读 |
| --- | --- | --- |
| `share.enabled` | `sharing.enabled` | `sharing.enabled` 未设置时读它。`config set share.enabled` 写入的是 `sharing.enabled`。 |
| `share.endpoint` | `sharing.defaultSite` 和一个站点 | 分享服务。不是官方地址的，会被读成以其主机名命名的站点，并在你还没选默认站点时作为默认站点。`config set share.endpoint <url>` 让这个地址成为默认站点：官方地址对应官方站点，否则是你在该地址上已有的站点，否则新建一个。`config get share.endpoint` 给出没指定站点时快照发往的站点地址。 |
| `cloud.default` | `sharing.defaultSite` | 新键未设置时读它。`remote default` 写入的是 `sharing.defaultSite`。 |
| `cloud.publish` | `sharing.autoShare` | 新键未设置时读它。`remote auto on\|off` 写入的是 `sharing.autoShare`。 |
| `remotes.<name>.agentMayPublish` | `sharing.sites.<name>.agentMayPublish` | 新键未设置时读它。 |

`config unset sharing.enabled` 和 `sharing.autoShare` 还会同时去掉 `share.enabled` 和 `cloud.publish`，这样旧值不会回来。安装时可以预设默认站点，也可以让一台电脑上的所有人都没有官方站点（`OPEN_ARTIFACTS_DEFAULT_SITE`、`OPEN_ARTIFACTS_OFFICIAL_SITE=0`，放在环境变量或 `preset.json` 里；见[连接你的电脑和 Agent](connecting-agents.zh-CN.md#提前配置电脑)）；你在设置里选的优先于预设。

## 删除已分享的作品

删除会把作品移到回收站并保留它的文件夹，所以还能恢复；它的链接仍然有效。删除确认、撤销条和 agent 收到的答复都会说明这一点。要撤下链接，先停止分享，或者之后到分享服务的网站上停止（管理所有分享）。恢复作品后，它的分享会接着生效。

## 只有你能分享

分享到网上就是公开这个作品，所以只能由你决定。在 agent 的会话里，这些会被拒绝：`account login`、`site add`、`site login`、`site logout`、`site remove`、`site default`、`site enable`、`site disable`、`site <name> --agent-may-publish`、`share`（分享、更新、停止、换成另一种方式或改设置，带不带 `--site` 都一样），以及对 `sharing` 各键的 `config set`。这些可以用：`site list`、`site status`、`share <id> --status`、`share <id> --refresh` 和 `share list`。唯一的例外是：对你设了 `agentMayPublish` 的站点，发布实时分享时，仅对那个站点，agent 的 `share <id> --site <site>` 和 `--stop` 可以通过；作品的类型（`--with-type`）和数据看板的数据（`--data`）永远不行。agent 的工具没有其他分享的办法。daemon 对来自 agent 和其他网页的同样请求（`sites.*`、`shares.*` 路由）也会拒绝，并把每次分享、更新、停止、设置修改、登录、退出和站点变更作为一行 `audit:` 写进日志，注明是谁发起的。

## 给 agent

- 你不能把作品分享到网上，也不要尝试（没有工具能做；CLI 在你的会话里会拒绝）。新写法也一样：`open-artifacts site add | login | remove | default | enable | disable`、`open-artifacts share <id> --site <site>`，以及修改 `sharing` 设置，都由用户本人来做。旧的 `publish`、`unpublish`、`remote` 和 `account login` 也是。
- 用户想要网页链接时，告诉他们在作品页面上用**分享 → 任何拿到链接的人**，或者在自己的终端里运行 `open-artifacts share <id>`（还没登录的话先运行 `open-artifacts site login official`；`account login` 是旧写法）。
- 分享返回 `scope_missing`，表示这台电脑需要重新连接站点：由用户运行 `open-artifacts site login <site>`。返回 `upgrade_required`，表示用户在那里的方案不包含这项功能：告诉用户，并给出错误里带的地址（`current.url`）；不要换别的办法。
- 删除已分享的作品不会撤下它的链接：删除的答复会说明（`web_share`）。告诉用户；只有他们能停止它。
- 你可以读取状态：`open-artifacts share <id> --status --json`（作品在每个站点上的分享情况）、`open-artifacts site list --json`（站点以及各自提供什么）、`open-artifacts share list --site <site> --json`。
- 用户给你的复制链接（`https://…/a/<id>/copy`，或分享页面的链接 `https://…/a/<id>`）是别人分享的作品：`Artifact {action: "import", source: "<链接>"}` 会在本机做一份副本并为用户打开。制作副本不会分享任何东西。
