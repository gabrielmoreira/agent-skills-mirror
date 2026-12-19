# 问题反馈到 Tiana 助手

当用户在使用 Tiana 服务、CLI 或技能遇到问题，要求反馈问题、提交报错、联系客服，或在排查受阻时需要由官方协助定位时，通过 `tiana feedback send` 将整理后的诊断上下文提交到 Tiana 助手。

## 前置条件

1. 完成本会话的 CLI/Skills 版本检查，确认 `tiana feedback send --help` 可用；若当前 CLI 版本尚未支持该命令，先按更新流程引导用户升级 CLI。
2. 用 `tiana status --json` 核对当前登录状态与空间；未登录时按[开始使用](getting-started.md)引导登录后再提交。
3. 若当前处于官方客服空间，小助手会拒绝以官方身份创建普通咨询会话（`OFFICIAL_SPACE_NOT_SUPPORTED`）；先引导用户用 `tiana space switch` 切换到普通空间后再提交。

## 整理与脱敏诊断上下文

总正文不超过 5000 字符，标题（可选）不超过 50 字符且不含控制字符。尽量简明、结构化地替非专业用户说清以下信息：

- **用户目标与现象**：用户想做什么、实际卡在哪里或报什么错。
- **涉及的资源 ID**：已确认的 `web_id`、`function_id`、`sqlite_id`、`git_id`、`task_id` 及当前空间 ID（没有可省略）。
- **关键报错信息**：失败的命令或接口、错误码、Request ID，以及最相关的少量报错摘要。
- **运行环境**：CLI 版本、Skills 版本、操作系统（例如 Linux / macOS / Windows）。

**严格脱敏**：提交内容中禁止包含 Token、密码、密钥、Cookie、私钥、凭据文件内容或用户的个人敏感信息。

## 发送前确认

执行提交命令前，**必须先把拟提交的标题和完整反馈正文展示给用户确认**，取得用户明确同意后再运行 `tiana feedback send`。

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
