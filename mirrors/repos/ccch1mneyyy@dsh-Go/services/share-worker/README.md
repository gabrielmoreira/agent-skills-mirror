# services/share-worker

DSH Go 配套 Cloudflare Worker 服务：承载加密对话分享链接、官网首页静态托管、创意工坊（Workshop）API 与宠物/适配表市场发布目录。

- 创意工坊 v1 数据合同：[docs/workshop-api.md](docs/workshop-api.md)（`app/lib/workshop/workshop_models.dart` 对齐此合同）
- 分享与部署设计：[docs/design/sharing.md](../../docs/design/sharing.md)、[docs/design/workshop.md](../../docs/design/workshop.md)、[docs/ops/workshop-deploy.md](../../docs/ops/workshop-deploy.md)
- 内置 Unicode 15.0 许可：[third_party/Unicode-15.0-LICENSE.txt](third_party/Unicode-15.0-LICENSE.txt)（不可删）

## 宠物与适配表市场路由（Schema 1）

| 路径 | 响应 |
|---|---|
| `/market/pets.json` | 当前宠物 schema 1 目录 |
| `/market/adapters.json` | 当前适配表 schema 1 目录 |
| `/market/adapters/<moc>.json` | 单个模型指纹的目录条目 |
| `/market/pets/<id>/<version>/<sha>.zip`（及同路径 `<sha>.png`/`.gif`） | 规范化宠物包与预览图 |
| `/market/adapters/<moc>/<sha>.json` | 不可变 market-v1 适配表 |

- **单一发布源**：客户端以 Worker 路由为权威目录，底层对应 R2 单一 CAS 发布点 `market/_publication-v1/{pets,adapters}.json`（禁止回退读裸 R2 目录）；索引内 URL 仅允许根相对路径，上游源由 `MARKET_SOURCE_URL` 指定且拒绝重定向。
- 支持 `GET`/`HEAD`/`OPTIONS`（其余 405），索引支持 `ETag`/`If-None-Match`，制品支持 `Range`/条件读取；旧状态迁移走分批续做与 JSON 校验，不影响既有插件市场 KV 与静态目录。

## 验证与工坊本地 HTTP 联调

```sh
# Worker 单元测试
(cd services/share-worker && npm test)

# 完整本地联调（自签 127.0.0.1 TLS GitHub API 替身 + 本地 Worker + 真实 Dart client 安装/卸载）
# 需 Node 22.19–25（支持 stripTypeScriptTypes transform）、已准备 site/build/share 与 Flutter 环境
node services/share-worker/scripts/workshop-e2e.mjs

# 仅跑 Node/Worker 段（返回 PARTIAL，退出码 2）
node services/share-worker/scripts/workshop-e2e.mjs --skip-dart
```
