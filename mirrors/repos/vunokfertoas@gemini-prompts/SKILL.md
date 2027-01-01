---
name: video-code-studio
description: >-
  全栈 AI 代码生成视频、参考视频逆向取证反推提示词、高保真视频复刻与纯代码动画导演技能（GPT、Claude、Gemini、Muse、豆包工作、千问、MiniMax、Kimi 全平台都适用；原生支持 6 语种自由切换：简体中文/繁體中文/English/Español/Русский/日本語；内置零依赖本地视频解析与 6 语言交互可视化报告引擎、3 级拆片档案、商业级复刻门禁与双语提示词蓝图、8 赛道开源视频生态离线与 GitHub 实时检索工具以及 6 步纯代码自主出片 SOP）。
  当用户需要以下任一任务时激活本技能：(1) 拆解参考视频、鉴定镜头制作来源与后期改造痕迹、导出波形与 BPM 卡点、慢放抓帧高速瞬间、反推 AI 图像/视频提示词或纯代码动效规格，并产出 DOSSIER.md 拆片档案与 viewer.html/PDF 报告；
  (2) 高保真复刻或换主体二创参考视频（含实图优先与商品 8 维目视比对、虚构人物定妆与同场景连贯控制、原生对口型连续录制、干净底片与代码分层合成、本地时间线重组及 6 项交付门禁）；
  (3) 零付费 API 纯代码制作 1080p/60fps 有声 2D/3D 动画、产品宣传片、科普解说、动效 Logo 或 MV；
  (4) 按场景检索开源代码视频引擎与 GitHub 最新高星视频工具并做本地安全自检。
---

# Video Code Studio — 全栈 AI 代码视频导演与逆向反推工作台

> **适用平台**：**GPT（Codex / ChatGPT）、Claude（Claude Code / Claude Desktop）、Gemini（Antigravity / Gemini CLI）、Muse、豆包工作、千问（Qwen）、MiniMax、Kimi 全平台都适用！**  
> **6 语种自由切换**：原生支持 **`zh-CN`（简体中文）/ `zh-TW`（繁體中文）/ `en`（English）/ `es`（Español）/ `ru`（Русский）/ `ja`（日本語）**。当用户使用任一语言提问或指定切换语言时，全程跟随该语言输出，调用脚本时透传 `--lang <代码>`，并通过 `config set lang <代码>` 持久化偏好；生成的 `viewer.html` 右上角自带 6 语种即时切换栏。

---

## 一、核心模块化手册导航（按需渐进加载，极省 Token）

不要一次性读取全部文档；先锁定用户意图所属执行路径（**生态选型 → 路径 A**；**逆向拆解/提示词反推/高保真复刻 → 路径 B**；**纯代码自主出片 → 路径 C**），再按需打开对应手册：

| 编号 | 模块 | 核心内容 | 手册链接 |
|---:|---|---|---|
| 01 | 视频逆向取证工作流 | 6 大分析维度、7 条引擎命令、3 级省 Token 审片流与高速瞬间慢放 | [01-video-forensics-pipeline.md](./guides/01-video-forensics-pipeline.md) |
| 02 | 画面来源与音画核查 | 4 谱系 11 细分制作来源矩阵、7 类后期改造标记、易混画面鉴别与转场/音频核查 | [02-visual-source-and-audio-guide.md](./guides/02-visual-source-and-audio-guide.md) |
| 03 | 拆片档案与提示词反推 | 3 级 `DOSSIER.md` 规范、AI/代码反推写法、`swap_plan.yaml` 与 `assemble` 拼装 | [03-dossier-and-prompt-reverse-guide.md](./guides/03-dossier-and-prompt-reverse-guide.md) |
| 04 | 高保真复刻工程标准 | 6 阶段闭环、4 条红线、商品实图优先、虚构角色同场连续、原生对口型与 6 重门禁 | [04-production-fidelity-standards.md](./guides/04-production-fidelity-standards.md) |
| 05 | 双语提示词生产蓝图 | 静态防错清单、商品/人物/同场/原生同步对白/纯代码结构化蓝图与确认/验收模版 | [05-bilingual-prompt-blueprints.md](./guides/05-bilingual-prompt-blueprints.md) |
| 06 | 纯代码导演 6 步 SOP | Canvas 2D / Remotion / HyperFrames / Manim / Three.js 选型、视觉自检与立体声对轨 | [06-code-video-director-sop.md](./guides/06-code-video-director-sop.md) |
| 07 | 开源生态 8 赛道与安全 | 8 大视频技术赛道、离线索引 + GitHub `--live` 实时检索与 5 项本地安全核查红线 | [07-open-source-video-ecosystem.md](./guides/07-open-source-video-ecosystem.md) |

- **内置零依赖工具**：[video_analyzer.py](./scripts/video_analyzer.py) ｜ [skill_finder.py](./scripts/skill_finder.py) ｜ [ecosystem_index.json](./data/ecosystem_index.json)

---

## 二、内置零依赖 CLI 速查（支持 6 语种）

