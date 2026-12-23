# `Ming-3.0` 语音系列（`mlx-audio`）后端速查

本文件记录在 Apple Silicon Mac + `mlx-audio >= 0.6.11`（`mlx >= 0.32.5`）下使用 `Ming-3.0` 语音系列的具体接口约定，供 `voice_cli_template.py` 与 hill-climb 阶段参考。

## 1. 本地模型与 Hugging Face 仓库

| 简称 / 精度 | Hugging Face 仓库 ID | 磁盘占用（约） | 建议统一内存 | 说明 |
| :--- | :--- | :--- | :--- | :--- |
| `Ming-3.0-tts-tiny (7.9B)` BF16 全精度 | `mlx-community/Ming-3.0-tts-tiny-bf16` | 17 GB | `>= 32 GB` | 克隆像真度与音质上限最高 |
| `Ming-3.0-tts-tiny (7.9B)` 8-bit 量化 | `mlx-community/Ming-3.0-tts-tiny-8bit` | 9.9 GB | `>= 24 GB` | 仅略逊于 BF16，速度更快、内存减半 |
| `Ming-3.0-tts-tiny (7.9B)` 4-bit 量化 | `mlx-community/Ming-3.0-tts-tiny-4bit` | 6.2 GB | `>= 16 GB` | 轻量端侧备选 |
| `Ming-3.0-tts-0.5B` BF16 全精度 | `mlx-community/Ming-3.0-tts-0.5B-bf16` | 2.8 GB | `>= 16 GB` | 速度快约 2 倍，高频洁净度与声纹还原弱于 `tiny` |

## 2. 关键调用细节

- **Python 环境**：如果机器上单独安装了 `mlx-audio` 虚拟环境（与主 `.venv` 分离），运行前先激活对应环境，确保 `import mlx_audio` 可用。
- **任务路由（`lingv3_tts`）**：`task="seed"` 仅接受中文（`zh`）与英文（`en`）；日语（`ja`）、韩语（`ko`）、德语（`de`）、法语（`fr`）、西班牙语（`es`）必须使用 `task="multilingual"` 并传入 `lang_code`。
- **声纹提取器**：`from mlx_audio.tts.models.lingv3_tts.speaker import SPEAKER_SUBPATH, SpeakerEncoder`。初始化时必须传入 `Path(model.config.model_path) / SPEAKER_SUBPATH`（即 `campplus.safetensors` 文件路径），传入目录会触发离线下载错误。
- **参考音频规范**：建议 5–10 秒、`>= 44.1 kHz` 单声道 WAV、前后预留约 300 ms 静音、无 >1 s 长静音段、无截幅与背景音、语义完整、峰值约 -6 至 -3 dBFS；严禁对参考音频跑 `ffmpeg afftdn` 谱减降噪。
- **同语种 vs 跨语种选型**：同语种（如中文参考说中文）默认保留 `task="seed"`（传 `ref_audio` + `ref_text`）以保留原声语调与节奏，配合高质量录音室参考和 `cfg_scale=1.75` 提升音质；仅在跨语种（如日语参考说中文）或需要主动改写情绪/语速/风格时，才切到只传 `spk_emb`（不传 `ref_text`）的 `basic`/`emotion`/`freeform` 模式。
- **改情绪/语速/风格时不要传 `ref_text`**：传入 `ref_text` 会让模型延续原参考音频的语速和情绪。只传 `spk_emb`（不传 `ref_text`）才能让 `emotion`、`basic`、`freeform` 或多属性 JSON 真正生效。
- **高层接口互斥**：`mlx-audio 0.6.11` 的 `model.generate()` 把 `emotion`、`basic`、`freeform`、`voice_design`、`dialect`、`ip` 做成互斥模式。需要同时控制多个属性（例如 `情感="高兴"` + `语速="慢速"` + `风格="轻声带笑"`）时，必须通过底层多属性 JSON 构造 `<role>ASSISTANT</role>` 提示词（见 `voice_cli_template.py` 中的 `generate_multi_attr_json`）。
- **换行符陷阱**：`Ming-3.0-tts-tiny (7.9B)` 正文中的换行符 `\n` 容易触发停止判断提前结束（约 1.2 秒截断）。送入模型前必须折叠为标点或空格。
- **单次长度上限**：默认 `max_tokens` 约对应 20 秒（约 100–120 字）。长文本必须按 16–38 字短句切分，并按 `max(140, min(320, int(n_chars / 2.2 * 12.5) + 40))` 动态估算。每段都只固定传入最初的参考音频，**不要把上一段生成的音频拼回参考音频**。

## 3. 官方 14 个行内副语言标签

区分大小写，必须使用半角方括号；不要自行编造 `[Pause]`、`（压低声音）` 等未登记标签（会被直接念出来）：

- `[Breathing]`（换气）、`[Cough]`（咳嗽）、`[Sigh]`（叹气）、`[Laughter]`（笑声）、`[Uhm]`（犹豫）
- `[Surprise-ah]`、`[Surprise-oh]`（惊讶）
- `[Dissatisfaction-hnn]`（不满）、`[Confirmation-en]`（肯定）
- `[Question-ei]`、`[Question-ah]`、`[Question-en]`、`[Question-oh]`、`[Question-huh]`（疑问）

## 4. 可选离散控制值

- `emotion`：`中性`、`高兴`、`悲伤`、`愤怒`、`恐惧`、`厌恶`、`惊讶`
- `speed`：`慢速`、`中速`、`快速`
- `pitch`：`低`、`中`、`高`
- `volume`：`低`、`中`、`高`
