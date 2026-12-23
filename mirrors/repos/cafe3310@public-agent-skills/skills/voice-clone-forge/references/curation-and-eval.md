# 阶段 1–2：参考音频整理、评测搭建与基线审计

## 1. 音频洗净、参考切分与筛选

### 含背景音乐与混响素材的洗声提质链

若原片垫有近单声道背景音乐（侧声道比中声道低 25 dB 以上，无法用声道相减消音）或明显房间混响、有损压缩高频发闷，按以下流程处理，**严禁对 `Ming-3.0-tts` 参考音频使用 `ffmpeg afftdn` 传统谱减降噪**（其相位与频谱残影会破坏声学编码与停止判断，实测测试集暴跌约 8.9 分）：

- 环境隔离：用 `uv` 单独建清洗环境（避免与 `mlx-audio` 依赖冲突），如遇国内 PyPI 镜像 403 需显式指定官方源并补装 `audioread`：
  ```bash
  uv venv --python 3.12 .venv-audio-clean
  uv pip install --python .venv-audio-clean/bin/python --default-index https://pypi.org/simple \
    "audio-separator[cpu]" audioread soundfile scipy onnxruntime
  ```
- Apple Silicon 上 `audio-separator` 会自动启用 PyTorch MPS 与 CoreML，且 Roformer 权重托管在 GitHub Releases（不依赖 Hugging Face）。推荐三步链：
  1. 人声分离：`vocals_mel_band_roformer.ckpt`（去除连续背景音乐与大部分音效，实测可把背景洁净度 BAK 从 3.1 提到 4.1+ 且不漂移 CAMPPlus 声纹）。
  2. 去房间混响：`deverb_bs_roformer_8_384dim_10depth.ckpt`（消除室内盒音与混响尾音，静音底噪可降至 -80 dBFS 以下）。
  3. 温和近场录音室均衡与压限（可选对照，保留纯去混响版作声纹锚点）：`highpass=f=80:poles=2,equalizer=f=250:t=q:w=1.1:g=-3.0,equalizer=f=1800:t=q:w=1.4:g=1.2,highshelf=f=4200:t=q:w=0.7:g=3.5,highshelf=f=9500:t=q:w=0.7:g=2.2,acompressor=threshold=-20dB:ratio=2.2:attack=15:release=120:makeup=2,alimiter=limit=-2.0dB:attack=5:release=50`。
- 若原片存在无配乐的天然干声间隙，也切出 1–2 段作为未分离对照与声纹真实性锚点；不要盲目套用重度生成式语音重建（如重度 Resemble Enhance / VoiceFixer），以免悄悄改变说话人音色特征。

### 切片规范与筛选

- 优先选择单人干声、无明显背景音乐、无爆音削波、语义完整、情绪贴近目标风格的片段。
- 参考规范（适配 `Ming-3.0-tts`）：时长 5 至 10 秒，采样率 `>= 44.1 kHz` 单声道 `pcm_s16le` WAV，前后各预留约 300 ms 干净静音，内部不含 `> 1 s` 长静音段，无截断与多说话人，峰值控制在约 `-6` 至 `-3 dBFS`（RMS 约 `-19` 至 `-22 dBFS`），边缘做 15 ms 线性淡入淡出。
- 有效语音时长比总时长更重要。实测中，一段总长 5.0 秒但中间有 1.8 秒停顿（有效语音仅 2.6 秒）的参考在跨语种与日语多语种模式下明显不如总长 7.0 秒、包含 4 个完整短句（有效语音 4.1 秒）的参考稳定。
- 声纹相似度锚点（`identity_anchor_refs`）应固定为未经大幅 EQ 修饰的纯去混响/天然干声切片，防止后续均衡调音反向扭曲评测标尺。

### `ref_catalog.json` 建议字段

每条切片记录 `ref_id`、`file`（相对文件名，便于后续打包）、`language`、`transcript`、`duration_s`、`estimated_snr_db`、`f0_median_hz`、`pause_ratio`、`speaking_rate_cps`、`metallic_tail_db`、`tone_tags` 与 `is_non_overlapping_core`。顶层记录 `default_ref_id`、`top_refs` 与聚合后的 `target_profile`（用于校准语速/基频/停顿贴合度）。

### 转写核对

- 不要盲信单一 ASR 的输出。如果本地 ASR 不支持目标语种（例如仅支持 `en`/`zh`），用支持多模态音频理解的本地模型（或 Agent 自身的多模态音频读取）直接逐条听取并核对精确文本。
- 参考音频对应的 `ref_text` 哪怕错一两个字，都会直接拖累零样本克隆的对齐稳定度。

## 2. 评测集设计与隔离

- 规模建议：12 条原创日常台词（若为双语则各 6 条），按语种和情绪场景分层随机切分为 6 `train` / 6 `test`。单条长度 15 到 35 字，**正文内严禁包含换行符 `\n`**（部分语音模型遇到换行会提前触发停止判断）。
- 重复次数：`reps = 2`（每轮 24 条），用来估算同配置下的随机波动（噪声底）。
- 锁死评测器：把 `cases.json`、`grader.py`、`runner.py` 写入 `_state.json.harness_paths`，运行器启动前校验 SHA256，防止迭代中无意改坏标尺。

