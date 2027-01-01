# 07｜开源视频生态 8 大赛道选型与安全核查指南

> 本手册配合本地零依赖检索脚本 [skill_finder.py](../scripts/skill_finder.py) 与离线核心索引 [ecosystem_index.json](../data/ecosystem_index.json) 使用，同时支持 **`--live` 实时检索 GitHub 公开仓库**，帮助编码 Agent 在几秒内选出匹配需求、安全可控的开源视频引擎与 Agent 技能。

---

## 一、8 大开源视频技术赛道路由矩阵

| 赛道 ID | 赛道名称 | 核心适用场景 | 典型技术代表 |
|---|---|---|---|
| `engines` | 🧱 核心渲染引擎 | 确定性编程视频渲染、Web/React/HTML 转视频、GPU/WebGL 管线 | Remotion, HyperFrames, Motion Canvas, Three.js, FFmpeg |
| `motion` | 🎞 动效与矢量排版 | 品牌 Logo 演绎、动态字体、SVG/Lottie 界面微动效、曲线动画 | GSAP, Lottie-Web, Theatre.js, PixiJS, Paper.js |
| `promo` | 📣 产品宣传与商业演示 | SaaS 发布片、应用操作展示、落地页商业短片与录屏包装 | OneTake, Motion Video Kit, Diffusion Studio |
| `explainer` | 🎓 科普与知识可视化 | 数学物理推导、论文/代码仓库讲解、数据图表与白板动画 | Manim, Movy, D3, Reveal/HTML Slides-to-Video |
| `editing` | ✂️ 智能剪辑与字幕后期 | 自动去静音口癖、语音转字幕卡点、命令行批量混剪与 B-roll | Whisper / Whisper.cpp / WhisperX, Auto-Editor, MoviePy, Editly |
| `shorts` | 📱 短视频与社交竖屏 | 9:16 竖屏口播、轻量卡通/简笔画动画、批量社媒模板化出片 | Stickman 动画管线, Revideo, Short-form CLI 流水线 |
| `animation` | 🎨 2D/3D 剧情与生成视频 | 2D 卡通演绎、3D 角色动画、开源视频生成模型与节点工作流 | Blender, ComfyUI, Wan2.1, Open-Sora, CogVideoX, p5.js |
| `audio_avatar` | 🎙 语音、口型与音乐视频 | 开源配音/克隆、人像口型驱动、音频可视化与节拍同步 MV | LivePortrait, MuseTalk, SadTalker, F5-TTS, Bark, CosyVoice |

---

## 二、快速检索命令（支持离线精选 + GitHub 实时联网 + 6 语种切换）

```bash
FINDER=~/.agents/skills/video-code-studio/scripts/skill_finder.py

# 1) 查看 8 大赛道离线统计（支持 --lang zh-CN|zh-TW|en|es|ru|ja）
python3 "$FINDER" --stats --lang zh-CN

# 2) 按赛道 / 关键词 / 编程语言检索本地精选生态索引
python3 "$FINDER" -t engines --lang zh-CN
python3 "$FINDER" -q "remotion subtitle" --lang en
python3 "$FINDER" --code-lang Python -n 15

# 3) 实时联网检索 GitHub 公开仓库（发现最新高星 AI 视频 Skill 与工具）
python3 "$FINDER" --live -q "claude video skill remotion" -n 10 --lang zh-CN
python3 "$FINDER" --live -q "agent motion graphics mp4" --min-stars 50 --lang en

# 4) 输出拉取第三方开源仓库前的 5 项本地安全核查清单
python3 "$FINDER" --audit-checklist --lang zh-CN
```

---

## 三、第三方开源项目安全引入红线（执行前强制自检）

当 Agent 准备替用户克隆、安装或运行任何外部 GitHub 开源视频技能/脚本时，必须先过以下 5 项本地安全检查，发现任一高危特征须立即暂停并由用户人工确认：

1. **禁止盲跑远程安装脚本**：拒绝未经审查的 `curl ... | bash`、`npx` 未知包自动执行或加密混淆的 Shell/Python 代码。
2. **核查凭证与环境变量读取**：检查代码是否试图读取 `~/.ssh`、`~/.aws`、浏览器 Cookie 或非任务相关的环境变量并外发。
3. **核查文件系统写入边界**：确认脚本文档读写范围限定在当前工作目录或显式指定的输出目录内，不修改系统配置或全局启动项。
4. **核查开源许可证兼容**：商用项目必须核对目标仓库的 `LICENSE` 文件（区分 MIT / Apache-2.0 / BSD 等宽松协议与 GPL / AGPL / 商业附加限制协议）。
5. **优先零依赖与沙箱试跑**：简单动画、字幕压制与格式封装优先用本技能包内置零依赖方案完成，避免为了小功能引入臃肿且不可控的外部依赖树。
