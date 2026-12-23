---
name: llm-eval
description: >-
  Composite skill for building, auditing, running, and iteratively improving (hill-climbing) evaluations for LLM applications.
  Derived from anthropics/skills (skills/claude-api/shared/evals) with host bindings stripped and bundled cost/caching/prompt-audit references.
  Acts as the router for 4 on-demand subskills under subskills/<name>:
  build-eval (interview-driven runnable eval creation and baseline reporting),
  eval-audit (eval health checklist covering tasks, harness, metrics, and graders),
  eval-hillclimb (train/val/test iterative optimization loop with budget gates and HTML reporting),
  cost-hillclimb (eval-driven cost-reduction search order at equal-or-better quality).
license: Apache-2.0
author: https://github.com/anthropics/skills/tree/main/skills/claude-api/shared/evals
depends_on_skill: []
depends_on_binary: []
---

# LLM 应用评测与迭代优化套件（Composite Skill Router）

本技能衍生自 `anthropics/skills` 仓库的 `skills/claude-api/shared/evals`（上游 commit `c82f95b`，Apache-2.0 协议），用于为 LLM 应用构建可运行的评测集、审计现有评测是否可靠，以及在可控预算内基于评测结果做多轮迭代优化。

平时不一次性加载全部子文档，按当前任务意图读取对应目录的英文原版流程文件即可。文中所有 `subskills/`、`references/`、`scripts/` 路径均以本技能根目录（`skills/llm-eval/`）为基准。

## 意图路由

按首个命中的场景读取对应子技能：

- 从零为某个应用流程建立可运行评测集，或需要确认输入集、评分方式、运行脚本与成本预估：
  读取 [subskills/build-eval/SKILL.md](./subskills/build-eval/SKILL.md)（该流程会在开始前要求同步读取 `eval-audit`）
- 检查一份已有评测集是否可靠、是否存在任务设计、harness、指标口径或 LLM judge 偏差：
  读取 [subskills/eval-audit/SKILL.md](./subskills/eval-audit/SKILL.md)
- 已有可运行评测集，需要通过改提示词、改流程或调参数持续提升分数，同时保留 train/val/test 切分与每轮记录：
  读取 [subskills/eval-hillclimb/SKILL.md](./subskills/eval-hillclimb/SKILL.md)
- 在已有评测集前提下以降低成本为主要目标，按既定顺序排查缓存、旧提示词与模型×effort 组合：
  读取 [subskills/cost-hillclimb/SKILL.md](./subskills/cost-hillclimb/SKILL.md)

## 配套参考与脚本

以下文件均按需读取或执行，无需预先展开：

- [references/schema.md](./references/schema.md)：hill-climb 状态文件与指标 schema（v2），自定义运行器或适配器时查阅。
- [references/cost-optimization.md](./references/cost-optimization.md)：无评测集时的成本优化排查清单（被 `cost-hillclimb` 引用）。
- [references/prompt-caching.md](./references/prompt-caching.md)：Prompt Caching 设计与失效排查参考（被 `cost-hillclimb` 与 `cost-optimization` 引用）。
- [references/prompt-audit.md](./references/prompt-audit.md)：旧提示词与过时请求参数审计流程（被 `cost-hillclimb` 第 1 步引用）。
- [references/live-sources.md](./references/live-sources.md)：Anthropic 官方文档与 SDK 仓库 URL 索引。
- [scripts/runner-scaffold.mjs](./scripts/runner-scaffold.mjs)：零第三方依赖的 Node/Bun ESM 运行器脚手架。复制到目标项目后只需填写 `loadCases`、`runCase`、`gradeCase`，默认包含断点续跑、JSONL 逐条落盘、退避重试、单条超时、served-model 校验、符号链接拒绝及 `--approve-harness` 哈希门禁。
- [scripts/build-report-lite.mjs](./scripts/build-report-lite.mjs)：零第三方依赖的 Node/Bun ESM 静态报告生成器，读取运行目录并输出 `report.html` 与 `trajectory/scores.tsv`。

## 运行依赖与本地约定

- 运行时可选：两个 `.mjs` 脚本需要本机安装 `node` 或 `bun`（均只使用 Node 内置模块）。如果目标项目是纯 Python 环境且未安装 Node/Bun，可直接按 [references/schema.md](./references/schema.md) 用项目自身语言实现相同输出格式，不必强制安装运行时。
- 默认状态目录：本技能将上游的 `.claude/hillclimb/<flow>/` 统一改为目标项目下的 `.eval-hillclimb/<flow>/`。
- 报告生成器边界：上游公开仓库未包含完整版 `build-report.mjs`（及其 `lib/`），本技能仅随附 `scripts/build-report-lite.mjs`。运行报告时直接调用 `scripts/build-report-lite.mjs`，不要在目标项目里搜索来路不明的 `build-report.mjs`。
- 交互提问工具：子文档中出现的 `AskUserQuestion` 为上游宿主工具名，执行时请改用当前 Agent 环境的提问方式。
- 成本与模型实测前提：`subskills/cost-hillclimb/SKILL.md` 及 4 份随附的 `references/` 文档中涉及的缓存失效行为、`effort` 机制与经验倍率均基于 Claude Messages API 与 Claude 模型实测。跨模型或跨供应商使用时，保留其搜索顺序与纪律，具体定价、缓存倍率与定量结论需以实际供应商文档和本机评测结果为准。
- 未随附的上游文档：正文中标注为 `(not bundled)` 的路径（如 `model-migration.md`、`latency-optimization.md`、上游 `claude-api/SKILL.md` 价格表等）未拷贝到本目录，请勿直接尝试按本地相对路径读取；需要时可查阅 [NOTICE](./NOTICE) 中记录的上游仓库与 commit。