## 3. 常见评测指标权重参考

总分 `0–100`，另设二值 `pass` 门禁（例如 `score >= 75`、`cer <= 0.20`、`spk_sim >= 0.62` 且无截断/超时）：

- 声纹相似度（约 30%）：用声纹编码器（如 CAMPPlus）计算生成音频与核心参考池的余弦相似度。映射区间要留足上限空间（例如 `[0.45, 0.90] -> [0, 100]`），避免高分扎堆饱和。注意 `SpeakerEncoder` 必须传入 `campplus.safetensors` **文件路径**，不能传目录路径。
- 目标语字错率 CER（约 30%）：越低越好；超过 0.25 给予明显惩罚。
- 高频金属音（约 12–15%）：计算 6–10 kHz 相对每帧中位数的窄带尾段尖峰（dB），针对真实干声基线校准区间（例如 18–38 dB 或 22–44 dB）。**务必给中位数加相对帧均功率的宽带底限**（`med = max(np.median(b), np.mean(spec) * 1e-4)`，即 `-40 dB`），否则极干净的低底噪录音室输出会因为分母变小反被误扣成高金属音。
- 神经网络主观音质（可选，约 15–20%）：可用 CPU 运行 Microsoft DNSMOS P.835（`sig_bak_ovr.onnx`）与 P.808（`model_v8.onnx`）辅助评估去噪洁净度与录音室质感；但要注意 DNSMOS 偏爱平缓工整的播音腔，**绝不能凌驾于人类盲听对口语活力的判断**。
- 风格贴合度（约 13–20%）：对比真实参考的基频中位数、语速、停顿占比，并检查是否提前截断（如有效时长 `< 1.2s`）或拖出超长尾静音（`> 3.5s`）。
- 洁净度（约 5%）：检查是否削波（`peak >= 0.995`）、近乎静音或静音段底噪抬升。

## 4. 必须防住的评测器坑

1. 日语汉字与假名等价误扣：如果只做片假名转平假名，ASR 把 `おつかれさま` 写成 `お疲れ様`、`いや` 写成 `嫌` 会造成高达 6–12 分的虚假扣分。解决方法是**仅在计算日语 CER 时**使用 `pykakasi` 做汉字到平假名读音归一化，并在转换前手工消歧常见量词（`1–10分`、`1日/一日`）；计算语速 `rate_cps` 时仍保留表层字符数，避免分母膨胀。
2. 日语 ASR 贪婪复读循环：部分生成式多模态模型在 `temperature=0.0` 下默认 `no_repeat_ngram_size=0`，遇到拉长音（如 `ふわぁ`）会陷入 `ー` 的无限复读，把一条完全正确的音频判成 `CER=0.94`。解决方法是显式传入 `no_repeat_ngram_size=6`，并在检测到 `re.search(r"(.)\1{8,}", hyp)` 时按 `3`、`2` 确定性重试。
3. 中文同音虚词与生僻字误扣：计算中文 CER 时统一归一化「的/地/得」；若台词包含生僻字（如「貉」），Step 0.5 抽听核查 ASR 是否在发音完全正确时固定输出常见同音字（如「盒」），确认属实后做定向同音归一化并原地重评。
4. `metallic_spike_db` 干净底噪分母陷阱：若某轮把 6–10 kHz 绝对底噪压低了 8 dB 以上且峰值也更低，未加宽带底限的 `p99 / median` 反而会上涨 4–6 dB。发现指标与听感背离时先查绝对频带功率，修复后原地重评全部历史版本。

## 5. 硬件与并发控制

- macOS 默认没有 `flock` 命令行工具，统一在 Python 中使用 `fcntl.flock` 锁定共享文件（如 `/tmp/mlx_gpu.lock` 或 `<work_dir>/.mlx_gpu.lock`）。
- 在 48 GB 统一内存的 Mac 上，把「TTS 合成」「中文 ASR」「日语 ASR」「声纹提取」拆成独立阶段（最好通过子进程重启或显式 `del model; gc.collect(); mx.clear_cache()`），确保同一时间只有一个大模型常驻内存。

## 6. 基线审计清单（Step 0.5）

- 从原始 `results.jsonl` 自行重算 `train`、`test` 与全量均值，不盲信汇总文件。
- 核对每条记录的 `model` 字段来自实际加载的模型目录/配置，而不是写死的字符串。
- 计算同题双 rep 的波动幅度（成对 95% 置信区间半宽）与剩余提升空间（`100 - baseline_test`），把保留阈值 `delta` 设在噪声底之上（例如 `1.5` 分）。
- 亲自抽听 `train` 集得分最低的 2 到 3 条音频，逐字对比 ASR 文本与目标文本；一旦发现评测器误判，先修复并在原地重评全部已有版本（无需重新合成）。
