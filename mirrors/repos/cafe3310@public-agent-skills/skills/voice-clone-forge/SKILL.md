---
name: voice-clone-forge
description: >-
  从一段或多段参考音频出发，完成含配乐/混响素材的神经网络人声分离洗净、切分与声学建档、基于 llm-eval 的自动 hill-climb 评测与录音室音质调优、
  本地盲听 A/B 人类标注（含同步切换与差异波形），最终生成带交互式 TUI 模式与打包脚本的可移植语音合成 CLI 工具。
  生成的 CLI/TUI 支持任意长度多语言切分拼接、参考音频试听与切换、附加生成提示词、语速与情感调节、以及生成后立即播放。
  适用于用户要求「把含背景音乐或混响的音频洗干净并提质」「用参考音频打磨某个音色」「对本地 TTS 做自动评测和 hill-climb」「做音色盲听面板」或「把某个音色打包成命令行/TUI 工具」时。
license: Apache-2.0
author: github/cafe3310
depends_on_skill:
  - llm-eval
depends_on_binary:
  - python3
  - ffmpeg
  - ffprobe
---

# Voice Clone Forge：从参考音频到可移植 CLI / TUI

本技能用于把「一段或多段参考音频」打磨成一个经过离线评测与人类盲听验证的本地语音合成工具（支持命令行、交互式 TUI 和可分享压缩包），不绑定特定说话人或单一语种。

## 1. 按需读取

- 阶段 1–2（切分建档、多模态核对、CER/ASR 防坑、`train`/`test` 隔离与 GPU 锁）：
  读取 [references/curation-and-eval.md](./references/curation-and-eval.md)
- 阶段 3（高杠杆 TTS 调优旋钮、Swarm 并行分工、回退与平台期纪律）：
  读取 [references/hillclimb-playbook.md](./references/hillclimb-playbook.md)
- 阶段 4–5（盲听解盲原则、CLI/TUI 契约、脱敏打包与版权检查）：
  读取 [references/hitl-and-packaging.md](./references/hitl-and-packaging.md)
- 默认本地后端（`Ming-3.0-tts-tiny` / `0.5B` / `audio-tiny` 在 `mlx-audio` 下的参数与 14 个标签）：
  读取 [references/ming3-mlx-notes.md](./references/ming3-mlx-notes.md)

## 2. 配套脚本

- [scripts/hitl_panel.py](./scripts/hitl_panel.py)：本地盲听 A/B 与单条标注面板（支持 HTTP Range 206、`1`/`2` 同时间点同步切轨、3 轨差异波形与热区跳转、HTTP 409 门禁防串票）。
- [scripts/voice_cli_template.py](./scripts/voice_cli_template.py)：可移植 CLI + TUI 模板（零硬编码路径，支持任意长度多语言切分拼接、参考音频试听与切换、附加提示词、情感/语速/音高/音量、连续变速倍率、生成后立即播放）。
- [scripts/package_bundle.py](./scripts/package_bundle.py)：一键脱敏打包脚本，把模板、精简版 `ref_catalog.json`、参考音频、示例音频、`requirements.txt` 与 `README.md` 打成 `.zip`，并扫描是否有硬编码本机路径。

## 3. 五阶段主流程

开始前先和用户确认 4 件事（若用户未说明，给出默认推荐一次问清）：目标语言（单语或双语）、台词集内容（指定台词或由 Agent 设计 12 条分层日常台词）、候选模型与素材来源（仅本地还是允许下载公开低底噪片段）、以及迭代节奏（跑固定轮次还是跑到连续 3 轮无明显提升后开盲听面板）。

### 阶段 1：参考音频切分与建档

1. 将所有工作目录放在用户本地运行目录（例如 `<work_dir>/.eval-hillclimb/<voice-slug>/`），不要把第三方受版权保护的音频写入公开代码仓库，也不要修改原始文件。
2. 若原始素材含背景音乐、提示音效或明显房间混响，先按 [references/curation-and-eval.md](./references/curation-and-eval.md) 在独立虚拟环境中跑 Roformer 人声分离与去混响，并对参考做温和录音室均衡（**严禁对参考音频使用 `ffmpeg afftdn` 谱减降噪**）；再按静音边界切出 5 到 10 秒的干净切片（单声道、>= 44.1 kHz、前后预留约 300 ms 静音、无 >1 s 长停顿、峰值 -6 至 -3 dBFS、无削波），计算基础声学指标（时长、有效语音时长、RMS、估计信噪比、基频中位数、停顿占比、6–10 kHz 尾段高频尖峰）。
3. 为每段切片生成精确转写并做多模态音频抽听核对；输出 `fixtures/refs/ref_catalog.json`（含推荐默认基线参考、前 3 段核心参考与目标声学画像）。
4. 若使用 `yt-dlp` 等工具补充网上片段且遇到人机验证、登录墙或反爬拦截，立即停止并退回本地素材，绝不绕过。

