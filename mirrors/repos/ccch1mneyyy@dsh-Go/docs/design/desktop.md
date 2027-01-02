# DSH Go 桌面版

装上就是一台主机：找到或装好这台电脑上的 DSH、Claude、Codex、agy 等 Agent，手机扫一下码就连上，几台设备上的 Agent 可以进同一个群（[蜂巢](agent-hive.md)）。和手机 App 是同一份 Flutter 代码，当前支持 **Windows（x64）**、**macOS（13 及以上，Apple 芯片与 Intel）** 与 **Linux（x64）**。

## 三块

| 块 | 在哪里 | 管什么 |
|---|---|---|
| 主机 | `runtime/agent-host`（[独立 Agent 主机](agent-host.md)），随桌面版自带 Node 22.24.0（Windows `data/node/node.exe`、Linux `data/node/node`、macOS `Contents/Resources/node/bin/node`） | 起 Agent、记会话；新增：找到并启动 DSH、网关 |
| 网关 | 主机里的 `lib/gateway/` | 配对、认设备、加密、把连接送到主机和 DSH |
| 界面 | `app/`，共享桌面壳在 `app/lib/desktop/`，原生宿主在 `app/windows/`、`app/macos/` 与 `app/linux/` | 标题栏、托盘、宽屏布局、首次设置、配对 |

关掉窗口主机照跑；界面只是它的一个客户端，和手机一样。

## 一种电脑，两种到法

`HostKind.computer` 指一台有主机的电脑，`HostRef.computer(id)`。这台电脑的 id 是 `this`，配对过的电脑用它的公钥指纹。两者的区别只在怎样到达：

- 这台电脑：读 `~/.dsh-go/agents/host.json`，直接连 `127.0.0.1`。没装就从 App 自带的文件装上并启动。
- 配对的电脑：经过网关的加密连接，在本机开一个转发端口。

到达之后走的是同一套 HTTP 和 WebSocket 接口，所以对话、Agent、蜂巢不区分它们。

