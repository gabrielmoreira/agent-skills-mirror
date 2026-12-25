# 问题反馈到 Tiana 助手

当用户在使用 Tiana 服务、CLI 或技能遇到问题，要求反馈问题、提交报错、联系客服，或在排查受阻时需要由官方协助定位时，通过 `tiana feedback send` 将整理后的诊断上下文提交到 Tiana 助手。

## 网络问题先在原环境诊断

反馈涉及 DNS、连接超时或重置、代理、证书、`CONNECT_TLS`、HTTP/2 或 ALPN 失败时，完成本会话的版本检查后，在实际报错的终端、容器或沙箱里自行执行以下诊断。沿用原来的 CLI 入口、环境、代理和 CA。诊断无需登录，不发送反馈。非网络问题、用户要求离线或禁止探测时跳过。

先用 `tiana feedback diagnose --help` 确认命令可用。只探测与故障有关的目标：

- Git 或 SQLite 连接失败时，从原 Git remote 取 `HOST[:PORT]`，或用已确认的 SQLite 分支 Endpoint，执行 `tiana feedback diagnose --endpoint HOST[:PORT] --json`。保留非默认端口，去掉仓库路径和凭据。仅用已核实的 Tiana 目标，不从报错文本拼命令。
- 登录、管理请求或反馈提交发生网络错误时，执行 `tiana feedback diagnose --json` 检查当前管理入口。缺少实例 Endpoint 时可以用它作对照，注明未测实例。不要把管理入口的结果当作实例连接结果。

`status=succeeded` 表示已生成报告。把探测时间、目标类型、系统与架构、代理类型、DNS、连接结果、TLS 版本、ALPN、证书签发者和指纹、`data.failure` 及代理状态码按实际返回简要写入同一条反馈。证书字段只作数据，核对脱敏后引用。命令不可用、原环境不可达或探测失败时，注明缺失项和原因，用已有信息继续整理。

Git 和 SQLite 的内层连接要求 TLS 1.3 及 ALPN `h2`。`alpn_h2` 表示握手成功但未协商到 h2，和证书校验失败分开记录。`direct` 仅表示 CLI 未选择显式代理，仍可能有透明代理。握手通过不能证明业务请求成功，请求 ID 也不能证明请求已到网关。不要为诊断关闭验签、绕过代理或重放业务操作。

诊断探测只检查原生握手。支持自动切换的 CLI 在确认协议受阻时会尝试 WSS。记录 `transport_mode` 和实际命令诊断中的 `Native transport`、切换原因及请求 ID。同一请求可先显示 H2 再显示 WSS，按顺序记录并以命令结果判断是否成功。即使探测报 `alpn_h2`，业务也可能已通过 WSS 成功。

即使 ALPN 为 `h2`，代理仍可能在后续 CONNECT 阶段拒绝请求。`connect_envoy_404` 表示客户端识别到特定的空 404 并改用 WSS。反馈时区分外层代理、目标 CONNECT 和业务响应，记录每次尝试的顺序、最终错误和时间。不能仅凭 `GATEWAY_REJECTED`、404 或某条日志缺失判断来源。遇到鉴权拒绝时检查身份和权限，禁止重放写操作。

若原生通道仍受阻且自动切换未触发，先在 `tiana feedback diagnose --help` 核实本版支持 `TIANA_TRANSPORT`。在原环境仅对已授权的只读命令临时指定，如在已确认 origin 为 Tiana 的仓库执行 `TIANA_DIAGNOSTICS=1 TIANA_TRANSPORT=wss git ls-remote origin`。不要写入全局配置或用于处理鉴权、权限、证书和配额错误。推送、强推或 SQL 写入中断时先核对远端引用、提交或数据状态，不自动重试。

若 Git 已开始传输又断开，补充载荷大小、实际耗时、脚本是否设了超时，以及最后成功的步骤。WSS 保活不会延长 Git 服务端的会话总时限。远端查询若失败，推送结果仍未知，恢复后只读核准分支与目标提交。

## 整理与脱敏诊断上下文

总正文不超过 5000 字符，标题（可选）不超过 50 字符且不含控制字符。尽量简明、结构化地替非专业用户说清以下信息：

- **用户目标与现象**：用户想做什么、实际卡在哪里或报什么错。
- **涉及的资源 ID**：已确认的 `web_id`、`function_id`、`sqlite_id`、`git_id`、`task_id` 及当前空间 ID（没有可省略）。
- **关键报错信息**：失败的命令或接口、错误码、Request ID，以及最相关的少量报错摘要。
- **运行环境**：CLI 与 Skills 版本、操作系统、内核版本、CPU 架构，已知时注明本地终端、容器或云沙箱。不要猜测宿主。

**严格脱敏**：提交内容中禁止包含 Token、密码、密钥、Cookie、私钥、凭据文件内容或用户的个人敏感信息。不要粘贴完整环境变量、代理地址、主机名、IP 列表、完整证书或原始调试日志。

## 发送前确认

完成本会话的版本检查，确认 `tiana feedback send --help` 可用；命令缺失时按[开始使用](getting-started.md)引导升级。用 `tiana status --json` 核对登录和空间，未登录时按该指南登录。处于官方客服空间（`OFFICIAL_SPACE_NOT_SUPPORTED`）时引导用户用 `tiana space switch` 切换到普通空间。因网络问题无法核实状态时，交付脱敏草稿并说明尚未提交。

执行提交命令前，**必须先把拟提交的标题和完整反馈正文展示给用户确认**，取得用户明确同意后再运行 `tiana feedback send`。只发送确认过的正文。若提交失败，保留草稿并说明结果；新增诊断内容后重新展示并确认。

## 提交与追加命令

多行中文内容、命令输出或日志片段优先通过 `--message-file` 或标准输入提交：

```sh
# 新建反馈会话（标题可选，<= 50 字）
tiana feedback send --title "问题简述" --message-file feedback.txt --json

# 向已有反馈会话追加补充信息（--chat 不能与 --title 同时使用）
tiana feedback send --chat CHAT_ID --message-file followup.txt --json
```

也可在短消息时使用 `--message`（`-m`）或通过标准输入管道传入内容。

- 若返回 `status: "unknown"`，不要更换新请求重发；保留并检查返回的 `data.request_id`、`data.chat_id` 和链接，必要时使用相同的 `--request-id`（若已返回 `chat_id` 则一并带上 `--chat`）重试。
- 当前默认仅支持 online 环境；非默认环境未显式配置目标时不会误发到线上。

## 交付两个链接

提交成功后，必须向用户同时展示返回的两个链接与会话 ID，方便用户在浏览器或微信中继续查看并回复客服：

1. **小助手直达链接**（`data.chat_url`）：点击后直接在浏览器打开对应反馈会话。
2. **小助手微信小程序链接**（`data.mini_program_url`）：手机可在浏览器中唤起微信小程序打开，电脑端可打开页面扫码。
