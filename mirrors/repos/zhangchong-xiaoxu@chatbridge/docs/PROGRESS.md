# Progress

更新日期：2026-11-28

## 当前状态

v0.1.0 首版就绪：根级标准 [SKILL.md](../SKILL.md) + 零依赖 Python 3.9+ 标准库参考实现（`chatbridge.py`、`web_ui.py`、`start_chatbridge.py`）+ 环境与 Excel 只读 Context Adapters（`scripts/inspect_env.py`、`scripts/inspect_excel.py`）+ 从零自举提示词（`prompts/bootstrap-from-zero.md`）+ 持久记忆（`.chatbridge/`）与确定性单元测试全部就位。

## 下一步

1. 在不同网页端纯 Chat 模型（ChatGPT、Claude Web、DeepSeek Web、M365 Copilot Chat）上跑一轮 Blind Session Test A（`Copy AI Setup`）与 Test B（`Copy Developer Handoff`），若个别模型输出的包裹格式出现新变体，补充到 `chatbridge.extract_json_text()` 与 `tests/test_chatbridge.py`（无需额外批准）。
2. 按需在 `scripts/` 下补充基于 Python 标准库 `sqlite3` 与 `csv` 的只读 Context Adapter（`inspect_sqlite.py`、`inspect_csv.py`）。

## 进行中 / 卡住

- 无。

## 怎么验证还能用

```bash
python -B -m unittest discover -s tests -v    # 预期：全部单测 OK（纯标准库，<3s）
python -B scripts/inspect_env.py              # 预期：输出合法 JSON 环境探测结果，退出码 0
```

## 资料入口

- [文档地图](README.md)
- [Skill 主说明](../SKILL.md)
- [协议与安全模型](../references/protocol-and-safety.md)
- [12 阶段演进与盲测标准](../references/dogfooding-phases.md)
- [从零 dogfooding 启动提示词](../prompts/bootstrap-from-zero.md)

## 交接日志

- 2026-11-28：根据 `chat_bridge.md` 设计稿完成开源 MIT Agent Skill 与零依赖 Python 标准库参考实现 `chatbridge`（含 Preview/Approve/Reject SHA-256 哈希锁、自动备份回滚、127.0.0.1 Web UI、动态 AI Setup / Developer Handoff 与 stdlib `.xlsx` Context Adapter）。
