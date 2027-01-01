# 03｜3 级拆片档案规范、多路线提示词反推与换主体改编

> 本手册定义内置引擎 `scripts/video_analyzer.py` 产出的 **3 级拆片档案（Studio Dossier）** 目录格式、三类下游提示词反推写法，以及基于 `swap_plan.yaml` 的换主体二创与本地无损时间线拼装流程。

---

## 一、3 级拆片档案目录规范（`DOSSIER.md` + `analysis/`）

为了避免把动辄数万行的原始检测 JSON 直接塞进对话上下文，解析结果默认按「总览 → 专题表 → 单镜卡」3 个层级组织：

```text
out/<project_name>/
├── DOSSIER.md                # L1 总览：YAML 参数卡 + 制作结构占比 + 导航索引（优先阅读）
├── viewer.html               # 离线交互可视化报告（右上角支持 6 语言实时切换，可导出 viewer.pdf）
├── contact_sheet.jpg         # 全片缩略图联系表（多模态看图第一步必看）
├── waveform.png              # 音轨波形图（红色竖线标示自动检出的场景切点）
├── analysis_data.json        # 完整机器数据（供脚本读取与融合，勿整份粘贴进对话）
├── audit_queue.json          # 待多模态视觉核查清单（低把握度镜头自动标高优先级）
├── audit_notes.json          # 视觉审片回填模板（填完后执行 merge-audit 自动刷新全部报告）
├── frames/
│   ├── clip_001_tri.jpg      # 单镜头 首/中/尾 三联参考图
│   ├── clip_001_in.jpg       # 单镜头高清入点帧（用于图生视频/首帧控制）
│   └── clip_001_out.jpg      # 单镜头高清出点帧（用于首尾帧控制）
├── window_clips/             # 运行 inspect-window 生成：局部高密帧图 + 慢放解析短片
├── assembly/                 # 运行 assemble 生成：preview.mp4 + manifest.md + sources.json
└── analysis/                 # L2–L3 按需读取的专题拆解文档
    ├── shotlist.md           # L2 逐镜总表（时间码、帧号、画面内容、来源判断与置信度、复刻建议）
    ├── cadence.md            # L2 精确帧号 @f、剪辑密度、0.5s 画面变化能量曲线与主导色板 Hex
    ├── audio_map.md          # L2 响度指标、BPM 估算、卡点率、静音停顿段与听审来源记录
    ├── assets.md             # L2 视觉画风、角色/场景/道具锚点及真实素材清单
    ├── overlays.md           # L2 字幕、标题、贴纸与画中画包装时间轴（与底片严格隔离）
    ├── prompts.md            # L2 逐镜/合并单元反推提示词与纯代码动效规格汇总
    ├── highlights.md         # 局部高速瞬间四阶段解析（运行 inspect-window 后自动追加）
    └── clips/c001.md ...     # L3 单镜深度档案（按需打开核查）
```

---

## 二、三类高可用提示词反推规范

### 1. AI 图像与视频生成提示词反推
面向 `gen_video` 或以 AI 近似的镜头，为每个单镜或连续同场合并后的生成单元输出三项规格：
- **首帧定妆词（`image_prompt`）**：依次写清「景别机位 + 角色/主体固定外观 + 姿态神情 + 环境与道具 + 主辅光/色温 + 媒介质感与调色」，确保角色与画风在全片锁定。
- **动态运镜词（`video_prompt` / `video_prompt_en`）**：
  - 当使用真实首帧图或定妆首帧图启动图生视频时，**删去冗余静态背景重复描写**，集中描述「主体位移路径 + 镜头推拉摇移 + 肉眼可见微表情变化 + 物理受力反馈 + 同期环境声与语气」。
  - 将抽象情绪词（如「激动」「伤心」）具体化为可见面部与肢体动作（如「眉心微皱、视线低垂半秒后抬头深吸气」）。
  - 连续同场景的短镜头在目标模型支持多镜头生成且时长允许时，合并为统一生成单元以显著降低角色漂移。
  - **严格剥离后期包装**：绝不在视频模型提示词里要求生成字幕、花字、Logo 水印或画中画，保持输出底片绝对干净。

### 2. 纯代码动效与可视化规格反推（`code_spec`）
面向 `procedural_code`、`cel_2d`、信息图、粒子特效与界面动效镜头，直接输出可供编码 Agent 编写确定性代码的工程参数：
- **精确帧号锚点**：直接引用 `analysis/cadence.md` 中的原片帧率与 `@f` 帧号标定「起手 / 到位 / 停留 / 退场」，禁止用粗略四舍五入秒数估算。
- **配色与层级清单**：沿用自动采样的主导 Hex 色板，逐层列出背景、前景图形、文字排版、粒子/光晕的坐标与缓动函数（如 `expo.out`、`spring`、`cubic-bezier`）。
- **渲染引擎指派**：
  - 2D 矢量/角色/粒子/书法特效 → `HTML5 Canvas 2D + Headless Chrome`
  - Web 组件化宣传片/动态排版 → `Remotion` 或 `HyperFrames`
  - 数学几何推导/公式演化 → `Manim`
  - 空间粒子/镜头穿梭/3D 模型 → `Three.js / WebGL`

### 3. 换主体二创改编计划（`swap_plan.yaml`）
当用户希望保留参考视频的爆款结构与节奏，但替换成自己的商品、角色或品牌主题时，先建立 `swap_plan.yaml` 完成物理动作可行性校验：

```yaml
target_engine: seedance        # 目标生成模型或纯代码管线
scope: full                    # full: 全片替换；ai_only: 仅重制生成镜头
replacements:
  - original: 参考片出镜讲解员
    new_subject: 30岁左右戴眼镜的男工程师，穿着深灰圆领卫衣
  - original: 参考片护肤瓶
    new_subject: 用户提供的哑光深蓝 500ml 不锈钢保温杯
    source_image: /abs/path/to/product.png
physics_adjustments:
  - time_sec: 6.4
    original_action: 单手按压泵头挤出乳液
    conflict: 保温杯为旋盖结构，没有按压泵头
    revised_action: 左手稳握杯身，右手逆时针拧开金属旋盖并展示杯口
```

> **防穿帮底线**：换主体前务必从分镜提示词中**彻底清除旧主体的颜色、部件名称与宣传词**，并逐镜核查新主体是否具备对应结构与重量手感，杜绝把旧动作机械套在新物体上。

---

## 三、本地无损时间线拼装（`assemble`）

拆解并产出部分或全部替换镜头后，在拆片目录下创建 `assembly/sources.json`：

```json
{
  "clips": {
    "1": { "video": "/abs/path/to/new_clip_01.mp4" },
    "3": { "video": "/abs/path/to/new_clip_03.mp4" }
  }
}
```

随后运行：
```bash
python3 scripts/video_analyzer.py assemble out/ref
```
引擎会自动执行三件事：
1. 将已提供的替换镜头按原片分辨率、帧率与该段精确时长自适应裁剪对齐；
2. 对标注为 `still_plate` / `pan_zoom_plate` 的镜头，直接基于首帧图用本地 FFmpeg 无损重建静帧或平滑推拉动效；
3. 尚未替换的镜头暂以原片片段占位，拼装输出带原音频轨的 `assembly/preview.mp4` 并生成进度清单 `assembly/manifest.md`，方便逐镜迭代验收。
