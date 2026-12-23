# @ccch1mneyyy/dsh-media

DSH Go 主机侧媒体生成插件（`0.3.3`，兼容 DSH `0.2.1-rc.4`、`0.2.2-rc.1` 与 `0.3.x`，从 `0.3.0-alpha.1` 起）：提供生图、一句话改图、后台生视频与任务恢复；密钥留存 Host credentials，原件落盘当前工作区，命名空间固定 `dsh-media`。设计总纲见 [docs/design/media-generation.md](../../../docs/design/media-generation.md)，变更日志见 [CHANGELOG.md](CHANGELOG.md)。

## 工具与支持范围

- 注册工具：`generate_image`、`edit_image`、`generate_video`、`get_media_result`、`resume_media`，结果沿用冻结的 `tool/result.meta["dsh-go/media"]` v1。
- 费用保护与取消均按上游服务实际能力约束，不支持远程取消的服务不伪造取消成功。

## 参数头语法（v1）

- 仅当前用户消息**首行开头**识别为生成指令：前缀 `〔生成图像` 或 `〔生成视频`，紧随字符须为 `〕`、`·`、空白或行尾，否则返回 `null`。
- 权威共享测试样例：`app/test/media/fixtures/header_grammar_v1.json`。`src/header.js` 与 `src/config.js` 共用同一目录模型 label/ID、ratios 与 qualities 校验，错误以简短中文提示且不回显敏感输入。

## 目录暴露契约（`dsh-go/media/catalog` v1）

- App 从解析后的 Schemastery 图结构读取外层 `services` 字段元数据（不可硬编码 JSON uid，也不可只读 `services.effective.meta.extra`）：
  `schema.fields["services"].meta.extra["dsh-go/media/catalog"]`
- 包含 `v: 1`、`revision`、`capabilities`、`limits`（`maxN: 4`, `promptUtf8Bytes: 4096`）、`models`（含可选视频字段 `durations`/`resolutions`/`videoSizes`/`defaultSize`/`requiresRef` 与 `editOnly`）、`presets` 与 `profiles`（仅作 Host 适配，禁止模型透传任意字段）。

## 验证与发包流程

```sh
# 单元测试
(cd runtime/media/dsh-media && npm test)
```

`test/headless-v2/prepare.mjs --out <新建绝对路径>` 从仓库的 `0.3.0-rc.2` lock 准备独立测试目录，仅追加同版 mock-server 和 image-size，不重新解析原运行时条目。`--dsh-version 0.2.1-rc.4` 或 `0.2.2-rc.1` 保留旧主机基线。安装该目录的锁定依赖后，让测试包使用它的 `node_modules`，运行 `TZ=Asia/Shanghai node test/headless-v2/run.mjs --out <新建结果目录>`；图片和视频流程使用真实 CLI、工具、审批、任务和会话服务，模型与供应商响应由本地服务提供。`DSH_PREFIX=<测试目录> npm test` 另启用真实服务的任务归属、取消和回收测试。

0.3 主机由 `tool-registry-native` 选择原生工具根；0.2.2 使用 `tool-executor-native`，0.2.1 使用原有 `tools.mode`。插件的工具注册与媒体结果协议保持一致；声明的兼容范围不等于每个中间版本都做过运行验证。

发包走 `.github/workflows/publish-dsh-media.yml`，用仓库 Secret `NPM_TOKEN`（npm 细粒度令牌，允许跳过两步验证）发布，不用人工验证。令牌到期后在 npm 重新生成，用 `gh secret set NPM_TOKEN --repo ccch1mneyyy/dsh-Go` 换掉。
1. 在 PR 里改 `package.json` 的 `version` 和 `CHANGELOG.md`。这个 PR 会列出打包内容（`npm pack --dry-run`），用来核对只含 `files` 白名单（不含测试、凭据、开发依赖）；同时确认测试全绿后合进 main。
2. 在 main 上运行 `gh workflow run publish-dsh-media.yml --ref main`，或在 Actions 页手动运行「Publish dsh-media」。npm 上这一版会附带来源证明，指向构建它的提交。
3. 仅在 npm 发布验证完成后，再更新 `market/plugins/@ccch1mneyyy__dsh-media.json` 的 `version` 并重建市场索引（见 [market/README.md](../../../market/README.md)）。