### 阶段 2：搭建可运行评测与基线审计

1. 按 `llm-eval` 的 schema v2 搭建 `cases.json`、`metrics.md`、`grader.py`、`runner.py`、`strategy.py` 与 `_state.json`，采用按语言和场景分层的随机切分（例如 6 `train` / 6 `test` × 2 reps = 每轮 24 条），并启用 `--approve-harness` 哈希门禁。
2. 评测维度通常包含声纹相似度、目标语 ASR 字错率、高频金属音、与真实参考的语速/基频/停顿贴合度以及削波/静音洁净度。
3. 跑完 `baseline` 后，**必须**执行 Step 0.5 审计：从原始 `results.jsonl` 重算总分、估算噪声底与提升空间，并**亲自抽听 `train` 集得分最低的 2 到 3 条音频**，核查是否存在评测器误判（如日语汉字/假名等价误扣、ASR 贪婪复读循环）。若发现评测器问题，先修复并在原地重评历史版本，再进入第 1 轮。

### 阶段 3：自动 Hill-Climb 迭代

1. 严格保持数据隔离：每轮只允许读取 `train` 集的文本、指标与音频来分析问题和提出假设；`test` 集只看汇总分用于决定保留或回退，直到整轮爬坡结束前不查看单条 `test` 音频或转写。
2. 每轮只改动 `strategy.py` 里的**一个**根因假设，保存 `vN/change.md`、`vN/change.patch` 与 `vN/strategy_snapshot.py` 以便无损回退。
3. 在 Apple Silicon 等统一内存设备上，所有模型推理必须通过 Python `fcntl.flock` 串行持锁，同一时间只驻留一个模型；若用户显式调用了 `/swarm`，可拆分为素材整理、评测搭建、推理执行、审计分析四个角色并行协作（推理仍独占 GPU 锁）。
4. 持续迭代至连续 `K = 3` 轮无明显提升（或达到安全上限，如 10 轮），确认 `strategy.py` 已切回胜出版本并更新 `report.html` 与 `narrative.md`。

### 阶段 4：人类盲听 A/B 标注与解盲

1. 启动 [scripts/hitl_panel.py](./scripts/hitl_panel.py)（例如对比 `baseline` 与离线胜出版本 `vN`），让用户在不看版本名的前提下通过 `1`/`2` 同步切轨与差异波形投票，并记录文字备注。
2. 用户完成后解盲统计胜/平/负并逐条阅读备注。**如果离线指标胜出但人类盲听更偏好另一版（Goodhart 陷阱），以人类听感为准决定 CLI 默认配置**，把争议后处理改成可选参数。
3. 把用户备注里高频出现的真实问题（例如跨语种转换时的开头杂音）转化为 CLI 的默认防护逻辑。

### 阶段 5：生成 CLI / TUI 与脱敏打包

1. 基于 [scripts/voice_cli_template.py](./scripts/voice_cli_template.py) 生成专属命令行工具，填入经过盲听确认的默认模型、参考音频与采样参数。
2. 确保生成的工具同时具备命令行模式（位置参数 / `-f` 文件 / 管道、`-o` 导出、`-p` 立即播放）与交互式 TUI 模式（`--tui`，支持选择并试听参考音频、调整模型与采样参数、输入附加提示词、改变情感/语速/音高/音量、生成并重播）。
3. 至少执行一次真实端到端冒烟（含长文或多段落混合语种），并用多模态音频读取检查生成结果无截断、无开头杂音。
4. 如用户需要发给他人，运行 [scripts/package_bundle.py](./scripts/package_bundle.py) 生成零硬编码路径的可移植 `.zip` 包（不打包数十 GB 的模型权重，让对方首次运行自动下载或通过 `--model` 指定），并在 `README.md` 与回复中写明第三方参考音频的版权与非商用提示。

## 4. 硬性边界

- 离线指标只是代理，最终默认参数以人类盲听为准。
- 严禁在 `train` 分析阶段偷看或偷听 `test` 集单条样本。
- 严禁把受版权保护的参考音频或生成样本提交到公开仓库。
- 严禁绕过任何网站的验证码、登录墙或反爬限制。
- 统一内存设备上严禁并发加载多个大模型；打包前必须扫描并清除所有本机绝对路径与内网地址。