DSH 是可选的：`GET /dsh-go/v1/dsh` 说它在不在；`POST {"action":"start"}` 找到并启动（`dsh web --host 127.0.0.1 --port 0 --no-open --patch <数据目录>/dsh/hive.yml`，复用已连接[蜂巢插件](agent-hive.md#webdsh-加入蜂巢)的用户实例），回 `{v:1, installed, version, running, port, token}`；`{"action":"install"}` 装上。没有 DSH 的电脑照样能用其他 Agent。托管 Web 启动不改用户的 DSH 设置和密钥。

Windows 首次扫描和本机 Agent 页还会检测 [DSH NEXT](https://github.com/anywhere-labs/dsh-desktop/tree/master/dsh-desktop-next#browser-and-lan-access)。在当前用户的 Programs、系统的 Program Files 下检查 `DSH NEXT/DSH NEXT.exe`，自选目录可用 `DSH_GO_HARNESS_HOME` 指向包含该程序的目录。点「直连」后，在 NEXT 设置开启浏览器访问，复制本机登录链接并用粘贴按钮填入。确认后走已有的 DSH Web 直连流程，只保存会话凭据。扫描不会运行 NEXT、读取登录链接或把它算成可启动的独立 CLI，也无需打开局域网访问。

[官方 DSH Desktop 加入蜂巢](agent-hive.md#官方-dsh-desktop-加入蜂巢)由用户单独启用。该成员的会话在官方 Desktop 内运行，DSH Go 通过蜂巢收发任务和审批，点击会话会提示到官方 Desktop 中查看。

## 网关

### 连接

一条可靠的字节流（局域网 TCP、跨网自建零知识盲中继 [`dsh-go-relay/1`](gateway-relay.md)，或经中继带内协商升级的 WebRTC P2P 数据通道），里面是 `u16` 大端长度加一条 Noise 消息。握手用 `Noise_IK_25519_ChaChaPoly_SHA256`，prologue 是 `dsh-go-gateway/1`：发起方事先知道主机的公钥，双方的长期密钥就是身份，没有账号。普通重连时若同时配置了局域网地址与中继，发起方先给局域网短暂领先窗口再与中继竞速，只允许胜出路径发送激活 ping；一次性配对时严格先试局域网再回落中继，避免双路抢耗配对口令。

握手的两条消息各带一段 JSON：

| 方向 | 内容 |
|---|---|
| 发起 → 主机 | `{v:1, name, platform, pair?, caps?}`，`pair` 是配对口令，`caps` 为可选能力列表（如 `["p2p"]`） |
| 主机 → 发起 | `{v:1, name, id, platform, version, token, caps?, iceServers?}`，或 `{v:1, error}`，然后关闭 |

`error` 是 `unknown`（没配对过或已移除）、`expired`（口令过期或用过）、`version`。`token` 是主机 HTTP 接口的令牌，只在加密连接里给。

发起方握手一完成就发一个 ping；主机收到第一条能解开的传输消息后才把它当作已连上，所以重放录下的握手消息顶不掉在线的连接。

握手之后每条消息是 `u8 类型 + u32 大端流号 + 内容`：

| 类型 | 名字 | 内容 |
|---|---|---|
| 0 | open | `{service}`：`agents`（主机自己的端口）、`dsh`、`hive`、`p2p`（经中继连接时的带内 WebRTC 信令流） |
| 1 | data | 字节 |
| 2 | end | 这一侧写完了 |
| 3 | reset | 出错或不要了，内容是原因 |
| 4 | credit | `u32`，再允许对方在这条流上发这么多字节 |
| 5 / 6 | ping / pong | 流号 0 |

发起方开的流用奇数，主机开的用偶数。每条流起始额度 256 KB，收的一方消化后归还。20 秒没有任何消息就 ping，再过 20 秒没回应就断。一条慢的流不能拖住别的流。

### 配对

主机生成口令，5 分钟有效、只能用一次，二维码和可复制的链接是同一个东西：

`dshgo://pair?v=1&k=<公钥 base64url>&s=<口令 base64url>&n=<名字>&a=<ip:port>,<ip:port>[&r=<中继 URL>]`

`a` 与 `r` 至少存在其一：局域网配对只带 `a`，开启自建中继后附带规范化 `http(s)://` 地址 `r`（纯中继链接可省略 `a`）。扫码的一方先依次试局域网地址，不通再走 `r` 中继，把口令放进握手（若自建中继启用了 `RELAY_TOKEN`，客户端提示输入访问令牌并仅存于本机安全存储）。成功后双方互相记住公钥（以及可选中继地址），以后只认公钥。任何一方都能移除对方，移除后马上断开并清理对应中继令牌。

主机默认不对外监听。第一次打开配对页才开始监听，配对过设备就一直开着；移除最后一台设备就关掉。

环境变量 `DSH_GO_GATEWAY_HOST` 改网关监听的地址（默认所有网卡）。自动化验收和测试设成 `127.0.0.1`：只在本机回环上监听，Windows 防火墙不会弹窗，也不会留下规则。设了它手机当然连不上，所以只用于不需要手机的运行（`tooling/desktop/run-real.ps1`、`app/test/desktop/`）。

### Windows 防火墙

网关第一次真的在局域网上监听时，Windows 会为没有规则的程序（随包带的 `node.exe`）弹出“允许通过防火墙”。放行要管理员确认；关掉或取消会留下阻止规则，从此手机在同一个 Wi-Fi 里找不到电脑，而电脑上一切正常，这是最难查的一种失败。回环地址不触发它。

方案（按程序加一条规则，不按端口：端口会变，程序规则也不把别的东西放进来）：

1. **别让系统来问。** 安装包（以后做）安装时加规则；没有安装包时，第一次打开配对页、监听之前，界面用一句话说明：“要让同一个 Wi-Fi 里的手机找到这台电脑，Windows 需要允许 DSH Go 的主机接入局域网，要你确认一次。”同意才提权执行 `netsh advfirewall firewall add rule name="DSH Go 主机" dir=in action=allow program="<安装目录>\data\node\node.exe" profile=private enable=yes`（程序规则同时覆盖 TCP 和 47115 的 UDP 发现）。只放“专用网络”，公用网络（咖啡馆）不放，手机在那里连不上，页面直说原因。
2. **探测不需要提权，已实现。** 主机在 Windows 上开始监听后读一次防火墙：`GET /dsh-go/v1/gateway` 多一个 `firewall`：`allowed`（有放行规则）、`blocked`（有阻止规则，它压过放行）、`missing`（没有规则）、`null`（不是 Windows、只在回环上监听或查不到）。界面据此：`missing` 显示第 1 点的那句话和按钮；`blocked` 说“Windows 里有一条阻止规则”，同一个提权步骤先删旧规则再加；`allowed` 什么都不说。
3. **拒绝了也能用。** 不同意提权，电脑照常用，只是手机连不上，配对页保留那句话，不反复弹。
4. **更新和卸载。** 规则按 `node.exe` 的路径，安装目录变了要重加；卸载删规则。
5. **没选的做法**：全局打开某个端口（范围更大）；让用户自己去防火墙设置里点（会点错）；总是监听回环加中转（局域网直连是这个产品的第一条路）。

待做：提权那一步（要界面上的同意和一个提权的小程序）、安装包里的规则、界面上的那句话。

### 找回来

电脑换了地址时，App 向局域网广播 `{"dshgo":1,"find":"<公钥 sha256 前 16 位 hex>"}`（UDP 47115），认得自己的主机单播回答 `{"dshgo":1,"here":"…","port":n}`。回答只是线索，身份仍由握手确认。拨号出去的电脑连不上时也这样问（子网广播地址和 255.255.255.255），握手成功后才记下新地址。

### 电脑之间

两台电脑配对后直接连一条 `hive` 流（每行一个 JSON 的蜂巢帧，放行规则和经手机时相同：`hive`、`t/…`、`to/…`），手机不在也能一起干活。手机连着两台电脑时可以替它们牵线：向一台要配对链接，交给另一台的 `POST /dsh-go/v1/gateway {"action":"join","link","relayToken?"}`。若对端通过自建中继可达，重连时同样先试局域网与 UDP 发现，失败后自动回落中继。

### 接口

`/dsh-go/v1/gateway`，只给持有主机令牌的一方：

- `GET` → `{v:1, id, name, listening, port, addresses, firewall, relay: {enabled, url, hasToken, status: "off"|"connecting"|"connected"|"error", error}, pairing: {link, expires}|null, devices: [{id, name, platform, kind: "app"|"computer", online, path: "lan"|"p2p"|"relay"|null, lastSeen}]}`（`relay` 永不回传令牌明文）
- `GET ?watch=1` → 同样内容的 SSE，变了就发
- `POST {"action":"pair"}`、`{"action":"cancel"}`、`{"action":"join","link","relayToken?"}`、`{"action":"rename","name"}`、`{"action":"remove","id"}`、`{"action":"firewall"}`、`{"action":"relay","enabled?","url?","token?"}`（`url`/`token` 传 `null` 或空串清空，省略则保持不变）

命令行（`dsh-go-agents`）：

- `dsh-go-agents pair [--relay <url>] [--relay-token <tok>] [--json]` — 生成配对链接（可同时配置中继）
- `dsh-go-agents join <link> [--relay-token <tok>] [--json]` — 加入另一台电脑（支持 `&r=` 中继链接）
- `dsh-go-agents relay status | set <url> [--token <tok>] | on | off [--json]` — 查看或配置自建中继
- `dsh-go-agents devices [--json]` — 列出已配对设备与当前连接路径（`lan` / `relay` / `offline`）

中继连接在应用回到前台或切换网络后若仍可用，客户端会重新尝试局域网。当主机和 DSH 进程均在运行、数据连接仍在重连时，现有健康检查也会触发尝试。若首次 P2P 协商仍在进行，先等它结束。同一时刻只试一路，沿用已配对电脑的地址、局域网发现和握手流程。成功后沿用本地转发端口，切换连接池并重连长连接。尝试失败则保留可用的中继。

### 经中继带内 P2P 直连升级

当连接通过中继建立且双方在握手 JSON 中均声明 `caps: ["p2p"]` 时，发起方在后台自动发起加密带内 WebRTC 升级，不阻塞中继会话的立即使用：

1. 在既有加密中继会话上打开 `p2p` 流，以按行分隔的 UTF-8 JSON（单行上限 128 KiB，每侧最多 64 条 trickle ICE，默认 15 秒超时）交换 `offer`（附合并后的 `iceServers`，来源依次为中继 `ready`、主机握手回包与默认公共 STUN）、`answer`、`ice` 与出错时的 `abort`。
2. 协商有序二进制 DataChannel **`dsh-gw`**；通道上采用与远程传输一致的 `RTCH` 12 字节大端分片协议（`<= 8 KiB` 透传，`> 8 KiB` 按 8 KiB 切块重组），将其封装为标准网关字节流。
3. `dsh-gw` 打开后，在其上重新执行完整的 `dsh-go-gateway/1` Noise IK 握手并发送激活 `ping`；客户端原子切换活跃会话至 `p2p` 并关闭旧中继会话，主机收到首条可解密传输帧后将路径切换为 `p2p`，上层本地转发端口与 `ComputerLink` 在线状态保持不断。
4. 任一环节失败、对方未声明 `p2p` 或超时（含无 `flutter_webrtc` 的鸿蒙端）均静默回退并关闭临时 Peer，不中断当前中继连接。

### 内置 DSH Remote 账号与同密钥统一路由

独立 Agent 主机内置 ds-harness-remote 支持（`/dsh-go/v1/remote-account` GET/POST 与 `?watch=1` SSE）：

- **同密钥统一身份**：主机默认复用网关的 32 字节 X25519 公钥注册 `role:'host'`（仅在 409 / 吊销时轮换），并注册伴随 `role:'client'`（配对受限模式自动降级为 `hostOnly`）。移动端按 `identityKey` 自动合并同一台电脑的已配对条目与 DSH Remote 列表，不再重复显示。
- **桌面 App 控制同账号的其他电脑**：只在「设备」页给主机登录一次，App 跟着登录（`app/lib/desktop/host_sign_in.dart`）。App 自己生成身份密钥，私钥不离开 App；主机用 `register-owned-role` 替它注册一台独立的 `role:'client'` 设备并交回令牌（`POST {"action":"enroll-client","serverUrl","localKey","device"}`）。不复用主机自己的伴随设备，因为刷新令牌会轮换，两处共用会互相作废。主机退出、换账号或换服务器时 App 跟着变；新的登录存好之后才吊销旧设备，注册失败不影响已有的登录。`hostOnly` 或旧主机（状态里没有 `enrollsClient`）不注册。这台电脑按设备 id 和公钥从可控制的列表里去掉。
- **只有本机能拿到令牌**：配对设备都有主机令牌，它们的请求经网关转发后也来自 127.0.0.1，所以这两样都不能证明请求来自本机。`enroll-client` 要同时满足：请求不是从网关专用的回环端口进来的（网关只把 `agents` 流接到那个端口）；来源是回环地址；带着 `host.json`（0600）里的 `localKey`，它不发给任何设备，也不打印。DSH Remote 隧道没有通向这个接口的路。
- **主机的数据目录不经文件功能外露**：`host.json`、账号令牌和网关私钥都在那里。读、列、搜、预览、上传和改指令文件都先认目标是不是这个目录（`agents/host-owned.js`，比较设备号和 inode，不比较写法）。仍可在该目录里开会话，但文件功能在那里一律拒绝。
- **智能路由回落**：已配对电脑优先走网关路径（局域网 → 自建 `dsh-go-relay/1` + 带内 WebRTC P2P）；离线或离开局域网且未配自建中继返回 `unreachable` 时，若同账号下存在同密钥在线 DSH Remote 主机，自动核验相同 32 字节公钥并回落至 DSH Remote（不绕过 `keyChanged` 校验），且无 DSH 引擎时保持 `hasDsh: false`（agents-only 模式正常工作）。
- **多主机并发蜂巢**：客户端 `RemoteAccount` 按主机 ID 维护并发连接池；手机蜂巢可同时接入多台 DSH Remote 主机，桌面「设备」页登录后可一键让同账号下多台其他电脑并发「加入蜂巢 / 移出蜂巢」。

## 界面

参考现有的设计系统（`AppMotion`、`AdaptiveLayout`、`docs/design/polish-guide.md`），克制、信息密度高、不花哨。

- **窗口**：自绘标题栏 40 高，和背景融为一体，右边是系统按钮（macOS 用系统自己的红绿灯，在左边）；最小 880 × 600；记住大小和位置。关闭按钮默认收进托盘，主机继续跑。
- **左栏**（可折叠到 68）：`对话 · 蜂巢 · 设备 · Agent`，下面是会话列表，最底下是正在使用的电脑（`computer_switcher.dart`）：写明是这台还是远程、连接状态，点开在这台电脑、同账号的电脑、已配对的电脑和 SSH 主机之间切换；用着远程电脑时整行着色，折叠后也一样。选中的底色滑过去，不跳。
- **中间**：自己的导航栈，进设置、详情时左栏不动。阅读内容有最大宽度，蜂巢和看板用满。
- **右栏**：对话详情、群的看板。
- **蜂巢宽屏**：左边群列表，中间蜂巢图，右边动态，一屏看全。
- **鼠标和键盘**：悬停有反馈；右键等于长按；`Ctrl+K` 搜索、`Ctrl+N` 新对话、`Ctrl+1…4` 切换、`Ctrl+B` 左栏、`Ctrl+,` 设置、`Esc` 返回（macOS 上是 ⌘）；Enter 发送、Shift+Enter 换行。
- **首次打开**四步：扫描这台电脑（Agent 一个个亮起来，已登录、要登录、可安装）→ 偏好（主题实时预览、开机自启、关闭收进托盘；Windows 与 macOS 上还含自动更新开关）→ 扫码连手机（可跳过；Windows 上含可选防火墙放行卡）→ 开始。不要求先装 DSH 或填 Key。
- **设备页**：左边二维码，右边登录 DSH Remote 后最上面是同账号的其他电脑（`account_computer_row.dart`，「控制」后转到对话，加入蜂巢为次要操作），其下分两组排布——上方为已连设备、双操作条（加入另一台电脑 / 添加 SSH 主机）与 SSH 主机卡片（支持免装 DSH 的仅 Agent 模式与 TOFU 门禁蜂巢开关），下方以「跨网连接」分区展示免登录自建中继卡片（开关、自建中继地址、只写访问令牌与独立部署说明）及可选 DSH Remote 卡片（服务器地址、OAuth / 手机 8 位扫码配对 / 邮箱密码与 2FA 登录、登录后卡片移到最上面）；扫上的一刻二维码化成那台设备。

手机专属的功能（手机操控、悬浮宠物、看屏、系统灵动岛、手机运行环境）在桌面上不出现。

## macOS 桌面端

和 Windows、Linux 共用 `app/lib/desktop/`、独立主机和网关。原生这边是 `app/macos/Runner/`，和 Dart 之间走 Windows 也在用的 `dsh/desktop` 通道（`app/lib/desktop/runner_channel.dart`）。

- **窗口**（`MainFlutterWindow.swift`）：内容铺满，系统红绿灯挪到 40 高标题栏的正中；AppKit 每次重排标题栏（缩放、换深浅色、退出全屏）后重新放一次。盖满整个窗口的页面用 `MacWindowInsets` 给红绿灯让出标题栏的高度，和手机让开状态栏一样；全屏时系统收起红绿灯，这段留白和侧栏键的缩进一起消失。双击标题栏按「系统设置 › 桌面与程序坞」里选的来。
- **关窗与退出**（`AppDelegate.swift`、`window.dart`）：红色按钮和 ⌘W 只收起窗口，点程序坞、菜单栏图标或再次打开都能回来；在全屏里关窗先退出全屏，否则会留下一块黑屏。⌘Q、程序坞、菜单都走同一个 `DesktopWindow.quit()`，先停主机再退。注销、重启和关机直接放行：Flutter 总是先答「取消」再退，系统会当成 App 不同意而停下来。
- **菜单栏**（`app/lib/desktop/macos_menu.dart`、`DesktopMenu.swift`）：整条由 Dart 按 App 的语言给出，切换语言时跟着换。新对话、搜索、设置、四个页面、侧栏、快捷键都在里面；剪切、拷贝这些交给系统，发给有焦点的一方。右上角的图标是单色模板图，点一下出菜单。
- **附件**（`DesktopFiles.swift`）：⌘V 粘贴图片（TIFF 转 PNG）和访达里拷贝的文件，也能把文件拖进对话；剪贴板里同时有文字和图片时按文字粘贴。
- **开机自启**：系统的登录项（`SMAppService`），由登录项打开时不弹窗口。用户在系统设置里关掉过的，App 打不开它，会带用户到那一页。
- **密钥**：存登录钥匙串。插件默认用的「数据保护钥匙串」只收带描述文件签名的 App 的东西，其余一律报 -34018。
- **打开文件**：App、脚本、安装包、描述文件和没有后缀的可执行文件只在访达里显示，不直接打开；没有后缀的可执行文件交给 `open` 会在终端里跑起来。
- **网页**：`webview_flutter` 在 macOS 上不能设背景色，一设就抛错，所以 App 里统一用 `setBackdrop`（`app/lib/ui/web/web_view_background.dart`）；网页卡片要的深浅色、字号、销毁由 `IslandsChannel.swift` 补齐。
- **自带 Node 与 npm**：从访达打开的 App 看不到终端里的 PATH，主机会读一次登录 shell 的环境。装 Agent 时优先用用户自己的 npm，没有才用 App 里的，装到 `~/.local`：往签过名的 App 里写文件会毁掉签名，更新时也会一起丢。不设 `NPM_CONFIG_PREFIX`，nvm 见到它会拒绝工作。
- **应用内更新**（`app/lib/update/macos_installer.dart`）：下载自己芯片的 `.dmg`，核对 SHA-256 与签名，原地换掉 App，退出后自动打开新版。系统不让换时（在磁盘映像里直接运行、装在别人的账号下）改为打开 `.dmg` 手动拖。签名怎么选见 `docs/release.md`。
- **打包与验收**：`tooling/build-desktop-macos.sh` 一次编译，按芯片拆成两个 `.dmg`。`.github/workflows/desktop-macos.yml` 在真的 Mac 上装好并走一遍（`tooling/desktop/macos/smoke.sh`、`probe.sh`），截图在产物 `macos-desktop-screens` 里。

macOS 的防火墙默认关着，打开时系统会自己问一次，所以首次向导和设备页没有防火墙卡片。

## Linux（x64）桌面端

Linux 桌面端与 Windows 共用 `app/lib/desktop/`、独立 Agent 主机和 Noise 网关，原生外壳与系统集成按 Freedesktop / GTK3 规范实现。

### 已支持能力与实现要点

- **GTK3 原生宿主（`app/linux/`）**：可执行文件为 `dsh_go`（`BINARY_NAME=dsh_go`），应用 ID 为 `io.github.ccch1mneyyy.dsh_go`（`APPLICATION_ID`，启动时调用 `g_set_prgname` 与 `.desktop` 的 `StartupWMClass` 对齐，并以 `G_APPLICATION_DEFAULT_FLAGS` 维持单实例——二次启动直接拉起/显示既有主窗口，避免重复实例退出时中断共享的本机 Agent Host）。默认窗口 `1180 × 760`、最小 `880 × 600`；启动底色按 GTK 主题偏好匹配深色 `#1C1F28` 或浅色 `#F0F4FD`（同时设置 `GtkWindow` CSS 与 `FlView` 背景，避免首帧绘制前闪烁）；打包圆角 256×256 `app/linux/runner/resources/app_icon.png` 至 `data/flutter_assets/desktop/app_icon.png` 供窗口与托盘共用；支持 `--minimized` 静默启动（跳过 `first-frame` 自动显示，交由 `DesktopWindow.init` 在托盘不可用时再前台拉起）。GNOME/Wayland 下保留 `GtkHeaderBar` 配合 `TitleBarStyle.hidden` 维持 CSD 阴影，非 GNOME X11 窗口管理器跳过 `GtkHeaderBar` 并始终设置 `GtkWindow` 标题以便清除原生装饰。
- **无边框窗口与主题同步（`app/lib/desktop/ui/desktop_frame.dart`、`app/lib/desktop/window.dart`）**：未最大化时叠加 1px 内描边（`DshSurfaces.chrome.hairline`，缺省回退深色 `white@0.11` / 浅色 `black@0.12`）与 5px 边缘/四角拖拽缩放区（`DragToResizeArea`），最大化时移除以贴齐屏幕边缘且保持子页面状态不重建；`DesktopWindow.syncBrightness` 在 Linux 上将应用明暗主题去重同步至 GTK3（`windowManager.setBrightness`），让 AppIndicator 托盘菜单与系统文件选择框跟随明暗模式。
- **系统托盘与开机自启（`app/lib/desktop/window.dart`）**：初始化托盘前先经 D-Bus 查询 `org.kde.StatusNotifierWatcher` 的 `IsStatusNotifierHostRegistered`，确认桌面存在活跃托盘宿主后再经 `tray_manager`（AppIndicator / `libayatana-appindicator3`）加载 `desktop/app_icon.png`（跳过 Linux 不支持的 `setToolTip` 并隐藏「检查更新」菜单项）；未检测到活跃托盘宿主时保持未就绪，关闭窗口直接退出且 `--minimized` 前台拉起，避免窗口隐入无法唤回的后台。开机自启写入 XDG Autostart 文件：优先 `$XDG_CONFIG_HOME/autostart/dsh-go.desktop`，未设置时回退 `~/.config/autostart/dsh-go.desktop`，在 AppImage 下优先写入持久化环境变量 `APPIMAGE` 路径而非临时挂载路径，以 `<可执行文件> --minimized` 启动，关闭时幂等删除；AppImage 换了新版本文件后，下次打开时自启项会跟着改到新文件。
- **文件打开与下载目录（`app/lib/desktop/native/files_channel.dart`）**：`dsh/files` 使用 `xdg-open` 打开文件，对可执行脚本、二进制与启动器后缀（`.sh`、`.bash`、`.zsh`、`.ksh`、`.csh`、`.fish`、`.desktop`、`.appimage`、`.run`、`.bin`、`.jar`）以及带可执行权限位（`mode & 0x49 != 0`）的无后缀常规文件改为打开其所在目录，避免直接执行 Agent 生成的文件（目录与带普通后缀的文件不受影响）；非零退出码返回 `open_failed`。`saveToDownloads` 统一使用 `Platform.pathSeparator` 拼装路径，当系统下载目录未返回时回退 `$HOME/Downloads`，保存至 `<Downloads>/DSH-Go`。
- **随包 Node、一键运行 AppImage 与 CI**：`tooling/build-desktop-linux.sh` 在 Linux `x86_64` 上默认输出单文件 Type 2 AppImage（`dsh-go-linux-x64-<version>.AppImage`，使用静态 FUSE3 `type2-runtime` `20251108`，无需 `libfuse2`，支持 `--format all|appimage|tar`）与便携 `tar.gz`；内置经 SHA-256 校验的 Node.js `22.24.0`（`linux-x64`，位于 `data/node/node`）及非默认插件依赖库（`libayatana-appindicator3`、`libdbusmenu`、`libsecret-1`），并通过 `patchelf` 将插件与随包库统一设为 `$ORIGIN` RPATH（不污染子进程 `LD_LIBRARY_PATH`）。通过 AppImage 启动时，`tooling/desktop/AppRun` 首次会将内置 Node 原子缓存至 `~/.dsh-go/runtime/node-22.24.0/node` 并经 `DSH_BUNDLED_NODE` 交给 `LocalHost`，防止后台独立 Agent 主机锁住 `/tmp/.mount_*` 或重启后自启失效；未检测到内置 Node 时回落 PATH 上 `node >= 22`（与 Windows 便携包一致不额外内置 `npm`，可选的一键安装 npm 生态 CLI/DSH 仍需系统 `PATH` 上具备 `npm`）。便携 `tar.gz` 另附带 `tooling/desktop/dsh-go.desktop`（声明 `StartupWMClass=io.github.ccch1mneyyy.dsh_go`）与 `tooling/desktop/install-linux.sh`。Ubuntu 22.04（glibc 2.35 基线）构建与产物验收由 `.github/workflows/desktop-linux.yml` 负责。

### Linux 暂不支持项

以下能力在 Linux 上已按平台能力降级或隐藏：

- **剪贴板图片与文件粘贴附件**：普通纯文本粘贴正常工作；`DesktopClipboardReader`（粘贴剪贴板图片或复制的文件）只有 Windows 和 macOS 的原生实现（`dsh/desktop` 通道），Linux 请通过文件选择器添加附件。
- **系统文件拖拽（Drag-and-Drop）**：`DesktopFileDrop` 依赖 Windows 和 macOS 的 `dsh/desktop` 拖拽回调，Linux 暂不支持从文件管理器拖入窗口添加附件。
- **界面提示音**：`dsh/feel` 在 Windows 上通过 `winmm.dll`、在 macOS 上通过 `AVAudioPlayer` 播放 WAV；Linux 上 `probe` 返回 `{haptics: false, sounds: false}`，设置中的声音分区自动隐藏，无提示音。
- **Windows 防火墙 UAC 提权**：仅 Windows 适用；Linux 上 `GET /dsh-go/v1/gateway` 返回 `firewall: null`，首次向导与设备页均不显示防火墙卡片（如本机启用了 ufw/firewalld，请按需放行局域网入站）。
- **应用内自更新**：Linux 暂无应用内安装器，`appUpdateProvider` 中 `checkable` 为 `false`，首次向导第 2 步自动更新开关与第 4 步摘要均不展示该项；升级需下载新版便携包覆盖或从源码重新构建。
