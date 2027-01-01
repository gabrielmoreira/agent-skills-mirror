---
name: tiana
description: 使用 Tiana Cloud 管理实例、安装 CLI、登录和恢复账号会话。通用 Tiana 任务从此技能开始；用户要求反馈问题、提交报错、联系客服或向 Tiana 助手反馈故障与上下文时也使用本技能。Web 应用创建发布使用 tiana-web，数据库和分支使用 tiana-sqlite，Git 仓库和源码同步使用 tiana-git，后端服务、数据库后端和用户密钥管理使用 tiana-function。
license: Apache-2.0
metadata:
  author: Tiana Cloud
  version: "1.0.51"
  source: https://github.com/tianacloud/agent-skills/tree/main/skills/tiana
---

# Tiana Cloud

本技能使用 `@tianacloud/cli`，包内提供 `tiana` 和 `git-remote-tiana`。安装与登录阅读[开始使用](references/getting-started.md)；Windows 安装或命令找不到时阅读 [Windows CLI 安装](references/windows-install.md)和 [PATH 与 helper 排查](references/windows-git-helper.md)。在 Agent 实际执行命令的环境中操作。默认 online；用户在任务中明确指定环境时，按开始使用中的环境规则传给每次 CLI/Git 调用。

## 每个会话一次的更新检查

**本会话首次使用任一 Tiana 技能时，先完成以下步骤，再开始登录、查询模板或操作应用：**

CLI 与 Skills 各自独立比较本包的 npm 最新正式版。下面的版本检查与安装只访问公共包仓库，不需要 Tiana 登录，不操作 Tiana 云端资源；用户要求暂不登录或不操作云端资源时仍执行。用户明确要求离线、禁止联网或禁止安装时遵从该限制。

1. 连接器内先按[宿主更新说明](references/connector-updates.md)确认实际入口与升级方式；渠道专用 CLI 使用同渠道平台包，连接器内置入口随连接器整包更新。执行 `tiana version --json`，按[开始使用](references/getting-started.md)核验最低版本；npm 托管的 CLI 缺失或版本过低时，自动安装 npm latest 正式版并重新核验；渠道专用构建和连接器内置包按宿主说明更新。
2. CLI 满足最低版本后，从本会话实际加载的 SKILL.md 的 `metadata.version` 取得 `SKILLS_VERSION`，在同一次 shell 调用中赋值并**实际执行** `tiana version check --skills-version "$SKILLS_VERSION" --json`。这一步检查是否有更新版本。
3. `updates` 中 CLI 或 Skills 有新正式版且 `should_notify=true` 时，**先展示包名、当前版本和实际返回的 `latest_version`，询问用户是否升级；仅在用户同意后安装对应版本**。Skills 升级会覆盖已有技能并补齐新增技能，询问时说明这一影响。用户拒绝或尚未回复时保留当前版本；安装目标及重载按[更新流程](references/getting-started.md#更新)，连接器内使用时再读其中链接的宿主说明。
4. 在对话中简短报告实际 CLI/Skills 版本、检查状态与更新结果（包括新增技能及是否需要重载）；检查不可用时明确说明未能确认是否有新版，更新失败时说明实际错误。

实际发起检查命令后才记录已尝试，保留检查结果或执行错误，以及两个包的安装与核验结果。各 Tiana 技能共享这份记录；后续轮次、重复加载或切换技能复用记录，每个包失败后本会话不自动重试。上下文压缩或任务交接时保留记录，新会话重新检查。仅运行 `tiana version` 只完成第 1 步。

CLI 管理检查缓存和共同的 24 小时提醒额度。按更新流程处理 `should_notify`、用户选择和安装核验；未升级时，当前 CLI 满足基线且所需技能可加载即可继续原任务。

## 空间算力耗尽

当 CLI 明确提示算力耗尽，或 `tiana status --json` 的 `data.quota.blocked` 为 true 且 `reason` 为 `compute` 或 `compute_and_storage` 时，暂停受影响的操作，直接向用户展示可点击的链接，例如：

> 当前空间算力已耗尽。请前往 [Tiana 官网查看用量](https://console.tianacloud.com/console/usage)，确认剩余算力和下次刷新时间。补充算力或等待额度刷新后即可继续。

同时超出存储额度时，提醒用户还需释放存储。保留原请求和任务信息，结果未知的写入先核实，不自动重放。

如果只收到 `QUOTA_EXCEEDED` 或 `TENANT_QUOTA_EXCEEDED`，在能确认资源属于当前空间时用 `tiana status --json` 核对。查询成功也可能已受限。无法确认时请用户在官网用量页核对资源所属空间的算力和存储。仅存储超限、实例名额不足、普通 403 或套餐用完但算力包仍有余额时，不报告算力耗尽。

## 选择工作流程

| 任务 | 技能 |
| --- | --- |
| 创建、修改、预览、发布 Web 应用 | `tiana-web` 技能 |
| Go 后端服务、源码、参数及编译发布 | `tiana-function` 技能 |
| 定时任务、周期调用后端服务（`tiana cron`） | `tiana-function` 技能的定时任务指南 |
| SQLite 查询、连接、建表及数据库分支 | `tiana-sqlite` 技能 |
| Git 实例、仓库、源码版本同步 | `tiana-git` 技能 |
| 用户密钥库初始化、名称列表、写入与删除 | `tiana-function` 技能 |
| 反馈问题、提交报错、联系 Tiana 助手 | 本技能的[问题反馈](references/feedback.md)指南 |
| 登录、账号、额度、通用实例管理 | 本技能 |

组合请求中，安装完成后继续用户要求的任务。需要其他技能时，按技能名加载对应技能，携带当前任务、已确认的资源 ID 和已完成结果；完成所需步骤后，带回操作结果继续当前任务。技能内部的参考资料按该技能提供的链接读取。

## 管理实例

阅读 [CLI 命令与恢复](references/cloud-cli.md)，通过 CLI 操作。

1. `tiana status` 检查账号和租户用量。需要登录时，按[开始使用](references/getting-started.md)展示浏览器授权链接，确认登录后继续。
2. 复用已核实的资源；需要查找时用 `tiana sqlite list/show` 或 `tiana git list/show`。名称有歧义时让用户选择，后续使用完整实例 ID。
3. 缺少资源才执行 `tiana sqlite create NAME --wait` 或 `tiana git create NAME --wait`。accepted 只表示受理，成功等待后才能连接。
4. 创建中断且保留待完成请求时，用相同产品、名称和参数恢复原请求；已经成功时用 show 核实原实例，不能通过重复创建修复连接。

## 凭据与结果

CLI 保存账号登录态。登录失败或凭据过期时复用原实例完成登录；不读取凭据文件、向命令手动注入 Token 或把密钥写入源码。资源、Endpoint、账号权限及结果不明的处理见[实例与凭据](references/instances-and-tokens.md)。以实际返回的状态和错误判断结果，不把未执行的操作报告为已完成。

## 问题反馈

当用户要求反馈问题、联系客服或排查受阻需要提交诊断上下文时，阅读[问题反馈](references/feedback.md)。遇到网络、证书或 HTTP/2 连接问题，在报错环境中先按指南自行探测，区分原生握手与实际使用的传输通道。将诊断摘要与问题说明、资源和报错信息一起脱敏，完整展示给用户确认后再执行 `tiana feedback send` 提交到 Tiana 助手，并将返回的小助手直达链接和微信小程序链接一并交付给用户。
