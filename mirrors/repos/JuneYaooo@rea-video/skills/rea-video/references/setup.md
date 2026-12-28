# 安装与 VLM 配置

## 安装（一次性）

```bash
pip install "rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video"   # 需要 ffmpeg；Python ≥ 3.10
# 或在仓库里：bash scripts/install_skill.sh（装 CLI 并把 skill 链接到各 agent 目录）
rea-video --help
```

**Windows**（`install_skill.sh` 是 bash 脚本，没装 Git Bash 时手动做这几步）：

```powershell
winget install Gyan.FFmpeg     # 或 choco install ffmpeg；装完新开一个终端
git clone https://github.com/JuneYaooo/rea-video; cd rea-video
pip install ".[ocr]"
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
New-Item -ItemType Junction -Path "$HOME\.claude\skills\rea-video" -Target "$PWD\skills\rea-video"
```

Windows 上 `pip` 用的是 PATH 里第一个 Python：同时装过 3.8 和 3.12 的机器上，默认解释器低于 3.10 时这一步会直接报 `requires a different Python: 3.8.10 not in '>=3.10'`。先 `py -0p` 看有哪些版本，再用 `py -3.12 -m pip install ".[ocr]"`；装完找不到 `rea-video` 命令时，用 `py -3.12 -m rea_video` 运行。

`Junction` 不需要管理员权限（`SymbolicLink` 需要）；仓库路径带中文或空格不用特殊处理。`rea-video pdf` 会用 `Program Files` 或 `%LOCALAPPDATA%` 下的 Chrome / Edge，装在别处就设 `REA_CHROME`。

pip 报 `externally-managed-environment`（Homebrew / 新版 Ubuntu 的系统 Python）时，不要加 `--break-system-packages`，改用
`pipx install "rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video"`，或直接跑 `install_skill.sh`（会自动改用 pipx 或仓库内 `.venv`）。

报 `onnxruntime` 找不到匹配的安装包（如 `no wheels with a matching Python ABI tag`）时，是默认 Python 太新、依赖还没出对应版本：换一个 3.10–3.14 的解释器，`pipx install --python python3.12 "rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video"` 或 `PYTHON_BIN=python3.12 bash scripts/install_skill.sh`。`install_skill.sh` 自动选解释器时已经优先 3.10–3.14。3.10–3.14 都能装全 `[ocr]`：3.12 及以下用 `rapidocr-onnxruntime`，3.13 起自动换成 `rapidocr` 3。

在 Python 3.12 及以下手动装了 `[ocr]` 时，OCR 依赖会再装一套 `opencv-python`，和 rea-video 用的 `opencv-python-headless` 抢同一个 `cv2` 目录。装完跑一次：
`pip uninstall -y opencv-python && pip install --force-reinstall --no-deps "opencv-python-headless>=4.8,<5"`（`install_skill.sh` 会自动做）。

## 本地语音识别（可选）

没有烧录字幕、也没开能听声音的 VLM 时，台词从哪来？装上可选的语音识别：

```bash
pip install "rea-video[ocr,asr] @ git+https://github.com/JuneYaooo/rea-video"   # 已装过就 pip install sherpa-onnx
```

装了之后 `decompose` 会自动在分离出的人声干声上识别（SenseVoice，中 / 英 / 日 / 韩 / 粤；首次使用下载约 160 MB 模型到 `$REA_VIDEO_MODELS`，默认 `~/.cache/rea-video/models`），
一分钟的片子几秒钟。结果在 `breakdown.json` 的 `speech.lines`（每句有起止时间），报告「脚本」表和 `review_tasks.json` 每镜的 `said` 会用它。`--no-asr` 可跳过。
台词是孟加拉语时加 `--asr-lang bn`（或 `rea-video prefs asr_lang bn` 设成默认）：SenseVoice 不认孟加拉语，会把它听成英 / 日 / 韩文的乱码；
`bn` 换用孟加拉语的流式识别模型（另下约 90 MB），`speech.language` 是 `bn`，识别出的句子不带标点。
台词是西班牙语时加 `--asr-lang es`（或 `rea-video prefs asr_lang es`）：SenseVoice 同样不认西班牙语，会把它听成英 / 日 / 韩文的乱码；
`es` 换用西班牙语识别模型（NVIDIA FastConformer，另下约 107 MB），`speech.language` 是 `es`，识别出的句子带标点和大小写。
同一个可选包还会分出说话人（另下约 35 MB 模型）：多人对话时台词带上是谁说的，并给每人输出一条音轨，见 `audio.md`。

