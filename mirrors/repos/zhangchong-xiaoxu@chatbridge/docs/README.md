# 文档地图

- [进度入口](PROGRESS.md)：当前状态、下一步、验证命令与交接日志。
- [Skill 主定义](../SKILL.md)：Agent Skill 触发条件、双模式用法（现成桥接运行 + 从零 dogfooding）与核心规范。
- [协议与安全模型](../references/protocol-and-safety.md)：Protocol `0.1`、SHA-256 预览锁、工作区边界、敏感文件策略与回滚机制。
- [12 阶段演进与盲测标准](../references/dogfooding-phases.md)：Phase 0–11 渐进式自举路径与 Blind Session Test A/B。
- [纯 Chat 从零启动提示词](../prompts/bootstrap-from-zero.md)：面向无 Git / 空目录受限机器的一键粘贴引导词。
- [项目持久记忆](../.chatbridge/PROJECT.md)：`.chatbridge/` 下的机器可读协议、状态与演进经验。

## 决策索引

当前首版架构与取舍已固化在 [`.chatbridge/PROJECT.md`](../.chatbridge/PROJECT.md) 与 [`.chatbridge/CHANGELOG.md`](../.chatbridge/CHANGELOG.md) 中；后续跨会话重大变更按编号写入 `docs/decisions/NNNN-topic.md`。
