# 阶段 4–5：人类盲听、CLI/TUI 契约与脱敏打包

## 1. 盲听 A/B 标注与解盲原则

离线音频指标（`metallic_db`、`spk_sim`、`cer`）能高效筛掉坏样本，但无法完全替代人耳对「清晰度、自然度、可爱感、语气贴合度」的判断。

启动盲听面板（将 `hitl_panel.py` 复制到实验目录后运行，随机隐藏对比两个版本）：

```bash
cd /path/to/.eval-hillclimb/<voice-slug>
python3 hitl_panel.py \
  --gate final_ab \
  --mode ab \
  --va baseline \
  --vb v9 \
  --split all \
  --rep all \
  --port 8805
```

- 面板支持 `1` / `2` 在同一时间点无缝切换 A 与 B、3 轨差异波形与热点跳转，以及 `HTTP 409` 门禁校验（防止旧标签页把票写错文件）。
- 投票结束后，读取 `hitl/final_ab.json` 与 `hitl/final_ab_key.json` 解盲（面板中 `choice=1` 表示 A 更好，`2` 表示差不多，`3` 表示 B 更好）。
- 按总计与分语种统计胜/平/负，并逐条审阅用户的文字备注：
  - 若离线胜出版本在盲听中落败（例如因去金属音滤波略微损失清脆度），**立即回退到盲听胜出版本作为 CLI 默认配置**，把滤波改为 `--deess` 可选开关。
  - 若备注集中指向同一类听感瑕疵（例如跨语种中文「开头有一声杂音」），将其转化为 CLI 的默认处理或显式开关（例如 `--zh-anchor always|auto|never` 与孤立开头杂音裁剪）。

## 2. 生成的 CLI / TUI 契约（`scripts/voice_cli_template.py`）

生成的 CLI 应同时满足「脚本/自动化调用」与「交互式调音体验」：

### 命令行模式

- 输入来源：位置参数、`-f <file>` 文件、或标准输入管道（支持任意长度文本）。
- 任意长度处理：空行视为段落停顿（约 360 ms），单换行折叠为逗号（防止 1.2s 截断）；保护 `[Sigh]` 等行内标签不被拆断；CJK 按句末标点与逗号拆成短句（默认 12–38 字），英文按约 4 倍字符在句读处切分；按较慢语速动态估算 `max_tokens`；截断或超长尾静音自动换种子重试最多 3 次。
- 多段衔接：柔和裁边（`-55 dBFS` 开头留 80–100 ms 余量、25 ms 余弦淡入淡出）保留轻声辅音与呼吸；`±4 dB` 温和响度对齐；从参考音频最安静 8% 帧合成连续背景底噪铺在段落之间，避免「背景音突然断掉」。
- 播放与导出：`-o` 支持 `.wav`（`soundfile` 直出）以及 `.mp3` / `.m4a` / `.flac` / `.ogg`（调用 `ffmpeg`）；`-p` / `--play` 在生成后立即调用 macOS `afplay`（或 `ffplay` 回退）。
- 并发安全：仅在模型加载与推理阶段持有 `fcntl.flock` GPU 锁，编码与播放前立刻释放。

### 附加提示词、语速与情感控制

| 用户传入的控制项 | 实际调用方式（`Ming-3.0-tts-tiny`） |
| :--- | :--- |
| 均未指定（默认） | `task="seed"`（中/英）或 `task="multilingual"`（日/韩/德/法/西），传 `ref_audio` + `ref_text`，音色最贴近原声 |
| 仅 `--emotion` | 提取 `spk_emb`，**不传 `ref_text`**，走 `task="emotion"` |
| 仅 `--speed` / `--pitch` / `--volume` | 提取 `spk_emb`，**不传 `ref_text`**，走 `task="basic"` |
| 仅 `--prompt` / `--instruct` | 提取 `spk_emb`，**不传 `ref_text`**，走 `task="freeform"` |
| 同时指定 2 项及以上 | 提取 `spk_emb`，**不传 `ref_text`**，走底层多属性 JSON 绕过 `mlx-audio` 高层互斥 |
| `--speed-factor <float>`（如 `0.9`、`1.15`） | 在推理后通过 `ffmpeg atempo` 做连续细粒度变速（可在保持默认克隆模式时使用） |
| `--no-spk-emb` | 省略 `spk_emb` 与参考音频，让模型完全按 `--prompt` 或属性自由发挥 |

### 交互式 TUI 模式（`--tui`）

- 当用户显式传入 `--tui`，或在交互终端中不带文本参数直接运行脚本时进入。
- 采用 `rich`（已随 `mlx-audio` 安装，缺失时自动降级为纯文本 ANSI 界面）加 `termios` 单键导航，避免引入 `textual` 等额外重依赖。
- **中文/日文输入法兼容**：列表选择与参数切换使用单键，只有在输入附加提示词（`i`）或台词（`t`）时临时退出原始终端模式，使用标准 `input()`（多行可按 `e` 打开 `$EDITOR`），避免 `curses` 下 macOS IME 乱码。
- 核心快捷键：
  - `↑` / `↓` 或 `j` / `k`：切换参考音频
  - `Space`：后台试听 / 停止当前选中的参考音频
  - `t`：输入台词（`T` 用 `$EDITOR` 编辑长台词）
  - `i`：输入或清空附加生成提示词（`--prompt`）
  - `e` / `s` / `p` / `v`：循环切换情感、语速、音高、音量
  - `f`：设置连续变速倍率（如 `0.9` / `1.15`）
  - `m` / `l` / `a` / `d` / `u`：切换模型精度、语言、中文锚点策略、去金属音开关、声纹开关
  - `x`：手动调整 `cfg` / `steps` / `temp` / `seed`
  - `g` 或 `Enter`：生成并自动播放（TUI 会话内模型只加载一次，改参数无需重复等待冷启动）
  - `r`：重播上一条生成音频
  - `o`：修改默认导出文件名
  - `q` / `Esc` / `Ctrl+C`：退出 TUI（同时清理后台试听进程）

## 3. 脱敏与可移植打包（`scripts/package_bundle.py`）

使用一键打包脚本把 CLI、精简后的参考目录、参考 WAV、少量示例音频、`requirements.txt` 与 `README.md` 打成 `.zip`：

```bash
python3 scripts/package_bundle.py \
  --name myvoice \
  --refs-dir /path/to/fixtures/refs \
  --default-ref my_default_ref_id \
  --cfg 1.75 \
  --zh-anchor never \
  --samples /path/to/demo1.mp3 /path/to/demo2.mp3 \
  --out-dir /path/to/outputs/myvoice-bundle
```

> 中文母语参考音频请显式传入 `--zh-anchor never`（无需日->中两步锚点）；外语参考合成中文时再用 `--zh-anchor always` 或 `auto`。

打包检查清单：

- 去掉所有硬编码的虚拟环境 shebang（统一改为 `#!/usr/bin/env python3`）。
- 模型按 `./models/<name>` → `~/models/base/<name>` → Hugging Face 仓库 ID 自动回退查找，不打包数十 GB 模型权重。
- `ref_catalog.json` 只保留相对文件名、转写、时长、信噪比与标签，清除一切绝对路径与内部实验字段。
- 扫描所有文本文件，确认 0 条 `/Users/<name>`、`Downloads`、`.eval-hillclimb`、内网 IP 或无关仓库路径。
- 若参考音频来自第三方创作者，在 `README.md` 与交付回复中明确提示仅限个人学习与离线体验，不得公开发布或用于商业用途，并附上 `--ref your.wav --ref-text "..."` 替换说明。