```bash
ANALYZER=~/.agents/skills/video-code-studio/scripts/video_analyzer.py
FINDER=~/.agents/skills/video-code-studio/scripts/skill_finder.py

# 1) 视频逆向拆解、可视化 6 语言报告、慢放抓帧与本地时间线重组
python3 "$ANALYZER" analyze ref.mp4 -o out/ref --lang zh-CN      # 全量解析 -> DOSSIER.md + analysis/*.md + viewer.html
python3 "$ANALYZER" digest out/ref --lang en                     # 任意语种打印紧凑摘要
python3 "$ANALYZER" merge-audit out/ref --reviewer agent         # 融合 audit_notes.json 视觉审片并刷新报告
python3 "$ANALYZER" inspect-window ref.mp4 -o out/ref --start 5.0 --end 7.0 --step 0.1 --speed 0.25
python3 "$ANALYZER" assemble out/ref                             # 重建静态/推拉镜头并合入替换片段与原音轨
python3 "$ANALYZER" export-pdf out/ref                           # 静默导出可打印 viewer.pdf
python3 "$ANALYZER" config set lang zh-CN                        # 持久化默认语言（zh-CN/zh-TW/en/es/ru/ja）

# 2) 开源视频生态检索（离线 8 赛道精选 + GitHub 公开仓库实时联网搜索）
python3 "$FINDER" --stats --lang zh-CN
python3 "$FINDER" -t engines --lang zh-CN
python3 "$FINDER" --live -q "remotion video agent skill" --min-stars 50 --lang en
python3 "$FINDER" --audit-checklist --lang zh-CN
```

---

## 三、三大核心执行路径

### 路径 A：开源视频生态选型与安全引入
1. 读取 [07-open-source-video-ecosystem.md](./guides/07-open-source-video-ecosystem.md)，先用 `skill_finder.py` 在本地 8 大赛道中匹配合适引擎或技能，必要时附加 `--live` 实时检索 GitHub 公开高星仓库。
2. 引入外部脚本或仓库前，必须严格执行 5 项本地安全核查红线（拒绝未审查的远程管道脚本、检查凭证读取与写入边界、核对开源许可证），发现风险先向用户报告再执行。

### 路径 B：参考视频逆向拆解、提示词反推与高保真复刻
1. **按需加载规范**：拆解反推读 `guides/01..03-*.md`；进入商业级高保真复刻或组装双语提示词时，必读 `guides/04-production-fidelity-standards.md` 与 `guides/05-bilingual-prompt-blueprints.md`。
2. **执行信号层全量解析**：运行 `video_analyzer.py analyze ref.mp4 -o out/ref`，自动产出 3 级 `DOSSIER.md` 拆片档案、`contact_sheet.jpg`、`waveform.png`、逐段三联帧与首尾帧、`audit_queue.json`/`audit_notes.json` 及内置 6 语种切换栏的 `viewer.html`。
3. **视觉看图复核并融合（严禁凭猜测下定论）**：
   - 亲眼审阅 `contact_sheet.jpg` 与 `frames/clip_XXX_tri.jpg`，在 4 谱系 11 细分制作来源与 7 类后期改造标记中给出有据判定，严格分离底片与后期包装图层、真实像素素材与参考图；写入 `audit_notes.json` 后运行 `merge-audit` 自动刷新全部报告。
   - 遇到魔术、反转、高光或画面异常，运行 `inspect-window` 导出高密帧网格与 `0.25x` 慢放解析短片。
4. **高保真复刻铁律与提示词装配**：
   - 守住四条红线（口播按语速定长且总时长锚定目标 `±5%/±8%`；底片绝对纯净不写字幕角标；无真实抠像不做假遮挡；非物理图层拖拽走代码分层合成）。
   - 商品镜头坚持「实图优先」与无他人人脸矩形裁切，附 8 字段正面事实卡与 8 维目视比对（二次失真强制回退实图动效）；角色默认新建虚构人脸并分离「脸部肖像 × 同场定妆」；连续说话合并为连贯原生对口型录制段；发起付费生成前先提交单条一次性预算与提示词确认单。
   - 换主体先写 `swap_plan.yaml` 校验动作物理可行性；替换镜头就绪后写入 `assembly/sources.json` 并运行 `assemble` 拼装成片；纯代码镜头无缝移交下方**路径 C**。
5. **6 重终验门禁**：围绕口播转写匹配度（`≥85%`）、总时长偏差、商品 8 维比对、同场与小窗头肩检查、切口转场与字幕可读性（字高 `≥2%`）及诚实留痕完成终验并输出 `DELIVERY_QA.md`。

### 路径 C：零付费 API 纯代码自主导演成片 SOP
严格遵循 [06-code-video-director-sop.md](./guides/06-code-video-director-sop.md) 的 6 步确定性闭环：
1. **锁定规格与环境体检**：明确分辨率、帧率、时长、声画要求与系统字体/浏览器/FFmpeg 可用性。
2. **分镜与卡点排期**：按帧区间 `[start_frame, end_frame)` 规划幕次与三层视觉动态（主动作 + 次级跟随 + 环境微动），解说片先定语音时长再反推镜头帧数。
3. **确定性纯函数渲染**：基于 `HTML5 Canvas 2D` / `Remotion` / `HyperFrames` / `Manim` / `Three.js` 实现无状态 `renderFrame(frameIndex)`，固定种子随机数支持多进程并行渲染。
4. **关键帧强制视觉自检**：全量渲染前先抽渲 8–12 张关键帧 PNG 逐张审图，排查遮挡、越界、字体回退与曝光问题。
5. **程序化立体声配乐与音效**：使用 `Python + NumPy` 生成 48kHz 立体声配乐与精准对齐事件帧的音效（RMS 约 `-14 dBFS`，峰值 `< -0.5 dBFS`）。
6. **并行封装与 `ffprobe` 终验**：H.264 (`yuv420p`) + AAC (`256kbps`, `48kHz`) + `+faststart` 封装 MP4，运行 `ffprobe` 核验所有流指标达标后交付。