这是机器听写，会有同音错字、专有名词听错：画面上有字幕时以字幕为准，VLM 给了台词时报告用 VLM 的；引用台词给用户时注明"语音识别，未校对"。
长句里逐句的时间是按字数估的（`timing: estimated`），整段的起止是测出来的。没装时 `speech.reason` 是 `not_installed`，其余照常。

## VLM 配置（备用）

agent 自己能看图或看视频时不用配：由它看（见 SKILL.md「看图 / 看视频复核并入」）。没有 agent 在场的批量任务，或 agent 听不到声音而你要拆声音时再配。

VLM 是能看图/看视频的多模态大模型（Gemini、GPT-4o、豆包、Qwen-VL 等）。不开 VLM，工具只靠像素统计、帧率、OCR、元数据判断，照样能跑完、出报告，但**实拍 / AI / 3D 的区分明显变弱**，音效清单也只有信号层的低置信候选。开了 VLM，工具会把每个镜头的短片段和关键帧发给它，再和确定性结果融合。

两种配置：

- Gemini：设置 `GEMINI_API_KEY`（模型用 `REA_GEMINI_MODEL` 改），走 Gemini 官方接口，连声音一起看视频片段；视频会上传到 Google，用完即删。走兼容 Gemini 接口的中转时设 `REA_GEMINI_BASE_URL`
- 其他多模态模型：设置 `REA_VLM_BASE_URL` / `REA_VLM_API_KEY` / `REA_VLM_MODEL`（可写多个模型、逗号分隔，前一个失败自动换下一个）。设置了这一组时优先用它

**怎么给它看，由工具按模型的能力定**：每个模型第一次用时，工具发一段 4 秒的测试片，看它一秒能看到几帧、听不听得到声音，结果存在 `$REA_VIDEO_HOME/readers.json`（看得清动态的存 30 天，否则存 1 天），换模型会自动重测。

- 能调帧率的（Gemini）：短片段按更高的帧率看，表情和运镜这类快的变化看得更全。`REA_VLM_BASE_URL` 指向的服务也支持 Gemini 原生接口时自动改走原生接口，走不通就退回普通形式。
- 一秒只看一帧左右、又不能调的：表情片段多放慢一些再给。
- 实际看不到动态的：改给关键帧，不浪费时间传视频。
- `REA_VLM_VIDEO_READER` 指定的看片模型用不了（例如 agy 需要登录）：自动换成主模型接着看。
- 全程量出来是固定机位的镜头不再问运镜，直接写固定。

不想发测试片就设 `REA_VLM_PROBE=0`，这时一律按普通形式发。

用 `--env-file <某个 .env>` 读取配置。**不要把密钥写进对话、仓库或报告，也不要打开 .env 看内容。**

用户没配 VLM 时：照常不加 `--vlm` 跑，不要因此中止任务。

- **你自己能看图或看视频（多模态 agent）**：你就是这次的"VLM"，不需要建议用户另配。按 SKILL.md 第 1 节的「看图 / 看视频复核并入」做：`rea-video sight` → `rea-video review` → 看片段或图填答案 → `rea-video apply-review`，你的判断会并入工具结论和报告。结论里写"未开 VLM，由 agent 看图复核"。
- **你看不了图**：遵守 `review.md` 的「看不了图时的规则」，并在回复末尾用一句话建议配置 VLM（说明能提升实拍/AI/3D 的区分和音效识别）。
- 实测（仓库 eval/RESULTS.md）：agent 看图复核并入比单开 Gemini VLM 更准；Gemini 容易把卡通 3D 风格的 AI 视频判成 3D 渲染、把画进画面的游戏界面判成录屏。所以能看图时**一定要做看图复核**，开了 VLM 也要做，并且独立判断，不要照抄 VLM。
- 外部 VLM 仍有你替代不了的部分：你只能看静帧、听不了声音时，它能补上动作的过程和音轨。没有它，音效和人声来源照样标"待确认"。

**VLM 是否真的生效，以 `rea-video summary` 的 `VLM:` 一行为准**（也在 `breakdown.json` 的 `analysis.vlm.status`）：`ok` 已生效、`partial` 部分镜头有结果、`failed` 请求了但全部调用失败（例如服务端 503）、`not_configured` 请求了但没找到配置、`off` 没请求。`failed` / `not_configured` 等同没开 VLM，报告里要如实写，不能写"已开 VLM"。镜头很多时这一行会写"只送了 a/n 个镜头"：默认最多 60 次调用，没送的镜头只靠确定性取证，需要全看就加 `--max-vlm-shots N` 重跑，或对这些镜头做看图复核。
